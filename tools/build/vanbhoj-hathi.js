#!/usr/bin/env node
/**
 * The grown elephant of "Describing words", sculpted from numbers (no model of anybody).
 *
 *   node tools/build/vanbhoj-hathi.js        writes app/assets/textures/vanbhoj_hathi.bin
 *   node tools/build/vanbhoj-hathi.js far    writes vanbhoj_hathi_far.bin: the same one with few triangles, for when it is far off
 *
 * One soft solid of round shapes that melt into each other, the trunk a tube of rings that reaches to the ground, the ears thin sheets, two short tusks.
 * Old and wise: hollow temples, small eyes in deep rings of skin, loose folds at the throat, the shoulder and the knees. It looks along +z and stands on y = 0.
 * What the bones do is in app/src/builders/vanbhoj-hathi.js.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

import { MeshoptSimplifier } from 'meshoptimizer';

import { TEXTURES_DIR } from '../lib/paths.js';

const FAR = process.argv[2] === 'far', FILE = FAR ? 'vanbhoj_hathi_far.bin' : 'vanbhoj_hathi.bin';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, step = (a, b, x) => smooth((x - a) / (b - a));
const hash = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = smooth(x - i), b = smooth(y - j), c = smooth(z - k), v = (p, q, r) => hash(i + p, j + q, k + r), f = (r) => mix(mix(v(0, 0, r), v(1, 0, r), a), mix(v(0, 1, r), v(1, 1, r), a), b); return mix(f(0), f(1), c); };
const len = Math.hypot, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = len(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* -------------------------------------------------------------- the solid -- */

/** Two solids melt into one over `k` metres; `cut` takes the second out of the first. */
const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, cut = (a, b, k) => -melt(-a, b, k);
const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; };
/** A limb between two points, thick `ra` at the one and `rb` at the other. */
const limb = (x, y, z, a, b, ra, rb) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp01((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz)); return Math.sqrt((px - vx * t) ** 2 + (py - vy * t) ** 2 + (pz - vz * t) ** 2) - (ra + (rb - ra) * t); };

/** The eyes: large and kind, turned out a little to the side. `right` is towards the outer corner. */
const EYE = { at: [0.268, 1.700, 1.205], ball: 0.066, half: 0.063, high: 0.043 };
{ const out = unit([0.60, 0.0, 0.80]), up = unit([-0.10, 1, 0.0]), right = unit(cross(up, out)); EYE.out = out; EYE.right = right; EYE.up = cross(out, right); }
/** The line of the mouth: it runs back under the cheek and up at its corner, so that he smiles. */
const MOUTH = { front: 1.372, back: 1.065, y: 1.378, rise: 0.094, wide: 0.2 };
const lipLine = (z) => MOUTH.y + MOUTH.rise * clamp01((MOUTH.front - z) / (MOUTH.front - MOUTH.back)) ** 2.2;
/** The middle line of the trunk as he is built: out of the face and straight down. */
const TRUNK = { long: 1.52, from: [0, 1.62, 1.335] };
const lean = (s) => mix(0.93, 0.02, smooth(s / 0.26)) - 0.1 * smooth((s - 0.7) / 0.3);
const LINE = (() => { const n = 400, l = [[...TRUNK.from]]; for (let i = 1; i <= n; i += 1) { const a = lean((i - 0.5) / n), d = TRUNK.long / n, p = l[i - 1]; l.push([0, p[1] - Math.cos(a) * d, p[2] + Math.sin(a) * d]); } return l; })();
const onLine = (s) => { const f = clamp01(s) * 400, i = Math.min(399, Math.floor(f)), k = f - i; return [0, mix(LINE[i][1], LINE[i + 1][1], k), mix(LINE[i][2], LINE[i + 1][2], k)]; };
const thick = (s) => { const t = [[0, 0.196], [0.07, 0.188], [0.14, 0.172], [0.25, 0.146], [0.4, 0.122], [0.6, 0.099], [0.8, 0.081], [0.93, 0.071], [1, 0.067]]; let i = 0; while (i < t.length - 2 && s > t[i + 1][0]) i += 1; return mix(t[i][1], t[i + 1][1], clamp01((s - t[i][0]) / (t[i + 1][0] - t[i][0]))); };

