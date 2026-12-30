/**
 * The song of eng-nur-rhyme-jackjill.
 *
 *   node tools/build/jackjill-song.js <folder of the recording> <folder of instrument notes> <folder for the clips> [--song]
 *
 * "Jack and Jill" from The Baby's Opera (Walter Crane), sung with a soft piano for LibriVox (public domain: raw/music/jackjill-voice.meta.json).
 * The recording lies on a steady 6/8 of its own, so singer and piano are used just as they were recorded. Real instruments play softly with
 * them, and alone before, between and after (VS Chamber Orchestra: Community Edition, CC0).
 *
 * It writes the clips s02 to s05 and s07 for every language: the sung line, and after it the SPOKEN meaning, cut out of the old, all
 * spoken clips and not changed in any way. Those are read from git (commit 27e525ba), so this can be run again. When each word is
 * sung goes to jackjill-times.json; every act follows it. --song writes only song.wav, voice.wav and band.wav, to listen to.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SR, band, decode, echo, level, smooth, through, write } from '../lib/song.js';

const BEAT = 0.75, KEY = 60, T0 = 0.66, FIRST = 3.6, E = 1 / 3; // BEAT: three eighths (E), as the pianist plays. KEY: C4. T0: beat 0 of a short clip. FIRST: beat 0 of the whole song.
const [TRACKS, NOTES, OUT] = process.argv.slice(2), HERE = path.dirname(fileURLToPath(import.meta.url)), ID = 'eng-nur-rhyme-jackjill';
fs.mkdirSync(OUT, { recursive: true });

/* ---- The recording ---- */
const tape = decode(path.join(TRACKS, '33.mp3'), 'highpass=f=70,equalizer=f=3200:t=q:w=0.8:g=2.5'), ONE = 18.026; // ONE: beat 0 of the first line, in seconds of the recording
/** Lines: `from` and `to` in beats of the whole verse; words: [word, second it begins, counted from second 17 of the recording]. */
const LINES = {
  1: { at: 0, beats: 4, chords: ['C', 'C', 'Am', 'Am'], from: -0.06, to: 3.62, words: [['Jack', 1.06], ['and', 1.55], ['Jill', 1.79], ['went', 2.3], ['up', 2.58], ['the', 3.02], ['hill,', 3.3]] },
  2: { at: 4, beats: 4, chords: ['G', 'G', 'C', 'C'], from: -0.38, to: 3.86, words: [['To', 3.76], ['fetch', 4.05], ['a', 4.55], ['pail', 4.84], ['of', 5.29], ['water.', 5.55]] },
  3: { at: 8, beats: 4, chords: ['C', 'C', 'F', 'F'], from: -0.04, to: 3.62, words: [['Jack', 7.1], ['fell', 7.5], ['down', 7.77], ['and', 8.27], ['broke', 8.52], ['his', 9.02], ['crown,', 9.3]] },
  4: { at: 12, beats: 4, chords: ['G', 'G', 'C', 'C'], from: -0.36, to: 4.5, words: [['And', 9.78], ['Jill', 10.09], ['came', 10.53], ['tumbling', 10.8], ['after.', 11.54]] },
};
let peak = 0; for (let i = 18 * SR; i < 31 * SR; i++) peak = Math.max(peak, Math.abs(tape[i]));
/** Lays a line on the beat, as it was sung; returns [word, begins, ends]. */
function sing(mix, line, t0) {
  const zero = ONE + line.at * BEAT, a = Math.round((zero + line.from * BEAT) * SR), b = Math.round((zero + line.to * BEAT) * SR), o = Math.round(t0 * SR) + a - Math.round(zero * SR), up = 0.012 * SR, down = 0.08 * SR;
  for (let i = a; i < b; i++) { const q = o + i - a; if (q >= 0 && q < mix.length) mix[q] += tape[i] / peak * 0.5 * Math.min(1, (i - a) / up, (b - i) / down); }
  const on = line.words.map(([, s]) => t0 + s + 17 - zero), end = t0 + (line.to - 0.1) * BEAT; return line.words.map(([w], i) => [w, +on[i].toFixed(2), +(on[i + 1] ?? end).toFixed(2)]);
}
const play = band(NOTES), noise = {}; for (const f of ['tamb_1', 'tamb_2', 'sleigh_1']) noise[f] = decode(path.join(NOTES, `${f}.wav`), 'highpass=f=1200');
const tap = (mix, who, at, gain, long = 0.25) => { const x = noise[who], o = Math.round(at * SR); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i0 = 0; while (Math.abs(x[i0]) < top * 0.05) i0++; for (let i = 0; i < long * SR && i0 + i < x.length && o + i < mix.length; i++) mix[o + i] += x[i0 + i] / top * gain * (1 - smooth(i / (long * SR))); };

