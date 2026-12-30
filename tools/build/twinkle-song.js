/**
 * The song of eng-nur-rhyme-twinkle.
 *
 *   node tools/build/twinkle-song.js <voice file> <folder of instrument notes> <folder for the clips> [--song]
 *
 * One woman sings the whole verse, with no music, in a CC0 recording (raw/music/twinkle-voice.meta.json).
 * This tool sets each syllable on a steady beat and exactly on its note (pitch-synchronous overlap-add: the
 * colour of the voice stays, only the note and the length change), and plays a real harp, violins, cellos and a
 * glockenspiel under it (VS Chamber Orchestra: Community Edition, CC0). Then it writes, for every language, the
 * clips s02 to s07: the sung line, and after it the SPOKEN meaning, cut out of the clip that is there now and not
 * changed in any way. When each word is sung goes to twinkle-times.json; the acts and the star's mouth follow it.
 * --song writes only song.wav, to listen to.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 44100, BEAT = 0.66, KEY = 55; // KEY: G3, the first note
const [VOICE, NOTES, OUT] = process.argv.slice(2);
const HERE = path.dirname(fileURLToPath(import.meta.url)), CLIPS = path.join(HERE, '../../app/assets/audio'), ID = 'eng-nur-rhyme-twinkle';
const decode = (file, filter = 'anull', more = []) => { const r = execFileSync('ffmpeg', ['-loglevel', 'error', ...more, '-i', file, '-af', filter, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)); };
const midi = (hz) => 69 + 12 * Math.log2(hz / 440), hz = (m) => 440 * 2 ** ((m - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };

/* ---- The verse: each syllable's place in the recording [consonant, vowel, end], its note over the first one ---- */
const UP = [0, 0, 7, 7, 9, 9, 7], DOWN = [5, 5, 4, 4, 2, 2, 0], MID = [7, 7, 5, 5, 4, 4, 2];
const TW = [['Twinkle,', 2], ['twinkle,', 2], ['little', 2], ['star,', 1]], HOW = [['how', 1], ['I', 1], ['wonder', 2], ['what', 1], ['you', 1], ['are.', 1]];
const LINES = {
  1: { notes: UP, words: TW, chords: 'GGCG', at: [[0.74, 0.86, 1.26], [1.26, 1.3, 1.7], [1.72, 1.8, 2.22], [2.23, 2.27, 2.68], [2.68, 2.72, 3.1], [3.11, 3.18, 3.5], [3.5, 3.7, 4.42]] },
  2: { notes: DOWN, words: HOW, chords: 'CGDG', at: [[4.74, 4.78, 5.28], [5.28, 5.3, 5.74], [5.74, 5.84, 6.34], [6.34, 6.37, 6.64], [6.68, 6.78, 7.17], [7.24, 7.4, 7.88], [7.9, 7.94, 8.55]] },
  3: { notes: MID, words: [['Up', 1], ['above', 2], ['the', 1], ['world', 1], ['so', 1], ['high,', 1]], chords: 'GCGD', at: [[9, 9.04, 9.42], [9.58, 9.6, 10.04], [10.05, 10.12, 10.54], [10.55, 10.62, 11.03], [11.04, 11.14, 11.52], [11.52, 11.68, 12.12], [12.16, 12.24, 12.98]] },
  4: { notes: MID, words: [['like', 1], ['a', 1], ['diamond', 2], ['in', 1], ['the', 1], ['sky.', 1]], chords: 'GCGD', at: [[13.46, 13.54, 13.95], [13.97, 14.02, 14.44], [14.46, 14.56, 15.0], [15.01, 15.12, 15.58], [15.58, 15.62, 16.11], [16.11, 16.15, 16.4], [16.4, 16.68, 17.4]] },
  5: { notes: UP, words: TW, chords: 'GGCG', at: [[18.44, 18.58, 19.04], [19.04, 19.09, 19.49], [19.54, 19.62, 20.08], [20.08, 20.12, 20.58], [20.58, 20.64, 21.02], [21.03, 21.1, 21.48], [21.48, 21.66, 22.48]] },
  6: { notes: DOWN, words: HOW, chords: 'CGDG', at: [[23.06, 23.12, 23.62], [23.62, 23.64, 24.05], [24.06, 24.2, 24.68], [24.68, 24.71, 25.13], [25.14, 25.28, 25.57], [25.62, 25.82, 26.36], [26.38, 26.42, 28.0]] },
};

