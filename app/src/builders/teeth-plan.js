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
 * -z, into the clinic. The room has four walls; none throws a shadow, so the
 * sun comes in over the one behind the child.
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

/** How long a walk of so many metres takes: the pace and the easing of app/src/behaviours/travel.js. */
export function walkSeconds(metres) {
  const PACE = 1.7, EASE = 0.7;
  return metres < 0.01 ? 0 : metres / PACE + Math.min(EASE, metres / PACE);
}

export function teethPlan() {
  /** The room: its floor runs from `near` (behind the child) to the back wall. High enough that the names in the air (their tops at 3.05) hang clear under the ceiling. */
  const room = { left: -3.4, right: 3.4, back: -5.6, near: 2.6, high: 3.35 };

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

  /** The window in the far wall, left of the chair: low enough that the names hang over it and not across it. */
  const window = { x: -1.55, w: 1.7, low: 1.1, h: 1.05 };

  /**
   * The posters on the walls (`turn` in radians: 0 faces the child). What each shows is POSTERS in teethlife.js.
   * All hang below 2 m: from where the child stands, the names in the air cover the far wall above that.
   */
  const posters = [
    { kind: 'smile', x: 0.72, y: 1.6, z: room.back + 0.03, turn: 0, w: 0.62, h: 0.78 },
    { kind: 'tall', x: 1.62, y: 1.6, z: room.back + 0.03, turn: 0, w: 0.62, h: 0.78 },
    { kind: 'twice', x: room.left + 0.03, y: 1.62, z: -3.95, turn: deg(90), w: 0.66, h: 0.82 },
    { kind: 'food', x: room.right - 0.03, y: 1.75, z: -2.55, turn: deg(-90), w: 0.72, h: 0.9 },
    { kind: 'tall', x: room.left + 0.03, y: 1.7, z: 0.4, turn: deg(90), w: 0.76, h: 0.95 },
    { kind: 'smile', x: room.right - 0.03, y: 1.75, z: 0.4, turn: deg(-90), w: 0.76, h: 0.95 },
    { kind: 'smile', x: -1.9, y: 1.65, z: room.near - 0.03, turn: deg(180), w: 0.76, h: 0.95 },
    { kind: 'food', x: 1.9, y: 1.65, z: room.near - 0.03, turn: deg(180), w: 0.76, h: 0.95 },
  ];

  /** The toys: a shelf of them and a rocking horse far left (the tool stands them there), and balloons on strings far right (drawn in teethlife.js). */
  const toys = { shelf: { x: room.left + 0.2, z: -4.98 }, horse: { x: -2.5, z: -4.05 }, balloons: { x: 3.0, z: -3.85 } };

  /** Where the families wait: a sofa against the right wall beside the child (drawn in teethlife.js), and the door in the wall behind (both drawn in teethlife.js). */
  const sofa = { x: room.right - 0.5, z: 0.4, facing: deg(-90), wide: 1.8 };
  const door = { x: 0, z: room.near - 0.02, wide: 1.0, high: 2.1 };

  /**
   * Where the child stands on each step (x, z): they are walked to what the
   * step is about, so it is big and in the middle and not small and across
   * the room. The whole room for hello and goodbye; a step in for the big
   * model of the teeth and the apple; at the basin for brushing and rinsing;
   * at the counter for the big brush, the sweets and the fruit; at the chair
   * for the dentist.
   */
  // Brushing (at the basin, left), the big brush on the model (right) and rinsing (the basin again) come one after
  // the other, so the child is slid from side to side three times running. With the basin's place at -1.3 and the
  // big brush watched from the counter's (1.3), each slide was 2.6 metres; now they are 1.8, 1.8 and 2.1. The big
  // brush is watched from `brush`, a step left of the counter's place: any further left and the dentist stands
  // in front of the model she is brushing.
  const SPOTS = { room: [0, 0], model: [0.5, -0.5], basin: [-0.8, -0.5], brush: [1.0, -0.6], counter: [1.3, -0.7], chair: [0, -1.5] };
  const stands = {
    hello: SPOTS.room, milk: SPOTS.model, front: SPOTS.model, back: SPOTS.model, brush: SPOTS.basin, updown: SPOTS.brush,
    rinse: SPOTS.basin, sweets: SPOTS.counter, fruit: SPOTS.counter, dentist: SPOTS.chair, bye: SPOTS.room,
  };
  /** How long the walk to each step's place takes, in seconds, from the step before it: what happens on the step waits that long, as the voice does. */
  const walks = {};
  ACTS.forEach((act, i) => {
    const from = stands[ACTS[i - 1]] ?? stands[act];
    walks[act] = walkSeconds(Math.hypot(stands[act][0] - from[0], stands[act][1] - from[1]));
  });
  /** How high the child's eyes are. */
  const eye = 1.15;

  return { room, basin, bench, jaw, tooth, plate, chair, people, spots, signs, window, posters, toys, sofa, door, stands, walks, eye };
}
