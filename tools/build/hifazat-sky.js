#!/usr/bin/env node
/**
 * The light in the flat of "Safe at home", all round, as a picture: cream walls, a pale ceiling, a warm wooden floor, two bright windows on the left and a
 * balcony door ahead on the right. Nobody sees it; it lights the people softly and shines in eyes, tiles and steel.
 *   node tools/build/hifazat-sky.js     writes app/assets/hdri/hifazat.jpg
 */
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { clamp01, mix, ramp } from './hifazat-form.js';

const W = 512, H = 256, out = Buffer.alloc(W * H * 3), box = (u, v, [u0, u1, v0, v1], soft = 0.012) => ramp(u0 - soft, u0 + soft, u) * ramp(u1 + soft, u1 - soft, u) * ramp(v0 - soft, v0 + soft, v) * ramp(v1 + soft, v1 - soft, v), lay = (a, b, k) => a.map((q, i) => mix(q, b[i], clamp01(k)));
/** [from, to across (0 to 1), from, to upwards] and how bright. */
const WINDOWS = [[0.13, 0.2, 0.5, 0.7], [0.23, 0.3, 0.5, 0.7], [0.6, 0.67, 0.42, 0.72]];
for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
  const u = (i + 0.5) / W, v = 1 - (j + 0.5) / H; let c = lay([0.60, 0.42, 0.29], [0.80, 0.70, 0.56], ramp(0.36, 0.47, v)); c = lay(c, [0.93, 0.89, 0.81], ramp(0.7, 0.86, v)); c = lay(c, [0.62, 0.55, 0.45], 0.35 * Math.abs(Math.sin(u * Math.PI * 4)) * ramp(0.7, 0.5, v) * ramp(0.4, 0.5, v));
  for (const w of WINDOWS) { const glow = Math.exp(-(((u - (w[0] + w[1]) / 2) / 0.09) ** 2) - (((v - (w[2] + w[3]) / 2) / 0.17) ** 2)); c = lay(c, [1, 0.95, 0.84], 0.5 * glow); c = lay(c, [1, 1, 0.98], box(u, v, w)); }
  for (let q = 0; q < 3; q += 1) out[(j * W + i) * 3 + q] = Math.round(255 * clamp01(c[q]));
}
const file = path.join(TEXTURES_DIR, '..', 'hdri', 'hifazat.jpg'); await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 88 }).toFile(file); console.log(file.split('/app/')[1]);
