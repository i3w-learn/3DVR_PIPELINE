/**
 * The mason and the carpenter of the hill town in "What time is it? O'clock" (samay.js): beams with worn edges, walls, turned
 * posts, slates. Every shape carries its own colour and lies on the pictures of stone and wood in true metres, so that a stone
 * is as large on the tower as on the school. All of one kind goes into one mesh. Registers nothing.
 */
import { TAU, V, picture, shady, some } from './samay-stuff.js';

/** How many metres one picture is wide: [across, up]. */
const METRES = { wall: [2.0, 2.0], floor: [2.8, 2.8], wood: [0.5, 1.0], plaster: [2.2, 2.2] };
let kinds = null;
/** The materials, made once a lesson. */
export function kindsOf() {
  if (kinds) return kinds; const two = (n) => ({ map: picture(`samay_${n}.webp`), normalMap: picture(`samay_${n}_n.webp`, { raw: true }) }), std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, envMapIntensity: 0.5, shadowSide: THREE.DoubleSide, ...o }), nrm = (k) => new THREE.Vector2(k, k), wood = two('wood');
  kinds = { wall: std({ ...two('wall'), normalScale: nrm(0.95), roughness: 0.92 }), floor: std({ ...two('floor'), normalScale: nrm(0.9), roughness: 0.86 }), wood: std({ ...wood, normalScale: nrm(0.42), roughness: 0.78 }), plaster: std({ map: picture('plaster_color.jpg'), roughness: 0.94 }), slate: std({ map: picture('panghat_stone.webp'), normalMap: wood.normalMap, normalScale: nrm(0.35), roughness: 0.62, side: THREE.DoubleSide }), brass: std({ color: '#ffffff', roughness: 0.27, metalness: 0.92, envMapIntensity: 2.4 }), plain: std({ roughness: 0.62 }), iron: std({ roughness: 0.5, metalness: 0.55, envMapIntensity: 1 }) }; kinds.stone = std({ map: kinds.slate.map, roughness: 0.9 }); kinds.carve = kinds.wood; /* carving throws no shadow of its own */ METRES.carve = METRES.wood; METRES.stone = [0.8, 0.8]; METRES.slate = [0.9, 0.9]; METRES.brass = METRES.plain = METRES.iron = [1, 1]; return kinds;
}
export const letKindsGo = () => { if (!kinds) return; for (const m of Object.values(kinds)) { for (const k of ['map', 'normalMap']) m[k]?.dispose(); m.dispose(); } kinds = null; };

/** A box with its edges taken off by `e`: [wide, high, deep]. Twenty-six sides, 44 triangles. */
export function beam(w, h, d, e = 0.012) {
  const x = w / 2, y = h / 2, z = d / 2, p = [], quad = (a, b, c, q) => p.push(...a, ...b, ...c, ...a, ...c, ...q), s = [x, y, z], r = Math.min(e, x * 0.9, y * 0.9, z * 0.9);
  for (let axis = 0; axis < 3; axis += 1) { const u = (axis + 1) % 3, v = (axis + 2) % 3; for (const side of [-1, 1]) { const at = (i, j) => { const q = [0, 0, 0]; q[axis] = side * s[axis]; q[u] = i * (s[u] - r); q[v] = j * (s[v] - r); return q; }; if (side > 0) quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)); else quad(at(-1, -1), at(-1, 1), at(1, 1), at(1, -1)); }
    /* the twelve edges, four along each axis */ for (const i of [-1, 1]) for (const j of [-1, 1]) { const at = (k, first) => { const q = [0, 0, 0]; q[axis] = k * (s[axis] - r); q[u] = i * (first ? s[u] : s[u] - r); q[v] = j * (first ? s[v] - r : s[v]); return q; }; if (i * j < 0) quad(at(-1, 1), at(1, 1), at(1, 0), at(-1, 0)); else quad(at(-1, 1), at(-1, 0), at(1, 0), at(1, 1)); } }
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const a = [i * x, j * (y - r), k * (z - r)], b = [i * (x - r), j * y, k * (z - r)], c = [i * (x - r), j * (y - r), k * z]; if (i * j * k > 0) p.push(...a, ...b, ...c); else p.push(...a, ...c, ...b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
/** A plain box, for what is far. */
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A turned thing standing up: [r, y] from below. */
export const lathe = (rows, n = 12) => new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), n);
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s));
/** A plate cut out of a shape, `deep` thick, with a small worn edge. */
export const cut = (shape, deep, bevel = 0.006, fine = 8) => { const g = new THREE.ExtrudeGeometry(shape, { depth: deep - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: fine }); g.translate(0, 0, bevel); return g; };
/** The outline of a cusped arch `w` wide: straight to `foot`, then up to `top`; from the left foot to the right one, as points. */
export function archLine(w, foot, top, cusps = 5, deep = 0.045, n = 5) { const p = [], h = top - foot, on = (a) => [-Math.cos(a) * (w / 2), foot + Math.sin(a) ** 0.86 * h]; for (let i = 0; i < cusps; i += 1) for (let j = 0; j <= n; j += 1) { if (j === 0 && i) continue; const a = ((i + j / n) / cusps) * Math.PI, [x, y] = on(a), k = Math.sin((j / n) * Math.PI) ** 0.7 * deep, mid = foot + h * 0.2, l = Math.hypot(x, y - mid) || 1; p.push([x + (x / l) * k, y + ((y - mid) / l) * k]); } return p; }

