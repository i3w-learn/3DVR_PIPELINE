#!/usr/bin/env node
/**
 * The pictures of the flower valley of "गिनती 1 से 20" (app/src/builders/ghati*.js), painted here from nothing but numbers.
 *
 *   node tools/build/ghati-pictures.js [petals|wing]
 *     petals  app/assets/textures/ghati_petals.webp   eight pictures of 512 x 512, four across and two down (CELLS): the petal of
 *             each of the four kinds, a sepal, a broad leaf, a narrow leaf, and the yellow eye of the daisy. The foot is at the
 *             bottom, the tip at the top. Colour in red, green and blue; how high each point lies is in alpha (0.5 to 1).
 *     wing    app/assets/textures/ghati_pankh.webp    the clear wing of the bee, 512 x 256, its veins and its rim
 *
 * Veins GROW: from the foot they run out to the rim, bend and fork, thinner each time, as they do in a real petal.
 * Licence: our own work, raw/textures/ghati.meta.json.
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT } from '../lib/paths.js';

const OUT = path.join(ROOT, 'app/assets/textures'), TAU = Math.PI * 2, only = process.argv[2], N = 512;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
/** The same numbers every time. */
const seeded = (n) => { let s = n >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const dice = (x, y, own) => { const v = Math.sin(x * 127.1 + y * 311.7 + own * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Soft noise, 0 to 1. */
const cloud = (x, y, own = 0) => { const a = Math.floor(x), b = Math.floor(y), u = smooth(x - a), v = smooth(y - b); return mix(mix(dice(a, b, own), dice(a + 1, b, own), u), mix(dice(a, b + 1, own), dice(a + 1, b + 1, own), u), v); };
const clouds = (x, y, own = 0, n = 4) => { let s = 0, k = 0.5, t = 0; for (let i = 0; i < n; i += 1) { s += k * cloud(x * 2 ** i, y * 2 ** i, own + i * 9); t += k; k *= 0.5; } return s / t; };

/** A sheet of single numbers on which soft lines are drawn. */
class Lines {
  constructor() { this.p = new Float32Array(N * N); }
  /** A line from here to there (0 to 1, foot at y = 0), `wide` points across, soft at both sides; where lines cross the stronger one stays. */
  line(x0, y0, x1, y1, wide, k) {
    const X0 = x0 * N, Y0 = (1 - y0) * N, X1 = x1 * N, Y1 = (1 - y1) * N, far = wide * 2.4, dx = X1 - X0, dy = Y1 - Y0, l2 = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, Math.floor(Math.min(Y0, Y1) - far)); y <= Math.min(N - 1, Math.max(Y0, Y1) + far); y += 1) for (let x = Math.max(0, Math.floor(Math.min(X0, X1) - far)); x <= Math.min(N - 1, Math.max(X0, X1) + far); x += 1) {
      const h = clamp01(((x + 0.5 - X0) * dx + (y + 0.5 - Y0) * dy) / l2), d = Math.hypot(x + 0.5 - X0 - h * dx, y + 0.5 - Y0 - h * dy) / wide, v = k * Math.exp(-d * d * 1.6), at = y * N + x; if (v > this.p[at]) this.p[at] = v;
    }
  }
}
/**
 * Veins that grow from the foot: `first` of them, spread over `fan` (radians to each side); each step they bend outward by `bend`, and fork
 * after `gap` with the angle `fork`; `wide` at the foot, `thin` how much thinner each branch is.
 */
function veins({ first = 9, fan = 0.8, bend = 0.25, gap = 0.16, fork = 0.3, wide = 2.6, thin = 0.72, deep = 5, seed = 1, foot = 0.04 }) {
  const L = new Lines(), random = seeded(seed), grow = (x, y, a, w, k, n, left) => {
    let X = x, Y = y, A = a, run = 0; const step = 0.018; while (Y < 1.02 && X > -0.02 && X < 1.02 && Y > -0.02) {
      const nx = X + Math.sin(A) * step, ny = Y + Math.cos(A) * step; L.line(X, Y, nx, ny, w, k); X = nx; Y = ny; run += step; A += bend * step * Math.sign(X - 0.5 || a) * Math.min(1, Math.abs(X - 0.5) * 3) + (random() - 0.5) * 0.09;
      if (run > left) { if (n > 0) { const s = random() < 0.5 ? 1 : -1, f = fork * (0.7 + 0.6 * random()); grow(X, Y, A + s * f, w * thin, k * 0.88, n - 1, gap * (0.7 + 0.7 * random())); A -= s * f * 0.4; w *= 0.9; run = 0; left = gap * (0.8 + 0.8 * random()); n -= 1; } }
      w = Math.max(0.55, w * 0.996);
    }
  };
  for (let i = 0; i < first; i += 1) { const q = first > 1 ? (i / (first - 1)) * 2 - 1 : 0, a = q * fan + (random() - 0.5) * 0.06; grow(0.5 + q * foot, 0, a, wide * (1 - 0.35 * Math.abs(q)), 1, deep, gap * (0.6 + 0.6 * random())); }
  return L.p;
}
/** Middle rib with side ribs, the net of small veins between them: a leaf. `n` side ribs to each side, going up at `rise`. */
function ribs({ n = 7, rise = 0.95, wide = 4, seed = 2, reach = 0.5 }) {
  const L = new Lines(), random = seeded(seed), M = (y) => 0.5 + 0.012 * Math.sin(y * 7 + seed); for (let y = 0; y < 1; y += 0.02) L.line(M(y), y, M(y + 0.02), y + 0.02, wide * (1.1 - 0.85 * y), 1);
  for (const s of [-1, 1]) for (let i = 0; i < n; i += 1) { let y = 0.05 + ((i + 0.25 * (s > 0) + 0.12 * random()) / n) * 0.86, x = M(y), a = s * rise, w = wide * 0.55 * (1 - 0.4 * (i / n)), run = 0; while (Math.abs(x - 0.5) < reach && y < 1) { const X = x + Math.sin(a) * 0.016, Y = y + Math.cos(a) * 0.016; L.line(x, y, X, Y, w, 0.85); x = X; y = Y; a -= s * 0.0075; w *= 0.975; run += 1; if (run % 5 === 0) { const b = a + (run % 10 ? 1 : -1) * (0.75 + 0.2 * random()); let p = x, q = y; for (let k = 0; k < 7; k += 1) { const P = p + Math.sin(b) * 0.013, Q = q + Math.cos(b) * 0.013; L.line(p, q, P, Q, 0.9, 0.34 * (1 - k / 9)); p = P; q = Q; } } } }
  return L.p;
}

/** One cell: `fn(u, v, vein)` gives [r, g, b, height]; u across, v up from the foot, each 0 to 1. */
function cell(vein, fn) { const out = new Float32Array(N * N * 4); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) out.set(fn((x + 0.5) / N, 1 - (y + 0.5) / N, vein ? vein[y * N + x] : 0), (y * N + x) * 4); return out; }

