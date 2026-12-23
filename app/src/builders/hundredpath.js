/**
 * The number path: one hundred stepping stones, one smiling girl who walks
 * along them, and a bead for every number (tools/build/numberpath.js).
 *
 *   hundredpath   the page (one soft colour all round), a low green lawn with
 *                 a winding path on it, the stones near the girl, the big
 *                 number, and a frame of ten rows of ten beads
 *
 * One layout for all hundred numbers, so a child learns at once where to
 * look: the girl on the left on the stone of the moment, the number big in
 * the middle, the beads on the right. `says` has one word for each step:
 *
 *   37        the voice says "37.": she hops on to stone 37, the number pops
 *             in, one more bead drops into the frame
 *   h31-35    "31 to 35.": the next five stones light one after another and
 *             their five numbers come in a row above, each on a card; she points
 *   o21-50    "Now let us count from twenty-one to fifty.": the two numbers
 *             come as they are said; she waves, then points along the path
 *
 * The tens digit is blue and the ones digit is orange-red, all the way; so are
 * the beads: the open row is orange-red, and when its tenth bead is in, the row
 * turns into a blue rod of ten. A ten is a small feast (a high jump, a golden
 * stone with a flag, petals); a hundred is the big one (a garland gate, the
 * whole square of beads shining).
 *
 * Only the few stones near her are ever there: eight are made, and each takes
 * the number of the next stone that comes into sight.
 *
 * Everything is a pure sum of the step and the step's own clock
 * (lesson-seconds.js): every headset shows the same moment, Pause holds it,
 * and Back or Next lands on the right picture.
 */

import { loadOutlines } from './letter3d.js';
import { picture, sheet, write } from './drawn.js';
import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };
const DOWN = new THREE.Vector3(0, -1, 0), V = new THREE.Vector3(), Q2 = new THREE.Quaternion();

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One mesh whose whole colour can be changed: the parts are white, a little darker below, and `material.color` dyes them. */
function dyed(parts, material) {
  const mesh = new THREE.Mesh(mergeParts(parts.map((p) => ({ color: '#ffffff', shade: [0.8, 1.04], ...p }))), material);
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const dye = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

/** One mesh that shines by itself: a flame, a lamp, the moon. */
function bright(geometry, color) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A number between 0 and 1 that is always the same for the same `i`. */
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

/* ------------------------------------------------------------ the page -- */

/** The page: a wall of colour all round the child, a little deeper overhead than at eye level. */
function pageDome(radius) {
  const geometry = new THREE.SphereGeometry(radius, 40, 28);
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3), 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  mesh.renderOrder = -9;
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const tint = new THREE.Color();
/** Paint the page: `low` at eye level and below, `top` from about 35 degrees up. */
function paintPage(mesh, top, low, radius) {
  const position = mesh.geometry.getAttribute('position'), colour = mesh.geometry.getAttribute('color');
  for (let i = 0; i < position.count; i += 1) {
    const up = Math.asin(Math.max(-1, Math.min(1, position.getY(i) / radius))) * 57.3;
    tint.copy(low).lerp(top, smooth((up + 6) / 40));
    colour.setXYZ(i, tint.r, tint.g, tint.b);
  }
  colour.needsUpdate = true;
}

/* ---------------------------------------------------------- the girl -- */

const INK = '#3a2414';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const arc = (s, turn, lift = 0) => ({
    geometry: new THREE.TorusGeometry(r * 0.125, r * 0.032, 6, 14, Math.PI),
    matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }),
    color: INK,
  });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => (
    { geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' }
  )), false));
  f.open.userData.middles = solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.SphereGeometry(r * 0.125, 14, 10), matrix: place(s * wide * 0.96, y - r * 0.015, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: new THREE.SphereGeometry(r * 0.042, 8, 6), matrix: place(s * wide * 0.96 + r * 0.045, y + r * 0.04, z + r * 0.075), color: '#ffffff' },
  ]), false);
  f.open.add(f.open.userData.middles);
  f.open.userData.reach = r * 0.065;
  // Laughing eyes: two arcs, like little hills. A blink: two short lines.
  f.happy = solid([-1, 1].map((s) => arc(s, 0, -r * 0.05)), false);
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.26, r * 0.045, r * 0.03), matrix: place(s * wide, y - r * 0.02, z + r * 0.035), color: INK })), false);
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], false);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], false);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.11, 18), matrix: place(0, y - r * 0.42, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }], false);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.12, 12, 8), matrix: place(s * wide * 1.72, y - r * 0.27, z - r * 0.17, { sz: 0.4 }), color: '#f2907e' })), false);
  return f;
}

/** Show one face: which eyes, which mouth. */
function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh']) f[m].visible = m === mouth;
}
/** Where open eyes look: -1 is the picture's left, 1 its right; `up` likewise. */
function gaze(who, side = 0, up = 0) {
  const e = who.face.open;
  e.userData.middles.position.set(side * e.userData.reach, up * e.userData.reach * 0.8, 0);
}

/**
 * A child, made like a soft toy: a big round head with a kind face, a small
 * body in a frock, two arms that turn at the shoulder. About 1.05 m
 * tall before `size`. The clothes are their own material, so they can be
 * dyed. Drawn as utsavnatak draws its two children. Its group's place is the ground under
 * its feet; it faces the child.
 */
