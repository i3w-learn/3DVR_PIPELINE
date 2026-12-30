/**
 * The song of eng-nur-rhyme-hickory.
 *
 *   node tools/build/hickory-song.js <folder of the singer's tracks> <folder of instrument notes> <folder for the clips> [--song]
 *
 * One singer sings the rhyme, with a piano, for LibriVox ("Dickory Dock" in The Baby's Songbook, CC0:
 * raw/music/hickory-voice.meta.json), the same singer as in "Baa Baa Black Sheep". The print has "Dickory, dickory, dock"; it is heard as "Hickory".
 * The piano is taken out, every line stays whole, is laid on a steady
 * swing and set exactly on its notes (tools/lib/song.js), and real instruments play under the voice (VS Chamber Orchestra: Community Edition, CC0): low
 * plucked strings and a high one for tick and tock, a harp, a flute, violins, and one low bell when the clock strikes.
 *
 * It writes the clips s02 to s07 for every language: the sung line, and after it the SPOKEN meaning, cut out of the old, all
 * spoken clips and not changed in any way. Those are read from git (commit f35b0f0a), so this can be run again. When each word is
 * sung goes to hickory-times.json; every act follows it. --song writes only song.wav, voice.wav and band.wav, to listen to.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SR, band, decode, echo, follow, level, singer, smooth, through, write } from '../lib/song.js';

const BEAT = 0.8, KEY = 60, T0 = 0.66, FIRST = 3.6, E = 1 / 3; // BEAT: one swing of the pendulum, three eighths (E). KEY: C4. T0: beat 0 of a short clip. FIRST: beat 0 of the whole song.
const [TRACKS, NOTES, OUT] = process.argv.slice(2), HERE = path.dirname(fileURLToPath(import.meta.url)), ID = 'eng-nur-rhyme-hickory';

/* ---- The singer's sounds: the pieces of the tracks that are used, laid one after another ---- */
const PIECES = { rhyme: ['06', 20.0, 33.6] };
const from = {}; { const parts = [], n = 0.1; let at = 0; for (const [k, [t, a, b]] of Object.entries(PIECES)) { const x = decode(path.join(TRACKS, `${t}.mp3`), `atrim=${a}:${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st=${b - a - 0.004}:d=0.004`); parts.push(x, new Float32Array(Math.round(n * SR))); from[k] = at; at += x.length / SR + n; } const all = new Float32Array(parts.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of parts) { all.set(x, o); o += x.length; } fs.mkdirSync(OUT, { recursive: true }); write(path.join(OUT, '.voice.wav'), all); from.end = at; }
const r = (...t) => t.map((v) => from.rhyme + v - PIECES.rhyme[1]);
/** [where the consonant begins, where the vowel begins] in seconds of the track. */
const S = {
  hick: r(20.22, 20.27), o1: r(20.46, 20.51), ry1: r(20.7, 20.76), dick: r(20.93, 20.99), o2: r(21.19, 21.25), ry2: r(21.45, 21.5), dock: r(21.68, 21.76),
  the: r(23.04, 23.1), mouse: r(23.19, 23.33), ran: r(23.68, 23.85), up: r(24.04, 24.08), the2: r(24.46, 24.55), clock: r(24.79, 24.88),
  the3: r(26.05, 26.13), clock2: r(26.4, 26.49), struck: r(26.79, 27.01), one: r(27.31, 27.39),
  the4: r(27.88, 27.95), mouse2: r(28.1, 28.25), ran2: r(28.53, 28.79), down: r(29.03, 29.14),
  hick3: r(29.95, 30.03), o3: r(30.2, 30.24), ry3: r(30.46, 30.55), dick3: r(30.72, 30.79), o4: r(30.99, 31.04), ry4: r(31.21, 31.28), dock3: r(31.5, 31.62),
};
const syl = (list) => list.map(([name, beat, note]) => ({ at: S[name], beat, note })), span = (a, b, ...hits) => ({ from: r(a)[0], to: r(b)[0], hits: hits.map(([p, q, g]) => [...r(p, q), g]) });
const K = 1, STRUCK = 0.58; // STRUCK: a little early, so that "struck" has room before "one"
const LINES = {
  1: { beats: 4, chords: ['C', 'C'], ...span(20.2, 22.86, [20.463, 20.503, K], [21.186, 21.22, K], [22.81, 22.848, K]), end: 3.4, syl: syl([['hick', 0, 4], ['o1', E, 5], ['ry1', 2 * E, 7], ['dick', 1, 7], ['o2', 1 + E, 9], ['ry2', 1 + 2 * E, 11], ['dock', 2, 12]]), words: [['Hickory,', 3], ['dickory,', 3], ['dock,', 1]] },
  2: { beats: 4, chords: ['C', 'GC'], ...span(23.02, 25.76, [24.76, 24.87, K], [25.712, 25.748, K]), end: 3.2, syl: syl([['the', -E, 4], ['mouse', 0, 4], ['ran', 2 * E, 7], ['up', 1, 7], ['the2', 1 + 2 * E, 11], ['clock', 2, 12]]), words: [['The', 1], ['mouse', 1], ['ran', 1], ['up', 1], ['the', 1], ['clock.', 1]] },
  3: { beats: 2, chords: ['GC'], bell: 1, ...span(26.03, 27.74, [26.36, 26.45, K], [26.67, 26.71, K * 0.7], [27.2, 27.24, K]), end: 1.58, syl: syl([['the3', -E, 7], ['clock2', 0, 12], ['struck', STRUCK, 12], ['one', 1, 11]]), words: [['The', 1], ['clock', 1], ['struck', 1], ['one,', 1]] },
  4: { beats: 2, chords: ['FG'], ...span(27.86, 29.72), end: 1.95, syl: syl([['the4', -E, 11], ['mouse2', 0, 9], ['ran2', 2 * E, 9], ['down', 1, 7]]), words: [['The', 1], ['mouse', 1], ['ran', 1], ['down,', 1]] },
  5: { beats: 4, chords: ['G', 'C'], ...span(29.93, 33.28, [30.208, 30.24, K], [30.982, 31.02, K]), end: 4, syl: syl([['hick3', 0, 7], ['o3', E, 9], ['ry3', 2 * E, 7], ['dick3', 1, 5], ['o4', 1 + E, 4], ['ry4', 1 + 2 * E, 2], ['dock3', 2, 0]]), words: [['Hickory,', 3], ['dickory,', 3], ['dock.', 1]] },
};
const voice = singer(path.join(OUT, '.voice.wav'), { from: 0, to: from.end, lo: 230, hi: 660, piano: true }); fs.unlinkSync(path.join(OUT, '.voice.wav'));
const play = band(NOTES), noise = {}; for (const f of ['tamb_1', 'tamb_2', 'sleigh_1']) noise[f] = decode(path.join(NOTES, `${f}.wav`), 'highpass=f=1200');
const tap = (mix, who, at, gain, long = 0.25) => { const x = noise[who], o = Math.round(at * SR); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i0 = 0; while (Math.abs(x[i0]) < top * 0.05) i0++; for (let i = 0; i < long * SR && i0 + i < x.length && o + i < mix.length; i++) mix[o + i] += x[i0 + i] / top * gain * (1 - smooth(i / (long * SR))); };