function body(X, y, z) {
  const x = Math.abs(X);
  // The barrel, deep and round, its back an arch that falls away behind; the belly hangs a little.
  let d = egg(x, y, z, [0, 1.33, -0.14], [0.775, 0.585, 0.78]);
  d = melt(d, egg(x, y, z, [0, 1.14, -0.10], [0.755, 0.455, 0.62]), 0.2);
  d = melt(d, egg(x, y, z, [0, 1.62, -0.12], [0.29, 0.31, 0.62]), 0.26);
  d = melt(d, limb(x, y, z, [0, 1.80, 0.30], [0, 1.78, -0.55], 0.10, 0.085), 0.16);
  d = melt(d, egg(x, y, z, [0.315, 1.31, 0.44], [0.325, 0.50, 0.33]), 0.2);
  d = melt(d, egg(x, y, z, [0.300, 1.25, -0.60], [0.325, 0.48, 0.32]), 0.2);
  // Legs like pillars: the fore legs straight, the hind legs with a knee and a hock.
  let leg = limb(x, y, z, [0.355, 1.12, 0.5], [0.345, 0.56, 0.54], 0.250, 0.186); leg = melt(leg, limb(x, y, z, [0.345, 0.56, 0.54], [0.338, 0.16, 0.54], 0.183, 0.163), 0.08); leg = melt(leg, egg(x, y, z, [0.338, 0.05, 0.558], [0.205, 0.145, 0.216]), 0.10);
  let hind = limb(x, y, z, [0.325, 1.08, -0.62], [0.335, 0.62, -0.55], 0.292, 0.190); hind = melt(hind, limb(x, y, z, [0.335, 0.62, -0.55], [0.332, 0.24, -0.66], 0.185, 0.147), 0.10); hind = melt(hind, egg(x, y, z, [0.330, 0.05, -0.628], [0.187, 0.14, 0.206]), 0.10);
  d = melt(d, leg, 0.15); d = melt(d, hind, 0.15);
  // A loose fold of skin from the thigh to the belly, and at the fore leg.
  d = melt(d, limb(x, y, z, [0.33, 0.94, -0.42], [0.40, 0.88, -0.18], 0.11, 0.07), 0.16);
  // The neck, short and strong.
  d = melt(d, limb(x, y, z, [0, 1.5, 0.50], [0, 1.74, 0.95], 0.46, 0.355), 0.18);
  // The skull: two domes with a dip between, a broad brow, hollow temples, full cheeks.
  let h = egg(x, y, z, [0, 1.87, 1.02], [0.372, 0.315, 0.32]);
  h = melt(h, egg(x, y, z, [0.145, 2.050, 1.03], [0.190, 0.195, 0.205]), 0.12);
  h = melt(h, egg(x, y, z, [0, 1.83, 1.21], [0.245, 0.27, 0.158]), 0.12);
  h = melt(h, egg(x, y, z, [0.186, 1.60, 1.10], [0.182, 0.235, 0.240]), 0.12);
  h = cut(h, egg(x, y, z, [0.500, 1.90, 1.13], [0.175, 0.125, 0.15]), 0.16);
  // The bone over the eye stands out over the hollow of the temple.
  h = melt(h, limb(x, y, z, [0.185, 1.815, 1.235], [0.29, 1.80, 1.10], 0.058, 0.05), 0.10);
  // The sheath out of which the tusk comes.
  h = melt(h, limb(x, y, z, [0.165, 1.56, 1.22], [0.205, 1.375, 1.425], 0.098, 0.066), 0.08);
  h = melt(h, limb(x, y, z, [0, 1.74, 1.10], [0, 1.58, 1.33], 0.20, 0.186), 0.17);
  // The cheek that comes up when he smiles, and the brow over the eye.
  h = melt(h, egg(x, y, z, [0.236, 1.500, 1.18], [0.104, 0.086, 0.11]), 0.07);
  // The lower jaw: short, with a soft pointed lip.
  let j = limb(x, y, z, [0.085, 1.40, 1.02], [0.060, 1.325, 1.20], 0.138, 0.088); j = melt(j, egg(x, y, z, [0, 1.318, 1.278], [0.095, 0.054, 0.078]), 0.07); h = melt(h, j, 0.05);
  // Round the eye the skin swells; in it lies the ball behind an opening like an almond.
  const e = [x - EYE.at[0], y - EYE.at[1], z - EYE.at[2]], l = dot(e, EYE.right), u = dot(e, EYE.up), o = dot(e, EYE.out);
  h = melt(h, egg(l, u, o, [0, 0.002, -0.010], [0.098, 0.084, 0.079]), 0.05);
  h = melt(h, egg(l, u + 0.35 * l * l / 0.09, o, [0.0, 0.066, 0.014], [0.092, 0.021, 0.030]), 0.05); h = melt(h, egg(l, u - 0.5 * l * l / 0.09, o, [0.0, -0.066, 0.008], [0.085, 0.017, 0.026]), 0.045);
  // Skin hangs in soft folds under the eye and at its outer corner.
  { const q = len(l * 0.9, u, o), f = step(0.088, 0.105, q) * (1 - step(0.15, 0.21, q)); h += 0.0016 * f * Math.sin(q * 230 + 2.0 * noise(x * 14, y * 14, z * 14)); }
  // The first of the trunk's own tube, so that both skins lie in one another.
  if (z > 1.2 && y > 0.9 && y < 1.76) { let near = 9; for (let i = 3; i <= 20; i += 1) { const s = i / 100, p = onLine(s), q = Math.sqrt(x * x + (y - p[1]) ** 2 + (z - p[2]) ** 2) - thick(s); if (q < near) near = q; } h = melt(h, near + 0.2 * step(1.56, 1.76, y) + 0.2 * (1 - step(1.2, 1.3, z)), 0.05 + 0.13 * step(1.42, 1.6, y)); }
  d = melt(d, h, 0.10);
  // Loose skin hangs from the throat to the chest.
  d = melt(d, limb(x, y, z, [0, 1.33, 0.98], [0, 1.10, 0.72], 0.075, 0.12), 0.16);
  // Heavy folds: at the throat, the shoulder, round the legs, and where the hind leg meets the belly.
  const w = noise(x * 5, y * 5, z * 5) - 0.5;
  const throat = step(0.62, 0.8, z) * (1 - step(1.0, 1.12, z)) * (1 - step(1.5, 1.8, y)); d += 0.016 * throat * Math.sin((z * 0.86 - y * 0.5 + w * 0.05) * 74);
  const fore = step(0.3, 0.36, y) * (1 - step(0.72, 0.9, y)) * step(0.2, 0.35, z), back = step(0.2, 0.26, y) * (1 - step(0.78, 0.95, y)) * (1 - step(-0.35, -0.2, z)); d += 0.0036 * (fore + back) * Math.sin((y + w * 0.05 + 0.12 * (z > 0 ? z - 0.5 : z + 0.6)) * 92);
  d += 0.010 * Math.exp(-(((z - 0.13 - 0.12 * (1.3 - y)) / 0.13) ** 2)) * step(0.75, 0.95, y) * (1 - step(1.45, 1.65, y)) * Math.sin((z + w * 0.07 - 0.15 * y) * 70);
  d += 0.012 * (noise(x * 7 + 3, y * 7, z * 7) - 0.5);
  // The mouth is a cut that lies a little open.
  if (z > MOUTH.back - 0.06 && y > 1.2 && y < 1.62) { const t = 0.012 * smooth((z - MOUTH.back) / 0.1) + 0.003; d = cut(d, Math.max(Math.abs(y - lipLine(z)) - t, MOUTH.back - z, z - MOUTH.front, -(d + 0.036)), 0.012); d = cut(d, Math.max(Math.abs(z - MOUTH.front) - 0.011, y - MOUTH.y - 0.012, 1.2 - y), 0.010); }
  // The opening of the eye and the room for the ball.
  if (o > -0.06 && Math.abs(l) < 0.12 && Math.abs(u) < 0.11) { const a = clamp01(Math.abs(l) / EYE.half), rim = u > 0 ? EYE.high * (1 - a ** 2.1) ** 0.72 : EYE.high * 0.80 * (1 - a ** 2) ** 0.8, q = Math.abs(l) > EYE.half ? len(Math.abs(l) - EYE.half, u) : Math.abs(u) - rim; d = cut(d, Math.max(q * 0.8, -o), 0.012); d = cut(d, len(l, u, o) - EYE.ball - 0.0035, 0.004); }
  // Broad nails at the front of each foot.
  if (y < 0.17) for (const [cx, cz, R] of [[0.338, 0.558, 0.196], [0.330, -0.628, 0.184]]) { const a = Math.atan2(x - cx, z - cz); if (Math.abs(z - cz) > 0.3) continue; for (let i = -2; i <= 2; i += 1) { const b = i * 0.56; if (Math.abs(a - b) > 0.5) continue; d = melt(d, egg((x - cx) * Math.cos(b) - (z - cz) * Math.sin(b), y, (x - cx) * Math.sin(b) + (z - cz) * Math.cos(b), [0, 0.045, R - 0.012], [0.046, 0.052, 0.026]), 0.012); } }
  // Flat soles.
  return cut(d, y - 0.002, 0.03);
}
const slope = (f, x, y, z, e = 0.005) => unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);

/* ---------------------------------------------------------------- the skin -- */

