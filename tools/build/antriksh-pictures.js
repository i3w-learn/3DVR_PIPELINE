#!/usr/bin/env node
/**
 * The pictures of the Sun, the Earth and the Moon in "Sun, moon and earth" (app/src/builders/antriksh*.js).
 *
 *   node tools/build/antriksh-pictures.js [day clouds lights moon fire milky town light]
 *       reads   raw/textures/antriksh/   (not in the repository; where each file comes from stands in raw/textures/antriksh.meta.json)
 *       writes  app/assets/textures/antriksh_day|clouds|lights|moon|moonlean|fire|milky|town.webp and app/assets/hdri/antriksh.jpg
 *
 * day       the Earth without clouds. The maps show the hills on the floor of the sea; nobody sees those from space, so the sea is painted plain and deep here.
 * clouds    a map with clouds less the same map without: what is left are the clouds.
 * lights    the towns at night. In that picture one long thin row of lamps follows a border; it is taken out, for this lesson draws no border anywhere.
 * moon      the colour of the Moon; moonlean: which way its ground leans, from its measured heights (red: east, green: north).
 * fire      the boiling skin of the Sun, from numbers; it repeats on all sides.
 * milky     the Milky Way, from app/assets/planets/milkyway.webp, its single hard stars made soft.
 * town      the roofs of the small town all round the terrace, soft and blue as things are that lie far off in the evening; from numbers.
 * light     what the evening looks like all round, for the soft light from it; from numbers.
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';

const FROM = path.join(ROOT, 'raw/textures/antriksh'), WHAT = process.argv.slice(2), does = (n) => !WHAT.length || WHAT.includes(n);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, ramp = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const read = (name, W, H, grey = false) => { let s = sharp(path.join(FROM, name), { limitInputPixels: false }).resize(W, H, { kernel: 'lanczos3', fit: 'fill' }); s = grey ? s.greyscale() : s.removeAlpha().toColourspace('srgb'); return s.raw().toBuffer(); };
const keep = async (data, W, H, channels, name, quality) => { const i = await sharp(data, { raw: { width: W, height: H, channels } }).webp({ quality, smartSubsample: true, effort: 5 }).toFile(path.join(TEXTURES_DIR, `antriksh_${name}.webp`)); console.log(`antriksh_${name}.webp ${W}x${H} ${Math.round(i.size / 1024)} KB`); };
/** Lie flat: a soft copy of one channel (0 to 1), `r` places to each side, three times over: nearly a bell. */
const soft = (a, W, H, r) => { let from = a; for (let n = 0; n < 3; n += 1) { const mid = new Float32Array(W * H), out = new Float32Array(W * H), k = 1 / (2 * r + 1); for (let y = 0; y < H; y += 1) { let s = 0; for (let x = -r; x <= r; x += 1) s += from[y * W + ((x + W) % W)]; for (let x = 0; x < W; x += 1) { mid[y * W + x] = s * k; s += from[y * W + ((x + r + 1) % W)] - from[y * W + ((x - r + W) % W)]; } } for (let x = 0; x < W; x += 1) { let s = 0; for (let y = -r; y <= r; y += 1) s += mid[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y += 1) { out[y * W + x] = s * k; s += mid[Math.min(H - 1, y + r + 1) * W + x] - mid[Math.max(0, y - r) * W + x]; } } from = out; } return from; };
const hash = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