/* ---- The players ---- */
const CHORDS = { C: { bass: 36, pluck: [60, 64, 67], harp: [48, 55, 60, 64], pad: [55, 60, 64] }, Am: { bass: 45, pluck: [60, 64, 69], harp: [45, 57, 60, 64], pad: [57, 60, 64] }, F: { bass: 41, pluck: [60, 65, 69], harp: [41, 53, 57, 60], pad: [57, 60, 65] }, G: { bass: 43, pluck: [59, 62, 67], harp: [43, 55, 59, 62], pad: [55, 59, 62] } };
/** One beat of 6/8. With the singer only a low string and soft violins; alone also two light plucks and the harp in eighths. */
function pulse(mix, chord, at, { soft = 1, alone = false } = {}) {
  const c = CHORDS[chord]; play(mix, 'pizz', c.bass, at, 0.42, (alone ? 0.036 : 0.03) * soft, 0.002, 0.3); c.pad.forEach((n) => play(mix, 'vln', n, at - 0.05, BEAT - 0.1, 0.0044 * soft, 0.25, 0.5)); if (!alone) return;
  [1, 2].forEach((q) => c.pluck.forEach((n, k) => play(mix, 'pluck', n, at + q * E * BEAT + k * 0.008, 0.16, (q === 2 ? 0.012 : 0.008) * soft, 0.002, 0.16))); [0, 1, 2].forEach((q) => play(mix, 'harp', c.harp[[0, 2, 3][q]], at + q * E * BEAT, 0.8, (q ? 0.011 : 0.016) * soft, 0.003, 0.6));
}
const flute = (mix, at, notes, gain = 0.02) => notes.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.02, long * BEAT * 0.86, gain, 0.03, 0.12));
/** What the flute answers when a line has ended. */
const ANSWER = { 1: [], 2: [[7, 3 + E, E], [9, 3 + 2 * E, E]], 3: [], 4: [[4, 3 + E, E], [7, 3 + 2 * E, E]] };
const under = (mix, n, t0, full) => { const L = LINES[n]; L.chords.forEach((c, i) => pulse(mix, c, t0 + i * BEAT)); flute(mix, t0, ANSWER[n], 0.011);
  if (full) for (let b = 0; b < L.beats; b += 1) tap(mix, 'tamb_2', t0 + (b + 2 * E) * BEAT, 0.008, 0.16); };
const close = (mix, at) => { [36, 43, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n, at + i * 0.06, 2.4, 0.024 - i * 0.0013, 0.003, 1.3)); [55, 60, 64].forEach((n) => play(mix, 'vln', n, at, 1.3, 0.006, 0.25, 1.3)); play(mix, 'pizz', 36, at, 0.6, 0.034, 0.002, 0.5); play(mix, 'flute', 79, at, 1.5, 0.011, 0.05, 0.6); };

/** A piece of the song `seconds` long, beat 0 at `t0`: [line, beat] pairs, `more(mix)` for music alone, the beat of the last chord. */
function piece(seconds, t0, sung, { more, end, fade = 0.8, full = false } = {}) {
  const n = Math.round(seconds * SR), solo = new Float32Array(n), them = new Float32Array(n), words = [];
  for (const [l, b] of sung) { words.push(...sing(solo, LINES[l], t0 + b * BEAT)); under(them, l, t0 + b * BEAT, full); } more?.(them, t0); if (end != null) close(them, t0 + end * BEAT);
  const m = through(them, 'highpass=f=58,equalizer=f=130:t=q:w=0.9:g=-3,equalizer=f=2600:t=q:w=0.8:g=-4,volume=0.5'), v = through(solo, 'acompressor=threshold=-18dB:ratio=2:attack=12:release=160:makeup=1.2'), out = new Float32Array(n), wet = new Float32Array(n);
  for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.4 + (m[i] || 0) * 0.7; const e = echo(wet); for (let i = 0; i < n; i++) out[i] = ((v[i] || 0) + (m[i] || 0) + e[i] * 0.2) * (1 - smooth((i / SR - (seconds - fade)) / fade)); return { x: out, voice: v, band: m, words };
}
const VERSE = [[1, 0], [2, 4], [3, 8], [4, 12]], DANCE = [[7, 0, 2 * E], [7, 2 * E, E], [12, 1, 2 * E], [12, 1 + 2 * E, E], [14, 2, 2 * E], [14, 2 + 2 * E, E], [16, 3, 0.9], [14, 4, 2 * E], [12, 4 + 2 * E, E], [9, 5, 2 * E], [9, 5 + 2 * E, E], [7, 6, E], [5, 6 + E, E], [2, 6 + 2 * E, E], [0, 7, 0.9]];
/** Four beats of flute, the verse, eight beats to dance to, the verse again, four beats, the last chord. */
const song = (t0) => piece(t0 + 48 * BEAT + 4, t0, [...VERSE.map(([l, b]) => [l, b + 4]), ...VERSE.map(([l, b]) => [l, b + 28])], { full: true, end: 48, fade: 1.6, more: (m, t) => {
  ['C', 'C', 'G', 'C'].forEach((c, i) => pulse(m, c, t + i * BEAT, { soft: 1.2, alone: true })); flute(m, t, [[7, 0, 2 * E], [7, 2 * E, E], [12, 1, 2 * E], [12, 1 + 2 * E, E], [14, 2, 2 * E], [11, 2 + 2 * E, E], [12, 3, 0.55]], 0.02);
  const d = t + 20 * BEAT; ['C', 'C', 'G', 'C', 'G', 'F', 'G', 'C'].forEach((c, i) => pulse(m, c, d + i * BEAT, { soft: 1.3, alone: true })); flute(m, d, DANCE, 0.024); for (let b = 0; b < 8; b += 1) { tap(m, 'tamb_1', d + b * BEAT, 0.016, 0.2); tap(m, 'tamb_2', d + (b + 2 * E) * BEAT, 0.012, 0.2); }
  ['C', 'F', 'G', 'G'].forEach((c, i) => pulse(m, c, t + (44 + i) * BEAT, { alone: true })); flute(m, t + 44 * BEAT, [[16, 0, 2 * E], [14, 2 * E, E], [12, 1, 2 * E], [9, 1 + 2 * E, E], [7, 2, E], [9, 2 + E, E], [11, 2 + 2 * E, E], [14, 3, 2 * E], [11, 3 + 2 * E, E]], 0.018);
} });

