/**
 * The song of eng-lkg-rhyme-humpty.
 *
 *   node tools/build/humpty-song.js <folder of the recording> <folder of instrument notes> <folder for the clips> [--song]
 *
 * "Humpty Dumpty" from Our Old Nursery Rhymes (Moffat, 1911), sung with a piano for LibriVox (public domain: raw/music/humpty-voice.meta.json).
 * Singer and piano stay together, as they were recorded: only the time is changed, so that every line lies on a steady 6/8 (stretch in
 * tools/lib/song.js). Three small repairs: the first "Humpty Dumpty" is mumbled, so the clear one of the second line (the same notes) stands
 * there; the recording has "couldn't put Humpty Dumpty together again", the second "Dumpty" is left out, as in the lesson; and the
 * "s", "t" and "k" that were lost when its hiss was taken away come from another LibriVox singer (small.mp3). Real instruments play
 * softly with it, and alone before, between and after (VS Chamber Orchestra: Community Edition, CC0).
 *
 * It writes the clips s02 to s06 and s08 for every language: the sung line, and after it the SPOKEN meaning, cut out of the old, all
 * spoken clips and not changed in any way. Those are read from git (commit 27e525ba), so this can be run again. When each word is
 * sung goes to humpty-times.json; every act follows it. --song writes only song.wav, voice.wav and band.wav, to listen to.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SR, band, decode, echo, level, smooth, stretch, through, write } from '../lib/song.js';

const BEAT = 0.92, KEY = 60, T0 = 0.66, FIRST = 3.6, E = 1 / 3; // BEAT: three eighths (E). KEY: C4. T0: beat 0 of a short clip. FIRST: beat 0 of the whole song.
const [TRACKS, NOTES, OUT] = process.argv.slice(2), HERE = path.dirname(fileURLToPath(import.meta.url)), ID = 'eng-lkg-rhyme-humpty';
fs.mkdirSync(OUT, { recursive: true });

/* ---- The recording ---- */
const tape = decode(path.join(TRACKS, 'humpty.mp3'), 'adelay=12,highpass=f=70,equalizer=f=300:t=q:w=1:g=-3,equalizer=f=3000:t=q:w=0.8:g=7,highshelf=f=5000:g=8'); // 12 ms: the times below were measured in the whole book
/** Lines: `parts` are pins [beat, second of the recording]; words: [word, second it begins]; small: [sound, beat, seconds later, loudness], each ENDS there. */
const H1 = [[0, 20.74], [1, 21.86], [2 - 0.05, 22.87]];
const LINES = {
  1: { beats: 4, chords: ['C', 'F', 'C', 'C'], parts: [H1, [[2 - 0.05, 18.38], [3, 19.55], [3.9, 20.6]]], words: [['Humpty', 20.74], ['Dumpty', 21.86], ['sat', 18.4], ['on', 18.8], ['a', 19.15], ['wall,', 19.54]], small: [['t', 2 * E, 0.02, 0.5], ['t', 1 + 2 * E, 0.02, 0.5], ['s', 2, 0.045, 1], ['t', 2 + E, -0.03, 0.7]] },
  2: { beats: 4, chords: ['C', 'Dm', 'C', 'G'], parts: [[[0, 20.74], [1, 21.86], [2, 22.95], [3, 24.09], [3.9, 25.1]]], words: [['Humpty', 20.74], ['Dumpty', 21.86], ['had', 22.95], ['a', 23.37], ['great', 23.66], ['fall.', 24.05]], small: [['t', 2 * E, 0.02, 0.5], ['t', 1 + 2 * E, 0.02, 0.5], ['t', 3, -0.1, 0.6], ['f', 3, 0.02, 0.6]] },
  3: { beats: 2, chords: ['C', 'F'], parts: [[[0, 25.24], [1, 26.44], [2 - E, 27.23]]], words: [['All', 25.24], ['the', 25.69], ['king\'s', 26.03], ['horses', 26.42]], small: [['z', 1, -0.02, 0.7], ['z', 1 + E, 0, 0.6], ['z', 1 + 2 * E, -0.06, 0.6]] },
  4: { beats: 2, chords: ['C', 'C'], parts: [[[-E, 27.23], [0, 27.64], [1, 28.76], [1.7, 29.55]]], words: [['and', 27.23], ['all', 27.64], ['the', 28.02], ['king\'s', 28.38], ['men', 28.78]], small: [['z', 1, -0.02, 0.7]] },
  5: { beats: 4, chords: ['C', 'Dm', 'Dm', 'C'], parts: [[[0, 29.62], [1, 30.49], [1 + 2 * E, 31.32]], [[1 + 2 * E, 32.14], [2, 32.54], [3, 33.83], [4.1, 35.1]]], words: [['Couldn\'t', 29.62], ['put', 30.05], ['Humpty', 30.49], ['together', 32.14], ['again.', 33.42]], small: [['k', 0, 0.03, 0.9], ['t', 1, -0.05, 0.6], ['t', 1 + E, 0.02, 0.5], ['t', 1 + 2 * E, 0.03, 0.6]] },
};
/** Where the small sounds lie in small.mp3. */
const SMALL = { s: [0.126, 0.241], z: [0.341, 0.411], t: [0.511, 0.551], k: [0.651, 0.691], f: [0.791, 0.851] }, small = {}; for (const [k, [a, b]] of Object.entries(SMALL)) { const x = decode(path.join(TRACKS, 'small.mp3'), `atrim=${a}:${b},asetpts=PTS-STARTPTS,highpass=f=${k === 'k' ? 900 : 2200}`); let top = 1e-6; for (const v of x) top = Math.max(top, Math.abs(v)); small[k] = x.map((v, i) => v / top * Math.min(1, i / 200, (x.length - i) / 200)); }
let peak = 0; for (let i = 20 * SR; i < 35 * SR; i++) peak = Math.max(peak, Math.abs(tape[i]));
/** Lays a line on the beat; returns [word, begins, ends]. */
function sing(mix, line, t0) {
  const at = line.parts.map((p) => p.map(([b, s]) => [t0 + b * BEAT, s])); at.forEach((p, i) => stretch(tape, mix, p, { fadeOut: i < at.length - 1 ? 0.02 : line.beats === 2 ? 0.06 : 0.12 }));
  for (const [k, b, late, g] of line.small) { const x = small[k], o = Math.round((t0 + b * BEAT + late) * SR) - x.length; x.forEach((v, i) => { if (o + i >= 0) mix[o + i] += v * peak * 0.16 * g; }); }
  const when = (s) => { const p = at.find((q) => s >= q[0][1] - 0.001 && s <= q[q.length - 1][1]); let j = 0; while (j < p.length - 2 && s >= p[j + 1][1]) j++; const [a, u] = p[j], [b, v] = p[j + 1]; return a + (b - a) * (s - u) / (v - u); }, on = line.words.map(([, s]) => when(s)), end = at[at.length - 1].at(-1)[0] - 0.1;
  return line.words.map(([w], i) => [w, +on[i].toFixed(2), +(on[i + 1] ?? end).toFixed(2)]);
}
const play = band(NOTES), noise = {}; for (const f of ['tamb_1', 'tamb_2', 'sleigh_1']) noise[f] = decode(path.join(NOTES, `${f}.wav`), 'highpass=f=1200');
const tap = (mix, who, at, gain, long = 0.25) => { const x = noise[who], o = Math.round(at * SR); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i0 = 0; while (Math.abs(x[i0]) < top * 0.05) i0++; for (let i = 0; i < long * SR && i0 + i < x.length && o + i < mix.length; i++) mix[o + i] += x[i0 + i] / top * gain * (1 - smooth(i / (long * SR))); };

