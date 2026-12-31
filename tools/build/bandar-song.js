/**
 * The song of hin-nur-kavita-bandar: a swaggering little parade for a monkey in his best clothes, with a hot, hopping end.
 *
 *   node tools/build/bandar-song.js <folder of instrument notes> <folder for the clips> [--song]
 *
 * Nobody has recorded this rhyme freely, so the lesson's own Hindi voice sings it (tools/lib/hindi-rhyme.js). The tune is our own. Real
 * instruments play with her (VS Chamber Orchestra: Community Edition, CC0); the drum is worked out from sine waves.
 *
 * It writes the clips s02 to s08 for every language: the sung line, always in Hindi, and after it the SPOKEN meaning, cut out of the old
 * clips and not changed in any way. times.json goes to tools/build/bandar-times.json; every act follows it. --song: only to listen to.
 */
import { drum, rhyme, s } from '../lib/hindi-rhyme.js';

const BEAT = 0.4, UP = -3, KEY = 60 + UP, HI2 = 'hi/s02', HI4 = 'hi/s04', HI6 = 'hi/s06', HI7 = 'hi/s07'; // the last syllables of most lines are only breathed in the Hindi clips: the same ones come from the Odia and Marathi clips
const LINES = {
  s02: { from: 0.29, to: 2.23, gap: [0.72, 1.06], last: [1.69, [HI2, 1.905, 2.01], ['or/s02', 1.915, 2.35]], chords: 'C C F C', syl: [s(0.3, 0.385, 0, 7), s(0.465, 0.575, 1, 7), s(1.062, 1.125, 2, 4), s(1.225, 1.28, 3, 0), s(1.37, 1.45, 4, 5), s(1.5, 1.545, 4.5, 5), s(1.7, 1.725, 5.5, 7), s(1.8, 1.835, 6, 9), s(1.93, 2.015, 7, 7)], words: [['बंदर', 2], ['मामा', 2], ['पहन', 2], ['पजामा,', 3]] },
  s03: { from: 0.66, to: 1.865, last: [1.44, ['or/s03', 1.595, 2.02]], chords: 'C F C G', syl: [s(0.67, 0.755, 0, 4), s(0.9, 0.945, 1, 4), s(1.05, 1.205, 2, 5), s(1.285, 1.345, 3, 2), s(1.442, 1.455, 4, 4), s(1.63, 1.635, 6, 2)], words: [['दावत', 2], ['खाने', 2], ['आए।', 2]] },
  s04: { from: 0.295, to: 2.205, gap: [1.07, 1.35], last: [1.74, [HI4, 1.93, 2.15], ['or/s04', 2.515, 2.76]], chords: 'C C F C', syl: [s(0.3, 0.4, 0, 0), s(0.53, 0.575, 1, 4), s(0.68, 0.755, 2, 7), s(0.84, 0.945, 3, 7), s(1.355, 1.378, 4, 9), s(1.49, 1.575, 5, 5), s(1.745, 1.86, 6, 7), s(1.97, 1.985, 7, 4)], words: [['ढीला', 2], ['कुर्ता,', 2], ['टोपी,', 2], ['जूता,', 2]] },
  s05: { from: 0.305, to: 1.935, gap: [0.64, 0.93], last: [1.3, ['or/s05', 1.325, 1.96]], chords: 'F C G C', syl: [s(0.31, 0.325, 0, 5), s(0.41, 0.45, 1, 5), s(0.935, 1.035, 2, 4), s(1.14, 1.16, 2.5, 4), s(1.305, 1.32, 4, 2), s(1.375, 1.505, 4.5, 2), s(1.61, 1.63, 5, 4), s(1.765, 1.768, 6, 0)], words: [['पहन', 2], ['बहुत', 2], ['इतराए।', 4]] },
  s06: { long: 16, from: 0.305, to: 3.58, gap: [1.37, 1.74], last: [2.385, [HI6, 2.75, 3.19], ['mr/s06', 3.755, 4.12], ['or/s06', 4.45, 4.84]], chords: 'C C F G C C F C', syl: [s(0.31, 0.335, 0, 0), s(0.45, 0.595, 1, 0), s(0.66, 0.75, 2, 4), s(0.855, 0.945, 3, 4), s(1.005, 1.08, 4, 5), s(1.15, 1.2, 4.5, 5), s(1.75, 1.855, 5.5, 4), s(1.95, 2.01, 6, 2), s(2.1, 2.205, 7, 2), s(2.405, 2.42, 8, 4), s(2.635, 2.69, 9, 4), s(2.827, 2.845, 10, 7), s(2.9, 3.07, 11, 7), s(3.2, 3.23, 12, 9), s(3.335, 3.43, 14, 7)], words: [['रसगुल्ले', 3], ['की', 1], ['कही', 2], ['जो', 1], ['उसने,', 2], ['मुँह', 1], ['में', 1], ['अपने', 2], ['डाला,', 2]] },
  s07: { long: 16, from: 0.3, to: 3.45, gap: [1, 1.59], last: [2.21, [HI7, 2.94, 3.385], [HI7, 3.785, 4.15], ['or/s07', 4.9, 5.33]], chords: 'F F C C C C G C', syl: [s(0.31, 0.325, 0, 9), s(0.405, 0.41, 1, 5), s(0.52, 0.585, 2, 9), s(0.655, 0.665, 3, 5), s(0.77, 0.865, 4, 4), s(1.6, 1.615, 4.5, 5), s(1.665, 1.805, 5, 7), s(1.905, 1.975, 6, 9), s(2.06, 2.08, 7, 7), s(2.225, 2.245, 8, 4), s(2.47, 2.52, 9, 5), s(2.66, 2.675, 10, 7), s(2.82, 2.86, 11, 5), s(2.92, 2.94, 11.5, 4), s(3.025, 3.135, 12, 2), s(3.205, 3.285, 14, 0)], words: [['उई-उई', 4], ['कर', 1], ['उछल', 2], ['पड़े,', 2], ['मुँह', 1], ['में', 1], ['पड़', 1], ['गया', 2], ['छाला!', 2]] },
};

