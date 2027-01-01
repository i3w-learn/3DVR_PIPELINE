#!/usr/bin/env node
/**
 * Put the thirteen pictures of the questions of "Many kinds of houses" on one sheet: app/assets/textures/basera_cards.webp (five by three, in the order of CARDS in tools/build/housetypes.js).
 *
 *   node tools/build/basera-cards.js [folder with mud … stilt, .png with a clear ground]     without a folder: raw/textures/basera/cards
 *
 * They are pictures of the houses and stuffs of the lesson itself (app/src/builders/basera-*.js). Each is cut free, made as large as fits, and gets a soft cream edge.
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';

const ALL = ['mud', 'ice', 'cloth', 'pucca', 'tent', 'igloo', 'boat', 'flats', 'hut', 'snow', 'straw', 'bricks', 'stilt'], W = 400, EDGE = 9, from = process.argv[2] ?? path.join(ROOT, 'raw', 'textures', 'basera', 'cards');
const parts = await Promise.all(ALL.map(async (n, i) => {
  const cut = await sharp(path.join(from, `${n}.png`)).trim({ threshold: 4 }).resize(W - 44, W - 44, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).extend({ top: 22, bottom: 22, left: 22, right: 22, background: { r: 0, g: 0, b: 0, alpha: 0 } }).ensureAlpha().raw().toBuffer(), out = Buffer.alloc(W * W * 4), a = (x, y) => (x < 0 || y < 0 || x >= W || y >= W ? 0 : cut[(y * W + x) * 4 + 3] / 255);
  /* the edge: as far as EDGE from anything that is there */ for (let y = 0; y < W; y += 1) for (let x = 0; x < W; x += 1) { let e = 0; for (let v = -EDGE - 1; v <= EDGE + 1 && e < 1; v += 1) for (let u = -EDGE - 1; u <= EDGE + 1; u += 1) { const k = a(x + u, y + v) * Math.min(1, Math.max(0, EDGE + 0.5 - Math.hypot(u, v))); if (k > e) e = k; } const o = (y * W + x) * 4, k = a(x, y); [255, 246, 224].forEach((c, q) => { out[o + q] = Math.round(cut[o + q] * k + c * (1 - k)); }); out[o + 3] = Math.round(255 * Math.max(k, e)); }
  return { input: out, raw: { width: W, height: W, channels: 4 }, left: (i % 5) * W, top: Math.floor(i / 5) * W };
}));
const info = await sharp({ create: { width: W * 5, height: W * 3, channels: 4, background: { r: 255, g: 246, b: 224, alpha: 0 } } }).composite(parts).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(TEXTURES_DIR, 'basera_cards.webp')); console.log(`basera_cards.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
