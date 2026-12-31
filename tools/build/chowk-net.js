/** From a solid (a distance in numbers) to triangles, for the bodies and things of "Who am I?": lay a net on it, thin it out where it is smooth. Used by chowk-body.js. */
import { MeshoptSimplifier } from 'meshoptimizer';

import { add, clamp01, cross, dot, mix, slope, sub } from './chowk-form.js';

await MeshoptSimplifier.ready;
/** The surface of a solid as triangles: one corner in each small cube that it goes through, laid onto it. */
export function surface(f, low, high, h) {
  const n = low.map((l, i) => Math.ceil((high[i] - l) / h) + 1), [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i, at = [], own = new Int32Array(nx * ny * nz).fill(-1), list = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) v[id(i, j, k)] = f(low[0] + i * h, low[1] + j * h, low[2] + k * h);
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) { const c = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => v[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]); let inside = 0; for (const q of c) if (q < 0) inside += 1; if (!inside || inside === 8) continue; let sx = 0, sy = 0, sz = 0, m = 0; for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += mix(a & 1, b & 1, t); sy += mix((a >> 1) & 1, (b >> 1) & 1, t); sz += mix(a >> 2, b >> 2, t); m += 1; } own[id(i, j, k)] = at.length / 3; at.push(low[0] + (i + sx / m) * h, low[1] + (j + sy / m) * h, low[2] + (k + sz / m) * h); }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) list.push(a, c, b, a, d, c); else list.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) { const s = v[id(i, j, k)] < 0; if (s !== v[id(i + 1, j, k)] < 0) quad(own[id(i, j - 1, k - 1)], own[id(i, j, k - 1)], own[id(i, j, k)], own[id(i, j - 1, k)], !s); if (s !== v[id(i, j + 1, k)] < 0) quad(own[id(i - 1, j, k - 1)], own[id(i - 1, j, k)], own[id(i, j, k)], own[id(i, j, k - 1)], !s); if (s !== v[id(i, j, k + 1)] < 0) quad(own[id(i - 1, j - 1, k)], own[id(i, j - 1, k)], own[id(i, j, k)], own[id(i - 1, j, k)], !s); }
  for (let i = 0; i < at.length; i += 3) for (let r = 0; r < 3; r += 1) { const p = [at[i], at[i + 1], at[i + 2]], g = slope(f, p, h * 0.2), d = f(...p); if (Math.abs(d) < h) for (let c = 0; c < 3; c += 1) at[i + c] -= g[c] * d * 0.85; } return { at: Float32Array.from(at), list: Uint32Array.from(list) };
}
/** Fewer triangles where the surface is smooth; only the corners that are left. `lock`: an open edge stays as it is. */
export function thin(f, { at, list }, count, stretch = 0.12, e = 0.004, wrong = 0.2, lock = true) {
  const n = new Float32Array(at.length); for (let i = 0; i < n.length; i += 3) n.set(slope(f, [at[i], at[i + 1], at[i + 2]], e), i); const [l] = MeshoptSimplifier.simplifyWithAttributes(list, at, 3, n, 3, [stretch, stretch, stretch], null, Math.min(list.length, count * 3), wrong, lock ? ['LockBorder'] : []), to = new Map(), out = [], idx = []; for (const k of l) { if (!to.has(k)) { to.set(k, out.length); out.push([at[k * 3], at[k * 3 + 1], at[k * 3 + 2]]); } idx.push(to.get(k)); } return { at: out, list: idx };
}
/** A bare arm or leg as rings round its middle line: where it bends there are rings enough, so that it stays round. `place(t, x, y)`: the point beside the line at `t`. */
export function tube(f, place, along, round, far = 0.09) {
  const at = [], list = [], wide = 1 + 0.5 * (1 / Math.cos(Math.PI / round) - 1); for (const t of along) for (let j = 0; j < round; j += 1) { const a = (j / round) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); let low = 0, high = far; for (let i = 0; i < 26; i += 1) { const r = (low + high) / 2; if (f(...place(t, x * r, y * r)) < 0) low = r; else high = r; } at.push(place(t, x * low * wide, y * low * wide)); }
  for (let i = 0; i < along.length - 1; i += 1) for (let j = 0; j < round; j += 1) { const a = i * round + j, b = i * round + ((j + 1) % round); list.push(a, b, a + round, b, b + round, a + round); } return { at, list };
}
/** Only those triangles whose middle passes `test`. */
export const part = ({ at, list }, test) => { const l = []; for (let i = 0; i < list.length; i += 3) { const t = [list[i], list[i + 1], list[i + 2]], m = [0, 1, 2].map((q) => (at[t[0] * 3 + q] + at[t[1] * 3 + q] + at[t[2] * 3 + q]) / 3); if (test(m)) l.push(...t); } return { at, list: Uint32Array.from(l) }; };
/** How open a place lies (1), or how deep in a fold (0); `far` is the longest look. */
export const openness = (f, p, n, far = 0.03) => { let o = 0; for (const [d, w] of [[0.1, 0.3], [0.25, 0.3], [0.5, 0.25], [1, 0.15]]) o += w * clamp01(f(...add(p, n, d * far)) / (d * far)); return o; };
/** Every triangle looks the way its corners' normals look. */
export const right = (A, N, I) => { for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], g = (k, l) => [l[k * 3], l[k * 3 + 1], l[k * 3 + 2]], q = cross(sub(g(b, A), g(a, A)), sub(g(c, A), g(a, A))), n = add(add(g(a, N), g(b, N)), g(c, N)); if (dot(q, n) < 0) { I[i + 1] = c; I[i + 2] = b; } } };
