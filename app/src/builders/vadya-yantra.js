/**
 * The nine instruments of the musical instruments lesson, all built by one
 * hand in one soft toy style: tabla, sitar, harmonium, bansuri, guitar,
 * drum, trumpet, violin and piano.
 *
 * Each is a group in metres with the parts that must MOVE as pieces of their
 * own: a skin that dips, strings that shake, keys that go down, a bellows
 * that opens, valves that are pressed, a bow. The play (vadyanatak.js) holds
 * them where they are played and moves the parts.
 *
 * A stringed instrument stands with its neck up (+y) and its face to +z,
 * and its place is where its strings are plucked. A thing that stands on the
 * ground has its place under it. Registers nothing.
 */

import { mergeParts, place, rod } from './terrain.js';
import { ball, made, slab, toyPaint, tube } from './vadya-baal.js';

const TAU = Math.PI * 2;
const lathe = (points, color, turn = [0, 0, 0, {}], shade = [0.82, 1.05], sides = 30) => ({
  geometry: new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides), matrix: place(...turn), color, shade,
});
const hoop = (r, thick, x, y, z, color, turn = {}, sides = 30) => ({ geometry: new THREE.TorusGeometry(r, thick, 8, sides), matrix: place(x, y, z, { rx: Math.PI / 2, ...turn }), color });
/** A body cut from a board: half its width at each height, both sides alike, `deep` thick with a round edge. */
function cutOut(half, deep, z, color, soft = 0.02, shade = [0.9, 1.05]) {
  const pts = [...half.map(([y, w]) => new THREE.Vector2(w, y)), ...half.slice(1, -1).reverse().map(([y, w]) => new THREE.Vector2(-w, y))];
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'catmullrom', 0.5);
  const shape = new THREE.Shape(curve.getPoints(72).map((p) => new THREE.Vector2(p.x, p.y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: deep - soft * 2, bevelEnabled: true, bevelThickness: soft, bevelSize: soft, bevelSegments: 3, steps: 1 });
  return { geometry, matrix: place(0, 0, z - deep + soft), color, shade };
}
const disc = (r, x, y, z, color, turn = {}) => ({ geometry: new THREE.CircleGeometry(r, 28), matrix: place(x, y, z, turn), color });

/** Something that lights up on its own: its own paint, so it can glow. */
function lit(geometry, color) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, emissive: '#000000' }));
  mesh.userData.plain = new THREE.Color(color);
  return mesh;
}
const GLOW = new THREE.Color();
/** Light a string or a key: 0 its own colour, 1 all `color`. */
export function light(mesh, much, color = '#ff2f5e') {
  const k = Math.max(0, Math.min(1, much));
  GLOW.set(color);
  mesh.material.color.copy(mesh.userData.plain).lerp(GLOW, k);
  mesh.material.emissive.copy(GLOW).multiplyScalar(0.38 * k);
  if (mesh.children[0]) { mesh.children[0].visible = k > 0.3; mesh.children[0].material.color.set(color); }
}
function stringsOf(xs, from, to, z, thick, color) {
  return xs.map(([foot, head]) => {
    const { geometry, matrix } = rod([foot, from, z], [head, to, z], thick, color, 6);
    geometry.applyMatrix4(matrix);
    const string = lit(geometry, color);
    string.userData.castShadow = false;
    string.userData.at = foot;
    // The light that runs along it: a thicker string of light, seen only while it sounds.
    const beam = rod([foot, from, z + 0.006], [head, to, z + 0.006], thick * 1.75, '#ffffff', 6);
    beam.geometry.applyMatrix4(beam.matrix);
    const glow = new THREE.Mesh(beam.geometry, new THREE.MeshBasicMaterial({ color: '#ff2f5e', toneMapped: false }));
    glow.userData.castShadow = false; glow.visible = false;
    string.add(glow);
    return string;
  });
}
const add = (group, ...things) => { group.add(...things); return group; };

/* --------------------------------------------------------------- tabla -- */

/**
 * One drum of the pair. The skin is its own mesh, a bowl 1 m deep scaled
 * almost flat; scaled up it dips.
 */
