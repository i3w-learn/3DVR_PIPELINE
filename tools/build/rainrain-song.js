/**
 * The song of eng-nur-rhyme-rainrain.
 *
 *   node tools/build/rainrain-song.js <folder of the singer's tracks> <folder of instrument notes> <folder for the clips> [--song]
 *
 * No free recording of anybody singing "Rain, rain, go away" could be found. So the rhyme is put together, sound by
 * sound, from the singing of one person: fourteen old nursery songs sung for LibriVox (raw/music/rainrain-voice.meta.json),
 * the same singer as in "Baa Baa Black Sheep". "Rain" is the r of "ran" and the rest of "in vain"; "wants" is their own
 * "wants"; "away" is the "way" of "this is the way". The piano is taken out, every syllable is set on a steady beat and
 * exactly on its note (tools/lib/song.js), and real instruments play under the voice (VS Chamber Orchestra: Community
 * Edition, CC0): plucked strings and a glockenspiel for the drops, a harp, a flute and violins.
 *
 * It writes the clips s02 to s05 and s07 for every language: the sung line, and after it the SPOKEN meaning, cut out of
 * the old, all spoken clips and not changed in any way. Those are read from git (commit b7b016f9), so this can be run
 * again. When each word is sung goes to rainrain-times.json; every act follows it. --song writes only song.wav,
 * voice.wav and band.wav, to listen to.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SR, band, decode, echo, level, sing, singer, smooth, through, write } from '../lib/song.js';

const BEAT = 0.62, KEY = 60, T0 = 0.42, FIRST = 3.0; // KEY: C4. T0: beat 0 of a short clip. FIRST: beat 0 of the whole song.
const [TRACKS, NOTES, OUT] = process.argv.slice(2), HERE = path.dirname(fileURLToPath(import.meta.url)), ID = 'eng-nur-rhyme-rainrain';

/* ---- The singer's sounds: the pieces of the tracks that are used, laid one after another ---- */
const PIECES = { vain: ['11', 91.6, 93.0], ran: ['11', 93.2, 94.6], plain: ['11', 94.2, 95.5], wants: ['11', 68.7, 70.1], oh: ['11', 33.2, 34.8], go: ['02', 25.3, 26.8], way: ['02', 31.7, 32.9], wake: ['10', 93.3, 95.9], day: ['10', 42.4, 43.9], candle: ['03', 56.2, 57.9], chop: ['03', 61.9, 63.7], noth: ['12', 23.4, 24.9], penny: ['09', 24.3, 26.2], master: ['07', 30.6, 33.0] };
const from = {}; { const parts = [], n = 0.1; let at = 0; for (const [k, [t, a, b]] of Object.entries(PIECES)) { const x = decode(path.join(TRACKS, `${t}.mp3`), `atrim=${a}:${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st=${b - a - 0.004}:d=0.004`); parts.push(x, new Float32Array(Math.round(n * SR))); from[k] = at; at += x.length / SR + n; } const all = new Float32Array(parts.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of parts) { all.set(x, o); o += x.length; } fs.mkdirSync(OUT, { recursive: true }); write(path.join(OUT, '.voice.wav'), all); from.end = at; }
const cut = (k, ...t) => t.map((v) => from[k] + v), hush = (seconds) => cut('vain', 1.41, 1.41 + seconds), G = [...cut('go', 0.668, 0.705), 1.5], K = [...cut('candle', 0.326, 0.41), 1.5], DD = [...cut('day', 0.642, 0.672), 1.5];
/** [consonant, vowel, vowel's end, end]; the seconds are counted from the start of the piece. */
const S = {
  rain: cut('vain', 0.74, 0.8, 1.22, 1.34), go: cut('oh', 0.62, 0.66, 0.92, 1.0), a: cut('wake', 1.55, 1.6, 1.74, 1.78), way: cut('way', 0.38, 0.5, 0.82, 0.9),
  come: cut('candle', 0.4, 0.41, 0.58, 0.68), gain: cut('vain', 0.79, 0.8, 1.18, 1.34), no: cut('noth', 0.66, 0.76, 0.92, 0.95), ther: cut('master', 1.56, 1.6, 1.83, 1.86), day: cut('day', 0.66, 0.672, 0.84, 0.88),
  lit: cut('wants', 0.83, 0.9, 1.09, 1.13), tle: cut('wants', 1.12, 1.19, 1.32, 1.38), john: cut('chop', 0.3, 0.385, 0.54, 0.58), ny: cut('penny', 0.76, 0.83, 0.96, 1.0), wants: cut('wants', 0.16, 0.28, 0.42, 0.59), to: cut('wake', 1.34, 1.41, 1.7, 1.82), play: cut('vain', 0.74, 0.8, 1.16, 1.2),
};
const ON = { rain: cut('ran', 0.47, 0.62), ther: cut('way', 0.1, 0.19), play: cut('plain', 0.27, 0.42), go: hush(0.08), gain: hush(0.08), come: hush(0.1), day: hush(0.07) }; // a beginning taken from another word, or a very short silence
const HIT = { go: G, gain: G, come: K, day: DD }; // the click after that silence
const syl = (list) => list.map(([name, beat, long, note]) => ({ at: S[name], on: ON[name], hit: HIT[name], beat, long, note }));
const LINES = {
  1: { beats: 4, chords: ['C', 'Am'], syl: syl([['rain', 0, 1, 7], ['rain', 1, 1, 4], ['go', 2, 0.5, 7], ['a', 2.5, 0.5, 7], ['way', 3, 0.9, 4]]), words: [['Rain,', 1], ['rain,', 1], ['go', 1], ['away,', 2]] },
  2: { beats: 4, chords: ['F', 'C'], syl: syl([['come', 0, 0.5, 7], ['a', 0.5, 0.5, 7], ['gain', 1, 0.5, 4], ['a', 1.5, 0.5, 9], ['no', 2, 0.5, 7], ['ther', 2.5, 0.5, 7], ['day', 3, 0.9, 4]]), words: [['Come', 1], ['again', 2], ['another', 3], ['day.', 1]] },
  3: { beats: 4, chords: ['C', 'Am'], syl: syl([['lit', 0, 0.5, 7], ['tle', 0.5, 0.5, 7], ['john', 1, 0.5, 4], ['ny', 1.5, 0.5, 9], ['wants', 2, 0.5, 7], ['to', 2.5, 0.5, 7], ['play', 3, 0.9, 4]]), words: [['Little', 2], ['Johnny', 2], ['wants', 1], ['to', 1], ['play.', 1]] },
  4: { beats: 4, chords: ['F', 'GC'], syl: syl([['rain', 0, 1, 9], ['rain', 1, 1, 5], ['go', 2, 0.5, 4], ['a', 2.5, 0.5, 2], ['way', 3, 1.3, 0]]), words: [['Rain,', 1], ['rain,', 1], ['go', 1], ['away!', 2]] },
};
const voice = singer(path.join(OUT, '.voice.wav'), { from: 0, to: from.end, lo: 230, hi: 660, piano: true }); fs.unlinkSync(path.join(OUT, '.voice.wav'));
const play = band(NOTES), noise = {}; for (const f of ['tamb_1', 'tamb_2', 'sleigh_1']) noise[f] = decode(path.join(NOTES, `${f}.wav`), 'highpass=f=1200');
const tap = (mix, who, at, gain, long = 0.25) => { const x = noise[who], o = Math.round(at * SR); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i0 = 0; while (Math.abs(x[i0]) < top * 0.05) i0++; for (let i = 0; i < long * SR && i0 + i < x.length && o + i < mix.length; i++) mix[o + i] += x[i0 + i] / top * gain * (1 - smooth(i / (long * SR))); };

