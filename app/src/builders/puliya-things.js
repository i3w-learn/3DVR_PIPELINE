/**
 * The things of "The Greedy Dog" (puliya.js): the great white bone, the empty pot, the dry leaf, the
 * earth he digs, and what is light and short: dust, drops, sparks, the soft light under a pointer.
 *
 * Each is shown by numbers alone, for the moment it is asked for: nothing here remembers. Places are in the space of the set. Registers nothing.
 */
import { BONE } from './puliya-bone-shape.js';
import { DOG } from './puliya-dog-shape.js';
import { read } from './puliya-body.js';
import { sprites, softDot } from './finish-kit.js';
import { LEVEL, twin } from './puliya-water.js';
import { ground, onSheet, sheetStuff } from './puliya-place.js';
import { TAU, V, clamp01, mix, mix3, rgb, shape, smooth, solid, some } from './puliya-stuff.js';

/** A kneaded shape without bones as a mesh of the sheet: `name` the picture that lies on it, `scale` how often. */
export function kneaded(made, name, scale, stuff) { const g = read(made), P = g.attributes.position.array, N = g.attributes.normal.array, T = []; for (let i = 0; i < P.length; i += 3) { const flat = Math.abs(N[i + 1]) > 0.7; T.push(...onSheet(name, Math.abs(((P[i] * scale + 8.5) % 2) - 1), Math.abs((((flat ? P[i + 2] : P[i + 1]) * scale + 8.5) % 2) - 1))); } g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); for (const k of ['own', 'lie', 'lay', 'skinIndex', 'skinWeight']) g.deleteAttribute(k); return solid(new THREE.Mesh(g, stuff)); }

const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(), S = V();

/** In his mouth: where the head lies from where it was kneaded, and how large the bone is there. */
const SHIFT = DOG.marks.head, HELD = 1.16;
export class Bone {
  constructor(set) { this.set = set; this.mesh = kneaded(BONE, 'bone', 7, sheetStuff({ rough: 0.42, key: 'bone' })); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; set.add(this.mesh); this.twin = twin(this.mesh, sheetStuff({ wet: false, rough: 0.42, key: 'bone' }), { strong: 1, lift: 0.3, tint: 0 }); this.twin.renderOrder = 3.35; this.at = V(); }
  /** How much larger the other one's bone seems: that is why he wants it. */
  seems(k) { this.twin.scale.setScalar(k); this.twin.updateMatrix(); }
  /** Where it is: `mouth`: in the dog's jaws; or lying at [x, y, z] turned [pitch, yaw, roll]; `null`: not there. */
  show(dog, how) {
    const { mesh, set } = this; mesh.visible = Boolean(how) && (how.size ?? 1) > 0.01; dog.u.held.value.w = 0; if (!mesh.visible) return; const place = ([x, y, z], [a, b, c] = [0, 0, 0], s = 1) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(a, b, c, 'YXZ')), S.setScalar(s));
    // Between the teeth: across the jaws, just behind the corner teeth, and it swings a little as he goes.
    const held = () => { const h = dog.body.joint.jaw, r = dog.body.joint.head; void h; M2.copy(set.matrixWorld).invert().multiply(r.matrixWorld); const o = dog.body.at.head; return M2.multiply(new THREE.Matrix4().compose(P.set(0.004 + SHIFT[0] - o[0], 0.6035 + SHIFT[1] - o[1], 0.4265 + SHIFT[2] - o[2]), Q.setFromEuler(E.set(0.1, 0, 0.06 + (how.swing ?? 0), 'YXZ')), S.setScalar(HELD))); };
    if (how.mouth >= 1) mesh.matrix.copy(held()); else if (!how.mouth) mesh.matrix.copy(place(how.at, how.turn, how.size ?? 1)); else { const a = place(how.at, how.turn, how.size ?? 1).clone(), b = held(), p1 = V(), p2 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s1 = V(), s2 = V(); a.decompose(p1, q1, s1); b.decompose(p2, q2, s2); mesh.matrix.compose(p1.lerp(p2, how.mouth), q1.slerp(q2, how.mouth), s1.lerp(s2, how.mouth)); }
    this.at.setFromMatrixPosition(mesh.matrix); mesh.matrixWorldNeedsUpdate = true; dog.u.held.value.set(0.599 + SHIFT[1], 0.42 + SHIFT[2], 0.03, 0.85 * (how.mouth ?? 0));
  }
}

