#!/usr/bin/env node
/**
 * The cloth of "Air around us", painted from numbers.
 *
 *   node tools/build/purvai-kapde.js   writes app/assets/textures/purvai_cloth_<ladka|ladki>.webp (tiles that repeat; purvai-tan.js lays them on the two
 *                                      children) and purvai_kapde.webp (four by two pictures: the washing and the sail; purvai-kapda.js)
 */
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const TAU = Math.PI * 2, clamp01 = (k) => Math.min(1, Math.max(0, k)), mix = (a, b, k) => a + (b - a) * k, ramp = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); }, len = Math.hypot, some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k))), wrap = (d) => d - Math.round(d);
const on = (d, e = 0.004) => ramp(e, -e, d);
const strewn = (n, fn) => (u, v, c) => { let out = c; for (let r = 0; r < n; r += 1) for (let k = 0; k < n; k += 1) { const x = wrap(u - (k + (r % 2 ? 0.75 : 0.25)) / n), y = wrap(v - (r + 0.5) / n); if (len(x, y) < 0.75 / n) out = fn(x, y, r * n + k, out); } return out; };
const flower = (r, petals, white, heart) => (x, y, i, c) => { const d = len(x, y), w = Math.atan2(y, x) + i * 0.7, p = r * (0.6 + 0.4 * Math.abs(Math.cos((w * petals) / 2)) ** 0.7); return lay(lay(c, white, on(d - p)), heart, on(d - r * 0.28)); };
const kite = (r, ink, two) => (x0, y0, i, c) => { const a = (some(i, 3) - 0.5) * 0.9, x = x0 * Math.cos(a) - y0 * Math.sin(a), y = x0 * Math.sin(a) + y0 * Math.cos(a), d = Math.abs(x) + Math.abs(y) - r; let o = lay(c, y > 0 ? ink : two, on(d)); const t = -y - r; if (t > 0 && t < r * 1.1) o = lay(o, ink, on(Math.abs(x - 0.007 * Math.sin(t * 160)) - 0.0022)); return o; };
const PEOPLE = {
  /* indigo with small hand-printed kites */ ladka: ['#2f5590', (u, v, c) => strewn(5, kite(0.036, hex('#f2dfb6'), hex('#e08a3a')))(u, v, strewn(10, (x, y, i, q) => lay(q, hex('#6f94c4'), on(len(x, y) - 0.005)))(u + 0.05, v + 0.05, c))],
  /* rose with cream flowers and small leaves */ ladki: ['#b63a5c', (u, v, c) => strewn(4, flower(0.050, 6, hex('#f6e3c4'), hex('#e6a032')))(u, v, strewn(8, (x, y, i, q) => lay(q, hex('#6b2340'), on(len(x * 1.9, y) - 0.012)))(u + 0.0625, v + 0.0625, c))],
};
const yarnAt = (i, j, s) => 0.94 + 0.05 * some(i >> 1, s) + 0.05 * some(j >> 1, s + 9) + 0.03 * (((i >> 1) + (j >> 1)) % 2);
for (const [who, [base, paint]] of Object.entries(PEOPLE)) { const N = 512, out = Buffer.alloc(N * N * 3), b = hex(base); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const c = paint((i + 0.5) / N, 1 - (j + 0.5) / N, b), y = yarnAt(i, j, who.length), o = (j * N + i) * 3; for (let q = 0; q < 3; q += 1) out[o + q] = 255 * clamp01(c[q] * y); } await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 84, smartSubsample: true }).toFile(path.join(TEXTURES_DIR, `purvai_cloth_${who}.webp`)); }

