#!/usr/bin/env node
/**
 * The girl's arms, hands, neck, frock, legs, socks and shoes in "Patterns", worked out from numbers.
 *
 *   node tools/build/rangoli-deh.js        writes app/assets/textures/rangoli_body.bin
 *   node tools/build/rangoli-deh.js --boy  writes app/assets/textures/rangoli_boy.bin: her friend's shirt, shorts, socks and shoes on the same bones
 *
 * An arm is one solid from the sleeve to the finger tips: along it `a` (0 at the wrist, the fingers from there on), `b` to the thumb, `c` out of the palm.
 * Its surface is laid in a net, thinned where it is smooth, and tied to bones (upper arm, forearm, its turning half, hand, three in each finger).
 * The dress is one solid too, with gathers; collar and cuffs lie on it. A leg is a limb of flesh in a sock and a shoe, tied to thigh, shin and foot; the skirt goes half with the thighs. All in the units of rangoli-roop.js.
 */
import { MeshoptSimplifier } from 'meshoptimizer';

import { TAU, add, clamp, clamp01, cross, dot, egg, len, limb, melt, mix, noise, ramp, slope, smooth, sub, unit } from './rangoli-roop.js';
import { writeLists } from './rangoli-file.js';

await MeshoptSimplifier.ready;
const BOY = process.argv.includes('--boy');
/** The surface of a solid as triangles: one corner in each small cube that it goes through, laid onto it. */
function surface(f, low, high, h) {
  const n = low.map((l, i) => Math.ceil((high[i] - l) / h) + 1), [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i, at = [], own = new Int32Array(nx * ny * nz).fill(-1), list = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) v[id(i, j, k)] = f(low[0] + i * h, low[1] + j * h, low[2] + k * h);
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) { const c = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => v[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]); let inside = 0; for (const q of c) if (q < 0) inside += 1; if (!inside || inside === 8) continue; let sx = 0, sy = 0, sz = 0, m = 0; for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += mix(a & 1, b & 1, t); sy += mix((a >> 1) & 1, (b >> 1) & 1, t); sz += mix(a >> 2, b >> 2, t); m += 1; } own[id(i, j, k)] = at.length / 3; at.push(low[0] + (i + sx / m) * h, low[1] + (j + sy / m) * h, low[2] + (k + sz / m) * h); }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) list.push(a, c, b, a, d, c); else list.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) { const s = v[id(i, j, k)] < 0; if (s !== v[id(i + 1, j, k)] < 0) quad(own[id(i, j - 1, k - 1)], own[id(i, j, k - 1)], own[id(i, j, k)], own[id(i, j - 1, k)], !s); if (s !== v[id(i, j + 1, k)] < 0) quad(own[id(i - 1, j, k - 1)], own[id(i - 1, j, k)], own[id(i, j, k)], own[id(i, j, k - 1)], !s); if (s !== v[id(i, j, k + 1)] < 0) quad(own[id(i - 1, j - 1, k)], own[id(i, j - 1, k)], own[id(i, j, k)], own[id(i - 1, j, k)], !s); }
  for (let i = 0; i < at.length; i += 3) for (let r = 0; r < 3; r += 1) { const p = [at[i], at[i + 1], at[i + 2]], g = slope(f, p), d = f(...p); if (Math.abs(d) < h) for (let c = 0; c < 3; c += 1) at[i + c] -= g[c] * d * 0.9; } return { at: Float32Array.from(at), list: Uint32Array.from(list) };
}
/** A hem runs straight: corners within a cell of the edge `end(p)` (how far beyond it, below 0 inside) along `way(p)` come to lie on it. */
function hem(g, h, end, way) { for (let i = 0; i < g.at.length; i += 3) { const p = [g.at[i], g.at[i + 1], g.at[i + 2]], e = end(p); if (e < -0.75 * h || e > h) continue; const w = way(p); for (let c = 0; c < 3; c += 1) g.at[i + c] -= w[c] * e; } return g; }
const DOWN = () => [0, -1, 0];
/** Fewer triangles where the surface is smooth; only the corners that are left. */
function thin(f, { at, list }, count, stretch = 0.12) {
  const n = new Float32Array(at.length); for (let i = 0; i < n.length; i += 3) n.set(slope(f, [at[i], at[i + 1], at[i + 2]]), i); const [l, off] = MeshoptSimplifier.simplifyWithAttributes(list, at, 3, n, 3, [stretch, stretch, stretch], null, count * 3, 0.1, ['LockBorder']), to = new Map(), out = [], idx = []; for (const k of l) { if (!to.has(k)) { to.set(k, out.length); out.push([at[k * 3], at[k * 3 + 1], at[k * 3 + 2]]); } idx.push(to.get(k)); } console.log(`  ${list.length / 3} to ${idx.length / 3} triangles, off by ${off.toFixed(4)}`); return { at: out, list: idx };
}
const openness = (f, p, n) => { let o = 0; for (const [d, w] of [[0.02, 0.3], [0.05, 0.3], [0.1, 0.25], [0.2, 0.15]]) o += w * clamp01(f(...add(p, n, d)) / d); return o; };

