/**
 * The things of the good habits lesson: the toothbrush, the basin, the tub,
 * the food and all the rest, made big and plain in one toy style.
 *
 * Everything is measured in the girl's own units (she is 1.38 tall), and each
 * maker gives back a group whose place is said in its comment.
 *
 * Registers nothing; aadatplay.js uses it.
 */

import { mergeParts, place } from './terrain.js';

let toy = null;
/** The one paint of all the toys. Not tone-mapped: a strong yellow or red would come out pale. */
const paint = () => (toy ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, toneMapped: false }));

/** One mesh of plain colours. */
export function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}
export const ball = (r, x, y, z, color, turn = {}, shade = [0.88, 1.05], across = 16, up = 12) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 26, shade = [0.88, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
const band = (r, long, x, y, z, color, turn = {}, sides = 30) => ({ geometry: new THREE.CylinderGeometry(r, r, long, sides, 1, true), matrix: place(x, y, z, turn), color });
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.9, 1.04]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 5, 12), matrix: place(x, y, z, turn), color, shade });
const slab = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
const lathe = (points, color, turn = {}, sides = 40, shade = [0.88, 1.05]) => ({ geometry: new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides), matrix: place(0, 0, 0, turn), color, shade });
const ring = (r, thick, x, y, z, color, turn = {}, arc = Math.PI * 2) => ({ geometry: new THREE.TorusGeometry(r, thick, 8, 30, arc), matrix: place(x, y, z, turn), color, shade: [0.92, 1.05] });
const H = Math.PI / 2;

/** One mesh that is always bright: water, the moon. */
export function bright(geometry, color, opacity = 1) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ------------------------------------------------- pictures for sprites -- */

function drawn(paint, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
const pictures = {};
const picture = (key) => (pictures[key] ??= drawn({
  soft(c) {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  },
  bubble(c) {
    const g = c.createRadialGradient(64, 64, 20, 64, 64, 58);
    g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.75, 'rgba(235,250,255,0.4)'); g.addColorStop(0.95, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(45, 42, 13, 8, -0.7, 0, 7); c.fill();
  },
  twinkle(c) {
    c.fillStyle = '#ffffff'; c.beginPath();
    for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4, r = i % 2 ? 11 : 62; c.lineTo(64 + r * Math.sin(a), 64 - r * Math.cos(a)); }
    c.closePath(); c.fill();
  },
  drop(c) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); },
}[key]));

/** `count` small pictures that all look at the child: bubbles, twinkles, drops. */
export function sprites(count, key, color = '#ffffff', order = 5) {
  const group = new THREE.Group();
  group.userData.all = Array.from({ length: count }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: picture(key), color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    s.userData.castShadow = false;
    s.renderOrder = order;
    s.visible = false;
    group.add(s);
    return s;
  });
  return group;
}
export function put(sprite, x, y, z, size, strength = 1, turn = 0) {
  sprite.visible = size > 0.002 && strength > 0.01;
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  sprite.material.opacity = Math.min(1, Math.max(0, strength));
  sprite.material.rotation = turn;
}

/** A number between 0 and 1 that is always the same for the same `i`. */
export const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

/** A heap of white foam: balls set in an oval `w` by `d`, `h` high in the middle. */
export function foam(w, h, d, count, r, salt = 0) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const a = i * 2.39996, k = Math.sqrt((i + 0.5) / count);
    parts.push(ball(r * (0.75 + 0.5 * rnd(i, salt)), Math.cos(a) * k * w, h * (1 - k * k) + r * 0.3 * (rnd(i, salt + 1) - 0.5), Math.sin(a) * k * d, '#ffffff', {}, [0.86, 1.04], 12, 8));
  }
  return solid(parts, false);
}

/* ------------------------------------------------------------- the brush -- */

