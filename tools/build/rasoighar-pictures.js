#!/usr/bin/env node
/**
 * The pictures of "Things in our kitchen" that are not worked out in the browser.
 *
 *   node tools/build/rasoighar-pictures.js [tiles,garden,roti,curtain]     writes app/assets/textures/rasoighar_<name>.webp
 *
 *   tiles    glazed wall tiles, 8 by 4, most of them plain and each a little different, some with a blue and ochre flower; alpha: half in the joints (never less, or a browser forgets the colour)
 *   garden   what is seen far behind the yard: a morning sky, neem and mango trees, coconut palms; goes round without a seam
 *   roti     numbers, not colours. Red: when a place browns (early where it is high). Green: how high it blisters. Blue: where it chars
 *   curtain  thin cotton with a small block print and a border
 *
 * All of it is drawn from numbers here. app/src/builders/rasoighar*.js uses them.
 */
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const TAU = Math.PI * 2, clamp01 = (k) => Math.min(1, Math.max(0, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
const hash = (i, j, s = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Noise that repeats after `n` cells. */
const noise = (x, y, n = 1e6, s = 0) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), h = (p, q) => hash(((p % n) + n) % n, ((q % n) + n) % n, s); return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b); };
const what = (process.argv[2] ?? 'tiles,garden,roti,curtain').split(',');
async function paint(name, W, H, fn, { lossless = false, quality = 88 } = {}) { const d = Buffer.alloc(W * H * 4); for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 4) { const c = fn((i + 0.5) / W, 1 - (j + 0.5) / H); for (let q = 0; q < 4; q += 1) d[o + q] = Math.round(255 * clamp01(c[q] ?? 1)); } const out = await sharp(d, { raw: { width: W, height: H, channels: 4 } }).webp(lossless ? { lossless: true, effort: 6 } : { quality, alphaQuality: 95, effort: 5, smartSubsample: true }).toFile(path.join(TEXTURES_DIR, `rasoighar_${name}.webp`)); console.log(`rasoighar_${name}.webp ${W} x ${H}, ${(out.size / 1024).toFixed(0)} KB`); }

