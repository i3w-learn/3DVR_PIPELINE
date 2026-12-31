#!/usr/bin/env node
/**
 * The girl's hair in "Our five senses", worked out from numbers.
 *
 *   node tools/build/indriya-hair.js        writes app/assets/textures/indriya_hair.bin
 *
 * It is parted in the middle and combed back over the ears into two plaits that come forward over her shoulders. Each half is a sheet that follows
 * the way of the hair (across it `u`, from the brow to the nape; along it `v`, from the parting to the plait) and is laid in locks; on it lie a few
 * locks of their own, then the plaits: three strands each, and a tuft. `hold` says how far a place goes with her chest (1) and not with her head (0).
 */
import { TAU, add, clamp, clamp01, cross, dot, LOWER, hairEdge, len, mix, noise, outward, ramp, slope, smooth, solid, sub, unit } from './indriya-form.js';
import { writeLists } from './indriya-file.js';

const f = solid(), FROM = unit([0, -0.3, 1]), UP = unit([0, 1, 0.3]), polar = (a, t) => { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180; return [Math.cos(T) * Math.sin(A), FROM[1] * Math.cos(A) + UP[1] * Math.sin(T) * Math.sin(A), FROM[2] * Math.cos(A) + UP[2] * Math.sin(T) * Math.sin(A)]; };
const slerp = (a, b, k) => { const w = Math.acos(clamp(dot(a, b), -1, 1)), s = Math.sin(w); return s < 1e-5 ? a : unit(add(a.map((v) => (v * Math.sin((1 - k) * w)) / s), b, Math.sin(k * w) / s)); };
const curve = (P, k) => { const n = P.length - 1, x = clamp01(k) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, p = (j) => P[clamp(j, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); };

const at = [], normal = [], along = [], uv = [], look = [], hold = [], index = [], cloth = { at: [], normal: [], index: [] };
const put = (p, n, t, w, l, h = 0) => { at.push(...p); normal.push(...n); along.push(...t); uv.push(...w); look.push(...l); hold.push(h); return at.length / 3 - 1; };

/* ------------------------------------------------------------- the two sheets -- */

const GATHER = unit([0.57, -0.5, -0.68]), BROW = [[hairEdge(1) - 2.2, 90], [66.4, 66], [72.5, 45], [83, 30], [98, 22], [110.5, 11], [115, -8], [119, -28]].map(([a, t], i) => polar(i ? a - LOWER(t / 90) : a, t)); BROW.push(GATHER);
/** The way of the hair at `u`, `v`: from the parting to where the plait begins. */
const wayAt = (u, v) => { const a = ((mix(hairEdge(1) - 2.2, 231, u) * Math.PI) / 180), from = unit(add(FROM.map((q) => q * Math.cos(a)), UP, Math.sin(a))), plain = slerp(from, GATHER, v), first = slerp(BROW[0], GATHER, v), b = unit(curve(BROW, v)); return unit(add(plain, sub(b, first), (1 - u) ** 2.4)); };
const LOCKS = 8.5, lockAt = (u, v) => { const q = u ** 0.86 * LOCKS + 0.55 * (noise(u * 5 + 3, v * 2.2 + 7) - 0.5) + 0.22 * Math.sin(v * 3.1 + u * 9), i = Math.floor(q), k = q - i; return { i, k, ridge: 1 - Math.abs(2 * k - 1) ** 2.6, high: noise(i * 3.7 + 0.5, 1.5) }; };
const skin = (u, v) => {
  const d = wayAt(u, v), p = outward(f, d), n = slope(f, p), lock = lockAt(u, v), part = smooth(v / 0.13), side = smooth(u / 0.1), nape = smooth((1 - u) / 0.07), end = ramp(0.86, 1, v);
  let t = 0.004 + (0.022 + 0.05 * part + 0.03 * smooth((v - 0.1) / 0.5) * smooth((u - 0.05) / 0.5)) * mix(0.3, 1, side) * mix(0.35, 1, nape) + (0.026 * lock.ridge - 0.012 + 0.022 * (lock.high - 0.5)) * part * side * nape * (1 - 0.6 * end); t = mix(t, 0.075, end * 0.8); return { p: add(p, n, Math.max(0.003, t)), lock };
};
const US = 42, VS = 30;
/** What throws the hair's shadow: every sixth corner of the sheets and a plain round for each plait. */
const shade = [];
for (const side of [1, -1]) {
  const g = Array.from({ length: US + 1 }, (_, i) => Array.from({ length: VS + 1 }, (_, j) => { const u = (i / US) ** 1.12, v = j / VS; return { u, v, ...skin(u, v) }; })), P = (i, j) => g[clamp(i, 0, US)][clamp(j, 0, VS)].p, id = [];
  for (let i = 0; i <= US; i += 1) for (let j = 0; j <= VS; j += 1) { const a = sub(P(i + 1, j), P(i - 1, j)), b = sub(P(i, j + 1), P(i, j - 1)); let n = unit(cross(b, a)); if (dot(n, sub(P(i, j), [0, 0, -0.1])) < 0) n = n.map((q) => -q); if (j === VS) n = unit(add(slope(f, P(i, j)), [0, 0, 0])); const { u, v, lock, p } = g[i][j], t = unit(b), dark = mix(0.42, 1, lock.ridge ** 0.7) * mix(0.5, 1, smooth(v / 0.07)) * mix(1, 0.55, ramp(0.85, 1, v)), m = (q) => [q[0] * side, q[1], q[2]]; id.push(put(m(p), m(n), m(t), [u * 15 * side + 0.13, v * 1.6], [mix(dark, 0.85, 1 - smooth(u / 0.05)), Math.min(smooth(u / 0.03), 1), lock.high])); }
  for (let i = 0; i < US; i += 6) for (let j = 0; j < VS; j += 5) { const a = id[i * (VS + 1) + j], b = a + 5, c = id[(i + 6) * (VS + 1) + j], d = c + 5; shade.push(a, b, c, b, d, c); }
  for (let i = 0; i < US; i += 1) for (let j = 0; j < VS; j += 1) { const a = id[i * (VS + 1) + j], b = a + 1, c = a + VS + 1, d = c + 1; if (side > 0) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c); }
}

