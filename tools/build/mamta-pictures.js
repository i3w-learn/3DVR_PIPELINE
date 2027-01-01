#!/usr/bin/env node
/**
 * The pictures of the farm yard in "Animals and their babies", worked out from numbers: no photograph is in them.
 *
 *   node tools/build/mamta-pictures.js
 *
 *   app/assets/textures/mamta_far.webp    the land behind the yard in the mist of the first morning sun, with clear air above it: pale
 *                                         hills, a line of trees, nearer trees with two palms, fields in bands (read by mamta-place.js)
 *   app/assets/textures/mamta_clay.webp   grain that repeats: red fine sand, green clods and trowel marks, blue broad stains, for earth and mud walls
 *   app/assets/textures/mamta_thatch.webp straw combed down a roof, light and dark; it repeats
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Soft noise that repeats after `px`, `py` cells. */
const noise = (x, y, px, py, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), w = (n, m) => ((n % m) + m) % m, h = (a, b) => hash(w(i + a, px), w(j + b, py), s); return mix(mix(h(0, 0), h(1, 0), u), mix(h(0, 1), h(1, 1), u), v); };
const cloud = (x, y, p, s, n = 4) => { let v = 0, a = 0.5, all = 0; for (let k = 0; k < n; k += 1) { v += a * noise(x * p * 2 ** k, y * p * 2 ** k, p * 2 ** k, p * 2 ** k, s + k); all += a; a *= 0.5; } return v / all; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), save = async (data, w, h, c, name, how) => { const file = path.join(TEXTURES_DIR, name); await sharp(data, { raw: { width: w, height: h, channels: c } }).webp(how).toFile(file); console.log(name, `${Math.round((await fs.stat(file)).size / 1024)} KB`); };

