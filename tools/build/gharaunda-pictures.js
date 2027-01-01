#!/usr/bin/env node
/**
 * The pictures of "My home" that are files.
 *
 * gharaunda_cards.webp: the six pictures on the cards, three by two (CARDS in myhome.js), cut out of pictures of the lesson's own rooms without people, which
 * lie in raw/textures/gharaunda (kept on this machine; without them the sheet stays as it is).
 *
 * gharaunda_roti.webp: the picture of numbers for the roti of "My home" (app/src/builders/gharaunda-chulha.js).
 *
 * gharaunda_tiles.webp, gharaunda_motifs.webp: the painted squares of floors, walls and cloth, and the white paintings on the front, drawn from numbers.
 *
 *   node tools/build/gharaunda-pictures.js     writes app/assets/textures/gharaunda_{roti,tiles,motifs,cards}.webp
 *
 * Red: when a place browns (early where it is high). Green: how high it blisters. Blue: where it chars. Drawn from numbers, as in the kitchen lesson
 * (rasoighar-pictures.js), with other spots.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';

const TAU = Math.PI * 2, clamp01 = (k) => Math.min(1, Math.max(0, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
const hash = (i, j, s = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Noise that repeats after `n` cells. */
const noise = (x, y, n = 1e6, s = 0) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), h = (p, q) => hash(((p % n) + n) % n, ((q % n) + n) % n, s); return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b); };
async function paint(name, W, H, fn, { lossless = false, quality = 88 } = {}) { const d = Buffer.alloc(W * H * 4); for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 4) { const c = fn((i + 0.5) / W, 1 - (j + 0.5) / H); for (let q = 0; q < 4; q += 1) d[o + q] = Math.round(255 * clamp01(c[q] ?? 1)); } const out = await sharp(d, { raw: { width: W, height: H, channels: 4 } }).webp(lossless ? { lossless: true, effort: 6 } : { quality, alphaQuality: 95, effort: 5, smartSubsample: true }).toFile(path.join(TEXTURES_DIR, `gharaunda_${name}.webp`)); console.log(`gharaunda_${name}.webp ${W} x ${H}, ${(out.size / 1024).toFixed(0)} KB`); }

/* ---------------------------------------------------------------- the roti -- */
{
  const spots = []; for (let i = 0; i < 230; i += 1) { const a = hash(i, 21) * TAU, r = 0.93 * Math.sqrt(hash(i, 2)), big = hash(i, 3) ** 2.4; spots.push([Math.cos(a) * r, Math.sin(a) * r, 0.018 + 0.085 * big, 0.45 + 0.55 * hash(i, 4), hash(i, 5), 0.65 + 0.6 * hash(i, 6), hash(i, 7) * TAU]); }
  const bubbles = []; for (let i = 0; i < 64; i += 1) { const a = hash(i, 31) * TAU, r = 0.9 * Math.sqrt(hash(i, 12)); bubbles.push([Math.cos(a) * r, Math.sin(a) * r, 0.05 + 0.13 * hash(i, 13) ** 1.6, 0.4 + 0.6 * hash(i, 14)]); }
  await paint('roti', 512, 512, (u, v) => {
    const x = u * 2 - 1, y = v * 2 - 1, r = Math.hypot(x, y), wx = x + 0.035 * (noise(x * 9 + 20, y * 9 + 20) - 0.5) + 0.018 * (noise(x * 26 + 9, y * 26 + 4) - 0.5), wy = y + 0.035 * (noise(x * 9 + 50, y * 9 + 31) - 0.5) + 0.018 * (noise(x * 26 + 70, y * 26 + 12) - 0.5); let brown = 0, char = 0, high = 0;
    for (const [px, py, s, k, own, flat, turn] of spots) { const dx = wx - px, dy = wy - py; if (Math.abs(dx) + Math.abs(dy) > s * 3) continue; const c = Math.cos(turn), n = Math.sin(turn), d = Math.hypot(dx * c + dy * n, (dy * c - dx * n) / flat) / s, soft = Math.exp(-(d ** 2.6)) * k; brown = Math.max(brown, soft); if (own > 0.62) char = Math.max(char, smooth((0.62 - d) / 0.4) * k * (0.6 + 0.4 * noise(x * 60 + 90, y * 60 + 90))); }
    for (const [px, py, s, k] of bubbles) { const d = Math.hypot(x - px, y - py) / s; if (d < 1) high = Math.max(high, (1 - d * d) ** 1.5 * k); }
    const cloud = 0.3 * noise(x * 4 + 30, y * 4 + 30) + 0.14 * noise(x * 15 + 3, y * 15 + 8), rim = 0.12 * ramp(0.86, 0.97, r); return [clamp01(0.92 * brown + cloud * 0.5 + rim), clamp01(high * 0.85 + 0.15 * noise(x * 22 + 7, y * 22 + 7)), char];
  }, { quality: 92 });
}

