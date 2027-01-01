#!/usr/bin/env node
/**
 * The skins of the things in "Tens and ones": eight square pictures in one long one, and their unevenness.
 *
 *   node tools/build/baans-khaal.js     writes app/assets/textures/baans_khaal.webp and baans_khaalshape.webp
 *
 *   0 split bamboo   1 worn table wood   2 clay wall   3 clay floor   4 basket weave (from numbers, with the bamboo of 0)
 *   5 reed           6 felt (numbers)    7 a woven bamboo mat
 *
 * From photographs of Poly Haven (raw/textures/baans/, CC0; see raw/textures/baans.meta.json).
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT } from '../lib/paths.js';

const N = 512, RAW = path.join(ROOT, 'raw/textures/baans'), OUT = path.join(ROOT, 'app/assets/textures');
const read = async (f, { turn = 0, crop = null } = {}) => { let s = sharp(path.join(RAW, f)).removeAlpha(); if (crop) s = s.extract(crop); if (turn) s = sharp(await s.png().toBuffer()).rotate(turn); return (await s.resize(N, N, { fit: 'fill' }).raw().toBuffer()); };
const clamp = (v) => Math.max(0, Math.min(255, v)), some = (i, j, o = 1) => { const v = Math.sin(i * 127.1 + j * 311.7 + o * 74.7) * 43758.5453; return v - Math.floor(v); };
/** So that a picture has the colour asked for in the middle and `more` of its own light and dark. */
function tuned(px, want, more = 1, sat = 1) { const mean = [0, 0, 0], n = px.length / 3; for (let i = 0; i < px.length; i += 1) mean[i % 3] += px[i] / n; const out = Buffer.alloc(px.length); for (let i = 0; i < n; i += 1) { const d = [0, 1, 2].map((q) => px[i * 3 + q] - mean[q]), l = (d[0] + d[1] + d[2]) / 3; for (let q = 0; q < 3; q += 1) out[i * 3 + q] = clamp(want[q] + (l + (d[q] - l) * sat) * more); } return out; }
/** Unevenness out of heights (0 to 1), round the edges. */
function slopes(h, deep) { const out = Buffer.alloc(N * N * 3); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const H = (x, y) => h[((y + N) % N) * N + ((x + N) % N)], o = (j * N + i) * 3; out[o] = clamp(127.5 - (H(i + 1, j) - H(i - 1, j)) * deep * 127); out[o + 1] = clamp(127.5 + (H(i, j + 1) - H(i, j - 1)) * deep * 127); out[o + 2] = 255; } return out; }
const light = (px) => Float32Array.from({ length: N * N }, (_, i) => (px[i * 3] + px[i * 3 + 1] + px[i * 3 + 2]) / 765);

const bamboo = tuned(await read('bamboo_veneer_diff.jpg', { turn: 90 }), [214, 172, 106], 1.9), mat = { crop: { left: 0, top: 0, width: 1024, height: 1024 } };
const weave = Buffer.alloc(N * N * 3), high = new Float32Array(N * N), K = 8, cell = N / K; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const cx = Math.floor(i / cell), cy = Math.floor(j / cell), u = (i % cell) / cell, v = (j % cell) / cell, over = (cx + cy) % 2 === 0, across = over ? v : u, along = over ? u : v, own = over ? cy : cx + 40, edge = Math.min(across, 1 - across), h = Math.min(1, edge / 0.16) * (0.55 + 0.45 * Math.sin(Math.PI * along)), src = (Math.floor((over ? i : j) + own * 37) % N) * N + Math.floor((across * 60 + own * 53) % N), t = 0.78 + 0.3 * some(own, over ? 1 : 2), o = (j * N + i) * 3; high[j * N + i] = h; for (let q = 0; q < 3; q += 1) weave[o + q] = clamp(bamboo[src * 3 + q] * t * (0.34 + 0.7 * h)); }
const felt = Buffer.alloc(N * N * 3), fh = new Float32Array(N * N); { let f = Float32Array.from({ length: N * N }, (_, i) => some(i, 3)); /* threads that lie in all directions */ for (let k = 0; k < 9000; k += 1) { const x = some(k, 5) * N, y = some(k, 6) * N, a = some(k, 7) * 6.283, l = 10 + 26 * some(k, 8), b = some(k, 9) - 0.5, bend = (some(k, 10) - 0.5) * 0.08; let px = x, py = y, w = a; for (let s = 0; s < l; s += 1) { const o = ((Math.floor(py) + N) % N) * N + ((Math.floor(px) + N) % N); f[o] += b * 1.1; px += Math.cos(w); py += Math.sin(w); w += bend; } } const g = new Float32Array(N * N); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { let s = 0; for (const [a, b, w] of [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2]]) s += w * f[((j + b + N) % N) * N + ((i + a + N) % N)]; g[j * N + i] = s / 12; } for (let i = 0; i < N * N; i += 1) { fh[i] = g[i]; const v = clamp(196 + (g[i] - 0.5) * 60); felt.fill(v, i * 3, i * 3 + 3); } }
const wood = await read('wood_table_worn_diff.jpg'), clay = await read('clay_plaster_diff.jpg'), floor = await read('clay_floor_001_diff.jpg'), reedCrop = { crop: { left: 0, top: 300, width: 1024, height: 724 } }, reed = await read('reed_roof_03_diff.jpg', reedCrop), wall = await read('bamboo_wall_02_diff.jpg', mat);
const colour = [bamboo, tuned(wood, [150, 108, 72], 1.15), tuned(clay, [186, 172, 156], 1.25, 0.6), tuned(floor, [172, 146, 118], 1.7, 0.7), weave, tuned(reed, [176, 142, 92], 1.0, 0.4), felt, tuned(wall, [196, 154, 104], 1.1)];
const shape = [slopes(light(bamboo), 3), await read('wood_table_worn_nor_gl.jpg'), await read('clay_plaster_nor_gl.jpg'), await read('clay_floor_001_nor_gl.jpg'), slopes(high, 1.6), await read('reed_roof_03_nor_gl.jpg', reedCrop), slopes(fh, 1.2), await read('bamboo_wall_02_nor_gl.jpg', mat)];
const long = (all, f, q) => sharp(Buffer.concat(all), { raw: { width: N, height: N * all.length, channels: 3 } }).webp({ quality: q }).toFile(path.join(OUT, f)).then((i) => console.log(f, Math.round(i.size / 1024), 'KB'));
await long(colour, 'baans_khaal.webp', 84); await long(shape, 'baans_khaalshape.webp', 82);
