/**
 * What the 3D shapes lesson is made to: where things stand, how big each solid
 * is, and the second of each step at which each word is said. Read by the
 * browser (solidplay.js, which draws and moves it all) and by the builder
 * (tools/build/solidshapes.js, which hangs the words).
 */

/** The low oval stand: `top` metres up, its middle `z` from the child. */
export const STAND = { top: 0.5, z: -2.35, wide: 1.95, deep: 0.76 };

/** Where the solid stands with a thing beside it, where the thing stands, where the child does. */
export const SPOT = { alone: -0.1, solid: -0.98, thing: 0.27, child: 1.53, z: -2.4 };

/** The five solids in the order the voice says them; measures in metres. */
export const SOLIDS = {
  cube: { color: '#e5383b', w: 0.88, h: 0.88, d: 0.88, thing: 'DICE' },
  cuboid: { color: '#1f74e0', w: 1.06, h: 0.64, d: 0.64, thing: 'GIFT BOX' },
  sphere: { color: '#f59a00', r: 0.5, thing: 'BALL' },
  cylinder: { color: '#189a55', r: 0.44, h: 0.88, thing: 'DRUM' },
  cone: { color: '#8b3fd1', r: 0.47, h: 1.04, thing: 'PARTY HAT' },
};
export const KINDS = Object.keys(SOLIDS);

/**
 * When each thing is said, in seconds into its step, heard off each language's
 * own clip. `two` is where the second sentence begins ("A dice is a cube"),
 * `three` the third.
 */
export const CUES = {
  hello: {
    en: { hold: 4.2 }, hi: { hold: 3.64 }, mr: { hold: 4.29 }, or: { hold: 5.51 },
  },
  cube: {
    en: { two: 1.85, three: 3.4 }, hi: { two: 1.62, three: 3.02 }, mr: { two: 1.78, three: 3.93 }, or: { two: 1.32, three: 3.32 },
  },
  cuboid: {
    en: { two: 1.75, three: 4.3 }, hi: { two: 1.53, three: 3.7 }, mr: { two: 2.37, three: 5.46 }, or: { two: 2.22, three: 5.58 },
  },
  sphere: {
    en: { two: 1.55, three: 3.1, roll: 4.75, bounce: 5.75 }, hi: { two: 1.41, three: 3.07, roll: 4.85, bounce: 6.2 },
    mr: { two: 1.5, three: 2.83, roll: 4.75, bounce: 6.1 }, or: { two: 1.44, three: 3.36, roll: 5.3, bounce: 6.5 },
  },
  cylinder: {
    en: { two: 1.7, top: 4.0, bottom: 5.3 }, hi: { two: 1.87, top: 4.5, bottom: 5.6 },
    mr: { two: 2.68, top: 5.1, bottom: 6.3 }, or: { two: 1.66, top: 4.0, bottom: 5.3 },
  },
  cone: {
    en: { two: 1.75, base: 3.8, tip: 5.2 }, hi: { two: 1.65, base: 3.7, tip: 5.0 },
    mr: { two: 1.92, base: 4.9, tip: 6.25 }, or: { two: 1.35, base: 3.7, tip: 4.85 },
  },
  bye: {
    en: { names: [0.5, 0.88, 1.75, 2.35, 3.05], all: 3.95 }, hi: { names: [0.31, 0.87, 1.54, 2.2, 2.78], all: 3.66 },
    mr: { names: [0.2, 1.32, 2.45, 3.15, 4.4], all: 5.45 }, or: { names: [0.32, 1.14, 2.12, 2.8, 3.6], all: 4.6 },
  },
};
export const ACTS = Object.keys(CUES);
