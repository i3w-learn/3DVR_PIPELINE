#!/usr/bin/env node
/**
 * The clouds over the lake of "Day and night" (app/src/builders/jheel*.js): six heaps of vapour and two long thin veils.
 *
 *   node tools/build/jheel-clouds.js [picture.png]     writes app/assets/textures/jheel_clouds.webp, jheel_cloudlight.webp
 *
 * Each is a volume of small drops (a flat foot, rising heaps, torn by noise). Sunlight is sent through it from six sides,
 * right, left, above, below, from us and from behind, and what comes to the eye is kept for each side by itself. So the
 * lesson can light the same cloud from anywhere: white at noon, with a gold edge when the sun stands behind it, rose from
 * below when it is down. jheel_clouds.webp: right, left, above; alpha how thick. jheel_cloudlight.webp: below, from us, from behind.
 */
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', W = 512, H = 256, COLS = 2, ROWS = 4, NX = 256, NY = 128, NZ = 96;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, z, s) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483629) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 2246822519); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), q = (a, b, c) => hash(i + a, j + b, k + c, s); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w); };
/** Round billows: how far from the nearest of many scattered points. */
const cells = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let d = 9; for (let c = -1; c <= 1; c += 1) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const X = i + a + hash(i + a, j + b, k + c, s) - x, Y = j + b + hash(i + a, j + b, k + c, s + 7) - y, Z = k + c + hash(i + a, j + b, k + c, s + 13) - z, q = X * X + Y * Y + Z * Z; if (q < d) d = q; } return 1 - Math.min(1, Math.sqrt(d)); };