/* ---------------------------------------------------------------- tiles -- */
if (what.includes('tiles')) {
  const PLAIN = ['#ece3cf', '#e9dfca', '#efe7d5', '#e6dcc6', '#ebe4d3'].map(hex), BLUE = hex('#2f6076'), DEEP = hex('#1f4660'), OCHRE = hex('#c98a2f'), RED = hex('#a8452f'), LEAF = hex('#5c7f58');
  /** Which tiles carry a flower: few, not in a row. */
  const FLOWER = { '1,2': 0, '5,3': 1, '6,0': 2 };
  const petal = (x, y, n, r0, r1, turn = 0) => { const a = Math.atan2(y, x) + turn, r = Math.hypot(x, y), k = Math.abs(Math.cos((a * n) / 2)); return smooth((mix(r0, r1, k ** 0.8) - r) / 0.012); };
  await paint('tiles', 1024, 512, (u, v) => {
    const X = u * 8, Y = v * 4, i = Math.floor(X), j = Math.floor(Y), x = X - i - 0.5, y = Y - j - 0.5, edge = 0.5 - Math.max(Math.abs(x), Math.abs(y)), corner = Math.hypot(Math.max(0, Math.abs(x) - 0.43), Math.max(0, Math.abs(y) - 0.43)), face = smooth((0.05 - corner) / 0.012) * smooth((edge - 0.012) / 0.01); let c = PLAIN[Math.floor(hash(i, j, 3) * 5)]; c = c.map((q) => q * (0.975 + 0.05 * noise(X * 2.2, Y * 2.2, 16, 5)));
    const f = FLOWER[`${i},${j}`]; if (f !== undefined) { const w = 0.011 * (noise(X * 14, Y * 14, 112, 9) - 0.5), px = x + w, py = y - w, r = Math.hypot(px, py), brush = 0.8 + 0.4 * noise(X * 20, Y * 20, 160, 4), A = [BLUE, OCHRE, BLUE][f], B = [OCHRE, BLUE, RED][f];
      const qx = 0.5 - Math.abs(px), qy = 0.5 - Math.abs(py), q = Math.hypot(qx - 0.02, qy - 0.02); c = lay(c, A, 0.86 * brush * smooth((0.018 - Math.abs(q - 0.2)) / 0.008)); c = lay(c, B, 0.8 * brush * smooth((0.075 - q) / 0.01)); c = lay(c, LEAF, 0.8 * brush * petal(px, py, 4, 0.05, 0.3, Math.PI / 4)); c = lay(c, A, 0.9 * brush * petal(px, py, 8, 0.12, 0.215)); c = lay(c, DEEP, 0.5 * smooth((0.007 - Math.abs(r - 0.1)) / 0.005)); c = lay(c, B, 0.92 * smooth((0.068 - r) / 0.01)); c = lay(c, hex('#f0e6cf'), 0.8 * smooth((0.022 - r) / 0.008)); }
    const joint = hex('#cbbd9f').map((q) => q * (0.85 + 0.25 * noise(X * 9, Y * 9, 72, 8))); return [...lay(joint, c.map((q) => q * (0.93 + 0.07 * smooth((edge - 0.02) / 0.05))), face), 0.5 + 0.5 * face];
  });
}
/* ---------------------------------------------------------------- the garden -- */
if (what.includes('garden')) {
  /* Leaf by leaf: every crown is made of clumps, every clump of small dabs, light where the morning sun meets it (from the upper left), dark below; then all a little out of focus. */
  const W = 1536, H = 768, F = new Float32Array(W * H * 3), put = (x, y, c, k) => { const o = (y * W + ((x % W) + W) % W) * 3; for (let q = 0; q < 3; q += 1) F[o + q] = mix(F[o + q], c[q], k); }; let n0 = 0; const own = () => { n0 += 1; return hash(n0, 17, 3); };
  const HIGH = hex('#7fb2de'), LOW = hex('#e8eef0'), GOLD = hex('#f6e7c8'), WHITE = hex('#fbfaf4'), HAZE = hex('#b9cdbf'), LINE = 0.30;
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const u = (i + 0.5) / W, v = 1 - (j + 0.5) / H, k = clamp01((v - LINE) / (1 - LINE)), cloud = 0.5 * noise(u * 6, v * 9, 6, 1) + 0.3 * noise(u * 14, v * 22, 14, 2) + 0.2 * noise(u * 34, v * 50, 34, 3); let c = lay(lay(LOW, HIGH, k ** 0.75), GOLD, 0.5 * (1 - k) ** 5); c = lay(c, WHITE, 0.85 * ramp(0.52, 0.72, cloud) * ramp(0.05, 0.3, k)); if (v < LINE) c = lay(hex('#a9b26a'), hex('#c3a873'), clamp01((LINE - v) * 6 + 0.6 * (noise(u * 40, v * 60, 40, 5) - 0.5))); const o = (j * W + i) * 3; for (let q = 0; q < 3; q += 1) F[o + q] = c[q]; }
  const dab = (x, y, a, b, turn, c, k = 1) => { const C = Math.cos(turn), S = Math.sin(turn), r = Math.ceil(a) + 1; for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(H - 1, y + r); j += 1) for (let i = Math.floor(x - r); i <= x + r; i += 1) { const dx = i - x, dy = j - y, d = Math.hypot((dx * C + dy * S) / a, (dy * C - dx * S) / b); if (d < 1.15) put(i, j, c, k * clamp01((1.15 - d) / 0.3)); } };
  /** One tree: where its foot is, how high it is and how wide its crown; `far` 0 to 1: how much haze lies before it. */
  const tree = (u, foot, tall, wide, dark, light, far, leaf) => { const X = u * W, Y = (1 - foot) * H, T = tall * H, R = wide * H, bark = lay(hex('#6d523c'), HAZE, far), clumps = []; for (let i = 0; i <= 40; i += 1) { const k = i / 40; dab(X + 5 * Math.sin(k * 3 + u * 40) * (1 - far), Y - k * T * 0.7, mix(6.5, 3, k) * (1.1 - 0.6 * far), mix(6.5, 3, k) * (1.1 - 0.6 * far), 0, bark.map((q) => q * (0.8 + 0.3 * own()))); }
    for (let n = 0; n < 7; n += 1) { const a = Math.PI * (0.12 + 0.76 * own()), l = R * (0.5 + 0.4 * own()); for (let i = 0; i < 26; i += 1) { const k = i / 25; dab(X + Math.cos(a) * l * k, Y - T * 0.5 - Math.sin(a) * l * k * 0.8, mix(3.2, 1.1, k) * (1.1 - 0.6 * far), mix(3.2, 1.1, k) * (1.1 - 0.6 * far), 0, bark, 0.9); } }
    /* a few great boughs, each with many small clumps round it, so that the sky is seen between them */ const boughs = Array.from({ length: 9 }, () => { const a = own() * TAU, r = 0.25 + 0.6 * own(); return [Math.cos(a) * r, Math.sin(a) * r * 0.75, 0.26 + 0.22 * own()]; }); for (let i = 0; i < 120; i += 1) { const [bx, by, b] = boughs[i % 9], a = own() * TAU, r = Math.sqrt(own()) * b * 1.15; clumps.push([X + (bx + Math.cos(a) * r) * R, Y - T * 0.74 - (by + Math.sin(a) * r * 0.62) * R, R * (0.05 + 0.10 * own())]); } clumps.sort((p, q) => q[1] - p[1] + 0.3 * (p[0] - q[0]));
    for (const [cx, cy, r] of clumps) { const all = []; const warm = own(), D = lay(dark, hex('#4d5a2a'), 0.5 * warm), L = lay(light, hex('#c6c574'), 0.6 * warm); for (let i = 0; i < Math.round(r * r * 0.55 / leaf) + 6; i += 1) { const a = own() * TAU, q = own() ** 0.42 * (own() > 0.85 ? 1.35 : 1), x = Math.cos(a) * q, y = Math.sin(a) * q; all.push([x, y, 0.40 + 0.30 * (-0.55 * x - 0.85 * y) + 0.26 * ((Y - T * 0.72 - cy) / (R * 0.72)) - 0.10 * ((cx - X) / R) + 0.42 * (own() - 0.5)]); } all.sort((p, q) => p[2] - q[2]); for (const [x, y, k] of all) dab(cx + x * r, cy + y * r * 0.85, leaf * (1.5 + 0.9 * own()), leaf * (0.6 + 0.4 * own()), own() * TAU, lay(lay(D, L, k), HAZE, far), 0.85); } };
  /** A coconut palm. */
  const palm = (u, foot, tall, far) => { const X = u * W, Y = (1 - foot) * H, T = tall * H, lean = 0.09 * T; for (let i = 0; i <= 70; i += 1) { const k = i / 70; dab(X + lean * k * k, Y - k * T, mix(5, 3.2, k), 3, 0, lay(hex('#8a7257'), HAZE, far).map((q) => q * (0.86 + 0.22 * ((i % 4) / 4)))); } for (let n = 0; n < 21; n += 1) { const a = (n / 21) * TAU + 0.35 * own(), long = T * (0.36 + 0.08 * own()), up = 0.2 + 1.0 * own(); for (let i = 0; i < 26; i += 1) { const k = i / 25, x = X + lean + Math.cos(a) * long * k, y = Y - T - (up * k - 1.15 * k * k) * long * 0.75; for (const s of [-1, 1]) dab(x + s * 1.5, y + 5 * (1 - 0.3 * k), 8 * (1.05 - 0.6 * k), 1.5, Math.PI / 2 + s * 0.35 + Math.cos(a) * 0.5, lay(lay(hex('#34502a'), hex('#a3b163'), clamp01(0.35 + 0.5 * k + 0.3 * (own() - 0.5) - 0.2 * Math.cos(a))), HAZE, far), 0.9); } } };
  for (let i = 0; i < 46; i += 1) tree((i + 0.6 * own()) / 46, LINE - 0.01, 0.10 + 0.05 * own(), 0.055 + 0.02 * own(), hex('#4f6d50'), hex('#93a878'), 0.55, 1.4);
  for (let i = 0; i < 60; i += 1) tree((i + 0.7 * own()) / 60, LINE - 0.012, 0.045 + 0.02 * own(), 0.035 + 0.015 * own(), hex('#4f6d50'), hex('#93a878'), 0.5, 1.4);
  palm(0.165, LINE - 0.02, 0.44, 0.22); palm(0.70, LINE - 0.02, 0.40, 0.3); palm(0.735, LINE - 0.02, 0.33, 0.36);
  for (const [u, tall, wide] of [[0.03, 0.30, 0.16], [0.27, 0.24, 0.13], [0.40, 0.34, 0.18], [0.56, 0.25, 0.13], [0.63, 0.21, 0.11], [0.85, 0.32, 0.17], [0.95, 0.23, 0.12]]) tree(u, LINE - 0.03, tall, wide, hex('#2b4322'), hex('#96a957'), 0.12 + 0.12 * own(), 2.0);
  const d = Buffer.alloc(W * H * 3); for (let i = 0; i < d.length; i += 1) d[i] = Math.round(255 * clamp01(F[i])); const out = await sharp(d, { raw: { width: W, height: H, channels: 3 } }).blur(2.3).webp({ quality: 84 }).toFile(path.join(TEXTURES_DIR, 'rasoighar_garden.webp')); console.log(`rasoighar_garden.webp ${out.width} x ${out.height}, ${(out.size / 1024).toFixed(0)} KB`);
}
/* ---------------------------------------------------------------- the roti -- */
if (what.includes('roti')) {
  const spots = []; for (let i = 0; i < 230; i += 1) { const a = hash(i, 1) * TAU, r = 0.93 * Math.sqrt(hash(i, 2)), big = hash(i, 3) ** 2.4; spots.push([Math.cos(a) * r, Math.sin(a) * r, 0.018 + 0.085 * big, 0.45 + 0.55 * hash(i, 4), hash(i, 5), 0.65 + 0.6 * hash(i, 6), hash(i, 7) * TAU]); }
  const bubbles = []; for (let i = 0; i < 64; i += 1) { const a = hash(i, 11) * TAU, r = 0.9 * Math.sqrt(hash(i, 12)); bubbles.push([Math.cos(a) * r, Math.sin(a) * r, 0.05 + 0.13 * hash(i, 13) ** 1.6, 0.4 + 0.6 * hash(i, 14)]); }
  await paint('roti', 512, 512, (u, v) => {
    const x = u * 2 - 1, y = v * 2 - 1, r = Math.hypot(x, y), wx = x + 0.035 * (noise(x * 9 + 20, y * 9 + 20) - 0.5) + 0.018 * (noise(x * 26 + 9, y * 26 + 4) - 0.5), wy = y + 0.035 * (noise(x * 9 + 50, y * 9 + 31) - 0.5) + 0.018 * (noise(x * 26 + 70, y * 26 + 12) - 0.5); let brown = 0, char = 0, high = 0;
    for (const [px, py, s, k, own, flat, turn] of spots) { const dx = wx - px, dy = wy - py; if (Math.abs(dx) + Math.abs(dy) > s * 3) continue; const c = Math.cos(turn), n = Math.sin(turn), d = Math.hypot(dx * c + dy * n, (dy * c - dx * n) / flat) / s, soft = Math.exp(-(d ** 2.6)) * k; brown = Math.max(brown, soft); if (own > 0.62) char = Math.max(char, smooth((0.62 - d) / 0.4) * k * (0.6 + 0.4 * noise(x * 60 + 90, y * 60 + 90))); }
    for (const [px, py, s, k] of bubbles) { const d = Math.hypot(x - px, y - py) / s; if (d < 1) high = Math.max(high, (1 - d * d) ** 1.5 * k); }
    const cloud = 0.3 * noise(x * 4 + 30, y * 4 + 30) + 0.14 * noise(x * 15 + 3, y * 15 + 8), rim = 0.12 * ramp(0.86, 0.97, r); return [clamp01(0.92 * brown + cloud * 0.5 + rim), clamp01(high * 0.85 + 0.15 * noise(x * 22 + 7, y * 22 + 7)), char];
  }, { quality: 92 });
}
/* ---------------------------------------------------------------- the curtain -- */
if (what.includes('curtain')) {
  const BASE = hex('#f3e3bd'), LEAF = hex('#c8772b'), STEM = hex('#7f8f4a'), BAND = hex('#b8502c');
  await paint('curtain', 256, 512, (u, v) => { const yarn = 0.955 + 0.045 * noise(u * 128, 1, 128, 1) + 0.045 * noise(1, v * 256, 256, 2) - 0.02; let c = BASE; const row = Math.floor(v * 8), X = (u * 4 + (row % 2) * 0.5) % 1 - 0.5, Y = (v * 8) % 1 - 0.5; const a = Math.atan2(Y, X), r = Math.hypot(X, Y); c = lay(c, STEM, 0.75 * smooth((0.022 - Math.abs(X + 0.03 * Math.sin(Y * 9))) / 0.02) * smooth((-0.02 - Y) / 0.05) * smooth((Y + 0.36) / 0.05)); c = lay(c, LEAF, 0.85 * smooth((0.085 + 0.1 * Math.abs(Math.cos(a * 2.5)) - r) / 0.02)); c = lay(c, BASE, 0.9 * smooth((0.04 - r) / 0.015)); if (v < 0.13) { const k = v / 0.13; c = lay(c, BAND, smooth((0.42 - Math.abs(k - 0.5)) / 0.05)); const q = Math.abs(((u * 12) % 1) - 0.5) + Math.abs(k - 0.5) * 1.3; c = lay(c, BASE, 0.9 * smooth((0.24 - q) / 0.05)); } return [...c.map((q) => q * yarn), 1]; });
}
