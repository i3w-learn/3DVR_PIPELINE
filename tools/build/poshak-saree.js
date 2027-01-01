#!/usr/bin/env node
/**
 * The silk saree of "Our clothes": six yards with a gold border, on mother and on the line.
 *
 *   node tools/build/poshak-saree.js        writes poshak_saree.bin (worn), poshak_silk.bin (hung) and poshak_saree.webp into app/assets/textures
 *
 * WORN: round the hips and down to the feet, folded in pleats before; then once more round, up over the breast, in close folds over her left shoulder and
 * long down her back. HUNG: laid over the line, one half before and one behind. The cloth on the picture: 2.2 m long (the rich end last), 1.1 m wide.
 */
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';
import { add, clamp, clamp01, cross, len, limb, mix, noise, ramp, smooth, sub, unit } from './poshak-form.js';
import { BODIES, armOf, legOf, ringAt, ties, tube } from './poshak-measure.js';
import { P, calm, edgesOf, fall, normalsOf, openness } from './poshak-sew.js';
import { pack } from './poshak-cloth.js';

const B = BODIES.mother, LONG = 2.2, WIDE = 1.1, blank = () => ({ at: [], normal: [], hung: [], hungNormal: [], uv: [], open: [], bone: [], weight: [], index: [] }), IDLE = { hips: 0, chest: 1 };
const grid = (rows, cols, f) => { const at = [], uv = [], list = []; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const q = f(i / rows, j / cols); at.push(...q.p); uv.push(...q.uv); if (i < rows && j < cols) { const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1; list.push(a, c, b, b, c, c + 1); } } return { at: Float64Array.from(at), uv, list }; };
/** A smooth line through places. */
const along = (pts, k) => { const n = pts.length - 1, x = clamp(k * n, 0, n - 1e-6), i = Math.floor(x), t = x - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)]; return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)); };

/* ---------------------------------------------------------------- worn -- */