/* ---- The players ---- */
const CHORDS = { C: { bass: [36, 43], pluck: [60, 64, 67], harp: [48, 55, 60, 64], pad: [55, 60, 64], drops: [84, 88, 91, 96] }, Am: { bass: [45, 40], pluck: [60, 64, 69], harp: [45, 57, 60, 64], pad: [57, 60, 64], drops: [84, 88, 93, 96] }, F: { bass: [41, 36], pluck: [60, 65, 69], harp: [41, 53, 57, 60], pad: [57, 60, 65], drops: [84, 89, 93, 96] }, G: { bass: [43, 38], pluck: [59, 62, 67], harp: [43, 55, 59, 62], pad: [55, 59, 62], drops: [83, 86, 91, 95] } };
/** Two beats: the low string steps, high plucked strings answer, the harp runs, and drops fall in the glockenspiel. `GC`: one beat each. */
function bar(mix, chord, at, { soft = 1, drops = 1, dance = false } = {}) {
  const c = chord === 'GC' ? [CHORDS.G, CHORDS.C] : [CHORDS[chord], CHORDS[chord]]; [0, 1].forEach((i) => play(mix, 'pizz', chord === 'GC' ? c[i].bass[0] : c[i].bass[i], at + i * BEAT, 0.42, (i ? 0.027 : 0.034) * soft, 0.002, 0.3));
  [0.5, 1.5].forEach((b) => c[Math.floor(b)].pluck.forEach((n, i) => play(mix, 'pluck', n, at + b * BEAT + i * 0.012, 0.22, (dance ? 0.0125 : 0.0085) * soft, 0.002, 0.2)));
  [0, 1, 2, 3].forEach((q) => play(mix, 'harp', c[q >> 1].harp[q], at + q * BEAT / 2, 0.8, (q ? 0.0095 : 0.013) * soft, 0.003, 0.6)); [0, 1].forEach((i) => { if (i && c[0] === c[1]) return; c[i].pad.forEach((n) => play(mix, 'vln', n, at + i * BEAT - 0.05, BEAT * (c[0] === c[1] ? 2 : 1) - 0.1, 0.0042 * soft, 0.25, 0.5)); });
  [[0.25, 3], [0.75, 1], [1.25, 2], [1.75, 0]].forEach(([b, k]) => play(mix, 'glock', c[Math.floor(b)].drops[k], at + b * BEAT, 0.5, 0.0034 * drops, 0.001, 0.5));
}
const flute = (mix, at, notes, gain = 0.02) => notes.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.02, long * BEAT * 0.86, gain, 0.03, 0.12));
const under = (mix, n, t0, whole) => { const L = LINES[n]; L.chords.forEach((c, i) => bar(mix, c, t0 + i * 2 * BEAT, { soft: 0.66, drops: 0.7 })); // softer than in the music alone: every word must be heard
  if (whole) for (let b = 0; b < L.beats; b += 1) tap(mix, 'tamb_2', t0 + (b + 0.5) * BEAT, 0.009, 0.16); };
