/**
 * "Tens and ones" as a little play with ice-cream sticks
 * (tools/build/tensones.js lays the lesson out; teeliyan-plan.js says where
 * things stand and when the voice says what).
 *
 *   teeliyan   a pale arch of light, one low wide stand close to the child
 *              with two soft cloths on it (TENS, orange, on the left; ONES,
 *              blue, on the right), a girl who helps, and the sticks
 *
 * A loose stick is a ONE. Ten of them held by a fat red rubber band are a
 * TEN. Each step is one act:
 *
 *   hello   TENS and ONES by name; one stick with a 1; one bundle with a 10
 *   count   the ONES cloth unrolls right across the stand, so that ten ones have
 *           room; ten sticks hop in, each on its number, its count over it
 *   tie     the ten slide together, the ONES cloth rolls back behind them, the girl puts the band round them, and
 *           the bundle hops over to the TENS cloth, under a 10
 *   13 …    the number stands in its place, tens digit orange and ones digit
 *           blue; its bundles hop in and the tens digit lights; its sticks
 *           hop in and the ones digit lights; then all bounce together
 *   bye     the bundle and the stick again, then the five numbers in a row
 *
 * The solid words TENS and ONES on the front of the cloths are the lesson's
 * own objects; the Hindi beside them is drawn here. The girl is the one of the festivals lesson, in a
 * green frock.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { flatMaterial, mergeParts, place } from './terrain.js';
import { ACTS, BACK, FRONT, LINE, MATS, NUMBERS, ONES, TENS, TIMES, TOP, middle } from './teeliyan-plan.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3();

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
/* ----------------------------------------------------- light and small dots -- */

