/**
 * The things of the home safety lesson, made of simple shapes: the hot iron
 * and its board, the plug socket on a piece of wall, the knife and the
 * tomato, the scissors, the medicine, the balcony, the wet floor. All are a
 * picture book's size, not life size: the thing a line warns of has to be
 * the biggest thing a child sees.
 *
 * Each function gives back a group whose origin is where it stands (its
 * foot), or for a thing that is held, the middle of its handle. `m` is the
 * one matt paint they share. Registers nothing; surakshaplay.js uses it.
 */

import { mergeParts, place, rod } from './terrain.js';

const { PI } = Math, TAU = PI * 2;

export const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
export const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 22, open = false) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides, 1, open), matrix: place(x, y, z, turn), color, shade: [0.9, 1.05] });
export const ball = (r, x, y, z, color, turn = {}, across = 14) => ({ geometry: new THREE.SphereGeometry(r, across, Math.ceil(across * 0.7)), matrix: place(x, y, z, turn), color, shade: [0.86, 1.06] });
export const hoop = (r, tube, x, y, z, color, turn = {}, sides = 24, arc = TAU) => ({ geometry: new THREE.TorusGeometry(r, tube, 7, sides, arc), matrix: place(x, y, z, turn), color });
const disc = (r, x, y, z, color, turn = {}, sides = 28) => ({ geometry: new THREE.CircleGeometry(r, sides), matrix: place(x, y, z, turn), color });
/** A flat shape made thick, its edge a little rounded; it faces +z. */
function plate(shape, deep, bevel, x, y, z, color, turn = {}, shade = [0.94, 1.04], curve = 8) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, deep - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: curve });
  geometry.translate(0, 0, -(deep - bevel * 2) / 2);
  return { geometry, matrix: place(x, y, z, turn), color, shade };
}
function rounded(w, h, r) {
  const a = w / 2, c = h / 2, s = new THREE.Shape();
  s.moveTo(-a + r, -c); s.lineTo(a - r, -c); s.quadraticCurveTo(a, -c, a, -c + r);
  s.lineTo(a, c - r); s.quadraticCurveTo(a, c, a - r, c); s.lineTo(-a + r, c);
  s.quadraticCurveTo(-a, c, -a, c - r); s.lineTo(-a, -c + r); s.quadraticCurveTo(-a, -c, -a + r, -c);
  return s;
}
/** A box with every edge rounded, like a wooden toy. */
export function soft(w, h, d, r, x, y, z, color, turn = {}) {
  const b = Math.min(r * 0.6, d * 0.3, 0.03);
  return plate(rounded(w - b * 2, h - b * 2, Math.min(r, (w - b * 2) / 2, (h - b * 2) / 2)), d, b, x, y, z, color, turn, [0.92, 1.04], 4);
}
const outline = (points) => { const s = new THREE.Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };

export function made(parts, material, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}
export const quiet = (mesh) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return mesh; };

/* ------------------------------------------------------------ the place -- */

export function theStand(m, { stand: S, floor: F }, ink) {
  return made([
    { geometry: new THREE.CylinderGeometry(1, 1, F - 0.05, 80, 1, true), matrix: place(S.x, (F - 0.05) / 2, S.z, { sx: S.rx, sz: S.rz }), color: ink.standSide },
    { geometry: new THREE.CylinderGeometry(1, 1.012, 0.05, 80), matrix: place(S.x, F - 0.025, S.z, { sx: S.rx, sz: S.rz }), color: ink.stand },
  ], m, { casts: false });
}