/* --------------------------------------------------------------- the arm -- */

const UPPER = 1.12, FORE = 1.0, ELBOW = -FORE, SHOULDER = -FORE - UPPER;
/** Each finger: its joints as [along, to the thumb, out of the palm], and how thick it is at each. */
const FINGERS = [
  { name: 'thumb', at: [[0.055, 0.085, 0.035], [0.172, 0.188, 0.062], [0.278, 0.248, 0.072], [0.366, 0.279, 0.075]], thick: [0.068, 0.0565, 0.0535, 0.043] },
  { name: 'first', at: [[0.345, 0.118, 0.0], [0.47, 0.138, 0.006], [0.566, 0.151, 0.017], [0.638, 0.16, 0.031]], thick: [0.054, 0.0485, 0.0455, 0.0385] },
  { name: 'middle', at: [[0.362, 0.038, -0.006], [0.5, 0.043, 0.0], [0.606, 0.047, 0.012], [0.684, 0.049, 0.027]], thick: [0.054, 0.049, 0.046, 0.039] },
  { name: 'ring', at: [[0.345, -0.041, -0.002], [0.472, -0.052, 0.005], [0.57, -0.06, 0.017], [0.643, -0.066, 0.032]], thick: [0.052, 0.047, 0.044, 0.0375] },
  { name: 'little', at: [[0.305, -0.113, 0.006], [0.402, -0.136, 0.013], [0.475, -0.152, 0.023], [0.537, -0.163, 0.036]], thick: [0.047, 0.042, 0.0395, 0.034] },
];
const fingerAt = (q, x, y, z) => { let d = 9; for (let i = 0; i < 3; i += 1) { const e = limb(x, y, z, q.at[i], q.at[i + 1], q.thick[i], q.thick[i + 1]); d = i ? melt(d, e, 0.012) : e; } return d; };
const PALM = [[0.115, 0.9], [0.037, 0.95], [-0.04, 0.9], [-0.108, 0.8]];
function palm(x, y, z) { let d = 9; FINGERS.slice(1).forEach((q, i) => { d = melt(d, limb(x, y, z, [0.03, q.at[0][1] * 0.52, 0.0], [q.at[0][0] - 0.02, q.at[0][1], q.at[0][2]], 0.076, 0.057), 0.05); void PALM; void i; }); d = melt(d, limb(x, y, z, [0.03, 0.05, 0.03], [0.155, 0.15, 0.055], 0.07, 0.062), 0.05); return melt(d, limb(x, y, z, [0.07, -0.085, 0.028], [0.2, -0.1, 0.024], 0.056, 0.05), 0.06); }
function arm(x, y, z) {
  // Upper arm, elbow, the round of the forearm, a small soft wrist.
  let d = limb(x, y, z, [SHOULDER, 0, 0], [ELBOW, 0, 0], 0.175, 0.138); d = melt(d, limb(x, y, z, [ELBOW, 0, 0], [ELBOW + 0.3, 0, 0.004], 0.138, 0.142), 0.06); d = melt(d, limb(x, y, z, [ELBOW + 0.28, 0, 0.004], [-0.03, 0, 0], 0.142, 0.094), 0.08); let h = palm(x, y, z);
  let g = 9; FINGERS.forEach((q, i) => { const e = fingerAt(q, x, y, z); if (i === 0) h = melt(h, e, 0.045); else g = g > 8 ? e : melt(g, e, 0.006); }); return melt(melt(d, h, 0.09), g, 0.028);
}
const box = [[SHOULDER + 0.1, -0.23, -0.21], [0.76, 0.36, 0.21]]; console.log('arm'); const raw = surface(arm, ...box, 0.021);
const part = (test) => { const l = []; for (let i = 0; i < raw.list.length; i += 3) { const t = [raw.list[i], raw.list[i + 1], raw.list[i + 2]], m = (raw.at[t[0] * 3] + raw.at[t[1] * 3] + raw.at[t[2] * 3]) / 3; if (test(m)) l.push(...t); } return { at: raw.at, list: Uint32Array.from(l) }; };
const hand = thin(arm, part((a) => a > -0.12), 600, 0.07), sleeve = thin(arm, part((a) => a <= -0.12 && a > SHOULDER + 0.2), 150, 0.12);

