/**
 * The six trees of "Trees around us" (vrikshmela.js), and a sapling, made by
 * hand in one soft toy style. What makes each one itself is kept, and big:
 *
 *   mango     a short thick trunk, a dense dark round crown of long leaves,
 *             mangoes on long stalks
 *   neem      a taller rough trunk, a light airy crown of feathery leaves (two
 *             rows of small saw-edged leaflets each), tiny yellow-green fruit
 *   banyan    a huge trunk, a very wide low crown, and roots that hang from
 *             the branches down to the ground
 *   coconut   one thin ringed trunk, a little curved, long feather leaves only
 *             at its top, green coconuts under them
 *   banana    a soft green stem, a few huge paddle leaves, one hanging bunch
 *             with a purple bud at its end
 *   peepal    a pale trunk and heart-shaped leaves with long pointed tips,
 *             which tremble
 *
 * A tree's own place is the ground under its trunk, and it faces +z; sizes
 * are in metres. Leaves are drawn many at a time (InstancedMesh) and are bent
 * by the wind on the graphics card (`leafStuff`), so a whole grove can sway
 * and costs nothing to move.
 *
 * Registers nothing; vrikshmela.js uses it.
 */

import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
export const clamp = (k, low, high) => (k < low ? low : k > high ? high : k);
export const clamp01 = (k) => clamp(k, 0, 1);
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

const UP = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
const M = new THREE.Matrix4(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), TINT = new THREE.Color();

/* ------------------------------------------------------------- drawing -- */

export const wood = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

export function solid(parts, material, { shadow = true, takes = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = takes;
  return mesh;
}
export const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.06], across = 16, up = 12) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });

