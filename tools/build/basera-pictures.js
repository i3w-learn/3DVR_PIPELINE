#!/usr/bin/env node
/**
 * The pictures of "Many kinds of houses" (app/src/builders/basera*.js), made from CC0 photographs of polyhaven.com (raw/textures/basera/, listed in
 * raw/textures/basera.meta.json): the wide view all round of each of the eight places, and what the houses are made of.
 *
 *   node tools/build/basera-pictures.js [air [place]] [tex] [door]     writes app/assets/textures/basera_air_*.webp and basera_<stuff>.webp, basera_<stuff>_n.webp
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';
import { DOOR, SHEET } from '../../app/src/builders/basera-door-sheet.js';

const FROM = path.join(ROOT, 'raw/textures/basera'), what = process.argv.slice(2), all = !what.length, out = (n) => path.join(TEXTURES_DIR, n);
/** Each place's own view: the photograph, how it is graded (brightness, saturation, a tint). */
const AIR = { shaam: ['evening_field', { land: 'khet', q: 74 }], dopahar: ['kloofendal_48d_partly_cloudy_puresky', {}], saanjh: ['belfast_sunset', {}], jheel: ['lakeside_sunrise', {}], barf: ['snow_field_2', {}], ret: ['goegap', {}], nadi: ['shudu_lake', {}], van: ['epping_forest_01', { q: 20 }] };
/** The stuff: the photograph, how many dots wide its colour and its relief are kept. */
const STUFF = { mitti: ['clay_plaster', 1024, 512], dhool: ['dirt_floor', 1024, 512], phoos: ['reed_roof_04', 1024, 512], eent: ['red_brick', 1024, 512], cement: ['grey_plaster', 512, 256], rang: ['beige_wall_001', 512, 512], takht: ['weathered_brown_planks', 1024, 512], patra: ['raw_plank_wall', 1024, 512], barf: ['snow_02', 1024, 512, [0.16, 205]], ret: ['aerial_beach_01', 1024, 512], kapda: ['rough_linen', 512, 512, true], baans: ['bamboo_wall', 1024, 512], chatai: ['bamboo_wall_03', 1024, 512], chhaal: ['bark_willow_02', 1024, 512], farsh: ['stone_pathway_02', 1024, 512], ghaas: ['leafy_grass', 1024, 512], vanbhoomi: ['forrest_ground_01', 1024, 512], khapra: ['clay_roof_tiles_02', 1024, 512] };
const size = async (f) => Math.round((await fs.stat(f)).size / 1024);

if (all || what.includes('air')) for (const [n, [from, how]] of Object.entries(AIR)) { if (what.some((w) => AIR[w]) && !what.includes(n)) continue;
  let src = sharp(path.join(FROM, 'pano', `${from}.jpg`), { limitInputPixels: false }); if (how.land) /* green fields and a far village, drawn by this project's own trees and huts, before the sky of the photograph */ src = sharp(await sharp(await src.resize(4096, 2048).toBuffer()).composite([{ input: path.join(FROM, 'pano', `${how.land}.png`) }]).png().toBuffer()); const f = out(`basera_air_${n}.webp`); await src.clone().resize(4096, 2048).webp({ quality: how.q ?? 52, effort: 5 }).toFile(f);
  const { data } = await src.clone().resize(180, 90).removeAlpha().raw().toBuffer({ resolveWithObject: true }); let best = -1, at = [0, 0]; for (let j = 1; j < 50; j += 1) for (let i = 0; i < 180; i += 1) { let s = 0; for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) { const o = ((j + y) * 180 + ((i + x + 180) % 180)) * 3; s += data[o] + data[o + 1] + data[o + 2]; } if (s > best) { best = s; at = [i, j]; } }
  const mean = (j0, j1) => { const c = [0, 0, 0]; let k = 0; for (let j = j0; j < j1; j += 1) for (let i = 0; i < 180; i += 1) { for (let q = 0; q < 3; q += 1) c[q] += data[(j * 180 + i) * 3 + q]; k += 1; } return c.map((v) => Math.round(v / k)); };
  console.log(`${n}: ${await size(f)} KB, the brightest at ${(at[0] + 0.5) / 180} across, ${(90 - (at[1] + 0.5) * 2).toFixed(0)} degrees high (${Math.round(best / 27)}); sky ${mean(5, 40)}, horizon ${mean(42, 45)}, ground ${mean(52, 70)}`);
}
/* the far trees on one sheet; what is clear keeps the colour of the leaves about it, so that no edge is dark */
if (all || what.includes('door')) { const parts = []; for (const [n, [x, y, w, h]] of Object.entries(DOOR)) parts.push({ input: await sharp(path.join(FROM, 'door', `${n}.png`)).resize(w, h, { fit: 'fill' }).png().toBuffer(), left: x, top: y }); const all0 = await sharp({ create: { width: SHEET[0], height: SHEET[1], channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).png().toBuffer(), a = await sharp(all0).extractChannel(3).raw().toBuffer(), c = await sharp(all0).raw().toBuffer(), N = SHEET[0] * SHEET[1], under = await sharp(all0).blur(5).raw().toBuffer(), out0 = Buffer.alloc(N * 4); for (let i = 0; i < N; i += 1) { const from = a[i] > 90 ? c : under[i * 4 + 3] > 2 ? under : null; for (let k = 0; k < 3; k += 1) out0[i * 4 + k] = from ? from[i * 4 + k] : 60; out0[i * 4 + 3] = a[i]; } const f = out('basera_door.webp'); await sharp(out0, { raw: { width: SHEET[0], height: SHEET[1], channels: 4 } }).webp({ quality: 74, alphaQuality: 70, exact: true, effort: 6 }).toFile(f); console.log(`door: ${await size(f)} KB`); }
if (all || what.includes('tex')) for (const [n, [from, C, N, white]] of Object.entries(STUFF)) { const a = out(`basera_${n}.webp`), b = out(`basera_${n}_n.webp`); /* `white`: only its light and dark, so that every cloth has a colour of its own */ const c = sharp(path.join(FROM, 'tex', `${from}_c.jpg`)).resize(C, C); await (white ? sharp(await sharp(await c.greyscale().normalise({ lower: 1, upper: 99 }).png().toBuffer()).linear(...(white === true ? [0.32, 170] : white)).png().toBuffer()) : c).webp({ quality: 66, effort: 6 }).toFile(a); await sharp(path.join(FROM, 'tex', `${from}_n.jpg`)).resize(N, N).webp({ quality: 70, effort: 6 }).toFile(b); console.log(`${n}: ${await size(a)} and ${await size(b)} KB`); }
