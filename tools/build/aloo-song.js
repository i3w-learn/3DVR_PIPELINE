/**
 * The song of hin-nur-kavita-aloo: a cheeky question and its three answers, on plucked strings that hop like potatoes.
 *
 *   node tools/build/aloo-song.js <folder of instrument notes> <folder for the clips> [--song]
 *
 * Nobody has recorded this rhyme freely, so the lesson's own Hindi voice sings it (tools/lib/hindi-rhyme.js). The tune is our own. Real
 * instruments play with her (VS Chamber Orchestra: Community Edition, CC0); the drum is worked out from sine waves.
 *
 * It writes the clips s02 to s06 for every language: the sung line, always in Hindi, and after it the SPOKEN meaning, cut out of the old
 * clips and not changed in any way. times.json goes to tools/build/aloo-times.json; every act follows it. --song: only to listen to.
 */
import { drum, rhyme, s } from '../lib/hindi-rhyme.js';

const BEAT = 0.44, UP = -3, KEY = 60 + UP, THE = ['or/s02', 2.565, 2.875], RAHE = ['hi/s03', 1.966, 2.255]; // clear "थे" and "रहे"; most of them are only breathed
const LINES = {
  s02: { from: 0.3, to: 2.84, gap: [1.43, 2.04], last: [2.53, THE], chords: 'C C F G', syl: [s(0.31, 0.32, 0, 7), s(0.45, 0.51, 0.5, 7), s(0.64, 0.667, 1, 5), s(0.745, 0.785, 1.5, 4), s(0.9, 0.95, 2, 0), s(1.03, 1.095, 3, 4), s(1.2, 1.26, 3.5, 4), s(2.06, 2.095, 4, 5), s(2.16, 2.2, 4.5, 9), s(2.29, 2.34, 5.5, 7), s(2.41, 2.415, 6, 5), s(2.54, 2.62, 7, 7)], words: [['आलू', 2], ['कचालू', 3], ['बेटा', 2], ['कहाँ', 2], ['गए', 2], ['थे?', 1]] },
  s03: { from: 0.3, to: 2.565, gap: [0.93, 1.23], last: [2.255, THE], chords: 'C C G G', syl: [s(0.31, 0.405, 0, 4), s(0.53, 0.597, 1, 4), s(0.72, 0.807, 1.5, 4), s(1.24, 1.305, 2, 5), s(1.38, 1.46, 3, 4), s(1.55, 1.617, 3.5, 2), s(1.75, 1.88, 4, 7), s(1.966, 1.985, 5.5, 5), s(2.06, 2.12, 6, 4), s(2.265, 2.345, 7, 2)], words: [['बैंगन', 2], ['की', 1], ['टोकरी', 2], ['में', 1], ['सो', 1], ['रहे', 2], ['थे।', 1]] },
  s04: { from: 0.295, to: 2.494, gap: [0.86, 1.05], last: [1.485, ['or/s04', 2.425, 2.6], ['hi/s04', 1.8, 2.035], RAHE, THE], chords: 'C F Am Am', syl: [s(0.3, 0.325, 0, 4), s(0.43, 0.54, 1, 4), s(0.6, 0.68, 1.5, 4), s(1.06, 1.115, 2, 9), s(1.27, 1.355, 3, 7), s(1.487, 1.515, 3.5, 5), s(1.68, 1.76, 4, 9), s(1.897, 1.914, 5.5, 7), s(1.989, 2.049, 6, 5), s(2.194, 2.274, 7, 4)], words: [['बैंगन', 2], ['ने', 1], ['लात', 1], ['मारी,', 2], ['रो', 1], ['रहे', 2], ['थे।', 1]] },
  s05: { from: 0.305, to: 2.769, end: 7.7, gap: [1.47, 1.91], last: [2.17, RAHE, THE], chords: 'C F G C', syl: [s(0.32, 0.38, 0, 7), s(0.47, 0.56, 0.5, 7), s(0.66, 0.7, 1, 7), s(0.9, 0.97, 2, 9), s(1.17, 1.257, 3, 7), s(1.3, 1.343, 3.5, 5), s(1.92, 2.01, 4, 7), s(2.17, 2.189, 5, 5), s(2.264, 2.324, 5.5, 2), s(2.469, 2.549, 6, 0)], words: [['मम्मी', 2], ['ने', 1], ['प्यार', 1], ['किया,', 2], ['हँस', 1], ['रहे', 2], ['थे।', 1]] },
};

