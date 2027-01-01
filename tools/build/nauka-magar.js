#!/usr/bin/env node
/**
 * Shapes the old crocodile of "Three-letter words" (app/src/builders/nauka-magar.js): a round snout, plates along the back, folds at the neck, short legs.
 *
 *   node tools/build/nauka-magar.js      writes app/assets/textures/nauka_magar.bin
 *
 * He lies straight here, along z with the snout to +z, y up, in metres; the builder bends tail and back. Two solids: all of him with the upper jaw, and the lower
 * jaw with its tongue. The mouth is a true hollow. Each corner knows how far it goes with the head and with the jaw, and how much it is flesh (inside the mouth).
 */
import { clamp01, cut, egg, limb, melt, mix, ramp, slope, smooth } from './nauka-form.js';
import { writeLists } from './nauka-file.js';
import { openness, right, surface, thin } from './nauka-net.js';

/** Where the head turns, where the jaw hangs, where the eyes lie. */
export const HEAD = [0, 0.29, 0.60], JAW = [0, 0.285, 0.80], EYE = { at: [0.126, 0.512, 0.962], ball: 0.083 };
/** Rounds along z: [z, middle height, half width, half height]. */
const BODY = [[-2.62, 0.035, 0.006, 0.008], [-2.56, 0.042, 0.022, 0.034], [-2.3, 0.058, 0.040, 0.054], [-1.95, 0.085, 0.066, 0.082], [-1.6, 0.115, 0.105, 0.112], [-1.25, 0.155, 0.165, 0.150], [-0.95, 0.20, 0.235, 0.195], [-0.65, 0.245, 0.315, 0.240], [-0.25, 0.262, 0.375, 0.262], [0.12, 0.262, 0.345, 0.252], [0.42, 0.275, 0.262, 0.208], [0.66, 0.300, 0.235, 0.182], [0.84, 0.330, 0.225, 0.172], [0.95, 0.325, 0.150, 0.120], [1.0, 0.32, 0.01, 0.01]];
const SNOUT = [[0.74, 0.31, 0.20, 0.13], [0.95, 0.315, 0.205, 0.135], [1.15, 0.300, 0.178, 0.110], [1.32, 0.292, 0.160, 0.096], [1.48, 0.300, 0.172, 0.104], [1.575, 0.300, 0.150, 0.088], [1.635, 0.296, 0.085, 0.052], [1.65, 0.295, 0.004, 0.004]];
const CHIN = [[0.66, 0.27, 0.13, 0.10], [0.82, 0.235, 0.186, 0.110], [1.0, 0.222, 0.186, 0.098], [1.2, 0.212, 0.160, 0.084], [1.40, 0.212, 0.146, 0.078], [1.53, 0.220, 0.132, 0.070], [1.60, 0.226, 0.082, 0.045], [1.618, 0.228, 0.004, 0.004]];
const at = (l, z) => { let i = 0; while (i < l.length - 2 && z > l[i + 1][0]) i += 1; const a = l[i], b = l[i + 1], o = l[Math.max(0, i - 1)], e = l[Math.min(l.length - 1, i + 2)], k = clamp01((z - a[0]) / (b[0] - a[0])), w = b[0] - a[0]; return [1, 2, 3].map((q) => { const m0 = ((b[q] - o[q]) / Math.max(1e-6, b[0] - o[0])) * w, m1 = ((e[q] - a[q]) / Math.max(1e-6, e[0] - a[0])) * w, t = k, v = (2 * t ** 3 - 3 * t * t + 1) * a[q] + (t ** 3 - 2 * t * t + t) * m0 + (-2 * t ** 3 + 3 * t * t) * b[q] + (t ** 3 - t * t) * m1; return Math.max(Math.min(a[q], b[q]) * 0.9, Math.min(Math.max(a[q], b[q]) * 1.06, v)); }); };
const tube = (l, x, y, z, n = 2.3) => { const lo = l[0][0], hi = l.at(-1)[0], c = Math.min(hi, Math.max(lo, z)), [Y, W, H] = at(l, c), a = (Math.abs(x) / W) ** n + (Math.abs(y - Y) / H) ** n, k = a ** (1 / n), d = (k - 1) * Math.min(W, H), e = Math.abs(z - c); return e > 0 ? Math.max(d, 0) + e : d; };
/** The line of the lips, from the side: it climbs to the cheek and to the tip of the nose, so that he always smiles. */
export const lip = (z) => 0.238 + 0.105 * smooth((1.10 - z) / 0.30) ** 1.4 + 0.020 * smooth((z - 1.36) / 0.2);
const near = (z, p) => z - Math.round(z / p) * p;
function plates(d, x, y, z) {
  /* rounded plates on the back in four rows; on the tail an upright comb */ let o = d; const X = Math.abs(x);
  if (z < 0.36 && z > -1.32) { const p = 0.112, q = near(z, p), Z = z - q, [Y, W, H] = at(BODY, Z), k = ramp(-1.36, -1.1, Z) * ramp(0.40, 0.2, Z); for (const [a, s] of [[0.20, 1], [0.58, 0.86]]) { const px = Math.sin(a) * W * 0.98, py = Y + Math.cos(a) * H * 0.985; o = melt(o, egg(X - px, y - py, q, [0, 0, 0], [0.034 * s * k + 0.002, 0.044 * s * k + 0.002, 0.050 * s * k + 0.002]), 0.012); } }
  if (z < -1.0) { const p = 0.105, q = near(z, p), Z = z - q, [Y, W, H] = at(BODY, Z), k = ramp(-0.98, -1.35, Z) * mix(0.5, 1, ramp(-2.6, -2.0, Z)), two = ramp(-1.75, -1.5, Z), px = W * 0.42 * two; void W; o = melt(o, egg((two > 0.02 ? X : x) - px, y - (Y + H * 0.94), q + 0.012 + (y - Y - H) * 0.35, [0, 0, 0], [0.013 + 0.004 * k, 0.062 * k + 0.003, 0.046 * k + 0.004]), 0.014); }
  return o;
}
function whole(x, y, z) {
  const X = Math.abs(x); let d = tube(BODY, x, y, z);
  /* folds of the neck */ d += 0.007 * Math.sin((z + 0.25 * (y - 0.3)) * 74) * ramp(0.40, 0.48, z) * ramp(0.74, 0.66, z) * ramp(0.42, 0.30, y);
  d = plates(d, x, y, z);
  if (z > 0.5) {
    let h = melt(egg(x, y, z, [0, 0.365, 0.90], [0.232, 0.150, 0.22]), tube(SNOUT, x, y, z, 2.35), 0.07); h = melt(h, egg(X, y, z, [0.186, 0.318, 0.90], [0.085, 0.082, 0.125]), 0.06); /* the hills in which the eyes lie */ h = melt(h, egg(X, y, z, [0.126, 0.488, 0.920], [0.108, 0.112, 0.114]), 0.055);
    /* the ridge down the snout, and the nose */ h = melt(h, limb(X, y, z, [0.052, 0.418, 1.08], [0.045, 0.392, 1.40], 0.018, 0.012), 0.05); h = melt(h, egg(X, y, z, [0.054, 0.398, 1.535], [0.046, 0.036, 0.050]), 0.030); h = cut(h, egg(X, y, z, [0.058, 0.424, 1.566], [0.017, 0.016, 0.022]), 0.012);
    /* below the lips there is nothing, and inside a hollow with a soft roof */ h = cut(h, Math.max(y - lip(z), 0.80 - z), 0.012); const [, W] = at(SNOUT, Math.min(1.64, Math.max(0.74, z))); h = cut(h, egg(x, y, z, [0, 0.232, 1.14], [Math.max(0.03, W - 0.040), 0.072, 0.445]), 0.018); d = melt(d, h, 0.05); d = cut(d, egg(x, y, z, [0, 0.275, 0.86], [0.158, 0.052, 0.16]), 0.02); if (z > 0.8) d = cut(d, Math.max(y - lip(z), 0.82 - z), 0.012);
  }
  return d;
}
const TONGUE = (x, y, z) => egg(x, y, z, [0, 0.196 + 0.02 * Math.sin((z - 0.9) * 4), 1.13], [0.088, 0.034 + 0.05 * Math.min(1, (x / 0.09) ** 2) * 0.4, 0.32]);
const lower = (x, y, z) => { let d = tube(CHIN, x, y, z, 2.3); d = cut(d, lip(z) - 0.004 - y, 0.012); const [, W] = at(CHIN, Math.min(1.6, Math.max(0.66, z))); d = cut(d, egg(x, y, z, [0, 0.250, 1.13], [Math.max(0.03, W - 0.030), 0.068, 0.46]), 0.016); return Math.min(d, TONGUE(x, y, z)); };

