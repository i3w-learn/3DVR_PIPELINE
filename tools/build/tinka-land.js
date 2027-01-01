#!/usr/bin/env node
/**
 * Paints the ground of "Birds and their nests" from its plan (app/src/builders/tinka-gaon.js).
 *
 *   node tools/build/tinka-land.js    writes app/assets/textures/tinka_zameen.webp (the colours of the ground from above, 72 m wide) and tinka_raah.webp (where bare earth lies)
 *
 * From near, the earth and the grass are photographs (earth_*, grass_*: ambientCG, CC0), laid over this in the lesson.
 */
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { BABUL, GHAR, HALF, HUTS, JHAADI, NEEM, TREES, WALL, cloud, grain, inland, offLane } from '../../app/src/builders/tinka-gaon.js';

const N = 1024, WIDE = 72, map = Buffer.alloc(N * N * 3), bare = Buffer.alloc(N * N * 3), clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k, blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k))), ramp = (a, b, x) => { const c = clamp01((x - a) / (b - a)); return c * c * (3 - 2 * c); }, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const GRASS = [hex('#72a03a'), hex('#8cb648'), hex('#568a32'), hex('#aebc58')], WET = [hex('#4c3d28'), hex('#5a4a30')], EARTH = [hex('#bb9467'), hex('#cba87c'), hex('#a27d54')], FIELD = [hex('#6f9c3e'), hex('#c2ae52'), hex('#84ac48'), hex('#96805a'), hex('#5f8f3c'), hex('#d2b944')], FOOT = { mango: 2.3, neem: 2.2, banana: 1.2, coconut: 1.1 };
for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
  const x = ((i + 0.5) / N - 0.5) * WIDE, z = ((j + 0.5) / N - 0.5) * WIDE, r = Math.hypot(x, z), n1 = cloud(x * 0.35, z * 0.35, 1), n2 = cloud(x * 1.6, z * 1.6, 2), fine = grain(x * 7, z * 7, 3), wob = 0.5 * (n2 - 0.5) + 0.25 * (fine - 0.5);
  let g = blend(GRASS[0], GRASS[1], ramp(0.35, 0.65, n1)); g = blend(g, GRASS[2], 0.75 * ramp(0.5, 0.75, n2)); g = blend(g, GRASS[3], 0.65 * ramp(0.6, 0.8, cloud(x * 0.9 + 20, z * 0.9, 4))); let e = blend(EARTH[0], EARTH[1], ramp(0.35, 0.7, n2)); e = blend(e, EARTH[2], 0.45 * ramp(0.55, 0.75, n1));
  const [a, h] = offLane(x, z), edge = inland(x, z); let d = ramp(0.2, -0.2, a - HALF + wob * 1.1), dark = 1; d = Math.max(d, ramp(0.18, -0.16, h - 0.5 + wob)); /* where feet go most it is paler and smooth */ const trod = Math.exp(-((a / 0.42) ** 2)) * (0.5 + n1); e = blend(e, EARTH[1].map((v) => v * 1.04), 0.6 * trod);
  for (const [k, X, Z] of TREES) { const q = Math.hypot(x - X, z - Z), R = FOOT[k]; d = Math.max(d, 0.85 * ramp(R * 0.85, R * 0.3, q + wob * 1.6)); dark *= mix(1, 0.74, ramp(R * 1.2, R * 0.3, q + 0.4 * wob)); } for (const [X, Z] of HUTS) d = Math.max(d, ramp(4.9, 3.6, Math.hypot(x - X, z - Z) + wob * 1.6));
  for (const [X, Z, R] of [[...BABUL, 0.8], [...NEEM, 1.0], [...JHAADI, 0.7]]) { const q = Math.hypot(x - X, z - Z); d = Math.max(d, 0.8 * ramp(R, R * 0.4, q + wob * 0.8)); dark *= mix(1, 0.78, ramp(R * 1.1, R * 0.3, q)); } { /* trodden earth round the house */ const q = Math.hypot(Math.max(GHAR.x0 - x, 0, x - GHAR.x1), Math.max(GHAR.z0 - z, 0, z - GHAR.z1)); d = Math.max(d, ramp(1.7, 0.7, q + wob * 1.1)); dark *= mix(0.7, 1, ramp(0, 0.35, q)); }
  if (x > WALL.from - 0.2 && x < WALL.to + 0.2) d = Math.max(d, ramp(0.5, 0.2, Math.abs(z - WALL.z) + wob * 0.6)); { /* wet dark earth at the water, no pale rim: grass comes down to it in tongues */ const k = ramp(0.46, 0.10, edge + wob * 1.0); d = Math.max(d, 0.9 * k); e = blend(e, WET[n2 > 0.5 ? 1 : 0], ramp(0.85, 0.25, edge + wob * 0.6)); }
  let c = blend(g, e, d); if (r > 24) { const u = cloud(Math.floor(x / 9 + 0.35 * Math.sin(z * 0.05)) * 3.7, Math.floor(z / 7) * 5.3, 9), bx = Math.abs(((x / 9 + 0.35 * Math.sin(z * 0.05)) % 1 + 1) % 1 - 0.5) * 2, bz = Math.abs(((z / 7) % 1 + 1) % 1 - 0.5) * 2; let f = FIELD[Math.floor(clamp01((u - 0.2) * 1.6) * 5.99)].map((w) => w * (0.94 + 0.1 * n1 + 0.1 * Math.sin((u > 0.5 ? x : z) * 5.2))); f = blend(f, GRASS[2], Math.max(ramp(0.9, 0.97, bx), ramp(0.86, 0.95, bz))); c = blend(c, blend(f, e, d), ramp(24, 26, r + n2)); }
  const o = (j * N + i) * 3; for (let k = 0; k < 3; k += 1) map[o + k] = Math.round(255 * clamp01(c[k] * dark * (0.97 + 0.06 * fine))); bare[o] = bare[o + 1] = bare[o + 2] = Math.round(255 * clamp01(d));
}
for (const [b, n, q] of [[map, 'zameen', 84], [bare, 'raah', 78]]) await sharp(b, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: q, effort: 5 }).toFile(path.join(TEXTURES_DIR, `tinka_${n}.webp`));
console.log('tinka_zameen, tinka_raah');