/* ---- The players ---- */
const CHORDS = { C: { bass: [36, 43], pluck: [60, 64, 67], harp: [48, 55, 60, 64], pad: [55, 60, 64], drops: [84, 88, 91, 96] }, Am: { bass: [45, 40], pluck: [60, 64, 69], harp: [45, 57, 60, 64], pad: [57, 60, 64], drops: [84, 88, 93, 96] }, F: { bass: [41, 36], pluck: [60, 65, 69], harp: [41, 53, 57, 60], pad: [57, 60, 65], drops: [84, 89, 93, 96] }, G: { bass: [43, 38], pluck: [59, 62, 67], harp: [43, 55, 59, 62], pad: [55, 59, 62], drops: [83, 86, 91, 95] } };
const PAIR = { GC: ['G', 'C'], FG: ['F', 'G'] };
/** Two swings: tick is a low string with a high plucked one, tock a lower pair; the harp runs in eighths. */
function bar(mix, chord, at, { soft = 1, dance = false } = {}) {
  const c = (PAIR[chord] ?? [chord, chord]).map((k) => CHORDS[k]);
  [0, 1].forEach((i) => { play(mix, 'pizz', chord in PAIR ? c[i].bass[0] : c[i].bass[i], at + i * BEAT, 0.42, (i ? 0.028 : 0.035) * soft, 0.002, 0.3); play(mix, 'pluck', i ? 79 : 84, at + i * BEAT, 0.09, 0.015 * (0.55 + 0.45 * soft), 0.001, 0.06); // tick, tock
    c[i].pluck.forEach((n, k) => play(mix, 'pluck', n, at + (i + 2 * E) * BEAT + k * 0.01, 0.2, (dance ? 0.0125 : 0.0085) * soft, 0.002, 0.2));
    [0, 1, 2].forEach((q) => play(mix, 'harp', c[i].harp[[0, 2, 3][q]], at + (i + q * E) * BEAT, 0.8, (q ? 0.009 : 0.013) * soft, 0.003, 0.6)); });
  [0, 1].forEach((i) => { if (i && c[0] === c[1]) return; c[i].pad.forEach((n) => play(mix, 'vln', n, at + i * BEAT - 0.05, BEAT * (c[0] === c[1] ? 2 : 1) - 0.1, 0.0042 * soft, 0.25, 0.5)); });
}
const flute = (mix, at, notes, gain = 0.02) => notes.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.02, long * BEAT * 0.86, gain, 0.03, 0.12));
/** The clock strikes: one low bell with its overtones, made from the glockenspiel and the harp. */
const bell = (mix, at, gain = 1) => [[60, 0.02, 3], [67, 0.007, 2.4], [72, 0.012, 2.6], [76, 0.005, 1.8], [84, 0.0045, 1.4]].forEach(([n, g, long]) => play(mix, n < 67 ? 'harp' : 'glock', n, at, long, g * gain, 0.001, long * 0.8));
/** What the flute answers when a line has ended. */
const ANSWER = { 1: [[7, 3, E], [9, 3 + E, E], [11, 3 + 2 * E, E]], 2: [[12, 3, E], [7, 3 + E, E], [4, 3 + 2 * E, E]], 3: [], 4: [], 5: [[4, 3, E], [7, 3 + E, E], [12, 3 + 2 * E, 0.5]] };
const under = (mix, n, t0, whole) => { const L = LINES[n]; L.chords.forEach((c, i) => bar(mix, c, t0 + i * 2 * BEAT, { soft: 0.7 })); flute(mix, t0, ANSWER[n], 0.012); if (L.bell) bell(mix, t0 + L.bell * BEAT + 0.04, 0.8);
  if (whole) for (let b = 0; b < L.beats; b += 1) tap(mix, 'tamb_2', t0 + (b + 2 * E) * BEAT, 0.008, 0.16); };