// Before and over the ears: hair that grows at the temple and is combed back under the sheet.
for (const side of [1, -1]) {
  const R = 16, A = 8, id = [], at2 = (r, k) => { const t = mix(66, -3, r), a0 = hairEdge(t / 90) - 1.5, a = mix(a0, mix(92, 119, r ** 0.8), k), T = mix(t, mix(50, 9, r), k) + 7 * Math.sin(Math.PI * k) * r, d = polar(a, T), p = outward(f, d), n = slope(f, p), lock = lockAt(0.1 + r * 0.42, 0.3 + k * 0.2); return { p: add(p, n, 0.003 + 0.034 * smooth(k / 0.55) + 0.014 * (lock.ridge - 0.5) * smooth(k / 0.4)), n, lock }; };
  for (let i = 0; i <= R; i += 1) for (let j = 0; j <= A; j += 1) { const r = i / R, k = j / A, q = at2(r, k), a = sub(at2(Math.min(1, r + 0.03), k).p, at2(Math.max(0, r - 0.03), k).p), b = sub(at2(r, Math.min(1, k + 0.06)).p, at2(r, Math.max(0, k - 0.06)).p); let n = unit(cross(b, a)); if (dot(n, q.n) < 0) n = n.map((v) => -v); const m = (v) => [v[0] * side, v[1], v[2]]; id.push(put(m(q.p), m(n), m(unit(b)), [r * 6 * side + 0.41, k * 0.7], [mix(0.5, 1, q.lock.ridge ** 0.7) * mix(1, 0.6, k ** 3), Math.min(smooth(k / 0.3), smooth((1 - r) / 0.14) * 0.7 + 0.3), q.lock.high])); }
  for (let i = 0; i < R; i += 1) for (let j = 0; j < A; j += 1) { const a = id[i * (A + 1) + j], b = a + 1, c = a + A + 1, d = c + 1; if (side > 0) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c); }
}
/** The loose lock before the ear, hanging and put back: laid on her cheek here, moved in indriya-baal.js. */
const near = (list) => list.map(([y, z, off]) => { const c = [0, y, z]; let x = 1.4; for (let i = 0; i < 200; i += 1) { const d = f(x, y, z); if (d < 0.0004) break; x -= Math.max(0.0004, d * 0.7); if (x < 0) break; } void c; return [+(Math.max(0.3, x) + off).toFixed(4), y, z]; });
const FREE = near([[0.49, 0.31, -0.012], [0.33, 0.29, 0.02], [0.08, 0.29, 0.018], [-0.18, 0.33, 0.012], [-0.4, 0.4, 0.01], [-0.56, 0.45, 0.01]]), BACK = near([[0.49, 0.31, -0.012], [0.42, 0.1, 0.05], [0.33, -0.12, 0.07], [0.15, -0.35, 0.05], [-0.1, -0.45, 0.05], [-0.34, -0.5, 0.06]]);

/* --------------------------------------------------- locks, plaits and tufts -- */

