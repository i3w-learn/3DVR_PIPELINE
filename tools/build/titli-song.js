/**
 * The song of hin-nur-kavita-titli: light and fluttering, like her wings.
 *
 *   node tools/build/titli-song.js <folder of instrument notes> <folder for the clips> [--song]
 *
 * Nobody has recorded this rhyme freely, so the lesson's own Hindi voice sings it (tools/lib/hindi-rhyme.js). The tune is our own. Real
 * instruments play with her (VS Chamber Orchestra: Community Edition, CC0); the small drum is worked out from sine waves.
 *
 * It writes the clips s02 to s08 for every language: the sung line, always in Hindi, and after it the SPOKEN meaning, cut out of the old
 * clips and not changed in any way. times.json goes to tools/build/titli-times.json; every act follows it. --song: only to listen to.
 */
import { drum, rhyme, s } from '../lib/hindi-rhyme.js';

const BEAT = 0.4, UP = -3, KEY = 60 + UP, TI = ['or/s06', 2.17, 2.36]; // TI: a clear "ती"; in the Hindi clips it is only breathed
const LINES = {
  s02: { from: 0.29, to: 1.745, last: [1.03, ['hi/s02', 0.29, 1.01]], chords: 'C C F C', syl: [s(0.3, 0.32, 0, 4), s(0.42, 0.495, 0.5, 7), s(0.62, 0.686, 2, 5), s(0.8, 0.893, 3, 4), s(1.035, 1.06, 4, 5), s(1.16, 1.235, 4.5, 9), s(1.36, 1.426, 6, 7), s(1.54, 1.633, 7, 4)], words: [['तितली', 2], ['रानी,', 2], ['तितली', 2], ['रानी,', 2]] },
  s03: { from: 0.255, to: 1.89, last: [1.08, ['hi/s03', 0.255, 1.065]], chords: 'C C G G', syl: [s(0.262, 0.32, 0, 4), s(0.405, 0.43, 0.5, 4), s(0.53, 0.64, 1.5, 5), s(0.735, 0.77, 2, 7), s(0.885, 0.95, 3, 4), s(1.087, 1.145, 4, 2), s(1.23, 1.255, 4.5, 2), s(1.355, 1.465, 5.5, 4), s(1.56, 1.595, 6, 5), s(1.71, 1.775, 7, 2)], words: [['बड़ी', 2], ['सयानी,', 3], ['बड़ी', 2], ['सयानी।', 3]] },
  s04: { from: 0.295, to: 2.15, gap: [1.09, 1.39], chords: 'C C F C', syl: [s(0.3, 0.335, 0, 4), s(0.55, 0.58, 1, 4), s(0.63, 0.69, 1.5, 7), s(0.92, 0.98, 3, 4), s(1.4, 1.43, 4, 9), s(1.69, 1.73, 5, 9), s(1.82, 1.895, 6, 7), s(1.975, 2.01, 7, 4)], words: [['रंग-बिरंगे', 4], ['पंख', 1], ['तुम्हारे,', 3]] },
  s05: { from: 0.3, to: 1.985, gap: [0.77, 0.945], last: [1.715, ['hi/s05', 1.425, 1.695]], chords: 'F C G C', syl: [s(0.31, 0.41, 0, 9), s(0.58, 0.626, 1, 5), s(0.96, 1.11, 2, 7), s(1.24, 1.303, 3, 4), s(1.42, 1.493, 4, 5), s(1.595, 1.62, 5, 2), s(1.72, 1.783, 6, 4), s(1.885, 1.91, 7, 0)], words: [['लगते', 2], ['सबको', 2], ['प्यारे-प्यारे।', 4]] },
  s06: { from: 0.215, to: 2, gap: [0.96, 1.3], last: [1.81, TI], chords: 'C C F C', syl: [s(0.22, 0.32, 0, 0), s(0.47, 0.583, 1, 4), s(0.755, 0.817, 2, 7), s(1.305, 1.33, 3, 4), s(1.44, 1.49, 4, 5), s(1.615, 1.686, 5, 9), s(1.82, 1.895, 6, 7)], words: [['फूल-फूल', 2], ['पर', 1], ['तुम', 1], ['मँडराती,', 3]] },
  s07: { from: 0.305, to: 1.93, gap: [1.2, 1.42], last: [1.74, TI], chords: 'C C G C', syl: [s(0.31, 0.365, 0, 7), s(0.47, 0.55, 1, 7), s(0.645, 0.7, 2, 4), s(0.775, 0.85, 3, 4), s(0.94, 0.96, 4, 5), s(1.43, 1.47, 5, 2), s(1.565, 1.61, 6, 4), s(1.75, 1.825, 7, 0)], words: [['मीठा-मीठा', 4], ['रस', 1], ['पी', 1], ['जाती।', 2]] },
};
for (const l of Object.values(LINES)) if (l.syl.at(-1).beat === 7) l.end = 7.85;

