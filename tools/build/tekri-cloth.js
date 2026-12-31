/** The cloth of the boy of "Things that fly", painted from numbers as tiles that repeat without a seam. Used by tekri-make.js; app/src/builders/tekri-tan.js lays them on. */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { TAU, clamp01, dice, len, mix, ramp } from './tekri-form.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; };
const N = 512, wrap = (d) => d - Math.round(d), soft = (d, e = 0.0035) => ramp(e, -e, d);
/** Things strewn evenly: `n` by `n` with every other row moved by half; `fn(x, y, i)` paints one about its own middle. */
const strewn = (n, fn) => (u, v, c) => { let out = c; for (let r = 0; r < n; r += 1) for (let k = 0; k < n; k += 1) { const x = wrap(u - (k + (r % 2 ? 0.75 : 0.25)) / n), y = wrap(v - (r + 0.5) / n); if (len(x, y) < 0.75 / n) out = fn(x, y, r * n + k, out); } return out; };
const flower = (r, petals, white, heart, turn = 0) => (x, y, i, c) => { const d = len(x, y), w = Math.atan2(y, x) + turn + i * 0.7, p = r * (0.6 + 0.4 * Math.abs(Math.cos((w * petals) / 2)) ** 0.7); return lay(lay(c, white, soft(d - p)), heart, soft(d - r * 0.28)); };
/** A bird with both wings up, as children draw it. */
const bird = (ink) => (x0, y0, i, c) => { const s = i % 2 ? -1 : 1, x = x0 * s, y = y0, d = Math.min(...[1, -1].map((o) => { const X = x * o, up = 0.030 * Math.sin(Math.PI * clamp01(X / 0.052)) ** 0.8, w = 0.0065 * (1 - clamp01(X / 0.052)) + 0.0012; return X < -0.002 || X > 0.054 ? 1 : Math.abs(y - up + 0.012) - w; }), len(x, (y + 0.013) * 0.8) - 0.0085); return lay(c, ink, soft(d)); };
const CLOTH = {
  // Deep teal, printed by hand from a wooden block: small cream birds in rows, a dot of marigold between them.
  veer: { base: '#1f6f78', paint: (u, v, c) => strewn(5, bird(hex('#f3e4c2')))(u, v, strewn(10, (x, y, i, q) => lay(q, hex('#e3a03c'), soft(len(x, y) - 0.0062)))(u + 0.05, v + 0.05, c)) },
};
export async function paintCloth(name) {
  const C = CLOTH[name], base = hex(C.base), out = Buffer.alloc(N * N * 3), random = dice(name.length * 31 + 7), warp = Array.from({ length: 128 }, () => random()), weft = Array.from({ length: 128 }, () => random());
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N, yarn = 0.94 + 0.05 * warp[i >> 2] + 0.05 * weft[j >> 2] + 0.03 * (((i >> 1) + (j >> 1)) % 2), c = C.paint(u, v, base), o = (j * N + i) * 3; for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q] * yarn)); }
  const file = path.join(TEXTURES_DIR, `tekri_cloth_${name}.webp`); await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 84, smartSubsample: true, effort: 5 }).toFile(file); return Math.round((await fs.stat(file)).size / 1024);
}
