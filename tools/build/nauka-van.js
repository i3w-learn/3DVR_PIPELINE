#!/usr/bin/env node
/**
 * Paints the trees of "Three-letter words" leaf by leaf, out of numbers.
 *
 *   node tools/build/nauka-van.js      writes app/assets/textures/nauka_van.webp
 *
 * Above: four single trees with trunks (a broad mango, a round neem, a tall one, a small bent one). Below: a wood that repeats, crown behind crown, with paler
 * air between them. Light falls from above on the left. app/src/builders/nauka-tat.js sets them up and gives them the colour of the hour (`VAN`).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { some, noise } from './nauka-paint.js';

const TAU = Math.PI * 2, clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const W = 2048, WALL = 640, TREE = 896, H = WALL + TREE, px = new Float32Array(W * H * 4);
/** y grows upward; `wrap`: goes on at the other side. */
const lay = (x, y, k, c, wrap, box) => { if (k <= 0) return; if (wrap) x = ((x % W) + W) % W; else if (x < box[0] || x >= box[1]) return; if (y < box[2] || y >= box[3]) return; const o = ((H - 1 - y) * W + x) * 4, a = clamp01(k); for (let q = 0; q < 3; q += 1) px[o + q] = px[o + 3] < 0.01 ? c[q] : mix(px[o + q], c[q], a); px[o + 3] = Math.max(px[o + 3], a); };
/** One leaf: a small pointed oval. */
const leaf = (cx, cy, r, a, c, wrap, box) => { const ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(r + 1); for (let j = -R; j <= R; j += 1) for (let i = -R; i <= R; i += 1) { const u = (i * ca + j * sa) / r, v = (-i * sa + j * ca) / (r * 0.44), d = Math.abs(u) ** 1.7 + v * v; if (d < 1.25) lay(Math.round(cx) + i, Math.round(cy) + j, (1.25 - d) * r * 0.5, v > 0 ? c : c.map((q) => q * 0.88), wrap, box); } };
/** A crown: round clumps [x, y, z, r], far ones first; every clump is covered with leaves that look outward. */
function crown(clumps, { size = 7, seed = 1, dark, mid, light, wrap = false, box, air = null }) {
  clumps.sort((a, b) => a[2] - b[2]); clumps.forEach(([x, y, z, r], n) => {
    const deep = clamp01(0.5 + z * 0.5), paint = (l) => { let c = l < 0.5 ? dark.map((v, q) => mix(v, mid[q], l * 2)) : mid.map((v, q) => mix(v, light[q], l * 2 - 1)); if (air) c = c.map((v, q) => mix(v, air[q], air[3] * (1 - deep))); return c; };
    /* the shade within */ for (let j = -Math.ceil(r); j <= r; j += 1) for (let i = -Math.ceil(r); i <= r; i += 1) { const d = Math.hypot(i, j) / (r * 0.86); if (d < 1) lay(Math.round(x) + i, Math.round(y) + j, (1 - d) * 5, paint(0.10 + 0.12 * clamp01(j / r)), wrap, box); }
    const many = Math.round((r * r * 4.4) / (size * size)); for (let i = 0; i < many; i += 1) { const e = Math.sqrt((i + 0.5) / many) * 1.04, order = 1 - i / many, a = i * 2.39996 + n, q = e * (0.93 + 0.14 * some(i, n, seed)), u = Math.cos(a) * q, v = Math.sin(a) * q, w = Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v))); void order; const l = clamp01(0.40 + 0.34 * (-0.42 * u + 0.80 * v + 0.42 * w) + 0.13 * deep - 0.16 * clamp01(-v) + 0.26 * (some(i, n, seed + 2) - 0.5)); leaf(x + u * r, y + v * r, size * mix(0.75, 1.3, some(i, n, seed + 3)), Math.atan2(v - 0.35, u) + 0.9 * (some(i, n, seed + 4) - 0.5), paint(l), wrap, box); }
  });
}
const G = { dark: [0.09, 0.17, 0.08], mid: [0.27, 0.40, 0.15], light: [0.62, 0.70, 0.30] };
/* the wood: three rows, the far ones paler */ { const box = [0, W, 0, WALL], rows = [[15, 330, 455, 74, 100, 0.80, 0], [15, 215, 330, 74, 104, 0.44, 40], [17, 95, 190, 66, 96, 0.0, 80]]; rows.forEach(([n, lo, hi, r0, r1, haze, s], row) => { for (let i = 0; i < n; i += 1) { const cx = (i + 0.55 * some(i, 1, s)) * (W / n), top = mix(lo, hi, some(i, 2, s)), R = mix(r0, r1, some(i, 3, s)), m = 7, list = []; for (let q = 0; q < m; q += 1) { const a = (q / m) * TAU + some(i, 4, s), e = q === 0 ? 0 : 0.72; list.push([cx + Math.cos(a) * R * e * 1.05, top + Math.sin(a) * R * e * 0.72, q === 0 ? 0.55 : -Math.sin(a) * 0.6 + 0.3 * (some(q, i, s) - 0.5), R * mix(0.50, 0.68, some(q, i, s + 1))]); } list.push([cx, top - R * 0.9, -0.9, R * 0.9]); crown(list, { size: 7.5, seed: s + i, ...G, wrap: true, box, air: [0.50, 0.60, 0.46, haze] }); if (haze) for (const c of list) void c; } if (row < 2) { /* air rises between the rows */ const upto = row ? 250 : 400; for (let y = 0; y < upto; y += 1) for (let x = 0; x < W; x += 1) { const o = ((H - 1 - y) * W + x) * 4, k = (row ? 0.55 : 0.6) * ease(1 - y / upto) * (0.75 + 0.5 * noise(x / W, y / WALL, 12, 5, 7)); if (px[o + 3] < 0.01) { px[o] = 0.44; px[o + 1] = 0.54; px[o + 2] = 0.40; px[o + 3] = 1; } else for (let q = 0; q < 3; q += 1) px[o + q] = mix(px[o + q], [0.50, 0.60, 0.46][q], k); } } });
  for (let i = 0; i < 70; i += 1) crown([[(i + some(i, 1, 9)) * (W / 70), 14 + 26 * some(i, 2, 9), 0.3, mix(30, 54, some(i, 3, 9))]], { size: 6.5, seed: 300 + i, dark: [0.08, 0.15, 0.07], mid: [0.22, 0.34, 0.12], light: [0.50, 0.60, 0.24], wrap: true, box }); }