/** A flat round band along `line(k)`; `wide(k)`, `high(k)` its halves, `out(k, p)` what is up. */
function band(line, { rows, cols, wide, high, out, holds = () => 0, round = true, wraps = 2, dark = () => 1, runs = 2 }) {
  const id = []; for (let i = 0; i <= rows; i += 1) { const k = i / rows, p = line(k), t = unit(sub(line(Math.min(1, k + 0.01)), line(Math.max(0, k - 0.01)))), o = out(k, p), b = unit(cross(t, o)), n = unit(cross(b, t)), w = wide(k), h = high(k); for (let j = 0; j <= cols; j += 1) { const a = round ? (j / cols) * TAU : Math.PI * (1 - j / cols), x = Math.cos(a), y = Math.sin(a); id.push(put(add(add(p, b, x * w), n, y * h), unit(add(b.map((q) => q * x * h), n, y * w)), t, [(j / cols) * wraps + rows * 0.37, k * runs], [dark(k, x, y), 1, noise(rows * 1.3, p[0] * 9)], holds(k))); } }
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = id[i * (cols + 1) + j], b = a + 1, c = a + cols + 1, d = c + 1; if (round) index.push(a, b, c, b, d, c); else index.push(a, c, b, b, c, d); }
}
const mirror = (side) => (p) => [p[0] * side, p[1], p[2]];
for (const side of [1, -1]) {
  const m = mirror(side);
  // Locks that lie on top: they start a little beside the parting and run out before the plait.
  [[0.035, 0.05, 0.9, 0.05], [0.105, 0.03, 0.8, 0.058], [0.2, 0.07, 0.93, 0.06], [0.31, 0.04, 0.82, 0.06], [0.46, 0.06, 0.88, 0.06]].forEach(([u, a, b, w], q) => { const line = (k) => { const v = mix(a, b, k), uu = u + 0.018 * Math.sin(k * 4 + q * 2); return m(add(skin(uu, v).p, slope(f, skin(uu, v).p), -0.006 + 0.012 * Math.sin(Math.PI * k))); }; band(line, { rows: 30, cols: 4, round: false, wide: (k) => w * Math.sin(Math.PI * clamp01(k * 0.94 + 0.05)) ** 0.7, high: (k) => 0.02 * Math.sin(Math.PI * clamp01(k * 0.94 + 0.05)), out: (k, p) => slope(f, p), wraps: 1.4, runs: 1.5, dark: (k, x) => 1 - 0.45 * Math.abs(x) ** 3 }); });
  const root = add(outward(f, GATHER), slope(f, outward(f, GATHER)), 0.03), way = [root, [0.72, -0.86, -0.5], [0.77, -1.06, -0.22], [0.69, -1.25, 0.1], [0.59, -1.55, 0.3], [0.53, -1.86, 0.37]], LONG = 0.86, C = (k) => curve(way, k * LONG), size = (k) => mix(0.118, 0.082, k) * mix(0.8, 1, smooth(k / 0.08)), holds = (k) => smooth((k - 0.05) / 0.42), out = (k) => unit(add([0.55, 0, 0.55], [0, 0.55, 0.2], Math.sin(Math.PI * clamp01(k * 1.3)))), TURNS = 4.6;
  for (let s = 0; s < 3; s += 1) { const ph = (s / 3) * TAU, one = (k) => { const c = C(k), t = unit(sub(C(Math.min(1, k + 0.01)), C(Math.max(0, k - 0.01)))), o = out(k), b = unit(cross(t, o)), n = unit(cross(b, t)), a = k * TURNS * TAU + ph, w = size(k); return m(add(add(c, b, 0.72 * w * Math.sin(a)), n, 0.42 * w * Math.sin(2 * a))); }; band(one, { rows: 46, cols: 6, wide: (k) => size(k) * 0.62, high: (k) => size(k) * 0.5, out: (k) => m(out(k)), holds, wraps: 2, runs: 9, dark: (k, x) => 1 - 0.5 * Math.abs(x) ** 2 }); }
  { const from = index.length; band((k) => m(C(k * 1.25)), { rows: 9, cols: 6, wide: (k) => size(Math.min(1, k)) * 1.1, high: (k) => size(Math.min(1, k)) * 0.75, out: (k) => m(out(Math.min(1, k))), holds }); shade.push(...index.splice(from)); }
  // The tuft below the ribbon, three locks that part a little.
  const end = C(1), down = unit(sub(C(1), C(0.97))); for (let s = 0; s < 3; s += 1) { const x = (s - 1) * 0.05; band((k) => m(add(add(end, down, k * 0.3), [x * (k + 0.2) * 1.5, 0, 0.02 * Math.sin(k * 3)])), { rows: 7, cols: 6, wide: (k) => 0.062 * Math.sin(Math.PI * clamp01(0.3 + 0.7 * k)) ** 0.8, high: (k) => 0.045 * Math.sin(Math.PI * clamp01(0.3 + 0.7 * k)) ** 0.8, out: () => m([0.3, 0, 1]), holds: () => 1, runs: 1, dark: (k) => mix(0.6, 1, k) }); }
  // The ribbon: a knot, two loops and two ends.
  const face = unit([0.35 * side, 0.12, 1]), X = unit(cross([0, 1, 0], face)), Y = unit(cross(face, X)), mid = m(add(end, [0.01, 0.0, 0.075])), piece = (line, wide, rows) => { const id = []; for (let i = 0; i <= rows; i += 1) { const k = i / rows, [x, y, z, tx, ty] = line(k), l = len(tx, ty) || 1, w = wide(k); for (const e of [-1, 0, 1]) { const q = [x - (ty / l) * w * e, y + (tx / l) * w * e, z - 0.018 * Math.abs(e)]; const p = add(add(add(mid, X, q[0]), Y, q[1]), face, q[2]); cloth.at.push(...p); cloth.normal.push(0, 0, 0); id.push(cloth.at.length / 3 - 1); } } for (let i = 0; i < rows; i += 1) for (let e = 0; e < 2; e += 1) { const a = id[i * 3 + e], b = a + 1, c = a + 3, d = c + 1; cloth.index.push(a, c, b, b, c, d); } };
  for (const w of [1, -1]) { piece((k) => { const a = k * TAU, r = 0.5 - 0.5 * Math.cos(a), x = w * 0.27 * r, y = 0.1 * r * 0.5 + 0.055 * Math.sin(a) * r ** 0.4; return [x, y, 0.012 + 0.075 * Math.sin(a) * r ** 0.5, w * 0.27 * 0.5 * Math.sin(a) + 1e-3 * w, 0.03]; }, (k) => 0.026 + 0.05 * (0.5 - 0.5 * Math.cos(k * TAU)) ** 0.8, 16); piece((k) => [w * (0.02 + 0.12 * k), -0.03 - 0.27 * k + 0.02 * Math.sin(k * 5), 0.01 + 0.02 * Math.sin(k * 6 + w), w * 0.12, -0.27], (k) => 0.03 + 0.024 * k, 7); }
  piece((k) => [0, mix(0.055, -0.06, k), 0.05 + 0.03 * Math.sin(Math.PI * k), 0, -1], () => 0.043, 6);
}
{ const n = new Float64Array(cloth.at.length); for (let i = 0; i < cloth.index.length; i += 3) { const [a, b, c] = cloth.index.slice(i, i + 3), g = (k) => cloth.at.slice(k * 3, k * 3 + 3), q = cross(sub(g(b), g(a)), sub(g(c), g(a))); for (const k of [a, b, c]) for (let x = 0; x < 3; x += 1) n[k * 3 + x] += q[x]; } for (let k = 0; k < n.length / 3; k += 1) unit([...n.slice(k * 3, k * 3 + 3)]).forEach((q, x) => { cloth.normal[k * 3 + x] = q; }); }

