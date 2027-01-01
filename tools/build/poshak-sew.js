/**
 * How the clothes of "Our clothes" are sewn, from numbers: a solid is laid in a net, cut open at neck, sleeves and hem, and then the net
 * BEHAVES like cloth: it falls, it lies on the body, it hangs from two pegs. The same net is used worn and on the line, so one piece can go from the line onto the child.
 * poshak-cloth.js says what each piece looks like. All in metres.
 */
import { MeshoptSimplifier } from 'meshoptimizer';

import { add, clamp01, cross, len, mix, sub, unit } from './poshak-form.js';

await MeshoptSimplifier.ready;

/** The surface of a solid as triangles: one corner in each small cube that it goes through, laid onto it. */
export function surface(f, low, high, h) {
  const n = low.map((l, i) => Math.ceil((high[i] - l) / h) + 1), [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i, at = [], own = new Int32Array(nx * ny * nz).fill(-1), list = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) v[id(i, j, k)] = f([low[0] + i * h, low[1] + j * h, low[2] + k * h]);
  for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) { const c = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => v[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]); let inside = 0; for (const q of c) if (q < 0) inside += 1; if (!inside || inside === 8) continue; let sx = 0, sy = 0, sz = 0, m = 0; for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += mix(a & 1, b & 1, t); sy += mix((a >> 1) & 1, (b >> 1) & 1, t); sz += mix(a >> 2, b >> 2, t); m += 1; } own[id(i, j, k)] = at.length / 3; at.push(low[0] + (i + sx / m) * h, low[1] + (j + sy / m) * h, low[2] + (k + sz / m) * h); }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) list.push(a, c, b, a, d, c); else list.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) { const s = v[id(i, j, k)] < 0; if (s !== v[id(i + 1, j, k)] < 0) quad(own[id(i, j - 1, k - 1)], own[id(i, j, k - 1)], own[id(i, j, k)], own[id(i, j - 1, k)], !s); if (s !== v[id(i, j + 1, k)] < 0) quad(own[id(i - 1, j, k - 1)], own[id(i - 1, j, k)], own[id(i, j, k)], own[id(i, j, k - 1)], !s); if (s !== v[id(i, j, k + 1)] < 0) quad(own[id(i - 1, j - 1, k)], own[id(i, j - 1, k)], own[id(i, j, k)], own[id(i - 1, j, k)], !s); }
  const net = { at: Float64Array.from(at), list: Array.from(list) }; relax(net, f, 3); return net;
}
/** Evens the corners out along the surface. */
function relax(net, f, rounds) {
  const { at, list } = net, n = at.length / 3; for (let r = 0; r < rounds; r += 1) { const s = new Float64Array(n * 3), c = new Float64Array(n); for (let i = 0; i < list.length; i += 3) for (let a = 0; a < 3; a += 1) { const p = list[i + a], q = list[i + ((a + 1) % 3)]; for (let k = 0; k < 3; k += 1) { s[p * 3 + k] += at[q * 3 + k]; s[q * 3 + k] += at[p * 3 + k]; } c[p] += 1; c[q] += 1; }
    for (let i = 0; i < n; i += 1) { if (!c[i]) continue; const p = [0, 1, 2].map((k) => mix(at[i * 3 + k], s[i * 3 + k] / c[i], 0.5)), e = 0.0006, g = [f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])], l = Math.hypot(...g) || 1, d = f(p), step = (d * 2 * e) / l; for (let k = 0; k < 3; k += 1) at[i * 3 + k] = p[k] - (g[k] / l) * Math.max(-0.004, Math.min(0.004, step)); } }
}
const P = (at, i) => [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]];
/** Cuts the net along `g` = 0 with a clean edge. `keep` 'both' only puts corners on the line. */
export function cutBy(net, g, h, keep = 'more') {
  const at = Array.from(net.at), v = []; const n = at.length / 3;
  for (let i = 0; i < n; i += 1) { let p = P(at, i), d = g(p); if (Math.abs(d) < h * 0.32) { const e = 0.0005, q = [0, 1, 2].map((k) => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return (g(a) - g(b)) / (2 * e); }), l = q[0] ** 2 + q[1] ** 2 + q[2] ** 2; if (l > 0.05) { p = p.map((c, k) => c - (q[k] * d) / l); at[i * 3] = p[0]; at[i * 3 + 1] = p[1]; at[i * 3 + 2] = p[2]; d = 0; } } v.push(Math.abs(d) < 1e-6 ? 0 : d); }
  const seen = new Map(), mid = (a, b) => { const key = a < b ? `${a},${b}` : `${b},${a}`; let m = seen.get(key); if (m === undefined) { const t = v[a] / (v[a] - v[b]), p = P(at, a), q = P(at, b); m = at.length / 3; at.push(mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)); v.push(0); seen.set(key, m); } return m; }, list = [];
  for (let i = 0; i < net.list.length; i += 3) { const t = [net.list[i], net.list[i + 1], net.list[i + 2]], s = t.map((k) => Math.sign(v[k])); if (!s.includes(-1)) { if (s.includes(1) || keep === 'both') list.push(...t); continue; } if (!s.includes(1)) { if (keep === 'both') list.push(...t); continue; }
    const poly = [[], []]; for (let a = 0; a < 3; a += 1) { const p = t[a], q = t[(a + 1) % 3]; if (v[p] >= 0) poly[0].push(p); if (v[p] <= 0) poly[1].push(p); if (v[p] * v[q] < 0) { const m = mid(p, q); poly[0].push(m); poly[1].push(m); } }
    for (const [w, l] of poly.entries()) if (w === 0 || keep === 'both') for (let a = 1; a + 1 < l.length; a += 1) list.push(l[0], l[a], l[a + 1]); }
  return tidy({ at: Float64Array.from(at), list });
}
/** Only the corners that are used; `whole`: only the largest piece. */
export function tidy(net, whole = false) {
  let { list } = net; const n = net.at.length / 3;
  if (whole) { const up = Int32Array.from({ length: n }, (_, i) => i), top = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }; for (let i = 0; i < list.length; i += 3) { up[top(list[i])] = top(list[i + 1]); up[top(list[i + 1])] = top(list[i + 2]); } const many = new Map(); for (let i = 0; i < list.length; i += 3) many.set(top(list[i]), (many.get(top(list[i])) ?? 0) + 1); const best = [...many].sort((a, b) => b[1] - a[1])[0][0]; const l = []; for (let i = 0; i < list.length; i += 3) if (top(list[i]) === best) l.push(list[i], list[i + 1], list[i + 2]); list = l; }
  const to = new Int32Array(n).fill(-1), at = [], out = []; for (const i of list) { if (to[i] < 0) { to[i] = at.length / 3; at.push(net.at[i * 3], net.at[i * 3 + 1], net.at[i * 3 + 2]); } out.push(to[i]); } return { at: Float64Array.from(at), list: out, from: to };
}
/** The open edges as closed rings of corners, longest first. */
export function rims({ list }) {
  const half = new Map(); for (let i = 0; i < list.length; i += 3) for (let a = 0; a < 3; a += 1) half.set(`${list[i + a]},${list[i + ((a + 1) % 3)]}`, 1); const next = new Map(); for (const k of half.keys()) { const [a, b] = k.split(',').map(Number); if (!half.has(`${b},${a}`)) next.set(a, b); }
  const out = [], done = new Set(); for (const s of next.keys()) { if (done.has(s)) continue; const ring = []; let i = s; while (i !== undefined && !done.has(i)) { done.add(i); ring.push(i); i = next.get(i); } if (ring.length > 5) out.push(ring); } return out.sort((a, b) => b.length - a.length);
}
export function edgesOf({ list }) { const e = new Map(); for (let i = 0; i < list.length; i += 3) for (let a = 0; a < 3; a += 1) { const p = list[i + a], q = list[i + ((a + 1) % 3)], o = list[i + ((a + 2) % 3)], key = p < q ? p * 1e6 + q : q * 1e6 + p; const g = e.get(key); if (g) g.push(o); else e.set(key, [Math.min(p, q), Math.max(p, q), o]); } return [...e.values()]; }
export function normalsOf(at, list) { const n = new Float64Array(at.length); for (let i = 0; i < list.length; i += 3) { const a = list[i], b = list[i + 1], c = list[i + 2], q = cross(sub(P(at, b), P(at, a)), sub(P(at, c), P(at, a))); for (const k of [a, b, c]) for (let j = 0; j < 3; j += 1) n[k * 3 + j] += q[j]; } for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }

