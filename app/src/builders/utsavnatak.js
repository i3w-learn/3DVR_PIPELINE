/**
 * A year of festivals as a little play, on one low stand close to the child
 * (tools/build/festivals.js). Each festival has its own colour of page and
 * one small hand-made set; the same two children are in all of them.
 *
 *   utsavnatak   the page (a wall of colour all round, which changes with the
 *                festival), the stand, a sister and a brother, and for each
 *                step its set and what the two of them do
 *
 * The acts, in step order:
 *
 *   hello    a cream page, strings of marigolds, petals falling; both wave
 *   diwali   an indigo night; five clay diyas in a row, lit one by one from
 *            the small diyas the children carry; the glow grows
 *   rangoli  the same night; a slab of the courtyard floor tipped up to face
 *            the child, and a rangoli that draws itself on it petal by petal
 *   kite     a sky-blue page; two big kites climb on their strings and tug
 *   holi     a white page that gets coloured: gulal thrown, soft clouds of
 *            colour, colour on the white kurtas and on each other's cheeks
 *   tree     a pine-green page with snow; the tree gets its baubles, its
 *            string of lights and its star
 *   gifts    the same page; each gives the other a wrapped box
 *   eid      a dusk page; the new moon rises over a dome and a minaret, they
 *            point to it, then hug
 *   ask      the cream page; a diya, a kite, a plate of colours, a tree and a
 *            moon in an arc, each lighting in turn
 *
 * The names (DIWALI दिवाली …) are the lesson's own objects, not drawn here.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 */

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
/** A value that goes through `keys` ([second, value] pairs), eased from one to the next. */
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    if (t < keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
      return v0 + (v1 - v0) * smooth((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), H = new THREE.Vector3();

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

/** Many small soft dots drawn as one: stars, snow, petals, sparks. `each(i)` gives a dot's colour. */
function dots(count, size, each, { add = false } = {}) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const colour = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) { c.set(each(i)); colour.set([c.r, c.g, c.b], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: true,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  points.frustumCulled = false;
  points.userData.castShadow = false;
  points.userData.count = count;
  return points;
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

/** Each act's page: the colour overhead, the colour at eye level. */
const PAGES = {
  hello: ['#ffe2ae', '#ffedcc'],
  diwali: ['#1a1f63', '#3a3f9e'],
  rangoli: ['#1a1f63', '#3a3f9e'],
  kite: ['#6cbcf5', '#d2eeff'],
  holi: ['#fff6ea', '#fffaf3'],
  tree: ['#0f463e', '#1f6b58'],
  gifts: ['#0f463e', '#1f6b58'],
  eid: ['#3a3590', '#f4a493'],
  ask: ['#ffe2ae', '#ffedcc'],
};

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
 * body in festival clothes, two arms that turn at the shoulder. About 1.05 m
 * tall before `size`. The clothes are their own material, so they can be
 * white for Holi and bright for Diwali. Its group's place is the ground under
 * its feet; it faces the child.
 */
function child({ girl, skin, hair, size, seed }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const cloth = dye('#ffffff'), trim = dye('#ffffff');

  // Legs and shoes.
  body.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), matrix: place(s * 0.062, 0.145, 0), color: girl ? skin : '#fff6e6', shade: [0.86, 1.02] },
    { geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.064, 0.04, 0.028, { sy: 0.62, sz: 1.45 }), color: girl ? '#d4335c' : '#8a5230' },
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
      locks.push({ geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ff3b5c' });
    }
  } else {
    // Short hair, brushed to one side, a tuft at the crown.
    locks.push({ geometry: new THREE.SphereGeometry(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    locks.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
  }
  skull.add(solid(locks));
  const f = face(R);
  Object.values(f).forEach((m) => skull.add(m));
  // A dab of gulal on each cheek: shown only when it has been put there.
  const dabs = [-1, 1].map((s, i) => {
    const d = bright(new THREE.SphereGeometry(0.05, 12, 8), i ? '#ffd21f' : '#ff3f8e');
    d.scale.set(1, 0.85, 0.3);
    d.position.set(s * 0.115, -0.07, 0.148);
    d.visible = false;
    skull.add(d);
    return d;
  });

  // Hats, for the festivals that have one.
  const santa = solid([
    { geometry: new THREE.ConeGeometry(0.16, 0.2, 22), matrix: place(0.07, 0.18, -0.03, { rz: -0.9 }), color: '#e2352f', shade: [0.85, 1.08] },
    { geometry: new THREE.TorusGeometry(0.158, 0.04, 8, 26), matrix: place(0, 0.125, -0.012, { rx: Math.PI / 2 - 0.16 }), color: '#ffffff' },
    { geometry: new THREE.SphereGeometry(0.05, 12, 10), matrix: place(0.165, 0.235, -0.03), color: '#ffffff' },
  ]);
  const topi = solid([
    { geometry: new THREE.CylinderGeometry(0.128, 0.15, 0.1, 26), matrix: place(0, 0.175, -0.012, { rx: -0.12 }), color: '#fbfbf4', shade: [0.86, 1.04] },
    { geometry: new THREE.CylinderGeometry(0.151, 0.151, 0.018, 26, 1, true), matrix: place(0, 0.134, -0.006, { rx: -0.12 }), color: '#d9b24a' },
  ]);
  santa.visible = false; topi.visible = false;
  skull.add(santa, topi);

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

  // Gulal on the clothes: patches that lie on the cloth, shown only when thrown.
  const spots = (girl
    ? [[-0.045, 0.46, 0.128, '#ffd21f'], [0.075, 0.34, 0.186, '#3ecf6a'], [-0.03, 0.27, 0.212, '#3b8dff']]
    : [[0.045, 0.49, 0.114, '#ff3f8e'], [-0.05, 0.38, 0.138, '#3ecf6a'], [0.04, 0.29, 0.152, '#ffd21f']]
  ).map(([x, y, z, color]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
    m.position.set(x, y, z);
    m.rotation.x = girl ? -0.4 : -0.16;
    m.userData.castShadow = false;
    m.visible = false;
    body.add(m);
    return m;
  });

  const who = { group: g, body, head, face: f, arms, hands, cloth, trim, santa, topi, dabs, spots, size, seed, girl };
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
  who.santa.visible = false; who.topi.visible = false;
  who.dabs.forEach((d) => { d.visible = false; });
  who.spots.forEach((s) => { s.visible = false; });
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

/* ------------------------------------------------------------ the props -- */

/** A flame: a drop of light, pale at its foot and orange at its tip. `h` tall, its foot at the mesh's place. */
function flame(h) {
  const outline = [[0, 0], [0.17, 0.06], [0.27, 0.22], [0.25, 0.42], [0.15, 0.68], [0.06, 0.88], [0, 1]].map(([x, y]) => new THREE.Vector2(x * h, y * h));
  const geometry = new THREE.LatheGeometry(new THREE.SplineCurve(outline).getPoints(18).map((p) => { p.x = Math.max(0, p.x); return p; }), 14);
  const position = geometry.getAttribute('position');
  const colour = new Float32Array(position.count * 3);
  const a = new THREE.Color('#fff7c2'), b = new THREE.Color('#ffc21f'), c = new THREE.Color('#ff7a1a');
  for (let i = 0; i < position.count; i += 1) {
    const k = position.getY(i) / h;
    tint.copy(k < 0.45 ? a : b).lerp(k < 0.45 ? b : c, k < 0.45 ? k / 0.45 : (k - 0.45) / 0.55);
    colour.set([tint.r, tint.g, tint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false;
  return mesh;
}

/** A clay diya, `w` across, with its flame and the light round it. Its group's place is under it. */
function diya(w) {
  const R = w / 2;
  const group = new THREE.Group();
  const outline = [[0, 0], [0.5, 0], [0.86, 0.2], [1, 0.46], [0.97, 0.56], [0.86, 0.5], [0.74, 0.34], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x * R, y * R));
  const parts = [
    { geometry: new THREE.LatheGeometry(outline, 30), matrix: place(0, 0, 0), color: '#c9643a', shade: [0.72, 1.12] },
    // The oil, and the wick at the lip nearest the child.
    { geometry: new THREE.CircleGeometry(R * 0.82, 26), matrix: place(0, R * 0.4, 0, { rx: -Math.PI / 2 }), color: '#f0b040' },
    { geometry: new THREE.CylinderGeometry(R * 0.05, R * 0.05, R * 0.2, 6), matrix: place(0, R * 0.48, R * 0.5, { rx: 0.5 }), color: '#fff3d8' },
  ];
  // A line of white dots painted round it.
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    parts.push({ geometry: new THREE.SphereGeometry(R * 0.07, 8, 6), matrix: place(Math.cos(a) * R * 0.97, R * 0.36, Math.sin(a) * R * 0.97), color: i % 2 ? '#fff6dc' : '#ffd23c' });
  }
  group.add(solid(parts));
  const fire = flame(R * 1.05);
  fire.position.set(0, R * 0.52, R * 0.56);
  const light = glow('#ffb347', { add: false });
  group.add(fire, light);
  return { group, fire, light, R };
}
/** Light a diya by `k` (0 not lit, 1 lit): the flame, flickering, and the light round it. */
function burn(d, k, T, phase = 0) {
  d.fire.visible = k > 0.01;
  const f = 1 + 0.09 * Math.sin(T * 11 + phase) + 0.06 * Math.sin(T * 17.3 + phase * 2);
  d.fire.scale.set(k * (1 + 0.05 * Math.sin(T * 13 + phase)), k * f, k);
  d.fire.rotation.z = 0.08 * Math.sin(T * 6 + phase);
  shine(d.light, 0, d.R * 1.05, d.R * 0.5, d.R * 3.7 * (0.6 + 0.4 * k) * (1 + 0.05 * Math.sin(T * 9 + phase)), 0.62 * k);
}

/** A petal lying flat, pointing up the page: `long` and `wide`. */
function petal(long, wide) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(wide * 0.66, long * 0.45, 0, long);
  s.quadraticCurveTo(-wide * 0.66, long * 0.45, 0, 0);
  return new THREE.ShapeGeometry(s, 7);
}
/**
 * `count` things of the same shape as one mesh, made in order: `show(mesh, n)`
 * then draws only the first `n` of them. `each(i)` gives one thing's parts.
 */
function oneByOne(count, each, shadow = false) {
  const parts = [];
  for (let i = 0; i < count; i += 1) parts.push(...each(i));
  const mesh = solid(parts, shadow);
  mesh.userData.count = count;
  mesh.userData.per = mesh.geometry.getAttribute('position').count / count;
  mesh.frustumCulled = false;
  return mesh;
}
function show(mesh, n) {
  const k = Math.max(0, Math.min(mesh.userData.count, Math.floor(n)));
  mesh.visible = k > 0;
  mesh.geometry.setDrawRange(0, k * mesh.userData.per);
}

/** The rings of the rangoli, from the middle out: how many pieces, their colour, and when the ring starts and ends being drawn. */
const RANGOLI = [
  { key: 'heart', count: 8, from: 0.5, to: 1.1, color: '#ffd23c' },
  { key: 'pink', count: 8, from: 1.1, to: 2.0, color: '#ff4f9a' },
  { key: 'orange', count: 8, from: 2.0, to: 2.9, color: '#ff9a2e' },
  { key: 'green', count: 16, from: 2.9, to: 3.7, color: '#49c46a' },
  { key: 'blue', count: 16, from: 3.7, to: 4.4, color: '#4aa8ff' },
  { key: 'white', count: 32, from: 4.4, to: 5.0, color: '#ffffff' },
];
/** Where piece `i` of a ring is on the slab: metres right and up from its middle, for a slab of radius 1. */
function rangoliSpot(key, i) {
  const at = (n, r, turn = 0) => { const a = Math.PI / 2 - ((i + turn) / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, a]; };
  if (key === 'heart') return at(8, 0.13);
  if (key === 'pink') return at(8, 0.3);
  if (key === 'orange') return at(8, 0.46, 0.5);
  if (key === 'green') return at(16, 0.66, 0.5);
  if (key === 'blue') return at(16, 0.79);
  return at(32, 0.92);
}
/** The rangoli: every ring its own mesh, lying on a slab of radius `r` that faces +z. */
function rangoli(r) {
  const rings = {};
  const lay = (geometry, [x, y, a], z, color, shade) => ({ geometry, matrix: place(x * r, y * r, z, { rz: a - Math.PI / 2 }), color, shade });
  rings.heart = oneByOne(8, (i) => [lay(petal(0.17 * r, 0.1 * r), [0, 0, rangoliSpot('heart', i)[2]], 0.012, '#ffd23c', [0.92, 1.05])]);
  rings.pink = oneByOne(8, (i) => {
    const [, , a] = rangoliSpot('pink', i);
    return [
      lay(petal(0.31 * r, 0.21 * r), [Math.cos(a) * 0.15, Math.sin(a) * 0.15, a], 0.008, '#ff4f9a'),
      lay(petal(0.19 * r, 0.1 * r), [Math.cos(a) * 0.19, Math.sin(a) * 0.19, a], 0.011, '#ffc0dc'),
    ];
  });
  rings.orange = oneByOne(8, (i) => {
    const [, , a] = rangoliSpot('orange', i);
    return [
      lay(petal(0.36 * r, 0.24 * r), [Math.cos(a) * 0.27, Math.sin(a) * 0.27, a], 0.005, '#ff9a2e'),
      lay(petal(0.2 * r, 0.1 * r), [Math.cos(a) * 0.36, Math.sin(a) * 0.36, a], 0.009, '#ffe08a'),
    ];
  });
  rings.green = oneByOne(16, (i) => {
    const [, , a] = rangoliSpot('green', i);
    return [lay(petal(0.17 * r, 0.12 * r), [Math.cos(a) * 0.58, Math.sin(a) * 0.58, a], 0.006, '#49c46a')];
  });
  rings.blue = oneByOne(16, (i) => {
    const spot = rangoliSpot('blue', i);
    return [{ geometry: new THREE.CircleGeometry(0.062 * r, 16), matrix: place(spot[0] * r, spot[1] * r, 0.006), color: '#4aa8ff' }];
  });
  rings.white = oneByOne(32, (i) => {
    const spot = rangoliSpot('white', i);
    return [{ geometry: new THREE.CircleGeometry(0.026 * r, 10), matrix: place(spot[0] * r, spot[1] * r, 0.006), color: i % 2 ? '#ffffff' : '#ffd23c' }];
  });
  return rings;
}

/** A diamond kite in two colours, `h` tall, with a ribbon of a tail that the wind moves. Its place is its middle. */
function kite(h, a, b, ribbon) {
  const group = new THREE.Group();
  const w = h * 0.8, cy = h * 0.1;
  const tri = (p, q, s, color, shade) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...p, 0, ...q, 0, ...s, 0], 3));
    geometry.computeVertexNormals();
    return { geometry, color, shade };
  };
  const top = [0, h / 2], foot = [0, -h / 2], left = [-w / 2, cy], right = [w / 2, cy], mid = [0, cy];
  group.add(solid([
    tri(mid, right, top, a, [0.96, 1.06]), tri(mid, top, left, b, [0.96, 1.06]),
    tri(mid, left, foot, a, [0.86, 1]), tri(mid, foot, right, b, [0.86, 1]),
    // The two sticks, and a round mark as kites have.
    { geometry: new THREE.BoxGeometry(h * 0.014, h, h * 0.008), matrix: place(0, 0, 0.004), color: '#7a4a20' },
    { geometry: new THREE.BoxGeometry(w, h * 0.014, h * 0.008), matrix: place(0, cy, 0.004), color: '#7a4a20' },
    { geometry: new THREE.CircleGeometry(h * 0.075, 20), matrix: place(0, cy + h * 0.17, 0.006), color: '#ffffff' },
  ], false));
  // The tail: a ribbon whose points are moved every frame.
  const N = 16;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 2 * 3), 3));
  const index = [];
  for (let j = 0; j < N; j += 1) index.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
  geometry.setIndex(index);
  const tail = bright(geometry, ribbon);
  tail.frustumCulled = false;
  group.add(tail);
  return { group, tail, N, h };
}
/** Move a kite's tail: it hangs from the foot and waves. */
function wag(k, T, phase, long = 1) {
  const p = k.tail.geometry.getAttribute('position');
  const lean = -k.group.rotation.z;
  for (let j = 0; j <= k.N; j += 1) {
    const s = j / k.N;
    const y = -k.h / 2 - s * k.h * 0.95 * long;
    const x = Math.sin(lean) * s * k.h * 0.9 * long + 0.1 * k.h * s * Math.sin(T * 4.2 - s * 5.5 + phase);
    const half = k.h * 0.028 * (1 - 0.5 * s);
    p.setXYZ(j * 2, x - half, y, 0);
    p.setXYZ(j * 2 + 1, x + half, y, 0);
  }
  p.needsUpdate = true;
}

