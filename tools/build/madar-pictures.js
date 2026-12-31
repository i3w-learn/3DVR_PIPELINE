#!/usr/bin/env node
/**
 * The far green world of "How a butterfly grows", as a macro lens sees it: one free photograph of a meadow, all round, with a small pond laid
 * into it, put out of focus with a round opening, so that every light becomes a soft round. And the grass that stands near the bush.
 *
 *   node tools/build/madar-pictures.js
 *     reads  raw/textures/madar/meadow_1k.hdr (Poly Haven "Meadow", CC0; not in git)
 *     writes app/assets/textures/madar_van.webp, app/assets/textures/madar_ghaas.webp, app/assets/hdri/madar.jpg
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../lib/paths.js';

const W = 1024, H = 512, TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };

/** A picture with the whole range of light (Radiance, run-length rows). */
async function radiance(file) {
  const b = await fs.readFile(file); let at = b.indexOf('\n\n') + 2; at = b.indexOf('\n', at) + 1; const out = new Float32Array(W * H * 3), row = new Uint8Array(W * 4);
  for (let y = 0; y < H; y += 1) { at += 4; for (let c = 0; c < 4; c += 1) for (let x = 0; x < W;) { let n = b[at++]; if (n > 128) { n -= 128; const v = b[at++]; while (n--) row[x++ + c * W] = v; } else while (n--) row[x++ + c * W] = b[at++]; } for (let x = 0; x < W; x += 1) { const e = row[x + 3 * W], f = e ? 2 ** (e - 136) : 0; for (let c = 0; c < 3; c += 1) out[(y * W + x) * 3 + c] = row[x + c * W] * f; } } return out;
}
const src = await radiance(path.join(ROOT, 'raw/textures/madar/meadow_1k.hdr'));

/** Which way of the photograph is straight ahead (0 to 1 across it). */
const AHEAD = 0.36; const turned = new Float32Array(W * H * 3);
for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const u = Math.floor(((x / W - 0.5 + AHEAD + 1) % 1) * W); for (let c = 0; c < 3; c += 1) turned[(y * W + x) * 3 + c] = Math.min(9, src[(y * W + u) * 3 + c]); }
// The pond: ahead and to the right, a flat oval below the far bank; it mirrors what stands above it.
const POND = { x: 0.575, wide: 0.15, top: 2.0, deep: 8.0 };
for (let y = 0; y < H; y += 1) { const down = (y + 0.5) / H * 180 - 90; if (down < 0.5 || down > 14) continue; for (let x = 0; x < W; x += 1) {
  const a = ((x + 0.5) / W - POND.x) / POND.wide, e = 0.12 * Math.sin(x * 0.11) + 0.07 * Math.sin(x * 0.29 + 1), mid = (POND.top + POND.deep) / 2, b = (down - mid) / ((POND.deep - POND.top) / 2), k = smooth((1 - Math.hypot(a, b) + e) / 0.22); if (k <= 0) continue;
  const up = Math.min(H / 2 - 1, Math.max(0, Math.round(H / 2 - (2 + (down - POND.top) * 4.2) / 180 * H))), i = (y * W + x) * 3, j = (up * W + x) * 3, dim = 0.72; for (let c = 0; c < 3; c += 1) turned[i + c] = mix(turned[i + c], turned[j + c] * dim + [0.03, 0.05, 0.05][c], k);
} }
// A few small lights: sun on leaves and on the water. Out of focus each becomes one soft round.
for (let n = 0; n < 120; n += 1) { const water = n < 16, x = water ? (POND.x + (some(n, 1) - 0.5) * POND.wide * 1.5) * W : some(n, 1) * W, y = H / 2 + (water ? mix(POND.top + 0.8, POND.deep - 1, some(n, 2)) : mix(-34, -4, some(n, 2))) / 180 * H, i = (Math.floor(y) * W + Math.floor(x)) * 3, k = (water ? 20 : 26) * (0.25 + some(n, 3)); if (i < 0 || i + 2 >= turned.length) continue; const hue = water ? [1, 1, 0.92] : [0.95, 1, 0.62]; for (let c = 0; c < 3; c += 1) turned[i + c] += k * hue[c]; }