function skinMesh(r, spot) {
  const points = [];
  for (let i = 0; i <= 12; i += 1) points.push([(i / 12) * r, (i / 12) ** 2 - 1]);
  const skin = new THREE.Group();
  const paint = (from, to, color) => lathe(points.filter(([q]) => q >= from - 1e-6 && q <= to + 1e-6), color, [0, 0, 0, {}], [1, 1], 36);
  // Pale skin, a second ring of it round the edge, and the black spot in the middle.
  skin.add(made([paint(0, r * 0.5, '#241d20'), paint(r * 0.5, r * 0.84, '#fff0d2'), paint(r * 0.83, r, '#efd3a2')], { casts: false }));
  skin.scale.y = 0.012;
  return skin;
}
function oneDrum({ profile, color, top, skin, straps, blocks, cushion, cushionTwo }) {
  const g = new THREE.Group(), [r, h] = top;
  const parts = [lathe(profile, color)];
  // The plaited ring round the skin, and the leather straps down the side.
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * TAU;
    parts.push(ball(r * 0.115, Math.cos(a) * r * 1.0, h - r * 0.03, Math.sin(a) * r * 1.0, i % 2 ? '#e2bb7f' : '#c98f4e', { sy: 1.1 }, [0.9, 1.05], 8, 6));
  }
  const side = profile;
  for (let i = 0; i < straps; i += 1) {
    const a = ((i + 0.5) / straps) * TAU;
    for (let k = 0; k < side.length - 1; k += 1) {
      const [r1, y1] = side[k], [r2, y2] = side[k + 1];
      parts.push(rod([Math.cos(a) * (r1 + 0.004), y1, Math.sin(a) * (r1 + 0.004)], [Math.cos(a) * (r2 + 0.004), y2, Math.sin(a) * (r2 + 0.004)], 0.011, '#f6dfb4', 6));
    }
    if (blocks) {
      const mid = side[Math.floor(side.length * 0.5)];
      if (i % 2 === 0) parts.push(tube(0.03, 0.03, 0.09, Math.cos(a) * (mid[0] + 0.03), mid[1], Math.sin(a) * (mid[0] + 0.03), '#d9a463', {}, 10));
    }
  }
  // The ring cushion it sits on, in bands of two colours.
  for (let i = 0; i < 14; i += 1) {
    parts.push({ geometry: new THREE.TorusGeometry(r * 0.94, 0.082, 10, 5, TAU / 14), matrix: place(0, 0.08, 0, { rx: Math.PI / 2, rz: (i / 14) * TAU }).multiply(new THREE.Matrix4()), color: i % 2 ? cushion : cushionTwo });
  }
  g.add(made(parts));
  const s = skinMesh(r * 0.96, skin);
  s.position.y = h + 0.012;
  g.add(s);
  return { group: g, skin: s, high: h + 0.012, r };
}
function tabla() {
  const group = new THREE.Group();
  // The right-hand drum: narrow, of dark wood. The left-hand one: wide, round, of bright metal.
  const wood = oneDrum({
    profile: [[0.2, 0.08], [0.29, 0.1], [0.305, 0.22], [0.295, 0.38], [0.27, 0.54], [0.245, 0.68], [0.24, 0.7]],
    color: '#7a3b20', top: [0.24, 0.7], straps: 14, blocks: true, cushion: '#d93f4c', cushionTwo: '#ffc845',
  });
  const metal = oneDrum({
    profile: [[0.12, 0.08], [0.24, 0.12], [0.34, 0.24], [0.375, 0.37], [0.365, 0.5], [0.33, 0.6], [0.32, 0.62]],
    color: '#c3ccd6', top: [0.32, 0.62], straps: 16, blocks: false, cushion: '#2f74c9', cushionTwo: '#ffc845',
  });
  wood.group.position.set(-0.35, 0, 0);
  metal.group.position.set(0.36, 0, 0);
  add(group, wood.group, metal.group);
  return { group, drums: [wood, metal] };
}

/* --------------------------------------------------------------- sitar -- */