const CELLS = [
  // Hibiscus: a dark crimson throat that runs out along the veins, rose red, a paler thin rim; soft folds from the foot to the rim.
  () => { const V = veins({ first: 11, fan: 0.78, bend: 0.5, gap: 0.15, fork: 0.27, wide: 3.0, deep: 6, seed: 11, foot: 0.05 }), DEEP = hex('#5e021b'), RED = hex('#cf0f45'), ROSE = hex('#e8306a'), RIM = hex('#f66b93'), VEIN = hex('#94062f'); return cell(V, (u, v, k) => {
    const x = (u - 0.5) * 2, r = Math.hypot(x * 0.5, v), a = Math.atan2(x * 0.5, v + 0.02), fold = 0.5 + 0.5 * Math.cos(a * 21 + 1.5 * cloud(a * 5, r * 3, 3)), mot = clouds(u * 7, v * 5, 5); let c = blend(RED, ROSE, smooth((r - 0.30) / 0.5) * (0.75 + 0.5 * (mot - 0.5))); c = blend(c, RIM, 0.6 * smooth((r - 0.74) / 0.32)); c = blend(c, DEEP, smooth((0.34 + 0.13 * k - r + 0.05 * (mot - 0.5)) / 0.22)); c = blend(c, VEIN, k * 0.55 * smooth((1.05 - r) / 0.7)); c = blend(c, RIM, 0.16 * fold * smooth((r - 0.3) / 0.3)); return [...c, 0.55 + 0.22 * fold * smooth(r / 0.4) + 0.12 * mot - 0.2 * k]; }); },
  // Marigold: orange with a golden rim, long grooves.
  () => cell(null, (u, v) => { const x = (u - 0.5) * 2, ORANGE = hex('#ee5600'), DEEP = hex('#a92c00'), GOLD = hex('#ff9a00'), g = 0.5 + 0.5 * Math.cos(x * 11 + 1.2 * cloud(u * 4, v * 2, 8)), mot = clouds(u * 9, v * 9, 7), rim = smooth((v + 0.22 * x * x - 0.62) / 0.42); let c = blend(DEEP, ORANGE, smooth((v - 0.02) / 0.42)); c = blend(c, GOLD, 0.72 * rim + 0.18 * g * v); c = blend(c, DEEP, 0.2 * (1 - g) * (1 - 0.6 * rim)); return [...c.map((q) => q * (0.94 + 0.12 * mot)), 0.55 + 0.32 * g * (0.4 + 0.6 * v) + 0.1 * mot]; }),
  // Blue poppy: silk that was folded in the bud: fine crinkles; sky blue, violet at the foot, pale where it is thin.
  () => { const V = veins({ first: 13, fan: 0.82, bend: 0.55, gap: 0.12, fork: 0.24, wide: 1.7, deep: 6, seed: 23, foot: 0.06 }), BLUE = hex('#2f74e0'), PALE = hex('#77b4ff'), VIOLET = hex('#6350cc'), FOOT = hex('#dfe9d8'); return cell(V, (u, v, k) => {
    const x = (u - 0.5) * 2, r = Math.hypot(x * 0.5, v), a = Math.atan2(x * 0.5, v + 0.05), w1 = clouds(u * 5, v * 5, 14) - 0.5, ridge = 1 - Math.abs(2 * clouds(a * 9 + w1 * 1.4, r * 3.2 + w1, 16, 3) - 1), cross = 1 - Math.abs(2 * clouds(a * 4 + w1, r * 9 + w1 * 2, 19, 3) - 1), crepe = clamp01(0.62 * ridge ** 1.6 + 0.38 * cross ** 1.8), mot = clouds(u * 3, v * 3, 21); let c = blend(BLUE, PALE, 0.55 * smooth((r - 0.45) / 0.55) + 0.55 * (crepe - 0.45)); c = blend(c, VIOLET, 0.62 * smooth((0.55 - r) / 0.45) + 0.28 * (mot - 0.4)); c = blend(c, FOOT, smooth((0.15 - r) / 0.12)); c = blend(c, VIOLET, 0.34 * k); return [...c, 0.5 + 0.42 * crepe - 0.1 * k]; }); },
  // Daisy: warm white with long grooves, a breath of green at the foot and of rose at the tip.
  () => cell(null, (u, v) => { const x = (u - 0.5) * 2, WHITE = hex('#f7f3ea'), GREY = hex('#cfd0cf'), ROSE = hex('#f0a9bd'), LEMON = hex('#e4e2a4'), g = 0.5 + 0.5 * Math.cos(x * 15.7 + 0.5 * Math.sin(v * 5)), mot = clouds(u * 6, v * 14, 31); let c = blend(GREY, WHITE, 0.62 + 0.38 * g + 0.2 * (mot - 0.5)); c = blend(c, LEMON, 0.7 * smooth((0.2 - v) / 0.2)); c = blend(c, ROSE, 0.42 * smooth((v - 0.8) / 0.22)); return [...c, 0.62 + 0.20 * g + 0.06 * mot]; }),
  // Sepal: green, long veins, soft hairs, a red breath along the rim.
  () => { const V = veins({ first: 7, fan: 0.34, bend: -0.5, gap: 0.3, fork: 0.2, wide: 2.2, deep: 2, seed: 41, foot: 0.2 }), DEEP = hex('#3d6a26'), LEAF = hex('#6f9b3e'), PALE = hex('#a9c56a'), RED = hex('#8a4a35'); return cell(V, (u, v, k) => { const x = Math.abs(u - 0.5) * 2, mot = clouds(u * 9, v * 16, 42), hair = cloud(u * 90, v * 22, 43); let c = blend(DEEP, LEAF, 0.35 + 0.5 * v + 0.6 * (mot - 0.5)); c = blend(c, PALE, 0.5 * k + 0.16 * hair); c = blend(c, RED, 0.4 * smooth((x - 0.72) / 0.28) * v + 0.25 * smooth((v - 0.9) / 0.1)); return [...c, 0.55 + 0.2 * k + 0.2 * hair * 0.6 + 0.1 * mot]; }); },
  // Broad leaf.
  () => { const V = ribs({ n: 7, rise: 0.92, wide: 4.4, seed: 51 }), DEEP = hex('#2f5d22'), LEAF = hex('#548a35'), PALE = hex('#a6c46c'), DRY = hex('#9a8a3f'); return cell(V, (u, v, k) => { const mot = clouds(u * 8, v * 8, 52), puff = clouds(u * 13, v * 13, 53, 2), x = Math.abs(u - 0.5) * 2; let c = blend(DEEP, LEAF, 0.45 + 0.9 * (mot - 0.5) + 0.35 * puff); c = blend(c, PALE, 0.72 * k); c = blend(c, DRY, 0.32 * smooth((Math.max(x, v) - 0.9) / 0.12) * smooth((mot - 0.45) / 0.2)); return [...c, 0.62 + 0.24 * puff - 0.12 * k * 0.6]; }); },
  // Narrow leaf, with silver hairs.
  () => { const V = ribs({ n: 10, rise: 0.62, wide: 4.0, seed: 61 }), DEEP = hex('#3b6b2c'), LEAF = hex('#6b9b45'), PALE = hex('#bdd391'); return cell(V, (u, v, k) => { const mot = clouds(u * 6, v * 12, 62), hair = cloud(u * 120, v * 34, 63); let c = blend(DEEP, LEAF, 0.45 + 0.9 * (mot - 0.5) + 0.3 * v); c = blend(c, PALE, 0.62 * k + 0.2 * hair * hair); return [...c, 0.6 + 0.2 * mot + 0.14 * hair - 0.1 * k]; }); },
  // The eye of the daisy from above: small florets in the two sets of spirals; open ones at the rim, green buds in the middle.
  () => { const D = new Float32Array(N * N), O = new Float32Array(N * N), n = 330; for (let i = 0; i < n; i += 1) { const r = 0.485 * Math.sqrt((i + 0.5) / n), a = i * 2.39996, X = (0.5 + r * Math.cos(a)) * N, Y = (0.5 + r * Math.sin(a)) * N, R = 0.5 * N * (0.058 + 0.012 * (r / 0.485)); for (let y = Math.max(0, Math.floor(Y - R)); y <= Math.min(N - 1, Y + R); y += 1) for (let x = Math.max(0, Math.floor(X - R)); x <= Math.min(N - 1, X + R); x += 1) { const dx = x + 0.5 - X, dy = y + 0.5 - Y, d = Math.hypot(dx, dy) / R; if (d >= 1) continue; const open = smooth((r - 0.26) / 0.1), star = 0.8 + 0.2 * Math.cos(Math.atan2(dy, dx) * 5 + i), h = Math.sqrt(1 - d * d) * (1 - open * 0.55 * smooth((0.42 - d) / 0.3)) * mix(1, smooth((star - d) / 0.25), open * 0.7); if (h > D[y * N + x]) { D[y * N + x] = h; O[y * N + x] = 0.75 + 0.25 * dice(i, 1, 3); } } }
    const GOLD = hex('#ffc414'), DEEP = hex('#b86400'), GREEN = hex('#b9b52a'); return cell(null, (u, v) => { const i = Math.min(N - 1, Math.floor((1 - v) * N)) * N + Math.min(N - 1, Math.floor(u * N)), r = Math.hypot(u - 0.5, v - 0.5) * 2, h = D[i]; let c = blend(DEEP, GOLD, 0.05 + 1.05 * h * (O[i] || 0.6)); c = blend(c, blend(DEEP, GREEN, 0.2 + h), 0.55 * smooth((0.42 - r) / 0.3)); return [...c, 0.5 + 0.48 * h]; }); },
];

