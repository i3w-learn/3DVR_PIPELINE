#!/usr/bin/env node
/**
 * Paints the land round the hill of "Things that fly" as it is seen from above, from the plan in app/src/builders/tekri-naksha.js.
 *
 *   node tools/build/tekri-dharti.js     writes app/assets/textures/tekri_dharti.webp (colour) and tekri_paani.webp (where there is water)
 */
import path from 'node:path';

import sharp from 'sharp';

import { PAD, RUNWAY, TOWN, cloud, field, fromMap, onRunway, ramp, river, runway, sea, soft, some, water, wideAt, wood } from '../../app/src/builders/tekri-naksha.js';
import { TEXTURES_DIR } from '../lib/paths.js';

const N = 1536, col = Buffer.alloc(N * N * 3), wet = Buffer.alloc(N * N), hex = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16)), lay = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, k)));
const GRASS = hex('#7f9440'), DRY = hex('#a89f55'), DARKG = hex('#5d7a35'), CROPS = ['#86a83c', '#6d9336', '#d9b83a', '#a3b04a', '#b88c55', '#c9b15e', '#5c8434', '#97763f', '#e0c24a', '#7ea044'].map(hex), HEDGE = hex('#4b6330'), SAND = hex('#d9c496'), WOOD = hex('#3f5a2b'), ROAD = hex('#d2bd94'), TAR = hex('#85858a'), WHITE = hex('#e8e4d8'), EARTH = hex('#c4a578');
/** One road from the town past the airfield to the pad. */
const way = (x, z) => Math.abs(z - (-119 + 7 * Math.sin(x * 0.03) + 0.12 * (x + 60) * (x > 0 ? 1.2 : 0.4)));
for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
  const [x, z] = fromMap((i + 0.5) / N, (j + 0.5) / N), r = Math.hypot(x, z), o = (j * N + i), fine = cloud(x * 0.35, z * 0.35, 41), big = cloud(x * 0.05, z * 0.05, 42); let c = lay(lay(GRASS, DRY, ramp(0.45, 0.75, big)), DARKG, ramp(0.45, 0.7, fine) * 0.6);
  if (r > 26) { const f = field(x, z), k = ramp(30, 46, r), crop = CROPS[Math.floor(f.own * CROPS.length)], rows = 0.5 + 0.5 * Math.sin(f.row * 4.2), near = 1 - ramp(70, 150, r); let g = lay(crop, crop.map((v) => v * 0.80), rows * 0.7 * near + 0.35 * fine); g = lay(g, HEDGE, (1 - ramp(0.4, 1.5, f.edge)) * 0.85); c = lay(c, g, k * (1 - ramp(0.55, 0.66, cloud(x * 0.021, z * 0.021, 44)) * 0.8)); c = lay(c, WOOD, wood(x, z) * 0.9); }
  const t = Math.hypot(x - TOWN[0], z - TOWN[1]); if (t < TOWN[2] * 1.3) c = lay(c, lay(EARTH, GRASS, ramp(0.4, 0.62, fine)), (1 - ramp(TOWN[2] * 0.75, TOWN[2] * 1.15, t)) * 0.75);
  c = lay(c, ROAD, (1 - ramp(0.9, 1.7, way(x, z))) * (x > -150 && x < PAD[0] ? 1 : 0)); const p = Math.hypot(x - PAD[0], z - PAD[1]); c = lay(c, EARTH, (1 - ramp(12, 19, p + 5 * soft(x * 0.2, z * 0.2, 45))) * 0.85);
  { const g = onRunway(x, z, 6); c = lay(c, hex('#93a354'), g * 0.9); c = lay(c, TAR, onRunway(x, z)); const [a, b] = runway(x, z), L = RUNWAY.long / 2; if (Math.abs(a) < L && Math.abs(b) < RUNWAY.wide / 2) { c = lay(c, WHITE, (1 - ramp(0.16, 0.34, Math.abs(b))) * (((a + 200) % 6) < 3.4 ? 1 : 0)); c = lay(c, WHITE, Math.abs(Math.abs(a) - L + 4) < 2.4 && ((b + 20) % 1.4) < 0.75 ? 1 : 0); c = lay(c, WHITE, (1 - ramp(0.1, 0.25, Math.abs(Math.abs(b) - RUNWAY.wide / 2 + 0.35))) * 0.9); } }
  const w = water(x, z), beach = sea(x, z) > -9 ? 5 : 2; c = lay(c, SAND, ramp(-beach - 1.5, -0.5, w + 1.2 * (fine - 0.5)) * 0.95); void river; void wideAt; c = lay(c, hex('#3f7d86'), ramp(-0.4, 0.8, w)); const n = 0.94 + 0.12 * some(i + j * 7, 3); for (let q = 0; q < 3; q += 1) col[o * 3 + q] = Math.min(255, c[q] * n); wet[o] = 255 * ramp(-0.5, 0.7, w);
}
await sharp(col, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 80 }).toFile(path.join(TEXTURES_DIR, 'tekri_dharti.webp')); await sharp(wet, { raw: { width: N, height: N, channels: 1 } }).resize(1024, 1024).webp({ quality: 86 }).toFile(path.join(TEXTURES_DIR, 'tekri_paani.webp'));