const BONES = ['arm', 'fore', 'turn', 'hand', ...FINGERS.flatMap((q) => [0, 1, 2].map((i) => `${q.name}${i}`))];
/** Which bones move a place of the arm, and how much each. */
function ties([x, y, z]) {
  const w = new Map(), more = (n, v) => { if (v > 0.001) w.set(BONES.indexOf(n), (w.get(BONES.indexOf(n)) ?? 0) + v); };
  const el = ramp(ELBOW - 0.15, ELBOW + 0.15, x), wr = ramp(-0.09, 0.06, x), tw = ramp(ELBOW + 0.2, -0.12, x); if (x < 0.09 && wr < 1) { more('arm', 1 - el); more('fore', el * (1 - wr) * (1 - tw)); more('turn', el * (1 - wr) * tw); more('hand', wr); return w; }
  const D = FINGERS.map((q) => fingerAt(q, x, y, z)), i = D.indexOf(Math.min(...D)), q = FINGERS[i], along = (() => { let best = 9, k = 0; for (let j = 0; j < 3; j += 1) { const a = q.at[j], b = q.at[j + 1], v = sub(b, a), l = dot(v, v), t = clamp(dot(sub([x, y, z], a), v) / l, j === 0 ? -1 : 0, j === 2 ? 1.6 : 1), e = len(...sub([x, y, z], add(a, v, t))); if (e < best - 1e-6) { best = e; k = j + t; } } return k; })();
  const near = i === 0 ? ramp(0.05, 0.012, D[i]) : ramp(0.035, 0.004, D[i]), root = (i === 0 ? ramp(-0.35, 0.5, along) : ramp(-0.12, 0.26, along)) * near, two = ramp(0.8, 1.2, along), three = ramp(1.8, 2.2, along); more('hand', 1 - root); more(`${q.name}0`, root * (1 - two)); more(`${q.name}1`, root * two * (1 - three)); more(`${q.name}2`, root * two * three); return w;
}

const at = [], normal = [], hue = [], look = [], bone = [], weight = [], index = [];
const hex = (h) => { const n = Number.parseInt(h.slice(1), 16), l = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return [l(n >> 16), l((n >> 8) & 255), l(n & 255)]; }, blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
const SKIN = hex('#ac7553'), PALE = hex('#c08c6c'), DEEP = hex('#935d40'), RED = hex('#b9604a'), NAIL = hex('#d59a84'), TIP = hex('#e2bba6');
/** The arm hangs a little away from her side while it is tied to its bones. */
const HANG = 0.6, SHOULDER_AT = [0.62, -1.47, -0.26], frame = (s) => { const d = [s * Math.sin(HANG), -Math.cos(HANG), 0], b = [0, 0, 1], c = [-s * Math.cos(HANG), -Math.sin(HANG), 0]; return { d, b, c, o: add([s * SHOULDER_AT[0], SHOULDER_AT[1], SHOULDER_AT[2]], d, -SHOULDER) }; };
const place = (F, [x, y, z]) => add(add(add(F.o, F.d, x), F.b, y), F.c, z), turn = (F, [x, y, z]) => add(add(F.d.map((v) => v * x), F.b, y), F.c, z);
function corner(p, n, c, l, w) { const e = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = e.reduce((a, [, v]) => a + v, 0) || 1; at.push(...p); normal.push(...n); hue.push(...c); look.push(...l); for (let i = 0; i < 4; i += 1) { bone.push(e[i]?.[0] ?? 0); weight.push((e[i]?.[1] ?? 0) / sum); } return at.length / 3 - 1; }
const tinted = ([x, y, z], n, o) => {
  let c = blend(SKIN, PALE, 0.62 * ramp(0.2, 0.9, n[2]) * ramp(-0.16, 0.02, x)); let knuckle = 0; if (x > 0.1) for (const q of FINGERS) for (let j = q.name === 'thumb' ? 1 : 0; j < 3; j += 1) knuckle = Math.max(knuckle, Math.exp(-((len(...sub([x, y, z], q.at[j])) / 0.055) ** 2) * 1.2)); c = blend(c, RED, (0.3 * knuckle * ramp(0.2, -0.6, n[2]) + 0.12 * knuckle));
  let tip = 0; for (const q of FINGERS) tip = Math.max(tip, Math.exp(-((len(...sub([x, y, z], q.at[3])) / 0.075) ** 2))); c = blend(c, RED, 0.34 * tip); c = blend(c, RED, 0.2 * Math.exp(-(((x - ELBOW) / 0.12) ** 2)) * ramp(0.2, -0.7, n[2])); return blend(c, DEEP, 0.55 * (1 - o) + 0.1 * noise(x * 9, y * 9, z * 9)); };
