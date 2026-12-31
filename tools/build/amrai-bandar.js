#!/usr/bin/env node
/**
 * The body of Bandar Mama, sculpted from numbers (no model of anybody): a young macaque who stands upright.
 *
 *   node tools/build/amrai-bandar.js        writes app/assets/textures/amrai_bandar.bin
 *
 * He looks along +z and stands on y = 0, his arms held off to the sides. He is built as a rhesus child: a round belly, a
 * broad fluffy chest, hardly a neck, short legs, long arms, big hands and feet. (His head is sculpted by itself, higher
 * and smaller than it sits on him: `DROP` lowers it, amrai-mama.js draws it larger.) Every part is a soft solid
 * (distances to round shapes that melt into each other), turned into a skin of triangles and thinned out: head, trunk
 * with arms and legs, hands with five fingers, feet with a thumb of their own; the tail is a tube of rings. Every corner
 * knows which bones move it, how deep it lies, how long his fur is there, which way it is combed and what colour it has.
 * The front of his face is also written as a table (how far forward, and which way it looks), because lids and lips are
 * laid on it by app/src/builders/amrai-mukh.js. What the bones do is in amrai-mama.js.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

import { MeshoptSimplifier } from 'meshoptimizer';

import { TEXTURES_DIR } from '../lib/paths.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, step = (a, b, x) => smooth((x - a) / (b - a));
const hash = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = smooth(x - i), b = smooth(y - j), c = smooth(z - k), v = (p, q, r) => hash(i + p, j + q, k + r), f = (r) => mix(mix(v(0, 0, r), v(1, 0, r), a), mix(v(0, 1, r), v(1, 1, r), a), b); return mix(f(0), f(1), c); };
const len = Math.hypot, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = (a) => { const l = len(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* -------------------------------------------------------------- the solid -- */

/** Two solids melt into one over `k` metres; `cut` takes the second out of the first. */
const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, cut = (a, b, k) => -melt(-a, b, k);
const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; };
/** A limb between two points, thick `ra` at the one and `rb` at the other. */
const limb = (x, y, z, a, b, ra, rb) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp01((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz)); return Math.sqrt((px - vx * t) ** 2 + (py - vy * t) ** 2 + (pz - vz * t) ** 2) - (ra + (rb - ra) * t); };

/** His joints. The arm goes out and down (`ARM`), its palm to the ground, its thumb in front; the leg stands. */
const ARM = unit([0.75, -0.66, 0]), PALM = [-0.66, -0.75, 0].map((v) => v / len(0.66, 0.75)), UPPER = 0.222, J = { shoulder: [0.146, 0.792, -0.004] }; J.elbow = add3(J.shoulder, ARM, UPPER); J.wrist = add3(J.elbow, ARM, UPPER);
/** Hands and feet are sculpted in their own measure and put on larger: the foot round the place `OLD` of its ankle. */
const HAND_BIG = 1.24, FOOT_BIG = 1.26, OLD = [0.090, 0.062, -0.022], DROP = 0.112;
Object.assign(J, { hip: [0.084, 0.436, -0.012], knee: [0.116, 0.262, 0.020], ankle: [0.112, 0.062 * FOOT_BIG, -0.022] });
const handOn = (p) => p.map((v, i) => J.wrist[i] + (v - J.wrist[i]) * HAND_BIG), footOn = (p) => [J.ankle[0] + (p[0] - OLD[0]) * FOOT_BIG, p[1] * FOOT_BIG, J.ankle[2] + (p[2] - OLD[2]) * FOOT_BIG], headOn = (p) => [p[0], p[1] - DROP, p[2]];
/** His face: where eyes, nose and mouth are; the eye's half width and how high it opens. */
export const FACE = { eye: { x: 0.0500, y: 1.1330, w: 0.0315, up: 0.0220, low: 0.0185, turn: 0.24, ball: [0.0400, 0.0365, 0.0340] }, nose: { y: 1.0790, w: 0.0165 }, mouth: { y: 1.0265, w: 0.0510 }, cheek: { x: 0.0640, y: 1.0830 } };

