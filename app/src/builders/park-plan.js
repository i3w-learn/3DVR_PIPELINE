/**
 * Where everything stands in the city park of the picture talk lesson
 * (app/stages/shaharpark.json), and what happens on each step.
 *
 * One file for the place (written by tools/build/parktalk.js), what happens
 * in it (parktalk.js) and the names hung in the air (the same tool), so the
 * three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the park's own metres: the child stands at 0 0 0 and looks along
 * -z, over a sand play area with a swing (left), a slide (middle) and a
 * see-saw (right), to a fountain at the back. An ice-cream cart stands on
 * the right, near; a gardener waters a flower bed behind it; two children
 * fly a kite on the left, near; a lady walks her dog across in front.
 */

/** What happens on each step, in step order: the name of a method in parktalk.js. */
export const ACTS = ['hello', 'swing', 'slide', 'seesaw', 'fountain', 'icecream', 'dog', 'gardener', 'kite', 'bye'];

/** The colour each name is written in: strong, and all different. */
export const PARK_COLOURS = {
  hello: '#6a2c91',
  swing: '#d6336c',
  slide: '#e8590c',
  seesaw: '#7a3fb0',
  fountain: '#1c7ed6',
  icecream: '#c2255c',
  dog: '#8a5a2b',
  gardener: '#2f8f3a',
  kite: '#d9480f',
  bye: '#6a2c91',
};

export function parkPlan() {
  /** The swing: its beam runs away from the child, so the seat swings across the view and is seen side-on. */
  const swing = { x: -4.4, z: -4.5, high: 2.2, rope: 1.7, wide: 0.2, swing: 0.6, every: 2.7 };

  /**
   * The slide, side-on to the child: its ladder on the left, a platform at
   * the top, the chute running down to the right. `ladder`, `top` and `foot`
   * are where along it (x) those are.
   */
  const slide = { x: -1.0, z: -6.0, height: 1.7, length: 3.2 };
  slide.ladder = slide.x - slide.length / 2 - 0.35;
  slide.top = slide.x - slide.length / 2 + 0.3;
  slide.foot = slide.top + slide.length - 0.6;

  /** The see-saw: its plank runs across the view; one child at each end. */
  const seesaw = { x: 1.9, z: -4.9, length: 3.0, pivot: 0.55, tilt: 12, every: 2.6 };

  /** The fountain at the back of the play area: a round stone basin, a pillar with a bowl, jets of water. */
  const fountain = { x: 0.4, z: -10.6, r: 1.9 };

  /** The ice-cream cart: its front, with the picture on it, to the child. The lady who sells stands behind it. */
  const cart = { x: 4.6, z: -4.5, long: 1.4, deep: 0.72 };
  const vendor = { x: 4.75, z: -5.25 };
  /** The boy who buys one: where he waits, and where he stands to be given it. */
  const buyer = { from: [3.05, -3.35], to: [3.6, -4.45] };
  /** Where the cone goes from her hand to his. */
  const handover = [3.98, 1.02, -4.62];

  /**
   * The dog on its lead, walked across in front of the child from the left.
   * The dog is a lesson object (it walks by its own clip); the lady walks the
   * same way at the same pace, `behind` metres back and `nearer` to the child.
   */
  const dog = {
    path: [
      { t: 0, at: [-4.8, 0, -2.85] },
      { t: 6.0, at: [0.9, 0, -2.85] },
      { t: 6.7, at: [1.15, 0, -2.85], yaw: 45, stop: true },
      { t: 60, at: [1.15, 0, -2.85], yaw: 45, stop: true },
    ],
    behind: 1.2,
    nearer: 0.42,
    stops: 6.4,
  };

  /** The flower bed on the right at the back, and the gardener who waters it, facing it. */
  const bed = { x: 5.75, z: -8.2, wide: 1.3, deep: 3.0, top: 0.24 };
  const gardener = { x: 4.75, z: -7.95 };

  /** The kite: the girl who holds its string, the boy beside her, and where in the sky it flies. */
  const kite = {
    girl: { x: -2.05, z: -3.85 },
    boy: { x: -1.2, z: -4.3 },
    sky: { x: -7.5, y: 7.0, z: -17.5, high: 11.0 },
    size: 1.4,
  };

  return { swing, slide, seesaw, fountain, cart, vendor, buyer, handover, dog, bed, gardener, kite };
}
