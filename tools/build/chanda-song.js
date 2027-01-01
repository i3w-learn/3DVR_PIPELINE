/**
 * The song of hin-nur-kavita-chanda: a slow lullaby in three-time.
 *
 *   node tools/build/chanda-song.js <folder of instrument notes> <folder for the clips> [--song]
 *
 * Nobody has recorded this rhyme freely, so the lesson's own Hindi voice sings it: the ten lines of its spoken clips are kept, only the
 * silences inside them are taken out, and every syllable is set on a note of a small tune (follow in tools/lib/song.js). The tune is our
 * own. Real instruments play with her (VS Chamber Orchestra: Community Edition, CC0); the hand drum is worked out here from sine waves.
 *
 * It writes the clips s02 to s12 for every language: the sung line, always in Hindi, and after it the SPOKEN meaning, cut out of the old
 * clips and not changed in any way. Those are read from git (commit b21d00d6), so this can be run again. When each word is sung goes to
 * chanda-times.json; every act follows it. --song writes only song.wav, voice.wav and band.wav, to listen to.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SR, band, decode, echo, follow, level, singer, smooth, through, write } from '../lib/song.js';

const BEAT = 0.3, BAR = 3, UP = -4, KEY = 60 + UP, T0 = 0.5, FIRST = 2.6; // BEAT: a third of a bar. UP: the whole song, in half tones. T0: beat 0 of a short clip. FIRST: beat 0 of the whole song.
const [NOTES, OUT] = process.argv.slice(2), HERE = path.dirname(fileURLToPath(import.meta.url)), ID = 'hin-nur-kavita-chanda', LANGS = ['hi', 'en', 'mr', 'or'];
fs.mkdirSync(OUT, { recursive: true });
/** A clip as it was before the song. */
const old = (lang, clip) => { const f = path.join(OUT, `.old-${lang}-${clip}.mp3`); fs.writeFileSync(f, execFileSync('git', ['show', `b21d00d6:app/assets/audio/${lang}/${ID}-${clip}.mp3`], { cwd: HERE, maxBuffer: 1 << 26 })); return f; };
const clipOf = (lang, clip) => { const f = old(lang, clip), x = decode(f); fs.unlinkSync(f); return x; };

/* ---- The ten lines ---- */
/**
 * syl: at [consonant, vowel] in seconds of the Hindi clip, beat, note above the key; the last sound ends on beat 11. gap: a silence inside the line, taken out.
 * Where the end is creaky, `last` [cut, clip, a, b]: from second `cut` on, the same syllables out of another clip (a to b), where they are said clearly.
 * The Odia clips say the Hindi lines too; that voice is a little brighter, so its pieces are darkened until the two sound alike.
 */