/** The pale house of light behind everything: a roof, a chimney, two walls. */
export function lightHouse({ house: H }, colour) {
  const s = new THREE.Shape(), { half: a, over: o, eaves: e, top: t } = H, r = 0.35;
  s.moveTo(-a, 0.02); s.lineTo(-a, e); s.lineTo(-a - o + r * 0.4, e); s.quadraticCurveTo(-a - o - r * 0.6, e, -a - o + r * 0.4, e + r * 0.9);
  s.lineTo(-r, t - r * 0.35); s.quadraticCurveTo(0, t, r, t - r * 0.35);
  s.lineTo(a + o - r * 0.4, e + r * 0.9); s.quadraticCurveTo(a + o + r * 0.6, e, a + o - r * 0.4, e); s.lineTo(a, e); s.lineTo(a, 0.02);
  const chimney = new THREE.Shape();
  chimney.moveTo(a * 0.55, e + 0.4); chimney.lineTo(a * 0.55, t - 0.35); chimney.lineTo(a * 0.55 + 0.55, t - 0.35); chimney.lineTo(a * 0.55 + 0.55, e + 0.4);
  const mesh = quiet(new THREE.Mesh(new THREE.ShapeGeometry([s, chimney], 6), new THREE.MeshBasicMaterial({ color: colour, fog: false, toneMapped: false })));
  mesh.position.z = H.z;
  return mesh;
}

/* ---------------------------------------------------------- the hot iron -- */

/** The ironing board: its long side across the view, its point to the left. `high` is its top. */
export function ironingBoard(m, high = 0.5, long = 1.45) {
  const s = new THREE.Shape(), a = long / 2, w = 0.21;
  s.moveTo(a - 0.06, -w); s.quadraticCurveTo(a, -w, a, -w + 0.06); s.lineTo(a, w - 0.06); s.quadraticCurveTo(a, w, a - 0.06, w);
  s.lineTo(-a + 0.45, w); s.bezierCurveTo(-a + 0.1, w, -a, w * 0.5, -a, 0); s.bezierCurveTo(-a, -w * 0.5, -a + 0.1, -w, -a + 0.45, -w); s.lineTo(a - 0.06, -w);
  const parts = [
    plate(s, 0.05, 0.012, 0, high - 0.025, 0, '#4aa3c9', { rx: -PI / 2 }),
    // The shirt that is being ironed: it lies on the board and hangs over the front.
    box(0.86, 0.014, 0.44, 0.02, high + 0.004, 0.012, '#ffd45c'), box(0.86, 0.2, 0.014, 0.02, high - 0.09, 0.236, '#ffcf4a'),
    box(0.86, 0.026, 0.018, 0.02, high - 0.165, 0.238, '#ffffff'),
  ];
  for (const z of [-0.12, 0.12]) parts.push(rod([-0.4, high - 0.05, z], [0.42, 0.02, z], 0.02, '#8d9aa6', 8), rod([0.4, high - 0.05, z], [-0.42, 0.02, z], 0.02, '#8d9aa6', 8));
  for (const x of [-0.42, 0.42]) parts.push(rod([x, 0.02, -0.18], [x, 0.02, 0.18], 0.024, '#5d6872', 8));
  return made(parts, m);
}

