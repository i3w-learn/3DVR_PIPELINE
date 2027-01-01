/**
 * The song of hin-nur-kavita-machhli.
 *
 *   node tools/build/machhli-song.js <folder of instrument notes> <folder for the clips> [--song]
 *
 * Nobody has recorded this rhyme freely, so the lesson's own Hindi voice sings it: the four lines of its spoken clips are kept whole,
 * laid on a steady 4/4 and set on the notes of a small tune (follow in tools/lib/song.js). The tune is our own. Real instruments play with
 * her (VS Chamber Orchestra: Community Edition, CC0); the hand drum is worked out here from two sine waves.
 *
 * It writes the clips s02 to s05 and s07 for every language: the sung line, always in Hindi, and after it the SPOKEN meaning, cut out of the
 * old clips and not changed in any way. Those are read from git (commit b21d00d6), so this can be run again. When each word is sung goes to
 * machhli-times.json; every act follows it. --song writes only song.wav, voice.wav and band.wav, to listen to.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SR, band, decode, echo, follow, hz, level, singer, smooth, through, write } from '../lib/song.js';

const BEAT = 0.42, UP = -2, KEY = 60 + UP, T0 = 0.5, FIRST = 2.6; // UP: the whole song, in half tones. T0: beat 0 of a short clip. FIRST: beat 0 of the whole song.
const [NOTES, OUT] = process.argv.slice(2), HERE = path.dirname(fileURLToPath(import.meta.url)), ID = 'hin-nur-kavita-machhli', LANGS = ['hi', 'en', 'mr', 'or'];
fs.mkdirSync(OUT, { recursive: true });
/** A clip as it was before the song. */
const old = (lang, clip) => { const f = path.join(OUT, `.old-${lang}-${clip}.mp3`); fs.writeFileSync(f, execFileSync('git', ['show', `b21d00d6:app/assets/audio/${lang}/${ID}-${clip}.mp3`], { cwd: HERE, maxBuffer: 1 << 26 })); return f; };

/* ---- The four lines ---- */
/**
 * syl: at [consonant, vowel] in seconds of the Hindi clip, beat, note above the key; end: the beat on which the last sound ends.
 * The last syllable of each line is creaky there; `last` [cut, a, b]: from second `cut` on, the same syllable out of clip s07 (a to b), where her voice rises clearly.
 */