/** The surface of a solid as triangles: one corner in every small cube that the surface goes through. */
function surface(f, low, high, h) {
  const n = low.map((l, i) => Math.ceil((high[i] - l) / h) + 1), [nx, ny, nz] = n, big = 6, v = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => (k * ny + j) * nx + i;
  // First look roughly, so that only cubes near the surface are worked out finely.
  for (let k = 0; k < nz; k += big) for (let j = 0; j < ny; j += big) for (let i = 0; i < nx; i += big) {
    const c = f(low[0] + (i + big / 2) * h, low[1] + (j + big / 2) * h, low[2] + (k + big / 2) * h), far = Math.abs(c) > big * h * 1.35;
    for (let r = k; r < Math.min(nz, k + big); r += 1) for (let q = j; q < Math.min(ny, j + big); q += 1) for (let p = i; p < Math.min(nx, i + big); p += 1) v[id(p, q, r)] = far ? c : f(low[0] + p * h, low[1] + q * h, low[2] + r * h);
  }
  const at = [], own = new Int32Array(nx * ny * nz).fill(-1), list = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => v[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]); let inside = 0; for (const q of c) if (q < 0) inside += 1; if (!inside || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0; for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += mix(a & 1, b & 1, t); sy += mix((a >> 1) & 1, (b >> 1) & 1, t); sz += mix(a >> 2, b >> 2, t); m += 1; }
    own[id(i, j, k)] = at.length / 3; at.push(low[0] + (i + sx / m) * h, low[1] + (j + sy / m) * h, low[2] + (k + sz / m) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) list.push(a, c, b, a, d, c); else list.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) {
    const s = v[id(i, j, k)] < 0;
    if (s !== v[id(i + 1, j, k)] < 0) quad(own[id(i, j - 1, k - 1)], own[id(i, j, k - 1)], own[id(i, j, k)], own[id(i, j - 1, k)], !s);
    if (s !== v[id(i, j + 1, k)] < 0) quad(own[id(i - 1, j, k - 1)], own[id(i - 1, j, k)], own[id(i, j, k)], own[id(i, j, k - 1)], !s);
    if (s !== v[id(i, j, k + 1)] < 0) quad(own[id(i - 1, j - 1, k)], own[id(i, j - 1, k)], own[id(i, j, k)], own[id(i - 1, j, k)], !s);
  }
  // Every corner is laid onto the true surface.
  for (let i = 0; i < at.length; i += 3) for (let r = 0; r < 2; r += 1) { const p = [at[i], at[i + 1], at[i + 2]], g = slope(f, ...p, 0.004), d = f(...p); if (Math.abs(d) < h) for (let c = 0; c < 3; c += 1) at[i + c] -= g[c] * d * 0.9; }
  return { at: Float32Array.from(at), list: Uint32Array.from(list) };
}
/** Only the corners that are used. */
function pack(at, list) { const to = new Map(), out = [], l = list.map((i) => { if (!to.has(i)) { to.set(i, out.length / 3); out.push(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]); } return to.get(i); }); return { at: Float32Array.from(out), list: Uint32Array.from(l) }; }

/* ------------------------------------------------------------- the bones -- */

const BONES = [];
const bone = (name, on, at) => { BONES.push({ name, on: on === null ? -1 : BONES.findIndex((b) => b.name === on), at }); return BONES.length - 1; };
bone('hips', null, [0, 1.4, -0.6]); bone('spine', 'hips', [0, 1.45, -0.05]); bone('chest', 'spine', [0, 1.42, 0.42]); bone('neck', 'chest', [0, 1.52, 0.74]); bone('head', 'neck', [0, 1.70, 0.98]); bone('jaw', 'head', [0, 1.475, 1.06]); bone('belly', 'spine', [0, 0.95, -0.08]);
const LINKS = 14; for (let i = 0; i < LINKS; i += 1) bone(`trunk${i}`, i ? `trunk${i - 1}` : 'head', onLine(i / LINKS)); bone('finger', `trunk${LINKS - 1}`, onLine(0.985));
/** The ears: `E` is the hinge, `out` the way they stand off the head. */
const EAR = { top: [0.290, 2.010, 0.985], foot: [0.312, 1.46, 0.985], out: unit([0.80, 0.02, -0.60]) }; EAR.front = unit(cross(EAR.out, [0, 1, 0])); if (EAR.front[2] < 0) EAR.front = EAR.front.map((v) => -v);
for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R', m = [0, 1, 2].map((i) => (EAR.top[i] + EAR.foot[i]) / 2); [0, 0.195, 0.375].forEach((o, i) => bone(`ear${n}${i}`, i ? `ear${n}${i - 1}` : 'head', [s * (m[0] + EAR.out[0] * o), m[1], m[2] + EAR.out[2] * o])); }
const TAIL = [[0, 1.50, -0.925], [0, 1.36, -1.0], [0, 1.2, -1.035], [0, 1.03, -1.045], [0, 0.86, -1.045], [0, 0.71, -1.04]]; TAIL.slice(0, 5).forEach((p, i) => bone(`tail${i}`, i ? `tail${i - 1}` : 'hips', p));
const LEGS = { FL: [0.345, 1.14, 0.5, 0.53, 0.54, 0.15, 0.54], FR: null, HL: [0.330, 1.12, -0.6, 0.60, -0.555, 0.17, -0.655], HR: null };
for (const n of ['FL', 'FR', 'HL', 'HR']) { const l = LEGS[`${n[0]}L`], s = n[1] === 'L' ? 1 : -1; bone(`${n}0`, n[0] === 'F' ? 'chest' : 'hips', [s * l[0], l[1], l[2]]); bone(`${n}1`, `${n}0`, [s * l[0], l[3], l[4]]); bone(`${n}2`, `${n}1`, [s * l[0], l[5], l[6]]); }
for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R'; bone(`smile${n}`, 'head', [s * 0.2, lipLine(MOUTH.back + 0.03), MOUTH.back + 0.05]); bone(`cheek${n}`, 'head', [s * 0.262, 1.625, 1.235]); bone(`brow${n}`, 'head', [s * 0.258, 1.772, 1.235]); }
for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R', c = [s * EYE.at[0], EYE.at[1], EYE.at[2]]; bone(`lidU${n}`, 'head', c); bone(`lidD${n}`, 'head', c); bone(`flap${n}`, 'spine', [s * 0.74, 1.36, -0.14]); }
const B = Object.fromEntries(BONES.map((b, i) => [b.name, i]));