function sitar() {
  const group = new THREE.Group();
  const wood = '#a3491d', dark = '#6f2c12', pale = '#d67a26', gold = '#f0ad2a';
  const neckW = 0.062, top = 1.5;
  const parts = [
    // The gourd: round behind, drawn in towards the neck.
    lathe([[0.001, -0.33], [0.12, -0.32], [0.24, -0.24], [0.3, -0.09], [0.3, 0.02], [0.25, 0.14], [0.16, 0.25], [0.09, 0.33], [0.075, 0.4]], wood, [0, 0, -0.2, { sz: 0.6 }], [0.82, 1.05], 40),
    cutOut([[-0.325, 0], [-0.27, 0.17], [-0.12, 0.278], [0.03, 0.272], [0.16, 0.19], [0.28, 0.1], [0.4, 0.074], [0.44, 0]], 0.05, 0.0, pale, 0.012, [1, 1]),
    // The long neck, a pale edge down each side.
    slab(neckW * 2, top - 0.3, 0.075, 0, (top + 0.34) / 2, -0.035, wood),
    ...[-1, 1].map((s) => slab(0.013, top - 0.32, 0.016, s * (neckW - 0.005), (top + 0.34) / 2, 0.006, '#fff0cf')),
    // The second, small gourd behind the top of the neck.
    ball(0.15, 0, 1.2, -0.2, wood, { sy: 0.95 }, [0.8, 1.05], 20, 14),
    // The head, drawn to a rounded end.
    ball(0.075, 0, top + 0.03, -0.035, dark, { sy: 1.4, sz: 0.6 }),
    // The bridge the strings go over, and the tail they are tied to.
    slab(0.2, 0.05, 0.034, 0, -0.1, 0.02, '#fff6e2'),
    slab(0.09, 0.03, 0.03, 0, -0.27, 0.014, '#fff6e2'),
  ];
  // A garland of leaves on the gourd's face.
  for (let i = 0; i < 9; i += 1) {
    const a = Math.PI * (1.02 + 0.96 * (i / 8));
    parts.push(ball(0.03, Math.cos(a) * 0.215, -0.045 + Math.sin(a) * 0.2, 0.003, '#a3261c', { rz: a + Math.PI / 2, sx: 0.5, sy: 1.25, sz: 0.25 }, [1, 1], 10, 8));
  }
  // Curved brass frets.
  for (let i = 0; i < 15; i += 1) parts.push({ geometry: new THREE.TorusGeometry(neckW * 1.12, 0.0085, 6, 10, Math.PI), matrix: place(0, 0.44 + i * 0.063 + i * i * 0.0004, -0.02, { rx: Math.PI / 2, sz: 1 }), color: gold });
  // Many pegs: small ones down one side, big ones at the head.
  for (let i = 0; i < 9; i += 1) { parts.push(tube(0.011, 0.011, 0.07, neckW + 0.03, 0.5 + i * 0.088, -0.035, dark, { rz: Math.PI / 2 }, 8), ball(0.021, neckW + 0.073, 0.5 + i * 0.088, -0.035, '#fff0cf', {}, [0.95, 1.04], 8, 6)); }
  for (let i = 0; i < 3; i += 1) for (const s of [-1, 1]) {
    const y = 1.34 + i * 0.085;
    parts.push(tube(0.013, 0.013, 0.1, s * (neckW + 0.045), y, -0.035, dark, { rz: Math.PI / 2 }, 8), ball(0.036, s * (neckW + 0.11), y, -0.035, gold, { sx: 0.75 }, [0.9, 1.05], 10, 8));
  }
  const strings = stringsOf([-3, -2, -1, 0, 1, 2, 3].map((k) => [k * 0.026, k * 0.0135]), -0.27, top - 0.01, 0.052, 0.0062, '#fff7da');
  add(group, made(parts), ...strings);
  return { group, strings, face: 0.052 };
}

/* ----------------------------------------------------------- harmonium -- */

const isBlack = (i) => [0, 1, 3, 4, 5].includes(((i % 7) + 7) % 7);

/** A row of piano keys, `count` white ones, the low end on the left. Each key turns about its far edge. */
function keysOf(count, w, long, tall = 0.05) {
  const group = new THREE.Group(), whites = [], blacks = [];
  const key = (x, width, deep, high, y, color) => {
    const geometry = new THREE.BoxGeometry(width, high, deep);
    geometry.translate(0, y, deep / 2);
    const mesh = lit(geometry, color);
    mesh.position.set(x, 0, -long / 2);
    mesh.userData.castShadow = false;
    group.add(mesh);
    return mesh;
  };
  for (let i = 0; i < count; i += 1) {
    const x = (i - (count - 1) / 2) * w;
    whites.push(key(x, w * 0.93, long, tall, 0, '#fffdf6'));
    if (i < count - 1 && isBlack(i)) blacks.push(key(x + w / 2, w * 0.56, long * 0.6, tall, tall * 0.75, '#1f1b22'));
  }
  // Under the keys: dark, so the lines between them are seen.
  group.add(made([slab(count * w + 0.01, 0.02, long, 0, -tall * 0.55, 0, '#4a2a22')]));
  return { group, whites, blacks, w, long, tall };
}
/** Press a key: 0 up, 1 down. */
export function press(key, much) { key.rotation.x = 0.1 * much; }

