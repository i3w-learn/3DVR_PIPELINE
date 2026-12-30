// The skins of "Aloo Kachaloo" (app/src/builders/chauka*.js), put together from photographs that lie in the
// project's own models and textures:
//   app/assets/textures/chauka_skin.webp    a real potato's skin, that repeats without a seam: thin brown skin with
//                                           pores and flakes. Cut from the photographs of "realpotato", their light
//                                           evened out, laid over each other in ragged pieces
//   app/assets/textures/chauka_pores.webp   the same places: red and green how the skin leans, blue how open it lies
//   app/assets/textures/chauka_stone.webp   a dark kitchen stone, honed and worn, from asphalt and paving
// Who made the models is in docs/CREDITS.md (tools/build/credits.js).
//   node tools/build/chauka-skin.js
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', N = 1024, TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => Math.max(0, Math.min(1, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const wrap = (v, n = N) => ((v % n) + n) % n;
async function inside(model, n) {
  const b = await fs.readFile(`app/assets/models/${model}.glb`), long = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + long)), v = json.bufferViews[json.images[n].bufferView], at = 28 + long + (v.byteOffset ?? 0);
  return b.subarray(at, at + v.byteLength);
}
/** A field of numbers made softer, `r` points wide; `edge`: 'wrap' for one that repeats. */
function soften(src, w, h, r, turns = 3, round = false) {
  let a = Float32Array.from(src), b = new Float32Array(a.length); const n = Math.max(1, Math.round(r / Math.sqrt(turns)));
  const pass = (from, to, len, many, step, line) => { for (let q = 0; q < many; q += 1) { const at = (i) => from[q * line + (round ? wrap(i, len) : Math.max(0, Math.min(len - 1, i))) * step]; let s = 0; for (let i = -n; i <= n; i += 1) s += at(i); for (let i = 0; i < len; i += 1) { to[q * line + i * step] = s / (2 * n + 1); s += at(i + n + 1) - at(i - n); } } };
  for (let t = 0; t < turns; t += 1) { pass(a, b, w, h, 1, w); pass(b, a, h, w, w, 1); } return a;
}
/** Soft clouds that repeat, 0 to 1. */
function clouds(cells, seed) { const rnd = seeded(seed), g = Float32Array.from({ length: cells * cells }, () => rnd()); return (u, v) => { const x = wrap(u, 1) * cells, y = wrap(v, 1) * cells, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), at = (p, q) => g[wrap(q, cells) * cells + wrap(p, cells)]; return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); }; }