/** Which bones move a corner of the body, and how much: four at the most. */
function movers(p) {
  const [x, y, z] = p, s = x >= 0 ? 'L' : 'R', ax = Math.abs(x), w = {}, add = (n, k) => { if (k > 0.001) w[n] = (w[n] ?? 0) + k; };
  const front = step(-0.12, 0.22, z), side = step(0.04, 0.20, ax);
  // First the back, from behind to the head.
  const line = [['hips', -0.55], ['spine', 0.0], ['chest', 0.5], ['neck', 0.83], ['head', 1.03]], q = z + 0.12 * (y - 1.6) * step(0.55, 0.8, z); let left = 1;
  for (let i = 0; i < line.length; i += 1) { const a = i ? step(line[i - 1][1], line[i][1], q) : 1, b = i < line.length - 1 ? step(line[i][1], line[i + 1][1], q) : 0; add(line[i][0], a * (1 - b)); }
  // Then what else pulls: each takes its share from all the others.
  const pull = (n, k) => { if (k <= 0.001) return; for (const m of Object.keys(w)) w[m] *= 1 - k; add(n, k); };
  if (z < 0.85) {
    pull('belly', 0.75 * Math.exp(-(((z + 0.08) / 0.32) ** 2)) * (1 - step(0.86, 1.2, y)) * (1 - 0.7 * step(0.38, 0.55, ax) * (1 - step(0.8, 0.95, y))) * step(0.72, 0.84, y));
    const l = `${front > 0.5 ? 'F' : 'H'}${s}`, mid = front > 0.5 ? 0.52 : -0.6, near = 1 - step(0.2, 0.40, Math.abs(z - mid)), wide = 1 - step(0.24, 0.36, Math.abs(z - mid)), all = y < 0.58 ? 1 : Math.max((1 - step(0.58, 0.80, y)) * wide * step(0.0, 0.10, ax), (1 - step(0.84, 1.26, y)) * near * side); pull(`${l}0`, all);
    const knee = front > 0.5 ? 0.53 : 0.60; pull(`${l}1`, all * (1 - step(knee - 0.10, knee + 0.10, y))); pull(`${l}2`, 1 - step(0.10, 0.215, y));
  } else {
    if (y < lipLine(z) && z > 0.93 && z < MOUTH.front) pull('jaw', step(MOUTH.back - 0.13, MOUTH.back + 0.03, z) * (z > MOUTH.back ? 1 : step(1.53, 1.40, y)) * (1 - step(1.42, 1.5, y) * (z < MOUTH.back ? 1 : 0)));
    const near = (n, r, k) => { const c = BONES[B[n]].at, g = Math.exp(-(((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / (r * r))); pull(n, k * g); };
    near(`smile${s}`, 0.075, 0.85); near(`cheek${s}`, 0.05, 0.7); near(`brow${s}`, 0.045, 0.75);
    // The root of the trunk goes with its first links.
    const t = along(p); if (t > 0.02 && !(y < lipLine(z) && z < MOUTH.front)) { const k = step(0.02, 0.11, t) * (1 - step(0.02, 0.09, offTrunk(p, t))); pull('trunk0', k * 0.5 * step(0.035, 0.085, t)); pull('trunk1', k * step(0.085, 0.155, t)); }
  }
  void left; return w;
}
/** How far down the trunk a point lies (0 to .3 near its root), and how far off its skin. */
const along = (p) => { if (p[2] < 1.2 || p[1] > 1.75) return 0; let best = 9, s = 0; for (let i = 0; i <= 60; i += 1) { const q = onLine(i / 200), d = len(p[1] - q[1], p[2] - q[2]); if (d < best) { best = d; s = i / 200; } } return s; };
const offTrunk = (p, s) => { const q = onLine(s); return Math.max(0, len(p[0], p[1] - q[1], p[2] - q[2]) - thick(s)); };
const four0 = (l) => l[0][0];
const four = (w) => { const l = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((n, [, k]) => n + k, 0); return l.map(([n, k]) => [B[n], k / sum]); };

/* -------------------------------------------------------- what is written -- */

const all = { at: [], n: [], bones: [], look: [], more: [], ring: [], paint: [], list: [] };
/**
 * One corner. look: shade, pink, rings (how much the skin lies in folds across), dust; more: mouth, trunk (its own
 * rings), freckles, ear. ring: how far down the trunk, and round it. paint: where in the painted picture, and how much.
 */
function corner({ at, n, w, shade = 1, pink = 0, folds = 0, dust = 0, mouth = 0, trunk = 0, freckle = 0, ear = 0, ring = [0, 0], paint = [0, 0, 0] }) {
  all.at.push(...at); all.n.push(...n); all.bones.push(four(w)); all.look.push([shade, pink, folds, dust]); all.more.push([mouth, trunk, freckle, ear]); all.ring.push(ring); all.paint.push(paint); return all.at.length / 3 - 1;
}
/** How open a place is: 1 in the free, less in a fold, under the belly, between the legs. */
const open = (f, p, n) => { let k = 0, sum = 0; for (const [d, w] of [[0.02, 1], [0.05, 0.9], [0.11, 0.8], [0.22, 0.6], [0.4, 0.4]]) { k += w * clamp01(f(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d) / d); sum += w; } return clamp01(k / sum) ** 1.15; };
/** The painted picture: the face and the trunk from the front on its left part, an ear on its right part. */
const PAINT = { face: [-0.36, 0.30, 0.72, 1.92] };
const painted = (p, n) => [((p[0] - PAINT.face[0]) / PAINT.face[2]) * 0.5, (p[1] - PAINT.face[1]) / PAINT.face[3], step(0.12, 0.42, n[2]) * step(1.0, 1.1, p[2]) * (p[1] < lipLine(p[2]) + 0.01 && p[2] < MOUTH.front + 0.006 ? 0 : 1)];

async function main() {
  await MeshoptSimplifier.ready; const t0 = Date.now(), H = 0.0115;
  const whole = surface(body, [-0.90, -0.03, -1.12], [0.90, 2.42, 1.66], H); console.log(`skin ${whole.list.length / 3} triangles, ${Date.now() - t0} ms`);
  // Crumbs that the cut of the mouth leaves loose would hang in the air when he trumpets: only the one great skin stays.
  { const up = Int32Array.from({ length: whole.at.length / 3 }, (_, i) => i), f = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, L = whole.list, many = new Map(); for (let t = 0; t < L.length; t += 3) { up[f(L[t])] = f(L[t + 1]); up[f(L[t])] = f(L[t + 2]); } for (let t = 0; t < L.length; t += 3) { const r = f(L[t]); many.set(r, (many.get(r) ?? 0) + 1); } const most = [...many].sort((a, b) => b[1] - a[1]); console.log(`pieces ${most.map(([, n]) => n).join(' ')}`); const only = []; for (let t = 0; t < L.length; t += 3) if (f(L[t]) === most[0][0]) only.push(L[t], L[t + 1], L[t + 2]); whole.list = only; }
  // Nothing of the solid's own trunk below the first ring's overlap: there the tube goes on.
  const seam = 0.142, c = (i) => [whole.at[i * 3], whole.at[i * 3 + 1], whole.at[i * 3 + 2]], keep = [];
  /* the chin stays whole though it lies against the trunk */ const gone = (p) => p[2] > 1.3 && !(p[1] < lipLine(p[2]) + 0.012 && p[2] < MOUTH.front + 0.012) && p[1] < 1.62 && along(p) > seam + 0.012 && offTrunk(p, along(p)) < 0.012 && Math.abs(p[0]) < 0.2; const head = [], rest = [];
  for (let t = 0; t < whole.list.length; t += 3) { const tri = [whole.list[t], whole.list[t + 1], whole.list[t + 2]], p = tri.map(c); if (p.every(gone)) continue; const m = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3); (m[2] > 0.93 && m[1] > 1.18 ? head : rest).push(...tri); }
  void keep;
  const thin = (list, count, stretch) => { const g = pack(whole.at, list), n = new Float32Array(g.at.length); for (let i = 0; i < n.length; i += 3) n.set(slope(body, g.at[i], g.at[i + 1], g.at[i + 2]), i); const [l, e] = MeshoptSimplifier.simplifyWithAttributes(g.list, g.at, 3, n, 3, [stretch, stretch, stretch], null, count * 3, 0.05, ['LockBorder']); console.log(`  ${list.length / 3} to ${l.length / 3}, off by ${e.toFixed(4)}`); return { at: g.at, list: l }; };
  const parts = [thin(head, FAR ? 1300 : 5200, 0.35), thin(rest, FAR ? 1700 : 3600, 0.4)], shadow = [];
  for (const [i, g] of parts.entries()) {
    const to = new Map(), use = (k) => { if (!to.has(k)) { const p = [g.at[k * 3], g.at[k * 3 + 1], g.at[k * 3 + 2]], n = slope(body, ...p, 0.007), [x, y, z] = p, inMouth = z > MOUTH.back - 0.01 && z < MOUTH.front + 0.004 && y > 1.2 && y < 1.6 && Math.abs(y - lipLine(z)) < 0.022 && Math.abs(n[1]) > 0.55 ? 1 : 0, e = len(Math.abs(x) - EYE.at[0], y - EYE.at[1], z - EYE.at[2]), front = step(1.0, 1.25, z);
      to.set(k, corner({ at: p, n, w: movers(p), shade: open(body, p, n), pink: pinkness(along(p)) * (1 - step(0.02, 0.09, offTrunk(p, along(p)))) + 0.3 * front * step(1.5, 1.36, y) + 0.25 * (1 - step(0.060, 0.080, e)), folds: Math.max(1 - step(0.7, 1.0, y), step(0.6, 0.85, z) * (1 - step(1.0, 1.15, z)), step(0.05, 0.16, along(p))), dust: Math.max(1 - step(0.05, 0.6, y), 0.6 * step(0.5, 0.95, n[1]) * step(1.5, 1.8, y) * (1 - step(0.5, 0.9, z))), mouth: inMouth, trunk: step(0.05, 0.16, along(p)) * (1 - step(0.02, 0.08, offTrunk(p, along(p)))), freckle: 1, ring: [along(p), Math.atan2(x, 0.1 + z - onLine(along(p))[2]) / (Math.PI * 2) + 0.5], paint: painted(p, n) })); } return to.get(k); };
    
    for (let t = 0; t < g.list.length; t += 3) { const tri = [g.list[t], g.list[t + 1], g.list[t + 2]]; for (const k of tri) all.list.push(use(k)); }
    // A plain copy throws the shadow.
    const [low] = MeshoptSimplifier.simplifySloppy(g.list, g.at, 3, null, (FAR ? (i ? 500 : 260) : i ? 1300 : 600) * 3, 0.2); for (const k of low) shadow.push(use(k));
  }
  console.log(`corners ${all.at.length / 3}, ${Date.now() - t0} ms`);
  palate(); trunk(shadow); ears(shadow); tail(shadow); tusks(shadow); lids(); await write(shadow); console.log(`${Date.now() - t0} ms`);
}

const pinkness = (s) => 0.42 * step(0.04, 0.3, s) + 0.3 * step(0.45, 1, s);

function grid(rows, cols, fn, { flip = false, round = false } = {}) { const first = []; for (let r = 0; r <= rows; r += 1) for (let q = 0; q <= cols; q += 1) first.push(fn(r, q)); const list = []; for (let r = 0; r < rows; r += 1) for (let q = 0; q < cols; q += 1) { const a = first[r * (cols + 1) + q], b = first[r * (cols + 1) + q + 1], d = first[(r + 1) * (cols + 1) + q], e = first[(r + 1) * (cols + 1) + q + 1]; list.push(...(flip ? [a, d, b, b, d, e] : [a, b, d, b, e, d])); } void round; void flip; for (let i = 0; i < list.length; i += 3) { const v = (k) => all.at.slice(list[i + k] * 3, list[i + k] * 3 + 3), m = cross(sub(v(1), v(0)), sub(v(2), v(0))), n = all.n.slice(list[i] * 3, list[i] * 3 + 3); if (dot(m, n) < 0) [list[i + 1], list[i + 2]] = [list[i + 2], list[i + 1]]; } all.list.push(...list); return { first, list }; }

/** The trunk: rings of corners from inside the face to the finger at its tip. */
function trunk(shadow) {
  const rows = FAR ? 26 : 62, cols = FAR ? 9 : 18, FROM = 0.10, s = (r) => mix(FROM, 1, (r / rows) ** 0.96), P = [];
  const point = (sr, a) => { const p = onLine(sr), q = onLine(Math.min(1, sr + 0.004)), q0 = onLine(Math.max(0, sr - 0.004)), t = unit(sub(q, q0)), up = unit(cross([1, 0, 0], t)).map((v) => -v), T = thick(sr), c = Math.cos(a), sn = Math.sin(a);
    // Round in front, flatter behind with a soft ridge at each side; at the tip the front runs out into the finger.
    const back = clamp01(-c), r = T * (1 - 0.16 * back ** 1.5 * step(0.2, 0.4, sr) + 0.05 * Math.exp(-(((Math.abs(a) - 2.15) / 0.35) ** 2)) * step(0.25, 0.45, sr)) * (1 + 0.012 * Math.sin(sr * 240)), f = step(0.93, 1, sr) * Math.max(0, c) ** 2.4 * 0.046, out = [sn * r, up[1] * c * r + t[1] * f + p[1], up[2] * c * r + t[2] * f + p[2]];
    // Where the tube leaves the face it lies on the face's own skin.
    if (sr < 0.19) { const k = 1 - step(0.152, 0.19, sr); for (let i = 0; i < 3; i += 1) { const d = body(...out); if (Math.abs(d) > 0.06) break; const g = slope(body, ...out); for (let m = 0; m < 3; m += 1) out[m] -= g[m] * (d + 0.012 * (1 - step(0.10, 0.125, sr)) - 0.0006) * k; } } return out; };
  const N = (r, q) => { const a = (q / cols) * Math.PI * 2 - Math.PI, sr = s(r), e = 0.006, u = sub(point(sr, a + 0.03), point(sr, a - 0.03)), v = sub(point(Math.min(1, sr + e), a), point(Math.max(0, sr - e), a)); let n = unit(cross(v, u)); const p = point(sr, a), mid = onLine(sr); if (dot(n, sub(p, mid)) < 0) n = n.map((k) => -k); return sr < 0.142 ? slope(body, ...point(sr, a), 0.007) : n; };
  const w = (sr) => { const f = clamp01(sr) * LINKS - 0.5, i = Math.floor(f), k = f - i, o = {}; const put = (n, v) => { const m = n < 0 ? 'head' : `trunk${Math.min(LINKS - 1, n)}`; o[m] = (o[m] ?? 0) + v; }; put(i - 1, (1 - k) ** 2 / 2); put(i, 0.5 + k * (1 - k)); put(i + 1, k * k / 2); return o; };
  // Its first rings lie inside the face: nothing of them goes with the chin, or it would hang like a tooth when the mouth opens.
  const ofFace = (p) => { const m = { ...movers(p) }; if (m.jaw) { m.head = (m.head ?? 0) + m.jaw; delete m.jaw; } return m; };
  const { list } = grid(rows, cols, (r, q) => { const sr = s(r), a = (q / cols) * Math.PI * 2 - Math.PI, p = point(sr, a), n = N(r, q), c = Math.cos(a); P.push(p); const own = sr < 0.152 ? ofFace(p) : w(sr), o = { ...own }; if (sr >= 0.128 && sr < 0.19) { const k = step(0.128, 0.19, sr), m = ofFace(p), l = w(sr); for (const key of Object.keys(o)) delete o[key]; for (const [key, v] of Object.entries(m)) o[key] = (o[key] ?? 0) + v * (1 - k); for (const [key, v] of Object.entries(l)) o[key] = (o[key] ?? 0) + v * k; } if (sr > 0.955 && c > 0.3) { const k = step(0.955, 1, sr) * step(0.3, 0.8, c); for (const key of Object.keys(o)) o[key] *= 1 - k; o.finger = k; }
    return corner({ at: p, n, w: o, shade: sr < 0.24 ? mix(open(body, p, n), 1, step(0.155, 0.24, sr)) : 0.8 + 0.2 * step(-0.9, 0.2, c), pink: pinkness(sr), folds: 1, dust: 0.5 * step(0.75, 1, sr), trunk: step(0.05, 0.16, sr), freckle: 1, ring: [sr, q / cols], paint: painted(p, n) }); });
  // What of these rings would look out under his upper lip is left out.
  { all.list.length -= list.length; const under = (k) => { const n = (k - list[0]), r = Math.floor(n / (cols + 1)), a = ((n % (cols + 1)) / cols) * Math.PI * 2 - Math.PI; return s(r) < 0.152 && Math.cos(a) < -0.45 && Math.abs(P[n][0]) < 0.085 && P[n][1] < 1.45; }; for (let i = 0; i < list.length; i += 3) { const own = [list[i], list[i + 1], list[i + 2]]; if (!own.some(under)) all.list.push(...own); } }
  for (let r = 0; r < rows; r += 4) for (let q = 0; q < cols; q += 3) { const g = (a, b) => list[0] + Math.min(rows, a) * (cols + 1) + Math.min(cols, b), a = g(r, q), b = g(r, q + 3), d = g(r + 4, q), e = g(r + 4, q + 3); shadow.push(a, b, d, b, e, d); }
  // The end of it: a soft pink hollow with two nostrils.
  const end = onLine(1), t = unit(sub(onLine(1), onLine(0.98))), up = unit(cross([1, 0, 0], t)).map((v) => -v), T = thick(1); const cap = (r, q) => { const a = (q / cols) * Math.PI * 2 - Math.PI, k = 1 - r / 5, c = Math.cos(a), sn = Math.sin(a), f = Math.max(0, c) ** 2.4 * 0.046 * k ** 2, X = sn * T * k * 0.985, Y = c * T * k * 0.985, hole = Math.exp(-(((Math.abs(X) - 0.019) / 0.011) ** 2 + ((Y + 0.004) / 0.014) ** 2)), deep = -0.010 * (1 - k ** 3) - 0.03 * hole; const p = [X, end[1] + up[1] * Y + t[1] * (deep + f), end[2] + up[2] * Y + t[2] * (deep + f)]; return { p, hole }; };
  grid(5, cols, (r, q) => { const { p, hole } = cap(r, q), fin = Math.cos((q / cols) * Math.PI * 2 - Math.PI) > 0.5 && r < 2; return corner({ at: p, n: unit([-(p[0]) * 6 * (1 - r / 5), t[1], t[2]]), w: fin ? { finger: 1 - r / 2, trunk13: r / 2 + 0.001 } : { trunk13: 1 }, shade: r === 0 ? 0.9 : 0.72 * (1 - hole) + 0.06, pink: 1, trunk: 0, folds: 0, freckle: 0.4, ring: [1, q / cols] }); });
}

/** What one sees in the open mouth behind the root of the trunk: a soft dark-red roof, or the sky would look through. */
function palate() { const rows = FAR ? 5 : 9, cols = FAR ? 8 : 14, c = [0, 1.436, 1.262], q0 = [0.125, 0.052, 0.128]; grid(rows, cols, (r, q) => { const a = (r / rows) * Math.PI, b = (q / cols) * Math.PI * 2, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; return corner({ at: n.map((v, i) => c[i] + v * q0[i]), n: unit(n.map((v, i) => v / q0[i])), w: { head: 1 }, shade: 0.55, mouth: 1 }); }); }

/** The ears: small and pointed as an Indian elephant's are, the upper edge folded forward, the rim worn and torn. */
function ears(shadow) {
  // How far the rim lies out and down from the top of the hinge, from its top to its foot.
  const rim = [[0.0, 0.055], [0.1, 0.085], [0.225, 0.080], [0.330, 0.025], [0.395, -0.075], [0.412, -0.19], [0.375, -0.30], [0.31, -0.40], [0.235, -0.50], [0.165, -0.585], [0.105, -0.615], [0.05, -0.575], [0.0, -0.49]];
  const R = (v) => { const f = clamp01(v) * (rim.length - 1), i = Math.min(rim.length - 2, Math.floor(f)), k = f - i, p = (j) => { const q = rim[Math.max(0, Math.min(rim.length - 1, j))]; return [q[0] * 1.98, q[1] < 0 ? q[1] * 1.48 : q[1] * 1.15]; }, c = (m) => { const [a, b, d, e] = [p(i - 1)[m], p(i)[m], p(i + 1)[m], p(i + 2)[m]]; return 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k ** 3); }; return [c(0), c(1)]; };
  const rows = FAR ? 12 : 26, cols = FAR ? 5 : 10;
  for (const s of [1, -1]) for (const face of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', torn = (v) => 1 - 0.0 * Math.exp(-(((v - (s > 0 ? 0.52 : 0.47)) / 0.018) ** 2)) - 0.0 * Math.exp(-(((v - (s > 0 ? 0.66 : 0.71)) / 0.016) ** 2)) - 0.014 * (hash(Math.round(v * rows), s + 5, 3) - 0.3);
    const point = (v, u) => { const [o0, d0] = R(v), k = torn(v), hy = mix(EAR.top[1], EAR.foot[1], clamp01((v - 0.04) / 0.92)), hx = mix(EAR.top[0], EAR.foot[0], v) - 0.03, o = o0 * k * u, y = mix(hy, EAR.top[1] + d0, smooth(u) * 0.35 + u * 0.65), top = 1 - step(0.1, 0.42, v);
      // It lies in soft waves, bends back to its rim, and its upper edge folds over to the front.
      let f = 0.018 * Math.sin(v * 11 + 1.2) * u ** 1.5 + 0.02 * Math.sin(u * 3.0) - 0.05 * u * u * step(0.3, 0.8, v) + 0.01 * Math.sin(v * 23 + u * 4) * u * u, drop = 0; const over = top * step(0.62, 1, u); f += 0.07 * over; drop = 0.055 * over * over; const e = face * (0.0105 * Math.sqrt(Math.max(0, 1 - u ** 6)) + 0.012 * (1 - u) ** 2);
      return [s * (hx + EAR.out[0] * o + EAR.front[0] * (f + e)), y - drop + EAR.out[1] * o, EAR.top[2] + EAR.out[2] * o + EAR.front[2] * (f + e)]; };
    const norm = (v, u) => { const a = sub(point(Math.min(1, v + 0.01), u), point(Math.max(0, v - 0.01), u)), b = sub(point(v, Math.min(1, u + 0.02)), point(v, Math.max(0, u - 0.02))), m = unit(cross(a, b)), to = [s * EAR.front[0] * face, 0, EAR.front[2] * face]; return dot(m, to) < 0 ? m.map((q) => -q) : m; };
    const { list } = grid(rows, cols, (r, q) => { const v = r / rows, u = q / cols, p = point(v, u), o = u * 0.42, w = { head: 1 - step(0, 0.09, o) }, a = step(0.0, 0.09, o), b = step(0.10, 0.22, o), d = step(0.23, 0.36, o); w[`ear${n}0`] = a * (1 - b); w[`ear${n}1`] = b * (1 - d); w[`ear${n}2`] = d; const rimmed = Math.max(step(0.45, 1, u), step(0.6, 1, v) * 0.8);
      return corner({ at: p, n: norm(v, Math.min(0.97, u)), w, shade: 0.62 + 0.38 * step(0, 0.3, u) - (face < 0 ? 0.1 : 0), pink: rimmed, folds: 0, dust: 0.15, freckle: 1, ear: 1, ring: [u, v], paint: [0.5 + 0.5 * (0.06 + 0.88 * clamp01((o0(v, u)) / 0.70)), 1 - (0.05 + 0.9 * clamp01((EAR.top[1] + 0.091 - p[1]) / 0.96)), face > 0 ? 1 : 0] }); }, { flip: s * face < 0 });
    if (face > 0) for (let r = 0; r < rows; r += 2) for (let q = 0; q < cols - 1; q += 5) { const g = (a, b) => list0(list) + a * (cols + 1) + Math.min(cols, b); shadow.push(g(r, q), g(r, q + 6), g(r + 2, q), g(r, q + 6), g(r + 2, q + 6), g(r + 2, q)); }
    function o0(v, u) { return R(v)[0] * torn(v) * u; }
  }
}
const list0 = (list) => list.reduce((m, i) => Math.min(m, i), 1e9);

