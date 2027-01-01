#!/usr/bin/env node
/**
 * The mountains round the flower valley of "गिनती 1 से 20" (app/src/builders/ghati-asman.js), worked out from numbers.
 *
 *   node tools/build/ghati-pahad.js        writes app/assets/textures/ghati_pahad.webp (4096 x 448)
 *
 * A land of 44 x 44 km is raised from noise: wooded foothills, deep valleys, and before us a chain of snow peaks. Then one looks round from
 * a hill in its middle: for every direction the land is walked from near to far, and what stands higher than all before it is drawn, lit by
 * the low sun, with the shadows the peaks throw, the blue of the air and the mist that lies in the valleys. It shows no real place.
 *
 * Across: the 140 degrees before us take three quarters of the width, the rest of the circle the remaining quarter (`across`; the same sum
 * stands in ghati-asman.js). Up: from 12 degrees under the horizon to 22 over it. Alpha: 0 is sky.
 * Licence: our own work, raw/textures/ghati.meta.json.
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT } from '../lib/paths.js';

const W = 4096, H = 448, LOW = -12, HIGH = 22, G = 2048, SPAN = 44, CELL = SPAN / G, D = Math.PI / 180;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const TABLE = new Float32Array(65536); { let s = 7919; for (let i = 0; i < 65536; i += 1) { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); TABLE[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296; } }
const at = (a, b) => TABLE[((a & 255) << 8) | (b & 255)];
/** Noise with its slopes: [value, d/dx, d/dy]. */
const N = [0, 0, 0]; const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10), du = 30 * f * f * (f * (f - 2) + 1), dv = 30 * g * g * (g * (g - 2) + 1), a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1), k = a - b - c + d; N[0] = a + (b - a) * u + (c - a) * v + k * u * v; N[1] = du * (b - a + k * v); N[2] = dv * (c - a + k * u); return N; };
/** Land as water leaves it: where it is steep already, small forms are weaker; ridges stay sharp. */
function land(x, y, octaves) { let s = 0, k = 1, dx = 0, dy = 0, X = x, Y = y; for (let i = 0; i < octaves; i += 1) { const [n, a, b] = noise(X, Y), r = 1 - Math.abs(2 * n - 1), soft = 0; void soft; dx += a * k; dy += b * k; s += (k * r * r) / (1 + 0.9 * (dx * dx + dy * dy)); k *= 0.47; const p = X * 1.62 - Y * 1.18, q = X * 1.18 + Y * 1.62; X = p + 11.3; Y = q + 5.7; } return s; }

console.time('land'); const T = new Float32Array(G * G); for (let j = 0; j < G; j += 1) for (let i = 0; i < G; i += 1) {
  const x = (i + 0.5) * CELL - SPAN / 2, z = (j + 0.5) * CELL - SPAN / 2, d = Math.hypot(x, z), az = Math.atan2(x, -z) / D, front = smooth((95 - Math.abs(az - 8)) / 60);
  const wx = x + 0.9 * (noise(x * 0.21 + 3, z * 0.21)[0] - 0.5) * 2, wz = z + 0.9 * (noise(x * 0.21, z * 0.21 + 9)[0] - 0.5) * 2;
  const hills = -0.95 + (0.30 + 0.95 * smooth((d - 1.5) / 8)) * land(wx * 0.30 + 40, wz * 0.30 + 17, 9), chain = smooth((d - 9) / 8) * (1 - 0.35 * smooth((d - 19) / 4)) * mix(0.16, 1, front), peaks = chain * (0.75 + 4.6 * land(wx * 0.135 + 5.2, wz * 0.135 + 8.1, 10) ** 1.25 * (0.62 + 0.75 * noise(x * 0.11 + 20, z * 0.11 + 4)[0]));
  T[j * G + i] = (hills + peaks) * smooth((d - 0.6) / 1.6) + -0.9 * (1 - smooth((d - 0.6) / 1.6)); } console.timeEnd('land');
const high = (x, z) => { const a = (x + SPAN / 2) / CELL - 0.5, b = (z + SPAN / 2) / CELL - 0.5, i = Math.max(0, Math.min(G - 2, Math.floor(a))), j = Math.max(0, Math.min(G - 2, Math.floor(b))), u = clamp01(a - i), v = clamp01(b - j), o = j * G + i; return mix(mix(T[o], T[o + 1], u), mix(T[o + G], T[o + G + 1], u), v); };

