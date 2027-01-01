#!/usr/bin/env node
/**
 * Paints the plain tiles of "Three-letter words" out of numbers; every tile repeats without a seam.
 *
 *   node tools/build/nauka-paint.js [name,name]      writes app/assets/textures/nauka_<name>.webp
 *
 * door: all that is far, once round the child: hills (soft), woods with palms, a white temple (r how light, g how far in the haze, b how green, alpha).
 * khaal: the plates of a crocodile's skin (r, g their lean, b how high).
 * lakdi: the grain of wood (r fine lines, g broad bands, b pores); boond: drops of water on lacquer (r, g the lean of a drop, b where there is one).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const TAU = Math.PI * 2, clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const some = (x, y, s = 0) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483629)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Soft noise that repeats after `nx`, `ny` cells; u, v from 0 to 1. */
export const noise = (u, v, nx, ny, s) => { const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j), at = (p, q) => some(((p % nx) + nx) % nx, ((q % ny) + ny) % ny, s); return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); };
export const cloud = (u, v, nx, ny, s, n = 4) => { let a = 0, k = 0.5, t = 0; for (let i = 0; i < n; i += 1) { a += k * noise(u, v, nx << i, ny << i, s + i); t += k; k *= 0.5; } return a / t; };

const tiles = {
  lakdi: { n: 512, fn(u, v) { const bend = 0.055 * (cloud(u, v, 2, 3, 5, 3) - 0.5) + 0.012 * Math.sin(TAU * (u + 0.3 * Math.sin(TAU * v))), w = v + bend, band = 0.5 + 0.5 * Math.sin(TAU * (w * 7 + 1.4 * cloud(u, v, 1, 5, 9, 2))), fine = cloud(u, w - Math.floor(w), 4, 96, 21, 2), pore = noise(u, w - Math.floor(w), 26, 190, 33); return [mix(fine, band, 0.35), ease(band), 1 - ease((pore - 0.78) / 0.12) * ease((noise(u, v, 6, 20, 41) - 0.35) / 0.3)]; } },
  /* skin of a crocodile: rounded plates in rows, each a little domed, some split in two; r, g the lean, b how high */
  khaal: { n: 512, make(n) {
    const rows = 14, h = new Float32Array(n * n), hue = new Float32Array(n * n); for (let j = 0; j < n; j += 1) { for (let i = 0; i < n; i += 1) { const u = i / n, v = j / n + 0.012 * (cloud(u, j / n, 5, 5, 3, 2) - 0.5), r = Math.floor(((v % 1) + 1) % 1 * rows), fy = (((v % 1) + 1) % 1) * rows - r; let x = u * n, best = 9, id = 0; void x; const many = 11 + (r % 3), sh = some(r, 5, 9); for (let k = -1; k <= many; k += 1) { const a = (k + sh + 0.28 * (some(((k % many) + many) % many, r, 11) - 0.5)) / many, b = (k + 1 + sh + 0.28 * (some((((k + 1) % many) + many) % many, r, 11) - 0.5)) / many; for (const o of [-1, 0, 1]) { const c = (a + b) / 2 + o, w = (b - a) / 2, dx = Math.abs(u - c) / w, dy = Math.abs(fy - 0.5) / 0.5, q = (dx ** 3.2 + dy ** 3.2) ** (1 / 3.2); if (q < best) { best = q; id = (((k % many) + many) % many) * 31 + r; } } } const e = clamp01((1.0 - best) / 0.30); h[j * n + i] = (0.6 * Math.sqrt(1 - (1 - e) ** 2) + 0.4 * clamp01(1 - best * best)) + 0.10 * (cloud(u, j / n, 40, 40, 17, 2) - 0.5); hue[j * n + i] = some(id, 3, 5); } }
    return (i, j) => { const g = (a, b) => h[((b + n) % n) * n + ((a + n) % n)], dx = (g(i + 1, j) - g(i - 1, j)) * 3.2, dy = (g(i, j + 1) - g(i, j - 1)) * 3.2; return [0.5 - 0.5 * Math.max(-1, Math.min(1, dx)), 0.5 - 0.5 * Math.max(-1, Math.min(1, dy)), clamp01(0.86 * g(i, j) + 0.14 * hue[j * n + i])]; };
  } },
  boond: { n: 512, make(n) {
    const h = new Float32Array(n * n), on = new Float32Array(n * n), put = (cx, cy, r, tall, k) => { const R = Math.ceil(r * tall * 1.4 * n); for (let j = -R; j <= R; j += 1) for (let i = -R; i <= R; i += 1) { const x = i / n, y = j / n, e = y > 0 ? tall : 1, wob = 1 + 0.08 * Math.sin(3 * Math.atan2(y, x) + k), d = Math.hypot(x, y / e) / (r * wob); if (d >= 1) continue; const o = ((((cy * n) | 0) + j + 4 * n) % n) * n + ((((cx * n) | 0) + i + 4 * n) % n), dome = Math.sqrt(1 - d * d) * r; if (dome > h[o]) h[o] = dome; on[o] = 1; } };
    const list = []; for (let i = 0; i < 900 && list.length < 150; i += 1) { const r = i < 60 ? mix(0.017, 0.03, some(i, 1, 7)) : mix(0.005, 0.014, some(i, 2, 7)), x = some(i, 3, 7), y = some(i, 4, 7), gap = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 1 - d); }; if (list.some((q) => Math.hypot(gap(q[0], x), gap(q[1], y)) < (q[2] + r) * 1.5)) continue; list.push([x, y, r]); put(x, y, r, 1 + 0.35 * some(i, 5, 7), i); }
    return (i, j) => { const g = (a, b) => h[((b + n) % n) * n + ((a + n) % n)], dx = (g(i + 1, j) - g(i - 1, j)) * n / 2, dy = (g(i, j + 1) - g(i, j - 1)) * n / 2; return [0.5 - clamp01(Math.abs(dx) / 2.4) * Math.sign(dx) * 0.5, 0.5 - clamp01(Math.abs(dy) / 2.4) * Math.sign(dy) * 0.5, on[j * n + i]]; };
  } },
};
/** What is far: hills, woods, palms, a little temple; each thing painted over the last, from far to near. */
async function door() {
  const W = 4096, H = 320, px = new Float32Array(W * H * 4), lay = (x, y, k, l, far, green) => { if (y < 0 || y >= H || k <= 0) return; const o = (y * W + ((x % W) + W) % W) * 4, a = clamp01(k); px[o] = mix(px[o], l, a); px[o + 1] = mix(px[o + 1], far, a); px[o + 2] = mix(px[o + 2], green, a); px[o + 3] = Math.max(px[o + 3], a); };
  const ridge = (n, s, lo, hi) => (x) => mix(lo, hi, cloud(x / W, 0.37, n, 1, s, 4));
  /* the hills */ for (const [f, far, l] of [[ridge(5, 11, 40, 190), 0.96, 0.62], [ridge(7, 12, 34, 140), 0.8, 0.55]]) for (let x = 0; x < W; x += 1) { const top = f(x); for (let y = 0; y < top; y += 1) lay(x, y, (top - y) / 3, l + 0.12 * (cloud(x / W, y / H, 60, 6, 13, 3) - 0.5) + 0.05 * (y / top), far, 0.55); }
  /* crowns: heaps of round clumps, light from above on the left */ const clump = (cx, cy, r, far, base, s) => { for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y += 1) for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x += 1) { const u = (x - cx) / r, v = (y - cy) / r, d = Math.hypot(u, v) + 0.22 * (noise(x / 64, y / 64, 11, 11, s) - 0.5); if (d > 1.02) continue; lay(x, y, (1.0 - d) * r / 1.6, clamp01(base + 0.20 * (v * 0.8 - u * 0.5) + 0.16 * (noise(x / 64, y / 64, 23, 23, s + 3) - 0.5)), far, 1); } };
  const wood = (n, far, lo, hi, r0, r1, base, s) => { for (let i = 0; i < n; i += 1) { const x = (i + some(i, 1, s)) * (W / n), size = mix(r0, r1, some(i, 2, s) ** 1.6), hill = lo + (hi - lo) * cloud(x / W, 0.1, 9, 1, s, 3), m = 5 + Math.floor(5 * some(i, 3, s)); for (let q = 0; q < m; q += 1) clump(x + (some(i, 10 + q, s) - 0.5) * size * 2.6, hill * 0.35 + size * (0.5 + 1.1 * some(i, 30 + q, s)) * (q === 0 ? 1.3 : 1), size * mix(0.45, 0.8, some(i, 50 + q, s)), far, base + 0.09 * (q / m - 0.5) + 0.06 * (some(i, 70, s) - 0.5), s + q); } for (let x = 0; x < W; x += 1) { const top = 10 + r0 * 0.9 * (0.6 + 0.8 * noise(x / W, 0.5, 90, 1, s)); for (let y = 0; y < top; y += 1) lay(x, y, (top - y) / 2, base - 0.12 + 0.06 * noise(x / W, y / H, 300, 20, s), far, 1); } };
  const palm = (cx, y0, tall, far, s) => { const bend = (some(cx, 5, s) - 0.5) * 26; for (let k = 0; k <= tall; k += 0.5) { const q = k / tall, x = cx + bend * q * q; for (let i = -2; i <= 2; i += 1) lay(Math.round(x + i), Math.round(y0 + k), 1.4 - Math.abs(i) * 0.6, 0.42 - 0.05 * i, far, 0.25); } const X = cx + bend, Y = y0 + tall; for (let f = 0; f < 13; f += 1) { const a = (f / 13) * TAU + some(f, cx, s) * 0.4, L = tall * mix(0.3, 0.42, some(f, 9, s)); for (let k = 0; k <= 1; k += 0.012) { const x = X + Math.cos(a) * L * k, y = Y + Math.sin(a) * L * k * 0.62 + L * 0.28 * k - L * 0.62 * k * k, w = 8.5 * Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.12)); for (let i = -Math.ceil(w); i <= w; i += 1) lay(Math.round(x), Math.round(y - Math.abs(i) * 0.4 + i * 0.2), (w - Math.abs(i)) / 1.5, clamp01(0.46 + 0.2 * Math.sin(a) + 0.12 * (1 - k) - 0.05 * Math.sign(i)), far, 0.95); } } };
  wood(110, 0.62, 10, 60, 14, 30, 0.50, 21); for (let i = 0; i < 16; i += 1) palm((i + some(i, 4, 3)) * 256, 16, mix(60, 105, some(i, 6, 3)), 0.55, 31);
  /* the temple: a round tower that grows thinner, a flag */ { const cx = 2700, y0 = 14; for (let y = 0; y < 118; y += 1) { const q = y / 118, w = q < 0.24 ? 34 : 23 * (1 - ((q - 0.24) / 0.76) ** 2.1) + 1.5; for (let i = -Math.ceil(w); i <= w; i += 1) lay(cx + i, y0 + y, (w - Math.abs(i)) / 1.3, 0.86 - 0.20 * (i / w) - (y % 9 < 2 ? 0.07 : 0) - 0.05 * (Math.abs(i / w) > 0.55 ? 1 : 0), 0.46, 0); } for (let k = 0; k < 20; k += 1) lay(cx, y0 + 118 + k, 1, 0.5, 0.4, 0); }
  wood(74, 0.34, 6, 50, 20, 44, 0.44, 41); for (let i = 0; i < 9; i += 1) palm((i + 0.2 + 0.6 * some(i, 4, 7)) * 455, 10, mix(96, 150, some(i, 6, 7)), 0.28, 51);
  const out = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) for (let q = 0; q < 4; q += 1) out[((H - 1 - y) * W + x) * 4 + q] = Math.round(255 * clamp01(px[(y * W + x) * 4 + q]));
  /* no dark edge where nothing is */ for (let x = 0; x < W; x += 1) { let last = [140, 200, 200]; for (let y = H - 1; y >= 0; y -= 1) { const o = (y * W + x) * 4; if (out[o + 3] > 200) last = [out[o], out[o + 1], out[o + 2]]; else if (out[o + 3] < 200) { out[o] = last[0]; out[o + 1] = last[1]; out[o + 2] = last[2]; } } }
  const file = path.join(TEXTURES_DIR, 'nauka_door.webp'); await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 80, alphaQuality: 90, smartSubsample: true, effort: 5 }).toFile(file); console.log('door', Math.round((await fs.stat(file)).size / 1024), 'KB');
}
const main = process.argv[1]?.endsWith('nauka-paint.js');
if (main) for (const name of (process.argv[2]?.split(',') ?? [...Object.keys(tiles), 'door'])) {
  if (name === 'door') { await door(); continue; }
  const { n, fn, make } = tiles[name], px = make?.(n), out = Buffer.alloc(n * n * 3); for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const c = px ? px(i, j) : fn((i + 0.5) / n, (j + 0.5) / n); for (let q = 0; q < 3; q += 1) out[((n - 1 - j) * n + i) * 3 + q] = Math.round(255 * clamp01(c[q])); }
  const file = path.join(TEXTURES_DIR, `nauka_${name}.webp`); await sharp(out, { raw: { width: n, height: n, channels: 3 } }).webp(name === 'boond' ? { nearLossless: true, quality: 60, effort: 6 } : { quality: 82, effort: 6 }).toFile(file); console.log(name, Math.round((await fs.stat(file)).size / 1024), 'KB');
}