/** Two tusks, short and thick, worn at their ends: they come out of the sheath, forward and a little out and up. */
function tusks(shadow) {
  const rows = FAR ? 5 : 11, cols = FAR ? 6 : 10;
  for (const s of [1, -1]) {
    const P = [[0.192, 1.43, 1.36], [0.218, 1.30, 1.50], [0.246, 1.225, 1.68], [0.252, 1.235, 1.86]], at = (t) => { const a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3; return [0, 1, 2].map((i) => (a * P[0][i] + b * P[1][i] + c * P[2][i] + d * P[3][i]) * (i ? 1 : s)); };
    const { list } = grid(rows, cols, (r, q) => { const t = 1 - (1 - r / rows) ** 1.8, p = at(t), a = (q / cols) * Math.PI * 2, T = 0.047 * (1 - 0.42 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.80) / 0.2) ** 2.4)) + 0.0002, w = unit(sub(at(Math.min(1, t + 0.03)), at(Math.max(0, t - 0.03)))), x = unit(cross([0, 1, 0], w)), y = cross(w, x), n = x.map((v, i) => v * Math.cos(a) + y[i] * Math.sin(a)), k = step(0.82, 1, t) ** 1.6; all.tusk ??= new Set(); const c = corner({ at: p.map((v, i) => v + n[i] * T), n: unit(n.map((v, i) => v * (1 - 0.75 * k) + w[i] * k)), w: { head: 1 }, shade: mix(0.55, 1, step(0.08, 0.3, t)), ring: [t, q / cols] }); all.tusk.add(c); return c; });
    for (let r = 0; r + 2 <= rows; r += FAR ? 2 : 3) for (let q = 0; q < cols; q += FAR ? 3 : 5) { const g = (a, b) => list0(list) + Math.min(rows, a) * (cols + 1) + Math.min(cols, b), e = FAR ? 2 : 3, f = FAR ? 3 : 5; shadow.push(g(r, q), g(r, q + f), g(r + e, q), g(r, q + f), g(r + e, q + f), g(r + e, q)); }
  }
}