const TOP = 1.0, FOOT = 0.028;
/** The lower part: how far from the middle at a height and a turn (0 before, + to her left). */
function lower(y, a) {
  const k = clamp01((TOP - y) / (TOP - FOOT)), hipK = ramp(TOP, 0.84, y), [, w0, d0, c] = ringAt(B.rings, Math.max(y, 0.78)), ease = mix(0.012, 0.026, ramp(0.98, 0.86, y)), w = y > 0.82 ? w0 + ease : mix(ringAt(B.rings, 0.82)[1] + 0.026, 0.186, ramp(0.82, FOOT, y)), d = y > 0.82 ? d0 + ease : mix(ringAt(B.rings, 0.82)[2] + 0.026, 0.164, ramp(0.82, FOOT, y));
  // The pleats: seven, laid one over the other, a little to her left; they open towards the feet.
  const mid = 0.1, half = mix(0.3, 0.62, k ** 1.2), t = (a - mid) / half, on = ramp(1.06, 0.9, Math.abs(t)), n = 7, u = (t * 0.5 + 0.5) * n, f = u - Math.floor(u), saw = f < 0.78 ? smooth(f / 0.78) : 1 - smooth((f - 0.78) / 0.22), pleat = on * (0.006 + mix(0.004, 0.027, k ** 0.8) * saw + 0.022 * k ** 1.5 * (1 - t * t)) * smooth(k * 9);
  // Long slanting folds, drawn from her left hip round to the right foot.
  const slant = Math.sin((a * 4.2 + y * 7.2) + 0.7 * Math.sin(a * 2 + 1)) ** 3 * 0.0075 * (1 - on) * smooth(k * 3) * (1 - 0.35 * k); void hipK;
  const r = 1 / Math.hypot(Math.sin(a) / w, Math.cos(a) / d), R = r + pleat + slant + 0.004 * Math.sin(a * 9 + 2) * k * (1 - on); return [Math.sin(a) * R, y + 0.004 * Math.sin(a * 6 + 1) * ramp(0.8, 1, k) * (1 - on), Math.cos(a) * R + c];
}
const wear = blank();
{
  // More corners where the pleats are.
  const cols = 74, rows = 11, turns = []; { let sum = 0; const w = [], N = 600; for (let i = 0; i < N; i += 1) { const a = -Math.PI + (i / N) * Math.PI * 2; const v = Math.abs(a - 0.1) < 0.72 ? 3.3 : 1; w.push([a, sum]); sum += v; } w.push([Math.PI, sum]); for (let j = 0; j <= cols; j += 1) { const s = (j / cols) * sum; let i = 0; while (i < w.length - 2 && w[i + 1][1] < s) i += 1; turns.push(mix(w[i][0], w[i + 1][0], (s - w[i][1]) / Math.max(1e-6, w[i + 1][1] - w[i][1]))); } }
  // How far along the cloth each turn is, measured at the knee.
  const far = [0]; for (let j = 1; j <= cols; j += 1) far.push(far[j - 1] + len(...sub(lower(0.3, turns[j]), lower(0.3, turns[j - 1])))); const scale = 1.42 / Math.max(1.42, far[cols]);
  const g = grid(rows, cols, (v, u) => { const j = Math.round(u * cols), y = mix(FOOT, TOP + 0.004, v ** 1.05); return { p: lower(y, turns[j]), uv: [clamp01((0.02 + far[j] * scale) / LONG), clamp01((y - FOOT) / WIDE)] }; }); lay(g, (p) => { const k = B.tall / 1.06, side = Math.abs(p[0]) / 0.1, w = new Float32Array(15), leg = 0.42 * ramp(B.hip, B.knee, p[1]) * clamp01(side); w[p[0] > 0 ? 6 : 8] = leg; w[0] = 1 - leg; void k; return w; }, false);
}
{
  // The upper part, between two lines on her body: from her right side behind, across before, over the left shoulder and down behind.
  const HIGH = [[0.03, 0.985, -0.1], [-0.09, 0.995, -0.092], [-0.146, 1.03, -0.01], [-0.112, 1.115, 0.09], [-0.028, 1.205, 0.13], [0.047, 1.262, 0.084], [0.081, 1.302, 0.0], [0.078, 1.262, -0.072], [0.07, 1.14, -0.112], [0.062, 0.94, -0.137], [0.055, 0.72, -0.16], [0.05, 0.5, -0.172]], LOW = [[0.03, 0.955, -0.1], [-0.115, 0.89, -0.1], [-0.19, 0.85, 0.0], [-0.138, 0.87, 0.1], [0.012, 0.92, 0.128], [0.13, 1.04, 0.108], [0.158, 1.268, 0.005], [0.162, 1.215, -0.078], [0.186, 1.08, -0.122], [0.212, 0.9, -0.142], [0.226, 0.7, -0.158], [0.232, 0.48, -0.168]];
  const A = armOf(B, 1), shirt = (p) => Math.min(tube(B.rings, ...p) - 0.017 - 0.009 * ramp(0.02, 0.08, p[2]), limb(...p, A.S, A.elbow, 0.052, 0.048) - 0.004), lie = (p, up) => { let q = p; for (let i = 0; i < 9; i += 1) { const d = shirt(q) - up; if (d >= 0) break; const e = 0.002, g = unit([0, 1, 2].map((c) => { const a = [...q], b = [...q]; a[c] += e; b[c] -= e; return shirt(a) - shirt(b); })); q = add(q, g, -d); } return q; };
  const rows = 40, cols = 20, long = (() => { let l = 0; for (let i = 0; i < 60; i += 1) l += len(...sub(along(HIGH.map((p, k) => p.map((v, c) => (v + LOW[k][c]) / 2)), (i + 1) / 60), along(HIGH.map((p, k) => p.map((v, c) => (v + LOW[k][c]) / 2)), i / 60))); return l; })();
  const g = grid(rows, cols, (u, v) => { const a = along(HIGH, u), b = along(LOW, u), gather = Math.exp(-(((u - 0.555) / 0.17) ** 2)), after = ramp(0.6, 0.95, u), e = mix(v, v, gather); let p = add(a, sub(b, a), e); const n = 5, t = v * n, f = t - Math.floor(t), fold = (f < 0.75 ? smooth(f / 0.75) : 1 - smooth((f - 0.75) / 0.25)), deep = 0.005 + 0.016 * gather + 0.012 * after, soft = 0.006 * Math.sin(v * 9 + u * 5) * (1 - gather) * ramp(0.1, 0.3, u); p = lie(p, 0.006 + deep * fold * smooth(u * 5) + Math.max(0, soft)); if (after > 0) p = add(p, [0.012 * Math.sin(v * 15 + u * 3) * 0, 0, -1], after * (deep * fold + 0.014 * Math.sin(v * Math.PI))); const K = Math.min(n - 1, Math.floor(t)), q = K === n - 1 && t >= n ? 1 : t - K, show = Math.min(1 / n, (len(...sub(a, b)) * 1.15) / n / WIDE), seen = q < 0.75 ? (q / 0.75) * show : mix(show, 1 / n, (q - 0.75) / 0.25), w = K === n - 1 ? 1 - show * (1 - Math.min(1, q / 0.75)) : K / n + seen; return { p, uv: [clamp01(((LONG - long - 0.02) + long * u) / LONG), clamp01(1 - mix(0.004, 0.996, w))] }; });
  lay(g, (p) => { const w = ties(B, [clamp(p[0], -0.1, 0.1), p[1], p[2]], { sleeves: false }); if (p[2] < -0.05 && p[1] < B.shoulder[1] && p[0] > 0.02) { w.fill(0); w[1] = 1; } return w; }, true);
}
/** Puts a sheet into the file; `edge`: its two long edges and its end are turned under. */
function lay(g, tie, edge) {
  let n = normalsOf(g.at, g.list); { let out = 0; for (let i = 0; i < g.at.length; i += 3) out += g.at[i] * n[i] + (g.at[i + 2] - 0.0) * n[i + 2]; if (out < 0) { for (let i = 0; i < g.list.length; i += 3) { const b = g.list[i + 1]; g.list[i + 1] = g.list[i + 2]; g.list[i + 2] = b; } n = normalsOf(g.at, g.list); } } const o = openness(g.at, n, g.list, 0.02), base = wear.at.length / 3, many = g.at.length / 3; for (let i = 0; i < many; i += 1) put(P(g.at, i), P(n, i), [g.uv[i * 2], g.uv[i * 2 + 1]], o[i], tie(P(g.at, i))); for (const i of g.list) wear.index.push(base + i);
  if (!edge) return; const cols = 20, rows = many / (cols + 1) - 1, id = (i, j) => i * (cols + 1) + j, line = [...Array.from({ length: rows + 1 }, (_, i) => [id(i, 0), id(i, 1)]), ...Array.from({ length: cols }, (_, j) => [id(rows, j + 1), id(rows - 1, j + 1)]), ...Array.from({ length: rows }, (_, i) => [id(rows - 1 - i, cols), id(rows - 1 - i, cols - 1)])]; let last = null;
  for (const [i, inner] of line) { const p = P(g.at, i), m = P(n, i), d = unit(sub(p, P(g.at, inner))), uv = [g.uv[i * 2], g.uv[i * 2 + 1]], w = tie(p), a = put(add(p, m, 0.0002), unit(add(m, d, 0.8)), uv, o[i], w), b = put(add(p, m, -0.004), unit(add(m.map((v) => -v), d, 0.8)), uv, 0.6, w); if (last) wear.index.push(last[0], last[1], a, a, last[1], b); last = [a, b]; }
}
function put(p, n, uv, o, w) { wear.at.push(...p); wear.normal.push(...n); wear.hung.push(...p); wear.hungNormal.push(...n); wear.uv.push(...uv); wear.open.push(o, o); const e = [...w].map((v, k) => [k, v]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, b) => a + b[1], 0) || 1; for (const [k, v] of e) { wear.bone.push(k); wear.weight.push(v / s); } return wear.at.length / 3 - 1; }
// Every triangle looks out of her.
for (let i = 0; i < wear.index.length; i += 3) { const [a, b, c] = wear.index.slice(i, i + 3), q = cross(sub(P(wear.at, b), P(wear.at, a)), sub(P(wear.at, c), P(wear.at, a))), n = add(add(P(wear.normal, a), P(wear.normal, b)), P(wear.normal, c)); if (q[0] * n[0] + q[1] * n[1] + q[2] * n[2] < 0) { wear.index[i + 1] = c; wear.index[i + 2] = b; } }
/** The long end hangs free behind: how much, for each corner, is told by its place on the cloth (u). */
{ const f = await pack('saree', { body: 'mother', rope: 0, pegs: [], size: [LONG, WIDE], free: [0.68, 1] }, wear); console.log(`saree: ${wear.at.length / 3} corners, ${wear.index.length / 3} triangles, ${(f.length / 1024).toFixed(0)} KB`); }