/* ---- The players ---- */
const CHORDS = { C: { bass: 36, pluck: [60, 64, 67], harp: [48, 55, 60, 64], pad: [55, 60, 64] }, F: { bass: 41, pluck: [60, 65, 69], harp: [41, 53, 57, 60], pad: [57, 60, 65] }, Dm: { bass: 38, pluck: [62, 65, 69], harp: [50, 57, 62, 65], pad: [57, 62, 65] }, G: { bass: 43, pluck: [59, 62, 67], harp: [43, 55, 59, 62], pad: [55, 59, 62] } };
/** One beat of 6/8. With the singer only a low string and soft violins; alone also two light plucks and the harp in eighths. */
function pulse(mix, chord, at, { soft = 1, alone = false } = {}) {
  const c = CHORDS[chord]; play(mix, 'pizz', c.bass, at, 0.42, (alone ? 0.036 : 0.03) * soft, 0.002, 0.3); c.pad.forEach((n) => play(mix, 'vln', n, at - 0.05, BEAT - 0.1, 0.0044 * soft, 0.25, 0.5)); if (!alone) return;
  [1, 2].forEach((q) => c.pluck.forEach((n, k) => play(mix, 'pluck', n, at + q * E * BEAT + k * 0.008, 0.16, (q === 2 ? 0.012 : 0.008) * soft, 0.002, 0.16))); [0, 1, 2].forEach((q) => play(mix, 'harp', c.harp[[0, 2, 3][q]], at + q * E * BEAT, 0.8, (q ? 0.011 : 0.016) * soft, 0.003, 0.6));
}
const flute = (mix, at, notes, gain = 0.02) => notes.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.02, long * BEAT * 0.86, gain, 0.03, 0.12));
/** What the flute answers when a line has ended. */
const ANSWER = { 1: [[7, 3 + E, E], [9, 3 + 2 * E, E]], 2: [[7, 3 + E, E], [5, 3 + 2 * E, E]], 3: [], 4: [], 5: [] };
const under = (mix, n, t0, full) => { const L = LINES[n]; L.chords.forEach((c, i) => pulse(mix, c, t0 + i * BEAT)); flute(mix, t0, ANSWER[n], 0.011);
  if (n === 3 || n === 4) for (let b = 0; b < 2; b++) [0, 2 * E].forEach((q) => play(mix, 'pluck', q ? 86 : 91, t0 + (b + q) * BEAT, 0.05, 0.0085, 0.001, 0.05)); // the horses trot
  if (full) for (let b = 0; b < L.beats; b += 1) tap(mix, 'tamb_2', t0 + (b + 2 * E) * BEAT, 0.008, 0.16); };