/** Out of focus: the mean over a round opening, wider where the ground is near. */
function blurred(r0, r1) {
  const out = new Float32Array(W * H * 3); for (let y = 0; y < H; y += 1) { const lat = ((y + 0.5) / H - 0.5) * Math.PI, R = mix(r0, r1, smooth((lat - 0.05) / 0.5)), wide = Math.min(8, 1 / Math.max(0.12, Math.cos(lat))); const list = []; for (let j = -Math.ceil(R); j <= R; j += 1) { const half = Math.sqrt(Math.max(0, R * R - j * j)) * wide; list.push([j, half]); }
    // Rows are summed once, so a wide opening costs no more than a small one.
    const acc = new Float64Array(W * 3), n0 = list.reduce((s, [, h]) => s + 2 * h + 1, 0); for (const [j, half] of list) { let yy = y + j; if (yy < 0) yy = -yy - 1; if (yy >= H) yy = 2 * H - 1 - yy; const h = Math.floor(half), f = (2 * half + 1) / (2 * h + 1); for (let c = 0; c < 3; c += 1) { let s = 0; for (let x = -h; x <= h; x += 1) s += turned[(yy * W + ((x % W) + W) % W) * 3 + c]; for (let x = 0; x < W; x += 1) { acc[x * 3 + c] += s * f; s += turned[(yy * W + (x + h + 1) % W) * 3 + c] - turned[(yy * W + ((x - h) % W + W) % W) * 3 + c]; } } }
    for (let x = 0; x < W * 3; x += 1) out[y * W * 3 + x] = acc[x] / n0; } return out;
}
const soft = blurred(12, 20);
/** Colour: calm olive greens, a little warm in the light and cool in the shade, never white. */
const graded = (r, g, b, down) => { const l0 = 0.25 * r + 0.65 * g + 0.1 * b, sky = smooth((b / Math.max(1e-4, g) - 0.8) / 0.25) * smooth((l0 - 0.25) / 0.5); r = Math.min(r, g * 1.04); b = Math.min(b, g * mix(0.62, 0.95, sky)); const earth = smooth((down - 0.03) / 0.12); r *= mix(1, 0.86, earth); g *= mix(1, 1.1, earth); b *= mix(1, 0.8, earth);
  [r, g, b] = [mix(r, l0 * 0.80, sky), mix(g, l0 * 0.86, sky), mix(b, l0 * 0.66, sky)]; const k = 1.12; return [r, g, b].map((v) => Math.max(0, (v * k) / (1 + v * 1.25))); };
const srgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const paint = (field, noise) => { const px = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i += 1) { const c = graded(field[i * 3], field[i * 3 + 1], field[i * 3 + 2], Math.floor(i / W) / H - 0.5); for (let q = 0; q < 3; q += 1) px[i * 3 + q] = Math.max(0, Math.min(255, Math.round(srgb(clamp01(c[q])) * 255 + (some(i, 7) - 0.5) * noise))); } return sharp(px, { raw: { width: W, height: H, channels: 3 } }); };
await paint(soft, 1.6).webp({ quality: 90 }).toFile(path.join(ROOT, 'app/assets/textures/madar_van.webp'));
await paint(soft, 0).jpeg({ quality: 88 }).toFile(path.join(ROOT, 'app/assets/hdri/madar.jpg'));