/** A toothbrush. Its place is the middle of the ends of its bristles, which point to -z; the handle goes off to +x. */
export function toothbrush() {
  return solid([
    pill(0.022, 0.4, 0.17, 0, 0.055, '#2f8fe6', { rz: H }),
    pill(0.027, 0.09, 0.31, 0, 0.055, '#ffffff', { rz: H }),
    slab(0.12, 0.05, 0.022, 0, 0, 0.055, '#2f8fe6'),
    ...[-2, -1, 0, 1, 2].map((i) => slab(0.02, 0.046, 0.045, i * 0.023, 0, 0.022, i % 2 ? '#ffffff' : '#a8dcff')),
  ]);
}
/** A stripe of paste, to lie on the bristles. */
export const paste = () => solid([pill(0.017, 0.07, 0, 0.026, 0.02, '#ff5a6e', { rz: H }), pill(0.01, 0.08, 0, 0.042, 0.02, '#ffffff', { rz: H })], false);

/* -------------------------------------------------------------- the wash -- */

/** The basin on its foot. Its place is the floor under its middle; its rim is 0.46 up. The tap is at its right. */
export function basin() {
  const g = new THREE.Group();
  g.add(solid([
    lathe([[0, 0], [0.17, 0], [0.18, 0.03], [0.1, 0.08], [0.085, 0.2], [0.13, 0.27], [0.3, 0.35], [0.37, 0.43], [0.385, 0.455], [0.37, 0.465], [0.345, 0.445], [0.28, 0.37], [0, 0.33]], '#fbfdff', { sz: 0.74 }, 48, [0.8, 1.02]),
    ring(0.372, 0.018, 0, 0.455, 0, '#4db6e8', { rx: H, sy: 0.74 }),
  ]));
  // The tap: a chrome post, an arch over the bowl, and a round blue top to turn.
  const steel = '#a9bccb';
  const curve = new THREE.CatmullRomCurve3([[0.33, 0.44, 0], [0.33, 0.62, 0], [0.29, 0.695, 0], [0.18, 0.71, 0], [0.085, 0.69, 0], [0.06, 0.64, 0]].map((p) => new THREE.Vector3(...p)));
  g.add(solid([
    { geometry: new THREE.TubeGeometry(curve, 30, 0.028, 12), matrix: place(0, 0, 0), color: steel, shade: [0.85, 1.12] },
    tube(0.05, 0.055, 0.05, 0.33, 0.46, 0, steel),
    tube(0.034, 0.034, 0.035, 0.06, 0.64, 0, steel),
  ]));
  const knob = solid([
    tube(0.014, 0.014, 0.06, 0, 0.02, 0, steel),
    ...[0, 1].map((i) => pill(0.018, 0.09, 0, 0.055, 0, '#2f8fe6', { rz: H, ry: i * H })),
    ball(0.026, 0, 0.055, 0, '#2f8fe6'),
  ]);
  knob.position.set(0.33, 0.68, 0);
  g.add(knob);
  g.userData.knob = knob;
  return g;
}
/** Where the water leaves the tap, from the basin's place. */
export const SPOUT = [0.06, 0.625, 0];

/** A bar of soap. Its place is its middle. */
export const soap = () => solid([
  pill(0.05, 0.1, 0, 0, 0, '#ff8fb4', { rz: H, sz: 0.8 }),
  pill(0.03, 0.07, 0, 0, 0.024, '#ffc0d5', { rz: H, sz: 0.8 }),
]);

