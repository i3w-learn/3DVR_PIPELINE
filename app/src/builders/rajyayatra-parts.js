/**
 * The things of "States of India" (rajyayatra.js) that are not alive: the toy
 * train, the ground of each state, trees, wheat, the basket, the boat, the
 * sun, the solid words; and the turtles and the white bird, which are simple
 * enough to be made of a few balls. No map and no flag is drawn here, on
 * purpose. Registers nothing.
 */

import { seeded } from './random.js';
import { mergeParts, place } from './terrain.js';

export const TAU = Math.PI * 2;
export const clamp = (k, a, b) => (k < a ? a : k > b ? b : k);
export const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };
export const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
export const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, eased over `soft` seconds at each end. */
export const during = (t, from, to, soft = 0.35) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Something that pops up: 0, a little over 1, then 1. */
export const pop = (t, at, long = 0.5) => { const u = clamp((t - at) / long, 0, 1); return u <= 0 ? 0 : smooth(u) * (1 + 0.24 * Math.sin(Math.PI * u)); };
/** Up and down again, once. */
export const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));

/** The stand: how high its top is, where its middle is, and how far it reaches to the side and to the front. */
export const STAND = { y: 0.42, z: -2.5, rx: 2.02, rz: 0.75 };

let toy = null;
export const stuff = () => (toy ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, toneMapped: false }));
export function solid(parts, { casts = true, takes = false, material = stuff() } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.castShadow = casts; mesh.receiveShadow = takes;
  mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes;
  return mesh;
}
export const ball = (x, y, z, sx, sy, sz, color, turn = {}, shade = [0.84, 1.06], fine = 14) => ({ geometry: new THREE.SphereGeometry(1, fine, Math.round(fine * 0.7)), matrix: place(x, y, z, { sx, sy, sz, ...turn }), color, shade });
const box = (w, h, d, x, y, z, color, turn = {}, shade = [0.9, 1.04]) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 18, shade = [0.88, 1.05]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
/** A bent roll through some points. */
export function vine(points, r, color, around = 6, along = 10, shade = [0.85, 1.05]) {
  return { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), along, r, around), color, shade };
}
export const group = (...things) => { const g = new THREE.Group(); if (things.length) g.add(...things); return g; };

/* ------------------------------------------------------------ the train -- */