const s = (c, v, beat, note) => ({ at: [c, v], beat, note });
const LINES = {
  s02: { last: [1.38, 5.11, 5.26], from: 0.29, to: 1.53, end: 7.5, chords: ['C', 'G', 'C', 'G'], syl: [s(0.3, 0.34, 0, 0), s(0.58, 0.62, 1, 0), s(0.73, 0.78, 2, 2), s(0.94, 0.98, 3, 2), s(1.07, 1.11, 4, 4), s(1.22, 1.27, 5, 4), s(1.39, 1.43, 6, 2)], words: [['मछली', 2], ['जल', 1], ['की', 1], ['रानी', 2], ['है,', 1]] },
  s03: { last: [1.34, 5.11, 5.26], from: 0.29, to: 1.49, end: 7.5, chords: ['C', 'G', 'G', 'C'], syl: [s(0.3, 0.4, 0, 4), s(0.5, 0.54, 1, 4), s(0.69, 0.72, 2, 2), s(0.86, 0.9, 3, 2), s(1.03, 1.06, 4, 0), s(1.2, 1.25, 5, -1), s(1.35, 1.39, 6, 0)], words: [['जीवन', 2], ['उसका', 2], ['पानी', 2], ['है।', 1]] },
  s04: { last: [2.3, 6.73, 6.9], from: 0.85, to: 2.47, end: 7.5, chords: ['F', 'C', 'C', 'G'], syl: [s(0.86, 0.9, 0, 5), s(1.11, 1.14, 1, 5), s(1.21, 1.24, 2, 5), s(1.34, 1.38, 3, 4), s(1.87, 1.94, 4, 4), s(2.07, 2.14, 5, 4), s(2.22, 2.26, 5.7, 2), s(2.31, 2.37, 6.3, 2)], words: [['हाथ', 1], ['लगाओ', 3], ['डर', 1], ['जाएगी,', 3]] },
  s05: { last: [1.84, 6.73, 6.9], from: 0.29, to: 2.01, end: 7.5, chords: ['F', 'C', 'G', 'C'], syl: [s(0.3, 0.42, 0, 5), s(0.52, 0.56, 1, 5), s(0.64, 0.67, 1.6, 4), s(0.78, 0.86, 2.2, 4), s(0.99, 1.03, 3, 4), s(1.37, 1.41, 4, 2), s(1.54, 1.62, 5, 2), s(1.7, 1.74, 5.7, -1), s(1.85, 1.91, 6.3, 0)], words: [['बाहर', 2], ['निकालो', 3], ['मर', 1], ['जाएगी।', 3]] },
};
const whole = decode(old('hi', 's07'));
for (const [clip, l] of Object.entries(LINES)) {
  const x = decode(old('hi', clip)), [cut, a, b] = l.last, C = Math.round(cut * SR), J = Math.round(0.008 * SR), one = new Float32Array(C + Math.round((b - a) * SR) + J); one.set(x.slice(0, C));
  for (let i = C - J; i < one.length; i++) { const k = smooth((i - C + J) / J), v = whole[Math.round(a * SR) + i - C] || 0; one[i] = i < C ? one[i] * (1 - k) + v * k : v; } // 8 ms from one to the other
  const f = path.join(OUT, `.line-${clip}.wav`); write(f, one); l.voice = singer(f, { to: 3.2, lo: 90, hi: 520 }); fs.unlinkSync(f);
}
for (const f of fs.readdirSync(OUT)) if (f.startsWith('.old-hi')) fs.unlinkSync(path.join(OUT, f));

/* ---- The players ---- */
const CHORDS = { C: [36, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69] }, play = band(NOTES);
/** A small hand drum: `deep` is the open left hand, whose tone falls, else the ringing right hand. */
function drum(mix, at, deep, gain) {
  const o = Math.round(at * SR), n = Math.round((deep ? 0.34 : 0.15) * SR); let a = 0, seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  for (let i = 0; i < n && o + i < mix.length; i++) { const t = i / SR, f = deep ? 74 + 62 * Math.exp(-t * 26) : 292 + 26 * Math.exp(-t * 60); a += 2 * Math.PI * f / SR; const body = Math.sin(a) + (deep ? 0.12 : 0.34) * Math.sin(a * (deep ? 2.02 : 1.52)); if (o + i >= 0) mix[o + i] += gain * (body * Math.exp(-t * (deep ? 10 : 26)) + rnd() * 0.3 * Math.exp(-t * 240)) * smooth(t / 0.0012) * (1 - smooth((t - n / SR + 0.03) / 0.03)); }
}
/** Two beats (keherwa, half of its eight). */
function pulse(mix, chord, at, half, { soft = 1, alone = false } = {}) {
  const [bass, ...c] = CHORDS[chord].map((n) => n + UP), b = BEAT; play(mix, 'pizz', bass, at, 0.4, 0.03 * soft, 0.002, 0.3); if (alone) play(mix, 'pizz', bass + 7, at + b, 0.3, 0.02 * soft, 0.002, 0.25);
  [0.5, 1, 1.5].forEach((q, i) => c.forEach((n, k) => play(mix, 'pluck', n, at + q * b + k * 0.006, 0.12, (i === 1 ? 0.0085 : 0.0055) * soft * (alone ? 1.5 : 1), 0.002, 0.14))); c.forEach((n) => play(mix, 'vln', n, at - 0.05, 2 * b - 0.08, 0.0032 * soft, 0.25, 0.4));
  const g = 0.05 * soft * (alone ? 1.25 : 1); (half ? [[0, 0, 0.8], [0.5, 1, 0.5], [1, 0, 0.7], [1.5, 0, 0.9]] : [[0, 1, 1], [0.5, 0, 0.6], [1, 0, 0.9], [1.5, 0, 0.5]]).forEach(([q, deep, k]) => drum(mix, at + q * b, deep, g * k * (deep ? 1.5 : 0.62)));
}
const flute = (mix, at, notes, gain = 0.018) => notes.forEach(([n, b, long]) => play(mix, 'flute', KEY + 12 + n, at + b * BEAT - 0.02, long * BEAT * 0.88, gain, 0.03, 0.12)), bell = (mix, at, n, g = 0.008) => play(mix, 'harp', KEY + 24 + n, at, 0.5, g, 0.002, 0.6);
const under = (mix, clip, at, full) => { LINES[clip].chords.forEach((c, i) => pulse(mix, c, at + i * 2 * BEAT, i % 2, { soft: full ? 1.05 : 0.95 })); LINES[clip].syl.forEach((q) => { if (q.beat % 2 === 0) bell(mix, at + q.beat * BEAT, q.note - 12, 0.006); }); if (clip === 's02' || clip === 's04') flute(mix, at, [[7, 7, 0.5], [9, 7.5, 0.5]], 0.009); };
const close = (mix, at) => { [36, 48, 55, 60, 64, 67, 72].forEach((n, i) => play(mix, 'harp', n + UP, at + i * 0.055, 2, 0.022 - i * 0.0013, 0.003, 1.1)); [55, 60, 64].forEach((n) => play(mix, 'vln', n + UP, at, 1.1, 0.0055, 0.2, 1.1)); play(mix, 'flute', 79 + UP, at, 1.2, 0.01, 0.05, 0.5); drum(mix, at, true, 0.085); drum(mix, at, false, 0.04); };

