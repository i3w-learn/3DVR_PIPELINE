/**
 * Where everything stands at the town bus stand (app/stages/busadda.json),
 * the place the magic words lesson is taught in, and the colour each word is
 * written in.
 *
 * One file for the place (written by tools/build/magicwords.js), the people
 * in it (mannerslife.js) and the names hung in the air (the same tool), so
 * the three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the place's own space: the child sits at 0 0 0 and looks along -z.
 * The bus stand of a small town, paved from wall to wall. In front, a little
 * to the right, is a sweet stall: a wooden counter set end-on to the child,
 * the shopkeeper behind it on the right, a customer in front of it on the
 * left, so the child sees both side-on and the sweet go across. Behind is the
 * bus stop's shelter, and on the left the town bus stands with its door open,
 * which the children queue at.
 */

/** Strong and all different; none white, grey or sky blue, since they hang against the sky. */
export const MANNERS_COLOURS = {
  title: '#6a2c91',
  hello: '#e8590c',
  namaste: '#d99a00',
  please: '#d6336c',
  thanks: '#0f8a32',
  sorry: '#1c64c4',
  excuse: '#9c3d10',
  turn: '#0f7f86',
};

/**
 * What the people do on each step of the lesson, in step order: the name of
 * a method in mannerslife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'hi', 'namaste', 'please', 'thanks', 'sorry', 'excuse', 'turn', 'bye'];

export function mannersPlan() {
  /** The sweet counter: a wooden table turned end-on, its middle and how high its top is. */
  const counter = { x: 1.45, z: -3.55, top: 0.8, wide: 1.042, long: 1.773 };
  /**
   * The bus on the left, its nose towards the child, and its front door on
   * the side facing the stand: where its middle is, how high the step up,
   * and the open doorway (`side` is the face of the bus it is in, `wide` and
   * `high` its size).
   */
  const bus = { x: -4.3, z: -6.55, facing: 0, door: { x: -3.2, z: -3.35, step: 0.36, side: -3.225, wide: 0.82, high: 1.8 } };

  /** Who is in the lane, and how tall. */
  const people = { girl: 1.12, boy: 1.18, aunty: 1.54, girl2: 1.06, boy2: 1.1 };

  const facing = (deg) => (deg * Math.PI) / 180;
  /** Where each stands at the start of each act (`facing` in radians: 0 looks at the child, +π/2 looks along +x). */
  const spots = {
    hello: { girl: { x: -0.4, z: -2.6, facing: facing(8) }, boy: { x: 0.42, z: -2.7, facing: facing(-8) } },
    hi: {
      girl: { x: -0.75, z: -2.8, facing: facing(62) },
      boy: { from: { x: 2.9, z: -2.1 }, x: 0.15, z: -2.75, facing: facing(-62) },
    },
    namaste: { girl: { x: -0.6, z: -2.8, facing: facing(62) }, aunty: { x: 0.35, z: -3.0, facing: facing(-62) } },
    /** At the counter: she in front of it on the left, the shopkeeper behind it on the right. */
    shop: {
      girl: { x: counter.x - counter.wide / 2 - 0.36, z: counter.z + 0.05, facing: facing(78) },
      aunty: { x: counter.x + counter.wide / 2 + 0.34, z: counter.z - 0.05, facing: facing(-78) },
    },
    sorry: {
      girl: { x: -0.55, z: -2.75, facing: facing(25) },
      boy: { from: { x: 2.7, z: -2.25 }, x: -0.05, z: -2.85, facing: facing(-70) },
    },
    /** Two children chatting in the gap between the bus and the counter; the boy comes from the bus shelter behind them. */
    excuse: {
      girl2: { x: -0.95, z: -3.15, facing: facing(80), aside: -1.55 },
      boy2: { x: -0.05, z: -3.15, facing: facing(-80), aside: 0.55 },
      boy: { from: { x: -0.5, z: -6.3 }, x: -0.5, z: -2.35, wait: -4.05, facing: 0 },
    },
    /** Four in a line at the door of the bus, the first at the door. */
    turn: { line: [-2.55, -1.85, -1.15, -0.45], z: bus.door.z, facing: facing(-90) },
    bye: {
      row: [
        { who: 'girl2', x: -2.2, z: -3.05 },
        { who: 'girl', x: -1.4, z: -2.8 },
        { who: 'aunty', x: -0.55, z: -3.25 },
        { who: 'boy', x: 0.2, z: -2.8 },
        { who: 'boy2', x: 0.85, z: -2.35 },
      ],
    },
  };

  /** A name in the air, over where its scene is: the word in solid letters, its Hindi on a card under it. */
  const word = { y: 2.42, z: -4.6, most: 0.42, widest: 2.3 };
  const hindi = { y: 1.92, z: -4.6, height: 0.36 };
  const signs = {
    middle: { stand: { x: -0.15 }, word, hindi },
    shop: { stand: { x: counter.x - 0.75 }, word, hindi },
    bus: { stand: { x: -1.3 }, word, hindi },
  };

  return { counter, bus, people, spots, signs };
}