/* ------------------------------------------------------------ the potato -- */
{
  const { data, info: { width: W, height: H } } = await sharp(await inside('realpotato', 0)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // Where the photograph shows skin, and not its black border; the pale burnt-out places do not count.
  let good = new Float32Array(W * H); const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i += 1) { const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]; lum[i] = (0.3 * r + 0.59 * g + 0.11 * b) / 255; good[i] = r + g + b > 120 ? 1 : 0; }
  const near = soften(good, W, H, 14), fine = new Float32Array(W * H), l3 = soften(lum, W, H, 9); for (let i = 0; i < W * H; i += 1) fine[i] = Math.abs(lum[i] - l3[i]);
  // (Nor do the dark buds: each would be seen again and again.)
  const BUDS = [[688, 392, 62], [690, 505, 44], [130, 142, 40], [205, 772, 60], [410, 805, 40], [425, 640, 26], [300, 250, 60]], busy = soften(fine, W, H, 22); for (let i = 0; i < W * H; i += 1) good[i] = near[i] > 0.985 && busy[i] > 0.0085 && !BUDS.some(([x, y, r]) => Math.hypot((i % W) - x, Math.floor(i / W) - y) < r) ? 1 : 0;
  const solid = soften(good, W, H, 6);
  // The light of the day it was photographed in is taken out: only what the skin itself is stays.
  const mask = soften(good, W, H, 34), even = [0, 1, 2].map((c) => { const f = new Float32Array(W * H); for (let i = 0; i < W * H; i += 1) f[i] = good[i] * (data[i * 4 + c] / 255) ** 2.2; return soften(f, W, H, 34); });
  const want = [0.52, 0.285, 0.092];
  const skin = new Float32Array(W * H * 3); for (let i = 0; i < W * H; i += 1) { const k = [0, 1, 2].map((c) => ((data[i * 4 + c] / 255) ** 2.2) / Math.max(0.01, even[c][i] / Math.max(0.02, mask[i]))), all = 0.35 * k[0] + 0.55 * k[1] + 0.1 * k[2]; for (let c = 0; c < 3; c += 1) skin[i * 3 + c] = clamp01(mix(k[c], all, 0.62) * want[c] * 0.94); }
  const read = (x, y, c) => { const i = Math.max(0, Math.min(W - 2, Math.floor(x))), j = Math.max(0, Math.min(H - 2, Math.floor(y))), a = x - i, b = y - j, k = j * W + i; return mix(mix(skin[k * 3 + c], skin[(k + 1) * 3 + c], a), mix(skin[(k + W) * 3 + c], skin[(k + W + 1) * 3 + c], a), b); };
  // Ragged pieces, turned each its own way, laid over one another until all is covered.
  const rnd = seeded(41), rag = clouds(26, 7), rag2 = clouds(60, 8), out = new Float32Array(N * N * 3), full = new Float32Array(N * N); let laid = 0;
  for (let tries = 0; tries < 9000; tries += 1) {
    const last = tries > 2500; let cx, cy; if (last) { const k = full.findIndex((v) => v < 0.98); if (k < 0) break; cx = k % N; cy = Math.floor(k / N); } else { cx = rnd() * N; cy = rnd() * N; if (laid > 120) continue; }
    const sx = rnd() * W, sy = rnd() * H, R = last ? 60 : 90 + 90 * rnd(), a = rnd() * TAU, C = Math.cos(a), S = Math.sin(a); let ok = true; for (let q = 0; q < 28 && ok; q += 1) { const t = (q / 28) * TAU, r = R * (q % 2 ? 1.12 : 0.6), x = Math.round(sx + Math.cos(t) * r), y = Math.round(sy + Math.sin(t) * r); ok = x > 2 && y > 2 && x < W - 3 && y < H - 3 && solid[y * W + x] > 0.93; } if (!ok) continue;
    laid += 1; const off = rnd(); for (let j = -Math.ceil(R * 1.1); j <= R * 1.1; j += 1) for (let i = -Math.ceil(R * 1.1); i <= R * 1.1; i += 1) { const x = Math.round(wrap(cx + i)), y = Math.round(wrap(cy + j)), d = Math.hypot(i, j) / R + 0.42 * (rag(x / N + off, y / N) - 0.5) + 0.2 * (rag2(x / N, y / N + off) - 0.5), k = smooth((0.86 - d) / 0.085); if (k <= 0) continue; const at = y * N + x; for (let c = 0; c < 3; c += 1) out[at * 3 + c] = mix(out[at * 3 + c], read(sx + i * C - j * S, sy + i * S + j * C, c), k); full[at] = Math.max(full[at], k); }
  }
  // Large soft clouds of colour, as they lie on a potato: straw, amber, and a little earth.
  const big = clouds(3, 11), mid = clouds(7, 12); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const k = (0.62 * big(i / N, j / N) + 0.38 * mid(i / N, j / N) - 0.5) * 2.0, at = (j * N + i) * 3; out[at] *= 1 + 0.13 * k; out[at + 1] *= 1 + 0.24 * k; out[at + 2] *= 1 + 0.42 * k; }
  // How high the skin lies: a pore is a small dark hole, a flake has an edge.
  const L = new Float32Array(N * N); for (let i = 0; i < N * N; i += 1) L[i] = (0.3 * out[i * 3] + 0.59 * out[i * 3 + 1] + 0.11 * out[i * 3 + 2]) ** 0.4545; const a = soften(L, N, N, 1.2, 2, true), b = soften(L, N, N, 14, 3, true), c = soften(L, N, N, 46, 3, true), h = new Float32Array(N * N);
  for (let i = 0; i < N * N; i += 1) { const d = a[i] - b[i]; h[i] = (d < 0 ? 1.35 : 0.8) * d + 0.5 * (b[i] - c[i]); }
  const low = soften(h, N, N, 5, 3, true), rgb = Buffer.alloc(N * N * 3), lean = Buffer.alloc(N * N * 3), g = (i, j) => h[wrap(j) * N + wrap(i)];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const k = j * N + i; for (let q = 0; q < 3; q += 1) rgb[k * 3 + q] = Math.round(255 * clamp01(out[k * 3 + q]) ** 0.4545); const dx = (g(i - 1, j) - g(i + 1, j)) * 3.2, dy = (g(i, j + 1) - g(i, j - 1)) * 3.2; lean[k * 3] = Math.round(255 * clamp01(0.5 + dx)); lean[k * 3 + 1] = Math.round(255 * clamp01(0.5 + dy)); lean[k * 3 + 2] = Math.round(255 * clamp01(0.62 + 5 * (h[k] - low[k]) + 2.2 * low[k])); }
  const raw = { raw: { width: N, height: N, channels: 3 } }; await sharp(rgb, raw).webp({ quality: 86, smartSubsample: true }).toFile(`${OUT}chauka_skin.webp`); await sharp(lean, raw).webp({ quality: 84, smartSubsample: true }).toFile(`${OUT}chauka_pores.webp`); console.log('skin:', laid, 'pieces');
}

