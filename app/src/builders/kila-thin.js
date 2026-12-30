/**
 * Fewer triangles for what stands behind. Points that hardly shape a thing are
 * drawn into a neighbour, cheapest first; the points that stay keep their own
 * light, colour and bone, so the shape still looks round. Only the list of
 * triangles changes: the points themselves are not touched.
 *
 * thin(geometry, share)   a new index with about `share` of the triangles
 * thinned(root, share)    all meshes under `root`, for good
 * levels(root, share)     (plain) => ... changes between all of them and few
 * pieces(geometry, rule)  each piece that hangs together by itself: rule(low corner, high corner, count) gives its share
 * seen(geometry)          without the triangles that look away from every place where a child's eye can be
 */
export function thin(g, share = 0.5) {
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), C = g.getAttribute('color'), B = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), n = P.count, T = Array.from(g.index.array), count = T.length / 3, goal = Math.round(count * share);
  const at = new Float64Array(n * 3), Q = new Float64Array(n * 10), room = new Float64Array(n), fixed = new Uint8Array(n), ring = Array.from({ length: n }, () => []), dead = new Uint8Array(count), same = new Map(), who = new Int32Array(n), bone = new Int32Array(n);
  for (let i = 0; i < n; i += 1) {
    at[i * 3] = P.getX(i); at[i * 3 + 1] = P.getY(i); at[i * 3 + 2] = P.getZ(i); const key = `${Math.round(at[i * 3] * 2e4)},${Math.round(at[i * 3 + 1] * 2e4)},${Math.round(at[i * 3 + 2] * 2e4)}`;
    // Two points in one place are a seam or two parts that touch: they stay.
    if (same.has(key)) { who[i] = same.get(key); fixed[i] = 1; fixed[who[i]] = 1; } else { same.set(key, i); who[i] = i; }
    if (B) { let top = -1; for (let k = 0; k < 4; k += 1) { const w = W.getComponent(i, k); if (w > top) { top = w; bone[i] = B.getComponent(i, k); } } }
  }
  const edges = new Map(), plane = (a, b, c) => { const ux = at[b * 3] - at[a * 3], uy = at[b * 3 + 1] - at[a * 3 + 1], uz = at[b * 3 + 2] - at[a * 3 + 2], vx = at[c * 3] - at[a * 3], vy = at[c * 3 + 1] - at[a * 3 + 1], vz = at[c * 3 + 2] - at[a * 3 + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); return [x / (l || 1), y / (l || 1), z / (l || 1), l / 2]; };
  for (let t = 0; t < count; t += 1) {
    const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], [x, y, z, area] = plane(...v), d = -(x * at[v[0] * 3] + y * at[v[0] * 3 + 1] + z * at[v[0] * 3 + 2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d];
    for (let k = 0; k < 3; k += 1) { const i = v[k], a = who[i], b = who[v[(k + 1) % 3]], e = a < b ? a * n + b : b * n + a; ring[i].push(t); room[i] += area; for (let j = 0; j < 10; j += 1) Q[i * 10 + j] += q[j] * area; edges.set(e, (edges.get(e) ?? 0) + 1); }
  }
  // An open edge stays as it is.
  for (const [e, times] of edges) if (times !== 2) { fixed[Math.floor(e / n)] = 1; fixed[e % n] = 1; }
  const near = (i) => { const s = new Set(); for (const t of ring[i]) if (!dead[t]) for (let k = 0; k < 3; k += 1) if (T[t * 3 + k] !== i) s.add(T[t * 3 + k]); return s; };
  const cost = (u, v) => {
    const x = at[v * 3], y = at[v * 3 + 1], z = at[v * 3 + 2], q = u * 10, long = (x - at[u * 3]) ** 2 + (y - at[u * 3 + 1]) ** 2 + (z - at[u * 3 + 2]) ** 2;
    let e = Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9], other = 0.004 + 0.12 * (1 - (N.getX(u) * N.getX(v) + N.getY(u) * N.getY(v) + N.getZ(u) * N.getZ(v)));
    if (C) other += 0.25 * (Math.abs(C.getX(u) - C.getX(v)) + Math.abs(C.getY(u) - C.getY(v)) + Math.abs(C.getZ(u) - C.getZ(v))); if (B && bone[u] !== bone[v]) other += 0.6; return Math.abs(e) + other * long * room[u];
  };
  const turns = (u, v) => { for (const t of ring[u]) { if (dead[t]) continue; const w = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (w.includes(v)) continue; const a = plane(...w), b = plane(...w.map((i) => (i === u ? v : i))); if (b[3] < 1e-10 || a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.35) return true; } return false; };
  let alive = count; const busy = new Uint8Array(n);
  for (let pass = 0; pass < 16 && alive > goal; pass += 1) {
    const list = []; for (let u = 0; u < n; u += 1) { if (fixed[u] || !ring[u].length) continue; let best = Infinity, to = -1; for (const v of near(u)) { const e = cost(u, v); if (e < best) { best = e; to = v; } } if (to >= 0) list.push([best, u, to]); }
    if (!list.length) break; list.sort((a, b) => a[0] - b[0]); busy.fill(0); let done = 0; const most = Math.ceil(list.length * 0.4);
    for (const [, u, v] of list) {
      if (alive <= goal || done >= most) break; if (busy[u] || busy[v]) continue; const a = near(u), b = near(v); let shared = 0; for (const i of a) if (b.has(i)) shared += 1; if (shared !== 2 || turns(u, v)) continue;
      for (const t of ring[u]) { if (dead[t]) continue; const k = [0, 1, 2].map((j) => T[t * 3 + j]); if (k.includes(v)) { dead[t] = 1; alive -= 1; } else { T[t * 3 + k.indexOf(u)] = v; ring[v].push(t); } }
      for (let j = 0; j < 10; j += 1) Q[v * 10 + j] += Q[u * 10 + j]; room[v] += room[u] * 0.5; ring[u] = []; for (const i of a) busy[i] = 1; busy[u] = 1; done += 1;
    }
    if (!done) break;
  }
  const out = []; for (let t = 0; t < count; t += 1) if (!dead[t]) out.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); return out;
}
const meshes = (root) => { const l = []; root.traverse((m) => { if (m.isMesh && m.geometry.index) l.push(m); }); return l; };
export function thinned(root, share, least = 0) { for (const m of meshes(root)) if (m.geometry.index.count / 3 > least) m.geometry.setIndex(thin(m.geometry, share)); return root; }
/** Both sets of triangles are kept; the change is only which one is drawn. */
export function levels(root, share) { const list = meshes(root).map((m) => { const g = m.geometry, fine = g.index; g.setIndex(thin(g, share)); const plain = g.index; g.setIndex(fine); return [g, fine, plain]; }); let now = false; return (plain) => { if (plain === now) return; now = plain; for (const [g, a, b] of list) g.setIndex(plain ? b : a); }; }
export function pieces(g, rule) {
  const P = g.getAttribute('position'), I = g.index.array, up = Int32Array.from({ length: P.count }, (_, i) => i), top = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }; for (let t = 0; t < I.length; t += 3) { up[top(I[t])] = top(I[t + 1]); up[top(I[t + 1])] = top(I[t + 2]); }
  const all = new Map(); for (let t = 0; t < I.length; t += 3) { const k = top(I[t]), q = all.get(k) ?? { list: [], lo: [9, 9, 9], hi: [-9, -9, -9] }; all.set(k, q); for (let j = 0; j < 3; j += 1) { const i = I[t + j]; q.list.push(i); [P.getX(i), P.getY(i), P.getZ(i)].forEach((v, a) => { q.lo[a] = Math.min(q.lo[a], v); q.hi[a] = Math.max(q.hi[a], v); }); } }
  const out = [], one = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) if (g.getAttribute(k)) one.setAttribute(k, g.getAttribute(k)); for (const { list, lo, hi } of all.values()) { const share = rule(lo, hi, list.length / 3); if (share <= 0) continue; if (share >= 1) { for (const i of list) out.push(i); continue; } one.setIndex(list); for (const i of thin(one, share)) out.push(i); } g.setIndex(out); return g;
}
/** The eye is always in this room (in the numbers of the set), also of a child who walks about a little. */
const EYES = [[-3, 0.3, -1.3], [3.4, 2.8, 2.4]];
export function seen(root) {
  root.updateWorldMatrix(true, true); root.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || !m.geometry.index) return; const g = m.geometry, P = g.getAttribute('position'), I = g.index.array, out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(); for (let t = 0; t < I.length; t += 3) { a.fromBufferAttribute(P, I[t]).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, I[t + 1]).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, I[t + 2]).applyMatrix4(m.matrixWorld); n.subVectors(b, a).cross(e.subVectors(c, a)); const far = [n.x, n.y, n.z].reduce((q, v, i) => q + v * ((v > 0 ? EYES[1][i] : EYES[0][i]) - a.getComponent(i)), 0); if (far > 0) out.push(I[t], I[t + 1], I[t + 2]); } g.setIndex(out); }); return root;
}
