/**
 * The skin of the two of "Things in our kitchen", painted from numbers: warm brown, redder on cheeks, nose and ears, soft lips, brows hair by hair, the first
 * short hairs along the hairline; and the soft folds that years and laughing leave. Nothing here comes from anybody's picture. Used by rasoighar-make.js.
 *
 * Two pictures for each: the colour, and the relief (which way the skin leans in its folds, pores and lip lines). Both show the face from straight before,
 * wrapped round the head (`onSheet` in rasoighar-form.js); the four corners of the first are plain colours for lashes, ears, teeth and what is red.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { clamp01, dice, front, len, mix, noise, offSheet, onSheet, outward, ramp } from './rasoighar-form.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; };
const spot = (x, y, cx, cy, rx, ry = rx) => Math.exp(-(((x - cx) / rx) ** 2) - (((y - cy) / ry) ** 2));
/** How each one is painted: `age` 0 to 1 (folds), `rose` how red the cheeks, `beard` a shaved man's shadow, `root` and `browed` the colours of hair, `mark` a bindi. */
export const PAINT = {
  meena: { age: 0, rose: 1, root: '#2b1a12', browed: '#2f1c13', lip: '#a24d42' }, rani: { age: 0, rose: 0.85, root: '#2b1a12', browed: '#2f1c13', lip: '#a24d43' },
  raju: { age: 0, rose: 1, root: '#2b1a12', browed: '#33201a', lip: '#a05042' }, baby: { age: 0, rose: 1.15, root: '#4a3022', browed: '#5a3c2b', lip: '#ab5647', thin: 0.6 },
  mother: { age: 0.05, rose: 0.62, root: '#26160f', browed: '#2a1811', lip: '#a53c3a', mark: ['#a3121b', 0.036] }, father: { age: 0.34, rose: 0.36, beard: 1, root: '#231510', browed: '#26160f', lip: '#8d4b3d' },
  dadi: { age: 0.62, rose: 0.8, root: '#d9d2c5', browed: '#a89f93', lip: '#a04f45', mark: ['#9d1518', 0.032], thin: 0.7 }, dada: { age: 0.95, rose: 0.55, root: '#bdb7ac', browed: '#c9c3b8', lip: '#8d4c40', thin: 0.8 },
};
const curve = (P, k) => { const n = P.length - 1, x = clamp01(k) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); };