function harmonium() {
  const group = new THREE.Group(), body = new THREE.Group();
  const wood = '#b5602a', dark = '#8a421b', gold = '#f3c04b';
  const W = 1.3, H = 0.42, D = 0.66;
  body.add(made([
    slab(W, H, D, 0, H / 2, 0, wood),
    slab(W + 0.05, 0.05, D + 0.05, 0, 0.025, 0, dark),
    // Its front: a sunk panel, and the row of round stops.
    slab(W - 0.14, H - 0.13, 0.012, 0, H / 2 + 0.015, D / 2 + 0.004, '#d58a48'),
    ...[-2, -1, 0, 1, 2].flatMap((k) => [tube(0.02, 0.02, 0.05, k * 0.21, H / 2 + 0.015, D / 2 + 0.03, dark, { rx: Math.PI / 2 }, 10), ball(0.042, k * 0.21, H / 2 + 0.015, D / 2 + 0.065, '#fff6e2', { sz: 0.7 }, [0.92, 1.04], 14, 10)]),
    // The ends of the keyboard, and the board behind the keys with its little round windows.
    ...[-1, 1].map((s) => slab(0.09, 0.075, 0.42, s * (W / 2 - 0.045), H + 0.036, 0.12, dark)),
    slab(W, 0.12, 0.17, 0, H + 0.06, -0.175, dark),
    ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => disc(0.032, k * 0.125, H + 0.122, -0.175, gold, { rx: -Math.PI / 2 })),
    ...[-1, 1].flatMap((s) => [-1, 1].map((q) => ball(0.034, s * (W / 2 - 0.01), H - 0.02, q * (D / 2 - 0.01), gold, {}, [0.9, 1.05], 10, 8))),
  ]));
  const keys = keysOf(11, 0.1, 0.38, 0.055);
  keys.group.position.set(0, H + 0.045, 0.12);
  body.add(keys.group);
  // The bellows: a back board hinged at its foot, with a fan of folds between it and the box.
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.05, -D / 2 - 0.01);
  const HIGH = 0.55, folds = [];
  for (let i = 0; i < 7; i += 1) {
    const fold = made([slab(W * (i % 2 ? 0.93 : 0.99), HIGH - 0.03, 0.022, 0, (HIGH - 0.03) / 2, 0, i % 2 ? '#fff0cf' : '#d6353f')]);
    folds.push(fold); hinge.add(fold);
  }
  const back = made([slab(W, HIGH, 0.045, 0, HIGH / 2, -0.024, wood), slab(W + 0.02, 0.05, 0.06, 0, HIGH, -0.024, dark), slab(0.32, 0.05, 0.07, 0.38, HIGH + 0.03, -0.024, gold)]);
  hinge.add(back);
  body.add(hinge);
  group.add(body);
  const pump = (much) => {
    const a = -(0.1 + 0.42 * much);
    back.rotation.x = a;
    folds.forEach((fold, i) => { fold.rotation.x = a * ((i + 0.5) / folds.length); });
  };
  pump(0.2);
  return { group, body, keys, back, grip: new THREE.Vector3(0.38, HIGH + 0.05, -0.024), pump };
}

/* --------------------------------------------------------------- flute -- */