/** The iron, its point to the left, `long` from point to heel; `sole` is the paint of its hot face. The middle of its handle is at `iron.grip`. */
export function hotIron(m, sole, long = 1.0) {
  const iron = new THREE.Group(), a = long / 2;
  const foot = (k) => {
    const s = new THREE.Shape(), w = 0.19 * k, f = -a * k, b = a * (0.55 + 0.45 * k);
    s.moveTo(f, 0); s.bezierCurveTo(f + 0.12, w * 0.75, f + 0.3, w, f + 0.5, w); s.lineTo(b - 0.05, w); s.quadraticCurveTo(b, w, b, w - 0.05);
    s.lineTo(b, -w + 0.05); s.quadraticCurveTo(b, -w, b - 0.05, -w); s.lineTo(f + 0.5, -w); s.bezierCurveTo(f + 0.3, -w, f + 0.12, -w * 0.75, f, 0);
    return s;
  };
  const flat = { rx: -PI / 2 };
  iron.add(made([plate(foot(1), 0.06, 0.012, 0, 0.03, 0, '#ffffff', flat, [1, 1])], sole));
  const grip = new THREE.CatmullRomCurve3([[-0.27, 0.2, 0], [-0.24, 0.35, 0], [-0.12, 0.45, 0], [0.12, 0.47, 0], [0.32, 0.44, 0], [0.4, 0.3, 0], [0.38, 0.18, 0]].map((p) => new THREE.Vector3(...p)));
  iron.add(made([
    plate(foot(0.94), 0.12, 0.025, 0, 0.12, 0, '#f4f7fa', flat, [0.94, 1.02]),
    plate(foot(0.7), 0.1, 0.03, 0.03, 0.21, 0, '#ff8a3c', flat, [0.94, 1.04]),
    { geometry: new THREE.TubeGeometry(grip, 26, 0.045, 9), matrix: place(0, 0, 0), color: '#e2543a', shade: [0.88, 1.05] },
    drum(0.07, 0.07, 0.05, 0.02, 0.275, 0, '#ffffff', {}, 20), box(0.014, 0.02, 0.06, 0.02, 0.304, 0.01, '#d23b2e'),
    { geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.4, 0.34, 0], [0.58, 0.37, -0.05], [0.68, 0.2, -0.15], [0.72, -0.2, -0.22]].map((p) => new THREE.Vector3(...p))), 18, 0.017, 6), matrix: place(0, 0, 0), color: '#4a5560' },
  ], m));
  iron.grip = [0.1, 0.49, 0.0];
  return iron;
}

/* ------------------------------------------------------- the plug socket -- */

/** A piece of a wall with a plug socket on it, several times life size. `at` is where the holes are, from the wall's foot. */
export function socketWall(m) {
  const wall = new THREE.Group();
  wall.add(made([
    soft(1.76, 1.42, 0.12, 0.08, 0, 0.71, -0.06, '#ffd9a0'),
    box(1.74, 0.14, 0.03, 0, 0.09, 0.012, '#e9b06a'),
    soft(1.42, 0.98, 0.09, 0.09, 0, 0.8, 0.035, '#8fa3b3'),
    soft(1.32, 0.88, 0.09, 0.08, 0, 0.8, 0.06, '#fbfcfd'),
    // The socket: a round face with its three holes.
    drum(0.345, 0.345, 0.03, 0.24, 0.8, 0.11, '#dfe6ec', { rx: PI / 2 }, 36), hoop(0.345, 0.014, 0.24, 0.8, 0.125, '#a9b8c4', {}, 36),
    // The switch.
    soft(0.26, 0.42, 0.05, 0.03, -0.42, 0.8, 0.11, '#dfe6ec'), soft(0.2, 0.35, 0.05, 0.03, -0.42, 0.8, 0.135, '#ffffff', { rx: 0.12 }), box(0.1, 0.035, 0.01, -0.42, 0.88, 0.166, '#e2352a', { rx: 0.12 }),
  ], m));
  wall.add(quiet(made([
    disc(0.082, 0.24, 0.94, 0.1275, '#20262c'), disc(0.062, 0.095, 0.715, 0.1275, '#20262c'), disc(0.062, 0.385, 0.715, 0.1275, '#20262c'),
  ], m)));
  wall.holes = [0.24, 0.8, 0.13];
  return wall;
}
/** The cover a grown-up puts over the holes: clear blue, with a knob. */
export function socketCover(m) {
  const cover = new THREE.Group();
  const glass = quiet(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.05, 36), new THREE.MeshStandardMaterial({ color: '#35b6ee', roughness: 0.25, transparent: true, opacity: 0.72 })));
  glass.rotation.x = PI / 2; glass.renderOrder = 2;
  cover.add(glass);
  const knob = made([hoop(0.33, 0.022, 0, 0, 0.02, '#1c8cc4', {}, 36), drum(0.055, 0.07, 0.07, 0, 0, 0.055, '#1c8cc4', { rx: PI / 2 }, 18)], m, { casts: false });
  knob.renderOrder = 3;
  cover.add(knob);
  return cover;
}
/** One small flash: a yellow star with points. */
export function flash() {
  const s = new THREE.Shape();
  for (let i = 0; i < 16; i += 1) { const a = (i / 16) * TAU, r = i % 2 ? 0.45 : i % 4 ? 0.8 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); }
  const g = new THREE.Group();
  [['#ff9a1f', 1, 0], ['#ffe34a', 0.72, 0.004], ['#fffbe0', 0.4, 0.008]].forEach(([color, k, z]) => {
    const one = quiet(new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color, toneMapped: false })));
    one.scale.setScalar(k); one.position.z = z; g.add(one);
  });
  return g;
}

