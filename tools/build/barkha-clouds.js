#!/usr/bin/env node
/**
 * The clouds of "Sunny day and rainy day" (app/src/builders/barkha*.js): four small fair heaps, two towers of a storm, and
 * the underside of the great rain cloud, as it is seen when it stands over one's head.
 *
 *   node tools/build/barkha-clouds.js [picture.png]   writes app/assets/textures/barkha_clouds.webp, barkha_cloudlight.webp, barkha_deck.webp
 *
 * Each heap and tower is a volume of small drops (a flat foot, rising heads like cauliflower, torn by noise). Sunlight is
 * sent through it from six sides and what comes to the eye is kept for each side by itself, so the lesson can light the same
 * cloud from anywhere: white at noon, a bright rim when the sun stands behind it, slate blue when no sun comes to it.
 *
 * barkha_clouds.webp      right, left, above; alpha how thick. Row 1: four heaps (512 x 256 each); below: two towers (1024 x 1024 each).
 * barkha_cloudlight.webp  below, from us, from behind.
 * barkha_deck.webp        1024 x 1024, goes on without a seam on all sides: how thin the cloud is, which way its lumps lean
 *                         (across, along); alpha: where it tears first at its edge.
 */
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', AW = 2048, AH = 1280;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const hash = (x, y, z, s) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483629) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 2246822519); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), q = (a, b, c) => hash(i + a, j + b, k + c, s); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w); };
/** Round billows: how near the nearest of many scattered points is. */
const cells = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let d = 9; for (let c = -1; c <= 1; c += 1) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const X = i + a + hash(i + a, j + b, k + c, s) - x, Y = j + b + hash(i + a, j + b, k + c, s + 7) - y, Z = k + c + hash(i + a, j + b, k + c, s + 13) - z, q = X * X + Y * Y + Z * Z; if (q < d) d = q; } return 1 - Math.min(1, Math.sqrt(d)); };
const T0 = Date.now(), say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6), ...a);