const close = (mix, at) => { [36, 43, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n, at + i * 0.06, 2.4, 0.024 - i * 0.0013, 0.003, 1.3)); [55, 60, 64].forEach((n) => play(mix, 'vln', n, at, 1.3, 0.006, 0.25, 1.3)); play(mix, 'pizz', 36, at, 0.6, 0.034, 0.002, 0.5); play(mix, 'flute', 79, at, 1.5, 0.011, 0.05, 0.6); };

/** A piece of the song `seconds` long, beat 0 at `t0`: [line, beat] pairs, `more(mix)` for music alone, the beat of the last chord. */
function piece(seconds, t0, sung, { more, end, fade = 0.8, full = false } = {}) {
  const n = Math.round(seconds * SR), solo = new Float32Array(n), them = new Float32Array(n), words = [];
  for (const [l, b] of sung) { words.push(...sing(solo, LINES[l], t0 + b * BEAT)); under(them, l, t0 + b * BEAT, full); } more?.(them, t0); if (end != null) close(them, t0 + end * BEAT);
  const m = through(them, 'highpass=f=58,equalizer=f=130:t=q:w=0.9:g=-3,equalizer=f=2600:t=q:w=0.8:g=-4,volume=0.5'), v = through(solo, 'acompressor=threshold=-18dB:ratio=2:attack=12:release=160:makeup=1.2'), out = new Float32Array(n), wet = new Float32Array(n);
  for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.4 + (m[i] || 0) * 0.7; const e = echo(wet); for (let i = 0; i < n; i++) out[i] = ((v[i] || 0) + (m[i] || 0) + e[i] * 0.2) * (1 - smooth((i / SR - (seconds - fade)) / fade)); return { x: out, voice: v, band: m, words };
}
const VERSE = [[1, 0], [2, 4], [3, 8], [4, 10], [5, 12]], DANCE = [[4, 0, 2 * E], [7, 2 * E, E], [5, 1, 2 * E], [9, 1 + 2 * E, E], [7, 2, E], [9, 2 + E, E], [11, 2 + 2 * E, E], [12, 3, 0.9], [16, 4, 2 * E], [14, 4 + 2 * E, E], [12, 5, 2 * E], [9, 5 + 2 * E, E], [7, 6, E], [9, 6 + E, E], [11, 6 + 2 * E, E], [12, 7, 0.9]];
/** Four beats of flute, the verse, eight beats to dance to, the verse again, four beats, the last chord. */
const song = (t0) => piece(t0 + 48 * BEAT + 4, t0, [...VERSE.map(([l, b]) => [l, b + 4]), ...VERSE.map(([l, b]) => [l, b + 28])], { full: true, end: 48, fade: 1.6, more: (m, t) => {
  ['C', 'F', 'G', 'C'].forEach((c, i) => pulse(m, c, t + i * BEAT, { soft: 1.2, alone: true })); flute(m, t, DANCE.slice(0, 8), 0.02);
  const d = t + 20 * BEAT; ['C', 'F', 'G', 'C', 'C', 'F', 'G', 'C'].forEach((c, i) => pulse(m, c, d + i * BEAT, { soft: 1.3, alone: true })); flute(m, d, DANCE, 0.024); for (let b = 0; b < 8; b += 1) { tap(m, 'tamb_1', d + b * BEAT, 0.016, 0.2); tap(m, 'tamb_2', d + (b + 2 * E) * BEAT, 0.012, 0.2); }
  ['C', 'F', 'G', 'G'].forEach((c, i) => pulse(m, c, t + (44 + i) * BEAT, { alone: true })); flute(m, t + 44 * BEAT, [[16, 0, 2 * E], [14, 2 * E, E], [12, 1, 2 * E], [9, 1 + 2 * E, E], [7, 2, E], [9, 2 + E, E], [11, 2 + 2 * E, E], [14, 3, 2 * E], [11, 3 + 2 * E, E]], 0.018);
} });