/* ------------------------------------------------- the table, the blades -- */

export function table(m, wide, high, deep = 0.55, color = '#e9a55c') {
  const parts = [soft(wide, 0.07, deep, 0.03, 0, high - 0.035, 0, color), box(wide - 0.12, 0.08, deep - 0.1, 0, high - 0.1, 0, '#c98440')];
  for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(drum(0.036, 0.03, high - 0.07, x * (wide / 2 - 0.07), (high - 0.07) / 2, z * (deep / 2 - 0.07), '#c98440', {}, 10));
  return made(parts, m);
}

/** A big kitchen knife, its flat to the child, its point to the left. The middle of the handle is the origin; the tip is at -0.86. */
export function knife(m, steel) {
  const k = new THREE.Group();
  const blade = new THREE.Shape();
  blade.moveTo(-0.15, 0.065); blade.lineTo(-0.55, 0.065); blade.quadraticCurveTo(-0.76, 0.05, -0.86, -0.08); blade.lineTo(-0.15, -0.09);
  const edge = new THREE.Shape();
  edge.moveTo(-0.15, -0.052); edge.lineTo(-0.72, -0.052); edge.quadraticCurveTo(-0.8, -0.055, -0.86, -0.081); edge.lineTo(-0.15, -0.091);
  k.add(made([plate(blade, 0.018, 0.003, 0, 0, 0, '#a9bccb', {}, [0.95, 1.1]), plate(edge, 0.02, 0.0015, 0, 0, 0.0, '#eef5fa', {}, [1, 1])], steel, { takes: false }));
  k.add(made([
    soft(0.34, 0.1, 0.06, 0.035, 0.02, 0.0, 0, '#a8412a'), box(0.03, 0.15, 0.05, -0.155, -0.012, 0, '#6d7a86'),
    ...[-0.08, 0.03, 0.13].map((x) => drum(0.014, 0.014, 0.066, x, 0, 0, '#f3dcae', { rx: PI / 2 }, 10)),
  ], m));
  return k;
}

/** Half a tomato, its cut face to +z. */
export function halfTomato(m, r = 0.18) {
  const parts = [
    { geometry: new THREE.SphereGeometry(r, 24, 12, 0, PI), matrix: place(0, 0, 0, { ry: PI, sy: 0.88 }), color: '#e23a2a', shade: [0.85, 1.05] },
    disc(r * 0.995, 0, 0, 0.001, '#e5402e', { sy: 0.88 }), disc(r * 0.86, 0, 0, 0.002, '#ff8a6a', { sy: 0.88 }), disc(r * 0.2, 0, 0, 0.004, '#ffd0b0', { sy: 0.88 }, 14),
  ];
  for (let i = 0; i < 5; i += 1) {
    const a = PI / 2 + (i * TAU) / 5, x = Math.cos(a) * r * 0.52, y = Math.sin(a) * r * 0.46;
    parts.push(disc(r * 0.2, x, y, 0.003, '#d8331f', { rz: a, sx: 1.25 }, 14), disc(r * 0.05, x + 0.012, y, 0.005, '#ffe9a0', {}, 8), disc(r * 0.05, x - 0.012, y + 0.01, 0.005, '#ffe9a0', {}, 8));
  }
  for (let i = 0; i < 3; i += 1) parts.push({ geometry: new THREE.ConeGeometry(r * 0.1, r * 0.5, 5), matrix: place(Math.cos(PI * (i + 0.5) / 3) * r * 0.2, r * 0.9, -Math.sin(PI * (i + 0.5) / 3) * r * 0.2, { rz: -Math.cos(PI * (i + 0.5) / 3) * 1.2, rx: -Math.sin(PI * (i + 0.5) / 3) }), color: '#3f9a3e' });
  return made(parts, m);
}
export const choppingBoard = (m) => made([soft(1.0, 0.05, 0.42, 0.02, 0, 0.025, 0, '#f3cf96'), box(0.96, 0.008, 0.38, 0, 0.05, 0, '#f8dba8')], m);

