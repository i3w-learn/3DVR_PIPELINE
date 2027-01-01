#!/usr/bin/env node
/**
 * The sky of the lake below the hill house ("Day and night", app/src/builders/jheel*.js), worked out from what air is.
 *
 *   node tools/build/jheel-sky.js [picture.png]     writes app/assets/textures/jheel_sky.bin
 *
 * Sunlight goes through air (which scatters blue most), haze (which scatters forward, all colours) and ozone (which takes
 * yellow out, and so makes the blue hour blue). For 24 heights of the sun, from deep night below the ridge to noon, the
 * light that comes from every direction of the sky is summed up along the line of sight, once for light scattered once and
 * once for light scattered many times (the method of S. Hillaire, "A Scalable and Production Ready Sky and Atmosphere
 * Rendering Technique", 2020; the numbers of air, haze and ozone are the common ones for the Earth). Nothing is painted.
 *
 * THE FILE. Float32: how many across, up, deep; then for each height of the sun: its degrees, how bright the slice is, the
 * colour of the sun's own light where we stand (3), the light the whole sky throws on flat ground (3). Then half floats,
 * four a point: the sky, each slice made to one brightness (the lesson gives each hour its own, as a camera does).
 * Across: away from the sun, 0 to 180 degrees, as the square. Up: 0 to 90 degrees, as the square.
 */
import fs from 'node:fs/promises';

const OUT = 'app/assets/textures/jheel_sky.bin', RG = 6360, RT = 6460, HERE = RG + 1.9, PI = Math.PI;
const RAY = [5.802e-3, 13.558e-3, 33.1e-3], MIE_S = 3.996e-3 * 1.15, MIE_A = 4.4e-4, OZONE = [0.650e-3, 1.881e-3, 0.085e-3];
export const HEIGHTS = [-18, -13, -10, -8, -6.5, -5.4, -4.4, -3.5, -2.6, -1.7, -0.9, 0, 1, 2, 3.2, 4.6, 6.4, 9, 12.5, 17, 23, 32, 45, 62];
const NA = 48, NE = 48, NS = HEIGHTS.length;

const air = (r) => { const h = r - RG, a = Math.exp(-h / 8), m = Math.exp(-h / 1.2), o = Math.max(0, 1 - Math.abs(h - 25) / 15); return { ray: RAY.map((v) => v * a), mie: MIE_S * m, out: RAY.map((v, i) => v * a + (MIE_S + MIE_A) * m + OZONE[i] * o) }; };
const toTop = (r, mu) => -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RT * RT)), hitsGround = (r, mu) => mu < 0 && r * r * (mu * mu - 1) + RG * RG >= 0, toGround = (r, mu) => -r * mu - Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RG * RG));
/** How much light comes through from the top of the air. */
const TR = 64, TM = 256, trans = new Float64Array(TR * TM * 3), HH = Math.sqrt(RT * RT - RG * RG);
for (let j = 0; j < TR; j += 1) for (let i = 0; i < TM; i += 1) {
  const rho = HH * (j / (TR - 1)), r = Math.max(RG + 0.001, Math.sqrt(rho * rho + RG * RG)), near = RT - r, far = rho + HH, d = near + (i / (TM - 1)) * (far - near), mu = d === 0 ? 1 : Math.max(-1, Math.min(1, (HH * HH - rho * rho - d * d) / (2 * r * d))), long = toTop(r, mu), sum = [0, 0, 0], N = 60;
  for (let k = 0; k < N; k += 1) { const t = ((k + 0.5) / N) * long, R = Math.sqrt(r * r + t * t + 2 * r * mu * t), { out } = air(R); for (let c = 0; c < 3; c += 1) sum[c] += out[c] * (long / N); } for (let c = 0; c < 3; c += 1) trans[(j * TM + i) * 3 + c] = Math.exp(-sum[c]);
}
function through(r, mu) {
  if (hitsGround(r, mu)) return [0, 0, 0]; const rho = Math.sqrt(Math.max(0, r * r - RG * RG)), d = toTop(r, mu), near = RT - r, far = rho + HH, x = Math.max(0, Math.min(TM - 1.001, ((d - near) / (far - near)) * (TM - 1))), y = Math.max(0, Math.min(TR - 1.001, (rho / HH) * (TR - 1))), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, q = (a, b, c) => trans[((j + b) * TM + i + a) * 3 + c];
  return [0, 1, 2].map((c) => (q(0, 0, c) * (1 - u) + q(1, 0, c) * u) * (1 - v) + (q(0, 1, c) * (1 - u) + q(1, 1, c) * u) * v);
}
/** The sun is a disc: it goes down over half a degree, not at once. */
const sunThrough = (r, mu) => { const low = -Math.sqrt(1 - (RG / r) ** 2), k = Math.max(0, Math.min(1, (mu - low + 0.0047) / 0.0094)); return k <= 0 ? [0, 0, 0] : through(r, Math.max(mu, low + 1e-4)).map((v) => v * k); };

