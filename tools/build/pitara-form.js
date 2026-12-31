/**
 * How the round things of "My toys" are shaped before they are nets (tools/build/pitara-*.js): solids as numbers (how far a point is from the skin, below 0
 * inside), that melt into each other; the net over such a solid, thinned where it is smooth; and the file of numbers the play reads.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
import { TEXTURES_DIR } from '../lib/paths.js';

await MeshoptSimplifier.ready;
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
export const len = (...v) => Math.hypot(...v), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = (a) => { const l = len(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const hash = (i, j = 0, k = 0) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), at = (a, b, c) => hash(i + a, j + b, k + c); return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w); };
/** Two solids melt into one over `k`; `cut` takes the second out of the first. */
export const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, cut = (a, b, k) => -melt(-a, b, k);
export const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; };
/** An egg with flatter sides: `n` 2 is an egg, more is nearer to a box. */
export const pillow = (x, y, z, c, r, n) => { const a = Math.abs(x - c[0]) / r[0] + 1e-6, b = Math.abs(y - c[1]) / r[1] + 1e-6, d = Math.abs(z - c[2]) / r[2] + 1e-6, s = a ** n + b ** n + d ** n, f = s ** (1 / n), g = s ** (1 / n - 1), q = Math.sqrt((g * a ** (n - 1) / r[0]) ** 2 + (g * b ** (n - 1) / r[1]) ** 2 + (g * d ** (n - 1) / r[2]) ** 2); return (f - 1) / Math.max(q, 1e-6); };
/** A round limb from `a` to `b`, thicker at one end. */
export const limb = (x, y, z, a, b, ra, rb) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp01((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz)); return Math.sqrt((px - vx * t) ** 2 + (py - vy * t) ** 2 + (pz - vz * t) ** 2) - (ra + (rb - ra) * t); };
export const slope = (f, [x, y, z], e = 0.0025) => unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
export const openness = (f, p, n, size = 1) => { let o = 0; for (const [d, w] of [[0.02, 0.3], [0.05, 0.3], [0.1, 0.25], [0.2, 0.15]]) o += w * clamp01(f(...add(p, n, d * size)) / (d * size)); return o; };

/** The surface of a solid as triangles: one corner in each small cube that it goes through, laid onto it. */
export function surface(f, low, high, h) {
  const n = low.map((l, i) => Math.ceil((high[i] - l) / h) + 1), [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i, at = [], own = new Int32Array(nx * ny * nz).fill(-1), list = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) v[id(i, j, k)] = f(low[0] + i * h, low[1] + j * h, low[2] + k * h);
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) { const c = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => v[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]); let inside = 0; for (const q of c) if (q < 0) inside += 1; if (!inside || inside === 8) continue; let sx = 0, sy = 0, sz = 0, m = 0; for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += mix(a & 1, b & 1, t); sy += mix((a >> 1) & 1, (b >> 1) & 1, t); sz += mix(a >> 2, b >> 2, t); m += 1; } own[id(i, j, k)] = at.length / 3; at.push(low[0] + (i + sx / m) * h, low[1] + (j + sy / m) * h, low[2] + (k + sz / m) * h); }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) list.push(a, c, b, a, d, c); else list.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) { const s = v[id(i, j, k)] < 0; if (s !== v[id(i + 1, j, k)] < 0) quad(own[id(i, j - 1, k - 1)], own[id(i, j, k - 1)], own[id(i, j, k)], own[id(i, j - 1, k)], !s); if (s !== v[id(i, j + 1, k)] < 0) quad(own[id(i - 1, j, k - 1)], own[id(i - 1, j, k)], own[id(i, j, k)], own[id(i, j, k - 1)], !s); if (s !== v[id(i, j, k + 1)] < 0) quad(own[id(i - 1, j - 1, k)], own[id(i, j - 1, k)], own[id(i, j, k)], own[id(i - 1, j, k)], !s); }
  for (let i = 0; i < at.length; i += 3) for (let r = 0; r < 3; r += 1) { const p = [at[i], at[i + 1], at[i + 2]], g = slope(f, p, h * 0.12), d = f(...p); if (Math.abs(d) < h) for (let c = 0; c < 3; c += 1) at[i + c] -= g[c] * d * 0.9; } return { at: Float32Array.from(at), list: Uint32Array.from(list) };
}
/** Fewer triangles where the surface is smooth; only the corners that are left. */
export function thin(f, { at, list }, count, stretch = 0.12, off = 0.1) {
  const n = new Float32Array(at.length); for (let i = 0; i < n.length; i += 3) n.set(slope(f, [at[i], at[i + 1], at[i + 2]]), i); const [l, far] = MeshoptSimplifier.simplifyWithAttributes(list, at, 3, n, 3, [stretch, stretch, stretch], null, count * 3, off, ['LockBorder']), to = new Map(), out = [], idx = []; for (const k of l) { if (!to.has(k)) { to.set(k, out.length); out.push([at[k * 3], at[k * 3 + 1], at[k * 3 + 2]]); } idx.push(to.get(k)); } console.log(`  ${list.length / 3} to ${idx.length / 3} triangles, off by ${far.toFixed(4)}`); return { at: out, list: idx };
}

/** Writes lists of numbers into one file: how long the heading is, the heading (what lies where), the lists. app/src/builders/pitara-stuff.js (`lists`) reads it. */
export async function writeLists(name, head, arrays) {
  head.arrays = []; let from = 0; for (const [n, a] of arrays) { head.arrays.push([n, a.constructor.name, from, a.length]); from += Math.ceil(a.byteLength / 4) * 4; }
  let text = JSON.stringify(head); while ((text.length + 4) % 4) text += ' '; const file = Buffer.alloc(4 + text.length + from); file.writeUInt32LE(text.length, 0); file.write(text, 4, 'latin1');
  let o = 4 + text.length; for (const [, a] of arrays) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(file, o); o += Math.ceil(a.byteLength / 4) * 4; } await fs.writeFile(path.join(TEXTURES_DIR, name), file); return file;
}
/** Places and directions as whole numbers of 16 and 8 bits. */
export const i16 = (far) => (v) => clamp(Math.round((v / far) * 32767), -32767, 32767), s8 = (v) => clamp(Math.round(v * 127), -127, 127), b8 = (v) => Math.round(255 * clamp01(v)), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export const hex = (h) => { const n = Number.parseInt(h.slice(1), 16), l = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return [l(n >> 16), l((n >> 8) & 255), l(n & 255)]; }, blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
