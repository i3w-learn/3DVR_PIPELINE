#!/usr/bin/env node
/**
 * Paints the headland of "Air around us" as it is seen from above, from the plan in app/src/builders/purvai-naksha.js.
 *
 *   node tools/build/purvai-zameen.js     writes app/assets/textures/purvai_zameen.webp (colour) and purvai_naap.webp
 *                                         (red: how far from the shore; green: bare earth or sand, no turf; blue: wood)
 */
import path from 'node:path';

import sharp from 'sharp';

import { cloud, fromMap, path as way, ramp, some, wet, wood } from '../../app/src/builders/purvai-naksha.js';
import { TEXTURES_DIR } from '../lib/paths.js';

const N = 1024, col = Buffer.alloc(N * N * 3), how = Buffer.alloc(N * N * 3), hex = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16)), lay = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, k)));
const GRASS = hex('#738c3e'), DRY = hex('#9c9c50'), DEEP = hex('#54702f'), SAND = hex('#d3b98c'), DAMP = hex('#a98c62'), EARTH = hex('#c2a273'), WOOD = hex('#46552f'), ROCK = hex('#8d8371');
for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
  const [x, z] = fromMap((i + 0.5) / N, (j + 0.5) / N), r = Math.hypot(x, z), o = (j * N + i) * 3, fine = cloud(x * 0.5, z * 0.5, 41), big = cloud(x * 0.07, z * 0.07, 42), w = wet(x, z), p = way(x, z), t = wood(x, z);
  let c = lay(lay(GRASS, DRY, ramp(0.42, 0.72, big)), DEEP, ramp(0.45, 0.7, fine) * 0.55); if (r > 60) c = lay(c, [DRY, GRASS, DEEP, hex('#86944a')][Math.floor(4 * some(Math.floor(x / 26 + 0.4 * fine) + 31 * Math.floor(z / 17), 5))], 0.55); c = lay(c, WOOD, t * 0.85);
  const bare = 1 - ramp(0.30, 0.62, p + 0.25 * (fine - 0.5)), beach = ramp(r > 60 ? -4 : -1.35, r > 60 ? -1.5 : -0.65, w + 0.9 * (fine - 0.5)); c = lay(c, EARTH, bare * 0.9); c = lay(c, lay(SAND, ROCK, ramp(0.62, 0.7, cloud(x * 1.3, z * 1.3, 77)) * 0.8), beach); c = lay(c, DAMP, ramp(-0.35, 0.05, w)); const n = 0.95 + 0.1 * some(i + j * 7, 3);
  for (let q = 0; q < 3; q += 1) col[o + q] = Math.min(255, c[q] * n); how[o] = 255 * Math.min(1, Math.max(0, 0.5 + w / (r > 40 ? 16 : 10))); how[o + 1] = 255 * Math.max(bare, beach); how[o + 2] = 255 * t;
}
const raw = { raw: { width: N, height: N, channels: 3 } }; await sharp(col, raw).webp({ quality: 80 }).toFile(path.join(TEXTURES_DIR, 'purvai_zameen.webp')); await sharp(how, raw).webp({ quality: 90 }).toFile(path.join(TEXTURES_DIR, 'purvai_naap.webp'));
