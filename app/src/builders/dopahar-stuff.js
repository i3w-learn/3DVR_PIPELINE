/**
 * What the well yard of "The Thirsty Crow" is measured by: small sums that everybody uses,
 * the numbers all its materials share (`U`), and where things stand (`SEAT`). Registers nothing.
 */
import { cloudNoise } from './manghar-sky.js';

export const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before second `from`, 1 when `over` seconds have gone; and up and down again. */
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** Up and down like a thrown ball: 0 at both ends, 1 in the middle. */
export const arc = (k) => (k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k));
export const wave = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k));
/** A number from 0 to 1 for the i-th of many, the same every time. */
export const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Anything made of numbers, lists and names, mixed. */
export const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : b && typeof b === 'object' ? Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])) : b);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Whether a mesh throws a shadow and takes one. */
export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; return mesh; };

/** Where they stand and sit, in the set. `ledge`: the top of the low old wall behind the pot, on its right. */
export const SEAT = {
  wall: [-0.3, 0.56, -1.5], tap: [0.62, 1.03, -2.75], trough: [1.3, 0.44, -2.62], stone: [1.42, 0.3, -1.42],
  pot: [2.3, 0.12, -2.1], ledge: [3.1, 0.62, -2.46],
};
/** From where the sun shines on the yard: from the right, a little from behind, high. */
export const SUNWARD = V(5.2, 5.0, -2.0).normalize();

export const U = { beat: { value: 0 }, wind: { value: 0.3 }, heat: { value: 1 }, spots: { value: null }, sunward: { value: SUNWARD.clone() }, sunHue: { value: new THREE.Color('#fff1d8') }, air: { value: new THREE.Color('#e9d2ae') }, hour: { value: 0 } };
export const freshNoise = () => { U.spots.value = cloudNoise(); };

/* ------------------------------------------------ shapes, gathered into one mesh */

/** A sheet of `nu` by `nv` squares; `at(u, v)`, both 0 to 1, gives each corner as [x, y, z]. */
export function sheet(nu, nv, at, closed = false) {
  const p = [], uv = [], index = [];
  for (let i = 0; i <= nu; i += 1) for (let j = 0; j <= nv; j += 1) { p.push(...at(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i += 1) for (let j = 0; j < nv; j += 1) { const a = i * (nv + 1) + j, b = a + nv + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  if (closed) { const n = g.getAttribute('normal'); for (let i = 0; i <= nu; i += 1) { const a = i * (nv + 1), b = a + nv, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } } return g;
}
/** A tube through points [x, y, z, radius]. */
export function pipe(list, across = 7, cap = false) {
  const pts = list.map(([x, y, z]) => V(x, y, z)), n = pts.length - 1, frames = []; let lead = V(0.31, 0.11, 0.94);
  pts.forEach((_, i) => { const t = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), side = lead.clone().addScaledVector(t, -lead.dot(t)).normalize(); lead = side; frames.push([side, V().crossVectors(t, side)]); });
  const rows = cap ? [0, ...list.keys(), n] : [...list.keys()], size = (r) => (cap && (r === 0 || r === rows.length - 1) ? 0 : list[rows[r]][3]);
  return sheet(rows.length - 1, across, (u, v) => { const r = Math.round(u * (rows.length - 1)), i = rows[r], a = v * TAU, k = size(r); return [0, 1, 2].map((q) => pts[i].getComponent(q) + k * (Math.cos(a) * frames[i][0].getComponent(q) + Math.sin(a) * frames[i][1].getComponent(q))); }, true);
}
/** All of them as one, each with what it is made of (`own`: kind, a number of its own, and its place on the sheet). */
export class Heap {
  constructor() { this.p = []; this.n = []; this.o = []; this.i = []; }
  add(g, kind, { m = null, seed = 0 } = {}) { if (m) g.applyMatrix4(m); const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), first = this.p.length / 3; for (let i = 0; i < p.count; i += 1) { this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.o.push(kind, seed, t?.getX(i) ?? 0, t?.getY(i) ?? 0); } const turn = m && m.determinant() < 0; if (g.index) for (let i = 0; i < g.index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((q) => first + g.index.getX(i + q)); this.i.push(a, turn ? c : b, turn ? b : c); } else for (let i = 0; i < p.count; i += 1) this.i.push(first + i); g.dispose(); return this; }
  mesh(material, { casts = true, takes = true } = {}) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(this.o, 4)); g.setIndex(this.i); const mesh = quiet(new THREE.Mesh(g, material), takes, casts); mesh.frustumCulled = false; this.triangles = this.i.length / 3; return mesh; }
}
/** A stone: a ball pushed about by lumps, flat where `flat` says. */
export function stone(seed, r, { detail = 3, rough = 0.16, sx = 1, sy = 1, sz = 1, flat = 9 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position'), k = (i) => some(seed * 7 + i, 5) * 9, a = [0, 1, 2, 3, 4, 5].map(k), n = V(); const f = (x, y, z) => 1 + rough * (Math.sin(x * 2.1 + a[0]) * Math.cos(z * 1.9 + a[1]) + 0.6 * Math.sin(y * 3.7 + a[2] + x * 1.3) + 0.3 * Math.sin(z * 6.1 + a[3] + y * 4.2) + 0.18 * Math.sin(x * 11 + a[4] + z * 7) * Math.cos(y * 9 + a[5]));
  for (let i = 0; i < p.count; i += 1) { n.fromBufferAttribute(p, i); const q = f(n.x, n.y, n.z); p.setXYZ(i, n.x * q * r * sx, Math.min(n.y * q * r * sy, flat + 0.012 * Math.sin(n.x * 5 + a[0]) + 0.05 * Math.max(0, n.y * q * r * sy - flat)), n.z * q * r * sz); }
  // One smooth skin: corners that lie in one place share one way out.
  g.deleteAttribute('normal'); g.computeVertexNormals(); const at = new Map(), m = g.getAttribute('normal'), key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; for (let i = 0; i < p.count; i += 1) { const v = at.get(key(i)) ?? V(); v.x += m.getX(i); v.y += m.getY(i); v.z += m.getZ(i); at.set(key(i), v); } for (let i = 0; i < p.count; i += 1) { n.copy(at.get(key(i))).normalize(); m.setXYZ(i, n.x, n.y, n.z); } return g;
}