if (does('day')) {
  const W = 4096, H = 2048, d = await read('day.jpg', W, H), wet = new Float32Array(W * H);
  for (let i = 0; i < W * H; i += 1) { const r = d[i * 3] / 255, g = d[i * 3 + 1] / 255, b = d[i * 3 + 2] / 255; wet[i] = ramp(0.12, 0.4, (b - Math.max(r, g * 0.8)) / (b + 0.05)) * ramp(0.75, 0.6, r); }
  const shore = soft(wet, W, H, 7), out = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i += 1) { const r = d[i * 3] / 255, g = d[i * 3 + 1] / 255, b = d[i * 3 + 2] / 255, k = wet[i], y = Math.abs(90 - ((Math.floor(i / W) + 0.5) / H) * 180) / 90;
    // The sea: deep blue, a breath lighter where it is shallow and near the land; the true shallows shine through a little.
    const low = ramp(0.2, 0.62, b), near = ramp(1, 0.45, shore[i]), s = [mix(0.022, 0.05, near) + 0.03 * low, mix(0.085, 0.2, near) + 0.13 * low, mix(0.25, 0.37, near) + 0.13 * low];
    const lum = 0.3 * r + 0.59 * g + 0.11 * b, sat = 1.16, up = (v) => clamp01((lum + (v - lum) * sat) * 1.16 + 0.012), land = [up(r) * 1.02, up(g) * 1.02, up(b) * 0.97];
    for (let q = 0; q < 3; q += 1) out[i * 3 + q] = Math.round(255 * clamp01(mix(land[q], s[q] * (1 - 0.12 * y), k))); }
  await keep(out, W, H, 3, 'day', 84);
}
if (does('clouds')) {
  const W = 2048, H = 1024, a = await read('cloudy.jpg', W, H), b = await read('clear.jpg', W, H), out = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i += 1) { let k = 0; for (let q = 0; q < 3; q += 1) { const u = a[i * 3 + q] / 255, v = b[i * 3 + q] / 255; k += clamp01((u - v) / Math.max(0.16, 1 - v)) / 3; } const grey = Math.min(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]) / 255; k = Math.min(k * 1.05, grey * 1.1); const lat = 90 - ((Math.floor(i / W) + 0.5) / H) * 180, end = ramp(62, 54, lat) * ramp(-66, -58, lat); k = clamp01(ramp(0.05, 0.95, k) * end); out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = Math.round(255 * k); }
  await keep(out, W, H, 3, 'clouds', 80);
}
if (does('lights')) {
  const W = 3600, H = 1800, d = await read('n01.jpg', W, H), a = new Float32Array(W * H); for (let i = 0; i < W * H; i += 1) { const r = d[i * 3] / 255, b = d[i * 3 + 2] / 255; a[i] = clamp01((r - b * 0.62 - 0.1) * 1.9); }
  // The row of lamps: wherever it runs, what stands there is scattered anew from what lies around it.
  const ROW = [[68.0, 23.6], [71.0, 24.4], [70.0, 25.7], [70.2, 26.6], [69.5, 27.1], [70.4, 28.0], [71.9, 27.8], [72.9, 29.0], [73.4, 29.9], [74.4, 30.9], [74.6, 31.7], [75.3, 32.3], [74.6, 32.8], [74.0, 33.3], [73.9, 34.4]], wide = 0.62, round = soft(a, W, H, 11), px = (lon) => ((lon + 180) / 360) * W, py = (lat) => ((90 - lat) / 180) * H;
  for (let y = Math.floor(py(35.5)); y < py(22.5); y += 1) for (let x = Math.floor(px(66.5)); x < px(77); x += 1) { const lon = ((x + 0.5) / W) * 360 - 180, lat = 90 - ((y + 0.5) / H) * 180; let far = 9; for (let n = 0; n < ROW.length - 1; n += 1) { const [p, q] = [ROW[n], ROW[n + 1]], ex = q[0] - p[0], ey = q[1] - p[1], t = clamp01(((lon - p[0]) * ex + (lat - p[1]) * ey) / (ex * ex + ey * ey)); far = Math.min(far, Math.hypot(lon - p[0] - ex * t, lat - p[1] - ey * t)); } const k = ramp(wide, wide * 0.72, far); if (k > 0) { const i = y * W + x, h = hash(x >> 1, y >> 1); a[i] = mix(a[i], Math.min(0.55, round[i] * 0.8) * (h > 0.86 ? 2.6 : 0.4), k); } }
  const halo = soft(a, W, H, 3), full = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i += 1) { const v = clamp01(a[i] * 0.9 + halo[i] * 0.8); full[i * 3] = full[i * 3 + 1] = full[i * 3 + 2] = Math.round(255 * v); }
  const small = await sharp(full, { raw: { width: W, height: H, channels: 3 } }).resize(2048, 1024).raw().toBuffer(); await keep(small, 2048, 1024, 3, 'lights', 84);
}
if (does('moon')) {
  const W = 2048, H = 1024, d = await read('moon4k.tif', W, H), out = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i += 1) { const l = (d[i * 3] * 0.3 + d[i * 3 + 1] * 0.59 + d[i * 3 + 2] * 0.11) / 255, k = clamp01((l - 0.2) / 0.62), v = 0.17 + 0.76 * k ** 1.12; for (let q = 0; q < 3; q += 1) { const own = d[i * 3 + q] / 255 / Math.max(0.05, l); out[i * 3 + q] = Math.round(255 * clamp01(v * mix(1, own, 1.2) * [1.03, 1, 0.955][q])); } }
  await keep(out, W, H, 3, 'moon', 84);
  const h = await sharp(path.join(FROM, 'ldem16.tif'), { limitInputPixels: false }).resize(W, H, { fit: 'fill' }).toColourspace('grey16').raw({ depth: 'ushort' }).toBuffer(), z = new Uint16Array(h.buffer, h.byteOffset, W * H), at = (x, y) => z[Math.min(H - 1, Math.max(0, y)) * W + ((x + W) % W)] * 0.5, lean = Buffer.alloc(W * H * 3), step = (2 * Math.PI * 1737400) / W;
  for (let y = 0; y < H; y += 1) { const c = Math.max(0.12, Math.cos((0.5 - (y + 0.5) / H) * Math.PI)); for (let x = 0; x < W; x += 1) { const e = (at(x + 1, y) - at(x - 1, y)) / (2 * step * c), n = (at(x, y - 1) - at(x, y + 1)) / (2 * step), i = (y * W + x) * 3, to = (v) => Math.round(255 * (0.5 + 0.5 * Math.tanh(v * 2.6))); lean[i] = to(e); lean[i + 1] = to(n); lean[i + 2] = 128; } }
  await keep(lean, W, H, 3, 'moonlean', 88);
}
if (does('fire')) {
  // Soft grains (red): round warm bumps that melt into each other, so there is no seam anywhere; broad bright streams (green); clouds (blue). All repeat.
  const N = 512, out = Buffer.alloc(N * N * 3), val = (x, y, n, own) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), f = (p, q) => hash(((p % n) + n) % n + own * 131, ((q % n) + n) % n + own * 57); return mix(mix(f(i, j), f(i + 1, j), u), mix(f(i, j + 1), f(i + 1, j + 1), u), v); }, fbm = (u, v, n, own, many = 4) => { let s = 0, w = 0.5, all = 0, k = n; for (let q = 0; q < many; q += 1) { s += w * val(u * k, v * k, k, own + q); all += w; w *= 0.55; k *= 2; } return s / all; };
  const grains = (u, v, n, own) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let sum = 0; for (let q = -2; q < 3; q += 1) for (let p = -2; p < 3; p += 1) { const c = (((i + p) % n) + n) % n, e = (((j + q) % n) + n) % n, d2 = (i + p + 0.1 + 0.8 * hash(c + own * 71, e) - x) ** 2 + (j + q + 0.1 + 0.8 * hash(c, e + own * 91) - y) ** 2; sum += (0.55 + 0.45 * hash(c + own * 17, e + 7)) * Math.exp(-d2 / 0.3); } return sum; };
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const u = x / N, v = y / N, du = 0.05 * (fbm(u, v, 5, 3, 3) - 0.5), dv = 0.05 * (fbm(u, v, 5, 9, 3) - 0.5), grain = 0.62 * ramp(0.35, 1.15, grains(u + du, v + dv, 20, 1)) + 0.38 * ramp(0.35, 1.15, grains(u - dv, v + du, 34, 4)), n = fbm(u + du * 2.6, v + dv * 2.6, 4, 21, 3), stream = Math.exp(-(((n - 0.5) / 0.085) ** 2)), o = (y * N + x) * 3; out[o] = 255 * clamp01(grain); out[o + 1] = 255 * clamp01(stream * ramp(0.3, 0.6, fbm(u, v, 3, 44, 3))); out[o + 2] = 255 * clamp01(ramp(0.25, 0.75, fbm(u, v, 4, 33, 4))); }
  await keep(out, N, N, 3, 'fire', 90);
}

