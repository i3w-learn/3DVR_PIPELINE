/** The cloths of the eight of "Many kinds of houses", painted from numbers as tiles that repeat without a seam. Used by basera-make.js; app/src/builders/basera-tan.js lays them on. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { TAU, clamp01, dice, len, mix, ramp } from './basera-form.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; };
const N = 512, wrap = (d) => d - Math.round(d), soft = (d, e = 0.0035) => ramp(e, -e, d);
/** Things strewn evenly: `n` by `n` with every other row moved by half; `fn(x, y, i)` paints one about its own middle. */
const strewn = (n, fn) => (u, v, c) => { let out = c; for (let r = 0; r < n; r += 1) for (let k = 0; k < n; k += 1) { const x = wrap(u - (k + (r % 2 ? 0.75 : 0.25)) / n), y = wrap(v - (r + 0.5) / n); if (len(x, y) < 0.75 / n) out = fn(x, y, r * n + k, out); } return out; };
const flower = (r, petals, white, heart, turn = 0) => (x, y, i, c) => { const d = len(x, y), w = Math.atan2(y, x) + turn + i * 0.7, p = r * (0.6 + 0.4 * Math.abs(Math.cos((w * petals) / 2)) ** 0.7); return lay(lay(c, white, soft(d - p)), heart, soft(d - r * 0.28)); };
/** A mango drop, as on many Indian cloths. */
const mango = (r, hue, core) => (x, y, i, c) => { const a = i % 2 ? 0.5 : -0.5, X = (x * Math.cos(a) + y * Math.sin(a)) * (i % 2 ? 1 : -1), Y = -x * Math.sin(a) + y * Math.cos(a), t = clamp01((Y / r + 1) / 2), wide = r * 0.62 * Math.sqrt(Math.max(0, t < 0.36 ? 1 - ((0.36 - t) / 0.36) ** 2 : (1 - (t - 0.36) / 0.64) ** 1.3)), bow = X - r * 0.36 * Math.max(0, t - 0.4) ** 1.5 * 2, d = Math.max(Math.abs(bow) - wide, Math.abs(Y) - r); return lay(lay(c, hue, soft(d)), core, soft(Math.abs(d + r * 0.2) - r * 0.055)); };
const CLOTH = {
  guddi: { base: '#b8324f', paint: (u, v, c) => strewn(4, flower(0.058, 6, hex('#fbeed3'), hex('#eaa52c')))(u, v, strewn(8, (x, y, i, q) => lay(q, hex('#f2b9a0'), soft(len(x, y) - 0.0085)))(u, v + 0.0625, c)) },
  rani: { base: '#167069', paint: (u, v, c) => strewn(4, mango(0.066, hex('#e3a634'), hex('#8c2f22')))(u, v, strewn(8, (x, y, i, q) => lay(q, hex('#f3dc9a'), soft(len(x, y) - 0.0075)))(u + 0.03, v + 0.0625, c)) },
  bablu: { base: '#2f7f5c', paint: (u, v, c) => { const q = v * 5 - Math.floor(v * 5); return lay(lay(c, hex('#f4e7c6'), soft(Math.abs(q - 0.5) - 0.17, 0.012)), hex('#d8862a'), soft(Math.abs(q - 0.5) - 0.035, 0.012)); } },
  nanuk: { base: '#6a5a44', paint: (u, v, c) => c },
  baby: { base: '#f0d58c', paint: (u, v, c) => strewn(4, (x, y, i, q) => { const w = Math.atan2(y, x), r = 0.045 * (0.62 + 0.38 * Math.cos(w * 5)); return lay(q, i % 2 ? hex('#ffffff') : hex('#e58d5a'), soft(len(x, y) - Math.max(0.018, r))); })(u, v, c) },
  amma: { base: '#1f6a5a', paint: (u, v, c) => strewn(6, (x, y, i, q) => { const d = Math.abs(x) + Math.abs(y); return lay(lay(q, hex('#e9b84d'), soft(d - 0.024)), hex('#134a3f'), soft(d - 0.009)); })(u, v, lay(c, hex('#175246'), 0.35 * (0.5 + 0.5 * Math.sin(u * TAU * 6) * Math.sin(v * TAU * 6)))) },
  kaka: { base: '#b9703a', paint: (u, v, c) => lay(lay(c, hex('#d9a06c'), 0.6 * soft(Math.abs(u * 16 - Math.floor(u * 16) - 0.5) - 0.06, 0.05)), hex('#8a4c22'), 0.4 * soft(Math.abs(u * 16 - Math.floor(u * 16) - 0.02) - 0.03, 0.05)) },
  dadi: { base: '#8d78ad', paint: (u, v, c) => { const a = Math.abs(wrap(u * 8) ) , b = Math.abs(wrap(v * 8)); return strewn(8, (x, y, i, q) => lay(q, hex('#f1e6f3'), soft(len(x, y) - 0.012)))(u, v, lay(c, hex('#b9a8d0'), 0.5 * Math.max(soft(a - 0.045, 0.02), soft(b - 0.045, 0.02)))); } },
  dada: { base: '#e6dac0', paint: (u, v, c) => lay(c, hex('#c9b88f'), 0.45 * soft(Math.abs(u * 20 - Math.floor(u * 20) - 0.5) - 0.05, 0.05)) },
};
export async function paintCloth(name) {
  const C = CLOTH[name], base = hex(C.base), out = Buffer.alloc(N * N * 3), random = dice(name.length * 31 + 7), warp = Array.from({ length: 128 }, () => random()), weft = Array.from({ length: 128 }, () => random());
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N, yarn = 0.94 + 0.05 * warp[i >> 2] + 0.05 * weft[j >> 2] + 0.03 * (((i >> 1) + (j >> 1)) % 2), c = C.paint(u, v, base), o = (j * N + i) * 3; for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q] * yarn)); }
  const file = path.join(TEXTURES_DIR, `basera_cloth_${name}.webp`); await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 84, smartSubsample: true, effort: 5 }).toFile(file); return Math.round((await fs.stat(file)).size / 1024);
}
