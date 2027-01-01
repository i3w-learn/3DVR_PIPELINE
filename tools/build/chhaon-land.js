#!/usr/bin/env node
/**
 * Paints the ground of the village of "Trees around us" from its plan (app/src/builders/chhaon-gaon.js).
 *
 *   node tools/build/chhaon-land.js    writes app/assets/textures/chhaon_zameen.webp (colour of the ground from above, 96 m wide), chhaon_raah.webp (where bare earth
 *                                      lies), chhaon_ghaas.webp (grass from near, own work) and chhaon_mitti.webp (earth from near, from "dirt_floor", Poly Haven, CC0)
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';
import { HALF, HUTS, KINDS, cloud, grain, laneR, pondR, spoke, spotOf, treeAt } from '../../app/src/builders/chhaon-gaon.js';
import { chance, clamp01, hex, blend, mix, ramp } from './chhaon-leaf.js';

const N = 1024, WIDE = 96, map = Buffer.alloc(N * N * 3), bare = Buffer.alloc(N * N * 3), feet = KINDS.map((k) => [k, ...treeAt(k)]), homes = HUTS.map(([d, r]) => spotOf(d, r));
const GRASS = [hex('#6f7f3a'), hex('#7f8a40'), hex('#5b6e30'), hex('#9a9550')], EARTH = [hex('#b58d62'), hex('#c6a276'), hex('#a07a50')], FIELD = [hex('#66793a'), hex('#a8924a'), hex('#727f42'), hex('#86694a'), hex('#5a7038'), hex('#9a8f52')];
const BIG = { mango: 3.0, neem: 2.9, banyan: 5.0, coconut: 1.4, banana: 1.4, peepal: 2.6 };
for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
  const x = ((i + 0.5) / N - 0.5) * WIDE, z = ((j + 0.5) / N - 0.5) * WIDE, r = Math.hypot(x, z), a = Math.atan2(x, -z), n1 = cloud(x * 0.35, z * 0.35, 1), n2 = cloud(x * 1.6, z * 1.6, 2), fine = grain(x * 7, z * 7, 3);
  let g = blend(GRASS[0], GRASS[1], ramp(0.35, 0.65, n1)); g = blend(g, GRASS[2], 0.8 * ramp(0.5, 0.75, n2)); g = blend(g, GRASS[3], 0.7 * ramp(0.62, 0.8, cloud(x * 0.9 + 20, z * 0.9, 4)));
  let e = blend(EARTH[0], EARTH[1], ramp(0.35, 0.7, n2)); e = blend(e, EARTH[2], 0.5 * ramp(0.55, 0.75, n1));
  /* the lane with its two worn tracks, bare earth round the feet of the trees, before the houses, at the water */
  const off = Math.abs(r - laneR(a)), wob = 0.5 * (n2 - 0.5) + 0.25 * (fine - 0.5); let way = 0, d = ramp(0.16, -0.16, off - HALF + wob * 0.9); const mid = ramp(0.27, 0.08, off) * 0.85 * ramp(0.42, 0.62, n2); d = Math.max(0, d - mid); { const [e0, h0] = spoke(x, z), s0 = ramp(0.2, -0.16, e0 - h0 + wob * 0.8) * (1 - 0.75 * ramp(0.24, 0.04, e0) * ramp(0.35, 0.6, n2)); if (r > 10) { d = Math.max(d, s0 * 0.96); way = s0; } }
  const rut = Math.exp(-(((off - 0.5 + 0.12 * (n2 - 0.5)) / 0.13) ** 2)); let dark = 1 - 0.24 * rut * (0.6 + 0.8 * n1); for (const [k, X, Z] of feet) { const q = Math.hypot(x - X, z - Z), R = BIG[k]; d = Math.max(d, 0.9 * ramp(R * 0.72, R * 0.3, q + wob * 1.6)); dark *= mix(1, k === 'coconut' ? 0.82 : 0.64, ramp(R * 1.12, R * 0.35, q + 0.4 * wob)); }
  for (const [X, Z] of homes) d = Math.max(d, ramp(5.2, 3.6, Math.hypot(x - X, z - Z) + wob * 1.6));
  d = Math.max(d, ramp(3.0, 2.2, Math.hypot(x - 0.0, (z - 8.4) * 1.1) + wob * 2) * 0.0); const p = pondR(a); d = Math.max(d, ramp(0.75, 0.15, r - p + wob)); dark *= mix(0.55, 1, ramp(-0.35, 0.35, r - p + 0.3 * wob));
  let c = blend(g, e, d); if (r > 25) { /* fields with low banks between them */ const A = a / (Math.PI * 2) + 0.5, ring = Math.floor((r - 25) / 7.5), s = 16 + ring * 3, q = A * s + ring * 0.37, id = Math.floor(q), u = Math.abs(q - id - 0.5) * 2, v = Math.abs((((r - 25) / 7.5) % 1) - 0.5) * 2, bank = Math.max(ramp(0.9, 0.97, u), ramp(0.86, 0.94, v)); let f = FIELD[Math.floor(grain(id * 3.7, ring * 5.3, 9) * 5.99)]; f = f.map((w) => w * (0.94 + 0.1 * n1 + 0.13 * Math.sin((id % 2 ? x + 0.3 * z : z + 0.3 * x) * 5.2))); f = blend(f, GRASS[2], bank); f = blend(f, e, way); c = blend(c, f, ramp(25, 26.2, r + n2)); }
  const o = (j * N + i) * 3; for (let k = 0; k < 3; k += 1) map[o + k] = Math.round(255 * clamp01(c[k] * dark * (0.96 + 0.08 * fine))); bare[o] = bare[o + 1] = bare[o + 2] = Math.round(255 * clamp01(d * (r < 26 ? 1 : 0)));
}
await sharp(map, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 82, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'chhaon_zameen.webp')); await sharp(bare, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 74, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'chhaon_raah.webp'));

