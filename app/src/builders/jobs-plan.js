/**
 * The "people at work" lesson in numbers: the place (app/stages/kaamghar.json),
 * who the five workers and the two children are, and at what second of each
 * step each thing happens, in each language.
 *
 * One file for the words (hung by tools/build/jobs.js) and for the play
 * (jobslife.js), so the two cannot drift apart. Numbers only, so the browser
 * and the tool can both read it.
 *
 * All in metres: the child's eyes are at 0 1.25 0 and look along -z. One low
 * oval stand lies across in front of them, with a pale round of light behind.
 * Everything that moves goes from side to side over the stand, never at the
 * child. The words hang in one place, over everybody's heads.
 */

export const JOBS_COLOURS = {
  page: '#a9d8e2',
  light: '#e2f5f3',
  stand: '#f7e7c4',
  standSide: '#e3c48f',
  word: '#bb3412',
  ink: '#7a2410',
  card: '#fffaf0',
};

/** What happens on each step, in step order. */
export const ACTS = ['hello', 'doctor', 'stethoscope', 'teacher', 'book', 'postman', 'letters', 'farmer', 'tractor', 'firefighter', 'engine'];

export const FOLK = {
  doctor: {
    leg: 0.63, torso: 0.52, head: 0.215, wide: 0.165, arm: 0.6, dress: 'coat', hair: 'short',
    skin: '#d39a6c', locks: '#22130c', top: '#ffffff', bottom: '#3d5a80', trim: '#4a90d9', shoe: '#3a2a20', brows: '#22130c', seed: 1.3,
  },
  teacher: {
    leg: 0.6, torso: 0.5, head: 0.21, wide: 0.15, arm: 0.58, dress: 'saree', hair: 'bun',
    skin: '#dba274', locks: '#2a1710', top: '#7d3fb0', blouse: '#f0a11e', trim: '#f7c531', ribbon: '#fff6e6', shoe: '#8a5230',
    bindi: '#c8102e', earrings: '#f7c531', glasses: '#3a2414', seed: 3.4,
  },
  postman: {
    leg: 0.61, torso: 0.51, head: 0.21, wide: 0.165, arm: 0.6, dress: 'uniform', hair: 'short', hat: 'cap',
    skin: '#c98d5e', locks: '#22130c', top: '#cda25c', bottom: '#b98d4a', trim: '#b98d4a', shoe: '#3a2a20',
    moustache: { color: '#22130c' }, brows: '#22130c', seed: 2.1,
  },
  farmer: {
    leg: 0.58, torso: 0.49, head: 0.21, wide: 0.165, arm: 0.58, dress: 'farmer', hair: 'short', hat: 'turban',
    skin: '#b87a4c', locks: '#22130c', top: '#fdf3d8', bottom: '#fffaf0', trim: '#d8392b', shoe: '#7a4a28',
    moustache: { color: '#22130c', big: true }, brows: '#22130c', seed: 4.6,
  },
  firefighter: {
    leg: 0.6, torso: 0.51, head: 0.21, wide: 0.168, arm: 0.6, dress: 'turnout', hair: 'short', hat: 'helmet',
    skin: '#d6a077', locks: '#22130c', top: '#34456b', bottom: '#34456b', trim: '#f3efdc', shoe: '#22242c', boots: '#f2b62c', brows: '#22130c', seed: 5.2,
  },
  boy: {
    leg: 0.25, torso: 0.3, head: 0.19, wide: 0.11, arm: 0.33, dress: 'tee', hair: 'boy',
    skin: '#dba274', locks: '#22130c', top: '#2e9e4f', bottom: '#2c3f6b', trim: '#f7e04a', shoe: '#e8453a', seed: 6.7,
  },
  girl: {
    leg: 0.27, torso: 0.31, head: 0.19, wide: 0.105, arm: 0.34, dress: 'frock', hair: 'plaits',
    skin: '#dfa97c', locks: '#2a1710', top: '#f7a81b', trim: '#ffffff', ribbon: '#e8453a', shoe: '#e8453a', seed: 0.4,
  },
};

export const PLACE = {
  /** How high the stand is, and its oval. */
  floor: 0.236,
  stand: { x: 0, z: -2.8, rx: 3.7, rz: 1.2 },
  /** The round of light behind it. */
  light: { y: 1.42, z: -4.6, r: 2.05 },
  /** Where the words hang: the foot of the English and of the card under it. */
  words: { z: -2.95, english: 2.436, card: 2.105, cap: 0.205, cardTall: 0.285 },
};

/**
 * The second a word is spoken at in each language's clip, read off the clips
 * with loudness.py. `name` is the word that hangs on the step; the others are
 * what is acted. A word cannot stand before what it names is in the picture,
 * so the vehicles' names wait for about a second at the soonest.
 */
export const WORDS = {
  hello: { en: { all: 1.4, name: 2.25, tools: 4.5 }, hi: { all: 1.55, name: 2.4, tools: 4.7 }, mr: { all: 2.2, name: 3.6, tools: 6.65 }, or: { all: 2.3, name: 3.6, tools: 6.6 } },
  doctor: { en: { name: 1.0 }, hi: { name: 0.6 }, mr: { name: 0.65 }, or: { name: 1.0 } },
  stethoscope: { en: { name: 2.7, listens: 1.2 }, hi: { name: 0.9, listens: 2.1 }, mr: { name: 0.8, listens: 2.1 }, or: { name: 1.3, listens: 3.0 } },
  teacher: { en: { name: 1.15 }, hi: { name: 0.6 }, mr: { name: 0.6 }, or: { name: 1.0 } },
  book: { en: { name: 1.75 }, hi: { name: 1.1 }, mr: { name: 1.1 }, or: { name: 1.1 } },
  postman: { en: { name: 1.1 }, hi: { name: 0.8 }, mr: { name: 0.6 }, or: { name: 1.1 } },
  letters: { en: { name: 1.7 }, hi: { name: 1.1 }, mr: { name: 1.1 }, or: { name: 1.3 } },
  farmer: { en: { name: 1.05 }, hi: { name: 0.6 }, mr: { name: 0.75 }, or: { name: 0.95 } },
  tractor: { en: { name: 2.6 }, hi: { name: 1.1 }, mr: { name: 1.4 }, or: { name: 1.2 } },
  firefighter: { en: { name: 1.1 }, hi: { name: 0.6 }, mr: { name: 0.6 }, or: { name: 1.0 } },
  engine: { en: { name: 2.9 }, hi: { name: 1.4 }, mr: { name: 1.3 }, or: { name: 1.2 } },
};