/** Each piece: u across, v from its upper edge (0) to its lower edge (1). `w`, `h`: metres, for prints that are as large as they are. */
const seam = (c, d, w = 0.008) => lay(c, c.map((v) => v * 0.72), on(Math.abs(d) - w * 0.25, 0.003) * 0.8);
const PIECES = [
  /* a bed sheet: cream, block-printed in indigo with a broad border */ (u, v) => { const x = u * 1.15, y = v * 1.35, e = Math.min(x, 1.15 - x, y, 1.35 - y), ink = hex('#2d5f94'), b = hex('#e9dcc0'); let c = strewnIn(x / 0.15, y / 0.15, (a, d, i) => { const r = len(a, d), w = Math.atan2(d, a); return Math.max(on(r - 0.26 * (0.62 + 0.38 * Math.abs(Math.cos(w * 3))), 0.03) - on(r - 0.08, 0.03), on(Math.abs(r - 0.40) - 0.012, 0.02) * 0.5); }) ; c = lay(b, ink, c * 0.92); const bord = on(e - 0.135, 0.004); c = lay(c, hex('#a83c2c'), bord); if (e < 0.135) { const s = (e === x || e === 1.15 - x ? y : x) * 15, k = Math.abs(wrap(s)) * 2 + Math.abs(e - 0.068) / 0.036; c = lay(c, b, on(k - 0.95, 0.08)); c = lay(c, b, on(Math.abs(e - 0.124) - 0.004) + on(Math.abs(e - 0.013) - 0.004)); } return c; },
  /* a kurta: marigold, an embroidered opening and hem */ (u, v) => { const x = (u - 0.5) * 0.6, y = v * 0.95; let c = hex('#dd9427'); c = lay(c, hex('#c47a1c'), 0.35 * on(Math.abs(wrap(x * 34)) - 0.12, 0.05)); const m = hex('#8e2f3a'); c = lay(c, m, on(Math.abs(x) - 0.026) * on(y - 0.36)); if (y < 0.36) c = lay(c, hex('#f5ddaa'), on(len(x, wrap(y / 0.055) * 0.055) - 0.007)); const e = 0.95 - y; c = lay(c, m, on(e - 0.062)); if (e < 0.062) c = lay(c, hex('#f5ddaa'), on(Math.abs(wrap(x * 22)) * 2 + Math.abs(e - 0.031) / 0.018 - 0.9, 0.08)); return c; },
  /* a little frock: sea green with cream spots, a sash */ (u, v) => { const x = u * 0.7, y = v * 0.68; let c = hex('#3f9388'); c = lay(c, hex('#f3e7cc'), strewnIn(x / 0.085, y / 0.085, (a, d) => on(len(a, d) - 0.17, 0.03))); c = lay(c, hex('#e7b04a'), on(Math.abs(y - 0.235) - 0.024)); c = lay(c, hex('#f3e7cc'), on(0.68 - y - 0.030) * on(Math.abs(wrap(x * 24)) - 0.36, 0.05)); return c; },
  /* a towel: broad stripes, fringes below */ (u, v) => { const y = v * 0.82; let c = hex('#e6d8bd'); for (const [a, w, h] of [[0.10, 0.03, '#c4452e'], [0.16, 0.012, '#e19a33'], [0.41, 0.05, '#c4452e'], [0.33, 0.010, '#e19a33'], [0.49, 0.010, '#e19a33'], [0.70, 0.03, '#c4452e'], [0.64, 0.012, '#e19a33']]) c = lay(c, hex(h), on(Math.abs(y - a) - w)); return c; },
  /* trousers: soft blue, seams */ (u, v) => { const x = u, y = v; let c = hex('#5d83ad'); c = seam(c, x - 0.5, 0.012); c = seam(c, y - 0.055, 0.012); c = lay(c, hex('#4a6d95'), on(1 - y - 0.03)); return c; },
  /* a small white shirt */ (u, v) => { const x = (u - 0.5) * 0.56, y = v * 0.62; let c = hex('#ddd6c6'); c = lay(c, hex('#c9c0ac'), on(Math.abs(Math.abs(x) - 0.014) - 0.0012)); c = lay(c, hex('#8f8672'), on(len(x, wrap(y / 0.095) * 0.095) - 0.0055)); c = lay(c, hex('#6f9cc0'), 0.55 * on(Math.abs(wrap(x * 26)) - 0.11, 0.05) * ramp(0.02, 0.024, Math.abs(x))); return c; },
  /* the sail: raw cream cloth sewn of long strips, a broad red band and a sun */ (u, v) => { let c = hex('#e8d6b0'); c = lay(c, hex('#dcc79c'), on(Math.abs(wrap(v * 7)) - 0.03, 0.02)); c = lay(c, hex('#b9402b'), on(Math.abs(v - 0.74) - 0.055)); const d = len((u - 0.36) * 2.3, (v - 0.47) * 4.0), w = Math.atan2((v - 0.47) * 4.0, (u - 0.36) * 2.3); c = lay(c, hex('#d9862b'), on(d - 0.42 - 0.09 * Math.cos(w * 12), 0.012)); c = lay(c, hex('#f0bd55'), on(d - 0.29, 0.012)); return c; },
  () => hex('#e8d6b0'),
];
function strewnIn(a, b, fn) { const r = Math.floor(b), s = a + (((r % 2) + 2) % 2) * 0.5; return fn(s - Math.floor(s) - 0.5, b - r - 0.5, Math.floor(s) + r * 57); }
{ const W = 1024, H = 1024, w = 256, h = 512, out = Buffer.alloc(W * H * 3); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const k = Math.floor(i / w) + 4 * Math.floor(j / h), c = PIECES[k](clamp01((i % w - 3) / (w - 7)), clamp01((j % h - 3) / (h - 7))), y = yarnAt(i, j, k), o = (j * W + i) * 3; for (let q = 0; q < 3; q += 1) out[o + q] = 255 * clamp01(c[q] * y); } await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 86, smartSubsample: true }).toFile(path.join(TEXTURES_DIR, 'purvai_kapde.webp')); }
void TAU;