/** A thin straight cord from one place to another: a kite string. */
function cord(color, r = 0.0045) {
  const geometry = new THREE.CylinderGeometry(r, r, 1, 5);
  geometry.translate(0, 0.5, 0);
  return bright(geometry, color);
}
function stretch(mesh, from, to) {
  mesh.position.copy(from);
  W.copy(to).sub(from);
  const long = W.length();
  mesh.quaternion.setFromUnitVectors(UP, W.normalize());
  mesh.scale.set(1, long, 1);
}

/** A five-pointed star, `r` to its points, facing the child. */
function starShape(r, inner = 0.45) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2, d = i % 2 ? r * inner : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** The Christmas tree's four tiers: the foot of each, its radius and its height, as parts of the tree's height. */
const TIERS = [[0.15, 0.4, 0.36], [0.36, 0.32, 0.31], [0.54, 0.24, 0.28], [0.7, 0.165, 0.3]];
/** Where the baubles hang: [tier, degrees round from the front], lowest first. */
const BAUBLES = [[0, -52], [0, 18], [0, -16], [0, 54], [1, -40], [1, 38], [1, 0], [2, -28], [2, 26], [3, 0]];
const BAUBLE_COLOURS = ['#ff3b3b', '#ffc531', '#4aa8ff', '#ff6fb0', '#f4f6fa'];
/** A fir tree `h` tall in a red pot, bare. Its place is the floor under it. */
function fir(h) {
  const parts = [
    { geometry: new THREE.CylinderGeometry(0.05 * h, 0.06 * h, 0.2 * h, 10), matrix: place(0, 0.1 * h, 0), color: '#7a4a26' },
    { geometry: new THREE.CylinderGeometry(0.15 * h, 0.115 * h, 0.14 * h, 24), matrix: place(0, 0.07 * h, 0), color: '#d8362f', shade: [0.8, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.156 * h, 0.156 * h, 0.035 * h, 24), matrix: place(0, 0.135 * h, 0), color: '#fff6e6' },
  ];
  TIERS.forEach(([y, r, tall], i) => {
    parts.push({ geometry: new THREE.ConeGeometry(r * h, tall * h, 32), matrix: place(0, (y + tall / 2) * h, 0), color: i % 2 ? '#34ad62' : '#2a9c56', shade: [0.62, 1.2] });
  });
  return solid(parts);
}
/** A bauble's place on a tree `h` tall. */
function baubleSpot(h, [tier, turn], out = 0.9) {
  const [y, r] = TIERS[tier];
  const a = (turn * Math.PI) / 180;
  return [Math.sin(a) * r * h * out, (y + 0.03) * h, Math.cos(a) * r * h * out];
}
/** The string of lights: `n` lamps up a tree `h` tall, winding round it. */
function lampSpot(h, j, n) {
  const s = j / (n - 1);
  const y = 0.2 + s * 0.72, r = (0.4 - s * 0.33) * 0.98;
  const a = s * Math.PI * 6.2 + 0.5;
  return [Math.sin(a) * r * h, y * h, Math.cos(a) * r * h];
}

