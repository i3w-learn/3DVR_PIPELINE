/**
 * Where things go in the street of the road safety lesson
 * (app/stages/street.json, app/lessons/evs-lkg-road-safety.json).
 *
 * Worked out in one place, for the reason the home's plan is (habit-plan.js):
 * the paint on the road (street.js), the traffic light, the vehicles and the
 * two people (streetlife.js) and the tool that writes the place and hangs
 * each word in the air (tools/build/roadsafety.js) must all agree where the
 * kerb is. Numbers only, so the browser and the tool can both read it.
 *
 * All in the place's own space: the child sits at 0 0 0, on the footpath,
 * and looks along -z, across the road. The road runs from left to right.
 * +x is the child's right.
 *
 * ## Which way the traffic goes
 *
 * In India vehicles keep to the left. So in the lane nearest the child they
 * come from the child's RIGHT, and in the far lane from the left. That is
 * why the rule is "look right, then left, then right again": the first
 * thing that can reach you comes from the right.
 */

/** Strong, and all different, so that a new colour says "a new thing". The three of the light are the light's own. */
export const STREET_COLOURS = {
  hello: '#6a2c91',
  footpath: '#b3541e',
  road: '#1f5fa8',
  stop: '#d42a20',
  wait: '#d99a00',
  go: '#0f8a32',
  zebra: '#c2255c',
  look: '#1f8a70',
  hands: '#e8590c',
  done: '#6a2c91',
};

/**
 * What happens on each step of the lesson, in step order: the methods of
 * these names in streetlife.js. The tool writes this list into the place's
 * file as `acts`, from the steps it writes, so the two cannot disagree.
 */
export const STREET_ACTS = ['hello', 'footpath', 'road', 'red', 'yellow', 'green', 'zebra', 'look', 'cross', 'done'];

export function streetPlan() {
  /** How high a footpath stands above the road: one kerb stone. */
  const kerb = 0.14;

  /**
   * The road, and the footpath on each side of it, as stretches of z.
   * `near` is the footpath the child sits on. Each lane is 2.6 m: a bus is
   * 2.1 m wide. `long` is how far each runs to the left and to the right.
   */
  const walk = {
    near: { from: 4.4, to: -3.2, long: 30 },
    far: { from: -8.4, to: -11.2, long: 30 },
    high: kerb,
  };
  const road = {
    from: walk.near.to,
    to: walk.far.from,
    middle: -5.8,
    long: 56,
    /** The middle of each lane, and which way its traffic goes along x. */
    lanes: {
      near: { z: -4.5, way: -1 },
      far: { z: -7.1, way: 1 },
    },
  };

  /**
   * The zebra crossing, straight in front of the child: five white bars
   * across the road, each `bar` deep. And the white line each lane stops
   * at, a little way before the bars.
   */
  const zebra = {
    left: -1.9, right: 1.9,
    bar: 0.5,
    bars: [-3.7, -4.75, -5.8, -6.85, -7.9],
    stop: 2.6,
    /** How far short of its line a vehicle stops, nose to paint. */
    short: 0.4,
  };

  /**
   * The traffic light, on the far footpath just to the right of the bars,
   * its three lamps facing the child. It is about one and a half times the
   * size of a real one: it stands nine metres from a child who is sitting
   * down, and it is what three steps of the lesson are about.
   *
   * It stands to the right because the car that stops in the near lane
   * stops to the right of the bars too: seen from the seat, the light is
   * over the bonnet of the car it has stopped.
   */
  const light = {
    x: 2.9, z: -8.8,
    pole: 2.5,
    wide: 0.86, tall: 2.1, deep: 0.3,
    lamp: 0.26,
    /** How high the middle of each lamp is. */
    lamps: { red: 4.22, yellow: 3.55, green: 2.88 },
  };

  /**
   * The two people: a girl and her mother. `kerb` is where they stand to
   * cross, a step back from the kerb stone and a little to the left of the
   * middle: far enough left that the light and the car it stops are clear
   * of them, and not so far that the girl hides the auto waiting in the
   * far lane. `gap` is how far apart
   * they stand, hand in hand; the mother is on the right, the side the
   * near traffic comes from.
   *
   * `from` is where they come along the footpath from on the step about
   * the footpath, and `over` is how far up the far footpath they stop when
   * they have crossed.
   */
  const people = {
    girl: 1.12, mother: 1.54,
    gap: 0.5,
    kerb: { x: -0.6, z: -2.6 },
    from: { x: 3.0, z: -2.6 },
    over: { x: -0.6, z: -9.1 },
    /** Metres a second: a small child's walk, with her hand held. */
    pace: 0.75,
    /** How high off the ground their two hands meet. */
    hands: 0.7,
  };

  /**
   * A word in the air: solid letters, and its Hindi on a card under them.
   * High over the far lane and to the left, so it is beside the light and
   * the shop's own board and over nobody's head, and a bus goes under it.
   */
  const signs = {
    stand: { x: -2.9 },
    word: { y: 3.72, z: -6.6, most: 0.62, widest: 3.6 },
    hindi: { y: 3.02, z: -6.6, height: 0.5 },
  };

  /**
   * The shops: how far back the middle of each row stands. Each is 7 m deep
   * with a veranda of 1.8 m in front. Across the road the veranda roof comes
   * out over the back of the footpath; behind the child the shops stand a
   * little further off, so that a child who turns round is not under one.
   */
  const shops = { far: -15.9, near: 9.3 };

  return { kerb, walk, road, zebra, light, people, signs, shops };
}

/**
 * What the life of the street costs to draw, for the checker
 * (tools/check/rules/index.js), which cannot see what a builder makes.
 *
 * `streetworks` is the kerb stones, the paint and the lamp posts: one mesh.
 * `streetlife` is the traffic light (its post and board, its lamps, the
 * glow of the lamp that is lit), the dark patches under the vehicles and
 * the people, the ground that lights up, and the five models it fetches.
 * Its `calls` are its own five drawing instructions and one for each piece
 * of those models (the car is eight pieces; the others are one each). No
 * step has all three vehicles in view at once, but the checker counts
 * everything together.
 */
export function streetCost() {
  return {
    streetworks: { triangles: 1000, calls: 1 },
    streetlife: {
      triangles: 520,
      calls: 17,
      models: ['realcarlight', 'realautolight', 'realbuslight', 'realschoolgirl', 'realdidi'],
    },
  };
}
