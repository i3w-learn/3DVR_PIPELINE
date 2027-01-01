#!/usr/bin/env node
/**
 * The garden behind the veranda of "Our five senses": a real one, as a lens sees it that is set sharp on the girl.
 *
 *   node tools/build/indriya-garden.js <folder>     writes app/assets/textures/indriya_garden.webp and app/assets/hdri/indriya.jpg
 *
 * Two panoramas of Poly Haven (CC0), both with the sun low at the same side, are joined in their own light: the trees, bushes and the path of
 * "Ninomaru Teien" and the lawn with its long shadows of "Je Gray 02". <folder> holds them (they are too large to be kept here; fetched once):
 *   https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/ninomaru_teien_4k.hdr   as ninomaru_teien.hdr
 *   https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/je_gray_02_4k.hdr       as je_gray_02.hdr
 * Then each point becomes a round disc, as in a camera: small on the lawn near the veranda, larger the farther away; that is done before the light is turned
 * into colours, so lights between the leaves stay bright and round. The small second picture is only for the shine in eyes, brass and hair.
 *
 * The sky of the photograph is far brighter than paper: as it is it would be bare white. So the sky gets its own colour before the lens: a pale warm blue
 * above, cream where a thin cloud lies, and soft gold low at the side of the sun and in the small gaps between far leaves.
 *
 * The picture goes from 75 degrees left to 75 right and from 24 degrees below the eye to 48 above (indriya-place.js bends it back the same way).
 */
import fs from 'node:fs';
import path from 'node:path';

import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';

