/**
 * The patterns lesson: a guessing game played on one long low shelf, close to
 * the child (tools/build/patterns.js, page app/stages/patternpage.json).
 *
 *   patternplay   the shelf, a built smiling girl at its left end who guesses,
 *                 and for each step the row of things she guesses about
 *
 * Every pattern is played in three beats, on the times of the voice in the
 * language the class hears (`TIMES`, from the pauses in the clips):
 *
 *   1  each thing hops onto the next place as it is named, left to right
 *   2  "What comes next?": the empty place glows, a big question mark floats
 *      over it, the girl puts a finger to her chin, and a ripple runs along
 *      the row
 *   3  the answer: the question mark pops, the right thing drops in with
 *      sparkles, she cheers, and the whole row hops in rhythm
 *
 * The first step rolls a line of red and blue balls past, again and again. The
 * growing pattern is stairs of toy blocks, built block by block. The last is a
 * marigold garland whose flowers light as they are named, and two beads in the
 * girl's hands: "Can you make a pattern?"
 *
 * Everything is a sum of the step's own clock (lesson-seconds.js): every
 * headset shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };
/** One hop of `high` metres beginning at second `at`. */
const hopOf = (t, at, high, long) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * Math.sin(Math.PI * u); };
const a3 = new THREE.Vector3();

const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3();

/**
 * The lesson is about colours, so its own things keep them: the page's film-like
 * tone curve, which pales a strong orange or yellow, is not put on them.
 */
let matte = null;
const flat = () => { matte ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, toneMapped: false }); return matte; };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flat());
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
const dye = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, toneMapped: false });

/* ---------------------------------------------------- light and dust -- */

let dotMap = null;
/** A soft round dot, bright in the middle and gone at the rim. */
function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  dotMap = new THREE.CanvasTexture(canvas);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}

/** A round of soft light (on a dark page) or of soft colour (on a pale one). */
function glow(color, { add = true } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softDot(), color, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}
/** Show a glow at a place, this big and this strong. */
function shine(s, x, y, z, size, strength) {
  s.visible = strength > 0.002 && size > 0.002;
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  s.material.opacity = clamp01(strength);
}

/* ---------------------------------------------------------- the children -- */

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
 * body in a frock, two arms that bend at the elbow. About 1.05 m
 * tall before `size`. Its group's place is the ground under
 * its feet; it faces the child.
 */
function child({ girl, skin, hair, size, seed }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye('#ffffff'), trim = dye('#ffffff');

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: girl ? skin : '#fff6e6', shade: [0.86, 1.02] },
    { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: girl ? '#f2a51a' : '#8a5230' },
  ])));

  // Clothes: a frock, or a kurta.
  const top = girl ? [
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.098, 0.158, 0.37, 24), matrix: place(0, 0.405, 0) },
    { geometry: new THREE.SphereGeometry(0.1, 18, 10), matrix: place(0, 0.586, 0, { sy: 0.44 }) },
  ];
  body.add(dyed(top, cloth));
  const edge = girl ? [
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.155, 0.161, 0.04, 24, 1, true), matrix: place(0, 0.24, 0) },
    { geometry: new THREE.BoxGeometry(0.026, 0.17, 0.012), matrix: place(0, 0.5, 0.113, { rx: -0.16 }) },
    ...[0, 1, 2].map((i) => ({ geometry: new THREE.SphereGeometry(0.013, 8, 6), matrix: place(0, 0.45 + i * 0.05, 0.127 - i * 0.008) })),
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
  if (girl) {
    // A parting, two bunches high at the sides, a red ribbon on each.
    for (const s of [-1, 1]) {
      locks.push({ geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ffc928' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ffc928' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ffc928' });
    }
  } else {
    // Short hair, brushed to one side, a tuft at the crown.
    locks.push({ geometry: new THREE.SphereGeometry(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
  }
  skull.add(solid(locks));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));

  // Arms that bend: an upper arm in its sleeve, and a forearm with a hand and one pointing finger.
  const arms = [-1, 1].map((s) => {
    const upper = new THREE.Group(), fore = new THREE.Group();
    upper.position.set(s * 0.118, 0.558, 0);
    upper.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.045, 0.08, 4, 10), matrix: place(0, -0.05, 0) }], cloth));
    upper.add(solid([{ geometry: new THREE.CapsuleGeometry(0.034, 0.08, 4, 10), matrix: place(0, -0.11, 0), color: skin, shade: [0.9, 1.02] }]));
    fore.add(solid([
      { geometry: new THREE.CapsuleGeometry(0.033, 0.12, 4, 10), matrix: place(0, -0.07, 0), color: skin, shade: [0.94, 1.02] },
      { geometry: new THREE.SphereGeometry(0.047, 12, 10), matrix: place(0, -0.165, 0), color: skin },
    ]));
    const finger = solid([{ geometry: new THREE.CapsuleGeometry(0.0145, 0.05, 3, 8), matrix: place(0, -0.225, 0), color: skin }]);
    finger.visible = false;
    fore.add(finger);
    body.add(upper, fore);
    return { upper, fore, finger, s };
  });

  const who = { group: g, body, head, face: f, arms, cloth, trim, size, seed, girl };
  look(who, 'open', 'smile');
  return who;
}