/** The tail: thin, with the tuft left to the hairs. */
function tail(shadow) {
  const rows = 15, cols = 8, at = (s) => { const f = s * (TAIL.length - 1), i = Math.min(TAIL.length - 2, Math.floor(f)), k = smooth(f - i) * 0.5 + (f - i) * 0.5; return [0, mix(TAIL[i][1], TAIL[i + 1][1], k), mix(TAIL[i][2], TAIL[i + 1][2], k)]; };
  const { list } = grid(rows, cols, (r, q) => { const s = r / rows, p = at(s), a = (q / cols) * Math.PI * 2, T = mix(0.055, 0.017, s ** 0.6), t = unit(sub(at(Math.min(1, s + 0.03)), at(Math.max(0, s - 0.03)))), up = cross([1, 0, 0], t), n = [Math.sin(a), up[1] * Math.cos(a), up[2] * Math.cos(a)], f = s * 5 - 0.5, i = Math.max(-1, Math.floor(f)), k = clamp01(f - i), w = {}; w[i < 0 ? 'hips' : `tail${Math.min(4, i)}`] = 1 - k; const m = `tail${Math.min(4, i + 1)}`; w[m] = (w[m] ?? 0) + k; return corner({ at: [n[0] * T, p[1] + n[1] * T, p[2] + n[2] * T], n, w, shade: 0.9, folds: 1, dust: 0.2, ring: [s, q / cols] }); });
  for (let r = 0; r < rows; r += 5) for (let q = 0; q < cols; q += 4) { const g = (a, b) => list0(list) + a * (cols + 1) + b; shadow.push(g(r, q), g(r, q + 4), g(r + 5, q), g(r, q + 4), g(r + 5, q + 4), g(r + 5, q)); }
}

