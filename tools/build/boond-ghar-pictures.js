#!/usr/bin/env node
/**
 * The pictures of the yard of "Save water", painted from numbers: slabs of Kota stone (and how high they lie), limewash, the glazed tiles behind the
 * tap, roof tiles, teak, and what the yard looks like all round (for the light from it and for the shine on wet things).
 *
 *   node tools/build/boond-ghar-pictures.js [name,name]     writes app/assets/textures/boond_floor|floor_n|wall|tiles|tiles_n|wood.webp and app/assets/hdri/boond.jpg
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';
import { TAU, clamp01, dice, len, mix, noise, ramp } from './boond-form.js';

const only = process.argv[2]?.split(','), wants = (n) => !only || only.includes(n);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; }, lit = (c, k) => c.map((v) => v * k), soft = (d, e) => ramp(e, -e, d);
const image = (W, H, data) => sharp(data, { raw: { width: W, height: H, channels: 3 } });
const paint = (W, H, fn) => { const out = Buffer.alloc(W * H * 3); for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 3) { const c = fn((i + 0.5) / W, 1 - (j + 0.5) / H); for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q])); } return image(W, H, out); };
const webp = async (img, name, quality = 84) => { const info = await img.webp({ quality, smartSubsample: true, effort: 5 }).toFile(path.join(TEXTURES_DIR, `boond_${name}.webp`)); console.log(`boond_${name}.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`); };
/** Clouds that repeat: `n` waves across the tile. */
const tiled = (u, v, n, own = 0) => { const a = (u - Math.floor(u)) * n, b = (v - Math.floor(v)) * n, k = ramp(n - 1, n, a), l = ramp(n - 1, n, b), f = (p, q) => noise(p + own * 17, q + own * 5); return mix(mix(f(a, b), f(a - n, b), k), mix(f(a, b - n), f(a - n, b - n), k), l); };
const fbm = (u, v, n, own, deep = 5) => { let s = 0, a = 0.5, all = 0; for (let i = 0; i < deep; i += 1) { s += a * tiled(u, v, n * 2 ** i, own + i); all += a; a *= 0.55; } return s / all; };
/** How high a surface lies becomes the way it looks up. */
const slopes = (W, H, high, strong) => { const all = new Float32Array(W * H); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) all[j * W + i] = high((i + 0.5) / W, 1 - (j + 0.5) / H); const at = (i, j) => all[((j + H) % H) * W + ((i + W) % W)], out = Buffer.alloc(W * H * 3); for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 3) { const x = (at(i - 1, j) - at(i + 1, j)) * strong, y = (at(i, j + 1) - at(i, j - 1)) * strong, l = Math.hypot(x, y, 1); out[o] = 127.5 + (127.5 * x) / l; out[o + 1] = 127.5 + (127.5 * y) / l; out[o + 2] = 127.5 + 127.5 / l; } return image(W, H, out); };

