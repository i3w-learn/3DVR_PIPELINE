#!/usr/bin/env node
/**
 * The skins of the girl, her brother and their mother in "Our clothes", painted from numbers: warm brown, redder on cheeks, nose and ears, soft lips, brows hair by hair, and
 * the first short hairs along her hairline.
 *
 *   node tools/build/poshak-skin.js        writes app/assets/textures/poshak_skin_girl.webp, _boy, _ma
 *
 * The sheet shows her face from straight before, wrapped round the head (`onSheet` in poshak-form.js); its four corners are plain colours for lashes,
 * ears, teeth and what is red. Nothing here comes from anybody's picture.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { EYE, MOUTH, O, REST, SHEET, brow, clamp01, edge, front, hairEdge, hairline, len, lidded, lip, mix, noise, offSheet, onSheet, outward, ramp, smooth } from './poshak-form.js';

const WHO = process.argv[2]; if (!WHO) { const { spawnSync } = await import('node:child_process'); for (const w of ['girl', 'boy', 'ma']) spawnSync(process.execPath, [process.argv[1], w], { stdio: 'inherit' }); process.exit(0); }
const BOY = WHO === 'boy', MA = WHO === 'ma', N = 1024, FINE = N / 2048, f = lidded(REST), c = new Float32Array(N * N * 3);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; };
const SKIN = hex('#ac7553'), PALE = hex('#bb8764'), DEEP = hex('#935d40'), RED = hex('#bb5a48'), LID = hex('#93583c'), LIP = hex(MA ? '#ad4a45' : '#b0574b'), INNER = hex('#7d332f'), DARK = hex('#5a1c1a'), LASH = hex('#1d110c'), WATER = hex('#b8745c'), ROOT = hex('#2b1a12'), BROW = hex('#2f1c13');

/* where each point of the sheet lies on her head: worked out coarsely, read softly */
const G = 320, place = new Float32Array((G + 1) * (G + 1) * 3); for (let j = 0; j <= G; j += 1) for (let i = 0; i <= G; i += 1) { const { dir, angle } = offSheet(i / G, j / G); place.set(angle < 150 ? outward(f, dir) : [0, 0, -1], (j * (G + 1) + i) * 3); }
const at = (u, v) => { const x = clamp01(u) * G, y = clamp01(v) * G, i = Math.min(G - 1, Math.floor(x)), j = Math.min(G - 1, Math.floor(y)), a = x - i, b = y - j, g = (p, q, n) => place[((j + q) * (G + 1) + i + p) * 3 + n]; return [0, 1, 2].map((n) => mix(mix(g(0, 0, n), g(1, 0, n), a), mix(g(0, 1, n), g(1, 1, n), a), b)); };
const spot = (x, y, cx, cy, rx, ry = rx) => Math.exp(-(((x - cx) / rx) ** 2) - (((y - cy) / ry) ** 2));