function head(X, y, z) {
  const x = Math.abs(X), E = FACE.eye;
  // The skull: round and high, a little longer behind; full cheeks; the jaw under them.
  let d = egg(x, y, z, [0, 1.150, -0.022], [0.121, 0.114, 0.132]);
  d = melt(d, egg(x, y, z, [0.056, 1.083, 0.040], [0.060, 0.066, 0.066]), 0.045);
  d = melt(d, egg(x, y, z, [0, 1.042, 0.040], [0.066, 0.056, 0.078]), 0.05);
  // The brow: one soft beam over both eyes, thinner in the middle.
  d = melt(d, limb(x, y, z, [0.0, 1.172, 0.090], [0.070, 1.170, 0.070], 0.020, 0.018), 0.030);
  // Between the eyes the nose begins; it runs down into the muzzle.
  d = melt(d, limb(x, y, z, [0, 1.150, 0.092], [0, 1.092, 0.138], 0.017, 0.018), 0.030);
  // The muzzle: broad, soft, rounded in front; the upper lip is full.
  d = melt(d, egg(x, y, z, [0, 1.045, 0.106], [0.0620, 0.0470, 0.0650]), 0.036);
  d = melt(d, egg(x, y, z, [0.026, 1.043, 0.138], [0.0340, 0.0280, 0.0300]), 0.026);
  // The lower lip and the small round chin.
  d = melt(d, egg(x, y, z, [0, 1.008, 0.108], [0.0420, 0.0220, 0.0410]), 0.026);
  // The nose itself: small, with a soft tip and two wings, and two openings like drops that look down and out.
  d = melt(d, egg(x, y, z, [0, 1.0795, 0.158], [0.0135, 0.0105, 0.0135]), 0.018);
  d = melt(d, egg(x, y, z, [0.0125, 1.0755, 0.1535], [0.0088, 0.0078, 0.0100]), 0.010);
  { const u = (x - 0.0098) * 0.86 + (y - 1.0695) * 0.5, v = -(x - 0.0098) * 0.5 + (y - 1.0695) * 0.86; d = cut(d, len(u / 1.9, v / 0.95, (z - 0.1665) / 2.2) - 0.0026, 0.0045); }
  // Hollows for the eyes, and a soft swelling round them that will be the lids.
  d = cut(d, egg(x, y, z, [E.x, E.y - 0.001, 0.142], [0.040, 0.031, 0.034]), 0.030);
  d = melt(d, egg(x, y, z, [E.x + 0.001, E.y - 0.002, 0.066], [0.036, 0.031, 0.034]), 0.016);
  // The cheek that comes up in a smile.
  d = melt(d, egg(x, y, z, [FACE.cheek.x - 0.004, FACE.cheek.y, 0.077], [0.028, 0.020, 0.024]), 0.026);
  // The line between nose and lip, and the crease from the nose down beside the mouth.
  d += 0.0010 * Math.exp(-((x / 0.0032) ** 2)) * step(1.030, 1.045, y) * (1 - step(1.062, 1.070, y)) * step(0.12, 0.15, z);
  // Neck.
  d = melt(d, limb(x, y, z, [0, 0.900, -0.020], [0, 1.05, -0.034], 0.050, 0.060), 0.05);
  // The ears: thin round bowls, turned out and forward.
  { const e = [x - 0.1290, y - 1.1320, z + 0.012], o = unit([0.72, 0.05, 0.69]), r = unit(cross([0, 1, 0], o)), u = cross(o, r), a = dot(e, r), b = dot(e, u), c = dot(e, o); let s = egg(a, b, c, [-0.012, 0.004, 0.0], [0.0400, 0.0460, 0.0110]); s = cut(s, egg(a, b, c, [-0.0135, 0.004, 0.0150], [0.0305, 0.0360, 0.0150]), 0.006); s = melt(s, limb(a, b, c, [-0.030, -0.016, 0.002], [-0.012, 0.018, 0.001], 0.0035, 0.0030), 0.007); d = melt(d, s, 0.010); }
  return d;
}
/** The body alone, without arms and legs. */
function body(x, y, z) {
  // A round belly that hangs a little forward, a deep chest, soft shoulders and a back that is bent; the neck is as broad as the head's foot and drowns in fur.
  let d = egg(x, y, z, [0, 0.478, -0.024], [0.122, 0.092, 0.100]);
  d = melt(d, egg(x, y, z, [0, 0.578, 0.022], [0.150, 0.132, 0.138]), 0.06);
  d = melt(d, egg(x, y, z, [0, 0.738, -0.006], [0.146, 0.124, 0.112]), 0.08);
  d = melt(d, egg(x, y, z, [0, 0.790, -0.052], [0.104, 0.088, 0.070]), 0.05);
  d = melt(d, egg(x, y, z, [0.112, 0.798, -0.008], [0.066, 0.056, 0.058]), 0.05);
  d = melt(d, limb(x, y, z, [0, 0.820, -0.022], [0, 0.955, -0.030], 0.092, 0.074), 0.05);
  d = melt(d, egg(x, y, z, [0.054, 0.450, -0.066], [0.066, 0.066, 0.058]), 0.04);
  return d;
}
/** Arms: long, with a soft shoulder and a strong forearm. */
function armOf(x, y, z) {
  let a = limb(x, y, z, J.shoulder, J.elbow, 0.0460, 0.0340); a = melt(a, egg(x, y, z, add3(J.shoulder, ARM, 0.080), [0.046, 0.046, 0.043]), 0.05); a = melt(a, limb(x, y, z, J.elbow, J.wrist, 0.0400, 0.0262), 0.02); a = melt(a, egg(x, y, z, add3(J.elbow, ARM, 0.065), [0.045, 0.045, 0.0400]), 0.04); return a;
}
/** How much a point belongs to the arm: whichever is nearer, arm or body. So an armpit stays whole when the arm goes up. */
const ofArm = (a, y, z) => (a < 0.05 ? 0 : step(-0.018, 0.020, body(a, y, z) - armOf(a, y, z)) * step(-0.030, 0.045, dot(sub([a, y, z], J.shoulder), ARM)));
function trunk(X, y, z) {
  const x = Math.abs(X); let d = melt(body(x, y, z), armOf(x, y, z), 0.045);
  // Legs: strong thighs, thin shins with a calf.
  let l = limb(x, y, z, J.hip, J.knee, 0.0800, 0.0520); l = melt(l, limb(x, y, z, J.knee, J.ankle, 0.0490, 0.0290), 0.025); l = melt(l, egg(x, y, z, [0.116, 0.196, -0.010], [0.0440, 0.0620, 0.0470]), 0.03); d = melt(d, l, 0.035);
  return d;
}
/** A hand: `f` along it, `n` out of its palm, `t` to the thumb. Four long fingers, a short thumb set low; a little bent, as a hand is that does nothing. */
const FINGERS = [[0.0215, 0.052, 0.94, 0.16], [0.0072, 0.058, 1.06, 0.05], [-0.0072, 0.056, 1.0, -0.05], [-0.0205, 0.048, 0.82, -0.17]], BEND = [0.10, 0.22, 0.20];
const HAND = (() => { const T = [0, 0, 1], at = (f, n, t) => [0, 1, 2].map((i) => J.wrist[i] + ARM[i] * f + PALM[i] * n + T[i] * t), lines = FINGERS.map(([t, f, long, fan]) => { const p = [at(f + 0.014, 0.002, t)]; let a = 0, F = f + 0.014, N = 0.002, S = t; for (let i = 0; i < 3; i += 1) { a += BEND[i]; const l = [0.0330, 0.0245, 0.0200][i] * long; F += l * Math.cos(a) * Math.cos(fan); N += l * Math.sin(a); S += l * Math.cos(a) * Math.sin(fan); p.push(at(F, N, S)); } return p; }), thumb = [at(0.016, 0.004, 0.020), at(0.034, 0.0105, 0.0365), at(0.0530, 0.0145, 0.0475), at(0.0690, 0.0165, 0.0525)]; return { lines, thumb, at }; })();
function hand(x, y, z) {
  const e = sub([x, y, z], J.wrist), f = dot(e, ARM), n = dot(e, PALM), t = z - J.wrist[2]; let d = limb(f, n, t, [-0.050, 0, 0], [0.004, 0, 0], 0.0225, 0.0190);
  d = melt(d, egg(f, n, t, [0.038, 0.000, 0.000], [0.0400, 0.0135, 0.0305]), 0.016); d = melt(d, limb(f, n, t, [0.056, 0.0005, 0.019], [0.053, 0.0005, -0.018], 0.0100, 0.0092), 0.012);
  // Pads of the palm.
  d = melt(d, egg(f, n, t, [0.0560, 0.0085, 0.0], [0.0120, 0.0065, 0.0230]), 0.008); d = melt(d, egg(f, n, t, [0.022, 0.0080, -0.014], [0.0180, 0.0070, 0.0100]), 0.008); d = melt(d, egg(f, n, t, [0.024, 0.0090, 0.0170], [0.0190, 0.0085, 0.0110]), 0.008);
  const p = [x, y, z]; HAND.lines.forEach((l, i) => { let q = limb(...p, l[0], l[1], 0.0086, 0.0077); q = melt(q, limb(...p, l[1], l[2], 0.0079, 0.0070), 0.004); q = melt(q, limb(...p, l[2], l[3], 0.0070, 0.0058), 0.004); q = melt(q, egg(...p, add3(l[1], PALM, -0.0016), [0.0086, 0.0086, 0.0086]), 0.005); d = melt(d, q, 0.0085); void i; });
  { const l = HAND.thumb; let q = limb(...p, l[0], l[1], 0.0120, 0.0098); q = melt(q, limb(...p, l[1], l[2], 0.0094, 0.0080), 0.005); q = melt(q, limb(...p, l[2], l[3], 0.0080, 0.0066), 0.004); d = melt(d, q, 0.013); } return d;
}
/** A foot: a narrow heel, a long sole, four long toes, and the great toe that stands off like a thumb. */
const TOES = [[0.0140, 0.108, 1.0, 0.10], [0.0010, 0.113, 1.08, 0.02], [-0.0115, 0.109, 1.0, -0.07], [-0.0235, 0.098, 0.84, -0.17]];
const FOOT = (() => { const at = (f, h, t) => [OLD[0] - t, h, OLD[2] + f], lines = TOES.map(([t, f, long, fan]) => [at(f, 0.0130, t), at(f + 0.027 * long * Math.cos(fan), 0.0125, t + 0.027 * long * Math.sin(fan)), at(f + 0.049 * long * Math.cos(fan), 0.0090, t + 0.049 * long * Math.sin(fan))]), thumb = [at(0.046, 0.0145, 0.0200), at(0.072, 0.0135, 0.0390), at(0.094, 0.0105, 0.0480)]; return { lines, thumb, at }; })();
function foot(x, y, z) {
  const f = z - OLD[2], t = OLD[0] - x, p = [x, y, z]; let d = limb(x, y, z, add3(OLD, [-0.004, 0.075, 0.012]), OLD, 0.0260, 0.0225); d = melt(d, egg(t, y, f, [0, 0.0230, -0.0120], [0.0200, 0.0230, 0.0260]), 0.02); d = melt(d, limb(t, y, f, [0, 0.0300, 0.012], [-0.002, 0.0180, 0.088], 0.0220, 0.0150), 0.02); d = melt(d, egg(t, y, f, [-0.004, 0.0150, 0.0900], [0.0300, 0.0130, 0.0270]), 0.014);
  for (const l of FOOT.lines) { let q = limb(...p, l[0], l[1], 0.0092, 0.0082); q = melt(q, limb(...p, l[1], l[2], 0.0082, 0.0066), 0.004); d = melt(d, q, 0.007); } { const l = FOOT.thumb; let q = limb(...p, l[0], l[1], 0.0125, 0.0105); q = melt(q, limb(...p, l[1], l[2], 0.0102, 0.0082), 0.005); d = melt(d, q, 0.012); } return cut(d, y - 0.0015, 0.004);
}
const slope = (f, x, y, z, e = 0.002) => unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);

