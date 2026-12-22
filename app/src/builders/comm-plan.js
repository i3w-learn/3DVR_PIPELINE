/**
 * Where everything stands in the old town lane (app/stages/mohallagali.json),
 * the place the means of communication lesson is taught in, and the colour
 * each word is written in.
 *
 * One file for the place (written by tools/build/communication.js), the
 * people in it (commlife.js) and the names hung in the air (the same tool), so
 * the three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the place's own space: the child stands at 0 0 0 and looks along -z,
 * down a paved lane of old houses. Each means of communication has its own
 * corner of the lane, near and in front:
 *
 *   on the left, near:   the red post box             (letter)
 *   on the right, near:  the phone booth's table      (telephone)
 *   in the middle:       the lane itself              (mobile, talking)
 *   on the left, back:   a charpai, a stool and a radio on it (radio, newspaper)
 *   on the right, back:  a television on a low cabinet, a mat before it (television)
 *   in the middle, back: a table with a computer      (computer)
 */

/** Strong and all different; none white, grey or sky blue, since they hang against the sky. */
export const COMM_COLOURS = {
  title: '#6a2c91',
  letter: '#d6336c',
  telephone: '#e8590c',
  mobile: '#1c64c4',
  radio: '#9c3d10',
  television: '#0f7f86',
  newspaper: '#5a4a9c',
  computer: '#0f8a32',
  talk: '#d99a00',
};

/**
 * What the people do on each step of the lesson, in step order: the name of
 * a method in commlife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'letter', 'telephone', 'mobile', 'radio', 'television', 'newspaper', 'computer', 'talk', 'bye'];

const deg = (d) => (d * Math.PI) / 180;

export function commPlan() {
  /** The red post box: where it stands, which way its slot faces (radians, 0 = at the child), and how high the slot is. */
  const postbox = { x: -2.35, z: -3.1, facing: deg(40), slot: 1.22 };

  /** The phone booth: a small table with the telephone on it, the caller standing at its left. */
  const booth = { x: 2.3, z: -3.0, top: 0.78, wide: 0.6, deep: 0.45 };
  /** The landline on the booth's table: its base, and where the handset lies on it. */
  const phone = { x: booth.x + 0.04, z: booth.z, y: booth.top };

  /** The charpai the grandmother sits on (its long side across the lane), and the stool with the radio by it. */
  const charpai = { x: -2.55, z: -4.75, top: 0.5, turn: 0 };
  const stool = { x: -1.5, z: -4.55, top: 0.46 };
  const radio = { x: stool.x, z: stool.z, y: stool.top, turn: deg(-20), knob: { x: 0.08, y: 0.08 } };

  /** The television on its low cabinet, turned to face the mat and, a little, the child. */
  const tv = { x: 2.85, z: -5.0, cabinet: 0.5, turn: deg(-58), screen: { up: 0.25, out: 0.2, wide: 0.34, high: 0.25 } };
  /** The mat in front of it, and where the two children sit on it. */
  const mat = { x: 1.75, z: -4.3, turn: deg(-58), long: 1.5, wide: 1.0 };

  /** The computer's table, end-on to the child; the screen on it faces left and a little towards the child. */
  const desk = { x: 0.35, z: -5.7, top: 0.74, long: 1.1, deep: 0.6 };
  const computer = { x: desk.x + 0.18, z: desk.z, y: desk.top, turn: deg(-62) };

  /** Who is in the lane, and how tall. */
  const people = { girl: 1.12, boy: 1.18, aunty: 1.54, girl2: 1.06, boy2: 1.1 };

  /** Where each stands at the start of each act (`facing` in radians: 0 looks at the child, +π/2 looks along +x). */
  const spots = {
    hello: { girl: { x: -0.4, z: -2.6, facing: deg(8) }, boy: { x: 0.42, z: -2.7, facing: deg(-8) } },
    /** She comes from the middle of the lane to the post box with a letter, and drops it in. */
    letter: { girl: { from: { x: -0.55, z: -2.2 }, x: -1.95, z: -2.72, facing: deg(-130) } },
    /** At the booth's table, side-on to the child. */
    telephone: { aunty: { x: booth.x - 0.5, z: booth.z + 0.05, facing: deg(80) } },
    /** He walks across the lane, the phone at his ear. */
    mobile: { boy: { from: { x: 1.7, z: -2.9 }, x: -1.3, z: -2.6 } },
    /** Grandmother on the charpai, cross-legged, by the radio. */
    radio: { aunty: { x: charpai.x + 0.5, z: charpai.z + 0.05, y: charpai.top, facing: deg(40) } },
    newspaper: { aunty: { x: charpai.x + 0.3, z: charpai.z + 0.05, y: charpai.top, facing: deg(20) } },
    /** Two children on the mat, cross-legged, watching. */
    television: {
      boy2: { x: mat.x - 0.2, z: mat.z - 0.35 },
      girl2: { x: mat.x + 0.18, z: mat.z + 0.3 },
    },
    /** At the computer's table, typing. */
    computer: { girl: { x: computer.x - 0.62, z: computer.z + 0.35 } },
    /** Two children face to face in the lane, talking. */
    talk: { girl: { x: -0.5, z: -2.9, facing: deg(80) }, girl2: { x: 0.42, z: -2.95, facing: deg(-80) } },
    bye: {
      row: [
        { who: 'girl2', x: -1.5, z: -2.9 },
        { who: 'girl', x: -0.75, z: -2.6 },
        { who: 'aunty', x: 0.0, z: -3.1 },
        { who: 'boy', x: 0.75, z: -2.6 },
        { who: 'boy2', x: 1.45, z: -2.9 },
      ],
    },
  };

  /** A name in the air, over where its scene is: the word in solid letters, its Hindi on a card under it. */
  const near = { word: { y: 2.3, z: -3.9, most: 0.4, widest: 2.0 }, hindi: { y: 1.84, z: -3.9, height: 0.34 } };
  const far = { word: { y: 2.5, z: -5.9, most: 0.44, widest: 2.3 }, hindi: { y: 2.02, z: -5.9, height: 0.38 } };
  const signs = {
    middle: { stand: { x: 0 }, ...near },
    post: { stand: { x: -1.75 }, ...near },
    booth: { stand: { x: 0.85 }, ...near },
    charpai: { stand: { x: -2.0 }, ...far },
    tv: { stand: { x: 2.1 }, ...far },
    desk: { stand: { x: 0.2 }, ...far },
  };

  return { postbox, booth, phone, charpai, stool, radio, tv, mat, desk, computer, people, spots, signs };
}