for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
  const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N, k = (j * N + i) * 3, [X, y, z] = at(u, v), x = Math.abs(X), fore = ramp(0.1, 0.45, z); let h = SKIN;
  h = blend(h, PALE, 0.55 * spot(x, y, 0, 0.42, 0.42, 0.24) + 0.35 * spot(x, y, 0, -0.05, 0.1, 0.2)); h = blend(h, DEEP, 0.34 * ramp(0.3, -0.25, z) + 0.3 * ramp(-0.78, -1.0, y));
  h = blend(h, RED, fore * ((MA ? 0.24 : 0.46) * spot(x, y, 0.47, -0.34, 0.2, 0.15) + 0.2 * spot(x, y, 0, -0.27, 0.12, 0.08) + 0.14 * spot(x, y, 0, -0.8, 0.16, 0.09) + 0.1 * spot(x, y, 0, MOUTH.y, 0.3, 0.17)));
  { const ex = x - EYE.at[0], ey = y - EYE.at[1]; h = blend(h, LID, fore * (0.24 * spot(ex, ey, 0.01, 0.17, 0.21, 0.085) + 0.06 * spot(ex, ey, -0.02, -0.14, 0.2, 0.06))); }
  // Skin is never one colour: soft clouds of it, large and small.
  { const a = noise(X * 5 + 9, y * 5, z * 5) - 0.5, b = noise(X * 17, y * 17 + 4, z * 17) - 0.5, d = noise(X * 70 + 2, y * 70, z * 70) - 0.5, e = noise(X * 150, y * 150, z * 150 + 1) - 0.5; h = [h[0] * (1 + 0.035 * a + 0.02 * b + 0.018 * d + 0.02 * e), h[1] * (1 + 0.05 * a + 0.036 * b + 0.026 * d + 0.026 * e), h[2] * (1 + 0.05 * a + 0.03 * b + 0.026 * d + 0.026 * e)]; }
  if (fore > 0.5) {
    // The lips.
    const M = SHEET.mouth, s = x / M.w; if (s < 1.12 && Math.abs(y - MOUTH.y) < 0.2) {
      const q = Math.min(0.9999, s), U = lip(q, true, M), L = lip(q, false, M), end = ramp(1.06, 0.93, s), soft = 0.0085, on = Math.min(ramp(-soft, soft, U.border - y), ramp(-soft, soft, y - L.border)) * end, upper = y > (U.y + L.y) / 2, d = upper ? (y - U.y) / Math.max(0.01, U.border - U.y) : (L.y - y) / Math.max(0.01, L.y - L.border);
      const line = noise(X * 90 + 3 * noise(X * 20, y * 20), y * 7) - 0.5; let r = blend(LIP, INNER, 0.75 * ramp(0.42, -0.02, d)); r = blend(r, SKIN, 0.32 * ramp(0.55, 1.05, d)); r = r.map((w) => w * (1 + 0.09 * line) * (upper ? 0.93 : 1.03)); h = blend(h, r, on * 0.96);
      if (s < 1 && y < U.y && y > L.y) h = blend(h, DARK, ramp(0, 0.012, Math.min(U.y - y, y - L.y)));
      // The corners sink in softly.
      h = blend(h, INNER, 0.32 * spot(x, y, M.w * 1.0, MOUTH.y + M.cy, 0.02, 0.013));
    }
    // The hollow under the nose.
    h = blend(h, DEEP, 0.26 * spot(x, y, 0, -0.43, 0.02, 0.035)); h = blend(h, PALE, 0.22 * spot(x, y, 0.034, -0.43, 0.014, 0.04));
    // The edges of the lids: a soft dark line above, a wet pale one below.
    const ex = x - EYE.at[0], ey = y - EYE.at[1], es = ex > 0 ? ex / EYE.out : ex / EYE.in, S = Math.max(-1, Math.min(1, es)), up = edge(S, true)[1], lo = edge(S, false)[1], ends = ramp(1.06, 0.97, Math.abs(es)); if (Math.abs(es) < 1.2 && Math.abs(ey) < 0.3) {
      const d = ey - up, thick = (MA ? 0.02 : BOY ? 0.0105 : 0.0135) * (0.55 + 0.45 * ramp(-0.9, 0.2, S) + 0.95 * ramp(0.05, 0.95, S)); if (d > -0.03) h = blend(h, LASH, 0.95 * ends * ramp(thick * 1.8, thick * 0.55, d)); const b = lo - ey; h = blend(h, WATER, 0.3 * ends * ramp(0.012, 0.003, b) * (b > -0.02 ? 1 : 0)); h = blend(h, LID, 0.45 * ends * spot(b, 0, 0.024, 0, 0.014, 1));
      h = blend(h, hex('#b4635a'), 0.8 * spot(ex, ey, -EYE.in - 0.001, -EYE.tilt * 0.8, 0.012, 0.012)); if (ey < up && ey > lo && Math.abs(es) < 1) h = ey > (up + lo) / 2 ? LASH : WATER;
      // The fold of the upper lid.
      const fold = up + 0.3 * (0.02 + 0.32 * Math.sqrt(Math.max(0, 1 - S * S)) - up); h = blend(h, hex('#7a4329'), 0.15 * spot(ey, 0, fold, 0, 0.013, 1) * ramp(1.0, 0.6, Math.abs(es)));
    }
  }
  c.set(h, k);
}

