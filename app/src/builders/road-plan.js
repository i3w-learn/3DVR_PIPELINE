/**
 * Where everything is in the road safety lesson, and what happens in each of
 * its steps. Read by the builder that makes the road come alive
 * (roadlife.js) and by the tool that writes the lesson
 * (tools/build/roadsafety.js), so the words in the air and the things on
 * the road agree.
 *
 * The lesson is taught on a plain page of one colour. On it stands one small
 * piece of a street at a time, like a model on a table, close to the child:
 *
 *   across   a one-way street that runs from right to left in front of the
 *            child, a brick footpath on each side of it. Cars drive along
 *            it, stop at the light and go again; a mother and her daughter
 *            walk on the near footpath. The light stands on the far
 *            footpath, BEHIND the cars: nothing that drives is ever cut by
 *            its pole.
 *   crossing a short piece of road that runs away from the child, with a
 *            zebra crossing over it, so the two who cross walk from left to
 *            right across the picture and are seen from the side. A car
 *            waits behind the stop line with its nose to the child. No
 *            traffic light here: a red lamp shining at the class while the
 *            two walk would say "stop" as they go. A small lamp with a
 *            green walking figure on it lights when they step off.
 *   lookout  the kerb close up, the two on it face to face with the child,
 *            the road running left and right in front of their feet and the
 *            zebra crossing on it: for "look right, look left".
 *   podium   a round stand with the traffic light on it and nothing else,
 *            for the step that names its three lamps.
 *   kerb     the edge of a road, close up, with the footpath behind it: the
 *            mother, on her scooter, puts her helmet on here and rides away.
 *
 * Every piece stands on a base 0.45 m high. On the teacher's flat screen the
 * caption bar covers the floor nearer than about 2.5 m; standing on the
 * base, a child of a metre can be 2.2 m away and so twice as big.
 *
 * Traffic in India keeps to the left, so the traffic nearest somebody who
 * steps off a kerb comes from their right: on the street it comes from the
 * child's right.
 *
 * Every number is in metres, the child at 0 0 0 looking along -z. Times are
 * seconds into the step. Facing is in radians: 0 looks at the child (+z),
 * PI / 2 looks to the child's right (+x).
 *
 * Plain numbers only: no three.js here, so the tool can read it in Node.
 */

/** The top of the footpaths, and of the road, which is a kerb lower. */
export const BASE = 0.45;
export const ROAD_Y = 0.37;

/** The street across the view: one lane, one way, a footpath on each side. */
export const ACROSS = {
  /** The front edge of the base, the kerb of the child's footpath, the far kerb, the back of the far footpath, and of the green verge. */
  front: -1.75,
  kerb: -3.0,
  far: -4.6,
  path: -5.6,
  back: -6.2,
  /** Half its length: it goes off to both sides. */
  half: 42,
  /** The middle of the lane, and the way its traffic goes along x. */
  lane: { z: -3.8, dir: -1 },
  /** The white line the traffic waits behind at red. */
  stop: -3.2,
};

/**
 * The piece of road with the zebra crossing: it runs away from the child.
 * A narrow road, one car wide, so the two who cross it are never far off to
 * either side of the child's view.
 */
export const CROSS = {
  x: 0.05,
  /** Half the road's width, and how far out the footpaths go. */
  half: 1.1,
  out: 5.6,
  front: -1.75,
  back: -12,
  /** Where the brick footpaths end and the green verge beside the road begins. */
  verge: -4.9,
  /** The white bars of the crossing: from where to where, how wide, the gap, and how many. */
  bars: { from: -1.85, to: -3.45, wide: 0.28, gap: 0.17, count: 5 },
  /** The line the car waits behind. */
  stop: -3.85,
};

/**
 * The little lamp for people on foot, on the kerb the two set off from: a
 * box on a short post, a green walking figure on it. All of it is lower
 * than a child's chin, so nobody's head ever has it behind them.
 */
export const WALKER = { x: CROSS.x - CROSS.half - 0.25, z: -3.4, top: 1.18, tall: 0.62, wide: 0.44 };

/**
 * The kerb close up, for looking right and left. The footpath goes right
 * across the view, its kerb at `front`, and the road is between it and the
 * child, with the bars of the crossing in front of the two: like the road
 * itself they run left and right, as they do on the crossing they step on
 * to next. The whole piece stands `rise` higher than the others, so that on
 * the teacher's flat screen the first bars are seen over the caption.
 * `near` is the road's edge on the child's side; `lights` where the road
 * brightens on the side they look at.
 */
