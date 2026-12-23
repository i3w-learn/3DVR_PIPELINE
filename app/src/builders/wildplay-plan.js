/**
 * "Wild animals": what happens in each step, and when the voice says what.
 * Read by the set (wildplay.js) and by the tool that writes the lesson
 * (tools/build/wildanimals.js), so the two always agree.
 *
 * Times are seconds from the start of a step, one list for each language: the
 * four voices say the same line at different speeds and in a different order.
 * They were read by hand from the bursts of sound in the recorded clips; no
 * speech recogniser was used. If a clip is ever recorded again, find its
 * times again and change them HERE.
 */

/** How long each step stays up, in seconds. The last three seconds of a step are the walk off. */
export const LONG = { hello: 8.5, lion: 9, tiger: 8.5, elephant: 9, giraffe: 9, bear: 9, zebra: 8.8, deer: 9.4, monkey: 9.4, fox: 9.2, rhino: 8.5 };

/** The ten, in the order of the steps after "Hello kids!"; the words, as the lesson has always had them. */
export const CAST = [
  { id: 'lion', word: 'LION', hindi: 'शेर' },
  { id: 'tiger', word: 'TIGER', hindi: 'बाघ' },
  { id: 'elephant', word: 'ELEPHANT', hindi: 'हाथी' },
  { id: 'giraffe', word: 'GIRAFFE', hindi: 'जिराफ़' },
  { id: 'bear', word: 'BEAR', hindi: 'भालू' },
  { id: 'zebra', word: 'ZEBRA', hindi: 'ज़ेबरा' },
  { id: 'deer', word: 'DEER', hindi: 'हिरण' },
  { id: 'monkey', word: 'MONKEY', hindi: 'बंदर' },
  { id: 'fox', word: 'FOX', hindi: 'लोमड़ी' },
  { id: 'rhino', word: 'RHINO', hindi: 'गैंडा' },
];
export const TITLE = { word: 'WILD ANIMALS', hindi: 'जंगली जानवर' };

/**
 * `n` is the animal's name (in the greeting, "wild animals"). `f` is the word
 * its act belongs to: king, stripes, very big, very tall, big, black, runs,
 * lives in the trees, tail, nose. `g` is the second word of the act, where
 * there is one: big (elephant), tall, strong, white, bushy, horn.
 */
export const TIMES = {
  en: [{ n: 3.05 }, { n: 0.85, f: 2.4 }, { n: 0.85, f: 2.6 }, { n: 0.75, f: 2.4, g: 2.9 }, { n: 0.8, f: 2.45, g: 2.9 }, { n: 0.8, f: 2.25, g: 3.3 }, { n: 0.75, f: 2.5, g: 2.95 }, { n: 0.85, f: 2.1 }, { n: 0.75, f: 2.1 }, { n: 0.8, f: 2.1, g: 2.5 }, { n: 0.8, f: 2.35, g: 2.7 }],
  hi: [{ n: 2.65 }, { n: 0.5, f: 2.2 }, { n: 0.5, f: 2.3 }, { n: 0.5, f: 2.15, g: 2.55 }, { n: 0.5, f: 2.15, g: 2.4 }, { n: 0.5, f: 2.0, g: 2.6 }, { n: 0.5, f: 2.95, g: 3.4 }, { n: 0.5, f: 2.2 }, { n: 0.6, f: 2.05 }, { n: 0.5, f: 2.55, g: 3.0 }, { n: 0.5, f: 2.1, g: 2.95 }],
  mr: [{ n: 2.35 }, { n: 0.45, f: 2.9 }, { n: 0.5, f: 3.25 }, { n: 0.6, f: 2.7, g: 2.95 }, { n: 0.45, f: 2.45, g: 2.85 }, { n: 0.45, f: 2.4, g: 3.1 }, { n: 0.5, f: 2.95, g: 3.85 }, { n: 0.45, f: 2.1 }, { n: 0.45, f: 2.35 }, { n: 0.45, f: 2.45, g: 3.05 }, { n: 0.5, f: 2.5, g: 3.3 }],
  or: [{ n: 2.95 }, { n: 0.8, f: 2.5 }, { n: 0.9, f: 2.95 }, { n: 0.8, f: 2.05, g: 2.6 }, { n: 0.85, f: 2.4, g: 2.95 }, { n: 0.85, f: 2.4, g: 3.05 }, { n: 0.85, f: 3.2, g: 3.65 }, { n: 0.85, f: 2.8 }, { n: 0.75, f: 2.35 }, { n: 0.8, f: 3.2, g: 3.65 }, { n: 0.8, f: 2.5, g: 3.1 }],
};