const close = (mix, at) => { [36, 43, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n, at + i * 0.06, 2.4, 0.024 - i * 0.0013, 0.003, 1.3)); [55, 60, 64].forEach((n) => play(mix, 'vln', n, at, 1.3, 0.006, 0.25, 1.3)); play(mix, 'pizz', 36, at, 0.6, 0.034, 0.002, 0.5); [0, 1, 2].forEach((i) => play(mix, 'pluck', i % 2 ? 79 : 84, at + (1 + i) * BEAT, 0.09, 0.014 - i * 0.003, 0.001, 0.06)); play(mix, 'flute', 79, at, 1.5, 0.011, 0.05, 0.6); };

/** A piece of the song `seconds` long, beat 0 at `t0`: [line, beat] pairs, `more(mix)` for music alone, the beat of the last chord. */
function piece(seconds, t0, sung, { more, end, fade = 0.8, whole = false } = {}) {
  const n = Math.round(seconds * SR), solo = new Float32Array(n), them = new Float32Array(n), words = [];
  for (const [line, b] of sung) { words.push(...follow(voice, solo, LINES[line], t0 + b * BEAT, { beat: BEAT, key: KEY, bright: 1.02 })); under(them, line, t0 + b * BEAT, whole); } more?.(them, t0); if (end != null) close(them, t0 + end * BEAT);
  const m = through(them, 'highpass=f=58,equalizer=f=130:t=q:w=0.9:g=-3,equalizer=f=2600:t=q:w=0.8:g=-4,volume=0.54'), v = through(solo, 'highpass=f=170,equalizer=f=420:t=q:w=1:g=-2,equalizer=f=3100:t=q:w=0.9:g=4,highshelf=f=6500:g=-1,deesser=i=0.55,acompressor=threshold=-22dB:ratio=2.6:attack=8:release=140:makeup=1.6'), out = new Float32Array(n), wet = new Float32Array(n);
  for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.5 + (m[i] || 0) * 0.7; const e = echo(wet); for (let i = 0; i < n; i++) out[i] = ((v[i] || 0) + (m[i] || 0) + e[i] * 0.28) * (1 - smooth((i / SR - (seconds - fade)) / fade)); return { x: out, voice: v, band: m, words };
}
const VERSE = [[1, 0], [2, 4], [3, 8], [4, 10], [5, 12]], DANCE = [[4, 0, E], [5, E, E], [7, 2 * E, E], [7, 1, E], [9, 1 + E, E], [11, 1 + 2 * E, E], [12, 2, 2 * E], [7, 2 + 2 * E, E], [4, 3, 0.9], [5, 4, E], [9, 4 + E, E], [12, 4 + 2 * E, E], [9, 5, 2 * E], [5, 5 + 2 * E, E], [7, 6, E], [5, 6 + E, E], [2, 6 + 2 * E, E], [4, 7, 0.9]];
/** Four swings of flute, the verse, eight swings to dance to, the verse again, the last chord. */
const song = (t0) => piece(t0 + 48 * BEAT + 4, t0, [...VERSE.map(([l, b]) => [l, b + 4]), ...VERSE.map(([l, b]) => [l, b + 28])], { whole: true, end: 48, fade: 1.6, more: (m, t) => {
  bar(m, 'C', t, { soft: 1.2 }); bar(m, 'GC', t + 2 * BEAT, { soft: 1.2 }); flute(m, t, [[4, 0, E], [5, E, E], [7, 2 * E, E], [7, 1, 2 * E], [4, 1 + 2 * E, E], [2, 2, E], [4, 2 + E, E], [5, 2 + 2 * E, E], [4, 3, 0.6]], 0.02);
  const d = t + 20 * BEAT; ['C', 'C', 'F', 'GC'].forEach((c, i) => bar(m, c, d + i * 2 * BEAT, { soft: 1.3, dance: true })); flute(m, d, DANCE, 0.024); for (let b = 0; b < 8; b += 1) { tap(m, 'tamb_1', d + b * BEAT, 0.016, 0.2); tap(m, 'tamb_2', d + (b + 2 * E) * BEAT, 0.012, 0.2); }
  bar(m, 'C', t + 44 * BEAT, { soft: 1 }); bar(m, 'GC', t + 46 * BEAT, { soft: 1 }); flute(m, t + 44 * BEAT, [[7, 0, E], [9, E, E], [7, 2 * E, E], [5, 1, E], [4, 1 + E, E], [2, 1 + 2 * E, E], [4, 2, 2 * E], [2, 3, 2 * E]], 0.018);
} });