/** A limb through `points`: `r0` thick at its start, `r1` at its end; `foot` widens its first part, `ridge` folds its bark. */
export function limb(points, r0, r1, color, { along = 12, sides = 10, foot = 0, ridge = 0, folds = 5, shade = [0.86, 1.08] } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geometry = new THREE.TubeGeometry(curve, along, 1, sides);
  const p = geometry.getAttribute('position'), middle = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= along; i += 1) {
    const k = i / along;
    curve.getPointAt(k, middle);
    const r = lerp(r0, r1, k) * (1 + foot * Math.exp(-k * 7));
    for (let j = 0; j <= sides; j += 1) {
      const n = i * (sides + 1) + j, a = (j / sides) * TAU;
      const fold = 1 + ridge * (0.6 + Math.exp(-k * 5)) * Math.cos(a * folds + k * 1.5);
      v.fromBufferAttribute(p, n).sub(middle).multiplyScalar(r * fold).add(middle);
      p.setXYZ(n, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  // The first and the last line of a tube are one line: give them one normal, or a crease runs up the bark.
  const nor = geometry.getAttribute('normal');
  for (let i = 0; i <= along; i += 1) {
    const a = i * (sides + 1), b = a + sides;
    v.fromBufferAttribute(nor, a).add(middle.fromBufferAttribute(nor, b)).normalize();
    nor.setXYZ(a, v.x, v.y, v.z); nor.setXYZ(b, v.x, v.y, v.z);
  }
  return { geometry, color, shade };
}

/* --------------------------------------------------------------- leaves -- */

/** The one wind of the whole grove: the second, and how hard it blows (0 to 1). */
export const wind = { uT: { value: 0 }, uWind: { value: 0.3 } };

/** The stuff leaves are made of: each bends from its stalk to its tip, in its own time. `tremble` is for leaves that never keep still. */
function leafStuff(tremble = 0, bend = 1) {
  const stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide });
  const own = { uTremble: { value: tremble }, uBend: { value: bend } };
  stuff.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wind, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT; uniform float uWind; uniform float uTremble; uniform float uBend;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3][0] * 2.1 + instanceMatrix[3][1] * 1.3 + instanceMatrix[3][2] * 3.7;
        #else
          float ph = modelMatrix[3][0];
        #endif
        float far = max(0.0, transformed.y);
        float sway = uBend * (0.06 + 0.5 * uWind) * sin(uT * (1.5 + 2.6 * uWind) + ph) + uTremble * (0.35 + 0.65 * uWind) * sin(uT * 9.0 + ph * 9.0);
        transformed.x += sway * far * 0.55;
        transformed.z += far * (0.3 * uTremble * sin(uT * 7.3 + ph * 13.0) + 0.22 * uWind * uBend * cos(uT * 2.2 + ph));`);
  };
  stuff.customProgramCacheKey = () => 'vriksh-leaf';
  return stuff;
}

/**
 * One leaf, 1 long from its stalk (at 0 0 0) up +y, its face to +z.
 * `half` is its outline on one side: [out, up] from stalk to tip. It is
 * folded a little along its rib and curls down to its tip; its rib is paler.
 */
function leaf(half, { fold = 0.3, curl = 0.25, rib = 1.32, color = '#ffffff' } = {}) {
  const position = [], colour = [], base = new THREE.Color(color), pale = base.clone().multiplyScalar(rib);
  const at = (x, y) => [x, y, -Math.abs(x) * fold - curl * y * y * 0.5];
  const put = (p, c) => { position.push(...at(...p)); colour.push(c.r, c.g, c.b); };
  for (const s of [-1, 1]) {
    for (let i = 0; i < half.length - 1; i += 1) {
      const [x0, y0] = half[i], [x1, y1] = half[i + 1];
      const r0 = [0, clamp01(y0)], r1 = [0, clamp01(y1)];
      const quad = s > 0 ? [[r0, pale], [[x0 * s, y0], base], [r1, pale], [r1, pale], [[x0 * s, y0], base], [[x1 * s, y1], base]]
        : [[r0, pale], [r1, pale], [[x0 * s, y0], base], [r1, pale], [[x1 * s, y1], base], [[x0 * s, y0], base]];
      quad.forEach(([p, c]) => put(p, c));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.computeVertexNormals();
  return g;
}

/** Many of one leaf. `spots` are { at, out, down, long, wide, color }: where its stalk is, which way it faces, which way its tip points. */
function foliage(geometry, stuff, spots, shadow = true) {
  const mesh = new THREE.InstancedMesh(geometry, stuff, spots.length);
  spots.forEach((s, i) => {
    Y.copy(s.tip).normalize();
    Z.copy(s.out).addScaledVector(Y, -s.out.dot(Y));
    if (Z.lengthSq() < 1e-5) Z.set(0, 0, 1).addScaledVector(Y, -Y.z);
    Z.normalize();
    X.crossVectors(Y, Z);
    M.makeBasis(X, Y, Z).scale(S.set(s.long * (s.wide ?? 1), s.long, s.long)).setPosition(s.at);
    mesh.setMatrixAt(i, M);
    mesh.setColorAt(i, TINT.set(s.color).multiplyScalar(s.light ?? 1));
  });
  mesh.frustumCulled = false;
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Places for leaves all over a crown made of `clumps` [x, y, z, rx, ry, rz], none of them inside it or behind it. */
function over(clumps, each, { long, wide = 1, colours, droop = 0.9, lift = 0.0, back = -0.25, sink = 0.94, salt = 0, face = 0.25 }) {
  const spots = [];
  const low = Math.min(...clumps.map((c) => c[1] - c[4])), high = Math.max(...clumps.map((c) => c[1] + c[4]));
  clumps.forEach(([cx, cy, cz, rx, ry, rz], c) => {
    const size = Math.sqrt(rx * ry) / 0.5, count = Math.round(each * size * size);
    for (let i = 0; i < count; i += 1) {
      const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996 + c;
      const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      if (n.z < back) continue;
      const at = new THREE.Vector3(cx + n.x * rx * sink, cy + n.y * ry * sink, cz + n.z * rz * sink);
      if (clumps.some(([x2, y2, z2, a2, b2, c2], o) => o !== c && ((at.x - x2) / a2) ** 2 + ((at.y - y2) / b2) ** 2 + ((at.z - z2) / c2) ** 2 < 0.8)) continue;
      const k = i + c * 97 + salt * 1000;
      const out = new THREE.Vector3(n.x / rx, n.y / ry, n.z / rz).normalize();
      const tip = new THREE.Vector3(out.x * 0.9 + (rnd(k, 1) - 0.5) * 0.9, -droop + lift * out.y + (rnd(k, 2) - 0.5) * 0.4, out.z * 0.5 + 0.12);
      out.y += 0.25; out.z += face;
      const u = (at.y - low) / (high - low);
      spots.push({ at, out: out.normalize(), tip, long: long * (0.8 + 0.4 * rnd(k, 3)), wide, color: colours[Math.floor(rnd(k, 4) * colours.length)], light: 0.72 + 0.42 * u });
    }
  });
  return spots;
}
const cushions = (clumps, color, material, small = 0.95) => solid(clumps.map(([x, y, z, rx, ry, rz]) => ball(1, x, y, z, color, { sx: rx * small, sy: ry * small, sz: rz * small }, [0.62, 1.1], 18, 12)), material);

const LONG = [[0.02, 0], [0.09, 0.14], [0.15, 0.36], [0.145, 0.58], [0.09, 0.82], [0, 1]];
const OVAL = [[0.02, 0], [0.2, 0.12], [0.31, 0.34], [0.3, 0.6], [0.17, 0.86], [0, 1]];
/** A heart with a long tail to its tip. */
const HEART = [[0.02, 0.05], [0.13, -0.05], [0.28, 0.0], [0.38, 0.16], [0.36, 0.34], [0.23, 0.54], [0.085, 0.7], [0.03, 0.84], [0, 1.05]];

/* --------------------------------------------------------------- mango -- */

const MANGO_GREEN = '#6fae2e', MANGO_GOLD = '#ffa60d';
/** A mango, 1 tall, its stalk end up at 0 0 0. `bitten` (0, 1 or 2) is how many bites are gone from its upper side. */
export function mangoShape(bitten = 0) {
  const g = new THREE.SphereGeometry(0.5, 30, 22), p = g.getAttribute('position');
  const colour = new Float32Array(p.count * 3), skin = new THREE.Color('#ffffff'), flesh = new THREE.Color('#ffe58a');
  // Each bite is a round taken out: what of the skin is inside it is pushed in to its far wall.
  const bites = [[new THREE.Vector3(-0.1, 0.42, 0.24), 0.23], [new THREE.Vector3(0.2, 0.36, 0.2), 0.25]].slice(0, bitten);
  for (let i = 0; i < p.count; i += 1) {
    A.fromBufferAttribute(p, i);
    const y = A.y, belly = 1 - 0.28 * smooth(y + 0.3) * 0.6;
    A.x = A.x * 0.8 * belly + 0.07 * Math.sin((y + 0.5) * Math.PI) - 0.05 * smooth(-y * 2);
    A.z *= 0.7 * belly;
    let eaten = 0;
    for (const [at, r] of bites) {
      const d = A.distanceTo(at);
      if (d < r) { B.copy(A).sub(at); B.z -= 0.0001; const inward = B.set(B.x, B.y - 0.35 * r, B.z - 0.5 * r).normalize(); A.copy(at).addScaledVector(inward, r); eaten = 1; }
    }
    p.setXYZ(i, A.x, A.y - 0.5, A.z);
    const c = eaten ? flesh : skin, k = eaten ? 1 : 0.84 + 0.24 * (y + 0.5);
    colour.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.computeVertexNormals();
  return g;
}

/** Where its mangoes hang: the branch end, and how long the stalk is. The first is the one that comes down. */
const HANG = [[-0.62, 1.4, 0.72, 0.16], [-1.06, 1.42, 0.42, 0.13], [-0.16, 1.32, 0.78, 0.13], [0.3, 1.28, 0.74, 0.17], [0.76, 1.36, 0.62, 0.14], [1.13, 1.45, 0.38, 0.14], [0.06, 1.86, 0.84, 0.13], [-0.52, 1.92, 0.68, 0.13], [0.62, 1.9, 0.72, 0.13], [0.2, 2.33, 0.6, 0.12]];
export function makeMango() {
  const group = new THREE.Group(), stuff = wood(), green = leafStuff();
  const clumps = [
    [0, 1.78, 0, 0.92, 0.74, 0.76], [-0.78, 1.62, 0.08, 0.56, 0.46, 0.54], [0.82, 1.64, 0.04, 0.56, 0.46, 0.54],
    [-0.45, 2.12, 0.04, 0.58, 0.44, 0.54], [0.46, 2.14, 0, 0.6, 0.44, 0.54], [0, 1.5, 0.3, 0.72, 0.4, 0.5],
  ];
  group.add(solid([
    limb([[0, -0.02, 0], [0.03, 0.4, 0], [-0.01, 0.85, 0], [0, 1.3, 0]], 0.17, 0.15, '#7a4e30', { foot: 0.8, ridge: 0.04, sides: 24, along: 20 }),
    limb([[0, 0.75, 0], [-0.25, 1.05, 0.04], [-0.65, 1.4, 0.05]], 0.1, 0.06, '#7a4e30'),
    limb([[0.02, 0.8, 0], [0.28, 1.08, 0.04], [0.7, 1.4, 0.05]], 0.1, 0.06, '#7a4e30'),
  ], stuff));
  const crown = new THREE.Group();
  crown.add(cushions(clumps, '#1f6b2c', stuff));
  crown.add(foliage(leaf(LONG, { curl: 0.35 }), green, over(clumps, 118, { long: 0.32, face: 0.5, wide: 1.05, colours: ['#2f8a34', '#2a7d30', '#3a9a3c', '#246e2b'] })));
  group.add(crown);
  // The mangoes hang on stalks of their own, and ripen all together.
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 });
  const shape = mangoShape(0), twig = new THREE.CylinderGeometry(0.009, 0.009, 1, 6).translate(0, -0.5, 0), brown = new THREE.MeshStandardMaterial({ color: '#7c8a35', roughness: 0.9 });
  const fruits = HANG.map(([x, y, z, long], i) => {
    const pivot = new THREE.Group(), stalk = new THREE.Mesh(twig, brown), fruit = new THREE.Mesh(shape, skin);
    pivot.position.set(x, y, z);
    stalk.scale.y = long; fruit.position.y = -long; fruit.scale.setScalar(0.235); fruit.rotation.y = rnd(i, 5) * 1.2 - 0.6;
    for (const m of [stalk, fruit]) { m.userData.castShadow = true; m.userData.receiveShadow = false; }
    pivot.add(stalk, fruit);
    crown.add(pivot);
    return { pivot, stalk, fruit, long };
  });
  return {
    group, crown, fruits, skin,
    /** `ripe` 0 green to 1 golden. */
    move(T, ripe) {
      skin.color.set(MANGO_GREEN).lerp(TINT.set(MANGO_GOLD), ripe);
      crown.rotation.z = (0.006 + 0.02 * wind.uWind.value) * Math.sin(T * 1.2);
      fruits.forEach((f, i) => { f.pivot.rotation.z = (0.05 + 0.2 * wind.uWind.value) * Math.sin(T * 1.7 + i * 1.3); f.fruit.scale.setScalar(0.235 * (1 + 0.1 * smooth(ripe))); });
    },
  };
}

/* ---------------------------------------------------------------- neem -- */

/** One feathery neem leaf, 1 long: a bent rib with two rows of saw-edged leaflets and one at its end. */
function neemLeaf() {
  const small = leaf([[0.02, 0], [0.2, 0.24], [0.14, 0.32], [0.2, 0.56], [0.12, 0.64], [0, 1]], { fold: 0.2, curl: 0.3, rib: 1.18 });
  const position = [], normal = [], colour = [];
  const put = (g, m) => {
    const c = g.clone().applyMatrix4(m), p = c.getAttribute('position'), n = c.getAttribute('normal'), k = c.getAttribute('color');
    for (let i = 0; i < p.count; i += 1) { position.push(p.getX(i), p.getY(i), p.getZ(i)); normal.push(n.getX(i), n.getY(i), n.getZ(i)); colour.push(k.getX(i), k.getY(i), k.getZ(i)); }
    c.dispose();
  };
  const bend = (y) => -0.16 * y * y;
  for (let i = 0; i < 6; i += 1) {
    const y = 0.16 + i * 0.135, long = 0.36 - Math.abs(i - 2) * 0.03;
    for (const s of [-1, 1]) put(small, place(s * 0.006, y, bend(y), { rz: -s * 1.05, rx: -0.12, sx: long * 0.95, sy: long, sz: long }));
  }
  put(small, place(0, 0.93, bend(0.93), { sx: 0.32, sy: 0.34, sz: 0.34 }));
  const rib = new THREE.CylinderGeometry(0.007, 0.012, 0.95, 5, 1).toNonIndexed();
  rib.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: rib.getAttribute('position').count * 3 }, () => 1.1), 3));
  put(rib, place(0, 0.47, -0.05, { rx: -0.08 }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  return g;
}
export function makeNeem() {
  const group = new THREE.Group(), stuff = wood(), green = leafStuff();
  const BARK = '#8b7358';
  // Rough bark: a trunk of uneven ridges, darker in its cracks.
  const cracks = Array.from({ length: 12 }, (_, i) => {
    const a = -1.3 + (i % 4) * 0.8 + rnd(i, 1) * 0.3, y = 0.16 + Math.floor(i / 4) * 0.34 + rnd(i, 2) * 0.12;
    return ball(1, Math.sin(a) * 0.128, y, Math.cos(a) * 0.128, '#5f4a36', { sx: 0.012, sy: 0.085, sz: 0.018, ry: a }, [1, 1], 8, 6);
  });
  group.add(solid([
    limb([[0, -0.02, 0], [-0.03, 0.5, 0], [0.02, 1.0, 0], [0, 1.45, 0]], 0.125, 0.1, BARK, { foot: 0.7, ridge: 0.09, folds: 7, sides: 24 }),
    limb([[0, 1.05, 0], [-0.22, 1.4, 0.05], [-0.62, 1.78, 0.08]], 0.075, 0.035, BARK),
    limb([[0, 1.1, 0], [0.24, 1.45, 0.05], [0.66, 1.75, 0.08]], 0.075, 0.035, BARK),
    limb([[0, 1.3, 0], [0.04, 1.8, 0.05], [0, 2.2, 0.05]], 0.08, 0.03, BARK),
    limb([[-0.2, 1.38, 0.04], [-0.35, 1.8, 0.1], [-0.38, 2.15, 0.1]], 0.05, 0.022, BARK),
    limb([[0.22, 1.42, 0.04], [0.38, 1.85, 0.1], [0.42, 2.15, 0.1]], 0.05, 0.022, BARK),
    ...cracks,
  ], stuff));
  const crown = new THREE.Group();
  const clumps = [[-0.72, 1.84, 0, 0.44, 0.34, 0.38], [0.74, 1.82, 0, 0.44, 0.34, 0.38], [-0.38, 2.2, 0, 0.46, 0.32, 0.38], [0.42, 2.2, 0, 0.46, 0.32, 0.38], [0, 2.36, 0, 0.46, 0.3, 0.38], [0, 1.94, 0.1, 0.5, 0.3, 0.38]];
  crown.add(cushions(clumps, '#4f8a26', stuff, 0.66));
  crown.add(foliage(neemLeaf(), green, over(clumps, 66, { long: 0.42, colours: ['#6fb02c', '#5fa226', '#82c038', '#549422'], droop: 0.72, lift: 0.45, sink: 0.84, back: -0.1, face: 1.4 })));
  // Tiny yellow-green fruit, in small bunches under the leaves.
  crown.add(solid(Array.from({ length: 11 }, (_, i) => {
    const x = -0.8 + i * 0.16, y = 1.62 + 0.22 * rnd(i, 3) + 0.34 * (i % 2) * (1 - Math.abs(x) * 0.7), z = 0.56 + 0.06 * rnd(i, 4);
    return [0, 1, 2, 3].map((j) => ball(0.022, x + (j % 2) * 0.05 - 0.025, y - j * 0.042, z, '#e6e04a', { sy: 1.3 }, [0.85, 1.05], 8, 6));
  }).flat(), stuff));
  group.add(crown);
  return { group, crown, move(T) { crown.rotation.z = (0.01 + 0.03 * wind.uWind.value) * Math.sin(T * 1.3 + 1); } };
}

/* -------------------------------------------------------------- banyan -- */

export function makeBanyan() {
  const group = new THREE.Group(), stuff = wood(), green = leafStuff(0, 0.8);
  const BARK = '#8d6f57', ROOT = '#b08d6c';
  // The trunk is many stems grown together.
  group.add(solid([
    limb([[0, -0.02, 0], [0, 0.5, 0], [0, 1.45, 0]], 0.34, 0.3, BARK, { foot: 0.55, ridge: 0.09, folds: 7, sides: 32 }),
    ...[[-0.27, 0.12], [-0.12, 0.27], [0.1, 0.28], [0.27, 0.12]].map(([x, z], i) => limb([[x * 1.75, -0.02, z * 1.5], [x * 1.1, 0.35, z * 1.05], [x * 0.95, 0.8, z], [x * 1.3, 1.4, z * 0.8]], 0.115, 0.08, i % 2 ? '#9a7b61' : '#83664f', { foot: 0.6, sides: 12 })),
  ], stuff));
  const wide = new THREE.Group();
  group.add(wide);
  const clumps = [
    [0, 1.98, 0, 0.95, 0.46, 0.72], [-0.88, 1.88, 0.04, 0.72, 0.4, 0.62], [0.9, 1.88, 0.02, 0.74, 0.4, 0.62], [-1.5, 1.7, 0.05, 0.52, 0.32, 0.48], [1.56, 1.7, 0.03, 0.54, 0.32, 0.48],
    [-0.5, 2.2, 0, 0.66, 0.36, 0.56], [0.5, 2.22, 0, 0.66, 0.36, 0.56], [-0.4, 1.72, 0.32, 0.6, 0.27, 0.42], [0.5, 1.72, 0.32, 0.62, 0.27, 0.42],
  ];
  wide.add(solid([
    limb([[0, 1.1, 0], [-0.55, 1.42, 0.08], [-1.5, 1.6, 0.1]], 0.15, 0.06, BARK, { along: 14 }),
    limb([[0, 1.1, 0], [0.6, 1.42, 0.08], [1.55, 1.6, 0.1]], 0.15, 0.06, BARK, { along: 14 }),
  ], stuff));
  wide.add(cushions(clumps, '#2d7a35', stuff));
  wide.add(foliage(leaf(OVAL, { curl: 0.3 }), green, over(clumps, 100, { long: 0.25, face: 0.5, colours: ['#3f9a40', '#368c3a', '#4dac48', '#2f8035'], droop: 0.6 })));
  // Roots that hang from the branches: thin ropes and, further out, pillars.
  const roots = [[-1.62, 0.2, 0.052], [-1.38, 0.34, 0.02], [-1.14, 0.12, 0.05], [-0.94, 0.38, 0.018], [-0.74, 0.3, 0.024], [0.68, 0.38, 0.022], [0.88, 0.3, 0.04], [1.08, 0.4, 0.018], [1.3, 0.14, 0.055], [1.5, 0.34, 0.02], [1.7, 0.2, 0.046]].map(([x, z, r], i) => {
    const top = 1.56 - 0.1 * Math.abs(x) * 0.6, wave = (k) => 0.03 * Math.sin(i * 2 + k * 5);
    const pivot = new THREE.Group();
    pivot.position.set(x, top, z);
    pivot.add(solid([limb([0, 0.25, 0.5, 0.75, 1].map((k) => [wave(k) - wave(0), -k * (top + 0.02), 0]), r, r * (r > 0.03 ? 1.15 : 0.8), i % 2 ? ROOT : '#a07f61', { along: 12, sides: 9, foot: 0.3, shade: [1.02, 0.9] })], stuff));
    wide.add(pivot);
    return { pivot, thick: r > 0.03, ends: 0.35 + 0.35 * rnd(i, 7) };
  });
  return {
    group, wide,
    /** `big` 0: a smaller crown whose roots only hang; 1: spread wide, its roots down to the ground. */
    move(T, big) {
      wide.scale.set(lerp(0.66, 1, big), lerp(0.94, 1, big), lerp(0.85, 1, big));
      wide.rotation.z = 0.004 * Math.sin(T * 1.1);
      roots.forEach((r, i) => {
        const down = r.thick ? 1 : lerp(1, r.ends + 0.45, 0.6);
        r.pivot.scale.y = lerp(0.24, down, smooth(big * 1.5 - 0.5 * rnd(i, 8)));
        r.pivot.rotation.z = r.thick ? 0 : (0.015 + 0.06 * wind.uWind.value) * Math.sin(T * 1.6 + i);
      });
    },
  };
}

/* ------------------------------------------------------------- coconut -- */

/** One long feather leaf, 1 long, growing from 0 0 0 along +x and bending down; its leaflets hang on both sides. */
function palmLeaf() {
  const position = [], colour = [], c = new THREE.Color();
  const rib = (k) => [k * 0.94 - 0.12 * k * k * k, 0.42 * k - 0.86 * k * k, 0];
  const tri = (a, b, d, k) => { position.push(...a, ...b, ...d); for (let i = 0; i < 3; i += 1) { c.set('#ffffff').multiplyScalar(k); colour.push(c.r, c.g, c.b); } };
  const count = 19;
  for (let i = 0; i < 12; i += 1) {
    const a = rib(i / 12), b = rib((i + 1) / 12), w = 0.016 * (1 - i / 14), w2 = 0.016 * (1 - (i + 1) / 14);
    tri([a[0], a[1] - w, 0.012], [b[0], b[1] - w2, 0.012], [a[0], a[1] + w, 0.012], 1.3); tri([b[0], b[1] - w2, 0.012], [b[0], b[1] + w2, 0.012], [a[0], a[1] + w, 0.012], 1.3);
  }
  for (let i = 0; i < count; i += 1) {
    const k = 0.1 + (0.9 * i) / count, a = rib(k), b = rib(Math.min(1, k + 0.045)), long = 0.3 * Math.sin(Math.PI * Math.min(1, 0.22 + k * 0.72)) ** 0.8;
    for (const s of [-1, 1]) {
      const tip = [a[0] + long * 0.62, a[1] - long * 0.62, s * long * 0.62];
      const mid = [(a[0] + b[0]) / 2 + long * 0.38, (a[1] + b[1]) / 2 - long * 0.2, s * long * 0.38];
      const light = (i % 2 ? 0.92 : 1.06) * (s > 0 ? 1 : 0.86);
      tri(a, b, mid, light); tri(a, mid, tip, light * 0.95);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.computeVertexNormals();
  return g;
}
/** A green coconut, 1 tall, on its own middle. `open` cuts its top off and puts a straw in. */
export function coconut(stuff, open = false) {
  const g = new THREE.SphereGeometry(0.5, 24, 18), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    A.fromBufferAttribute(p, i);
    const a = Math.atan2(A.z, A.x), k = 1 + 0.045 * Math.cos(a * 3 + 0.5), y = A.y;
    p.setXYZ(i, A.x * 0.92 * k, open ? Math.min(y, 0.33) : y + 0.05 * smooth((y - 0.3) * 5), A.z * 0.92 * k);
  }
  g.computeVertexNormals();
  const parts = [{ geometry: g, color: '#6fb52c', shade: [0.76, 1.1] }];
  if (open) {
    parts.push({ geometry: new THREE.CylinderGeometry(0.335, 0.335, 0.03, 26), matrix: place(0, 0.335, 0), color: '#fff9e8' });
    parts.push({ geometry: new THREE.CylinderGeometry(0.2, 0.2, 0.034, 22), matrix: place(0, 0.338, 0), color: '#cfe6dc' });
    parts.push({ geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.62, 10), matrix: place(0.0, 0.58, -0.08, { rx: -0.25 }), color: '#ff4f6d' });
  } else parts.push(ball(0.12, 0, 0.53, 0, '#a98a4a', { sy: 0.45 }));
  return solid(parts, stuff);
}
export const PALM = 2.36;
export function makeCoconut() {
  const group = new THREE.Group(), stuff = wood(), green = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide });
  const bend = (k) => 0.3 * Math.sin(k * 2.2) - 0.24 * k;
  const line = Array.from({ length: 7 }, (_, i) => [bend(i / 6), (PALM * i) / 6 - (i ? 0 : 0.02), 0]);
  const rings = Array.from({ length: 21 }, (_, i) => {
    const k = 0.05 + (i / 21) * 0.93, r = lerp(0.098, 0.066, k) * (1 + 0.75 * Math.exp(-k * 7)) + 0.002;
    return { geometry: new THREE.TorusGeometry(r, 0.0105, 6, 20), matrix: place(bend(k), PALM * k, 0, { rx: Math.PI / 2 }), color: '#8a6b4b' };
  });
  const trunk = solid([limb(line, 0.098, 0.066, '#b8956c', { along: 26, sides: 16, foot: 0.75, shade: [0.95, 1.05] }), ...rings], stuff);
  group.add(trunk);
  const crown = new THREE.Group();
  group.add(crown);
  crown.add(solid([ball(0.11, 0, 0.0, 0, '#7f9a3e', { sy: 1.2 })], stuff));
  const shape = palmLeaf(), colours = ['#46a83e', '#3a9838', '#57b848'];
  const greens = colours.map((c) => { const m = green.clone(); m.color.set(c); return m; });
  const fronds = [[0.15, 1.12, 0.35], [0.95, 1.08, 0.1], [2.2, 1.08, 0.1], [3.0, 1.12, 0.35], [3.75, 1.02, 0.05], [5.65, 1.02, 0.05], [4.4, 0.92, -0.1], [5.1, 0.92, -0.05], [0.55, 0.98, 0.7], [2.62, 0.98, 0.7], [1.55, 0.86, 0.75]].map(([a, long, up], i) => {
    const pivot = new THREE.Group(), mesh = new THREE.Mesh(shape, greens[i % 3]);
    pivot.rotation.y = a;
    mesh.rotation.z = up; mesh.scale.setScalar(long);
    mesh.position.y = 0.06;
    mesh.userData.castShadow = true; mesh.userData.receiveShadow = false;
    pivot.add(mesh);
    crown.add(pivot);
    return { mesh, up, i };
  });
  // The green coconuts, in a bunch under the leaves. The first is the one that comes down.
  const nuts = [[-0.17, -0.17, 0.14], [0.02, -0.2, 0.2], [0.2, -0.16, 0.12], [-0.08, -0.06, 0.2], [0.12, -0.05, 0.19]].map(([x, y, z]) => {
    const n = coconut(stuff);
    n.position.set(x, y, z); n.scale.setScalar(0.215);
    crown.add(n);
    return n;
  });
  return {
    group, crown, nuts,
    /** `tall` 0 to 1: how far it has risen. Returns nothing; its top is at `crown.position`. */
    move(T, tall) {
      const h = lerp(0.5, 1, tall), sway = (0.008 + 0.035 * wind.uWind.value) * Math.sin(T * 1.15);
      trunk.scale.set(lerp(1.15, 1, tall), h, lerp(1.15, 1, tall));
      group.rotation.z = sway * 0.6;
      crown.position.set(bend(1) * trunk.scale.x, PALM * h, 0);
      crown.rotation.z = sway;
      fronds.forEach(({ mesh, up, i }) => { mesh.rotation.z = up + (0.02 + 0.09 * wind.uWind.value) * Math.sin(T * (1.6 + wind.uWind.value) + i * 1.7); mesh.rotation.x = (0.03 + 0.12 * wind.uWind.value) * Math.sin(T * 1.9 + i * 2.3); });
    },
  };
}

/* -------------------------------------------------------------- banana -- */

/** One huge paddle leaf along +x from 0 0 0, `long` long, that bends over; a few splits at its edge, as real ones have. */
function paddle(long, wide, rise, fall, seed, roll) {
  const steps = 20, position = [], colour = [], c = new THREE.Color();
  const rib = (k) => [long * (k * 0.9 - 0.1 * k * k), long * (rise * k - fall * k * k), 0];
  const half = (k) => (k < 0.14 ? 0.0 : wide * 0.5 * Math.sin(Math.PI * clamp01((k - 0.14) / 0.88) ** 0.72) ** 0.62);
  const put = (p, shade, tint = '#ffffff') => { position.push(...p); c.set(tint).multiplyScalar(shade); colour.push(c.r, c.g, c.b); };
  for (let i = 0; i < steps; i += 1) {
    const k0 = i / steps, k1 = (i + 1) / steps, a = rib(k0), b = rib(k1);
    for (const s of [-1, 1]) {
      const split = rnd(i + seed * 40, s) > 0.8 && i > 5 && i < steps - 3 ? 0.35 : 0;
      // `roll` turns its broad side to the child who looks up at it.
      const w0 = half(k0), w1 = half(k1), c0 = Math.cos(roll + s * 0.3), s0 = Math.sin(roll + s * 0.3);
      const e0 = [a[0] + (split ? 0.03 : 0), a[1] - s * w0 * s0, s * w0 * c0], e1 = [b[0] - split * 0.05, b[1] - s * w1 * s0, s * w1 * c0];
      const shade = i % 2 ? 0.95 : 1.05;
      const quad = [[a, 1.22], [e0, shade], [b, 1.22], [b, 1.22], [e0, shade], [e1, shade]];
      quad.forEach(([p, k]) => put(p, k));
    }
    // Its thick pale rib.
    const r = 0.022 * (1 - k0 * 0.8), r1 = 0.022 * (1 - k1 * 0.8);
    for (const [z0, z1, y] of [[-1, 0, 1], [0, 1, 1]]) {
      const q = [[a[0], a[1] + (z0 ? 0.002 : r), z0 * r], [b[0], b[1] + (z0 ? 0.002 : r1), z0 * r1], [a[0], a[1] + (z1 ? 0.002 : r), z1 * r], [b[0], b[1] + (z0 ? 0.002 : r1), z0 * r1], [b[0], b[1] + (z1 ? 0.002 : r1), z1 * r1], [a[0], a[1] + (z1 ? 0.002 : r), z1 * r]];
      q.forEach((p) => put(p, 1.35 * y, '#f4ffd0'));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.computeVertexNormals();
  return g;
}
/** One banana, about 1 long, curved, from its stalk at 0 0 0 out along +x and up. */
function fingerOf() {
  const f = limb([[0, 0, 0], [0.18, -0.06, 0], [0.5, -0.02, 0], [0.8, 0.2, 0], [0.92, 0.42, 0]], 0.12, 0.1, '#ffffff', { along: 10, sides: 8, shade: [0.86, 1.06] });
  const p = f.geometry.getAttribute('position');
  // Slim at both ends.
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.18, -0.06, 0], [0.5, -0.02, 0], [0.8, 0.2, 0], [0.92, 0.42, 0]].map((v) => new THREE.Vector3(...v)));
  for (let i = 0; i <= 10; i += 1) {
    const k = i / 10, m = curve.getPointAt(k), slim = 0.32 + 0.68 * Math.sin(Math.PI * clamp(k * 0.92 + 0.06, 0, 1)) ** 0.5;
    for (let j = 0; j <= 8; j += 1) { const n = i * 9 + j; A.fromBufferAttribute(p, n).sub(m).multiplyScalar(slim).add(m); p.setXYZ(n, A.x, A.y, A.z); }
  }
  f.geometry.computeVertexNormals();
  return f;
}
export function makeBanana() {
  const group = new THREE.Group(), stuff = wood();
  group.add(solid([
    limb([[0, -0.02, 0], [0.01, 0.4, 0], [0, 0.85, 0], [0.02, 1.22, 0]], 0.135, 0.085, '#93c05a', { foot: 0.35, sides: 18, along: 14 }),
    // The stem is leaf-ends wrapped one over another.
    ...[[-0.45, 0.1, 0.95], [0.35, 0.02, 0.75], [0.95, 0.2, 1.05], [-1.1, 0.0, 0.7]].map(([a, y0, y1]) => limb([[Math.sin(a) * 0.15, y0, Math.cos(a) * 0.15], [Math.sin(a + 0.2) * 0.128, (y0 + y1) / 2, Math.cos(a + 0.2) * 0.128], [Math.sin(a + 0.5) * 0.1, y1, Math.cos(a + 0.5) * 0.1]], 0.012, 0.006, '#c9a860', { along: 8, sides: 6 })),
  ], stuff));
  const crown = new THREE.Group();
  crown.position.set(0.02, 1.18, 0);
  group.add(crown);
  const colours = ['#3f9f2a', '#348f26', '#4fae34'];
  const greens = colours.map((c) => new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.65, metalness: 0, side: THREE.DoubleSide }));
  // [round from the child's right, how far it rises, how it falls, long, how far it is turned to be seen]
  const leaves = [[0.2, 0.85, 0.7, 1.16, 0.85], [2.95, 1.0, 0.72, 1.12, -0.85], [0.95, 1.4, 0.55, 0.86, 0.5], [2.15, 1.5, 0.55, 0.88, -0.5], [-0.25, 0.42, 0.95, 1.08, 0.9], [3.3, 0.55, 1.0, 1.02, -0.9], [1.55, 1.75, 0.5, 0.74, 0.0]].map(([a, rise, fall, long, roll], i) => {
    const pivot = new THREE.Group(), mesh = new THREE.Mesh(paddle(long, 0.52, rise, fall, i, roll), greens[i % 3]);
    pivot.rotation.y = a; 
    mesh.userData.castShadow = true; mesh.userData.receiveShadow = false;
    pivot.add(mesh); crown.add(pivot);
    return { mesh, tilt: mesh.rotation.x, i };
  });
  // The one bunch: it comes out at the top, bends over to the child's left and hangs, its purple bud at the end.
  const bunch = new THREE.Group();
  bunch.position.set(-0.42, 1.2, 0.3);
  group.add(bunch);
  group.add(solid([limb([[0, 1.15, 0.02], [-0.14, 1.36, 0.12], [-0.34, 1.36, 0.26], [-0.42, 1.18, 0.3]], 0.034, 0.028, '#8fb04e', { along: 14 })], stuff));
  bunch.add(solid([
    limb([[0, 0.02, 0], [0.005, -0.3, 0], [0, -0.68, 0]], 0.028, 0.02, '#8fb04e'),
    { geometry: new THREE.SphereGeometry(0.075, 16, 12), matrix: place(0, -0.76, 0, { sy: 1.6 }), color: '#7a2a63', shade: [0.8, 1.15] },
    ball(0.05, 0.03, -0.72, 0.045, '#9c3f7c', { sy: 1.9, rz: 0.15 }),
  ], stuff));
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  const parts = [], tips = [], one = fingerOf();
  for (let tier = 0; tier < 4; tier += 1) {
    const y = -0.1 - tier * 0.135, size = 0.235 - tier * 0.018, count = 9 - tier;
    for (let j = 0; j < count; j += 1) {
      const a = (j / count) * TAU + tier * 0.4, m = place(Math.cos(a) * 0.022, y, -Math.sin(a) * 0.022, { ry: a, sx: size, sy: size, sz: size });
      parts.push({ geometry: one.geometry.clone(), matrix: m, color: '#ffffff', shade: [0.84, 1.08] });
      tips.push({ geometry: new THREE.SphereGeometry(0.0165, 6, 5), matrix: m.clone().multiply(place(0.925, 0.43, 0, { sx: 1 / size, sy: 1 / size, sz: 1 / size })), color: '#5a4a22' });
    }
  }
  one.geometry.dispose();
  const hands = solid(parts, skin);
  bunch.add(hands, solid(tips, stuff));
  return {
    group, bunch, skin,
    move(T, ripe) {
      skin.color.set('#8cc63a').lerp(TINT.set('#ffd012'), ripe);
      bunch.rotation.z = (0.015 + 0.06 * wind.uWind.value) * Math.sin(T * 1.3);
      leaves.forEach(({ mesh, tilt, i }) => { mesh.rotation.z = (0.018 + 0.07 * wind.uWind.value) * Math.sin(T * 1.4 + i * 1.9); mesh.rotation.x = tilt + (0.02 + 0.1 * wind.uWind.value) * Math.sin(T * 1.7 + i); });
    },
  };
}

/* -------------------------------------------------------------- peepal -- */

/** The branch the nest is on: its end, in the tree's own measure. */
export const BRANCH = [-0.98, 1.27, 0.5];
export function makePeepal() {
  const group = new THREE.Group(), stuff = wood(), green = leafStuff(0.32, 0.7);
  const BARK = '#c9bba6';
  group.add(solid([
    limb([[0, -0.02, 0], [0.02, 0.5, 0], [-0.02, 1.0, 0], [0, 1.5, 0]], 0.17, 0.13, BARK, { foot: 0.75, ridge: 0.045, folds: 5, sides: 28, along: 20 }),
    limb([[0, 0.9, 0], [-0.4, 1.16, 0.22], [BRANCH[0] + 0.1, BRANCH[1] - 0.04, 0.47], [BRANCH[0] - 0.32, BRANCH[1] + 0.05, 0.52]], 0.1, 0.03, BARK, { along: 16 }),
    limb([[0, 1.05, 0], [0.3, 1.35, 0.06], [0.75, 1.7, 0.08]], 0.095, 0.04, BARK),
    limb([[0, 1.2, 0], [-0.22, 1.6, 0.04], [-0.5, 2.0, 0.05]], 0.09, 0.035, BARK),
    limb([[0, 1.35, 0], [0.08, 1.85, 0.05], [0.1, 2.3, 0.05]], 0.085, 0.03, BARK),
  ], stuff));
  const crown = new THREE.Group();
  const clumps = [[0, 2.0, 0, 0.72, 0.52, 0.5], [-0.66, 1.94, 0, 0.48, 0.38, 0.44], [0.78, 1.8, 0, 0.5, 0.42, 0.44], [-0.36, 2.3, 0, 0.5, 0.32, 0.42], [0.42, 2.28, 0, 0.52, 0.34, 0.42], [0.28, 1.62, 0.16, 0.5, 0.28, 0.4]];
  crown.add(cushions(clumps, '#3b8f4a', stuff, 0.88));
  const heart = leaf(HEART, { fold: 0.16, curl: 0.22, rib: 1.35 });
  crown.add(foliage(heart, green, [
    ...over(clumps, 66, { long: 0.32, face: 0.8, colours: ['#46a848', '#3a9a40', '#58b956', '#33903a'], droop: 1.0, sink: 1.0, back: -0.1 }),
    // A few on the nest's own branch.
    ...[[-0.52, 1.17, 0.36], [-0.62, 1.22, 0.4], [-1.24, 1.32, 0.54], [-1.32, 1.34, 0.52], [-1.18, 1.3, 0.52]].map(([x, y, z], i) => ({ at: new THREE.Vector3(x, y, z), out: new THREE.Vector3(0, 0.2, 1), tip: new THREE.Vector3((i - 2) * 0.22, -1, 0.2), long: 0.24, color: '#5cbf58', light: 1.05 })),
  ]));
  group.add(crown);
  return { group, crown, move(T) { crown.rotation.z = (0.005 + 0.018 * wind.uWind.value) * Math.sin(T * 1.25 + 2); } };
}

/* ------------------------------------------------------------- sapling -- */

/** A little plant that can grow: 0 as it is planted, 1 a young tree of `HIGH` metres. */
export const HIGH = 1.5;
export function makeSapling() {
  const group = new THREE.Group(), stuff = wood(), green = leafStuff(0, 0.6);
  const stem = solid([limb([[0, 0, 0], [0.02, 0.35, 0], [-0.015, 0.7, 0], [0, 1, 0]], 1, 0.45, '#8f6b3f', { along: 10, sides: 10, foot: 0.4 })], stuff);
  group.add(stem);
  const COUNT = 74;
  const leaves = new THREE.InstancedMesh(leaf(OVAL, { curl: 0.35 }), green, COUNT);
  leaves.frustumCulled = false;
  leaves.userData.castShadow = true; leaves.userData.receiveShadow = false;
  const colours = ['#46a832', '#38982a', '#5aba40'];
  for (let i = 0; i < COUNT; i += 1) leaves.setColorAt(i, TINT.set(colours[i % 3]));
  group.add(leaves);
  return {
    group,
    /** `g` 0 to 1. */
    grow(g) {
      const tall = lerp(0.36, HIGH, g), thick = lerp(0.016, 0.042, g);
      stem.scale.set(thick, tall, thick);
      for (let i = 0; i < COUNT; i += 1) {
        // Six leaves to begin with; the rest come as it grows, most of them near its top.
        const born = i < 6 ? -1 : ((i - 6) / (COUNT - 6)) * 0.86, k = i < 6 ? 1 : clamp01((g - born) / 0.12);
        const up = i < 6 ? 0.42 + (i / 6) * 0.56 : lerp(0.46, 1.0, rnd(i, 1) ** 0.8), a = i * 2.39996 + 0.4;
        const out = lerp(0.0, 0.26, g) * Math.sin(Math.PI * clamp01((up - 0.3) / 0.75)) ** 0.7 * rnd(i, 2);
        const long = lerp(0.17, 0.29, g) * (0.85 + 0.3 * rnd(i, 3)) * (k < 1 ? smooth(k) : 1);
        Y.set(Math.cos(a), lerp(0.55, 0.15, rnd(i, 4)) + (up > 0.93 ? 0.7 : 0), Math.sin(a) * 0.75).normalize();
        Z.set(Math.cos(a) * 0.2, 0.6, 0.75); Z.addScaledVector(Y, -Z.dot(Y)).normalize();
        X.crossVectors(Y, Z);
        const s = Math.max(0.0001, long);
        M.makeBasis(X, Y, Z).scale(S.set(s, s, s)).setPosition(Math.cos(a) * out, tall * up, Math.sin(a) * out);
        leaves.setMatrixAt(i, M);
      }
      leaves.instanceMatrix.needsUpdate = true;
    },
  };
}

/* --------------------------------------------------- the picked banana -- */

/** A big banana held upright, its foot at 0 0 0, 1 tall: its skin comes down in four strips and its soft inside is eaten from the top. */
export function makePeeling() {
  const group = new THREE.Group(), stuff = wood();
  const lean = (y) => 0.1 * Math.sin(y * Math.PI) - 0.02;
  const wide = (y) => 0.135 * Math.sin(Math.PI * clamp(y * 0.86 + 0.1, 0, 1)) ** 0.55;
  const shell = (y0, y1, a0, a1, grow, inside) => {
    const rows = 12, cols = Math.max(3, Math.round((a1 - a0) / 0.35)), g = new THREE.PlaneGeometry(1, 1, cols, rows), p = g.getAttribute('position');
    for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) {
      const y = lerp(y0, y1, i / rows), a = lerp(a0, a1, j / cols), r = wide(y) + grow;
      p.setXYZ(i * (cols + 1) + j, (inside ? 0 : lean(y)) + Math.cos(a) * r, y - (inside ?? 0), Math.sin(a) * r);
    }
    g.computeVertexNormals();
    return g;
  };
  const flesh = solid([{ geometry: shell(0.4, 1.0, 0, TAU, -0.018), color: '#fff3c0', shade: [0.96, 1.03] }], stuff);
  const bitten = solid([{ geometry: new THREE.SphereGeometry(0.108, 18, 10), matrix: place(0, 0, 0, { sy: 0.35 }), color: '#fff9dc' }], stuff);
  group.add(flesh, bitten);
  group.add(solid([
    { geometry: shell(0, 0.46, 0, TAU, 0), color: '#ffd012', shade: [0.86, 1.04] },
    ball(0.03, lean(0), 0.0, 0, '#5a4a22', { sy: 1.3 }),
  ], stuff));
  const HINGE = 0.44;
  const strips = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * TAU + 0.5, turn = new THREE.Group(), pivot = new THREE.Group();
    turn.position.set(lean(HINGE), HINGE, 0);
    turn.rotation.y = -a;
    // Each strip is cut as if straight ahead of +x, then turned to its side.
    const g = shell(HINGE, 1.0, -TAU / 8 - 0.02, TAU / 8 + 0.02, 0.004, HINGE);
    g.translate(-wide(HINGE), 0, 0);
    pivot.position.x = wide(HINGE);
    pivot.add(solid([{ geometry: g, color: '#ffd012', shade: [0.92, 1.05] }], stuff));
    turn.add(pivot);
    group.add(turn);
    return pivot;
  });
  return {
    group,
    /** `peeled` 0 to 1; `left` how much of the inside is left, 1 to 0. */
    set(peeled, left) {
      strips.forEach((s, i) => { s.rotation.z = -2.15 * smooth(peeled * 1.5 - i * 0.12); });
      const top = lerp(0.46, 1.0, left);
      // What is eaten is squeezed away under the round where the teeth were.
      flesh.scale.y = (top - 0.4) / 0.6; flesh.position.y = 0.4 * (1 - flesh.scale.y);
      bitten.position.set(lean(lerp(top, 0.7, 0.2)), top - 0.005, 0);
      bitten.visible = left < 0.98;
      bitten.scale.setScalar(clamp(wide(lerp(1, 0.6, clamp01((1 - left) * 4))) / 0.135, 0.3, 1));
    },
  };
}
