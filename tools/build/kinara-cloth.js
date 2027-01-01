/** The cloths of the children of "This and that", painted from numbers as tiles that repeat without a seam. Used by kinara-make.js; app/src/builders/kinara-tan.js lays them on. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { clamp01, dice, len, mix, ramp } from './kinara-form.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; };
const N = 512, wrap = (d) => d - Math.round(d), soft = (d, e = 0.0035) => ramp(e, -e, d);
/** Things strewn evenly: `n` by `n` with every other row moved by half; `fn(x, y, i)` paints one about its own middle. */
const strewn = (n, fn) => (u, v, c) => { let out = c; for (let r = 0; r < n; r += 1) for (let k = 0; k < n; k += 1) { const x = wrap(u - (k + (r % 2 ? 0.75 : 0.25)) / n), y = wrap(v - (r + 0.5) / n); if (len(x, y) < 0.75 / n) out = fn(x, y, r * n + k, out); } return out; };
/** A block-printed sprig, as on many a kurta. */
const sprig = (x, y, i, c) => { let q = c; for (const [a, l] of [[0, 0.05], [0.75, 0.04], [-0.75, 0.04]]) { const X = x * Math.cos(a) - (y + 0.02) * Math.sin(a), Y = x * Math.sin(a) + (y + 0.02) * Math.cos(a), t = clamp01(Y / l), w = 0.011 * Math.sin(Math.PI * t) ** 0.7; if (Y > 0 && Y < l) q = lay(q, hex('#fbe7bd'), soft(Math.abs(X) - w)); } void i; return lay(q, hex('#fbe7bd'), soft(Math.abs(x) - 0.0035) * (y < -0.015 && y > -0.05 ? 1 : 0)); };
/** A small daisy; a leaf with its rib. */
const daisy = (x, y, i, c) => { const w = Math.atan2(y, x) + i, d = len(x, y); const q = lay(c, hex('#fff6ea'), soft(d - 0.046 * (0.62 + 0.38 * Math.abs(Math.cos(w * 4)) ** 0.7))); return lay(q, hex('#f3b52c'), soft(d - 0.015)); };
const leaf = (x, y, i, c) => { const a = i * 1.3, X = x * Math.cos(a) + y * Math.sin(a), Y = -x * Math.sin(a) + y * Math.cos(a); return lay(lay(c, hex('#f6d98c'), soft(len(X, Y * 2.3) - 0.044)), hex('#7a4fa0'), soft(Math.abs(Y) - 0.0035) * (Math.abs(X) < 0.034 ? 1 : 0)); };
/** A little sail boat, as printed on a child's shirt. */
const boat = (x, y, i, c) => { const hull = Math.max(Math.abs(y + 0.018) - 0.010, Math.abs(x) - 0.034 - 0.9 * (y + 0.018)), sail = Math.max(-x + 0.002, -(y + 0.004), x + (y - 0.050) * 0.62), jib = Math.max(x + 0.004, -(y + 0.002), -x + (y - 0.036) * 0.62); void i; return lay(lay(lay(c, hex('#fff7e6'), soft(sail)), hex('#e2543a'), soft(jib)), hex('#1f4f86'), soft(hull)); };
const CLOTH = {
  mahi: { base: '#d8432f', paint: (u, v, c) => strewn(4, daisy)(u, v, strewn(8, (x, y, i, q) => lay(q, hex('#f7b08c'), soft(len(x, y) - 0.0075)))(u, v + 0.0625, c)) },
  bittu: { base: '#f0ae2c', paint: (u, v, c) => strewn(4, boat)(u, v, c) },
};
export async function paintCloth(name) {
  const C = CLOTH[name], base = hex(C.base), out = Buffer.alloc(N * N * 3), random = dice(name.length * 31 + 7), warp = Array.from({ length: 128 }, () => random()), weft = Array.from({ length: 128 }, () => random());
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N, yarn = 0.94 + 0.05 * warp[i >> 2] + 0.05 * weft[j >> 2] + 0.03 * (((i >> 1) + (j >> 1)) % 2), c = C.paint(u, v, base), o = (j * N + i) * 3; for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q] * yarn)); }
  const file = path.join(TEXTURES_DIR, `kinara_cloth_${name}.webp`); await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 84, smartSubsample: true, effort: 5 }).toFile(file); return Math.round((await fs.stat(file)).size / 1024);
}
