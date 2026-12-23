/**
 * "Count and match" (ginomilao.js): which act each step plays, and the second
 * at which each of its words is said, in each language's own recording. Read
 * off the clips by their loudness; if a clip is ever recorded again, change
 * its row here and nothing else.
 *
 *   hello     [count and match, finds, its own partner]
 *   pairs     [one …, one …, two …, two …, three …, three …, every …]
 *   oneMore   [four cups, only three saucers, oh no!, one cup has no saucer, one more]
 *   number    [one, two, three (, four, five), three apples!, which number?, here it is, number three]
 *   bye       [well done, count them, match them one for one, your shoes, each foot]
 *
 * The Odia clip of the cups says its last sentence twice; the first is timed.
 */
export const ACTS = ['hello', 'cups', 'oneMore', 'chairs', 'nests', 'bones', 'apples', 'samosas', 'bye'];

export const SAID = {
  hello: { en: [2.3, 4.3, 4.75], hi: [2.4, 4.3, 5.55], mr: [3.2, 5.05, 6.3], or: [2.9, 5.2, 6.4] },
  cups: {
    en: [0.36, 1.2, 2.44, 3.16, 4.32, 5.16, 6.36], hi: [0.28, 1.08, 2.2, 2.92, 3.84, 4.8, 5.72],
    mr: [0.2, 0.9, 2.2, 3.12, 4.4, 5.4, 6.56], or: [0.32, 1.4, 2.88, 3.96, 4.88, 6.12, 7.44],
  },
  oneMore: {
    en: [1.05, 2.2, 3.44, 4.92, 7.25], hi: [0.5, 2.6, 3.68, 4.4, 6.44],
    mr: [0.5, 2.9, 4.2, 5.12, 7.12], or: [0.68, 3.6, 5.56, 6.0, 7.88],
  },
  chairs: {
    en: [0.44, 1.4, 2.36, 3.0, 4.04, 4.88, 5.96], hi: [0.28, 1.08, 2.08, 2.96, 4.64, 5.72, 6.96],
    mr: [0.28, 1.36, 2.68, 3.64, 5.12, 6.08, 7.24], or: [0.32, 1.64, 3.12, 4.52, 5.92, 7.36, 8.76],
  },
  nests: {
    en: [0.4, 1.1, 2.16, 3.08, 4.4, 5.24, 6.32], hi: [0.28, 1.24, 2.48, 3.36, 4.88, 6.04, 7.28],
    mr: [0.24, 1.32, 2.8, 4.0, 5.4, 6.8, 8.76], or: [0.32, 1.52, 2.84, 4.04, 5.64, 7.12, 8.72],
  },
  bones: {
    en: [0.44, 1.2, 2.08, 2.96, 3.92, 4.72, 5.6], hi: [0.2, 1.44, 2.4, 3.68, 5.12, 6.04, 6.96],
    mr: [0.2, 1.16, 2.36, 3.4, 4.76, 6.12, 7.44], or: [0.32, 1.76, 3.2, 4.6, 6.0, 7.36, 8.6],
  },
  apples: {
    en: [2.12, 2.58, 3.08, 3.52, 4.52, 6.0, 6.72], hi: [2.12, 3.48, 4.32, 4.84, 5.52, 7.28, 8.4],
    mr: [2.16, 3.0, 3.8, 4.6, 7.2, 9.56, 10.36], or: [2.32, 2.76, 3.52, 3.95, 5.04, 6.96, 8.16],
  },
  samosas: {
    en: [2.36, 3.04, 3.76, 4.4, 4.92, 5.88, 7.28, 8.92, 9.64], hi: [1.52, 2.04, 2.6, 3.48, 4.12, 4.88, 5.92, 7.2, 8.0],
    mr: [1.8, 2.48, 3.04, 3.76, 4.52, 5.12, 6.4, 8.32, 9.36], or: [2.16, 2.52, 3.32, 3.92, 4.72, 5.15, 6.48, 8.08, 9.04],
  },
  bye: {
    en: [0.32, 1.36, 2.3, 5.2, 6.56], hi: [0.24, 1.6, 2.64, 4.88, 7.32],
    mr: [0.2, 2.2, 3.68, 6.32, 9.16], or: [0.32, 1.88, 3.36, 6.48, 9.28],
  },
};
