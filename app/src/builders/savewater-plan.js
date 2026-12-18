/**
 * Where everything stands in the courtyard of the save-water lesson
 * (app/stages/aangannal.json), and the colour each word is written in.
 *
 * One file for the place (written by tools/build/savewater.js), the life in
 * it (savewaterlife.js) and the names hung in the air (the same tool), so the
 * three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * All in the place's own space: the child sits at 0 0 0 and looks along -z.
 * The inner courtyard of a town house, open to the sky, its floor of red
 * oxide: a tap on a brick post over a cement washing place on the left, the
 * kitchen platform along the wall on the right, a wash tub on a low stool at
 * the back under the clothes line, pots of plants by the left wall, and a
 * green and a blue dustbin near the child on the right.
 */

/** Strong and all different; none white, grey or sky blue, since they hang against the sky. */
export const WATER_COLOURS = {
  title: '#1565c0',
  drink: '#0b8a8a',
  cook: '#d9480f',
  bathe: '#7b2cbf',
  wash: '#c2255c',
  plants: '#2b8a3e',
  close: '#e03131',
  drip: '#9c3d10',
  bucket: '#1c7ed6',
  bins: '#5c940d',
  save: '#1565c0',
};

/**
 * What happens on each step of the lesson, in step order: the name of a
 * method in savewaterlife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'drink', 'cook', 'bathe', 'wash', 'plants', 'close', 'drip', 'bucket', 'bins', 'save'];

const deg = (d) => (d * Math.PI) / 180;

export function waterPlan() {
  /** The courtyard: its floor, and the walls round it (the left one low, a single storey, so the sun reaches in). */
  const yard = { left: -4.2, right: 3.4, back: -6.8, front: 2.6, high: 6.2, low: 3.2, front_high: 2.3 };

  /**
   * The washing place: a cement floor a hand high with a lip round it, and
   * the brick post the tap stands out of. The tap's spout points along +x;
   * `mouth` is where the water leaves it, `knob` the handle on top.
   */
  const wash = { x0: -1.95, x1: -0.55, z0: -3.65, z1: -2.25, top: 0.07 };
  const post = { x: -1.42, z: -3.0, wide: 0.24, high: 0.95 };
  const tap = { mouth: [-1.2, 0.74, -3.0], knob: [-1.3, 0.86, -3.0], neck: [-1.3, 0.8, -3.0] };

  /** A plastic bucket: how high, and its radius at the rim and at the foot. Where it stands is the step's. */
  const bucket = { high: 0.34, top: 0.15, foot: 0.115, under: [tap.mouth[0], tap.mouth[2]] };

  /** The kitchen platform against the right wall, its top, and the stove on it with a pot. */
  const kitchen = { x0: 2.8, x1: 3.4, z0: -4.7, z1: -2.5, top: 0.84 };
  const stove = { x: 3.08, z: -3.62, high: 0.09 };
  const pot = { x: stove.x, z: stove.z, r: 0.13, high: 0.15 };
  const jugRest = [2.98, -3.12];

  /** The wash tub on its low stool, at the back. */
  const stool = { x: 0.35, z: -4.4, high: 0.45 };
  const tub = { x: stool.x, z: stool.z, r: 0.31, high: 0.26 };

  /** Two pots of plants by the left wall: the one watered from the can, and the one watered from the mug. */
  const plants = [
    { x: -2.72, z: -2.0, high: 0.39 },
    { x: -2.72, z: -2.95, high: 0.39 },
  ];

  /** The two dustbins, near the child on the right: green for what rots, blue for what does not. */
  const bins = { x: 1.62, green: -2.25, blue: -2.8, r: 0.16, high: 0.46 };

  /** Who is in the courtyard, and how tall. */
  const people = { girl: 1.12, mother: 1.52 };

  /** Where each stands on each step (`facing` in radians: 0 looks at the child, +π/2 looks along +x). */
  const spots = {
    hello: { girl: { x: -0.25, z: -2.55, facing: deg(6) }, mother: { x: 0.65, z: -2.95, facing: deg(-8) } },
    drink: { girl: { x: -0.97, z: -2.86, facing: deg(-100) } },
    cook: { mother: { x: 2.33, z: -3.5, facing: deg(96) } },
    bathe: { girl: { x: -1.08, z: -2.6, facing: deg(28) }, bucket: [-0.74, -2.42] },
    wash: { mother: { x: tub.x, z: tub.z - 0.6, facing: 0 } },
    plants: { girl: { x: -2.1, z: -1.95, facing: deg(-88) } },
    close: { girl: { from: { x: 0.55, z: -1.85 }, x: -0.97, z: -2.86, facing: deg(-100) } },
    drip: { mother: { from: { x: 0.7, z: -2.3 }, x: -0.78, z: -2.9, facing: deg(-98) } },
    bucket: {
      mother: { x: -0.8, z: -2.88, facing: deg(-100) },
      girl: { x: -2.07, z: -2.55, facing: deg(-120) },
      bucket: [-2.33, -2.3],
      hoseEnd: [-2.55, -4.35],
    },
    bins: { girl: { x: 1.02, z: bins.green, facing: deg(90) }, then: { x: 1.02, z: bins.blue } },
    save: { girl: { x: -0.3, z: -2.6, facing: deg(8) }, mother: { x: 0.55, z: -2.95, facing: deg(-10) } },
  };

  /** A name in the air, over where its scene is: the word in solid letters, its Hindi on a card under it. */
  const word = { y: 2.5, z: -4.9, most: 0.42, widest: 2.3 };
  const hindi = { y: 1.98, z: -4.9, height: 0.34 };
  const signs = {
    middle: { stand: { x: 0.1 }, word, hindi },
    tap: { stand: { x: -1.0 }, word, hindi },
    kitchen: { stand: { x: 1.9 }, word, hindi },
    plants: { stand: { x: -1.6 }, word, hindi },
    bins: { stand: { x: 1.0 }, word, hindi },
  };

  return { yard, wash, post, tap, bucket, kitchen, stove, pot, jugRest, stool, tub, plants, bins, people, spots, signs };
}