for (const side of [1, -1]) {
  const F = frame(side), from = side > 0 ? 0 : BONES.length, tie = (p) => new Map([...ties(p)].map(([k, v]) => [k + from, v]));
  for (const g of [hand, sleeve]) { const id = g.at.map((p) => { const n = slope(arm, p, 0.004), o = smooth(openness(arm, p, n)), thinness = p[0] > 0.3 || p[1] > 0.17 ? 0.32 : 0.06; return corner(place(F, p), unit(turn(F, n)), tinted(p, n, o), [mix(0.5, 1, o), thinness, 0], tie(p)); }); for (let i = 0; i < g.list.length; i += 3) { const [a, b, c] = [id[g.list[i]], id[g.list[i + 1]], id[g.list[i + 2]]]; index.push(a, b, c); } }
}
/* the neck: tied to her head above and to her chest below */
const HEAD = BONES.length * 2, CHEST = HEAD + 1;
const neck = (x, y, z) => melt(limb(x, y, z, [0, -0.5, -0.24], [0, -1.24, -0.3], 0.3, 0.3), egg(x, y, z, [0, -1.52, -0.29], [0.62, 0.28, 0.36]), 0.24); console.log('neck');
{ const all = surface(neck, [-0.8, -1.62, -0.8], [0.8, -0.5, 0.3], 0.05), g = thin(neck, all, 130, 0.2), id = g.at.map((p) => { const n = slope(neck, p, 0.006), under = ramp(-0.72, -1.12, p[1]); return corner(p, n, blend(SKIN, DEEP, 0.35 * (1 - under)), [mix(0.16, 1, under), 0.0, 0], new Map([[HEAD, ramp(-1.2, -0.75, p[1])], [CHEST, 1 - ramp(-1.2, -0.75, p[1])]])); }); for (const k of g.list) index.push(id[k]); }
/* the legs: thigh, knee, calf; from the hip down to the sock */
const HIP = [0.3, -3.5, -0.27], KNEE = [0.315, -5.42, -0.2], ANKLE = [0.325, -7.3, -0.33], SOCK = -6.42, THIGH = CHEST + 3, SOLE = -7.78, legBone = (s, n) => THIGH + (s > 0 ? 0 : 3) + n;
const leg = (x, y, z) => { let d = limb(x, y, z, HIP, KNEE, 0.315, 0.195); d = melt(d, limb(x, y, z, KNEE, [0.32, -6.1, -0.31], 0.19, 0.185), 0.1); d = melt(d, limb(x, y, z, [0.32, -6.1, -0.31], ANKLE, 0.18, 0.115), 0.12); d = melt(d, egg(x, y, z, [0.315, -5.42, -0.1], [0.13, 0.17, 0.12]), 0.08); return d; };
/** A place of the leg, how far it goes with thigh, shin and foot. */
const legTie = (s, y) => { const knee = ramp(KNEE[1] + 0.28, KNEE[1] - 0.28, y), foot = ramp(ANKLE[1] + 0.12, ANKLE[1] - 0.12, y); return new Map([[legBone(s, 0), 1 - knee], [legBone(s, 1), knee * (1 - foot)], [legBone(s, 2), knee * foot]]); };
console.log('leg'); { const g = thin(leg, surface(leg, [-0.1, SOCK - 0.16, -0.75], [0.75, HIP[1] + 0.1, 0.25], 0.045), 180, 0.12); for (const s of [1, -1]) { const id = g.at.map((p) => { const n = slope(leg, p, 0.006), knee = Math.exp(-((len(p[0] - 0.315, p[1] - KNEE[1], p[2] - 0.02) / 0.2) ** 2)), under = ramp(-4.4, -5.0, p[1]); return corner([p[0] * s, p[1], p[2]], [n[0] * s, n[1], n[2]], blend(blend(SKIN, DEEP, 0.3 * (1 - under)), RED, 0.22 * knee), [mix(0.35, 1, under), 0.0, 0], legTie(s, p[1])); }); for (let i = 0; i < g.list.length; i += 3) { const [a, b, c] = [id[g.list[i]], id[g.list[i + 1]], id[g.list[i + 2]]]; if (s > 0) index.push(a, b, c); else index.push(a, c, b); } } }
const skinCorners = at.length / 3, skinEnd = index.length;

/* ------------------------------------------------------------- the dress -- */