// Every triangle looks the way its corners' normals look.
let turned = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = index.slice(i, i + 3), g = (k, l) => l.slice(k * 3, k * 3 + 3), q = cross(sub(g(b, at), g(a, at)), sub(g(c, at), g(a, at))), n = add(add(g(a, normal), g(b, normal)), g(c, normal)); if (dot(q, n) < 0) { index[i + 1] = c; index[i + 2] = b; turned += 1; } } console.log(`${turned} triangles turned`);
const i16 = (v, s) => clamp(Math.round((v / s) * 32767), -32767, 32767), s8 = (v) => clamp(Math.round(v * 127), -127, 127), b8 = (v) => Math.round(255 * clamp01(v)), FAR = 2.6;
const file = await writeLists('indriya_hair.bin', { far: FAR, free: FREE, back: BACK, sheet: US * VS * 12, wraps: 18 }, [['at', Int16Array.from(at, (v) => i16(v, FAR))], ['normal', Int8Array.from(normal, s8)], ['along', Int8Array.from(along, s8)], ['uv', Int16Array.from(uv, (v) => i16(v, 18))], ['look', Uint8Array.from(look, b8)], ['hold', Uint8Array.from(hold, b8)], ['index', Uint16Array.from(index)], ['shade', Uint16Array.from(shade)], ['cloth', Int16Array.from(cloth.at, (v) => i16(v, FAR))], ['clothNormal', Int8Array.from(cloth.normal, s8)], ['clothIndex', Uint16Array.from(cloth.index)]]);
console.log(`indriya_hair.bin ${(file.length / 1024).toFixed(0)} KB: ${at.length / 3} corners, ${index.length / 3} triangles, ${shade.length / 3} for the shadow; ribbons ${cloth.index.length / 3}`);