/* ---------------------------------------------------------------- the skin -- */

/** The surface of a solid as triangles: one corner in every small cube that the surface goes through. */
function surface(f, low, high, h) {
  const n = low.map((l, i) => Math.ceil((high[i] - l) / h) + 1), [nx, ny, nz] = n, big = 5, v = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k += big) for (let j = 0; j < ny; j += big) for (let i = 0; i < nx; i += big) {
    const c = f(low[0] + (i + big / 2) * h, low[1] + (j + big / 2) * h, low[2] + (k + big / 2) * h), far = Math.abs(c) > big * h * 1.5;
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
  for (let i = 0; i < at.length; i += 3) for (let r = 0; r < 3; r += 1) { const p = [at[i], at[i + 1], at[i + 2]], g = slope(f, ...p, 0.0015), d = f(...p); if (Math.abs(d) < h) for (let c = 0; c < 3; c += 1) at[i + c] -= g[c] * d * 0.9; }
  return { at: Float32Array.from(at), list: Uint32Array.from(list) };
}
/** Only the corners that are used. */
function pack(at, list) { const to = new Map(), out = [], l = list.map((i) => { if (!to.has(i)) { to.set(i, out.length / 3); out.push(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]); } return to.get(i); }); return { at: Float32Array.from(out), list: Uint32Array.from(l) }; }