/** Light scattered many times: from everywhere, the same to all sides. */
const MM = 32, MR = 32, many = new Float64Array(MM * MR * 3);
for (let j = 0; j < MR; j += 1) for (let i = 0; i < MM; i += 1) {
  const mu = -1 + (2 * i) / (MM - 1), r = RG + 0.01 + (j / (MR - 1)) * (RT - RG - 0.02), L = [0, 0, 0], F = [0, 0, 0], D = 8;
  for (let a = 0; a < D; a += 1) for (let b = 0; b < D; b += 1) {
    const phi = ((a + 0.5) / D) * 2 * PI, ct = 1 - (2 * (b + 0.5)) / D, st = Math.sqrt(1 - ct * ct), sm = Math.sqrt(Math.max(0, 1 - mu * mu)), ground = hitsGround(r, ct), long = ground ? toGround(r, ct) : toTop(r, ct), T = [1, 1, 1], N = 20;
    for (let k = 0; k < N; k += 1) { const dt = long / N, t = (k + 0.5) * dt, R = Math.sqrt(r * r + t * t + 2 * r * ct * t), ms = (r * mu + t * (st * Math.cos(phi) * sm + ct * mu)) / R, { ray, mie, out } = air(R), S = sunThrough(R, ms); for (let c = 0; c < 3; c += 1) { const s = ray[c] + mie, e = Math.exp(-out[c] * dt), w = (T[c] * (1 - e)) / out[c]; L[c] += (s * S[c] * w) / (4 * PI) / (D * D); F[c] += (s * w) / (D * D); T[c] *= e; } }
    if (ground) { const R = RG, ms = (r * mu + long * (st * Math.cos(phi) * sm + ct * mu)) / R, S = sunThrough(R + 0.001, ms); for (let c = 0; c < 3; c += 1) L[c] += (T[c] * S[c] * Math.max(0, ms) * 0.3) / PI / (D * D); }
  }
  for (let c = 0; c < 3; c += 1) many[(j * MM + i) * 3 + c] = L[c] / (1 - F[c]);
}
const multi = (r, mu) => { const x = Math.max(0, Math.min(MM - 1.001, ((mu + 1) / 2) * (MM - 1))), y = Math.max(0, Math.min(MR - 1.001, ((r - RG) / (RT - RG)) * (MR - 1))), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, q = (a, b, c) => many[((j + b) * MM + i + a) * 3 + c]; return [0, 1, 2].map((c) => (q(0, 0, c) * (1 - u) + q(1, 0, c) * u) * (1 - v) + (q(0, 1, c) * (1 - u) + q(1, 1, c) * u) * v); };

/** The light from one direction: `el` up, `az` away from the sun; the sun `sunEl` up. */
function sky(el, az, sunEl) {
  const rad = PI / 180, mu = Math.sin(el * rad), ce = Math.cos(el * rad), ms = Math.sin(sunEl * rad), cs = Math.cos(sunEl * rad), nu = ce * cs * Math.cos(az * rad) + mu * ms, r = HERE, ground = hitsGround(r, mu), long = ground ? toGround(r, mu) : toTop(r, mu), T = [1, 1, 1], L = [0, 0, 0], N = 64, g = 0.78, pr = (3 / (16 * PI)) * (1 + nu * nu), pm = ((3 / (8 * PI)) * (1 - g * g) * (1 + nu * nu)) / ((2 + g * g) * (1 + g * g - 2 * g * nu) ** 1.5);
  for (let k = 0; k < N; k += 1) { const a = (k / N) ** 2 * long, b = ((k + 1) / N) ** 2 * long, dt = b - a, t = (a + b) / 2, R = Math.sqrt(r * r + t * t + 2 * r * mu * t), m = (r * ms + t * nu) / R, { ray, mie, out } = air(R), S = sunThrough(R, m), M = multi(R, m); for (let c = 0; c < 3; c += 1) { const s = S[c] * (ray[c] * pr + mie * pm) + M[c] * (ray[c] + mie), e = Math.exp(-out[c] * dt); L[c] += (T[c] * s * (1 - e)) / out[c]; T[c] *= e; } }
  return L;
}
const half = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return (v) => { f[0] = v; const x = u[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 255) - 112, m = (x >> 13) & 1023; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | (e << 10) | m; }; })();

