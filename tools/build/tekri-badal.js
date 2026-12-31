#!/usr/bin/env node
/**
 * The clouds of "Things that fly": four fair-weather heaps, worked out as real bodies of mist (no picture of anybody).
 *
 *   node tools/build/tekri-badal.js     writes app/assets/textures/tekri_badal.webp
 *
 * Each is a heap of round puffs on a flat foot, frayed by noise; along every line of sight the mist is added up, and from every place in it a second line goes
 * to the sun. Red: how much sun it has, green: how much sky, alpha: how thick. The lesson gives it the colours of the hour (app/src/builders/tekri-aasman.js).
 */
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const W = 512, H = 320, mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => Math.max(0, Math.min(1, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = smooth(x - i), b = smooth(y - j), c = smooth(z - k), v = (p, q, r) => hash(i + p, j + q, k + r), f = (r) => mix(mix(v(0, 0, r), v(1, 0, r), a), mix(v(0, 1, r), v(1, 1, r), a), b); return mix(f(0), f(1), c); };
/** Round lumps: 1 in the middle of a cell's own point, 0 far from it. */
const lumps = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let d = 9; for (let a = -1; a < 2; a += 1) for (let b = -1; b < 2; b += 1) for (let c = -1; c < 2; c += 1) { const p = i + a, q = j + b, r = k + c, u = p + hash(p, q, r) - x, v = q + hash(p, q, r + 999) - y, w = r + hash(p + 999, q, r) - z; d = Math.min(d, u * u + v * v + w * w); } return 1 - Math.min(1, Math.sqrt(d)); };
/** One heap: its puffs [x, y, z, r] in a room 3.2 wide and 2 high; the foot at y = -0.55. */
function heap(own, wide, tall) {
  const out = [], towers = 3 + (own % 2); for (let q = 0; q < 46; q += 1) { const a = hash(q, own, 1) * 2 - 1, near = Math.max(...Array.from({ length: towers }, (_, k) => { const c = ((k + 0.5) / towers) * 1.5 - 0.75 + 0.3 * (hash(k, own, 60) - 0.5), high = mix(0.45, 1, hash(k, own, 61)); return high * Math.exp(-(((a - c) / 0.26) ** 2)); })), h = hash(q, own, 2) ** 0.8 * near, edge = 1 - a * a; const r = mix(0.13, 0.27, hash(q, own, 3)) * mix(0.55, 1, edge) * mix(1, 0.82, h); out.push([a * wide, -0.47 + r * 0.55 + h * tall, 0.5 * (hash(q, own, 4) - 0.5) * edge, r]); }
  for (let q = 0; q < 15; q += 1) { const a = ((q + 0.5) / 15) * 1.84 - 0.92, r = mix(0.15, 0.25, hash(q, own, 9)) * mix(0.6, 1, 1 - a * a); out.push([a * wide, -0.50 + r * 0.6, 0.35 * (hash(q, own, 10) - 0.5), r]); }
  return out;
}
const HEAPS = [heap(1, 1.15, 0.95), heap(2, 1.25, 0.60), heap(5, 0.85, 0.80), heap(4, 1.25, 0.36)], SUN = (() => { const v = [-0.62, 0.66, 0.46], l = Math.hypot(...v); return v.map((q) => q / l); })();
function mist(P, x, y, z) {
  let s = 0; for (const [a, b, c, r] of P) { const u = x - a, v = y - b, w = z - c, d = (u * u + v * v + w * w) / (r * r * 1.5); if (d < 1) s += (1 - d) ** 2; } if (s < 0.02) return 0; const foot = smooth((y + 0.60 + 0.05 * noise(x * 4, 1, z * 4)) / 0.10); if (!foot) return 0;
  const n = 0.55 * lumps(x * 4.2, y * 4.2, z * 4.2) + 0.28 * lumps(x * 9.1, y * 9.1, z * 9.1) + 0.17 * noise(x * 21, y * 21, z * 21); return clamp01((Math.min(1, s * 1.15) - 1.35 * (1 - n) + 0.40) * 1.5) * foot;
}
const out = Buffer.alloc(W * 2 * H * 2 * 4), t0 = Date.now();
HEAPS.forEach((P, own) => { const ox = (own % 2) * W, oy = Math.floor(own / 2) * H; for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
  const x = ((i + 0.5) / W - 0.5) * 3.2, y = (0.5 - (j + 0.5) / H) * 2.0; let through = 1, sun = 0, sky = 0; for (let z = 0.75; z > -0.75 && through > 0.02; z -= 0.038) { const d = mist(P, x, y, z); if (d < 0.01) continue; let deep = 0; for (let k = 1; k <= 5; k += 1) { const e = 0.045 * k * k ** 0.4; deep += mist(P, x + SUN[0] * e, y + SUN[1] * e, z + SUN[2] * e) * 0.045 * k ** 0.6; } const a = 1 - Math.exp(-d * 0.038 * 26), lit = 0.72 * Math.exp(-deep * 9) + 0.28 * Math.exp(-deep * 2.2); sun += through * a * lit; sky += through * a * smooth((y + 0.62) / 0.9); through *= 1 - a; }
  const a = 1 - through, edge = Math.min(1, i / 14, (W - 1 - i) / 14, j / 14, (H - 1 - j) / 14), o = ((oy + j) * W * 2 + ox + i) * 4; out[o] = 255 * clamp01(a > 0.004 ? sun / a : 1); out[o + 1] = 255 * clamp01(a > 0.004 ? sky / a : 0.6); out[o + 2] = 0; out[o + 3] = 255 * clamp01(a * edge * 1.03); } });
const file = path.join(TEXTURES_DIR, 'tekri_badal.webp'); const info = await sharp(out, { raw: { width: W * 2, height: H * 2, channels: 4 } }).webp({ quality: 88, alphaQuality: 90, exact: true }).toFile(file); console.log(`tekri_badal.webp ${(info.size / 1024).toFixed(0)} KB, ${Date.now() - t0} ms`);
if (process.argv[2]) { const see = Buffer.from(out); for (let i = 0; i < see.length; i += 4) { const a = out[i] / 255, b = out[i + 1] / 255; for (let c = 0; c < 3; c += 1) see[i + c] = Math.min(240, mix(mix([112, 128, 166][c], [160, 172, 200][c], b), [244, 228, 206][c], a)); } await sharp(see, { raw: { width: W * 2, height: H * 2, channels: 4 } }).flatten({ background: '#5b86c8' }).jpeg().toFile(process.argv[2]); }
