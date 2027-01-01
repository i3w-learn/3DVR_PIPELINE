// Clay for the mothers and their babies of "Animals of the hot desert and the cold snow" (tools/build/yatra-shapes.js).
//
// An animal is kneaded out of round pieces (balls, long drops, flat leaves) that melt into each other where they touch,
// and from which others are cut away. Each piece knows which bone it goes with. `Clay.bake` lays a fine net over the
// whole, thins it out to the number of triangles asked for (more where it is strongly bent, in the face, or where its
// colour changes), and says for each corner: where, which way it looks, its colour, how long its hair is, which way that
// hair lies, how deep in a fold it is, and which bones move it. A much coarser list of triangles on the same
// corners is for the shadow and for an animal that stands far off, and one between the two for who rests a few steps away. No model of anybody else is in it.
import { MeshoptSimplifier } from 'meshoptimizer';

export const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255); };
export const tone = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));

/** A long drop from `a` (radius `ra`) to `b` (radius `rb`). */
export function drop(a, b, ra, rb = ra) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = ra - rb, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], yy = px * bx + py * by + pz * bz, zz = yy - l2, qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy, x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb; if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra; return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra;
  };
}
/** The three directions of a thing turned by `rx`, `ry`, `rz` (first x, then y, then z). */
const turned = ([rx = 0, ry = 0, rz = 0]) => { const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)]; return [[c * e, a * f + b * d * e, b * f - a * d * e], [-c * f, a * e - b * d * f, b * e + a * d * f], [d, -b * c, a * c]]; };
/** A ball pulled out to three radii, turned. */
export function ball(c, r, turn = null) {
  const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r, least = Math.min(rx, ry, rz), m = turn ? turned(turn) : null;
  return (x, y, z) => { let px = x - c[0], py = y - c[1], pz = z - c[2]; if (m) { const qx = px * m[0][0] + py * m[0][1] + pz * m[0][2], qy = px * m[1][0] + py * m[1][1] + pz * m[1][2], qz = px * m[2][0] + py * m[2][1] + pz * m[2][2]; px = qx; py = qy; pz = qz; } const ax = px / rx, ay = py / ry, az = pz / rz, k0 = Math.sqrt(ax * ax + ay * ay + az * az); if (k0 < 1e-6) return -least; const bx = ax / rx, by = ay / ry, bz = az / rz, k1 = Math.sqrt(bx * bx + by * by + bz * bz); return (k0 * (k0 - 1)) / k1; };
}
/** For each piece of a line: its start, its way, and which way it is wide, made square to that piece (else each piece ends in a tooth). */
const pieces = (line, side) => line.slice(0, -1).map((a, i) => {
  const b = line[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, q = (side[0] * d[0] + side[1] * d[1] + side[2] * d[2]) / dd, s = side.map((v, c) => v - q * d[c]), l = Math.hypot(...s); return { a, b, d, dd, s: s.map((v) => v / l) };
});
const across = (p, x, y, z) => { const { a, b, d, dd, s } = p, k = clamp01(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / dd), px = x - a[0] - d[0] * k, py = y - a[1] - d[1] * k, pz = z - a[2] - d[2] * k, u = px * s[0] + py * s[1] + pz * s[2]; return [u, Math.sqrt(Math.max(0, px * px + py * py + pz * pz - u * u)), mix(a[3], b[3], k), mix(a[4], b[4], k)]; };

/** A flat leaf along a line of points: at each [x, y, z, half its width, half its thickness]; `side` which way it is wide. */
export function leaf(line, side) {
  const list = pieces(line, side); return (x, y, z) => { let best = 1e9; for (const p of list) { const [u, v, w, t] = across(p, x, y, z), e = Math.sqrt((u / w) ** 2 + (v / t) ** 2), d = e < 1e-6 ? -t : (e * (e - 1)) / Math.sqrt((u / w / w) ** 2 + (v / t / t) ** 2); if (d < best) best = d; } return best; };
}
/** A soft slab along a line of points, as `leaf`, but its rim is round and never thinner than `rim`. */
export function slab(line, side, rim = 0.0068) {
  const list = pieces(line, side); return (x, y, z) => { let best = 1e9; for (const p of list) { const [u0, v, w, t] = across(p, x, y, z), u = Math.abs(u0), r = mix(Math.max(t, rim), rim, smooth(u / Math.max(w, 1e-4))), over = Math.max(0, u - Math.max(0, w - rim)), d = Math.sqrt(over * over + v * v) - r; if (d < best) best = d; } return best; };
}

export class Clay {
  groups = []; bones = []; cuts = [];
  /** The bones: { name, up: the bone it hangs on, at: its joint }. */
  bone(name, up, at) { this.bones.push({ name, up, at }); return this; }
  /** What follows melts together; `k`: how softly this lump melts into the ones before. */
  lump(k = 0.02) { this.groups.push({ k, list: [], cuts: [] }); return this; }
  /** One piece: its shape, which bone(s) it goes with, how softly it melts into the lump. `reach`: how far beyond itself it pulls on the skin. */
  add(shape, bone, k = 0.04, { reach = 0.022, tag = '' } = {}) { this.groups.at(-1).list.push({ shape, bone: typeof bone === 'string' ? { [bone]: 1 } : bone, k, reach, tag }); return this; }
  /** Cut away, from the last lump only (`all`: from everything). */
  cut(shape, k = 0.01, { all = false, tag = '' } = {}) { (all ? this.cuts : this.groups.at(-1).cuts).push({ shape, k, tag }); return this; }

  field(x, y, z, only = null) {
    let all = 1e9; for (const g of this.groups) { let d = 1e9; for (const p of g.list) { if (only && !only.has(p)) continue; d = smin(d, p.shape(x, y, z), p.k); } for (const c of g.cuts) d = smax(d, -c.shape(x, y, z), c.k); all = smin(all, d, g.k); }
    for (const c of this.cuts) all = smax(all, -c.shape(x, y, z), c.k); return all;
  }

  /** @returns the finished net. `h`: how fine it is laid; `tris`: how many triangles stay; `look(p, n, bone weights by name, depth)`: colour and hair of a corner. */
  async bake({ box: [lo, hi], h, tris, look, even = 0, soft = 8, error = 1, far: far2 = 1400, mid: some = Math.round(tris * 0.38), big = 1, near = null, weigh = [0.12, 0.35, 0.1], rows = null }) {
    await MeshoptSimplifier.ready; const N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = N, grid = new Float32Array(nx * ny * nz).fill(1), B = 6, far = h * B * 0.9;
    // First in coarse blocks: only where the skin may run is it looked at closely, and only with the pieces that are near.
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const cx = lo[0] + (i + B / 2) * h, cy = lo[1] + (j + B / 2) * h, cz = lo[2] + (k + B / 2) * h, c = this.field(cx, cy, cz); if (Math.abs(c) > far * 1.9) { if (c < 0) for (let r = k; r < Math.min(nz, k + B); r += 1) for (let q = j; q < Math.min(ny, j + B); q += 1) for (let p = i; p < Math.min(nx, i + B); p += 1) grid[(r * ny + q) * nx + p] = -1; continue; }
      const only = new Set(); for (const g of this.groups) for (const p of g.list) if (p.shape(cx, cy, cz) < far * 2.4 + p.k * 1.5) only.add(p);
      for (let r = k; r < Math.min(nz, k + B); r += 1) for (let q = j; q < Math.min(ny, j + B); q += 1) for (let p = i; p < Math.min(nx, i + B); p += 1) grid[(r * ny + q) * nx + p] = this.field(lo[0] + p * h, lo[1] + q * h, lo[2] + r * h, only);
    }
    const at = [], index = [], mine = new Int32Array(nx * ny * nz).fill(-1), E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) {
      const b = (k * ny + j) * nx + i, v = [grid[b], grid[b + 1], grid[b + nx], grid[b + nx + 1], grid[b + nx * ny], grid[b + nx * ny + 1], grid[b + nx * ny + nx], grid[b + nx * ny + nx + 1]]; let low = 0; for (const q of v) if (q < 0) low += 1; if (!low || low === 8) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [p, q] of E) if (v[p] < 0 !== v[q] < 0) { const t = v[p] / (v[p] - v[q]); x += mix(p & 1, q & 1, t); y += mix((p >> 1) & 1, (q >> 1) & 1, t); z += mix(p >> 2, q >> 2, t); n += 1; }
      mine[b] = at.length / 3; at.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; index.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); };
    for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) {
      const b = (k * ny + j) * nx + i, s = grid[b] < 0, X = 1, Y = nx, Z = nx * ny;
      if (s !== grid[b + X] < 0) quad(mine[b - Y - Z], mine[b - Z], mine[b - Y], mine[b], !s); if (s !== grid[b + Y] < 0) quad(mine[b - X - Z], mine[b - X], mine[b - Z], mine[b], !s); if (s !== grid[b + Z] < 0) quad(mine[b - X - Y], mine[b - Y], mine[b - X], mine[b], !s);
    }
    // Every corner is drawn on to the true skin.
    const slope = (x, y, z, e = h * 0.5) => { const g = [this.field(x + e, y, z) - this.field(x - e, y, z), this.field(x, y + e, z) - this.field(x, y - e, z), this.field(x, y, z + e) - this.field(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map((v) => v / l); };
    const P = Float32Array.from(at), n = P.length / 3, NN = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) { let [x, y, z] = P.subarray(i * 3, i * 3 + 3), g = null; for (let q = 0; q < 2; q += 1) { g = slope(x, y, z); const d = Math.max(-h, Math.min(h, this.field(x, y, z))); x -= g[0] * d * 0.8; y -= g[1] * d * 0.8; z -= g[2] * d * 0.8; } P.set([x, y, z], i * 3); NN.set(slope(x, y, z), i * 3); }
    // `rows`: { of(x, y, z) → [how far above the line of the lips, whether the mouth runs here], w }: on both sides of that line the corners are drawn on to a clean row, `w` away from it, and stay there; so a mouth opens and closes with smooth lips.
    const I = Uint32Array.from(index), hold = rows ? new Uint8Array(n) : null, over = new Int8Array(n); if (rows) { const G = Array.from({ length: n }, (_, i) => rows.of(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
      G.forEach(([g, on], i) => { if (on) { over[i] = g > 0 ? 1 : -1; if (Math.abs(g) < rows.w * 1.25) hold[i] = 1; } }); for (let t = 0; t < I.length; t += 3) { const c = [I[t], I[t + 1], I[t + 2]]; if (c.every((i) => over[i]) && !c.every((i) => over[i] === over[c[0]])) for (const i of c) hold[i] = 1; }
      for (let i = 0; i < n; i += 1) if (hold[i]) { let p = [...P.subarray(i * 3, i * 3 + 3)]; const e = h * 0.2, to = rows.w * over[i]; for (let q = 0; q < 5; q += 1) { const N0 = slope(...p), g = rows.of(...p)[0], s = [0, 1, 2].map((c) => (rows.of(...p.map((v, k) => v + (k === c ? e : 0)))[0] - rows.of(...p.map((v, k) => v - (k === c ? e : 0)))[0]) / (2 * e)), a = s[0] * N0[0] + s[1] * N0[1] + s[2] * N0[2], f = s.map((v, c) => v - a * N0[c]), l = f[0] ** 2 + f[1] ** 2 + f[2] ** 2 || 1, d = Math.max(-h, Math.min(h, (to - g) / Math.sqrt(l))) / Math.sqrt(l); p = p.map((v, c) => v + f[c] * d); const o = this.field(...p), N1 = slope(...p); p = p.map((v, c) => v - N1[c] * o * 0.9); } P.set(p, i * 3); NN.set(slope(...p), i * 3); } }
    // Whose bone moves it: the nearer a piece, the more; then evened out along the skin, so that joints bend softly.
    const names = this.bones.map((b) => b.name), M = names.length, W = new Float32Array(n * M); { for (let i = 0; i < n; i += 1) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let sum = 0; for (const g of this.groups) for (const p of g.list) { const d = p.shape(x, y, z), w = Math.exp(-Math.max(0, d) / (p.reach * 0.42)); if (w < 1e-4) continue; for (const [b, k] of Object.entries(typeof p.bone === 'function' ? p.bone(x, y, z) : p.bone)) { const q = names.indexOf(b); if (q < 0) throw new Error(`no bone ${b}`); W[i * M + q] += w * k; } sum += w; } if (!sum) W[i * M] = 1; else for (let q = 0; q < M; q += 1) W[i * M + q] /= sum; }
      const near = Array.from({ length: n }, () => new Set()); for (let t = 0; t < I.length; t += 3) { const c = [I[t], I[t + 1], I[t + 2]]; for (const a of c) for (const b of c) if (a !== b && over[a] * over[b] >= 0) near[a].add(b); } // (not from lip to lip)
      let from = W, to = new Float32Array(n * M); for (let turn = 0; turn < soft; turn += 1) { for (let i = 0; i < n; i += 1) for (let q = 0; q < M; q += 1) { let s = 0; for (const j of near[i]) s += from[j * M + q]; to[i * M + q] = near[i].size ? mix(from[i * M + q], s / near[i].size, 0.7) : from[i * M + q]; } [from, to] = [to, from]; } if (from !== W) W.set(from); }
    const deep = (i) => { let o = 0; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (const [r0, k] of [[0.02, 0.4], [0.05, 0.32], [0.1, 0.28]]) { const r = r0 * big, d = this.field(x + NN[i * 3] * r, y + NN[i * 3 + 1] * r, z + NN[i * 3 + 2] * r); o += k * clamp01(1 - d / r); } return clamp01(1 - o); };
    const L = Array.from({ length: n }, (_, i) => { const w = {}; for (let q = 0; q < M; q += 1) if (W[i * M + q] > 0.003) w[names[q]] = W[i * M + q]; return look([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2]], w, deep(i)); });
    // Thin it out: the shape counts first, then where colour and hair change. `near(x, y, z)` [middle, how much larger it counts]: a face keeps more corners than a flank.
    const seen = Float32Array.from(P); if (near) for (let i = 0; i < n; i += 1) { const [c, k] = near(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); for (let q = 0; q < 3; q += 1) seen[i * 3 + q] = c[q] + (P[i * 3 + q] - c[q]) * k; }
    const A = 7, T = new Float32Array(n * A); L.forEach((o, i) => T.set([NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2], ...o.color, o.hair ?? 0], i * A)); const [thin, off] = MeshoptSimplifier.simplifyWithAttributes(I, seen, 3, T, A, [weigh[0], weigh[0], weigh[0], weigh[1], weigh[1], weigh[1], weigh[2]].map((v) => v * (1 + even)), hold, tris * 3, error, even ? ['Regularize'] : ['RegularizeLight']);
    const keep = new Map(), out = []; for (const i of thin) { if (!keep.has(i)) { keep.set(i, keep.size); out.push(i); } } const V = out.length, size = [0, 1, 2].map((c) => hi[c] - lo[c]), pos = new Uint16Array(V * 3), nor = new Int8Array(V * 3), col = new Uint8Array(V * 3), own = new Uint8Array(V * 4), comb = new Int8Array(V * 3), bi = new Uint8Array(V * 4), bw = new Uint8Array(V * 4), idx = Uint16Array.from(thin, (i) => keep.get(i));
    out.forEach((i, v) => {
      for (let c = 0; c < 3; c += 1) { pos[v * 3 + c] = Math.round(((P[i * 3 + c] - lo[c]) / size[c]) * 65535); nor[v * 3 + c] = Math.round(NN[i * 3 + c] * 127); col[v * 3 + c] = Math.round(clamp01(L[i].color[c]) * 255); }
      const o = L[i], g = o.comb ?? [0, -1, 0], along = g[0] * NN[i * 3] + g[1] * NN[i * 3 + 1] + g[2] * NN[i * 3 + 2], f = g.map((q, c) => q - along * NN[i * 3 + c]), l = Math.hypot(...f) || 1; for (let c = 0; c < 3; c += 1) comb[v * 3 + c] = Math.round((f[c] / l) * 127); own.set([o.hair ?? 0, o.deep ?? 1, o.one ?? 0, o.two ?? 0].map((q) => Math.round(clamp01(q) * 255)), v * 4);
      const w = Array.from({ length: M }, (_, q) => [W[i * M + q], q]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = w.reduce((a, b) => a + b[0], 0); let left = 255; w.forEach(([k, q], c) => { const b = c === 3 ? left : Math.min(left, Math.round((k / s) * 255)); bi[v * 4 + c] = q; bw[v * 4 + c] = b; left -= b; }); if (left > 0) bw[v * 4] += left;
    });
    // How far each corner is from the line of the mouth (`gape` of its look), counted in the widest triangle that goes over that line: so the opened mouth can be cut by the light, not by the net.
    const gape = new Uint8Array(V * 2), raw = out.map((i) => L[i].gape?.[0] ?? 9), part = out.map((i) => L[i].gape?.[1] ?? 0), wide = []; for (let t = 0; t < idx.length; t += 3) { const g = [raw[idx[t]], raw[idx[t + 1]], raw[idx[t + 2]]]; if (part[idx[t]] > 0.5 && Math.max(...g) < 0.08 && Math.min(...g) < 0 && Math.max(...g) > 0) wide.push(Math.max(...g.map(Math.abs))); } wide.sort((a, b) => a - b); const reach = rows ? 1 : wide[Math.floor(wide.length * 0.92)] ?? 1; raw.forEach((g, v) => { gape[v * 2] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, g / reach / 2))); gape[v * 2 + 1] = Math.round(255 * part[v]); });
    // The coarse list: the same corners, far fewer of them.
    const P2 = new Float32Array(V * 3), T2 = new Float32Array(V * 6); out.forEach((i, v) => { P2.set(P.subarray(i * 3, i * 3 + 3), v * 3); T2.set([NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2], ...L[i].color], v * 6); });
    const [coarse, off2] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(idx), P2, 3, T2, 6, [0.15, 0.15, 0.15, 0.3, 0.3, 0.3], null, far2 * 3, 1, ['RegularizeLight']), low = Uint16Array.from(coarse);
    // And one between the two, for whoever rests a few steps away: its face keeps more than its flanks.
    const P3 = new Float32Array(V * 3); out.forEach((i, v) => P3.set(seen.subarray(i * 3, i * 3 + 3), v * 3)); const [half, off3] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(idx), P3, 3, T2, 6, [0.12, 0.12, 0.12, 0.35, 0.35, 0.35], null, some * 3, 1, ['RegularizeLight']), mid = Uint16Array.from(half);
    return { head: { corners: V, faces: idx.length / 3, low: low.length / 3, mid: mid.length / 3, lo, size, bones: this.bones.map((b) => ({ name: b.name, up: b.up, at: b.at.map((v) => Math.round(v * 1e4) / 1e4) })) }, off: [off, off2, off3], lists: [pos, nor, col, own, comb, bi, bw, idx, low, gape, mid] };
  }
}

/** One file: how long the head is (4 bytes), the head as JSON filled up to a multiple of 8, then the lists one after the other, each on a multiple of 4. */
export function packed({ head, lists }) {
  let from = 0; const names = ['pos', 'nor', 'col', 'own', 'lie', 'bone', 'share', 'list', 'low', 'gape', 'mid'], parts = [], arrays = lists.map((l, i) => { const at = from, raw = Buffer.from(l.buffer, l.byteOffset, l.byteLength), pad = (4 - (raw.length % 4)) % 4; parts.push(raw, Buffer.alloc(pad)); from += raw.length + pad; return [names[i], l.constructor.name, at, l.length]; });
  let text = JSON.stringify({ ...head, arrays }); while ((text.length + 4) % 8) text += ' '; const long = Buffer.alloc(4); long.writeUInt32LE(text.length, 0); return Buffer.concat([long, Buffer.from(text, 'latin1'), ...parts]);
}
