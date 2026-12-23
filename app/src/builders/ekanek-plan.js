/**
 * "One and many": which word is which, and when the voice says it. Read by the
 * play (ekanek.js) and by the tool that writes the lesson (tools/build/onemany.js).
 *
 * Times are seconds from the start of a step, one list for each language,
 * because the four voices say a line at different speeds. They were read by
 * hand from the bursts of sound in the recorded clips. If a clip is ever
 * recorded again, find its times again and change them HERE.
 */

/** ONE is always on the left and always this orange; MANY is on the right and purple. */
export const WORDS = {
  one: { en: 'ONE', hi: 'एक', color: '#e2470b' },
  many: { en: 'MANY', hi: 'बहुत', color: '#7b2fbe' },
};

/** The seven acts, in the order of the steps. */
export const ACTS = ['hello', 'oneFlower', 'manyFlowers', 'bothFlowers', 'oneBall', 'manyBalls', 'ask'];

/**
 * One entry a step. `one` and `many` are those words; `look` is "look around
 * you", and `who` and `all` are the "one" and the "many" of the two questions.
 */
export const TIMES = {
  en: [{ one: 2.25, many: 2.8 }, { one: 0.9 }, { many: 0.85 }, { one: 0.44, many: 1.44 }, { one: 0.8 }, { many: 0.95 }, { one: 0.44, many: 1.2, look: 2.1, who: 3.6, all: 4.5 }],
  hi: [{ one: 2.2, many: 2.85 }, { one: 0.5 }, { many: 0.48 }, { one: 0.28, many: 1.24 }, { one: 0.45 }, { many: 1.05 }, { one: 0.28, many: 0.75, look: 1.65, who: 3.85, all: 5.45 }],
  mr: [{ one: 3.04, many: 3.68 }, { one: 0.52 }, { many: 0.56 }, { one: 0.2, many: 1.88 }, { one: 0.64 }, { many: 1.04 }, { one: 0.2, many: 1.04, look: 2.4, who: 4.44, all: 6.16 }],
  or: [{ one: 3.0, many: 3.6 }, { one: 0.5 }, { many: 0.84 }, { one: 0.32, many: 1.36 }, { one: 0.5 }, { many: 1.2 }, { one: 0.32, many: 1.05, look: 2.7, who: 4.6, all: 5.8 }],
};
