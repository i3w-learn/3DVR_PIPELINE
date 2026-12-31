// What every animal of "Animals of the hot desert and the cold snow" needs while it is kneaded (yatra-shapes.js, yatra-paws.js, yatra-birds.js): a head with
// directions of its own, the opening of an eye, soft waves that are always the same, and how a finished shape is written down.
import fs from 'node:fs/promises';
import path from 'node:path';
import { TEXTURES_DIR } from '../lib/paths.js';
import { clamp01, hex, packed } from './yatra-clay.js';

export const SIDES = [['L', 1], ['R', -1]], flip = (p, s) => [p[0] * s, ...p.slice(1)], len = Math.hypot, unit = (v) => { const l = len(...v); return v.map((q) => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], r4 = (v) => Math.round(v * 1e4) / 1e4;
export const quick = Number(process.env.H ?? 0);
export async function write(name, made, marks) {
  made.head.marks = marks; const file = packed(made); await fs.writeFile(path.join(TEXTURES_DIR, `yatra_${name}.bin`), file); console.log(name, made.head.corners, 'corners', made.head.faces, 'triangles', made.head.low, 'far', `${Math.round(file.length / 1024)} KB`, made.off.map((v) => v.toFixed(4)).join(' '));
}
/** A soft way through points of a leaf. */
export const line = (l, n = 4) => { const out = []; for (let i = 0; i < l.length - 1; i += 1) for (let q = 0; q < n; q += 1) { const t = q / n, p0 = l[Math.max(0, i - 1)], p1 = l[i], p2 = l[i + 1], p3 = l[Math.min(l.length - 1, i + 2)]; out.push(p1.map((v, k) => 0.5 * (2 * v + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t * t + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * t ** 3))); } out.push(l.at(-1)); return out; };
/** Soft waves, always the same: a number about 0. */
export const waves = (x, y, z) => Math.sin(x * 9 + 2.1 * Math.sin(y * 7 + z * 3)) * Math.sin(y * 8 - 1.7 * Math.sin(z * 6)) * 0.5 + 0.5 * Math.sin(z * 11 + 1.9 * Math.sin(x * 13 + y * 9)) * Math.sin(y * 13 + z * 4);
export const near = (p, c, r) => Math.exp(-(((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2) / (r * r)));
export const colours = (list) => Object.fromEntries(Object.entries(list).map(([k, v]) => [k, hex(v)]));

/**
 * The head has directions of its own: `a` along the face from the back of the skull to the nose, `b` up out of the brow, x to its
 * left. `at(x, b, a)` gives the place in the animal. It hangs forward and down by `down`.
 */
export function headFrame([, y0, z0], down, k) { const c = Math.cos(down), s = Math.sin(down), A = [0, -s, c], U = [0, c, s]; return { k, A, U, at: (x, b, a) => [x * k, y0 + (a * A[1] + b * U[1]) * k, z0 + (a * A[2] + b * U[2]) * k], from: (x, y, z) => [x / k, ((y - y0) * U[1] + (z - z0) * U[2]) / k, ((y - y0) * A[1] + (z - z0) * A[2]) / k], dir: (x, b, a) => [x, b * U[1] + a * A[1], b * U[2] + a * A[2]], turn: [down, 0, 0] }; }
/** The opening between the lids, like an almond (`round`: how round instead, 0.5 a circle), and the room for the ball behind it. `e`: { at, out, up, right, ball, half, high, low, round }. */
/** It is cut a little wider than the lids are painted, so that the paint and not the net draws their edge. */
export const wider = (e) => ({ ...e, half: e.half * 1.07, high: e.high * 1.12, low: e.low * 1.13 });
/** `bevel`: how softly the opening widens towards the light, where the face stands higher than the eye. */
export const lidHole = (e0, s, bevel = 0, e = wider(e0)) => (X, y, z) => { const x = X * s, p = [x - e.at[0], y - e.at[1], z - e.at[2]], l = dot(p, e.right), u = dot(p, e.up), o = dot(p, e.out); if (o < -0.6 * e.ball) return 9; const a = clamp01(Math.abs(l) / e.half), rim = e.round ? (u > 0 ? e.high : e.low) * (1 - a ** 2) ** e.round : u > 0 ? e.high * (1 - a ** 2.1) ** 0.72 : e.low * (1 - a ** 2) ** 0.8, q = Math.abs(l) > e.half ? len(Math.abs(l) - e.half, u) : Math.abs(u) - rim; return (q - bevel * Math.max(0, o - 0.52 * e.ball)) * (0.8 - 0.2 * Math.min(1, bevel)); };
export const eyeOf = (at, out, k, { ball: r, half, high, low, round = 0 }) => { const o = unit(out), right = unit(cross([0, 1, 0], o)), up = cross(o, right); return { at, out: o, up, right, ball: r * k, half: half * k, high: high * k, low: low * k, round }; };
export const eyeMarks = (e) => ({ at: e.at.map(r4), out: e.out.map(r4), up: e.up.map(r4), right: e.right.map(r4), ball: r4(e.ball), half: r4(e.half), high: r4(e.high), low: r4(e.low), ...(e.round ? { round: e.round } : {}) });
