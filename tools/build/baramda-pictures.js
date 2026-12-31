#!/usr/bin/env node
/**
 * Paints the pictures of the verandah at the lake ("Top, middle, bottom; before, after, between") out of numbers:
 *
 *   node tools/build/baramda-pictures.js [lake,wood,cards]     writes app/assets/textures/baramda_lake.webp, baramda_wood.webp and baramda_cards.webp
 *
 * `lake`: all that lies far away, right round: the sky after the rain with a few lit clouds, three depths of hills, the far shore with its trees, and mist on
 * the water. Across: 360 degrees, the middle is straight ahead; up: from the water line to 60 degrees. app/src/builders/baramda-aasman.js shows it, and the
 * water (baramda-paani.js) shows it upside down. The clouds are the ones that were grown for "Day and night" (tools/build/jheel-clouds.js), lit anew from here.
 * `wood`: one old teak board: its grain, soft, in tones round one middle; the colour comes from the thing itself.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const only = (process.argv[2] ?? 'lake,wood').split(',');
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; };
const hash = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Soft clouds of numbers that close after `round` across. */
const noise = (x, y, round = 1e6) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), w = (k) => ((k % round) + round) % round, v = (p, q) => hash(w(i + p), j + q); return mix(mix(v(0, 0), v(1, 0), a), mix(v(0, 1), v(1, 1), a), b); };
const many = (x, y, n = 4, round = 1e6) => { let s = 0, k = 0.5, f = 1; for (let i = 0; i < n; i += 1) { s += k * noise(x * f, y * f + i * 17.3, round * f); k *= 0.5; f *= 2; } return s / (1 - 0.5 ** n); };
const write = async (name, out, W, H, channels, quality) => { const file = path.join(TEXTURES_DIR, name); await sharp(out, { raw: { width: W, height: H, channels } }).webp({ quality, smartSubsample: true, effort: 5 }).toFile(file); console.log(name, W, H, `${Math.round((await fs.stat(file)).size / 1024)} KB`); };

