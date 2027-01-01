#!/usr/bin/env node
/**
 * Put the thirteen pictures of the question cards of "Safe at home" on one sheet: app/assets/textures/hifazat_cards.webp (four by four, in the order of CARDS).
 *
 *   node tools/build/hifazat-cards.js [folder with iron … jumping, .webp]     without a folder: raw/textures/hifazat-cards
 *
 * They are photographs of the people and things of the lesson itself (app/src/builders/hifazat-natak.js), taken in a browser before a plain light blue; they are kept
 * without loss in raw/textures/hifazat-cards, so the sheet comes out the same each time. Places where nobody may stand are shown empty.
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';

export const CARDS = ['iron', 'pillow', 'ball', 'papa', 'child', 'cat', 'mummy', 'floor', 'wall', 'chair', 'slowly', 'running', 'jumping'];
if (import.meta.url === `file://${process.argv[1]}`) {
  const W = 384, H = 326, from = process.argv[2] ?? path.join(ROOT, 'raw', 'textures', 'hifazat-cards'), parts = await Promise.all(CARDS.map(async (n, i) => ({ input: await sharp(path.join(from, `${n}.webp`)).resize(W, H, { fit: 'cover' }).png().toBuffer(), left: (i % 4) * W, top: Math.floor(i / 4) * H })));
  const info = await sharp({ create: { width: W * 4, height: H * 4, channels: 3, background: '#a6cdd3' } }).composite(parts).webp({ quality: 88 }).toFile(path.join(TEXTURES_DIR, 'hifazat_cards.webp')); console.log(`hifazat_cards.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
}