/** A big pair of scissors facing the child, its pivot the origin, its points down. `open(a)` opens it. */
export function scissors(m, steel) {
  const g = new THREE.Group();
  g.halves = [-1, 1].map((s) => {
    const half = new THREE.Group(), z = s * 0.009;
    const blade = outline([[s * 0.045, 0.03], [s * 0.05, -0.1], [0, -0.45], [-s * 0.028, -0.1], [-s * 0.03, 0.03]]);
    half.add(made([plate(blade, 0.016, 0.003, 0, 0, z, '#b4c6d4', {}, [0.95, 1.1])], steel, { takes: false }));
    half.add(made([
      rod([0, 0.02, z], [-s * 0.075, 0.17, z], 0.03, '#ff7a1f', 9),
      { geometry: new THREE.TorusGeometry(0.095, 0.03, 8, 24), matrix: place(-s * 0.112, 0.27, z, { sy: 1.25 }), color: '#ff7a1f', shade: [0.88, 1.05] },
    ], m));
    g.add(half);
    return half;
  });
  g.add(quiet(made([drum(0.022, 0.022, 0.05, 0, 0, 0, '#5d6872', { rx: PI / 2 }, 14)], m)));
  g.open = (a) => { g.halves[0].rotation.z = -a; g.halves[1].rotation.z = a; };
  return g;
}
export const pot = (m) => made([drum(0.16, 0.14, 0.2, 0, 0.1, 0, '#2f8fd0', {}, 26), hoop(0.16, 0.014, 0, 0.2, 0, '#8fd0f5', { rx: PI / 2 }, 26), disc(0.153, 0, 0.195, 0, '#1b5d8c', { rx: -PI / 2 }), ball(0.032, 0, 0.1, 0.146, '#ffe34a', { sz: 0.4 })], m);

/** A cupboard with two doors. */
export function cupboard(m, wide, high, deep = 0.42) {
  return made([
    soft(wide, high - 0.05, deep, 0.03, 0, (high - 0.05) / 2 + 0.01, 0, '#f0b46a'), soft(wide + 0.08, 0.05, deep + 0.06, 0.02, 0, high - 0.025, 0, '#d98c44'),
    ...[-1, 1].flatMap((s) => [soft(wide / 2 - 0.05, high - 0.17, 0.03, 0.03, s * wide / 4, (high - 0.05) / 2 + 0.01, deep / 2 + 0.008, '#fbd49a'), ball(0.022, s * 0.045, high * 0.52, deep / 2 + 0.04, '#b5642a', {}, 10)]),
  ], m);
}

/* --------------------------------------------------------- the medicine -- */

