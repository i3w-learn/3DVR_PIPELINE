#!/usr/bin/env node
/**
 * The pictures of the rooms of "Our teeth": eight stuffs on one sheet, the leaves of the plants, the garden behind the windows, the light in brass and eyes.
 *
 *   node tools/build/muskaan-pictures.js      writes app/assets/textures/muskaan_ghar.webp, muskaan_leaves.webp, muskaan_view.webp and app/assets/hdri/muskaan.jpg
 *
 * All come out of pictures that already lie in this project and are free (CC0): see raw/textures/muskaan.meta.json.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';

const N = 768, RAW = path.join(ROOT, 'raw/textures/muskaan'), from = (f) => path.join(TEXTURES_DIR, f), cell = (f, left, top, width, height = width) => sharp(from(f)).extract({ left, top, width, height }).resize(N, N).removeAlpha().toBuffer(), whole = (f) => sharp(from(f)).resize(N, N, { fit: 'fill' }).removeAlpha().toBuffer();
/** A photograph divided by its own mean, so that the lesson gives it its colour. */
const grey = async (f) => { const img = sharp(f).resize(N, N), { channels } = await img.clone().stats(), m = channels.slice(0, 3).map((c) => c.mean); return img.removeAlpha().linear(m.map((v) => 178 / v), [0, 0, 0]).toBuffer(); };
const nukkad = await sharp(from('nukkad_walls.webp')).extract({ left: 0, top: 0, width: 512, height: 512 }).toBuffer();
/* parquet, oak, plaster: photographs; flowered tiles, plain tiles, rug, printed cloth, marble keep their colours */
const LAYERS = [grey(path.join(RAW, 'herringbone_parquet.jpg')), grey(path.join(RAW, 'oak_veneer_01.jpg')), grey(nukkad), whole('boond_tiles.webp'), cell('hifazat_tile.webp', 0, 192, 192), whole('hifazat_rug.webp'), whole('hifazat_cover.webp'), whole('hifazat_marble.webp')];
const parts = await Promise.all(LAYERS); const save = async (img, file) => { await img.toFile(file); console.log(path.basename(file), Math.round((await fs.stat(file)).size / 1024), 'KB'); };
await save(sharp({ create: { width: N * 4, height: N * 2, channels: 3, background: '#808080' } }).composite(parts.map((input, i) => ({ input, left: (i % 4) * N, top: Math.floor(i / 4) * N }))).webp({ quality: 84, smartSubsample: true, effort: 5 }), from('muskaan_ghar.webp'));
await save(sharp(from('chowk_leaves.webp')).resize(1024, 1024).webp({ quality: 82, alphaQuality: 90, effort: 5 }), from('muskaan_leaves.webp'));
await save(sharp(from('hifazat_view.webp')).resize(1280, 480).webp({ quality: 80, effort: 5 }), from('muskaan_view.webp'));
await fs.copyFile(path.join(ROOT, 'app/assets/hdri/kutumb.jpg'), path.join(ROOT, 'app/assets/hdri/muskaan.jpg'));