/** A round clay pot for water (matka) that lies on its side, quite empty: a full belly, a narrow neck, a rolled rim, a painted band round its shoulder; dark inside. Its mouth looks along +z. */
export class Pot {
  constructor(set) {
    const out = [[0.0005, -0.119], [0.045, -0.115], [0.085, -0.096], [0.113, -0.061], [0.1255, -0.015], [0.122, 0.018], [0.1185, 0.028], [0.1175, 0.031], [0.1135, 0.040], [0.112, 0.043], [0.099, 0.061], [0.0965, 0.064], [0.08, 0.079], [0.059, 0.09], [0.052, 0.1], [0.0515, 0.111], [0.057, 0.121], [0.068, 0.127], [0.0745, 0.1335], [0.0715, 0.1395], [0.062, 0.1385], [0.0505, 0.129], [0.045, 0.114]], inn = [[0.046, 0.098], [0.062, 0.082], [0.096, 0.05], [0.114, 0.0], [0.104, -0.055], [0.0005, -0.107]], line = [...out, ...inn], n = 26, P0 = [], C = [], T = [], I = [], clay = [1.12, 0.70, 0.50], pale = [1.42, 0.98, 0.74], soot = [0.62, 0.36, 0.27], paint = [1.75, 2.6, 3.9];
    for (let j = 0; j < line.length; j += 1) for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU, [r, y] = line[j], deep = j >= out.length ? (j - out.length + 1) / inn.length : 0, chip = j >= 16 && j <= 21 ? 0.009 * smooth((Math.cos(a - 1.1) - 0.86) / 0.1) : 0; P0.push(Math.sin(a) * r, -Math.cos(a) * r, y - chip); let c = mix3(clay, pale, clamp01(0.45 + 0.4 * Math.sin(a * 2 + y * 22) + 0.3 * (some(i + j * 7, 3) - 0.5))); if (j < 4) c = mix3(c, soot, 0.75 - 0.16 * j); if (j === 6 || j === 7 || j === 10 || j === 11) c = paint; if (j === 20 || j === 21) c = c.map((v) => v * 0.7); if (j === 22) c = c.map((v) => v * 0.34); if (deep) c = c.map((v) => v * mix(0.16, 0.05, deep)); C.push(...c); T.push(...onSheet('soil', Math.abs(((i / n) * 2) % 2 - 1), clamp01(j / 23))); if (i < n && j < line.length - 1) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
    // Between the two white lines of the band a row of dots.
    for (let i = 0; i < 18; i += 1) { const a = (i / 18) * TAU, at = P0.length / 3, y0 = 0.052, r0 = 0.1068; for (const [u, y] of [[-0.075, 0], [0, -0.0075], [0.075, 0], [0, 0.0075]]) { const r = r0 + 0.0012 - y * 0.62; P0.push(Math.sin(a + u) * r, -Math.cos(a + u) * r, y0 + y); C.push(...paint); T.push(...onSheet('soil', 0.5, 0.5)); } I.push(at, at + 2, at + 1, at, at + 3, at + 2); }
    this.mesh = solid(new THREE.Mesh(shape(P0, null, I, { color: [C, 3], uv: [T, 2] }), sheetStuff({ wet: false, two: true, rough: 0.72, key: 'pot' }))); this.group = new THREE.Group(); this.group.add(this.mesh); set.add(this.group);
  }
  /** At [x, z], its mouth turned to `yaw`, rolled by `roll` radians to its side. */
  show(x, z, yaw, roll) { const r = 0.1235, c = Math.cos(yaw), s = Math.sin(yaw); this.group.position.set(x + c * -roll * r, ground(x, z) + r - 0.004, z - s * -roll * r); this.group.rotation.set(0.02, yaw, roll, 'YXZ'); }
}