const head = new Float32Array(4 + NS * 8), body = new Uint16Array(NA * NE * NS * 4), slices = []; head.set([NA, NE, NS, 8]);
HEIGHTS.forEach((h, s) => {
  const list = new Float64Array(NA * NE * 3), E = [0, 0, 0]; for (let j = 0; j < NE; j += 1) for (let i = 0; i < NA; i += 1) list.set(sky(90 * (j / (NE - 1)) ** 2 + 0.02, 180 * (i / (NA - 1)) ** 2, h), (j * NA + i) * 3);
  // What the sky throws on flat ground; and how bright the part of the sky is that the lesson sees.
  for (let a = 0; a < 24; a += 1) for (let b = 0; b < 12; b += 1) { const el = ((b + 0.5) / 12) * 90, L = sky(el, (a + 0.5) * 7.5, h), w = Math.sin((el * PI) / 180) * Math.cos((el * PI) / 180) * (PI / 24) * (PI / 24) * 2; for (let c = 0; c < 3; c += 1) E[c] += L[c] * w; }
  let sum = 0, n = 0; for (let j = 8; j < 36; j += 1) for (let i = 14; i < 40; i += 1) { const q = (j * NA + i) * 3; sum += 0.2126 * list[q] + 0.7152 * list[q + 1] + 0.0722 * list[q + 2]; n += 1; } const mean = sum / n, S = sunThrough(HERE, Math.sin((h * PI) / 180));
  head.set([h, mean, ...S, ...E.map((v) => v / mean)], 4 + s * 8); for (let i = 0; i < NA * NE; i += 1) { for (let c = 0; c < 3; c += 1) body[(s * NA * NE + i) * 4 + c] = half(Math.min(60, list[i * 3 + c] / mean)); body[(s * NA * NE + i) * 4 + 3] = half(1); } slices.push(list.map((v) => v / mean));
  console.log(String(h).padStart(6), 'mean', mean.toExponential(2), 'sun', S.map((v) => v.toFixed(3)).join(' '), 'E/mean', E.map((v) => (v / mean).toFixed(2)).join(' '), 'horizon', [0, 10, 24, 47].map((i) => [0, 1, 2].map((c) => (list[(3 * NA + i) * 3 + c] / mean).toFixed(1)).join('/')).join('  '), 'up', [0, 1, 2].map((c) => (list[(30 * NA + 20) * 3 + c] / mean).toFixed(2)).join('/'));
});
await fs.writeFile(OUT, Buffer.concat([Buffer.from(head.buffer), Buffer.from(body.buffer)])); console.log(OUT, head.byteLength + body.byteLength);

if (process.argv[2]) { // A look at all of them: each strip 180 degrees wide with the sun in the middle, 60 high.
  const sharp = (await import('sharp')).default, W = 240, H = 80, COLS = 6, rows = Math.ceil(NS / COLS), out = Buffer.alloc(W * COLS * H * rows * 3), film = (v) => { const x = v * 0.42, y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return Math.max(0, Math.min(255, 255 * Math.max(0, Math.min(1, y)) ** (1 / 2.2))); };
  slices.forEach((list, s) => { for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const el = 60 * (1 - (y + 0.5) / H), az = Math.abs((x + 0.5) / W - 0.5) * 180, a = Math.sqrt(az / 180) * (NA - 1), b = Math.sqrt(el / 90) * (NE - 1), i = Math.min(NA - 2, Math.floor(a)), j = Math.min(NE - 2, Math.floor(b)), u = a - i, v = b - j, at = ((Math.floor(s / COLS) * H + y) * W * COLS + (s % COLS) * W + x) * 3; for (let c = 0; c < 3; c += 1) { const q = (p, o) => list[((j + o) * NA + i + p) * 3 + c]; out[at + c] = film((q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v); } } });
  await sharp(out, { raw: { width: W * COLS, height: H * rows, channels: 3 } }).png().toFile(process.argv[2]);
}
