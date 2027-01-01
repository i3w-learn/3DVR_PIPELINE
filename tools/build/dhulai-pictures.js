#!/usr/bin/env node
/**
 * The surfaces of the yard of "Sort by colour", from photographs in raw/textures/dhulai (all CC0, see raw/textures/dhulai.meta.json): paving, limewash, stone
 * and old planks. Their own colour is made quiet and warm, so that the four colours of the lesson are the only strong ones. Also what the yard looks like all round.
 *
 *   node tools/build/dhulai-pictures.js [name,name]     writes app/assets/textures/dhulai_floor|wall|stone|wood(.webp and _n.webp), dhulai_bark|leaves…, and app/assets/hdri/dhulai.jpg
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';
import { TAU, clamp01, len, mix, noise, ramp } from './dhulai-form.js';

const only = process.argv[2]?.split(','), wants = (n) => !only || only.includes(n), RAW = path.join(ROOT, 'raw', 'textures', 'dhulai');
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => a.map((v, q) => mix(v, b[q], clamp01(k)));
const say = (n, i) => console.log(`dhulai_${n}.webp ${i.width}x${i.height} ${Math.round(i.size / 1024)} KB`);
/** A photograph with its broad clouds taken out, its lightness laid round `mid` and its colour drawn towards `hue`. */
async function quietly(from, name, { hue, keep = 0.35, mid = 0.6, strong = 1, size = 1024, low = 0, high = 1, q = 80 }) {
  const { data, info } = await sharp(path.join(RAW, from, 'diff.jpg')).resize(size, size).removeAlpha().raw().toBuffer({ resolveWithObject: true }), N = info.width, L = new Float32Array(N * N); let all = 0; for (let i = 0; i < N * N; i += 1) { L[i] = (0.3 * data[i * 3] + 0.59 * data[i * 3 + 1] + 0.11 * data[i * 3 + 2]) / 255; all += L[i]; } all /= N * N; const H = hex(hue), hl = 0.3 * H[0] + 0.59 * H[1] + 0.11 * H[2], out = Buffer.alloc(N * N * 3);
  for (let i = 0; i < N * N; i += 1) { const l = Math.min(high, Math.max(low, mid + (L[i] - all) * strong)); for (let c = 0; c < 3; c += 1) { const own = data[i * 3 + c] / 255 / Math.max(0.02, L[i]), to = H[c] / hl; out[i * 3 + c] = Math.round(255 * clamp01(l * mix(to, own, keep))); } }
  say(name, await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: q, smartSubsample: true, effort: 5 }).toFile(path.join(TEXTURES_DIR, `dhulai_${name}.webp`))); say(`${name}_n`, await sharp(path.join(RAW, from, 'nor_gl.jpg')).resize(size, size).webp({ quality: 82, effort: 5 }).toFile(path.join(TEXTURES_DIR, `dhulai_${name}_n.webp`)));
}
if (wants('floor')) await quietly('red_sandstone_pavement', 'floor', { hue: '#b3a48f', keep: 0.45, mid: 0.60, strong: 1.55, low: 0.3 });
if (wants('wall')) await quietly('white_rough_plaster', 'wall', { hue: '#cfc3b2', keep: 0.3, mid: 0.80, strong: 0.42, low: 0.6, q: 78 });
if (wants('stone')) await quietly('sandstone_cracks', 'stone', { hue: '#b9ac98', keep: 0.18, mid: 0.66, strong: 1.1, size: 768 });
if (wants('wood')) await quietly('weathered_brown_planks', 'wood', { hue: '#a08a74', keep: 0.3, mid: 0.50, strong: 1.5, size: 1024, low: 0.12, q: 78 });
/* the neem: its own bark out of the pile of nine, and its two branch ends out of the sheet of all trees (raw/textures/dhulai/tree: pictures made for evs-nur-trees); the shape of a leaf goes into the picture as its fourth number */
if (wants('tree')) {
  const P = (n) => path.join(RAW, 'tree', `chhaon_${n}.webp`), skinOf = async (n) => { const { width: w } = await sharp(P(n)).metadata(); return sharp(P(n)).extract({ left: 0, top: w, width: w, height: w }); }, leaf = { left: 1024, top: 0, width: 1024, height: 512 }; say('bark', await (await skinOf('bark')).modulate({ saturation: 0.7, brightness: 1.08 }).resize(512, 512).webp({ quality: 78 }).toFile(path.join(TEXTURES_DIR, 'dhulai_bark.webp'))); say('bark_n', await (await skinOf('barkshape')).resize(512, 512).webp({ quality: 80 }).toFile(path.join(TEXTURES_DIR, 'dhulai_bark_n.webp')));
  say('leaves', await sharp(P('leaves')).extract(leaf).modulate({ saturation: 0.62 }).webp({ quality: 80 }).toFile(path.join(TEXTURES_DIR, 'dhulai_leaves.webp'))); say('leafshape', await sharp(P('leafshape')).extract(leaf).webp({ quality: 82 }).toFile(path.join(TEXTURES_DIR, 'dhulai_leafshape.webp')));
}
/* what is round the yard: u goes round (the middle is before the child), v from the ground up. The low sun stands behind the child's left shoulder. */
if (wants('hdri')) {
  const W = 1024, H = 512, out = Buffer.alloc(W * H * 3), wave = (u, v, n, o) => { const a = u * n, f = (p) => noise(p + o * 17, v * n + o * 5), k = ramp(n - 1, n, a); return mix(f(a), f(a - n), k); }, cloud = (u, v) => 0.5 * wave(u, v, 5, 1) + 0.3 * wave(u, v, 11, 2) + 0.2 * wave(u, v, 23, 3);
  for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 3) { const u = (i + 0.5) / W, v = 1 - (j + 0.5) / H, a = (u - 0.5) * TAU, h = (v - 0.5) * Math.PI, turn = (t) => Math.atan2(Math.sin(a - t), Math.cos(a - t)); let c = h > 0 ? lay(hex('#efe6d6'), hex('#a9bccb'), ramp(0, 1.2, h) ** 0.7) : hex('#a89a86'); if (h > 0) { c = lay(c, hex('#ffffff'), 0.6 * ramp(0.45, 0.62, cloud(u, v)) * ramp(1.4, 0.7, h)); c = lay(c, hex('#fff6e4'), ramp(0.6, 0.06, len(turn(-2.1) * Math.cos(h), h - 0.6))); } const wall = 0.34 + 0.12 * Math.cos(a) + 0.02 * Math.sin(a * 7); if (h < wall && h > -0.28) c = lay(lay(hex('#cbbfae'), hex('#9c8d7a'), ramp(-0.3, 0.3, -h)), hex('#6d5d4e'), 0.5 * ramp(0.05, 0.02, Math.abs(turn(0.35)) - 0.11)); const leaf = wave(u, v * 1.6, 30, 7) + 0.6 * wave(u, v * 1.6, 60, 8); if (h > 0.5 && Math.abs(turn(0.7)) < 1.1) c = lay(c, lay(hex('#59603f'), hex('#8c9268'), wave(u, v, 70, 9)), ramp(0.7, 0.85, leaf) * ramp(1.1, 0.7, Math.abs(turn(0.7)))); for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q])); }
  const i = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 88 }).toFile(path.join(ROOT, 'app', 'assets', 'hdri', 'dhulai.jpg')); console.log(`dhulai.jpg ${Math.round(i.size / 1024)} KB`);
}