/** A brown bottle with a white cap and a green plus. */
export const bottle = (m) => made([
  drum(0.165, 0.165, 0.44, 0, 0.22, 0, '#9a4a1c', {}, 28), { geometry: new THREE.SphereGeometry(0.165, 28, 7, 0, TAU, 0, PI / 2), matrix: place(0, 0.44, 0, { sy: 0.75 }), color: '#a65222' },
  drum(0.075, 0.075, 0.1, 0, 0.58, 0, '#9a4a1c', {}, 18), drum(0.098, 0.098, 0.12, 0, 0.665, 0, '#ffffff', {}, 22),
  { geometry: new THREE.CylinderGeometry(0.168, 0.168, 0.28, 28, 1, true), matrix: place(0, 0.22, 0), color: '#fffdf5' },
  { geometry: new THREE.CylinderGeometry(0.17, 0.17, 0.03, 28, 1, true), matrix: place(0, 0.345, 0), color: '#1f9d55' },
  box(0.13, 0.042, 0.02, 0, 0.2, 0.163, '#1f9d55'), box(0.042, 0.13, 0.02, 0, 0.2, 0.163, '#1f9d55'),
], m);
/** A small wrapped sweet. */
export const sweet = (m) => made([ball(0.055, 0, 0.055, 0, '#f0468c', { sx: 1.2 }, 14), ...[-1, 1].map((s) => ({ geometry: new THREE.ConeGeometry(0.045, 0.07, 10), matrix: place(s * 0.09, 0.055, 0, { rz: s * PI / 2 }), color: '#ffd45c' }))], m);
/** A spoon of red syrup; the end of its handle is the origin and its bowl is at -x. */
export const spoon = (m) => made([rod([0, 0, 0], [-0.2, 0, 0], 0.013, '#8fa0ae', 8), ball(0.06, -0.25, 0, 0, '#9fb0bd', { sx: 1.3, sy: 0.42 }, 14), ball(0.05, -0.25, 0.012, 0, '#c02a3a', { sx: 1.25, sy: 0.35 }, 14)], m, { takes: false });

/* ---------------------------------------------------------- the balcony -- */

/** A corner of a balcony high up: its floor, the solid wall behind and at the right side, as high as the boy's chest. */
export function balcony(m, { floor: F, side, back, left = -1.95, front = -1.86, high = 0.68 }) {
  const t = 0.13, wide = side - left, deep = front - back;
  const parts = [
    box(wide, F - 0.002, deep, (side + left) / 2, F / 2, (front + back) / 2, '#e2b98a'),
    box(wide + t, high, t, (side + left + t) / 2, F + high / 2, back - t / 2, '#ff9e6b'), box(t, F + high, deep, side + t / 2, (F + high) / 2, (front + back) / 2, '#f58a55'),
    soft(wide + t + 0.12, 0.07, t + 0.1, 0.025, (side + left + t) / 2, F + high + 0.03, back - t / 2, '#fff1dc'), soft(deep + t, 0.07, t + 0.1, 0.025, side + t / 2, F + high + 0.03, (front + back - t) / 2 + 0.03, '#fff1dc', { ry: PI / 2 }),
  ];
  for (let i = 1; i < 6; i += 1) parts.push(box(0.012, 0.003, deep, left + (wide * i) / 6, F, (front + back) / 2, '#cfa273'));
  for (let i = 1; i < 4; i += 1) parts.push(box(wide, 0.003, 0.012, (side + left) / 2, F, back + (deep * i) / 4, '#cfa273'));
  // Panels on the inside of the back wall.
  for (let i = 0; i < 4; i += 1) parts.push(soft(wide / 4 - 0.1, high - 0.22, 0.03, 0.03, left + (wide * (i + 0.5)) / 4, F + high / 2 - 0.02, back, '#ffb68c'));
  return made(parts, m);
}
/** The town far below: tiny houses and trees on a green round. */
export function tinyTown(m) {
  const parts = [{ geometry: new THREE.CylinderGeometry(1, 1.02, 0.03, 48), matrix: place(0, 0, 0, { sx: 1.25, sz: 0.85 }), color: '#8ccf6d' }, box(2.3, 0.004, 0.13, 0, 0.018, 0.12, '#e9e2d2', { ry: 0.1 })];
  for (const [x, z, c] of [[-0.55, -0.22, '#e2543a'], [-0.05, -0.38, '#4a90d9'], [0.45, -0.25, '#f0a11e'], [0.85, -0.02, '#e2543a'], [0.05, 0.42, '#c0528c'], [0.62, 0.38, '#4a90d9']]) {
    parts.push(box(0.15, 0.11, 0.12, x, 0.07, z, '#fff8ea'), { geometry: new THREE.ConeGeometry(0.13, 0.09, 4), matrix: place(x, 0.17, z, { ry: PI / 4 }), color: c }, box(0.03, 0.05, 0.004, x, 0.045, z + 0.062, '#8a5230'));
  }
  for (const [x, z] of [[-0.32, -0.4], [0.2, -0.2], [0.68, -0.38], [0.36, 0.3], [0.9, 0.24], [-0.8, 0.05]]) parts.push(rod([x, 0.01, z], [x, 0.07, z], 0.012, '#8a5a34', 5), ball(0.055, x, 0.1, z, '#4aa24a', {}, 8));
  return made(parts, m, { casts: false });
}
export const beachBall = (m) => {
  const parts = [];
  ['#e8453a', '#ffffff', '#2f8fd0', '#ffffff', '#f7c531', '#ffffff'].forEach((color, i) => parts.push({ geometry: new THREE.SphereGeometry(1, 6, 14, (i / 6) * TAU, TAU / 6), matrix: place(0, 0, 0, { rx: 0.5 }), color, shade: [0.88, 1.05] }));
  return made(parts, m);
};