const s = (c, v, beat, note) => ({ at: [c, v], beat, note }), KE = ['hi/s12', 2.79, 2.965], MEIN = ['or/s05', 2.47, 2.81], TALIYAN = ['or/s09', 1.47, 2.03], KHAENGE = ['or/s11', 2.06, 2.7];
const LINES = {
  s02: { from: 0.265, to: 1.645, gap: [1.0, 1.18], last: [1.47, ...KE], chords: 'C C F C', syl: [s(0.27, 0.325, 0, 4), s(0.455, 0.5, 2, 5), s(0.61, 0.685, 3, 7), s(0.8, 0.875, 5, 4), s(1.19, 1.275, 6, 9), s(1.42, 1.545, 9, 7)], words: [['चंदा', 2], ['मामा', 2], ['दूर', 1], ['के,', 1]] },
  s03: { from: 0.295, to: 1.685, gap: [1.07, 1.27], last: [1.51, ...KE], chords: 'C C Am G', syl: [s(0.3, 0.325, 0, 7), s(0.45, 0.48, 2, 5), s(0.565, 0.64, 3, 4), s(0.695, 0.78, 4, 4), s(0.9, 0.93, 5, 2), s(1.28, 1.35, 6, 4), s(1.46, 1.585, 9, 2)], words: [['पुए', 2], ['पकाएँ', 3], ['बूर', 1], ['के।', 1]] },
  s04: { from: 0.305, to: 1.53, last: [1.19, ...MEIN], chords: 'C C F C', syl: [s(0.31, 0.325, 0, 4), s(0.45, 0.625, 3, 7), s(0.72, 0.75, 5, 4), s(0.82, 0.94, 6, 9), s(1.02, 1.085, 8, 9), s(1.19, 1.32, 9, 7)], words: [['आप', 1], ['खाएँ', 2], ['थाली', 2], ['में,', 1]] },
  s05: { from: 0.31, to: 2.25, gap: [0.87, 1.19], last: [1.91, ...MEIN], chords: 'F C G C', syl: [s(0.315, 0.41, 0, 5), s(0.53, 0.575, 2, 5), s(0.67, 0.755, 3, 4), s(1.21, 1.335, 5, 4), s(1.5, 1.63, 6, 2), s(1.75, 1.8, 8, -1), s(1.91, 2.04, 9, 0)], words: [['मुन्ने', 2], ['को', 1], ['दें', 1], ['प्याली', 2], ['में।', 1]] },
  s06: { from: 0.3, to: 1.32, end: 8.8, chords: 'Am G Am Am', syl: [s(0.305, 0.4, 0, 4), s(0.52, 0.585, 2, 4), s(0.685, 0.73, 3, 2), s(0.8, 0.83, 5, 2), s(0.925, 1.02, 6, 0), s(1.155, 1.255, 8.5, 0)], words: [['प्याली', 2], ['गई', 2], ['टूट,', 2]] },
  s07: { from: 0.315, to: 1.41, end: 10.4, gap: [1.04, 1.17], chords: 'Dm Am G G', syl: [s(0.32, 0.4, 0, 5), s(0.55, 0.585, 2, 5), s(0.71, 0.77, 3, 4), s(0.86, 0.91, 5, 4), s(1.19, 1.26, 6, 2)], words: [['मुन्ना', 2], ['गया', 2], ['रूठ।', 1]] },
  s08: { from: 0.315, to: 1.645, gap: [0.84, 0.98], chords: 'C C F C', syl: [s(0.32, 0.42, 0, 4), s(0.5, 0.53, 1, 4), s(0.64, 0.7, 2, 4), s(0.99, 1.02, 3, 5), s(1.09, 1.12, 4, 7), s(1.205, 1.32, 6, 9), s(1.41, 1.47, 8, 9), s(1.53, 1.57, 9, 7)], words: [['लाएँगे', 3], ['नई', 2], ['प्यालियाँ,', 3]] },
  s09: { from: 0.305, to: 1.945, gap: [1.2, 1.385], last: [1.385, ...TALIYAN], chords: 'C F Am G', syl: [s(0.31, 0.375, 0, 7), s(0.47, 0.525, 1, 7), s(0.65, 0.7, 3, 5), s(0.785, 0.845, 4, 5), s(0.97, 1.07, 5, 5), s(1.395, 1.415, 6, 4), s(1.5, 1.577, 8, 4), s(1.67, 1.74, 9, 2)], words: [['बजा-बजा', 4], ['के', 1], ['तालियाँ,', 3]] },
  s10: { from: 0.315, to: 1.43, chords: 'C C F C', syl: [s(0.32, 0.41, 0, 4), s(0.55, 0.595, 2, 5), s(0.7, 0.785, 3, 7), s(0.86, 0.93, 5, 4), s(0.99, 1.03, 6, 9), s(1.11, 1.14, 8, 9), s(1.21, 1.28, 9, 7)], words: [['मुन्ने', 2], ['को', 1], ['मनाएँगे,', 4]] },
  s11: { from: 0.255, to: 1.72, last: [1.1, ...KHAENGE], chords: 'F C G C', syl: [s(0.26, 0.325, 0, 5), s(0.5, 0.6, 1, 9), s(0.74, 0.84, 3, 7), s(0.885, 0.95, 4, 7), s(1.01, 1.04, 5, 4), s(1.105, 1.235, 6, 5), s(1.36, 1.39, 8, 2), s(1.465, 1.53, 9, 0)], words: [['हम', 1], ['दूध-मलाई', 4], ['खाएँगे।', 3]] },
};
const J = Math.round(0.008 * SR), heard = {}, DARKER = 'equalizer=f=700:t=o:w=1:g=-2,highshelf=f=1900:g=-4.5', other = (name) => (heard[name] ??= name.startsWith('or') ? through(clipOf(...name.split('/')), DARKER) : clipOf(...name.split('/')));
/** `y` after the first `n` of `x`, 8 ms from one to the other. */
const join = (x, n, y) => { const z = new Float32Array(n + y.length); z.set(x.subarray(0, n)); for (let i = 0; i < y.length; i++) { const k = i < J ? smooth(i / J) : 1; z[n + i] = (i < J ? (x[n + i] || 0) * (1 - k) : 0) + y[i] * k; } return z; };
for (const [clip, l] of Object.entries(LINES)) {
  l.end ??= 11; l.chords = l.chords.split(' '); let x = clipOf('hi', clip); if (l.last) { const [cut, from, a, b] = l.last; x = join(x, Math.round(cut * SR), other(from).slice(Math.round(a * SR), Math.round((b + 0.04) * SR))); }
  if (l.gap) { const [a, b] = l.gap; x = join(x, Math.round(a * SR), x.slice(Math.round(b * SR))); for (const q of l.syl) q.at = q.at.map((t) => (t > a ? t - (b - a) : t)); l.to -= b - a; }
  const f = path.join(OUT, `.line-${clip}.wav`); write(f, x.slice(0, Math.round((l.to + 0.06) * SR))); l.voice = singer(f, { to: 3.2, lo: 90, hi: 520 }); fs.unlinkSync(f);
}