/* ------------------------------------------------------------- the bones -- */

const BONES = [], bone = (name, on, at) => { BONES.push({ name, on: on === null ? -1 : BONES.findIndex((b) => b.name === on), at }); };
bone('hips', null, [0, 0.470, -0.012]); bone('spine', 'hips', [0, 0.578, -0.012]); bone('chest', 'spine', [0, 0.700, -0.018]); bone('neck', 'chest', [0, 0.838, -0.022]); bone('head', 'neck', [0, 0.995 - DROP, -0.016]);
const flip = (p, s) => [p[0] * s, p[1], p[2]];
for (const s of [1, -1]) {
  const n = s > 0 ? 'L' : 'R'; bone(`arm${n}`, 'chest', flip(J.shoulder, s)); bone(`fore${n}`, `arm${n}`, flip(J.elbow, s)); bone(`hand${n}`, `fore${n}`, flip(J.wrist, s));
  HAND.lines.forEach((l, i) => l.slice(0, 3).forEach((p, k) => bone(`f${i}${k}${n}`, k ? `f${i}${k - 1}${n}` : `hand${n}`, flip(handOn(p), s)))); HAND.thumb.slice(0, 3).forEach((p, k) => bone(`t${k}${n}`, k ? `t${k - 1}${n}` : `hand${n}`, flip(handOn(p), s)));
  bone(`thigh${n}`, 'hips', flip(J.hip, s)); bone(`shin${n}`, `thigh${n}`, flip(J.knee, s)); bone(`foot${n}`, `shin${n}`, flip(J.ankle, s)); bone(`toes${n}`, `foot${n}`, flip(footOn(FOOT.at(0.106, 0.012, -0.004)), s)); bone(`toe${n}`, `foot${n}`, flip(footOn(FOOT.thumb[0]), s)); bone(`ear${n}`, 'head', flip(headOn([0.112, 1.132, -0.018]), s));
}
const LINKS = 14, TAIL = { from: [0, 0.505, -0.104], long: 0.98 }; for (let i = 0; i < LINKS; i += 1) bone(`tail${i}`, i ? `tail${i - 1}` : 'hips', [0, TAIL.from[1], TAIL.from[2] - (TAIL.long * i) / LINKS]);
const B = Object.fromEntries(BONES.map((b, i) => [b.name, i]));
const four = (w) => { const l = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((n, [, k]) => n + k, 0); return l.map(([n, k]) => [B[n], k / sum]); };
/** Shares along a line of joints: `line` of [name, where it takes over, over how much]. */
const along = (line, q) => { const w = {}; line.forEach(([n, a, s], i) => { const from = i ? step(a - s, a + s, q) : 1, next = line[i + 1], to = next ? step(next[1] - next[2], next[1] + next[2], q) : 0; const k = from * (1 - to); if (k > 0.001) w[n] = (w[n] ?? 0) + k; }); return w; };
const pull = (w, n, k) => { if (k <= 0.001) return w; for (const m of Object.keys(w)) w[m] *= 1 - k; w[n] = (w[n] ?? 0) + k; return w; };
const UP = [['hips', 0, 0.01], ['spine', 0.548, 0.05], ['chest', 0.660, 0.06], ['neck', 0.838, 0.030], ['head', 0.880, 0.030]];
function moveTrunk([x, y, z]) {
  const s = x >= 0 ? 'L' : 'R', a = Math.abs(x), w = along(UP, y), e = sub([a, y, z], J.shoulder), q = dot(e, ARM), off = len(...sub(e, ARM.map((v) => v * q)));
  const arm = ofArm(a, y, z); void off; if (arm > 0.001 && a > 0.07) { const m = along([[`arm${s}`, 0, 0.01], [`fore${s}`, UPPER, 0.042], [`hand${s}`, UPPER * 2, 0.022]], q); for (const k of Object.keys(w)) w[k] *= 1 - arm; for (const [n, k] of Object.entries(m)) w[n] = (w[n] ?? 0) + k * arm; }
  const leg = (1 - step(0.366, 0.476, y - 0.25 * Math.max(0, a - 0.07))) * step(-0.004, 0.022, a) * (1 - arm); if (leg > 0.001) { const m = along([[`thigh${s}`, 0, 0.01], [`shin${s}`, -0.262, 0.046], [`foot${s}`, -0.082, 0.024]], -y); for (const k of Object.keys(w)) w[k] *= 1 - leg; for (const [n, k] of Object.entries(m)) w[n] = (w[n] ?? 0) + k * leg; } return w;
}
const moveHead = ([x, y, z]) => { const w = along(UP, y - DROP), s = x >= 0 ? 'L' : 'R', face = step(0.0, 0.05, z) * step(0.93, 0.975, y); pull(w, 'head', face); return pull(w, `ear${s}`, step(0.118, 0.140, Math.abs(x) + 0.3 * Math.max(0, z)) * step(1.07, 1.09, y) * (1 - step(1.18, 1.20, y))); };
/** The nearest piece of finger, and how far along it. */
const nearest = (p, l) => { let best = 9, k = 0; for (let i = 0; i < l.length - 1; i += 1) { const v = sub(l[i + 1], l[i]), e = sub(p, l[i]), t = clamp01(dot(e, v) / dot(v, v)), d = len(...sub(e, v.map((c) => c * t))); if (d < best) { best = d; k = i + t; } } return [best, k]; };
function moveHand(p) {
  const e = sub(p, J.wrist), f = dot(e, ARM), w = along([['foreL', 0, 0.01], ['handL', 0.0, 0.020]], f), all = HAND.lines.map((l) => nearest(p, l)), th = nearest(p, HAND.thumb); let i = 0; all.forEach((a, k) => { if (a[0] < all[i][0]) i = k; });
  if (th[0] < all[i][0] && f > 0.002) { const [d, k] = th; pull(w, 't0L', step(0.05, 0.75, k) * (1 - step(0.012, 0.022, d))); pull(w, 't1L', step(0.80, 1.22, k)); pull(w, 't2L', step(1.80, 2.2, k)); } else if (f > 0.045) { const k = all[i][1]; pull(w, `f${i}0L`, step(-0.02, 0.30, k + (k > 0 ? 0 : (f - 0.066) * 20))); pull(w, `f${i}1L`, step(0.80, 1.20, k)); pull(w, `f${i}2L`, step(1.78, 2.22, k)); } return w;
}
function moveFoot(p) { const f = p[2] - OLD[2], t = OLD[0] - p[0], w = along([['shinL', 0, 0.01], ['footL', -0.066, 0.022]], -p[1]), th = nearest(p, FOOT.thumb), l = Math.min(...FOOT.lines.map((q) => nearest(p, q)[0])); if (th[0] < l && t > 0.012) pull(w, 'toeL', step(0.1, 0.7, th[1])); else pull(w, 'toesL', step(0.098, 0.118, f)); return w; }

