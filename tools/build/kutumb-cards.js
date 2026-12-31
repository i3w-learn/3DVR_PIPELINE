#!/usr/bin/env node
/**
 * Put the eight portraits of the family side by side on one sheet: app/assets/textures/kutumb_cards.webp (four by two, in the order of WHO in kutumb-acts.js).
 *
 *   node tools/build/kutumb-cards.js [folder with meena … baby, .webp or .png]     without a folder: raw/textures/kutumb-faces
 *
 * The portraits are photographs of the people of the lesson itself (app/src/builders/kutumb-tan.js), taken in a browser before a plain wall; they are kept without loss in
 * raw/textures/kutumb-faces, so the sheet comes out the same each time.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';

const WHO = ['meena', 'mother', 'father', 'dadi', 'dada', 'raju', 'rani', 'baby'], W = 384, H = 336, from = process.argv[2] ?? path.join(ROOT, 'raw', 'textures', 'kutumb-faces'), file = (n) => ['webp', 'png'].map((end) => path.join(from, `${n}.${end}`)).find((f) => fs.existsSync(f));
const parts = await Promise.all(WHO.map(async (n, i) => ({ input: await sharp(file(n)).resize(W, H, { fit: 'cover' }).png().toBuffer(), left: (i % 4) * W, top: Math.floor(i / 4) * H })));
const info = await sharp({ create: { width: W * 4, height: H * 2, channels: 3, background: '#f0dfc0' } }).composite(parts).webp({ quality: 88 }).toFile(path.join(TEXTURES_DIR, 'kutumb_cards.webp')); console.log(`kutumb_cards.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