if (does('milky')) { const i = await sharp(path.join(ROOT, 'app/assets/planets/milkyway.webp')).resize(1024, 512).blur(2.2).webp({ quality: 88, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'antriksh_milky.webp')); console.log(`antriksh_milky.webp ${Math.round(i.size / 1024)} KB`); }
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
if (does('town')) {
  // 360 degrees wide, from 12 degrees under the eye to 16 over it. Three rows of houses, each farther row paler; lit windows; a temple tower; round trees.
  const W = 4096, H = 320, LOW = -12, HIGH = 16, buf = new Float32Array(W * H * 4), rnd = (() => { let q = 9176; return () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }; })(), X = (deg) => (deg / 360) * W, Y = (el) => ((HIGH - el) / (HIGH - LOW)) * H;
  const put = (x, y, c, k) => { const X0 = ((x % W) + W) % W; if (y < 0 || y >= H || k <= 0) return; const o = (y * W + X0) * 4; for (let q = 0; q < 3; q += 1) buf[o + q] = mix(buf[o + q], c[q], k); buf[o + 3] = mix(buf[o + 3], 1, k); };
  const shape = (x0, x1, y0, y1, hue, d, e = 1.3) => { for (let y = Math.floor(Y(y1)) - 3; y <= Math.ceil(Y(y0)) + 3; y += 1) for (let x = Math.floor(X(x0)) - 3; x <= Math.ceil(X(x1)) + 3; x += 1) { const a = (x + 0.5) / W * 360, b = HIGH - ((y + 0.5) / H) * (HIGH - LOW), k = ramp(e * 0.05, -e * 0.05, d(a, b)); put(x, y, typeof hue === 'function' ? hue(a, b) : hue, k); } }, box = (x0, x1, y0, y1, hue, e) => shape(x0, x1, y0, y1, hue, (a, b) => Math.max(Math.abs(a - (x0 + x1) / 2) - (x1 - x0) / 2, Math.abs(b - (y0 + y1) / 2) - (y1 - y0) / 2), e), ball = (x, y, r, hue, e = 3) => shape(x - r, x + r, y - r, y + r, hue, (a, b) => Math.hypot(a - x, b - y) - r + 0.16 * Math.sin(a * 5 + y) * Math.sin(b * 6), e);
  // One calm dark silhouette, far away. The windows are few, small and at no even distance, and there are none where a ball or a face stands before the town (`free`; 180 is straight ahead).
  const ROWS = [{ far: 1, hues: ['#2b3068', '#2d3269', '#292e64'], top: 1.0, more: 2.3, wide: 5, e: 5, lit: 0.05 }, { far: 0, hues: ['#22264f', '#242850', '#20244b'], top: -1.6, more: 2.6, wide: 9, e: 4.2, lit: 0.1 }], WIN = [hex('#f0b066'), hex('#e89d50'), hex('#efbf80')], free = (a) => { const q = ((a % 360) + 360) % 360; return (q > 190.5 && q < 202) || q > 234 || q < 88; };
  for (const [n, R] of ROWS.entries()) {
    for (let a = 0; a < 360;) { const w = R.wide * (0.7 + 0.8 * rnd()), top = R.top + R.more * rnd(), c = hex(R.hues[Math.floor(rnd() * R.hues.length)]), up = lay(c, hex('#5a5490'), 0.12), wall = (x, y) => lay(up, lay(c, hex('#1a1e44'), 0.4), ramp(top, top - 9, y));
      box(a, a + w * 1.02, LOW - 1, top, wall, R.e); box(a - 0.1, a + w * 1.02 + 0.1, top - 0.16, top + 0.2, up, R.e); const extra = rnd(); if (extra > 0.6) box(a + w * 0.12, a + w * 0.42, top, top + 1.5, wall, R.e); else if (extra > 0.35) { const q = a + w * (0.3 + 0.4 * rnd()); box(q - 0.55, q + 0.55, top + 0.35, top + 1.35, lay(c, hex('#10143a'), 0.35), R.e); box(q - 0.4, q + 0.4, top + 1.3, top + 1.55, lay(c, hex('#10143a'), 0.35), R.e); }
      const many = Math.max(1, Math.round(w / 1.5)); for (let i = 0; i < many; i += 1) for (let r = 0; r < 3; r += 1) if (rnd() < R.lit) { const s = (n ? 0.2 : 0.14) * (0.8 + 0.5 * rnd()), x = a + ((i + 0.2 + 0.6 * rnd()) / many) * w * 0.94, y = top - 0.9 - (r + 0.5 * rnd()) * 1.7, hue = WIN[Math.floor(rnd() * 3)]; if (!free(x)) continue; for (let yy = Math.floor(Y(y + s * 5)); yy < Y(y - s * 5); yy += 1) for (let xx = Math.floor(X(x - s * 5)); xx < X(x + s * 5); xx += 1) { const d = Math.hypot(xx / W * 360 - x, HIGH - (yy / H) * (HIGH - LOW) - y) / s; put(xx, yy, hue, 0.26 * Math.exp(-d * 0.8)); } box(x - s, x + s, y - s * 1.2, y + s * 1.2, hue, 3); }
      a += w; }
    // Trees between the houses.
    for (let i = 0; i < 26; i += 1) { const x = rnd() * 360, y = R.top - 0.4 + rnd(), g = lay(hex('#1c2a4c'), hex(R.hues[0]), 0.6); for (let q = 0; q < 6; q += 1) ball(x + (rnd() - 0.5) * 3.4, y + (rnd() - 0.4) * 2, 0.9 + rnd() * 0.7, g, 4); box(x - 0.2, x + 0.2, LOW, y, g, 3); }
    // A temple tower with its lamp, far on the right; and once more behind the child.
    if (n === 1) for (const at of [214, 40]) { const T = hex('#2b2f66'), t0 = 0.4; shape(at - 2.4, at + 2.4, t0 - 5, t0 + 6.2, (a, b) => lay(T, hex('#4a4684'), 0.25 * ramp(at + 1.5, at - 1.8, a)), (a, b) => { const k = clamp01((b - t0) / 5.6), w = b < t0 ? 2.1 : 2.0 * (1 - k ** 1.9) ** 0.8; return Math.max(Math.abs(a - at) - w, b - t0 - 5.7); }, 2.2); }
  }
  const out = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i += 1) { for (let q = 0; q < 3; q += 1) out[i * 4 + q] = Math.round(255 * clamp01(buf[i * 4 + q])); out[i * 4 + 3] = Math.round(255 * clamp01(buf[i * 4 + 3])); }
  const i = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).blur(1.9).webp({ quality: 82, alphaQuality: 90, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'antriksh_town.webp')); console.log(`antriksh_town.webp ${W}x${H} ${Math.round(i.size / 1024)} KB`);
}
if (does('light')) {
  const W = 512, H = 256, out = Buffer.alloc(W * H * 3), TOP = hex('#27336e'), MID = hex('#5a6cc0'), RIM = hex('#b487a8'), FLOOR = hex('#6b4a3c'), WARM = hex('#ffcf8a');
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const el = 90 - ((y + 0.5) / H) * 180, az = ((x + 0.5) / W) * 360; let c = el > 0 ? lay(lay(RIM, MID, ramp(0, 16, el)), TOP, ramp(14, 75, el)) : lay(RIM, FLOOR, ramp(0, -14, el)); /* where the Sun floats: to the left of the child who looks to -z, which is the middle of the picture */ for (const [a, b, r, k] of [[112, 14, 24, 1], [262, 2, 9, 0.75], [30, 0, 9, 0.6]]) { const d = Math.hypot(Math.min(Math.abs(az - a), 360 - Math.abs(az - a)), (el - b) * 1.1); c = lay(c, WARM, k * Math.exp(-((d / r) ** 2))); } for (let q = 0; q < 3; q += 1) out[(y * W + x) * 3 + q] = Math.round(255 * clamp01(c[q])); }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 90 }).toFile(path.join(ROOT, 'app/assets/hdri/antriksh.jpg')); console.log('hdri/antriksh.jpg');
}