const WHEEL = 0.085;
function wheels(xs, side) {
  return xs.map((x) => {
    const w = solid([-1, 1].flatMap((s) => [
      tube(WHEEL, WHEEL, 0.035, 0, 0, s * side, '#33384a', { rx: Math.PI / 2 }, 20, [1, 1]),
      tube(WHEEL * 0.68, WHEEL * 0.68, 0.045, 0, 0, s * side, '#ffd23f', { rx: Math.PI / 2 }, 18, [1, 1]),
      ...[0, 1].map((i) => box(WHEEL * 1.25, 0.018, 0.05, 0, 0, s * side, '#e07b1a', { rz: i * Math.PI / 2 }, [1, 1])),
    ]));
    w.position.set(x, WHEEL, 0);
    return w;
  });
}
/** Three cars in a row, the engine in front (+x). The origin is under the middle of the child's coach, at the rail. */
export function makeTrain() {
  const root = group(), turning = [];
  const add = (parts, x, xs) => {
    const car = group(solid(parts), ...wheels(xs, 0.15));
    car.position.x = x;
    turning.push(...car.children.slice(1));
    root.add(car);
    return car;
  };
  const RED = '#e5382f', BLUE = '#2f7fe0', GREEN = '#22a66a', CREAM = '#fff3d2', GOLD = '#ffc933';
  const coach = (paint) => [
    // An open toy coach: a tub with a cream band and little round windows, so that whoever rides is seen.
    box(0.76, 0.06, 0.36, 0, 0.13, 0, '#5a4636'),
    box(0.76, 0.22, 0.035, 0, 0.26, 0.17, paint), box(0.76, 0.22, 0.035, 0, 0.26, -0.17, paint),
    box(0.035, 0.22, 0.36, 0.365, 0.26, 0, paint), box(0.035, 0.22, 0.36, -0.365, 0.26, 0, paint),
    box(0.8, 0.045, 0.05, 0, 0.385, 0.17, CREAM), box(0.8, 0.045, 0.05, 0, 0.385, -0.17, CREAM),
    box(0.05, 0.045, 0.36, 0.375, 0.385, 0, CREAM), box(0.05, 0.045, 0.36, -0.375, 0.385, 0, CREAM),
    ...[-0.24, 0, 0.24].map((x) => tube(0.062, 0.062, 0.02, x, 0.265, 0.185, CREAM, { rx: Math.PI / 2 }, 18, [1, 1])),
    box(0.16, 0.03, 0.05, 0.46, 0.13, 0, '#4a4f60'),
  ];
  add(coach(BLUE), 0, [-0.23, 0.23]);
  const second = coach(GREEN);
  // The second coach carries the bags.
  second.push(ball(-0.2, 0.42, 0, 0.13, 0.11, 0.11, '#c98b4a'), box(0.24, 0.17, 0.2, 0.08, 0.41, 0, '#b8502e'), box(0.25, 0.03, 0.205, 0.08, 0.42, 0, GOLD), ball(0.28, 0.4, 0, 0.09, 0.09, 0.09, '#7a5bd0'));
  add(second, -0.9, [-0.23, 0.23]);
  const engine = [
    box(0.78, 0.07, 0.3, 0, 0.14, 0, '#3a4054'),
    tube(0.135, 0.135, 0.42, 0.13, 0.31, 0, RED, { rz: Math.PI / 2 }, 24, [0.86, 1.08]),
    ...[-0.02, 0.18].map((x) => tube(0.139, 0.139, 0.024, x, 0.31, 0, GOLD, { rz: Math.PI / 2 }, 24, [0.95, 1.05])),
    ball(0.345, 0.31, 0, 0.05, 0.13, 0.13, '#3a4054'), ball(0.392, 0.31, 0, 0.022, 0.05, 0.05, '#fff6c8'),
    tube(0.045, 0.045, 0.16, 0.25, 0.5, 0, '#3a4054'), tube(0.075, 0.048, 0.07, 0.25, 0.605, 0, GOLD),
    ball(0.05, 0.46, 0, 0.055, 0.055, 0.055, GOLD),
    box(0.27, 0.3, 0.3, -0.225, 0.32, 0, RED), box(0.2, 0.13, 0.31, -0.225, 0.42, 0, '#bfe6ff', {}, [1, 1]),
    box(0.35, 0.045, 0.37, -0.225, 0.565, 0, BLUE), ball(-0.225, 0.588, 0, 0.16, 0.035, 0.17, BLUE),
    { geometry: new THREE.ConeGeometry(0.14, 0.16, 4), matrix: place(0.39, 0.1, 0, { rz: -Math.PI / 2, sx: 0.7, rx: Math.PI / 4 }), color: GOLD, shade: [0.9, 1.05] },
  ];
  const loco = add(engine, 0.94, [-0.24, 0.02, 0.25]);
  // Puffs of white steam.
  const puff = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.9, emissive: '#ffffff', emissiveIntensity: 0.25 });
  const puffs = Array.from({ length: 5 }, () => { const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), puff); p.userData.castShadow = false; p.userData.receiveShadow = false; root.add(p); return p; });
  return {
    root,
    /** Put it at `x`; the wheels turn by how far that is, the steam by the clock. */
    run(x, T, going) {
      root.position.x = x;
      for (const w of turning) w.rotation.z = -x / WHEEL;
      loco.position.y = 0.006 * Math.sin(T * 22) * going;
      puffs.forEach((p, i) => {
        const u = (T * 0.8 + i / 5) % 1, s = (0.035 + 0.075 * u) * going * (1 - smooth((u - 0.65) / 0.35));
        p.visible = s > 0.004;
        p.scale.setScalar(Math.max(s, 0.001));
        p.position.set(0.94 + 0.25 - 0.4 * u * going, 0.66 + 0.32 * u, 0);
      });
    },
  };
}
/** Two rails and their sleepers, right across the picture. */
export function makeTrack(half = 8) {
  const parts = [-1, 1].map((s) => box(half * 2, 0.022, 0.03, 0, 0.026, s * 0.15, '#8f97a8', {}, [1, 1]));
  for (let x = -half; x <= half; x += 0.3) parts.push(box(0.09, 0.016, 0.42, x, 0.008, 0, '#b98a5e', {}, [1, 1]));
  return solid(parts, { casts: false, takes: true });
}

/* ------------------------------------------------------------ grounds -- */

/**
 * A round of ground laid on the stand. `h(x, z)` is how high it is there,
 * `dye(x, z, y)` its colour. Its rim comes down to the stand.
 */