/* ---------------------------------------------------------------- painted squares and what is painted on the front (gharaunda-rang.js) -- */
{
const len = Math.hypot, over = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k))), edge = (d, w = 0.008) => clamp01(0.5 - d / (2 * w)), petal = (x, y, a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a), u = x * c + y * s, v = -x * s + y * c, k = (u - r0) / (r1 - r0); return k < 0 || k > 1 ? 1 : Math.abs(v) - w * Math.sin(Math.PI * k ** 0.8); };
const near = (n, x, y, fn) => { let d = 9; for (let i = 0; i < n; i += 1) d = Math.min(d, fn((i / n) * TAU)); return d; };
const JOIN = (x, y, w = 0.012) => { const e = Math.min(x, 1 - x, y, 1 - y); return clamp01((e - w * 0.5) / (w * 0.6)); };
/** 0 kitchen wall, 1 bath wall, 2 cement floor, 3 bath floor; 4 lotus border, 5 quilt, 6 rug, 7 border of the bath. */
const SQUARES = [
  (x, y) => { const X = x - 0.5, Y = y - 0.5, r = len(X, Y); let c = hex('#f3e4c0'); c = over(c, hex('#c9581f'), edge(near(4, X, Y, (a) => petal(X, Y, a, 0.05, 0.36, 0.085)))); c = over(c, hex('#2f6f63'), edge(near(4, X, Y, (a) => petal(X, Y, a + TAU / 8, 0.1, 0.42, 0.045)))); c = over(c, hex('#f0b43a'), edge(r - 0.065)); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = len(x - a, y - b); c = over(c, hex('#2f6f63'), edge(Math.abs(q - 0.17) - 0.018)); c = over(c, hex('#c9581f'), edge(q - 0.09)); } return [...c, mix(0.5, 1, JOIN(x, y))]; },
  (x, y) => { /* flat and glazed, with a thin pale joint */ const j = JOIN(x, y, 0.03); return [...over(hex('#d3e6de'), hex('#86c6bf'), j), mix(0.93, 1, j)]; },
  (x, y) => { const X = x - 0.5, Y = y - 0.5; let c = hex('#a8402a'); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = len(x - a, y - b); c = over(c, hex('#e9d3a4'), edge(q - 0.36)); c = over(c, hex('#33504e'), edge(q - 0.30)); c = over(c, hex('#e9d3a4'), edge(near(6, x - a, y - b, (w) => petal(x - a, y - b, w, 0.03, 0.27, 0.05)))); } c = over(c, hex('#e9d3a4'), edge(near(4, X, Y, (a) => petal(X, Y, a, 0.0, 0.2, 0.05)))); return [...c, mix(0.72, 1, JOIN(x, y, 0.006))]; },
  (x, y) => { let c = hex('#e6ddc9'); const e = Math.abs(x - 0.5) + Math.abs(y - 0.5); c = over(c, hex('#2d7a80'), edge(e - 0.17)); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c = over(c, hex('#2d7a80'), edge(Math.abs(x - a) + Math.abs(y - b) - 0.17)); return [...c, mix(0.5, 1, JOIN(x, y, 0.016))]; },
  (x, y) => { const X = x - 0.5; let c = hex('#8e2f1e'); const P = (o) => Math.min(petal(X - o, y - 0.18, TAU / 4, 0.0, 0.52, 0.085), petal(X - o, y - 0.18, TAU / 4 - 0.62, 0.02, 0.46, 0.07), petal(X - o, y - 0.18, TAU / 4 + 0.62, 0.02, 0.46, 0.07), petal(X - o, y - 0.18, TAU / 4 - 1.2, 0.03, 0.42, 0.055), petal(X - o, y - 0.18, TAU / 4 + 1.2, 0.03, 0.42, 0.055)); c = over(c, hex('#f6ead0'), edge(P(0), 0.012)); for (const o of [-0.5, 0.5]) c = over(c, hex('#f0b43a'), edge(len(X - o, y - 0.46) - 0.055, 0.012)); c = over(c, hex('#f6ead0'), edge(Math.abs(y - 0.09) - 0.022, 0.012)); c = over(c, hex('#f6ead0'), edge(Math.abs(y - 0.9) - 0.022, 0.012)); return [...c, 1]; },
  (x, y) => { const X = x - 0.5, Y = y - 0.5, r = len(X, Y); const q = (Math.floor(x * 2) + Math.floor(y * 2)) % 2; let c = q ? hex('#c43f52') : hex('#e8a13a'); const sx = (x * 2) % 1 - 0.5, sy = (y * 2) % 1 - 0.5; c = over(c, q ? hex('#f6dfae') : hex('#7c2348'), edge(near(8, sx, sy, (a) => petal(sx, sy, a, 0.07, 0.34, 0.06)), 0.014)); c = over(c, q ? hex('#7c2348') : hex('#f6dfae'), edge(len(sx, sy) - 0.075, 0.014)); const e = Math.min(Math.abs(sx), 0.5 - Math.abs(sx), 9), f = Math.min(0.5 - Math.abs(sy), 0.5 - Math.abs(sx)), dash = Math.sin((Math.abs(sx) > Math.abs(sy) ? sy : sx) * TAU * 9) > -0.2; void e; void X; void Y; void r; if (dash) c = over(c, hex('#fff3d6'), edge(Math.abs(f - 0.05) - 0.007, 0.01) * 0.9); return [...c, 1]; },
  (x, y) => { let c = hex('#9c3324'); const b = Math.abs(((y * 4) % 1) - 0.5) * 2; const z = Math.abs(((x * 4) % 1) - 0.5) * 2; const row = Math.floor(y * 4); if (row % 2) { c = hex('#e2b65a'); c = over(c, hex('#26545a'), edge(b * 0.5 + z * 0.5 - 0.42, 0.03)); } else c = over(c, hex('#f0dcae'), edge(Math.abs(b - z) - 0.16, 0.03)); return [...c, 1]; },
  (x, y) => { let c = hex('#e9dfc6'); const w = 0.5 + 0.22 * Math.sin(x * TAU); c = over(c, hex('#1f7078'), edge(Math.abs(y - w) - 0.075, 0.014)); c = over(c, hex('#d9812a'), edge(len(x - 0.25, y - 0.42) - 0.1, 0.014)); c = over(c, hex('#d9812a'), edge(len(x - 0.75, y - 0.58) - 0.1, 0.014)); c = over(c, hex('#1f7078'), edge(Math.min(y, 1 - y) - 0.06, 0.014)); return [...c, 1]; },
];
/** Dots and lines of white rice paste, by hand. Each returns how much paint (0 to 1). */
const wob = (x, y) => 0.006 * Math.sin(x * 31 + y * 17) + 0.005 * Math.sin(y * 43 - x * 11);
const MOTIFS = [
  /* a rangoli: rings of petals */ (x, y) => { const X = x - 0.5, Y = y - 0.5, r = len(X, Y) + wob(x, y) * 0.5, L = 0.0085; let k = 0; const line = (d) => { k = Math.max(k, edge(Math.abs(d) - L, 0.005)); }, fill = (d) => { k = Math.max(k, edge(d, 0.005)); }; fill(r - 0.03); line(near(8, X, Y, (a) => petal(X, Y, a, 0.05, 0.2, 0.045))); line(r - 0.225); line(near(12, X, Y, (a) => petal(X, Y, a + 0.13, 0.235, 0.37, 0.042))); fill(near(12, X, Y, (a) => petal(X, Y, a + 0.13, 0.27, 0.33, 0.012))); line(r - 0.39); fill(near(24, X, Y, (a) => len(X - Math.cos(a) * 0.425, Y - Math.sin(a) * 0.425) - 0.013)); fill(near(12, X, Y, (a) => petal(X, Y, a, 0.41, 0.485, 0.014))); return k; },
  /* a plant in a pot that climbs up, with birds of dots */ (x, y) => { const X = x - 0.5 + 0.03 * Math.sin(y * 9) + wob(x, y), L = 0.011; let k = 0; const fill = (d, w = 0.006) => { k = Math.max(k, edge(d, w)); }; if (y > 0.17 && y < 0.86) fill(Math.abs(X) - L); for (let i = 0; i < 8; i += 1) { const h = 0.24 + i * 0.075, s = i % 2 ? 1 : -1; fill(petal(X, y - h, s > 0 ? 0.55 : Math.PI - 0.55, 0.0, 0.25 - i * 0.012, 0.042)); fill(len(X - s * -0.12, y - h - 0.035) - 0.016); } fill(near(8, X, y - 0.9, (a) => petal(X, y - 0.9, a, 0.02, 0.085, 0.022))); fill(len(X, y - 0.9) - 0.018); const pot = Math.max(Math.abs(X) - (0.15 - 0.35 * (0.14 - y) ** 1), Math.abs(y - 0.09) - 0.065); fill(pot); if (Math.abs(y - 0.1) < 0.018 && pot < -0.012 && Math.sin(x * 120) > -0.2) k = 0; fill(Math.max(Math.abs(X) - 0.18, Math.abs(y - 0.165) - 0.014)); return k; },
  /* the rising sun over a door */ (x, y) => { const X = x - 0.5, Y = y - 0.1, r = len(X, Y) + wob(x, y) * 0.4; let k = 0; if (Y < -0.01) return 0; const fill = (d) => { k = Math.max(k, edge(d, 0.006)); }; fill(Math.abs(r - 0.15) - 0.01); fill(r - 0.1); for (let i = 0; i <= 12; i += 1) { const a = (i / 12) * Math.PI; fill(petal(X, Y, a, 0.18, i % 2 ? 0.32 : 0.4, 0.022)); if (i % 2) fill(len(X - Math.cos(a) * 0.37, Y - Math.sin(a) * 0.37) - 0.013); } return k; },
  /* a row of dots and arches along the foot of a wall */ (x, y) => { const u = (x * 6) % 1 - 0.5, v = y * 6; let k = 0; const fill = (d) => { k = Math.max(k, edge(d, 0.03)); }; if (v < 1.2) { fill(Math.abs(len(u, v - 0.1) - 0.42) - 0.045); fill(len(u, v - 0.24) - 0.1); fill(Math.max(Math.abs(v - 0.05) - 0.04, 0)); fill(len(Math.abs(u) - 0.5, v - 0.62) - 0.07); } return k; },
];
  await paint('tiles', 2048, 1024, (u, v) => { const i = Math.min(3, Math.floor(u * 4)), j = Math.min(1, Math.floor(v * 2)); return SQUARES[j * 4 + i](clamp01((u * 4 - i - 0.008) / 0.984), clamp01((v * 2 - j - 0.008) / 0.984)); }, { quality: 90 });
  await paint('motifs', 1024, 1024, (u, v) => { const i = u < 0.5 ? 0 : 1, j = v < 0.5 ? 0 : 1; return [0.97, 0.94, 0.86, MOTIFS[j * 2 + i](u * 2 - i, v * 2 - j)]; }, { quality: 80 });
}

