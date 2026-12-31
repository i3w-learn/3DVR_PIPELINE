#!/usr/bin/env node
/**
 * The two grounds of the haveli's courtyard in "Patterns" (app/src/builders/rangoli*.js), worked out from numbers alone.
 *
 *   node tools/build/rangoli-pictures.js [stone] [lime]
 *     writes app/assets/textures/rangoli_<name>.webp and rangoli_<name>_n.webp (which way each spot looks)
 *
 * stone: sandstone as the mason leaves it: fine grain, soft layers, a few small pits, the marks of the chisel. 1.1 m wide.
 * lime:  a wall washed with lime by hand many times: wide soft strokes, small lumps. 2.4 m wide.
 * Both are nearly white: what a thing is painted with (the colour of its corners) is multiplied by them. Both repeat.
 */
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, s) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Soft noise that repeats after `p` steps across and `q` up. */
const noise = (x, y, s, p, q = p) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), w = (n, m) => ((n % m) + m) % m; return mix(mix(hash(w(i, p), w(j, q), s), hash(w(i + 1, p), w(j, q), s), a), mix(hash(w(i, p), w(j + 1, q), s), hash(w(i + 1, p), w(j + 1, q), s), a), b); };
const cloud = (u, v, p, s, n = 4, q = p) => { let k = 0, a = 0.5, f = 1; for (let i = 0; i < n; i += 1) { k += a * noise(u * p * f, v * q * f, s + i * 7, p * f, q * f); a *= 0.5; f *= 2; } return k / (1 - 0.5 ** n); };
/** Small round pits, a few in each square of the net. */
const pits = (u, v, p, s, many) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let d = 9; for (let a = -1; a < 2; a += 1) for (let b = -1; b < 2; b += 1) { const m = (((i + a) % p) + p) % p, n = (((j + b) % p) + p) % p; if (hash(m, n, s + 3) > many) continue; const r = 0.06 + 0.2 * hash(m, n, s + 4) ** 2; d = Math.min(d, Math.hypot(x - i - a - hash(m, n, s), (y - j - b - hash(m, n, s + 1)) * 1.6) / r); } return 1 - smooth((d - 0.4) / 0.7); };

async function write(name, N, fn, strong) {
  const h = new Float32Array(N * N), c = new Float32Array(N * N * 3); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const o = fn((i + 0.5) / N, (j + 0.5) / N); h[j * N + i] = o.h; c.set(o.c, (j * N + i) * 3); }
  const w = (q) => ((q % N) + N) % N, a = Buffer.alloc(N * N * 3), b = Buffer.alloc(N * N * 3);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const at = j * N + i, x = (h[j * N + w(i - 1)] - h[j * N + w(i + 1)]) * strong, y = (h[w(j + 1) * N + i] - h[w(j - 1) * N + i]) * strong, l = 1 / Math.hypot(1, x, y);
    for (let k = 0; k < 3; k += 1) a[at * 3 + k] = Math.round(clamp01(c[at * 3 + k]) * 255); b[at * 3] = Math.round((x * l * 0.5 + 0.5) * 255); b[at * 3 + 1] = Math.round((y * l * 0.5 + 0.5) * 255); b[at * 3 + 2] = Math.round((l * 0.5 + 0.5) * 255);
  }
  const raw = { raw: { width: N, height: N, channels: 3 } }; await sharp(a, raw).webp({ quality: 86 }).toFile(path.join(TEXTURES_DIR, `rangoli_${name}.webp`)); await sharp(b, raw).webp({ quality: 88, smartSubsample: true }).toFile(path.join(TEXTURES_DIR, `rangoli_${name}_n.webp`)); console.log(`rangoli_${name}.webp, rangoli_${name}_n.webp`);
}
const stone = () => write('stone', 1024, (u, v) => {
  const bend = 0.09 * cloud(u, v, 3, 5, 3), wide = cloud(u, v, 5, 11, 5) - 0.5, layer = cloud(u, v + bend, 4, 23, 4, 14) - 0.5, grain = noise(u * 256, v * 256, 31, 256) - 0.5, fine = cloud(u, v, 64, 41, 3) - 0.5, pit = pits(u, v, 26, 61, 0.1);
  // The chisel went over it in short slanting rows; most of it is rubbed away again.
  const rub = smooth((cloud(u, v, 5, 71, 3) - 0.48) * 6), rows = Math.sin((u * 2 + v) * Math.PI * 2 * 34 + 5 * (cloud(u, v, 8, 81, 2) - 0.5)), chisel = 0.07 * rub * rows;
  const t = 0.925 + 0.2 * wide + 0.08 * layer + 0.075 * grain + 0.11 * fine - 0.09 * pit + 0.25 * chisel, warm = 0.05 * layer + 0.1 * wide;
  return { h: 0.5 * wide + 0.2 * layer + 0.26 * grain + 0.5 * fine - 0.9 * pit + 1.3 * chisel, c: [t + warm * 0.4, t - warm * 0.1, t - warm * 1.1] };
}, 1.6);
const lime = () => write('lime', 1024, (u, v) => {
  const wide = cloud(u, v, 3, 3, 4) - 0.5, up = cloud(u, v, 22, 13, 4, 5) - 0.5, over = cloud(u, v, 5, 23, 4, 24) - 0.5, which = smooth((cloud(u, v, 5, 33, 2) - 0.5) * 7 + 0.5), stroke = mix(up, over, which), fine = cloud(u, v, 90, 43, 3) - 0.5, lump = smooth((cloud(u, v, 34, 53, 2) - 0.66) * 7);
  const t = 0.945 + 0.1 * wide + 0.09 * stroke + 0.045 * fine + 0.02 * lump; return { h: 0.5 * stroke + 0.22 * fine + 0.12 * lump + 0.3 * wide, c: [t, t - 0.012 * wide, t - 0.05 * wide - 0.02 * stroke] };
}, 1.5);
const want = process.argv.slice(2), ALL = { stone, lime }; for (const n of want.length ? want : Object.keys(ALL)) await ALL[n]();