/* -------------------------------------------------------- the wet floor -- */

/** A puddle: a round of blue water with a wavy edge, and white shines on it. Flat on the ground. */
export function puddle(rx, rz) {
  const g = new THREE.Group();
  const shape = (k, wob) => { const s = new THREE.Shape(); for (let i = 0; i <= 60; i += 1) { const a = (i / 60) * TAU, r = k * (1 + wob * Math.sin(a * 5 + 1) + wob * 0.7 * Math.sin(a * 3)); if (i) s.lineTo(Math.cos(a) * r * rx, Math.sin(a) * r * rz); else s.moveTo(Math.cos(a) * r * rx, Math.sin(a) * r * rz); } return s; };
  const layer = (s, color, y, opacity = 1) => { const one = new THREE.Mesh(new THREE.ShapeGeometry(s, 2), new THREE.MeshStandardMaterial({ color, roughness: 0.35, transparent: opacity < 1, opacity })); one.rotation.x = -PI / 2; one.position.y = y; one.userData.castShadow = false; g.add(one); return one; };
  layer(shape(1, 0.045), '#5bb8ee', 0.004);
  layer(shape(0.9, 0.05), '#8fd6fa', 0.007);
  g.shines = [[-0.55, 0.3, 0.3], [0.5, 0.42, 0.24], [0.1, -0.5, 0.34], [-0.35, -0.3, 0.14], [0.62, -0.2, 0.16]].map(([x, z, w]) => {
    const s = new THREE.Shape(); s.absellipse(0, 0, w * rx * 0.62, 0.035, 0, TAU, false, 0);
    const one = layer(s, '#ffffff', 0.011, 0.85); one.position.x = x * rx; one.position.z = z * rz; one.renderOrder = 1; return one;
  });
  return g;
}
/** A ring that spreads on the water from a foot. */
export function ripple() {
  const one = quiet(new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false })));
  one.rotation.x = -PI / 2; one.renderOrder = 2;
  return one;
}
/** The mop: its head on the ground is the origin. */
export function mop(m) {
  const parts = [rod([0, 0.12, 0], [0, 1.08, 0], 0.02, '#e2543a', 9), soft(0.26, 0.07, 0.1, 0.02, 0, 0.13, 0, '#2f8fd0')];
  for (let i = 0; i < 9; i += 1) parts.push(rod([-0.11 + i * 0.027, 0.11, 0], [-0.17 + i * 0.042, 0.012, (i % 3 - 1) * 0.04], 0.018, i % 2 ? '#f6f1e2' : '#dfe9ee', 6));
  return made(parts, m);
}
export const bucket = (m) => made([
  drum(0.17, 0.125, 0.27, 0, 0.135, 0, '#ff8a3c', {}, 26), hoop(0.17, 0.015, 0, 0.27, 0, '#ffb176', { rx: PI / 2 }, 26), disc(0.158, 0, 0.255, 0, '#7fd0f7', { rx: -PI / 2 }),
  hoop(0.17, 0.01, 0, 0.27, 0, '#8d9aa6', { rx: -0.5 }, 18, PI),
], m);