/** A small plain door in its frame. Its place is the floor under the middle of the frame. */
export function door() {
  const g = new THREE.Group();
  const W = 0.4, T = 1.46, F = 0.055;
  g.add(solid([
    slab(F, T + F, 0.1, -W - F / 2, (T + F) / 2, 0, '#ffffff'), slab(F, T + F, 0.1, W + F / 2, (T + F) / 2, 0, '#ffffff'),
    slab(W * 2, F, 0.1, 0, T + F / 2, 0, '#ffffff'),
  ]));
  const leaf = new THREE.Group();
  leaf.position.set(W, 0, 0);
  leaf.add(solid([
    slab(W * 2 - 0.01, T - 0.01, 0.045, -W, T / 2, 0, '#8c7be0'),
    slab(W * 1.3, T * 0.36, 0.055, -W, T * 0.72, 0, '#a497ec'), slab(W * 1.3, T * 0.36, 0.055, -W, T * 0.27, 0, '#a497ec'),
    ball(0.034, -W * 1.8, T * 0.48, 0.05, '#ffd23f'),
  ]));
  g.add(leaf);
  g.userData.leaf = leaf;
  // Inside, a clean white toilet: seen only while the door stands open.
  const inside = solid([
    lathe([[0, 0], [0.13, 0], [0.13, 0.05], [0.1, 0.14], [0.19, 0.29], [0.2, 0.33], [0, 0.33]], '#ffffff', {}, 28, [0.8, 1.02]),
    slab(0.4, 0.34, 0.14, 0, 0.5, -0.2, '#ffffff'), ball(0.03, 0, 0.68, -0.2, '#7cc7ee', { sy: 0.5 }),
    ring(0.17, 0.028, 0, 0.345, 0, '#e8f3fa', { rx: H }),
  ], false);
  inside.position.set(-0.1, 0, -0.62);
  g.add(inside);
  g.userData.inside = inside;
  return g;
}

/** A plate of food on a little stool: rotis, dal, rice. Its place is the floor under it. */
export function dinner() {
  const g = new THREE.Group();
  g.add(solid([
    tube(0.29, 0.27, 0.05, 0, 0.36, 0, '#f4a259', {}, 36),
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => pill(0.026, 0.28, a * 0.16, 0.17, b * 0.12, '#d9813a', { rz: a * 0.12, rx: -b * 0.1 })),
  ]));
  const plate = new THREE.Group();
  plate.add(solid([
    lathe([[0, 0], [0.2, 0], [0.27, 0.035], [0.265, 0.045], [0.2, 0.014], [0, 0.012]], '#f7fbff', {}, 44),
    ring(0.262, 0.009, 0, 0.042, 0, '#7cc7ee', { rx: H }),
    tube(0.1, 0.1, 0.012, -0.085, 0.024, 0.06, '#e9bd7d', {}, 24), tube(0.1, 0.1, 0.012, -0.075, 0.038, 0.05, '#f3cf94', {}, 24),
    ball(0.02, -0.11, 0.043, 0.07, '#b9773a', { sy: 0.2 }), ball(0.016, -0.05, 0.043, 0.02, '#b9773a', { sy: 0.2 }),
    lathe([[0, 0.012], [0.05, 0.012], [0.078, 0.07], [0.068, 0.07], [0, 0.055]], '#dbe4ec', {}, 24),
  ]));
  const dal = solid([tube(0.066, 0.066, 0.01, 0, 0.066, 0, '#ffb928', {}, 24)], false);
  const rice = solid([ball(0.075, 0.11, 0.02, 0.06, '#ffffff', { sy: 0.75 }), ball(0.02, 0.1, 0.075, 0.075, '#58b84a'), ball(0.016, 0.14, 0.065, 0.085, '#ff7a3c')]);
  plate.add(dal, rice);
  plate.position.set(0, 0.5, 0.02);
  plate.rotation.x = 0.8;
  plate.scale.setScalar(1.2);
  g.add(plate);
  return g;
}

/* -------------------------------------------------------------- the bath -- */