/* ---- The players ---- */
const CHORDS = { C: [36, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69], Dm: [38, 57, 62, 65] }, play = band(NOTES);
/** A small hand drum: `deep` is the open left hand, whose tone falls, else the ringing right hand. */
function drum(mix, at, deep, gain) {
  const o = Math.round(at * SR), n = Math.round((deep ? 0.36 : 0.15) * SR); let a = 0, seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  for (let i = 0; i < n && o + i < mix.length; i++) { const t = i / SR, f = deep ? 70 + 46 * Math.exp(-t * 24) : 262 + 20 * Math.exp(-t * 60); a += 2 * Math.PI * f / SR; const body = Math.sin(a) + (deep ? 0.12 : 0.26) * Math.sin(a * (deep ? 2.02 : 1.52)); if (o + i >= 0) mix[o + i] += gain * (body * Math.exp(-t * (deep ? 9 : 26)) + rnd() * 0.16 * Math.exp(-t * 240)) * smooth(t / 0.002) * (1 - smooth((t - n / SR + 0.03) / 0.03)); }
}
const bell = (mix, at, n, g = 0.007) => play(mix, 'glock', KEY + 24 + n, at, 0.5, g, 0.002, 0.7), flute = (mix, at, notes, gain = 0.015) => notes.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.02, long * BEAT * 0.9, gain, 0.04, 0.16));
/** One bar: a low plucked note, a harp that rocks up and down, still strings, a very soft hand drum. */
function bar(mix, chord, at, odd, { soft = 1, drums = true, warm = 1 } = {}) {
  const [bass, a, b, c] = CHORDS[chord].map((n) => n + UP); play(mix, 'pizz', bass, at, 0.5, 0.026 * soft, 0.002, 0.4); [[a, 0], [c, 1], [b, 2], [a + 12, 1.5]].forEach(([n, q], i) => play(mix, 'harp', n, at + q * BEAT, 0.5, (i === 3 ? 0.0035 : i ? 0.008 : 0.01) * soft, 0.003, 0.6));
  [a, b, c].forEach((n) => play(mix, 'vln', n, at - 0.08, BAR * BEAT - 0.05, 0.0034 * soft * warm, 0.3, 0.45)); if (drums) (odd ? [[0, 0, 0.5], [1, 0, 0.35], [2, 0, 0.5]] : [[0, 1, 1], [1, 0, 0.35], [2, 0, 0.5]]).forEach(([q, deep, k]) => drum(mix, at + q * BEAT, deep, 0.04 * soft * k * (deep ? 1.4 : 0.5)));
}
const FILL = { s02: [[7, 10, 1], [9, 11, 1]], s04: [[9, 10, 1], [7, 11, 1]], s08: [[7, 10, 1], [12, 11, 1]], s10: [[9, 10, 1], [12, 11, 1]] }, SAD = ['s06', 's07'];
const under = (mix, clip, at) => { const sad = SAD.includes(clip); LINES[clip].chords.forEach((c, i) => bar(mix, c, at + i * BAR * BEAT, i % 2, { soft: sad ? 0.8 : 1, drums: !sad, warm: sad ? 1.5 : 1 })); LINES[clip].syl.forEach((q) => { if (q.beat % 3 === 0 && !sad) bell(mix, at + q.beat * BEAT, q.note - 12, 0.0045); }); if (FILL[clip]) flute(mix, at, FILL[clip], 0.008); };
const close = (mix, at) => { [36, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n + UP, at + i * 0.08, 2.2, 0.02 - i * 0.0013, 0.003, 1.2)); [55, 60, 64].forEach((n) => play(mix, 'vln', n + UP, at, 1.3, 0.005, 0.25, 1.2)); [12, 16, 19, 24].forEach((n, i) => bell(mix, at + 0.5 + i * 0.16, n - 12, 0.006)); };