let dotMap = null;
/** A soft round dot, bright in the middle and gone at the rim. */
function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  dotMap = new THREE.CanvasTexture(canvas);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}
/** A round of soft light. */
function glow(color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}
/** Show a glow at a place, this big and this strong. */
function shine(s, x, y, z, size, strength) {
  s.visible = strength > 0.002;
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  s.material.opacity = clamp01(strength);
}
/** Many small soft dots drawn as one. `each(i)` gives a dot's colour. */
function dots(count, size, each) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const colour = new Float32Array(count * 3), c = new THREE.Color();
  for (let i = 0; i < count; i += 1) { c.set(each(i)); colour.set([c.r, c.g, c.b], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  points.frustumCulled = false;
  points.userData.castShadow = false;
  points.visible = false;
  return points;
}
/** A number between 0 and 1 that is always the same for the same `i`. */
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

/* ------------------------------------------------------------- the girl -- */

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
 * tall before `size`. The clothes are their own material. Its group's place is the ground under
 * its feet; it faces the child.
 */
function child({ girl, skin, hair, size, seed }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye('#ffffff'), trim = dye('#ffffff');

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: girl ? skin : '#fff6e6', shade: [0.86, 1.02] },
    { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: girl ? '#7a4fc0' : '#8a5230' },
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
      locks.push({ geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ffc531' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ffc531' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ffc531' });
    }
  } else {
    // Short hair, brushed to one side, a tuft at the crown.
    locks.push({ geometry: new THREE.SphereGeometry(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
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

  const who = { group: g, body, head, face: f, arms, hands, cloth, trim, size, seed, girl };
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
/** Point an arm at a place on the stand (the hand goes there if it is within reach). */
function armTo(who, i, x, y, z) {
  const arm = who.arms[i];
  V.set(x, y, z).sub(who.group.position).applyAxisAngle(UP, -who.group.rotation.y).divideScalar(who.size);
  V.sub(who.body.position).sub(arm.position).normalize();
  arm.quaternion.setFromUnitVectors(DOWN, V);
}

/* ----------------------------------------------------------- the sticks -- */

/** One ice-cream stick: long, flat, round at both ends. */
const STICK = { tall: 0.95, wide: 0.108, thick: 0.03 };
const WOOD = ['#eeb04c', '#e09c3a', '#f4bf62'];

/** A stick standing on its foot, facing the child. */
function stickGeometry() {
  const r = STICK.wide / 2, h = STICK.tall, bevel = 0.007;
  const s = new THREE.Shape();
  const w = r - bevel;
  s.absarc(0, r, w, Math.PI, Math.PI * 2, false);
  s.absarc(0, h - r, w, 0, Math.PI, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: STICK.thick - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -STICK.thick / 2 + bevel);
  return g;
}

/**
 * Where the ten stand inside a bundle, from the child's left to right, so
 * that no two cross on the way in: [x, up, z, lean]. Three in front, four
 * behind them, three behind those, each row a little higher: ten tops show.
 */
const TIED = [
  [-0.098, 0.066, -0.045, 0.045], [-0.093, 0.033, 0, 0.035], [-0.084, 0, 0.045, 0.02], [-0.031, 0.033, 0, 0.012],
  [0, 0.066, -0.045, 0], [0, 0, 0.05, 0],
  [0.031, 0.033, 0, -0.012], [0.084, 0, 0.045, -0.02], [0.093, 0.033, 0, -0.035], [0.098, 0.066, -0.045, -0.045],
];
/** The sticks behind are a deeper brown, so that each is seen apart from the one before it. */
const TONE = TIED.map(([x, up]) => (up === 0 ? (x === 0 ? '#f6bf62' : '#e9a944') : up < 0.05 ? '#cd8a35' : '#ad6d25'));
const BAND_UP = 0.4;

/** The rubber band: a fat red ring, wider than deep. Its place is its middle. */
function bandMesh() {
  const g = new THREE.TorusGeometry(1, 0.17, 10, 40);
  g.rotateX(Math.PI / 2);
  g.scale(0.15, 0.33, 0.094);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e5222c', roughness: 0.45, metalness: 0 }));
  m.userData.castShadow = true;
  m.userData.receiveShadow = false;
  return m;
}

/* ------------------------------------------------------- the solid digits -- */

/** The outline of one letter or digit as shapes, in em (see letter3d.js: y comes pointing down). */
function shapesFor(glyph, unitsPerEm) {
  const path = new THREE.ShapePath();
  const s = 1 / unitsPerEm;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'L') path.lineTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'Q') path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s);
    else if (c[0] === 'C') path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s);
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  return path.toShapes(false);
}
const solids = new Map();
/** One solid letter, its capital height 1, standing on its line, its middle at 0. */
function letterGeometry(char, font) {
  if (!solids.has(char)) {
    const g = new THREE.ExtrudeGeometry(shapesFor(font.glyphs[char], font.unitsPerEm), {
      depth: 0.13, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 10,
    });
    g.computeBoundingBox();
    const b = g.boundingBox, wide = b.max.x - b.min.x; // read now: moving the shape moves its box too
    g.translate(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2);
    g.scale(1 / 0.714, 1 / 0.714, 1 / 0.714);
    g.userData.wide = wide / 0.714;
    solids.set(char, g);
  }
  return solids.get(char);
}

/**
 * A number or a word in solid letters, `h` tall, each character its own mesh
 * so that it can light and hop alone. `colours` is one colour for each
 * character. Its place is the middle of its foot.
 */
function solidText(text, h, colours, font, gap = 0.17) {
  const group = new THREE.Group();
  const chars = [...text].map((char, i) => {
    const geometry = letterGeometry(char, font);
    const color = colours[i] ?? colours[0];
    const face = new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: new THREE.Color(color), emissiveIntensity: 0 });
    const side = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.6), roughness: 0.5 });
    const mesh = new THREE.Mesh(geometry, [face, side]);
    mesh.scale.setScalar(h);
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    group.add(mesh);
    return { mesh, face, wide: geometry.userData.wide * h, h };
  });
  const all = chars.reduce((sum, c) => sum + c.wide, 0) + gap * h * (chars.length - 1);
  let x = -all / 2;
  for (const c of chars) { c.x = x + c.wide / 2; c.mesh.position.x = c.x; x += c.wide + gap * h; }
  group.visible = false;
  return { group, chars, wide: all };
}
/** Light one character by `k`: it warms, grows a little and lifts. */
function lightChar(c, k) {
  c.face.emissiveIntensity = 0.42 * k;
  c.mesh.scale.setScalar(c.h * (1 + 0.05 * k));
  c.mesh.scale.z *= c.flat ?? 0.7;
  c.mesh.position.y = -0.02 * k * c.h;
}

/* ------------------------------------------------------------- the stand -- */