const close = (mix, at) => { [36, 43, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n, at + i * 0.06, 2.4, 0.024 - i * 0.0013, 0.003, 1.3)); [55, 60, 64].forEach((n) => play(mix, 'vln', n, at, 1.3, 0.006, 0.25, 1.3)); play(mix, 'pizz', 36, at, 0.6, 0.034, 0.002, 0.5); [96, 91, 88, 84].forEach((n, i) => play(mix, 'glock', n, at + 0.5 + i * 0.23 + i * i * 0.03, 1.2, 0.006 - i * 0.0008, 0.001, 1)); play(mix, 'flute', 79, at, 1.5, 0.011, 0.05, 0.6); };

/** A piece of the song `seconds` long, beat 0 at `t0`: [line, beat] pairs, `more(mix)` for music alone, the beat of the last chord. */
function piece(seconds, t0, sung, { more, end, fade = 0.8, whole = false } = {}) {
  const n = Math.round(seconds * SR), solo = new Float32Array(n), them = new Float32Array(n), words = [];
  for (const [line, b] of sung) { words.push(...sing(voice, solo, LINES[line], t0 + b * BEAT, { beat: BEAT, key: KEY, bright: 1.02 })); under(them, line, t0 + b * BEAT, whole); } more?.(them, t0); if (end != null) close(them, t0 + end * BEAT);
  const m = through(them, 'highpass=f=58,equalizer=f=130:t=q:w=0.9:g=-3,equalizer=f=2600:t=q:w=0.8:g=-4,volume=0.54'), v = through(solo, 'highpass=f=170,equalizer=f=420:t=q:w=1:g=-2,equalizer=f=3100:t=q:w=0.9:g=4,highshelf=f=6500:g=-1,deesser=i=0.55,acompressor=threshold=-22dB:ratio=2.6:attack=8:release=140:makeup=1.6'), out = new Float32Array(n), wet = new Float32Array(n);
  for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.5 + (m[i] || 0) * 0.7; const e = echo(wet); for (let i = 0; i < n; i++) out[i] = ((v[i] || 0) + (m[i] || 0) + e[i] * 0.28) * (1 - smooth((i / SR - (seconds - fade)) / fade)); return { x: out, voice: v, band: m, words };
}
const VERSE = [[1, 0], [2, 4], [3, 8], [4, 12]], DANCE = [[7, 0, 0.5], [9, 0.5, 0.5], [7, 1, 0.5], [4, 1.5, 0.5], [0, 2, 0.5], [4, 2.5, 0.5], [7, 3, 0.9], [9, 4, 0.5], [12, 4.5, 0.5], [9, 5, 0.5], [5, 5.5, 0.5], [7, 6, 0.5], [2, 6.5, 0.5], [4, 7, 0.9]];
/** Four beats of flute, the verse, eight beats for the rain dance, the verse again, the last chord. */
const song = (t0) => piece(t0 + 44 * BEAT + 4, t0, [...VERSE.map(([l, b]) => [l, b + 4]), ...VERSE.map(([l, b]) => [l, b + 28])], { whole: true, end: 44, fade: 1.6, more: (m, t) => {
  bar(m, 'C', t, { soft: 1.2, drops: 1.8 }); bar(m, 'GC', t + 2 * BEAT, { soft: 1.2, drops: 1.8 }); flute(m, t, [[7, 0, 0.5], [4, 0.5, 0.5], [7, 1, 0.5], [9, 1.5, 0.5], [7, 2, 0.5], [2, 2.5, 0.5], [4, 3, 0.9]], 0.02);
  const d = t + 20 * BEAT; ['C', 'Am', 'F', 'GC'].forEach((c, i) => bar(m, c, d + i * 2 * BEAT, { soft: 1.3, drops: 1.8, dance: true })); flute(m, d, DANCE, 0.024); for (let b = 0; b < 8; b += 0.5) tap(m, b % 1 ? 'tamb_2' : 'tamb_1', d + b * BEAT, b % 1 ? 0.012 : 0.017, 0.2);
} });

