#!/usr/bin/env node
/**
 * The clouds of "First, second, third: the race" (app/src/builders/hod-aasman.js): four fair heaps with soft edges, lit once and for all by the low gold sun of
 * the lesson, which stands to the left and a little behind the child.
 *
 *   node tools/build/hod-badal.js [picture.png]     writes app/assets/textures/hod_badal.webp (2048 x 256: four clouds; alpha: how thick)
 *
 * Each cloud is a volume of small drops. Sunlight is sent through it from six sides; what comes to the eye is added up with the lesson's own sun and sky.
 */
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', AW = 2048, AH = 256;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, z, s) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483629) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 2246822519); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), q = (a, b, c) => hash(i + a, j + b, k + c, s); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w); };
/** Round billows: how near the nearest of many scattered points is. */
const cells = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let d = 9; for (let c = -1; c <= 1; c += 1) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const X = i + a + hash(i + a, j + b, k + c, s) - x, Y = j + b + hash(i + a, j + b, k + c, s + 7) - y, Z = k + c + hash(i + a, j + b, k + c, s + 13) - z, q = X * X + Y * Y + Z * Z; if (q < d) d = q; } return 1 - Math.min(1, Math.sqrt(d)); };
const T0 = Date.now(), say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6), ...a);

/** What a cloud is built of: round heads. Some low heaps on a wide foot. */
function heads(R) {
  const list = []; { const n = 3 + Math.floor(R() * 3); for (let t = 0; t < n; t += 1) { const cx = mix(0.22, 0.78, (t + 0.5 * R() + 0.25) / n), tall = mix(0.3, 0.72, R()) * (1 - Math.abs(cx - 0.5) * 0.9); for (let i = 0; i < 9; i += 1) { const k = i / 8, r = mix(0.12, 0.05, k) * mix(0.75, 1.25, R()); list.push([cx + (R() - 0.5) * 0.17 * (1 - k * 0.5), (0.12 + tall * k) * 0.5 + 0.02, (R() - 0.5) * 0.36 * 0.9, r]); } } for (let i = 0; i < 12; i += 1) list.push([mix(0.13, 0.87, R()), (0.12 + 0.06 * R()) * 0.5 + 0.02, (R() - 0.5) * 0.36, mix(0.04, 0.1, R())]); return list; }
}
/** One cloud: `W` x `H` points wide and high, out of a room of NX x NY x NZ cells; its width is 1. */
function cloud({ seed, W, H, NX, NY, NZ, deep, tower }) {
  const R = seeded(seed), tall = H / W, D = new Float32Array(NX * NY * NZ), list = heads(R), at = (x, y, z) => (z * NY + y) * NX + x, f = tower ? 0.62 : 1, sharp1 = tower ? 0.042 : 0.055;
  for (let z = 0; z < NZ; z += 1) for (let y = 0; y < NY; y += 1) for (let x = 0; x < NX; x += 1) {
    const u = (x + 0.5) / NX, v = ((y + 0.5) / NY) * tall, w = ((z + 0.5) / NZ - 0.5) * deep; let m = -9; for (const [a, b, c, r] of list) { const p = u - a, q = v - b, s = w - c, e = r + 0.07; if (p > e || p < -e || q > e || q < -e || s > e || s < -e) continue; const d = (r - Math.sqrt(p * p + q * q + s * s)) / sharp1; if (d > m) m = d; } if (m < -1.4) continue;
    const billow = cells(u * 13 * f, v * 13 * f, w * 13 * f, seed) * 0.62 + cells(u * 29 * f, v * 29 * f, w * 29 * f, seed + 3) * 0.3 + cells(u * 61 * f, v * 61 * f, w * 61 * f, seed + 5) * 0.14 + (tower ? 0.09 * (cells(u * 96, v * 96, w * 96, seed + 9) - 0.5) : 0), foot = smooth((v - 0.05 - 0.014 * noise(u * 9, w * 9, 1, seed)) / 0.03); const d = (m + 1.9 * (billow - 0.52)) * foot * 0.6; if (d > 0) D[at(x, y, z)] = Math.min(1, d);
  }
  say('drops', seed);
  // Light from each of six sides: how much is left of it at each spot. A part goes on round corners, as it does in a real cloud.
  const thick = tower ? 46 : 34, N = [NX, NY, NZ], size = [1, tall, deep], run = (axis, back) => { const T = new Float32Array(D.length), n = N[axis], len = size[axis] / n, o = [[1, 2], [0, 2], [0, 1]][axis], step = [1, NX, NX * NY], sa = step[o[0]], sb = step[o[1]], sn = step[axis]; for (let b = 0; b < N[o[1]]; b += 1) for (let a = 0; a < N[o[0]]; a += 1) { let sum = 0; for (let i = 0; i < n; i += 1) { const q = a * sa + b * sb + (back ? n - 1 - i : i) * sn; sum += D[q] * len * thick * 0.5; T[q] = 0.5 * Math.exp(-sum) + 0.34 * Math.exp(-sum * 0.3) + 0.16 * Math.exp(-sum * 0.08); sum += D[q] * len * thick * 0.5; } } return T; };
  const sides = [run(0, true), run(0, false), run(1, true), run(1, false), run(2, true), run(2, false)]; say('light', seed);
  const maps = Array.from({ length: 7 }, () => new Float32Array(W * H)); for (let Y = 0; Y < H; Y += 1) for (let X = 0; X < W; X += 1) { const fx = ((X + 0.5) / W) * NX - 0.5, fy = (1 - (Y + 0.5) / H) * NY - 0.5, x = Math.max(0, Math.min(NX - 2, Math.floor(fx))), y = Math.max(0, Math.min(NY - 2, Math.floor(fy))), u = clamp01(fx - x), v = clamp01(fy - y), w = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v]; let T = 1; const L = [0, 0, 0, 0, 0, 0]; for (let z = NZ - 1; z >= 0 && T > 0.004; z -= 1) { const q = at(x, y, z), d = D[q] * w[0] + D[q + 1] * w[1] + D[q + NX] * w[2] + D[q + NX + 1] * w[3]; if (d <= 0) continue; const e = 1 - Math.exp(-d * (deep / NZ) * thick * 2.6); for (let s = 0; s < 6; s += 1) { const S = sides[s]; L[s] += T * e * (S[q] * w[0] + S[q + 1] * w[1] + S[q + NX] * w[2] + S[q + NX + 1] * w[3]); } T *= 1 - e; } const a = 1 - T, o = Y * W + X; maps[6][o] = a; for (let s = 0; s < 6; s += 1) maps[s][o] = a > 0.002 ? L[s] / a : 0; }
  // Its colour runs on where there is no cloud.
  for (let r = 0; r < 10; r += 1) for (let i = 0; i < 6; i += 1) { const m = maps[i], was = m.slice(); for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) { const o = y * W + x; if (was[o] > 0) continue; let s = 0, n = 0; for (const q of [o - 1, o + 1, o - W, o + W]) if (was[q] > 0) { s += was[q]; n += 1; } if (n) m[o] = s / n; } }
  say('seen', seed); return { maps, W, H };
}


