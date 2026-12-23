/**
 * "Greater than, less than, equal": where things stand, and when the voice
 * says what. Read by the set (tulnakhel.js) and by the tool that writes the
 * lesson (tools/build/comparenumbers.js), so the two always agree.
 *
 * Times are seconds from the start of a step, one list for each language: the
 * four voices say the same line at different speeds, and Hindi, Marathi and
 * Odia name both numbers BEFORE they say "greater". They were read from the
 * bursts of sound in the recorded clips, by hand; no speech recogniser was
 * used. If a clip is ever recorded again, find its times again and change
 * them HERE.
 */

/** The left number, the right number, and the sign, which is the colour of the parrot's beak. */
export const LEFT = '#1c5fd4';
export const RIGHT = '#8a2fc4';
export const SIGN = '#e8402f';

/** The seven acts, in the order of the steps. `l` and `r` are the two numbers. */
export const ACTS = [
  { act: 'hello', l: 0, r: 0 },
  { act: 'look', l: 7, r: 3 },
  { act: 'say', l: 7, r: 3, sign: 'greater' },
  { act: 'look', l: 2, r: 8 },
  { act: 'say', l: 2, r: 8, sign: 'less' },
  { act: 'look', l: 5, r: 5 },
  { act: 'say', l: 5, r: 5, sign: 'equal' },
];

/** The word that stands under each sign, and its Hindi as the lesson says it. */
export const WORDS = {
  greater: ['GREATER', 'बड़ा'],
  less: ['LESS', 'छोटा'],
  equal: ['EQUAL', 'बराबर'],
};

/**
 * One list a language, one entry a step. In `hello`: `a` is "greater" and `b`
 * is "less". In the others: `a` is the left number, `b` the right number, and
 * `s` is "greater", "less" or "equal".
 */
export const TIMES = {
  en: [{ a: 3.1, b: 4.3 }, { a: 1.0, b: 1.72 }, { a: 0.5, s: 1.05, b: 1.8 }, { a: 1.08, b: 1.65 }, { a: 0.45, s: 0.85, b: 1.48 }, { a: 0.93, b: 1.55 }, { a: 0.5, s: 0.98, b: 1.7 }],
  hi: [{ a: 4.4, b: 6.0 }, { a: 0.2, b: 0.82 }, { a: 0.38, b: 0.88, s: 1.2 }, { a: 0.3, b: 0.93 }, { a: 0.23, b: 0.8, s: 1.12 }, { a: 0.3, b: 0.97 }, { a: 0.3, b: 1.0, s: 1.48 }],
  mr: [{ a: 3.92, b: 5.62 }, { a: 0.35, b: 1.15 }, { a: 0.35, b: 0.95, s: 1.6 }, { a: 0.3, b: 1.23 }, { a: 0.23, b: 0.82, s: 1.48 }, { a: 0.2, b: 1.15 }, { a: 0.2, b: 1.27, s: 1.62 }],
  or: [{ a: 4.1, b: 5.3 }, { a: 0.33, b: 0.95 }, { a: 0.33, b: 0.8, s: 1.55 }, { a: 0.3, b: 0.95 }, { a: 0.33, b: 1.12, s: 1.8 }, { a: 0.3, b: 0.95 }, { a: 0.3, b: 0.95, s: 1.52 }],
};