/* -------------------------------------------------------- what is written -- */

/**
 * Corners. look: how open the place is, how bare (1: skin that is seen), how rosy, how pale his fur is there;
 * fur: which way it is combed (x, y, z) and how long it is (1 is 26 mm); zone: 0 head, 1 body and arms, 2 legs, 3 hands, 4 feet, 5 tail.
 */
const all = { at: [], n: [], bones: [], look: [], fur: [], zone: [] };
const corner = ({ at, n, w, look, comb, long, zone }) => { all.at.push(...at); all.n.push(...n); all.bones.push(four(w)); all.look.push(look); all.fur.push([...comb, long]); all.zone.push(zone); return all.at.length / 3 - 1; };
const open = (f, p, n, far = 1) => { let k = 0, sum = 0; for (const [d, w] of [[0.004, 0.7], [0.010, 1], [0.022, 0.9], [0.045, 0.7], [0.09, 0.4]]) { k += w * clamp01(f(p[0] + n[0] * d * far, p[1] + n[1] * d * far, p[2] + n[2] * d * far) / (d * far)); sum += w; } return clamp01(k / sum) ** 1.1; };
/** How bare the face is: 1 inside a line like a heart round eyes, cheeks and muzzle, with a point of fur in the middle of the forehead; the ears are bare too. (The skin and the fur draw the line itself, sharper than corners can: BARE in amrai-mama.js.) */
function bare([x, y, z]) {
  const a = Math.abs(x), wob = 0.006 * (noise(x * 60, y * 60, 3) - 0.5); const top = 1.1835 - 0.027 * Math.exp(-((a / 0.0145) ** 2)) + 0.004 * Math.exp(-(((a - 0.045) / 0.03) ** 2)), side = mix(0.066, 0.0935, smooth((y - 0.985) / 0.10)) - 0.018 * step(1.150, 1.20, y);
  const f = Math.min(1 - step(-0.008, 0.016, y - top + wob), 1 - step(-0.010, 0.018, a - side + wob), step(0.966, 0.992, y + wob), step(0.012, 0.050, z)); const ear = step(0.123, 0.133, a + 0.25 * Math.max(0, z)) * step(1.075, 1.09, y) * (1 - step(1.182, 1.20, y)) * step(-0.030, -0.016, z + 0.4 * (a - 0.14)); return Math.max(f, 0.94 * ear);
}
const tangent = (v, n) => { const k = dot(v, n), t = add3(v, n, -k), l = len(...t); return l < 0.05 ? [0, 0, 0] : t.map((c) => c / Math.max(l, 0.35)); };
/** On the head the fur runs from the brow back over the crown, and from the cheeks down and out like a small beard. */
function combHead(p, n) { const [x, y, z] = p, a = Math.abs(x), s = Math.sign(x) || 1, low = 1 - step(1.04, 1.16, y), back = [s * 0.15 * step(0.0, 0.06, a), 0.45 * step(0.0, 0.1, z) - 0.55 * step(0.0, -0.1, z), -1], cheek = [s * 0.75, -0.75, -0.35]; return tangent([0, 1, 2].map((i) => mix(back[i], cheek[i], low)), n); }
const longHead = (p) => { const [x, y, z] = p, b = step(0.45, 1, bare(p)), a = Math.abs(x), crown = Math.exp(-((x / 0.05) ** 2)) * step(1.17, 1.24, y), cheek = step(0.055, 0.085, a) * (1 - step(1.08, 1.15, y)); return (1 - b) * mix(0.20, 1, clamp01(Math.min(step(0.105, 0.05, z), 1))) * (0.36 + 0.42 * cheek + 0.16 * crown) * (1 - 0.75 * step(0.118, 0.135, a + 0.2 * Math.max(0, z)) * step(1.075, 1.09, y)); };
function combTrunk(p, n) { const s = Math.sign(p[0]) || 1, a = Math.abs(p[0]), e = sub([a, p[1], p[2]], J.shoulder), arm = ofArm(a, p[1], p[2]); void e; return tangent([mix(0.12 * s, s * ARM[0], arm), mix(-1, ARM[1], arm), 0], n); }