export function makeGround(h, dye, { rings = 16, around = 72, skirt = 0.03, reach = 0.985 } = {}) {
  const at = [], colour = [], index = [], c = new THREE.Color();
  const add = (x, y, z, k = 1) => { at.push(x, y, z); c.set(dye(x, z, y)); colour.push(c.r * k, c.g * k, c.b * k); };
  add(0, h(0, 0), 0);
  for (let i = 1; i <= rings + 1; i += 1) for (let j = 0; j < around; j += 1) {
    const r = Math.min(i / rings, 1) * reach, a = (j / around) * TAU;
    const x = Math.cos(a) * r * STAND.rx, z = Math.sin(a) * r * STAND.rz;
    if (i <= rings) add(x, h(x, z), z); else add(x * 1.006, -skirt, z * 1.006, 0.9);
  }
  const v = (i, j) => 1 + (i - 1) * around + (j % around);
  for (let j = 0; j < around; j += 1) {
    index.push(0, v(1, j + 1), v(1, j));
    for (let i = 1; i <= rings; i += 1) index.push(v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i, j), v(i + 1, j + 1), v(i + 1, j));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, stuff());
  mesh.castShadow = false; mesh.receiveShadow = true;
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = true;
  return mesh;
}
/** Flat water over all of the stand (or a part of it), with short white ripples that drift. */
export function makeWater(color, { rx = STAND.rx * 0.985, rz = STAND.rz * 0.985, ripples = [], y = 0.03 } = {}) {
  const root = group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.05, 64), new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0, toneMapped: false }));
  face.scale.set(rx, 1, rz); face.position.y = y - 0.025;
  face.castShadow = false; face.receiveShadow = true;
  face.userData.castShadow = false;
  root.add(face);
  const white = new THREE.MeshBasicMaterial({ toneMapped: false, color: '#ffffff', transparent: true, opacity: 0.75 });
  const lines = ripples.map(([x, z, w]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), white);
    m.scale.set(w, 0.004, 0.012); m.position.set(x, y + 0.004, z);
    m.userData.castShadow = false; m.userData.receiveShadow = false;
    m.userData.at = [x, w];
    root.add(m);
    return m;
  });
  return { root, face, drift(T) { lines.forEach((m, i) => { const [x, w] = m.userData.at; m.position.x = x + 0.06 * Math.sin(T * 0.9 + i * 1.7); m.scale.x = w * (0.75 + 0.25 * Math.sin(T * 1.3 + i * 2.1)); }); } };
}

/* -------------------------------------------------------------- plants -- */