/** A piece of the song `seconds` long, beat 0 at `t0`: [line, beat] pairs, `more(mix, t0)` for music alone, `end`: the beat of the last chord. */
function piece(seconds, t0, sung, { more, end, fade = 0.7 } = {}) {
  const n = Math.round(seconds * SR), solo = new Float32Array(n), them = new Float32Array(n), words = [];
  for (const [l, b] of sung) { words.push(...follow(LINES[l].voice, solo, LINES[l], t0 + b * BEAT, { beat: BEAT, key: KEY })); under(them, l, t0 + b * BEAT); } more?.(them, t0); if (end != null) close(them, t0 + end * BEAT);
  const m = through(them, 'highpass=f=50,equalizer=f=2600:t=q:w=0.8:g=-3,volume=1.2'), v = through(solo, 'highpass=f=110,equalizer=f=3200:t=q:w=0.9:g=2.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1.25'), wet = new Float32Array(n), out = new Float32Array(n);
  for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.6 + (m[i] || 0) * 0.7; const e = echo(wet); for (let i = 0; i < n; i++) out[i] = ((v[i] || 0) + (m[i] || 0) + e[i] * 0.26) * (1 - smooth((i / SR - (seconds - fade)) / fade)); return { x: out, voice: v, band: m, words };
}
/** Four bars of flute, six lines, four bars while Munna sulks and the music turns kind again, four lines, the last chord. */
const L = 12, SULK = 7 * L, LAST = 12 * L, IN = [[7, 0, 2], [4, 2, 1], [5, 3, 2], [9, 5, 1], [7, 6, 2], [4, 8, 1], [2, 9, 2.6]], KIND = [[4, 0, 2], [2, 2, 1], [0, 3, 2], [5, 5, 1], [4, 6, 1], [5, 7, 1], [7, 8, 1], [9, 9, 2], [7, 11, 1]];
const song = (t0) => piece(t0 + LAST * BEAT + 2.8, t0, Object.keys(LINES).map((l, i) => [l, (i + (i < 6 ? 1 : 2)) * L]), { end: LAST, fade: 1.4, more: (m, t) => {
  ['C', 'F', 'C', 'G'].forEach((c, i) => bar(m, c, t + i * BAR * BEAT, i % 2, { drums: i > 1 })); flute(m, t, IN); ['Am', 'F', 'C', 'G'].forEach((c, i) => bar(m, c, t + (SULK + i * BAR) * BEAT, i % 2, { drums: i > 1, warm: 1.4 })); flute(m, t + SULK * BEAT, KIND);
} });
if (process.argv.includes('--song')) { const p = song(0.3); write(path.join(OUT, 'song.wav'), level(p.x, 0.82)); write(path.join(OUT, 'voice.wav'), level(p.voice, 0.82)); write(path.join(OUT, 'band.wav'), level(p.band, 0.6)); console.log('song.wav', (p.x.length / SR).toFixed(1), 's'); process.exit(0); }