/** What a cloud is built of: round heads. A heap: some low towers on a wide foot. A tower: heads on heads, narrower as they climb, each with smaller ones on its shoulders. */
function heads(R, tower) {
  const list = []; if (!tower) { const n = 3 + Math.floor(R() * 3); for (let t = 0; t < n; t += 1) { const cx = mix(0.22, 0.78, (t + 0.5 * R() + 0.25) / n), tall = mix(0.3, 0.72, R()) * (1 - Math.abs(cx - 0.5) * 0.9); for (let i = 0; i < 9; i += 1) { const k = i / 8, r = mix(0.12, 0.05, k) * mix(0.75, 1.25, R()); list.push([cx + (R() - 0.5) * 0.17 * (1 - k * 0.5), (0.12 + tall * k) * 0.5 + 0.02, (R() - 0.5) * 0.36 * 0.9, r]); } } for (let i = 0; i < 12; i += 1) list.push([mix(0.13, 0.87, R()), (0.12 + 0.06 * R()) * 0.5 + 0.02, (R() - 0.5) * 0.36, mix(0.04, 0.1, R())]); return list; }
  const stems = [[0.42, 0.74, 0.150], [0.60, 0.60, 0.135], [0.27, 0.47, 0.118], [0.76, 0.41, 0.105], [0.51, 0.82, 0.098], [0.17, 0.26, 0.085], [0.86, 0.24, 0.078]].map(([x, h, r]) => [x + (R() - 0.5) * 0.06, h * mix(0.9, 1.08, R()), r]);
  for (const [cx, tall, wide] of stems) { const n = Math.round(6 + tall * 12), lean = (R() - 0.5) * 0.10; for (let i = 0; i < n; i += 1) { const k = i / (n - 1), r = wide * mix(1.12, 0.62, k ** 1.3) * mix(0.8, 1.15, R()), x = cx + lean * k + (R() - 0.5) * wide * 0.7, y = 0.10 + tall * k, z = (R() - 0.5) * wide * 1.4; list.push([x, y, z, r]); for (let q = 0; q < 3; q += 1) { const a = R() * 6.283, b = R() * 1.2 - 0.2; list.push([x + Math.cos(a) * Math.cos(b) * r * 0.86, y + Math.sin(b) * r * 0.86, z + Math.sin(a) * Math.cos(b) * r * 0.86, r * mix(0.32, 0.55, R())]); } } }
  for (let i = 0; i < 26; i += 1) list.push([mix(0.06, 0.94, R()), 0.075 + 0.05 * R(), (R() - 0.5) * 0.34, mix(0.035, 0.085, R())]); return list;
}
/** One cloud: `W` x `H` points wide and high, out of a room of NX x NY x NZ cells; its width is 1. */
function cloud({ seed, W, H, NX, NY, NZ, deep, tower }) {
  const R = seeded(seed), tall = H / W, D = new Float32Array(NX * NY * NZ), list = heads(R, tower), at = (x, y, z) => (z * NY + y) * NX + x, f = tower ? 0.62 : 1, sharp1 = tower ? 0.042 : 0.055;
  for (let z = 0; z < NZ; z += 1) for (let y = 0; y < NY; y += 1) for (let x = 0; x < NX; x += 1) {
    const u = (x + 0.5) / NX, v = ((y + 0.5) / NY) * tall, w = ((z + 0.5) / NZ - 0.5) * deep; let m = -9; for (const [a, b, c, r] of list) { const p = u - a, q = v - b, s = w - c, e = r + 0.07; if (p > e || p < -e || q > e || q < -e || s > e || s < -e) continue; const d = (r - Math.sqrt(p * p + q * q + s * s)) / sharp1; if (d > m) m = d; } if (m < -1.4) continue;
    const billow = cells(u * 13 * f, v * 13 * f, w * 13 * f, seed) * 0.62 + cells(u * 29 * f, v * 29 * f, w * 29 * f, seed + 3) * 0.3 + cells(u * 61 * f, v * 61 * f, w * 61 * f, seed + 5) * 0.14 + (tower ? 0.09 * (cells(u * 96, v * 96, w * 96, seed + 9) - 0.5) : 0), foot = smooth((v - 0.05 - 0.014 * noise(u * 9, w * 9, 1, seed)) / 0.03); const d = (m + 1.9 * (billow - 0.52)) * foot * 0.6; if (d > 0) D[at(x, y, z)] = Math.min(1, d);
  }
  say('drops', seed);
  // Light from each of six sides: how much is left of it at each spot. A part goes on round corners, as it does in a real cloud.
  const thick = tower ? 46 : 34, N = [NX, NY, NZ], size = [1, tall, deep], run = (axis, back) => { const T = new Float32Array(D.length), n = N[axis], len = size[axis] / n, o = [[1, 2], [0, 2], [0, 1]][axis], step = [1, NX, NX * NY], sa = step[o[0]], sb = step[o[1]], sn = step[axis]; for (let b = 0; b < N[o[1]]; b += 1) for (let a = 0; a < N[o[0]]; a += 1) { let sum = 0; for (let i = 0; i < n; i += 1) { const q = a * sa + b * sb + (back ? n - 1 - i : i) * sn; sum += D[q] * len * thick * 0.5; T[q] = 0.5 * Math.exp(-sum) + 0.34 * Math.exp(-sum * 0.3) + 0.16 * Math.exp(-sum * 0.08); sum += D[q] * len * thick * 0.5; } } return T; };
  const sides = [run(0, true), run(0, false), run(1, true), run(1, false), run(2, true), run(2, false)]; say('light', seed);
  const maps = Array.from({ length: 7 }, () => new Float32Array(W * H)); for (let Y = 0; Y < H; Y += 1) for (let X = 0; X < W; X += 1) { const fx = ((X + 0.5) / W) * NX - 0.5, fy = (1 - (Y + 0.5) / H) * NY - 0.5, x = Math.max(0, Math.min(NX - 2, Math.floor(fx))), y = Math.max(0, Math.min(NY - 2, Math.floor(fy))), u = clamp01(fx - x), v = clamp01(fy - y), w = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v]; let T = 1; const L = [0, 0, 0, 0, 0, 0]; for (let z = NZ - 1; z >= 0 && T > 0.004; z -= 1) { const q = at(x, y, z), d = D[q] * w[0] + D[q + 1] * w[1] + D[q + NX] * w[2] + D[q + NX + 1] * w[3]; if (d <= 0) continue; const e = 1 - Math.exp(-d * (deep / NZ) * thick * 2.6); for (let s = 0; s < 6; s += 1) { const S = sides[s]; L[s] += T * e * (S[q] * w[0] + S[q + 1] * w[1] + S[q + NX] * w[2] + S[q + NX + 1] * w[3]); } T *= 1 - e; } const a = 1 - T, o = Y * W + X; maps[6][o] = a; for (let s = 0; s < 6; s += 1) maps[s][o] = a > 0.002 ? L[s] / a : 0; }
  // Its colour runs on where there is no cloud.
  for (let r = 0; r < 10; r += 1) for (let i = 0; i < 6; i += 1) { const m = maps[i], was = m.slice(); for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) { const o = y * W + x; if (was[o] > 0) continue; let s = 0, n = 0; for (const q of [o - 1, o + 1, o - W, o + W]) if (was[q] > 0) { s += was[q]; n += 1; } if (n) m[o] = s / n; } }
  say('seen', seed); return { maps, W, H };
}