/** Her friend's shirt hangs straight and has plain short sleeves; his shorts end above the knee. */
const shirt = (() => {
  const S = SHOULDER_AT, d = [Math.sin(HANG), -Math.cos(HANG), 0];
  return (X, y, z) => {
    const x = Math.abs(X); let q = egg(x, y, z, [0, -1.98, -0.23], [0.66, 0.74, 0.485]); q = melt(q, limb(x, y, z, [0, -1.44, -0.3], [S[0] - 0.05, S[1] - 0.02, S[2]], 0.245, 0.22), 0.16);
    const a = Math.atan2(X, z + 0.25), r = len(x * 0.9, z + 0.25), k = clamp01((-2.2 - y) / 1.3), wide = 0.525 + 0.06 * k + k * (0.016 * Math.cos(a * 5 + 1) + 0.009 * Math.cos(a * 9)); q = melt(q, Math.max((r - wide) * 0.85, y + 2.15, -3.5 - y), 0.14);
    const v = [x - S[0], y - S[1], z - S[2]], l = dot(v, d), rr = len(...sub(v, d.map((e) => e * l))), t = clamp01((l + 0.02) / 0.55), w = Math.atan2(v[2], v[0]); q = melt(q, Math.max((rr - 0.215 - 0.04 * t - 0.008 * t * Math.cos(w * 4)) * 0.9, l - 0.56, -l - 0.16), 0.07);
    return Math.max(q, -egg(x, y, z, [0, -1.13, -0.27], [0.36, 0.24, 0.35]), -Math.max(r - wide + 0.10, y + 3.3), -limb(x, y, z, add(S, d, 0.44), add(S, d, 0.75), 0.165, 0.175));
  };
})();
const shorts = (X, y, z) => { const x = Math.abs(X); let q = egg(x, y, z, [0, -3.4, -0.26], [0.51, 0.5, 0.435]); q = melt(q, limb(x, y, z, [0.285, -3.55, -0.27], [0.335, -4.95, -0.22], 0.375, 0.345), 0.08); return Math.max(q, -4.9 - y, y + 3.0, -limb(x, y, z, [0.325, -4.72, -0.22], [0.33, -5.2, -0.22], 0.245, 0.25)); };
const dress = BOY ? shirt : (() => {
  const S = SHOULDER_AT, d = [Math.sin(HANG), -Math.cos(HANG), 0];
  return (X, y, z) => {
    const x = Math.abs(X); let q = egg(x, y, z, [0, -1.98, -0.23], [0.64, 0.74, 0.475]); q = melt(q, limb(x, y, z, [0, -1.44, -0.3], [S[0] - 0.05, S[1] - 0.02, S[2]], 0.235, 0.21), 0.16); q = melt(q, limb(x, y, z, [0, -2.35, -0.25], [0, -2.9, -0.25], 0.5, 0.485), 0.2);
    // The skirt, gathered at the waist.
    const a = Math.atan2(X, z + 0.25), r = len(x * 0.92, z + 0.25), k = clamp01((-2.86 - y) / 2.2), wide = 0.49 + 0.62 * k ** 0.62 + (0.012 + 0.055 * k) * Math.cos(a * 14 + 0.7 * Math.sin(a * 3)); const skirt = Math.max((r - wide) * 0.8, y + 2.84, -5.06 - y); q = melt(q, skirt, 0.09); q += 0.03 * Math.exp(-(((y + 2.87) / 0.05) ** 2));
    // A puffed sleeve with gathers, drawn together at its band.
    const v = [x - S[0], y - S[1], z - S[2]], l = dot(v, d), off = sub(v, d.map((e) => e * l)), rr = len(...off), t = clamp01((l + 0.02) / 0.42), w = Math.atan2(off[2], off[0] * d[1] * -1 - off[1] * d[0] * -1), puff = 0.19 + 0.135 * Math.sin(Math.PI * clamp01(0.12 + t * 0.86)) ** 0.8 + 0.014 * Math.cos(w * 13) * ramp(0.25, 0.75, t); q = melt(q, Math.max((rr - puff) * 0.85, l - 0.43, -l - 0.16), 0.075);
    return Math.max(q, -egg(x, y, z, [0, -1.13, -0.27], [0.37, 0.24, 0.36]), -Math.max(r - wide + 0.15 + 0.4 * Math.max(0, y + 4.6), y + 3.9), -limb(x, y, z, add(S, d, 0.36), add(S, d, 0.6), 0.15, 0.17));
  };
})();
const dAt = [], dNormal = [], dUv = [], dShade = [], dBone = [], dWeight = [], dIndex = [], dKind = [];
/** How far a corner of the dress goes with the arm: 0 the chest, 1 the arm, half way the joint between them (it turns half as far). A corner belongs to the sleeve or to the bodice, whichever of the two it lies on. */
const armTie = (p) => { const s = p[0] < 0 ? -1 : 1, x = Math.abs(p[0]), S = SHOULDER_AT, d = [Math.sin(HANG), -Math.cos(HANG), 0], v = [x - S[0], p[1] - S[1], p[2] - S[2]], l = dot(v, d), off = len(...sub(v, d.map((e) => e * l))), t = clamp01((l + 0.02) / 0.42), puff = 0.19 + 0.135 * Math.sin(Math.PI * clamp01(0.12 + t * 0.86)) ** 0.8, sleeve = Math.max((off - puff) * 0.85, l - 0.43, -l - 0.16), bodice = Math.min(egg(x, p[1], p[2], [0, -1.98, -0.23], [0.64, 0.74, 0.475]), limb(x, p[1], p[2], [0, -2.35, -0.25], [0, -2.9, -0.25], 0.5, 0.485)); return [(s > 0 ? 0 : 1), ramp(-0.14, 0.2, l) * ramp(-0.05, 0.09, bodice - sleeve) * ramp(0.2, 0.05, sleeve)]; };
const cloth = (p, n, uv, shade, kind) => { if (kind === 7) { /* shorts: the belt goes with the chest, the legs with the thighs */ const l = ramp(-3.1, -3.75, p[1]), q = ramp(-0.1, 0.1, p[0]); dAt.push(...p); dNormal.push(...n); dUv.push(...uv); dShade.push(shade); dKind.push(kind); dBone.push(CHEST, legBone(1, 0), legBone(-1, 0), 0); dWeight.push(1 - l, l * q, l * (1 - q), 0); return dAt.length / 3 - 1; } dAt.push(...p); dNormal.push(...n); dUv.push(...uv); dShade.push(shade); dKind.push(kind); const [s, k] = kind === 1 ? [0, 0] : kind === 2 ? [p[0] > 0 ? 0 : 1, 1] : armTie(p), half = 1 - Math.abs(k * 2 - 1); if (kind >= 4) { const e = [...legTie(p[0] > 0 ? 1 : -1, p[1]).entries()]; for (let i = 0; i < 4; i += 1) { dBone.push(e[i]?.[0] ?? 0); dWeight.push(e[i]?.[1] ?? 0); } return dAt.length / 3 - 1; } if (kind !== 1 && kind !== 2 && kind !== 3 && p[1] < -3.0) { /* the skirt goes with both thighs, more with the nearer one */ const l = BOY ? 0.4 * ramp(-3.0, -3.5, p[1]) : 0.74 * ramp(-3.0, -4.7, p[1]), q = ramp(-0.42, 0.42, p[0]); dBone.push(CHEST, legBone(1, 0), legBone(-1, 0), 0); dWeight.push(1 - l, l * q, l * (1 - q), 0); return dAt.length / 3 - 1; } dBone.push(CHEST, CHEST + 1 + s, s * BONES.length, 0); dWeight.push(k < 0.5 ? 1 - half : 0, half, k > 0.5 ? 1 - half : 0, 0); return dAt.length / 3 - 1; };
console.log('dress');
{ const net = hem(surface(dress, [-1.35, -5.15, -1.5], [1.35, -1.05, 1.0], 0.045), 0.045, (p) => (BOY ? -3.5 : -5.06) - p[1], DOWN); if (BOY) hem(net, 0.045, (p) => { const s = p[0] < 0 ? -1 : 1, S = SHOULDER_AT, v = [p[0] * s - S[0], p[1] - S[1], p[2] - S[2]], d = [Math.sin(HANG), -Math.cos(HANG), 0], l = dot(v, d), off = len(...sub(v, d.map((e) => e * l))); return off < 0.31 ? l - 0.56 : 9; }, (p) => [(p[0] < 0 ? -1 : 1) * Math.sin(HANG), -Math.cos(HANG), 0]); const g = thin(dress, net, BOY ? 1250 : 1700, 0.04); // The print is laid on from three sides (rangoli-tan.js), so there is no seam.
  const id = g.at.map((p) => { const n = slope(dress, p, 0.012); return cloth(p, n, [0, 0], mix(0.5, 1, smooth(openness(dress, p, n))), 0); }); for (const k of g.list) dIndex.push(id[k]); }