/* ---- The voice ---- */
const raw = decode(VOICE, 'highpass=f=85,afftdn=nr=8:nf=-62', ['-t', '28.8']);
// How high she sings, every 5 ms (YIN, 75 to 420 Hz), then the pulses of her voice: one mark for every period.
const HOP = 220, pitch = (() => {
  const x = decode(VOICE, 'highpass=f=80,lowpass=f=1100', ['-t', '28.8']), W = 1100, LO = Math.floor(SR / 420), HI = Math.ceil(SR / 75), f = [], n = new Float32Array(HI + 2);
  for (let s = 0; s + W + HI + 2 < x.length; s += HOP) {
    let e = 0; for (let i = 0; i < W; i += 2) e += x[s + i] ** 2; e = Math.sqrt(e / (W / 2)); if (e < 0.0025) { f.push(0); continue; }
    let sum = 0, best = 0; n[0] = 1;
    for (let t = 1; t <= HI + 1; t++) { let v = 0; for (let i = 0; i < W; i += 3) { const q = x[s + i] - x[s + i + t]; v += q * q; } sum += v; n[t] = v * t / (sum || 1); }
    for (let t = LO; t < HI; t++) if (n[t] < 0.2) { while (t + 1 < HI && n[t + 1] < n[t]) t++; best = t; break; }
    if (!best) { f.push(0); continue; }
    const a = n[best - 1], b = n[best], c = n[best + 1]; f.push(midi(SR / (best + (a - c) / (2 * (a - 2 * b + c) || 1))));
  }
  // The frame looks forward from s: move it to the middle of what it saw. Lone frames and leaps are mistakes.
  const g = f.map((v, i) => { const w = [f[i - 2], f[i - 1], v, f[i + 1], f[i + 2]].filter(Boolean).sort((p, q) => p - q); return v && w.length >= 3 ? w[w.length >> 1] : 0; });
  return (sec) => g[clamp(Math.round((sec * SR - W / 2 - 120) / HOP), 0, g.length - 1)] || 0;
})();
const marks = (() => {
  const low = decode(VOICE, 'highpass=f=80,lowpass=f=900', ['-t', '28.8']), out = []; let t = 0.6 * SR;
  while (t < 28.6 * SR) {
    const m = pitch(t / SR); if (!m) { out.push({ s: Math.round(t), p: 0 }); t += SR * 0.006; continue; }
    const p = SR / hz(m), last = out[out.length - 1]; let at = Math.round(t);
    if (last?.p) { // the same place in the next wave: where it looks most like the last one
      let bv = -9; const w = Math.round(p * 0.5); for (let d = -Math.round(p * 0.18); d <= p * 0.18; d++) { const q = Math.round(last.s + p + d); let c = 0, a = 1e-9, b = 1e-9; for (let i = -w; i <= w; i += 2) { const u = low[last.s + i] || 0, v = low[q + i] || 0; c += u * v; a += u * u; b += v * v; } const v = c / Math.sqrt(a * b) - Math.abs(d) / p * 0.12; if (v > bv) { bv = v; at = q; } }
    } else { let bv = -1; for (let q = at; q < at + p; q++) if (low[q] > bv) { bv = low[q]; at = q; } }
    out.push({ s: at, p }); t = at + p;
  }
  return out;
})();
const near = (() => { let k = 0; return (s) => { while (k > 0 && marks[k].s > s) k--; while (k + 1 < marks.length && Math.abs(marks[k + 1].s - s) <= Math.abs(marks[k].s - s)) k++; return marks[k]; }; })();