const A = Buffer.alloc(AW * AH * 4), B = Buffer.alloc(AW * AH * 3), byte = (v) => Math.round(clamp01(v) * 255);
const LIST = [...[3, 8, 15, 34].map((seed, i) => ({ seed, W: 512, H: 256, NX: 256, NY: 128, NZ: 96, deep: 0.42, X: i * 512, Y: 0 })), ...[71, 88].map((seed, i) => ({ seed, W: 1024, H: 1024, NX: 320, NY: 320, NZ: 144, deep: 0.5, tower: true, X: i * 1024, Y: 256 }))];
for (const c of LIST) { const { maps: m, W, H } = cloud(c); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const o = y * W + x, q = (c.Y + y) * AW + c.X + x, edge = smooth(Math.min(x, W - 1 - x) / 10) * smooth(Math.min(y, H - 1 - y) / 8); for (let s = 0; s < 3; s += 1) { A[q * 4 + s] = byte(m[s][o]); B[q * 3 + s] = byte(m[3 + s][o]); } A[q * 4 + 3] = byte(m[6][o] * edge); } }
await sharp(A, { raw: { width: AW, height: AH, channels: 4 } }).webp({ quality: 88, alphaQuality: 94, effort: 6, exact: true, smartSubsample: true }).toFile(`${OUT}barkha_clouds.webp`); await sharp(B, { raw: { width: AW, height: AH, channels: 3 } }).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(`${OUT}barkha_cloudlight.webp`);

