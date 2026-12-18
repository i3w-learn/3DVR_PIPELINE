/**
 * Where everything stands on the village ground (app/stages/gaonmaidan.json),
 * the place the action words lesson is taught in, and the colour each word is
 * written in.
 *
 * One file for the place (written by tools/build/actionwords.js), the people
 * in it (actionlife.js) and the names hung in the air (the same tool), so the
 * three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the place's own space: the child stands at 0 0 0 and looks along -z.
 * The open ground at the edge of a village, of bare red earth with two white
 * lime lines across it, the lane children race in. On the left a village pond
 * with a duck on it; on the right a big old tree on a round stone platform,
 * with a rope cot in its shade. Houses and mud walls close it all round.
 */

/** Strong and all different; none white, grey or sky blue, since they hang against the sky. */
export const ACTION_COLOURS = {
  title: '#6a2c91',
  run: '#e8590c',
  jump: '#d6336c',
  walk: '#0f7f86',
  clap: '#d99a00',
  wave: '#1c64c4',
  swim: '#1d6fa8',
  fly: '#9c3d10',
  eat: '#0f8a32',
  sleep: '#5b3fa0',
  read: '#b0306a',
};

/**
 * What the people do on each step of the lesson, in step order: the name of
 * a method in actionlife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'run', 'jump', 'walk', 'clap', 'wave', 'swim', 'fly', 'eat', 'sleep', 'read', 'bye'];

export function actionPlan() {
  /** The pond on the left: its middle, its size (as waterbody takes it), and the height of the water. */
  const pond = { x: -5.9, z: -5.6, radius: 2.3, stretch: 1.55, level: 0.078 };
  /** The old tree on the right, and the round stone platform (chabutra) round its foot. */
  const tree = { x: 5.0, z: -6.2 };
  const platform = { x: 4.4, z: -5.25, radius: 1.5, top: 0.46 };
  /** The rope cot in the shade, its long side to the child: middle, and how high the webbing is. */
  const cot = { x: 2.25, z: -3.75, top: 0.44, facing: 0 };
  /** The racing lane: the two lime lines across the ground, and the line the runner keeps to. */
  const lane = { near: -2.2, far: -3.15, z: -2.7, mid: -0.3, long: 9.4, from: -3.6, to: 4.2 };

  /** Who is on the ground, and how tall. */
  const people = { boy: 1.18, girl: 1.1, boy2: 1.12, girl2: 1.06 };

  const facing = (deg) => (deg * Math.PI) / 180;
  /** Where each stands (`facing` in radians: 0 looks at the child, +π/2 looks along +x). */
  const spots = {
    hello: { girl: { x: -0.45, z: -2.9, facing: facing(8) }, boy: { x: 0.45, z: -3.0, facing: facing(-8) } },
    run: { boy: { from: { x: lane.from, z: lane.z }, to: { x: lane.to, z: lane.z }, back: { x: 0.3, z: lane.z } } },
    jump: { girl: { x: 0, z: -3.0, facing: 0 } },
    walk: { boy: { from: { x: 3.6, z: -2.85 }, to: { x: -2.4, z: -2.85 } } },
    clap: {
      row: [
        { who: 'girl2', x: -1.25, z: -3.25 },
        { who: 'girl', x: -0.42, z: -2.95 },
        { who: 'boy', x: 0.42, z: -2.95 },
        { who: 'boy2', x: 1.25, z: -3.25 },
      ],
    },
    wave: { girl: { x: 0.05, z: -2.75, facing: 0 } },
    eat: { boy: { x: 0, z: -2.8, facing: facing(10) } },
    /** On the cot, on his back, his head at the left end (nearer the middle of the view). */
    sleep: { boy: { x: cot.x + 0.58, z: cot.z - 0.02 } },
    /** On the front of the platform, cross-legged, a book on her knees, turned a little to the child. */
    read: { girl: { x: platform.x - 0.75, z: platform.z + 0.88, facing: facing(-80) } },
    bye: {
      row: [
        { who: 'girl2', x: -1.3, z: -3.2 },
        { who: 'girl', x: -0.45, z: -2.9 },
        { who: 'boy', x: 0.42, z: -2.95 },
        { who: 'boy2', x: 1.25, z: -3.25 },
      ],
    },
  };

  /** A name in the air over its scene: the word in solid letters, the sentence on a white card, its Hindi on a yellow card. */
  const word = { y: 2.6, z: -4.7, most: 0.42, widest: 2.3 };
  const sentence = { y: 2.08, z: -4.7, height: 0.38 };
  const hindi = { y: 1.66, z: -4.7, height: 0.34 };
  const signs = {
    middle: { stand: { x: 0 }, word, sentence, hindi },
    pond: { stand: { x: -3.7 }, word, sentence, hindi },
    /** Under the tree the child stands nearer (NEAR_TREE in the tool), so these names stand further back and turn to face them. */
    tree: { stand: { x: 3.0 }, word: { ...word, z: -5.3 }, sentence: { ...sentence, z: -5.3 }, hindi: { ...hindi, z: -5.3 }, turn: -22 },
  };

  return { pond, tree, platform, cot, lane, people, spots, signs };
}