/** A piece of the song `seconds` long, beat 0 at `t0`: [line, beat] pairs, `more(mix, t0)` for music alone, `end`: the beat of the last chord. */
function piece(seconds, t0, sung, { more, end, fade = 0.6, full = false } = {}) {
  const n = Math.round(seconds * SR), solo = new Float32Array(n), them = new Float32Array(n), words = [];
  for (const [l, b] of sung) { words.push(...follow(LINES[l].voice, solo, LINES[l], t0 + b * BEAT, { beat: BEAT, key: KEY })); under(them, l, t0 + b * BEAT, full); } more?.(them, t0); if (end != null) close(them, t0 + end * BEAT);
  const m = through(them, 'highpass=f=52,equalizer=f=2600:t=q:w=0.8:g=-3,volume=0.62'), v = through(solo, 'highpass=f=110,equalizer=f=3200:t=q:w=0.9:g=2.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1.25'), wet = new Float32Array(n), out = new Float32Array(n);
  for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.5 + (m[i] || 0) * 0.6; const e = echo(wet); for (let i = 0; i < n; i++) out[i] = ((v[i] || 0) + (m[i] || 0) + e[i] * 0.22) * (1 - smooth((i / SR - (seconds - fade)) / fade)); return { x: out, voice: v, band: m, words };
}
const VERSE = [['s02', 0], ['s03', 8], ['s04', 16], ['s05', 24]], IN = [[7, 0, 1], [9, 1, 0.5], [7, 1.5, 0.5], [4, 2, 1], [2, 3, 0.5], [4, 3.5, 0.5]], DANCE = [[4, 0, 1], [7, 1, 1], [9, 2, 0.5], [7, 2.5, 0.5], [4, 3, 1], [5, 4, 1], [4, 5, 0.5], [2, 5.5, 0.5], [0, 6, 0.8], [2, 7, 0.5], [4, 7.5, 0.5], [7, 8, 1], [9, 9, 1], [12, 10, 0.5], [9, 10.5, 0.5], [7, 11, 1], [5, 12, 0.5], [4, 12.5, 0.5], [2, 13, 1], [0, 14, 1.4]];
/** Four beats of flute, the verse, sixteen beats to dance to, the verse again, the last chord. */
const LAST = 4 + 32 + 16 + 32, song = (t0) => piece(t0 + LAST * BEAT + 2.6, t0, [...VERSE.map(([l, b]) => [l, b + 4]), ...VERSE.map(([l, b]) => [l, b + 52])], { full: true, end: LAST, fade: 1.2, more: (m, t) => {
  ['C', 'G'].forEach((c, i) => pulse(m, c, t + i * 2 * BEAT, i % 2, { alone: true })); flute(m, t, IN, 0.017); const d = t + 36 * BEAT; ['C', 'C', 'F', 'C', 'C', 'Am', 'G', 'C'].forEach((c, i) => pulse(m, c, d + i * 2 * BEAT, i % 2, { soft: 1.15, alone: true })); flute(m, d, DANCE, 0.022); for (let b = 0; b < 16; b += 2) bell(m, d + (b + 1) * BEAT, [7, 4, 9, 7, 7, 9, 5, 4][b / 2], 0.006);
} });
if (process.argv.includes('--song')) { const p = song(0.3); write(path.join(OUT, 'song.wav'), level(p.x, 0.82)); write(path.join(OUT, 'voice.wav'), level(p.voice, 0.82)); write(path.join(OUT, 'band.wav'), level(p.band, 0.6)); console.log('song', (p.x.length / SR).toFixed(1), 's'); process.exit(0); }