/* four trees */ const bark = (pts, r0, r1, box, s) => { for (let k = 0; k <= 1; k += 0.0007) { const n = pts.length - 1, a = Math.min(n - 1e-6, k * n), i = Math.floor(a), t = ease(a - i), x = mix(pts[i][0], pts[i + 1][0], t), y = mix(pts[i][1], pts[i + 1][1], a - i), r = mix(r0, r1, k ** 0.7) * (1 + 0.55 * Math.max(0, 1 - k * 9)); for (let q = -Math.ceil(r); q <= r; q += 1) { const u = q / r, l = 0.52 - 0.34 * u + 0.30 * (noise((x + q) / 60, y / 340, 20, 16, s) - 0.5); lay(Math.round(x + q), Math.round(y), (1 - Math.abs(u)) * r, [0.36, 0.27, 0.19].map((v) => v * mix(0.35, 1.5, clamp01(l))), false, box); } } };
const tree = (n, trunk, limbs, clumps, size) => { const x0 = n * 512, box = [x0 + 2, x0 + 510, WALL + 2, H - 1], at = ([x, y]) => [x0 + 256 + x, WALL + 4 + y]; const far = clumps.filter((c) => c[2] < 0), near = clumps.filter((c) => c[2] >= 0), put = (l, s) => crown(l.map(([x, y, z, r]) => [...at([x, y]), z, r]), { size, seed: n * 50 + s, ...G, box }); put(far, 1); bark(trunk.map(at), 22, 10, box, n); for (const l of limbs) bark(l.map(at), 11, 5, box, n + 5); put(near, 9); };
const round = (cx, cy, rx, ry, m, r, s) => Array.from({ length: m }, (_, i) => { const a = (i / m) * TAU * 1.618 * 4, e = Math.sqrt((i + 0.5) / m), z = some(i, 5, s) * 1.6 - 0.7; return [cx + Math.cos(a) * rx * e, cy + Math.sin(a) * ry * e, z - 0.3 * Math.sin(a) * e, r * mix(0.8, 1.15, some(i, 6, s))]; });
tree(0, [[0, 0], [-6, 130], [8, 300]], [[[0, 180], [-70, 290], [-130, 380]], [[4, 200], [80, 300], [130, 400]]], round(0, 520, 172, 190, 30, 66, 1), 7);
tree(1, [[0, 0], [10, 220], [0, 420]], [[[6, 260], [-60, 380], [-90, 470]], [[4, 300], [70, 420], [90, 500]]], round(0, 610, 140, 190, 24, 62, 2), 6.5);
tree(2, [[0, 0], [-14, 260], [10, 560]], [[[-6, 330], [-70, 430], [-100, 520]], [[0, 420], [60, 520], [90, 600]]], [...round(6, 700, 112, 130, 15, 54, 3), ...round(-92, 540, 62, 48, 6, 42, 4), ...round(100, 590, 58, 46, 6, 40, 5)], 6);
tree(3, [[-60, 0], [-40, 130], [10, 260], [40, 330]], [[[-30, 160], [-90, 260], [-120, 330]]], [...round(60, 440, 130, 110, 18, 58, 6), ...round(-110, 380, 70, 60, 8, 48, 7)], 7);
/* no pale edge where a leaf ends */ const out = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const o = (y * W + x) * 4, a = px[o + 3]; for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(a > 0.01 ? px[o + q] : [0.20, 0.30, 0.12][q])); out[o + 3] = Math.round(255 * clamp01(a)); }
const file = path.join(TEXTURES_DIR, 'nauka_van.webp'); await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 80, alphaQuality: 90, smartSubsample: true, effort: 5 }).toFile(file); console.log('van', Math.round((await fs.stat(file)).size / 1024), 'KB');