/** Sing one line into `mix` so that its first vowel begins at `t0` seconds. Returns when each word is sung. */
function sing(mix, line, t0) {
  const L = LINES[line], S = L.at.map(([c, v, e], i) => { const on = t0 + i * BEAT; return { c, v, e, i, on, from: on - (v - c), note: KEY + L.notes[i] }; });
  S.forEach((q, i) => { const next = S[i + 1]; q.off = next ? next.from - Math.min(0.02, Math.max(0, next.c - q.e)) : q.on + BEAT * 1.55; });
  for (const q of S) { // her own middle of this note: what is left over it is her vibrato and her slides
    const all = []; for (let t = q.v + (q.e - q.v) * 0.3; t < q.v + (q.e - q.v) * 0.9; t += 0.005) { const m = pitch(t); if (m) all.push(m); } all.sort((a, b) => a - b); q.mid = all[all.length >> 1] || 0;
  }
  const from = S[0].from, to = S[6].off;
  const place = (t) => { // where in the recording this moment comes from
    let k = 0; while (k < 6 && t >= S[k + 1].from) k++; const q = S[k];
    if (t < q.on) return [q.c + (t - q.from), k, 0];                       // consonants keep their own length
    const u = (t - q.on) / (q.off - q.on), len = q.e - q.v, head = Math.min(0.09, len * 0.25), tail = Math.min(0.1, len * 0.25), long = q.off - q.on;
    const x = t - q.on; if (x < head) return [q.v + x, k, u]; if (x > long - tail) return [q.e - (long - x), k, u];
    return [q.v + head + (x - head) * (len - head - tail) / Math.max(0.01, long - head - tail), k, u]; // only the middle of the vowel is drawn out
  };
  const target = (t, k, src) => { // the exact note, a quick slide between notes, and a third of her own movement
    const q = S[k], before = S[k - 1], glide = before ? smooth((t - q.on + 0.05) / 0.09) : 1, want = before ? before.note + (q.note - before.note) * glide : q.note;
    const own = pitch(src); const d = own && q.mid ? clamp(own - q.mid, -1.2, 0.8) : 0;
    const held = k === 6 ? smooth((t - q.on - 0.35) / 0.5) * 0.16 * Math.sin((t - q.on) * 2 * Math.PI * 5.2) : 0; // a little vibrato on the long note
    return want + d * (t - q.on < 0.12 ? 0.42 : 0.26) + held;
  };
  let t = from; const buf = new Float32Array(Math.ceil((to - from + 0.4) * SR)), sumw = new Float32Array(buf.length);
  while (t < to) {
    const [src, k] = place(t), m = near(src * SR), voiced = m.p > 0, per = voiced ? SR / hz(target(t, k, src)) : SR * 0.006, half = Math.round(voiced ? m.p : SR * 0.006), c = Math.round((t - from) * SR), tone = voiced ? 1.035 : 1; // a touch brighter: a younger throat
    for (let i = -half; i <= half; i++) { const o = c + i; if (o < 0 || o >= buf.length) continue; const w = 0.5 + 0.5 * Math.cos(Math.PI * i / half), soft = voiced ? 1 : 0.55, z = m.s + i * tone, a = Math.floor(z), f = z - a; buf[o] += ((raw[a] || 0) * (1 - f) + (raw[a + 1] || 0) * f) * w * soft; sumw[o] += w; }
    t += per / SR;
  }
  const base = Math.round(from * SR), N = buf.length;
  // Each syllable equally loud (a little less at the end of the line), soft ends.
  const lev = S.map((q) => { let e = 0, n = 0; for (let i = Math.round((q.on - from) * SR); i < (q.off - from) * SR && i < N; i++) { const v = buf[i] / Math.max(0.6, sumw[i]); e += v * v; n++; } return Math.sqrt(e / Math.max(1, n)); });
  const want = S.map((q, i) => clamp(0.105 * [1, 0.93, 1, 0.93, 1.02, 0.95, 1][i] / (lev[i] || 1), 0.5, 3.2));
  for (let i = 0; i < N; i++) {
    const at = from + i / SR; let k = 0; while (k < 6 && at >= S[k + 1].from) k++; const g0 = want[k - 1] ?? want[k], g = g0 + (want[k] - g0) * smooth((at - S[k].from) / 0.06);
    const out = smooth((at - from) / 0.012) * (1 - smooth((at - (to - 0.32)) / 0.32)); mix[base + i] += buf[i] / Math.max(0.6, sumw[i]) * g * out;
  }
  let k = 0; return L.words.map(([w, n]) => { const a = S[k], b = S[k + n - 1]; k += n; return [w, +Math.max(0, a.from).toFixed(2), +b.off.toFixed(2)]; });
}

