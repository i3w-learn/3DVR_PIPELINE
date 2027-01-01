#!/usr/bin/env node
/**
 * Brings two photographs into the size "Air around us" needs: the sky and the turf.
 *
 *   node tools/build/purvai-photos.js <sky.jpg> <turf.jpg>     writes app/assets/textures/purvai_akash.webp and purvai_turf.webp
 *
 * <sky.jpg>: the tonemapped picture of "Table Mountain 2 (Pure Sky)", Greg Zaal and Jarod Guest, Poly Haven, CC0 (https://polyhaven.com/a/table_mountain_2_puresky).
 * <turf.jpg>: app/assets/textures/grass_color.jpg, ambientCG Grass004, CC0. Of the sky only the half over the horizon is kept; no light in it is so bright that it blinds.
 */
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const [sky, turf] = process.argv.slice(2), to = (n) => path.join(TEXTURES_DIR, n), W = 4096, H = 1024;
{ const { width, height } = await sharp(sky).metadata(); const { data } = await sharp(sky).extract({ left: 0, top: 0, width, height: Math.round(height * 0.5) }).resize(W, H, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  /* a soft shoulder: 255 becomes 240 */ for (let i = 0; i < data.length; i += 1) { const v = data[i]; data[i] = v < 190 ? v : 190 + 50 * (1 - Math.exp(-(v - 190) / 45)) / (1 - Math.exp(-65 / 45)); } await sharp(data, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 84 }).toFile(to('purvai_akash.webp')); }
await sharp(turf).resize(1024, 1024).webp({ quality: 74 }).toFile(to('purvai_turf.webp'));