/** Where the eyes of a child can ever be in the square: the corners of that room. */
const ROOM = [-1.1, 0.8].flatMap((x) => [0.7, 1.95].flatMap((y) => [2.2, 6.6].map((z) => [x, y, z])));
/** Whether a side of a shape can be seen from anywhere in it. What never can is not drawn: half of all there is. */
function seen(P, i) { const a = i * 9, u = [P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]], v = [P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return ROOM.some((e) => n[0] * (e[0] - P[a]) + n[1] * (e[1] - P[a + 1]) + n[2] * (e[2] - P[a + 2]) > 0); }
/** The same for what turns round the axis of the dial: its back is left away. */
export function front(geometry) { const g = geometry.index ? geometry.toNonIndexed() : geometry; if (g !== geometry) geometry.dispose(); const P = g.attributes.position.array, keep = []; for (let i = 0; i < P.length / 9; i += 1) { const a = i * 9, u = [P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]], v = [P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[2] > -0.5 * Math.hypot(...n)) keep.push(i); } return only(g, keep); }
function only(g, keep) { const out = new THREE.BufferGeometry(); for (const [k, q] of Object.entries(g.attributes)) { const w = q.itemSize * 3, all = new Float32Array(keep.length * w); keep.forEach((i, j) => all.set(q.array.subarray(i * w, i * w + w), j * w)); out.setAttribute(k, new THREE.BufferAttribute(all, q.itemSize)); } g.dispose(); return out; }

/** Gathers shapes, each with a colour, and makes one mesh of each kind. */
export class Pile {
  constructor() { this.list = new Map(); }
  /** `where`: a matrix; `along`: 'x', 'y' or 'z': which way the grain of wood runs (else each side by itself); `shift`: a number that moves the picture. */
  add(kind, geometry, where = null, color = '#ffffff', { along = null, shift = null, keep = false } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry; if (g === geometry && keep) g = geometry.clone(); else if (g !== geometry && !keep) geometry.dispose(); const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = new Float32Array(p.count * 2), [mu, mv] = (kindsOf(), METRES[kind]), s = shift ?? (this.n = (this.n ?? 0) + 1), du = some(s, 3), dv = some(s, 5);
    for (let i = 0; i < p.count; i += 3) { let nx = 0, ny = 0, nz = 0; for (let q = 0; q < 3; q += 1) { nx += Math.abs(n.getX(i + q)); ny += Math.abs(n.getY(i + q)); nz += Math.abs(n.getZ(i + q)); } for (let q = i; q < i + 3; q += 1) { const x = p.getX(q), y = p.getY(q), z = p.getZ(q); let a, b; if (along === 'x') { b = x; a = nz > ny ? y : z; } else if (along === 'y') { b = y; a = nz > nx ? x : z; } else if (along === 'z') { b = z; a = ny > nx ? x : y; } else if (ny > nx && ny > nz) { a = x; b = z; } else if (nx > nz) { a = z; b = y; } else { a = x; b = y; } uv[q * 2] = a / mu + du; uv[q * 2 + 1] = b / mv + dv; } }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (where) g.applyMatrix4(where); const c = new THREE.Color(color), col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 1) col.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!this.list.has(kind)) this.list.set(kind, []); this.list.get(kind).push(g); return this;
  }
  /** Walls lie on the stones by where they stand in the world, so courses run on round a corner. */
  wall(geometry, where, color = '#ffffff', kind = 'wall') { let g = geometry.index ? geometry.toNonIndexed() : geometry; if (where) g.applyMatrix4(where); return this.add(kind, g, null, color, { shift: 0 }); }
  /** All of it on `set`. */
  build(set, { casts = true, takes = true, materials = kindsOf() } = {}) { const out = {}; for (const [kind, list] of this.list) { let g = joined(list); { const P = g.attributes.position.array, keep = []; for (let i = 0; i < P.length / 9; i += 1) if (seen(P, i)) keep.push(i); g = only(g, keep); } const m = shady(new THREE.Mesh(g, materials[kind]), casts, takes); set.add(m); out[kind] = m; } this.list.clear(); return out; }
}
function joined(list) { const n = list.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry(); for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const all = new Float32Array(n * size); let q = 0; for (const g of list) { all.set(g.attributes[k].array, q); q += g.attributes[k].count * size; } out.setAttribute(k, new THREE.BufferAttribute(all, size)); } for (const g of list) g.dispose(); return out; }
export { TAU };