const CHORDS = { C: [36, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69] };
const bell = (mix, play, at, n, g = 0.006) => play(mix, 'glock', KEY + 24 + n, at, 0.25, g, 0.002, 0.4), pipe = (mix, play, at, list, gain = 0.014) => list.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.01, long * BEAT * 0.7, gain, 0.02, 0.1));
/** Two beats: low string, high strings behind the beat, a little run upwards on every second one, a dry hand drum. */
function hop(mix, play, chord, at, odd, { soft = 1, alone = false } = {}) {
  const [bass, ...c] = CHORDS[chord].map((n) => n + UP), b = BEAT, k = soft * (alone ? 1.25 : 1); play(mix, 'pizz', bass, at, 0.3, 0.032 * soft, 0.002, 0.25); play(mix, 'pizz', bass + (odd ? 7 : 12), at + b, 0.25, 0.02 * soft, 0.002, 0.2);
  [0.5, 1.5].forEach((q) => c.forEach((n, i) => play(mix, 'pluck', n, at + q * b + i * 0.005, 0.1, 0.0085 * k, 0.002, 0.12))); if (odd) c.forEach((n, i) => play(mix, 'harp', n + 12, at + (1 + i * 0.25) * b, 0.2, 0.0055 * k, 0.002, 0.3));
  drum(mix, at, true, 0.034 * soft, { low: 78, high: 40 }); (odd ? [[0.5, 0.6], [1, 0.9], [1.5, 0.6], [1.75, 0.5]] : [[0.5, 0.5], [1, 0.9]]).forEach(([q, g]) => drum(mix, at + q * b, false, 0.022 * soft * g, { ring: 290 }));
}
const HI = [[0, 0, 0.5], [4, 0.5, 0.5], [7, 1, 1], [4, 2, 0.5], [7, 2.5, 0.5], [12, 3, 0.6]], DANCE = [[7, 0, 0.5], [7, 0.5, 0.5], [5, 1, 0.5], [4, 1.5, 0.5], [0, 2, 1], [4, 3, 0.9], [5, 4, 0.5], [9, 4.5, 1], [7, 5.5, 0.5], [5, 6, 0.5], [7, 7, 0.9], [9, 8, 0.5], [9, 8.5, 0.5], [7, 9, 0.5], [5, 9.5, 0.5], [4, 10, 1], [0, 11, 0.9], [2, 12, 0.5], [4, 12.5, 0.5], [2, 13, 0.5], [-1, 13.5, 0.5], [0, 14, 1.4]];
const FILL = { s02: [[7, 7.5, 0.4]], s03: [[9, 7.5, 0.4]] }, ORDER = Object.keys(LINES), N = ORDER.length, L = 8, SECOND = 4 + N * L + 16, LAST = SECOND + N * L;

rhyme({
  id: 'hin-nur-kavita-aloo', before: '06c90c07', beat: BEAT, bar: 4, key: KEY, long: L, lines: LINES, music: 0.82,
  under: (mix, play, clip, at) => { LINES[clip].chords.split(' ').forEach((c, i) => hop(mix, play, c, at + i * 2 * BEAT, i % 2)); if (FILL[clip]) pipe(mix, play, at, FILL[clip], 0.008); },
  close: (mix, play, at) => { [36, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n + UP, at + i * 0.045, 1.6, 0.02 - i * 0.0013, 0.003, 1)); [60, 64, 67].forEach((n) => play(mix, 'pizz', n + UP, at, 0.4, 0.016, 0.002, 0.4)); drum(mix, at, true, 0.05, { low: 78, high: 40 }); [12, 16, 19, 24].forEach((n, i) => bell(mix, play, at + 0.3 + i * 0.1, n - 12)); },
  whole: {
    clip: 's06', last: LAST, sung: [...ORDER.map((l, i) => [l, 4 + i * L]), ...ORDER.map((l, i) => [l, SECOND + i * L])], music: [[0, 4], [SECOND - 16, SECOND]],
    more: (mix, play, t) => { ['C', 'G'].forEach((c, i) => hop(mix, play, c, t + i * 2 * BEAT, i % 2, { alone: true })); pipe(mix, play, t, HI); const d = t + (SECOND - 16) * BEAT; ['C', 'C', 'F', 'G', 'F', 'C', 'G', 'C'].forEach((c, i) => hop(mix, play, c, d + i * 2 * BEAT, i % 2, { soft: 1.05, alone: true })); pipe(mix, play, d, DANCE); },
  },
  spoken: { en: [3.2, 3.1, 4.0, 3.36], mr: [2.95, 3.15, 3.3, 3.75], or: [3.1, 4.57, 4.05, 3.53] }, intro: { hi: 1.75, en: 2.15, mr: 2.1, or: 2.37 },
}, process.argv.slice(2));
