/**
 * Where everything stands at the salt pans (app/stages/namakkhet.json), the
 * place the air-around-us lesson is taught in, and the colour each word is
 * written in.
 *
 * One file for the place (written by tools/build/airaround.js), what the wind
 * does in it (airlife.js) and the names hung in the air (the same tool), so
 * the three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the place's own space: the child stands at 0 0 0 and looks along -z,
 * over the sand to the salt pans and the creek beyond them. The wind blows
 * from the child's left to the right (+x), all the time, so everything that
 * the wind moves leans, flies and flaps to the right.
 *
 *   on the left, near:   the boy with the kite; the wind sock on its pole
 *   in the middle, near: the girl (pinwheel, balloon); both of them breathing
 *   on the right, near:  the washing line, its clothes blowing to the right
 *   on the left, back:   a neem tree, whose leaves the wind carries across
 *   far off:             the creek with a sailing boat, and three windmills on the far shore
 */

/** Strong and all different; none white, grey or sky blue, since they hang against the sky. */
export const AIR_COLOURS = {
  title: '#1c64c4',
  wind: '#0f7f86',
  kite: '#d6336c',
  pinwheel: '#e8590c',
  clothes: '#7a3fb0',
  leaves: '#2f8f3a',
  windmill: '#5a4a9c',
  sailboat: '#9c3d10',
  balloon: '#d6332b',
  breathe: '#0f8a32',
};

/**
 * What happens on each step of the lesson, in step order: the name of a
 * method in airlife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'wind', 'kite', 'pinwheel', 'clothes', 'leaves', 'windmill', 'sailboat', 'balloon', 'breathe', 'bye'];

const deg = (d) => (d * Math.PI) / 180;

export function airPlan() {
  /** Which way the wind blows (a level direction), and how hard on each step (1 is a steady breeze). */
  const wind = { x: 1, z: 0 };

  /** The children, how tall, and where each stands (`facing` in radians: 0 looks at the child, +π/2 looks along +x). */
  const people = { girl: 1.1, boy: 1.18 };
  const spots = {
    boy: { x: -1.45, z: -3.0, facing: deg(70) },
    girl: { x: 0.75, z: -2.7, facing: deg(-12) },
    /** Blowing up the balloon side-on to the child, so the child sees the balloon at her lips grow. */
    blower: { x: 0.6, z: -2.75, facing: deg(-68) },
    /** Breathing, the two side by side. */
    pair: { boy: { x: -0.55, z: -2.75, facing: deg(10) }, girl: { x: 0.55, z: -2.75, facing: deg(-10) } },
  };

  /** Where the kite flies: up to the right of the boy, high over the salt pans. */
  const kite = { x: 3.9, y: 5.3, z: -8.5, wide: 1.25 };

  /** The wind sock: its pole's foot, how tall the pole is, how long the sock. */
  const sock = { x: -2.9, z: -5.2, pole: 3.4, long: 1.3, mouth: 0.24 };

  /** The washing line: two bamboo poles, the line between them going away from the child, and the clothes on it. */
  const line = { from: { x: 2.15, z: -3.7 }, to: { x: 2.55, z: -7.4 }, high: 1.95 };

  /** The neem the leaves blow off, and the stretch of air they cross in front of the child. */
  const tree = { x: -6.2, z: -8.6, tall: 6.5 };
  const leaves = { count: 36, from: -6.0, to: 7.0, near: -3.4, far: -8.5, low: 0.15, high: 3.4 };

  /** The salt pans: a grid of shallow beds between earth bunds, from `near` to `far`. */
  const pans = { left: -9, right: 9, near: -5.6, far: -17.5, cols: 4, rows: 3, bund: 0.45 };
  /** Heaps of salt, raked up on the bunds. */
  const heaps = [
    { x: -4.6, z: -9.2, r: 0.75, h: 0.7 },
    { x: -3.4, z: -10.0, r: 0.6, h: 0.55 },
    { x: 5.2, z: -11.3, r: 0.9, h: 0.8 },
    { x: 6.4, z: -10.4, r: 0.55, h: 0.5 },
  ];

  /** The creek beyond the pans, and the boat sailing across it (left to right, with the wind). */
  const creek = { z: -42, wide: 44 };
  const boat = { z: -23.5, from: -15, to: 13, tall: 6 };

  /** Windmills on the far shore: where each tower stands, how tall to the hub, and how long a blade. */
  const mills = [
    { x: -26, z: -70, hub: 26, blade: 11, phase: 0.1 },
    { x: -3, z: -78, hub: 28, blade: 12, phase: 0.45 },
    { x: 21, z: -68, hub: 25, blade: 10.5, phase: 0.8 },
  ];

  /** A name in the air, over where its thing is: the word in solid letters, its Hindi on a card under it. */
  const near = { word: { y: 2.45, z: -4.2, most: 0.42, widest: 2.0 }, hindi: { y: 1.95, z: -4.2, height: 0.34 } };
  const high = { word: { y: 3.2, z: -6.5, most: 0.5, widest: 2.6 }, hindi: { y: 2.62, z: -6.5, height: 0.42 } };
  const signs = {
    middle: { stand: { x: 0 }, ...near },
    left: { stand: { x: -1.2 }, ...near },
    /** Clear of the wind sock, which flies on the left. */
    sock: { stand: { x: 0.45 }, ...near },
    right: { stand: { x: 1.15 }, ...near },
    sky: { stand: { x: 0 }, ...high },
    /** Low over the salt pans, under the windmills' blades. */
    low: { stand: { x: 0 }, word: { y: 1.55, z: -4.6, most: 0.42, widest: 2.2 }, hindi: { y: 1.08, z: -4.6, height: 0.34 } },
  };

  return { wind, people, spots, kite, sock, line, tree, leaves, pans, heaps, creek, boat, mills, signs };
}
