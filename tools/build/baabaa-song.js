/**
 * The song of eng-nur-rhyme-baabaa.
 *
 *   node tools/build/baabaa-song.js <voice file> <folder of instrument notes> <folder for the clips> [--song]
 *
 * One singer sings the rhyme, with a piano, in a public-domain recording of Walter Crane's "The Baby's Songbook"
 * (raw/music/baabaa-voice.meta.json). They sing the OLD words: "Yes, marry, have I", "for my master", "none for
 * the little boy that lives". The lesson says "Yes sir, yes sir", "for the master", "one for the little boy who
 * lives", so those few words are put together from the singer's own sounds: "sir" is the s and the er of "master", "the"
 * comes from "the lane", "who" is the h of "have" and the oo of "you". The piano is taken out, every syllable is
 * set on a steady beat and exactly on its note (tools/lib/song.js), and real plucked strings, a harp, a flute,
 * violins and a glockenspiel play under the voice (VS Chamber Orchestra: Community Edition, CC0).
 *
 * It writes the clips s02 to s07 for every language: the sung line, and after it the SPOKEN meaning, cut out of the
 * old, all spoken clips and not changed in any way (SPOKEN says where it begins in them). Those clips are read from
 * git (commit b7b016f9), so this can be run again. When each word is sung goes to baabaa-times.json; every act follows it.
 * --song writes only song.wav, voice.wav and band.wav, to listen to.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SR, band, decode, echo, level, sing, singer, smooth, through, write } from '../lib/song.js';

const BEAT = 0.6, KEY = 62, T0 = 0.42, FIRST = 3.3; // KEY: D4. T0: beat 0 of a short clip. FIRST: beat 0 of the whole song.
const [VOICE, NOTES, OUT] = process.argv.slice(2), HERE = path.dirname(fileURLToPath(import.meta.url)), ID = 'eng-nur-rhyme-baabaa';

/* ---- The singer's sounds: [consonant, vowel, vowel's end, end] in seconds of the recording ---- */
const S = {
  baa: [20.14, 20.18, 20.6, 20.66], baa2: [20.76, 20.8, 21.18, 21.22], black: [21.28, 21.44, 21.62, 21.75], sheep: [21.76, 21.91, 22.26, 22.38], have: [22.39, 22.49, 22.7, 22.78], you: [22.77, 22.83, 23.0, 23.03], an: [23.02, 23.06, 23.33, 23.37], y: [23.36, 23.4, 23.62, 23.66], wool: [23.66, 23.76, 24.1, 24.36],
  yes: [24.95, 25.03, 25.27, 25.38], sir: [32.18, 32.24, 32.43, 32.46], three: [27.58, 27.74, 28.04, 28.08], bags: [28.14, 28.2, 28.46, 28.76], full: [28.7, 28.83, 29.06, 29.4],
  one: [30.2, 30.3, 30.62, 30.76], for: [30.76, 30.86, 31.1, 31.14], the: [36.57, 36.66, 36.9, 36.94], mas: [31.46, 31.6, 31.9, 32.14], ter: [32.14, 32.2, 32.43, 32.46],
  one2: [32.82, 32.9, 33.24, 33.34], for2: [33.34, 33.47, 33.64, 33.67], the2: [39.54, 39.61, 39.92, 39.96], dame: [34.05, 34.17, 34.56, 34.98],
  and: [32.46, 32.49, 32.66, 32.82], for3: [36.26, 36.37, 36.54, 36.57], lit: [36.95, 37.05, 37.2, 37.29], tle: [37.28, 37.31, 37.5, 37.56], boy: [37.58, 37.65, 37.94, 37.98], who: [22.83, 22.9, 23.0, 23.02], lives: [38.33, 38.42, 38.96, 39.12], down: [39.13, 39.2, 39.5, 39.56], lane: [39.97, 40.12, 40.8, 41.26],
};
const ON = { sir: [31.94, 32.1], who: [22.39, 22.47], baa: [37.56, 37.65], baa2: [37.56, 37.65] }; // a beginning taken from another word
const syl = (list) => list.map(([name, beat, long, note]) => ({ at: S[name], on: ON[name], beat, long, note }));
const LINES = {
  1: { beats: 8, chords: ['D', 'D', 'G', 'D'], syl: syl([['baa', 0, 1, 0], ['baa2', 1, 1, 0], ['black', 2, 1, 7], ['sheep', 3, 1, 7], ['have', 4, 0.5, 9], ['you', 4.5, 0.5, 11], ['an', 5, 0.5, 12], ['y', 5.5, 0.5, 9], ['wool', 6, 1.6, 7]]), words: [['Baa,', 1], ['baa,', 1], ['black', 1], ['sheep,', 1], ['have', 1], ['you', 1], ['any', 2], ['wool?', 1]] },
  2: { beats: 8, chords: ['G', 'D', 'A', 'D'], syl: syl([['yes', 0, 1, 5], ['sir', 1, 1, 5], ['yes', 2, 1, 4], ['sir', 3, 1, 4], ['three', 4, 1, 2], ['bags', 5, 1, 2], ['full', 6, 1.6, 0]]), words: [['Yes', 1], ['sir,', 1], ['yes', 1], ['sir,', 1], ['three', 1], ['bags', 1], ['full!', 1]] },
  3: { beats: 4, chords: ['D', 'G'], syl: syl([['one', 0, 1, 7], ['for', 1, 0.5, 7], ['the', 1.5, 0.5, 7], ['mas', 2, 1, 5], ['ter', 3, 0.8, 5]]), words: [['One', 1], ['for', 1], ['the', 1], ['master,', 2]] },
  4: { beats: 4, chords: ['D', 'A'], syl: syl([['one2', 0, 1, 4], ['for2', 1, 0.5, 4], ['the2', 1.5, 0.5, 4], ['dame', 2, 1.5, 2]]), words: [['One', 1], ['for', 1], ['the', 1], ['dame,', 1]] },
  5: { beats: 8, chords: ['D', 'G', 'A', 'D'], syl: syl([['and', -0.5, 0.5, 2], ['one', 0, 1, 7], ['for3', 1, 0.5, 7], ['the', 1.5, 0.5, 7], ['lit', 2, 0.5, 5], ['tle', 2.5, 0.5, 7], ['boy', 3, 0.5, 9], ['who', 3.5, 0.5, 5], ['lives', 4, 1, 4], ['down', 5, 0.5, 2], ['the2', 5.5, 0.5, 2], ['lane', 6, 1.7, 0]]), words: [['And', 1], ['one', 1], ['for', 1], ['the', 1], ['little', 2], ['boy', 1], ['who', 1], ['lives', 1], ['down', 1], ['the', 1], ['lane.', 1]] },
};
const voice = singer(VOICE, { from: 19.8, to: 42.5, lo: 250, hi: 640, piano: true });
const play = band(NOTES), noise = {}; for (const f of ['tamb_1', 'tamb_2', 'sleigh_1']) { const file = path.join(NOTES, `${f}.wav`); noise[f] = decode(file, 'highpass=f=1200'); }
const tap = (mix, who, at, gain, long = 0.25) => { const x = noise[who], o = Math.round(at * SR); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i0 = 0; while (Math.abs(x[i0]) < top * 0.05) i0++; for (let i = 0; i < long * SR && i0 + i < x.length && o + i < mix.length; i++) mix[o + i] += x[i0 + i] / top * gain * (1 - smooth(i / (long * SR))); };

