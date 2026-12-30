/**
 * Setting a real singer on a steady beat and on exact notes, with real instruments under the voice.
 *
 * `singer` reads a recording of one voice. Every syllable is told as [consonant, vowel, vowel's end, end] in seconds of
 * that recording; `sing` puts its vowel on the beat, keeps the consonants at their own length, draws out only the
 * middle of the vowel, and moves the voice to the note (pitch-synchronous overlap-add: the colour of the voice
 * stays). An old recording with a piano in it can be used too: `piano: true` keeps only what belongs to the voice.
 * `band` plays single recorded notes. Used by tools/build/baabaa-song.js, rainrain-song.js, hickory-song.js, jackjill-song.js and humpty-song.js; twinkle-song.js is its older sister.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const SR = 44100;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12), midi = (f) => 69 + 12 * Math.log2(f / 440), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
const floats = (r) => new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length));
/** ffmpeg now and then stands still for ever when it is fed from memory: at most 25 s, and then once more. */
const ffmpeg = (args, more = {}) => { const go = () => execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', ...args], { maxBuffer: 1 << 30, timeout: 25000, killSignal: 'SIGKILL', ...more }); try { return go(); } catch (e) { if (e.code !== 'ETIMEDOUT') throw e; return go(); } };
const bytes = (x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength), PCM = ['-f', 'f32le', '-ar', String(SR), '-ac', '1'];
export const decode = (file, filter = 'anull', more = []) => floats(ffmpeg([...more, '-i', file, '-af', filter, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']));
export const through = (x, filter) => floats(ffmpeg([...PCM, '-i', '-', '-af', filter, ...PCM, '-'], { input: bytes(x) }));
export const write = (file, x, codec = ['-c:a', 'pcm_s16le']) => ffmpeg(['-y', ...PCM, '-i', '-', '-ac', '1', '-ar', String(SR), ...codec, file], { input: bytes(x) });
export const level = (x, peak, loud = 0.11) => { let e = 0, n = 0, top = 0; for (const v of x) { top = Math.max(top, Math.abs(v)); if (Math.abs(v) > 0.004) { e += v * v; n++; } } const g = Math.min(loud / Math.sqrt(e / n), peak / top); return x.map((v) => v * g); };

function fft(re, im, inv) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const a = 2 * Math.PI / l * (inv ? 1 : -1), cr = Math.cos(a), ci = Math.sin(a), h = l >> 1; for (let i = 0; i < n; i += l) { let wr = 1, wi = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * wr - im[q] * wi, xi = re[q] * wi + im[q] * wr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const w = wr * cr - wi * ci; wi = wr * ci + wi * cr; wr = w; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

/** How high the voice sings, every 5 ms (YIN), as a function of the second. `lo`, `hi`: the singer's range in Hz. */
function pitchOf(x, lo, hi) {
  const HOP = 220, W = 900, LO = Math.floor(SR / hi), HI = Math.ceil(SR / lo), f = [], n = new Float32Array(HI + 2);
  for (let s = 0; s + W + HI + 2 < x.length; s += HOP) {
    let e = 0; for (let i = 0; i < W; i += 2) e += x[s + i] ** 2; e = Math.sqrt(e / (W / 2)); if (e < 0.004) { f.push(0); continue; }
    let sum = 0, best = 0; n[0] = 1; for (let t = 1; t <= HI + 1; t++) { let v = 0; for (let i = 0; i < W; i += 3) { const q = x[s + i] - x[s + i + t]; v += q * q; } sum += v; n[t] = v * t / (sum || 1); }
    for (let t = LO; t < HI; t++) if (n[t] < 0.24) { while (t + 1 < HI && n[t + 1] < n[t]) t++; best = t; break; }
    if (!best) { f.push(0); continue; } const a = n[best - 1], b = n[best], c = n[best + 1]; f.push(midi(SR / (best + (a - c) / (2 * (a - 2 * b + c) || 1))));
  }
  const g = f.map((v, i) => { const w = [f[i - 3], f[i - 2], f[i - 1], v, f[i + 1], f[i + 2], f[i + 3]].filter(Boolean).sort((p, q) => p - q); return w.length >= 4 ? (v && Math.abs(v - w[w.length >> 1]) < 0.8 ? v : w[w.length >> 1]) : 0; });
  return (sec) => g[clamp(Math.round((sec * SR - W / 2 - SR / 700) / HOP), 0, g.length - 1)] || 0;
}

/**
 * The same through a piano: the smoothest path over all possible notes from `lo` to `hi` whose first eight multiples are loud
 * together. Where hissing is louder than singing there is no note.
 */
function pathOf(x, fine, lo, hi) {
  const N = 4096, L = 2048, H = 441, A = Math.floor(midi(lo) * 5), Z = Math.ceil(midi(hi) * 5), n = Z - A + 1, frames = Math.floor((x.length - N) / H), score = [], loud = [], from = []; let best = new Float64Array(n);
  for (let j = 0; j < frames; j++) {
    const re = new Float64Array(N), im = new Float64Array(N); let e = 0, hiss = 0; for (let i = 0; i < L; i++) { const v = x[j * H + i]; re[i] = v * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / L)); e += v * v; } fft(re, im); const mag = new Float64Array(N / 2); let all = 0; for (let k = 8; k < N / 2; k++) { mag[k] = Math.sqrt(Math.hypot(re[k], im[k])); const q = mag[k] ** 4; all += q; if (k * SR / N > 3800) hiss += q; }
    loud.push(Math.sqrt(e / L) > 0.006 && hiss < all * 0.35); const now = new Float64Array(n), back = new Int16Array(n);
    for (let q = 0; q < n; q++) { const f = hz((A + q) / 5) * N / SR; let v = 0; for (let h = 1; h <= 8 && f * h < N / 2 - 2; h++) { const z = f * h, a = Math.floor(z); v += (mag[a] * (1 - z + a) + mag[a + 1] * (z - a)) * (h === 1 ? 0.8 : 1); } let top = -1e9, at = q; for (let d = -5; d <= 5; d++) { const g = best[q + d]; if (g === undefined) continue; const c = g - Math.abs(d) * 0.35; if (c > top) { top = c; at = q + d; } } now[q] = top + v; back[q] = at; }
    best = now; from.push(back); score.push(0);
  }
  const path = new Float32Array(frames); let q = best.indexOf(Math.max(...best)); for (let j = frames - 1; j >= 0; j--) { path[j] = (A + q) / 5; q = from[j][q]; }
  return (sec) => { const z = clamp((sec * SR - L / 2) / H, 0, frames - 2), j = Math.floor(z); if (!loud[Math.round(z)]) return 0; const v = path[j] + (path[j + 1] - path[j]) * (z - j), y = fine(sec); return y && Math.abs(y - v) < 0.5 ? y : v; };
}

/** Only what belongs to the voice: up to 3000 Hz the whole multiples of the note that is sung, above that everything (hissing sounds). */
function withoutPiano(x, pitch) {
  const N = 2048, H = 256, win = new Float64Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)), out = new Float32Array(x.length), sum = new Float32Array(x.length), bin = SR / N; const mask = new Float32Array(N / 2 + 1).fill(0);
  for (let s = 0; s + N < x.length; s += H) {
    const t = (s + N / 2) / SR, note = pitch(t), f0 = note ? hz(note) : 0, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[s + i] * win[i]; fft(re, im);
    for (let k = 0; k <= N / 2; k++) {
      const f = k * bin; let want; if (f0) { const m = Math.max(1, Math.round(f / f0)), d = Math.abs(f - m * f0), wide = 34 + 0.012 * f; want = f < 90 ? 0 : Math.max(1 - smooth((d - wide) / 40), 0.05 + 0.95 * smooth((f - 2600) / 900)); } else want = 0.05 + 0.95 * smooth((f - 1300) / 900);
      mask[k] += (want - mask[k]) * 0.6; re[k] *= mask[k]; im[k] *= mask[k]; if (k && k < N / 2) { re[N - k] *= mask[k]; im[N - k] *= mask[k]; }
    }
    fft(re, im, true); for (let i = 0; i < N; i++) { out[s + i] += re[i] * win[i]; sum[s + i] += win[i] * win[i]; }
  }
  return out.map((v, i) => v / Math.max(0.2, sum[i]));
}

export function singer(file, { from = 0, to = 60, lo = 120, hi = 700, piano = false, clean = 'highpass=f=100' }) {
  const cut = ['-t', String(to)]; let raw = decode(file, clean, cut); const hard = through(raw, 'highpass=f=1200'); let pitch = pitchOf(through(raw, `highpass=f=${lo},lowpass=f=1500`), lo, hi);
  if (piano) { pitch = pathOf(raw, pitch, lo, hi); raw = withoutPiano(raw, pitch); }
  const low = through(raw, `highpass=f=${lo * 0.8},lowpass=f=2600`), marks = []; let t = from * SR;
  while (t < to * SR - 900) { // one mark for every period of the voice
    const m = pitch(t / SR); if (!m) { marks.push({ s: Math.round(t), p: 0 }); t += SR * 0.006; continue; } const p = SR / hz(m), last = marks[marks.length - 1]; let at = Math.round(t);
    if (last?.p) { let bv = -9; const w = Math.round(p * 0.6); for (let d = -Math.round(p * 0.18); d <= p * 0.18; d++) { const q = Math.round(last.s + p + d); let c = 0, a = 1e-9, b = 1e-9; for (let i = -w; i <= w; i++) { const u = low[last.s + i] || 0, v = low[q + i] || 0; c += u * v; a += u * u; b += v * v; } const v = c / Math.sqrt(a * b) - Math.abs(d) / p * 0.12; if (v > bv) { bv = v; at = q; } } } else { let bv = -1; for (let q = at; q < at + p; q++) if (low[q] > bv) { bv = low[q]; at = q; } }
    marks.push({ s: at, p }); t = at + p;
  }
  let k = 0; const near = (s) => { while (k > 0 && marks[k].s > s) k--; while (k + 1 < marks.length && Math.abs(marks[k + 1].s - s) <= Math.abs(marks[k].s - s)) k++; return marks[k]; };
  return { raw, hard, pitch, near };
}

/**
 * Sing one line into `mix`; beat 0 of the line is at `t0` seconds. `line`: { syl: [{ at: [c, v, ve, e], on?: [a, b], beat, long, note }], words: [[word, syllables]] };
 * `on` takes the consonant from another place of the recording; `hit`: [a, b, loudness] is the short click of a g, k, d or p, copied as
 * it is (taking the piano out wipes such clicks away) so that it ends where the vowel begins. Returns [word, from, to] in seconds.
 */
export function sing(voice, mix, line, t0, { beat, key, bright = 1, loud = 0.105 }) {
  const { raw, pitch, near } = voice, S = line.syl.map((q) => { const [c, v, ve, e] = q.at, [ca, cb] = q.on ?? [c, v], on = t0 + q.beat * beat; return { ca, cb, v, ve, e, on, from: on - (cb - ca), note: key + q.note, long: q.long }; }), last = S.length - 1;
  S.forEach((q, i) => { const own = q.on + q.long * beat, next = S[i + 1]; q.off = next ? Math.min(next.from, Math.max(own, next.from - 0.03)) : own; q.tail = Math.min(q.e - q.ve, (q.off - q.on) * 0.55); });
  for (const q of S) { const all = []; for (let t = q.v + (q.ve - q.v) * 0.3; t < q.v + (q.ve - q.v) * 0.95; t += 0.005) { const m = pitch(t); if (m) all.push(m); } all.sort((a, b) => a - b); q.mid = all[all.length >> 1] || 0; }
  const from = S[0].from, to = S[last].off, at = (t) => { let k = 0; while (k < last && t >= S[k + 1].from) k++; return k; };
  const place = (t) => {
    const k = at(t), q = S[k]; if (t < q.on) return [q.ca + (t - q.from), k]; const end = q.off - q.tail; if (t >= end) return [q.ve + (t - end), k];
    const long = end - q.on, len = q.ve - q.v, head = Math.min(0.07, len * 0.3), foot = Math.min(0.06, len * 0.25), x = t - q.on; if (x < head) return [q.v + x, k]; if (x > long - foot) return [q.ve - (long - x), k];
    // the middle of the vowel is drawn out: slowly forward, and when it must be much longer, forward and back, so that no wave stands still
    const room = len - head - foot, need = Math.max(0.01, long - head - foot), pace = room / need; if (pace > 0.4) return [q.v + head + (x - head) * pace, k];
    const laps = Math.max(1, 2 * Math.round((0.55 / pace - 1) / 2) + 1), u = (x - head) / need * laps, lap = Math.floor(u), f = u - lap; return [q.v + head + room * (lap % 2 ? 1 - f : f), k];
  };
  const target = (t, k, src) => {
    const q = S[k], b = S[k - 1], glide = b ? smooth((t - q.on + 0.045) / 0.08) : 1, want = b ? b.note + (q.note - b.note) * glide : q.note, own = pitch(src), d = own && q.mid ? clamp(own - q.mid, -1, 0.7) : 0, held = q.off - q.on > 0.62 ? smooth((t - q.on - 0.3) / 0.45) * 0.17 * Math.sin((t - q.on) * 2 * Math.PI * 5.3) : 0;
    return want + d * 0.24 + held;
  };
  const buf = new Float32Array(Math.ceil((to - from + 0.4) * SR)), sum = new Float32Array(buf.length); let t = from;
  while (t < to) {
    const [src, k] = place(t), m = near(src * SR), sound = m.p > 0, per = sound ? SR / hz(target(t, k, src)) : SR * 0.006, half = Math.round(sound ? m.p : SR * 0.006), c = Math.round((t - from) * SR), tone = sound ? bright : 1;
    for (let i = -half; i <= half; i++) { const o = c + i; if (o < 0 || o >= buf.length) continue; const w = 0.5 + 0.5 * Math.cos(Math.PI * i / half), z = m.s + i * tone, a = Math.floor(z), f = z - a; buf[o] += ((raw[a] || 0) * (1 - f) + (raw[a + 1] || 0) * f) * w * (sound ? 1 : 0.72); sum[o] += w; } t += per / SR;
  }
  const base = Math.round(from * SR), N = buf.length; // every syllable about equally loud, soft ends
  const lev = S.map((q) => { let e = 0, n = 0; for (let i = Math.round((q.on - from) * SR); i < (q.off - q.tail - from) * SR && i < N; i++) { const v = buf[i] / Math.max(0.6, sum[i]); e += v * v; n++; } return Math.sqrt(e / Math.max(1, n)); }), want = S.map((q, i) => clamp(loud * (Math.abs(line.syl[i].beat % 2) < 0.01 ? 1 : 0.93) / (lev[i] || 1), 0.4, 4));
  for (let i = 0; i < N; i++) { const s = from + i / SR, k = at(s), g0 = want[k - 1] ?? want[k], g = g0 + (want[k] - g0) * smooth((s - S[k].from) / 0.05); mix[base + i] += buf[i] / Math.max(0.6, sum[i]) * g * smooth((s - from) / 0.012) * (1 - smooth((s - (to - 0.09)) / 0.09)); }
  line.syl.forEach((q, i) => { if (!q.hit) return; const [a, b, g] = q.hit, n = Math.round((b - a) * SR), i0 = Math.round(a * SR), o = Math.round((S[i].on - (b - a)) * SR); let top = 0; for (let j = 0; j < n; j++) top = Math.max(top, Math.abs(voice.hard[i0 + j])); for (let j = 0; j < n; j++) if (o + j >= 0) mix[o + j] += voice.hard[i0 + j] / top * loud * g * Math.min(1, j / 40, (n - j) / 260); });
  let k = 0; return line.words.map(([w, n]) => { const a = S[k], b = S[k + n - 1]; k += n; return [w, +Math.max(0, a.from).toFixed(2), +b.off.toFixed(2)]; });
}

/**
 * Sing a whole line as the singer sang it: nothing is cut out, only the time between the syllables is stretched so that every
 * vowel begins on its beat, and every note is set right. Clearer than `sing` when the recording has the very words of the line.
 * `line`: { from, to, syl: [{ at: [c, v], beat, note }], end: the beat on which the last sound ends, hits, words }; `hits`: [a, b, loudness] of
 * the short clicks of k, g, d, t in the recording: they are copied from it as they are, because taking a piano out wipes them away.
 */
export function follow(voice, mix, line, t0, { beat, key, bright = 1, loud = 0.105, even = 0.6 }) {
  const { raw, pitch, near } = voice, Q = line.syl.map((q) => ({ c: q.at[0], v: q.at[1], on: t0 + q.beat * beat, note: key + q.note })), last = Q.length - 1, pins = [];
  Q.forEach((q, i) => { const room = i ? (q.on - Q[i - 1].on) * 0.5 : 1; pins.push([q.on - Math.min(q.v - q.c, room), q.c], [q.on, q.v]); }); if (line.from < Q[0].c) pins.unshift([pins[0][0] - (Q[0].c - line.from), line.from]);
  const end = t0 + line.end * beat; pins.push([end, line.to]); const from = pins[0][0], N = Math.ceil((end - from + 0.1) * SR), buf = new Float32Array(N), sum = new Float32Array(N);
  Q.forEach((q, i) => { const all = [], stop = Q[i + 1]?.c ?? line.to; for (let t = q.v + 0.02; t < q.v + (stop - q.v) * 0.75; t += 0.005) { const m = pitch(t); if (m) all.push(m); } all.sort((a, b) => a - b); q.mid = all[all.length >> 1] || 0; q.off = i < last ? Q[i + 1].on - (Q[i + 1].v - Q[i + 1].c) : end; });
  const place = (t) => { let j = 0; while (j < pins.length - 2 && t >= pins[j + 1][0]) j++; const [a, x] = pins[j], [b, y] = pins[j + 1]; return x + (y - x) * clamp((t - a) / Math.max(1e-4, b - a), 0, 1); }, which = (t) => { let k = 0; while (k < last && t >= Q[k + 1].on - 0.045) k++; return k; };
  let t = from; while (t < end) {
    const src = place(t), k = which(t), q = Q[k], b = Q[k - 1], m = near(src * SR), sound = m.p > 0, own = pitch(src), glide = b ? smooth((t - q.on + 0.045) / 0.08) : 1, held = q.off - q.on > 0.7 ? smooth((t - q.on - 0.35) / 0.45) * 0.15 * Math.sin((t - q.on) * 2 * Math.PI * 5.3) : 0;
    const note = (b ? b.note + (q.note - b.note) * glide : q.note) + (own && q.mid ? clamp(own - q.mid, -0.8, 0.6) * 0.3 : 0) + held, per = sound ? SR / hz(note) : SR * 0.006, half = Math.round(sound ? m.p : SR * 0.006), c = Math.round((t - from) * SR), tone = sound ? bright : 1, z0 = sound ? m.s : Math.round(src * SR);
    for (let i = -half; i <= half; i++) { const o = c + i; if (o < 0 || o >= N) continue; const w = 0.5 + 0.5 * Math.cos(Math.PI * i / half), z = z0 + i * tone, a = Math.floor(z), f = z - a; buf[o] += ((raw[a] || 0) * (1 - f) + (raw[a + 1] || 0) * f) * w; sum[o] += w; } t += per / SR;
  }
  const lev = Q.map((q) => { let e = 0, n = 0; for (let i = Math.round((q.on - from) * SR); i < (q.on + (q.off - q.on) * 0.7 - from) * SR && i < N; i++) { const v = buf[i] / Math.max(0.6, sum[i]); e += v * v; n++; } return Math.sqrt(e / Math.max(1, n)) || 1; }), all = Math.sqrt(lev.reduce((a, v) => a + v * v, 0) / lev.length), want = lev.map((v) => loud / all * clamp((all / v) ** even, 0.5, 2.2)); // the soft syllables come up a little
  const base = Math.round(from * SR); for (let i = 0; i < N; i++) { const s = from + i / SR, k = which(s), g0 = want[k - 1] ?? want[k], g = g0 + (want[k] - g0) * smooth((s - Q[k].on + 0.045) / 0.05); if (base + i >= 0) mix[base + i] += buf[i] / Math.max(0.6, sum[i]) * g * smooth((s - from) / 0.012) * (1 - smooth((s - (end - 0.12)) / 0.12)); }
  const when = (x) => { let j = 0; while (j < pins.length - 2 && x >= pins[j + 1][1]) j++; const [a, u] = pins[j], [b, v] = pins[j + 1]; return a + (b - a) * clamp((x - u) / Math.max(1e-4, v - u), 0, 1); };
  for (const [a, b, g] of line.hits ?? []) { const n = Math.round((b - a) * SR), i0 = Math.round(a * SR), o = Math.round(when(a) * SR); let top = 1e-6; for (let j = 0; j < n; j++) top = Math.max(top, Math.abs(voice.hard[i0 + j])); for (let j = 0; j < n; j++) if (o + j >= 0) mix[o + j] += voice.hard[i0 + j] / top * loud * g * Math.min(1, j / 40, (n - j) / 260); }
  let k = 0; return line.words.map(([w, n]) => { const a = Q[k], b = Q[k + n - 1]; k += n; return [w, +Math.max(0, a.on - (a.v - a.c)).toFixed(2), +b.off.toFixed(2)]; });
}

/**
 * A recording kept whole, singer and piano together: only its time is changed, never its pitch. `pins`: [new second, second of the recording]
 * in turn; whole short waves are moved so that every pin comes at its new second. For a singer whose piano is too loud to be taken out.
 */
export function stretch(x, mix, pins, { fadeIn = 0.02, fadeOut = 0.12 } = {}) {
  const W = Math.round(0.046 * SR), H = W >> 1, R = Math.round(0.012 * SR), win = Float64Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W)), from = pins[0][0], to = pins[pins.length - 1][0]; let last = null, j = 0;
  for (let t = Math.round(from * SR); t < to * SR + H; t += H) {
    while (j < pins.length - 2 && t / SR >= pins[j + 1][0]) j++; const [a, p] = pins[j], [b, q] = pins[j + 1], want = Math.round((p + (q - p) * (t / SR - a) / (b - a)) * SR) - H; let at = want;
    if (last != null) { let best = -9; const next = last + H; for (let d = -R; d <= R; d += 2) { let c = 0, u = 1e-9; for (let i = 0; i < W; i += 6) { const g = x[want + d + i] || 0; c += g * (x[next + i] || 0); u += g * g; } const v = c / Math.sqrt(u); if (v > best) { best = v; at = want + d; } } }
    for (let i = 0; i < W; i++) { const o = t - H + i, z = o / SR; if (o >= 0 && o < mix.length) mix[o] += (x[at + i] || 0) * win[i] * clamp((z - from) / fadeIn, 0, 1) * clamp((to - z) / fadeOut, 0, 1); } last = at;
  }
}