if (!only || only === 'petals') {
  const W = N * 4, H = N * 2, data = Buffer.alloc(W * H * 4); CELLS.forEach((make, n) => { const c = make(), X = (n % 4) * N, Y = Math.floor(n / 4) * N; for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) for (let q = 0; q < 4; q += 1) data[((Y + y) * W + X + x) * 4 + q] = Math.round(255 * (q === 3 ? 0.5 + 0.5 * clamp01(c[(y * N + x) * 4 + 3]) : clamp01(c[(y * N + x) * 4 + q]))); });
  const file = path.join(OUT, 'ghati_petals.webp'), info = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 92 }).toFile(file); console.log(`${path.relative(ROOT, file)}: ${W} x ${H}, ${Math.round(info.size / 1024)} KB`);
}

if (!only || only === 'wing') {
  // One wing of the bee, its root at the left: clear skin that shines a little in all colours, brown veins with round cells.
  const W = 512, H = 256, rim = 'M 14 118 C 60 40 190 8 330 14 C 440 20 504 74 500 128 C 494 196 410 240 300 236 C 190 232 70 190 14 134 Z', vein = (d, w = 4) => `<path d="${d}" fill="none" stroke="#5a3a1c" stroke-opacity="0.85" stroke-width="${w}" stroke-linecap="round"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2cf" stop-opacity="0.62"/><stop offset="0.35" stop-color="#ffffff" stop-opacity="0.34"/><stop offset="0.6" stop-color="#cfeaff" stop-opacity="0.36"/><stop offset="0.8" stop-color="#ffd9ee" stop-opacity="0.40"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0.5"/></linearGradient></defs>
  <path d="${rim}" fill="url(#g)" stroke="#5a3a1c" stroke-opacity="0.8" stroke-width="5"/>${vein('M 14 122 C 90 62 220 34 372 40', 7)}${vein('M 14 126 C 120 104 260 96 420 116', 5)}${vein('M 16 130 C 110 140 220 168 306 220', 5)}${vein('M 150 74 C 158 92 160 100 160 110')}${vein('M 250 46 C 262 70 266 86 266 100')}${vein('M 350 40 C 372 64 378 88 372 108')}${vein('M 170 110 C 178 134 176 146 172 152')}${vein('M 270 102 C 284 136 276 170 256 192')}${vein('M 372 110 C 382 150 366 186 340 214')}${vein('M 172 152 C 220 150 250 146 278 142', 3)}${vein('M 278 142 C 320 146 350 150 376 150', 3)}</svg>`;
  const file = path.join(OUT, 'ghati_pankh.webp'), info = await sharp(Buffer.from(svg)).webp({ quality: 90, alphaQuality: 95 }).toFile(file); console.log(`${path.relative(ROOT, file)}: ${W} x ${H}, ${Math.round(info.size / 1024)} KB`);
}
