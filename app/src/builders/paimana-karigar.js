/**
 * The mason's and the potter's work in "Let us measure" (paimana.js): stones and beams with worn edges, turned things, bent pipes. Every shape carries its own colour;
 * all of one kind goes into one mesh, so a whole wall with all that hangs on it is one call. Registers nothing.
 */
import { TAU, some } from './paimana-stuff.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A box with its edges taken off by `e`: [wide, high, deep]. 44 triangles. */
export function beam(w, h, d, e = 0.012) {
  const x = w / 2, y = h / 2, z = d / 2, p = [], quad = (a, b, c, q) => p.push(...a, ...b, ...c, ...a, ...c, ...q), s = [x, y, z], r = Math.min(e, x * 0.9, y * 0.9, z * 0.9);
  for (let axis = 0; axis < 3; axis += 1) { const u = (axis + 1) % 3, v = (axis + 2) % 3; for (const side of [-1, 1]) { const at = (i, j) => { const q = [0, 0, 0]; q[axis] = side * s[axis]; q[u] = i * (s[u] - r); q[v] = j * (s[v] - r); return q; }; if (side > 0) quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)); else quad(at(-1, -1), at(-1, 1), at(1, 1), at(1, -1)); }
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const at = (k, first) => { const q = [0, 0, 0]; q[axis] = k * (s[axis] - r); q[u] = i * (first ? s[u] : s[u] - r); q[v] = j * (first ? s[v] - r : s[v]); return q; }; if (i * j < 0) quad(at(-1, 1), at(1, 1), at(1, 0), at(-1, 0)); else quad(at(-1, 1), at(-1, 0), at(1, 0), at(1, 1)); } }
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const a = [i * x, j * (y - r), k * (z - r)], b = [i * (x - r), j * y, k * (z - r)], c = [i * (x - r), j * (y - r), k * z]; if (i * j * k > 0) p.push(...a, ...b, ...c); else p.push(...a, ...c, ...b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
/** A stone worn round: [wide, high, deep], its edges round by `r`; `n` pieces to each side. */
export function pebble(w, h, d, r, n = 5) { const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, m = g.attributes.normal, S = [w / 2, h / 2, d / 2], v = V(), c = V(); const line = (q) => { const k = Math.abs(q) * 2, s = Math.sign(q); return s * (n > 3 ? (k > 0.99 ? 1 : k > 0.55 ? 0.5 + k * 0.38 : k * 0.9) : k); }; for (let i = 0; i < p.count; i += 1) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map(line).map((k, a) => k * S[a]); c.set(...q.map((k, a) => Math.min(S[a] - r, Math.max(r - S[a], k)))); v.set(...q).sub(c); if (v.lengthSq() < 1e-12) v.set(m.getX(i), m.getY(i), m.getZ(i)); v.normalize(); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); m.setXYZ(i, v.x, v.y, v.z); } return g; }
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
/** A turned thing standing up: [r, y] from below; a point said twice is a sharp edge. */
export const lathe = (rows, n = 24) => new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), n);
/** A round rod along points; `r` a number or (k) => number. */
export function rod(points, r, { n = 8, steps = 0, closed = false } = {}) {
  const line = new THREE.CatmullRomCurve3(points.map((p) => (Array.isArray(p) ? V(...p) : p)), closed, 'centripetal'), many = steps || Math.max(2, points.length * 3), g = new THREE.TubeGeometry(line, many, 1, n, closed), p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i <= many; i += 1) { const c = line.getPointAt(closed && i === many ? 0 : i / many), w = typeof r === 'number' ? r : r(i / many); for (let j = 0; j <= n; j += 1) { const k = i * (n + 1) + j; p.setXYZ(k, c.x + q.getX(k) * w, c.y + q.getY(k) * w, c.z + q.getZ(k) * w); } } return g;
}
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s));
/** A plate cut out of a shape, `deep` thick, with a small worn edge. */
export const cut = (shape, deep, bevel = 0.006, fine = 8) => { const g = new THREE.ExtrudeGeometry(shape, { depth: deep - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: fine }); g.translate(0, 0, bevel); return g; };
/** Many shapes in one, all without a list of corners: position, normal, uv, color. */
export function joined(list) { const n = list.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry(); for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const all = new Float32Array(n * size); let q = 0; for (const g of list) { if (g.attributes[k]) all.set(g.attributes[k].array, q); q += g.attributes.position.count * size; } out.setAttribute(k, new THREE.BufferAttribute(all, size)); } for (const g of list) g.dispose(); return out; }

/** Gathers shapes, each with a colour, and makes one mesh of each kind. `metres`: how wide one picture of that kind is. */
export class Pile {
  constructor(metres = {}) { this.metres = metres; this.list = new Map(); this.n = 0; }
  /** `where`: a matrix; `along`: 'x', 'y' or 'z': which way the grain of wood runs; `world`: the picture lies by where it stands in the yard; `own`: it keeps its own uv. */
  add(kind, geometry, where = null, color = '#ffffff', { along = null, world = false, own = false } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry; if (g !== geometry) geometry.dispose(); if (world && where) g.applyMatrix4(where); const p = g.getAttribute('position'), n = g.getAttribute('normal'), m = this.metres[kind] ?? 1; this.n += 1; const du = world ? 0 : some(this.n, 3), dv = world ? 0 : some(this.n, 5);
    if (!own || !g.attributes.uv) { const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i += 3) { let nx = 0, ny = 0, nz = 0; for (let q = 0; q < 3; q += 1) { nx += Math.abs(n.getX(i + q)); ny += Math.abs(n.getY(i + q)); nz += Math.abs(n.getZ(i + q)); } for (let q = i; q < i + 3; q += 1) { const x = p.getX(q), y = p.getY(q), z = p.getZ(q); let a, b; if (along === 'x') { b = x; a = nz > ny ? y : z; } else if (along === 'y') { b = y; a = nz > nx ? x : z; } else if (along === 'z') { b = z; a = ny > nx ? x : y; } else if (ny > nx && ny > nz) { a = x; b = -z; } else if (nx > nz) { a = z; b = y; } else { a = x; b = y; } uv[q * 2] = a / m + du; uv[q * 2 + 1] = b / m + dv; } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    if (!world && where) g.applyMatrix4(where); const c = new THREE.Color(color), col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 1) col.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!this.list.has(kind)) this.list.set(kind, []); this.list.get(kind).push(g); return this;
  }
  build(on, stuff, { casts = true, takes = true, whole = null } = {}) { const out = {}, all = []; /* `whole`: these kinds stay in one piece, all others are parted by where they stand, so that what is out of sight is not drawn */ for (const [kind, list] of this.list) { if (whole && !whole.includes(kind)) for (const g of list) { g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()), k = c.z > -0.9 ? 'back' : c.x < -1.0 ? 'left' : c.x > 1.35 ? 'right' : 'mid', q = all.find((a) => a[0] === kind && a[2] === k); if (q) q[1].push(g); else all.push([kind, [g], k]); } else all.push([kind, list]); } for (const [kind, list, part] of all) { const m = new THREE.Mesh(joined(list), stuff[kind]); m.userData.castShadow = m.castShadow = casts; m.userData.receiveShadow = m.receiveShadow = takes; m.userData.kind = kind; m.userData.part = part ?? null; on.add(m); out[kind] ??= m; } this.list.clear(); return out; }
}
export { TAU };
