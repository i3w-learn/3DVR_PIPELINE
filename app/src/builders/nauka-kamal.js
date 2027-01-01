/**
 * Lotus for "Three-letter words" (nauka.js): the great flower that opens out of the water when कमल is said, the small ones of the bay, and their leaves.
 *
 * A petal is a curved blade: it leans out at its foot by one angle and bends by another; `open` (0 a bud, 1 wide open) goes between the two states, the outer
 * petals first. The leaves are one instanced shape with the photographed leaf of assets/textures/jalrani_lotus.webp. Registers nothing.
 */
import { L } from './nauka-gagan.js';
import { wetted } from './nauka-tat.js';
import { TAU, clamp01, mix, patch, picture, quiet, shady, smooth, some } from './nauka-stuff.js';

/** The rings of petals, from outside in: how many, how long, how wide; closed and open: how far they lean at the foot, how far they bend up to the tip (radians); when they begin to open. */
const RINGS = [
  { n: 8, long: 0.84, wide: 0.30, turn: 0.2, shut: [0.62, -1.15], open: [1.18, -0.30], at: 0.0, foot: 0.13 },
  { n: 8, long: 0.96, wide: 0.31, turn: 0.59, shut: [0.50, -0.96], open: [0.92, -0.36], at: 0.10, foot: 0.12 },
  { n: 8, long: 0.96, wide: 0.29, turn: 0.2, shut: [0.40, -0.78], open: [0.66, -0.34], at: 0.22, foot: 0.10 },
  { n: 6, long: 0.80, wide: 0.25, turn: 0.5, shut: [0.30, -0.60], open: [0.42, -0.36], at: 0.34, foot: 0.08 },
];
const rows = new Map(), rowOf = (UP) => rows.get(UP) ?? rows.set(UP, Array.from({ length: UP + 1 }, (_, j) => 1 - (1 - j / UP) ** 1.55)).get(UP);
/** How wide a petal is at each place from foot to tip: a spoon, widest over its middle, with a small point. */
const wides = new Map(), wideOf = (UP) => wides.get(UP) ?? wides.set(UP, rowOf(UP).map((v, j) => (j === UP ? 0.0 : (0.36 + 0.68 * smooth(v / 0.62)) * Math.max(0, 1 - (Math.max(0, v - 0.40) / 0.60) ** 2.2) ** 0.72))).get(UP);
/** The soft shine and the colours of a petal: deep rose at the tip, cream at the foot, fine veins; the light comes through it. */
function petalStuff() {
  return wetted(new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: 0.5, envMapIntensity: 0.6, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffc4dc') }), 'petal', 0.012, (s) => {
    s.uniforms.nSun = L.sun; s.uniforms.nTo = L.to; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 leaf; varying vec3 vLeaf; varying vec3 vRoomN;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = leaf; vRoomN = mat3(modelMatrix) * normal;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec3 vLeaf; varying vec3 vRoomN; uniform vec3 nSun, nTo;'], ['#include <color_fragment>', /* glsl */ `
{ float u = vLeaf.x, v = vLeaf.y; vec3 foot = vec3(0.90, 0.74, 0.60), mid = vec3(0.88, 0.40, 0.52), tip = vec3(0.74, 0.085, 0.27); vec3 c = mix(foot, mid, smoothstep(0.10, 0.58, v)); c = mix(c, tip, smoothstep(0.50, 1.0, v + 0.10 * u * u)); float fan = u * (7.0 + 5.0 * (1.0 - v)), vein = abs(fract(fan) - 0.5) * 2.0, thin = fwidth(fan) * 2.0; c *= 1.0 - 0.07 * (1.0 - smoothstep(0.05, 0.5 + thin, vein)) * smoothstep(0.05, 0.3, v) * (1.0 - smoothstep(0.3, 0.8, thin)); c *= 0.94 + 0.08 * vLeaf.z; c *= mix(0.55, 1.0, smoothstep(0.0, 0.34, v)); diffuseColor.rgb = c; }`],
      ['#include <emissivemap_fragment>', '{ float through = max(0.0, -dot(normalize(vRoomN) * (gl_FrontFacing ? 1.0 : -1.0), nTo)); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.52, 0.55) * nSun * through * 0.42; }']]);
  });
}

export class Kamal {
  /** `size`: metres for one unit; the longest petal is about one unit. */
  constructor(on, { size = 1, seed = 1, stuff = null, fine = true } = {}) {
    const ACROSS = this.A = fine ? 6 : 4, UP = this.U = fine ? 10 : 4, ROW = this.R = rowOf(UP);
    this.group = new THREE.Group(); this.group.scale.setScalar(size); on.add(this.group); this.own = !stuff; this.stuff = stuff ?? petalStuff(); this.petals = []; let n = 0; RINGS.forEach((r, k) => { for (let i = 0; i < r.n; i += 1) { n += 1; this.petals.push({ r, k, a: r.turn + (i / r.n) * TAU + 0.10 * (some(n, seed) - 0.5), long: r.long * (0.95 + 0.1 * some(n, seed + 1)), wide: r.wide * (0.94 + 0.12 * some(n, seed + 2)), own: some(n, seed + 3), late: 0.06 * some(n, seed + 4) }); } });
    const many = this.petals.length * (ACROSS + 1) * (UP + 1), leaf = new Float32Array(many * 3), index = []; let o = 0; for (const p of this.petals) { const first = o / 3; for (let j = 0; j <= UP; j += 1) for (let i = 0; i <= ACROSS; i += 1) { leaf.set([(i / ACROSS) * 2 - 1, ROW[j], p.own], o); o += 3; if (j < UP && i < ACROSS) { const a = first + j * (ACROSS + 1) + i; index.push(a, a + 1, a + ACROSS + 1, a + 1, a + ACROSS + 2, a + ACROSS + 1); } } }
    const g = this.shape = new THREE.BufferGeometry(); this.at = new Float32Array(many * 3); this.nr = new Float32Array(many * 3); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nr, 3)); g.setAttribute('leaf', new THREE.BufferAttribute(leaf, 3)); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 1.3); this.mesh = shady(new THREE.Mesh(g, this.stuff)); this.group.add(this.mesh);
    /* the heart: a green-gold cup with its seeds, and a ring of golden threads */ { const at = [], hue = [], idx = [], c = new THREE.Color(), put = (x, y, z, h, k = 1) => { c.set(h).multiplyScalar(k); at.push(x, y, z); hue.push(c.r, c.g, c.b); return at.length / 3 - 1; }, ring = (list) => { for (let q = 0; q < list.length - 1; q += 1) for (let i = 0; i < 20; i += 1) { const a = list[q] + i, b = list[q] + ((i + 1) % 20), d = list[q + 1] + i, e = list[q + 1] + ((i + 1) % 20); idx.push(a, d, b, b, d, e); } }; const rows = [[0.05, 0.02, '#a8862a'], [0.085, 0.13, '#c9a63a'], [0.125, 0.235, '#d8c04e'], [0.118, 0.255, '#cfc75c'], [0.0, 0.262, '#c4c455']].map(([r, y, h]) => { const f = at.length / 3; for (let i = 0; i < 20; i += 1) put(Math.cos((i / 20) * TAU) * r, y, Math.sin((i / 20) * TAU) * r, h); return f; }); ring(rows); for (let i = 0; i < 13; i += 1) { const r = i ? (i < 5 ? 0.045 : 0.088) : 0, a = i < 5 ? (i / 4) * TAU : ((i - 5) / 8) * TAU + 0.3, x = Math.cos(a) * r, z = Math.sin(a) * r, f = put(x, 0.276, z, '#6f7a26'); for (let k = 0; k < 6; k += 1) put(x + Math.cos((k / 6) * TAU) * 0.014, 0.26, z + Math.sin((k / 6) * TAU) * 0.014, '#8a8f34'); for (let k = 0; k < 6; k += 1) idx.push(f, f + 1 + ((k + 1) % 6), f + 1 + k); }
      for (let i = 0; i < 44; i += 1) { const a = (i / 44) * TAU + some(i, 3) * 0.1, l = 0.19 + 0.05 * some(i, 5), lean = 0.55 + 0.4 * some(i, 6), dx = Math.cos(a), dz = Math.sin(a), b0 = 0.085, w = 0.007, sx = -dz * w, sz = dx * w, mid = [b0 + Math.sin(lean * 0.7) * l * 0.6, 0.07 + Math.cos(lean * 0.7) * l * 0.6], tip = [b0 + Math.sin(lean) * l, 0.07 + Math.cos(lean * 0.9) * l], f = put(dx * b0 + sx, 0.07, dz * b0 + sz, '#e0a42a', 0.8); put(dx * b0 - sx, 0.07, dz * b0 - sz, '#e0a42a', 0.8); put(dx * mid[0] + sx, mid[1], dz * mid[0] + sz, '#f0b830'); put(dx * mid[0] - sx, mid[1], dz * mid[0] - sz, '#f0b830'); put(dx * tip[0] + sx * 1.9, tip[1], dz * tip[0] + sz * 1.9, '#ffd76a'); put(dx * tip[0] - sx * 1.9, tip[1], dz * tip[0] - sz * 1.9, '#ffd76a'); idx.push(f, f + 2, f + 1, f + 1, f + 2, f + 3, f + 2, f + 4, f + 3, f + 3, f + 4, f + 5); }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(hue, 3)); h.setIndex(idx); h.computeVertexNormals(); this.heart = shady(new THREE.Mesh(h, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.5 })), false); this.group.add(this.heart); }
    this.was = -1; this.open(0);
  }
  /** `k`: 0 a bud, 1 open; `breath`: a small wave that runs round the petals (a touch). */
  open(k, breath = 0, clock = 0) {
    if (Math.abs(k - this.was) < 0.0008 && !breath) return; this.was = breath ? -1 : k; const { at, nr, A: ACROSS, U: UP, R: ROW } = this, WIDE = wideOf(UP); let o = 0; for (const p of this.petals) { const { r } = p, q = smooth((k - r.at - p.late) / 0.6), wob = breath * Math.sin(clock * 7 + p.a * 2) * 0.10, a = mix(r.shut[0], r.open[0], q) + wob, b = mix(r.shut[1], r.open[1], q), foot = mix(r.foot * 0.75, r.foot, q), ca = Math.cos(p.a), sa = Math.sin(p.a), cup = mix(0.95, 0.42, q), l = p.long; for (let j = 0; j <= UP; j += 1) { const v = ROW[j], t = a + b * v, R = foot + (l * (Math.cos(a) - Math.cos(t))) / b, Y = (l * (Math.sin(t) - Math.sin(a))) / b, w = p.wide * WIDE[j], st = Math.sin(t), ct = Math.cos(t); for (let i = 0; i <= ACROSS; i += 1) { const u = (i / ACROSS) * 2 - 1, in1 = cup * w * u * u, side = u * w * (1 - 0.12 * cup * u * u), x = R - ct * in1, y = Y + st * in1; at[o] = x * ca - side * sa; at[o + 1] = y; at[o + 2] = x * sa + side * ca; const nx = -ct, ny = st, ns = -2 * cup * u, m = 1 / Math.hypot(1, ns), X = nx * m, S = ns * m; nr[o] = X * ca - S * sa; nr[o + 1] = ny * m; nr[o + 2] = X * sa + S * ca; o += 3; } } }
    this.shape.attributes.position.needsUpdate = true; this.shape.attributes.normal.needsUpdate = true;
  }
  mirror(paani) { paani.twin(this.mesh, { hue: '#e0688c' }).stuff.uniforms.lit.value = 0.16; paani.twin(this.heart, { vary: true }); }
  remove() { this.shape.dispose(); this.heart.geometry.dispose(); this.heart.material.dispose(); if (this.own) this.stuff.dispose(); this.group.removeFromParent(); }
}

/** The floating leaves: one shape, many of them. `list`: [x, z, how wide, turn]. */
export class Patte {
  constructor(on, list) {
    this.map = picture('jalrani_lotus.webp'); const n = 22, at = [0, 0, 0], uv = [0.2444, 0.7571], index = [], g = new THREE.BufferGeometry(); for (const [r, y, k] of [[0.55, 0.006, 0.54], [0.93, 0.012, 0.92], [1.0, 0.075, 0.985]]) for (let i = 0; i < n; i += 1) { const a = (i / n) * TAU, w = r > 0.9 ? 0.016 * Math.sin(a * 5) + 0.012 * Math.sin(a * 9 + 1) : 0; at.push(Math.cos(a) * (r + w), y + w * 0.8, Math.sin(a) * (r + w)); uv.push(0.2444 + Math.cos(a) * 0.232 * k, 0.7571 + Math.sin(a) * 0.232 * k); }
    for (let i = 0; i < n; i += 1) { const j = (i + 1) % n; index.push(0, 1 + j, 1 + i); for (const q of [0, 1]) { const a = 1 + q * n + i, b = 1 + q * n + j, c = a + n, d = b + n; index.push(a, b, c, b, d, c); } } g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
    this.stuff = wetted(new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.42, envMapIntensity: 0.7, side: THREE.DoubleSide, alphaTest: 0.3 }), 'pad'); this.list = list; this.mesh = quiet(new THREE.InstancedMesh(g, this.stuff, list.length), true); this.mesh.frustumCulled = false; const c = new THREE.Color(); list.forEach((_, i) => this.mesh.setColorAt(i, c.setRGB(0.80 + 0.5 * some(i, 8), 0.92 + 0.4 * some(i, 9), 0.75 + 0.3 * some(i, 7)))); on.add(this.mesh); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); this.show(0);
  }
  /** They lie on the water and rock a little; `push(x, z)` gives how far a wave lifts one there. */
  show(clock, push = null) { this.list.forEach(([x, z, r, turn], i) => { const a = Math.sin(clock * 0.9 + i * 1.7), b = Math.sin(clock * 0.7 + i * 2.3), up = push ? push(x, z) : 0; this.p.set(x + 0.012 * b, 0.004 + 0.004 * a + up, z + 0.012 * a); this.e.set(0.016 * a + up * 1.4, turn + 0.05 * b, 0.016 * b); this.m.compose(this.p, this.q.setFromEuler(this.e), this.s.setScalar(r)); this.mesh.setMatrixAt(i, this.m); }); this.mesh.instanceMatrix.needsUpdate = true; }
  mirror(paani) { void paani; /* what lies flat on the water has no mirror picture */ }
  get ready() { return Boolean(this.map.userData.ready); }
  remove() { this.mesh.geometry.dispose(); this.mesh.dispose(); this.stuff.dispose(); this.map.dispose(); this.mesh.removeFromParent(); }
}
/** Small flowers of the bay that never change: one shape for all. `list`: [x, z, size, how far open]. */
export class Phool {
  constructor(on, list) { this.group = new THREE.Group(); on.add(this.group); this.stuff = petalStuff(); this.all = list.map(([x, z, size, k], i) => { const f = new Kamal(this.group, { size, seed: i * 7 + 2, stuff: this.stuff, fine: false }); quiet(f.mesh, true); f.open(k); f.group.position.set(x, 0.02 + 0.10 * size, z); f.group.rotation.set(0.12 * Math.sin(i * 3), i * 1.3, 0.10 * Math.cos(i * 2)); return f; }); }
  mirror(paani) { for (const f of this.all) f.mirror(paani); }
  remove() { this.all.forEach((f) => f.remove()); this.stuff.dispose(); this.group.removeFromParent(); }
}
void quiet; void clamp01;