const RIM = '#ffd23f';
/** The tub, with a heap of foam to the brim. Its place is the floor under it; the foam is at 0.5. */
export function tub() {
  const g = new THREE.Group();
  g.add(solid([
    lathe([[0, 0.03], [0.42, 0.03], [0.5, 0.08], [0.585, 0.44], [0.62, 0.475], [0.6, 0.5], [0.56, 0.47], [0.5, 0.36], [0, 0.34]], '#4db6e8', { sz: 0.66 }, 56, [0.86, 1.05]),
    ring(0.605, 0.028, 0, 0.482, 0, '#ffffff', { rx: H, sy: 0.66 }),
    ...[-1, 1].flatMap((s) => [ball(0.06, s * 0.32, 0.035, 0.24, RIM), ball(0.06, s * 0.32, 0.035, -0.2, RIM)]),
  ]));
  const f = foam(0.52, 0.1, 0.33, 60, 0.085, 3);
  f.position.y = 0.46;
  g.add(f);
  g.userData.foam = f;
  return g;
}

/** A yellow duck. Its place is the water under it; it looks to +z and a little to the side. */
export const duck = () => solid([
  ball(0.085, 0, 0.055, 0, '#ffd21f', { sx: 0.9, sy: 0.75, sz: 1.15 }), ball(0.058, 0, 0.145, 0.045, '#ffd21f'),
  ball(0.03, 0, 0.135, 0.105, '#ff8a1f', { sy: 0.4, sx: 1.1 }), ball(0.03, 0, 0.09, -0.1, '#ffd21f', { sz: 1.3 }),
  ...[-1, 1].flatMap((s) => [ball(0.011, s * 0.026, 0.163, 0.092, '#22140e'), ball(0.04, s * 0.072, 0.065, -0.01, '#ffc21a', { sx: 0.45, sy: 0.7, sz: 1.2 })]),
]);

/** A mug to pour with. Its place is where a hand holds its handle; the mug is to -x of it. */
export const mug = () => solid([
  { ...lathe([[0, 0], [0.085, 0], [0.095, 0.17], [0.083, 0.17], [0.074, 0.02], [0, 0.02]], '#ff6f61', {}, 28), matrix: place(-0.15, -0.085, 0) },
  ring(0.055, 0.016, -0.045, 0, 0, '#ff6f61'),
]);

/** A big bath towel held up flat: 1.12 wide, 1.3 long, hung from its top edge, which is its place. */
export function curtain(color) {
  const geometry = new THREE.PlaneGeometry(1.12, 1.3, 24, 14);
  geometry.translate(0, -0.65, 0);
  const colour = new Float32Array(geometry.getAttribute('position').count * 3), c = new THREE.Color();
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) { const y = -p.getY(i); c.set((y > 1.0 && y < 1.12) || (y > 0.13 && y < 0.24) ? '#ffffff' : color); colour.set([c.r, c.g, c.b], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, toneMapped: false }));
  mesh.userData.castShadow = false;
  return mesh;
}

/** A folded towel, to stand in the row of things. Its place is the floor under it. */
export const folded = (color) => solid([0, 1, 2].map((i) => pill(0.04, 0.17, 0, 0.045 + i * 0.075, 0, i === 1 ? '#ffffff' : color, { rz: H, sz: 2 })));

/* -------------------------------------------------------- comb and mirror -- */

/** A comb. Its place is the middle of the ends of its teeth, which point to -y; the handle goes off to +x. */
export const comb = () => solid([
  pill(0.022, 0.32, 0.03, 0.115, 0, '#2fb39a', { rz: H }), pill(0.026, 0.13, 0.27, 0.112, 0, '#23937e', { rz: H }),
  ...Array.from({ length: 11 }, (_, i) => slab(0.013, 0.105, 0.02, -0.125 + i * 0.025, 0.055, 0, '#2fb39a')),
]);

/** A hand mirror. Its place is where a hand holds it; the glass is 0.36 above that. */
export function mirror() {
  const g = new THREE.Group();
  g.add(solid([
    pill(0.028, 0.16, 0, 0.04, 0, '#ff8f3c'), ring(0.225, 0.03, 0, 0.36, 0, '#ff8f3c'),
    { geometry: new THREE.CircleGeometry(0.225, 40), matrix: place(0, 0.36, -0.02), color: '#ff8f3c' },
    { geometry: new THREE.CircleGeometry(0.215, 40), matrix: place(0, 0.36, -0.006), color: '#dff4ff' },
  ]));
  return g;
}