/** A dry leaf of the mango tree. */
export class Leaf {
  constructor(set) {
    // A blade with a stalk: a strong rib along the middle, side veins that run forward from it, a soft wave along the edge.
    const P0 = [], N = [], C = [], T = [], I = [], a = rgb('#a8581f'), b = rgb('#e2a63e'), dark = rgb('#7a3d18'), pale = rgb('#f3cf7c'), L = 26, W = [-1, -0.78, -0.55, -0.32, -0.08, 0.08, 0.32, 0.55, 0.78, 1], n = W.length;
    for (let i = 0; i <= L; i += 1) { const k = i / L, stalk = k < 0.13, u = clamp01((k - 0.13) / 0.87), w = stalk ? 0.0019 : 0.0019 + 0.029 * Math.sin(Math.PI * u ** 0.78) ** 0.8 * (1 - 0.25 * u), z = (k - 0.5) * 0.19, y = 0.02 * Math.sin(k * 3.4) + 0.012 * k; for (const s of W) { const o = Math.abs(s), vein = stalk || o < 0.1 ? 1 : Math.max(0, 1 - Math.abs((((u * 8.5 - o * 1.7) % 1) + 1) % 1 - 0.5) * 5.5) * 0.75; P0.push(s * w, y + (stalk ? 0 : 0.012 * o + 0.0028 * Math.sin(k * 24 + s * 2) * o * o), z); N.push(-s * 0.45, 0.9, 0.1); C.push(...mix3(mix3(mix3(a, b, clamp01(0.15 + 0.75 * u + 0.25 * o * Math.sin(k * 9 + s * 3))), dark, 0.55 * o ** 6), stalk ? dark : pale, vein * (stalk ? 0.8 : 0.72)).map((v) => v * 1.15)); T.push(...onSheet('bone', 0.5 + 0.3 * s, k)); } if (i < L) for (let q = 0; q < n - 1; q += 1) { const o = i * n + q; I.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); } }
    this.mesh = solid(new THREE.Mesh(shape(P0, N, I, { color: [C, 3], uv: [T, 2] }), sheetStuff({ wet: false, two: true, key: 'dry' }))); set.add(this.mesh);
  }
  show(at, turn, there = true) { this.mesh.visible = there; if (there) { this.mesh.position.set(...at); this.mesh.rotation.set(...turn, 'YXZ'); } }
}