function child({ skin, hair, size, seed }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye('#ffffff'), trim = dye('#ffffff');

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: skin, shade: [0.86, 1.02] },
    { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: '#7b3fbf' },
  ])));

  // Clothes: a frock.
  const top = [
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ];
  body.add(dyed(top, cloth));
  const edge = [
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ];
  body.add(dyed(edge.map((p) => ({ shade: [0.95, 1.04], ...p })), trim));

  // The head: it turns and tips on the neck.
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  body.add(head);
  const R = 0.2, hy = 0.185;
  const skull = new THREE.Group();
  skull.position.y = hy;
  head.add(skull);
  skull.add(solid([
    { geometry: new THREE.SphereGeometry(R, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.86, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -hy + 0.01, 0), color: skin, shade: [0.8, 0.9] },
  ]));
  const locks = [
    // The hair: a cap over the top and the back of the head, tipped back so the forehead shows.
    { geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] },
  ];
  // A parting, two bunches high at the sides, a red ribbon on each.
  for (const s of [-1, 1]) {
    locks.push({ geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
    locks.push({ geometry: new THREE.SphereGeometry(0.03, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ff3b5c' });
    locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ff3b5c' });
    locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ff3b5c' });
  }
  skull.add(solid(locks));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));
  // Arms: a sleeve, a forearm and a hand, turning at the shoulder.
  const hands = [];
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.118, 0.558, 0);
    shoulder.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.044, 0.07, 4, 10), matrix: place(0, -0.05, 0) }], cloth));
    shoulder.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.034, 0.15, 4, 10), matrix: place(0, -0.175, 0), color: skin, shade: [0.9, 1.02] },
      { geometry: new THREE.SphereGeometry(0.047, 12, 10), matrix: place(0, -0.285, 0), color: skin },
    ]));
    const hand = new THREE.Object3D();
    hand.position.set(0, -0.3, 0);
    shoulder.add(hand);
    hands.push(hand);
    body.add(shoulder);
    return shoulder;
  });

  const who = { group: g, body, head, face: f, arms, hands, cloth, trim, size, seed };
  look(who, 'open', 'smile');
  return who;
}

/** A child at rest: standing, facing the child, arms down. Each act then moves what it needs. */
function rest(who) {
  who.group.rotation.set(0, 0, 0);
  who.group.scale.setScalar(who.size);
  who.group.visible = true;
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0);
  who.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.22); });
  gaze(who, 0, 0);
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards the child. */
function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}
/** A petal lying flat, pointing up the page: `long` and `wide`. */
function petal(long, wide) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(wide * 0.66, long * 0.45, 0, long);
  s.quadraticCurveTo(-wide * 0.66, long * 0.45, 0, 0);
  return new THREE.ShapeGeometry(s, 7);
}

/* ------------------------------------------------------------ the set -- */

/** The two colours of a number: its tens and its ones. */
const TENS = '#1f5fd6', ONES = '#ea4a26';
/** The voice's language, from the clip it is playing (a headset is told the language only that way). */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
/** When the two numbers of an opening line are said, by language: from the pauses in the clips. */
const OPENING = {
  21: { en: [1.6, 2.75], hi: [0.5, 1.4], mr: [0.6, 1.5], or: [0.6, 1.7] },
  51: { en: [1.7, 2.95], hi: [0.8, 1.5], mr: [1.0, 1.85], or: [1.0, 1.9] },
};
/** When the last number of "21 to 25." is said. */
const LAST = { en: 1.65, hi: 1.2, mr: 1.3, or: 1.35 };

/** Where everything stands, in metres from the child's place (the eye is 1.25 m up). */
const LAWN = { x: 0.2, y: 0.42, z: -2.42, wide: 2.62, deep: 0.66 };
const STONE = { top: 0.64, r: 0.215, big: 0.285, gap: 0.61, z: -2.38 };
/** The big number: how tall its digits are, the foot they stand on, the middle of two digits and of three. */
const NUMBER = { h: 1.44, y: 1.09, z: -2.6, x: 0.18, x3: 0.2 };
/** The cards of a line of five: how tall and wide a card is, how tall its digits, its foot, the middle of the row and the step from card to card. */
const FIVE = { h: 0.29, wide: 0.61, tall: 0.47, y: 2.04, x: 0.11, step: 0.67 };
/** Where the girl stands: on a number, on a line of five, at a hundred. */
const HER = { number: -1.5, five: -1.9, hundred: -1.74 };
/** The frame of beads: the pitch of its beads, and the little extra after the fifth. */
const FRAME = { x: 2.27, y: 1.2, z: -2.32, turn: -0.16, pitch: 0.111, split: 0.035, bead: 0.05 };
const SIZE = 1.25;

/** The winding of the path: how far stone `n` (or a place between two) is from the middle line. */
const wind = (n) => 0.13 * Math.sin(n * 1.15 + 0.6);

const seat = (i) => {
  const col = i % 10, row = Math.floor(i / 10);
  return [(col - 4.5) * FRAME.pitch + (col > 4 ? 0.5 : -0.5) * FRAME.split, (row - 4.5) * FRAME.pitch + (row > 4 ? 0.5 : -0.5) * FRAME.split];
};

/** An oval with full ends, as an outline. */
function lawnShape(wide, deep, n = 64) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    pts.push(new THREE.Vector2(Math.sign(c) * Math.abs(c) ** 0.72 * wide, Math.sign(s) * Math.abs(s) ** 0.72 * deep));
  }
  return new THREE.Shape(pts);
}

/** A stepping stone: a low round drum with a soft rim, its top at 0. */
function stoneGeometry(r, h, top, side) {
  const e = 0.035;
  const outline = [[0, 0], [r - e, 0], [r - e * 0.3, -e * 0.3], [r, -e], [r * 1.03, -h * 0.6], [r * 1.05, -h]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
  const geometry = new THREE.LatheGeometry(outline, 28);
  const p = geometry.getAttribute('position'), colour = new Float32Array(p.count * 3);
  const a = new THREE.Color(top), b = new THREE.Color(side);
  for (let i = 0; i < p.count; i += 1) {
    const c = p.getY(i) > -e * 0.5 ? a : b;
    colour.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  return geometry;
}

/** The solid digits 0 to 9, each in the middle of its own outline, 1 em to the unit; and how wide each is. */
function digitGeometries(font) {
  return [...'0123456789'].map((char) => {
    const path = new THREE.ShapePath();
    const s = 1 / font.unitsPerEm;
    for (const c of font.glyphs[char].commands) {
      if (c[0] === 'M') path.moveTo(c[1] * s, -c[2] * s);
      else if (c[0] === 'L') path.lineTo(c[1] * s, -c[2] * s);
      else if (c[0] === 'Q') path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s);
      else if (c[0] === 'C') path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s);
      else path.currentPath?.closePath();
    }
    const geometry = new THREE.ExtrudeGeometry(path.toShapes(false), { depth: 0.09, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 3, curveSegments: 8 });
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    geometry.translate(-(min.x + max.x) / 2, 0, -(min.z + max.z) / 2);
    geometry.userData.wide = max.x - min.x;
    return geometry;
  });
}
const EM = 1 / 0.714, BETWEEN = 0.055;