/* -------------------------------------------------------------- the food -- */

/** A low round table with a cloth. Its place is the floor under it; its top is 0.34 up. */
export const table = () => solid([
  lathe([[0, 0.34], [0.55, 0.34], [0.575, 0.325], [0.58, 0.24], [0.56, 0.24], [0, 0.26]], '#ffe2a8', { sz: 0.5 }, 60),
  band(0.584, 0.025, 0, 0.255, 0, '#ff9d5c', { sz: 0.5 }, 60),
  ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => pill(0.032, 0.18, a * 0.36, 0.125, b * 0.13, '#d9813a')),
]);

export const plate = () => solid([
  lathe([[0, 0], [0.34, 0], [0.5, 0.04], [0.495, 0.052], [0.34, 0.014], [0, 0.012]], '#ffffff', { sz: 0.46 }, 60),
  ring(0.49, 0.01, 0, 0.047, 0, '#4db6e8', { rx: H, sy: 0.46 }),
]);

/** An apple. Its place is under it. `bites`: what the first bite and the second leave, on the side that looks at the child. */
export function apple() {
  const g = new THREE.Group();
  const outline = new THREE.SplineCurve([[0, 0.022], [0.035, 0.004], [0.075, 0.016], [0.11, 0.075], [0.118, 0.135], [0.1, 0.19], [0.06, 0.214], [0.025, 0.2], [0, 0.182]].map(([x, y]) => new THREE.Vector2(x, y)));
  g.add(solid([
    lathe(outline.getPoints(28).map((q) => [Math.max(0, q.x), q.y]), '#f02a28', {}, 36, [0.82, 1.08]),
    pill(0.009, 0.05, 0.006, 0.225, 0, '#6b4226', { rz: -0.2 }), ball(0.038, 0.055, 0.248, 0, '#4fae3d', { sx: 1.3, sy: 0.35, sz: 0.7, rz: 0.4 }),
  ]));
  // A bite lies flush on the skin: three round toothmarks one over another, turned `a` round the apple.
  const bite = (a) => solid([[0.158, 0.034], [0.122, 0.042], [0.085, 0.034]].map(([y, r], i) => {
    const b = a + (i === 1 ? -0.12 : 0.06);
    return ball(r, Math.sin(b) * 0.112, y, Math.cos(b) * 0.112, '#ffedb0', { ry: b, sz: 0.22 }, [0.96, 1.03]);
  }), false);
  g.userData.bites = [bite(1.0), bite(0.5)];
  g.add(...g.userData.bites);
  return g;
}

/** A banana, standing on its back like a smile. Its place is under it. */
export function banana() {
  const curve = new THREE.CatmullRomCurve3([[-0.15, 0.2, 0], [-0.12, 0.09, 0], [-0.03, 0.045, 0], [0.07, 0.065, 0], [0.145, 0.16, 0]].map((p) => new THREE.Vector3(...p)));
  const tubeOf = new THREE.TubeGeometry(curve, 30, 0.045, 12);
  // Thinner at both ends.
  const p = tubeOf.getAttribute('position'), rows = 31, across = 13, m = new THREE.Vector3();
  for (let i = 0; i < rows; i += 1) {
    const k = i / 30, s = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, 0.08 + k * 0.84))) ** 0.6;
    curve.getPointAt(k, m);
    for (let j = 0; j < across; j += 1) { const n = i * across + j; p.setXYZ(n, m.x + (p.getX(n) - m.x) * s, m.y + (p.getY(n) - m.y) * s, m.z + (p.getZ(n) - m.z) * s); }
  }
  tubeOf.computeVertexNormals();
  return solid([
    { geometry: tubeOf, matrix: place(0, 0, 0), color: '#ffd52b', shade: [0.86, 1.05] },
    pill(0.018, 0.03, -0.155, 0.225, 0, '#8a6a22', { rz: 0.2 }), ball(0.017, 0.153, 0.172, 0, '#6b4e1c'),
  ]);
}