if (BOY) { const g = thin(shorts, hem(surface(shorts, [-0.85, -5.05, -0.95], [0.85, -2.9, 0.4], 0.045), 0.045, (p) => -4.9 - p[1], DOWN), 660, 0.05), id = g.at.map((p) => { const n = slope(shorts, p, 0.012); return cloth(p, n, [0, 0], mix(0.5, 1, smooth(openness(shorts, p, n))), 7); }); for (const k of g.list) dIndex.push(id[k]); }
/** What lies on the dress: from the front onto its surface along `way`. */
const onto = (p, way, lift) => { let q = p; for (let i = 0; i < 80; i += 1) { const e = dress(...q); if (e < 0.001) break; q = add(q, way, Math.max(0.001, e * 0.6)); } return add(q, slope(dress, q, 0.02), lift); };
// A round white collar in two halves. It is laid on the bare shoulders, without neck hole and sleeves, so that its edge runs smooth; where the dress stands higher it is lifted over it.
const bare = (x, y, z) => { const a = Math.abs(x), S = SHOULDER_AT; return melt(egg(a, y, z, [0, -1.98, -0.23], [0.64, 0.74, 0.475]), limb(a, y, z, [0, -1.44, -0.3], [S[0] - 0.05, S[1] - 0.02, S[2]], 0.235, 0.21), 0.16); };
const lay = (p, way, lift) => { let q = p; for (let i = 0; i < 90; i += 1) { const e = bare(...q); if (e < 0.0008) break; q = add(q, way, Math.max(0.0008, e * 0.6)); } const n = slope(bare, q, 0.05); q = add(q, n, lift); const e = dress(...q); return e < lift * 0.8 ? add(q, n, lift * 0.8 - e) : q; };
for (const side of [1, -1]) { const N = 18, M = 2, id = []; for (let i = 0; i <= N; i += 1) for (let j = 0; j <= M; j += 1) { const k = i / N, a = mix(0.035, Math.PI - 0.02, k), v = j / M, end = Math.sqrt(clamp01(1 - (1 - clamp01(k / 0.2)) ** 2)), side90 = Math.sin(a) ** 2, high = mix(mix(1.02, 1.1, k), 1.1, side90), wide = mix(0.52, 0.36, side90) * end + 0.01, el = high - wide * v, C0 = [0, -1.85, -0.26], dir = [Math.cos(el) * Math.sin(a), Math.sin(el), Math.cos(el) * Math.cos(a)], q = lay(add(C0, dir, 1.3), dir.map((e) => -e), 0.044 + 0.016 * Math.sin(Math.PI * v)), n = slope(bare, q, 0.05); q[0] += 0.012; if (j === 0) q[1] += 0.025; id.push(cloth([q[0] * side, q[1], q[2]], [n[0] * side, n[1], n[2]], [0, 0], mix(0.78, 1, smooth(v * 2)) , 1)); } for (let i = 0; i < N; i += 1) for (let j = 0; j < M; j += 1) { const a = id[i * (M + 1) + j], b = a + 1, c = a + M + 1, d = c + 1; if (side > 0) dIndex.push(a, b, c, b, d, c); else dIndex.push(a, c, b, b, c, d); } }
// White bands at the sleeves, and three red buttons.
if (!BOY) for (const side of [1, -1]) { const F = frame(side), N = 10, id = [], rows = [[0.352, 0.2], [0.364, 0.24], [0.41, 0.25], [0.458, 0.236], [0.45, 0.17]]; for (const [l, r] of rows) for (let j = 0; j <= N; j += 1) { const a = (j / N) * TAU, n = add(F.b.map((v) => v * Math.cos(a)), F.c, Math.sin(a)); id.push(cloth(add(add([side * SHOULDER_AT[0], SHOULDER_AT[1], SHOULDER_AT[2]], F.d, l), n, r), n, [0, 0], r < 0.18 ? 0.4 : 1, 2)); } for (let i = 0; i < rows.length - 1; i += 1) for (let j = 0; j < N; j += 1) { const a = id[i * (N + 1) + j], b = a + 1, c = a + N + 1, d = c + 1; if (side > 0) dIndex.push(a, c, b, b, c, d); else dIndex.push(a, b, c, b, d, c); } }
for (const y of [-1.76, -2.1, -2.44]) { const mid = onto([0, y, 0.9], [0, 0, -1], 0.004), n = slope(dress, mid, 0.05), X = unit(cross([0, 1, 0], n)), Y = cross(n, X), id = [cloth(add(mid, n, 0.022), n, [0, 0], 1, 3)], N = 7; for (const [r, h] of [[0.03, 0.021], [0.043, 0.012], [0.046, -0.006]]) for (let j = 0; j < N; j += 1) { const a = (j / N) * TAU, o = add(X.map((v) => v * Math.cos(a)), Y, Math.sin(a)); id.push(cloth(add(add(mid, o, r), n, h), unit(add(n, o, r > 0.04 ? 1.6 : 0.35)), [0, 0], r > 0.044 ? 0.5 : 1, 3)); } for (let j = 0; j < N; j += 1) dIndex.push(id[0], id[1 + j], id[1 + ((j + 1) % N)]); for (let r = 0; r < 2; r += 1) for (let j = 0; j < N; j += 1) { const a = id[1 + r * N + j], b = id[1 + r * N + ((j + 1) % N)], c = a + N, d = b + N; dIndex.push(a, c, b, b, c, d); } }
/* socks with a turned-over edge, and shoes with a strap */
const sock = (x, y, z) => { const d = leg(x, y, z) - 0.018, cuff = Math.max(leg(x, y, z) - 0.05, Math.abs(y - SOCK) - 0.085); return Math.max(melt(d, cuff, 0.03), y - SOCK - 0.09); };
const LAST = (x, y, z) => { /* the foot's own way: heel to toe, a little outward */ let d = limb(x, y, z, [0.322, -7.56, -0.4], [0.345, -7.6, 0.1], 0.165, 0.175); d = melt(d, limb(x, y, z, [0.345, -7.6, 0.1], [0.36, -7.63, 0.3], 0.18, 0.15), 0.1); return Math.max(d, SOLE - y); };
const shoe = (x, y, z) => { const top = melt(LAST(x, y, z), Math.max(limb(x, y, z, [0.322, -7.56, -0.4], [0.33, -7.32, -0.34], 0.165, 0.145), y + 7.36), 0.05), open = egg(x, y, z, [0.335, -7.36, -0.1], [0.12, 0.17, 0.2]); let d = Math.max(top, -open); /* the strap */ d = Math.min(d, Math.max(limb(x, y, z, [0.325, -7.42, -0.33], [0.34, -7.55, 0.05], 0.175, 0.17), Math.abs(z + 0.14) - 0.042)); /* the sole, a finger wider */ return Math.min(d, Math.max(Math.min(limb(x, y, z, [0.322, -7.72, -0.4], [0.345, -7.72, 0.1], 0.19, 0.195), limb(x, y, z, [0.345, -7.72, 0.1], [0.36, -7.72, 0.3], 0.195, 0.175)), Math.abs(y + 7.735) - 0.045)); };
const footIn = (x, y, z) => LAST(x, y, z) + 0.02;
for (const [name, f, kind, low, high, h, n] of [['sock', sock, 4, [0, -7.5, -0.75], [0.7, SOCK + 0.14, 0.2], 0.04, 130], ['foot', footIn, 4, [0.08, -7.62, -0.42], [0.6, -7.3, 0.16], 0.04, 40], ['shoe', shoe, 5, [0.05, SOLE - 0.05, -0.68], [0.65, -7.24, 0.56], 0.034, 300]]) { console.log(name); const g = thin(f, surface(f, low, high, h), n, 0.08); for (const s of [1, -1]) { const id = g.at.map((p) => { const q = slope(f, p, 0.008), dark = kind === 5 ? mix(0.5, 1, smooth(openness(f, p, q))) * (p[1] < -7.69 ? 0.55 : 1) : mix(0.72, 1, smooth(openness(f, p, q))); return cloth([p[0] * s, p[1], p[2]], [q[0] * s, q[1], q[2]], [0, 0], dark, kind === 5 && p[1] < -7.69 ? 6 : kind); }); for (let i = 0; i < g.list.length; i += 3) { const [a, b, c] = [id[g.list[i]], id[g.list[i + 1]], id[g.list[i + 2]]]; if (s > 0) dIndex.push(a, b, c); else dIndex.push(a, c, b); } } }
/** Every triangle looks the way its corners' normals look. */
const right = (P, N, I) => { let bad = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = I.slice(i, i + 3), g = (k, l) => l.slice(k * 3, k * 3 + 3), q = cross(sub(g(b, P), g(a, P)), sub(g(c, P), g(a, P))), n = add(add(g(a, N), g(b, N)), g(c, N)); if (dot(q, n) < 0) { I[i + 1] = c; I[i + 2] = b; bad += 1; } } return bad; };
console.log('turned', right(at, normal, index), right(dAt, dNormal, dIndex));