/* the legs, left ones; the right ones are their mirror */
const toe = (d, x, y, z, a, b, r) => melt(d, limb(x, y, z, a, b, r, r * 0.86), 0.014);
function fore(x, y, z) { let d = melt(limb(x, y, z, [0.24, 0.25, 0.16], [0.445, 0.150, 0.10], 0.105, 0.072), limb(x, y, z, [0.445, 0.150, 0.10], [0.485, 0.055, 0.29], 0.070, 0.048), 0.05); d = melt(d, egg(x, y, z, [0.49, 0.034, 0.325], [0.070, 0.038, 0.072]), 0.04); for (let i = 0; i < 5; i += 1) { const a = (i - 2) * 0.36 + 0.10; d = toe(d, x, y, z, [0.49 + Math.sin(a) * 0.045, 0.030, 0.335 + Math.cos(a) * 0.035], [0.49 + Math.sin(a) * 0.112, 0.020, 0.335 + Math.cos(a) * 0.115], 0.021); } return d; }
function hind(x, y, z) { let d = melt(limb(x, y, z, [0.20, 0.23, -0.66], [0.51, 0.200, -0.42], 0.155, 0.098), limb(x, y, z, [0.51, 0.200, -0.42], [0.575, 0.060, -0.60], 0.088, 0.052), 0.05); d = melt(d, egg(x, y, z, [0.60, 0.036, -0.53], [0.072, 0.038, 0.105]), 0.04); for (let i = 0; i < 4; i += 1) { const a = (i - 1.5) * 0.34 + 0.24; d = toe(d, x, y, z, [0.605 + Math.sin(a) * 0.05, 0.032, -0.50 + Math.cos(a) * 0.05], [0.605 + Math.sin(a) * 0.145, 0.022, -0.50 + Math.cos(a) * 0.155], 0.025); } return d; }