export const LOOKOUT = {
  rise: 0.2,
  front: -2.0,
  path: -3.9,
  verge: -4.6,
  near: -0.6,
  wide: 42,
  mother: [0.33, -2.24],
  girl: [-0.3, -2.17],
  bars: { wide: 1.7, deep: 0.2, gap: 0.13, first: 0.1, count: 4 },
  lights: { x: 1.75, z: -1.5 },
};

/** The round stand the traffic light is shown on by itself: a little to the left, its lamps' names to the right. */
export const PODIUM = { x: -0.62, z: -2.05, r: 0.5 };

/** The edge of a road close up: the road in front, its kerb, the footpath and a green verge behind. `park` is where the scooter stands. */
export const KERBSIDE = { front: -1.75, kerb: -2.75, path: -3.75, back: -4.35, half: 42, park: -2.17 };

/**
 * The traffic light. `head` is how tall its box of lamps is, `wide` how wide.
 * Bigger than a real one: it is the thing being taught.
 */
export const LIGHT = { head: 1.3, wide: 0.52, deep: 0.26 };

/**
 * The three lamps, from the top, and how far up the head each one's middle
 * is (0 to 1). Over them, in the top of the head, are its two eyes: `EYES`
 * is how far up they are.
 */
export const LAMPS = ['red', 'yellow', 'green'];
const LAMP_UP = { red: 0.71, yellow: 0.44, green: 0.17 };
export const EYES = 0.905;

/**
 * Where the light stands in each piece: `foot` is the height of the bottom
 * of its head, `scale` how much bigger than itself it is made. On the
 * street it stands behind the lane, on the far footpath, so it is made
 * bigger to be as big to the eye, and its head begins above the roofs of
 * the cars that pass in front of it.
 */
export const LIGHT_AT = {
  /** `turn`: it looks straight ahead here and not at the child, or its box is drawn as a slanted one. */
  podium: { x: PODIUM.x, z: PODIUM.z, ground: BASE, foot: 0.95, scale: 1, turn: 0 },
  across: { x: ACROSS.stop, z: ACROSS.far - 0.3, ground: BASE, foot: 1.92, scale: 1.45 },
};

/** How high the middle of a lamp is when the light stands in `where`. */
export const lampY = (where, name) => LIGHT_AT[where].foot + LAMP_UP[name] * LIGHT.head * LIGHT_AT[where].scale;
export const lampUp = (name) => LAMP_UP[name];

/**
 * The mother and her daughter. They walk one behind the other and almost in
 * a line across the view, the mother in front: seen from the side neither
 * hides the other, and the hands they hold are in the gap between them.
 */
export const FOLK = {
  mother: 1.5,
  girl: 1.08,
  /** How far away from the child each walks, and how far the girl is behind her mother. */
  lines: { mother: -2.42, girl: -2.3 },
  apart: 0.58,
  /** Their walking pace, metres a second: nobody runs on a road. */
  pace: 0.82,
  /** Their joined hands: how high above the ground, and how far from the mother toward the girl (0 to 1). An arm is only so long. */
  hands: { up: 0.76, from: 0.45 },
  wear: { girl: { top: '#ffc928', bottom: '#1f7fd1' } },
  /** The way they stand when they wait at a kerb they came to from the left: toward the road, and a quarter toward the child. */
  rest: 1.0,
};

/** The helmet the mother puts on to ride her scooter. */
export const HELMET = '#ffc400';

/**
 * The vehicles: a red car, a yellow taxi and a red scooter. `long` is how
 * long each is as it stands here (the two cars well under their real size,
 * so both fit in the view when they wait at the light), `scale` what that
 * is of the model, `paint` the colour its body is painted (`part` is in
 * the name of the material that is its body), `glass` what is in the name
 * of the material of its windows, `seat` where its driver's head is (in
 * the vehicle's own metres: across, up, and forward of its middle) and how
 * big, and `shirt` what the driver wears. The scooter is built, not fetched
 * (roadlife.js): `wheel` is how big its wheels are.
 */
export const VEHICLES = {
  car: { model: 'realcar', long: 3.9 * 0.8, wide: 1.56, scale: 0.8, paint: '#e5352b', part: 'body', glass: 'transperent', seat: [0.3, 0.9, -0.1, 0.125], shirt: '#2f6fd0' },
  taxi: { model: 'taxi', long: 4.3 * 0.74, wide: 1.36, scale: 0.74, paint: '#f6b100', part: 'yellow', glass: 'windows', seat: [0.27, 0.71, 0.0, 0.105], shirt: '#f4f1e8' },
  scooter: { long: 1.52, wide: 0.6, wheel: 0.2 },
};

/** A calm speed, about 16 km an hour, and how hard a vehicle slows and pulls away. */
export const SPEED = 4.5;
export const BRAKE = 2.0;
export const PULL = 1.5;