if (process.argv.includes('--song')) { const p = song(0.3); write(path.join(OUT, 'song.wav'), level(p.x, 0.82)); write(path.join(OUT, 'voice.wav'), level(p.voice, 0.82)); write(path.join(OUT, 'band.wav'), level(p.band, 0.5)); const rms = (x) => { let e = 0, n = 0; for (const v of x) if (Math.abs(v) > 0.003) { e += v * v; n++; } return 10 * Math.log10(e / n); }; console.log(JSON.stringify(p.words)); console.log('voice above the music:', (rms(p.voice) - rms(p.band)).toFixed(1), 'dB'); process.exit(0); }

/* ---- The clips ---- */
const SPOKEN = { hi: { s02: 2.6, s03: 3.2, s04: 1.66, s05: 2, s06: 3 }, mr: { s02: 3.5, s03: 3.27, s04: 2.13, s05: 1.98, s06: 3.35 }, or: { s02: 3.33, s03: 3.72, s04: 2.45, s05: 3.2, s06: 3.9 } }, INTRO = { en: 2.54, hi: 1.56, mr: 2.34, or: 2.7 }, GAP = 0.45;
const old = (lang, name) => { const f = path.join(OUT, `.old-${lang}-${name}`); fs.writeFileSync(f, execFileSync('git', ['show', `27e525ba:app/assets/audio/${lang}/${name}`], { cwd: HERE, maxBuffer: 1 << 26 })); const x = decode(f); fs.unlinkSync(f); return x; };
/** Without the silence before and after. */
const talk = (x) => { let a = 0, b = x.length; const loud = (v) => Math.abs(v) > 0.006; while (a < b && !loud(x[a])) a++; while (b > a && !loud(x[b - 1])) b--; return b - a > SR * 0.3 ? x.slice(Math.max(0, a - Math.round(0.05 * SR)), Math.min(x.length, b + Math.round(0.12 * SR))) : new Float32Array(0); };
const one = (n) => piece(T0 + LINES[n].beats * BEAT + 0.7, T0, [[n, 0]]), pieces = { s02: one(1), s03: one(2), s04: one(3), s05: one(4), s06: one(5), s08: song(0.42) }, times = {};
for (const [clip, p] of Object.entries(pieces)) {
  const all = clip === 's08', at = all ? FIRST - 0.42 : 0, sung = level(p.x, 0.62), ends = +(at + sung.length / SR).toFixed(2); times[clip] = { songEnds: ends, words: p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]) };
  if (all) times[clip] = { songEnds: ends, beat: BEAT, firstBeat: FIRST, music: [[0, 4], [20, 28], [44, 48]], lastChord: +(FIRST + 48 * BEAT).toFixed(2), words: times[clip].words };
  for (const lang of ['en', 'hi', 'mr', 'or']) {
    const name = `${ID}-${clip}.mp3`, said = all ? talk(old(lang, name).slice(0, Math.round(INTRO[lang] * SR))) : lang === 'en' ? new Float32Array(0) : talk(old(lang, name).slice(Math.round(SPOKEN[lang][clip] * SR)));
    const start = all ? 0 : sung.length + Math.round(GAP * SR), out = new Float32Array(Math.max(Math.round(at * SR) + sung.length, said.length ? start + said.length : 0)); out.set(sung, Math.round(at * SR)); said.forEach((v, i) => { out[start + i] += v; });
    fs.mkdirSync(path.join(OUT, lang), { recursive: true }); write(path.join(OUT, lang, name), out, ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (out.length / SR).toFixed(2), 's, spoken', (said.length / SR).toFixed(2), 's');
  }
}
fs.writeFileSync(path.join(OUT, 'humpty-times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