/** A wrapped box with a ribbon and a bow, `s` across. Its place is under it. */
function gift(s, color, ribbon) {
  const g = new THREE.Group();
  const h = s * 0.82;
  g.add(solid([
    { geometry: new THREE.BoxGeometry(s, h, s), matrix: place(0, h / 2, 0), color, shade: [0.84, 1.04] },
    { geometry: new THREE.BoxGeometry(s * 1.08, s * 0.16, s * 1.08), matrix: place(0, h, 0), color, shade: [0.95, 1.12] },
    { geometry: new THREE.BoxGeometry(s * 1.1, h + s * 0.18, s * 0.17), matrix: place(0, h / 2 + s * 0.02, 0), color: ribbon },
    { geometry: new THREE.BoxGeometry(s * 0.17, h + s * 0.18, s * 1.1), matrix: place(0, h / 2 + s * 0.02, 0), color: ribbon },
    ...[-1, 1].map((k) => ({ geometry: new THREE.SphereGeometry(s * 0.17, 12, 8), matrix: place(k * s * 0.17, h + s * 0.19, 0, { sy: 0.6, sz: 0.55, rz: k * 0.5 }), color: ribbon, shade: [0.9, 1.1] })),
    { geometry: new THREE.SphereGeometry(s * 0.08, 10, 8), matrix: place(0, h + s * 0.15, 0), color: ribbon },
  ]));
  return g;
}

/** A steel plate of gulal, `r` across: five little hills of colour. */
function colourPlate(r) {
  const heaps = [['#ff3f8e', -0.5, 0.1], ['#ffd21f', 0.5, 0.1], ['#3ecf6a', -0.26, -0.48], ['#3b8dff', 0.3, -0.46], ['#ff7a1a', 0, 0.56], ['#a55cf0', 0, 0]];
  return solid([
    { geometry: new THREE.CylinderGeometry(r, r * 0.9, r * 0.06, 36), matrix: place(0, r * 0.03, 0), color: '#e4e9ef', shade: [0.8, 1.05] },
    { geometry: new THREE.TorusGeometry(r, r * 0.045, 8, 36), matrix: place(0, r * 0.07, 0, { rx: Math.PI / 2 }), color: '#f6f8fb' },
    ...heaps.map(([color, x, z]) => ({ geometry: new THREE.ConeGeometry(r * 0.27, r * 0.3, 18), matrix: place(x * r, r * 0.2, z * r), color, shade: [0.86, 1.12] })),
  ]);
}

/** The new moon: a thin bright crescent `r` in radius, open to the upper right. */
function crescent(r) {
  const d = r * 0.42, r2 = r * 0.86;
  const x = (d * d + r * r - r2 * r2) / (2 * d), y = Math.sqrt(r * r - x * x);
  const a = Math.atan2(y, x), low = Math.atan2(-y, x - d), high = Math.atan2(y, x - d) - Math.PI * 2;
  const s = new THREE.Shape();
  for (let i = 0; i <= 40; i += 1) { const t = a + (i / 40) * (Math.PI * 2 - 2 * a); s[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); }
  for (let i = 1; i <= 40; i += 1) { const t = low + (i / 40) * (high - low); s.lineTo(d + Math.cos(t) * r2, Math.sin(t) * r2); }
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** The town at dusk, cut out of one colour: low roofs, one dome, one minaret. It stands up and faces the child. */
function skyline(color, lamp, grand = true) {
  const s = new THREE.Shape();
  const foot = -0.7;
  s.moveTo(-3.3, foot);
  // Roofs, from the left: [x, height] steps.
  const roofs = [[-3.3, 0.08], [-2.95, 0.08], [-2.95, 0.2], [-2.6, 0.2], [-2.6, 0.3], [-2.15, 0.3], [-2.15, 0.52], [-1.7, 0.52], [-1.7, 0.24], [-1.3, 0.24], [-1.3, 0.44], [-0.95, 0.44], [-0.95, 0.2], [-0.5, 0.2], [-0.5, 0.36], [-0.1, 0.36], [-0.1, 0.18], [0.3, 0.18], [0.3, 0.3], [0.52, 0.3], [0.52, 0.58]];
  for (const [x, y] of roofs) s.lineTo(x, y);
  const cx = 0.98, base = 0.58, R = 0.38;
  if (grand) {
    // The dome: a drum, then a round top that comes to a point.
    for (let i = 0; i <= 24; i += 1) {
      const a = Math.PI - (i / 24) * Math.PI;
      const lift = Math.sin(a) ** 0.82;
      s.lineTo(cx + Math.cos(a) * R, base + lift * R * 1.08);
    }
    s.lineTo(1.44, 0.58); s.lineTo(1.44, 0.3); s.lineTo(1.62, 0.3);
    // The minaret: a thin tower, a balcony, a little cap.
    s.lineTo(1.62, 1.02); s.lineTo(1.57, 1.02); s.lineTo(1.57, 1.08); s.lineTo(1.63, 1.08); s.lineTo(1.63, 1.26);
    for (let i = 0; i <= 10; i += 1) { const a = Math.PI - (i / 10) * Math.PI; s.lineTo(1.7 + Math.cos(a) * 0.07, 1.26 + Math.sin(a) * 0.12); }
    s.lineTo(1.77, 1.08); s.lineTo(1.83, 1.08); s.lineTo(1.83, 1.02); s.lineTo(1.78, 1.02); s.lineTo(1.78, 0.3);
  } else for (const [x, y] of [[0.9, 0.58], [0.9, 0.34], [1.4, 0.34], [1.4, 0.5], [1.78, 0.5], [1.78, 0.3]]) s.lineTo(x, y);
  for (const [x, y] of [[2.05, 0.3], [2.05, 0.46], [2.5, 0.46], [2.5, 0.24], [2.9, 0.24], [2.9, 0.1], [3.3, 0.1], [3.3, foot]]) s.lineTo(x, y);
  s.closePath();
  const g = new THREE.Group();
  g.add(bright(new THREE.ShapeGeometry(s, 4), color));
  // The dome's point, and the windows with their lamps lit.
  if (grand) g.add(bright(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), color).translateX(cx).translateY(base + R * 1.08 + 0.07));
  const windows = [[-1.95, 0.34], [-1.5, 0.1], [-1.12, 0.26], [-0.72, 0.04], [-0.3, 0.2], [0.1, 0.02], [2.3, 0.26], ...(grand ? [[0.8, 0.36], [1.16, 0.36], [0.98, 0.4], [1.7, 0.72]] : [[1.1, 0.2], [1.6, 0.34]])];
  const panes = [];
  for (const [x, y] of windows) {
    const pane = new THREE.Shape();
    pane.moveTo(-0.035, 0); pane.lineTo(0.035, 0); pane.lineTo(0.035, 0.07); pane.absarc(0, 0.07, 0.035, 0, Math.PI, false); pane.lineTo(-0.035, 0);
    panes.push({ geometry: new THREE.ShapeGeometry(pane, 6), matrix: place(x, y, 0.004), color: '#ffffff' });
  }
  g.add(bright(mergeParts(panes), lamp));
  return g;
}

/** A string of marigolds hanging from a peg, `long` metres of it: its place is the peg. */
function marigolds(long, first) {
  const parts = [];
  const n = Math.round(long / 0.155);
  for (let i = 0; i < n; i += 1) {
    parts.push({ geometry: new THREE.SphereGeometry(0.082, 14, 10), matrix: place(0, -0.12 - i * 0.155, 0, { sy: 0.78 }), color: (i + first) % 2 ? '#ffc21f' : '#ff8a1a', lumpy: 0.22, shade: [0.82, 1.1] });
  }
  // Two mango leaves at the top, a little bell of a flower at the foot.
  for (const s of [-1, 1]) parts.push({ geometry: petal(0.24, 0.11), matrix: place(0, -0.02, 0.01, { rz: Math.PI + s * 0.55 }), color: '#3f9d4a' });
  parts.push({ geometry: new THREE.ConeGeometry(0.075, 0.13, 12), matrix: place(0, -0.15 - n * 0.155, 0), color: '#ff5a2a', shade: [0.85, 1.1] });
  return solid(parts, false);
}

/** A soft white cloud, `w` wide. */
function cloud(w) {
  const lumps = [[0, 0, 0.26], [-0.27, -0.03, 0.19], [0.28, -0.02, 0.21], [-0.12, 0.1, 0.2], [0.14, 0.11, 0.18], [-0.44, -0.07, 0.12], [0.46, -0.06, 0.13]];
  const parts = lumps.map(([x, y, r]) => ({ geometry: new THREE.SphereGeometry(r * w, 18, 12), matrix: place(x * w, y * w, 0, { sz: 0.35 }), color: '#ffffff' }));
  const mesh = bright(mergeParts(parts), '#ffffff');
  mesh.material.vertexColors = false;
  return mesh;
}

/* -------------------------------------------------------- the play -- */

/** What the two wear, by act: [her frock, its edge, his kurta, its edge]. */
const CLOTHES = {
  hello: ['#e8347a', '#ffd23c', '#ffb81f', '#e8532a'],
  holi: ['#ffffff', '#f3f0ea', '#ffffff', '#f3f0ea'],
  tree: ['#e2352f', '#ffffff', '#2f9d57', '#ffffff'],
  gifts: ['#e2352f', '#ffffff', '#2f9d57', '#ffffff'],
  eid: ['#12a79a', '#ffd76a', '#fbfbf2', '#d9b24a'],
};

/** The five things of the last step, in the order they light. */
const EMBLEMS = ['diya', 'kite', 'plate', 'tree', 'moon'];