/* ---- The players ---- */
const CHORDS = { D: { bass: [38, 45], pluck: [62, 66, 69], harp: [50, 57, 62, 66], pad: [57, 62, 66] }, G: { bass: [43, 38], pluck: [62, 67, 71], harp: [43, 55, 59, 62], pad: [59, 62, 67] }, A: { bass: [45, 40], pluck: [61, 64, 67], harp: [45, 57, 61, 64], pad: [57, 61, 64] } };
/** Two beats: the low string steps, the high strings answer on the half beats, the harp runs softly. */
function bar(mix, chord, at, { soft = 1, dance = false } = {}) {
  const c = CHORDS[chord]; c.bass.forEach((n, i) => play(mix, 'pizz', n, at + i * BEAT, 0.42, (i ? 0.026 : 0.034) * soft, 0.002, 0.3));
  [0.5, 1.5].forEach((b) => c.pluck.forEach((n, i) => play(mix, 'pluck', n, at + b * BEAT + i * 0.012, 0.22, (dance ? 0.0125 : 0.0088) * soft, 0.002, 0.2)));
  [0, 1, 2, 3].forEach((q) => play(mix, 'harp', c.harp[q], at + q * BEAT / 2, 0.8, (q ? 0.0095 : 0.013) * soft, 0.003, 0.6)); c.pad.forEach((n) => play(mix, 'vln', n, at - 0.05, BEAT * 2 - 0.1, 0.0042 * soft, 0.3, 0.5));
}
const flute = (mix, at, notes, gain = 0.02) => notes.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.02, long * BEAT * 0.86, gain, 0.03, 0.12));
/** What the flute answers when a line has ended. */
const ANSWER = { 1: [[7, 6.5, 0.5], [9, 7, 0.5], [7, 7.5, 0.4]], 2: [[0, 6.5, 0.5], [2, 7, 0.5], [4, 7.5, 0.4]], 3: [], 4: [[2, 3.5, 0.45]], 5: [[0, 6.5, 0.5], [4, 7, 0.5], [7, 7.5, 0.5]] };
const under = (mix, n, t0, whole) => { const L = LINES[n]; L.chords.forEach((c, i) => bar(mix, c, t0 + i * 2 * BEAT)); L.syl.filter((q) => q.beat >= 0 && q.beat % 2 === 0).forEach((q) => play(mix, 'glock', KEY + 24 + q.note, t0 + q.beat * BEAT, 0.9, 0.0052, 0.001, 0.6)); flute(mix, t0, ANSWER[n], 0.013); if (whole) for (let b = 0; b < L.beats; b += 1) tap(mix, 'tamb_2', t0 + (b + 0.5) * BEAT, 0.009, 0.16); };
const close = (mix, at) => { [38, 45, 50, 57, 62, 66, 69, 74].forEach((n, i) => play(mix, 'harp', n, at + i * 0.06, 2.4, 0.024 - i * 0.0013, 0.003, 1.3)); [57, 62, 66].forEach((n) => play(mix, 'vln', n, at, 1.3, 0.006, 0.25, 1.3)); play(mix, 'pizz', 38, at, 0.6, 0.034, 0.002, 0.5); play(mix, 'glock', 86, at + 0.48, 1.4, 0.006, 0.001, 1); play(mix, 'flute', 81, at, 1.5, 0.011, 0.05, 0.6); };