/* the far land: 42 m of it on a round wall, 2.7 m high, its foot at the bottom of the picture */
{
  const W = 4096, H = 264, P = W / 42, col = new Float32Array(W * H * 3), a = new Float32Array(W * H), put = (x, y, c, k) => { if (y < 0 || y >= H || k <= 0) return; const i = (H - 1 - y) * W + (((x % W) + W) % W), o = a[i] + k * (1 - a[i]); for (let n = 0; n < 3; n += 1) col[i * 3 + n] = (c[n] * k + col[i * 3 + n] * a[i] * (1 - k)) / Math.max(1e-5, o); a[i] = o; };
  const MIST = hex('#ead9b4'), haze = (c, k) => c.map((v, n) => mix(v, MIST[n], k)), band = (high, c, soft, seed) => { for (let x = 0; x < W; x += 1) { const top = high(x); for (let y = 0; y < Math.min(H, top + 4); y += 1) { const g = 0.985 + 0.03 * hash(x, y, seed); put(x, y, c(x, y, top).map((v) => v * g), smooth((top - y) / soft)); } } };
  /** A crown out of round heaps of leaves, lit from the left and above. */
  const heap = (cx, cy, r, light, dark, seed, k = 1) => { for (let y = Math.floor(cy - r * 1.15); y <= cy + r * 1.15; y += 1) for (let x = Math.floor(cx - r * 1.15); x <= cx + r * 1.15; x += 1) { const dx = (x - cx) / r, dy = (y - cy) / r, n = noise(x / 3.1, y / 3.1, 4096, 4096, seed), n2 = noise(x / 7, y / 7, 4096, 4096, seed + 3), d = Math.hypot(dx, dy) + 0.30 * (n - 0.5) + 0.24 * (n2 - 0.5); if (d > 1) continue; const lit = clamp01(0.44 - 0.34 * dx + 0.36 * dy + 0.75 * (n - 0.5)); put(x, y, light.map((v, q) => mix(dark[q], v, lit)), k * smooth((1 - d) / 0.10)); } };
  const wave = (x, f, s) => Math.sin((x / W) * TAU * f + s);
  band((x) => (1.95 + 0.34 * wave(x, 3, 0.6) + 0.16 * wave(x, 7, 2) + 0.05 * wave(x, 17, 1)) * P, (x, y, t) => haze(hex('#b9c0b4'), 0.45 + 0.4 * smooth(1 - y / t)), 5, 1);
  const tree = (x, foot, tall, wide, light, dark, seed, k) => { const n = 30 + Math.floor(hash(seed, 1) * 14); for (let i = 0; i < n; i += 1) { const t = i / (n - 1), an = hash(seed, i, 5) * TAU, rr = Math.sqrt(hash(seed, i, 6)) * 0.5, q = 1 - i / n, y = foot + tall * (0.62 + 0.72 * rr * Math.sin(an) * (Math.sin(an) < 0 ? 0.75 : 1)), xx = x + rr * Math.cos(an) * wide; void t; void q; heap(xx, y, wide * (0.10 + 0.075 * hash(seed, i, 7)), light, dark, seed + i, k); } };
  for (let i = 0; i < 74; i += 1) { const x = (i + 0.7 * hash(i, 3)) * (W / 74); tree(x, 0.9 * P, (0.55 + 0.42 * hash(i, 9)) * P, (0.8 + 0.6 * hash(i, 11)) * P, haze(hex('#a9ab72'), 0.42), haze(hex('#7f8a5c'), 0.46), i * 31 + 400, 1); }
  band(() => 1.42 * P, (x, y) => haze(hex('#c9c08a'), 0.72 + 0.1 * wave(x, 5, y * 0.05)), 26, 2);
  // Nearer trees in loose groups of one to four, no two alike, bushes at their foot; the middle, behind the faces, stays free.
  for (let g = 0; g < 17; g += 1) { const u = (g + 0.15 + 0.7 * hash(g, 23)) / 17; if (Math.abs(u - 0.5) < 0.085) continue; const n = 1 + Math.floor(3.6 * hash(g, 27)), base = 0.7 + 0.5 * hash(g, 28); let x = u * W; for (let i = 0; i < n; i += 1) { const s = g * 7 + i, tall = base * (0.62 + 0.65 * hash(s, 29)) * P, wide = (0.7 + 0.9 * hash(s, 31)) * P, warm = hash(s, 33), light = haze(hex('#a8a850').map((v, q) => v + [18, 4, -14][q] * (warm - 0.4)), 0.20 + 0.08 * hash(s, 35)), dark = haze(hex('#59693a').map((v, q) => v + [16, 2, -4][q] * (warm - 0.4)), 0.26); tree(x, 0.66 * P, tall, wide, light, dark, s * 57 + 2000, 1); for (let q = 0; q < 5; q += 1) heap(x + (hash(s, q, 41) - 0.5) * wide * 1.5, (0.68 + 0.10 * hash(s, q, 43)) * P, (0.10 + 0.13 * hash(s, q, 45)) * P, light, dark, s * 91 + q, 1); x += wide * (0.45 + 0.5 * hash(s, 37)); } }
  // Two date palms, thin against the light.
  for (const [u, tall, s] of [[0.405, 2.35, 1], [0.428, 1.95, -1], [0.70, 2.2, 1]]) { const x0 = u * W, light = haze(hex('#8f8f52'), 0.24), dark = haze(hex('#5d6540'), 0.28); for (let y = 0.5 * P; y < tall * P; y += 1) { const q = y / (tall * P), x = x0 + s * 5 * q * q; for (let d = -2; d <= 2; d += 1) put(Math.round(x + d), Math.round(y), d < 0 ? light : dark, clamp01(1.9 - Math.abs(d))); } const X = x0 + s * 5, Y = tall * P; for (let f = 0; f < 17; f += 1) { const an = (f / 16) * Math.PI * 1.5 - Math.PI * 0.25, l = (0.42 + 0.12 * hash(f, 41)) * P; for (let q = 0; q < 1; q += 0.012) { const x = X + Math.cos(an) * l * q, y = Y + Math.sin(an) * l * q * 0.9 - l * 0.55 * q * q, w = 5.2 * Math.sin(Math.PI * (0.1 + 0.88 * q)) ** 0.7; for (let d = -w; d <= w; d += 1) put(Math.round(x - Math.sin(an) * d * 0.4), Math.round(y - Math.abs(d) * 0.75), Math.cos(an) < 0.1 ? light : dark, (Math.round(q * 80 + Math.abs(d)) % 3 ? 0.85 : 0.35)); } } }
  // The fields: ripe and green in turn, darker towards us, with the mist lying in between.
  band((x) => (0.92 + 0.03 * wave(x, 9, 1)) * P, (x, y) => { const q = clamp01(y / (0.92 * P)), n = Math.floor((1 - q) ** 1.7 * 7 + 0.35 * wave(x, 2, 1)), c = [hex('#c8b45a'), hex('#a5a84e'), hex('#d3bf6c'), hex('#8f9c48')][((n % 4) + 4) % 4], row = 0.95 + 0.08 * Math.sin(y * 1.1 + noise(x / 40, y / 9, 999, 999, 5) * 6); return haze(c.map((v) => v * row), 0.12 + 0.62 * q ** 1.4); }, 9, 3);
  const data = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i += 1) { for (let n = 0; n < 3; n += 1) data[i * 4 + n] = Math.max(0, Math.min(255, a[i] > 0.003 ? col[i * 3 + n] : MIST[n])); data[i * 4 + 3] = 255 * a[i] * smooth(Math.min(i % W, W - 1 - (i % W)) / (0.07 * W)); } // to both ends it fades: no edge anywhere
  await save(data, W, H, 4, 'mamta_far.webp', { quality: 88, alphaQuality: 92, smartSubsample: true });
}
/* the grain */
{
  const N = 512, data = Buffer.alloc(N * N * 3); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const u = x / N, v = y / N, wu = u + 0.02 * (cloud(u, v, 6, 50) - 0.5), i = (y * N + x) * 3, grit = noise(u * 170, v * 170, 170, 170, 9), sand = 0.45 * hash(x, y, 1) + 0.55 * noise(u * 128, v * 128, 128, 128, 2), stone = smooth((grit - 0.86) / 0.06), clod = cloud(wu, v, 9, 20, 5), trowel = 0.5 + 0.5 * Math.sin((u * 3 + v * 5) * TAU + 7 * cloud(u, v, 4, 30)); data[i] = 255 * clamp01(0.18 + 0.62 * sand + 0.35 * stone); data[i + 1] = 255 * clamp01((clod - 0.5) * 1.9 + 0.5 + 0.10 * (trowel - 0.5)); data[i + 2] = 255 * clamp01((cloud(u, v, 3, 70, 4) - 0.5) * 2.1 + 0.5); } await save(data, N, N, 3, 'mamta_clay.webp', { quality: 90 });
}
{
  const W = 512, H = 512, tone = new Float32Array(W * H).fill(0.16), top = new Float32Array(W * H); for (let n = 0; n < 5200; n += 1) { const x0 = hash(n, 1) * W, y0 = hash(n, 2) * H, l = 50 + 110 * hash(n, 3), lean = (hash(n, 4) - 0.5) * 0.34, w = 1.1 + 1.5 * hash(n, 5), t = 0.34 + 0.62 * hash(n, 6), bow = (hash(n, 7) - 0.5) * 9; for (let q = 0; q < l; q += 1) { const k = q / l, cx = x0 + lean * q + bow * k * k, y = Math.floor(y0 + q) % H; for (let d = -Math.ceil(w); d <= Math.ceil(w); d += 1) { const c = 1 - Math.abs(d) / (w + 0.4); if (c <= 0) continue; const i = y * W + ((Math.round(cx + d) % W) + W) % W, high = n / 5200 + 0.02 * c; if (high < top[i]) continue; top[i] = high; tone[i] = mix(tone[i], t * (0.62 + 0.5 * c) * (0.75 + 0.35 * Math.sin(k * Math.PI)), clamp01(c * 1.6)); } } }
  const data = Buffer.alloc(W * H * 3); const lo = hex('#5b4326'), hi = hex('#e2c07c'); for (let i = 0; i < W * H; i += 1) for (let c = 0; c < 3; c += 1) data[i * 3 + c] = clamp01(mix(lo[c], hi[c], clamp01(tone[i])) / 255) * 255; await save(data, W, H, 3, 'mamta_thatch.webp', { quality: 86 });
}