/* ---------------------------------------------------------------- the cards -- */
{ const from = path.join(ROOT, 'raw', 'textures', 'gharaunda'), CUT = { kitchen: [50, 20, 850], bedroom: [250, 10, 860], bathroom: [410, 10, 860], sofa: [230, 60, 800], pot: [110, 330, 440], roof: [335, 60, 640] }, W = 384, H = 336, list = Object.entries(CUT);
  if (list.every(([n]) => fs.existsSync(path.join(from, `${n}.jpg`)))) { const parts = await Promise.all(list.map(async ([n, [x, y, w]], i) => { const file = path.join(from, `${n}.jpg`), k = (await sharp(file).metadata()).width / 1324; return { input: await sharp(file).extract({ left: Math.round(x * k), top: Math.round(y * k), width: Math.round(w * k), height: Math.round(((w * H) / W) * k) }).resize(W, H).modulate({ brightness: 1.06, saturation: 1.05 }).png().toBuffer(), left: (i % 3) * W, top: Math.floor(i / 3) * H }; })); const info = await sharp({ create: { width: W * 3, height: H * 2, channels: 3, background: '#f0dfc0' } }).composite(parts).webp({ quality: 86 }).toFile(path.join(TEXTURES_DIR, 'gharaunda_cards.webp')); console.log(`gharaunda_cards.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`); } }