/** A piece of the song `seconds` long, beat 0 at `t0`: [line, beat] pairs, `more(mix)` for music alone, the beat of the last chord. */
function piece(seconds, t0, sung, { more, end, fade = 0.8, whole = false } = {}) {
  const n = Math.round(seconds * SR), solo = new Float32Array(n), them = new Float32Array(n), words = [];
  for (const [line, b] of sung) { words.push(...sing(voice, solo, LINES[line], t0 + b * BEAT, { beat: BEAT, key: KEY, bright: 1.02 })); under(them, line, t0 + b * BEAT, whole); } more?.(them, t0); if (end != null) close(them, t0 + end * BEAT);
  const m = through(them, 'highpass=f=58,equalizer=f=130:t=q:w=0.9:g=-3,volume=0.62'), v = through(solo, 'highpass=f=170,equalizer=f=420:t=q:w=1:g=-2,equalizer=f=3100:t=q:w=0.9:g=4,highshelf=f=6500:g=-1,deesser=i=0.55,acompressor=threshold=-22dB:ratio=2.6:attack=8:release=140:makeup=1.6'), out = new Float32Array(n), wet = new Float32Array(n);
  for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.5 + (m[i] || 0) * 0.7; const e = echo(wet); for (let i = 0; i < n; i++) out[i] = ((v[i] || 0) + (m[i] || 0) + e[i] * 0.28) * (1 - smooth((i / SR - (seconds - fade)) / fade)) ; return { x: out, voice: v, band: m, words };
}
const VERSE = [[1, 0], [2, 8], [3, 16], [4, 20], [5, 24]], DANCE = [[0, 0, 0.5], [4, 0.5, 0.5], [7, 1, 0.5], [4, 1.5, 0.5], [5, 2, 0.5], [9, 2.5, 0.5], [7, 3, 0.5], [5, 3.5, 0.5], [4, 4, 0.5], [2, 4.5, 0.5], [-1, 5, 0.5], [2, 5.5, 0.5], [0, 6, 0.9], [7, 7, 0.5]];
/** Four beats of flute, the verse, eight beats to dance to, the verse again, the last chord. */
const song = (t0) => piece(t0 + 76 * BEAT + 4, t0, [...VERSE.map(([l, b]) => [l, b + 4]), ...VERSE.map(([l, b]) => [l, b + 44])], { whole: true, end: 76, fade: 1.6, more: (m, t) => {
  bar(m, 'D', t, { soft: 1.2 }); bar(m, 'A', t + 2 * BEAT, { soft: 1.2 }); flute(m, t, [[7, 0, 0.5], [4, 0.5, 0.5], [0, 1, 0.5], [4, 1.5, 0.5], [5, 2, 0.5], [4, 2.5, 0.5], [2, 3, 0.5], [-1, 3.5, 0.5]], 0.02);
  const d = t + 36 * BEAT; ['D', 'G', 'A', 'D'].forEach((c, i) => bar(m, c, d + i * 2 * BEAT, { soft: 1.3, dance: true })); flute(m, d, DANCE, 0.024); for (let b = 0; b < 8; b += 0.5) tap(m, b % 1 ? 'tamb_2' : 'tamb_1', d + b * BEAT, b % 1 ? 0.012 : 0.017, 0.2); for (let b = 0; b < 8; b += 2) tap(m, 'sleigh_1', d + b * BEAT, 0.02, 0.4);
} });

