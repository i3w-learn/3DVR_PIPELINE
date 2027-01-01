#!/usr/bin/env node
/**
 * Where the shores of "Land and water forms" run: for each point of the two pictures of the land (nazara-chitra.js) how far the next shore is (red, 100 metres to white), and round the river a soft broad band
 * (green: how far along from its spring to the sea, blue: how near). So waves can run up the beach, a light can go round the island, the lake and down the river (app/src/builders/nazara-duniya.js).
 *
 *   node tools/build/nazara-tat.js      writes app/assets/textures/nazara_{tat,jheel,jheelpaani,jheeltat}.webp
 */
import path from 'node:path';

import sharp from 'sharp';

import { RAW_DIR, TEXTURES_DIR } from '../lib/paths.js';
import { DOWN, STRIP, UP, azimuth } from './nazara-chitra.js';
import { EYE, ISLAND, LAKE, RAD, island, lake, sea } from './nazara-plan.js';

const KIT = path.join(RAW_DIR, 'textures/nazara'), from = (n) => path.join(KIT, n), to = (n) => path.join(TEXTURES_DIR, `nazara_${n}.webp`), BAND = 7;
async function shores(file, out, W, H, eye, way) {
  const { data } = await sharp(from(file)).resize(W, H, { kernel: 'nearest' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), o = Buffer.alloc(W * H * 3), near = new Float32Array(W * H).fill(99);
  for (let j = 0, k = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, k += 1) {
    if (data[k * 3] < 200) continue; const [az, el] = way((i + 0.5) / W, (j + 0.5) / H), g = data[k * 3 + 1] / 255; if (el > -0.05) { o[k * 3] = 255; continue; } const far = eye[1] / Math.sin(-el * RAD), x = eye[0] + Math.sin(az * RAD) * Math.cos(el * RAD) * far, z = eye[2] - Math.cos(az * RAD) * Math.cos(el * RAD) * far, d = g < 0.08 ? Math.min(sea(x, z), -island(x, z) * ISLAND.r) : g < 0.3 ? lake(x, z) * LAKE.r[1] : 100; o[k * 3] = Math.max(0, Math.min(255, 2.55 * d));
    if (g >= 0.36) for (let v = -BAND; v <= BAND; v += 1) for (let u = -BAND; u <= BAND; u += 1) { const a = i + u, b = j + v, q = Math.hypot(u, v); if (a < 0 || b < 0 || a >= W || b >= H || q > BAND || q >= near[b * W + a]) continue; near[b * W + a] = q; o[(b * W + a) * 3 + 1] = 255 * Math.max(0, Math.min(1, (g - 0.4) / 0.6)); o[(b * W + a) * 3 + 2] = 255 * (1 - q / (BAND + 1)); }
  }
  const i = await sharp(o, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 4 }).toFile(to(out)); console.log(out, i.width, i.height, i.size);
}
await shores('paani.png', 'tat', 4096, 768, [0, EYE, 0], (u, v) => [azimuth(u), UP + (DOWN - UP) * v]);
await shores('jheel-paani.png', 'jheeltat', 1536, 768, STRIP.eye, (u, v) => [STRIP.az + (u - 0.5) * 2 * STRIP.half, STRIP.up + (STRIP.down - STRIP.up) * v]);
{ const { data, info } = await sharp(from('jheel.png')).raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 0) { data[i] = 150; data[i + 1] = 182; data[i + 2] = 222; } const a = await sharp(data, { raw: info }).webp({ quality: 88, alphaQuality: 90, effort: 5, exact: true }).toFile(to('jheel')), b = await sharp(from('jheel-paani.png')).resize(1536, 768, { kernel: 'nearest' }).webp({ lossless: true, effort: 4 }).toFile(to('jheelpaani')); console.log('jheel', a.size, 'jheelpaani', b.size); }