/** A flat shape with round corners, `w` by `d`, its middle at 0. */
function roundRect(w, d, r) {
  const s = new THREE.Shape();
  const a = w / 2, b = d / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false);
  s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false);
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
/** That shape as a slab lying down, its top at 0, `h` thick. */
function slab(w, d, r, h, bevel = 0.012) {
  const g = new THREE.ExtrudeGeometry(roundRect(w - bevel * 2, d - bevel * 2, r), { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h + bevel, 0);
  return g;
}

let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('TeeliyanHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((face) => { document.fonts.add(face); })
    .catch((error) => console.error('[teeliyan] could not load the Hindi letters', error));
  return hindiFace;
}

const CLOTH = 0.022;
/** The floor of the play: the top of the cloths. */
const Y = TOP + CLOTH;
/** The big numbers: one height, one line, behind the sticks. */
const BIG = { h: 0.72, y: 1.88, z: -2.72 };
/** A place over something on the line, moved back to where the numbers stand so that it still looks right over it. */
const over = (x) => (x * BIG.z) / LINE;
/** Where the number of a step stands: over the place where the two cloths meet. */
const NUMBER_X = over((MATS.tens.right + MATS.ones.left) / 2);
const TENS_X = middle(MATS.tens), ONES_X = middle(MATS.ones);
/** How far below the line a stick stands when only its top peeps over the back of the stand. */
const PEEP = -0.52;
const GIRL_X = 1.78;
/** Where she stands to tie the band. */
const TIE_X = 1.42;
/** She is well to the side, so she is turned to look at the child. */
const TURN = -0.52;

/** Where `n` bundles, or `n` sticks, stand on their cloth. */
const bundleX = (i, n) => TENS_X + (i - (n - 1) / 2) * 0.395;
const stickX = (i, n) => ONES_X + (i - (n - 1) / 2) * 0.215;
/** The ten that are counted stand wide apart, right across the stand, each with a big number over it. */
const countX = (i) => -0.415 + (i - 4.5) * 0.308;
/** The place of its number: the 10 is wide, and stands a little further from the 9. */
const countNumberX = (i) => countX(i) + (i === 9 ? 0.06 : 0);

AFRAME.registerComponent('teeliyan', {
  init() {
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    // The arch of light behind everything.
    this.arch = bright(new THREE.ShapeGeometry(roundRect(7, 4.6, 1.5), 28), '#f4fbf8');
    this.arch.position.set(0.06, 0.98, -3.5);
    root.add(this.arch);

    // The stand, and the two cloths that lie on it and hang over its front.
    const left = -2.24, right = 2.46, depth = FRONT - BACK;
    const table = solid([
      { geometry: slab(right - left, depth, 0.3, 0.075), matrix: place((left + right) / 2, TOP, (FRONT + BACK) / 2), color: '#fff0d6' },
      { geometry: slab(right - left - 0.1, depth - 0.1, 0.27, TOP - 0.08), matrix: place((left + right) / 2, TOP - 0.07, (FRONT + BACK) / 2), color: '#f0c48f', shade: [0.86, 1.02] },
    ], false);
    table.userData.receiveShadow = true;
    root.add(table);
    this.mats = {};
    for (const [key, mat] of Object.entries(MATS)) {
      const wide = mat.right - mat.left, x = middle(mat);
      const cloth = solid([
        { geometry: slab(wide, depth - 0.1, 0.05, CLOTH, 0.008), matrix: place(x, Y, (FRONT + BACK) / 2 + 0.06), color: mat.pale, shade: [1, 1] },
        { geometry: slab(wide, 0.29, 0.07, CLOTH, 0.008), matrix: place(x, Y - 0.135, FRONT + 0.024, { rx: Math.PI / 2 }), color: mat.color, shade: [1, 1] },
      ], false);
      cloth.userData.receiveShadow = true;
      // A sheet of light on the cloth, for when the cloth itself is spoken of.
      const light = bright(new THREE.ShapeGeometry(roundRect(wide - 0.04, depth - 0.16, 0.05), 8), '#fffbe6');
      light.material.transparent = true;
      light.material.depthWrite = false;
      light.rotation.x = -Math.PI / 2;
      light.position.set(x, Y + 0.004, (FRONT + BACK) / 2 + 0.06);
      root.add(cloth, light);
      this.mats[key] = { cloth, light };
    }

    // The rest of the ONES cloth: it unrolls to the left over the TENS cloth and its name, while ten ones are counted.
    {
      const right = MATS.ones.left + 0.09, wide = right - MATS.tens.left + 0.01;
      const cloth = solid([
        { geometry: slab(wide, depth - 0.08, 0.05, CLOTH, 0.008), matrix: place(-wide / 2, Y + 0.006, (FRONT + BACK) / 2 + 0.07), color: MATS.ones.pale, shade: [1, 1] },
        { geometry: slab(wide, 0.284, 0.07, 0.04, 0.008), matrix: place(-wide / 2, Y - 0.13, FRONT + 0.046, { rx: Math.PI / 2 }), color: MATS.ones.color, shade: [1, 1] },
      ], false);
      cloth.userData.receiveShadow = true;
      const light = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(wide - 0.04, depth - 0.16, 0.05), 8), this.mats.ones.light.material);
      light.userData.castShadow = light.userData.receiveShadow = false;
      light.rotation.x = -Math.PI / 2;
      light.position.set(-wide / 2, Y + 0.01, (FRONT + BACK) / 2 + 0.06);
      this.runner = new THREE.Group();
      this.runner.position.x = right;
      this.runner.visible = false;
      this.runner.add(cloth, light);
      root.add(this.runner);
    }

    this.hindi('दहाई', TENS_X + 0.33); this.hindi('इकाई', ONES_X + 0.33);

    // The sticks: ten loose ones, and four bundles with their bands.
    const one = stickGeometry();
    this.sticks = TIED.map((_, i) => {
      const mesh = solid([{ geometry: one.clone(), color: '#ffffff', shade: [0.94, 1.03] }]);
      mesh.material = new THREE.MeshStandardMaterial({ vertexColors: true, color: WOOD[i % 3], roughness: 0.8 });
      const g = new THREE.Group();
      g.add(mesh);
      root.add(g);
      return { group: g, mesh, loose: new THREE.Color(WOOD[i % 3]), tied: new THREE.Color(TONE[i]) };
    });
    const ten = mergeParts(TIED.map(([x, y, z, lean], i) => ({ geometry: one.clone(), matrix: place(x, y, z, { rz: lean }), color: TONE[i], shade: [0.94, 1.03] })));
    const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    this.bundles = [0, 1, 2, 3].map(() => {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(ten, wood);
      mesh.userData.castShadow = true;
      mesh.userData.receiveShadow = false;
      const band = bandMesh();
      band.position.y = BAND_UP;
      g.add(mesh, band);
      root.add(g);
      return { group: g, band };
    });
    /** The band by itself, before it is on. */
    this.band = bandMesh();
    root.add(this.band);
    one.dispose();

    this.girl = child({ girl: true, skin: '#dba274', hair: '#2a1710', size: 1.24, seed: 0.4 });
    this.girl.cloth.color.set('#35a46b');
    this.girl.trim.color.set('#ffffff');
    root.add(this.girl.group);

    this.halos = [0, 1].map(() => { const g = glow('#ffd95a'); root.add(g); return g; });
    this.sparks = dots(18, 0.2, (i) => ['#ffc531', '#ee7312', '#1c62d8', '#35a46b'][i % 4]);
    root.add(this.sparks);
    this.write();
  },

  /**
   * A cloth's Hindi name, beside its English one. Drawn by the browser, which
   * joins the letters, and a little bolder than the font is: it is white on a
   * strong colour.
   */
  async hindi(text, x) {
    await loadHindi();
    if (!this.el.parentNode) return;
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.font = '150px TeeliyanHindi, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.fillStyle = ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.fillText(text, 256, 140); ctx.strokeText(text, 256, 140);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.22), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }));
    mesh.position.set(x, TOP - 0.13, FRONT + 0.032);
    mesh.userData.castShadow = false;
    this.root.add(mesh);
  },

  /** The numbers and words, once the outlines of the letters are here. */
  async write() {
    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    const made = (text, h, colours, gap) => { const n = solidText(text, h, colours, font, gap); this.root.add(n.group); return n; };
    const words = {};
    for (const n of NUMBERS) words[n] = made(String(n), BIG.h, [TENS, ONES]);
    words.ten = made('10', BIG.h, [TENS, ONES]);
    words.one = made('1', BIG.h, [ONES]);
    words.TENS = made('TENS', 0.42, [TENS], 0.15);
    words.ONES = made('ONES', 0.42, [ONES], 0.15);
    this.counts = Array.from({ length: 10 }, (_, i) => made(String(i + 1), 0.27, [ONES], 0.12));
    for (const n of this.counts) for (const c of n.chars) c.flat = 0.45;
    this.words = words;
    this.el.emit('object3dset', { type: 'mesh' });
  },

  tick() {
    if (!showing(this.el)) return;
    this.arch.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    if (!this.words) return;
    const step = Math.max(1, Math.min(ACTS.length, stepNumber()));
    const act = ACTS[step - 1], before = ACTS[step - 2];
    const at = (TIMES[document.body.dataset.lang] ?? TIMES.en)[act];
    const t = stepSeconds(), T = lessonSeconds();
    const { girl, words, counts, sticks, bundles, mats, halos } = this;

    /* Everything is put away; the act brings out what it needs. */
    for (const s of [...sticks, ...bundles]) s.group.visible = false;
    for (const b of bundles) b.band.visible = true;
    for (const w of [...Object.values(words), ...counts]) { w.group.visible = false; w.chars.forEach((c) => lightChar(c, 0)); }
    this.band.visible = false;
    this.unroll(act === 'count' ? ramp(t, 0.1, 0.7) : act === 'tie' ? 1 - ramp(t, at.tie + 0.75, at.tie + 1.6) : 0);
    halos.forEach((h) => { h.visible = false; });
    this.sparks.visible = false;
    rest(girl);
    girl.group.position.set(GIRL_X, TOP, LINE);
    girl.group.rotation.y = TURN;

    /* What the acts share. */
    /** Stand a thing somewhere: `s` its size, `sq` how squashed it is. */
    const put = (o, x, y, z, s = 1, sq = 0, lean = 0) => {
      const g = o.group;
      g.visible = s > 0.01;
      g.position.set(x, y, z);
      g.scale.set(s * (1 + sq * 0.6), s * (1 - sq), s * (1 + sq * 0.6));
      g.rotation.z = lean;
    };
    /** The little give of a thing that has just come down. */
    const give = (land) => { const u = t - land; return u < 0 || u > 0.7 ? 0 : 0.13 * Math.exp(-6 * u) * Math.cos(20 * u); };
    /** A small jump on the spot, begun at `from`. */
    const jump = (from, high = 0.1, long = 0.42) => { const u = (t - from) / long; return u <= 0 || u >= 1 ? 0 : high * Math.sin(Math.PI * u); };
    /** Hop up from behind the stand and come down on the line at `land`. */
    const comeUp = (o, x, land, extra = 0, from = -1.3) => {
      const u = (t - land) / 0.55 + 1;
      if (u <= 0) return;
      if (u >= 1) { put(o, x, Y + extra, LINE, 1, give(land)); return; }
      const up = u < 0.55 ? from + (0.13 - from) * Math.sin((u / 0.55) * Math.PI / 2) : 0.13 * (1 - ((u - 0.55) / 0.45) ** 2);
      put(o, x, Y + up, BACK - 0.16 + (LINE - BACK + 0.16) * smooth((u - 0.45) / 0.55), 1);
    };
    /** Fly in an arc from one place to another, landing at `land`. */
    const fly = (o, from, to, land, long, high) => {
      const u = clamp01((t - land) / long + 1), k = smooth(u);
      put(o, from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + high * Math.sin(Math.PI * k), from[2] + (to[2] - from[2]) * k, 1, give(land), 0);
    };
    /** Stand a word in the row of numbers. */
    const stand = (w, x, s = 1, lift = 0, y = BIG.y) => put(w, x, y + lift, BIG.z, s);
    const glowAt = (i, w, c, k) => { const ch = w.chars[c], s = w.group.scale.x; shine(halos[i], w.group.position.x + ch.x * s, w.group.position.y + BIG.h * 0.5 * s, BIG.z - 0.12, 1.45 * s, 0.75 * k); lightChar(ch, k); };
    const wash = (key, k) => { const l = mats[key].light; l.visible = k > 0.01; l.material.opacity = 0.6 * k; };
    wash('tens', 0); wash('ones', 0);

    const blink = (mouth = 'smile') => look(girl, (T + 1.1) % 3.7 < 0.13 ? 'shut' : 'open', mouth);
    /** Clap, `k` of the way into it. */
    const clap = (k) => {
      if (k <= 0) return;
      const open = 0.01 + 0.11 * Math.abs(Math.sin(T * 9));
      girl.arms.forEach((a, i) => { V.set((i ? 1 : -1) * (open - 0.11), -0.1 - 0.35 * (1 - k), 0.27 * k + 0.02).normalize(); a.quaternion.setFromUnitVectors(DOWN, V); });
      look(girl, 'happy', 'laugh');
      girl.body.position.y = 0.035 * Math.abs(Math.sin(T * 4.5));
    };
    const cheer = (k) => {
      girl.arms.forEach((a, i) => armPose(girl, i, 0.22 + k * (2.1 + 0.2 * Math.sin(T * 8 + i * 2)), 0.25 * k));
      look(girl, 'happy', 'laugh');
      girl.body.position.y = 0.06 * k * Math.abs(Math.sin(T * 4.4));
    };
    /** Point at a cloth with the near hand, and look there. */
    const showMat = (x, k) => {
      if (k <= 0) return;
      armPose(girl, 0, 0.22 + 1.2 * k, 0.35 * k);
      girl.head.rotation.y = (x < 0 ? -0.5 : -0.38) * k;
      gaze(girl, -k, x < 0 ? 0.1 : -0.1);
    };

    /* What stood here at the end of the last step goes quickly, before the new thing comes. */
    const gone = 1 - ramp(t, 0, 0.28);
    if (gone > 0.01 && before && act !== 'tie') {
      const n = Number(before);
      if (n) {
        const a = Math.floor(n / 10), b = n % 10;
        for (let i = 0; i < a; i += 1) put(bundles[i], bundleX(i, a), Y, LINE, gone);
        for (let i = 0; i < b; i += 1) put(sticks[i], stickX(i, b), Y, LINE, gone);
        if (act !== 'bye') stand(words[n], NUMBER_X, gone);
      } else {
        put(bundles[0], TENS_X, Y, LINE, gone);
        stand(words.ten, over(TENS_X), gone);
        if (before === 'hello') { put(sticks[0], ONES_X, Y, LINE, gone); stand(words.one, over(ONES_X), gone); }
      }
    }
    sticks.forEach((s) => s.mesh.material.color.copy(s.loose));

    blink();

    if (act === 'hello') {
      const nameGoes = 1 - ramp(t, at.stick - 0.35, at.stick);
      const hi = during(t, 0.2, at.tens - 0.1, 0.3);
      armPose(girl, 1, 0.22 + hi * (2.0 + 0.28 * Math.sin(T * 7)), 0.3 * hi);
      if (hi > 0.3) blink('laugh');
      [['TENS', TENS_X, at.tens], ['ONES', ONES_X, at.ones]].forEach(([w, x, when]) => {
        // a little to the left of their cloths: clear of the stick in her hand
        stand(words[w], over(x) - 0.18, pop(t, when - 0.1, 0.4) * nameGoes, jump(when + 0.3, 0.06), 1.95);
      });
      wash('tens', during(t, at.tens, at.tens + 0.7, 0.2)); wash('ones', during(t, at.ones, at.ones + 0.8, 0.2));
      showMat(-1, during(t, at.tens - 0.1, at.ones + 0.6, 0.25));

      // One stick: she holds it up, then it hops on to its cloth, and is a 1. The bundle the same.
      const holding = Math.max(during(t, at.ones + 0.5, at.one - 0.35, 0.2), during(t, at.bundle - 0.3, at.ten - 0.35, 0.2));
      if (holding > 0) { armPose(girl, 0, 0.22 + 1.45 * holding, 0.45 * holding); girl.head.rotation.y = -0.4 * holding; gaze(girl, -0.8 * holding, 0.5 * holding); blink('laugh'); }
      girl.group.updateMatrixWorld(true);
      girl.hands[0].getWorldPosition(V);
      this.root.worldToLocal(V);
      const held = [V.x, V.y - 0.2, V.z + 0.06];
      if (t > at.one + 0.1) held[0] -= 0.13; // the bundle is wide: held by its edge, clear of her face
      const hold = (o, comes, land) => {
        if (t < comes) return;
        if (t < land - 0.6) put(o, held[0], held[1], held[2], pop(t, comes, 0.35)); else fly(o, held, [o === bundles[0] ? TENS_X : ONES_X, Y, LINE], land, 0.6, 0.12);
      };
      hold(sticks[0], at.ones + 0.7, at.one); // "…with sticks"
      hold(bundles[0], at.bundle - 0.1, at.ten);
      stand(words.one, over(ONES_X), pop(t, at.one + 0.05, 0.4));
      stand(words.ten, over(TENS_X), pop(t, at.ten + 0.05, 0.4));
      wash('ones', Math.max(mats.ones.light.material.opacity / 0.6, during(t, at.one, at.one + 0.8, 0.2)));
      wash('tens', Math.max(mats.tens.light.material.opacity / 0.6, during(t, at.ten, at.ten + 0.8, 0.2)));
      // Then the one and the ten take turns to hop, so the two are seen side by side.
      const again = at.ten + 1.2;
      if (t > again) {
        sticks[0].group.position.y += jump(again, 0.1); words.one.group.position.y += jump(again, 0.06);
        bundles[0].group.position.y += jump(again + 0.6, 0.1); words.ten.group.position.y += jump(again + 0.6, 0.06);
      }
      clap(during(t, at.ten + 0.2, at.ten + 1.9, 0.25));
    } else if (act === 'count') {
      const last = at[9];
      at.forEach((when, i) => {
        // "Here are some sticks": their tops peep over the back of the stand, and nod, until each is called.
        if (t < when - 0.47) {
          const up = pop(t, 0.35 + i * 0.05, 0.45);
          if (up > 0) put(sticks[i], countX(i), Y + PEEP - 0.5 * (1 - up) + jump(at[0] - 2.6 + i * 0.12, 0.09), BACK - 0.16, 1);
          return;
        }
        comeUp(sticks[i], countX(i), when + 0.08, t > last + 0.9 ? jump(last + 0.9 + i * 0.08, 0.08) : 0, PEEP);
        put(counts[i], countNumberX(i), Y + STICK.tall + 0.07 + jump(when + 0.45, 0.04), LINE, pop(t, when + 0.05, 0.3) * (1 + 0.22 * during(t, when + 0.1, when + 0.42, 0.14)));
        if (t > when - 0.15 && t < when + 0.6) { gaze(girl, -1, 0); }
      });
      wash('ones', during(t, at[0] - 1.9, at[0] - 0.7, 0.35));
      showMat(1, during(t, 0.4, last + 0.4, 0.3));
      // Her hand counts along: a small beat on every number.
      const beat = at.reduce((k, when) => Math.max(k, during(t, when - 0.05, when + 0.25, 0.12)), 0);
      if (t > at[0] - 0.2 && t < last + 0.4) { armPose(girl, 0, 1.3 + 0.22 * beat, 0.4); blink('laugh'); }
      clap(during(t, last + 0.7, last + 2.6, 0.25));
    } else if (act === 'tie') {
      this.tie(t, at, { put, jump, fly, stand, wash, blink, clap, glowAt });
    } else if (act === 'bye') {
      const meet = at.make - 0.35;
      const pairGoes = 1 - ramp(t, meet - 0.3, meet);
      clap(during(t, 0.25, at.bundle - 0.2, 0.2));
      comeUp(bundles[0], TENS_X, at.bundle + 0.25, jump(at.ten, 0.1) + jump(at.both, 0.1));
      comeUp(sticks[0], ONES_X, at.stick + 0.25, jump(at.one, 0.1) + jump(at.both + 0.4, 0.1));
      stand(words.ten, over(TENS_X), pop(t, at.ten - 0.05, 0.4) * pairGoes, jump(at.both, 0.06));
      stand(words.one, over(ONES_X), pop(t, at.one - 0.05, 0.4) * pairGoes, jump(at.both + 0.4, 0.06));
      wash('tens', Math.max(during(t, at.ten, at.ten + 0.8, 0.2), during(t, at.both, at.both + 0.5, 0.2)));
      wash('ones', Math.max(during(t, at.one, at.one + 0.8, 0.2), during(t, at.both + 0.4, at.both + 0.9, 0.2)));
      showMat(-1, during(t, at.bundle, at.stick - 0.2, 0.25)); showMat(1, during(t, at.stick - 0.1, at.both + 0.6, 0.25));
      // The five numbers of the lesson, in a row, and then each hops in turn.
      const small = 0.55;
      NUMBERS.forEach((n, i) => {
        const comes = meet + i * 0.42, turn = meet + 5 * 0.42 + 0.5 + i * 0.3;
        stand(words[n], over(-0.34 + (i - 2) * 0.7), small * pop(t, comes, 0.38), jump(turn, 0.1), BIG.y + 0.2);
      });
      const party = ramp(t, meet + 2.1, meet + 2.5);
      if (party > 0) {
        cheer(party);
        bundles[0].group.position.y += party * 0.05 * Math.abs(Math.sin(T * 4.4));
        sticks[0].group.position.y += party * 0.05 * Math.abs(Math.sin(T * 4.4 + 1));
        this.confetti(T, party);
      }
    } else {
      this.number(act, t, at, { comeUp, jump, stand, glowAt, wash, blink, clap, showMat });
    }
  },

  /** The ONES cloth unrolled over the TENS cloth: 0 not at all, 1 right across the stand. */
  unroll(k) {
    this.runner.visible = k > 0.01;
    this.runner.scale.x = Math.max(k, 0.01);
  },

  /** Step 3: ten ones become one ten. */
  tie(t, at, { put, jump, fly, stand, wash, blink, clap, glowAt }) {
    const { girl, sticks, bundles, counts, words } = this;
    // They all hop once ("ten ones"), slide together at "we tie", and the band goes round them.
    const on = at.band + 0.75, near = ramp(t, at.tie + 0.55, at.tie + 1.3), home = ramp(t, at.go + 0.1, at.go + 1.1);
    if (t < on) {
      sticks.forEach((s, i) => {
        const k = smooth((t - at.tie - 0.05 * (9 - i)) / 1.0), [x, up, z, lean] = TIED[i];
        const from = countX(i); // the nearest to the ONES cloth goes first, so none runs into the next
        put(s, from + (ONES_X + x - from) * k, Y + up * k + jump(0.45 + i * 0.09, 0.09) + 0.06 * Math.sin(Math.PI * k), LINE + z * k, 1, 0, lean * k);
        s.mesh.material.color.lerpColors(s.loose, s.tied, k);
        put(counts[i], countNumberX(i), Y + STICK.tall + 0.07 + jump(0.45 + i * 0.09, 0.09), LINE, 1 - ramp(t, at.tie - 0.2 + 0.03 * i, at.tie + 0.1 + 0.03 * i));
      });
    } else {
      // Tied: the bundle gives a little, hops at "now they are a bundle", and goes over to the TENS cloth.
      const land = at.ten;
      if (t < land - 0.9) {
        const u = t - on, squeeze = u < 0.8 ? 0.09 * Math.exp(-5 * u) * Math.cos(22 * u) : 0;
        put(bundles[0], ONES_X, Y + jump(at.now + 0.1, 0.12, 0.5) + jump(at.now + 0.62, 0.05, 0.3), LINE, 1, -squeeze);
      } else {
        fly(bundles[0], [ONES_X, Y, LINE], [TENS_X, Y, LINE], land, 0.9, 0.3);
      }
      const u = t - on;
      const snap = u < 0.7 ? 1 + 0.28 * Math.exp(-7 * u) * Math.cos(26 * u) : 1;
      bundles[0].band.scale.set(snap, 1, snap);
    }
    // She comes near to tie it, and goes back when it is done.
    girl.group.position.x = GIRL_X - (GIRL_X - TIE_X) * near * (1 - home);
    girl.group.rotation.y = TURN - 0.1 * near * (1 - home);
    // The band: wide in her hands, over the tops, down, and snap.
    if (t > at.tie - 0.3 && t < on) {
      const show = ramp(t, at.tie - 0.3, at.tie), lift = ramp(t, at.band - 0.55, at.band), down = ramp(t, at.band, at.band + 0.55), snap = ramp(t, on - 0.14, on);
      const b = this.band;
      b.visible = show > 0.01;
      const gx = girl.group.position.x - 0.16;
      b.position.set(gx + (ONES_X - gx) * lift, Y + 0.62 + (STICK.tall + 0.2 - 0.62) * lift - (STICK.tall + 0.2 - BAND_UP) * down, LINE + 0.36 * (1 - lift));
      const wide = show * (1.25 + 0.4 * lift - 0.65 * snap);
      b.scale.set(wide, 1, wide * (1 + 0.35 * lift * (1 - snap)));
      b.rotation.x = 0.55 * (1 - lift);
    }
    girl.body.position.y = 0.03 * Math.abs(Math.sin(t * 9)) * during(t, at.tie + 0.5, at.tie + 1.35, 0.2);
    const busy = during(t, at.tie - 0.3, on + 0.15, 0.25);
    if (busy > 0) {
      const b = this.band.position, half = 0.17 * this.band.scale.x;
      if (this.band.visible) {
        armTo(girl, 0, b.x - half, b.y, b.z); armTo(girl, 1, b.x + half, Math.min(b.y, Y + 0.62), b.z + 0.1); // the far hand stays below her chin
        gaze(girl, -0.9 * ramp(t, at.band - 0.5, at.band), 0);
      } else { armTo(girl, 0, ONES_X + 0.1, Y + BAND_UP, LINE + 0.15); armTo(girl, 1, ONES_X + 0.2, Y + BAND_UP, LINE + 0.2); }
      girl.head.rotation.y = -0.3 * near;
      blink('laugh');
    }
    if (t < 1.9) blink('laugh');
    clap(during(t, on + 0.35, at.go, 0.25));
    if (t > at.go) { girl.head.rotation.y = -0.4 * during(t, at.go, at.ten + 0.4, 0.25); gaze(girl, -during(t, at.go, at.ten + 0.4, 0.25), 0.2); }
    wash('tens', during(t, at.ten, at.ten + 1.1, 0.2));
    stand(words.ten, over(TENS_X), pop(t, at.ten + 0.1, 0.4), jump(at.ten + 1.2, 0.08));
    if (t > at.ten + 1.2) bundles[0].group.position.y += jump(at.ten + 1.2, 0.1);
    glowAt(0, words.ten, 0, during(t, at.ten + 0.3, at.ten + 1.6, 0.3));
    clap(during(t, at.ten + 0.4, at.ten + 2.4, 0.25));
  },

  /** Steps 4 to 8: a number, its tens, its ones, and the number again. */
  number(act, t, [say, tens, ones, again], { comeUp, jump, stand, glowAt, wash, blink, clap, showMat }) {
    const { girl, sticks, bundles, words } = this;
    const n = Number(act), a = Math.floor(n / 10), b = n % 10, word = words[n];
    // After the voice, once more without words: the tens hop one by one, then the ones.
    const slow = again + 1.15, slowOnes = slow + a * 0.28 + 0.15;
    const all = jump(again + 0.05, 0.13, 0.5);
    const gapTens = Math.min(0.24, (ones - tens - 0.1) / a), gapOnes = b ? Math.min(0.26, (again - ones - 0.12) / b) : 0;

    stand(word, NUMBER_X, pop(t, Math.max(0.22, say - 0.1), 0.4), all);
    for (let i = 0; i < a; i += 1) comeUp(bundles[i], bundleX(i, a), tens + 0.12 + i * gapTens, all + jump(slow + i * 0.28, 0.1));
    for (let i = 0; i < b; i += 1) comeUp(sticks[i], stickX(i, b), ones + 0.12 + i * gapOnes, all + jump(slowOnes + i * 0.2, 0.1));

    const tensLit = Math.max(during(t, tens - 0.1, ones - 0.05, 0.2), during(t, slow - 0.1, slowOnes, 0.2));
    const onesLong = b ? b * 0.2 + 0.3 : 0.7;
    const onesLit = Math.max(during(t, ones - 0.05, again - 0.1, 0.2), during(t, slowOnes, slowOnes + onesLong, 0.2));
    glowAt(0, word, 0, tensLit); glowAt(1, word, 1, onesLit);
    wash('tens', 0.7 * during(t, tens - 0.1, ones - 0.05, 0.2));
    // No ones: the empty cloth shows itself, with two soft breaths of light, and she opens her empty hands.
    const none = b === 0 ? during(t, ones - 0.05, again - 0.05, 0.2) : 0;
    wash('ones', b ? 0.7 * onesLit * (t < again ? 1 : 0) : none * (0.65 + 0.35 * Math.sin((t - ones) * 9)));

    showMat(-1, during(t, tens - 0.15, ones - 0.05, 0.2));
    if (b) showMat(1, during(t, ones - 0.05, again - 0.05, 0.2));
    if (none > 0) {
      girl.arms.forEach((_, i) => armPose(girl, i, 0.22 + 0.75 * none, 0.75 * none));
      girl.head.rotation.z = 0.16 * none;
      girl.body.position.y = 0.03 * none * Math.abs(Math.sin((t - ones) * 5));
      blink('oh');
    }
    if (t < tens - 0.2) clap(during(t, say, tens - 0.2, 0.15));
    clap(during(t, again, again + 1.3, 0.2));
    if (t > again + 1.3) blink('laugh');
  },

  /** Small dots of colour that rise and fall behind the last row. */
  confetti(T, k) {
    this.sparks.visible = k > 0.01;
    this.sparks.material.opacity = 0.9 * k;
    const p = this.sparks.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) {
      const u = (T * 0.16 * (0.7 + 0.6 * rnd(i, 1)) + rnd(i, 2)) % 1;
      p.setXYZ(i, -2.6 + rnd(i, 3) * 5.6 + 0.12 * Math.sin(T * 1.4 + i), 3.05 - 2.3 * u, -3.2);
    }
    p.needsUpdate = true;
  },

  remove() { this.el.removeObject3D('mesh'); },
});