/* ------------------------------------------------------------ on the line -- */

{
  const L = 1.24, before = 0.62, behind = 0.44, cols = 64, rows = 48, whole = before + behind, g = grid(rows, cols, (v, u) => { const s = v * whole, y = s < before ? -(before - s) : -(s - before), z = s < before ? 0.006 : -0.006; return { p: [(u - 0.5) * L, y, z], uv: [clamp01((LONG - L + u * L - 0.004) / LONG), clamp01(0.004 + s / WIDE * 0.96)] }; }), edges = edgesOf(g), rest = edges.map(([a, b]) => len(...sub(P(g.at, a), P(g.at, b)))), hold = new Map(), pegs = [-0.56, -0.2, 0.2, 0.56], top = Math.round((before / whole) * rows);
  for (let j = 0; j <= cols; j += 1) { const x = (j / cols - 0.5) * L, near = Math.min(...pegs.map((p) => Math.abs(x - p))); const sag = -0.012 * (1 - ((Math.abs(x) % 0.38) / 0.19 - 1) ** 2) * 0; if (near < 0.03) for (const r of [top - 1, top, top + 1]) { const i = r * (cols + 1) + j, q = P(g.at, i); hold.set(i, [q[0] * 0.93, q[1] + sag, q[2] * 0.6]); } }
  const pairs = []; for (let r = 0; r <= rows; r += 1) { const s = (r / rows) * whole; if (s >= before - 0.02) continue; const y = before - s; if (y > behind) continue; const r2 = Math.round(((before + y) / whole) * rows); for (let j = 0; j <= cols; j += 1) pairs.push([r * (cols + 1) + j, r2 * (cols + 1) + j, 0.012]); }
  fall(g, { edges, rest, stiff: 0.1, hold, pairs, steps: 2200, drag: 0.99, push: (p, t) => { const k = 1 - smooth(t * 1.2); return [0, 0, k * 4.2 * Math.sin(p[0] * 31 + 1 + p[1] * 3) + k * 2.6 * Math.sin(p[0] * 13)]; } }); calm(g, 1, 0.3);
  const n = normalsOf(g.at, g.list), o = openness(g.at, n, g.list, 0.03), O = blank(), put2 = (i) => { const p = P(g.at, i), m = P(n, i); O.at.push(...p); O.hung.push(...p); O.normal.push(...m); O.hungNormal.push(...m); O.uv.push(g.uv[i * 2], g.uv[i * 2 + 1]); O.open.push(o[i], o[i]); O.bone.push(0, 0, 0, 0); O.weight.push(1, 0, 0, 0); return O.at.length / 3 - 1; };
  // Every second corner of the fine net is enough.
  const R = rows / 2, K = cols, map = new Map(), id = (r, c) => { const i = r * 2 * (cols + 1) + c; if (!map.has(i)) map.set(i, put2(i)); return map.get(i); }; for (let r = 0; r < R; r += 1) for (let c = 0; c < K; c += 1) { const a = id(r, c), b = id(r, c + 1), d = id(r + 1, c), e = id(r + 1, c + 1); O.index.push(a, b, d, b, e, d); }
  for (let i = 0; i < O.index.length; i += 3) { const [a, b, c] = O.index.slice(i, i + 3), q = cross(sub(P(O.at, b), P(O.at, a)), sub(P(O.at, c), P(O.at, a))), m = P(O.normal, a); if (q[0] * m[0] + q[1] * m[1] + q[2] * m[2] < 0) { O.index[i + 1] = c; O.index[i + 2] = b; } }
  // The front looks to the child.
  { let z = 0; for (let i = 0; i < O.at.length / 3; i += 1) if (O.at[i * 3 + 1] < -0.1 && O.uv[i * 2 + 1] < 0.4) z += O.normal[i * 3 + 2]; if (z < 0) { O.normal = O.normal.map((v) => -v); O.hungNormal = O.hungNormal.map((v) => -v); for (let i = 0; i < O.index.length; i += 3) { const b = O.index[i + 1]; O.index[i + 1] = O.index[i + 2]; O.index[i + 2] = b; } } }
  const f = await pack('silk', { body: 'mother', rope: 0, pegs: pegs.map((x) => [x * 0.93, 0]), size: [LONG, WIDE], print: 'saree' }, O); console.log(`silk: ${O.at.length / 3} corners, ${O.index.length / 3} triangles, ${(f.length / 1024).toFixed(0)} KB`);
}

