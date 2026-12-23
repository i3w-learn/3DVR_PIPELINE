/**
 * "Tens and ones", with ice-cream sticks: where things stand, and when the
 * voice says what. Read by the set (teeliyan.js) and by the tool that lays
 * the lesson out (tools/build/tensones.js), so the two always agree.
 *
 * Times are seconds from the start of a step, one list for each language: the
 * four voices say the same line at different speeds. They were found from the
 * pauses in the recorded clips (ffmpeg silencedetect), and for English, Hindi
 * and Marathi also from the word times of a speech recogniser. The Odia times
 * are from the pauses alone. If a clip is ever
 * recorded again, find its times again and change them HERE.
 */

export const TENS = '#e65c00';
export const ONES = '#0f4fc4';

/** The stand: how high its top is; and the line, in front of the child, that everything stands on. */
export const TOP = 0.66;
export const LINE = -2.3;
/** The front of the stand, and of the cloths that hang over it. */
export const FRONT = -1.93;
export const BACK = -2.82;

/** The two mats: their left and right edges. */
export const MATS = {
  tens: { left: -2.0, right: -0.35, color: TENS, pale: '#ffab5e' },
  ones: { left: -0.27, right: 1.42, color: ONES, pale: '#86b6f6' },
};
export const middle = (mat) => (mat.left + mat.right) / 2;

export const NUMBERS = [13, 20, 25, 31, 47];

/** What each step's act is. */
export const ACTS = ['hello', 'count', 'tie', ...NUMBERS.map(String), 'bye'];

export const TIMES = {
  en: {
    /** "tens", "ones"; one stick, "a one"; the bundle, "a ten". */
    hello: { tens: 2.26, ones: 2.86, stick: 4.7, one: 5.5, bundle: 6.3, ten: 8.0 },
    count: [4.5, 5.02, 5.5, 6.05, 6.5, 7.1, 7.5, 8.1, 8.5, 8.9],
    /** "we tie…", the rubber band, "now they are a bundle", "one bundle", "one ten". */
    tie: { tie: 2.5, band: 4.5, now: 5.7, go: 7.1, ten: 8.2 },
    /** Each number: it is said, its tens, its ones, it is said again. */
    13: [0.35, 1.05, 1.9, 3.05],
    20: [0.3, 1.0, 2.05, 3.15],
    25: [0.4, 1.6, 2.48, 3.7],
    31: [0.35, 1.4, 2.35, 3.45],
    47: [0.4, 1.45, 2.3, 3.4],
    /** The bundle, "one ten"; the loose stick, "one"; "tens and ones", "make our numbers". */
    bye: { bundle: 1.4, ten: 3.0, stick: 4.2, one: 5.2, both: 5.9, make: 6.75 },
  },
  hi: {
    hello: { tens: 2.74, ones: 3.34, stick: 5.05, one: 5.7, bundle: 6.85, ten: 8.27 },
    count: [4.95, 5.37, 6.0, 6.43, 7.0, 7.69, 8.22, 8.89, 9.38, 9.7],
    tie: { tie: 3.83, band: 6.1, now: 7.64, go: 9.49, ten: 10.4 },
    13: [0.3, 1.04, 2.2, 3.03],
    20: [0.3, 1.01, 2.22, 3.25],
    25: [0.3, 1.26, 2.25, 3.56],
    31: [0.3, 1.64, 2.63, 5.03],
    47: [0.25, 1.36, 2.6, 4.07],
    bye: { bundle: 1.2, ten: 2.5, stick: 3.87, one: 5.14, both: 6.93, make: 8.1 },
  },
  mr: {
    hello: { tens: 3.1, ones: 3.92, stick: 5.44, one: 6.7, bundle: 8.0, ten: 10.06 },
    count: [6.73, 7.3, 8.13, 8.64, 9.47, 10.58, 11.42, 12.2, 12.8, 13.3],
    tie: { tie: 3.16, band: 5.2, now: 6.52, go: 8.4, ten: 9.9 },
    13: [0.25, 0.75, 1.75, 2.8],
    20: [0.25, 0.99, 2.2, 4.3],
    25: [0.3, 1.33, 2.6, 3.98],
    31: [0.3, 1.46, 2.72, 3.92],
    47: [0.25, 1.39, 2.8, 4.6],
    bye: { bundle: 1.13, ten: 3.54, stick: 5.04, one: 6.74, both: 7.58, make: 8.86 },
  },
  or: {
    hello: { tens: 4.2, ones: 5.04, stick: 6.86, one: 8.9, bundle: 10.15, ten: 12.4 },
    count: [6.01, 6.5, 7.09, 7.78, 8.4, 9.2, 9.8, 10.73, 11.1, 11.64],
    tie: { tie: 4.17, band: 7.05, now: 8.13, go: 9.97, ten: 11.69 },
    13: [0.32, 0.95, 2.15, 3.77],
    20: [0.32, 1.19, 2.42, 4.56],
    25: [0.32, 1.19, 2.37, 4.81],
    31: [0.32, 1.7, 2.84, 4.07],
    47: [0.35, 1.46, 2.75, 3.71],
    bye: { bundle: 1.13, ten: 3.75, stick: 4.94, one: 7.3, both: 8.26, make: 9.5 },
  },
};
