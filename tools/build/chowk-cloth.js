/** The cloths of the four of "Who am I?", painted from numbers as tiles that repeat without a seam. Used by chowk-make.js; app/src/builders/chowk-tan.js lays them on. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { TAU, clamp01, dice, len, mix, ramp } from './chowk-form.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; };
const N = 512, wrap = (d) => d - Math.round(d), soft = (d, e = 0.0035) => ramp(e, -e, d);
/** Things strewn evenly: `n` by `n` with every other row moved by half; `fn(x, y, i)` paints one about its own middle. */
const strewn = (n, fn) => (u, v, c) => { let out = c; for (let r = 0; r < n; r += 1) for (let k = 0; k < n; k += 1) { const x = wrap(u - (k + (r % 2 ? 0.75 : 0.25)) / n), y = wrap(v - (r + 0.5) / n); if (len(x, y) < 0.75 / n) out = fn(x, y, r * n + k, out); } return out; };
const flower = (r, petals, white, heart, turn = 0) => (x, y, i, c) => { const d = len(x, y), w = Math.atan2(y, x) + turn + i * 0.7, p = r * (0.6 + 0.4 * Math.abs(Math.cos((w * petals) / 2)) ** 0.7); return lay(lay(c, white, soft(d - p)), heart, soft(d - r * 0.28)); };
/** A mango drop, as on many Indian cloths. */
const mango = (r, hue, core) => (x, y, i, c) => { const a = i % 2 ? 0.5 : -0.5, X = (x * Math.cos(a) + y * Math.sin(a)) * (i % 2 ? 1 : -1), Y = -x * Math.sin(a) + y * Math.cos(a), t = clamp01((Y / r + 1) / 2), wide = r * 0.62 * Math.sqrt(Math.max(0, t < 0.36 ? 1 - ((0.36 - t) / 0.36) ** 2 : (1 - (t - 0.36) / 0.64) ** 1.3)), bow = X - r * 0.36 * Math.max(0, t - 0.4) ** 1.5 * 2, d = Math.max(Math.abs(bow) - wide, Math.abs(Y) - r); return lay(lay(c, hue, soft(d)), core, soft(Math.abs(d + r * 0.2) - r * 0.055)); };
/** Small leaves on a stalk. */
const sprig = (r, green, bud) => (x, y, i, c) => { const a = i * 2.1, X = x * Math.cos(a) + y * Math.sin(a), Y = -x * Math.sin(a) + y * Math.cos(a), leaf = (q, s) => { const u = X * 0.8 - s * Y * 0.6, w = s * X * 0.6 + Y * 0.8 - q; return len(w / 1.0, u / 0.42) - r * 0.4; }; let o = lay(c, green, soft(Math.min(leaf(r * 0.1, 1), leaf(r * 0.1, -1)))); o = lay(o, green, soft(Math.max(Math.abs(X) - r * 0.06, Math.abs(Y) - r * 0.75))); return lay(o, bud, soft(len(X, Y - r * 0.85) - r * 0.2)); };
const check = (n, a, b, wa, wb) => (u, v, c) => { const x = Math.abs(wrap(u * n)) / n, y = Math.abs(wrap(v * n)) / n; return lay(lay(c, hex(a), 0.62 * soft(x - wa, 0.003)), hex(b), 0.62 * soft(y - wb, 0.003)); };
const CLOTH = {
  didi: { base: '#c23a5e', paint: (u, v, c) => strewn(4, flower(0.058, 6, hex('#f3e3c4'), hex('#e0a02c')))(u, v, strewn(8, (x, y, i, q) => lay(q, hex('#eaa0a8'), soft(len(x, y) - 0.009)))(u, v + 0.0625, c)) },
  munna: { base: '#2f7fa8', paint: (u, v, c) => { const q = v * 5 - Math.floor(v * 5); return lay(c, hex('#e9e0c8'), soft(Math.abs(q - 0.5) - 0.17, 0.012)); } },
  daktar: { base: '#1f8a86', paint: (u, v, c) => strewn(6, sprig(0.036, hex('#c9e0c8'), hex('#eac77a')))(u, v, c) },
  guru: { base: '#c4781c', paint: (u, v, c) => strewn(6, mango(0.034, hex('#8f2333'), hex('#f0cf82')))(u, v, c) },
  kisan: { base: '#d9cdb0', paint: check(6, '#b3261f', '#b3261f', 0.03, 0.03) },
  chalak: { base: '#d6c7a0', paint: check(6, '#2f6a5a', '#2f6a5a', 0.03, 0.03) },
  police: { base: '#9a7c4a', paint: (u, v, c) => c }, agni: { base: '#27324a', paint: (u, v, c) => c }, dakiya: { base: '#7fa9cf', paint: (u, v, c) => c },
};
export async function paintCloth(name) {
  const C = CLOTH[name], base = hex(C.base), out = Buffer.alloc(N * N * 3), random = dice(name.length * 31 + 7), warp = Array.from({ length: 128 }, () => random()), weft = Array.from({ length: 128 }, () => random());
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N, yarn = 0.94 + 0.05 * warp[i >> 2] + 0.05 * weft[j >> 2] + 0.03 * (((i >> 1) + (j >> 1)) % 2), c = C.paint(u, v, base), o = (j * N + i) * 3; for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q] * yarn)); }
  const file = path.join(TEXTURES_DIR, `chowk_cloth_${name}.webp`); await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 84, smartSubsample: true, effort: 5 }).toFile(file); return Math.round((await fs.stat(file)).size / 1024);
}