/* ------------------------------------------------------------ the picture -- */

const hex = (h) => { const n = Number.parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255); }, blend = (a, b, k) => { const c = clamp01(k); return a.map((v, i) => mix(v, b[i], c)); }, times = (a, k) => a.map((v) => v * k), band = (d, a, b, s = 0.0008) => ramp(a - s, a + s, d) * (1 - ramp(b - s, b + s, d));
const SILK = hex('#c2184f'), DEEP = hex('#8e0f3c'), GOLD = hex('#f2bd48'), PALE = hex('#ffe39a'), GREEN = hex('#0f6a4d');
const paisley = (x, y, r) => { const a = Math.hypot(x, y) - r, b = Math.hypot(x - r * 0.55, y - r * 0.95) - r * 0.62; let d = Math.min(a, Math.max(b, -(Math.hypot(x - r * 1.05, y - r * 1.15) - r * 0.72))); d = Math.min(d, Math.max(Math.abs(x - r * 0.35 - y * 0.12) - r * 0.4, Math.abs(y - r * 0.6) - r * 0.5)); return d; };
const W = 2048, H = 1024, out = Buffer.alloc(W * H * 3); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
  const x = ((i + 0.5) / W) * LONG, y = (1 - (j + 0.5) / H) * WIDE, wire = 0.88 + 0.2 * Math.abs(Math.sin(y * 3300)) * (0.8 + 0.2 * Math.sin(x * 2100)), gold = times(GOLD, wire), e = Math.min(y, WIDE - y), end = LONG - x; let c = times(SILK, 0.93 + 0.12 * noise(x * 40, y * 900, 1) + 0.05 * noise(x * 900, y * 40, 2));
  // Small gold flowers over the field.
  { const S = 0.075, r = Math.round(y / S), off = r % 2 ? 0.5 : 0, k = Math.round(x / S - off), X = x - (k + off) * S, Y = y - r * S, l = Math.hypot(X, Y), a = Math.atan2(Y, X), p = 0.0088 * (0.6 + 0.4 * Math.abs(Math.cos(a * 3))); c = blend(c, gold, 1 - ramp(p - 0.0006, p + 0.0006, l)); c = blend(c, GREEN, 1 - ramp(0.0022, 0.003, l)); }
  // The rich end: broad bands of gold with paisleys between.
  if (end < 0.46) { const q = end; c = times(DEEP, 0.95 + 0.1 * noise(x * 40, y * 900, 1)); for (const [a, b] of [[0.015, 0.05], [0.062, 0.07], [0.2, 0.215], [0.225, 0.262], [0.272, 0.287], [0.425, 0.433], [0.442, 0.458]]) c = blend(c, gold, band(q, a, b)); const dia = (m, h, s) => { const Y = ((y / s) % 1 + 1) % 1 - 0.5, d = Math.abs(q - m) / h + Math.abs(Y) * 2; return d; }; c = blend(c, DEEP, (1 - ramp(0.5, 0.56, dia(0.0325, 0.0165, 0.034))) * band(q, 0.016, 0.049)); c = blend(c, GREEN, (1 - ramp(0.5, 0.56, dia(0.2435, 0.017, 0.037))) * band(q, 0.226, 0.261));
    for (const [m, s] of [[0.128, 1], [0.348, -1]]) { const S = 0.092, k = Math.round(y / S), Y = y - k * S, X = (q - m) * s; const d = paisley(Y * 0.95, X + 0.016, 0.0235); c = blend(c, gold, 1 - ramp(-0.0006, 0.0006, d)); c = blend(c, DEEP, band(-d, 0.004, 0.0062)); c = blend(c, GREEN, 1 - ramp(0.0068, 0.0078, Math.hypot(Y, X + 0.016))); c = blend(c, PALE, 1 - ramp(0.003, 0.004, Math.hypot(Y, X + 0.016))); } }
  // The border: gold with a row of temples standing on it.
  { const S = 0.03, k = Math.abs(((x / S) % 1 + 1) % 1 - 0.5) * 2, tooth = 0.078 + 0.024 * (1 - k); c = blend(c, gold, 1 - ramp(tooth - 0.0006, tooth + 0.0006, e)); if (e < 0.078) { c = blend(c, GREEN, band(e, 0.0085, 0.0125) + band(e, 0.0595, 0.0635)); const V = 0.0178 * Math.sin((x / 0.043) * Math.PI) * 0.62, m = e - 0.036; c = blend(c, DEEP, (1 - ramp(0.0012, 0.0022, Math.abs(m - V))) * band(e, 0.014, 0.058)); const n = Math.round(x / 0.043 - 0.5) + 0.5, X = x - n * 0.043, Y = m + (Math.round(n - 0.5) % 2 ? -1 : 1) * 0.0075, a = Math.atan2(Y, X), l = Math.hypot(X, Y), p = 0.0098 * (0.62 + 0.38 * Math.abs(Math.cos(a * 2.5))); c = blend(c, SILK, (1 - ramp(p - 0.0007, p + 0.0007, l)) * band(e, 0.014, 0.058)); c = blend(c, PALE, 1 - ramp(0.0026, 0.0034, l)); } }
  for (let q = 0; q < 3; q += 1) out[(j * W + i) * 3 + q] = Math.round(clamp01(c[q]) * 255);
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 84 }).toFile(path.join(TEXTURES_DIR, 'poshak_saree.webp')); void legOf; void IDLE;