/** The lids: two visors on each ball that turn on the line through its corners. As built they are open and lie hidden under the brow and the cheek; shut, their far part comes out over the edge of the socket, so that lid and brow are one skin. */
function lids() {
  for (const s of [1, -1]) for (const v of [1, -1]) {
    const c = [s * EYE.at[0], EYE.at[1], EYE.at[2]], ax = [s * EYE.right[0], EYE.right[1], EYE.right[2]], up = [s * EYE.up[0], EYE.up[1], EYE.up[2]], out = [s * EYE.out[0], EYE.out[1], EYE.out[2]], rows = 9, cols = FAR ? 6 : 14, from = v > 0 ? 0.60 : -0.54;
    all.lids ??= new Set(); const { first } = grid(rows, cols, (r, q) => { const a = ((q / cols) * 2 - 1) * 1.36, k = r / rows, th = from + v * (r === 0 ? -0.004 : (k ** 1.15) * 1.15), R = EYE.ball + (r === 0 ? 0.0006 : 0.0040 + 0.0014 * Math.exp(-(((r - 1.4) / 0.9) ** 2)) - 0.0010 * Math.exp(-(((r - 4) / 0.7) ** 2)) + (v > 0 ? 0.0120 * step(4.0, 8.2, r) : 0.0066 * step(1.4, 3.8, r)) * (0.30 + 0.70 * Math.sqrt(Math.max(0, Math.cos(a))))), l = Math.sin(a), m = Math.cos(a), d = [0, 1, 2].map((i) => ax[i] * l + (up[i] * Math.sin(th) + out[i] * Math.cos(th)) * m);
      return corner({ at: d.map((q0, i) => c[i] + q0 * R), n: r === 0 ? unit([0, 1, 2].map((i) => d[i] * 0.4 - (up[i] * Math.cos(th) - out[i] * Math.sin(th)) * v)) : unit(d), w: { [`lid${v > 0 ? 'U' : 'D'}${s > 0 ? 'L' : 'R'}`]: 1 }, shade: r < 2 ? 0.60 : mix(0.80, 0.70, step(4.0, 7.6, r)) - 0.07 * (r % 2), pink: r < 2 ? 0.7 : 0.35, folds: 1, dust: 0, freckle: 1, ring: [0, 0] }); }); for (const i of first) all.lids.add(i);
  }
}
/** The skin of the body along a line from `p` the way `d`: found from outside. */
const skinAt = (p, d) => { let a = 1.4; for (let i = 0; i < 90; i += 1) { const q = body(p[0] + d[0] * a, p[1] + d[1] * a, p[2] + d[2] * a); if (q < 0.0008) break; a -= q * 0.8; } return a; };
/** Where single hairs stand: on the crown close and long, along the back, on shoulders, flanks and cheeks thin and short. Each: root, way out, bones, how long. */
function fuzz() {
  const out = [], from = [0, 1.36, 0.0];
  for (let i = 0; out.length < (FAR ? 60 : 420) && i < 12000; i += 1) {
    const crown = i % 5 < 3, a = hash(i, 3, 1) * Math.PI * 2, u = hash(i, 5, 1), o = crown ? [0.13 * Math.cos(a), 1.80, 1.0] : [0, 1.36, mix(-0.62, 0.62, hash(i, 7, 2))], b = crown ? 1.05 * Math.sqrt(u) : 0, d = crown ? unit([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]) : unit([Math.sin((u - 0.5) * 3.7), Math.cos((u - 0.5) * 3.7), 0.0]), k = skinAt(o, d), p = o.map((v, j) => v + d[j] * k), n = slope(body, ...p, 0.012);
    if (len(Math.abs(p[0]) - EYE.at[0], p[1] - EYE.at[1], p[2] - EYE.at[2]) < 0.15 || p[1] < 0.8) continue; const top = crown ? step(0.95, 0.1, b) : step(0.2, 0.95, n[1]); out.push({ p, n, w: movers(p), long: crown ? mix(0.014, 0.034, top) * (0.6 + 0.7 * hash(i, 11, 4)) : mix(0.012, 0.026, top) * (0.6 + 0.7 * hash(i, 11, 4)) });
  }
  void from; return out;
}