const digitsOf = (n) => [...String(n)].map(Number);
/** The colour a digit has by its place: only the last is ones. */
const isOnes = (i, count) => i === count - 1;

/** A number in solid digits, up to three of them, that can be told another number at any time. */
class Written {
  constructor(shapes, paints) {
    this.shapes = shapes; this.paints = paints;
    this.group = new THREE.Group();
    this.digits = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(shapes[0], paints.ones);
      m.userData.receiveShadow = false;
      m.userData.castShadow = false;
      this.group.add(m);
      return m;
    });
    this.n = null;
  }

  /** Say which number, and how tall. `sizes` is how big each digit is just now (1 is full size); `thin` digits lie on a card. */
  set(n, h, sizes = null, thin = false) {
    const digits = digitsOf(n), three = digits.length === 3;
    // Three digits side by side are set a little closer and a twentieth smaller, to stand clear of the gate and the frame.
    const em = h * EM * (three ? 0.95 : 1), between = three ? 0.042 : BETWEEN;
    const wide = digits.map((d) => this.shapes[d].userData.wide);
    let x = -(wide.reduce((a, b) => a + b, 0) + between * (digits.length - 1)) / 2;
    this.digits.forEach((m, i) => {
      if (i >= digits.length) { m.visible = false; return; }
      const k = sizes ? sizes[i] : 1;
      m.visible = k > 0.01;
      m.geometry = this.shapes[digits[i]];
      m.material = isOnes(i, digits.length) ? this.paints.ones : this.paints.tens;
      m.position.set((x + wide[i] / 2) * em, h * 0.5 * (1 - k), 0);
      m.scale.setScalar(em * Math.max(0.001, k));
      if (thin) m.scale.z *= 0.4;
      x += wide[i] + between;
    });
  }
}

/** The garland gate at the end of the path, `w` wide and `h` high, its foot at 0. */
function gate(w, h) {
  const parts = [];
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.CylinderGeometry(0.035, 0.045, h, 12), matrix: place(s * w / 2, h / 2, 0), color: '#f6b73c', shade: [0.85, 1.05] });
    parts.push({ geometry: new THREE.SphereGeometry(0.065, 12, 9), matrix: place(s * w / 2, h + 0.03, 0), color: '#e8347a' });
    parts.push({ geometry: new THREE.CylinderGeometry(0.09, 0.11, 0.08, 14), matrix: place(s * w / 2, 0.04, 0), color: '#e8347a' });
  }
  const g = new THREE.Group();
  g.add(solid(parts));
  // Two swags of marigolds between the posts, and a string down each.
  const flowers = [];
  const bloom = (x, y, i, r = 0.05) => flowers.push({ geometry: new THREE.SphereGeometry(r, 9, 7), matrix: place(x, y, 0.03, { sy: 0.85 }), color: i % 2 ? '#ffc21f' : '#ff8a1a', lumpy: 0.2, shade: [0.84, 1.1] });
  for (let i = 0; i <= 14; i += 1) { const k = i / 14; bloom((k - 0.5) * w, h - 0.03 + 0.2 * Math.sin(Math.PI * k), i, 0.058); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i += 1) bloom(s * w / 2, h - 0.12 - i * 0.092, i + 1);
  for (let i = 1; i < 7; i += 1) { const k = i / 7; flowers.push({ geometry: petal(0.13, 0.07), matrix: place((k - 0.5) * w, h - 0.06 + 0.2 * Math.sin(Math.PI * k), 0.02, { rz: Math.PI }), color: '#3f9d4a' }); }
  g.add(solid(flowers, false));
  return g;
}

/** What one word of `says` means. */
function meaning(word) {
  const m = /^([ho]?)(\d+)(?:-(\d+))?$/.exec(word);
  if (!m) throw new Error(`hundredpath: "${word}" is not a step`);
  return { kind: m[1] || 'n', n: Number(m[2]), to: Number(m[3] || m[2]) };
}