/**
 * Where vehicle number `queue` (0 is the first) waits on the street: its
 * middle, behind the stop line. `lengths` is the list of
 * lengths of those in front of it, and its own last.
 */
export function waitAt(lengths) {
  const back = -ACROSS.lane.dir;
  let x = ACROSS.stop + back * 0.15;
  lengths.forEach((long, i) => {
    x += back * (long / 2);
    if (i < lengths.length - 1) x += back * (long / 2 + 0.18);
  });
  return x;
}

const HALF = Math.PI / 2;

/** The two of them with the mother at `x`: [x, z] for each. */
const pairAt = (x) => ({ mother: [x, FOLK.lines.mother], girl: [x - FOLK.apart, FOLK.lines.girl] });

/** Where the two wait at the left kerb of the crossing, facing over it; where they end up on the other side; and where they come from. */
const KERB = pairAt(CROSS.x - CROSS.half - 0.5);
const OVER = pairAt(CROSS.x + CROSS.half + 0.8);
const IN = pairAt(-3.4);
/** A step short of the kerb. */
const SHORT = pairAt(KERB.mother[0] - 0.9);

/**
 * The lesson, step by step. For each step:
 *
 *   set     which piece stands on the page: 'across', 'crossing', 'lookout', 'podium' or 'kerb'
 *   light   what the light shows: a colour for the whole step ('none' is all
 *           three dark, 'all' is all three lit), or a list of [second, colour]; no `light`, no light
 *   traffic the vehicles, each one of:
 *             { kind, pass: t }                  drives by, straight in front of the child at second t
 *             { kind, queue, arrive: t }         comes in and stops at the line by second t
 *             { kind, queue }                    waiting at the line
 *             { kind, queue, go: t }             waiting, and pulls away at second t
 *             { kind, wait: true, arrive: t }    (crossing) at the stop line, nose to the child; with `arrive`, it comes up the road and stops there by second t
 *             { kind: 'scooter', park: x, go: t, roll, stop: t2 } (kerb) stands at the kerb with its rider, sets off to the right at second t, and stops `roll` metres on at second t2
 *   ready   the second from which the waiting engines rev (yellow light)
 *   folk    the mother and the girl, each `at` [x, z, facing] or walking:
 *           `walk` a list of points, `from` the second they set off (before
 *           0: already on their way), `then` the way they turn when there;
 *           `rest` they stand as people do who wait at a kerb (`FOLK.rest`)
 *           whenever they are not walking;
 *           `hold` the second their hands join (true: all along);
 *           `look` four seconds: heads one way, the other, the first again,
 *           and back. The first way is their own right; with `mirror` it is
 *           the child's right (they face the child, and do as a mirror does);
 *           `wave` the second they turn to the child and wave;
 *           `glow` a soft light on the joined hands, from and to
 *   walker  the second the little green walking figure lights (crossing)
 *   bars    the seconds at which a ripple runs over the bars of the crossing, one bar after another
 *   paving  the stretch of seconds the footpath brightens
 *   close   the whole piece comes near for a small act: `in` and `out` are [from, to] in seconds, `by` how far it is moved [x, y, z]
 *   helmet  the seconds the rider lifts her helmet, has it on, and takes the grips
 */
