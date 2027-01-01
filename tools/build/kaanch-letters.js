#!/usr/bin/env node
/**
 * Makes the glass letters of "Blends" out of the letters of the 3D font (app/lib/fonts/letters-3d.json).
 *
 *   node tools/build/kaanch-letters.js     writes app/assets/textures/kaanch_letters.bin
 *
 * A letter is a thick rounded solid: its outline made fatter, drawn out in depth, every edge round. All lengths are in heights of a capital: a letter stands on
 * y = 0 and is 1 high, x = 0 is its left side, z = 0 its middle. For each letter there are kept a net (a fine and a light one) and the distance to its outline as a
 * small picture of numbers, by which the glass works out where a ray leaves it (app/src/builders/kaanch-kaanch.js). For each pair that melts there is one more net,
 * of both letters grown together; every corner of it also knows where it lay just before they grew together.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
import { ROOT } from '../lib/paths.js';
import { writeLists } from './kaanch-file.js';

/** Fatter by this, half as deep as this, edges as round as this, grown together over this; how far two that melt run into each other. */
export const FAT = 0.052, DEEP = 0.128, ROUND = 0.088, GROW = 0.075, INTO = 0.012;
const PITCH = 1 / 96, EDGE = 20, PAIRS = ['BL', 'CR', 'FL', 'FR', 'GR', 'PL', 'SN', 'ST', 'TR'], REST = 'OCKABGPESTNI';
const { unitsPerEm, glyphs } = JSON.parse(await fs.readFile(path.join(ROOT, 'app/lib/fonts/letters-3d.json'), 'utf8')); void unitsPerEm;
const CAP = 714, S = 1 / (CAP * (1 + 2 * FAT));

