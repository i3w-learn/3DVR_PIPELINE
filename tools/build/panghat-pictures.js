// The photographs that the hill of "Jack and Jill" wears (app/src/builders/panghat*.js),
// put together from ones that lie in the project's own models and textures:
//   app/assets/textures/panghat_grass.webp   four pictures: a thick tuft of meadow grass, a taller loose one with
//                                            seed heads, low grass with fern, and small wild flowers (yellow, white,
//                                            pink, and a bed of leaves). Every blade is the photographed blade of
//                                            "realgrass", bent and lit by itself; the fern is "realfern"'s, the
//                                            flowers are the one of "realsunflower", small and in other colours
//   app/assets/textures/panghat_stone.webp   old grey-brown stone with lichen, that repeats without a seam; its
//                                            alpha is how high the grain stands. From rockmoss_color.jpg, realrocks
//   app/assets/textures/panghat_wood.jpg     one old weathered plank, from "realfence"
//   app/assets/textures/panghat_straw.webp   loose straw: the same blade, dry
// Who made the models and textures is in app/assets/CREDITS (tools/build/credits.js), as for every model of the project.
//   node tools/build/panghat-pictures.js
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => Math.max(0, Math.min(1, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** The nth picture inside a model. */
async function inside(model, n) {
  const b = await fs.readFile(`app/assets/models/${model}.glb`), long = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + long)), v = json.bufferViews[json.images[n].bufferView], at = 28 + long + (v.byteOffset ?? 0);
  return b.subarray(at, at + v.byteLength);
}
const raw = async (input) => { const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
/** A colour of a picture between its points. */
function read(p, x, y, to) {
  const i = Math.max(0, Math.min(p.w - 2, Math.floor(x))), j = Math.max(0, Math.min(p.h - 2, Math.floor(y))), a = clamp01(x - i), b = clamp01(y - j), k = (j * p.w + i) * 4;
  for (let c = 0; c < 4; c += 1) to[c] = mix(mix(p.d[k + c], p.d[k + 4 + c], a), mix(p.d[k + p.w * 4 + c], p.d[k + p.w * 4 + 4 + c], a), b);
  return to;
}

/** A sheet to lay things on, twice as fine as it will be. */
class Sheet {
  constructor(n) { this.n = n * 2; this.p = new Float32Array(this.n * this.n * 4); }
  dot(x, y, r, g, b, a) { const i = Math.round(x * 2), j = Math.round(y * 2); if (i < 2 || j < 2 || i >= this.n - 2 || j >= this.n - 2) return; const k = (j * this.n + i) * 4, p = this.p; p[k] = mix(p[k], r, a); p[k + 1] = mix(p[k + 1], g, a); p[k + 2] = mix(p[k + 2], b, a); p[k + 3] = Math.max(p[k + 3], a); }
  /** The sheet as a picture, its empty places coloured like what is near, or every edge would get a dark rim from afar. */
  async done(back) {
    const out = Buffer.alloc(this.n * this.n * 4); for (let i = 0; i < out.length; i += 4) { const a = this.p[i + 3]; for (let c = 0; c < 3; c += 1) out[i + c] = Math.round(Math.max(0, Math.min(255, a > 0 ? this.p[i + c] : back[c]))); out[i + 3] = Math.round(a * 255); }
    const half = this.n / 2, small = await sharp(out, { raw: { width: this.n, height: this.n, channels: 4 } }).resize(half, half, { kernel: 'lanczos3' }).png().toBuffer(), top = await sharp(small).raw().toBuffer(), wide = await sharp(small).blur(7).raw().toBuffer(), all = Buffer.alloc(top.length);
    for (let i = 0; i < top.length; i += 4) { const a = top[i + 3] / 255, near = wide[i + 3] > 5; for (let c = 0; c < 3; c += 1) all[i + c] = Math.round(mix(near ? wide[i + c] : back[c], top[i + c], a)); all[i + 3] = Math.max(1, top[i + 3]); }
    return sharp(all, { raw: { width: half, height: half, channels: 4 } }).png().toBuffer();
  }
}

/* ---------------------------------------------------------- the blade -- */

const photo = await raw(await inside('realgrass', 0)), rows = [];
for (let y = 0; y < photo.h; y += 1) { let a = photo.w, b = -1; for (let x = 0; x < photo.w; x += 1) if (photo.d[(y * photo.w + x) * 4 + 3] > 150) { a = Math.min(a, x); b = Math.max(b, x); } rows.push(b > a ? [(a + b) / 2, (b - a) / 2] : null); }
const first = rows.findIndex(Boolean), last = photo.h - 1 - [...rows].reverse().findIndex(Boolean), widest = Math.max(...rows.filter(Boolean).map((r) => r[1])), got = [0, 0, 0, 0];
/** One blade: foot (x, y), how long, how wide, which way it leans, how it bends over; `paint(r, g, b, s, e)` gives its colour. */
function blade(sheet, x, y, long, wide, lean, bend, paint) {
  const N = Math.ceil(long * 3); let px = x, py = y;
  for (let i = 0; i <= N; i += 1) {
    const s = i / N, a = lean + bend * s ** 1.7, row = Math.round(mix(last - 90 * (1 - s), first, s)), r = rows[row] ?? rows[Math.min(last, row + 3)]; if (!r) continue;
    if (px % T < 5 || px % T > T - 5) break; const nx = Math.cos(a), ny = Math.sin(a), half = Math.max(0.35, wide * (r[1] / widest) * (s > 0.75 ? smooth((1.02 - s) / 0.27) ** 0.7 : 1)), M = Math.max(2, Math.ceil(half * 5));
    for (let j = -M; j <= M; j += 1) { const e = j / M; read(photo, r[0] + e * r[1] * 0.86, row, got); const [R, G, B] = paint(got[0], got[1], got[2], s, e); sheet.dot(px + nx * half * e, py + ny * half * e, R, G, B, 1); }
    px += (Math.sin(a) * long) / N; py -= (Math.cos(a) * long) / N;
  }
  return [px, py, lean + bend];
}
/** Fresh grass: `light` how bright, `dry` 0 green to 1 straw; the foot is in the shade of the others. */
const fresh = (light, dry, young = 0) => (r, g, b, s, e) => {
  // One side of a blade is turned to the light; the rib is a fine line.
  const shade = light * mix(0.3, 1.08, smooth(s * 1.5 + 0.06)) * (1 + 0.17 * e - 0.12 * Math.exp(-e * e * 60)), l = (r * 0.4 + g * 0.6) * 1.32;
  const G = [mix(l * 0.86, l * 1.16, young), mix(l * 1.16, l * 1.32, young), mix(l * 0.34, l * 0.36, young)], D = [l * 1.75, l * 1.5, l * 0.86], k = clamp01(dry + 0.5 * dry * smooth((s - 0.6) / 0.4)); return [0, 1, 2].map((c) => mix(G[c], D[c], k) * shade);
};

const T = 512;
async function tuft(seed, { many, low, high, wide, spread, bend, dry }) {
  const random = seeded(seed), sheet = new Sheet(T);
  for (let i = 0; i < many; i += 1) {
    const k = i / many, x = T / 2 + (random() + random() - 1) * spread * T, own = x / T - 0.5, h = mix(low, high, random() ** 1.3) * (1 - 0.7 * own * own) * T * mix(1.08, 0.86, k), side = random() < 0.5 + own * 0.9 ? 1 : -1;
    blade(sheet, x, T - 3, h, wide * (0.7 + 0.6 * random()), own * 0.7 + 0.24 * (random() - 0.5), side * bend * random() ** 1.6, fresh(mix(0.5, 1.06, k ** 0.7) * (0.84 + 0.3 * random()), random() < dry ? 0.4 + 0.6 * random() : 0.1 * random(), random() * k));
  }
  return sheet;
}
/** Seed heads: a thin stalk with small grains to both sides. */
function seeds(sheet, random, x, h, lean) {
  const tone = fresh(1, 0.75), [tx, ty, a] = blade(sheet, x, T - 3, h, 1.5, lean, 0.35 * (random() - 0.35), tone);
  for (let i = 0; i < 17; i += 1) { const k = i / 17, l = 104 * (1 - k), bx = tx - Math.sin(a) * l, by = ty + Math.cos(a) * l; for (const e of [-1, 1]) { if (random() < 0.12) continue; const out = 24 * (1 - 0.72 * k) * (0.6 + 0.5 * random()), v = 0.74 + 0.4 * random(); const [qx, qy] = blade(sheet, bx, by, out, 0.7, a + e * (0.5 + 0.3 * random()), -e * 0.3, () => [172 * v, 146 * v, 88 * v]); blade(sheet, qx, qy, 9 + 4 * random(), 1.7, a + e * 0.45, 0, (r, g, b, q) => { const w = v * (0.86 + 0.3 * q); return [204 * w, 172 * w, 112 * w]; }); } }
}

const lush = await tuft(11, { many: 120, low: 0.4, high: 0.93, wide: 4.6, spread: 0.27, bend: 1.25, dry: 0.07 });
const loose = await tuft(29, { many: 62, low: 0.35, high: 0.84, wide: 3.5, spread: 0.25, bend: 1.35, dry: 0.16 });
{ const random = seeded(5); for (let i = 0; i < 7; i += 1) seeds(loose, random, T * (0.26 + 0.075 * i + 0.03 * random()), T * (0.7 + 0.24 * random()), 0.34 * (random() - 0.5) + (i - 3) * 0.05); for (let i = 0; i < 26; i += 1) blade(loose, T * (0.2 + 0.6 * random()), T - 3, T * (0.25 + 0.35 * random()), 4.4, 0.5 * (random() - 0.5), 1.4 * (random() - 0.5), fresh(0.95, 0.1 * random(), random())); }

/** A frond of fern laid on: its stalk at (x, y), going off at the angle `a`, bending down. */
const frond = await raw(await inside('realfern', 0));
function fern(sheet, x, y, long, a0, droop, light) {
  const N = Math.ceil(long * 3), W = long * 0.4, M = Math.ceil(W * 3); let px = x, py = y;
  for (let i = 0; i <= N; i += 1) { const s = i / N, a = a0 + droop * s, dx = Math.cos(a), dy = Math.sin(a); for (let j = -M; j <= M; j += 1) { const e = j / M; read(frond, (0.01 + 0.97 * s) * frond.w, (0.5 + e * 0.5) * frond.h, got); if (got[3] < 128) continue; const k = light * mix(0.55, 1.05, s) * (e * dy < 0 ? 1.02 : 0.88); sheet.dot(px - dy * e * W, py + dx * e * W * 0.9, got[0] * 0.8 * k, got[1] * 0.86 * k, got[2] * 0.5 * k, 1); } px += (dx * long) / N; py += (dy * long) / N; }
}
const low = await tuft(47, { many: 56, low: 0.2, high: 0.5, wide: 4.8, spread: 0.31, bend: 1.6, dry: 0.05 });
for (const [x, l, a, d, k] of [[0.42, 190, -2.5, -0.75, 0.62], [0.58, 200, -0.6, 0.8, 0.66], [0.46, 220, -2.05, -0.85, 0.8], [0.55, 215, -1.05, 0.9, 0.84], [0.5, 235, -1.62, -0.5, 0.95], [0.52, 170, -0.25, 0.5, 0.9], [0.47, 165, -2.9, -0.5, 0.92]]) fern(low, x * T, T - 14, l, a, d, k);
{ const random = seeded(8); for (let i = 0; i < 34; i += 1) blade(low, T * (0.12 + 0.76 * random()), T - 3, T * (0.12 + 0.24 * random()), 4.8, 0.7 * (random() - 0.5), 1.6 * (random() - 0.5), fresh(0.8 + 0.3 * random(), 0.12 * random(), random())); }

/* ------------------------------------------------------------ flowers -- */

const head = await raw(await sharp(await inside('realsunflower', 0)).ensureAlpha().extract({ left: 236, top: 636, width: 372, height: 380 }).png().toBuffer());
/** A flower: middle, radius, how it is turned from us, which colour its petals have. */
function flower(sheet, cx, cy, r, tilt, turn, petals, light = 1) {
  const M = Math.ceil(r * 2.6); for (let j = -M; j <= M; j += 1) for (let i = -M; i <= M; i += 1) {
    const u = i / M, v = j / M, c = Math.cos(turn), s = Math.sin(turn); read(head, (0.5 + 0.5 * (u * c - v * s)) * head.w, (0.5 + 0.5 * (u * s + v * c)) * head.h, got); if (got[3] < 130 || Math.hypot(u, v) > 0.98) continue;
    const rr = Math.hypot(u, v), heart = 1 - smooth((rr - 0.3) / 0.1), l = (got[0] * 0.55 + got[1] * 0.45) / 200, own = petals.map((q) => q * mix(0.42, 1.06, clamp01(l) ** 1.1)), mid = [got[0] * 2.0 + 26, got[1] * 1.72 + 12, got[2] * 0.8]; const k = light * (1 - 0.14 * v);
    sheet.dot(cx + u * r, cy + v * r * tilt, ...[0, 1, 2].map((q) => mix(own[q], mid[q], heart) * k), 1);
  }
}
const blooms = new Sheet(T), Q = T / 2;
{
  const random = seeded(63), kinds = [[[255, 206, 36], 0, 0], [[250, 247, 238], 1, 0], [[232, 122, 190], 0, 1]];
  for (const [petals, i, j] of kinds) {
    const x0 = i * Q, y0 = (j + 1) * Q - 3; for (let n = 0; n < 26; n += 1) blade(blooms, x0 + Q * (0.24 + 0.52 * random()), y0, Q * (0.2 + 0.34 * random()), 2.9, 0.6 * (random() - 0.5), 1.4 * (random() - 0.5), fresh(0.62 + 0.42 * random(), 0.06, random()));
    const spots = [[0.3, 0.52, 0.09], [0.68, 0.6, 0.1], [0.48, 0.8, 0.125], [0.76, 0.36, 0.075], [0.2, 0.32, 0.07], [0.54, 0.44, 0.085]];
    for (const [x, h, r] of spots) { const lean = (x - 0.5) * 0.4, [tx, ty] = blade(blooms, x0 + Q * (0.5 + (x - 0.5) * 0.6), y0, Q * h, 1.5, lean, (x - 0.5) * 0.35, fresh(0.9, 0.05, 0.5)); flower(blooms, Math.max(x0 + 26, Math.min(x0 + Q - 26, tx)), ty, Q * r, 0.62 + 0.3 * random(), random() * TAU, petals, 0.9 + 0.14 * random()); }
  }
  // One bloom of each colour by itself, seen from above, for the wreath and for petals in the air.
  for (const [n, petals] of [[255, 206, 36], [250, 247, 238], [232, 122, 190], [255, 128, 28]].entries()) flower(blooms, Q + Q * (0.25 + 0.5 * (n % 2)), Q + Q * (0.25 + 0.5 * Math.floor(n / 2)), Q * 0.23, 1, n, petals, 1.04);
}
const back = [70, 96, 30], tiles = await Promise.all([lush, loose, low, blooms].map((s) => s.done(back)));
await sharp({ create: { width: T * 2, height: T * 2, channels: 4, background: { r: back[0], g: back[1], b: back[2], alpha: 0.004 } } }).composite(tiles.map((input, i) => ({ input, left: (i % 2) * T, top: Math.floor(i / 2) * T }))).webp({ quality: 88, alphaQuality: 92 }).toFile(`${OUT}panghat_grass.webp`);

/* -------------------------------------------------------------- straw -- */
{
  const random = seeded(91), sheet = new Sheet(T);
  for (let i = 0; i < 620; i += 1) { const k = i / 620, a = random() * TAU, r = T * 0.36 * Math.sqrt(random()) * mix(1, 0.86, k), l = T * (0.14 + 0.3 * random()), way = random() * TAU, v = mix(0.36, 1.08, k ** 0.8) * (0.8 + 0.36 * random()), tone = [[214, 170, 92], [232, 196, 124], [190, 142, 66], [204, 172, 104]][Math.floor(random() * 4)]; blade(sheet, T / 2 + Math.cos(a) * r - (Math.sin(way) * l) / 2, T / 2 + Math.sin(a) * r * 0.9 + (Math.cos(way) * l) / 2, l, 1.6 + 1.5 * random(), way, 0.7 * (random() - 0.5), (R, G, B, s, e) => { const q = v * (0.86 + 0.24 * e - 0.1 * Math.exp(-e * e * 40)) * (0.75 + (R + G) / 700); return tone.map((c) => c * q); }); }
  await sharp(await sheet.done([176, 134, 66])).webp({ quality: 84, alphaQuality: 90 }).toFile(`${OUT}panghat_straw.webp`);
}

/* -------------------------------------------------------------- stone -- */
{
  const N = 512, cliff = await raw(`${OUT}rockmoss_color.jpg`), rock = await raw(await sharp(await inside('realrocks', 0)).resize(512, 512).toBuffer()), clay = await raw(await sharp(`${OUT}drymud_color.jpg`).resize(1024, 1024).toBuffer());
  // Pieces of bare rock of the cliff: x, y, wide, high.
  const bare = [[417, 449, 84, 116], [700, 690, 100, 116], [478, 520, 44, 60], [596, 452, 44, 90], [404, 690, 60, 36], [110, 640, 40, 70], [170, 706, 56, 60]], sum = new Float32Array(N * N * 4), random = seeded(17);
  for (let n = 0; n < 150; n += 1) {
    const [bx, by, bw, bh] = bare[Math.floor(random() ** 1.5 * bare.length)], X = random() * N, Y = random() * N, R = 46 + 46 * random(), a = random() * TAU, c = Math.cos(a), s = Math.sin(a), k = Math.min(bw, bh) / 2 / R, gain = 0.9 + 0.2 * random();
    for (let j = -R; j <= R; j += 1) for (let i = -R; i <= R; i += 1) { const d = Math.hypot(i, j) / R; if (d >= 1) continue; const w = (1 - d) ** 1.5; read(cliff, bx + bw / 2 + (i * c - j * s) * k, by + bh / 2 + (i * s + j * c) * k, got); const o = ((Math.floor(Y + j + N) % N) * N + (Math.floor(X + i + N) % N)) * 4; for (let q = 0; q < 3; q += 1) sum[o + q] += got[q] * w * gain; sum[o + 3] += w; }
  }
  // The fine grain: what is quicker than a soft copy, of rock and of dried clay.
  const quick = async (p, w) => { const g = await sharp(p.d, { raw: { width: p.w, height: p.h, channels: 4 } }).removeAlpha().greyscale().raw().toBuffer(), ch = g.length / (p.w * p.h), one = Float32Array.from({ length: p.w * p.h }, (_, i) => g[i * ch]), b = await sharp(p.d, { raw: { width: p.w, height: p.h, channels: 4 } }).removeAlpha().greyscale().blur(w).raw().toBuffer(), cb = b.length / (p.w * p.h); return one.map((v, i) => v - b[i * cb]); };
  const fine = await quick(rock, 5), cracks = await quick(clay, 9), out = Buffer.alloc(N * N * 4);
  const lap = (f, w, x, y) => { /* seamless: the far edge fades into the near one */ const E = 60, at = (i, j) => f[(j % w) * w + (i % w)], k = clamp01((x - (N - E)) / E), l = clamp01((y - (N - E)) / E); return mix(mix(at(x, y), at(x - N + w, y), k), mix(at(x, y - N + w), at(x - N + w, y - N + w), k), l); };
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const k = (j * N + i) * 4, w = Math.max(1e-4, sum[k + 3]), g = lap(fine, 512, i, j) * 0.6 + lap(cracks, 1024, i, j) * 0.2; for (let q = 0; q < 3; q += 1) { const v = sum[k + q] / w; out[k + q] = Math.max(0, Math.min(255, mix((sum[k] + sum[k + 1] + sum[k + 2]) / 3 / w, v, 0.62) * 1.08 + g)); } out[k + 3] = Math.max(1, Math.min(255, 150 + g * 2.6 + 0.35 * ((sum[k + 1] / w) - 120)));
  }
  await sharp(out, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 86, alphaQuality: 88 }).toFile(`${OUT}panghat_stone.webp`);
}

/* --------------------------------------------------------------- wood -- */
{
  const plank = await sharp(await inside('realfence', 0)).flatten().extract({ left: 428, top: 0, width: 178, height: 1024 }).resize(256, 1024).png().toBuffer();
  await sharp({ create: { width: 512, height: 1024, channels: 3, background: '#000' } }).composite([{ input: plank, left: 0, top: 0 }, { input: await sharp(plank).flop().png().toBuffer(), left: 256, top: 0 }]).jpeg({ quality: 84 }).toFile(`${OUT}panghat_wood.jpg`);
}
for (const f of ['panghat_grass.webp', 'panghat_straw.webp', 'panghat_stone.webp', 'panghat_wood.jpg']) console.log(f, Math.round((await fs.stat(OUT + f)).size / 1024), 'KB');