/** The two lengths of an arm: shoulder to elbow, elbow to the middle of the hand. */
const ARM = { upper: 0.15, fore: 0.165 };
const EL = new THREE.Vector3(), POLE = new THREE.Vector3();
/** Put a hand at a place in the body's own measure; the elbow bends towards `pole`. */
function handAt(who, i, x, y, z, pole = [0.9, -0.7, 0]) {
  const { upper, fore, s } = who.arms[i];
  V.set(x, y, z).sub(upper.position);
  const far = Math.min(V.length(), (ARM.upper + ARM.fore) * 0.999);
  V.normalize();
  const along = (far * far + ARM.upper ** 2 - ARM.fore ** 2) / (2 * far);
  const out = Math.sqrt(Math.max(0, ARM.upper ** 2 - along ** 2));
  POLE.set(pole[0] * s, pole[1], pole[2]).addScaledVector(V, -(pole[0] * s * V.x + pole[1] * V.y + pole[2] * V.z)).normalize();
  EL.copy(V).multiplyScalar(along).addScaledVector(POLE, out);
  P.copy(V).multiplyScalar(far).sub(EL).normalize();
  upper.quaternion.setFromUnitVectors(DOWN, W.copy(EL).normalize());
  fore.position.copy(upper.position).add(EL);
  fore.quaternion.setFromUnitVectors(DOWN, P);
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward`. */
function armPose(who, i, out, forward = 0) {
  const { upper, s } = who.arms[i];
  V.set(s * Math.sin(out), -Math.cos(out), forward).normalize().multiplyScalar(0.3).add(upper.position);
  handAt(who, i, V.x, V.y, V.z);
}

/* ------------------------------------------------------------ the things -- */

/** Shiny as painted wood or plastic: the toys. */
let glossy = null;
const gloss = () => { glossy ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, side: THREE.DoubleSide, toneMapped: false }); return glossy; };
function toy(parts, material = gloss()) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const ball = (r, across = 16, up = 12) => new THREE.SphereGeometry(r, across, up);
const lathe = (points, across = 32) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), across);
/** A tube along `curve`, `radius(u)` thick. */
function tube(curve, radius, steps = 24, sides = 12) {
  const geometry = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const p = geometry.getAttribute('position'), c = new THREE.Vector3();
  for (let i = 0; i <= steps; i += 1) {
    curve.getPointAt(i / steps, c);
    const r = radius(i / steps);
    for (let j = 0; j <= sides; j += 1) {
      const n = i * (sides + 1) + j;
      p.setXYZ(n, c.x + (p.getX(n) - c.x) * r, c.y + (p.getY(n) - c.y) * r, c.z + (p.getZ(n) - c.z) * r);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}
const curveOf = (points) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
/** A flat shape made thick, its edges rounded. It lies in the picture's plane, its middle at z = 0. */
function thick(shape, deep, round = 0.02, steps = 3) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: deep - round * 2, bevelEnabled: true, bevelSize: round, bevelThickness: round, bevelSegments: steps, curveSegments: 14 });
  geometry.translate(0, 0, -(deep / 2 - round));
  return geometry;
}
/** A rounded rectangle, `w` by `h`, its middle at the origin. */
function plate(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

const RED = '#e3201b', BLUE = '#1763e0', ORANGE = '#ff8200', YELLOW = '#ffd000';

/** A ball of one plain colour with two thin white bands, so it is seen to roll. Its middle is BALL above its place. */
const BALL = 0.262;
function ballOf(color) {
  const group = new THREE.Group(), turn = new THREE.Group();
  turn.position.y = BALL;
  turn.add(toy([
    { geometry: ball(BALL, 32, 22), color, shade: [0.8, 1.08] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(BALL * 0.966, 0.011, 6, 40), matrix: place(0, s * BALL * 0.26, 0, { rx: Math.PI / 2 }), color: '#ffffff' })),
  ]));
  turn.rotation.z = 0.4;
  group.add(turn);
  group.userData.turn = turn;
  return group;
}

/** A clay flower pot `h` tall: the big and the small one are the same pot. */
function potOf(h) {
  const group = new THREE.Group();
  const clay = '#d9683a', dark = '#7c3519';
  const parts = [
    { geometry: lathe([[0, 0], [0.27, 0], [0.29, 0.02], [0.375, 0.7], [0.375, 0.72]], 36), color: clay, shade: [0.78, 1.06] },
    { geometry: lathe([[0.36, 0.7], [0.43, 0.7], [0.45, 0.72], [0.45, 0.97], [0.43, 1], [0.385, 1], [0.375, 0.97], [0.34, 0.75]], 36), color: '#e87b48', shade: [0.86, 1.06] },
    { geometry: new THREE.CircleGeometry(0.36, 30), matrix: place(0, 0.86, 0, { rx: -Math.PI / 2 }), color: dark },
  ];
  // A painted line of white dots round its middle.
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * TAU;
    parts.push({ geometry: ball(0.034, 10, 8), matrix: place(Math.sin(a) * 0.335, 0.4, Math.cos(a) * 0.335), color: '#fff4dc' });
  }
  const mesh = toy(parts, flat());
  mesh.scale.set(h * 0.93, h, h * 0.93);
  group.add(mesh);
  return group;
}

function appleOf() {
  const group = new THREE.Group();
  const outline = new THREE.SplineCurve([[0.001, 0.045], [0.09, 0.012], [0.17, 0.05], [0.245, 0.17], [0.262, 0.29], [0.215, 0.405], [0.12, 0.445], [0.045, 0.41], [0.001, 0.37]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(26);
  outline.forEach((p) => { p.x = Math.max(0, p.x); });
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.07, 0.085, 0.2, 0.05); leaf.quadraticCurveTo(0.12, -0.06, 0, 0);
  group.add(toy([
    { geometry: new THREE.LatheGeometry(outline, 34), color: '#e01f26', shade: [0.76, 1.08] },
    { geometry: tube(curveOf([[0, 0.36, 0], [0.005, 0.47, 0], [0.035, 0.56, 0]]), (u) => 0.016 + 0.007 * u, 8, 8), color: '#6b3f1d' },
    { geometry: new THREE.ShapeGeometry(leaf, 10), matrix: place(0.015, 0.47, 0.012, { rz: 0.3 }), color: '#37a63c' },
  ]));
  return group;
}

function bananaOf() {
  const group = new THREE.Group();
  // A crescent on its back, one end lifted: about as tall as it is wide.
  const points = [];
  for (let i = 0; i <= 10; i += 1) { const a = -2.65 + (i / 10) * 2.2; points.push([Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0]); }
  const curve = curveOf(points);
  const fat = (u) => 0.026 + 0.082 * Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * u)), 0.62);
  const a = points[0], b = points[10];
  const mesh = toy([
    { geometry: tube(curve, fat, 30, 7), color: '#ffcf0a', shade: [0.78, 1.06] },
    { geometry: ball(0.036, 10, 8), matrix: place(a[0], a[1], 0), color: '#6b4a1a' },
    { geometry: tube(curveOf([[b[0], b[1] - 0.01, 0], [b[0] + 0.012, b[1] + 0.05, 0], [b[0] - 0.005, b[1] + 0.1, 0]]), () => 0.029, 6, 8), color: '#9a8a22' },
    { geometry: ball(0.033, 10, 8), matrix: place(b[0] - 0.005, b[1] + 0.1, 0), color: '#6b4a1a' },
  ]);
  mesh.rotation.z = 0.62;
  mesh.scale.setScalar(0.92);
  mesh.position.set(-0.075, 0.392, 0);
  group.add(mesh);
  return group;
}

/** Petals in rings round a middle, the whole flower facing +z. `rings`: [how many, how far out, long, wide, lifted]. */
function petals(rings, colors) {
  return rings.flatMap(([n, out, long, wide, z, tilt], k) => Array.from({ length: n }, (_, i) => {
    const a = ((i + (k % 2) * 0.5) / n) * TAU;
    return { geometry: ball(1, 10, 7), matrix: place(Math.cos(a) * out, Math.sin(a) * out, z, { rz: a, sx: long, sy: wide, sz: 0.026 + 0.004 * k }), color: colors[k], shade: [0.88, 1.06] };
  }));
}
/** A flower on a short stem: the orange and the red one differ in nothing but colour. */
function flowerOf([outer, inner, heart]) {
  const group = new THREE.Group(), head = new THREE.Group();
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.08, 0.1, 0.23, 0.07); leaf.quadraticCurveTo(0.14, -0.05, 0, 0);
  group.add(toy([
    { geometry: tube(curveOf([[0, 0, 0], [0.012, 0.13, 0], [0, 0.4, 0]]), () => 0.022, 8, 8), color: '#3c9a3c' },
    { geometry: new THREE.ShapeGeometry(leaf, 10), matrix: place(0, 0.05, 0.02, { rz: 0.2 }), color: '#43ad45' },
    { geometry: new THREE.ShapeGeometry(leaf, 10), matrix: place(0, 0.05, 0.02, { ry: Math.PI, rz: 0.2 }), color: '#43ad45' },
    { geometry: ball(0.11, 16, 8), matrix: place(0, 0, 0, { sy: 0.32 }), color: '#3c9a3c', shade: [0.85, 1.05] },
  ], flat()));
  head.position.set(0, 0.42, 0.04);
  head.rotation.x = -0.06;
  head.add(toy([
    ...petals([[11, 0.15, 0.092, 0.048, 0, 0], [9, 0.092, 0.08, 0.044, 0.03, 0]], [outer, inner]),
    { geometry: ball(0.066, 18, 12), matrix: place(0, 0, 0.05, { sz: 0.6 }), color: heart },
  ], flat()));
  group.add(head);
  return group;
}
const FLOWER = { orange: ['#ff7a00', '#ff9320', '#8a3c08'], red: ['#d6101c', '#ee2b33', '#7a0a14'] };

function teddyOf() {
  const group = new THREE.Group();
  const fur = '#a9652f', pale = '#f0cf9c', dark = '#2b170c';
  const mesh = toy([
    { geometry: ball(0.175, 24, 16), matrix: place(0, 0.185, 0, { sy: 1.05 }), color: fur, shade: [0.84, 1.05] },
    { geometry: ball(0.12, 20, 14), matrix: place(0, 0.185, 0.085, { sz: 0.85 }), color: pale },
    { geometry: ball(0.165, 26, 18), matrix: place(0, 0.455, 0.01, { sx: 1.08, sy: 0.96 }), color: fur, shade: [0.86, 1.06] },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.062, 14, 10), matrix: place(s * 0.13, 0.585, -0.01, { sz: 0.6 }), color: fur },
      { geometry: ball(0.038, 12, 8), matrix: place(s * 0.13, 0.583, 0.022, { sz: 0.5 }), color: pale },
      { geometry: ball(0.066, 14, 10), matrix: place(s * 0.185, 0.245, 0.05, { sy: 1.5, rz: s * 0.7 }), color: fur, shade: [0.88, 1.04] },
      { geometry: ball(0.082, 16, 12), matrix: place(s * 0.135, 0.075, 0.14, { sz: 1.25 }), color: fur, shade: [0.85, 1.04] },
      { geometry: ball(0.052, 14, 8), matrix: place(s * 0.14, 0.08, 0.232, { sz: 0.35 }), color: pale },
      { geometry: ball(0.023, 12, 8), matrix: place(s * 0.062, 0.488, 0.156), color: dark },
      { geometry: ball(0.008, 6, 5), matrix: place(s * 0.062 + 0.008, 0.498, 0.176), color: '#ffffff' },
    ]),
    { geometry: ball(0.072, 18, 12), matrix: place(0, 0.418, 0.14, { sy: 0.8, sz: 0.65 }), color: pale },
    { geometry: ball(0.025, 12, 8), matrix: place(0, 0.443, 0.183, { sy: 0.75 }), color: dark },
    { geometry: new THREE.TorusGeometry(0.03, 0.006, 5, 14, Math.PI), matrix: place(0, 0.418, 0.186, { rz: Math.PI }), color: dark },
  ], flat());
  group.add(mesh);
  return group;
}

function carOf() {
  const group = new THREE.Group(), body = new THREE.Group();
  const roof = new THREE.Shape();
  roof.moveTo(-0.2, 0.24); roof.quadraticCurveTo(-0.18, 0.42, -0.1, 0.425); roof.lineTo(0.05, 0.425); roof.quadraticCurveTo(0.12, 0.42, 0.18, 0.24); roof.closePath();
  const side = (x0, x1, x2, x3) => { const s = new THREE.Shape(); s.moveTo(x0, 0.265); s.lineTo(x1, 0.385); s.lineTo(x2, 0.385); s.lineTo(x3, 0.265); s.closePath(); return new THREE.ShapeGeometry(s); };
  const glass = '#bfe6ff', red = '#e2231f';
  body.add(toy([
    { geometry: thick(plate(0.5, 0.15, 0.07), 0.32, 0.025), matrix: place(0, 0.185, 0), color: red, shade: [0.8, 1.05] },
    { geometry: thick(roof, 0.27, 0.02), color: red, shade: [0.95, 1.08] },
    ...[-1, 1].flatMap((s) => [
      { geometry: side(-0.165, -0.115, -0.025, -0.025), matrix: place(0, 0, s * 0.137), color: glass },
      { geometry: side(0.005, 0.005, 0.07, 0.135), matrix: place(0, 0, s * 0.137), color: glass },
      ...[-0.145, 0.15].flatMap((x) => [
        { geometry: new THREE.CylinderGeometry(0.088, 0.088, 0.06, 22), matrix: place(x, 0.088, s * 0.145, { rx: Math.PI / 2 }), color: '#2b2b33' },
        { geometry: new THREE.CylinderGeometry(0.045, 0.045, 0.066, 16), matrix: place(x, 0.088, s * 0.146, { rx: Math.PI / 2 }), color: '#ffd23c' },
      ]),
      { geometry: ball(0.034, 12, 8), matrix: place(0.268, 0.205, s * 0.09, { sx: 0.5 }), color: '#fff3b8' },
    ]),
    { geometry: new THREE.PlaneGeometry(0.2, 0.11).rotateY(Math.PI / 2).rotateZ(0.36), matrix: place(0.171, 0.33, 0), color: glass },
  ]));
  body.scale.setScalar(0.94);
  body.rotation.y = -0.42;
  group.add(body);
  return group;
}

function duckOf() {
  const group = new THREE.Group();
  const y = '#ffd21a';
  const mesh = toy([
    { geometry: ball(0.2, 26, 18), matrix: place(-0.02, 0.165, 0, { sx: 1.2, sy: 0.82, sz: 0.95 }), color: y, shade: [0.82, 1.05] },
    { geometry: new THREE.ConeGeometry(0.095, 0.19, 14), matrix: place(-0.235, 0.255, 0, { rz: 0.85, sz: 0.75 }), color: y },
    { geometry: ball(0.148, 24, 18), matrix: place(0.09, 0.425, 0), color: y, shade: [0.88, 1.05] },
    { geometry: ball(0.045, 12, 8), matrix: place(0.06, 0.565, 0, { sy: 1.2, rz: 0.5 }), color: y },
    { geometry: ball(0.072, 16, 10), matrix: place(0.235, 0.405, 0, { sx: 1.15, sy: 0.34, sz: 1.05 }), color: '#ff7f11' },
    { geometry: ball(0.058, 14, 8), matrix: place(0.225, 0.378, 0, { sx: 1.05, sy: 0.32 }), color: '#e8650a' },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.027, 12, 8), matrix: place(0.165, 0.465, s * 0.102), color: '#22140e' },
      { geometry: ball(0.009, 6, 5), matrix: place(0.178, 0.478, s * 0.124), color: '#ffffff' },
      { geometry: ball(0.11, 16, 10), matrix: place(-0.05, 0.19, s * 0.165, { sx: 1.15, sy: 0.7, sz: 0.45, rz: 0.2 }), color: '#ffbf0a', shade: [0.9, 1.05] },
    ]),
  ]);
  mesh.rotation.y = -0.62;
  mesh.scale.setScalar(0.94);
  mesh.position.x = 0.05;
  group.add(mesh);
  return group;
}

/** The question mark: one fat round stroke and a dot, as a toy. Its place is its middle. */
function questionMark() {
  const curve = curveOf([[-0.135, 0.13, 0], [-0.105, 0.225, 0], [0, 0.272, 0], [0.112, 0.225, 0], [0.135, 0.125, 0], [0.07, 0.035, 0], [0.006, -0.03, 0], [0, -0.105, 0]]);
  const color = '#e6247f', shade = [0.86, 1.06];
  return toy([
    { geometry: tube(curve, () => 0.046, 36, 12), color, shade },
    { geometry: ball(0.046, 14, 10), matrix: place(-0.135, 0.13, 0), color },
    { geometry: ball(0.046, 14, 10), matrix: place(0, -0.105, 0), color },
    { geometry: ball(0.056, 16, 12), matrix: place(0, -0.222, 0), color },
  ]);
}

/** One marigold of the garland, `r` in radius, facing the child: ring over ring of small petals. */
function marigold(r, [deep, mid, pale]) {
  const flower = toy([
    ...petals([[14, 0.76, 0.26, 0.17, 0, 0], [12, 0.56, 0.24, 0.16, 0.13, 0], [9, 0.36, 0.22, 0.15, 0.25, 0], [5, 0.15, 0.17, 0.13, 0.35, 0]], [deep, mid, mid, pale])
      .map((p) => { p.matrix.multiply(new THREE.Matrix4().makeScale(1, 1, 4.6)); return p; }),
    { geometry: ball(0.6, 14, 10), matrix: place(0, 0, 0, { sz: 0.4 }), color: deep },
  ], flat());
  flower.scale.setScalar(r);
  const group = new THREE.Group();
  group.add(flower);
  return group;
}
const GOLD = { orange: ['#f56a00', '#ff8412', '#ff9d2e'], yellow: ['#f5b800', '#ffd10f', '#ffe14d'] };

let starMap = null;
/** A little four-pointed star of light. */
function sparkle(color) {
  if (!starMap) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU, r = i % 2 ? 8 : 31; ctx.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    ctx.fill();
    starMap = new THREE.CanvasTexture(canvas);
    starMap.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starMap, color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}

/* ------------------------------------------------------------- the times -- */

/** The language the class is hearing: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/**
 * When each word is said, in seconds of its step, from the pauses in the
 * clips. `named`: the things of the row; `ask`: "What comes next?"; `answer`:
 * the thing that comes. The clips are fixed: record one again and its line
 * here must be measured again.
 */
const TIMES = {
  hello: { en: { rolls: 3.6, again: 4.4 }, hi: { rolls: 3.2, again: 3.6 }, mr: { rolls: 4.2, again: 4.9 }, or: { rolls: 4.8, again: 5.4 } },
  balls: {
    en: { named: [0.43, 1.21, 2.22, 3.2, 4.32], ask: 5.43, answer: 6.53 },
    hi: { named: [0.31, 1.33, 2.34, 3.24, 4.22], ask: 5.45, answer: 6.92 },
    mr: { named: [0.21, 1.42, 2.67, 3.86, 5.13], ask: 6.53, answer: 7.66 },
    or: { named: [0.32, 1.55, 2.71, 3.76, 4.95], ask: 6.22, answer: 7.69 },
  },
  pots: {
    en: { named: [0.42, 1.26, 2.25, 3.13, 4.16], ask: 5.35, answer: 6.38 },
    hi: { named: [0.21, 1.27, 2.29, 3.2, 4.37], ask: 5.48, answer: 7.15 },
    mr: { named: [0.2, 1.51, 2.83, 4.08, 5.29], ask: 6.86, answer: 8.65 },
    or: { named: [0.32, 1.37, 2.12, 3.19, 3.86], ask: 5.05, answer: 6.18 },
  },
  fruit: {
    en: { named: [0.42, 0.88, 1.57, 2.08, 2.76], ask: 3.53, answer: 4.63 },
    hi: { named: [0.27, 1.05, 1.71, 2.51, 3.01], ask: 3.87, answer: 5.16 },
    mr: { named: [0.21, 1.51, 2.42, 3.75, 4.54], ask: 5.92, answer: 7.76 },
    or: { named: [0.31, 1.09, 1.9, 2.4, 3.12], ask: 3.92, answer: 5.0 },
  },
  flowers: {
    en: { named: [0.46, 1.23, 1.6, 2.15, 2.82], ask: 3.42, answer: 4.6 },
    hi: { named: [0.31, 1.17, 1.79, 2.39, 3.17], ask: 3.93, answer: 5.33 },
    mr: { named: [0.2, 1.19, 2.09, 3.03, 3.93], ask: 4.82, answer: 6.46 },
    or: { named: [0.33, 0.78, 1.44, 2.27, 3.0], ask: 3.75, answer: 5.07 },
  },
  toys: {
    en: { named: [0.46, 1.05, 1.68, 2.25, 3.08], ask: 3.6, answer: 4.78 },
    hi: { named: [0.21, 0.92, 1.56, 2.57, 3.26], ask: 4.26, answer: 5.36 },
    mr: { named: [0.2, 0.89, 1.68, 2.48, 3.17], ask: 3.75, answer: 4.95 },
    or: { named: [0.32, 0.93, 1.52, 2.1, 2.64], ask: 3.45, answer: 4.48 },
  },
  // `grows`: "This pattern grows." The English clip stops before it says so; the stairs light then all the same.
  blocks: {
    en: { named: [0.44, 1.58, 2.4, 3.29], ask: 4.62, answer: 5.87, grows: 7.5 },
    hi: { named: [0.32, 1.22, 2.06, 3.0], ask: 4.39, answer: 6.19, grows: 8.2 },
    mr: { named: [0.31, 1.36, 2.7, 3.89], ask: 5.42, answer: 7.2, grows: 8.7 },
    or: { named: [0.32, 1.59, 2.86, 3.8], ask: 5.38, answer: 7.07, grows: 9.0 },
  },
  garland: {
    en: { named: [3.47, 4.13, 4.7, 5.23], ask: 5.89 },
    hi: { named: [2.58, 3.44, 4.09, 4.88], ask: 6.29 },
    mr: { named: [2.88, 3.61, 4.52, 5.46], ask: 7.53 },
    or: { named: [3.06, 3.99, 4.77, 5.36], ask: 6.68 },
  },
};

/** The step's act, in order, and how long each step is (tools/build/patterns.js has the same lengths). */
const ACTS = ['hello', 'balls', 'pots', 'fruit', 'flowers', 'toys', 'blocks', 'garland'];

/* ------------------------------------------------------------- the place -- */

/** Where the things stand along the shelf, metres from the picture's middle. */
const even = (n, gap, middle) => Array.from({ length: n }, (_, i) => middle + (i - (n - 1) / 2) * gap);
const MIDDLE = 0.2;
const THREES = [-1.39, -0.86, -0.33, 0.33, 0.86, 1.39].map((x) => x + MIDDLE);
const PLACES = {
  balls: even(6, 0.56, MIDDLE), pots: even(6, 0.56, MIDDLE), fruit: even(6, 0.56, MIDDLE),
  flowers: THREES, toys: THREES, blocks: even(5, 0.6, MIDDLE + 0.05),
};
/** What is in the row: which thing each of the six is. */
const ROWS = {
  balls: ['red', 'blue', 'red', 'blue', 'red', 'blue'],
  pots: ['big', 'small', 'big', 'small', 'big', 'small'],
  fruit: ['apple', 'banana', 'apple', 'banana', 'apple', 'banana'],
  flowers: ['orangeFlower', 'redFlower', 'redFlower', 'orangeFlower', 'redFlower', 'redFlower'],
  toys: ['teddy', 'car', 'duck', 'teddy', 'car', 'duck'],
};
const MAKE = {
  red: () => ballOf(RED), blue: () => ballOf(BLUE), big: () => potOf(0.62), small: () => potOf(0.31),
  apple: appleOf, banana: bananaOf, orangeFlower: () => flowerOf(FLOWER.orange), redFlower: () => flowerOf(FLOWER.red),
  teddy: teddyOf, car: carOf, duck: duckOf,
};
const BLOCK = 0.255;
const BLOCKS = ['#e3201b', '#ff9a00', '#ffd000', '#2fa84a', '#1763e0'];
const GIRL = { x: -1.98, z: -0.06, size: 1.2, turn: 0.5 };
/** The garland: nine flowers on a string between two posts. */
const STRING = { from: -1.02, to: 1.62, top: 1.2, sag: 0.68, count: 9, r: 0.205 };
/** How long a clip's row takes to hop once in rhythm, thing by thing. */
const RHYTHM = 0.3;

AFRAME.registerComponent('patternplay', {
  schema: {
    /** How high the top of the shelf is; the object stands there. */
    top: { type: 'number', default: 0.6 },
  },

  init() {
    const root = this.root = new THREE.Group();
    const { top } = this.data;

    // The shelf: one long low bench with round ends, and a flat round pad for every place.
    const bench = (w, d, h, color, y) => ({ geometry: thick(plate(w, d, d / 2 - 0.001), h, 0.015), matrix: place(-0.2, y - h / 2, 0.04, { rx: -Math.PI / 2 }), color, shade: [0.95, 1.02] });
    const shelf = toy([bench(4.65, 0.8, 0.055, '#f1eadf', 0), bench(4.5, 0.68, top - 0.055, '#f3dcb4', -0.055)], flat());
    shelf.userData.receiveShadow = true;
    root.add(shelf);
    this.pads = Array.from({ length: 6 }, () => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.235, 0.016, 40), new THREE.MeshStandardMaterial({ color: '#ecd2a2', roughness: 0.9, toneMapped: false, emissive: '#ffb300', emissiveIntensity: 0 }));
      pad.userData.castShadow = false;
      pad.userData.receiveShadow = true;
      root.add(pad);
      return pad;
    });

    // The guesser.
    this.girl = child({ girl: true, skin: '#e2a274', hair: '#20130d', size: GIRL.size, seed: 0.4 });
    this.girl.cloth.color.set('#7d4fd0');
    this.girl.trim.color.set('#ffd23c');
    root.add(this.girl.group);

    // Each row of six.
    this.rows = {};
    for (const [act, kinds] of Object.entries(ROWS)) {
      const group = new THREE.Group();
      this.rows[act] = kinds.map((kind) => { const thing = MAKE[kind](); group.add(thing); return thing; });
      this.rows[act].group = group;
      root.add(group);
    }

    // The stairs: tower n is n blocks, each level its own colour, so every tower is the one before and one more.
    this.stairs = new THREE.Group();
    const cube = thick(plate(BLOCK - 0.03, BLOCK - 0.03, 0.02), BLOCK - 0.004, 0.015, 2);
    const paints = BLOCKS.map((color) => mergeParts([{ geometry: cube, color, shade: [0.86, 1.05] }]));
    this.towers = [1, 2, 3, 4, 5].map((n) => {
      const tower = Array.from({ length: n }, (_, i) => {
        const mesh = new THREE.Mesh(paints[i], gloss());
        mesh.userData.castShadow = true;
        this.stairs.add(mesh);
        return mesh;
      });
      return tower;
    });
    root.add(this.stairs);

    // The balls that roll by.
    this.rolling = Array.from({ length: 8 }, (_, i) => { const b = ballOf(i % 2 ? BLUE : RED); root.add(b); return b; });

    // The garland, its string, its two posts.
    this.garland = new THREE.Group();
    const { from, to, top: high, sag, count, r } = STRING;
    const hang = (u) => [from + (to - from) * u, high - sag * 4 * u * (1 - u), 0.02];
    this.garland.add(toy([
      { geometry: tube(curveOf(Array.from({ length: 13 }, (_, i) => hang(i / 12))), () => 0.009, 40, 6), color: '#3c8f3c' },
      ...[from, to].flatMap((x) => [
        { geometry: new THREE.CylinderGeometry(0.022, 0.026, high + 0.03, 14), matrix: place(x, (high + 0.03) / 2, 0), color: '#e9c48a' },
        { geometry: ball(0.045, 16, 12), matrix: place(x, high + 0.05, 0), color: '#ffc928' },
        { geometry: new THREE.CylinderGeometry(0.1, 0.12, 0.03, 24), matrix: place(x, 0.015, 0), color: '#e9c48a' },
      ]),
    ], flat()));
    this.flowers = Array.from({ length: count }, (_, i) => {
      const flower = marigold(r, i % 2 ? GOLD.yellow : GOLD.orange);
      flower.position.set(...hang((i + 0.62) / (count + 0.24)));
      flower.position.z = 0.05;
      this.garland.add(flower);
      return flower;
    });
    root.add(this.garland);

    // The two beads she holds up.
    this.beads = [GOLD.orange[1], GOLD.yellow[1]].map((color) => {
      const bead = toy([{ geometry: ball(0.11, 24, 18), color, shade: [0.84, 1.06] }, { geometry: new THREE.TorusGeometry(0.034, 0.012, 8, 18), matrix: place(0, 0.104, 0, { rx: Math.PI / 2 }), color: '#fff4d0' }]);
      root.add(bead);
      return bead;
    });

    this.ask = questionMark();
    root.add(this.ask);
    this.askLight = glow('#fff2a8', { add: false });
    this.lights = Array.from({ length: 9 }, () => glow('#ffdf6b', { add: false }));
    this.sparks = Array.from({ length: 12 }, (_, i) => sparkle(['#ffae00', '#ff4f9a', '#ffc400'][i % 3]));
    root.add(this.askLight, ...this.lights, ...this.sparks);

    this.el.setObject3D('mesh', root);
  },

  /** Stand a thing on its place: it hops in from the left as it is named, lands a little squashed, and then hops when told. */
  stand(thing, x, t, at, jump = 0, high = 0.42) {
    const u = (t - (at - 0.1)) / 0.32;
    thing.visible = u > 0;
    if (u <= 0) return;
    const k = clamp01(u), after = (t - (at + 0.22)) / 0.34;
    const small = 0.35 + 0.65 * smooth(k * 1.5);
    const squash = after > 0 && after < 1 ? 0.14 * Math.sin(after * Math.PI * 2) * (1 - after) : 0;
    thing.position.set(x - 0.3 * (1 - k), 0.012 + high * (1 - k * k) * (0.55 + 0.45 * k) + jump, 0.02);
    thing.scale.set(small * (1 + squash * 0.7), small * (1 - squash), small * (1 + squash * 0.7));
  },

  /** Sparkles that fly out from a place at second `at`. */
  burst(x, y, z, t, at, wide = 0.42) {
    this.sparks.forEach((s, i) => {
      const u = (t - at) / (0.75 + 0.25 * ((i * 7) % 5) / 5);
      s.visible = u > 0 && u < 1;
      if (!s.visible) return;
      const a = (i / 12) * TAU + 0.3, far = wide * (0.45 + 0.75 * Math.sqrt(u));
      s.position.set(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.95 - 0.12 * u * u, z);
      const size = 0.26 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08)) * (i % 2 ? 1 : 0.7);
      s.scale.set(size, size, 1);
      s.material.rotation = u * 1.2 + i;
    });
  },

  /** The girl looks at a place on the shelf, `much` of the way. */
  watch(x, y, much = 1) {
    const g = this.girl, side = clamp01((x - GIRL.x) / 2.2);
    g.group.rotation.y = GIRL.turn + 0.12 * much;
    g.head.rotation.y = (0.16 + 0.24 * side) * much;
    g.head.rotation.x = -0.24 * clamp01((y - 0.35) / 0.8) * much;
    gaze(g, 0.9 * much, (y - 0.5) * 1.2);
  },

  tick() {
    if (!showing(this.el)) return;
    const act = ACTS[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds(), g = this.girl;
    const at = TIMES[act][spoken()] ?? TIMES[act].en;

    /* Put everything away; the act brings out what it needs. */
    for (const row of Object.values(this.rows)) row.group.visible = false;
    this.stairs.visible = act === 'blocks';
    this.garland.visible = act === 'garland';
    this.rolling.forEach((b) => { b.visible = false; });
    this.beads.forEach((b) => { b.visible = false; });
    this.sparks.forEach((s) => { s.visible = false; });
    this.lights.forEach((s) => { s.visible = false; });
    this.askLight.visible = false;
    this.ask.visible = false;

    /* The girl at rest. */
    g.group.position.set(GIRL.x, 0, GIRL.z);
    g.group.scale.setScalar(g.size);
    g.group.rotation.set(0, GIRL.turn, 0);
    g.body.position.set(0, 0.006 * Math.sin(T * 2), 0);
    g.head.rotation.set(0, 0, 0);
    g.arms.forEach((a, i) => { a.finger.visible = false; armPose(g, i, 0.24, 0.12); });
    gaze(g);
    const blink = (mouth = 'smile') => look(g, T % 3.7 < 0.12 ? 'shut' : 'open', mouth);
    blink();
    const cheer = (much) => { if (much > 0.01) g.arms.forEach((a, i) => armPose(g, i, 0.24 + much * (2.15 + 0.2 * Math.sin(T * 9 + i * 2)), 0.12 + 0.1 * much)); };
    const clap = (much, beat) => { if (much > 0.01) g.arms.forEach((a, i) => { const s = i ? 1 : -1, w = 0.045 + 0.1 * beat; handAt(g, i, s * (0.2 + (w - 0.2) * much), 0.3 + 0.2 * much, 0.1 + 0.17 * much, [0.9, -0.5, -0.2]); }); };
    const jumpBy = (high, speed) => { g.body.position.y += high * Math.abs(Math.sin(T * speed)); };

    /* The pads slide to the act's own places. */
    const spots = PLACES[act];
    this.pads.forEach((pad, i) => {
      pad.visible = Boolean(spots) && i < spots.length;
      if (!pad.visible) return;
      pad.position.set(spots[i], 0.006, 0.02);
      pad.scale.setScalar(pop(t, -0.2 + i * 0.03, 0.3));
      pad.material.emissiveIntensity = 0;
    });

    if (act === 'hello') this.hello(t, T, at, { blink, jumpBy });
    else if (act === 'garland') this.last(t, T, at, { blink, jumpBy });
    else this.guess(act, t, T, at, { blink, cheer, clap, jumpBy });
  },

  /** One guessing game: the row, the question, the answer. */
  guess(act, t, T, at, { blink, cheer, clap, jumpBy }) {
    const spots = PLACES[act], n = spots.length, last = n - 1, g = this.girl;
    const { named, ask, answer } = at;
    const grows = act === 'blocks';
    const landed = answer + (grows ? 0.75 : 0.22);
    // After the cheer the whole row hops in rhythm, twice if there is time.
    const rounds = grows ? [at.grows, at.grows + 1.9] : [landed + 1.15, landed + 1.15 + n * RHYTHM + 0.5];
    const beat = grows ? 0.27 : RHYTHM;
    const jump = (i) => hopOf(t, ask + 0.1 + i * 0.11, 0.09, 0.28) * (i < last ? 1 : 0)
      + rounds.reduce((sum, from) => sum + hopOf(t, from + i * beat, grows ? 0.06 : 0.13, 0.36), 0);
    const lit = (i) => Math.max(...rounds.map((from) => during(t, from + i * beat - 0.05, from + i * beat + 0.42, 0.14)));

    let newest = 0;
    named.forEach((s, i) => { if (t > s - 0.25) newest = i; });

    if (grows) {
      this.towers.forEach((tower, i) => {
        const from = i < 4 ? named[i] : answer, every = i < 4 ? 0.13 : 0.15;
        tower.forEach((block, j) => {
          const u = (t - (from - 0.08 + j * every)) / 0.24;
          block.visible = u > 0;
          const k = clamp01(u), up = 0.35 * (1 - k * k);
          block.position.set(spots[i], 0.014 + BLOCK * (j + 0.5) + up + (j === i ? jump(i) : 0), 0.02);
          block.scale.setScalar(0.5 + 0.5 * smooth(k * 1.6));
        });
        const l = lit(i);
        shine(this.lights[i], spots[i], BLOCK * (i + 0.5), -0.2, 0.95, 0.95 * l);
      });
    } else {
      const row = this.rows[act];
      row.group.visible = true;
      row.forEach((thing, i) => {
        this.stand(thing, spots[i], t, i < last ? named[i] : answer, jump(i), i < last ? 0.42 : 0.62);
        shine(this.lights[i], spots[i], 0.3, -0.25, 0.95, 0.75 * lit(i));
      });
    }

    // "What comes next?": the empty place glows and the question mark floats over it, until the answer comes.
    const asked = pop(t, ask - 0.1, 0.4), gone = 1 - clamp01((t - (answer - 0.22)) / 0.16);
    const mark = asked * gone, x = spots[last], y = 0.62;
    this.ask.visible = mark > 0.01;
    this.ask.position.set(x, y + 0.03 * Math.sin(T * 4), 0.05);
    this.ask.rotation.set(0, 0.3 * Math.sin(T * 2.2), 0.05 * Math.sin(T * 3));
    this.ask.scale.setScalar(Math.max(0.001, 1.08 * mark * (1 + 0.5 * (1 - gone))));
    const place = ramp(t, ask - 0.15, ask + 0.2) * (1 - ramp(t, landed + 0.3, landed + 0.9));
    shine(this.askLight, x, 0.42, -0.2, 1.15 + 0.06 * Math.sin(T * 5), 0.95 * place);
    this.pads[last].material.emissiveIntensity = place * (0.55 + 0.2 * Math.sin(T * 5));
    this.burst(x, grows ? BLOCK * 3.4 : 0.36, 0.2, t, landed - 0.03, grows ? 0.46 : 0.4);

    // The girl: she watches each one land, thinks, and is glad.
    if (t < ask - 0.1) {
      this.watch(spots[newest], 0.4);
      blink('smile');
      g.head.rotation.x += 0.09 * during(t, named[newest] + 0.12, named[newest] + 0.42, 0.14);
    } else if (t < landed + 0.05) {
      const k = ramp(t, ask - 0.1, ask + 0.22);
      this.watch(x, 0.75);
      g.head.rotation.z = -0.13 * k;
      // A finger to the chin: the hand comes up in front of her, under her face.
      const arm = g.arms[1], near = [0.085, 0.565, 0.235];
      handAt(g, 1, 0.19 + (near[0] - 0.19) * k, 0.28 + (near[1] - 0.28) * k, 0.06 + (near[2] - 0.06) * k + 0.08 * Math.sin(Math.PI * k), [0.25, -1, 0]);
      arm.finger.visible = k > 0.4;
      look(g, 'open', t > answer - 0.05 ? 'oh' : 'smile');
    } else {
      const glad = during(t, landed + 0.05, landed + 1.35, 0.22);
      const c = 1 - glad;
      this.watch(x, 0.4, 0.45 * c);
      if (glad > 0.02) { cheer(glad); jumpBy(0.07 * glad, 8); look(g, 'happy', 'laugh'); } else {
        // Then she claps the rhythm of the row.
        const from = rounds[t > rounds[1] - 0.2 ? 1 : 0], i = (t - from) / beat;
        const on = i > -0.4 && i < n + 0.3;
        clap(ramp(t, landed + 1.35, landed + 1.6), on ? Math.abs(Math.sin((i + 0.5) * Math.PI)) : 0.5 + 0.5 * Math.sin(T * 2));
        if (on) this.watch(spots[Math.max(0, Math.min(last, Math.floor(i)))], 0.4, 0.8);
        blink('laugh');
      }
    }
  },

  /** "A pattern goes on again and again": she sends balls along the shelf, red, blue, red, blue, and they keep coming. */
  hello(t, T, at, { blink, jumpBy }) {
    const g = this.girl, EVERY = 0.62, FIRST = -1.22, END = 1.72, SPEED = 0.58 / EVERY, LIFE = (END - FIRST) / SPEED;
    const start = at.rolls - 0.5;
    if (t < start) {
      const hi = during(t, 0.25, start - 0.2, 0.3);
      armPose(g, 1, 0.24 + hi * (2.1 + 0.3 * Math.sin(T * 8)), 0.12);
      g.head.rotation.z = 0.06 * Math.sin(T * 2.4);
      blink('laugh');
      jumpBy(0.035, 4);
    } else {
      const age = (t - start) % EVERY, push = Math.sin(Math.PI * clamp01(age / EVERY));
      this.watch(FIRST + 1.4, 0.35);
      handAt(g, 1, 0.24 + 0.08 * push, 0.4 - 0.05 * push, 0.12 + 0.03 * push);
      blink('laugh');
      jumpBy(0.02, 5);
    }
    const made = Math.floor((t - start) / EVERY);
    for (let i = Math.max(0, made - this.rolling.length + 1); i <= made; i += 1) {
      const b = this.rolling[i % this.rolling.length], age = t - start - i * EVERY;
      if (age < 0 || age > LIFE + 0.35) continue;
      const x = FIRST + SPEED * age, past = Math.max(0, age - LIFE) / 0.35;
      b.visible = true;
      b.position.set(x, 0.3 * (1 - ramp(age, 0, 0.22)) + 0.22 * Math.sin(Math.PI * past * 0.9), 0.02);
      b.scale.setScalar(Math.max(0.001, (0.25 + 0.75 * smooth(age / 0.22)) * (1 - smooth(past))));
      b.userData.turn.rotation.z = 0.4 - (x - FIRST) / BALL;
    }
  },

  /** "Patterns are everywhere!": the garland, its flowers lighting as they are named, and two beads for the class. */
  last(t, T, at, { blink, jumpBy }) {
    const g = this.girl, { named, ask } = at;
    this.garland.rotation.z = 0;
    // The first four light on their words, and the light goes on along the string in the same beat.
    const step = (named[3] - named[0]) / 3;
    const when = this.flowers.map((_, i) => (i < 4 ? named[i] : named[3] + (i - 3) * Math.min(step, 0.42)));
    let now = -1;
    this.flowers.forEach((f, i) => {
      const come = pop(t, 0.35 + i * 0.12, 0.35);
      const l = during(t, when[i] - 0.08, when[i] + (i < 4 ? Math.min(step, 0.7) : 0.5), 0.14);
      const again = during(t, ask + 2.6 + i * 0.2, ask + 3.1 + i * 0.2, 0.15);
      const k = Math.max(l, again);
      if (k > 0.5) now = i;
      f.visible = come > 0.01;
      f.scale.setScalar(Math.max(0.001, come * (1 + 0.26 * k)));
      f.position.z = 0.05 + 0.1 * k;
      f.rotation.z = 0.05 * Math.sin(T * 1.6 + i) + 0.3 * k;
      shine(this.lights[i], f.position.x, f.position.y, -0.1, 0.85, 0.9 * k);
      this.lights[i].material.color.set(i % 2 ? '#fff06a' : '#ffc06a');
    });
    const held = ramp(t, ask - 0.25, ask + 0.25);
    if (held < 0.02) {
      const f = this.flowers[Math.max(0, now)];
      this.watch(f.position.x, f.position.y);
      const open = during(t, 0.4, 2.0, 0.3);
      if (open > 0.02) { g.arms.forEach((a, i) => armPose(g, i, 0.24 + 1.5 * open, 0.4 * open)); look(g, 'happy', 'laugh'); } else {
        // She points along the string.
        const k = ramp(t, named[0] - 0.4, named[0]);
        handAt(g, 1, 0.19 + 0.21 * k, 0.28 + 0.36 * k, 0.06 + 0.1 * k);
        g.arms[1].finger.visible = k > 0.3;
        blink('smile');
      }
    } else {
      // Two beads, one in each hand, held out to the class.
      const lift = 0.02 * Math.sin(T * 4);
      g.group.rotation.y = GIRL.turn + 0.06;
      g.head.rotation.z = 0.07 * Math.sin(T * 2);
      blink('laugh');
      jumpBy(0.02 * held, 4);
      g.arms.forEach((a, i) => {
        const s = i ? 1 : -1;
        handAt(g, i, s * (0.19 - 0.02 * held), 0.28 + (0.15 + s * lift) * held, 0.06 + 0.17 * held, [0.9, -0.6, -0.3]);
      });
      g.group.updateMatrixWorld(true);
      this.beads.forEach((bead, i) => {
        a3.set(0, -0.2, 0);
        g.arms[i].fore.localToWorld(a3);
        this.root.worldToLocal(a3);
        bead.visible = true;
        bead.position.set(a3.x, a3.y + 0.1, a3.z + 0.05);
        bead.scale.setScalar(pop(t, ask - 0.2, 0.35) || 0.001);
      });
    }
  },

  remove() { this.el.removeObject3D('mesh'); },
});
