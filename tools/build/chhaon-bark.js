#!/usr/bin/env node
/**
 * The skins of "Trees around us": bark of each tree, thatch and mud wall, one above the other on two long pictures that the lesson reads as a pile of layers.
 *
 *   node tools/build/chhaon-bark.js     writes app/assets/textures/chhaon_bark.webp (colour) and chhaon_barkshape.webp (slope to the side, slope along, height)
 *
 * The photographs (Poly Haven, CC0) lie in raw/textures/chhaon/ and are not in git: see raw/textures/chhaon.meta.json. The stem of the banana plant and the
 * skin of the fruit are worked out from numbers.
 */
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, TEXTURES_DIR } from '../lib/paths.js';
import { blend, clamp, clamp01, cloud, hex, mix, noise, ramp } from './chhaon-leaf.js';

const N = 768, H = 384, FROM = path.join(ROOT, 'raw/textures/chhaon'), n3 = (v) => clamp(Math.round(v), 0, 255);
/** The ringed stem of the palm has deep black cuts at its left side: only the clean part is taken, its two halves mirrored so that it goes round without a seam. */
const raw = async (f, s) => { let p = sharp(path.join(FROM, f)).removeAlpha().toColourspace('srgb'); if (!f.startsWith('palm')) return p.resize(s, s).raw().toBuffer(); const half = await p.extract({ left: 440, top: 0, width: 512, height: 1024 }).resize(s / 2, s, { fit: 'fill' }).raw().toBuffer(), o = Buffer.alloc(s * s * 3), turn = f.includes('_nor_'); for (let j = 0; j < s; j += 1) for (let i = 0; i < s; i += 1) { const m = i < s / 2 ? i : s - 1 - i; for (let c = 0; c < 3; c += 1) { const v = half[(j * (s / 2) + m) * 3 + c]; o[(j * s + i) * 3 + c] = turn && c === 0 && i >= s / 2 ? 255 - v : v; } } return o; };
/** name of the photograph, how much of its own colour stays, the colour it goes to (its mean), contrast. */
const LAYERS = [
  ['japanese_camphor_bark', 0.55, '#7d6a55', 1.05], ['bark_willow_02', 0.6, '#75634f', 1.0], ['japanese_zelkova_bark', 0.22, '#978a77', 0.95], ['palm_tree_bark', 0.6, '#9a8c7a', 1.1], 'banana', ['japanese_sycamore', 0.3, '#ad9f86', 0.5], 'skin', ['thatch_roof_angled', 0.3, '#a98a58', 1.0], ['dirt_floor', 0.55, '#c79a6a', 0.7],
];
const near = (f) => { /* the same at the left and the right, above and below */ const w = 0.12; return (u, v) => { const a = f(u, v), k = u < w ? 0.5 * (1 - u / w) : u > 1 - w ? 0.5 * (1 - (1 - u) / w) : 0, b = k ? f(u < w ? u + 1 : u - 1, v) : a, c = a.map((q, i) => mix(q, b[i], k)), m = v < w ? 0.5 * (1 - v / w) : v > 1 - w ? 0.5 * (1 - (1 - v) / w) : 0; if (!m) return c; const d = f(u, v < w ? v + 1 : v - 1); return c.map((q, i) => mix(q, d[i], m)); }; };
/** Leaf sheaths wound round each other: smooth, upright fibres, green to straw, wine-brown and dry at the edges. Gives r, g, b, height. */
const banana = near((u, v) => { const wave = 0.05 * Math.sin(v * 3 + 1) + 0.03 * cloud(u * 2, v * 3, 4), q = (u + wave + v * 0.12) * 4, f = q - Math.floor(q), own = noise(Math.floor(q) * 5.1 + 40, 3, 7), fib = noise(u * 210, v * 5, 5) * 0.6 + noise(u * 90, v * 3, 6) * 0.4, blot = ramp(0.52, 0.8, cloud(u * 5 + 7, v * 3.2, 15, 4)), dry = ramp(0.86, 0.99, f) * (0.5 + 0.5 * noise(v * 9, 2, 3)); let c = blend(hex('#8f9c4c'), hex('#b9b366'), own * 0.7 + 0.3 * cloud(u * 3, v * 2, 9)); c = blend(c, hex('#6d8a3e'), 0.45 * ramp(0.4, 0.8, cloud(u * 3 + 3, v * 1.6, 19))); c = blend(c, hex('#6b4636'), 0.62 * blot); c = blend(c, hex('#9a7a4c'), dry * 0.8); c = c.map((e) => e * (0.86 + 0.24 * fib) * (1 - 0.42 * ramp(0.07, 0, f))); return [...c, 0.45 + 0.35 * f - 0.3 * ramp(0.06, 0, f) + 0.08 * fib]; });
/** Skin of fruit: nearly white, so that its own colour is seen; small pale points and a soft unevenness. */
const skin = near((u, v) => { const x = u * 46, y = v * 46, i = Math.floor(x), j = Math.floor(y); let d = 9; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const X = i + a, Y = j + b; d = Math.min(d, Math.hypot(X + noise(X * 3.3, Y * 7.7, 1) - x, Y + noise(X * 5.9, Y * 2.1, 2) - y) / (0.5 + 0.9 * noise(X * 9.1, Y * 4.7, 3))); } const p = 1 - ramp(0.06, 0.17, d), s = 0.86 + 0.13 * cloud(u * 6, v * 6, 3) - 0.03 * noise(u * 160, v * 160, 8), c = [s, s, s * 0.98].map((e) => Math.min(1, e + 0.13 * p)); return [...c, 0.5 + 0.06 * cloud(u * 9, v * 9, 5)]; });

