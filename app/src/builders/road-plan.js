/**
 * Where everything is at the town crossing, and what happens on it in each
 * step of the road safety lesson. Read by the builder that makes the road
 * come alive (roadlife.js) and by the tool that writes the lesson
 * (tools/build/roadsafety.js), so the words in the air and the things on
 * the road agree.
 *
 * The child stands on the footpath of a town street and looks across it.
 * The road runs from left to right in front of them, two lanes, with shops
 * on the far side and behind. Traffic in India keeps to the left, so the
 * near lane comes from the child's right and goes off to the left, and the
 * far lane comes from the left. A zebra crossing goes straight across a
 * little to the child's left, and the traffic light stands on the far
 * footpath at its right-hand edge, its lamps turned to the child.
 *
 * Every number is in metres, in the land's own space (the child at 0 0 0,
 * looking along -z). Times are seconds into the step.
 *
 * Plain numbers only: no three.js here, so the tool can read it in Node.
 */

/** The road: its middle, how wide it is, and its two lanes. */
export const ROAD = {
  z: -4.9,
  wide: 7.2,
  kerb: 0.15,
  /** The near edge (the child's kerb) and the far edge. */
  near: -1.3,
  far: -8.5,
};

/**
 * The two lanes. `z` is the middle of the lane, `dir` the way traffic in it
 * goes along x, and `stop` the white line a vehicle waits behind at red.
 */
export const LANES = {
  near: { z: -3.15, dir: -1, stop: -0.55 },
  far: { z: -6.65, dir: 1, stop: -4.65 },
};

/** The zebra crossing: its middle across the road, how wide, and its stripes. */
export const CROSSING = { x: -2.6, wide: 3.2, stripe: 0.5, gap: 0.5 };

/** The traffic light, on the far footpath at the crossing's right-hand edge, lamps to the child. */
export const LIGHT = { x: -0.35, z: -8.95, size: 1.3 };

/** The footpaths: where the people walk. */
export const PATHS = { near: -0.85, far: -9.9 };

/**
 * The people who cross: a mother and her daughter in her school clothes,
 * hand in hand. The girl walks on her mother's left, so it is the mother's
 * left hand and the girl's right that hold.
 */
export const FOLK = {
  mother: 1.56,
  girl: 1.02,
  /** How far apart they walk, side to side. */
  apart: 0.52,
  /** Their walking pace, metres a second. */
  pace: 0.85,
};

/** The rider on the scooter, and what she wears. */
export const RIDER = { height: 1.58, helmet: '#c8202a' };

/**
 * The vehicles. `long` is the real length, from the model library's own
 * measure; `model` is the library id.
 */
export const VEHICLES = {
  car: { model: 'realcar', long: 3.9 },
  auto: { model: 'realauto', long: 2.7 },
  bus: { model: 'realbus', long: 9 },
  schoolbus: { model: 'realschoolbus', long: 8 },
  scooter: { model: 'realscooter', long: 1.66, rider: true },
};

/** A town speed: about 25 km an hour, and how hard a vehicle slows and pulls away. */
export const SPEED = 7;
export const BRAKE = 2.2;
export const PULL = 1.8;

/**
 * Where vehicle number `queue` (0 is the first) waits in a lane: its middle,
 * behind the stop line, with a gap in front of it. `lengths` is the list of
 * lengths of those in front of it, and its own last.
 */
export function waitAt(lane, lengths) {
  const back = -LANES[lane].dir;
  let x = LANES[lane].stop + back * 0.35;
  lengths.forEach((long, i) => {
    x += back * (long / 2);
    if (i < lengths.length - 1) x += back * (long / 2 + 1.3);
  });
  return x;
}

/**
 * The lesson, step by step. For each step:
 *
 *   light   what the traffic light shows: a colour for the whole step, or a
 *           list of [second, colour] to change at; `cycle` turns through the
 *           three again and again from `from`, `every` seconds apart.
 *   traffic the vehicles on the road, each one of:
 *             { kind, lane, flow: offset }      driving past, round and round
 *             { kind, lane, queue, arrive: t }  comes in and stops at the line by second t
 *             { kind, lane, queue }             already waiting at the line
 *             { kind, lane, queue, go: t }      waiting, and pulls away at second t
 *   folk    the mother and the girl: `stand` at a place (x, z, facing), or
 *           `walk` along a list of points from second `from`; `look` turns
 *           their heads right, left and right again at the given seconds;
 *           `wave` waves from that second.
 *
 * Facing is in radians: 0 is looking along +z (at the child), PI along -z.
 */
const SCOOTER = (lane, more) => ({ kind: 'scooter', lane, ...more });