if (process.argv.includes('--song')) { const p = song(0.3); write(path.join(OUT, 'song.wav'), level(p.x, 0.82)); write(path.join(OUT, 'voice.wav'), level(p.voice, 0.82)); write(path.join(OUT, 'band.wav'), level(p.band, 0.5)); const rms = (x) => { let e = 0, n = 0; for (const v of x) if (Math.abs(v) > 0.003) { e += v * v; n++; } return 10 * Math.log10(e / n); }; console.log(JSON.stringify(p.words)); console.log('voice above the music:', (rms(p.voice) - rms(p.band)).toFixed(1), 'dB'); process.exit(0); }

/* ---- The clips ---- */
const SPOKEN = { hi: { s02: 2.2, s03: 2.24, s04: 3.7, s05: 3.36 }, mr: { s02: 2.64, s03: 2.66, s04: 3.72, s05: 2.8 }, or: { s02: 3.6, s03: 2.58, s04: 3.7, s05: 3.2 } }, INTRO = { en: 2.3, hi: 1.57, mr: 2.24, or: 2.5 }, GAP = 0.45;
const old = (lang, name) => { const f = path.join(OUT, `.old-${lang}-${name}`); fs.writeFileSync(f, execFileSync('git', ['show', `27e525ba:app/assets/audio/${lang}/${name}`], { cwd: HERE, maxBuffer: 1 << 26 })); const x = decode(f); fs.unlinkSync(f); return x; };
/** Without the silence before and after. */
const talk = (x) => { let a = 0, b = x.length; const loud = (v) => Math.abs(v) > 0.006; while (a < b && !loud(x[a])) a++; while (b > a && !loud(x[b - 1])) b--; return b - a > SR * 0.3 ? x.slice(Math.max(0, a - Math.round(0.05 * SR)), Math.min(x.length, b + Math.round(0.12 * SR))) : new Float32Array(0); };
const one = (n) => piece(T0 + LINES[n].beats * BEAT + 0.7, T0, [[n, 0]]), pieces = { s02: one(1), s03: one(2), s04: one(3), s05: one(4), s07: song(0.42) }, times = {};
for (const [clip, p] of Object.entries(pieces)) {
  const all = clip === 's07', at = all ? FIRST - 0.42 : 0, sung = level(p.x, 0.62), ends = +(at + sung.length / SR).toFixed(2); times[clip] = { songEnds: ends, words: p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]) };
  if (all) times[clip] = { songEnds: ends, beat: BEAT, firstBeat: FIRST, music: [[0, 4], [20, 28], [44, 48]], lastChord: +(FIRST + 48 * BEAT).toFixed(2), words: times[clip].words };
  for (const lang of ['en', 'hi', 'mr', 'or']) {
    const name = `${ID}-${clip}.mp3`, said = all ? talk(old(lang, name).slice(0, Math.round(INTRO[lang] * SR))) : lang === 'en' ? new Float32Array(0) : talk(old(lang, name).slice(Math.round(SPOKEN[lang][clip] * SR)));
    const start = all ? 0 : sung.length + Math.round(GAP * SR), out = new Float32Array(Math.max(Math.round(at * SR) + sung.length, said.length ? start + said.length : 0)); out.set(sung, Math.round(at * SR)); said.forEach((v, i) => { out[start + i] += v; });
    fs.mkdirSync(path.join(OUT, lang), { recursive: true }); write(path.join(OUT, lang, name), out, ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (out.length / SR).toFixed(2), 's, spoken', (said.length / SR).toFixed(2), 's');
  }
}
fs.writeFileSync(path.join(OUT, 'jackjill-times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