/* ---- The players ---- */
const sample = (() => {
  const all = {}, N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }, up = { harp: 0, vln: 12, cel: 12, glock: 12 };
  for (const f of fs.readdirSync(NOTES)) { const m = f.match(/^(harp|vln|cel|glock)_([A-G]#?)(\d)\.wav$/); if (m) (all[m[1]] ??= []).push({ file: path.join(NOTES, f), n: 12 * (+m[3] + 1) + N[m[2]] + up[m[1]] }); }
  const load = (s) => { // its true pitch near the written one, its start and its loudness
    if (s.x) return s; const x = decode(s.file), P = Math.min(x.length, SR * 2); let bv = 0; s.true = s.n;
    for (let c = -90; c <= 90; c += 3) { const w = 2 * Math.PI * hz(s.n + c / 100) / SR; let a = 0, b = 0; for (let i = SR * 0.15 | 0; i < P; i += 2) { a += x[i] * Math.cos(w * i); b += x[i] * Math.sin(w * i); } const v = a * a + b * b; if (v > bv) { bv = v; s.true = s.n + c / 100; } }
    let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i0 = 0; while (i0 < x.length && Math.abs(x[i0]) < top * 0.04) i0++; let e = 0; const n = Math.min(SR * 0.8 | 0, x.length - i0); for (let i = i0; i < i0 + n; i++) e += x[i] ** 2; s.x = x; s.i0 = Math.max(0, i0 - 60); s.rms = Math.sqrt(e / n) || 1; return s;
  };
  return (who, note) => load(all[who].reduce((b, s) => Math.abs(s.n - note) < Math.abs(b.n - note) ? s : b));
})();
const play = (mix, who, note, at, len, gain, attack = 0.003, release = 0.35) => {
  const s = sample(who, note), r = 2 ** ((note - s.true) / 12), o = Math.round(at * SR), n = Math.round((len + release) * SR), g = gain / s.rms;
  for (let i = 0; i < n; i++) { const z = s.i0 + i * r, a = Math.floor(z); if (a + 1 >= s.x.length || o + i < 0 || o + i >= mix.length) { if (a + 1 >= s.x.length) break; continue; } const f = z - a, t = i / SR; mix[o + i] += (s.x[a] * (1 - f) + s.x[a + 1] * f) * g * smooth(t / attack) * (1 - smooth((t - len) / release)); }
};
const CHORDS = { G: { low: 43, harp: [0, 7, 12, 16], pad: [59, 62, 67] }, C: { low: 48, harp: [0, 7, 12, 16], pad: [60, 64, 67] }, D: { low: 50, harp: [0, 7, 10, 16], pad: [57, 60, 66] } };
/** Two beats of music under the voice. */
function bar(mix, chord, at, { soft = 1, bells = null } = {}) {
  const c = CHORDS[chord]; const seq = [0, 1, 2, 3]; seq.forEach((q, i) => play(mix, 'harp', c.low + c.harp[q], at + i * BEAT / 2, 1.5, (i ? 0.02 : 0.03) * soft, 0.003, 0.7));
  play(mix, 'harp', c.low + 28 - (chord === 'G' ? 0 : 12), at + BEAT * 1.5, 1.2, 0.011 * soft, 0.003, 0.6);
  play(mix, 'cel', c.low, at - 0.05, BEAT * 2 - 0.1, 0.0085 * soft, 0.3, 0.5); c.pad.forEach((n) => play(mix, 'vln', n, at - 0.06, BEAT * 2 - 0.1, 0.0058 * soft, 0.32, 0.55));
  if (bells) bells.forEach(([n, b]) => play(mix, 'glock', KEY + 24 + n, at + b * BEAT, 1.4, 0.0062 * soft, 0.001, 0.8));
}
const lineBars = (mix, line, t0) => [...LINES[line].chords].forEach((c, i) => bar(mix, c, t0 + i * 2 * BEAT, { bells: i < 3 ? [[LINES[line].notes[i * 2], 0]] : [[LINES[line].notes[6], 0], [LINES[line].notes[6] + 5 - (line % 2 ? 0 : 1), 1], [12, 1.5]].slice(0, line % 2 ? 1 : 3) }));
const close = (mix, at) => { [43, 50, 55, 59, 62, 67, 71].forEach((n, i) => play(mix, 'harp', n, at + i * 0.075, 2.6, 0.024 - i * 0.0012, 0.003, 1.4)); [59, 62, 67].forEach((n) => play(mix, 'vln', n, at, 1.5, 0.006, 0.3, 1.5)); play(mix, 'cel', 43, at, 1.5, 0.008, 0.3, 1.5); play(mix, 'glock', 79, at + 0.55, 1.6, 0.006, 0.001, 1.2); };

/* ---- The room, and the mix ---- */
const ROOM = (() => { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1, n = Math.round(SR * 1.7), h = new Float32Array(n); let lp = 0; for (let i = Math.round(SR * 0.018); i < n; i++) { const t = i / SR; lp += (rnd() - lp) * (0.42 * Math.exp(-t * 1.6) + 0.05); h[i] = lp * Math.exp(-t * 3.9) * smooth((t - 0.018) / 0.03); } let e = 0; for (const v of h) e += v * v; e = Math.sqrt(e); return h.map((v) => v / e); })();
function fft(re, im, inv) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let l = 2; l <= n; l <<= 1) { const a = 2 * Math.PI / l * (inv ? 1 : -1), cr = Math.cos(a), ci = Math.sin(a), h = l >> 1; for (let i = 0; i < n; i += l) { let wr = 1, wi = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * wr - im[q] * wi, xi = re[q] * wi + im[q] * wr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const w = wr * cr - wi * ci; wi = wr * ci + wi * cr; wr = w; } } } if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
const echo = (x) => { let n = 1; while (n < x.length + ROOM.length) n <<= 1; const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n); a.set(x); c.set(ROOM); fft(a, b); fft(c, d); for (let i = 0; i < n; i++) { const r = a[i] * c[i] - b[i] * d[i]; b[i] = a[i] * d[i] + b[i] * c[i]; a[i] = r; } fft(a, b, true); return a; };
const wav = (file, x, filter = 'anull', codec = ['-c:a', 'pcm_s16le']) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-af', filter, '-ac', '1', '-ar', String(SR), ...codec, file], { input: Buffer.from(x.buffer, x.byteOffset, x.byteLength), maxBuffer: 1 << 28 });
const back = (x, filter) => { const r = execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-af', filter, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { input: Buffer.from(x.buffer, x.byteOffset, x.byteLength), maxBuffer: 1 << 28 }); return new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)); };
/** A piece of the song: [line, beat] pairs, bars of music alone [chord, beat], the last chord. `t0` is beat 0. */
function piece(seconds, t0, sung, alone, end, fade) {
  const n = Math.round(seconds * SR), voice = new Float32Array(n), band = new Float32Array(n), words = [];
  for (const [line, beat] of sung) { words.push(...sing(voice, line, t0 + beat * BEAT)); lineBars(band, line, t0 + beat * BEAT); }
  for (const [chord, beat, bells] of alone) bar(band, chord, t0 + beat * BEAT, { bells, soft: 1.25 }); if (end != null) close(band, t0 + end * BEAT);
  band.set(back(band, 'highpass=f=62,equalizer=f=130:t=q:w=0.9:g=-4.5,volume=0.64').subarray(0, n));
  const v = back(voice, 'highpass=f=120,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=0.9:g=2.5,deesser=i=0.5,acompressor=threshold=-22dB:ratio=2.6:attack=8:release=140:makeup=1.6'), out = new Float32Array(n), wet = new Float32Array(n);
  for (let i = 0; i < n; i++) wet[i] = (v[i] || 0) * 0.5 + band[i] * 0.75; const e = echo(wet);
  for (let i = 0; i < n; i++) { const t = i / SR, f = fade ? 1 - smooth((t - (seconds - fade)) / fade) : 1; out[i] = ((v[i] || 0) + band[i] + e[i] * 0.3) * f; }
  return { x: out, voice: v, band, words };
}
const level = (x, peak) => { let e = 0, n = 0, top = 0; for (const v of x) { top = Math.max(top, Math.abs(v)); if (Math.abs(v) > 0.004) { e += v * v; n++; } } const g = Math.min(0.11 / Math.sqrt(e / n), peak / top); return x.map((v) => v * g); };

/* ---- The pieces: beat 0 of a short clip is at 0.42 s ---- */
const T0 = 0.42, LINE = 8 * BEAT, one = (l) => piece(T0 + LINE + 0.75, T0, [[l, 0]], [], null, 0.8), SONG_AT = 4;
if (process.argv.includes('--song')) { // everything, as it is heard in step 7
  const p = whole(); fs.mkdirSync(OUT, { recursive: true }); wav(path.join(OUT, 'song.wav'), level(p.x, 0.82)); wav(path.join(OUT, 'voice.wav'), level(p.voice, 0.82)); wav(path.join(OUT, 'band.wav'), level(p.band, 0.5)); console.log(JSON.stringify(p.words)); process.exit(0);
}
function whole() { // four beats of harp, the verse, eight beats to dance to, the first two lines again, the last chord
  const t = T0, D = [['G', 36, [[12, 0], [7, 1]]], ['C', 38, [[9, 0], [5, 1]]], ['G', 40, [[7, 0], [4, 1]]], ['D', 42, [[2, 0], [5, 1], [7, 1.5]]]];
  return piece(t + 60 * BEAT + 4.6, t, [[1, 4], [2, 12], [3, 20], [4, 28], [5, 44], [6, 52]], [['G', 0, [[7, 0], [12, 1]]], ['D', 2, [[9, 0], [7, 1]]], ...D], 60, 1.6);
}

/* ---- The clips. What is SPOKEN is cut out of the clip that is there now (twinkle-times.json says where its song ends) ---- */
const GAP = 0.5, FILE = path.join(HERE, 'twinkle-times.json'), old = JSON.parse(fs.readFileSync(FILE, 'utf8')), times = {};
const pieces = { s02: one(1), s03: one(2), s04: one(3), s05: one(4), s06: piece(T0 + 2 * LINE + 1.1, T0, [[1, 0], [2, 8]], [], null, 1), s07: whole() };
for (const [clip, p] of Object.entries(pieces)) {
  const sung = level(p.x, 0.62), all = clip === 's07', at = all ? SONG_AT : 0, ends = +(at + sung.length / SR).toFixed(2);
  times[clip] = { songEnds: ends, words: p.words.map(([w, a, b]) => [w, +(a + at).toFixed(2), +(b + at).toFixed(2)]) };
  for (const lang of ['en', 'hi', 'mr', 'or']) {
    const name = `${ID}-${clip}.mp3`, now = decode(path.join(CLIPS, lang, name)), from = all ? 0 : Math.round((old[clip].songEnds + 0.1) * SR), said = now.slice(from, all ? Math.round((SONG_AT - 0.05) * SR) : now.length);
    let a = 0, b = said.length; const loud = (v) => Math.abs(v) > 0.006; while (a < b && !loud(said[a])) a++; while (b > a && !loud(said[b - 1])) b--;
    a = Math.max(0, a - Math.round(0.05 * SR)); b = Math.min(said.length, b + Math.round(0.12 * SR)); const talk = b - a > SR * 0.4 ? said.slice(a, b) : new Float32Array(0);
    const start = all ? a : sung.length + Math.round(GAP * SR), out = new Float32Array(Math.max(Math.round(at * SR) + sung.length, talk.length ? start + talk.length : 0));
    out.set(sung, Math.round(at * SR)); talk.forEach((v, i) => { out[start + i] += v; });
    fs.mkdirSync(path.join(OUT, lang), { recursive: true }); wav(path.join(OUT, lang, name), out, 'anull', ['-c:a', 'libmp3lame', '-b:a', '128k']); console.log(clip, lang, (out.length / SR).toFixed(2), 's, spoken', (talk.length / SR).toFixed(2), 's');
  }
}
fs.writeFileSync(path.join(OUT, 'twinkle-times.json'), `{\n${Object.entries(times).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
