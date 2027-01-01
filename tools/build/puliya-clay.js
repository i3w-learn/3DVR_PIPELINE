// Clay for the animals of "The Greedy Dog" (tools/build/puliya-shapes.js).
//
// An animal is kneaded out of round pieces (balls, long drops, flat leaves) that melt into each other where they touch,
// and from which others are cut away. Each piece knows which bone it goes with. `Clay.bake` lays a fine net over the
// whole, thins it out to the number of triangles asked for (more where it is strongly bent or where its colour
// changes), and says for each corner: where, which way it looks, its colour, how long its hair is, which way that hair
// lies, how deep in a fold it is, and which bones move it. No model of anybody else is in it.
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
/** A flat leaf along a line of points: at each [x, y, z, half its width, half its thickness]; `side` which way it is wide. */
export function leaf(line, side) {
  const l = Math.hypot(...side), s = side.map((v) => v / l);
  return (x, y, z) => {
    let best = 1e9; for (let i = 0; i < line.length - 1; i += 1) {
      const a = line[i], b = line[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], k = clamp01(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)), px = x - a[0] - dx * k, py = y - a[1] - dy * k, pz = z - a[2] - dz * k, w = mix(a[3], b[3], k), t = mix(a[4], b[4], k), u = px * s[0] + py * s[1] + pz * s[2], v = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - u * u)), e = Math.sqrt((u / w) ** 2 + (v / t) ** 2), d = e < 1e-6 ? -t : (e * (e - 1)) / Math.sqrt((u / w / w) ** 2 + (v / t / t) ** 2);
      if (d < best) best = d;
    } return best;
  };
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
  async bake({ box: [lo, hi], h, tris, look, even = 0, soft = 8, error = 1, near = null, weigh = [0.12, 0.35, 0.1], torn = null, settle = null }) {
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
    // `torn(a, b, c)`: a triangle that must not be, as a thread from lip to lip.
    const sound = (l) => { const o = [], at3 = (i) => P.subarray(i * 3, i * 3 + 3); for (let t = 0; t < l.length; t += 3) if (!torn(at3(l[t]), at3(l[t + 1]), at3(l[t + 2]))) o.push(l[t], l[t + 1], l[t + 2]); return o; };
    // Whose bone moves it: the nearer a piece, the more; then evened out along the skin, so that joints bend softly.
    const names = this.bones.map((b) => b.name), M = names.length, W = new Float32Array(n * M), I = Uint32Array.from(torn ? sound(index) : index); { for (let i = 0; i < n; i += 1) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let sum = 0; for (const g of this.groups) for (const p of g.list) { const d = p.shape(x, y, z), w = Math.exp(-Math.max(0, d) / (p.reach * 0.42)); if (w < 1e-4) continue; for (const [b, k] of Object.entries(typeof p.bone === 'function' ? p.bone(x, y, z) : p.bone)) { const q = names.indexOf(b); if (q < 0) throw new Error(`no bone ${b}`); W[i * M + q] += w * k; } sum += w; } if (!sum) W[i * M] = 1; else for (let q = 0; q < M; q += 1) W[i * M + q] /= sum; }
      const near = Array.from({ length: n }, () => new Set()); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; near[a].add(b).add(c); near[b].add(a).add(c); near[c].add(a).add(b); }
      let from = W, to = new Float32Array(n * M); for (let turn = 0; turn < soft; turn += 1) { for (let i = 0; i < n; i += 1) for (let q = 0; q < M; q += 1) { let s = 0; for (const j of near[i]) s += from[j * M + q]; to[i * M + q] = near[i].size ? mix(from[i * M + q], s / near[i].size, 0.7) : from[i * M + q]; } [from, to] = [to, from]; } if (from !== W) W.set(from); }
    const deep = (i) => { let o = 0; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (const [r, k] of [[0.02, 0.4], [0.05, 0.32], [0.1, 0.28]]) { const d = this.field(x + NN[i * 3] * r, y + NN[i * 3 + 1] * r, z + NN[i * 3 + 2] * r); o += k * clamp01(1 - d / r); } return clamp01(1 - o); };
    const L = Array.from({ length: n }, (_, i) => { const w = {}; for (let q = 0; q < M; q += 1) if (W[i * M + q] > 0.003) w[names[q]] = W[i * M + q]; return look([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2]], w, deep(i)); });
    // Thin it out: the shape counts first, then where colour and hair change. `near(x, y, z)` [middle, how much larger it counts]: a face keeps more corners than a flank.
    const seen = Float32Array.from(P); if (near) for (let i = 0; i < n; i += 1) { const [c, k] = near(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); for (let q = 0; q < 3; q += 1) seen[i * 3 + q] = c[q] + (P[i * 3 + q] - c[q]) * k; }
    const A = 7, T = new Float32Array(n * A); L.forEach((o, i) => T.set([NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2], ...o.color, o.hair ?? 0], i * A)); const [thin, off] = MeshoptSimplifier.simplifyWithAttributes(I, seen, 3, T, A, [weigh[0], weigh[0], weigh[0], weigh[1], weigh[1], weigh[1], weigh[2]].map((v) => v * (1 + even)), null, tris * 3, error, even ? ['Regularize'] : ['RegularizeLight']);
    const keep = new Map(), out = []; for (const i of thin) { if (!keep.has(i)) { keep.set(i, keep.size); out.push(i); } } const V = out.length, size = [0, 1, 2].map((c) => hi[c] - lo[c]), pos = new Uint16Array(V * 3), nor = new Int8Array(V * 3), col = new Uint8Array(V * 3), own = new Uint8Array(V * 4), comb = new Int8Array(V * 3), bi = new Uint8Array(V * 4), bw = new Uint8Array(V * 4), idx = Uint16Array.from(thin, (i) => keep.get(i));
    // `settle(p)`: at the very end every corner goes there (a shorter leg, a shorter neck), and the directions turn with it.
    if (settle) for (const i of out) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = settle(p), e = 1e-3, J = [0, 1, 2].map((c) => { const a = [...p]; a[c] += e; return settle(a).map((v, k) => (v - q[k]) / e); }), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], [nx0, ny0, nz0] = [NN[i * 3], NN[i * 3 + 1], NN[i * 3 + 2]], co = [cross(J[1], J[2]), cross(J[2], J[0]), cross(J[0], J[1])], m = [0, 1, 2].map((c) => co[0][c] * nx0 + co[1][c] * ny0 + co[2][c] * nz0), l = Math.hypot(...m) || 1; P.set(q, i * 3); NN.set(m.map((v) => v / l), i * 3); }
    out.forEach((i, v) => {
      for (let c = 0; c < 3; c += 1) { pos[v * 3 + c] = Math.round(((P[i * 3 + c] - lo[c]) / size[c]) * 65535); nor[v * 3 + c] = Math.round(NN[i * 3 + c] * 127); col[v * 3 + c] = Math.round(clamp01(L[i].color[c]) * 255); }
      const o = L[i], g = o.comb ?? [0, -1, 0], along = g[0] * NN[i * 3] + g[1] * NN[i * 3 + 1] + g[2] * NN[i * 3 + 2], f = g.map((q, c) => q - along * NN[i * 3 + c]), l = Math.hypot(...f) || 1; for (let c = 0; c < 3; c += 1) comb[v * 3 + c] = Math.round((f[c] / l) * 127); own.set([o.hair ?? 0, o.deep ?? 1, o.one ?? 0, o.two ?? 0].map((q) => Math.round(clamp01(q) * 255)), v * 4);
      const w = Array.from({ length: M }, (_, q) => [W[i * M + q], q]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = w.reduce((a, b) => a + b[0], 0); let left = 255; w.forEach(([k, q], c) => { const b = c === 3 ? left : Math.min(left, Math.round((k / s) * 255)); bi[v * 4 + c] = q; bw[v * 4 + c] = b; left -= b; }); if (left > 0) bw[v * 4] += left;
    });
    const all = Buffer.concat([pos, nor, col, own, comb, bi, bw, idx].map((l) => Buffer.from(l.buffer, l.byteOffset, l.byteLength)));
    return { corners: V, faces: idx.length / 3, lo, size, bones: this.bones.map((b) => ({ name: b.name, up: b.up, at: (settle ? settle(b.at) : b.at).map((v) => Math.round(v * 1e4) / 1e4) })), off, data: all.toString('base64') };
  }
}