/** Sides: from the right, the left, above, below, from us, from behind. */
const SUN = [0.02, 0.62, 0.42, 0, 0.30, 0], GOLD = [1.06, 0.90, 0.68], SHADE = [0.33, 0.43, 0.60], byte = (v) => Math.round(clamp01(v) * 255), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055), D = Buffer.alloc(AW * AH * 4);
[21, 8, 15, 52].forEach((seed, n) => { const { maps: m, W, H } = cloud({ seed, W: 512, H: 256, NX: 256, NY: 128, NZ: 96, deep: 0.42 }); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const o = y * W + x, q = (y * AW + n * 512 + x) * 4, edge = smooth(Math.min(x, W - 1 - x) / 14) * smooth(Math.min(y, H - 1 - y) / 10), l = SUN.reduce((s, k, i) => s + k * m[i][o], 0), sky = 0.45 + 0.4 * m[2][o] + 0.25 * m[4][o]; for (let c = 0; c < 3; c += 1) D[q + c] = byte(srgb(GOLD[c] * l * 1.05 + SHADE[c] * sky * 0.62)); D[q + 3] = byte(m[6][o] * edge); } });
await sharp(D, { raw: { width: AW, height: AH, channels: 4 } }).webp({ quality: 86, alphaQuality: 92, effort: 6, exact: true, smartSubsample: true }).toFile(`${OUT}hod_badal.webp`); say('hod_badal.webp', (await fs.stat(`${OUT}hod_badal.webp`)).size);
if (process.argv[2]) await sharp(D, { raw: { width: AW, height: AH, channels: 4 } }).flatten({ background: '#4a83bd' }).png().toFile(process.argv[2]);