const colour = [], shape = [];
for (const L of LAYERS) {
  const A = Buffer.alloc(N * N * 3), B = Buffer.alloc(H * H * 3);
  if (typeof L === 'string') { const f = L === 'banana' ? banana : skin, high = new Float32Array(H * H); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) f(i / N, 1 - j / N).slice(0, 3).forEach((v, c) => { A[(j * N + i) * 3 + c] = n3(255 * clamp01(v)); }); for (let j = 0; j < H; j += 1) for (let i = 0; i < H; i += 1) high[j * H + i] = f(i / H, 1 - j / H)[3]; const at = (i, j) => high[((j + H) % H) * H + ((i + H) % H)]; for (let j = 0; j < H; j += 1) for (let i = 0; i < H; i += 1) { const o = (j * H + i) * 3; B[o] = n3(127.5 - 127.5 * clamp((at(i + 1, j) - at(i - 1, j)) * 4, -0.8, 0.8)); B[o + 1] = n3(127.5 + 127.5 * clamp((at(i, j + 1) - at(i, j - 1)) * 4, -0.8, 0.8)); B[o + 2] = n3(255 * high[j * H + i]); } }
  else { const [name, own, to, hard] = L, d = await raw(`${name}_Diffuse.jpg`, N), ao = await raw(`${name}_AO.jpg`, N), no = await raw(`${name}_nor_gl.jpg`, H), di = await raw(`${name}_Displacement.jpg`, H), mean = [0, 0, 0], T = hex(to).map((v) => v * 255); for (let i = 0; i < d.length; i += 3) for (let c = 0; c < 3; c += 1) mean[c] += d[i + c] / (N * N); const grey = (mean[0] + mean[1] + mean[2]) / 3; for (let i = 0; i < d.length; i += 3) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3, k = mix(1, ao[i] / 255, 0.6); for (let c = 0; c < 3; c += 1) { const a = d[i + c] / mean[c], b = l / grey; A[i + c] = n3(T[c] * k * 1.1 * Math.max(0.12, 1 + (mix(b, a, own) - 1) * hard)); } } for (let i = 0; i < no.length; i += 3) { B[i] = no[i]; B[i + 1] = no[i + 1]; B[i + 2] = di[i]; } }
  colour.push(A); shape.push(B);
}
for (const [file, list, s, q] of [['chhaon_bark.webp', colour, N, 74], ['chhaon_barkshape.webp', shape, H, 80]]) { const f = await sharp(Buffer.concat(list), { raw: { width: s, height: s * list.length, channels: 3 } }).webp({ quality: q, effort: 5 }).toFile(path.join(TEXTURES_DIR, file)); console.log(file, (f.size / 1024).toFixed(0), 'KB'); }