async function main() {
  await MeshoptSimplifier.ready; const t0 = Date.now(), order = [], shadow = [], furs = {};
  const put = (name, f, box, h, count, stretch, make, { mirror = false, low = 0, coarse = 0, both = false, bends = [], bend = 0.6, on = (p) => p } = {}) => {
    const s = surface(f, ...box, h), g = pack(s.at, s.list), n = new Float32Array(g.at.length); for (let i = 0; i < n.length; i += 3) n.set(slope(f, g.at[i], g.at[i + 1], g.at[i + 2]), i); void both;
    // Where he bends there must be corners, though he is made with straight arms: how much a point goes with each joint counts as its shape.
    const K = 3 + bends.length, more = new Float32Array(g.at.length / 3 * K); for (let i = 0; i < g.at.length / 3; i += 1) { more.set(n.subarray(i * 3, i * 3 + 3), i * K); if (bends.length) { const w = make([g.at[i * 3], g.at[i * 3 + 1], g.at[i * 3 + 2]], [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]).w; bends.forEach((b, j) => { more[i * K + 3 + j] = w[b] ?? 0; }); } } const heed = [stretch, stretch, stretch, ...bends.map(() => bend)];
    const [l, e] = MeshoptSimplifier.simplifyWithAttributes(g.list, g.at, 3, more, K, heed, null, count * 3, 0.05, []); console.log(`${name}: ${g.list.length / 3} to ${l.length / 3}, off by ${e.toFixed(4)}`); const list = [], fur = [], sides = mirror ? [1, -1] : [1];
    for (const m of sides) { const to = new Map(), use = (k) => { if (!to.has(k)) { const p = [g.at[k * 3], g.at[k * 3 + 1], g.at[k * 3 + 2]], q = slope(f, ...p, 0.0022), c = make(p, q); if (m < 0) { c.w = Object.fromEntries(Object.entries(c.w).map(([b, v]) => [b.replace(/L$/, 'R'), v])); c.comb = [-c.comb[0], c.comb[1], c.comb[2]]; } { const [px, py, pz] = on(p); p[0] = px; p[1] = py; p[2] = pz; } to.set(k, corner({ at: [p[0] * m, p[1], p[2]], n: [q[0] * m, q[1], q[2]], ...c })); } return to.get(k); };
      for (let t = 0; t < l.length; t += 3) { const tri = m > 0 ? [l[t], l[t + 1], l[t + 2]] : [l[t], l[t + 2], l[t + 1]], own = tri.map(use); list.push(...own); if (!coarse && Math.max(...own.map((k) => all.fur[k][3])) > 0.10) fur.push(...own); }
      if (coarse) { const [r] = MeshoptSimplifier.simplifyWithAttributes(l, g.at, 3, more, K, heed.map((v, i) => (i < 3 ? v * 0.5 : v)), null, coarse * 3, 0.08, []); for (let t = 0; t < r.length; t += 3) { const own = (m > 0 ? [r[t], r[t + 1], r[t + 2]] : [r[t], r[t + 2], r[t + 1]]).map(use); if (Math.max(...own.map((k) => all.fur[k][3])) > 0.10) fur.push(...own); } }
      if (low) { const [r] = MeshoptSimplifier.simplifySloppy(g.list, g.at, 3, null, low * 3, 0.3); for (let t = 0; t < r.length; t += 3) shadow.push(...(m > 0 ? [r[t], r[t + 1], r[t + 2]] : [r[t], r[t + 2], r[t + 1]]).map(use)); } }
    order.push([name, list]); furs[name] = fur;
  };
  const pale = (p, n) => clamp01(0.95 * step(-0.05, 0.75, n[2]) * step(0.38, 0.48, p[1]) * (1 - step(0.80, 0.89, p[1])) * (1 - step(0.115, 0.165, Math.abs(p[0]))));
  put('trunk', trunk, [[-0.56, 0.045, -0.20], [0.56, 1.0, 0.20]], 0.0070, 1800, 0.030, (p, n) => {
    const a = Math.abs(p[0]), e = sub([a, p[1], p[2]], J.shoulder), q = dot(e, ARM), arm = ofArm(a, p[1], p[2]), low = p[1] < 0.40 && a < 0.24 && arm < 0.5, wrist = step(0.36, 0.45, q) * arm, shin = 1 - step(0.08, 0.24, p[1]), mane = step(0.66, 0.80, p[1]) * (1 - step(0.10, 0.24, q) * arm), fore = arm * step(0.20, 0.28, q) * (1 - step(0.36, 0.43, q));
    // Fluffy at neck, chest and shoulders, long along the forearms, short and soft on the belly and down the shins.
    return { w: moveTrunk(p), look: [low ? open(trunk, p, n) : 0.45 + 0.55 * open(trunk, p, n), 0, 0.2, Math.max(pale(p, n), 0.12 * wrist)], comb: combTrunk(p, n), long: Math.min(1, (0.60 + 0.34 * mane + 0.20 * fore) * (1 - 0.50 * wrist) * (1 - 0.42 * shin) * (1 - 0.34 * pale(p, n) * (1 - 0.6 * mane))), zone: low ? 2 : 1 };
  }, { low: 420, coarse: 1000, bends: ['foreL', 'foreR', 'shinL', 'shinR'] });
  put('feet', foot, [[0.02, -0.004, -0.09], [0.16, 0.13, 0.17]], 0.0030, 520, 0.012, (p, n) => ({ w: moveFoot(p), look: [open(foot, p, n, 0.6), 1, 0.35 + 0.45 * step(-0.2, -0.7, n[1]), 0], comb: [0, -0.4, 0.9], long: 0, zone: 4 }), { mirror: true, low: 70, coarse: 120, on: footOn });
  put('hands', hand, [[J.wrist[0] - 0.075, J.wrist[1] - 0.15, -0.05], [J.wrist[0] + 0.15, J.wrist[1] + 0.065, 0.075]], 0.0024, 880, 0.010, (p, n) => { const e = sub(p, J.wrist), f = dot(e, ARM), back = step(0.1, -0.5, dot(n, PALM)); return { w: moveHand(p), look: [open(hand, p, n, 0.5), step(-0.014, 0.034, f + 0.010 * step(-0.2, 0.6, dot(n, PALM))), 0.30 + 0.55 * step(-0.1, 0.6, dot(n, PALM)), 0], comb: ARM, long: 0.40 * (1 - step(-0.016, 0.014, f + 0.008 * (1 - back))), zone: 3 }; }, { mirror: true, low: 90, coarse: 170, on: handOn });
  put('head', head, [[-0.20, 0.905, -0.18], [0.20, 1.29, 0.20]], 0.0034, 3400, 0.016, (p, n) => { const b = bare(p), [x, y, z] = p, a = Math.abs(x), E = FACE.eye, mus = Math.exp(-(((a) / 0.05) ** 2) - (((y - 1.03) / 0.036) ** 2)) * step(0.1, 0.13, z), round = Math.exp(-(((a - E.x) / 0.036) ** 2) - (((y - E.y) / 0.034) ** 2)), ear = step(0.123, 0.133, a + 0.25 * Math.max(0, z)); return { w: moveHead(p), look: [open(head, p, n, 0.8), b, clamp01(0.42 + 0.34 * Math.exp(-(((a - FACE.cheek.x) / 0.028) ** 2) - (((y - FACE.cheek.y) / 0.024) ** 2)) - 0.22 * mus + 0.22 * round * (1 - ear) + 0.2 * ear), 0.50 * (1 - step(1.03, 1.10, y))], comb: combHead(p, n), long: longHead(p), zone: 0 }; }, { low: 380, coarse: 1450, on: headOn });
  tail(order, furs, shadow); await write(order, furs, shadow); console.log(`${Date.now() - t0} ms`);
}