export const STEPS = [
  // 1 "Hello kids! ... stay safe on the road.": the two wave from the footpath, a car and a taxi drive by behind them.
  {
    set: 'across',
    traffic: [
      { kind: 'car', pass: 2.3 },
      { kind: 'taxi', pass: 5.6 },
    ],
    folk: {
      mother: { at: [-1.66, FOLK.lines.mother, 0] },
      girl: { at: [-1.14, FOLK.lines.girl, 0] },
      hold: true,
      wave: 0.4,
    },
  },
  // 2 "This is a traffic light. It has three lights: red, yellow and green.": the light alone, dark; each lamp lights as it is said, then they take a quick turn each, and last all three are lit.
  {
    set: 'podium',
    light: [[0, 'none'], [3.4, 'red'], [4.0, 'yellow'], [4.7, 'green'], [5.9, 'red'], [6.5, 'yellow'], [7.1, 'green'], [7.7, 'all']],
  },
  // 3 "Red light means stop. All the cars stop.": red; a car comes in and stops at the line, and a taxi behind it.
  {
    set: 'across',
    light: [[0, 'red']],
    traffic: [
      { kind: 'car', queue: 0, arrive: 2.7 },
      { kind: 'taxi', queue: 1, arrive: 4.0 },
    ],
  },
  // 4 "Yellow light means get ready.": yellow, and the engines rev.
  {
    set: 'across',
    light: [[0, 'red'], [0.45, 'yellow']],
    traffic: [
      { kind: 'car', queue: 0 },
      { kind: 'taxi', queue: 1 },
    ],
    ready: 1.7,
  },
  // 5 "Green light means go. Now the cars can go.": green, and they pull away one after the other, in front of the light, and one more car drives through.
  {
    set: 'across',
    light: [[0, 'yellow'], [0.45, 'green']],
    traffic: [
      { kind: 'car', queue: 0, go: 2.5 },
      { kind: 'taxi', queue: 1, go: 3.3 },
      { kind: 'car', pass: 7.6 },
    ],
  },
  // 6 "This is a zebra crossing...": a ripple runs over the white bars, one after another; the two walk up to the kerb, and the car comes up the road and stops at its line.
  {
    set: 'crossing',
    traffic: [{ kind: 'car', wait: true, arrive: 2.6 }],
    bars: [0.9, 3.4],
    folk: {
      mother: { walk: [IN.mother, KERB.mother], from: 0.6 },
      girl: { walk: [IN.girl, KERB.girl], from: 0.6 },
      rest: true,
    },
  },
  // 7 "...we look right, look left, and look right again.": the kerb close up, the two face to face with the child. Heads only: to the child's right, to the left, to the right again, and the road brightens on that side.
  {
    set: 'lookout',
    folk: {
      mother: { at: [...LOOKOUT.mother, 0] },
      girl: { at: [...LOOKOUT.girl, 0] },
      look: [1.7, 2.9, 4.25, 5.95],
      mirror: true,
    },
  },
  // 8 "We hold a grown-up's hand and walk across. We never run on the road.": the hands join, the green figure lights, and they walk over, side on.
  {
    set: 'crossing',
    traffic: [{ kind: 'car', wait: true }],
    walker: 1.8,
    folk: {
      mother: { walk: [KERB.mother, OVER.mother], from: 2.3, then: 0 },
      girl: { walk: [KERB.girl, OVER.girl], from: 2.3, then: 0 },
      rest: true,
      hold: 0.5,
      glow: [0.9, 3.6],
      wave: 8.2,
    },
  },
  // 9 "We walk on the footpath, not on the road.": back on the street: the two walk along the brick footpath, cars pass behind on the road.
  {
    set: 'across',
    traffic: [
      { kind: 'car', pass: 2.2 },
      { kind: 'taxi', pass: 6.0 },
    ],
    paving: [0.8, 3.0],
    folk: {
      mother: { walk: [pairAt(-2.9).mother, pairAt(0.9).mother], from: -0.2, then: 0 },
      girl: { walk: [pairAt(-2.9).girl, pairAt(0.9).girl], from: -0.2, then: 0 },
      hold: true,
      wave: 5.5,
    },
  },
  // 10 "On a scooter or a bike, we always wear a helmet.": close up at the kerb; she lifts the helmet on, the strap clicks, she takes both grips and only then rolls a little way on, stops, and nods to the child. The piece comes near while the helmet goes on.
  {
    set: 'kerb',
    traffic: [{ kind: 'scooter', park: 0.24, go: 5.6, roll: 0.4, stop: 7.3 }],
    close: { in: [0.7, 2.2], out: [4.5, 5.6], by: [0.14, -0.34, 1.1] },
    helmet: { lift: 2.3, on: 3.5, grips: 4.0 },
  },
  // 11 "Stop, look, and then cross. Be safe on the road, kids!": the three in a row: they stop at the kerb, look, and cross hand in hand; then wave.
  {
    set: 'crossing',
    traffic: [{ kind: 'car', wait: true }],
    walker: 2.3,
    folk: {
      mother: { walks: [{ walk: [SHORT.mother, KERB.mother], from: -0.45 }, { walk: [KERB.mother, OVER.mother], from: 2.7 }], then: 0 },
      girl: { walks: [{ walk: [SHORT.girl, KERB.girl], from: -0.45 }, { walk: [KERB.girl, OVER.girl], from: 2.7 }], then: 0 },
      rest: true,
      hold: 2.0,
      look: [0.85, 1.45, 2.0, 2.45],
      wave: 7.5,
    },
  },
];

/** The colour the light shows in step `n` (from 1), `t` seconds in: one of the three, 'none', or null for no light at all. */
export function lightAt(n, t) {
  const plan = STEPS[n - 1]?.light;
  if (!plan) return null;
  if (typeof plan === 'string') return plan;
  let now = plan[0][1];
  for (const [at, colour] of plan) if (t >= at) now = colour;
  return now;
}

/** The second lamp `name` last came on in step `n`, at or before `t` (for the small jump it gives as it lights). */
export function litSince(n, t) {
  const plan = STEPS[n - 1]?.light;
  if (!Array.isArray(plan)) return -9;
  let since = -9;
  for (const [at] of plan) if (t >= at) since = at;
  return since;
}