let out, count; const lists = [], told = []; let big = 0;
function take(name, f, m, tie, shade = f, flip = false) {
  const id = m.at.map((p) => { const n = slope(f, p, 0.004), o = smooth(openness(shade, p, n, 0.05)), [h, j, meat] = tie(p), s = flip ? -1 : 1; out.at.push(p[0] * s, p[1], p[2]); out.normal.push(n[0] * s, n[1], n[2]); out.tie.push(h, j, meat, mix(0.45, 1, o)); return out.at.length / 3 - 1; }), l = []; for (let i = 0; i < m.list.length; i += 3) l.push(id[m.list[i]], id[m.list[i + 1]], id[m.list[i + 2]]); out.index.push(...l); count[name] = (count[name] ?? 0) + l.length / 3;
}
const all = (x, y, z) => { const X = Math.abs(x); return Math.min(whole(x, y, z), fore(X, y, z), hind(X, y, z)); }, turns = (z) => smooth((z - 0.42) / 0.36);
/* once for himself, once with few corners for the small one of the last picture */
for (const [name, k] of [['', 1], ['small', 0.24]]) {
  out = { at: [], normal: [], tie: [], index: [] }; count = {};
{ const m = thin(whole, surface(whole, [-0.44, -0.03, -2.68], [0.44, 0.66, 1.70], 0.0125), Math.round(5600 * k), 0.10, 0.006, 0.6); take('body', whole, m, (p) => { const z = p[2], inside = z > 0.72 && p[1] < lip(z) + 0.075 && slope(whole, p, 0.006)[1] < 0.25; let meat = 0; if (inside) { const [, W] = at(SNOUT, Math.min(1.64, Math.max(0.74, z))); meat = Math.max(ramp(W - 0.012, W - 0.034, Math.abs(p[0])) * ramp(lip(z) + 0.09, lip(z) + 0.05, p[1]) * ramp(1.63, 1.58, z), z < 0.94 && p[1] < 0.33 && Math.abs(p[0]) < 0.17 ? ramp(0.70, 0.74, z) : 0); } if (z > 0.70 && z < 0.90 && p[1] < lip(z) + 0.02 && p[1] > 0.13 && Math.abs(p[0]) < 0.20 && slope(whole, p, 0.006)[2] > 0.1) meat = Math.max(meat, ramp(0.195, 0.175, Math.abs(p[0]))); return [turns(z), 0, meat]; }, all); }
{ const f = lower, m = thin(f, surface(f, [-0.24, 0.05, 0.62], [0.24, 0.40, 1.66], 0.0105), Math.round(1500 * k), 0.10, 0.006, 0.6); take('jaw', f, m, (p) => { const [, W] = at(CHIN, Math.min(1.6, Math.max(0.66, p[2]))), n = slope(f, p, 0.005), tongue = TONGUE(...p) < 0.004; return [1, 1, tongue ? 1 : p[1] > lip(p[2]) - 0.10 && n[1] > -0.2 ? ramp(W - 0.006, W - 0.026, Math.abs(p[0])) * ramp(1.60, 1.57, p[2]) : 0]; }); }
for (const [name, f, a, b] of [['fore', fore, [0.10, -0.03, -0.04], [0.66, 0.38, 0.50]], ['hind', hind, [0.02, -0.03, -0.88], [0.80, 0.42, -0.26]]]) { const m = thin(f, surface(f, a, b, 0.0105), Math.round(480 * k), 0.09, 0.005, 0.6); for (const flip of [false, true]) take(name, f, m, () => [0, 0, 0], all, flip); }
/* the teeth: small, round, far apart: above at the outer edge, below inside */ {
  const tooth = (x, y, z, tall, r, up, j) => { const f = out.at.length / 3, N = k < 1 ? 4 : 7, rows = k < 1 ? [[1, 0], [0.95, 0.6]] : [[1, 0], [1.02, 0.40], [0.88, 0.74], [0.52, 0.95]]; for (const [q, h] of rows) for (let i = 0; i < N; i += 1) { const a = (i / N) * Math.PI * 2; out.at.push(x + Math.cos(a) * r * q, y + up * tall * h, z + Math.sin(a) * r * q); const l = Math.hypot(1, 0.6); out.normal.push(Math.cos(a) / l * (1.1 - h * 0.7), up * (0.1 + h * 0.8), Math.sin(a) / l * (1.1 - h * 0.7)); out.tie.push(1, j, 2, 1); } out.at.push(x, y + up * tall, z); out.normal.push(0, up, 0); out.tie.push(1, j, 2, 1); for (let u = 0; u < rows.length - 1; u += 1) for (let i = 0; i < N; i += 1) { const a = f + u * N + i, b = f + u * N + ((i + 1) % N); out.index.push(a, b, a + N, b, b + N, a + N); } for (let i = 0; i < N; i += 1) out.index.push(f + (rows.length - 1) * N + i, f + (rows.length - 1) * N + ((i + 1) % N), f + rows.length * N); count.teeth = (count.teeth ?? 0) + 6 * N + N; };
  for (const s of [1, -1]) { for (const z of [1.02, 1.11, 1.20, 1.285, 1.37, 1.455, 1.535]) { const [, W] = at(SNOUT, z), big = z > 1.4 && z < 1.5 ? 1.35 : z < 1.05 ? 0.8 : 1; tooth(s * (W - 0.018), lip(z) + 0.010, z, 0.024 * big, 0.0175 * big, -1, 0); } tooth(s * 0.052, lip(1.60) + 0.012, 1.603, 0.022, 0.0165, -1, 0); for (const z of [1.065, 1.155, 1.245, 1.33, 1.415, 1.495]) { const [, W] = at(CHIN, z), big = z > 1.45 ? 1.2 : 1; tooth(s * (W - 0.020), lip(z) - 0.016, z, 0.024 * big, 0.0165 * big, 1, 1); } tooth(s * 0.036, lip(1.575) - 0.016, 1.572, 0.022, 0.0140, 1, 1); }
}
  const A = Float32Array.from(out.at), N = Float32Array.from(out.normal), I = Uint16Array.from(out.index); right(A, N, I); if (!name) for (const v of A) big = Math.max(big, Math.abs(v) * 1.001); lists.push([`${name}at`, Int16Array.from(A, (v) => Math.round(Math.max(-1, Math.min(1, v / big)) * 32767))], [`${name}normal`, Int8Array.from(N, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127))], [`${name}tie`, Uint8Array.from(out.tie, (v) => Math.round(v * 120))], [`${name}index`, I]); told.push(I.length / 3, JSON.stringify(count));
}
const file = await writeLists('nauka_magar.bin', { big, eye: EYE, head: HEAD, jaw: JAW }, lists); console.log('nauka_magar.bin', Math.round(file.length / 1024), 'KB', ...told);