AFRAME.registerComponent('hundredpath', {
  schema: {
    /** One word for each step: `7`, `h21-25` or `o21-50`. */
    says: { type: 'string', default: '1' },
    /** The page: its colour overhead, and at eye level. */
    top: { type: 'color', default: '#ffe6b8' },
    low: { type: 'color', default: '#fff1d6' },
  },

  async init() {
    this.steps = this.data.says.split(/\s+/).filter(Boolean).map(meaning);
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    // The page, and a pale round of light behind the number.
    this.page = pageDome(46);
    paintPage(this.page, new THREE.Color(this.data.top), new THREE.Color(this.data.low), 46);
    const round = this.round = bright(new THREE.CircleGeometry(1.62, 64), '#ffffff');
    round.material.transparent = true;
    round.material.opacity = 0.5;
    round.material.depthWrite = false;
    round.position.set(0.16, 1.95, -3.35);
    round.renderOrder = -8;
    root.add(this.page, round);

    // The lawn, and the path that winds along it.
    const lawn = new THREE.ExtrudeGeometry(lawnShape(LAWN.wide, LAWN.deep), { depth: 0.36, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 1 });
    lawn.rotateX(-Math.PI / 2);
    const green = solid([{ geometry: lawn, matrix: place(LAWN.x, LAWN.y - 0.4, LAWN.z), color: '#8fcd6c', shade: [0.72, 1.02] }], false);
    green.userData.receiveShadow = true;
    root.add(green);
    this.BITS = 56;
    const way = new THREE.PlaneGeometry(1, 1, this.BITS, 1);
    this.way = new THREE.Mesh(way, new THREE.MeshStandardMaterial({ color: '#efd29b', roughness: 1, metalness: 0, side: THREE.DoubleSide }));
    way.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((this.BITS + 1) * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    this.way.frustumCulled = false;
    this.way.userData.castShadow = false;
    this.way.userData.receiveShadow = true;
    root.add(this.way);

    // The girl.
    this.girl = child({ skin: '#dba274', hair: '#2a1710', size: SIZE, seed: 0.4 });
    this.girl.cloth.color.set('#e8347a');
    this.girl.trim.color.set('#ffd23c');
    root.add(this.girl.group);

    // The flag of a ten.
    this.flag = new THREE.Group();
    this.flag.add(solid([
      { geometry: new THREE.CylinderGeometry(0.011, 0.011, 0.36, 8), matrix: place(0, 0.18, 0), color: '#8a5a34' },
      { geometry: new THREE.SphereGeometry(0.02, 8, 6), matrix: place(0, 0.365, 0), color: '#ffd23c' },
    ]));
    const cloth = new THREE.PlaneGeometry(0.24, 0.17, 8, 1);
    this.cloth = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: '#ff8a1a', roughness: 0.85, side: THREE.DoubleSide }));
    this.cloth.position.set(0.13, 0.275, 0);
    this.cloth.userData.receiveShadow = false;
    this.flag.add(this.cloth);
    root.add(this.flag);

    // The gate at a hundred, and the petals of a feast.
    this.gate = gate(1.02, 1.78);
    this.gate.visible = false;
    root.add(this.gate);
    this.PETALS = 46;
    this.petals = new THREE.InstancedMesh(petal(0.1, 0.085), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide }), this.PETALS);
    this.petals.frustumCulled = false;
    this.petals.userData.castShadow = false;
    this.petals.userData.receiveShadow = false;
    const c = new THREE.Color();
    for (let i = 0; i < this.PETALS; i += 1) this.petals.setColorAt(i, c.set(['#ff9a1f', '#ffc928', '#ff6f9c'][i % 3]));
    root.add(this.petals);

    this.buildFrame(root);

    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    this.font = font;

    // Eight stones: each is given the number of the next stone to come into sight.
    const plain = this.plain = stoneGeometry(STONE.r, STONE.top - LAWN.y, '#fff6e2', '#ecd9b6');
    const gold = this.gold = stoneGeometry(STONE.big, STONE.top - LAWN.y, '#ffd95a', '#f7bd34');
    this.stones = Array.from({ length: 8 }, () => {
      const group = new THREE.Group();
      const body = new THREE.Mesh(plain, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, emissive: '#ffb300', emissiveIntensity: 0 }));
      body.userData.castShadow = true; body.userData.receiveShadow = true;
      const { canvas, ctx } = sheet(320, 160);
      // The number is on the front of the stone, bent to its round side.
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(1.036, 1.05, 0.17, 18, 1, true, -0.8, 1.6),
        new THREE.MeshBasicMaterial({ map: picture(canvas), transparent: true, depthWrite: false, toneMapped: false }),
      );
      label.position.y = -0.119;
      label.userData.castShadow = false; label.userData.receiveShadow = false;
      group.add(body, label);
      root.add(group);
      return { group, body, label, ctx, n: null };
    });

    // The big number, and the small ones of a line of five (or the two of an opening).
    const paint = (color) => {
      const face = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, emissive: color, emissiveIntensity: 0.12 });
      const side = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.6), roughness: 0.55, metalness: 0 });
      return [face, side];
    };
    this.paints = { tens: paint(TENS), ones: paint(ONES) };
    this.shapes = digitGeometries(font);
    this.big = new Written(this.shapes, this.paints);
    this.big.digits.forEach((m) => { m.userData.castShadow = false; });
    this.row = Array.from({ length: 5 }, () => new Written(this.shapes, this.paints));
    // Each of the five stands on its own white card, so 21 22 23 never runs together.
    const c1 = { x: FIVE.wide / 2 - 0.09, y: FIVE.tall / 2 - 0.09 };
    const cardShape = new THREE.Shape();
    cardShape.moveTo(-c1.x, -FIVE.tall / 2);
    for (const [x, y, a] of [[c1.x, -c1.y, -0.5], [c1.x, c1.y, 0], [-c1.x, c1.y, 0.5], [-c1.x, -c1.y, 1]]) cardShape.absarc(x, y, 0.09, a * Math.PI, (a + 0.5) * Math.PI, false);
    const cardGeometry = new THREE.ExtrudeGeometry(cardShape, { depth: 0.03, bevelEnabled: false, curveSegments: 6 });
    const cardPaint = [new THREE.MeshBasicMaterial({ color: '#fffdf7', toneMapped: false }), new THREE.MeshStandardMaterial({ color: '#f2c14e', roughness: 0.8 })];
    for (const w of this.row) {
      w.card = new THREE.Mesh(cardGeometry, cardPaint);
      w.card.position.set(0, FIVE.h / 2, -0.055);
      w.card.userData.castShadow = false; w.card.userData.receiveShadow = false;
      w.group.add(w.card);
    }
    this.steps3 = new THREE.Group();
    const pebble = new THREE.SphereGeometry(0.03, 14, 10), honey = new THREE.MeshStandardMaterial({ color: '#ffb62e', roughness: 0.6 });
    for (let i = 0; i < 3; i += 1) { const m = new THREE.Mesh(pebble, honey); m.userData.castShadow = false; this.steps3.add(m); }
    root.add(this.steps3, this.big.group, ...this.row.map((w) => w.group));
    this.el.emit('object3dset', { type: 'mesh' });
    this.ready = true;
  },

  /** The frame of ten rows of ten: a pale board with a hundred empty seats, a wooden rim, two feet, the beads and the rods. */
  buildFrame(root) {
    const g = this.frame = new THREE.Group();
    g.position.set(FRAME.x, FRAME.y, FRAME.z);
    g.rotation.y = FRAME.turn;
    const inner = FRAME.pitch * 10 + FRAME.split + 0.075, rim = 0.055, out = inner / 2 + rim / 2, long = inner + rim * 2;
    const wood = '#d99a55';
    const bar = (x, y, turn, l) => ({ geometry: new THREE.CapsuleGeometry(rim / 2 + 0.006, l - rim, 4, 10), matrix: place(x, y, 0, { rz: turn }), color: wood });
    const foot = FRAME.y - LAWN.y - out;
    g.add(solid([
      bar(-out, 0, 0, long), bar(out, 0, 0, long), bar(0, out, Math.PI / 2, long), bar(0, -out, Math.PI / 2, long),
      ...[-1, 1].flatMap((s) => [
        { geometry: new THREE.CylinderGeometry(0.03, 0.035, foot, 10), matrix: place(s * 0.42, -out - foot / 2, 0), color: wood },
        { geometry: new THREE.CapsuleGeometry(0.03, 0.22, 4, 8), matrix: place(s * 0.42, -out - foot + 0.025, 0, { rx: Math.PI / 2 }), color: wood },
      ]),
    ]));
    // The board: the hundred seats are drawn on it.
    const px = 1024, { canvas, ctx } = sheet(px, px), k = px / inner;
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#efe6d4';
    for (let i = 0; i < 100; i += 1) {
      const [x, y] = seat(i);
      ctx.beginPath();
      ctx.arc(px / 2 + x * k, px / 2 - y * k, 0.032 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    const board = this.board = new THREE.Mesh(new THREE.PlaneGeometry(inner, inner), new THREE.MeshBasicMaterial({ map: picture(canvas), toneMapped: false }));
    board.position.z = -0.02;
    board.userData.castShadow = false; board.userData.receiveShadow = false;
    g.add(board);
    // The light round it at a hundred.
    this.shine = bright(new THREE.PlaneGeometry(1, 1), '#ffd23c');
    this.shine.material.transparent = true;
    this.shine.material.depthWrite = false;
    this.shine.position.z = -0.08;
    {
      const s = sheet(128, 128), grad = s.ctx.createRadialGradient(64, 64, 20, 64, 64, 64);
      grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.55, 'rgba(255,255,255,0.7)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
      s.ctx.fillStyle = grad; s.ctx.fillRect(0, 0, 128, 128);
      this.shine.material.map = picture(s.canvas);
    }
    g.add(this.shine);

    const still = (mesh) => { mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; g.add(mesh); return mesh; };
    this.beads = still(new THREE.InstancedMesh(new THREE.SphereGeometry(FRAME.bead, 12, 9), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0 }), 100));
    this.rods = still(new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.054, FRAME.pitch * 9 + FRAME.split, 4, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a9c8ff', roughness: 0.7, metalness: 0 }), 10));
    const c = new THREE.Color('#ffffff');
    for (let i = 0; i < 100; i += 1) this.beads.setColorAt(i, c);
    root.add(g);
  },

  /** `count` beads are in; the last comes down between `from` and `from` + 0.4 s when `drops`. */
  layBeads(count, t, drops, T) {
    const M = this.M ??= new THREE.Matrix4(), blue = this.blue ??= new THREE.Color(TENS), red = this.red ??= new THREE.Color(ONES), c = this.c ??= new THREE.Color(), white = this.white ??= new THREE.Color('#ffffff');
    const at = 0.62, ten = count % 10 === 0, all = count === 100;
    const open = ten ? count - 10 : count - (count % 10);
    for (let i = 0; i < 100; i += 1) {
      if (i >= count) { M.makeScale(0, 0, 0); this.beads.setMatrixAt(i, M); continue; }
      let [x, y] = seat(i), k = 1, lit = 0;
      const col = i % 10, row = Math.floor(i / 10);
      if (drops && i === count - 1) {
        // It falls in at the top of the frame, straight down to its seat, and bounces once.
        const u = clamp01((t - at) / 0.42), high = 0.72 - y;
        y += u < 1 ? high * (1 - u * u) : 0.045 * Math.abs(Math.sin((t - at - 0.42) * 9)) * Math.max(0, 1 - (t - at - 0.42) / 0.35);
        k = clamp01((t - at + 0.12) / 0.12) * (1 + 0.3 * during(t, at, at + 0.75, 0.2));
      }
      // Has this row been made a rod? The tenth bead of a row turns it, one bead after another.
      let rod = i < open ? 1 : 0;
      if (ten && i >= open) {
        rod = drops ? ramp(t, 1.15 + col * 0.05, 1.3 + col * 0.05) : 1;
        if (drops) { const f = during(t, 1.1 + col * 0.05, 1.5 + col * 0.05, 0.18); k *= 1 + 0.28 * f; lit = 0.65 * f; }
      }
      // Counted once more: the open row's beads swell one after another; on a ten, the rods do.
      if (drops && !all) {
        const f = ten ? during(t, 2.0 + row * 0.14, 2.32 + row * 0.14, 0.14) : i >= open ? during(t, 1.5 + col * 0.15, 1.82 + col * 0.15, 0.14) : 0;
        k *= 1 + 0.2 * f; lit = Math.max(lit, (ten ? 0.12 : 0.3) * f);
      }
      if (all && drops) { const f = during(((t - 1.9) - (row + col) * 0.05) % 1.5, 0, 0.5, 0.22) * (t > 1.9 ? 1 : 0); k *= 1 + 0.16 * f; lit = Math.max(lit, 0.16 * f); }
      M.makeScale(k, k, k * 0.6).setPosition(x, y, 0.03);
      this.beads.setMatrixAt(i, M);
      this.beads.setColorAt(i, c.copy(red).lerp(blue, rod).lerp(white, lit * 0.6));
    }
    for (let r = 0; r < 10; r += 1) {
      const full = (r + 1) * 10 <= count, now = drops && ten && r === count / 10 - 1;
      const k = !full ? 0 : now ? ramp(t, 1.5, 1.8) : 1;
      const [, y] = seat(r * 10);
      M.makeScale(k, k ? 1 : 0, k ? 0.6 : 0).setPosition(0, y, 0.005);
      this.rods.setMatrixAt(r, M);
    }
    this.beads.instanceMatrix.needsUpdate = this.beads.instanceColor.needsUpdate = this.rods.instanceMatrix.needsUpdate = true;
    const s = all && drops ? ramp(t, 1.7, 2.3) * (0.8 + 0.2 * Math.sin(T * 4)) : 0;
    this.shine.visible = s > 0.01;
    this.shine.material.opacity = s;
    this.shine.scale.setScalar(2.05);
  },

  /** Write a stone's number on its front, tens in one colour and ones in the other. */
  inscribe(stone, n) {
    if (stone.n === n) return;
    stone.n = n;
    const big = n % 10 === 0;
    stone.body.geometry = big ? this.gold : this.plain;
    const r = big ? STONE.big : STONE.r;
    stone.label.scale.set(r, 1, r);
    // The label is 1.6 of a turn wide (r * 1.6 m) and 0.17 m high: keep the digits' own shape on it.
    const { ctx } = stone, W = ctx.canvas.width, H = ctx.canvas.height, squeeze = (W / (r * 1.05 * 1.6)) / (H / 0.17);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(squeeze, 0, 0, 1, W / 2, H / 2);
    const digits = String(n), cap = 138, wide = (0.572 / 0.714) * cap;
    [...digits].forEach((d, i) => {
      ctx.fillStyle = isOnes(i, digits.length) ? ONES : TENS;
      write(ctx, this.font, d, (i - (digits.length - 1) / 2) * wide, 0, cap);
      // A little heavier than the outline: these are read from across a room.
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    });
    stone.label.material.map.needsUpdate = true;
  },

  tick() {
    if (!this.ready || !showing(this.el)) return;
    this.page.visible = this.round.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const at = Math.min(this.steps.length, Math.max(1, stepNumber())) - 1;
    const now = this.steps[at], before = this.steps[at - 1] ?? null;
    const t = stepSeconds(), T = lessonSeconds(), who = this.girl;
    const hop = now.kind === 'n', n = now.n, feast = hop && n % 10 === 0, end = hop && n === 100;
    const lang = spoken();

    /* Where she is on the path, and where on the page. */
    const HOP = [0.06, 0.56], SLIDE = [0.06, 0.8];
    const h = hop ? clamp01((t - HOP[0]) / (HOP[1] - HOP[0])) : 1;
    const gone = hop ? ramp(t, ...SLIDE) : 1;
    const placeOf = (s) => (!s ? HER.number : s.kind === 'h' ? HER.five : s.kind === 'n' && s.n === 100 ? HER.hundred : HER.number);
    const x0 = placeOf(before), x1 = placeOf(now), her = x0 + (x1 - x0) * ramp(t, ...SLIDE);
    const p = hop ? n - 1 + gone : n - 1;
    const px = (m) => her + (m - p) * STONE.gap;
    const pz = (m) => STONE.z + wind(m);

    /* The stones in sight: the one before, hers, and three more; on a line of five, hers and the five. */
    const wide = now.kind === 'h' ? ramp(t, 0, 0.5) : before?.kind === 'h' ? 1 - ramp(t, 0, 0.6) : 0;
    const lo = p - 1 + Math.max(wide, end ? ramp(t, 0.1, 0.6) : 0), hi = p + 3 + 2 * wide;
    const last = LAST[lang] ?? LAST.en;
    const five = (i) => 0.3 + ((last - 0.3) * i) / 4;
    for (const s of this.stones) s.group.visible = false;
    this.flag.visible = false;
    for (let m = Math.max(1, Math.floor(lo) - 1); m <= Math.min(100, Math.ceil(hi) + 1); m += 1) {
      const k = smooth(Math.min(1, m - lo + 1, hi - m + 1));
      if (k < 0.02) continue;
      const s = this.stones[m % 8], x = px(m), z = pz(m);
      this.inscribe(s, m);
      s.group.visible = true;
      const mine = hop && m === n;
      let lit = mine ? 0.5 * ramp(t, 0.45, 0.65) : !hop && m === n - 1 ? 0.5 : hop && m === n - 1 ? 0.5 * (1 - ramp(t, 0.1, 0.4)) : 0, up = 0;
      if (now.kind === 'h' && m >= n && m <= now.to) { const a = five(m - n); lit = 0.42 * ramp(t, a, a + 0.2); up = 0.07 * during(t, a, a + 0.44, 0.22); }
      // A stone gives a little under her as she lands.
      if (mine) up = -0.03 * during(t, 0.52, 0.8, 0.12);
      s.group.position.set(x, STONE.top + up - (1 - k) * 0.12, z);
      s.group.scale.setScalar(Math.max(0.001, k));
      s.group.rotation.y = Math.atan2(-x, -z) * 0.9;
      s.body.material.emissiveIntensity = lit * 0.55;
      if (m % 10 === 0) {
        this.flag.visible = true;
        // At the front of the stone, on the side away from her: it flies ahead of her, and goes over to the other side as she hops off.
        // At the end of a line of five it flies back towards her, clear of the frame.
        const side = hop && m === n - 1 ? 1 - 2 * ramp(t, 0.1, 0.5) : (now.kind === 'h' ? now.to : before?.kind === 'h' ? before.to : 0) === m ? -1 : 1;
        this.flag.position.set(x + 0.235 * side * k, STONE.top + up - 0.005, z + 0.09);
        this.cloth.scale.x = side; this.cloth.position.x = 0.13 * side;
        this.flag.scale.setScalar(Math.max(0.001, k));
        const wave = this.cloth.geometry.getAttribute('position'), much = mine && t > 0.5 ? 0.05 : 0.018;
        for (let i = 0; i < wave.count; i += 1) {
          const f = (i % 9) / 8, edge = i < 9 ? 1 : -1;
          wave.setXYZ(i, -0.12 + 0.24 * f, edge * 0.085 * (1 - f * 0.92) + much * 0.6 * f * Math.sin(T * 8 - f * 5), much * f * Math.cos(T * 8 - f * 5));
        }
        wave.needsUpdate = true;
      }
    }

    /* The path under them: it winds as the stones do, and narrows away at both ends of the lawn. */
    const strip = this.way.geometry.getAttribute('position'), from = -2.2, to = Math.min(1.35, px(100) + 0.2);
    for (let i = 0; i <= this.BITS; i += 1) {
      const x = from + ((to - from) * i) / this.BITS, m = p + (x - her) / STONE.gap;
      const half = 0.2 * smooth(Math.min(1, (x - from) / 0.5, (to - x) / 0.6)), z = STONE.z + wind(m);
      strip.setXYZ(i, x, LAWN.y + 0.006, z - half);
      strip.setXYZ(i + this.BITS + 1, x, LAWN.y + 0.006, z + half);
    }
    strip.needsUpdate = true;

    /* The big number: the digit that is new pops in; a tens digit that stays only stands. */
    const NEW = 0.24, digits = digitsOf(n), was = before?.kind === 'n' ? digitsOf(before.n) : null;
    this.big.group.visible = hop;
    if (hop) {
      const same = (i) => Boolean(was) && was.length === digits.length && was[i] === digits[i];
      const old = was && t < 0.17;
      const shown = old ? before.n : n, count = old ? was.length : digits.length;
      const beat = end ? 0.05 * during((t - 1.9) % 1.1, 0, 0.6, 0.3) * (t > 1.9 ? 1 : 0) : 0;
      const kept = digits.some((_, i) => same(i)), k = old ? 1 - ramp(t, 0.02, 0.16) : pop(t, NEW, 0.42) * (1 + beat);
      // Nothing stays: the whole number comes and goes as one thing, about its own middle.
      this.big.set(shown, NUMBER.h, kept ? Array.from({ length: count }, (_, i) => (same(i) ? 1 : k)) : null);
      const all = kept ? 1 : Math.max(0.001, k);
      this.big.group.scale.setScalar(all);
      const mid = count === 3 ? NUMBER.x3 : NUMBER.x;
      this.big.group.position.set(mid, NUMBER.y + 0.5 * NUMBER.h * (1 - all) + 0.05 * during(t, NEW + 0.3, NEW + 0.75, 0.22), NUMBER.z);
      this.big.group.rotation.y = 0.05 * Math.sin(T * 0.9);
    }

    /* The small numbers over the next five stones, or the two an opening names. */
    this.row.forEach((w, i) => {
      w.group.visible = false;
      w.card.visible = now.kind !== 'o';
      if (now.kind === 'h') {
        const a = five(i), k = pop(t, a, 0.34);
        if (k < 0.01) return;
        w.group.visible = true;
        w.set(n + i, FIVE.h, null, true);
        w.group.position.set(FIVE.x + (i - 2) * FIVE.step, FIVE.y + 0.05 * during(t, a + 0.1, a + 0.5, 0.2), STONE.z - 0.05);
        w.group.scale.setScalar(k);
      } else if (now.kind === 'o' && i < 2) {
        const a = (OPENING[n]?.[lang] ?? OPENING[n]?.en ?? [0.6, 1.6])[i], k = pop(t, a, 0.4);
        if (k < 0.01) return;
        w.group.visible = true;
        w.set(i ? now.to : n, 0.7);
        w.group.position.set(i ? 0.88 : -0.58, 1.45, NUMBER.z);
        w.group.scale.setScalar(k);
      } else if (before?.kind === 'h' && t < 0.2) {
        w.group.visible = true;
        w.set(before.n + i, FIVE.h, null, true);
        w.group.position.set(FIVE.x + (i - 2) * FIVE.step, FIVE.y, STONE.z - 0.05);
        w.group.scale.setScalar(Math.max(0.001, 1 - ramp(t, 0, 0.18)));
      }
    });

    // Between the two of an opening, three little stones: there is a way from one to the other.
    this.steps3.visible = now.kind === 'o';
    if (now.kind === 'o') {
      const [a, b] = OPENING[n]?.[lang] ?? OPENING[n]?.en ?? [0.6, 1.6], mid = now.to === 100 ? 0.07 : 0.15;
      this.steps3.children.forEach((m, i) => {
        const at = a + 0.3 + ((b - a - 0.3) * i) / 3, k = pop(t, at, 0.3);
        m.visible = k > 0.01; m.scale.setScalar(Math.max(0.001, k));
        m.position.set(mid + (i - 1) * 0.1, 1.8 + 0.03 * Math.sin(T * 3 - i), NUMBER.z);
      });
    }

    this.layBeads(hop ? n : n - 1, t, hop, T);

    /* The gate at the end, and the petals of a feast. */
    const g = end ? pop(t, 0.5, 0.5) : 0;
    this.gate.visible = g > 0.01;
    this.gate.position.set(her * 1.1, LAWN.y, STONE.z - 0.27);
    this.gate.scale.set(g, g, g);
    this.scatter(feast ? t - 0.7 : -1, her, end);

    this.act(who, { t, T, h, gone, her, p, now, hop, n, feast, end, pz });
  },

  /** Petals come down round her on a ten; at a hundred over the whole page. */
  scatter(t, her, all) {
    this.petals.visible = t > 0;
    if (t <= 0) return;
    const o = this.dummy ??= new THREE.Object3D();
    for (let i = 0; i < this.PETALS; i += 1) {
      const start = rnd(i, 1) * (all ? 1.4 : 0.8), s = t - start, on = s > 0 && (all || i < 24);
      const y = 2.5 + rnd(i, 2) * 0.25 - s * (0.62 + 0.3 * rnd(i, 3));
      if (!on || y < LAWN.y) { o.scale.setScalar(0); } else {
        o.scale.setScalar(clamp01(s / 0.2));
        const across = all ? (rnd(i, 4) - 0.5) * 4.6 : her + (rnd(i, 4) - 0.5) * 1.3;
        o.position.set(across + 0.07 * Math.sin(s * 3 + i), y, (all ? -2.95 : -2.75) + rnd(i, 5) * 0.2);
        o.rotation.set(s * 2.6 + i, s * 1.7 + i * 2, i);
      }
      o.updateMatrix();
      this.petals.setMatrixAt(i, o.matrix);
    }
    this.petals.instanceMatrix.needsUpdate = true;
  },

  /** What she does: the hop, then a small thing of her own; a feast on a ten; a dance at a hundred. */
  act(who, { t, T, h, gone, her, p, now, hop, n, feast, end, pz }) {
    rest(who);
    const from = hop ? n - 1 : p, where = hop ? from + smooth(h) : p;
    const low = hop && n === 1 ? LAWN.y + 0.01 : STONE.top, ground = low + (STONE.top - low) * h;
    who.group.position.set(her + (where - p) * STONE.gap, ground, pz(where));
    const air = hop ? Math.sin(Math.PI * h) : 0;
    const eyes = (mouth) => look(who, (T + 0.8) % 3.4 < 0.13 ? 'shut' : 'open', mouth);
    const arm = (i, out, forward = 0.25, much = 1) => armPose(who, i, 0.22 + (out - 0.22) * much, forward * much);
    let lift = air * 0.17, turn = 0.2, squash = 0;
    if (hop) {
      turn = 0.2 + 0.55 * during(t, 0, 1.0, 0.25);
      squash = 0.09 * during(t, 0.55, 0.78, 0.1);
      if (h < 1) { arm(0, 1.5, 0.1, air); arm(1, 1.5, 0.1, air); }
    }
    eyes(hop && t < 1.1 ? 'laugh' : 'smile');
    gaze(who, hop && t > 0.9 && t < 2.2 ? 1 : 0, hop && t > 0.9 && t < 2.2 ? 0.8 : 0);

    if (now.kind === 'o') {
      // She waves, then shows the way along the path.
      const w = during(t, 0.3, 2.4, 0.3), way = ramp(t, 2.6, 3.0);
      arm(0, 2.35 + 0.28 * Math.sin(T * 8), 0.3, w);
      arm(1, 1.35, 0.35, way);
      turn = 0.1 + 0.5 * way;
      eyes(w > 0.3 ? 'laugh' : 'smile');
      gaze(who, way, 0);
    } else if (now.kind === 'h') {
      const way = ramp(t, 0.1, 0.45);
      arm(1, 1.95 + 0.08 * Math.sin(T * 5), 0.35, way);
      turn = 0.2 + 0.45 * way;
      who.head.rotation.x = -0.12 * way;
      gaze(who, way, 0.7 * way);
      lift += 0.04 * Math.abs(Math.sin(T * 5)) * during(t, 2.2, 3.4, 0.3);
    } else if (end) {
      const d = ramp(t, 1.0, 1.4);
      turn = turn * (1 - d) + 0.28 * Math.sin(T * 4) * d;
      lift += 0.11 * Math.abs(Math.sin(T * 5.5)) * d;
      who.body.rotation.z = 0.09 * Math.sin(T * 5.5) * d;
      arm(0, 2.3 + 0.35 * Math.sin(T * 5.5), 0.3, d); arm(1, 2.3 - 0.35 * Math.sin(T * 5.5), 0.3, d);
      eyes('laugh'); if (t > 1) look(who, 'happy', 'laugh');
    } else if (feast) {
      const d = during(t, 0.85, 3.2, 0.25), u = (t - 0.95) / 0.62;
      if (u > 0 && u < 3) lift += 0.3 * Math.abs(Math.sin(Math.PI * u)) * (1 - 0.22 * Math.floor(u));
      arm(0, 2.55 + 0.15 * Math.sin(T * 9), 0.25, d); arm(1, 2.55 - 0.15 * Math.sin(T * 9), 0.25, d);
      turn = 0.12;
      if (d > 0.3) look(who, 'happy', 'laugh');
    } else if (hop) {
      const d = during(t, 1.15, 2.9, 0.28);
      const kind = n % 5;
      if (kind === 1) { arm(1, 2.05, 0.2, d); who.head.rotation.y = 0.35 * d; } // there is the number
      else if (kind === 2) arm(0, 2.35 + 0.3 * Math.sin(T * 8), 0.3, d); // a wave
      else if (kind === 3) { // she claps
        const c = 0.5 + 0.5 * Math.sin(T * 12);
        for (const i of [0, 1]) { V.set((i ? 1 : -1) * (0.1 * c - 0.24), -0.35, 1).normalize(); who.arms[i].quaternion.slerp(Q2.setFromUnitVectors(DOWN, V), d); }
      } else if (kind === 4) { arm(0, 2.3, 0.3, d); arm(1, 2.3, 0.3, d); lift += 0.05 * Math.abs(Math.sin(T * 6)) * d; } // both hands up
      else { who.body.rotation.z = 0.08 * Math.sin(T * 5) * d; arm(0, 1.0, 0.1, d); arm(1, 1.0, 0.1, d); } // a sway
      if (d > 0.4) eyes('laugh');
    }
    who.body.position.y = lift;
    who.body.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
    who.group.rotation.y = turn;
  },

  remove() {
    const seen = new Set();
    this.root?.traverse((o) => {
      if (o.geometry) seen.add(o.geometry);
      for (const m of [o.material ?? []].flat()) if (m !== flatMaterial()) { if (m.map) seen.add(m.map); seen.add(m); }
      if (o.isInstancedMesh) seen.add(o);
    });
    for (const g of [this.plain, this.gold, ...(this.shapes ?? [])]) if (g) seen.add(g);
    for (const thing of seen) thing.dispose();
    this.ready = false;
    this.el.removeObject3D('mesh');
  },
});