/** A tree of the dry Gir forest: a forked trunk and flat clouds of leaf, one over the other. One metre high. */
export function dryTree(seed, leaf = ['#8fa844', '#a3b84f', '#7c9a3e']) {
  const random = seeded(seed), lean = (random() - 0.5) * 0.12;
  const parts = [vine([[0, -0.02, 0], [lean * 0.4, 0.3, 0], [lean, 0.55, 0]], 0.042, '#8a6242', 7, 8), ...[-1, 1].map((s) => vine([[lean * 0.7, 0.42, 0], [lean + s * 0.12, 0.6, 0.02], [lean + s * 0.24, 0.74, 0]], 0.024, '#8a6242', 6, 6))];
  [[0, 0.86, 0, 0.3, 0.14], [-0.26, 0.74, 0.02, 0.23, 0.11], [0.27, 0.77, -0.02, 0.23, 0.11], [0.02, 0.7, 0.1, 0.2, 0.09]].forEach(([x, y, z, r, h], i) => parts.push({ ...ball(lean + x, y, z, r, h, r * 0.75, leaf[(i + seed) % 3], {}, [0.72, 1.12], 18), lumpy: 0.03 }));
  return solid(parts);
}
/** A round full mango tree, and the places on its front where mangoes hang. 1.5 m high. */
export function mangoTree() {
  const leaf = ['#2f8f3c', '#3fa045', '#278036'];
  const parts = [vine([[0, -0.03, 0], [0.02, 0.25, 0], [-0.02, 0.6, 0]], 0.085, '#7a5236', 9, 8), tube(0.09, 0.15, 0.14, 0, 0.04, 0, '#7a5236'), ...[-1, 1].map((s) => vine([[0, 0.38, 0], [s * 0.15, 0.6, 0], [s * 0.32, 0.8, 0]], 0.04, '#7a5236', 7, 6))];
  [[0, 1.12, -0.05, 0.42, 0.37], [-0.42, 0.93, 0, 0.36, 0.31], [0.42, 0.95, 0, 0.36, 0.31], [-0.22, 1.2, -0.1, 0.32, 0.28], [0.24, 1.22, -0.1, 0.32, 0.27], [0, 0.88, 0.12, 0.38, 0.27]].forEach(([x, y, z, r, h], i) => parts.push({ ...ball(x, y, z, r, h, r * 0.8, leaf[i % 3], {}, [0.68, 1.16], 22), lumpy: 0.03 }));
  const spots = [[-0.48, 0.9], [-0.38, 0.76], [-0.16, 0.74], [0.08, 0.72], [0.32, 0.76], [0.47, 0.88], [-0.5, 1.08], [-0.27, 0.95], [-0.03, 0.92], [0.21, 0.94], [0.42, 1.06], [-0.36, 1.24], [-0.12, 1.17], [0.12, 1.18], [0.36, 1.26], [0.0, 1.38]]
    .map(([x, y]) => [x, y, 0.27 + 0.16 * Math.sqrt(Math.max(0, 1 - (x / 0.8) ** 2)) - Math.max(0, y - 1) * 0.45]);
  return { tree: solid(parts), spots };
}
/** An Alphonso mango, golden with a blush of orange, hanging from its own top. About 1 high. */
let mangoShape = null;
export function mangoGeometry() {
  if (mangoShape) return mangoShape;
  const g = new THREE.SphereGeometry(0.5, 20, 16), p = g.getAttribute('position'), colours = [];
  const gold = new THREE.Color('#ffb01f'), blush = new THREE.Color('#f8701c'), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    let x = p.getX(i), y = p.getY(i); const z = p.getZ(i);
    const low = clamp(0.5 - y, 0, 1);
    x = x * (0.9 - 0.16 * low) + 0.16 * low * low; y *= 1.08;
    p.setXYZ(i, x, y - 0.52, z * (0.82 - 0.1 * low));
    c.copy(gold).lerp(blush, clamp(0.75 * smooth((y + x * 0.7) / 0.55), 0, 0.85));
    colours.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  const stalk = mergeParts([tube(0.03, 0.035, 0.16, 0, 0.06, 0, '#6b4a2a', {}, 6), ball(0.13, 0.06, 0, 0.15, 0.03, 0.07, '#3f9a3f', { rz: 0.35 }, [0.9, 1.1], 8)]);
  const flat = g.toNonIndexed(), join = new THREE.BufferGeometry();
  for (const key of ['position', 'normal', 'color']) {
    const a = flat.getAttribute(key).array, b = stalk.getAttribute(key).array, all = new Float32Array(a.length + b.length);
    all.set(a); all.set(b, a.length);
    join.setAttribute(key, new THREE.BufferAttribute(all, 3));
  }
  mangoShape = join;
  return join;
}
let mangoStuff = null;
export function mango() {
  mangoStuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, toneMapped: false, emissive: '#ff9a10', emissiveIntensity: 0.1 });
  const m = new THREE.Mesh(mangoGeometry(), mangoStuff);
  m.castShadow = true; m.userData.receiveShadow = false;
  return m;
}
/** A woven basket, open at the top. Half a metre across. */
export function basket() {
  const parts = [tube(0.24, 0.19, 0.03, 0, 0.02, 0, '#a86a34')];
  for (let i = 0; i < 6; i += 1) parts.push({ geometry: new THREE.TorusGeometry(0.2 + i * 0.013, 0.024, 7, 30), matrix: place(0, 0.03 + i * 0.037, 0, { rx: Math.PI / 2 }), color: i % 2 ? '#d79a55' : '#c08040', shade: [0.92, 1.05] });
  parts.push({ geometry: new THREE.TorusGeometry(0.275, 0.03, 8, 32), matrix: place(0, 0.25, 0, { rx: Math.PI / 2 }), color: '#e2aa66' });
  return solid(parts);
}
/** A coconut palm: a leaning ringed trunk, long drooping leaves cut like combs, and green-gold coconuts. One metre high. */
export function palm(seed) {
  const random = seeded(seed * 7 + 3), lean = (random() - 0.5) * 0.26;
  const parts = [vine([[0, -0.03, 0], [lean * 0.25, 0.3, 0], [lean * 0.6, 0.58, 0], [lean, 0.8, 0]], 0.026, '#a57b52', 7, 12, [0.8, 1.08]), tube(0.03, 0.05, 0.08, 0, 0.02, 0, '#94693f', {}, 9)];
  for (let i = 1; i < 7; i += 1) { const k = i / 8, x = lean * (0.35 * k + 0.75 * k * k); parts.push({ geometry: new THREE.TorusGeometry(0.027, 0.005, 5, 10), matrix: place(x, k * 0.8, 0, { rx: Math.PI / 2 }), color: '#805a38' }); }
  const top = new THREE.Vector3(lean, 0.8, 0);
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU + random() * 0.3, up = 0.1 + 0.12 * (i % 3), long = 0.36 + 0.05 * random();
    const at = [], index = [], N = 7;
    for (let j = 0; j <= N; j += 1) {
      const k = j / N, out = long * k * (1 - 0.12 * k), y = up * Math.sin(k * 2.2) - 0.2 * k * k, half = 0.062 * Math.sin(Math.PI * (0.12 + 0.86 * k)) * (j % 2 ? 1.25 : 0.72);
      const cx = Math.cos(a) * out, cz = Math.sin(a) * out, sx = -Math.sin(a) * half, sz = Math.cos(a) * half;
      at.push(cx + sx, y - half * 0.55, cz + sz, cx, y, cz, cx - sx, y - half * 0.55, cz - sz);
      if (j) { const q = j * 3; index.push(q - 3, q, q - 2, q - 2, q, q + 1, q - 2, q + 1, q - 1, q - 1, q + 1, q + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setIndex(index); g.computeVertexNormals();
    parts.push({ geometry: g, matrix: place(top.x, top.y, top.z), color: ['#3aa548', '#4db852', '#2e9440'][i % 3], shade: [0.8, 1.15] });
  }
  [[0.045, 0.02], [-0.04, 0.035], [0.005, 0.055], [-0.005, -0.04]].forEach(([x, z], i) => parts.push(ball(top.x + x, top.y - 0.045, top.z + z, 0.034, 0.038, 0.034, i % 2 ? '#c99a3a' : '#8fae3a', {}, [0.85, 1.1], 9)));
  return solid(parts);
}
/** A mangrove: it stands in the water on roots like bent legs. One metre high. */
export function mangrove(seed) {
  const random = seeded(seed * 5 + 1), parts = [vine([[0, 0.26, 0], [0.02, 0.45, 0], [-0.02, 0.66, 0]], 0.042, '#8d6448', 8, 6)];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + random() * 0.3, r = 0.2 + random() * 0.1, c = Math.cos(a), s = Math.sin(a) * 0.8, y = 0.27 + random() * 0.08;
    parts.push(vine([[0, y, 0], [c * r * 0.5, y - 0.02, s * r * 0.5], [c * r * 0.92, y * 0.55, s * r * 0.92], [c * r * 1.05, -0.06, s * r * 1.05]], 0.016, '#a0755a', 6, 8));
  }
  const leaf = ['#2f9a5a', '#3cad66', '#27864d'];
  [[0, 0.84, 0, 0.25, 0.17], [-0.2, 0.72, 0.03, 0.2, 0.14], [0.21, 0.74, 0, 0.2, 0.14], [0.03, 0.68, 0.12, 0.18, 0.11]].forEach(([x, y, z, r, h], i) => parts.push({ ...ball(x, y, z, r, h, r * 0.85, leaf[(i + seed) % 3], {}, [0.7, 1.14], 18), lumpy: 0.03 }));
  return solid(parts);
}
/** Clumps of tall blades: [x, y, z, height] each. All one mesh for each clump, so that each can sway. */
export function grassClump(seed, tall, colours = ['#4fae3c', '#66c04a', '#3f9a38'], blades = 11, spread = 0.17) {
  const random = seeded(seed * 13 + 5), at = [], colour = [], c = new THREE.Color();
  for (let i = 0; i < blades; i += 1) {
    const x = (random() - 0.5) * spread * 2, z = (random() - 0.5) * spread, h = tall * (0.62 + 0.38 * random()), w = 0.017 + 0.01 * random(), bend = x * 0.9 + (random() - 0.5) * 0.16;
    c.set(colours[i % colours.length]);
    const rows = [[0, 0, w], [bend * 0.25, h * 0.45, w * 0.95], [bend * 0.62, h * 0.78, w * 0.6], [bend, h, 0.001]];
    for (let r = 0; r < 3; r += 1) {
      const [ax, ay, aw] = rows[r], [bx, by, bw] = rows[r + 1];
      for (const [px, py] of [[ax - aw, ay], [ax + aw, ay], [bx + bw, by], [ax - aw, ay], [bx + bw, by], [bx - bw, by]]) { at.push(x + px, py, z); const k = 0.68 + 0.5 * (py / h); colour.push(c.r * k, c.g * k, c.b * k); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => [0, 0.55, 0.83][i % 3]), 3));
  const m = new THREE.Mesh(g, stuff());
  m.castShadow = false; m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
}

/** One stalk of ripe wheat, one metre high, its heavy ear bent a little. */
export function wheatParts() {
  const parts = [vine([[0, 0, 0], [0, 0.4, 0], [0.015, 0.72, 0]], 0.011, '#dcae3c', 3, 4, [0.8, 1.05])];
  for (let i = 0; i < 9; i += 1) {
    const y = 0.7 + i * 0.03, s = i % 2 ? 1 : -1, r = 0.026 * (1 - 0.045 * i);
    parts.push({ geometry: new THREE.SphereGeometry(1, 5, 3), matrix: place(0.015 + s * 0.019 + (y - 0.7) * 0.16, y, 0, { sx: r * 0.95, sy: r * 1.5, sz: r, rz: -s * 0.4 - 0.15 }), color: i % 3 ? '#f4b92c' : '#ffcf52', shade: [0.85, 1.12] });
  }
  for (const s of [-1, 0, 1]) parts.push({ geometry: new THREE.ConeGeometry(0.004, 0.14, 3, 1, true), matrix: place(0.066 + s * 0.02, 1.0, 0, { rz: -0.15 - s * 0.25 }), color: '#ffdf86' });
  // Two long leaves.
  for (const s of [-1, 1]) parts.push(vine([[0, 0.24 + s * 0.04, 0], [s * 0.05, 0.38, 0], [s * 0.12, 0.34, 0.01]], 0.007, '#c9b040', 3, 3));
  return parts;
}
/** A tied sheaf of wheat, half a metre high: it stands, or it is carried. */
export function sheaf(count = 15) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const a = i * 2.4, r = 0.012 * Math.sqrt(i), x = Math.cos(a) * r, z = Math.sin(a) * r;
    for (const p of wheatParts().slice(0, 10)) parts.push({ ...p, matrix: new THREE.Matrix4().multiplyMatrices(place(x, 0, z, { rz: -x * 7, rx: z * 7, sx: 0.6, sy: 0.5, sz: 0.6 }), p.matrix ?? new THREE.Matrix4()) });
  }
  parts.push({ geometry: new THREE.TorusGeometry(0.052, 0.018, 7, 18), matrix: place(0, 0.17, 0, { rx: Math.PI / 2 }), color: '#d8432f' });
  return solid(parts);
}
/** A heap of golden grain, one across and about half as high; grows by its size. */
export function grainHeap() {
  const random = seeded(8), parts = [{ geometry: new THREE.ConeGeometry(0.5, 0.42, 30, 5), matrix: place(0, 0.2, 0), color: '#f0b02c', shade: [0.8, 1.12], lumpy: 0.05 }];
  for (let i = 0; i < 190; i += 1) {
    const k = Math.sqrt(random()), a = random() * TAU, r = 0.5 * k;
    parts.push({ geometry: new THREE.SphereGeometry(1, 5, 4), matrix: place(Math.cos(a) * r, 0.42 * (1 - k) + 0.012, Math.sin(a) * r, { sx: 0.026, sy: 0.014, sz: 0.015, ry: random() * 6, rz: random() - 0.5 }), color: ['#ffd76a', '#e59a1c', '#f8bf45'][i % 3] });
  }
  return solid(parts);
}

