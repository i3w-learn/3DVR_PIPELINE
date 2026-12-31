// The marigolds of "Bandar Mama" (app/src/builders/amrai-diye.js): four heads, painted petal by petal out of numbers.
//   app/assets/textures/amrai_genda.webp    2 x 2: orange from the front, yellow from the front, orange from the side, deep orange
//   node tools/build/amrai-genda.js
import path from 'node:path';
import sharp from 'sharp';

const N = 256, OUT = process.env.OUT ?? 'app/assets/textures', TAU = Math.PI * 2, clamp01 = (k) => Math.max(0, Math.min(1, k)), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
let seed = 11; const rnd = () => { seed = (Math.imul(seed, 747796405) + 2891336453) >>> 0; let w = Math.imul(((seed >>> ((seed >>> 28) + 4)) ^ seed) >>> 0, 277803737) >>> 0; w = ((w >>> 22) ^ w) >>> 0; return w / 4294967296; };
const all = Buffer.alloc(N * 2 * N * 2 * 4);
/** One head: rings of petals from the outside to the middle, each with a frilled edge, light at its tip and dark where the next one lies on it. */
function head(cx, cy, light, deep, side) {
  const px = new Float32Array(N * N * 4), S = 2;
  const petal = (a, r0, r1, wide, tone, inner) => {
    const C = Math.cos(a), D = Math.sin(a), f1 = rnd() * TAU, f2 = rnd() * TAU, bend = (rnd() - 0.5) * 0.5, R = r1 * 1.12; const x0 = Math.floor((1 - R) * N / 2), x1 = Math.ceil((1 + R) * N / 2);
    for (let j = Math.max(0, x0); j < Math.min(N, x1); j += 1) for (let i = Math.max(0, x0); i < Math.min(N, x1); i += 1) { let cover = 0, u = 0, v = 0; for (let s = 0; s < S * S; s += 1) { const x = ((i + (0.25 + 0.5 * (s % S))) / N) * 2 - 1, y = (((j + (0.25 + 0.5 * Math.floor(s / S))) / N) * 2 - 1) / side, l = x * C + y * D, w = -x * D + y * C - bend * (l - r0) ** 2, k = (l - r0) / (r1 - r0), edge = 1 + 0.045 * Math.cos((w / wide) * 8 + 0.8 * Math.sin(f1)) + 0.015 * Math.sin((w / wide) * 15 + f2) - 0.30 * Math.abs(w / wide) ** 2.4, half = wide * smooth(k * 1.6 + 0.3); if (k > 0 && k < edge && Math.abs(w) < half) { cover += 1; u = k / edge; v = w / half; } } if (!cover) continue; const a0 = cover / (S * S), q = (j * N + i) * 4, vein = 0.93 + 0.07 * Math.cos(v * 11 + f1), t = tone * mix(0.05 + 1.0 * smooth((u - 0.30) * 1.55), 0.8, inner) * vein * (1 - 0.42 * v * v) + 0.22 * smooth((u - 0.78) / 0.2) * tone; for (let c = 0; c < 3; c += 1) px[q + c] = mix(px[q + c], mix(deep[c], light[c], clamp01(t)) * (0.55 + 0.5 * t), a0); px[q + 3] = Math.max(px[q + 3], a0); }
  };
  // The deep heart under all petals.
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = ((i + 0.5) / N) * 2 - 1, y = (((j + 0.5) / N) * 2 - 1) / side; if (Math.hypot(x, y) < 0.72) { const q = (j * N + i) * 4; for (let c = 0; c < 3; c += 1) px[q + c] = deep[c] * 0.62; px[q + 3] = 1; } }
  // Few rings of broad petals, so that it is a flower also when it is as small as a coin: the outermost stand apart and make a scalloped edge.
  const rings = [[0.98, 0.52, 10, 0.27], [0.79, 0.42, 9, 0.24], [0.59, 0.30, 8, 0.20], [0.40, 0.12, 7, 0.17], [0.22, 0.0, 5, 0.13]]; rings.forEach(([r1, r0, many, wide], n) => { const k = n / (rings.length - 1); for (let i = 0; i < many; i += 1) petal(((i + 0.5 * (n % 2) + 0.22 * (rnd() - 0.5)) / many) * TAU, r0, r1 * (0.93 + 0.09 * rnd()), wide * (0.92 + 0.18 * rnd()), (0.86 + 0.26 * rnd()) * mix(0.90, 1.0, k), 0.25 * k); });
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const q = (j * N + i) * 4, to = ((cy * N + j) * N * 2 + cx * N + i) * 4, y = (j / N) * 2 - 1, shade = mix(1.05, 0.86, smooth((y + 0.5) / 1.5)); for (let c = 0; c < 3; c += 1) all[to + c] = Math.round(255 * clamp01(px[q + 3] ? px[q + c] * shade : light[c] * 0.6)); all[to + 3] = Math.round(255 * px[q + 3]); }
}
head(0, 0, [1.0, 0.60, 0.07], [0.62, 0.16, 0.0], 1); head(1, 0, [1.0, 0.70, 0.07], [0.74, 0.32, 0.0], 1); head(0, 1, [1.0, 0.56, 0.05], [0.58, 0.14, 0.0], 0.8); head(1, 1, [0.98, 0.45, 0.03], [0.52, 0.10, 0.0], 0.94);
await sharp(all, { raw: { width: N * 2, height: N * 2, channels: 4 } }).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(OUT, 'amrai_genda.webp'));
