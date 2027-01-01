#!/usr/bin/env node
/**
 * Lays sixteen photographs of walls, roofs and grounds on one sheet for "How we send news and talk" (app/src/builders/khabar-imarat.js cuts it into layers again).
 *
 *   node tools/build/khabar-pictures.js       reads raw/textures/khabar/<name>.jpg and <name>_high.jpg, writes app/assets/textures/khabar_walls.webp and khabar_heights.webp
 *
 * Every photograph is divided by its own mean colour: what is left are only its grain, stains and joints, so that a wall takes exactly the colour that the builder
 * gives it. The second sheet says how high each point stands. All photographs are CC0 (raw/textures/khabar.meta.json).
 */
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

/** In the order of the layers; `hue`: how much of the photograph's own colours stays; `deep`: how strong its light and dark. */
const SHEET = [['painted_plaster_wall', 0.35, 1.0], ['red_plaster_weathered', 0.45, 0.9], ['yellow_plaster', 0.35, 1.0], ['red_bricks_04', 0.7, 0.9], ['marble_01', 0.5, 0.8], ['white_sandstone_blocks_02', 0.6, 0.9], ['red_sandstone_pavement', 0.6, 0.85], ['blue_painted_planks', 0.25, 0.9],
  ['wood_shutter', 0.6, 0.9], ['painted_metal_shutter', 0.3, 0.9], ['clay_roof_tiles_02', 0.8, 0.9], ['concrete_floor_worn_001', 0.5, 1.0], ['pavement_06', 0.6, 0.9], ['asphalt_floor', 0.4, 0.8], ['corrugated_iron_02', 0.6, 0.8], ['gravel_floor', 0.6, 0.9]];
const RAW = path.join(TEXTURES_DIR, '../../../raw/textures/khabar'), N = 512, colours = Buffer.alloc(N * N * 16 * 3), heights = Buffer.alloc(N * N * 16);
const lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), read = async (file, one) => { const s = sharp(path.join(RAW, file)).resize(N, N, { kernel: 'lanczos3' }); return (one ? s.greyscale() : s.removeAlpha().toColourspace('srgb')).raw().toBuffer(); };
for (const [i, [name, hue, deep]] of SHEET.entries()) {
  const c = await read(`${name}.jpg`), h = await read(`${name}_high.jpg`, true), step = h.length / (N * N), mean = [0, 0, 0]; for (let k = 0; k < N * N; k += 1) for (let q = 0; q < 3; q += 1) mean[q] += lin[c[k * 3 + q]] / (N * N);
  let low = 255, high = 0; for (let k = 0; k < N * N; k += 1) { low = Math.min(low, h[k * step]); high = Math.max(high, h[k * step]); } const X = (i % 4) * N, Y = Math.floor(i / 4) * N, W = N * 4;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const k = y * N + x, to = (Y + y) * W + X + x, r = [0, 1, 2].map((q) => lin[c[k * 3 + q]] / mean[q]), g = 0.3 * r[0] + 0.59 * r[1] + 0.11 * r[2]; for (let q = 0; q < 3; q += 1) { const v = Math.max(0.02, g + (r[q] - g) * hue) ** deep; colours[to * 3 + q] = Math.round(255 * Math.min(1, v * 0.45) ** (1 / 2.2)); } heights[to] = Math.round((255 * (h[k * step] - low)) / Math.max(1, high - low)); }
}
const size = { width: N * 4, height: N * 4 }; const a = await sharp(colours, { raw: { ...size, channels: 3 } }).webp({ quality: 82, smartSubsample: true, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'khabar_walls.webp')), b = await sharp(heights, { raw: { ...size, channels: 1 } }).webp({ quality: 72, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'khabar_heights.webp'));
console.log(`khabar_walls.webp ${Math.round(a.size / 1024)} KB, khabar_heights.webp ${Math.round(b.size / 1024)} KB`);