/* Stone slabs, 2.4 m of the yard: five courses of slabs of different length, each with its own colour; the joints are narrow and full of sand. */
{
  const R = dice(11), ROWS = [0, 0.2, 0.42, 0.6, 0.83, 1], CUTS = ROWS.slice(1).map((_, r) => { const n = 3 + (r % 2), l = Array.from({ length: n }, (__, i) => (i + 0.22 * (R() - 0.5) + (r * 0.37)) / n); return l.map((x) => x - Math.floor(x)).sort((a, b) => a - b); });
  const slab = (u, v) => { const wu = u + 0.0022 * (tiled(u, v, 12, 3) - 0.5), wv = v + 0.0022 * (tiled(u, v, 12, 4) - 0.5), y = wv - Math.floor(wv); let r = 0; while (r < 4 && y > ROWS[r + 1]) r += 1; const x = wu - Math.floor(wu), c = CUTS[r]; let k = c.length - 1; for (let i = 0; i < c.length; i += 1) if (x >= c[i]) k = i; if (x < c[0]) k = c.length - 1; const a = c[k], b = c[(k + 1) % c.length], left = (x - a + 1) % 1, right = (b - x + 1) % 1; return { id: r * 9 + k, d: Math.min(left, right, y - ROWS[r], ROWS[r + 1] - y) }; };
  const HUES = ['#a79a82', '#b3a489', '#9b9581', '#ad9a7c', '#a09a88', '#b8a688', '#958f7c', '#a8936f'].map(hex), high = (u, v) => { const s = slab(u, v), e = ramp(0.0005, 0.007, s.d); return 0.7 * e + 0.10 * fbm(u, v, 9, 21 + (s.id % 5)) + 0.02 * tiled(u, v, 170, 9) + 0.05 * Math.sin(s.id * 2.3); };
  if (wants('floor')) { await webp(paint(1024, 1024, (u, v) => { const s = slab(u, v), q = s.id % 5; let c = HUES[(s.id * 5) % HUES.length]; c = lit(c, 0.86 + 0.28 * fbm(u, v, 6, 30 + q)); c = lay(c, hex('#8a7a5e'), 0.32 * ramp(0.52, 0.72, fbm(u, v, 5, 40 + q))); c = lay(c, hex('#cbbb9c'), 0.30 * ramp(0.55, 0.75, fbm(u, v, 14, 47))); c = lit(c, 0.93 + 0.14 * tiled(u, v, 200, 6)); const joint = ramp(0.0045, 0.0015, s.d), sand = lit(hex('#7d6a4e'), 0.75 + 0.5 * tiled(u, v, 90, 8)); return lay(lay(c, lit(c, 0.8), ramp(0.016, 0.002, s.d) * 0.55), sand, joint); }), 'floor', 82); await webp(slopes(1024, 1024, high, 6), 'floor_n', 84); }
}
/* limewash over clay: broad brush marks, a little cloud, hardly a stain */
if (wants('wall')) await webp(paint(768, 768, (u, v) => { const a = fbm(u, v, 3, 1) - 0.5, b = fbm(u + 0.015 * Math.sin(v * TAU * 3), v * 1, 8, 2, 3) - 0.5, d = tiled(u, v, 120, 3) - 0.5, k = 0.93 + 0.17 * a + 0.09 * b + 0.035 * d; return [k, k * (0.985 + 0.02 * a), k * (0.955 + 0.05 * a)]; }), 'wall', 82);
/* glazed tiles, 4 by 4 of 15 cm: white with a blue lotus, every other one plain deep blue-green */
{
  const n = 4, edge = (u, v) => { const x = (u * n) % 1, y = (v * n) % 1; return Math.min(x, 1 - x, y, 1 - y); }, id = (u, v) => Math.floor(u * n) + n * Math.floor(v * n);
  if (wants('tiles')) { await webp(paint(768, 768, (u, v) => { const i = id(u, v), x = ((u * n) % 1) - 0.5, y = ((v * n) % 1) - 0.5, e = edge(u, v), own = 0.94 + 0.1 * noise(i * 3.7, 1.5), cloud = 0.96 + 0.08 * tiled(u, v, 11, 4); let c = hex('#f1ecdc'); const plainOne = (Math.floor(u * n) + Math.floor(v * n)) % 2, BLUE = hex('#1f5f8f'), TEAL = hex('#1d7f86'), OCH = hex('#d99a34');
      if (plainOne) { c = lay(TEAL, hex('#176a74'), 0.6 * tiled(u, v, 9, 7)); const d = len(x, y); c = lay(c, hex('#f1ecdc'), 0.85 * soft(Math.abs(d - 0.3) - 0.012, 0.008)); for (let k = 0; k < 4; k += 1) { const a = (k * TAU) / 4 + TAU / 8, X = x * Math.cos(a) + y * Math.sin(a), Y = -x * Math.sin(a) + y * Math.cos(a); c = lay(c, hex('#f1ecdc'), soft(len((X - 0.14) / 0.1, Y / 0.045) - 1, 0.12)); } c = lay(c, OCH, soft(d - 0.035, 0.01)); }
      else { const a = Math.atan2(y, x), d = len(x, y), petal = 0.31 * (0.42 + 0.58 * Math.abs(Math.cos(a * 4)) ** 0.65), inner = 0.19 * (0.45 + 0.55 * Math.abs(Math.sin(a * 4)) ** 0.7); c = lay(c, BLUE, soft(d - petal, 0.01)); c = lay(c, hex('#8fbcd6'), soft(d - petal + 0.035, 0.01)); c = lay(c, BLUE, soft(d - inner, 0.01)); c = lay(c, OCH, soft(d - 0.05, 0.01)); const q = len(0.5 - Math.abs(x), 0.5 - Math.abs(y)); c = lay(c, BLUE, soft(Math.abs(q - 0.17) - 0.014, 0.008)); c = lay(c, TEAL, soft(q - 0.1, 0.01)); }
      c = lit(c, own * cloud); return lay(c, hex('#b9ab90'), soft(e - 0.014, 0.006)); }), 'tiles', 88); await webp(slopes(512, 512, (u, v) => 0.8 * ramp(0.004, 0.035, edge(u, v)) + 0.05 * tiled(u, v, 13, 5), 3.2), 'tiles_n', 84); }
}
/* old teak, oiled: the grain runs along v */
if (wants('wood')) await webp(paint(512, 512, (u, v) => { const A = hex('#8a5733'), B = hex('#5f381f'), C = hex('#ad774a'), w = u * 6 + 1.5 * (fbm(u, v, 2, 8, 3) - 0.5), ring = 0.5 + 0.5 * Math.sin((w + 0.6 * tiled(u, v, 3, 9)) * TAU), fine = tiled(u, v * 0.125, 64, 10); let c = lay(A, B, 0.7 * ring ** 2); c = lay(c, C, 0.35 * ramp(0.5, 0.9, tiled(u, v, 4, 11))); return lit(c, 0.84 + 0.3 * fine); }), 'wood', 82);
/* what is round the yard: u goes round (the middle is before the child), v from the ground up. The sun stands behind the child's left shoulder. */
if (wants('hdri')) { const img = paint(1024, 512, (u, v) => { const a = (u - 0.5) * TAU, h = (v - 0.5) * Math.PI, turn = (t) => Math.atan2(Math.sin(a - t), Math.cos(a - t)), wall = 0.36 + 0.13 * Math.cos(a) + 0.02 * Math.sin(a * 7); let c; if (h > 0) { c = lay(hex('#dcebf3'), hex('#3f86c9'), ramp(0.0, 1.15, h) ** 0.75); const cl = fbm(u, v * 0.5 + 0.1, 5, 60, 5); c = lay(c, hex('#ffffff'), 0.95 * ramp(0.5, 0.63, cl) * ramp(1.35, 0.7, h)); const sun = len(turn(-2.45) * Math.cos(h), h - 0.95); c = lay(c, hex('#fffaf0'), ramp(0.5, 0.08, sun)); } else c = hex('#a89778'); const W = lay(hex('#e2b67c'), hex('#c98f5c'), ramp(-0.3, 0.3, -h)); if (h < wall && h > -0.28) c = lay(W, hex('#8a6240'), 0.6 * soft(Math.abs(turn(-0.55)) - 0.16, 0.02) * soft(h - 0.2, 0.03)); const tree = len(turn(0.75) / 0.5, (h - 0.62) / 0.34) + 0.5 * (fbm(u, v, 24, 70, 3) - 0.5); c = lay(c, lay(hex('#3d5f22'), hex('#86a53f'), tiled(u, v, 60, 5)), soft(tree - 0.85, 0.08)); if (h <= -0.28) c = lit(lay(hex('#b3aa9c'), hex('#8f887b'), ramp(-0.4, -1.3, h)), 0.9 + 0.15 * fbm(u, v, 20, 80, 3)); return c; }); const info = await img.blur(1.2).jpeg({ quality: 90 }).toFile(path.join(ROOT, 'app', 'assets', 'hdri', 'boond.jpg')); console.log(`hdri/boond.jpg ${Math.round(info.size / 1024)} KB`); }