function outline(ch) {
  const segs = []; let at = [0, 0], from = at; const go = (p) => { if (Math.hypot(p[0] - at[0], p[1] - at[1]) > 1e-6) segs.push([at, p]); at = p; }, P = (x, y) => [x / CAP, -y / CAP];
  for (const [k, ...n] of glyphs[ch].commands) {
    if (k === 'M') { at = P(...n); from = at; } else if (k === 'L') go(P(...n)); else if (k === 'Z') go(from);
    else { const a = at, b = P(n[0], n[1]), c = P(n[2], n[3]), d = k === 'C' ? P(n[4], n[5]) : null; for (let i = 1; i <= 8; i += 1) { const t = i / 8, u = 1 - t; go(d ? [0, 1].map((q) => u ** 3 * a[q] + 3 * u * u * t * b[q] + 3 * u * t * t * c[q] + t ** 3 * d[q]) : [0, 1].map((q) => u * u * a[q] + 2 * u * t * b[q] + t * t * c[q])); } }
  }
  return segs;
}
/** Distance to the outline of the plain letter: below 0 inside. */
function away(segs, x, y) {
  let best = 9, turns = 0; for (const [a, b] of segs) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); if (d < best) best = d; if ((a[1] <= y) !== (b[1] <= y)) { const X = a[0] + ((y - a[1]) / dy) * dx; if (X > x) turns += b[1] > a[1] ? 1 : -1; } } return turns ? -best : best;
}
const letters = {};
for (const ch of new Set([...PAIRS.join(''), ...REST])) {
  const segs = outline(ch), xs = segs.flat().map((p) => p[0]), x0 = Math.min(...xs) - FAT, wide = (Math.max(...xs) + FAT - x0) / (1 + 2 * FAT), W = Math.ceil(wide / PITCH) + EDGE * 2, H = Math.round(1 / PITCH) + EDGE * 2, d = new Float32Array(W * H);
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const x = (i + 0.5 - EDGE) * PITCH, y = (j + 0.5 - EDGE) * PITCH; d[j * W + i] = (away(segs, x * (1 + 2 * FAT) + x0, y * (1 + 2 * FAT) - FAT) - FAT) / (1 + 2 * FAT); }
  // A little softer: the ridge in the middle of a stroke and the sharp inner corners become round, as in poured glass.
  let s = d; for (let n = 0; n < 5; n += 1) { const o = s.slice(); for (let j = 1; j < H - 1; j += 1) for (let i = 1; i < W - 1; i += 1) { const k = j * W + i; o[k] = (4 * s[k] + 2 * (s[k - 1] + s[k + 1] + s[k - W] + s[k + W]) + s[k - W - 1] + s[k - W + 1] + s[k + W - 1] + s[k + W + 1]) / 16; } s = o; }
  letters[ch] = { wide, W, H, d: s, at: (x, y) => { const u = Math.max(0, Math.min(W - 1.001, x / PITCH + EDGE - 0.5)), v = Math.max(0, Math.min(H - 1.001, y / PITCH + EDGE - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * W + i, out = Math.hypot(Math.max(0, -(x + EDGE * PITCH), x - (W - EDGE) * PITCH), Math.max(0, -(y + EDGE * PITCH), y - (H - EDGE) * PITCH)); return (s[k] * (1 - a) + s[k + 1] * a) * (1 - b) + (s[k + W] * (1 - a) + s[k + W + 1] * a) * b + out; } };
}
const solid = (d, z) => { const a = d + ROUND, b = Math.abs(z) - DEEP + ROUND; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - ROUND; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k * (1 / 6); };
const slope = (f, p) => { const e = 0.004, g = [0, 1, 2].map((q) => { const a = [...p], b = [...p]; a[q] += e; b[q] -= e; return f(a) - f(b); }), l = Math.hypot(...g) || 1; return g.map((v) => v / l); };
const onto = (f, p, n = 5) => { let q = p; for (let i = 0; i < n; i += 1) { const d = f(q), g = slope(f, q); q = q.map((v, k) => v - g[k] * d); } return q; };

/** Surface nets: one corner in every cell the surface goes through. */
function net(f, lo, hi, c) {
  const n = lo.map((v, q) => Math.ceil((hi[q] - v) / c) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), id = (i, j, k) => (k * Y + j) * X + i, own = new Int32Array(X * Y * Z).fill(-1), P = [], I = [];
  for (let k = 0; k < Z; k += 1) for (let j = 0; j < Y; j += 1) for (let i = 0; i < X; i += 1) F[id(i, j, k)] = f([lo[0] + i * c, lo[1] + j * c, lo[2] + k * c]);
  for (let k = 0; k < Z - 1; k += 1) for (let j = 0; j < Y - 1; j += 1) for (let i = 0; i < X - 1; i += 1) {
    const s = [0, 0, 0]; let m = 0; for (let e = 0; e < 12; e += 1) { const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, a = [0, 0, 0]; a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = v; const b = [...a]; b[ax] = 1; const p = F[id(i + a[0], j + a[1], k + a[2])], q = F[id(i + b[0], j + b[1], k + b[2])]; if ((p < 0) !== (q < 0)) { const t = p / (p - q); for (let w = 0; w < 3; w += 1) s[w] += a[w] + (b[w] - a[w]) * t; m += 1; } }
    if (m) { own[id(i, j, k)] = P.length; P.push([lo[0] + (i + s[0] / m) * c, lo[1] + (j + s[1] / m) * c, lo[2] + (k + s[2] / m) * c]); }
  }
  for (let k = 1; k < Z - 1; k += 1) for (let j = 1; j < Y - 1; j += 1) for (let i = 1; i < X - 1; i += 1) for (let ax = 0; ax < 3; ax += 1) { const a = [i, j, k], b = [i, j, k]; b[ax] += 1; const p = F[id(...a)], q = F[id(...b)]; if ((p < 0) === (q < 0)) continue; const u = (ax + 1) % 3, v = (ax + 2) % 3, at = (x, y) => { const e = [i, j, k]; e[u] -= x; e[v] -= y; return own[id(...e)]; }, [A, B, C, D] = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)]; if (p < 0) I.push(A, B, C, A, C, D); else I.push(A, C, B, A, D, C); }
  return { P, I };
}
await MeshoptSimplifier.ready;
/** The same surface with `many` triangles: fewer where it is flat. */
function lighter(f, { P, I }, many) {
  const at = Float32Array.from(P.flat()), N = Float32Array.from(P.flatMap((p) => slope(f, p))), [idx] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(I), at, 3, N, 3, [0.35, 0.35, 0.35], null, many * 3, 1, []), used = new Map(), out = []; const J = Array.from(idx, (v) => { if (!used.has(v)) { used.set(v, out.length); out.push(P[v]); } return used.get(v); }); return { P: out, I: J };
}
const arrays = [], head = { pitch: PITCH, edge: EDGE, deep: DEEP, round: ROUND, grow: GROW, letters: {}, pairs: {} }, i16 = (v, s) => Math.max(-32767, Math.min(32767, Math.round((v / s) * 32767))), keep = (n, l) => arrays.push([n, l]);
const lay = (n, m, f, was = null) => { const P = m.P.map((p) => onto(f, p)), N = P.map((p) => slope(f, p)); keep(`${n}:at`, Int16Array.from(P.flat(), (v) => i16(v, 4))); keep(`${n}:normal`, Int8Array.from(N.flat(), (v) => Math.round(v * 127))); keep(`${n}:index`, Uint16Array.from(m.I)); if (was) { const Q = P.map((p) => onto(was, p)); keep(`${n}:was`, Int16Array.from(Q.flat(), (v) => i16(v, 4))); keep(`${n}:wasN`, Int8Array.from(Q.flatMap((p) => slope(was, p)), (v) => Math.round(v * 127))); } return m.I.length / 3; };
for (const [ch, L] of Object.entries(letters)) {
  const f = ([x, y, z]) => solid(L.at(x, y), z), full = net(f, [-0.05, -0.05, -DEEP - 0.05], [L.wide + 0.05, 1.05, DEEP + 0.05], 0.02), a = lay(`${ch}:fine`, lighter(f, full, 2600), f), b = lay(`${ch}:light`, lighter(f, full, 900), f);
  keep(`${ch}:far`, Int16Array.from(L.d, (v) => i16(v, 1))); head.letters[ch] = { wide: L.wide, W: L.W, H: L.H }; console.log(`${ch}: ${full.I.length / 3} -> ${a} / ${b} triangles`);
}
/** How near two letters come at any height when the second begins at `x`. */
const apart = (A, B) => { let least = 9; for (let j = 0; j <= 100; j += 1) { const y = j / 100; let r = -9, l = 9; for (let i = -4; i < 140; i += 1) { const x = i / 100; if (A.at(x, y) < 0) r = Math.max(r, x); if (B.at(x, y) < 0) l = Math.min(l, x); } for (let k = -3; k <= 3; k += 1) void k; if (r > -9 && l < 9) least = Math.min(least, l - r); } return least; };
for (const pair of PAIRS) {
  const [A, B] = [...pair].map((c) => letters[c]), x = -apart(A, B) - INTO, hard = ([X, y, z]) => Math.min(solid(A.at(X, y), z), solid(B.at(X - x, y), z)), soft = ([X, y, z]) => smin(solid(A.at(X, y), z), solid(B.at(X - x, y), z), GROW), full = net(soft, [-0.05, -0.05, -DEEP - 0.05], [x + B.wide + 0.05, 1.05, DEEP + 0.05], 0.02), n = lay(pair, lighter(soft, full, 5200), soft, hard);
  lay(`${pair}:light`, lighter(soft, full, 2200), soft); /* for the boards of the game, where a pair is small */
  head.pairs[pair] = { x, wide: x + B.wide }; console.log(`${pair}: second at ${x.toFixed(3)}, ${full.I.length / 3} -> ${n} triangles`);
}
/** The room to leave between any two letters of a word is worked out from their outlines, too: [what stands before][what follows]. */
head.next = {}; for (const w of ['BLOCK', 'CRAB', 'FLAG', 'FROG', 'GRAPES', 'PLATE', 'SNAKE', 'STONE', 'TRAIN']) for (let i = 1; i < w.length - 1; i += 1) head.next[w.slice(i, i + 2)] = -apart(letters[w[i]], letters[w[i + 1]]);
const file = await writeLists('kaanch_letters.bin', head, arrays); console.log(`kaanch_letters.bin ${(file.length / 1024).toFixed(0)} KB`);
