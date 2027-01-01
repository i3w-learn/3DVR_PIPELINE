/**
 * The song of hin-nur-kavita-hathi: the slow proud march of an elephant.
 *
 *   node tools/build/hathi-song.js <folder of instrument notes> <folder for the clips> [--song]
 *
 * Nobody has recorded this rhyme freely, so the lesson's own Hindi voice sings it (tools/lib/hindi-rhyme.js). The tune is our own. Real
 * instruments play with her (VS Chamber Orchestra: Community Edition, CC0); the drum is worked out from sine waves.
 *
 * It writes the clips s02 to s08 for every language: the sung line, always in Hindi, and after it the SPOKEN meaning, cut out of the old
 * clips and not changed in any way. times.json goes to tools/build/hathi-times.json; every act follows it. --song: only to listen to.
 */
import { drum, rhyme, s } from '../lib/hindi-rhyme.js';

const BEAT = 0.44, UP = -3, KEY = 60 + UP, CHAR = ['hi/s07', 1.725, 1.92];
const LINES = {
  s02: { from: 0.24, to: 1.87, gap: [0.96, 1.21], last: [1.215, ['or/s02', 1.13, 1.785]], chords: 'C C F C', syl: [s(0.25, 0.32, 0, 0), s(0.43, 0.525, 1, 0), s(0.595, 0.62, 2, 4), s(0.745, 0.81, 3, 4), s(1.225, 1.265, 4, 5), s(1.345, 1.4, 4.5, 5), s(1.51, 1.578, 6, 4), s(1.671, 1.735, 6.5, 7)], words: [['हाथी', 2], ['राजा', 2], ['कहाँ', 2], ['चले?', 2]] },
  s03: { from: 0.24, to: 2.03, gap: [1.14, 1.415], last: [1.665, ['or/s02', 1.42, 1.785]], chords: 'C C G G', syl: [s(0.25, 0.446, 0, 7), s(0.6, 0.68, 1, 7), s(0.8, 0.836, 1.5, 4), s(0.94, 1.017, 3, 4), s(1.425, 1.457, 4, 2), s(1.5, 1.545, 4.5, 2), s(1.67, 1.738, 6, 4), s(1.831, 1.895, 6.5, 2)], words: [['सूँड', 1], ['हिला', 2], ['कर', 1], ['कहाँ', 2], ['चले?', 2]] },
  s04: { from: 0.315, to: 1.8, gap: [1.09, 1.32], chords: 'C C F F', syl: [s(0.32, 0.4, 0, 4), s(0.487, 0.515, 1, 5), s(0.62, 0.69, 2, 7), s(0.8, 0.893, 3, 7), s(1.33, 1.35, 4, 9), s(1.44, 1.47, 5, 7), s(1.55, 1.61, 6, 5)], words: [['मेरे', 2], ['घर', 1], ['भी', 1], ['आओ', 2], ['ना,', 1]] },
  s05: { from: 0.25, to: 1.495, last: [0.905, ['or/s05', 1.06, 1.65]], chords: 'C F G C', syl: [s(0.26, 0.32, 0, 4), s(0.44, 0.495, 1, 4), s(0.61, 0.707, 2, 5), s(0.78, 0.8, 3, 5), s(0.92, 1.015, 4, 2), s(1.1, 1.135, 5, -1), s(1.23, 1.315, 6, 0)], words: [['हलवा-पूरी', 4], ['खाओ', 2], ['ना।', 1]] },
  s06: { from: 0.305, to: 1.47, last: [1.3, ['or/s06', 1.555, 1.725]], chords: 'C C F G', syl: [s(0.31, 0.325, 0, 0), s(0.44, 0.475, 1, 2), s(0.6, 0.645, 2, 4), s(0.76, 0.864, 3, 4), s(0.92, 1.007, 4, 5), s(1.085, 1.217, 5, 5), s(1.31, 1.34, 6, 2)], words: [['आओ', 2], ['बैठो', 2], ['कुर्सी', 2], ['पर,', 1]] },
  s07: { from: 0.275, to: 2.03, end: 7, gap: [0.72, 0.955], last: [1.45, CHAR, CHAR, CHAR], chords: 'C G C C', syl: [s(0.28, 0.326, 0, 4), s(0.4, 0.57, 1, 4), s(0.965, 1.1, 2, 2), s(1.225, 1.3, 3, 2), s(1.455, 1.518, 4, 7), s(1.65, 1.713, 5, 4), s(1.845, 1.908, 6, 0)], words: [['कुर्सी', 2], ['बोली', 2], ['चर-चर-चर!', 3]] },
};