/** The players: files named <who>_<note><octave>.wav in a folder. Returns play(mix, who, note, at, length, loudness, attack, release). */
export function band(folder) {
  const all = {}, N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  for (const f of fs.readdirSync(folder)) { const m = f.match(/^([a-z]+)_([A-G]#?)(\d)\.wav$/); if (m) (all[m[1]] ??= []).push({ file: path.join(folder, f), n: 12 * (+m[3] + 1) + N[m[2]], up: null }); }
  const power = (x, i0, note) => { const w = 2 * Math.PI * hz(note) / SR; let a = 0, b = 0; for (let i = i0; i < Math.min(x.length, i0 + SR * 0.9); i += 2) { a += x[i] * Math.cos(w * (i - i0)); b += x[i] * Math.sin(w * (i - i0)); } return Math.hypot(a, b); };
  const load = (s) => {
    if (s.x) return s; const x = decode(s.file); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i0 = 0; while (i0 < x.length && Math.abs(x[i0]) < top * 0.04) i0++; let bv = 0; s.true = s.n; for (let c = -90; c <= 90; c += 3) { const v = power(x, i0, s.n + c / 100); if (v > bv) { bv = v; s.true = s.n + c / 100; } }
    let e = 0; const n = Math.min(SR * 0.5 | 0, x.length - i0); for (let i = i0; i < i0 + n; i++) e += x[i] ** 2; s.x = x; s.i0 = Math.max(0, i0 - 60); s.rms = Math.sqrt(e / n) || 1; return s;
  };
  // Some makers write the octave one lower than it sounds: heard once for each player, in a middle note of theirs.
  for (const list of Object.values(all)) { const mid = [...list].sort((a, b) => a.n - b.n)[list.length >> 1], x = decode(mid.file); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let i0 = 0; while (Math.abs(x[i0]) < top * 0.1) i0++; const odd = (n) => [1, 3].reduce((z, h) => z + power(x, i0, n + 12 * Math.log2(h)), 0); if (odd(mid.n) < odd(mid.n + 12) * 0.14) list.forEach((s) => { s.n += 12; }); }
  return (mix, who, note, at, len, gain, attack = 0.003, release = 0.35) => {
    const s = load(all[who].reduce((b, q) => Math.abs(q.n - note) < Math.abs(b.n - note) ? q : b)), r = 2 ** ((note - s.true) / 12), o = Math.round(at * SR), n = Math.round((len + release) * SR), g = gain / s.rms;
    for (let i = 0; i < n; i++) { const z = s.i0 + i * r, a = Math.floor(z); if (a + 1 >= s.x.length || o + i >= mix.length) break; if (o + i < 0) continue; const f = z - a, t = i / SR; mix[o + i] += (s.x[a] * (1 - f) + s.x[a + 1] * f) * g * smooth(t / attack) * (1 - smooth((t - len) / release)); }
  };
}

const ROOM = (() => { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1, n = Math.round(SR * 1.4), h = new Float32Array(n); let lp = 0; for (let i = Math.round(SR * 0.016); i < n; i++) { const t = i / SR; lp += (rnd() - lp) * (0.42 * Math.exp(-t * 1.6) + 0.05); h[i] = lp * Math.exp(-t * 4.6) * smooth((t - 0.016) / 0.03); } let e = 0; for (const v of h) e += v * v; e = Math.sqrt(e); return h.map((v) => v / e); })();
/** The same sound heard in a small warm room. */
export const echo = (x) => { let n = 1; while (n < x.length + ROOM.length) n <<= 1; const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n); a.set(x); c.set(ROOM); fft(a, b); fft(c, d); for (let i = 0; i < n; i++) { const r = a[i] * c[i] - b[i] * d[i]; b[i] = a[i] * d[i] + b[i] * c[i]; a[i] = r; } fft(a, b, true); return a; };