/* ---- The clips ---- */
/** Where the meaning begins in the old clips, and where the greeting of s12 ends. */
const SPOKEN = { en: [2.13, 2.2, 2.52, 2.34, 1.98, 2.2, 2.96, 2.26, 2.26, 2.82], mr: [2.5, 2.32, 2.03, 1.9, 1.5, 1.82, 2.98, 2.2, 1.65, 3.58], or: [1.98, 1.93, 2.28, 3.1, 1.86, 1.78, 2.6, 2.42, 1.9, 3.08] }, INTRO = { hi: 1.7, en: 2.18, mr: 1.95, or: 2.05 }, GAP = 0.4;
/** Without the silence before and after. */
const talk = (x) => { let a = 0, b = x.length; const loud = (v) => Math.abs(v) > 0.008; while (a < b && !loud(x[a])) a++; while (b > a && !loud(x[b - 1])) b--; return b - a > SR * 0.3 ? x.slice(Math.max(0, a - Math.round(0.04 * SR)), Math.min(x.length, b + Math.round(0.12 * SR))) : new Float32Array(0); };
const pieces = Object.fromEntries(Object.keys(LINES).map((l) => [l, piece(T0 + L * BEAT + 0.7, T0, [[l, 0]])])), times = {}; pieces.s12 = song(0.42);
Object.entries(pieces).forEach(([clip, p], k) => {
  const all = clip === 's12', at = all ? FIRST - 0.42 : 0, sung = level(p.x, 0.66), ends = +(at + sung.length / SR).toFixed(2), words = p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]);
  times[clip] = all ? { songEnds: ends, beat: BEAT, bar: BAR, firstBeat: FIRST, music: [[0, L], [SULK, SULK + L], [LAST - 0.5, LAST]], lastChord: +(FIRST + LAST * BEAT).toFixed(2), words } : { songEnds: ends, words };
  for (const lang of LANGS) {
    const x = all || lang !== 'hi' ? clipOf(lang, clip) : null, said = all ? talk(x.slice(0, Math.round(INTRO[lang] * SR))) : x ? talk(x.slice(Math.round(SPOKEN[lang][k] * SR))) : new Float32Array(0), start = all ? 0 : sung.length + Math.round((GAP - 0.5) * SR);
    const out = new Float32Array(Math.max(Math.round(at * SR) + sung.length, said.length ? start + said.length : 0)); out.set(sung, Math.round(at * SR)); said.forEach((v, i) => { out[start + i] += v; });
    fs.mkdirSync(path.join(OUT, lang), { recursive: true }); write(path.join(OUT, lang, `${ID}-${clip}.mp3`), out, ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (out.length / SR).toFixed(2), 's, spoken', (said.length / SR).toFixed(2));
  }
});
fs.writeFileSync(path.join(OUT, 'chanda-times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