const CHORDS = { C: [36, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69] }, FOOT = { low: 52, high: 40 };
/** Two beats: the heavy foot and its deep string, light plucked notes between, the bells of his anklet after it. */
function step(mix, play, chord, at, odd, { soft = 1, alone = false } = {}) {
  const [bass, ...c] = CHORDS[chord].map((n) => n + UP), b = BEAT; play(mix, 'cel', bass, at, 0.5 * b * 2, 0.026 * soft, 0.02, 0.2); play(mix, 'pizz', bass, at, 0.4, 0.03 * soft, 0.002, 0.3); play(mix, 'pizz', bass + 7, at + b, 0.3, 0.018 * soft, 0.002, 0.25); drum(mix, at, true, 0.055 * soft, FOOT);
  [0.5, 1, 1.5].forEach((q, i) => c.forEach((n, k) => play(mix, 'pluck', n, at + q * b + k * 0.006, 0.12, (i === 1 ? 0.008 : 0.005) * soft * (alone ? 1.4 : 1), 0.002, 0.14)));
  (odd ? [[0.5, 0.5], [1, 0.8], [1.5, 0.9]] : [[1, 0.8], [1.5, 0.45]]).forEach(([q, k]) => drum(mix, at + q * b, false, 0.026 * soft * k, { ring: 246 })); bell(mix, play, at + b, odd ? 12 : 7, 0.0035 * soft); bell(mix, play, at + 1.06 * b, odd ? 7 : 12, 0.0028 * soft);
}
const bell = (mix, play, at, n, g = 0.006) => play(mix, 'glock', KEY + 24 + n, at, 0.3, g, 0.002, 0.4), horn = (mix, play, at, list, gain = 0.016) => list.forEach(([n, b, long]) => { play(mix, 'cel', KEY + n, at + b * BEAT - 0.02, long * BEAT * 0.85, gain, 0.03, 0.1); play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.01, long * BEAT * 0.85, gain * 0.6, 0.03, 0.1); });
const HI = [[0, 0, 1], [0, 1, 0.5], [4, 1.5, 0.5], [7, 2, 1.5], [4, 3.5, 0.5]], DANCE = [[7, 0, 1], [7, 1, 0.5], [9, 1.5, 0.5], [7, 2, 1], [4, 3, 1], [5, 4, 1], [5, 5, 0.5], [7, 5.5, 0.5], [5, 6, 1], [2, 7, 1], [4, 8, 1], [4, 9, 0.5], [5, 9.5, 0.5], [4, 10, 1], [0, 11, 1], [2, 12, 0.5], [4, 12.5, 0.5], [2, 13, 0.5], [-1, 13.5, 0.5], [0, 14, 1.4]];
const ORDER = Object.keys(LINES), L = 8, SECOND = 4 + 6 * L + 16, LAST = SECOND + 6 * L;

rhyme({
  id: 'hin-nur-kavita-hathi', before: '06c90c07', beat: BEAT, bar: 4, key: KEY, long: L, lines: LINES, music: 0.85,
  under: (mix, play, clip, at) => { LINES[clip].chords.split(' ').forEach((c, i) => step(mix, play, c, at + i * 2 * BEAT, i % 2)); if (clip === 's02' || clip === 's04') horn(mix, play, at, [[7, 7, 0.5], [9, 7.5, 0.5]], 0.007); },
  close: (mix, play, at) => { [36, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n + UP, at + i * 0.05, 2, 0.02 - i * 0.0013, 0.003, 1.1)); [48, 55, 60, 64].forEach((n) => play(mix, 'cel', n + UP, at, 1, 0.006, 0.05, 1)); drum(mix, at, true, 0.12, FOOT); drum(mix, at + 2 * BEAT, true, 0.09, FOOT); [12, 16, 19].forEach((n, i) => bell(mix, play, at + 0.3 + i * 0.12, n - 5)); },
  whole: {
    clip: 's08', last: LAST, sung: [...ORDER.map((l, i) => [l, 4 + i * L]), ...ORDER.map((l, i) => [l, SECOND + i * L])], music: [[0, 4], [SECOND - 16, SECOND]],
    more: (mix, play, t) => { ['C', 'C'].forEach((c, i) => step(mix, play, c, t + i * 2 * BEAT, i % 2, { alone: true })); horn(mix, play, t, HI); const d = t + (SECOND - 16) * BEAT; ['C', 'C', 'F', 'G', 'C', 'C', 'G', 'C'].forEach((c, i) => step(mix, play, c, d + i * 2 * BEAT, i % 2, { soft: 1.05, alone: true })); horn(mix, play, d, DANCE); },
  },
  spoken: { en: [2.24, 2.6, 2.05, 2.1, 2.45, 2.98], mr: [2.1, 3.2, 2.05, 1.83, 2.47, 3.16], or: [2.06, 2.62, 2.18, 1.87, 1.98, 2.97] }, intro: { hi: 1.7, en: 2.44, mr: 2.3, or: 2.4 },
}, process.argv.slice(2));