/** The folds of a face as lines in the picture from before: `at` the way, `w` how wide, `d` how deep, `c` how dark. */
function foldsOf(form, age) {
  const { P } = form, E = P.eye, [ex] = E.at, M = P.mouth, W = P.nose.wing, B = P.brow, out = [], line = (at, w, d, c = 1, ends = 0.25) => { const pts = Array.from({ length: 15 }, (_, i) => curve(at, i / 14)); out.push({ pts, w, d, c, ends }); }; if (age <= 0) return out;
  const old = ramp(0.4, 0.9, age), X = ex + E.out;
  line([[W[0] + W[3] + 0.004, W[1] + 0.035], [W[0] + W[3] + 0.06, W[1] - 0.07], [M.w + 0.115, M.y + 0.1], [M.w + 0.125, M.y - 0.03]], 0.034, 0.015 * mix(0.3, 1, old) * ramp(0, 0.4, age), 0.55 * ramp(0, 0.3, age));
  line([[0.0, M.y - 0.158], [0.09, M.y - 0.162], [0.16, M.y - 0.142]], 0.035, 0.012 * mix(0.6, 1, old), 0.5);
  line([[ex - E.in * 0.9, -E.down * 0.55 - 0.045], [ex - 0.05, -E.down - 0.07], [ex + 0.09, -E.down - 0.062]], 0.026, 0.0075 * mix(0.35, 1, old), 0.32);
  if (old <= 0) { if (age > 0.2) [0.21, 0.315].forEach((q) => line([[-0.02, B.y + q], [0.15, B.y + q + 0.012], [0.3, B.y + q - 0.008]], 0.014, 0.0035, 0.28)); return out; }
  line([[ex - E.in * 0.5, -E.down - 0.105], [ex + 0.03, -E.down - 0.135], [ex + 0.15, -E.down - 0.1]], 0.03, 0.004 * old, 0.15);
  [[0.05, 0.075, 0.05], [0.012, 0.02, 0.055], [-0.03, -0.045, 0.045]].forEach(([y0, y1, l]) => line([[X + 0.035, y0 + 0.004], [X + 0.075, (y0 + y1) / 2 + 0.004], [X + 0.095 + l * 1.2, y1]], 0.0115, 0.0085 * old, 0.66, 0.4)); /* the small lines of one who laughs a lot */ if (age > 0.5) line([[ex - E.in * 0.35, -E.down - 0.03], [ex + 0.04, -E.down - 0.046], [ex + 0.14, -E.down - 0.02]], 0.014, 0.0055 * old, 0.4, 0.35);
  [0.165, 0.265, 0.36].forEach((q, i) => line([[-0.02, B.y + q + 0.004], [0.13, B.y + q + 0.016], [0.27, B.y + q + 0.002], [0.4 - 0.05 * i, B.y + q - 0.026]], 0.018, 0.0055 * old, 0.3, 0.3));
  line([[M.w + 0.035, M.y - 0.035], [M.w + 0.065, M.y - 0.1], [M.w + 0.06, M.y - 0.18]], 0.026, 0.0035 * old, 0.18, 0.4);
  line([[M.w + 0.2, M.y + 0.13], [M.w + 0.225, M.y + 0.0], [M.w + 0.195, M.y - 0.12]], 0.034, 0.004 * old, 0.16, 0.4);
  return out;
}
const away = (x, y, pts) => { let best = 9, k = 0; for (let i = 0; i < pts.length - 1; i += 1) { const [a, b] = pts[i], [c, d] = pts[i + 1], vx = c - a, vy = d - b, t = clamp01(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy)), e = len(x - a - vx * t, y - b - vy * t); if (e < best) { best = e; k = (i + t) / (pts.length - 1); } } return [best, k]; };