async function lake() {
  const W = 4096, H = 1024, TOP = 60, P = new Float32Array(W * H * 3), per = W / 360, set = (i, j, c, k = 1) => { const o = (j * W + (((i % W) + W) % W)) * 3; for (let q = 0; q < 3; q += 1) P[o + q] = mix(P[o + q], c[q], k); };
  const HIGH = hex('#3b7fae'), MIDDLE = hex('#83b3c8'), LOW = hex('#ecdcbd'), GOLD = hex('#fccf8a'), HAZE = hex('#d3dcd2');
  // The sun stands behind the child's left shoulder: over there the low sky is gold.
  const near = (az, to, wide) => { const d = Math.abs(((az - to + 540) % 360) - 180); return Math.exp(-((d / wide) ** 2)); };
  for (let j = 0; j < H; j += 1) { const el = TOP * (1 - (j + 0.5) / H); for (let i = 0; i < W; i += 1) { const az = (i + 0.5) / per - 180, g = near(az, -118, 62); let c = lay(LOW, MIDDLE, ramp(0, 17, el)); c = lay(c, HIGH, ramp(10, 58, el)); c = lay(c, GOLD, g * (0.85 * Math.exp(-el / 13) + 0.12)); /* thin high veils */ const v = many(az / 14 + 40, el / 4.2, 5, 360 / 14 | 0); c = lay(c, hex('#f4efe2'), 0.42 * ramp(0.50, 0.78, v) * ramp(6, 24, el)); set(i, j, c); } }
  // Clouds.
  const clouds = await sharp(path.join(TEXTURES_DIR, 'jheel_clouds.webp')).ensureAlpha().raw().toBuffer(), N = 1024, get = (x, y) => { const X = clamp01(x) * (N - 1.001), Y = clamp01(y) * (N - 1.001), a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, o = (p, q) => ((b + q) * N + a + p) * 4; return [0, 1, 2, 3].map((c) => mix(mix(clouds[o(0, 0) + c], clouds[o(1, 0) + c], u), mix(clouds[o(0, 1) + c], clouds[o(1, 1) + c], u), v) / 255); };
  /** `n`: which of the six; `az`, `el`: the middle of its foot; `wide` degrees; `far`: how much air lies before it. */
  const cloud = (n, az, el, wide, far, flip = false) => { const x0 = (n % 2) * 0.5, y0 = Math.floor(n / 2) * 0.25, high = wide * 0.34, L = [flip ? 0.62 : -0.62, 0.62, 0.48]; for (let j = Math.floor((1 - (el + high) / TOP) * H); j <= (1 - el / TOP) * H; j += 1) for (let i = Math.floor((az - wide / 2 + 180) * per); i <= (az + wide / 2 + 180) * per; i += 1) { if (j < 0 || j >= H) continue; const a = ((i + 0.5) / per - 180 - az) / wide + 0.5, b = (TOP * (1 - (j + 0.5) / H) - el) / high, [r, g, bl, al] = get(x0 + (flip ? 1 - a : a) * 0.5, y0 + (1 - b) * 0.25); if (al < 0.01) continue; const n3 = [r * 2 - 1, g * 2 - 1, bl * 2 - 1], lit = clamp01(0.42 + 0.62 * (n3[0] * L[0] + n3[1] * L[1] + n3[2] * L[2])), foot = ramp(0.0, 0.5, b); let c = lay(hex('#9fb0c4'), hex('#fdeed3'), lit ** 1.25 * (0.45 + 0.55 * foot)); c = lay(c, HAZE, far); set(i, j, c, al * 0.94 * ramp(0, 0.10, b)); } };
  cloud(3, -152, 10, 34, 0.35); cloud(0, 128, 9, 40, 0.3); cloud(5, 74, 9, 26, 0.42, true); cloud(2, -84, 12, 30, 0.35); cloud(4, 24, 8.5, 22, 0.52); cloud(1, -20, 11, 30, 0.40, true); cloud(5, -52, 8, 17, 0.55); cloud(2, 48, 15, 38, 0.24); cloud(0, 172, 16, 44, 0.25, true); cloud(3, 2, 25, 24, 0.22); cloud(4, -110, 24, 40, 0.2); cloud(1, 98, 25, 36, 0.2);
  // Hills: each depth is a line, softer and paler the further it is; the light comes from the left, so what falls to the left is warm.
  const ridge = (own, high, rough) => (az) => { const t = (az + 180) / 360; return high * (0.35 + 0.95 * many(t * 9 + own, own, 5, 9) ** 1.35) + rough * (many(t * 90 + own, own + 3, 3, 90) - 0.5); };
  const layer = (line, lit, shade, foot, own) => { for (let i = 0; i < W; i += 1) { const az = (i + 0.5) / per - 180, h = line(az), fall = (line(az + 0.7) - line(az - 0.7)) / 1.4; for (let j = Math.max(0, Math.floor((1 - (h + 0.4) / TOP) * H)); j < H; j += 1) { const el = TOP * (1 - (j + 0.5) / H), k = ramp(h + 0.06, h - 0.10, el); if (k <= 0) continue; const deep = (h - el) / Math.max(1, h), slope = many(az / 2.2 + own * 7, el / 1.1 - az * 0.12, 4), side = clamp01(0.5 + fall * 0.55 + 1.5 * (slope - 0.5)); set(i, j, lay(lay(shade, lit, side), foot, ramp(0.25, 1.05, deep) * 0.86), k); } } };
  layer(ridge(3.1, 10.5, 0.5), hex('#b9c6cb'), hex('#8fa9bb'), hex('#d5ddd8'), 1); layer(ridge(7.7, 6.6, 0.4), hex('#a3b495'), hex('#6f9091'), hex('#cfd9cd'), 2); layer(ridge(12.4, 3.6, 0.35), hex('#8f9f62'), hex('#50754f'), hex('#b3c2a6'), 3);
  // The far shore: round crowns of trees, one before the other, their left sides in the sun.
  let s = 7; const die = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (const [far, count, size, up] of [[0.34, 620, 1.05, 0.75], [0.10, 520, 1.25, 0.22]]) for (let n = 0; n < count; n += 1) { const az = -180 + 360 * ((n + die()) / count), group = many((az + 180) / 9 + far * 10, 4, 3, 40), r = size * (0.45 + 0.75 * die()) * (0.55 + 0.9 * group), el = up + r * 0.55 + 0.9 * die() * ramp(0.42, 0.7, group), tall = 0.8 + 0.5 * die(), hue = die(), lit = lay(hex('#b9a850'), hex('#8c9a45'), hue), dark = lay(hex('#2f5140'), hex('#435c33'), hue); for (let j = Math.floor((1 - (el + r * tall * 1.15) / TOP) * H); j < H; j += 1) for (let i = Math.floor((az - r * 1.2 + 180) * per); i <= (az + r * 1.2 + 180) * per; i += 1) { const x = ((i + 0.5) / per - 180 - az) / r, y = (TOP * (1 - (j + 0.5) / H) - el) / (r * tall), d = Math.hypot(x, y < 0 ? y * 0.5 : y) + 0.34 * (many(i / 7 + n, j / 7, 2) - 0.5); if (d > 1.03) continue; const light = clamp01(0.46 - 0.42 * x + 0.45 * y + 0.5 * (many(i / 5 + 9, j / 5 + n, 2) - 0.5)); set(i, j, lay(lay(dark, lit, light), HAZE, far), ramp(1.03, 0.86, d)); } }
  // Mist on the water.
  for (let j = 0; j < H; j += 1) { const el = TOP * (1 - (j + 0.5) / H); if (el > 4) continue; for (let i = 0; i < W; i += 1) { const az = (i + 0.5) / per - 180, m = many((az + 180) / 12, el * 0.8, 4, 30); set(i, j, lay(hex('#e2e5da'), GOLD, 0.7 * near(az, -118, 60)), clamp01(0.62 * Math.exp(-el / 0.26) + 0.42 * Math.exp(-(((el - 1.1) / 0.8) ** 2)) * ramp(0.42, 0.72, m))); } }
  const out = Buffer.alloc(W * H * 3); for (let i = 0; i < P.length; i += 1) out[i] = Math.round(255 * clamp01(P[i]) ** (1 / 2.2) + (hash(i, 5) - 0.5) * 0.9); await write('baramda_lake.webp', out, W, H, 3, 88);
}

