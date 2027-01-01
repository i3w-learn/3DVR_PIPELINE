#!/usr/bin/env node
/**
 * The pictures of the square of "Who am I?", painted from numbers: the paving of small stones laid in arcs (and how high they lie), and what the square looks
 * like all round (for the light from it and for the shine in brass and eyes).
 *
 *   node tools/build/chowk-pictures.js [name,name]     writes app/assets/textures/chowk_floor.webp, chowk_floor_n.webp, chowk_leaves.webp and app/assets/hdri/chowk.jpg
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';
import { TAU, clamp01, len, mix, noise, ramp } from './chowk-form.js';

const only = process.argv[2]?.split(','), wants = (n) => !only || only.includes(n);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; }, lit = (c, k) => c.map((v) => v * k), soft = (d, e) => ramp(e, -e, d);
const image = (W, H, data) => sharp(data, { raw: { width: W, height: H, channels: 3 } });
const paint = (W, H, fn) => { const out = Buffer.alloc(W * H * 3); for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 3) { const c = fn((i + 0.5) / W, 1 - (j + 0.5) / H); for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q])); } return image(W, H, out); };
const webp = async (img, name, quality = 84) => { const info = await img.webp({ quality, smartSubsample: true, effort: 5 }).toFile(path.join(TEXTURES_DIR, `chowk_${name}.webp`)); console.log(`chowk_${name}.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`); };
const tiled = (u, v, n, own = 0) => { const a = (u - Math.floor(u)) * n, b = (v - Math.floor(v)) * n, k = ramp(n - 1, n, a), l = ramp(n - 1, n, b), f = (p, q) => noise(p + own * 17, q + own * 5); return mix(mix(f(a, b), f(a - n, b), k), mix(f(a, b - n), f(a - n, b - n), k), l); };
const fbm = (u, v, n, own, deep = 5) => { let s = 0, a = 0.5, all = 0; for (let i = 0; i < deep; i += 1) { s += a * tiled(u, v, n * 2 ** i, own + i); all += a; a *= 0.55; } return s / all; };
const slopes = (W, H, high, strong) => { const all = new Float32Array(W * H); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) all[j * W + i] = high((i + 0.5) / W, 1 - (j + 0.5) / H); const at = (i, j) => all[((j + H) % H) * W + ((i + W) % W)], out = Buffer.alloc(W * H * 3); for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 3) { const x = (at(i - 1, j) - at(i + 1, j)) * strong, y = (at(i, j + 1) - at(i, j - 1)) * strong, l = Math.hypot(x, y, 1); out[o] = 127.5 + (127.5 * x) / l; out[o + 1] = 127.5 + (127.5 * y) / l; out[o + 2] = 127.5 + 127.5 / l; } return image(W, H, out); };

/* 1.8 m of the paving: 12 courses of worn sandstone setts, every other one moved by half a stone, no two alike; the joints soft and sandy, never a dark net */
const N = 9, sett = (u, v) => { const wu = u + 0.006 * (tiled(u, v, 9, 3) - 0.5), wv = v + 0.006 * (tiled(u, v, 9, 4) - 0.5) , r = Math.floor(wv * N), y = wv * N - r, R = ((r % N) + N) % N, off = (R % 2) * 0.5 + 0.12 * (noise(R * 7.3, 2.2) - 0.5), x0 = wu * 6 + off, c = Math.floor(x0), x = x0 - c, C = ((c % 6) + 6) % 6; return { id: R * 7 + C, d: Math.min(Math.min(x, 1 - x) * 1.5, y, 1 - y), x, y }; };
const HUES = ['#a98f6c', '#b59a74', '#9c8567', '#b08d68', '#a59274', '#ba9f7c', '#9f8a6c'].map(hex);
if (wants('floor')) {
  await webp(paint(1024, 1024, (u, v) => { const s = sett(u, v); let c = HUES[(s.id * 5) % HUES.length]; c = lit(c, 0.88 + 0.24 * fbm(u, v, 7, 30 + (s.id % 5))); c = lay(c, hex('#c9b48f'), 0.3 * ramp(0.55, 0.75, fbm(u, v, 14, 47))); c = lit(c, 0.95 + 0.1 * tiled(u, v, 190, 6)); return lay(c, lit(hex('#8d7655'), 0.85 + 0.3 * tiled(u, v, 90, 8)), 0.85 * ramp(0.09, 0.03, s.d)); }), 'floor', 82);
  await webp(slopes(1024, 1024, (u, v) => { const s = sett(u, v); return 0.8 * ramp(0.01, 0.2, s.d) + 0.12 * fbm(u, v, 9, 21 + (s.id % 5)) + 0.05 * Math.sin(s.id * 2.3); }, 5), 'floor_n', 84);
}
/* what is round the square: u goes round (the middle is before the child), v from the ground up. The sun stands low behind the child's left shoulder. */
if (wants('hdri')) { const img = paint(1024, 512, (u, v) => { const a = (u - 0.5) * TAU, h = (v - 0.5) * Math.PI, turn = (t) => Math.atan2(Math.sin(a - t), Math.cos(a - t)), wall = 0.42 + 0.05 * Math.sin(a * 6); let c; if (h > 0) { c = lay(hex('#f0dfc0'), hex('#4f8ac2'), ramp(0.0, 1.1, h) ** 0.7); c = lay(c, hex('#fff3dc'), 0.9 * ramp(0.5, 0.63, fbm(u, v * 0.5 + 0.1, 5, 60, 5)) * ramp(1.35, 0.7, h)); c = lay(c, hex('#fff6dd'), ramp(0.55, 0.08, len(turn(-2.3) * Math.cos(h), h - 0.72))); } else c = hex('#a8906b'); if (h < wall && h > -0.25 && Math.cos(a * 6) > -0.7) c = [hex('#6f9a9a'), hex('#7a9a6a'), hex('#5f7ca0'), hex('#c89a5c'), hex('#c4a070'), hex('#b0704c')][Math.floor(u * 6) % 6]; const tree = len(turn(0.5) / 0.45, (h - 0.7) / 0.34) + 0.5 * (fbm(u, v, 24, 70, 3) - 0.5); c = lay(c, lay(hex('#3d5a22'), hex('#8aa03f'), tiled(u, v, 60, 5)), soft(tree - 0.85, 0.08)); if (h <= -0.25) c = lit(lay(hex('#b89f78'), hex('#8f7a5c'), ramp(-0.4, -1.3, h)), 0.9 + 0.15 * fbm(u, v, 20, 80, 3)); return c; }); const info = await img.blur(1.2).jpeg({ quality: 90 }).toFile(path.join(ROOT, 'app', 'assets', 'hdri', 'chowk.jpg')); console.log(`hdri/chowk.jpg ${Math.round(info.size / 1024)} KB`); }
/* four sprays of broad banyan leaves (a banyan's leaf is an egg with a short tip and pale ribs), each filling its quarter: the ones behind darker, the ones in front lit */
if (wants('leaves')) {
  const S = 512, out = Buffer.alloc(S * S * 16), dark = hex('#4c6a28'), mid = hex('#7f9c3f'), pale = hex('#b9c765'), rib = hex('#dfe3a0');
  for (let cell = 0; cell < 4; cell += 1) {
    const some = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7 + cell * 74.7) * 43758.5453; return x - Math.floor(x); }, leaves = Array.from({ length: 22 }, (_, i) => { const ring = i < 10 ? 0 : i < 18 ? 1 : 2, a = (i / [10, 8, 4][ring]) * TAU + 0.5 * some(i, 1) + ring * 0.35, r = [0.18, 0.08, 0.0][ring] + 0.05 * some(i, 2), L = 0.25 + 0.05 * some(i, 3); return { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, c: Math.cos(a), s: Math.sin(a), L, W: L * (0.27 + 0.04 * some(i, 4)), k: i / 21, bend: 0.25 * (some(i, 5) - 0.5), hue: some(i, 6) }; });
    for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) {
      const u = (i + 0.5) / S, v = 1 - (j + 0.5) / S; let c = mid, a = 0, shade = 1;
      for (const l of leaves) {
        const X = u - l.x, Y = v - l.y, x = (X * l.c + Y * l.s) / l.L, y0 = -X * l.s + Y * l.c - l.bend * x * x * l.L; if (x < -0.02 || x > 1.02) continue;
        const half = l.W * Math.sin(Math.PI * clamp01(x) ** 0.78) ** 0.72 * (1 - 0.35 * clamp01(x) ** 4), y = y0 / l.W, d = half - Math.abs(y0), e = clamp01(d / 0.004 + 0.5); if (d < -0.02) continue;
        shade *= 1 - 0.28 * clamp01(1 + d / 0.02) * (1 - e) * (a > 0.5 ? 1 : 0); if (e <= 0) continue;
        const side = Math.abs(((x * 7 + Math.abs(y) * 1.5) % 1) - 0.5), veins = 0.3 * ramp(0.09, 0.02, side) * ramp(0.05, 0.3, d / l.W); let h = lay(lay(dark, mid, 0.25 + 0.75 * l.k), pale, 0.45 * l.k * l.hue + 0.25 * clamp01(0.5 + y * 0.6)); h = lit(h, 0.86 + 0.2 * clamp01(x) + 0.12 * (y > 0 ? 1 : -0.4)); h = lay(h, rib, veins + 0.55 * ramp(0.05, 0.015, Math.abs(y)) * ramp(1, 0.7, x));
        c = a < 0.01 ? h : lay(lit(c, shade), h, e); if (e > 0.5) shade = 1; a = Math.max(a, e);
      }
      const o = ((j + (cell > 1 ? S : 0)) * S * 2 + i + (cell % 2) * S) * 4; c = lit(c, shade); for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q])); out[o + 3] = Math.round(255 * a);
    }
  }
  await webp(sharp(out, { raw: { width: S * 2, height: S * 2, channels: 4 } }), 'leaves', 86);
}