if (process.argv.includes('--song')) { const p = song(0.3); fs.mkdirSync(OUT, { recursive: true }); write(path.join(OUT, 'song.wav'), level(p.x, 0.82)); write(path.join(OUT, 'voice.wav'), level(p.voice, 0.82)); write(path.join(OUT, 'band.wav'), level(p.band, 0.5)); write(path.join(OUT, 'clean.wav'), voice.raw); const rms = (x) => { let e = 0, n = 0; for (const v of x) if (Math.abs(v) > 0.003) { e += v * v; n++; } return 10 * Math.log10(e / n); }; console.log(JSON.stringify(p.words)); console.log('voice above the music:', (rms(p.voice) - rms(p.band)).toFixed(1), 'dB'); process.exit(0); }

/* ---- The clips ---- */
const SPOKEN = { hi: { s02: 4.55, s03: 4.75, s04: 1.98, s05: 1.7, s06: 4.58 }, mr: { s02: 4.28, s03: 3.55, s04: 2.75, s05: 2.14, s06: 5.18 }, or: { s02: 4.82, s03: 4.66, s04: 1.98, s05: 2.06, s06: 4.66 } }, INTRO = { en: 2.55, hi: 2.55, mr: 2.6, or: 2.7 }, GAP = 0.45;
const old = (lang, name) => { const f = path.join(OUT, `.old-${lang}-${name}`); fs.writeFileSync(f, execFileSync('git', ['show', `b7b016f9:app/assets/audio/${lang}/${name}`], { cwd: HERE, maxBuffer: 1 << 26 })); const x = decode(f); fs.unlinkSync(f); return x; };
/** Without the silence before and after. */
const talk = (x) => { let a = 0, b = x.length; const loud = (v) => Math.abs(v) > 0.006; while (a < b && !loud(x[a])) a++; while (b > a && !loud(x[b - 1])) b--; return b - a > SR * 0.3 ? x.slice(Math.max(0, a - Math.round(0.05 * SR)), Math.min(x.length, b + Math.round(0.12 * SR))) : new Float32Array(0); };
const one = (n, late = 0) => piece(T0 + (LINES[n].beats + late) * BEAT + 0.8, T0 + late * BEAT, [[n, 0]]), pieces = { s02: one(1), s03: one(2), s04: one(3), s05: one(4), s06: one(5, 0.5), s07: song(0.42) }, times = {}; fs.mkdirSync(OUT, { recursive: true });
for (const [clip, p] of Object.entries(pieces)) {
  const all = clip === 's07', at = all ? FIRST - 0.42 : 0, sung = level(p.x, 0.62), ends = +(at + sung.length / SR).toFixed(2); times[clip] = { songEnds: ends, words: p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]) };
  if (all) times[clip] = { songEnds: ends, beat: BEAT, firstBeat: FIRST, music: [[0, 4], [36, 44]], lastChord: +(FIRST + 76 * BEAT).toFixed(2), words: times[clip].words };
  for (const lang of ['en', 'hi', 'mr', 'or']) {
    const name = `${ID}-${clip}.mp3`, said = all ? talk(old(lang, name).slice(0, Math.round(INTRO[lang] * SR))) : lang === 'en' ? new Float32Array(0) : talk(old(lang, name).slice(Math.round(SPOKEN[lang][clip] * SR)));
    const start = all ? 0 : sung.length + Math.round(GAP * SR), out = new Float32Array(Math.max(Math.round(at * SR) + sung.length, said.length ? start + said.length : 0)); out.set(sung, Math.round(at * SR)); said.forEach((v, i) => { out[start + i] += v; });
    fs.mkdirSync(path.join(OUT, lang), { recursive: true }); write(path.join(OUT, lang, name), out, ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (out.length / SR).toFixed(2), 's, spoken', (said.length / SR).toFixed(2), 's');
  }
}
fs.writeFileSync(path.join(OUT, 'baabaa-times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