const CHORDS = { C: [36, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69] };
const bell = (mix, play, at, n, g = 0.006) => play(mix, 'glock', KEY + 24 + n, at, 0.25, g, 0.002, 0.4), flute = (mix, play, at, list, gain = 0.015) => list.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.02, long * BEAT * 0.88, gain, 0.03, 0.12));
/** Two beats: a soft plucked bass, a harp that flutters up and down in halves of a beat, still strings, a finger drum. */
function flap(mix, play, chord, at, odd, { soft = 1, alone = false } = {}) {
  const [bass, a, b, c] = CHORDS[chord].map((n) => n + UP); play(mix, 'pizz', bass, at, 0.35, 0.026 * soft, 0.002, 0.3); if (odd) play(mix, 'pizz', bass + 7, at + 1.5 * BEAT, 0.2, 0.014 * soft, 0.002, 0.2);
  [a, b, c, b].forEach((n, i) => play(mix, 'harp', n + (i === 2 ? 0 : 12), at + i * 0.5 * BEAT, 0.3, (i ? 0.0065 : 0.009) * soft * (alone ? 1.3 : 1), 0.002, 0.4)); [a, b, c].forEach((n) => play(mix, 'vln', n + 12, at - 0.06, 2 * BEAT - 0.06, 0.0024 * soft, 0.2, 0.35));
  drum(mix, at, true, 0.024 * soft, { low: 92, high: 30 }); [[0.5, 0.35], [1, 0.8], [1.5, 0.5]].forEach(([q, k]) => drum(mix, at + q * BEAT, false, 0.019 * soft * k, { ring: 330 }));
}
const HI = [[4, 0, 0.5], [7, 0.5, 0.5], [12, 1, 1], [9, 2, 0.5], [7, 2.5, 0.5], [4, 3, 0.9]], DANCE = [[7, 0, 0.5], [9, 0.5, 0.5], [7, 1, 0.5], [4, 1.5, 0.5], [7, 2, 1.5], [9, 4, 0.5], [12, 4.5, 0.5], [9, 5, 0.5], [5, 5.5, 0.5], [7, 6, 1.5], [4, 8, 0.5], [5, 8.5, 0.5], [7, 9, 0.5], [9, 9.5, 0.5], [12, 10, 1], [7, 11, 1], [5, 12, 0.5], [4, 12.5, 0.5], [2, 13, 0.5], [7, 13.5, 0.5], [0, 14, 1.6]];
const FILL = { s06: [[9, 7, 0.5], [12, 7.5, 0.5]] }, ORDER = Object.keys(LINES), L = 8, SECOND = 4 + 6 * L + 16, LAST = SECOND + 6 * L;

rhyme({
  id: 'hin-nur-kavita-titli', before: '06c90c07', beat: BEAT, bar: 4, key: KEY, long: L, lines: LINES, music: 1.1,
  under: (mix, play, clip, at) => { LINES[clip].chords.split(' ').forEach((c, i) => flap(mix, play, c, at + i * 2 * BEAT, i % 2)); LINES[clip].syl.forEach((q) => { if (q.beat % 2 === 0) bell(mix, play, at + q.beat * BEAT, q.note - 12, 0.0035); }); if (FILL[clip]) flute(mix, play, at, FILL[clip], 0.009); },
  close: (mix, play, at) => { [36, 48, 55, 60, 64, 67, 72, 76].forEach((n, i) => play(mix, 'harp', n + UP, at + i * 0.055, 2, 0.02 - i * 0.0012, 0.003, 1.1)); [60, 64, 67].forEach((n) => play(mix, 'vln', n + UP, at, 1.1, 0.005, 0.2, 1.1)); [12, 16, 19, 24, 28].forEach((n, i) => bell(mix, play, at + 0.4 + i * 0.09, n - 12, 0.006)); },
  whole: {
    clip: 's08', last: LAST, sung: [...ORDER.map((l, i) => [l, 4 + i * L]), ...ORDER.map((l, i) => [l, SECOND + i * L])], music: [[0, 4], [SECOND - 16, SECOND]],
    more: (mix, play, t) => { ['C', 'G'].forEach((c, i) => flap(mix, play, c, t + i * 2 * BEAT, i % 2, { alone: true })); flute(mix, play, t, HI); const d = t + (SECOND - 16) * BEAT; ['C', 'C', 'F', 'C', 'C', 'Am', 'G', 'C'].forEach((c, i) => flap(mix, play, c, d + i * 2 * BEAT, i % 2, { soft: 1.05, alone: true })); flute(mix, play, d, DANCE); },
  },
  spoken: { en: [2.15, 2.5, 2.45, 2.5, 2.9, 3.05], mr: [2.28, 2.6, 2.65, 2, 2.8, 2.3], or: [2.6, 2.5, 3.1, 2.76, 2.6, 2.12] }, intro: { hi: 1.95, en: 2.97, mr: 2.1, or: 2.35 },
}, process.argv.slice(2));