/** Long legs carry a grown one: what is below the belly is drawn out. */
const LEG = 1.16, tall = (y) => (y < 0.9 ? y * LEG : y + 0.9 * (LEG - 1));
async function write(shadow) {
  const F = fuzz(), tailEnd = [TAIL.at(-1)[0], tall(TAIL.at(-1)[1]), TAIL.at(-1)[2]]; const high = (k) => (/^(trunk|finger)/.test(BONES[four0(all.bones[k])].name) || all.tusk.has(k)); for (let i = 0; i < all.at.length / 3; i += 1) all.at[i * 3 + 1] = high(i) ? all.at[i * 3 + 1] + 0.9 * (LEG - 1) : tall(all.at[i * 3 + 1]); for (const f of F) f.p[1] = tall(f.p[1]); for (const b of BONES) b.at = [b.at[0], /^(trunk|finger)/.test(b.name) ? b.at[1] + 0.9 * (LEG - 1) : tall(b.at[1]), b.at[2]]; EYE.at[1] = tall(EYE.at[1]);
  const n = all.at.length / 3, b8 = (k) => Math.round(255 * clamp01(k)), arrays = [], put = (name, list) => { arrays.push([name, list]); };
  // The bones' shares are smoothed over their neighbours, so that no edge shows when he moves.
  const at = new Int16Array(n * 4); for (let i = 0; i < n; i += 1) for (let c = 0; c < 3; c += 1) at[i * 4 + c] = Math.round((all.at[i * 3 + c] / 2.5) * 32767); put('position', at);
  const nor = new Int8Array(n * 4); for (let i = 0; i < n; i += 1) for (let c = 0; c < 3; c += 1) nor[i * 4 + c] = Math.round(all.n[i * 3 + c] * 127); put('normal', nor);
  const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); all.bones.forEach((l, i) => { let left = 255; l.forEach(([b, k], q) => { const v = q === l.length - 1 ? left : Math.min(left, Math.round(k * 255)); si[i * 4 + q] = b; sw[i * 4 + q] = v; left -= v; }); if (left > 0) sw[i * 4] += left; }); put('skinIndex', si); put('skinWeight', sw);
  put('look', Uint8Array.from(all.look.flat().map(b8))); put('more', Uint8Array.from(all.more.flat().map(b8)));
  const place = new Uint16Array(n * 4); for (let i = 0; i < n; i += 1) { const v = [all.ring[i][0], all.ring[i][1], all.paint[i][0], all.paint[i][1]]; for (let c = 0; c < 4; c += 1) place[i * 4 + c] = Math.round(65535 * clamp01(v[c])); } put('place', place); put('worn', Uint8Array.from(all.paint.flatMap(([, , k], i) => [b8(k), all.tusk?.has(i) ? 255 : 0, 0, 0])));
  const fa = new Int16Array(F.length * 4), fn = new Int8Array(F.length * 4), fi = new Uint8Array(F.length * 4), fw = new Uint8Array(F.length * 4);
  F.forEach((f, i) => { for (let c = 0; c < 3; c += 1) { fa[i * 4 + c] = Math.round((f.p[c] / 2.5) * 32767); fn[i * 4 + c] = Math.round(f.n[c] * 127); } fa[i * 4 + 3] = Math.round(f.long * 32767); let left = 255; const l = four(f.w); l.forEach(([b, k], q) => { const v = q === l.length - 1 ? left : Math.min(left, Math.round(k * 255)); fi[i * 4 + q] = b; fw[i * 4 + q] = v; left -= v; }); });
  put('hairAt', fa); put('hairN', fn); put('hairBone', fi); put('hairShare', fw);
  if (n > 65535) throw new Error('too many corners'); put('index', Uint16Array.from([...all.list, ...shadow]));
  const head = { corners: n, scale: 2.5, triangles: all.list.length / 3, shadow: shadow.length / 3, bones: BONES.map((b) => ({ ...b, at: b.at.map((v) => Math.round(v * 1e4) / 1e4) })), eye: { at: EYE.at, ball: EYE.ball, half: EYE.half, high: EYE.high, out: EYE.out, right: EYE.right, up: EYE.up }, tail: tailEnd, hairs: F.length, arrays: [] };
  let from = 0; for (const [name, a] of arrays) { head.arrays.push([name, a.constructor.name, from, a.length]); from += Math.ceil(a.byteLength / 4) * 4; }
  let text = JSON.stringify(head); while ((text.length + 4) % 4) text += ' '; const file = Buffer.alloc(4 + text.length + from); file.writeUInt32LE(text.length, 0); file.write(text, 4, 'latin1'); let o = 4 + text.length; for (const [, a] of arrays) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(file, o); o += Math.ceil(a.byteLength / 4) * 4; }
  await fs.writeFile(path.join(TEXTURES_DIR, FILE), file); console.log(`${FILE} ${(file.length / 1024).toFixed(0)} KB: ${n} corners, ${head.triangles} triangles, ${head.shadow} for the shadow, ${BONES.length} bones`);
}
await main();