/** The bansuri: along x, the blowing hole at the origin, the far end at -x. */
export const FLUTE = { near: 0.2, far: -1.78, r: 0.05, holes: [-0.3, -0.38, -0.46, -0.6, -0.68, -0.76] };
function flute() {
  const group = new THREE.Group();
  const { near, far, r, holes } = FLUTE, cane = '#dd9a30', along = { rz: Math.PI / 2 };
  const parts = [
    { geometry: new THREE.CylinderGeometry(r, r, near - far, 22, 1, true), matrix: place((near + far) / 2, 0, 0, along), color: cane },
    disc(r, near, 0, 0, '#c98c35', { ry: Math.PI / 2 }), disc(r * 0.98, far, 0, 0, '#7a4a18', { ry: -Math.PI / 2 }),
    { geometry: new THREE.TorusGeometry(r * 0.96, 0.009, 8, 20), matrix: place(far, 0, 0, { ry: Math.PI / 2 }), color: '#f7d58c' },
  ];
  // The joints of the bamboo, and bands of red thread.
  for (const x of [-0.17, -1.06, -1.46]) parts.push({ geometry: new THREE.TorusGeometry(r, 0.0085, 8, 20), matrix: place(x, 0, 0, { ry: Math.PI / 2 }), color: '#b97a2a' });
  for (const x of [0.13, -0.22, -0.94, -1.68]) for (const d of [-0.016, 0, 0.016]) parts.push({ geometry: new THREE.TorusGeometry(r, 0.0095, 8, 20), matrix: place(x + d, 0, 0, { ry: Math.PI / 2 }), color: '#d6353f' });
  // The holes face the class and a little up.
  for (const x of [0, ...holes]) {
    const a = x === 0 ? 1.0 : 0.42;
    parts.push({ geometry: new THREE.CircleGeometry(x === 0 ? 0.026 : 0.021, 18), matrix: place(x, Math.sin(a) * (r + 0.003), Math.cos(a) * (r + 0.003), { rx: -a, sx: 1.15 }), color: '#4a2508' });
  }
  group.add(made(parts));
  return { group };
}

/* -------------------------------------------------------------- guitar -- */

function guitar() {
  const group = new THREE.Group();
  const top = 1.24;
  const outline = [[-0.33, 0], [-0.3, 0.17], [-0.18, 0.285], [-0.03, 0.275], [0.1, 0.19], [0.19, 0.178], [0.29, 0.215], [0.38, 0.19], [0.43, 0.09], [0.44, 0]];
  const parts = [
    cutOut(outline.map(([y, w]) => [y * 1.03, w * 1.05]), 0.15, -0.015, '#9a4a1f', 0.022),
    cutOut(outline, 0.03, 0.01, '#e58a24', 0.008, [1, 1]),
    // The round hole with its ring, the bridge, the pick guard.
    { geometry: new THREE.RingGeometry(0.088, 0.112, 30), matrix: place(0, 0.12, 0.013), color: '#a8391f' },
    disc(0.09, 0, 0.12, 0.014, '#40200f'),
    slab(0.24, 0.045, 0.026, 0, -0.17, 0.022, '#5a2a14'),
    slab(0.17, 0.012, 0.014, 0, -0.165, 0.038, '#fff6e2'),
    // The neck, its board and frets, the head.
    slab(0.115, top - 0.36, 0.06, 0, (top + 0.4) / 2, -0.012, '#9a4a1f'),
    slab(0.118, top - 0.24, 0.018, 0, (top + 0.24) / 2 , 0.024, '#5a2a14'),
    slab(0.12, 0.018, 0.026, 0, top, 0.028, '#fff6e2'),
    cutOut([[top - 0.01, 0], [top + 0.02, 0.066], [top + 0.13, 0.082], [top + 0.27, 0.088], [top + 0.31, 0.05], [top + 0.3, 0]], 0.05, 0.02, '#c26a2c', 0.01),
  ];
  for (let i = 0; i < 9; i += 1) parts.push(slab(0.116, 0.008, 0.01, 0, top - 0.09 - i * 0.075, 0.035, '#f3dca0'));
  for (const i of [2, 4, 6]) parts.push(disc(0.013, 0, top - 0.128 - i * 0.075, 0.0345, '#fff6e2'));
  for (let i = 0; i < 3; i += 1) for (const s of [-1, 1]) parts.push(tube(0.011, 0.011, 0.06, s * 0.105, top + 0.07 + i * 0.08, 0, '#f3c04b', { rz: Math.PI / 2 }, 8), ball(0.028, s * 0.142, top + 0.07 + i * 0.08, 0, '#fff6e2', { sx: 0.8 }, [0.92, 1.04], 10, 8));
  const strings = stringsOf([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k) => [k * 0.0235, k * 0.0165]), -0.165, top, 0.05, 0.0058, '#fffbe8');
  add(group, made(parts), ...strings);
  return { group, strings, face: 0.05 };
}

/* ---------------------------------------------------------------- drum -- */