/** One hair: `path` in places of her face (x, y), drawn from its root to its tip. */
const dot = (x, y) => { const [u, v] = onSheet([x, y, front(f, x, y)]); return [u * N, (1 - v) * N]; };
function hair(path, wide, colour, much) {
  let long = 0; for (let i = 1; i < path.length; i += 1) long += len(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); wide *= Math.max(0.62, FINE); const steps = Math.max(2, Math.ceil(long / 0.6));
  for (let s = 0; s <= steps; s += 1) { const k = s / steps, q = k * (path.length - 1), i = Math.min(path.length - 2, Math.floor(q)), x = mix(path[i][0], path[i + 1][0], q - i), y = mix(path[i][1], path[i + 1][1], q - i), r = wide * (1 - 0.75 * k), a = Math.ceil(r + 1), m = much * (1 - 0.6 * k ** 2);
    for (let v = Math.floor(y) - a; v <= y + a; v += 1) for (let u = Math.floor(x) - a; u <= x + a; u += 1) { if (u < 0 || v < 0 || u >= N || v >= N) continue; const cover = clamp01(r + 0.5 - len(u + 0.5 - x, v + 0.5 - y)) * m * 0.5; if (cover <= 0) continue; const o = (v * N + u) * 3; for (let n = 0; n < 3; n += 1) c[o + n] = mix(c[o + n], colour[n], cover); } }
}
let seed = 11; const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
// The brows: a soft ground first, then hair by hair; they stand up at the inner end and lie down outward.
for (const m of [1, -1]) {
  for (let i = 0; i < 150; i += 1) { const k = (i + 0.5) / 150, b = brow(k), p = dot(m * b.x, b.y), q = dot(m * b.x, b.y + b.half * 0.95), r = len(p[0] - q[0], p[1] - q[1]); for (let v = Math.floor(p[1] - r * 1.5); v < p[1] + r * 1.5; v += 1) for (let u = Math.floor(p[0] - r * 1.5); u < p[0] + r * 1.5; u += 1) { const e = len(u - p[0], v - p[1]) / r, o = (v * N + u) * 3, much = 0.055 * ramp(1.35, 0.2, e) * ramp(0, 0.12, k); for (let n = 0; n < 3; n += 1) c[o + n] = mix(c[o + n], BROW[n], much); } }
  for (let i = 0; i < 430; i += 1) { const k = random() ** 0.92, b = brow(k), w = random() * 2 - 1, y = b.y + b.half * 0.9 * w * (1 - 0.1 * k), rise = mix(1.25, 0.05, ramp(0, 0.35, k)) - 0.55 * ramp(0.2, 0.9, k) * (w > 0 ? 0.9 : 0.25) + 0.25 * (random() - 0.5), l = 0.052 * (0.65 + 0.5 * random()) * (1 - 0.35 * ramp(0.7, 1, k)), path = [0, 0.33, 0.66, 1].map((q) => dot(m * (b.x + l * q * Math.cos(rise - 0.25 * q)), y + l * q * Math.sin(rise - 0.35 * q))); hair(path, BOY ? 1.75 : MA ? 1.15 : 1.35, BROW, (BOY ? 0.8 : 0.62) * (0.7 + 0.5 * random()) * ramp(-0.03, 0.12, k)); }
}
// The hairline: the skin grows darker under the roots, and short soft hairs lie back over it.
for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N; if (len(u - 0.5, v - 0.5) > 0.52) continue; const p = at(u, v), q = hairline(p); if (q < -7) continue; const o = (j * N + i) * 3, fine = noise(p[0] * 60, p[1] * 60, p[2] * 60) - 0.5, k = 0.98 * ramp(-3.5, 6.5, q + 2.4 * fine); for (let n = 0; n < 3; n += 1) c[o + n] = mix(c[o + n], ROOT[n] * (0.9 + 0.3 * fine), k); }
// Fine baby hairs at the parting and at the temples: short, soft and pale at the tip, each a little bent.
{ const from = [0, -0.3 / len(0.3, 1), 1 / len(0.3, 1)], up = [0, 1 / len(1, 0.3), 0.3 / len(1, 0.3)], lie = (a, t) => { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180, d = [0, 1, 2].map((q) => (q ? 0 : Math.cos(T) * Math.sin(A)) + from[q] * Math.cos(A) + up[q] * Math.sin(T) * Math.sin(A)), l = len(...d), [u, v] = onSheet(outward(f, d.map((q) => q / l))); return [u * N, (1 - v) * N]; }, BABY = ROOT.map((v) => v * 1.55 + 0.012);
  for (const m of [1, -1]) for (let i = 0; i < 230; i += 1) { const top = i % 5 === 0, t = top ? 90 - 26 * random() ** 1.6 : 4 + 56 * random(), a0 = hairEdge(t / 90) + 1.4, long = (top ? 2.2 : 3.4) * (0.6 + 0.9 * random()), bow = (random() - 0.35) * (top ? 5 : 11), side = (deg) => (m > 0 ? deg : 180 - deg); hair([0, 0.33, 0.66, 1].map((k) => lie(a0 - long * k, side(t + bow * k * k - 3 * k))), 1.15, BABY, 0.34 * (0.6 + 0.6 * random())); } }