const CHORDS = { C: [36, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69] };
const bell = (mix, play, at, n, g = 0.006) => play(mix, 'glock', KEY + 24 + n, at, 0.25, g, 0.002, 0.4), pipe = (mix, play, at, list, gain = 0.014) => list.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.01, long * BEAT * 0.66, gain, 0.02, 0.1));
/** Two beats of his swagger: heel, toe-toe; low string, high strings after it, a hand drum with a hop before the next beat. */
function strut(mix, play, chord, at, odd, { soft = 1, alone = false } = {}) {
  const [bass, ...c] = CHORDS[chord].map((n) => n + UP), b = BEAT, k = soft * (alone ? 1.25 : 1); play(mix, 'cel', bass, at, 0.5 * b, 0.016 * soft, 0.01, 0.1); play(mix, 'pizz', bass, at, 0.3, 0.032 * soft, 0.002, 0.25); play(mix, 'pizz', bass + (odd ? 7 : 12), at + b, 0.25, 0.021 * soft, 0.002, 0.2);
  [0.5, 1, 1.5].forEach((q, i) => c.forEach((n, j) => play(mix, 'pluck', n, at + q * b + j * 0.005, 0.1, (i === 1 ? 0.009 : 0.006) * k, 0.002, 0.12)));
  drum(mix, at, true, 0.036 * soft, { low: 74, high: 42 }); (odd ? [[0.75, 0.6], [1, 0.9], [1.5, 0.6], [1.75, 0.6]] : [[0.75, 0.5], [1, 0.9], [1.5, 0.5]]).forEach(([q, g]) => drum(mix, at + q * b, false, 0.022 * soft * g, { ring: 275 }));
}
const HI = [[0, 0, 0.75], [4, 0.75, 0.25], [7, 1, 1], [9, 2, 0.75], [7, 2.75, 0.25], [4, 3, 0.8]], DANCE = [[7, 0, 0.75], [9, 0.75, 0.25], [7, 1, 0.9], [4, 2, 0.75], [5, 2.75, 0.25], [7, 3, 0.9], [9, 4, 0.75], [12, 4.75, 0.25], [9, 5, 0.9], [5, 6, 0.75], [7, 6.75, 0.25], [9, 7, 0.9], [7, 8, 0.75], [9, 8.75, 0.25], [7, 9, 0.9], [4, 10, 0.75], [2, 10.75, 0.25], [0, 11, 0.9], [2, 12, 0.5], [4, 12.5, 0.5], [2, 13, 0.5], [-1, 13.5, 0.5], [0, 14, 1.4]];
const FILL = { s02: [[9, 7.5, 0.4]], s06: [[9, 15, 0.5], [12, 15.5, 0.5]] }, AT = { s02: 0, s03: 8, s04: 16, s05: 24, s06: 32, s07: 48 }, N = 64, SECOND = 4 + N + 16, LAST = SECOND + N;

rhyme({
  id: 'hin-nur-kavita-bandar', before: '06c90c07', beat: BEAT, bar: 4, key: KEY, long: 8, lines: LINES, music: 0.82,
  under: (mix, play, clip, at) => { LINES[clip].chords.split(' ').forEach((c, i) => strut(mix, play, c, at + i * 2 * BEAT, i % 2)); if (FILL[clip]) pipe(mix, play, at, FILL[clip], 0.008); if (clip === 's07') [0, 1, 2, 3].forEach((q) => bell(mix, play, at + (q + 0.5) * BEAT, 5 + (q % 2) * 4, 0.005)); },
  close: (mix, play, at) => { [36, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n + UP, at + i * 0.045, 1.6, 0.02 - i * 0.0013, 0.003, 1)); [60, 64, 67].forEach((n) => play(mix, 'pizz', n + UP, at, 0.4, 0.016, 0.002, 0.4)); drum(mix, at, true, 0.05, { low: 74, high: 42 }); [12, 16, 19, 24].forEach((n, i) => bell(mix, play, at + 0.3 + i * 0.1, n - 12)); },
  whole: {
    clip: 's08', last: LAST, sung: [4, SECOND].flatMap((b) => Object.entries(AT).map(([l, q]) => [l, b + q])), music: [[0, 4], [SECOND - 16, SECOND]],
    more: (mix, play, t) => { ['C', 'G'].forEach((c, i) => strut(mix, play, c, t + i * 2 * BEAT, i % 2, { alone: true })); pipe(mix, play, t, HI); const d = t + (SECOND - 16) * BEAT; ['C', 'C', 'F', 'F', 'C', 'C', 'G', 'C'].forEach((c, i) => strut(mix, play, c, d + i * 2 * BEAT, i % 2, { soft: 1.05, alone: true })); pipe(mix, play, d, DANCE); },
  },
  spoken: { en: [2.5, 1.81, 2.4, 2.05, 3.96, 4.95], mr: [2.13, 1.6, 2.85, 1.8, 4.62, 4.8], or: [2.45, 2.14, 2.8, 2.15, 4.98, 5.58] }, intro: { hi: 1.55, en: 2.32, mr: 1.9, or: 2.2 },
}, process.argv.slice(2));