/** The tail: rings along −z, thin, with a small tuft at its end. */
function tail(order, furs, shadow) {
  const rows = 44, cols = 8, at = (r, q) => { const s = r / rows, a = (q / cols) * Math.PI * 2, R = mix(0.0360, 0.0200, s ** 0.75) * (s > 0.985 ? 0.35 : 1), n = [Math.cos(a), Math.sin(a), 0], p = [n[0] * R, TAIL.from[1] + n[1] * R, TAIL.from[2] + 0.02 - s * (TAIL.long + 0.02)], f = clamp01((s * (TAIL.long + 0.02) - 0.02) / TAIL.long) * LINKS - 0.5, i = Math.floor(f), k = f - i, w = {}, add = (m, v) => { const b = m < 0 ? 'hips' : `tail${Math.min(LINKS - 1, m)}`; w[b] = (w[b] ?? 0) + v; }; add(i - 1, (1 - k) ** 2 / 2); add(i, 0.5 + k * (1 - k)); add(i + 1, k * k / 2); return corner({ at: p, n, w, look: [1, 0, 0.2, 0.22 * Math.max(0, -n[1])], comb: [0, 0, -1], long: 0.60 + 0.30 * step(0.78, 0.97, s), zone: 5 }); };
  const id = []; for (let r = 0; r <= rows; r += 1) for (let q = 0; q < cols; q += 1) id.push(at(r, q)); const list = [], I = (r, q) => id[r * cols + (q % cols)]; for (let r = 0; r < rows; r += 1) for (let q = 0; q < cols; q += 1) list.push(I(r, q), I(r, q + 1), I(r + 1, q), I(r + 1, q), I(r, q + 1), I(r + 1, q + 1)); for (let i = 0; i < list.length; i += 3) { const v = (k) => all.at.slice(list[i + k] * 3, list[i + k] * 3 + 3), m = cross(sub(v(1), v(0)), sub(v(2), v(0))); if (dot(m, all.n.slice(list[i] * 3, list[i] * 3 + 3)) < 0) [list[i + 1], list[i + 2]] = [list[i + 2], list[i + 1]]; }
  order.push(['tail', list]); { const thin = []; for (let r = 0; r < rows; r += 2) for (let q = 0; q < cols; q += 2) thin.push(I(r, q), I(r, q + 2), I(r + 2, q), I(r + 2, q), I(r, q + 2), I(r + 2, q + 2)); for (let i = 0; i < thin.length; i += 3) { const v = (k) => all.at.slice(thin[i + k] * 3, thin[i + k] * 3 + 3), m = cross(sub(v(1), v(0)), sub(v(2), v(0))); if (dot(m, all.n.slice(thin[i] * 3, thin[i] * 3 + 3)) < 0) [thin[i + 1], thin[i + 2]] = [thin[i + 2], thin[i + 1]]; } furs.tail = thin; } for (let r = 0; r < rows; r += 4) for (let q = 0; q < cols; q += 2) shadow.push(I(r, q), I(r, q + 2), I(r + 4, q), I(r + 4, q), I(r, q + 2), I(r + 4, q + 2));
}