/* --------------------------------------------------------------- the file -- */

// Her neck is short: all of it sits higher under the head.
const LIFT = 0.21; for (const l of [at, dAt]) for (let i = 1; i < l.length; i += 3) l[i] += LIFT;
const FAR = 8, i16 = (v) => clamp(Math.round((v / FAR) * 32767), -32767, 32767), s8 = (v) => clamp(Math.round(v * 127), -127, 127), b8 = (v) => Math.round(255 * clamp01(v)), root = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), eights = (l) => { const o = new Uint8Array(l.length); for (let i = 0; i < l.length; i += 4) { let s = 0; for (let j = 1; j < 4; j += 1) { o[i + j] = Math.round(l[i + j] * 255); s += o[i + j]; } o[i] = 255 - s; } return o; };
const bones = [1, -1].map((s) => { const F = frame(s), P = (p) => place(F, p).map((v, i) => +(v + (i === 1 ? LIFT : 0)).toFixed(5)), dir = (v) => unit(turn(F, v)).map((e) => +e.toFixed(5)); return { shoulder: [s * SHOULDER_AT[0], SHOULDER_AT[1] + LIFT, SHOULDER_AT[2]], elbow: P([ELBOW, 0, 0]), wrist: P([0, 0, 0]), along: F.d, thumb: F.b, palm: F.c, fingers: FINGERS.map((q) => ({ name: q.name, at: q.at.map(P), dirs: [0, 1, 2].map((i) => dir(sub(q.at[i + 1], q.at[i]))) })) }; });
const LEGS = { hip: HIP, knee: KNEE, ankle: ANKLE, sole: SOLE }; for (const k of ['hip', 'knee', 'ankle']) LEGS[k] = [LEGS[k][0], +(LEGS[k][1] + LIFT).toFixed(5), LEGS[k][2]]; LEGS.sole = +(SOLE + LIFT).toFixed(5); void skinEnd; void NAIL; void TIP;
const own = BOY ? ['dressAt', 'dressNormal', 'dressShade', 'dressKind', 'dressBone', 'dressWeight', 'dressIndex'] : null;
const file = await writeLists(BOY ? 'rangoli_boy.bin' : 'rangoli_body.bin', { far: FAR, names: BONES, head: HEAD, chest: CHEST, thigh: THIGH, legs: LEGS, upper: UPPER, fore: FORE, bones, fingers: FINGERS.map((q) => ({ name: q.name, at: q.at, thick: q.thick })) }, [['at', Int16Array.from(at, i16)], ['normal', Int8Array.from(normal, s8)], ['hue', Uint8Array.from(hue, (v) => b8(root(v)))], ['look', Uint8Array.from(look, b8)], ['bone', Uint8Array.from(bone)], ['weight', eights(weight)], ['index', Uint16Array.from(index)], ['dressAt', Int16Array.from(dAt, i16)], ['dressNormal', Int8Array.from(dNormal, s8)], ['dressUv', Int16Array.from(dUv, i16)], ['dressShade', Uint8Array.from(dShade, b8)], ['dressKind', Uint8Array.from(dKind)], ['dressBone', Uint8Array.from(dBone)], ['dressWeight', eights(dWeight)], ['dressIndex', Uint16Array.from(dIndex)]].filter(([n]) => !own || own.includes(n)));
console.log(`${BOY ? 'rangoli_boy.bin' : 'rangoli_body.bin'} ${(file.length / 1024).toFixed(0)} KB: skin ${skinCorners} corners, ${index.length / 3} triangles; dress ${dAt.length / 3} corners, ${dIndex.length / 3} triangles`);