export async function paintSkin(name, form, person, N = 1024) {
  const { P, EYE, MOUTH, REST, SHEET, brow, edge, hairEdge, hairline, lidded, lip, polar } = form, L = PAINT[name], f = lidded(REST), c = new Float32Array(N * N * 3), age = L.age, nb = P.nose.ball, ch = P.cheek, K = N / 2048, T = person.tint;
  const own = (h) => { const [r, g, b] = hex(h); return [r * (0.985 - 0.9 * T), g * (1.0 - 0.98 * T), b * (1.06 - 0.86 * T)]; };
  const SKIN = own('#ac7553'), PALE = own('#bb8764'), DEEP = own('#935d40'), RED = own('#bb5a48'), LID = own('#93583c'), LIP = hex(L.lip), INNER = hex('#7d332f'), DARK = hex('#5a1c1a'), LASH = hex(age > 0.5 ? '#3a2a20' : '#1d110c'), WATER = hex('#d99a86'), ROOT = hex(L.root), BROW = hex(L.browed);
  /* where each point of the sheet lies on the head: worked out coarsely, read softly */
  const G = 300, place = new Float32Array((G + 1) * (G + 1) * 3); for (let j = 0; j <= G; j += 1) for (let i = 0; i <= G; i += 1) { const { dir, angle } = offSheet(i / G, j / G); place.set(angle < 150 && angle > -1 ? outward(f, dir) : [0, 0, -1], (j * (G + 1) + i) * 3); }
  const at = (u, v) => { const x = clamp01(u) * G, y = clamp01(v) * G, i = Math.min(G - 1, Math.floor(x)), j = Math.min(G - 1, Math.floor(y)), a = x - i, b = y - j, g = (p, q, n) => place[((j + q) * (G + 1) + i + p) * 3 + n]; return [0, 1, 2].map((n) => mix(mix(g(0, 0, n), g(1, 0, n), a), mix(g(0, 1, n), g(1, 1, n), a), b)); };
  const folds = foldsOf(form, age), M = SHEET.mouth;
  /** How high the skin stands at a place, and how dark it is in its folds. */
  const relief = (X, y, z, x, fore) => {
    let h = 0, dark = 0; if (fore > 0.05) for (const q of folds) { const [d, k] = away(x, y, q.pts); if (d > q.w * 4) continue; const e = ramp(0, q.ends, k) * ramp(1, 1 - q.ends, k), a = Math.exp(-((d / q.w) ** 2)); h += fore * e * q.d * (-a + 0.34 * Math.exp(-(((d - 2.1 * q.w) / q.w) ** 2))); dark = Math.max(dark, fore * e * q.c * a); }
    h += 0.0011 * (noise(X * 62, y * 62, z * 62) - 0.5) + (0.0006 + 0.0012 * age) * (noise(X * 28 + 5, y * 28, z * 28) - 0.5);
    if (fore > 0.5) { const s = x / M.w; if (s < 1.1 && Math.abs(y - MOUTH.y) < 0.2) { const q = Math.min(0.999, s), on = ramp(0.02, -0.005, y - lip(q, true, M).border) * ramp(0.02, -0.005, lip(q, false, M).border - y) * ramp(1.05, 0.85, s); h += on * 0.0028 * (noise(X * 46 + 3 * noise(X * 20, y * 20), y * 5) - 0.5); } }
    return [h, dark];
  };
  const R = N / 2, high = new Float32Array(R * R), deep = new Float32Array(R * R); for (let j = 0; j < R; j += 1) for (let i = 0; i < R; i += 1) { const u = (i + 0.5) / R, v = 1 - (j + 0.5) / R, [X, y, z] = at(u, v), [h, d] = relief(X, y, z, Math.abs(X), ramp(0.05, 0.35, z)); high[j * R + i] = h; deep[j * R + i] = d; }
  const read = (l, u, v) => { const x = clamp01(u) * R - 0.5, y = (1 - clamp01(v)) * R - 0.5, i = Math.max(0, Math.min(R - 2, Math.floor(x))), j = Math.max(0, Math.min(R - 2, Math.floor(y))), a = clamp01(x - i), b = clamp01(y - j); return mix(mix(l[j * R + i], l[j * R + i + 1], a), mix(l[(j + 1) * R + i], l[(j + 1) * R + i + 1], a), b); };

  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N, k = (j * N + i) * 3, [X, y, z] = at(u, v), x = Math.abs(X), fore = ramp(0.1, 0.45, z), low = P.chin[1]; let h = SKIN;
    h = blend(h, PALE, 0.55 * spot(x, y, 0, 0.42, 0.42, 0.24) + 0.35 * spot(x, y, 0, -0.05, 0.1, 0.2)); h = blend(h, DEEP, 0.34 * ramp(0.3, -0.25, z) + 0.3 * ramp(low - 0.035, low - 0.255, y));
    h = blend(h, RED, fore * (0.36 * L.rose * spot(x, y, ch[0] + 0.085, ch[1] + 0.02, 0.2, 0.15) + 0.2 * spot(x, y, 0, nb[1] - 0.014, nb[3] * 1.3, 0.085) + 0.14 * L.rose * spot(x, y, 0, low - 0.055, 0.16, 0.09) + 0.1 * spot(x, y, 0, MOUTH.y, 0.3, 0.17)));
    { const ex = x - EYE.at[0], ey = y - EYE.at[1]; h = blend(h, LID, fore * (0.5 * spot(ex, ey, 0.01, EYE.up + 0.027, EYE.out * 1.05, 0.085) + (0.2 + 0.03 * age) * spot(ex, ey, -0.02, -EYE.down - 0.048, 0.2, 0.06))); }
    if (L.beard) { const on = fore * Math.max(ramp(MOUTH.y + 0.02, MOUTH.y - 0.1, y) * ramp(0.62, 0.42, x), ramp(MOUTH.y + 0.2, MOUTH.y + 0.1, y) * ramp(0.3, 0.2, x), ramp(MOUTH.y + 0.3, MOUTH.y + 0.1, y) * ramp(0.42, 0.54, x) * ramp(0.75, 0.6, x)); h = blend(h, hex('#5d4338'), on * (0.2 + 0.14 * noise(X * 95, y * 95, z * 95))); }
    // Skin is never one colour: soft clouds of it, large and small.
    { const a = noise(X * 5 + 9, y * 5, z * 5) - 0.5, b = noise(X * 17, y * 17 + 4, z * 17) - 0.5, d = noise(X * 70 + 2, y * 70, z * 70) - 0.5, m = 1 + 0.9 * age; h = [h[0] * (1 + 0.035 * a * m + 0.02 * b * m + 0.026 * d), h[1] * (1 + 0.05 * a * m + 0.036 * b * m + 0.036 * d), h[2] * (1 + 0.05 * a * m + 0.03 * b * m + 0.036 * d)]; }
    h = blend(h, DEEP.map((q) => q * 0.82), 0.62 * read(deep, u, v));
    if (fore > 0.5) {
      // The lips.
      const s = x / M.w; if (s < 1.12 && Math.abs(y - MOUTH.y) < 0.2) {
        const q = Math.min(0.9999, s), U = lip(q, true, M), B = lip(q, false, M), end = ramp(1.06, 0.93, s), soft = 0.0085 + 0.004 * age, on = Math.min(ramp(-soft, soft, U.border - y), ramp(-soft, soft, y - B.border)) * end, upper = y > (U.y + B.y) / 2, d = upper ? (y - U.y) / Math.max(0.01, U.border - U.y) : (B.y - y) / Math.max(0.01, B.y - B.border);
        const fine = noise(X * 90 + 3 * noise(X * 20, y * 20), y * 7) - 0.5; let r = blend(LIP, INNER, 0.75 * ramp(0.42, -0.02, d)); r = blend(r, SKIN, 0.32 * ramp(0.55, 1.05, d) + 0.18 * age); r = r.map((w) => w * (1 + 0.09 * fine) * (upper ? 0.93 : 1.03)); h = blend(h, r, on * 0.96);
        if (s < 1 && y < U.y && y > B.y) h = blend(h, DARK, ramp(0, 0.012, Math.min(U.y - y, y - B.y)));
        h = blend(h, INNER, 0.32 * spot(x, y, M.w, MOUTH.y + M.cy, 0.02, 0.013));
      }
      // The hollow under the nose.
      { const m = (nb[1] - nb[4] + MOUTH.y + 0.06) / 2; h = blend(h, DEEP, 0.26 * spot(x, y, 0, m, 0.02, 0.035)); h = blend(h, PALE, 0.22 * spot(x, y, 0.034, m, 0.014, 0.04)); }
      // The edges of the lids: a soft dark line above, a wet pale one below.
      const ex = x - EYE.at[0], ey = y - EYE.at[1], es = ex > 0 ? ex / EYE.out : ex / EYE.in, S = Math.max(-1, Math.min(1, es)), up = edge(S, true)[1], lo = edge(S, false)[1], ends = ramp(1.06, 0.97, Math.abs(es)); if (Math.abs(es) < 1.2 && Math.abs(ey) < 0.3) {
        const d = ey - up, thick = 0.0125 * (0.55 + 0.45 * ramp(-0.9, 0.2, S) + 0.95 * ramp(0.05, 0.95, S)) * (L.beard || age > 0.5 ? 0.72 : 1); if (d > -0.03) h = blend(h, LASH, 0.95 * ends * ramp(thick * 1.8, thick * 0.55, d)); const b = lo - ey; h = blend(h, WATER, 0.3 * ends * ramp(0.012, 0.003, b) * (b > -0.02 ? 1 : 0)); h = blend(h, LID, 0.45 * ends * spot(b, 0, 0.024, 0, 0.014, 1));
        h = blend(h, hex('#b4635a'), 0.8 * spot(ex, ey, -EYE.in - 0.001, -EYE.tilt * 0.8, 0.012, 0.012)); if (ey < up && ey > lo && Math.abs(es) < 1) h = ey > (up + lo) / 2 ? LASH : WATER;
        const fold = up + 0.3 * (0.02 + (EYE.up + 0.177 * EYE.ball / 0.262) * Math.sqrt(Math.max(0, 1 - S * S)) - up); h = blend(h, hex('#6b3823'), 0.34 * spot(ey, 0, fold, 0, 0.0085 + 0.004 * age, 1) * ramp(1.02, 0.75, Math.abs(es)));
      }
      if (L.mark) { const [ink, r] = L.mark, d = len(X, y - (P.brow.y + 0.03)); h = blend(h, hex(ink), ramp(r + 0.004, r - 0.003, d)); }
    }
    c.set(h, k);
  }

  /** One hair: `path` in places of the sheet, drawn from its root to its tip. */
  const dot = (x, y) => { const [u, v] = onSheet([x, y, front(f, x, y)]); return [u * N, (1 - v) * N]; }, random = dice(11 + (P.seed ?? 0));
  function hair(way, wide, colour, much) {
    let long = 0; for (let i = 1; i < way.length; i += 1) long += len(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); const steps = Math.max(2, Math.ceil(long / 0.5));
    for (let s = 0; s <= steps; s += 1) { const k = s / steps, q = k * (way.length - 1), i = Math.min(way.length - 2, Math.floor(q)), x = mix(way[i][0], way[i + 1][0], q - i), y = mix(way[i][1], way[i + 1][1], q - i), r = wide * (1 - 0.75 * k), a = Math.ceil(r + 1), m = much * (1 - 0.6 * k ** 2);
      for (let v = Math.floor(y) - a; v <= y + a; v += 1) for (let u = Math.floor(x) - a; u <= x + a; u += 1) { if (u < 0 || v < 0 || u >= N || v >= N) continue; const cover = clamp01(r + 0.5 - len(u + 0.5 - x, v + 0.5 - y)) * m * 0.5; if (cover <= 0) continue; const o = (v * N + u) * 3; for (let n = 0; n < 3; n += 1) c[o + n] = mix(c[o + n], colour[n], cover); } }
  }
  // The brows: a soft ground first, then hair by hair; they stand up at the inner end and lie down outward.
  const full = L.thin ?? 1; for (const m of [1, -1]) {
    for (let i = 0; i < 150; i += 1) { const k = (i + 0.5) / 150, b = brow(k), p = dot(m * b.x, b.y), q = dot(m * b.x, b.y + b.half * 0.95), r = len(p[0] - q[0], p[1] - q[1]); for (let v = Math.floor(p[1] - r * 1.5); v < p[1] + r * 1.5; v += 1) for (let u = Math.floor(p[0] - r * 1.5); u < p[0] + r * 1.5; u += 1) { const e = len(u - p[0], v - p[1]) / r, o = (v * N + u) * 3, much = 0.075 * full * ramp(1.35, 0.2, e) * ramp(0, 0.12, k); for (let n = 0; n < 3; n += 1) c[o + n] = mix(c[o + n], BROW[n], much); } }
    for (let i = 0; i < 430 * full; i += 1) { const k = random() ** 0.92, b = brow(k), w = random() * 2 - 1, y = b.y + b.half * 0.9 * w * (1 - 0.1 * k), rise = mix(1.25, 0.05, ramp(0, 0.35, k)) - 0.55 * ramp(0.2, 0.9, k) * (w > 0 ? 0.9 : 0.25) + 0.25 * (random() - 0.5), l = 0.052 * (0.65 + 0.5 * random()) * (1 - 0.35 * ramp(0.7, 1, k)), way = [0, 0.33, 0.66, 1].map((q) => dot(m * (b.x + l * q * Math.cos(rise - 0.25 * q)), y + l * q * Math.sin(rise - 0.35 * q))); hair(way, 1.35 * K + 0.12, BROW, 0.7 * (0.7 + 0.5 * random()) * ramp(-0.03, 0.12, k)); }
  }
  // The hairline: the skin takes the colour of the roots, and short soft hairs lie back over it.
  const cover = L.thin && age < 0.5 ? 0.72 : 0.98; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N; if (len(u - 0.5, v - 0.5) > 0.52) continue; const p = at(u, v), q = hairline(p); if (q < -7) continue; const o = (j * N + i) * 3, fine = noise(p[0] * 60, p[1] * 60, p[2] * 60) - 0.5, /* white hair is seen before the ears: combed lines, not grains */ lines = age > 0.5 ? noise(p[0] * 9, p[1] * 95 - p[2] * 40, p[2] * 9) + 0.6 * noise(p[0] * 14, p[1] * 190 - p[2] * 80, p[2] * 14) - 0.8 : 0, k = cover * ramp(-3.5, 6.5, q + 2.4 * fine); for (let n = 0; n < 3; n += 1) c[o + n] = mix(c[o + n], ROOT[n] * (age > 0.5 ? 1 + 0.16 * lines : 0.9 + 0.3 * fine), k); }
  { const lie = (a, t) => { const d = polar(a, t), l = len(...d), [u, v] = onSheet(outward(f, d.map((q) => q / l))); return [u * N, (1 - v) * N]; }, BABY = ROOT.map((v) => v * (age > 0.5 ? 1.12 : 1.55) + 0.012);
    for (const m of [1, -1]) for (let i = 0; i < 230; i += 1) { const top = i % 5 === 0, t = top ? 90 - 26 * random() ** 1.6 : 4 + 56 * random(), a0 = hairEdge(t / 90) + 1.4, long = (top ? 2.2 : 3.4) * (0.6 + 0.9 * random()), bow = (random() - 0.35) * (top ? 5 : 11), side = (deg) => (m > 0 ? deg : 180 - deg); hair([0, 0.33, 0.66, 1].map((k) => lie(a0 - long * k, side(t + bow * k * k - 3 * k))), 1.15 * K + 0.1, BABY, 0.36 * (0.6 + 0.6 * random())); } }

  /* the four corners: lashes, ears, teeth, what is red */
  const S = Math.round(N * 0.125), fill = (x0, y0, fn) => { for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) { const x = x0 + i, y = y0 + j; if (x >= 0 && y >= 0 && x < N && y < N) c.set(fn(i / S, j / S), (y * N + x) * 3); } };
  fill(0, N - S, () => hex(age > 0.5 ? '#3b2c22' : '#170d09')); fill(N - S, N - S, (a, b) => { const x = (a - 0.5) / 0.4, y = (b - 0.5) / 0.4, r = len(x, y), n = noise(a * 9, b * 9) - 0.5; return blend(blend(SKIN, RED, 0.14 + 0.3 * ramp(0.6, 1, r)), DEEP, 0.4 + 0.2 * n + 0.4 * ramp(0.4, 0, len(x + 0.15, y))); });
  fill(0, 0, (a, b) => blend(hex(age > 0.5 ? '#ece3d2' : '#f4efe4'), hex('#eadfcb'), b)); fill(N - S, 0, () => hex('#b0504a'));
  const out = Buffer.alloc(N * N * 3); for (let i = 0; i < out.length; i += 1) out[i] = Math.round(clamp01(c[i]) * 255);
  /* the relief as a picture of leanings: how far the skin rises for each step to the right and up */
  const lean = Buffer.alloc(R * R * 3), CORNER = 0.13; for (let j = 0; j < R; j += 1) for (let i = 0; i < R; i += 1) { const u = (i + 0.5) / R, v = (j + 0.5) / R, g = (a, b) => high[Math.max(0, Math.min(R - 1, j + b)) * R + Math.max(0, Math.min(R - 1, i + a))], a = offSheet(u, 1 - v).angle, unit = (0.00366 * 512 / R) * (1 + Math.min(130, Math.max(0, a)) / 120) ** 2, flat = (u < CORNER || u > 1 - CORNER) && (v < CORNER || v > 1 - CORNER) ? 0 : 1, x = (-(g(1, 0) - g(-1, 0)) / (2 * unit)) * flat, y = ((g(0, 1) - g(0, -1)) / (2 * unit)) * flat, l = Math.sqrt(x * x + y * y + 1), o = (j * R + i) * 3; lean[o] = Math.round(127.5 + 127.5 * clamp11(x / l)); lean[o + 1] = Math.round(127.5 + 127.5 * clamp11(y / l)); lean[o + 2] = Math.round(127.5 + 127.5 / l); }
  const save = async (buf, size, file, q) => { const p = path.join(TEXTURES_DIR, file); await sharp(buf, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: q, smartSubsample: true, effort: 5 }).toFile(p); return Math.round((await fs.stat(p)).size / 1024); };
  return [await save(out, N, `rasoighar_skin_${name}.webp`, 90), await save(lean, R, `rasoighar_relief_${name}.webp`, 92)];
}
const clamp11 = (v) => Math.max(-1, Math.min(1, v));
