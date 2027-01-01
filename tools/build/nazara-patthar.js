#!/usr/bin/env node
/**
 * The pictures of "Land and water forms" that are made from photographs: the sky, the red stone of the fort, and the land as nazara-chitra.js has photographed it.
 *
 *   node tools/build/nazara-patthar.js     writes app/assets/textures/nazara_{akash,patthar,farsh,drishya,paani}.webp
 *
 * The photographs (Poly Haven, CC0) lie in raw/textures/nazara/; where they are from stands in raw/textures/nazara.meta.json.
 */
import path from 'node:path';

import sharp from 'sharp';

import { RAW_DIR, TEXTURES_DIR } from '../lib/paths.js';

const KIT = path.join(RAW_DIR, 'textures/nazara'), from = (n) => path.join(KIT, n), to = (n) => path.join(TEXTURES_DIR, `nazara_${n}.webp`), said = async (n, p) => { const i = await p; console.log(n, i.width, i.height, i.size); };
const sky = sharp(from('kloofendal_48d_partly_cloudy_puresky.jpg')), { width, height } = await sky.metadata(); await said('akash', sky.extract({ left: 0, top: 0, width, height: height / 2 }).resize(4096, 1024).modulate({ saturation: 0.95 }).webp({ quality: 86 }).toFile(to('akash')));
/** One tone all over, and red. */
async function red(name, out, size, [r, g, b]) { const { data, info } = await sharp(from(name)).resize(size, size).removeAlpha().raw().toBuffer({ resolveWithObject: true }), soft = await sharp(from(name)).resize(size, size).removeAlpha().blur(size / 9).raw().toBuffer(), mean = [0, 0, 0]; for (let i = 0; i < data.length; i += 1) mean[i % 3] += data[i] / (data.length / 3); const o = Buffer.alloc(data.length); for (let i = 0; i < data.length; i += 3) { const l = (data[i] + data[i + 1] + data[i + 2]) / 3, m = (soft[i] + soft[i + 1] + soft[i + 2]) / 3; [r, g, b].forEach((c, q) => { const own = data[i + q] / mean[q]; o[i + q] = Math.max(0, Math.min(255, c * (-0.35 + 1.35 * (l / (0.65 * m + 0.35 * (mean[0] + mean[1] + mean[2]) / 3))) * (0.7 + 0.3 * own / (l / ((mean[0] + mean[1] + mean[2]) / 3))))); }); } await said(out, sharp(o, { raw: info }).webp({ quality: 82 }).toFile(to(out))); }
await red('old_sandstone_02.jpg', 'patthar', 1024, [158, 84, 58]); await red('red_sandstone_pavement.jpg', 'farsh', 1024, [160, 94, 68]);
{ const { data, info } = await sharp(from('drishya.png')).raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 0) { data[i] = 150; data[i + 1] = 182; data[i + 2] = 222; } await said('drishya', sharp(data, { raw: info }).webp({ quality: 90, alphaQuality: 90, effort: 5, exact: true }).toFile(to('drishya'))); await said('paani', sharp(from('paani.png')).resize(4096, 768, { kernel: 'nearest' }).webp({ lossless: true, effort: 4 }).toFile(to('paani'))); }