/** The front of his face as a table: how far forward it is at (x, y), and which way it looks. */
function front() {
  const N = 128, box = [-0.112, 0.930, 0.112, 1.215], z = [], lean = [], f = head, find = (x, y) => { let a = 0.24, d = f(x, y, a); for (let i = 0; i < 60 && d > 0.00002 && a > 0; i += 1) { a -= d * 0.8; d = f(x, y, a); } return Math.max(0, a); };
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = mix(box[0], box[2], i / (N - 1)), y = mix(box[1], box[3], j / (N - 1)), a = find(x, y), n = slope(f, x, y, a, 0.002); z.push(Math.round((a / 0.25) * 32767)); lean.push(Math.round(127 * n[0]), Math.round(127 * n[1])); } return { N, box, z: Int16Array.from(z), lean: Int8Array.from(lean) };
}
async function write(order, furs, shadow) {
  const n = all.at.length / 3, b8 = (k) => Math.round(255 * clamp01(k)), arrays = [], put = (name, list) => arrays.push([name, list]), scale = 1.4; if (n > 65535) throw new Error('too many corners');
  const at = new Int16Array(n * 4), nor = new Int8Array(n * 4), comb = new Int8Array(n * 4); for (let i = 0; i < n; i += 1) { for (let c = 0; c < 3; c += 1) { at[i * 4 + c] = Math.round((all.at[i * 3 + c] / scale) * 32767); nor[i * 4 + c] = Math.round(all.n[i * 3 + c] * 127); comb[i * 4 + c] = Math.round(all.fur[i][c] * 100); } comb[i * 4 + 3] = Math.round(clamp01(all.fur[i][3]) * 127); nor[i * 4 + 3] = all.zone[i]; } put('position', at); put('normal', nor); put('comb', comb);
  const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); all.bones.forEach((l, i) => { let left = 255; l.forEach(([b, k], q) => { const v = q === l.length - 1 ? left : Math.min(left, Math.round(k * 255)); si[i * 4 + q] = b; sw[i * 4 + q] = v; left -= v; }); if (left > 0) sw[i * 4] += left; }); put('skinIndex', si); put('skinWeight', sw); put('look', Uint8Array.from(all.look.flat().map(b8)));
  const index = [], skin = {}, fur = {}; for (const [name, l] of order) { skin[name] = [index.length, l.length]; for (const i of l) index.push(i); } for (const name of ['trunk', 'feet', 'hands', 'head', 'tail']) { fur[name] = [index.length, furs[name].length]; for (const i of furs[name]) index.push(i); } const shade = [index.length, shadow.length]; for (const i of shadow) index.push(i); put('index', Uint16Array.from(index));
  const F = front(); put('rise', F.z); put('lean', F.lean); const r4 = (v) => v.map((c) => Math.round(c * 1e4) / 1e4);
  const info = { corners: n, scale, drop: DROP, skin, fur, shade, bones: BONES.map((b) => ({ ...b, at: r4(b.at) })), face: FACE, front: { N: F.N, box: F.box, deep: 0.25 }, arm: r4(ARM), palm: r4(PALM), links: LINKS, tail: TAIL, arrays: [] }; let from = 0; for (const [name, a] of arrays) { info.arrays.push([name, a.constructor.name, from, a.length]); from += Math.ceil(a.byteLength / 4) * 4; }
  let text = JSON.stringify(info); while ((text.length + 4) % 4) text += ' '; const file = Buffer.alloc(4 + text.length + from); file.writeUInt32LE(text.length, 0); file.write(text, 4, 'latin1'); let o = 4 + text.length; for (const [, a] of arrays) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(file, o); o += Math.ceil(a.byteLength / 4) * 4; }
  await fs.writeFile(path.join(process.env.OUT ?? TEXTURES_DIR, 'amrai_bandar.bin'), file); console.log(`amrai_bandar.bin ${(file.length / 1024).toFixed(0)} KB: ${n} corners; skin ${JSON.stringify(skin)}; fur ${JSON.stringify(fur)}; shadow ${shadow.length / 3}; ${BONES.length} bones`);
}
await main();