/* -------------------------------------------------------- boat, sun, bird -- */

/** The long narrow boat of the backwaters: both ends curl up. It points along x; 1.7 m long. */
export function longBoat() {
  const N = 26, at = [], index = [], HALF = 0.85;
  for (let i = 0; i <= N; i += 1) {
    const u = -1 + (2 * i) / N, w = 0.115 * Math.sqrt(Math.max(0, 1 - u ** 4)) + 0.008, up = 0.2 * Math.abs(u) ** 5 + 0.09, low = 0.2 * Math.abs(u) ** 5 - 0.05;
    at.push(u * HALF, up, w, u * HALF, low, w * 0.6, u * HALF, low, -w * 0.6, u * HALF, up, -w);
    if (i) for (let j = 0; j < 3; j += 1) { const q = i * 4 + j; index.push(q - 4, q - 3, q, q, q - 3, q + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  const edge = (s) => vine(Array.from({ length: 13 }, (_, i) => { const u = -1 + i / 6; return [u * HALF, 0.2 * Math.abs(u) ** 5 + 0.095, s * (0.115 * Math.sqrt(Math.max(0, 1 - u ** 4)) + 0.008)]; }), 0.013, '#ffc83d', 6, 40);
  return solid([
    { geometry: g, color: '#8a4b26', shade: [0.8, 1.1] }, edge(1), edge(-1),
    box(0.62, 0.012, 0.13, 0, 0.0, 0, '#c98f58'), ...[-0.4, 0.4].map((x) => box(0.05, 0.02, 0.2, x, 0.075, 0, '#d79a55')),
    ball(HALF, 0.31, 0, 0.03, 0.04, 0.02, '#ffc83d'), ball(-HALF, 0.31, 0, 0.03, 0.04, 0.02, '#ffc83d'),
  ]);
}
/** The sun with a smile; soft rays that turn. Half a metre across. */
export function smilingSun() {
  const bright = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
  const still = { casts: false, material: bright };
  const rays = solid(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return { geometry: new THREE.ConeGeometry(0.036, i % 2 ? 0.1 : 0.075, 10), matrix: place(Math.cos(a) * 0.28, Math.sin(a) * 0.28, -0.02, { rz: a - Math.PI / 2, sz: 0.5 }), color: '#ffa51e' }; }), still);
  const face = solid([
    ball(0, 0, 0, 0.205, 0.205, 0.09, '#ffc928', {}, [0.94, 1.05], 28),
    ...[-1, 1].flatMap((s) => [ball(s * 0.068, 0.03, 0.083, 0.023, 0.03, 0.012, '#5a2c0a', {}, [1, 1], 12), ball(s * 0.068 + 0.008, 0.042, 0.095, 0.007, 0.008, 0.004, '#ffffff', {}, [1, 1], 8), ball(s * 0.115, -0.03, 0.066, 0.03, 0.022, 0.012, '#ff8f4a', {}, [1, 1], 10)]),
    { geometry: new THREE.TorusGeometry(0.062, 0.0095, 6, 20, Math.PI), matrix: place(0, -0.022, 0.088, { rz: Math.PI }), color: '#8a3a0a' },
  ], still);
  return { root: group(rays, face), rays };
}
/** The small white bird that rides on the rhinoceros. A quarter of a metre high; looks along +z. */
export function egret() {
  const W = '#ffffff';
  const body = solid([
    ball(0, 0.12, 0, 0.045, 0.045, 0.08, W, { rx: -0.35 }, [0.86, 1.04]), ball(0, 0.095, -0.085, 0.026, 0.016, 0.05, W, { rx: 0.2 }, [0.86, 1.04], 10),
    ...[-1, 1].map((s) => ({ geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.09, 6), matrix: place(s * 0.018, 0.045, 0.005), color: '#e8a21c' })),
  ]);
  const head = solid([
    vine([[0, 0, 0], [0, 0.05, 0.018], [0, 0.09, 0.005]], 0.016, W, 8, 8), ball(0, 0.108, 0.012, 0.029, 0.028, 0.032, W, {}, [0.92, 1.04], 12),
    { geometry: new THREE.ConeGeometry(0.0105, 0.06, 8), matrix: place(0, 0.103, 0.066, { rx: Math.PI / 2 }), color: '#ffb020' },
    ...[-1, 1].map((s) => ball(s * 0.0255, 0.113, 0.022, 0.005, 0.007, 0.007, '#1e1612', {}, [1, 1], 8)),
  ]);
  head.position.set(0, 0.14, 0.06);
  // Open only while it flies.
  const wings = [1, -1].map((s) => { const o = group(solid([ball(s * 0.1, 0, -0.01, 0.105, 0.01, 0.05, W, { ry: s * 0.25 }, [0.92, 1.04], 12)])); o.position.set(s * 0.03, 0.14, 0); return o; });
  return { root: group(body, head, ...wings), head, wings };
}

