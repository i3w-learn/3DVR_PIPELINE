/** The cloths of the two children of "Counting back to zero", painted from numbers as tiles that repeat without a seam. Used by sagartat-make.js; app/src/builders/sagartat-tan.js lays them on. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { TAU, clamp01, dice, len, mix, ramp } from './sagartat-form.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; };
const N = 512, wrap = (d) => d - Math.round(d), soft = (d, e = 0.0035) => ramp(e, -e, d);
/** Things strewn evenly: `n` by `n` with every other row moved by half; `fn(x, y, i)` paints one about its own middle. */
const strewn = (n, fn) => (u, v, c) => { let out = c; for (let r = 0; r < n; r += 1) for (let k = 0; k < n; k += 1) { const x = wrap(u - (k + (r % 2 ? 0.75 : 0.25)) / n), y = wrap(v - (r + 0.5) / n); if (len(x, y) < 0.75 / n) out = fn(x, y, r * n + k, out); } return out; };
const flower = (r, petals, white, heart, turn = 0) => (x, y, i, c) => { const d = len(x, y), w = Math.atan2(y, x) + turn + i * 0.7, p = r * (0.6 + 0.4 * Math.abs(Math.cos((w * petals) / 2)) ** 0.7); return lay(lay(c, white, soft(d - p)), heart, soft(d - r * 0.28)); };
const CLOTH = {
  tara: { base: '#eda11d', paint: (u, v, c) => strewn(4, flower(0.056, 5, hex('#fdf3dc'), hex('#d8452c')))(u, v, strewn(8, (x, y, i, q) => lay(q, hex('#c96d12'), soft(len(x, y) - 0.0085)))(u, v + 0.0625, c)) },
  chintu: { base: '#c33a28', paint: (u, v, c) => { const q = v * 5 - Math.floor(v * 5); return lay(lay(c, hex('#f7ecd6'), soft(Math.abs(q - 0.5) - 0.17, 0.012)), hex('#23507a'), soft(Math.abs(q - 0.5) - 0.035, 0.012)); } },
};
export async function paintCloth(name) {
  const C = CLOTH[name], base = hex(C.base), out = Buffer.alloc(N * N * 3), random = dice(name.length * 31 + 7), warp = Array.from({ length: 128 }, () => random()), weft = Array.from({ length: 128 }, () => random());
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N, yarn = 0.94 + 0.05 * warp[i >> 2] + 0.05 * weft[j >> 2] + 0.03 * (((i >> 1) + (j >> 1)) % 2), c = C.paint(u, v, base), o = (j * N + i) * 3; for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q] * yarn)); }
  const file = path.join(TEXTURES_DIR, `sagartat_cloth_${name}.webp`); await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 84, smartSubsample: true, effort: 5 }).toFile(file); return Math.round((await fs.stat(file)).size / 1024);
}