/** A carrot standing on its tip. Its place is its tip; it is 0.27 long, with leaves above that. */
export const carrot = () => solid([
  lathe([[0, 0], [0.018, 0.012], [0.04, 0.1], [0.056, 0.2], [0.06, 0.25], [0.045, 0.275], [0, 0.28]], '#ff7d1f', {}, 22, [0.9, 1.05]),
  ...[0.09, 0.15, 0.21].map((y, i) => ring(0.036 + i * 0.01, 0.004, 0, y, 0.004, '#e0620f', { rx: H }, Math.PI)),
  ...[-0.5, -0.15, 0.25, 0.6].map((a, i) => pill(0.016, 0.1, Math.sin(a) * 0.07, 0.33, (i % 2 ? 1 : -1) * 0.012, i % 2 ? '#4fae3d' : '#6cc653', { rz: -a })),
]);

/** Green peas in their open pod. Its place is under it. */
export const peas = () => solid([
  { geometry: new THREE.SphereGeometry(0.15, 26, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), matrix: place(0, 0.09, 0, { sy: 0.58, sz: 0.42 }), color: '#4fae3d', shade: [0.85, 1.05] },
  ...[-2, -1, 0, 1, 2].map((i) => ball(0.036 - 0.004 * Math.abs(i), i * 0.055, 0.105, 0.006, '#8bdc5c')),
  pill(0.012, 0.04, -0.17, 0.11, 0, '#3f8f30', { rz: 1.0 }),
]);

/** A big glass. Its place is under it; it is 0.36 tall. `milk` in it is scaled up its length. */
export function glass() {
  const g = new THREE.Group();
  const TALL = 0.36;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, TALL, 36, 1, true), new THREE.MeshStandardMaterial({ color: '#d6efff', transparent: true, opacity: 0.38, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  wall.position.y = TALL / 2;
  wall.renderOrder = 4;
  wall.userData.castShadow = false;
  const rims = solid([ring(0.115, 0.008, 0, TALL, 0, '#ffffff', { rx: H }), tube(0.096, 0.096, 0.022, 0, 0.011, 0, '#9fd6f5', {}, 36), band(0.1165, 0.02, 0, TALL * 0.9, 0, '#4db6e8')]);
  const milk = solid([tube(0.104, 0.088, 1, 0, 0.5, 0, '#ffffff', {}, 36, [0.95, 1.03])]);
  milk.position.y = 0.022;
  g.add(milk, rims, wall);
  g.userData.fill = (k) => { milk.visible = k > 0.015; milk.scale.y = Math.max(0.01, 0.3 * k); };
  return g;
}

/** A yellow laddoo. Its place is its middle. */
export const laddoo = () => solid([
  { ...ball(0.07, 0, 0, 0, '#ffb01f', {}, [0.85, 1.08], 18, 14), lumpy: 0.09 }, ball(0.014, 0.01, 0.068, 0.01, '#8bdc5c'), ball(0.012, -0.03, 0.055, 0.025, '#fff3cf'),
]);

/* -------------------------------------------------------------- the sky -- */

const INK = '#7a4312';
const skyFace = (r, z, eyes) => [
  ...[-1, 1].map((s) => (eyes === 'shut'
    ? ring(r * 0.13, r * 0.028, s * r * 0.33, r * 0.12, z, INK, { rz: Math.PI }, Math.PI)
    : ball(r * 0.085, s * r * 0.33, r * 0.12, z, INK, { sy: 1.25, sz: 0.4 }))),
  ring(r * 0.27, r * 0.035, 0, -r * 0.1, z, INK, { rz: Math.PI }, Math.PI),
  ...[-1, 1].map((s) => ball(r * 0.13, s * r * 0.6, -r * 0.16, z - r * 0.02, '#ff9a5a', { sy: 0.7, sz: 0.2 })),
];

/** A smiling sun with its rays (they turn). Its place is its middle. */
export function sun(r) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide });
  const mesh = (parts) => { const o = new THREE.Mesh(mergeParts(parts.map((p) => ({ ...p, shade: [0.98, 1.02] }))), m); o.userData.castShadow = false; return o; };
  const rays = mesh(Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return { geometry: new THREE.ConeGeometry(r * 0.17, r * 0.4, 4), matrix: place(Math.sin(a) * r * 1.3, Math.cos(a) * r * 1.3, 0, { rz: -a, sz: 0.3 }), color: '#ffa928' };
  }));
  g.add(rays, mesh([ball(r, 0, 0, 0, '#ffd23a', { sz: 0.25 }, [1, 1], 36, 20), ...skyFace(r, r * 0.27, 'open')]));
  g.userData.rays = rays;
  return g;
}