function heap(seed, veil) {
  const R = seeded(seed), D = new Float32Array(NX * NY * NZ), balls = []; if (!veil) { const towers = 3 + Math.floor(R() * 3); for (let t = 0; t < towers; t += 1) { const cx = mix(0.22, 0.78, (t + 0.5 * R() + 0.25) / towers), tall = mix(0.3, 0.72, R()) * (1 - Math.abs(cx - 0.5) * 0.9); for (let i = 0; i < 9; i += 1) { const k = i / 8, r = mix(0.12, 0.05, k) * mix(0.75, 1.25, R()); balls.push([cx + (R() - 0.5) * 0.17 * (1 - k * 0.5), 0.12 + tall * k, 0.5 + (R() - 0.5) * 0.36, r]); } } for (let i = 0; i < 12; i += 1) balls.push([mix(0.13, 0.87, R()), 0.12 + 0.06 * R(), 0.5 + (R() - 0.5) * 0.4, mix(0.04, 0.1, R())]); }
  // One wide, half as high; z in the same measure as the height.
  for (let z = 0; z < NZ; z += 1) for (let y = 0; y < NY; y += 1) for (let x = 0; x < NX; x += 1) {
    const u = (x + 0.5) / NX, v = ((y + 0.5) / NY) * 0.5, w = 0.5 + ((z + 0.5) / NZ - 0.5) * 0.42; let d;
    if (veil) { const lines = noise(u * 5 + 2 * noise(u * 2, v * 9, w * 3, seed), v * 26, w * 3, seed + 1) * 0.6 + noise(u * 13, v * 60, w * 5, seed + 2) * 0.4, k = smooth((0.5 - Math.abs(u - 0.5)) / 0.36) * smooth((0.115 - Math.abs(v - 0.24 - 0.06 * Math.sin(u * 5 + seed))) / 0.1); d = (lines - 0.46) * k * 0.55; }
    else { let m = -9; for (const [a, b, c, r] of balls) { const q = Math.hypot(u - a, v - b * 0.5 - 0.02, (w - c) * 0.9); m = Math.max(m, (r - q) / 0.055); } if (m < -1.4) continue; const billow = cells(u * 13, v * 13, w * 13, seed) * 0.62 + cells(u * 29, v * 29, w * 29, seed + 3) * 0.3 + cells(u * 61, v * 61, w * 61, seed + 5) * 0.14, foot = smooth((v - 0.052 - 0.012 * noise(u * 9, w * 9, 1, seed)) / 0.03); d = (m + 1.9 * (billow - 0.52)) * foot * 0.6; }
    if (d > 0) D[(z * NY + y) * NX + x] = Math.min(1, d);
  }
  // Light from each of six sides: how much is left of it at each spot. A part of it goes on round corners, as it does in a real cloud.
  const thick = veil ? 9 : 34, at = (x, y, z) => (z * NY + y) * NX + x, sides = []; const run = (axis, back) => { const T = new Float32Array(D.length), n = [NX, NY, NZ][axis], len = [1, 0.5, 0.42][axis] / n, o = [[1, 2], [0, 2], [0, 1]][axis], N = [NX, NY, NZ]; for (let b = 0; b < N[o[1]]; b += 1) for (let a = 0; a < N[o[0]]; a += 1) { let sum = 0; for (let i = 0; i < n; i += 1) { const p = [0, 0, 0]; p[axis] = back ? n - 1 - i : i; p[o[0]] = a; p[o[1]] = b; const q = at(...p); sum += D[q] * len * thick * 0.5; T[q] = 0.5 * Math.exp(-sum) + 0.34 * Math.exp(-sum * 0.3) + 0.16 * Math.exp(-sum * 0.08); sum += D[q] * len * thick * 0.5; } } return T; };
  sides.push(run(0, true), run(0, false), run(1, true), run(1, false), run(2, true), run(2, false));
  const maps = Array.from({ length: 7 }, () => new Float32Array(W * H)); for (let Y = 0; Y < H; Y += 1) for (let X = 0; X < W; X += 1) { const fx = ((X + 0.5) / W) * NX - 0.5, fy = (1 - (Y + 0.5) / H) * NY - 0.5, x = Math.max(0, Math.min(NX - 2, Math.floor(fx))), y = Math.max(0, Math.min(NY - 2, Math.floor(fy))), u = clamp01(fx - x), v = clamp01(fy - y), w = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v]; let T = 1; const L = [0, 0, 0, 0, 0, 0]; for (let z = NZ - 1; z >= 0 && T > 0.004; z -= 1) { const q = [at(x, y, z), at(x + 1, y, z), at(x, y + 1, z), at(x + 1, y + 1, z)], d = q.reduce((s, p, i) => s + D[p] * w[i], 0); if (d <= 0) continue; const e = 1 - Math.exp(-d * (0.42 / NZ) * thick * 2.6); for (let s = 0; s < 6; s += 1) L[s] += T * e * q.reduce((m, p, i) => m + sides[s][p] * w[i], 0); T *= 1 - e; } const a = 1 - T, o = Y * W + X; maps[6][o] = a; for (let s = 0; s < 6; s += 1) maps[s][o] = a > 0.002 ? L[s] / a : 0; }
  // Colour runs on where there is no cloud.
  for (let r = 0; r < 10; r += 1) for (let i = 0; i < 6; i += 1) { const m = maps[i], was = m.slice(); for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) { const o = y * W + x; if (was[o] > 0) continue; let s = 0, n = 0; for (const q of [o - 1, o + 1, o - W, o + W]) if (was[q] > 0) { s += was[q]; n += 1; } if (n) m[o] = s / n; } }
  return maps;
}
const list = [[3, 0], [8, 0], [15, 0], [21, 0], [34, 0], [47, 0], [5, 1], [9, 1]], A = Buffer.alloc(W * COLS * H * ROWS * 4), B = Buffer.alloc(W * COLS * H * ROWS * 3), byte = (v) => Math.round(clamp01(v) * 255);
list.forEach(([seed, veil], n) => { const m = heap(seed, veil), cx = (n % COLS) * W, cy = Math.floor(n / COLS) * H; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const o = y * W + x, q = (cy + y) * W * COLS + cx + x, edge = smooth(Math.min(x, W - 1 - x) / 10) * smooth(Math.min(y, H - 1 - y) / 8); for (let c = 0; c < 3; c += 1) { A[q * 4 + c] = byte(m[c][o]); B[q * 3 + c] = byte(m[3 + c][o]); } A[q * 4 + 3] = byte(m[6][o] * edge); } });
await sharp(A, { raw: { width: W * COLS, height: H * ROWS, channels: 4 } }).webp({ quality: 90, alphaQuality: 96, effort: 6, exact: true, smartSubsample: true }).toFile(`${OUT}jheel_clouds.webp`); await sharp(B, { raw: { width: W * COLS, height: H * ROWS, channels: 3 } }).webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(`${OUT}jheel_cloudlight.webp`);
for (const f of ['jheel_clouds.webp', 'jheel_cloudlight.webp']) console.log(f, (await fs.stat(OUT + f)).size);
if (process.argv[2]) { const w = W * COLS, h = H * ROWS, looks = [[[0, 0, 0.7, 0, 0.3, 0], [3, 2.9, 2.7], [0.5, 0.62, 0.8], [0.2, 0.42, 0.75]], [[0, 0.35, 0.1, 0, 0, 0.55], [3.6, 2.2, 1.1], [0.4, 0.42, 0.55], [0.75, 0.6, 0.5]], [[0.35, 0, 0, 0.45, 0, 0.2], [3, 1.2, 0.6], [0.32, 0.28, 0.42], [0.5, 0.35, 0.42]]], out = Buffer.alloc(w * looks.length * h * 3); looks.forEach(([k, sun, air, back], n) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const q = y * w + x, m = [A[q * 4], A[q * 4 + 1], A[q * 4 + 2], B[q * 3], B[q * 3 + 1], B[q * 3 + 2]], a = A[q * 4 + 3] / 255, l = m.reduce((s, v, i) => s + (v / 255) * k[i], 0), amb = (m[2] + m[4] * 0.6 + m[3] * 0.4) / 510; for (let c = 0; c < 3; c += 1) { const v = mix(back[c], sun[c] * l * 0.62 + air[c] * (0.35 + 0.8 * amb), a); out[(y * w * looks.length + n * w + x) * 3 + c] = byte((v / (1 + v * 0.35)) ** (1 / 2.2)); } } }); await sharp(out, { raw: { width: w * looks.length, height: h, channels: 3 } }).resize(2000).png().toFile(process.argv[2]); }