/**
 * The cloth falls. `rest`: the length of each edge (from `edgesOf`), `stiff`: how hard it is to bend (0 to 1), `hold`: Map corner -> place,
 * `body(p)`: distance to what it lies on, `gap`: how far above that it stays, `push(p, t)`: wind, `pairs`: [front, back, least way between them], `flat`: pull to the plane z = 0.
 */
export function fall(net, { edges, rest, stiff = 0.1, hold = new Map(), body, gap = 0.003, push, pairs = [], steps = 1500, dt = 0.002, drag = 0.992, gravity = -4, slip = 0.35, flat = 0, sides, stretch = 1, rounds = 3, ties = [], say }) {
  const at = net.at, n = at.length / 3, was = Float64Array.from(at), vel = new Float64Array(n * 3), m = edges.length, A = new Int32Array(m), B = new Int32Array(m), C = new Int32Array(m), D = new Int32Array(m), far = new Float64Array(m); for (let i = 0; i < m; i += 1) { [A[i], B[i], C[i]] = edges[i]; D[i] = edges[i][3] ?? -1; if (D[i] >= 0) { const c = C[i], d = D[i]; far[i] = net.bend?.[i] ?? Math.hypot(at[c * 3] - at[d * 3], at[c * 3 + 1] - at[d * 3 + 1], at[c * 3 + 2] - at[d * 3 + 2]); } }
  const fixed = new Uint8Array(n); for (const i of hold.keys()) fixed[i] = 1; const two = (a, b, l, k, only) => { const x = at[b * 3] - at[a * 3], y = at[b * 3 + 1] - at[a * 3 + 1], z = at[b * 3 + 2] - at[a * 3 + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-9; if (only && d > l) return; const fa = fixed[a] ? 0 : 1, fb = fixed[b] ? 0 : 1, s = fa + fb; if (!s) return; const q = ((d - l) / d / s) * k; at[a * 3] += x * q * fa; at[a * 3 + 1] += y * q * fa; at[a * 3 + 2] += z * q * fa; at[b * 3] -= x * q * fb; at[b * 3 + 1] -= y * q * fb; at[b * 3 + 2] -= z * q * fb; };
  for (let s = 0; s < steps; s += 1) {
    const T = s / steps; for (let i = 0; i < n; i += 1) { const j = i * 3; was[j] = at[j]; was[j + 1] = at[j + 1]; was[j + 2] = at[j + 2]; if (fixed[i]) { const h = hold.get(i); at[j] = mix(at[j], h[0], 0.1); at[j + 1] = mix(at[j + 1], h[1], 0.1); at[j + 2] = mix(at[j + 2], h[2], 0.1); continue; } const w = push ? push(P(at, i), T, i) : null; vel[j + 1] += gravity * dt; if (w) { vel[j] += w[0] * dt; vel[j + 1] += w[1] * dt; vel[j + 2] += w[2] * dt; } for (let k = 0; k < 3; k += 1) { vel[j + k] *= drag; at[j + k] += vel[j + k] * dt; } if (flat) { const side = sides[i], want = side * 0.0015; at[j + 2] = mix(at[j + 2], want, flat * Math.min(1, T * 2.2) ** 2 + 0.0005); } }
    const back = s & 1; for (let r = 0; r < rounds; r += 1) for (let q = 0; q < m; q += 1) { const i = back ? m - 1 - q : q; two(A[i], B[i], rest[i], 0.9 * stretch); if (r === 0 && D[i] >= 0) two(C[i], D[i], far[i], stiff, false); }
    // It cannot be further from a peg than its own cloth is long.
    for (const { to, far: l } of ties) for (let i = 0; i < n; i += 1) { if (fixed[i]) continue; const j = i * 3, x = at[j] - to[0], y = at[j + 1] - to[1], z = at[j + 2] - to[2], d = Math.sqrt(x * x + y * y + z * z); if (d > l[i]) { const q = 1 - l[i] / d; at[j] -= x * q; at[j + 1] -= y * q; at[j + 2] -= z * q; } }
    for (const [f, b, l] of pairs) { const d = at[f * 3 + 2] - at[b * 3 + 2]; if (d < l) { const q = (l - d) / 2; if (!fixed[f]) at[f * 3 + 2] += q; if (!fixed[b]) at[b * 3 + 2] -= q; } }
    if (body) for (let i = 0; i < n; i += 1) { if (fixed[i]) continue; const p = P(at, i), d = body(p); if (d < gap) { const e = 0.001, g = unit([body([p[0] + e, p[1], p[2]]) - body([p[0] - e, p[1], p[2]]), body([p[0], p[1] + e, p[2]]) - body([p[0], p[1] - e, p[2]]), body([p[0], p[1], p[2] + e]) - body([p[0], p[1], p[2] - e])]), k = Math.min(gap - d, 0.004), j = i * 3; for (let c = 0; c < 3; c += 1) at[j + c] = mix(p[c] + g[c] * k, was[j + c] + g[c] * Math.max(0, gap - d) * 0.5, slip * 0.6); } }
    for (let i = 0; i < n * 3; i += 1) vel[i] = (at[i] - was[i]) / dt;
    if (s === 5 && !Number.isFinite(at[0] + at[at.length >> 1])) throw new Error('the cloth is lost');
    if (say && s % 300 === 299) { let e = 0; for (const v of vel) e = Math.max(e, Math.abs(v)); console.log(`    ${s + 1}: fastest ${e.toFixed(3)} m/s`); }
  }
  return net;
}
/** Smooths the net a little: small knots go, folds stay. */
export function calm(net, rounds = 1, k = 0.4) { const { at, list } = net, n = at.length / 3, open = new Set(rims(net).flat()); for (let r = 0; r < rounds; r += 1) { const s = new Float64Array(n * 3), c = new Float64Array(n); for (let i = 0; i < list.length; i += 3) for (let a = 0; a < 3; a += 1) { const p = list[i + a], q = list[i + ((a + 1) % 3)]; for (const [u, v] of [[p, q], [q, p]]) if (!open.has(u) || open.has(v)) { for (let j = 0; j < 3; j += 1) s[u * 3 + j] += at[v * 3 + j]; c[u] += 1; } } for (let i = 0; i < n; i += 1) if (c[i]) for (let j = 0; j < 3; j += 1) at[i * 3 + j] = mix(at[i * 3 + j], s[i * 3 + j] / c[i], k); } return net; }
/** How much open sky a place of the cloth sees, from its own folds: 0 deep in a fold, 1 on a ridge. */
export function openness(at, normal, list, reach = 0.02) { const n = at.length / 3, near = Array.from({ length: n }, () => new Set()); for (let i = 0; i < list.length; i += 3) for (let a = 0; a < 3; a += 1) { near[list[i + a]].add(list[i + ((a + 1) % 3)]); near[list[i + ((a + 1) % 3)]].add(list[i + a]); } let o = new Float64Array(n); for (let i = 0; i < n; i += 1) { let s = 0, c = 0; for (const j of near[i]) { const d = sub(P(at, j), P(at, i)), l = len(...d) || 1; s += (d[0] * normal[i * 3] + d[1] * normal[i * 3 + 1] + d[2] * normal[i * 3 + 2]) / l; c += 1; } o[i] = c ? s / c : 0; } const far = Math.max(1, Math.round(reach / 0.007)); for (let r = 0; r < far; r += 1) { const q = new Float64Array(n); for (let i = 0; i < n; i += 1) { let s = o[i], c = 1; for (const j of near[i]) { s += o[j]; c += 1; } q[i] = s / c; } o = q; } return o.map((v) => clamp01(0.86 - v * 3.2)); }

/** Fewer triangles where the cloth is smooth in BOTH of its shapes. `sets`: lists of three numbers a corner that must stay true, each with how much it counts. */
export function thin(at, list, sets, count, fixed = null) {
  const n = at.length / 3, wide = sets.length * 3, a = new Float32Array(n * wide), w = []; sets.forEach(([l, k], s) => { for (let i = 0; i < n; i += 1) for (let c = 0; c < 3; c += 1) a[i * wide + s * 3 + c] = l[i * 3 + c]; w.push(k, k, k); });
  const [l, off] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(list), Float32Array.from(at), 3, a, wide, w, fixed, count * 3, 0.2, fixed ? [] : []); return { list: Array.from(l), off };
}
export { P, add };