if (process.argv.includes('--song')) { const p = song(0.3); write(path.join(OUT, 'song.wav'), level(p.x, 0.82)); write(path.join(OUT, 'voice.wav'), level(p.voice, 0.82)); write(path.join(OUT, 'band.wav'), level(p.band, 0.5)); write(path.join(OUT, 'clean.wav'), voice.raw); const rms = (x) => { let e = 0, n = 0; for (const v of x) if (Math.abs(v) > 0.003) { e += v * v; n++; } return 10 * Math.log10(e / n); }; console.log(JSON.stringify(p.words)); console.log('voice above the music:', (rms(p.voice) - rms(p.band)).toFixed(1), 'dB'); process.exit(0); }

/* ---- The clips ---- */
const SPOKEN = { hi: { s02: 1.97, s03: 2.55, s04: 1.55, s05: 1.42, s06: 2.25 }, mr: { s02: 2.43, s03: 3.2, s04: 1.8, s05: 2.0, s06: 2.5 }, or: { s02: 2.32, s03: 3.15, s04: 2.4, s05: 2.22, s06: 2.42 } }, INTRO = { en: 2.4, hi: 1.8, mr: 2.1, or: 2.4 }, GAP = 0.45;
const old = (lang, name) => { const f = path.join(OUT, `.old-${lang}-${name}`); fs.writeFileSync(f, execFileSync('git', ['show', `f35b0f0a:app/assets/audio/${lang}/${name}`], { cwd: HERE, maxBuffer: 1 << 26 })); const x = decode(f); fs.unlinkSync(f); return x; };
/** Without the silence before and after. */
const talk = (x) => { let a = 0, b = x.length; const loud = (v) => Math.abs(v) > 0.006; while (a < b && !loud(x[a])) a++; while (b > a && !loud(x[b - 1])) b--; return b - a > SR * 0.3 ? x.slice(Math.max(0, a - Math.round(0.05 * SR)), Math.min(x.length, b + Math.round(0.12 * SR))) : new Float32Array(0); };
const one = (n) => piece(T0 + LINES[n].beats * BEAT + 0.7, T0, [[n, 0]]), pieces = { s02: one(1), s03: one(2), s04: one(3), s05: one(4), s06: one(5), s07: song(0.42) }, times = {};
for (const [clip, p] of Object.entries(pieces)) {
  const all = clip === 's07', at = all ? FIRST - 0.42 : 0, sung = level(p.x, 0.62), ends = +(at + sung.length / SR).toFixed(2); times[clip] = { songEnds: ends, words: p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]) };
  if (all) times[clip] = { songEnds: ends, beat: BEAT, firstBeat: FIRST, music: [[0, 4], [20, 28], [44, 48]], lastChord: +(FIRST + 48 * BEAT).toFixed(2), words: times[clip].words };
  for (const lang of ['en', 'hi', 'mr', 'or']) {
    const name = `${ID}-${clip}.mp3`, said = all ? talk(old(lang, name).slice(0, Math.round(INTRO[lang] * SR))) : lang === 'en' ? new Float32Array(0) : talk(old(lang, name).slice(Math.round(SPOKEN[lang][clip] * SR)));
    const start = all ? 0 : sung.length + Math.round(GAP * SR), out = new Float32Array(Math.max(Math.round(at * SR) + sung.length, said.length ? start + said.length : 0)); out.set(sung, Math.round(at * SR)); said.forEach((v, i) => { out[start + i] += v; });
    fs.mkdirSync(path.join(OUT, lang), { recursive: true }); write(path.join(OUT, lang, name), out, ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (out.length / SR).toFixed(2), 's, spoken', (said.length / SR).toFixed(2), 's');
  }
}
fs.writeFileSync(path.join(OUT, 'hickory-times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