// A round bindi between the brows.
if (!BOY) { const [cx, cy] = dot(0, MA ? 0.27 : 0.255), [ex] = dot(0.034, 0.26), r = (ex - cx) * (MA ? 1.15 : 0.62); for (let v = Math.floor(cy - r - 2); v <= cy + r + 2; v += 1) for (let u = Math.floor(cx - r - 2); u <= cx + r + 2; u += 1) { const o = (v * N + u) * 3, k = ramp(r + 0.6, r - 0.6, len(u + 0.5 - cx, v + 0.5 - cy)), h = hex(MA ? '#a3122c' : '#8c1530'); for (let n = 0; n < 3; n += 1) c[o + n] = mix(c[o + n], h[n], k); } }
/* the four corners: lashes, ears, teeth, what is red */
const S = Math.round(N * 0.125), fill = (x0, y0, fn) => { for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) { const x = x0 + i, y = y0 + j; if (x >= 0 && y >= 0 && x < N && y < N) c.set(fn(i / S, j / S), (y * N + x) * 3); } };
fill(0, N - S, () => hex('#170d09')); fill(N - S, N - S, (a, b) => { const x = (a - 0.5) / 0.4, y = (b - 0.5) / 0.4, r = len(x, y), n = noise(a * 9, b * 9) - 0.5; return blend(blend(SKIN, RED, 0.14 + 0.3 * ramp(0.6, 1, r)), DEEP, 0.4 + 0.2 * n + 0.4 * ramp(0.4, 0, len(x + 0.15, y))); });
fill(0, 0, (a, b) => blend(hex('#f4efe4'), hex('#eadfcb'), b)); fill(N - S, 0, () => hex('#a8433f'));
void O; void smooth;
const out = Buffer.alloc(N * N * 3); for (let i = 0; i < out.length; i += 1) out[i] = Math.round(clamp01(c[i]) * 255);
const file = path.join(TEXTURES_DIR, `poshak_skin_${WHO}.webp`); await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 90, smartSubsample: true, effort: 5 }).toFile(file); console.log(`poshak_skin_${WHO}.webp ${N} ${Math.round((await fs.stat(file)).size / 1024)} KB`);