export const STEPS = [
  // 1 "Hello kids!": a busy town street, the light green, everything driving by.
  {
    light: 'green',
    traffic: [
      { kind: 'car', lane: 'near', flow: 4 },
      { kind: 'auto', lane: 'near', flow: 30 },
      SCOOTER('near', { flow: 52 }),
      { kind: 'bus', lane: 'far', flow: 10 },
      { kind: 'car', lane: 'far', flow: 44 },
      { kind: 'auto', lane: 'far', flow: 66 },
    ],
  },
  // 2 "This is a traffic light…red, yellow and green.": the road empty, the lamps lit one after another.
  { light: { cycle: true, from: 3, every: 1.1 }, traffic: [] },
  // 3 "Red light means stop.": it turns red and the traffic comes in and stops at the lines.
  {
    light: [[0, 'green'], [0.6, 'yellow'], [1.6, 'red']],
    traffic: [
      { kind: 'car', lane: 'near', queue: 0, arrive: 3.4 },
      { kind: 'auto', lane: 'near', queue: 1, arrive: 4.8 },
      { kind: 'bus', lane: 'far', queue: 0, arrive: 3.9 },
    ],
  },
  // 4 "Yellow light means get ready.": still waiting, engines running.
  {
    light: [[0, 'red'], [0.5, 'yellow']],
    traffic: [
      { kind: 'car', lane: 'near', queue: 0 },
      { kind: 'auto', lane: 'near', queue: 1 },
      { kind: 'bus', lane: 'far', queue: 0 },
    ],
  },
  // 5 "Green light means go.": green, and they pull away one after another.
  {
    light: [[0, 'yellow'], [0.5, 'green']],
    traffic: [
      { kind: 'car', lane: 'near', queue: 0, go: 1.2 },
      { kind: 'auto', lane: 'near', queue: 1, go: 2.0 },
      { kind: 'bus', lane: 'far', queue: 0, go: 1.6 },
    ],
  },
  // 6 "This is a zebra crossing…": red, the cars waiting, the mother and girl at the kerb.
  {
    light: 'red',
    traffic: [
      { kind: 'auto', lane: 'near', queue: 0 },
      { kind: 'car', lane: 'far', queue: 0 },
    ],
    folk: { stand: { x: CROSSING.x, z: PATHS.near, facing: Math.PI } },
  },
  // 7 "We look right, look left, and look right again.": their heads turn, at the kerb.
  {
    light: 'red',
    traffic: [
      { kind: 'auto', lane: 'near', queue: 0 },
      { kind: 'car', lane: 'far', queue: 0 },
    ],
    folk: { stand: { x: CROSSING.x, z: PATHS.near, facing: Math.PI }, look: [1.6, 3.0, 4.4, 5.9] },
  },
  // 8 "We hold a grown-up's hand and walk across.": over the stripes, hand in hand.
  {
    light: 'red',
    traffic: [
      { kind: 'auto', lane: 'near', queue: 0 },
      { kind: 'car', lane: 'far', queue: 0 },
    ],
    folk: { walk: [[CROSSING.x, PATHS.near], [CROSSING.x, PATHS.far]], from: 0.4 },
  },
  // 9 "We walk on the footpath…": green, the traffic going by on the road, the two of them safe on the far footpath.
  {
    light: 'green',
    traffic: [
      { kind: 'auto', lane: 'near', queue: 0, go: 0.6 },
      { kind: 'car', lane: 'far', queue: 0, go: 0.9 },
      { kind: 'auto', lane: 'near', flow: 70 },
      { kind: 'schoolbus', lane: 'far', flow: 62 },
    ],
    folk: { walk: [[CROSSING.x, PATHS.far], [CROSSING.x + 0.6, PATHS.far - 0.1], [6.5, PATHS.far - 0.1]], from: 0.2 },
  },
  // 10 "On a scooter, we wear a helmet.": the light red, the scooter rides in and stops right in front.
  {
    light: 'red',
    traffic: [SCOOTER('near', { queue: 0, arrive: 3.2 })],
    folk: { stand: { x: 5.2, z: PATHS.far - 0.1, facing: 0 } },
  },
  // 11 "Stop, look, and cross with care…": green, the scooter rides off, the two of them wave.
  {
    light: 'green',
    traffic: [
      SCOOTER('near', { queue: 0, go: 0.8 }),
      { kind: 'car', lane: 'far', flow: 20 },
      { kind: 'auto', lane: 'near', flow: 64 },
    ],
    folk: { stand: { x: 5.2, z: PATHS.far - 0.1, facing: 0 }, wave: 1.2 },
  },
];

/** The colour the light shows in step `n` (from 1), `t` seconds in. */
export function lightAt(n, t) {
  const plan = STEPS[n - 1]?.light ?? 'green';
  if (typeof plan === 'string') return plan;
  if (Array.isArray(plan)) {
    let now = plan[0][1];
    for (const [at, colour] of plan) if (t >= at) now = colour;
    return now;
  }
  if (plan.cycle) {
    if (t < plan.from) return 'green';
    return ['red', 'yellow', 'green'][Math.floor((t - plan.from) / plan.every) % 3];
  }
  return 'green';
}
