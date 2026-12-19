/**
 * Where everything stands in the children's tooth clinic
 * (app/stages/dantclinic.json), the place the our-teeth lesson is taught in,
 * and the colour each word is written in.
 *
 * One file for the place (written by tools/build/ourteeth.js), what happens
 * in it (teethlife.js) and the names hung in the air (the same tool), so the
 * three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the place's own space: the child stands at 0 0 0 and looks along
 * -z, into the clinic. The fourth wall, behind the child, is left open.
 *
 *   on the left:   a counter with a white basin and a mirror over it, where the girl brushes and rinses
 *   in the middle: the dentist's chair, its lamp on an arm over it
 *   on the right:  a counter with a big model of teeth, a friendly tooth, and a plate (sweets, then fruit)
 */

/** Strong and all different; none white or pale, since the walls are pale. */
export const TEETH_COLOURS = {
  title: '#1c64c4',
  milk: '#d6336c',
  front: '#e8590c',
  back: '#7a3fb0',
  brush: '#0f8a32',
  updown: '#0f7f86',
  rinse: '#2f6fd0',
  sweets: '#c2255c',
  fruit: '#2f8f3a',
  dentist: '#5a4a9c',
  smile: '#d6332b',
};

/**
 * What happens on each step of the lesson, in step order: the name of a
 * method in teethlife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'milk', 'front', 'back', 'brush', 'updown', 'rinse', 'sweets', 'fruit', 'dentist', 'bye'];

const deg = (d) => (d * Math.PI) / 180;

export function teethPlan() {
  /** The room: its floor runs from `near` (behind the child) to the back wall. */
  const room = { left: -3.4, right: 3.4, back: -5.6, near: 2.6, high: 3.0 };

  /** The basin counter, against the left wall: a cabinet, a white bowl on top, a tap, and a mirror over it. */
  const basin = {
    from: -3.15, to: -1.85, deep: 0.56, top: 0.72,
    bowl: { x: -3.05, z: -2.5, r: 0.2, tall: 0.13 },
    mirror: { z: -2.5, low: 1.0, high: 1.62, wide: 0.7 },
  };

  /** The counter on the right, and what stands on it. */
  const bench = { x: 2.05, z: -2.55, wide: 1.25, deep: 1.35, top: 0.8 };
  /** The big model of the teeth: `wide` is how wide the arch is. It faces the child. */
  const jaw = { x: 1.8, z: -2.72, wide: 0.62, facing: deg(-34) };
  /** The friendly tooth, standing on the counter near the front. */
  const tooth = { x: 2.42, z: -2.12, tall: 0.52, facing: deg(-45) };
  /** The plate the sweets and then the fruit are on. */
  const plate = { x: 1.55, z: -2.12, r: 0.2 };

  /** The dentist's chair, in the middle at the back, turned a little to the child; its lamp on an arm over the face. */
  const chair = { x: -0.1, z: -4.05, facing: deg(22), seat: 0.52, lamp: { up: 1.85, out: 0.55 } };

  /** The people, how tall, and where each stands (`facing` in radians: 0 looks at the child, +π/2 looks along +x). */
  const people = { girl: 1.1, dentist: 1.62 };
  const spots = {
    hello: { girl: { x: -0.45, z: -2.55, facing: deg(8) }, dentist: { x: 0.65, z: -3.0, facing: deg(-12) } },
    /** At the basin, side-on to the child, looking into the mirror. */
    basin: { x: -2.5, z: -2.5, facing: deg(-90) },
    /** In the middle, near, with an apple. */
    eat: { x: -0.2, z: -2.35, facing: deg(12) },
    /** At the near end of the counter, side-on, the big model of teeth in front of her. */
    demo: { x: 1.1, z: -2.6, facing: deg(80) },
    /** Beside the chair, looking into the girl's mouth. */
    check: { x: 0.68, z: -3.85, facing: deg(-78) },
    /** Watching from beside the counter while the friendly tooth is sad and glad. */
    watch: { x: 0.3, z: -3.15, facing: deg(62) },
  };

  /** A name in the air: the word in solid letters, its Hindi on a card under it. */
  const word = { y: 2.55, z: -4.4, most: 0.4, widest: 2.0 };
  const hindi = { y: 2.08, z: -4.4, height: 0.32 };
  const signs = {
    middle: { stand: { x: 0 }, word, hindi },
    left: { stand: { x: -1.45 }, word, hindi },
    right: { stand: { x: 1.5 }, word, hindi },
  };

  return { room, basin, bench, jaw, tooth, plate, chair, people, spots, signs };
}