function bigDrum() {
  const group = new THREE.Group(), R = 0.56, H = 0.66;
  const parts = [
    lathe([[R * 0.99, 0.04], [R * 1.035, H * 0.5], [R * 0.99, H]], '#d8333d', [0, 0, 0, {}], [0.84, 1.05], 40),
    hoop(R * 1.03, 0.045, 0, 0.05, 0, '#ffc23a', {}, 40), hoop(R * 1.03, 0.045, 0, H - 0.01, 0, '#ffc23a', {}, 40),
  ];
  // White cord laced in points between the two hoops, a bead at each.
  const n = 12;
  for (let i = 0; i < n; i += 1) {
    const p = (k, y) => [Math.cos((k / n) * TAU) * R * 1.065, y, Math.sin((k / n) * TAU) * R * 1.065];
    parts.push(rod(p(i, H - 0.06), p(i + 0.5, 0.11), 0.0135, '#fff6e2', 6), rod(p(i + 0.5, 0.11), p(i + 1, H - 0.06), 0.0135, '#fff6e2', 6));
    const [x, , z] = p(i, 0);
    parts.push(ball(0.03, x, H - 0.05, z, '#ffc23a', {}, [0.92, 1.05], 8, 6));
  }
  group.add(made(parts));
  const skin = new THREE.Group(), pts = [];
  for (let i = 0; i <= 10; i += 1) pts.push([(i / 10) * R * 1.02, (i / 10) ** 2 - 1]);
  skin.add(made([lathe(pts, '#fff4de', [0, 0, 0, {}], [1, 1], 40)], { casts: false }));
  skin.position.y = H + 0.03;
  skin.scale.y = 0.012;
  group.add(skin);
  return { group, skin, high: H + 0.03, r: R };
}
/** A drumstick: its round head at the origin, its handle at -y. */
export const STICK = 0.52;
function drumstick() {
  const g = new THREE.Group();
  g.add(made([ball(0.044, 0, 0, 0, '#fff0cf', { sy: 1.2 }, [0.92, 1.05], 12, 10), tube(0.016, 0.021, STICK, 0, -STICK / 2 - 0.02, 0, '#c9752e', {}, 10)]));
  return g;
}

/* ------------------------------------------------------------- trumpet -- */

/** Along +x: the mouthpiece at the origin, the bell at the far end. */
export const TRUMPET = { long: 1.5, valves: [0.38, 0.49, 0.6], top: 0.17 };
function trumpet() {
  const group = new THREE.Group(), gold = '#f7a600', deep = '#cf7f00', { long, valves } = TRUMPET;
  const along = { rz: -Math.PI / 2 };
  const pipe = (pts, r) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5), 56, r, 10), matrix: place(0, 0, 0), color: gold });
  const parts = [
    // The mouthpiece, and the straight pipe from it.
    lathe([[0.046, 0], [0.043, 0.03], [0.02, 0.08], [0.019, 0.12]], '#fff0c0', [0, 0, 0, along], [0.9, 1.05], 18),
    // The long loop: out over the top, round, back underneath, round again to the bell.
    pipe([[0.1, 0, 0], [0.3, 0, 0], [0.55, 0, 0], [0.84, 0, 0], [0.94, -0.035, 0.0], [0.97, -0.12, 0.0], [0.94, -0.205, 0.0], [0.84, -0.24, 0.0], [0.55, -0.24, 0.0], [0.28, -0.24, 0.0], [0.18, -0.205, -0.02], [0.15, -0.12, -0.04], [0.18, -0.05, -0.06], [0.32, -0.02, -0.075]], 0.026),
    lathe([[0.027, 0.3], [0.03, 0.8], [0.04, 1.02], [0.062, 1.18], [0.105, 1.31], [0.18, 1.42], [0.268, long]], gold, [0, -0.02, -0.075, along], [0.86, 1.06], 34),
    { geometry: new THREE.TorusGeometry(0.268, 0.016, 8, 34), matrix: place(long, -0.02, -0.075, { ry: Math.PI / 2 }), color: '#ffe08a' },
    // The inside of the bell, in shade.
    lathe([[0.02, 1.2], [0.055, 1.3], [0.12, 1.4], [0.25, long - 0.006]], deep, [0, -0.02, -0.075, along], [0.8, 1], 30),
  ];
  for (const x of valves) parts.push(tube(0.044, 0.044, 0.36, x, -0.13, 0.012, deep, {}, 16), tube(0.049, 0.049, 0.03, x, 0.05, 0.012, '#ffe08a', {}, 16), tube(0.049, 0.049, 0.03, x, -0.31, 0.012, '#ffe08a', {}, 16));
  group.add(made(parts));
  const buttons = valves.map((x) => {
    const b = made([tube(0.012, 0.012, 0.1, 0, -0.05, 0, '#fff0c0', {}, 8), tube(0.04, 0.04, 0.024, 0, 0, 0, '#d6353f', {}, 16)]);
    b.position.set(x, TRUMPET.top, 0.012);
    group.add(b);
    return b;
  });
  return { group, buttons };
}

