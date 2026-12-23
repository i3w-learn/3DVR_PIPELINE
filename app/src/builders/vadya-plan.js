/**
 * The musical instruments lesson: where everything stands, what colour it
 * is, and the second at which each thing is said.
 *
 * Numbers only, so the browser (vadyanatak.js) and the tool that writes the
 * lesson (tools/build/instruments.js) read the same ones. All in the stage's
 * own space: the class sits at 0 0 0, eyes 1.25 m up, looking along -z.
 */

export const VADYA_COLOURS = {
  page: '#ffe3c6',
  glow: '#fff4e2',
  stand: '#ffe4c2',
  standSide: '#f0b98d',
  standFoot: '#ffe4c2',
  word: '#b8215d',
  hindi: '#5a2140',
  card: '#fffaf1',
};

/** The acts, in step order. The first is the hello; each other is an instrument. */
export const ACTS = ['hello', 'tabla', 'sitar', 'harmonium', 'flute', 'guitar', 'drum', 'trumpet', 'violin', 'piano'];

export const PLACE = {
  eye: 1.25,
  /** The low round stand: its middle, its half width and half depth, and how high its top is. */
  stand: { x: 0, z: -2.5, rx: 1.62, rz: 0.8, top: 0.42 },
  /** The pale round of light behind. */
  glow: { x: 0, y: 1.42, z: -3.7, r: 2.15 },
  /** The name: one place and one letter height all through. */
  word: { z: -2.9, foot: 2.68, letter: 0.27 },
  hindi: { z: -2.9, foot: 2.24, box: 0.42 },
};

/**
 * When each thing is said, in seconds from the start of the step, for each
 * language; read off the clips themselves with loudness.py.
 *
 *   name   the instrument's name begins
 *   fact   the word that says how it is played ("hands", "blow", "sticks")
 *
 * The hello's `fact` is "musical instruments". The piano's keys are said
 * black first in all four languages, so it has `black` and `white`.
 */
export const TIMES = {
  en: {
    hello: { name: 0.45, fact: 3.0 },
    tabla: { name: 0.9, fact: 2.05 },
    sitar: { name: 0.9, fact: 2.25 },
    harmonium: { name: 0.75, fact: 2.05 },
    flute: { name: 0.95, fact: 1.85 },
    guitar: { name: 0.85, fact: 1.95 },
    drum: { name: 0.9, fact: 2.0 },
    trumpet: { name: 0.95, fact: 2.4 },
    violin: { name: 0.8, fact: 2.2 },
    piano: { name: 0.9, fact: 3.3, black: 2.3, white: 2.75 },
  },
  hi: {
    hello: { name: 0.3, fact: 2.4 },
    tabla: { name: 0.55, fact: 1.6 },
    sitar: { name: 0.55, fact: 1.8 },
    harmonium: { name: 0.65, fact: 2.4 },
    flute: { name: 0.55, fact: 2.1 },
    guitar: { name: 0.55, fact: 2.0 },
    drum: { name: 0.55, fact: 1.65 },
    trumpet: { name: 0.55, fact: 2.6 },
    violin: { name: 0.65, fact: 2.2 },
    piano: { name: 0.6, fact: 3.55, black: 2.35, white: 2.85 },
  },
  mr: {
    hello: { name: 0.2, fact: 2.7 },
    tabla: { name: 0.5, fact: 1.9 },
    sitar: { name: 0.55, fact: 2.05 },
    harmonium: { name: 0.5, fact: 3.1 },
    flute: { name: 0.5, fact: 2.0 },
    guitar: { name: 0.5, fact: 2.1 },
    drum: { name: 0.5, fact: 2.0 },
    trumpet: { name: 0.5, fact: 2.7 },
    violin: { name: 0.5, fact: 2.3 },
    piano: { name: 0.5, fact: 3.9, black: 2.05, white: 3.05 },
  },
  or: {
    hello: { name: 0.3, fact: 2.9 },
    tabla: { name: 0.65, fact: 2.0 },
    sitar: { name: 0.6, fact: 1.95 },
    harmonium: { name: 0.65, fact: 2.35 },
    flute: { name: 0.6, fact: 2.05 },
    guitar: { name: 0.6, fact: 2.05 },
    drum: { name: 0.6, fact: 1.95 },
    trumpet: { name: 0.65, fact: 2.95 },
    violin: { name: 0.65, fact: 2.4 },
    piano: { name: 0.65, fact: 3.6, black: 2.35, white: 2.95 },
  },
};

/** The second at which a step begins to put its things away for the next (steps are 7.5 s). */
export const LEAVE = 7.08;