/* ---- The clips ---- */
/** Where the meaning begins in the old clips, and where the greeting of s07 ends. */
const SPOKEN = { en: { s02: 2.53, s03: 2.24, s04: 2.7, s05: 2.69 }, mr: { s02: 2.5, s03: 2.2, s04: 2.4, s05: 2.7 }, or: { s02: 2.7, s03: 2.7, s04: 2.4, s05: 2.45 } }, INTRO = { hi: 1.9, en: 2.74, mr: 1.9, or: 2.1 }, GAP = 0.4;
const clipOf = (lang, clip) => { const f = old(lang, clip), x = decode(f); fs.unlinkSync(f); return x; };
/** Without the silence before and after. */
const talk = (x) => { let a = 0, b = x.length; const loud = (v) => Math.abs(v) > 0.008; while (a < b && !loud(x[a])) a++; while (b > a && !loud(x[b - 1])) b--; return b - a > SR * 0.3 ? x.slice(Math.max(0, a - Math.round(0.04 * SR)), Math.min(x.length, b + Math.round(0.12 * SR))) : new Float32Array(0); };
const pieces = Object.fromEntries(Object.keys(LINES).map((l) => [l, piece(T0 + 8 * BEAT + 0.55, T0, [[l, 0]])])), times = {}; pieces.s07 = song(0.42);
for (const [clip, p] of Object.entries(pieces)) {
  const all = clip === 's07', at = all ? FIRST - 0.42 : 0, sung = level(p.x, 0.66), ends = +(at + sung.length / SR).toFixed(2), words = p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]);
  times[clip] = all ? { songEnds: ends, beat: BEAT, firstBeat: FIRST, music: [[0, 4], [36, 52], [LAST - 0.5, LAST]], lastChord: +(FIRST + LAST * BEAT).toFixed(2), words } : { songEnds: ends, words };
  for (const lang of LANGS) {
    const x = all || lang !== 'hi' ? clipOf(lang, clip) : null, said = all ? talk(x.slice(0, Math.round(INTRO[lang] * SR))) : x ? talk(x.slice(Math.round(SPOKEN[lang][clip] * SR))) : new Float32Array(0), start = all ? 0 : sung.length + Math.round((GAP - 0.45) * SR);
    const out = new Float32Array(Math.max(Math.round(at * SR) + sung.length, said.length ? start + said.length : 0)); out.set(sung, Math.round(at * SR)); said.forEach((v, i) => { out[start + i] += v; });
    fs.mkdirSync(path.join(OUT, lang), { recursive: true }); write(path.join(OUT, lang, `${ID}-${clip}.mp3`), out, ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (out.length / SR).toFixed(2), 's, spoken', (said.length / SR).toFixed(2), 's');
  }
}
fs.writeFileSync(path.join(OUT, 'machhli-times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