/* -------------------------------------------------------------- violin -- */

function violin() {
  const group = new THREE.Group(), top = 0.8;
  const outline = [[-0.32, 0], [-0.3, 0.12], [-0.2, 0.19], [-0.1, 0.175], [-0.055, 0.135], [0.02, 0.112], [0.085, 0.13], [0.13, 0.155], [0.21, 0.152], [0.275, 0.09], [0.29, 0]];
  const parts = [
    cutOut(outline.map(([y, w]) => [y * 1.02, w * 1.05]), 0.1, -0.01, '#8c3515', 0.018),
    cutOut(outline, 0.03, 0.012, '#c85a18', 0.01, [1, 1]),
    // Two curled sound holes, the bridge, the tail piece, the rest for the chin.
    ...[-1, 1].flatMap((s) => [rod([s * 0.088, -0.09, 0.016], [s * 0.07, 0.05, 0.016], 0.0085, '#3a180a', 6), ball(0.015, s * 0.1, -0.085, 0.014, '#3a180a', { sz: 0.4 }, [1, 1], 8, 6), ball(0.015, s * 0.058, 0.048, 0.014, '#3a180a', { sz: 0.4 }, [1, 1], 8, 6)]),
    slab(0.1, 0.018, 0.05, 0, -0.02, 0.03, '#ffe6b0'),
    cutOut([[-0.29, 0], [-0.28, 0.02], [-0.12, 0.042], [-0.11, 0]], 0.02, 0.05, '#2b1712', 0.005),
    ball(0.07, -0.1, -0.24, 0.03, '#2b1712', { sx: 1.1, sy: 0.8, sz: 0.35 }),
    // The dark board under the strings, the neck, the curled head with its pegs.
    slab(0.062, top - 0.13, 0.022, 0, (top + 0.13) / 2, 0.042, '#2b1712'),
    slab(0.06, top - 0.28, 0.05, 0, (top + 0.28) / 2, 0.008, '#a84a1c'),
    slab(0.062, 0.14, 0.055, 0, top + 0.07, 0.01, '#a84a1c'),
    { geometry: new THREE.TorusGeometry(0.036, 0.022, 8, 18), matrix: place(0, top + 0.17, -0.004, { ry: Math.PI / 2 }), color: '#a84a1c' },
    ball(0.03, 0, top + 0.17, -0.004, '#cf6a26', { sx: 1.4 }),
  ];
  for (let i = 0; i < 2; i += 1) for (const s of [-1, 1]) parts.push(tube(0.009, 0.009, 0.06, s * 0.05, top + 0.035 + i * 0.065, 0.012, '#2b1712', { rz: Math.PI / 2 }, 8), ball(0.021, s * 0.088, top + 0.035 + i * 0.065, 0.012, '#2b1712', { sx: 0.7 }, [0.92, 1.1], 8, 6));
  const strings = stringsOf([-1.5, -0.5, 0.5, 1.5].map((k) => [k * 0.0205, k * 0.0125]), -0.12, top, 0.062, 0.0042, '#fffbe8');
  add(group, made(parts), ...strings);
  return { group, strings, face: 0.064 };
}
/** The bow: along y, its middle at the origin, the hand's end at -y, the hair on the -z side. */
export const BOW = 0.52;
function bow() {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([[0, -BOW, 0.034], [0, -BOW * 0.4, 0.028], [0, BOW * 0.4, 0.028], [0, BOW * 0.96, 0.042], [0, BOW, 0.012]].map((p) => new THREE.Vector3(...p)));
  g.add(made([
    { geometry: new THREE.TubeGeometry(curve, 24, 0.012, 8), matrix: place(0, 0, 0), color: '#8c3515' },
    slab(0.03, BOW * 1.9, 0.006, 0, 0, 0, '#fffdf4'),
    slab(0.03, 0.085, 0.045, 0, -BOW * 0.9, 0.014, '#2b1712'),
    ball(0.018, 0, -BOW - 0.01, 0.034, '#f3c04b'),
  ]));
  return g;
}