/* ------------------------------------------------------------ turtles -- */

/** The parts of an olive sea turtle about a metre long, looking along +z, flat on y = 0: its body, and one front flipper from its shoulder. */
function turtleParts(fine) {
  const shell = '#6f8a42', plate = '#8fa957', skin = '#a3b06a', dark = '#59702f';
  const parts = [
    ball(0, 0.12, -0.02, 0.33, 0.075, 0.41, '#c3c98a', {}, [0.9, 1.02], fine), ball(0, 0.13, -0.02, 0.32, 0.2, 0.4, shell, {}, [0.78, 1.06], fine),
    ball(0, 0.17, 0.47, 0.105, 0.095, 0.125, skin, {}, [0.88, 1.06], fine - 2), ball(0, 0.13, 0.38, 0.075, 0.06, 0.1, skin, {}, [0.86, 1], 8),
    ...[-1, 1].flatMap((s) => [
      ball(s * 0.075, 0.2, 0.53, 0.026, 0.032, 0.026, '#1d1712', {}, [1, 1], 8), ball(s * 0.085, 0.213, 0.549, 0.009, 0.01, 0.009, '#ffffff', {}, [1, 1], 6),
      ball(s * 0.26, 0.05, -0.34, 0.075, 0.024, 0.14, skin, { ry: -s * 0.7 }, [0.86, 1.05], 8),
    ]),
    { geometry: new THREE.TorusGeometry(0.052, 0.008, 5, 10, Math.PI), matrix: place(0, 0.155, 0.578, { rz: Math.PI, rx: 0.0 }), color: '#5a4a28' },
    ball(0, 0.08, -0.44, 0.022, 0.02, 0.06, skin, {}, [0.9, 1], 6),
  ];
  // The plates of the shell: five down the middle, and a ring round them.
  const on = (x, z, r) => { const y = 0.13 + 0.2 * Math.sqrt(Math.max(0, 1 - (x / 0.32) ** 2 - ((z + 0.02) / 0.4) ** 2)); const nx = x / 0.1, nz = (z + 0.02) / 0.16, ny = (y - 0.13) / 0.04; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, ny, nz).normalize()); return { geometry: new THREE.CylinderGeometry(r * 0.82, r, 0.022, 6), matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)), color: plate, shade: [0.8, 1.1] }; };
  for (const [x, z, r] of [[0, 0.19, 0.075], [0, 0.03, 0.085], [0, -0.14, 0.08], [0.155, 0.12, 0.07], [-0.155, 0.12, 0.07], [0.165, -0.06, 0.075], [-0.165, -0.06, 0.075], [0.115, -0.24, 0.06], [-0.115, -0.24, 0.06]]) parts.push(on(x, z, r));
  const flipper = (s) => [ball(s * 0.2, -0.01, 0.03, 0.22, 0.026, 0.075, skin, { ry: s * 0.45 }, [0.86, 1.06], 10), ball(s * 0.22, 0.012, 0.035, 0.05, 0.012, 0.03, dark, { ry: s * 0.45 }, [1, 1], 6)];
  return { body: parts, left: flipper(1), right: flipper(-1) };
}
/** Many turtles, drawn as three things: all the bodies, all the left flippers, all the right ones. `put(i, matrix, stroke)` sets one. */
export function turtleCrowd(count, fine = 14) {
  const p = turtleParts(fine), root = group();
  const kinds = [p.body, p.left, p.right].map((parts) => {
    const m = new THREE.InstancedMesh(mergeParts(parts), stuff(), count);
    m.frustumCulled = false; m.castShadow = true; m.userData.receiveShadow = false;
    root.add(m);
    return m;
  });
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), E = new THREE.Euler();
  return {
    root,
    put(i, matrix, stroke) {
      kinds[0].setMatrixAt(i, matrix);
      for (const [k, s] of [[1, 1], [2, -1]]) {
        const swing = Math.sin(stroke), lift = Math.max(0, Math.cos(stroke));
        B.makeRotationFromEuler(E.set(0, s * swing * 0.5, s * (0.05 + 0.2 * lift))).setPosition(s * 0.2, 0.09, 0.25);
        kinds[k].setMatrixAt(i, A.multiplyMatrices(matrix, B));
      }
    },
    done() { for (const m of kinds) m.instanceMatrix.needsUpdate = true; },
  };
}