AFRAME.registerComponent('utsavnatak', {
  schema: {
    acts: { type: 'string', default: '' },
    /** How tall the stand is: its top is the entity's place. */
    stand: { type: 'number', default: 0.5 },
    /** The stand's half-width and half-depth. */
    wide: { type: 'number', default: 1.8 },
    deep: { type: 'number', default: 0.7 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    const { stand: H, wide: WIDE, deep: DEEP } = this.data;

    // The page.
    this.RADIUS = 46;
    this.page = pageDome(this.RADIUS);
    this.top = new THREE.Color(PAGES.hello[0]);
    this.low = new THREE.Color(PAGES.hello[1]);
    this.wantTop = new THREE.Color(); this.wantLow = new THREE.Color();
    paintPage(this.page, this.top, this.low, this.RADIUS);
    this.painted = '';
    root.add(this.page);

    // The stand: a low oval table, a pale top, a warm side.
    const table = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.07, 72), matrix: place(0, -0.035, 0, { sx: WIDE, sz: DEEP }), color: '#ffe3b4' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, H - 0.07, 72, 1, true), matrix: place(0, -0.07 - (H - 0.07) / 2, 0, { sx: WIDE, sz: DEEP }), color: '#ee9d60', shade: [0.8, 1.02] },
    ], false);
    table.userData.receiveShadow = true;
    root.add(table);

    // The two children: an older sister and her little brother.
    this.didi = child({ girl: true, skin: '#dba274', hair: '#2a1710', size: 1.12, seed: 0.4 });
    this.bhai = child({ girl: false, skin: '#cf9566', hair: '#22130c', size: 1.03, seed: 1.9 });
    root.add(this.didi.group, this.bhai.group);
    this.worn = '';

    // A set for each act: shown only on its own step.
    const set = () => { const g = new THREE.Group(); g.visible = false; root.add(g); return g; };
    this.sets = {};

    /* hello, and ask: a pale round of light, strings of marigolds, petals */
    const hello = this.sets.hello = set();
    this.round = bright(new THREE.CircleGeometry(1.55, 80), '#fff7e2');
    this.round.position.set(0, 0.95, -1.3);
    root.add(this.round);
    // Strings of marigolds hang at either side, as they do at a door on a festival day.
    this.STRINGS = [-1.74, -1.46, 1.46, 1.74];
    this.strings2 = [[2.0, 1.4, 0], [2.0, 0.93, 1], [2.0, 0.93, 0], [2.0, 1.4, 1]].map(([y, long, first], i) => {
      const m = marigolds(long, first);
      m.position.set(this.STRINGS[i], y, -0.42);
      root.add(m);
      return m;
    });
    this.petals = dots(40, 0.15, (i) => (i % 3 ? '#ff9a1f' : '#ffcf2e'));
    hello.add(this.petals);

    /* diwali: a step, five diyas, the little diyas the children carry */
    const diwali = this.sets.diwali = set();
    this.ROW = [-1.14, -0.57, 0, 0.57, 1.14];
    const stepParts = [
      { geometry: new THREE.BoxGeometry(2.86, 0.09, 0.46), matrix: place(0, 0.045, 0.3), color: '#b4532f', shade: [0.8, 1.06] },
      { geometry: new THREE.BoxGeometry(2.9, 0.025, 0.5), matrix: place(0, 0.1, 0.3), color: '#e08a4e' },
    ];
    // A marigold between each two diyas.
    for (let i = 0; i < 4; i += 1) {
      stepParts.push({ geometry: new THREE.SphereGeometry(0.06, 12, 8), matrix: place(-0.855 + i * 0.57, 0.14, 0.4, { sy: 0.62 }), color: i % 2 ? '#ffb01f' : '#ff7a1a', lumpy: 0.25, shade: [0.85, 1.1] });
    }
    diwali.add(solid(stepParts));
    this.diyas = this.ROW.map((x) => { const d = diya(0.42); d.group.position.set(x, 0.112, 0.3); diwali.add(d.group); return d; });
    this.carried = [0, 1].map(() => { const d = diya(0.17); root.add(d.group); d.group.visible = false; return d; });
    this.warmth = glow('#ffab4a', { add: false });
    root.add(this.warmth);
    this.sparks = dots(22, 0.075, (i) => (i % 2 ? '#ffe08a' : '#ffb347'), { add: true });
    root.add(this.sparks);
    // Stars on the night pages, far behind.
    this.stars = dots(46, 0.2, (i) => (i % 4 ? '#ffffff' : '#ffe9a8'), { add: true });
    {
      const p = this.stars.geometry.getAttribute('position');
      for (let i = 0; i < 46; i += 1) p.setXYZ(i, (rnd(i, 1) - 0.5) * 17, 0.5 + rnd(i, 2) * 5.2, -7 - rnd(i, 3) * 2);
      p.needsUpdate = true;
    }
    root.add(this.stars);
    // A string of little lamps along the front of the stand, in two halves that take turns to shine.
    this.lamps = [0, 1].map((half) => {
      const parts = [];
      for (let j = half; j < 22; j += 2) {
        const a = Math.PI * (0.22 + 0.56 * (j / 21));
        parts.push({ geometry: new THREE.SphereGeometry(0.024, 8, 6), matrix: place(Math.cos(a) * WIDE * 0.995, -0.1 - 0.06 * Math.abs(Math.sin(a * 9.5)), Math.sin(a) * DEEP * 0.995 + 0.012), color: '#ffffff' });
      }
      const m = bright(mergeParts(parts), '#ffd76a');
      m.material.vertexColors = false;
      root.add(m);
      return m;
    });

    /* rangoli: a slab of the floor tipped up, the pattern, two diyas at its foot */
    const rang = this.sets.rangoli = set();
    this.SLAB = { r: 0.72, y: 0.69, z: -0.1, tip: 0.62 };
    this.slab = new THREE.Group();
    this.slab.position.set(0, this.SLAB.y, this.SLAB.z);
    this.slab.rotation.x = -this.SLAB.tip;
    this.slab.add(solid([
      { geometry: new THREE.CylinderGeometry(this.SLAB.r, this.SLAB.r, 0.05, 64), matrix: place(0, 0, -0.027, { rx: Math.PI / 2 }), color: '#a2452f', shade: [0.9, 1.06] },
      { geometry: new THREE.TorusGeometry(this.SLAB.r, 0.022, 8, 64), matrix: place(0, 0, 0), color: '#e8a467' },
    ]));
    this.rings = rangoli(this.SLAB.r);
    Object.values(this.rings).forEach((m) => this.slab.add(m));
    this.heartDiya = diya(0.17);
    this.heartDiya.group.rotation.x = this.SLAB.tip;
    this.heartDiya.group.position.set(0, -0.05, 0.03);
    this.slab.add(this.heartDiya.group);
    rang.add(this.slab);
    // What holds the slab up, behind.
    rang.add(solid([{ geometry: new THREE.BoxGeometry(0.5, 0.6, 0.3), matrix: place(0, 0.3, -0.52), color: '#8a3a26', shade: [0.8, 1] }]));
    this.footDiyas = [-1, 1].map((s) => { const d = diya(0.26); d.group.position.set(s * 0.66, 0, 0.44); rang.add(d.group); return d; });
    this.pinch = glow('#ffffff', { add: false });
    root.add(this.pinch);
    this.powder = dots(10, 0.05, () => '#ffffff');
    root.add(this.powder);

    /* kite: two kites, their strings and spools, two clouds */
    const kites = this.sets.kite = set();
    this.kites = [kite(0.92, '#ff3b3b', '#ffc531', '#ff3b3b'), kite(0.92, '#3ecf6a', '#ff4f9a', '#a55cf0')];
    this.strings = this.kites.map((k) => { const c = cord('#ffffff'); kites.add(k.group, c); return c; });
    this.spools = [0, 1].map((i) => {
      const spool = solid([
        { geometry: new THREE.CylinderGeometry(0.05, 0.05, 0.13, 14), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: i ? '#ff7a1a' : '#4aa8ff' },
        ...[-1, 1].map((s) => ({ geometry: new THREE.CylinderGeometry(0.068, 0.068, 0.012, 16), matrix: place(s * 0.07, 0, 0, { rz: Math.PI / 2 }), color: '#fff6e6' })),
        { geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: '#8a5230' },
      ]);
      kites.add(spool);
      return spool;
    });
    this.clouds = [cloud(1.5), cloud(1.05)];
    this.clouds.forEach((c) => kites.add(c));

    /* holi: a plate of gulal on a stool, clouds of colour, colour on the page */
    const holi = this.sets.holi = set();
    holi.add(solid([
      { geometry: new THREE.CylinderGeometry(0.2, 0.17, 0.05, 24), matrix: place(0, 0.215, 0.34), color: '#d99a55', shade: [0.9, 1.06] },
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ geometry: new THREE.CylinderGeometry(0.02, 0.016, 0.2, 8), matrix: place(a * 0.11, 0.1, 0.34 + b * 0.09), color: '#b9773c' })),
    ]));
    const plate = colourPlate(0.27);
    plate.position.set(0, 0.24, 0.34);
    plate.rotation.x = 0.5;
    holi.add(plate);
    this.GULAL = ['#ff3f8e', '#ffd21f', '#3ecf6a', '#3b8dff', '#ff7a1a', '#a55cf0'];
    this.puffs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const p = glow(this.GULAL[i % 6], { add: false }); holi.add(p); return p; });
    this.blots = [0, 1, 2, 3, 4, 5].map((i) => { const b = glow(this.GULAL[i], { add: false }); holi.add(b); return b; });
    this.dust = dots(40, 0.07, (i) => this.GULAL[i % 6]);
    holi.add(this.dust);

    /* tree, and gifts: the tree, its baubles, its lights and star, snow, boxes */
    const xmas = this.sets.tree = set();
    this.TREE = { x: 0.88, z: -0.06, h: 1.5 };
    const treeAt = new THREE.Group();
    treeAt.position.set(this.TREE.x, 0, this.TREE.z);
    xmas.add(treeAt);
    this.halo = glow('#bff5cf');
    xmas.add(this.halo);
    treeAt.add(fir(this.TREE.h));
    this.baubles = oneByOne(BAUBLES.length, (i) => {
      const [x, y, z] = baubleSpot(this.TREE.h, BAUBLES[i]);
      return [
        { geometry: new THREE.SphereGeometry(0.062, 16, 12), matrix: place(x, y, z), color: BAUBLE_COLOURS[i % 5], shade: [0.8, 1.2] },
        { geometry: new THREE.SphereGeometry(0.017, 8, 6), matrix: place(x - 0.02, y + 0.03, z + 0.05), color: '#ffffff' },
      ];
    });
    treeAt.add(this.baubles);
    this.LAMPS = 30;
    this.treeLamps = [0, 1].map((half) => {
      const m = oneByOne(this.LAMPS / 2, (i) => {
        const [x, y, z] = lampSpot(this.TREE.h, i * 2 + half, this.LAMPS);
        return [{ geometry: new THREE.SphereGeometry(0.026, 8, 6), matrix: place(x, y, z), color: '#ffffff' }];
      });
      m.material = new THREE.MeshBasicMaterial({ color: '#fff2a8', fog: false, toneMapped: false });
      treeAt.add(m);
      return m;
    });
    this.lampLight = dots(this.LAMPS, 0.17, (i) => (i % 2 ? '#ffd76a' : '#ffb0d0'), { add: true });
    {
      const p = this.lampLight.geometry.getAttribute('position');
      for (let j = 0; j < this.LAMPS; j += 1) { const [x, y, z] = lampSpot(this.TREE.h, j, this.LAMPS); p.setXYZ(j, x, y, z + 0.03); }
      p.needsUpdate = true;
    }
    treeAt.add(this.lampLight);
    this.star = bright(starShape(0.15), '#ffd84a');
    this.starLight = glow('#ffe27a');
    xmas.add(this.star, this.starLight);
    this.snow = dots(34, 0.09, () => '#ffffff');
    xmas.add(this.snow);
    this.underTree = [gift(0.24, '#ffc531', '#e2352f'), gift(0.19, '#4aa8ff', '#ffffff'), gift(0.16, '#ff6fb0', '#ffd23c')];
    [[0.36, 0.34, 0.3], [1.3, 0.3, -0.4], [0.66, 0.44, 0.9]].forEach(([x, z, turn], i) => { this.underTree[i].position.set(x, 0, z); this.underTree[i].rotation.y = turn; xmas.add(this.underTree[i]); });
    this.given = [gift(0.22, '#e2352f', '#ffd23c'), gift(0.22, '#4aa8ff', '#ffffff')];
    this.given.forEach((g) => xmas.add(g));
    this.twinkle = dots(12, 0.12, (i) => (i % 2 ? '#fff6c2' : '#ffffff'), { add: true });
    root.add(this.twinkle);

    /* eid: the town at dusk, the new moon and its star, a bowl of sevaiyan */
    const eid = this.sets.eid = set();
    this.far = skyline('#6f55a8', '#ffd98a', false);
    this.far.position.set(-0.5, 0.06, -0.92);
    this.far.scale.set(-1.05, 0.8, 1);
    this.near = skyline('#4a3a8c', '#ffe9a8');
    this.near.position.set(0, 0, -0.74);
    eid.add(this.far, this.near);
    this.moon = bright(crescent(0.43), '#fff4c8');
    this.moon.rotation.z = -0.45;
    this.moonLight = glow('#ffe7a0');
    this.moonStar = bright(starShape(0.1, 0.42), '#fff4c8');
    eid.add(this.moonLight, this.moon, this.moonStar);
    // A low table, a bowl, sevaiyan with nuts on top.
    const bowl = [[0, 0], [0.09, 0], [0.16, 0.05], [0.19, 0.11], [0.185, 0.12], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
    eid.add(solid([
      { geometry: new THREE.CylinderGeometry(0.25, 0.25, 0.04, 28), matrix: place(0.62, 0.24, 0.36), color: '#b9773c', shade: [0.9, 1.08] },
      { geometry: new THREE.CylinderGeometry(0.05, 0.11, 0.22, 12), matrix: place(0.62, 0.11, 0.36), color: '#9a5f2c' },
      { geometry: new THREE.LatheGeometry(bowl, 28), matrix: place(0.62, 0.26, 0.36), color: '#fdfdf8', shade: [0.85, 1.05] },
      { geometry: new THREE.TorusGeometry(0.188, 0.012, 6, 28), matrix: place(0.62, 0.378, 0.36, { rx: Math.PI / 2 }), color: '#3b8dff' },
      { geometry: new THREE.SphereGeometry(0.172, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), matrix: place(0.62, 0.35, 0.36, { sy: 0.42 }), color: '#f6e3b0', lumpy: 0.1, shade: [0.9, 1.08] },
      ...[[-0.06, 0.03], [0.05, -0.04], [0.02, 0.07], [-0.02, -0.06], [0.09, 0.04]].map(([x, z], i) => ({ geometry: new THREE.SphereGeometry(0.02, 8, 6), matrix: place(0.62 + x, 0.418, 0.36 + z, { sy: 0.6 }), color: i % 2 ? '#c98a4a' : '#7ab04a' })),
    ]));

    /* ask: five things in an arc, each on a round of light */
    const ask = this.sets.ask = set();
    this.ARC = [[-1.26, 1.02], [-0.8, 1.63], [0, 1.82], [0.8, 1.63], [1.26, 1.02]];
    this.emblems = EMBLEMS.map((key, i) => {
      const g = new THREE.Group();
      g.position.set(this.ARC[i][0], this.ARC[i][1], -0.4);
      const disc = bright(new THREE.CircleGeometry(0.31, 48), '#fff7e2');
      const rim = bright(new THREE.RingGeometry(0.31, 0.332, 48), '#ffc531');
      rim.position.z = 0.001;
      const light = glow('#ffd23c', { add: false });
      const thing = new THREE.Group();
      thing.position.z = 0.06;
      g.add(light, disc, rim, thing);
      const made = { group: g, disc, rim, light, thing };
      if (key === 'diya') {
        made.diya = diya(0.36);
        made.diya.group.position.set(0, -0.19, 0);
        made.diya.group.rotation.x = 0.25;
        thing.add(made.diya.group);
      } else if (key === 'kite') {
        made.kite = kite(0.37, '#ff3b3b', '#ffc531', '#ff3b3b');
        made.kite.group.position.set(-0.02, 0.08, 0);
        made.kite.group.rotation.z = 0.25;
        thing.add(made.kite.group);
      } else if (key === 'plate') {
        const p = colourPlate(0.23);
        p.rotation.x = 1.05;
        p.position.set(0, -0.03, 0);
        thing.add(p);
      } else if (key === 'tree') {
        const h = 0.52, t = new THREE.Group();
        t.position.set(0, -0.28, 0);
        t.add(fir(h));
        t.add(solid(BAUBLES.map((b, j) => { const [x, y, z] = baubleSpot(h, b); return { geometry: new THREE.SphereGeometry(0.026, 10, 8), matrix: place(x, y, z), color: BAUBLE_COLOURS[j % 5] }; }), false));
        const top = bright(starShape(0.065), '#ffd84a');
        top.position.set(0, h + 0.03, 0.01);
        t.add(top);
        thing.add(t);
      } else {
        const m = bright(crescent(0.2), '#ffc531');
        m.rotation.z = -0.45;
        m.position.set(-0.03, 0, 0);
        const s = bright(starShape(0.06, 0.42), '#ffc531');
        s.position.set(0.12, 0.09, 0);
        thing.add(m, s);
      }
      ask.add(g);
      return made;
    });
  },

  /** Dress the two for an act (only when it changes). */
  dress(act) {
    const key = CLOTHES[act] ? act : 'hello';
    if (this.worn === key) return;
    this.worn = key;
    const [a, b, c, d] = CLOTHES[key];
    this.didi.cloth.color.set(a); this.didi.trim.color.set(b);
    this.bhai.cloth.color.set(c); this.bhai.trim.color.set(d);
  },

  /** A hand's place on the stand. */
  hand(who, i, out) {
    who.group.updateMatrixWorld(true);
    who.hands[i].getWorldPosition(out);
    return this.root.worldToLocal(out);
  },
  /** The middle of a child's two hands. */
  hands(who, out) {
    this.hand(who, 0, out);
    this.hand(who, 1, H);
    return out.add(H).multiplyScalar(0.5);
  },

  tick(time, delta) {
    if (!showing(this.el)) return;
    const act = this.acts[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const { didi, bhai } = this;

    /* The page: it goes over to the act's colour in about half a second. */
    this.page.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const [top, low] = PAGES[act] ?? PAGES.hello;
    this.wantTop.set(top); this.wantLow.set(low);
    if (this.painted !== act || !this.top.equals(this.wantTop) || !this.low.equals(this.wantLow)) {
      const k = this.painted === '' ? 1 : Math.min(1, (delta || 16) / 260);
      this.top.lerp(this.wantTop, k); this.low.lerp(this.wantLow, k);
      const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.004;
      if (near(this.top, this.wantTop) && near(this.low, this.wantLow)) { this.top.copy(this.wantTop); this.low.copy(this.wantLow); }
      paintPage(this.page, this.top, this.low, this.RADIUS);
      this.painted = act;
    }

    /* Everything at rest and put away; the act then brings out what it needs. */
    rest(didi); rest(bhai);
    this.dress(act);
    for (const s of Object.values(this.sets)) s.visible = false;
    this.round.visible = false;
    const garlands = act === 'hello' || act === 'ask';
    this.strings2.forEach((m, i) => { m.visible = garlands && (act === 'hello' || i === 0 || i === 3); m.position.x = this.STRINGS[i] * (act === 'ask' ? 1.07 : 1); m.rotation.z = 0.05 * Math.sin(T * 1.3 + i * 1.1); });
    for (const d of this.carried) d.group.visible = false;
    this.warmth.visible = false; this.sparks.visible = false; this.stars.visible = false; this.twinkle.visible = false;
    this.lamps.forEach((m) => { m.visible = false; });
    this.pinch.visible = false; this.powder.visible = false;

    /* The moves the acts share. */
    const blink = (who, mouth = 'smile') => look(who, (T + who.seed * 2.1) % 3.6 < 0.13 ? 'shut' : 'open', mouth);
    const bounce = (who, high = 0.05, speed = 4, phase = 0) => { who.body.position.y = high * Math.abs(Math.sin(T * speed + phase + who.seed)); };
    const wave = (who, i, much) => { armPose(who, i, 0.22 + much * (1.95 + 0.28 * Math.sin(T * 7 + who.seed)), 0.3 * much); };
    const cheer = (who, much) => { who.arms.forEach((a, i) => armPose(who, i, 0.22 + much * (1.95 + 0.2 * Math.sin(T * 8 + i * 2 + who.seed)), 0.25 * much)); };
    const standAt = (who, x, z = 0, turn = 0) => { who.group.position.set(x, 0, z); who.group.rotation.y = turn; };
    /** The string of lamps along the stand: `on` 0 to 1, the two halves taking turns to be bright. */
    const lampsOn = (on, color = '#ffd76a', other = color) => {
      this.lamps.forEach((m, i) => {
        m.visible = on > 0.01;
        const k = on * (0.72 + 0.28 * Math.sin(T * 3.2 + i * Math.PI));
        m.material.color.set(i ? other : color).multiplyScalar(0.35 + 0.65 * k);
      });
    };
    const starsOn = (much) => { this.stars.visible = true; this.stars.material.opacity = much * (0.75 + 0.2 * Math.sin(T * 1.7)); };
    /** Small lights that rise and fade, round a place: `n` of them, `wide` across, `high` up. */
    const rise = (points, n, x, y, z, wide, high, much, speed = 0.32) => {
      points.visible = much > 0.01;
      points.material.opacity = much;
      const p = points.geometry.getAttribute('position');
      for (let i = 0; i < points.userData.count; i += 1) {
        if (i >= n) { p.setXYZ(i, 0, -50, 0); continue; }
        const k = (T * speed * (0.7 + 0.6 * rnd(i, 5)) + rnd(i, 6)) % 1;
        p.setXYZ(i, x + (rnd(i, 7) - 0.5) * wide + 0.06 * Math.sin(T * 2 + i), y + k * high, z + (rnd(i, 8) - 0.5) * 0.3);
      }
      p.needsUpdate = true;
    };
    /** Things that fall slowly down the page, behind the stand. */
    const fall = (points, speed, sway) => {
      const p = points.geometry.getAttribute('position');
      for (let i = 0; i < points.userData.count; i += 1) {
        const k = (T * speed * (0.6 + 0.8 * rnd(i, 11)) + rnd(i, 12)) % 1;
        p.setXYZ(i, (rnd(i, 13) - 0.5) * 5.2 + sway * Math.sin(T * 0.9 + i * 1.7), 2.9 - k * 3.6, -0.7 - rnd(i, 14) * 1.6);
      }
      p.needsUpdate = true;
    };

    switch (act) {
      case 'diwali': {
        this.sets.diwali.visible = true;
        starsOn(1);
        // When each diya of the row is lit, and by whom: she lights three from the left, he two from the right.
        const LIT = [0.9, 1.65, 2.4, 2.1, 1.3];
        const tip = (who, mine) => Math.max(...mine.map((i) => during(t, LIT[i] - 0.4, LIT[i] + 0.22, 0.2)));
        const gx = track(t, [[0, -1.14], [1.1, -1.14], [1.42, -0.57], [1.86, -0.57], [2.16, 0], [2.7, 0], [3.3, -0.6]]);
        const bx = track(t, [[0, 1.14], [1.52, 1.14], [1.86, 0.57], [2.5, 0.57], [3.1, 0.6]]);
        const done = ramp(t, 3.1, 3.6);
        [[didi, gx, [0, 1, 2]], [bhai, bx, [3, 4]]].forEach(([who, x, mine], n) => {
          const k = tip(who, mine);
          standAt(who, x, -0.16);
          who.body.rotation.x = 0.3 * k;
          who.head.rotation.x = 0.25 * k;
          // Both hands hold the little diya; to light one of the row it is tipped forward and down to it.
          const hy = 0.5 - 0.12 * k + 0.1 * done * during(t, 3.4, 99, 0.4), hz = 0.06 + 0.16 * k;
          armTo(who, 0, x - 0.05, hy, hz); armTo(who, 1, x + 0.05, hy, hz);
          const d = this.carried[n];
          d.group.visible = true;
          this.hands(who, P);
          d.group.position.set(P.x, P.y - 0.03, P.z + 0.04);
          d.group.rotation.set(0.75 * k, 0, 0);
          burn(d, 1, T, n * 2);
          gaze(who, 0, -0.7 * (1 - done));
          if (done > 0.5) { blink(who, 'laugh'); bounce(who, 0.035, 3.4); } else look(who, 'open', k > 0.4 ? 'oh' : 'smile');
        });
        let lit = 0;
        this.diyas.forEach((d, i) => { const k = pop(t, LIT[i], 0.4); burn(d, k, T, i * 1.3); lit += clamp01(k); });
        // The light grows on the page as each one is lit.
        this.warmth.material.color.set('#ffab4a');
        shine(this.warmth, 0, 0.7, -0.75, 2.2 + 0.72 * lit + 0.1 * Math.sin(T * 2.3), 0.085 * lit + 0.08 * done);
        lampsOn(ramp(t, 3.0, 3.8));
        rise(this.sparks, 22, 0, 0.5, -0.64, 2.9, 1.15, 0.85 * ramp(t, 2.8, 3.8), 0.22);
        break;
      }

      case 'rangoli': {
        this.sets.rangoli.visible = true;
        starsOn(1);
        lampsOn(1);
        const { r, y, z, tip } = this.SLAB;
        // Each ring is drawn piece by piece; the newest piece is where the powder is falling.
        let newest = null;
        for (const ring of RANGOLI) {
          const n = ((t - ring.from) / (ring.to - ring.from)) * ring.count;
          show(this.rings[ring.key], n + 1 > 0 && t >= ring.from ? n + 1 : 0);
          if (t >= ring.from && t < ring.to) newest = { ring, i: Math.min(ring.count - 1, Math.floor(n)) };
        }
        standAt(didi, -1.24, 0.12, 0.5);
        standAt(bhai, 1.24, 0.12, -0.5);
        const made = ramp(t, 5.0, 5.5);
        if (newest) {
          const [u, v] = rangoliSpot(newest.ring.key, newest.i);
          // The place on the tipped slab, in the stand's own measure.
          P.set(u * r, y + v * r * Math.cos(tip), z + 0.03 - v * r * Math.sin(tip));
          const who = u < 0 ? didi : bhai, arm = u < 0 ? 1 : 0;
          armTo(who, arm, P.x, P.y + 0.1, P.z + 0.16);
          who.body.rotation.z = (u < 0 ? -1 : 1) * 0.1;
          shine(this.pinch, P.x, P.y, P.z + 0.05, 0.2 + 0.06 * Math.sin(t * 30), 0.6);
          this.pinch.material.color.set(newest.ring.color);
          // Powder falling from the hand to the slab.
          this.hand(who, arm, Q);
          this.powder.visible = true;
          this.powder.material.color.set(newest.ring.color);
          const p = this.powder.geometry.getAttribute('position');
          for (let i = 0; i < 10; i += 1) { const k = (t * 3 + i / 10) % 1; p.setXYZ(i, Q.x + (P.x - Q.x) * k + 0.02 * Math.sin(i * 9), Q.y + (P.y - Q.y) * k - 0.05 * Math.sin(Math.PI * k), Q.z + (P.z - Q.z) * k + 0.04); }
          p.needsUpdate = true;
        }
        for (const who of [didi, bhai]) {
          const side = who === didi ? 1 : -1;
          gaze(who, side * 0.9, 0.1);
          who.head.rotation.y = side * 0.25 * (1 - made);
          if (made > 0.5) { blink(who, 'laugh'); cheer(who, during(t, 5.2, 99, 0.4)); bounce(who, 0.04, 3.6); } else blink(who, 'smile');
        }
        // Last, the diya in its middle is lit.
        this.heartDiya.group.visible = t > 4.9;
        this.heartDiya.group.scale.setScalar(Math.max(0.001, pop(t, 4.9, 0.3)));
        burn(this.heartDiya, pop(t, 5.3, 0.4), T, 3);
        this.footDiyas.forEach((d, i) => burn(d, 1, T, i * 4));
        this.warmth.material.color.set('#ffab4a');
        shine(this.warmth, 0, 0.72, -0.9, 3.6 + 0.1 * Math.sin(T * 2.3), 0.22 + 0.18 * made);
        rise(this.sparks, 16, 0, 0.3, -0.64, 2.7, 1.5, 0.8 * made, 0.2);
        break;
      }

      case 'kite': {
        this.sets.kite.visible = true;
        standAt(didi, -0.62, 0.06, 0.12);
        standAt(bhai, 0.62, 0.06, -0.12);
        const up = ramp(t, 0.3, 2.3);
        // He lets his dip and brings it up again.
        const dipAt = (t - 4.3) / 1.5, dip = dipAt > 0 && dipAt < 1 ? Math.sin(Math.PI * dipAt) : 0;
        [[didi, -1], [bhai, 1]].forEach(([who, s], i) => {
          const k = this.kites[i];
          const tug = 0.5 + 0.5 * Math.sin(T * 2.6 + i * 2.2);
          const fly = [s * (1.24 + 0.07 * Math.sin(T * 0.9 + i * 2)), (i ? 1.47 : 1.52) + 0.05 * Math.sin(T * 1.3 + i), -0.42];
          const from = [s * 1.14, 0.6, 0.16];
          k.group.position.set(from[0] + (fly[0] - from[0]) * up, from[1] + (fly[1] - from[1]) * up + 0.08 * Math.sin(Math.PI * up), from[2] + (fly[2] - from[2]) * up);
          k.group.rotation.z = -s * (0.28 - 0.1 * up) + 0.1 * Math.sin(T * 1.1 + i * 3) * up;
          if (i) { k.group.position.y -= 0.3 * dip; k.group.position.x -= 0.16 * dip; k.group.rotation.z += 0.55 * Math.sin(Math.PI * 2 * clamp01(dipAt)); }
          k.group.scale.setScalar(0.45 + 0.55 * smooth(t / 0.5 + 0.2) * (0.6 + 0.4 * up));
          wag(k, T, i * 2.4, 0.6 + 0.4 * up);
          // Both hands hold the spool; they pull, and let out.
          const hx = who.group.position.x + s * 0.06, hy = 0.5 + 0.05 * tug, hz = 0.26 - 0.05 * tug;
          armTo(who, 0, hx - 0.07, hy, hz); armTo(who, 1, hx + 0.07, hy, hz);
          this.hands(who, P);
          this.spools[i].position.copy(P);
          this.spools[i].rotation.x = T * 5 * (i ? 1 : -1);
          Q.copy(k.group.position); Q.y -= k.h * 0.1 * k.group.scale.y;
          stretch(this.strings[i], P, Q);
          who.head.rotation.set(-0.3 * up, s * 0.3 * up, 0);
          gaze(who, s * 0.6 * up, 0.9 * up);
          who.body.rotation.x = -0.08 * up + 0.03 * tug;
          look(who, 'open', up > 0.6 ? 'laugh' : 'smile');
          if (i && dip > 0.3) look(who, 'open', 'oh');
          bounce(who, 0.03 * up, 3, i);
        });
        this.clouds[0].position.set(-3.9 + 0.08 * Math.sin(T * 0.2), 1.75, -3.0);
        this.clouds[1].position.set(4.2 + 0.06 * Math.sin(T * 0.23 + 1), 2.25, -3.4);
        break;
      }

      case 'holi': {
        this.sets.holi.visible = true;
        // The throws: who, when, which colour, and where its cloud opens (clear of both faces and of the name).
        const THROWS = [
          [didi, 0.5, 0, [-1.3, 1.14]], [bhai, 1.15, 1, [1.32, 1.16]], [didi, 1.8, 2, [-1.2, 0.62]], [bhai, 2.45, 3, [1.24, 0.62]],
          [didi, 3.0, 4, [0, 0.62]], [bhai, 3.4, 5, [1.0, 1.64]], [didi, 5.4, 1, [-1.0, 1.62]], [bhai, 5.9, 0, [0, 1.02]],
        ];
        const close = ramp(t, 3.5, 4.2) * (1 - ramp(t, 5.1, 5.7));
        standAt(didi, -0.66 + 0.3 * close, 0.02, 0.45);
        standAt(bhai, 0.66 - 0.3 * close, 0.02, -0.45);
        const glad = during(t, 5.2, 99, 0.3);
        [didi, bhai].forEach((who, n) => {
          const s = n ? -1 : 1;
          gaze(who, s * 0.8, 0);
          look(who, 'happy', 'laugh');
          if (t < 0.5 + n * 0.6) blink(who, 'smile');
          bounce(who, 0.04 + 0.03 * glad, 4.4, n * 1.3);
          // The inner arm throws: it swings up and forward on each of this child's throws.
          let swing = 0;
          for (const [thrower, at] of THROWS) if (thrower === who) swing = Math.max(swing, during(t, at - 0.3, at + 0.25, 0.18));
          armPose(who, n ? 0 : 1, 0.3 + 1.9 * swing, 0.7 * swing);
          armPose(who, n ? 1 : 0, 0.5 + 0.5 * glad + 0.2 * Math.sin(T * 6 + n), 0);
          if (glad > 0) cheer(who, glad);
        });
        // "We put gulal on one another": each reaches to the other's cheek, and the colour is there.
        const dab = during(t, 4.0, 5.1, 0.3);
        if (dab > 0) {
          armTo(didi, 1, bhai.group.position.x - 0.08, 0.76, 0.2);
          armTo(bhai, 0, didi.group.position.x + 0.1, 0.84, 0.2);
        }
        didi.dabs[1].visible = t > 4.45; bhai.dabs[0].visible = t > 4.45;
        didi.dabs[0].visible = t > 5.6; bhai.dabs[1].visible = t > 6.1;
        if (t > 5.6) didi.dabs[0].material.color.set('#3ecf6a');
        if (t > 6.1) bhai.dabs[1].material.color.set('#3b8dff');
        // Colour on the white clothes: one patch for every cloud thrown at them.
        const land = [0.85, 1.6, 2.5];
        [didi, bhai].forEach((who, n) => who.spots.forEach((m, i) => {
          const k = pop(t, land[i] + (n ? 0.3 : 0.65), 0.3);
          m.visible = k > 0.01;
          m.scale.set((1.5 - 0.25 * (i % 2)) * k, (1 + 0.3 * (i % 2)) * k, 0.1 * k);
        }));
        // The clouds of colour: each bursts, grows, and stays as a soft cloud.
        this.puffs.forEach((p, i) => {
          const [, at, c, [x, y]] = THROWS[i];
          const age = t - at;
          p.material.color.set(this.GULAL[c]);
          const grow = smooth(age / 0.55);
          shine(p, x + 0.04 * Math.sin(T * 0.8 + i), y + 0.03 * Math.sin(T * 1.1 + i * 2), -0.34 + i * 0.01, (0.3 + (i === 7 || i === 4 ? 0.34 : 0.5) * grow) * (1 + 0.04 * Math.sin(T * 2 + i)), age > 0 ? 0.74 * Math.min(1, age / 0.15) * (1 - 0.3 * smooth((age - 0.6) / 2)) : 0);
        });
        // The page itself takes the colours, round the edges: every one clear of the floor, so none is cut by it.
        [[-2.9, 2.05, 2.5], [3.0, 2.1, 2.6], [-3.55, 0.95, 2.0], [3.55, 0.9, 2.1], [-5.6, 0.5, 1.9], [5.7, 0.5, 1.9]].forEach(([x, y, size], i) => {
          const k = ramp(t, 0.6 + i * 0.6, 1.8 + i * 0.6);
          shine(this.blots[i], x, y, -2.6 - i * 0.05, size * (0.5 + 0.5 * k), 0.46 * k);
        });
        // Dust of every colour in the air, more of it as they play.
        const much = ramp(t, 0.5, 3);
        this.dust.material.opacity = 0.9 * much;
        {
          const p = this.dust.geometry.getAttribute('position');
          for (let i = 0; i < 40; i += 1) {
            const k = (T * 0.12 * (0.6 + rnd(i, 21)) + rnd(i, 22)) % 1;
            const side = rnd(i, 23) < 0.5 ? -1 : 1;
            p.setXYZ(i, side * (0.75 + rnd(i, 24) * 1.2) + 0.1 * Math.sin(T + i), 0.25 + k * 1.2 + 0.2 * rnd(i, 25), -0.3 + rnd(i, 26) * 0.7);
          }
          p.needsUpdate = true;
        }
        break;
      }

      case 'tree':
      case 'gifts': {
        const xmas = this.sets.tree;
        xmas.visible = true;
        const gifts = act === 'gifts';
        const { x: tx, z: tz, h } = this.TREE;
        didi.santa.visible = true; bhai.santa.visible = true;
        fall(this.snow, 0.07, 0.12);
        this.snow.material.opacity = 0.9;
        shine(this.halo, tx, h * 0.52, tz - 0.5, 2.6, 0.16);
        // The baubles go on one by one, then the lights wind up the tree, then the star.
        const HANG = 0.6, EVERY = 0.26, LIGHTS = 3.3, STAR = 4.7;
        const hung = gifts ? BAUBLES.length : (t - HANG) / EVERY + 1;
        show(this.baubles, t >= HANG || gifts ? hung : 0);
        const wound = gifts ? 1 : ramp(t, LIGHTS, LIGHTS + 1.2);
        this.treeLamps.forEach((m, i) => {
          show(m, wound * (this.LAMPS / 2));
          m.material.color.set(i ? '#ffb0d0' : '#fff2a8').multiplyScalar(0.55 + 0.45 * (0.5 + 0.5 * Math.sin(T * 3.4 + i * Math.PI)));
        });
        this.lampLight.visible = wound > 0.02;
        this.lampLight.geometry.setDrawRange(0, Math.floor(wound * this.LAMPS));
        this.lampLight.material.opacity = 0.55 + 0.2 * Math.sin(T * 3.4);
        const topAt = [tx, h + 0.1, tz + 0.02];
        this.underTree.forEach((g) => { g.visible = gifts; });
        this.given.forEach((g) => { g.visible = gifts; });
        if (!gifts) {
          // He hangs the baubles; then he steps back and she brings the star to the tree, passing in front of him.
          const swap = ramp(t, 3.2, 4.3), mid = Math.sin(Math.PI * swap);
          standAt(bhai, 0.08 - 0.74 * swap, 0.14 - 0.12 * swap - 0.14 * mid, 0.62 - 0.22 * swap);
          standAt(didi, -0.72 + 0.92 * swap, 0.1 + 0.08 * swap + 0.22 * mid, 0.3 + 0.25 * swap);
          const gx = didi.group.position.x, gz = didi.group.position.z;
          if (mid > 0.02) { didi.body.position.y = 0.035 * Math.abs(Math.sin(t * 11)) * mid; bhai.body.position.y = 0.035 * Math.abs(Math.sin(t * 11 + 1.5)) * mid; }
          // He hangs the baubles: his arm goes up to each as it appears.
          const n = Math.floor((t - HANG) / EVERY);
          if (t >= HANG - 0.3 && n < BAUBLES.length) {
            const [bx, by, bz] = baubleSpot(h, BAUBLES[Math.max(0, Math.min(BAUBLES.length - 1, n))]);
            armTo(bhai, 1, tx + bx, by, tz + bz + 0.1);
            bhai.body.position.y = 0.03 * Math.abs(Math.sin((t - HANG) / EVERY * Math.PI));
            gaze(bhai, 0.8, 0.5);
            // A glint where the newest one has just been hung.
            this.twinkle.visible = true; this.twinkle.material.opacity = 1;
            const p = this.twinkle.geometry.getAttribute('position');
            for (let i = 0; i < 12; i += 1) p.setXYZ(i, i < 3 && n >= 0 ? tx + bx + 0.07 * Math.sin(i * 2.1 + t * 9) : 0, i < 3 ? by + 0.07 * Math.cos(i * 2.1 + t * 9) : -50, tz + bz + 0.08);
            p.needsUpdate = true;
          } else gaze(bhai, 0.8, 0.7);
          // She holds the star, and when the lights are on she lifts it and it goes to the top.
          const fly = ramp(t, STAR, STAR + 0.9);
          const lift = ramp(t, STAR - 0.45, STAR);
          armTo(didi, 0, gx - 0.04 - 0.26 * lift, 0.52 - 0.2 * lift, gz + 0.26 - 0.14 * lift);
          armTo(didi, 1, gx + 0.1 + 0.26 * lift, 0.52 + 0.62 * lift, gz + 0.26 - 0.1 * lift);
          P.set(gx + 0.03 + 0.33 * lift, 0.62 + 0.64 * lift, gz + 0.29 - 0.1 * lift);
          this.star.position.set(P.x + (topAt[0] - P.x) * fly, P.y + (topAt[1] - P.y) * fly + 0.12 * Math.sin(Math.PI * fly), P.z + (topAt[2] - P.z) * fly);
          this.star.rotation.z = (1 - fly) * 0.2 * Math.sin(T * 3) + fly * Math.PI * 2 * (1 - fly);
          this.star.scale.setScalar((0.8 + 0.2 * fly) * (1 + 0.3 * during(t, STAR + 0.85, STAR + 1.3, 0.15)));
          const lit = ramp(t, STAR + 0.8, STAR + 1.2);
          shine(this.starLight, this.star.position.x, this.star.position.y, this.star.position.z - 0.02, 0.5 + 0.55 * lit + 0.05 * Math.sin(T * 5), 0.35 + 0.5 * lit);
          gaze(didi, 0.8, 0.4 + 0.4 * fly);
          didi.head.rotation.y = 0.3 * (1 - swap);
          didi.head.rotation.x = -0.25 * lift;
          didi.head.rotation.y += 0.3 * lift;
          bhai.head.rotation.y = 0.2 + 0.25 * swap;
          if (lit > 0.5) {
            look(didi, 'happy', 'laugh'); look(bhai, 'happy', 'laugh');
            cheer(didi, during(t, STAR + 1.0, 99, 0.3)); cheer(bhai, during(t, STAR + 1.1, 99, 0.3));
            bounce(didi, 0.05, 4); bounce(bhai, 0.05, 4, 1);
          } else { blink(didi, 'smile'); blink(bhai, t >= HANG ? 'laugh' : 'smile'); }
        } else {
          // The tree is ready. Each holds a box, and gives it to the other.
          this.star.position.set(...topAt);
          this.star.rotation.z = 0.06 * Math.sin(T * 2);
          this.star.scale.setScalar(1 + 0.05 * Math.sin(T * 4));
          shine(this.starLight, topAt[0], topAt[1], topAt[2] - 0.02, 1.05 + 0.06 * Math.sin(T * 5), 0.85);
          const near = ramp(t, 0.3, 1.2);
          standAt(didi, 0.14 - 0.3 * near, 0.12, -0.7);
          standAt(bhai, -0.72 - 0.2 * near, 0.1, 0.7);
          const GIVE = 1.5, give = ramp(t, GIVE, GIVE + 0.9);
          const reach = during(t, GIVE - 0.4, GIVE + 1.1, 0.3);
          // Arms out with the box, the hands under it.
          [didi, bhai].forEach((who, n) => {
            const s = n ? 1 : -1;
            const hx = who.group.position.x + s * (0.2 + 0.1 * reach);
            const hy = 0.4 + 0.04 * reach + 0.05 * during(t, GIVE + 1.3, 99, 0.4);
            armTo(who, 0, hx - 0.03, hy, 0.3); armTo(who, 1, hx + 0.03, hy, 0.3);
            gaze(who, s * 0.9, give > 0.5 ? -0.3 : 0);
            who.head.rotation.y = s * 0.3 * (1 - during(t, GIVE + 1.6, 99, 0.5));
            if (give >= 1) { look(who, 'happy', 'laugh'); bounce(who, 0.05, 4.2, n); } else blink(who, 'smile');
          });
          this.hands(didi, P); this.hands(bhai, Q);
          P.y += 0.03; Q.y += 0.03;
          // Her red box goes over to him, his blue one to her: they cross, hers above.
          const cross = Math.sin(Math.PI * give);
          this.given[0].position.set(P.x + (Q.x - P.x) * give, P.y + (Q.y - P.y) * give + 0.16 * cross, P.z + (Q.z - P.z) * give + 0.05);
          this.given[1].position.set(Q.x + (P.x - Q.x) * give, Q.y + (P.y - Q.y) * give - 0.1 * cross, Q.z + (P.z - Q.z) * give + 0.05 + 0.14 * cross);
          this.given.forEach((g, i) => { g.rotation.y = (i ? -0.4 : 0.4) + 0.2 * cross; });
          rise(this.twinkle, 12, -0.55, 0.3, 0.45, 1.3, 0.5, 0.9 * during(t, GIVE + 0.8, GIVE + 3.5, 0.4), 0.3);
        }
        break;
      }

      case 'eid': {
        this.sets.eid.visible = true;
        starsOn(0.55);
        // The new moon comes up from behind the town.
        const up = ramp(t, 0.4, 2.4);
        const mx = 1.02, my = 0.62 + 1.12 * up, mz = -0.8;
        this.moon.position.set(mx, my, mz);
        this.moon.scale.setScalar(1 + 0.03 * Math.sin(T * 2));
        shine(this.moonLight, mx, my, mz - 0.03, 1.9 + 0.5 * up + 0.08 * Math.sin(T * 2), 0.3 + 0.3 * up);
        const twinkle = pop(t, 2.5, 0.4);
        this.moonStar.visible = twinkle > 0.01;
        this.moonStar.position.set(mx + 0.3, my + 0.2, mz);
        this.moonStar.scale.setScalar(twinkle * (1 + 0.12 * Math.sin(T * 5)));
        this.moonStar.rotation.z = 0.2 * Math.sin(T * 1.5);
        bhai.topi.visible = true;
        // They look for it, and point; then they turn to each other and hug.
        const hug = ramp(t, 3.6, 4.5);
        const point = during(t, 1.0, 3.5, 0.4);
        standAt(didi, -0.86 + 0.2 * hug, 0.06, 0.25 + 0.55 * hug);
        standAt(bhai, -0.12 - 0.18 * hug, 0.06, 0.2 - 0.95 * hug);
        [didi, bhai].forEach((who, n) => {
          who.head.rotation.set(-0.34 * point, 0.42 * point * (1 - hug), 0);
          gaze(who, 0.8 * point, 0.9 * point);
          if (point > 0.2 && hug < 0.2) { armTo(who, 1, mx, my + 0.1, mz + 0.4); look(who, 'open', up < 0.9 ? 'oh' : 'laugh'); } else blink(who, 'smile');
          if (hug > 0.3) {
            const s = n ? -1 : 1, other = n ? didi : bhai;
            // Arms round each other, heads together.
            armTo(who, 0, other.group.position.x, 0.6, 0.18); armTo(who, 1, other.group.position.x, 0.48, 0.16);
            who.body.rotation.z = -s * 0.07 * hug;
            who.head.rotation.z = -s * 0.2 * hug;
            who.head.rotation.y = -s * 0.42 * hug;
            look(who, 'happy', 'smile');
            who.body.position.y = 0.015 * Math.sin(T * 2.2);
          }
        });
        shine(this.warmth, -0.48, 0.62, -0.3, 1.9 + 0.08 * Math.sin(T * 2.2), 0.42 * hug);
        this.warmth.material.color.set('#ffe9b0');
        break;
      }

      case 'ask': {
        this.sets.ask.visible = true;
        this.round.visible = true;
        standAt(didi, -0.31, 0.14);
        standAt(bhai, 0.31, 0.14);
        // Each of the five lights in its turn, then all are bright together.
        const FIRST = 0.7, EVERY = 1.05;
        const all = ramp(t, FIRST + 5 * EVERY, FIRST + 5 * EVERY + 0.5);
        let lookAt = null;
        this.emblems.forEach((e, i) => {
          const on = during(t, FIRST + i * EVERY, FIRST + (i + 1) * EVERY, 0.22);
          const was = ramp(t, FIRST + i * EVERY, FIRST + i * EVERY + 0.3);
          const k = Math.max(on, all * (0.55 + 0.25 * Math.sin(T * 2.4 - i * 0.9)));
          e.group.scale.setScalar(0.9 + 0.22 * k);
          e.disc.material.color.set('#f3dfb6').lerp(tint.set('#ffffff'), 0.25 + 0.75 * Math.max(k, was * 0.6));
          shine(e.light, 0, 0, -0.02, 1.1 + 0.2 * k, 0.75 * k);
          e.thing.scale.setScalar(0.72 + 0.28 * Math.max(was, all));
          if (e.diya) burn(e.diya, 1, T, 2);
          if (e.kite) { e.kite.group.rotation.z = 0.25 + 0.08 * Math.sin(T * 1.6); wag(e.kite, T, 1, 0.42); }
          if (on > 0.4) lookAt = this.ARC[i];
        });
        [didi, bhai].forEach((who, n) => {
          if (lookAt) {
            const dx = lookAt[0] - who.group.position.x;
            who.head.rotation.set(-0.22, 0.5 * clamp01(Math.abs(dx) / 1.4) * Math.sign(dx), 0);
            gaze(who, Math.sign(dx) * Math.min(1, Math.abs(dx)), 0.8);
            armTo(who, dx < 0 ? 0 : 1, lookAt[0], lookAt[1], -0.3);
            look(who, 'open', 'laugh');
          } else if (all > 0) {
            // "…at your home?": hands out to the child, asking.
            const open = during(t, FIRST + 5 * EVERY + 0.2, 99, 0.4);
            who.arms.forEach((a, i) => armPose(who, i, 0.22 + 0.55 * open, (0.95 + 0.08 * Math.sin(T * 3 + i)) * open));
            who.head.rotation.z = (n ? -1 : 1) * 0.1 * open;
            blink(who, 'laugh');
            bounce(who, 0.03, 3.2, n);
          } else blink(who, 'smile');
        });
        break;
      }

      case 'hello':
      default: {
        this.sets.hello.visible = true;
        this.round.visible = true;
        standAt(didi, -0.42, 0.06);
        standAt(bhai, 0.42, 0.06);
        const hi = during(t, 0.3, 99, 0.4);
        wave(didi, 0, hi); wave(bhai, 1, hi);
        blink(didi, 'laugh'); blink(bhai, 'laugh');
        bounce(didi, 0.05, 3.6); bounce(bhai, 0.05, 3.6, 1.4);
        didi.head.rotation.z = 0.06 * Math.sin(T * 2.2); bhai.head.rotation.z = -0.06 * Math.sin(T * 2.2 + 1);
        fall(this.petals, 0.085, 0.2);
        this.petals.material.opacity = 0.95;
        break;
      }
    }
  },

  remove() { this.el.removeObject3D('mesh'); },
});