/** The cards of the game: photographs of the cat, the chappals and the shoes of this lesson, taken in a browser before a plain wall (raw/textures/baramda-cards). */
async function cards() { const from = path.join(TEXTURES_DIR, '../../../raw/textures/baramda-cards'), W = 512, H = 384, parts = await Promise.all(['cat', 'chappals', 'shoes'].map(async (n, i) => ({ input: await sharp(path.join(from, `${n}.png`)).resize(W, H, { fit: 'cover' }).png().toBuffer(), left: (i % 2) * W, top: Math.floor(i / 2) * H }))), file = path.join(TEXTURES_DIR, 'baramda_cards.webp'); await sharp({ create: { width: W * 2, height: H * 2, channels: 3, background: '#f7dfa8' } }).composite(parts).webp({ quality: 88 }).toFile(file); console.log('baramda_cards.webp', `${Math.round((await fs.stat(file)).size / 1024)} KB`); }

async function wood() {
  const W = 1024, H = 512, out = Buffer.alloc(W * H * 3); // along the board: across the picture; both ways it closes
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const u = i / W, v = j / H, bend = 0.030 * Math.sin(u * 6.283 + 1) + 0.014 * Math.sin(u * 12.566 + 2.4) + 0.05 * many(u * 6, v * 3 + 1, 3, 6), y = v + bend, T = 6.283;
    /* broad soft rings, then fine fibres: tones only, no lines */ const rings = 0.5 + 0.5 * Math.sin(T * (5 * y + 0.35 * Math.sin(T * v) + 0.6 * many(u * 4, v * 4 + 9, 3, 4))), fibre = many(u * 24, (v + bend * 0.5) * 128, 3, 24), pore = many(u * 60, v * 256 + 7, 2, 60), broad = many(u * 5, v * 5 + 3, 4, 5);
    let k = 0.84 + 0.09 * (rings - 0.5) + 0.10 * (fibre - 0.5) + 0.05 * (pore - 0.5) + 0.20 * (broad - 0.5); const edge = Math.min(v, 1 - v) * 2; void edge; const warm = 0.5 + 0.6 * (rings - 0.5) + 0.4 * (broad - 0.5), o = (j * W + i) * 3; k = clamp01(k);
    out[o] = Math.round(255 * clamp01(k * mix(0.97, 1.05, warm))); out[o + 1] = Math.round(255 * k * mix(0.99, 0.98, warm)); out[o + 2] = Math.round(255 * k * mix(1.03, 0.90, warm));
  }
  await write('baramda_wood.webp', out, W, H, 3, 84);
}
if (only.includes('lake')) await lake(); if (only.includes('wood')) await wood(); if (only.includes('cards')) await cards();