/* -------------------------------------------------------------- words -- */

/** A solid word from the outlines of letters-3d.json: its middle at x = 0, standing on y = 0. */
export function solidWord(font, text, tall, depth, color, side) {
  const shapes = [], unit = 1 / font.unitsPerEm;
  let pen = 0;
  for (const char of text) {
    if (char === ' ') { pen += 0.3 * font.unitsPerEm; continue; }
    const glyph = font.glyphs[char];
    if (!glyph) { console.warn(`[rajyayatra] no outline for "${char}"`); continue; }
    const path = new THREE.ShapePath(), x = (v) => (v + pen) * unit;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * unit);
      else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * unit);
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * unit, x(c[3]), -c[4] * unit);
      else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * unit, x(c[3]), -c[4] * unit, x(c[5]), -c[6] * unit);
      else path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false));
    pen += glyph.advance + 0.06 * font.unitsPerEm;
  }
  const em = tall / 0.714;
  const g = new THREE.ExtrudeGeometry(shapes, { depth: depth / em, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.012, bevelSegments: 2, curveSegments: tall > 0.15 ? 8 : 4 });
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, 0, 0);
  g.scale(em, em, em);
  const m = new THREE.Mesh(g, [new THREE.MeshBasicMaterial({ color, toneMapped: false }), new THREE.MeshBasicMaterial({ color: side, toneMapped: false })]);
  m.castShadow = false; m.userData.castShadow = false; m.userData.receiveShadow = false;
  m.userData.wide = (b.max.x - b.min.x) * em;
  return m;
}