/* grass from right above: thousands of short blades, each a little lighter than what lies under it; grey, its mean in the middle: the big picture has the colour */
const G = 512, lum = new Float32Array(G * G).fill(0.3), r = chance(5); for (let b = 0; b < 15000; b += 1) { const k = b / 15000, x0 = r() * G, y0 = r() * G, a = r() * Math.PI * 2, L = mix(9, 24, r()), bend = (r() - 0.5) * 1.2, l0 = mix(0.26, 0.62, k ** 1.3) * mix(0.8, 1.2, r()), w = mix(0.8, 1.7, r()); for (let s = 0; s < L; s += 0.6) { const t = s / L, A = a + bend * t, x = x0 + Math.cos(A) * s, y = y0 + Math.sin(A) * s, R = w * (1 - t * 0.8); for (let e = -2; e <= 2; e += 1) { const X = Math.round(x - Math.sin(A) * e), Y = Math.round(y + Math.cos(A) * e), q = clamp01(R + 0.5 - Math.abs(e)); if (q <= 0) continue; const o = (((Y % G) + G) % G) * G + (((X % G) + G) % G); lum[o] = mix(lum[o], l0 * mix(0.75, 1.25, t) * (e === 0 ? 1.08 : 0.95), q); } } }
const even = (l) => { const m = l.reduce((s, v) => s + v, 0) / l.length; return l.map((v) => (v / m) * 0.5); }, save = (l, file) => sharp(Buffer.from(Uint8Array.from([...l].flatMap((v) => { const q = Math.round(255 * clamp01(v)); return [q, q, q]; }))), { raw: { width: G, height: G, channels: 3 } }).webp({ quality: 78, effort: 5 }).toFile(path.join(TEXTURES_DIR, file));
await save(even(lum), 'chhaon_ghaas.webp');
{ const src = await sharp(path.join(ROOT, 'raw/textures/chhaon/dirt_floor_Diffuse.jpg')).resize(G, G).greyscale().raw().toBuffer(), l = Float32Array.from(src.subarray(0, G * G), (v) => v / 255), m = l.reduce((s, v) => s + v, 0) / l.length; await save(l.map((v) => 0.5 + (v - m) * 0.9), 'chhaon_mitti.webp'); }
console.log('chhaon_zameen, chhaon_raah, chhaon_ghaas, chhaon_mitti');