const from = process.argv[2]; if (!from) { console.error('say where the two .hdr files are'); process.exit(2); }
const clamp01 = (k) => Math.min(1, Math.max(0, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
/** A picture in Radiance's own form: light as numbers that may be far above 1. */
function light(file) {
  const b = fs.readFileSync(path.join(from, file)); let p = 0; const line = () => { let s = ''; while (b[p] !== 10) { s += String.fromCharCode(b[p]); p += 1; } p += 1; return s; }; while (line() !== '');
  const [, h, , w] = line().split(' '), H = Number(h), W = Number(w), d = new Float32Array(W * H * 3), row = new Uint8Array(W * 4);
  for (let y = 0; y < H; y += 1) { p += 4; for (let c = 0; c < 4; c += 1) { let x = 0; while (x < W) { let n = b[p]; p += 1; if (n > 128) { n -= 128; row.fill(b[p], c * W + x, c * W + x + n); p += 1; x += n; } else { for (let q = 0; q < n; q += 1) row[c * W + x + q] = b[p + q]; p += n; x += n; } } } for (let x = 0; x < W; x += 1) { const e = row[3 * W + x], f = e ? 2 ** (e - 136) : 0; for (let c = 0; c < 3; c += 1) d[(y * W + x) * 3 + c] = row[c * W + x] * f; } }
  /** The light from `yaw` (degrees, 0 the middle of the panorama) and `up`. */
  return (yaw, up, out) => { const x = ((((yaw + 180) / 360) % 1) + 1) % 1 * W - 0.5, y = Math.min(H - 1.001, Math.max(0, ((90 - up) / 180) * H - 0.5)), i = Math.floor(x), j = Math.floor(y), a = x - i, c = y - j, i0 = (i + W) % W, i1 = (i + 1) % W; for (let q = 0; q < 3; q += 1) out[q] = mix(mix(d[(j * W + i0) * 3 + q], d[(j * W + i1) * 3 + q], a), mix(d[((j + 1) * W + i0) * 3 + q], d[((j + 1) * W + i1) * 3 + q], a), c); return out; };
}
const trees = light('ninomaru_teien.hdr'), lawn = light('je_gray_02.hdr');
/** Where the middle of our picture looks in both, how bright each is taken, and the brightest a single point may be. */
const TREES = -17, LAWN = -14, BRIGHT = [0.86, 1.6], MOST = 6;
const W = 1536, H = 738, UP = 48, DOWN = -24, WIDE = 150, hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
/** How much of the gravel path of the trees' picture is kept at (yaw, up): it comes from the light gap at the right and widens to us. */
const pathAt = (yaw, up) => { const k = clamp01((-5.6 - up) / 16), mid = mix(29, -6, k ** 0.62), half = mix(1.2, 21, k ** 1.1); return smooth((half - Math.abs(yaw - mid)) / (1.2 + 3 * k)); };
const base = new Float32Array(W * H * 3), a = [0, 0, 0], b = [0, 0, 0], SUN = [52, 20], WARM = [1.1, 1.0, 0.8], HAZE = [1.0, 0.86, 0.58], film = (l) => clamp01((l * (2.51 * l + 0.03)) / (l * (2.43 * l + 0.59) + 0.14));
for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
  const yaw = ((i + 0.5) / W - 0.5) * WIDE, up = mix(UP, DOWN, (j + 0.5) / H); trees(yaw + TREES, up, a); lawn(yaw + LAWN, up - 0.4, b);
  const seam = -7.4 + 1.5 * (noise(yaw * 0.32 + 40, 3) - 0.5) + 1.2 * (noise(yaw * 1.4 + 9, 7) - 0.5), k = ramp(seam + 0.9, seam - 0.9, up) * (1 - 0.92 * pathAt(yaw, up));
  for (let c = 0; c < 3; c += 1) { let v = mix(a[c] * BRIGHT[0], b[c] * BRIGHT[1], k); v = Math.min(MOST, v); base[(j * W + i) * 3 + c] = v; }
}
/** The sky: where it is (`open`, 0 to 1), and which colour it gets there. A colour is said as it shall look; `lightOf` finds the light that looks so. */
const lightOf = (hex) => [1, 3, 5].map((k, c) => { const want = (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2; let lo = 0, hi = 8; for (let n = 0; n < 40; n += 1) { const m = (lo + hi) / 2; if (film(m * 0.86) < want) lo = m; else hi = m; } return lo / WARM[c]; }), BLUE = lightOf('#b9d6e4'), PALE = lightOf('#cfe0e2'), CLOUD = lightOf('#e6ebe2'), CREAM = lightOf('#eeeacb'), GOLD = lightOf('#f8e6ae'), open = new Float32Array(W * H);
for (let j = 0; j < H; j += 1) { const up = mix(UP, DOWN, (j + 0.5) / H); for (let i = 0; i < W; i += 1) { const o = (j * W + i) * 3; open[j * W + i] = ramp(0.42, 1.15, 0.3 * base[o] + 0.55 * base[o + 1] + 0.15 * base[o + 2]) * ramp(-3.5, -1, up); } }
/** How open the sky is round a point: small gaps between leaves have little of it. */
const wide = (() => { const R = Math.round((3.2 * W) / WIDE), n = 2 * R + 1, across = new Float32Array(W * H), all = new Float32Array(W * H), at = (v, m) => Math.min(m - 1, Math.max(0, v)); for (let j = 0; j < H; j += 1) { let s = 0; for (let x = -R; x <= R; x += 1) s += open[j * W + at(x, W)]; for (let i = 0; i < W; i += 1) { across[j * W + i] = s / n; s += open[j * W + at(i + R + 1, W)] - open[j * W + at(i - R, W)]; } } for (let i = 0; i < W; i += 1) { let s = 0; for (let y = -R; y <= R; y += 1) s += across[at(y, H) * W + i]; for (let j = 0; j < H; j += 1) { all[j * W + i] = s / n; s += across[at(j + R + 1, H) * W + i] - across[at(j - R, H) * W + i]; } } return all; })();
for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const n = j * W + i, k = open[n]; if (k < 0.004) continue; const yaw = ((i + 0.5) / W - 0.5) * WIDE, up = mix(UP, DOWN, (j + 0.5) / H), sun = Math.exp(-((Math.hypot(yaw - SUN[0], (up - SUN[1] + 12) * 1.7) / 19) ** 2)), low = ramp(24, 2, up), thin = ramp(0.42, 0.74, 0.62 * noise(yaw * 0.07 + 3, up * 0.17 + 5) + 0.38 * noise(yaw * 0.19 + 31, up * 0.4 + 2)), gold = clamp01(0.9 * sun + 0.4 * ramp(0.55, 0.15, wide[n]) + 0.1 * low), warm = (c, v) => (gold < 0.5 ? mix(v, CREAM[c], gold * 2) : mix(CREAM[c], GOLD[c], gold * 2 - 1)); /* from blue to gold by way of cream: never pink */ for (let c = 0; c < 3; c += 1) base[n * 3 + c] = mix(base[n * 3 + c], warm(c, mix(mix(BLUE[c], PALE[c], low), CLOUD[c], 0.6 * thin)), k); }
/** The lens: every point spread over a round disc. */
const PER = W / WIDE, LENS = 1.55 * PER, DOTS = 150, spiral = Array.from({ length: DOTS }, (_, n) => { const r = Math.sqrt((n + 0.5) / DOTS), t = n * 2.39996; return [Math.cos(t) * r, Math.sin(t) * r]; }), seen = new Float32Array(W * H * 3), clear = new Float32Array(W * H);
for (let j = 0; j < H; j += 1) { const up = mix(UP, DOWN, (j + 0.5) / H), away = up < -1 ? Math.min(60, 1.5 / Math.tan((-up * Math.PI) / 180)) : 60, r = LENS * Math.max(0.3, 1 - 2.6 / Math.max(2.7, away)); for (let i = 0; i < W; i += 1) { const turn = hash(i, j) * 6.283, ca = Math.cos(turn), sa = Math.sin(turn); let R = 0, G = 0, B = 0, S = 0; for (const [x, y] of spiral) { const u = Math.min(W - 1, Math.max(0, Math.round(i + (x * ca - y * sa) * r))), v = Math.min(H - 1, Math.max(0, Math.round(j + (x * sa + y * ca) * r))), q = (v * W + u) * 3; R += base[q]; G += base[q + 1]; B += base[q + 2]; S += open[v * W + u]; } const o = (j * W + i) * 3; seen[o] = R / DOTS; seen[o + 1] = G / DOTS; seen[o + 2] = B / DOTS; clear[j * W + i] = S / DOTS; } }
/** Morning: a warm veil of light from the side of the sun, over the far things more than over the near; the sky has its own colour and gets little of it. */
const data = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const yaw = ((i + 0.5) / W - 0.5) * WIDE, up = mix(UP, DOWN, (j + 0.5) / H), d = Math.hypot(yaw - SUN[0], (up - SUN[1]) * 1.15), veil = 0.3 * Math.exp(-((d / 34) ** 2)) + 0.055 * ramp(-12, 2, up), o = (j * W + i) * 3, less = 1 - 0.96 * clear[j * W + i]; for (let c = 0; c < 3; c += 1) data[o + c] = Math.round(255 * film((seen[o + c] * WARM[c] + HAZE[c] * veil * less) * 0.86) ** (1 / 2.2)); }
const out = await sharp(data, { raw: { width: W, height: H, channels: 3 } }).blur(0.8).webp({ quality: 84 }).toFile(path.join(TEXTURES_DIR, 'indriya_garden.webp')); console.log(`indriya_garden.webp ${W} x ${H}, ${(out.size / 1024).toFixed(0)} KB`);
/** All round, small, for what shines: a quarter in from the left lies what is straight ahead (three.js reads it so). */
{ const w = 1024, h = 512, all = Buffer.alloc(w * h * 3); for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { trees(((i + 0.5) / w - 0.25) * 360 + TREES, 90 - ((j + 0.5) / h) * 180, a); for (let c = 0; c < 3; c += 1) all[(j * w + i) * 3 + c] = Math.round(255 * film(a[c] * [1.07, 1.0, 0.86][c]) ** (1 / 2.2)); } const o = await sharp(all, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 66 }).toFile(path.join(ROOT, 'app', 'assets', 'hdri', 'indriya.jpg')); console.log(`indriya.jpg ${w} x ${h}, ${(o.size / 1024).toFixed(0)} KB`); }