const SUN = (() => { const v = [-0.86, 0.34, -0.12], l = Math.hypot(...v); return v.map((q) => q / l); })();
const LIT = [1.30, 0.93, 0.66], SHADE = [0.36, 0.45, 0.66], SNOW = [0.98, 0.97, 0.98], ROCK = [0.27, 0.25, 0.28], WOOD = [0.085, 0.16, 0.085], MEADOW = [0.30, 0.36, 0.14];
/** From across the picture to the direction, in radians (0: straight on, more: to the right). */
const turn = (u) => (u < 0.125 ? -180 + (u / 0.125) * 110 : u > 0.875 ? 70 + ((u - 0.875) / 0.125) * 110 : -70 + ((u - 0.125) / 0.75) * 140) * D;
const SS = 3, HH = H * SS, out = Buffer.alloc(W * H * 4), up = (y) => Math.tan((LOW + ((HH - y) / HH) * (HIGH - LOW)) * D);
console.time('look'); for (let X = 0; X < W; X += 1) {
  const a = turn((X + 0.5) / W), sx = Math.sin(a), sz = -Math.cos(a), col = new Float32Array(HH * 4); let top = HH, d = 0.7; const glow = clamp01(0.5 - 0.62 * Math.sin(a) + 0.1);
  while (d < SPAN / 2 - 0.3 && top > 0) {
    const x = sx * d, z = sz * d, h = high(x, z), e = h / d; let y = HH - ((Math.atan(e) / D - LOW) / (HIGH - LOW)) * HH; y = Math.max(0, Math.floor(y));
    if (y < top) {
      const s = Math.max(CELL, d * 0.0016), nx = high(x - s, z) - high(x + s, z), nz = high(x, z - s) - high(x, z + s), l = Math.hypot(nx, 2 * s, nz), n = [nx / l, (2 * s) / l, nz / l]; let lit = clamp01(n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]), far = 0.06, open = 1; for (let q = 0; q < 26; q += 1) { const g = h + SUN[1] * far + 0.006 - high(x + SUN[0] * far, z + SUN[2] * far); open = Math.min(open, 0.5 + (g / far) * 9); if (open < 0) break; far *= 1.2; } lit *= smooth(open);
      const fine = noise(x * 9, z * 9)[0], fine2 = noise(x * 31, z * 31)[0], steep = 1 - n[1], snow = smooth((h - 1.25 + 0.5 * (fine - 0.5) + 0.25 * (fine2 - 0.5)) / 0.5) * smooth((0.66 - steep + 0.24 * (fine2 - 0.5) + 0.05 * (h - 2)) / 0.14), wood = smooth((1.05 - h + 0.5 * (fine - 0.5)) / 0.4) * smooth((0.75 - steep) / 0.2), grass = smooth((noise(x * 2.3 + 7, z * 2.3)[0] - 0.56) / 0.12) * smooth((0.30 - steep) / 0.12);
      const c = [0, 1, 2].map((q) => { let v = ROCK[q] * (0.8 + 0.5 * fine2); v = mix(v, mix(WOOD[q] * (0.65 + 0.8 * fine2), MEADOW[q], grass), wood); v = mix(v, SNOW[q], snow); return v * (LIT[q] * lit * 1.05 + SHADE[q] * (0.55 + 0.45 * n[1]) * (snow > 0.5 ? 0.92 : 0.8)); });
      // The air: blue with distance, warm to the side of the sun; mist in the valleys.
      const air = 1 - Math.exp(-d / 26), mist = 1 - Math.exp(-Math.max(0, d - 0.8) * 0.36 * Math.exp(-(h + 0.72) / 0.24)), AIR = [mix(0.52, 0.93, glow), mix(0.64, 0.79, glow), mix(0.86, 0.72, glow)], MIST = [mix(0.80, 1.0, glow), mix(0.84, 0.90, glow), mix(0.94, 0.82, glow)];
      const f = c.map((v, q) => mix(mix(v, AIR[q], air * 0.66), MIST[q], clamp01(mist))); for (let Y = y; Y < top; Y += 1) { col.set(f, Y * 4); col[Y * 4 + 3] = 1; } top = y;
    }
    d += Math.max(0.010, d * 0.0011);
  }
  for (let y = 0; y < H; y += 1) { const s = [0, 0, 0, 0]; for (let q = 0; q < SS; q += 1) for (let k = 0; k < 4; k += 1) s[k] += col[(y * SS + q) * 4 + k]; const w = s[3] || 1, o = (y * W + X) * 4; for (let k = 0; k < 3; k += 1) out[o + k] = 255 * clamp01(s[k] / w) ** (1 / 2.2); out[o + 3] = 255 * (s[3] / SS); }
} console.timeEnd('look');
// Under what is clear the colour of the ridge below goes on, so that its edge has no dark line.
for (let X = 0; X < W; X += 1) for (let y = H - 2; y >= 0; y -= 1) { const o = (y * W + X) * 4; if (out[o + 3] === 0) for (let k = 0; k < 3; k += 1) out[o + k] = out[o + W * 4 + k]; }
void up; const file = path.join(ROOT, 'app/assets/textures/ghati_pahad.webp'), info = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 86, alphaQuality: 90 }).toFile(file); console.log(`${path.relative(ROOT, file)}: ${W} x ${H}, ${Math.round(info.size / 1024)} KB`);