let hindiFace = null;
const FACE = 'RajyaDevanagari';
/** A Hindi word on a cream card with round corners; the card is cut to the word with room on every side. Its middle is its origin. */
export function hindiCard(text, tall, { ink = '#22304a', card = '#fff8e4', bare = false } = {}) {
  hindiFace ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => document.fonts.add(f)).catch((e) => console.error('[rajyayatra] no Hindi letters', e));
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }));
  m.userData.castShadow = false; m.userData.receiveShadow = false;
  m.visible = false; m.renderOrder = 4;
  hindiFace.then(() => {
    const H = 192, size = bare ? 128 : 112, ctx = canvas.getContext('2d'), font = `${size}px "${FACE}", sans-serif`;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + 90;
    canvas.width = w; canvas.height = H;
    if (!bare) { ctx.fillStyle = card; ctx.beginPath(); ctx.roundRect(2, 2, w - 4, H - 4, 44); ctx.fill(); }
    ctx.font = font; ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, w / 2, H * 0.68); ctx.strokeText(text, w / 2, H * 0.68);
    map.dispose(); map.needsUpdate = true;
    m.scale.set((tall * w) / H, tall, 1);
    m.visible = true;
  });
  return m;
}
/** A flat plate with round corners, `w` by `h`, its middle at the origin, its face at z = 0. */
export function plateGeometry(w, h, r, thick = 0.04) {
  const s = new THREE.Shape(), a = w / 2, b = h / 2;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -thick);
  return g;
}