/** A sleepy crescent moon. Its place is its middle. */
export function moon(r) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, r, Math.PI * 0.32, Math.PI * 1.68, false);
  const tip = [Math.cos(Math.PI * 1.68) * r, Math.sin(Math.PI * 1.68) * r];
  const cx = r * 0.52, R2 = Math.hypot(tip[0] - cx, tip[1]);
  const a = Math.atan2(tip[1], tip[0] - cx);
  shape.absarc(cx, 0, R2, a, -a - Math.PI * 2, true);
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide });
  const o = new THREE.Mesh(mergeParts([
    { geometry: new THREE.ShapeGeometry(shape, 40), matrix: place(0, 0, 0), color: '#fff1b8' },
    ring(r * 0.09, r * 0.022, -r * 0.62, r * 0.12, 0.01, INK, { rz: Math.PI }, Math.PI),
    ring(r * 0.11, r * 0.022, -r * 0.55, -r * 0.18, 0.01, INK, { rz: Math.PI }, Math.PI),
    ball(r * 0.07, -r * 0.78, -r * 0.1, 0.006, '#ffb98a', { sz: 0.1 }),
  ]), m);
  o.userData.castShadow = false;
  return o;
}

/** A plump five-pointed star. Its place is its middle. */
export function star(r) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) { const a = (i * Math.PI) / 5, k = i % 2 ? r * 0.5 : r; shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * k, Math.cos(a) * k); }
  shape.closePath();
  return bright(new THREE.ShapeGeometry(shape), '#fff1b8');
}

/** An open hand. Its place is the wrist, the fingers go up, the palm looks at +z; `s` is the side its owner has it on. */
export const palm = (s, skin) => solid([
  ball(0.07, 0, 0.035, 0, skin, { sy: 1.08, sz: 0.55 }, [0.97, 1.03]),
  ...[-1.5, -0.5, 0.5, 1.5].map((n) => pill(0.0195, 0.065 - 0.012 * Math.abs(n), n * 0.036, 0.122 - 0.007 * Math.abs(n), 0, skin, { rz: -n * 0.1 }, [0.97, 1.03])),
  pill(0.021, 0.05, -s * 0.078, 0.05, 0.004, skin, { rz: s * 0.75 }, [0.97, 1.03]),
]);
/** Two hands folded, palm to palm, the fingers up. Its place is between the wrists. */
export const joined = (skin) => solid([-1, 1].flatMap((s) => [
  ball(0.055, s * 0.02, 0.02, 0, skin, { sx: 0.45, sy: 1.2 }, [0.95, 1.03]),
  pill(0.022, 0.09, s * 0.017, 0.105, 0.016, skin, { rz: s * 0.06 }, [0.95, 1.03]), pill(0.022, 0.08, s * 0.017, 0.1, -0.018, skin, { rz: s * 0.06 }, [0.93, 1.0]),
]));