/* ------------------------------------------------ the great cloud from below -- */
const S = 1024, wrap = (i, n) => ((i % n) + n) % n;
const tiled = (x, y, n, s) => { const i = Math.floor(x), j = Math.floor(y), f = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - i), v = f(y - j), q = (a, b) => hash(wrap(i + a, n), wrap(j + b, n), 3, s); return mix(mix(q(0, 0), q(1, 0), u), mix(q(0, 1), q(1, 1), u), v); };
const rounds = (x, y, n, s) => { const i = Math.floor(x), j = Math.floor(y); let d = 9; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const I = wrap(i + a, n), J = wrap(j + b, n), X = i + a + hash(I, J, 1, s) - x, Y = j + b + hash(I, J, 2, s) - y; d = Math.min(d, X * X + Y * Y); } return 1 - Math.min(1, Math.sqrt(d)); };
const sum = (u, v, n, s, many, of = tiled) => { let t = 0, a = 1, all = 0; for (let i = 0; i < many; i += 1) { t += a * of(u * n, v * n, n, s + i); all += a; a *= 0.52; n *= 2; } return t / all; };
{ const low = new Float32Array(S * S), thin = new Float32Array(S * S), torn = new Float32Array(S * S);
  for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) { const u = x / S, v = y / S, o = y * S + x, du = 0.09 * (sum(u, v, 4, 60, 4) - 0.5), dv = 0.09 * (sum(u, v, 4, 70, 4) - 0.5), U = u + du, V = v + dv, great = sum(U, V, 3, 20, 5), rolls = sum(U * 1 + 0.03 * Math.sin(V * 12.566), V, 6, 30, 3, rounds), small = sum(U, V, 18, 40, 4, rounds); /* how far a lump hangs down */ low[o] = 0.55 * great + 0.62 * (rolls - 0.3) + 0.2 * (small - 0.4); thin[o] = low[o]; torn[o] = 0.6 * sum(U, V, 5, 90, 6) + 0.4 * rolls; }
  const spread = (m) => { const s = Float32Array.from(m).sort(), a = s[Math.floor(s.length * 0.01)], b = s[Math.floor(s.length * 0.99)]; return m.map((v) => clamp01((v - a) / (b - a))); }, h = spread(low), t = spread(torn), D = Buffer.alloc(S * S * 4), get = (x, y) => h[wrap(y, S) * S + wrap(x, S)];
  for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) { const o = y * S + x; let open = 0; for (const [a, b] of [[7, 0], [-7, 0], [0, 7], [0, -7], [19, 0], [-19, 0], [0, 19], [0, -19]]) open += clamp01(0.5 + (h[o] - get(x + a, y + b)) * 2.2) / 8; const gx = (get(x + 2, y) - get(x - 2, y)) * 5.5, gy = (get(x, y + 2) - get(x, y - 2)) * 5.5; D[o * 4] = byte(0.72 * (1 - h[o]) + 0.28 * open); D[o * 4 + 1] = byte(0.5 + 0.5 * gx); D[o * 4 + 2] = byte(0.5 + 0.5 * gy); D[o * 4 + 3] = byte(0.02 + 0.96 * t[o]); }
  await sharp(D, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 86, alphaQuality: 90, effort: 6, exact: true, smartSubsample: true }).toFile(`${OUT}barkha_deck.webp`); if (process.argv[2]) await sharp(D, { raw: { width: S, height: S, channels: 4 } }).removeAlpha().png().toFile(process.argv[2].replace('.png', '-deck.png')); }
for (const f of ['barkha_clouds.webp', 'barkha_cloudlight.webp', 'barkha_deck.webp']) say(f, (await fs.stat(OUT + f)).size);
if (process.argv[2]) { const looks = [[[0, 0.1, 0.7, 0, 0.3, 0], [3, 2.9, 2.7], [0.5, 0.62, 0.8], [0.2, 0.42, 0.75]], [[0, 0.3, 0.12, 0, 0, 0.55], [3.4, 3.0, 2.3], [0.30, 0.36, 0.46], [0.42, 0.55, 0.72]]], w = AW, h = AH, out = Buffer.alloc(w * h * looks.length * 3); looks.forEach(([k, sun, air, back], n) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const q = y * w + x, m = [A[q * 4], A[q * 4 + 1], A[q * 4 + 2], B[q * 3], B[q * 3 + 1], B[q * 3 + 2]], a = A[q * 4 + 3] / 255, l = m.reduce((s, v, i) => s + (v / 255) * k[i], 0), amb = (m[2] + m[4] * 0.6 + m[3] * 0.4) / 510; for (let c = 0; c < 3; c += 1) { const v = mix(back[c], sun[c] * l * 0.62 + air[c] * (0.35 + 0.8 * amb), a); out[((n * h + y) * w + x) * 3 + c] = byte((v / (1 + v * 0.35)) ** (1 / 2.2)); } } }); await sharp(out, { raw: { width: w, height: h * looks.length, channels: 3 } }).resize(1400).jpeg({ quality: 85 }).toFile(process.argv[2].replace('.png', '.jpg')); }