/* --------------------------------------------------------------- piano -- */

export const PIANO = { wide: 1.86, high: 1.2, shelf: 0.6, z: 0.27 };
function piano() {
  const group = new THREE.Group(), { wide: W, high: H, shelf, z } = PIANO;
  const wood = '#7b2f2a', dark = '#5b1f1d', pale = '#94403a', gold = '#f3c04b';
  group.add(made([
    slab(W, H - 0.04, 0.34, 0, (H - 0.04) / 2 + 0.02, -0.17, wood),
    slab(W + 0.07, 0.055, 0.42, 0, H, -0.16, dark), slab(W + 0.05, 0.07, 0.4, 0, 0.035, -0.16, dark),
    // The panels, above the keys and below.
    slab(W - 0.18, 0.3, 0.014, 0, H - 0.23, 0.004, pale), slab(W - 0.18, 0.36, 0.014, 0, 0.3, 0.004, pale),
    // The shelf the keys lie on, its ends, its two turned legs.
    slab(W, 0.06, 0.5, 0, shelf - 0.075, z - 0.02, dark),
    ...[-1, 1].map((s) => slab(0.075, 0.17, 0.5, s * (W / 2 - 0.037), shelf + 0.02, z - 0.02, wood)),
    ...[-1, 1].flatMap((s) => [tube(0.04, 0.028, shelf - 0.12, s * (W / 2 - 0.09), (shelf - 0.1) / 2, z + 0.16, dark, {}, 14), ball(0.05, s * (W / 2 - 0.09), 0.05, z + 0.16, gold, { sy: 0.8 }, [0.9, 1.05], 12, 8)]),
    // Pedals, and the sheet of music on its rest.
    ...[-1, 1].map((s) => ball(0.05, s * 0.075, 0.075, 0.05, gold, { sy: 0.28, sz: 1.6 }, [0.9, 1.05], 12, 8)),
    slab(0.62, 0.03, 0.06, 0.06, H - 0.37, 0.035, dark),
    ...[-1, 1].map((s) => slab(0.27, 0.3, 0.012, 0.06 + s * 0.14, H - 0.2, 0.034, '#fffaf0', { rx: -0.12, ry: -s * 0.12 })),
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((k) => slab(0.2, 0.008, 0.006, 0.06 + s * 0.14, H - 0.12 - k * 0.075, 0.044 + k * 0.009, '#b79a86', { ry: -s * 0.12 }))),
  ]));
  const keys = keysOf(14, 0.122, 0.46, 0.05);
  keys.group.position.set(0, shelf + 0.055, z);
  keys.group.rotation.x = 0.5;
  group.add(keys.group);
  return { group, keys };
}

/* --------------------------------------------------------------- notes -- */

/** A music note: a leaning round head, a stem, a flag; or two heads under one bar. */
export function note(color, pair = false) {
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, emissive: color, emissiveIntensity: 0.18 });
  const head = (x) => ({ geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(x, 0, 0, { rz: 0.4, sx: 1.2, sy: 0.86, sz: 0.62 }), color: '#fff' });
  const stem = (x) => slab(0.02, 0.27, 0.022, x + 0.061, 0.145, 0, '#fff');
  const parts = pair
    ? [head(-0.09), head(0.11), stem(-0.09), stem(0.11), slab(0.222, 0.052, 0.024, 0.071, 0.268, 0, '#fff')]
    : [head(0), stem(0), slab(0.105, 0.03, 0.022, 0.1, 0.245, 0, '#fff', { rz: -0.62 }), slab(0.03, 0.09, 0.022, 0.138, 0.18, 0, '#fff', { rz: -0.12 })];
  const mesh = new THREE.Mesh(mergeParts(parts), paint);
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

export function buildAll() {
  return { tabla: tabla(), sitar: sitar(), harmonium: harmonium(), flute: flute(), guitar: guitar(), drum: bigDrum(), trumpet: trumpet(), violin: violin(), piano: piano(), bow: bow(), sticks: [drumstick(), drumstick()] };
}
export const sharedPaint = toyPaint;