/** The dug earth: a heap that grows, the hole before it, and clods that fly. */
export class Soil {
  constructor(set) {
    const P0 = [], C = [], T = [], I = [], n = 18, m = 6; for (let j = 0; j <= m; j += 1) for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU, k = j / m, r = k * (1 + 0.12 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5)), h = (1 - smooth(k)) * (1 + 0.16 * Math.sin(a * 4 + k * 9) + 0.1 * Math.sin(a * 7 - k * 5)); P0.push(Math.cos(a) * r, h - 0.03 * k, Math.sin(a) * r); const v = mix(1.05, 0.82, k) * (0.86 + 0.28 * some(i * 7 + j, 71)); C.push(v, v * 0.94, v * 0.88); T.push(...onSheet('soil', 0.5 + 0.45 * Math.cos(a) * k, 0.5 + 0.45 * Math.sin(a) * k)); if (j < m && i < n) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
    this.heap = solid(new THREE.Mesh(shape(P0, null, I, { color: [C, 3], uv: [T, 2] }), sheetStuff({ wet: false, key: 'soil' }))); set.add(this.heap);
    // The hole: a dark soft round on the ground.
    this.hole = sprites(1, softDot(), { flat: true, order: 1 }); set.add(this.hole.mesh); const g = new THREE.IcosahedronGeometry(1, 0), k = g.attributes.position.count, white = new Float32Array(k * 3).fill(0.62), uv = new Float32Array(k * 2); for (let i = 0; i < k; i += 1) { const [u, v] = onSheet('soil', some(i, 5), some(i, 6)); uv.set([u, v], i * 2); } g.setAttribute('color', new THREE.BufferAttribute(white, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.count = 90; this.clods = solid(new THREE.InstancedMesh(g, sheetStuff({ wet: false, key: 'soil' }), this.count)); this.clods.frustumCulled = false; set.add(this.clods); this.o = new THREE.Object3D();
  }
  begin() { this.used = 0; this.hole.begin(); this.heap.visible = false; }
  /** `much` 0 to 1: how far he has dug at [x, z]; `back`: which way (radians) the earth is thrown. */
  dug(x, z, back, much) { if (much <= 0) return; const y = ground(x, z); this.heap.visible = true; this.heap.position.set(x + Math.sin(back) * 0.2, y - 0.004, z + Math.cos(back) * 0.2); this.heap.scale.set(0.15 + 0.05 * much, 0.085 * much + 0.002, 0.12 + 0.04 * much); this.hole.add(x, y + 0.006, z, 0.36 * (0.5 + 0.5 * much), 0.25 * (0.5 + 0.5 * much), '#2b160b', 0.9 * smooth(much * 2)); }
  /** Earth that flies `t` seconds after it was thrown at [x, y, z] towards `back`; `high`, `fast`: how strongly. */
  fly(t, [x, y, z], back, many, seed, { high = 1, fast = 1 } = {}) { if (t < 0 || t > 1.1) return; for (let i = 0; i < many && this.used < this.count; i += 1) { const a = back + 0.9 * (some(i, seed) - 0.5), v = (0.35 + 0.55 * some(i, seed + 1)) * fast, up = (1.0 + 0.9 * some(i, seed + 2)) * high, h = y + up * t - 2.6 * t * t; if (h < y - 0.02) continue; const s = (0.009 + 0.017 * some(i, seed + 3) ** 2) * smooth((1.1 - t) / 0.2); this.o.position.set(x + Math.sin(a) * v * t, h, z + Math.cos(a) * v * t); this.o.rotation.set(t * 9 * some(i, 4), t * 7, i); this.o.scale.setScalar(s); this.o.updateMatrix(); this.clods.setMatrixAt(this.used, this.o.matrix); this.used += 1; } }
  end() { this.hole.end(); this.clods.count = this.used; this.clods.visible = this.used > 0; this.clods.instanceMatrix.needsUpdate = true; }
}

/** What is light: dust that hangs in the sun, drops, sparks, and the breath of light where a pointer rests. */
export class Bits {
  constructor(set) { this.soft = sprites(220, softDot(), { order: 5 }); this.gold = sprites(90, softDot(), { order: 6, glow: 0.75 }); set.add(this.soft.mesh, this.gold.mesh); }
  begin() { this.soft.begin(); this.gold.begin(); }
  end() { this.soft.end(); this.gold.end(); }
  /** A cloud of dust that rises, spreads and is gone. */
  puff(t, [x, y, z], { many = 10, size = 0.07, wide = 0.14, high = 0.08, long = 1.1, strong = 0.5, seed = 0, hue = '#d9bd8e', way = [0, 0] } = {}) { if (t < 0 || t > long) return; const k = t / long; for (let i = 0; i < many; i += 1) { const a = some(i, seed + 1) * TAU, r = wide * (0.25 + 0.75 * some(i, seed + 2)) * (1 - (1 - k) ** 2.4), s = size * (0.45 + 0.6 * some(i, seed + 4)) * (0.5 + 1.1 * k); this.soft.add(x + Math.cos(a) * r + way[0] * k, y + high * (0.3 + 0.7 * some(i, seed + 3)) * (1 - (1 - k) ** 2) + s * 0.2, z + Math.sin(a) * r * 0.7 + way[1] * k, s, s, hue, strong * (0.6 + 0.4 * some(i, seed + 5)) * (1 - smooth(k)) * smooth(k * 9), a); } }
  /** A few points of light round a place, for something found. */
  sparks(t, [x, y, z], { many = 9, wide = 0.2, long = 1.4, size = 0.05, seed = 0 } = {}) { if (t < 0 || t > long) return; for (let i = 0; i < many; i += 1) { const from = 0.35 * some(i, seed), q = clamp01((t - from) / (long - from)), a = (i / many) * TAU + some(i, seed + 1), r = wide * (0.5 + 0.6 * smooth(q)), s = size * (0.6 + 0.6 * some(i, seed + 2)) * Math.sin(Math.PI * q); if (s > 0.002) { this.gold.add(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, z + 0.03, s, s, '#ffe9a8', 0.95, 0); } } }
  /** A gleam that runs over something bright. */
  gleam([x, y, z], k, size) { if (k > 0.01) { this.gold.add(x, y, z, size, size, '#fff2c8', 0.7 * k, 0); this.gold.add(x, y, z, size * 2.6, size * 0.16, '#fffbe8', 0.8 * k, 0.3); this.gold.add(x, y, z, size * 0.16, size * 1.8, '#fffbe8', 0.65 * k, 0.3); } }
  halo([x, y, z], size, k) { if (k > 0.01) this.gold.add(x, y, z, size, size, '#ffdf9a', 0.3 * k, 0); }
  /** Drops thrown up out of the water at [x, z]. */
  drops(t, [x, z], { many = 12, high = 1.1, wide = 0.3, size = 0.014, seed = 0 } = {}) { if (t < 0 || t > 1.2) return; for (let i = 0; i < many; i += 1) { const a = some(i, seed + 1) * TAU, v = wide * (0.4 + 0.6 * some(i, seed + 2)), up = high * (0.55 + 0.45 * some(i, seed + 3)), h = LEVEL + up * t - 2.4 * t * t; if (h < LEVEL) continue; const s = size * (0.6 + 0.8 * some(i, seed + 4)); this.soft.add(x + Math.cos(a) * v * t, h, z + Math.sin(a) * v * t, s, s * 1.3, '#e8f6fa', 0.85, 0); this.gold.add(x + Math.cos(a) * v * t - s * 0.2, h + s * 0.2, z + Math.sin(a) * v * t + 0.002, s * 0.5, s * 0.5, '#ffffff', 0.9, 0); } }
}
