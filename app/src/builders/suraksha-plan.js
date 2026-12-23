/**
 * The home safety lesson in numbers: the place (app/stages/safehome.json),
 * who is at home, and at what second of each step the voice says what, in
 * each language.
 *
 * One file for the words (hung by tools/build/homesafety.js) and for the
 * play (surakshaplay.js), so the two cannot drift apart. Numbers only, so
 * the browser and the tool can both read it.
 *
 * All in metres: the child's eyes are at 0 1.25 0 and look along -z. One low
 * oval stand lies in front of them, and behind it a pale house of light: we
 * are at home, on every step. The words hang in one place, over every head.
 */

export const SAFE_COLOURS = {
  page: '#a9d9cd',
  light: '#e6f6f0',
  stand: '#f6e6c6',
  standSide: '#dfc08c',
  word: '#c0341a',
  ink: '#7a2410',
  card: '#fffaf0',
};

/** What happens on each step, in step order: the name of a method in surakshaplay.js. */
export const ACTS = ['hello', 'iron', 'socket', 'knife', 'scissors', 'medicine', 'balcony', 'wet', 'bye'];

export const FOLK = {
  mummy: {
    leg: 0.6, torso: 0.49, head: 0.21, wide: 0.15, arm: 0.6, dress: 'saree', hair: 'bun',
    skin: '#dba274', locks: '#2a1710', top: '#e0387f', blouse: '#f0a11e', trim: '#f7c531', ribbon: '#fff6e6', shoe: '#8a5230',
    bindi: '#c8102e', earrings: '#f7c531', brows: '#2a1710', seed: 3.4,
  },
  papa: {
    leg: 0.62, torso: 0.5, head: 0.212, wide: 0.165, arm: 0.6, dress: 'shirt', hair: 'short',
    skin: '#cf9566', locks: '#22130c', top: '#3f8fdc', bottom: '#40507a', trim: '#e9f3fb', shoe: '#3a2a20',
    moustache: { color: '#22130c' }, brows: '#22130c', seed: 1.3,
  },
  boy: {
    leg: 0.33, torso: 0.34, head: 0.21, wide: 0.125, arm: 0.4, dress: 'tee', hair: 'boy',
    skin: '#dba274', locks: '#22130c', top: '#2e9e4f', bottom: '#2c3f6b', trim: '#f7e04a', shoe: '#e8453a', brows: '#22130c', seed: 6.7,
  },
};

export const PLACE = {
  /** How high the stand is, and its oval. It goes a long way back, so a wet floor on it can be seen. */
  floor: 0.3,
  stand: { x: 0, z: -2.85, rx: 2.75, rz: 1.5 },
  /** The house of light behind it: how far, half its width, and how high its eaves and its top are. */
  house: { z: -5.2, half: 3.75, eaves: 2.75, top: 5.1, over: 0.6 },
  /** Where the words hang: the foot of the English and of the card under it. */
  words: { z: -2.6, english: 2.47, card: 2.095, cap: 0.235, cardTall: 0.3 },
};

/**
 * The second each thing is said at in each language's clip, read off the
 * clips with loudness.py. `name` is when the word is hung up; `two` and
 * `three` are where the second and third sentences begin; `end` is the last
 * sound. The others are the words that are acted.
 */
export const WORDS = {
  hello: { en: { name: 1.6, two: 1.45, end: 3.45 }, hi: { name: 2.1, two: 2.0, end: 5.65 }, mr: { name: 2.3, two: 2.2, end: 6.1 }, or: { name: 2.2, two: 2.1, end: 5.45 } },
  iron: { en: { name: 0.9, two: 1.95, hot: 2.75, three: 3.6, end: 4.9 }, hi: { name: 1.0, two: 2.95, hot: 3.7, three: 5.1, end: 7.3 }, mr: { name: 1.1, two: 2.4, hot: 3.2, three: 4.4, end: 7.35 }, or: { name: 1.0, two: 2.8, hot: 3.8, three: 4.95, end: 6.95 } },
  socket: { en: { name: 0.95, two: 2.1, end: 4.05 }, hi: { name: 0.9, two: 2.2, end: 4.45 }, mr: { name: 0.9, two: 2.1, end: 4.35 }, or: { name: 0.8, two: 1.9, end: 4.45 } },
  knife: { en: { name: 0.6, sharp: 1.35, two: 2.25, end: 3.8 }, hi: { name: 0.6, sharp: 1.1, two: 2.15, end: 3.95 }, mr: { name: 0.6, sharp: 1.15, two: 2.4, end: 4.3 }, or: { name: 0.6, sharp: 1.15, two: 2.15, end: 4.3 } },
  scissors: { en: { name: 0.6, sharp: 1.1, two: 2.3, end: 3.6 }, hi: { name: 0.6, sharp: 1.2, two: 2.5, end: 4.05 }, mr: { name: 0.6, sharp: 1.3, two: 2.95, end: 4.85 }, or: { name: 0.6, sharp: 1.2, two: 2.1, end: 4.25 } },
  medicine: { en: { name: 0.6, sweet: 1.25, two: 2.15, mummy: 3.55, papa: 4.35, end: 4.9 }, hi: { name: 0.6, sweet: 1.0, two: 2.2, mummy: 3.3, papa: 4.1, end: 5.15 }, mr: { name: 0.6, sweet: 1.2, two: 2.55, mummy: 3.9, papa: 4.5, end: 5.5 }, or: { name: 0.6, sweet: 1.1, two: 2.4, mummy: 3.55, papa: 4.25, end: 5.95 } },
  balcony: { en: { name: 1.1, two: 2.75, end: 3.6 }, hi: { name: 0.7, two: 2.95, end: 3.75 }, mr: { name: 0.7, two: 3.75, end: 5.6 }, or: { name: 0.7, two: 3.85, end: 5.5 } },
  wet: { en: { name: 0.8, two: 1.9, three: 2.85, end: 3.45 }, hi: { name: 0.8, two: 1.6, three: 2.75, end: 3.15 }, mr: { name: 0.8, two: 2.1, three: 3.6, end: 4.35 }, or: { name: 0.8, two: 2.5, three: 3.85, end: 4.8 } },
  bye: { en: { name: 0.6, two: 1.15, end: 2.55 }, hi: { name: 0.6, two: 1.4, end: 2.8 }, mr: { name: 0.6, two: 1.5, end: 3.2 }, or: { name: 0.6, two: 1.95, end: 3.6 } },
};