/** Grass: three tufts, each once sharp and once out of focus; with single blades, gaps between them and tips of different heights. */
const blade = (x, h, lean, w, hue) => { const tx = x + lean, ty = 500 - h, mx = x + lean * 0.25, my = 500 - h * 0.6; return `<path d="M${x - w} 504 Q${mx - w * 0.8} ${my} ${tx} ${ty} Q${mx + w * 0.8} ${my} ${x + w} 504 Z" fill="url(#${hue})"/>`; };
const HUES = { a: ['#35491c', '#6f8a3a', '#a3b765'], b: ['#2c4018', '#577430', '#86a050'], c: ['#46551f', '#8a9a48', '#c0c37c'], d: ['#233612', '#43602a', '#6d8a45'] };
const tuft = (own, n, flowers) => { let s = ''; for (let i = 0; i < n; i += 1) { const k = i / n, x = 256 + (some(i, own) - 0.5) * 330, edge = 1 - Math.abs(x - 256) / 200, h = 130 + 330 * edge * (0.45 + 0.55 * some(i, own + 1)), lean = (x - 256) * 0.5 + (some(i, own + 2) - 0.5) * 110; s += blade(x, h, lean, 5 + 6 * some(i, own + 3), k < 0.4 ? 'd' : 'abc'[Math.floor(some(i, own + 4) * 3)]); } if (flowers) for (let i = 0; i < 6; i += 1) { const x = 110 + i * 56 + 20 * some(i, own + 5), y = 110 + 170 * some(i, own + 6); s += `<path d="M${x} ${y} Q${x + 6} ${(y + 500) / 2} ${mix(x, 256, 0.35)} 504" stroke="#6b8440" stroke-width="5" fill="none"/>`; for (let p = 0; p < 6; p += 1) { const a = p / 6 * TAU; s += `<ellipse cx="${x + Math.cos(a) * 17}" cy="${y + Math.sin(a) * 17}" rx="15" ry="11" transform="rotate(${a * 57.3} ${x + Math.cos(a) * 17} ${y + Math.sin(a) * 17})" fill="#d9cfe2"/>`; } s += `<circle cx="${x}" cy="${y}" r="10" fill="#d8b75a"/>`; } return s; };
const svg = (own, n, flowers) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs>${Object.entries(HUES).map(([k, [a, b, c]]) => `<linearGradient id="${k}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}</defs>${tuft(own, n, flowers)}</svg>`);
const cells = []; for (const [i, [own, n, f]] of [[3, 62, false], [21, 48, false], [43, 44, true]].entries()) {
  const pad = { top: 40, bottom: 0, left: 40, right: 40, background: { r: 0, g: 0, b: 0, alpha: 0 } }; for (const [j, blur] of [1.2, 9].entries()) {
    // Colour goes on under the clear part, so that no dark or white edge is seen.
    const once = await sharp(svg(own, n, f)).ensureAlpha().extend(pad).png().toBuffer(), small = await sharp(once).resize(512, 512, { fit: 'fill' }).png().toBuffer(), raw = await sharp(small).blur(blur).ensureAlpha().raw().toBuffer(), wide = await sharp(await sharp(small).flatten({ background: '#5f7836' }).png().toBuffer()).blur(blur + 2).removeAlpha().raw().toBuffer(); for (let q = 0; q < 512 * 512; q += 1) { const a = raw[q * 4 + 3] / 255; for (let c = 0; c < 3; c += 1) raw[q * 4 + c] = a > 0.02 ? mix(wide[q * 3 + c], raw[q * 4 + c], smooth(a)) : wide[q * 3 + c]; raw[q * 4 + 3] = 255 * a * smooth((511 - Math.floor(q / 512)) / (j ? 60 : 8)); }
    cells.push({ input: await sharp(raw, { raw: { width: 512, height: 512, channels: 4 } }).png().toBuffer(), left: i * 512, top: j * 512 });
  } }
await sharp({ create: { width: 1536, height: 1024, channels: 4, background: { r: 95, g: 120, b: 54, alpha: 0 } } }).composite(cells).webp({ quality: 86, alphaQuality: 90, exact: true }).toFile(path.join(ROOT, 'app/assets/textures/madar_ghaas.webp'));
for (const f of ['textures/madar_van.webp', 'textures/madar_ghaas.webp', 'hdri/madar.jpg']) console.log(f, (await fs.stat(path.join(ROOT, 'app/assets', f))).size);