if (process.argv.includes('--song')) { const p = song(0.3); write(path.join(OUT, 'song.wav'), level(p.x, 0.82)); write(path.join(OUT, 'voice.wav'), level(p.voice, 0.82)); write(path.join(OUT, 'band.wav'), level(p.band, 0.5)); write(path.join(OUT, 'clean.wav'), voice.raw); const rms = (x) => { let e = 0, n = 0; for (const v of x) if (Math.abs(v) > 0.003) { e += v * v; n++; } return 10 * Math.log10(e / n); }; console.log(JSON.stringify(from)); console.log(JSON.stringify(p.words)); console.log('voice above the music:', (rms(p.voice) - rms(p.band)).toFixed(1), 'dB'); process.exit(0); }

/* ---- The clips ---- */
const SPOKEN = { hi: { s02: 2.4, s03: 2.1, s04: 1.85, s05: 2.44 }, mr: { s02: 2.8, s03: 2.46, s04: 2.79, s05: 4.3 }, or: { s02: 2.22, s03: 2.7, s04: 3.1, s05: 2.53 } }, INTRO = { en: 2.5, hi: 1.8, mr: 1.97, or: 2.12 }, GAP = 0.45;
const old = (lang, name) => { const f = path.join(OUT, `.old-${lang}-${name}`); fs.writeFileSync(f, execFileSync('git', ['show', `b7b016f9:app/assets/audio/${lang}/${name}`], { cwd: HERE, maxBuffer: 1 << 26 })); const x = decode(f); fs.unlinkSync(f); return x; };
/** Without the silence before and after. */
const talk = (x) => { let a = 0, b = x.length; const loud = (v) => Math.abs(v) > 0.006; while (a < b && !loud(x[a])) a++; while (b > a && !loud(x[b - 1])) b--; return b - a > SR * 0.3 ? x.slice(Math.max(0, a - Math.round(0.05 * SR)), Math.min(x.length, b + Math.round(0.12 * SR))) : new Float32Array(0); };
const one = (n) => piece(T0 + LINES[n].beats * BEAT + 0.8, T0, [[n, 0]]), pieces = { s02: one(1), s03: one(2), s04: one(3), s05: one(4), s07: song(0.42) }, times = {};
for (const [clip, p] of Object.entries(pieces)) {
  const all = clip === 's07', at = all ? FIRST - 0.42 : 0, sung = level(p.x, 0.62), ends = +(at + sung.length / SR).toFixed(2); times[clip] = { songEnds: ends, words: p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]) };
  if (all) times[clip] = { songEnds: ends, beat: BEAT, firstBeat: FIRST, music: [[0, 4], [20, 28]], lastChord: +(FIRST + 44 * BEAT).toFixed(2), words: times[clip].words };
  for (const lang of ['en', 'hi', 'mr', 'or']) {
    const name = `${ID}-${clip}.mp3`, said = all ? talk(old(lang, name).slice(0, Math.round(INTRO[lang] * SR))) : lang === 'en' ? new Float32Array(0) : talk(old(lang, name).slice(Math.round(SPOKEN[lang][clip] * SR)));
    const start = all ? 0 : sung.length + Math.round(GAP * SR), out = new Float32Array(Math.max(Math.round(at * SR) + sung.length, said.length ? start + said.length : 0)); out.set(sung, Math.round(at * SR)); said.forEach((v, i) => { out[start + i] += v; });
    fs.mkdirSync(path.join(OUT, lang), { recursive: true }); write(path.join(OUT, lang, name), out, ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (out.length / SR).toFixed(2), 's, spoken', (said.length / SR).toFixed(2), 's');
  }
}
fs.writeFileSync(path.join(OUT, 'rainrain-times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