/* ------------------------------------------------------------- the stone -- */
{
  const T = 768, load = async (f) => (await sharp(`${OUT}${f}`).resize(T, T).greyscale().raw().toBuffer()), road = await load('asphalt_color.jpg'), slab = await load('paving_color.jpg'), A = Float32Array.from(road, (v) => v / 255), B = Float32Array.from(slab, (v) => v / 255), a = soften(A, T, T, 40, 3, true), b = soften(B, T, T, 30, 3, true), rnd = seeded(5), scratch = new Float32Array(T * T);
  // Fine scratches from years of rolling and cutting, most of them one way.
  for (let i = 0; i < 260; i += 1) { let x = rnd() * T, y = rnd() * T; const t = (rnd() - 0.5) * (rnd() < 0.8 ? 0.7 : 3), long = 20 + 190 * rnd() ** 2, deep = 0.25 + 0.75 * rnd() ** 2, bend = (rnd() - 0.5) * 0.004; for (let q = 0; q < long; q += 1) { const k = wrap(Math.round(y), T) * T + wrap(Math.round(x), T), e = Math.sin((q / long) * Math.PI); scratch[k] = Math.max(scratch[k], deep * e); x += Math.cos(t + bend * q); y += Math.sin(t + bend * q); } }
  const s = soften(scratch, T, T, 1, 1, true), out = Buffer.alloc(T * T * 4), tone = [0.088, 0.09, 0.082];
  for (let i = 0; i < T * T; i += 1) { const grain = (A[i] - a[i]) * 4.2, cloud = (a[i] - 0.2) * 1.6, wear = (B[i] - b[i]) * 3, k = Math.max(0.2, 1 + grain * 1.1 + cloud + 0.35 * wear + 1.5 * s[i]); for (let c = 0; c < 3; c += 1) out[i * 4 + c] = Math.round(255 * clamp01(tone[c] * k * [1.02, 1, 0.98][c]) ** 0.4545); out[i * 4 + 3] = Math.round(255 * clamp01(0.42 + 0.5 * grain + 0.9 * wear + 0.9 * s[i])); }
  await sharp(out, { raw: { width: T, height: T, channels: 4 } }).webp({ quality: 72, alphaQuality: 45 }).toFile(`${OUT}chauka_stone.webp`); console.log('stone');
}
