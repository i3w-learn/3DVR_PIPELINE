#!/usr/bin/env node
/**
 * How the tower of blocks in "My toys" falls when the puppy's tail meets it: worked out once, with real weight, edges and friction.
 *
 *   node tools/build/pitara-girna.js        writes app/assets/textures/pitara_girna.bin
 *
 * Wooden cubes stand one on another, each put down a little out of line, as a child does it. A soft push from behind meets the third; from then on only
 * weight and contact move them: corners, edges and faces of one block press into the skin of another (a stiff spring with rub), 4000 steps a second.
 */



import { writeLists } from './pitara-form.js';

const A = 0.130, H = A / 2, N = 4, G = 9.81, STEP = 1 / 4000, RATE = 60, LONG = 2.2, K = 2600, DAMP = 5.5, RUB = 0.5, M = 0.42, I = (M * A * A) / 6;
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], unit = (q) => { const l = Math.hypot(...q); return q.map((v) => v / l); };
const rot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; }, back = (q, v) => rot([-q[0], -q[1], -q[2], q[3]], v), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Where the blocks stand before (the same numbers place them in the play). */
export const TOWER = [[0, 0, 0.10], [0.007, -0.004, -0.13], [-0.006, 0.006, 0.17], [0.005, 0.002, -0.06]];
const B = TOWER.map(([x, z, turn], i) => ({ p: [x, H + i * A, z], v: [0, 0, 0], q: [0, Math.sin(turn / 2), 0, Math.cos(turn / 2)], w: [0, 0, 0] }));
const pts = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) { const e = 0.985; pts.push([x * H * e, y * H * e, z * H * e]); }
const F = B.map(() => [[0, 0, 0], [0, 0, 0]]), force = (i, r, f) => { const c = cross(r, f); for (let k = 0; k < 3; k += 1) { F[i][0][k] += f[k]; F[i][1][k] += c[k]; } }, speed = (b, r) => { const c = cross(b.w, r); return [b.v[0] + c[0], b.v[1] + c[1], b.v[2] + c[2]]; };
const press = (i, r, n, deep, v, share = 1) => { const vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], fn = Math.max(0, K * deep - DAMP * vn) * share, t = [v[0] - vn * n[0], v[1] - vn * n[1], v[2] - vn * n[2]], l = Math.hypot(...t), fr = Math.min(RUB * fn, l * 6) / (l || 1); const f = n.map((q, k) => q * fn - t[k] * fr); force(i, r, f); return f; };
/** The rails of the train lie before the tower (`z` from its middle): a block that comes to rest on them lies on their tops. */
const RAIL = 0.46 - 0.17, floor = (z) => (Math.abs(z - RAIL) < 0.057 ? 0.0188 : 0);
const out = [], steps = Math.round(LONG / STEP), every = Math.round(1 / RATE / STEP);
for (let s = 0; s <= steps; s += 1) {
  if (s % every === 0) for (const b of B) out.push(...b.p, ...b.q); const t = s * STEP; for (const f of F) { f[0].fill(0); f[1].fill(0); f[0][1] = -M * G; }
  // The tail: a soft stroke from behind, at the third block, towards the child; the two lowest stay where they are.
  if (t < 0.10) { force(2, [0, 0.02, -H], [-1.2, 0, 2.0]); force(3, [0, -0.04, 0], [-0.8, 0, 0]); }
  B.forEach((b, i) => { for (const l of pts) { const r = rot(b.q, l), y = b.p[1] + r[1] - floor(b.p[2] + r[2]); if (y < 0) press(i, r, [0, 1, 0], -y, speed(b, r)); } });
  for (let i = 0; i < N; i += 1) for (let j = 0; j < N; j += 1) { if (i === j) continue; const a = B[i], b = B[j]; if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) > A * 1.75) continue; for (const l of pts) { const r = rot(a.q, l), w = [a.p[0] + r[0], a.p[1] + r[1], a.p[2] + r[2]], q = back(b.q, [w[0] - b.p[0], w[1] - b.p[1], w[2] - b.p[2]]), d = q.map((v) => H - Math.abs(v)); if (d[0] <= 0 || d[1] <= 0 || d[2] <= 0) continue; const k = d[0] < d[1] ? (d[0] < d[2] ? 0 : 2) : d[1] < d[2] ? 1 : 2, n0 = [0, 0, 0]; n0[k] = Math.sign(q[k]) || 1; const n = rot(b.q, n0), rb = [w[0] - b.p[0], w[1] - b.p[1], w[2] - b.p[2]], va = speed(a, r), vb = speed(b, rb), f = press(i, r, n, d[k], va.map((v, m) => v - vb[m]), 0.5); force(j, rb, f.map((v) => -v)); } }
  B.forEach((b, i) => { for (let k = 0; k < 3; k += 1) { b.v[k] += (F[i][0][k] / M) * STEP; b.w[k] += (F[i][1][k] / I) * STEP; b.v[k] *= 1 - 0.25 * STEP; b.w[k] *= 1 - 0.9 * STEP; b.p[k] += b.v[k] * STEP; } const dq = mul([b.w[0], b.w[1], b.w[2], 0], b.q); b.q = unit(b.q.map((v, k) => v + 0.5 * STEP * dq[k])); });
}
// The last quarter of a second runs out softly, so nothing trembles at rest.
const n = N * 7, rows = out.length / n, soft = Math.round(RATE * 0.3); for (let r = rows - soft; r < rows; r += 1) for (let c = 0; c < n; c += 1) { const k = (r - (rows - soft)) / soft; out[r * n + c] = out[r * n + c] * (1 - k) + out[(rows - 1) * n + c] * k; }
if (process.argv[1]?.endsWith('pitara-girna.js')) {
  for (const t of [0, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 1.1, 1.5, 2.2]) { const r = Math.min(rows - 1, Math.round(t * RATE)); console.log(t.toFixed(2), B.map((_, i) => out.slice(r * n + i * 7, r * n + i * 7 + 3).map((v) => (v * 100).toFixed(1).padStart(6)).join(' ')).join('  |  ')); }
  await writeLists('pitara_girna.bin', { blocks: N, rate: RATE }, [['path', Float32Array.from(out)]]); console.log(`pitara_girna.bin ${rows} pictures of ${N} blocks`);
}
