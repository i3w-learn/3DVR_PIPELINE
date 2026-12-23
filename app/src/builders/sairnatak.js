/**
 * A walk down the road as a pop-up book, on one plain page
 * (tools/build/places.js). Two children walk on the spot on a low ribbon of
 * road close to the child, and the places come to them: at each one the walk
 * stops, one toy building front folds up behind the footpath, and what the
 * voice says is what happens there.
 *
 *   sairnatak   the ribbon (a road, a kerb, a footpath, a strip of grass),
 *               the lamp posts and trees that slide past, a sister and her
 *               brother, and for each step its place and its people
 *
 * The acts, in step order:
 *
 *   hello     they walk hand in hand and wave; the dashes of the road, the
 *             lamp posts and the trees slide past (they fold away as the
 *             first place folds up, and the page is plain from then on)
 *   hospital  a white front with a green plus; a boy comes out with his arm
 *             in a bandage, well again, then the doctor; an ambulance with
 *             the same green plus rolls up, and she steps to the kerb
 *   police    a khaki front with a badge; an officer salutes; a ball gets
 *             away onto the road, he stops a car with his hand and brings
 *             the ball back
 *   post      a red front with an envelope; she posts a letter in the red
 *             letter box; the postman takes the letters and rides off
 *   bank      a front with pillars and a coin; he tips his piggy bank over
 *             the counter, the coins go into the big safe, its door shuts
 *   school    a yellow front with a bell; children run up with their bags,
 *             learn their shapes at the board, then hopscotch and a ball
 *   temple    steps, a tower and a small saffron flag; a mother rings the
 *             bell; everyone folds their hands and bows
 *   park      a green gate and a fence; she swings, he slides
 *   station   a clock, a board, and rails where the road was; the train
 *             rolls in and everyone climbs in and waves
 *   bye       all eight fronts small, in two rows of four (the first four
 *             on a terrace at the back), each one lighting and hopping as
 *             its name is said; the two children stand small in the gap in
 *             the middle of the front row, and cover nothing
 *
 * The names (HOSPITAL अस्पताल …) are the lesson's own objects, not drawn here.
 *
 * A step begins where the one before it ended: each walk is a whole number
 * of metres, like everything that repeats along the road, and the two
 * children drift from their old places to their new ones as they walk.
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every headset
 * shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };
/** One hop: 0, up to 1 in the middle, 0 again. */
const hop = (t, at, long = 0.45) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u); };
const mod = (a, n) => ((a % n) + n) % n;
const mix = (a, b, k) => a + (b - a) * k;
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
const V = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3();

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/**
 * The language the class is hearing: the folder of the clip the narrator is
 * playing, or else the page's own. The last line names eight places, and each
 * language takes its own time over them.
 */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* ------------------------------------------------------------- shapes -- */

const box = (w, h, d, x, y, z, color, o = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, o), color, shade: o.shade });
const cyl = (top, foot, h, x, y, z, color, o = {}) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, o.n ?? 18, 1, o.open ?? false), matrix: place(x, y, z, o), color, shade: o.shade });
const ball = (r, x, y, z, color, o = {}) => ({ geometry: new THREE.SphereGeometry(r, o.n ?? 14, o.m ?? 10), matrix: place(x, y, z, o), color, shade: o.shade, lumpy: o.lumpy });
/** A round plate that faces the child. */
const disc = (r, x, y, z, color, o = {}) => ({ geometry: new THREE.CylinderGeometry(r, r, o.t ?? 0.02, o.n ?? 28), matrix: place(x, y, z, { rx: Math.PI / 2, ...o }), color, shade: o.shade });
const torus = (R, r, x, y, z, color, o = {}) => ({ geometry: new THREE.TorusGeometry(R, r, 8, o.n ?? 28, o.arc ?? Math.PI * 2), matrix: place(x, y, z, o), color });
/** A flat outline given thickness, facing the child. */
function cut(shape, deep, x, y, z, color, o = {}) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 10 });
  geometry.translate(0, 0, -deep / 2);
  return { geometry, matrix: place(x, y, z, o), color, shade: o.shade };
}
function triangle(w, h, peak = 0) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(peak, h); s.closePath();
  return s;
}
function starShape(r, inner = 0.45) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * inner : r;
    if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k); else s.moveTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  s.closePath();
  return s;
}
function shieldShape(w, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, h * 0.5); s.lineTo(w / 2, h * 0.5); s.lineTo(w / 2, h * 0.05);
  s.quadraticCurveTo(w / 2, -h * 0.36, 0, -h * 0.5);
  s.quadraticCurveTo(-w / 2, -h * 0.36, -w / 2, h * 0.05);
  s.closePath();
  return s;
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
  const mesh = new THREE.Mesh(mergeParts(parts.map((p) => ({ shade: [0.8, 1.04], ...p, color: '#ffffff' }))), material);
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const dye = (color) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
/** One mesh that shines by itself: a lamp, a flame. */
function bright(geometry, color) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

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
/** A round of soft colour. */
function glow(color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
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
/** Many small soft dots drawn as one: sparkles. */
function dots(count, size, each) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const colour = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) { c.set(each(i)); colour.set([c.r, c.g, c.b], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: true }));
  points.frustumCulled = false;
  points.userData.castShadow = false;
  points.userData.count = count;
  points.visible = false;
  return points;
}
/** A number between 0 and 1 that is always the same for the same `i`. */
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

/* ------------------------------------------------------------- people -- */

const INK = '#3a2414';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const arc = (s, turn, lift = 0) => ({ geometry: new THREE.TorusGeometry(r * 0.125, r * 0.032, 6, 14, Math.PI), matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }), color: INK });
  f.open = new THREE.Group();
  f.open.add(solid([-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(r * 0.2, 16, 12), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' })), false));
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
 * A person, made like a soft toy: a big round head with a kind face, a small
 * body, two arms that turn at the shoulder and two legs that turn at the hip.
 * A child is about 1.05 m tall before `size`; a grown-up has longer legs. The
 * clothes are their own materials, so one figure can be a doctor on one step
 * and a teacher on another. Its group's place is the ground under its feet; it
 * faces the child.
 */
function person({ girl = false, adult = false, skin, hair, size = 1, seed = 0, shoe = '#8a5230' }) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.rotation.order = 'ZYX';
  g.add(body);
  const cloth = dye('#ffffff'), trim = dye('#ffffff'), pants = dye('#ffffff'), capDye = dye('#ffffff'), bandDye = dye('#ffffff'), bagDye = dye('#ffffff');
  const LEG = adult ? 0.2 : 0, HIP = 0.25 + LEG;

  // Legs and shoes: each turns at the hip.
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group();
    hip.position.set(s * 0.062, HIP, 0);
    hip.add(dyed([{ geometry: new THREE.CapsuleGeometry(0.043, 0.13 + LEG, 4, 10), matrix: place(0, -(0.105 + LEG / 2), 0), shade: [0.86, 1.02] }], pants));
    hip.add(solid([{ geometry: new THREE.SphereGeometry(0.062, 14, 10), matrix: place(s * 0.002, -(0.21 + LEG), 0.028, { sy: 0.62, sz: 1.45 }), color: shoe }]));
    body.add(hip);
    return hip;
  });

  // Everything above the legs.
  const upper = new THREE.Group();
  upper.position.y = LEG;
  body.add(upper);

  // Clothes: a frock, a long dress, or a kurta.
  const top = girl && adult ? [
    { geometry: new THREE.CylinderGeometry(0.095, 0.2, 0.46 + LEG, 28), matrix: place(0, 0.52 - (0.46 + LEG) / 2, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.095, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ] : girl ? [
    { geometry: new THREE.CylinderGeometry(0.092, 0.228, 0.31, 28), matrix: place(0, 0.365, 0) },
    { geometry: new THREE.CylinderGeometry(0.102, 0.092, 0.09, 22), matrix: place(0, 0.553, 0) },
    { geometry: new THREE.SphereGeometry(0.104, 18, 10), matrix: place(0, 0.588, 0, { sy: 0.42 }) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.098, 0.158, 0.37, 24), matrix: place(0, 0.405, 0) },
    { geometry: new THREE.SphereGeometry(0.1, 18, 10), matrix: place(0, 0.586, 0, { sy: 0.44 }) },
  ];
  upper.add(dyed(top, cloth));
  const edge = girl && adult ? [
    { geometry: new THREE.CylinderGeometry(0.196, 0.204, 0.055, 28, 1, true), matrix: place(0, 0.09 - LEG, 0) },
    { geometry: new THREE.CylinderGeometry(0.099, 0.099, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ] : girl ? [
    { geometry: new THREE.CylinderGeometry(0.222, 0.232, 0.045, 28, 1, true), matrix: place(0, 0.232, 0) },
    { geometry: new THREE.CylinderGeometry(0.097, 0.097, 0.03, 22, 1, true), matrix: place(0, 0.515, 0) },
  ] : [
    { geometry: new THREE.CylinderGeometry(0.155, 0.161, 0.04, 24, 1, true), matrix: place(0, 0.24, 0) },
    { geometry: new THREE.BoxGeometry(0.026, 0.17, 0.012), matrix: place(0, 0.5, 0.113, { rx: -0.16 }) },
    ...[0, 1, 2].map((i) => ({ geometry: new THREE.SphereGeometry(0.013, 8, 6), matrix: place(0, 0.45 + i * 0.05, 0.127 - i * 0.008) })),
  ];
  upper.add(dyed(edge.map((p) => ({ shade: [0.95, 1.04], ...p })), trim));

  // The head: it turns and tips on the neck.
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  upper.add(head);
  const R = 0.2, hy = 0.185;
  const skull = new THREE.Group();
  skull.position.y = hy;
  head.add(skull);
  skull.add(solid([
    { geometry: new THREE.SphereGeometry(R, 32, 22), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.86, 1.06] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -hy + 0.01, 0), color: skin, shade: [0.8, 0.9] },
  ]));
  // The hair: a cap over the top and the back of the head, tipped back so the forehead shows.
  const locks = [{ geometry: new THREE.SphereGeometry(R * 1.035, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.55] }];
  if (girl) {
    for (const s of [-1, 1]) {
      // A parting.
      locks.push({ geometry: new THREE.SphereGeometry(0.075, 14, 10), matrix: place(s * 0.085, 0.115, 0.118, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }), color: hair, shade: [0.95, 1.5] });
      if (adult) continue;
      // Two bunches high at the sides, a red ribbon on each.
      locks.push({ geometry: new THREE.SphereGeometry(0.082, 16, 12), matrix: place(s * 0.232, 0.085, -0.03, { sy: 1.25, rz: s * 0.42 }), color: hair, shade: [0.85, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.036, 10, 8), matrix: place(s * 0.178, 0.132, -0.02, { sx: 0.7 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.17, 0.178, -0.02, { rz: s * 0.5 }), color: '#ff3b5c' });
      locks.push({ geometry: new THREE.ConeGeometry(0.03, 0.07, 8), matrix: place(s * 0.21, 0.165, -0.02, { rz: -s * 0.9 }), color: '#ff3b5c' });
    }
    if (adult) {
      // A bun at the back, and a bindi.
      locks.push({ geometry: new THREE.SphereGeometry(0.09, 16, 12), matrix: place(0, 0.15, -0.14), color: hair, shade: [0.9, 1.5] });
      locks.push({ geometry: new THREE.SphereGeometry(0.016, 8, 6), matrix: place(0, 0.062, R * 0.925, { sz: 0.4 }), color: '#d8262c' });
    }
  } else {
    // Short hair, brushed to one side; a tuft at a boy's crown, a moustache on a man.
    locks.push({ geometry: new THREE.SphereGeometry(0.1, 16, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.5] });
    if (!adult) locks.push({ geometry: new THREE.ConeGeometry(0.035, 0.08, 8), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
    else for (const s of [-1, 1]) locks.push({ geometry: new THREE.SphereGeometry(0.034, 10, 8), matrix: place(s * 0.036, -0.062, R * 0.9, { sx: 1.5, sy: 0.5, sz: 0.5, rz: s * 0.25 }), color: hair });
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
    upper.add(shoulder);
    return shoulder;
  });

  // Things worn or carried on some steps only.
  const extras = {};
  const extra = (name, parent, ...meshes) => { const e = new THREE.Group(); meshes.forEach((m) => e.add(m)); e.visible = false; parent.add(e); extras[name] = e; };
  // A bent arm for a salute: the hand at the brow.
  extra('salute', upper,
    dyed([{ ...rod([-0.118, 0.555, 0], [-0.262, 0.585, 0.03], 0.044, '#ffffff', 10) }], cloth),
    solid([{ ...rod([-0.262, 0.585, 0.03], [-0.19, 0.8, 0.1], 0.034, skin, 10) }, { geometry: new THREE.SphereGeometry(0.047, 12, 10), matrix: place(-0.186, 0.82, 0.105), color: skin }]));
  // A peaked cap.
  extra('cap', skull,
    dyed([
      { geometry: new THREE.CylinderGeometry(0.212, 0.19, 0.1, 26), matrix: place(0, 0.168, -0.012, { rx: -0.1 }), shade: [0.88, 1.04] },
      { geometry: new THREE.CylinderGeometry(0.2, 0.214, 0.025, 26), matrix: place(0, 0.224, -0.018, { rx: -0.1 }), shade: [1, 1.05] },
    ], capDye),
    dyed([
      { geometry: new THREE.CylinderGeometry(0.192, 0.192, 0.034, 26, 1, true), matrix: place(0, 0.128, -0.008, { rx: -0.1 }), shade: [1, 1] },
      { geometry: new THREE.SphereGeometry(0.12, 16, 8), matrix: place(0, 0.108, 0.15, { sx: 1.2, sy: 0.14, sz: 0.85, rx: 0.2 }), shade: [1, 1] },
    ], bandDye),
    solid([{ geometry: new THREE.SphereGeometry(0.026, 10, 8), matrix: place(0, 0.17, 0.192, { sz: 0.5 }), color: '#f4c23a' }], false));
  // A stethoscope round the neck.
  extra('steth', upper, solid([
    rod([-0.075, 0.585, 0.065], [-0.02, 0.47, 0.128], 0.011, '#3a4454', 6), rod([0.075, 0.585, 0.065], [0.02, 0.47, 0.128], 0.011, '#3a4454', 6),
    rod([0, 0.472, 0.128], [0.03, 0.4, 0.142], 0.011, '#3a4454', 6),
    { geometry: new THREE.CylinderGeometry(0.03, 0.03, 0.016, 14), matrix: place(0.032, 0.385, 0.15, { rx: Math.PI / 2 - 0.16 }), color: '#cfd6df' },
  ], false));
  // A white bandage on one forearm, and its sling round the neck.
  extra('bandage', arms[0], solid([
    { geometry: new THREE.CylinderGeometry(0.046, 0.046, 0.17, 14), matrix: place(0, -0.18, 0), color: '#ffffff', shade: [0.9, 1] },
    { geometry: new THREE.SphereGeometry(0.056, 12, 10), matrix: place(0, -0.28, 0), color: '#ffffff' },
  ], false));
  // A school bag on the back, its straps over the shoulders.
  extra('bag', upper, dyed([
    { geometry: new THREE.BoxGeometry(0.22, 0.24, 0.1), matrix: place(0, 0.43, -0.15) },
    { geometry: new THREE.BoxGeometry(0.225, 0.09, 0.105), matrix: place(0, 0.52, -0.15), shade: [1.05, 1.1] },
    ...[-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(0.026, 0.2, 0.014), matrix: place(s * 0.072, 0.485, 0.106, { rx: -0.2 }), shade: [0.9, 0.95] })),
  ], bagDye));
  // A postman's bag: a strap across the chest and the bag at the hip.
  extra('satchel', upper, solid([
    { geometry: new THREE.BoxGeometry(0.03, 0.44, 0.014), matrix: place(0.012, 0.435, 0.128, { rz: 0.62, rx: -0.14 }), color: '#7a3b1e' },
    { geometry: new THREE.BoxGeometry(0.2, 0.17, 0.08), matrix: place(0.17, 0.25, 0.09), color: '#a8522a', shade: [0.85, 1.02] },
    { geometry: new THREE.BoxGeometry(0.205, 0.07, 0.085), matrix: place(0.17, 0.305, 0.092), color: '#c0683a' },
    { geometry: new THREE.BoxGeometry(0.11, 0.07, 0.01), matrix: place(0.16, 0.36, 0.085, { rz: 0.15 }), color: '#ffffff' },
  ], false));
  // A belt with a buckle.
  extra('belt', upper, solid([
    { geometry: new THREE.CylinderGeometry(0.142, 0.147, 0.036, 24, 1, true), matrix: place(0, 0.33, 0), color: '#5a3a22' },
    { geometry: new THREE.BoxGeometry(0.045, 0.04, 0.012), matrix: place(0, 0.33, 0.147), color: '#f4c23a' },
  ], false));

  const who = { group: g, body, upper, head, face: f, arms, hands, legs, cloth, trim, pants, capDye, bandDye, bagDye, extras, size, seed, girl, adult, skin };
  look(who, 'open', 'smile');
  return who;
}

/** What each part to play wears. */
const LOOKS = {
  didi: { cloth: '#f2553f', trim: '#ffd23c' },
  bhai: { cloth: '#3d8fe0', trim: '#ffffff', pants: '#2f4a7a' },
  doctor: { cloth: '#ffffff', trim: '#2fb5aa', on: ['steth'] },
  teacher: { cloth: '#d9488f', trim: '#ffd23c' },
  teller: { cloth: '#2a9d8f', trim: '#ffe9a8' },
  mother: { cloth: '#ffb52e', trim: '#d8362c' },
  traveller: { cloth: '#8a5fd0', trim: '#ffd23c' },
  officer: { cloth: '#c9a66b', trim: '#9a7a44', pants: '#b08d55', on: ['cap', 'belt'], cap: '#c9a66b', band: '#5a3a22' },
  postman: { cloth: '#6f9fd8', trim: '#ffffff', pants: '#4a5a78', on: ['cap', 'satchel'], cap: '#d8362c', band: '#8f1f18' },
  patient: { cloth: '#58b368', trim: '#ffffff', pants: '#3a4a6a', on: ['bandage'] },
  schoolboy: { cloth: '#ffffff', trim: '#27408b', pants: '#27408b', on: ['bag'], bag: '#e8452c' },
  schoolgirl: { cloth: '#8fc9f0', trim: '#27408b', on: ['bag'], bag: '#ffb52e' },
  kurta: { cloth: '#fff6e6', trim: '#ff8a1f', pants: '#fff6e6' },
  little: { cloth: '#ff8a3c', trim: '#ffffff', pants: '#3a4a6a' },
};
/** Dress a figure for a part, and show it. */
function wear(who, part) {
  const l = LOOKS[part];
  who.cloth.color.set(l.cloth); who.trim.color.set(l.trim); who.pants.color.set(l.pants ?? who.skin);
  if (l.cap) { who.capDye.color.set(l.cap); who.bandDye.color.set(l.band); }
  if (l.bag) who.bagDye.color.set(l.bag);
  for (const name of l.on ?? []) who.extras[name].visible = true;
  who.group.visible = true;
}

/** A figure at rest: standing, facing the child, arms down, nothing extra on. Each act then moves what it needs. */
function rest(who) {
  who.group.rotation.set(0, 0, 0);
  who.group.position.y = 0;
  who.group.scale.setScalar(who.size);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.head.rotation.set(0, 0, 0);
  who.arms.forEach((a, i) => { a.visible = true; a.rotation.set(0, 0, (i ? 1 : -1) * 0.22); });
  who.legs.forEach((l) => { l.rotation.set(0, 0, 0); });
  for (const e of Object.values(who.extras)) e.visible = false;
  gaze(who, 0, 0);
  look(who, 'open', 'smile');
}
/** An arm lifted out to the side by `out` (0 down, 1.57 level, 3 up), the hand brought `forward` towards where the figure faces. */
function armPose(who, i, out, forward = 0) {
  V.set((i ? 1 : -1) * Math.sin(out), -Math.cos(out), forward).normalize();
  who.arms[i].quaternion.setFromUnitVectors(DOWN, V);
}
/** Point an arm at a place on the ribbon (the hand goes there if it is within reach). */
function armTo(who, i, x, y, z) {
  const arm = who.arms[i];
  V.set(x, y, z).sub(who.group.position).applyAxisAngle(UP, -who.group.rotation.y).divideScalar(who.size);
  V.sub(who.body.position).sub(who.upper.position).sub(arm.position).normalize();
  arm.quaternion.setFromUnitVectors(DOWN, V);
}
/** Legs and arms of a walk: `phase` goes on with the ground covered, `much` is 0 standing and 1 walking. */
function stride(who, phase, much) {
  const s = Math.sin(phase);
  who.legs[0].rotation.x = 0.6 * s * much; who.legs[1].rotation.x = -0.6 * s * much;
  who.body.position.y = 0.024 * Math.abs(Math.cos(phase)) * much;
  if (much > 0.05) { armPose(who, 0, 0.2, 0.34 * s * much); armPose(who, 1, 0.2, -0.34 * s * much); }
}
/**
 * Walk a path: `keys` are [second, x, z] in order. The figure turns the way it
 * goes and stands facing `still` at either end and wherever it waits.
 */
function go(who, t, keys, still = 0) {
  const g = who.group;
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1][0]) i += 1;
  if (t <= keys[0][0] || i >= keys.length - 1) {
    const k = t <= keys[0][0] ? keys[0] : keys[keys.length - 1];
    g.position.x = k[1]; g.position.z = k[2]; g.rotation.y = still;
    return 0;
  }
  const [t0, x0, z0] = keys[i], [t1, x1, z1] = keys[i + 1];
  const u = (t - t0) / (t1 - t0), e = smooth(u);
  const dx = x1 - x0, dz = z1 - z0, far = Math.hypot(dx, dz);
  g.position.x = x0 + dx * e; g.position.z = z0 + dz * e;
  if (far < 0.02) { g.rotation.y = still; return 0; }
  const w = smooth(Math.min(u, 1 - u) * 5);
  // Never quite side-on: a face seen from the side is no face, so a walk across the picture is seen three-quarters on.
  let way = Math.atan2(dx, dz);
  if (Math.abs(way) < 2.2) way = Math.max(-1.1, Math.min(1.1, way));
  let d = way - still;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  g.rotation.y = still + d * w;
  stride(who, e * far * 7.5, w);
  who.head.rotation.y = Math.max(-0.9, Math.min(0.9, -g.rotation.y * 0.7)) * w;
  return w;
}

/* --------------------------------------------------------- the fronts -- */

const WHITE = '#ffffff', GLASS = '#bfe6fa', DEEP = 0.3;

/** A wall `w` wide and `h` high, 0.3 m deep, with a real doorway in it if `door` is given: its front is z = 0. */
function wall(w, h, color, door, inside = '#5d463c') {
  if (!door) return [box(w, h, DEEP, 0, h / 2, -DEEP / 2, color)];
  const { x, w: dw, h: dh, frame = WHITE } = door;
  const l = x - dw / 2 + w / 2, r = w / 2 - (x + dw / 2);
  return [
    box(l, h, DEEP, -w / 2 + l / 2, h / 2, -DEEP / 2, color),
    box(r, h, DEEP, w / 2 - r / 2, h / 2, -DEEP / 2, color),
    box(dw, h - dh, DEEP, x, dh + (h - dh) / 2, -DEEP / 2, color),
    box(dw, dh, 0.02, x, dh / 2, -DEEP + 0.01, inside),
    box(dw, 0.012, DEEP, x, 0.006, -DEEP / 2, '#d9c4a0'),
    box(0.055, dh + 0.055, 0.05, x - dw / 2 - 0.0275, (dh + 0.055) / 2, 0.012, frame),
    box(0.055, dh + 0.055, 0.05, x + dw / 2 + 0.0275, (dh + 0.055) / 2, 0.012, frame),
    box(dw, 0.055, 0.05, x, dh + 0.0275, 0.012, frame),
  ];
}
/** A band of colour along a wall at height `y`, broken at the doorway. */
function band(w, door, y, h, color, out = 0.018) {
  if (!door || y - h / 2 > door.h) return [box(w + 0.03, h, out * 2, 0, y, 0, color)];
  const a = door.x - door.w / 2 - 0.055, b = door.x + door.w / 2 + 0.055;
  return [
    box(a + w / 2 + 0.015, h, out * 2, (a - w / 2 - 0.015) / 2, y, 0, color),
    box(w / 2 + 0.015 - b, h, out * 2, (b + w / 2 + 0.015) / 2, y, 0, color),
  ];
}
/** A window: glass in a frame with a cross of bars and a sill. */
function win(x, y, w, h, frame = WHITE, glass = GLASS) {
  const f = 0.045;
  return [
    box(w, h, 0.016, x, y, 0.008, glass),
    box(w + f * 2, f, 0.04, x, y + h / 2 + f / 2, 0.02, frame), box(w + f * 2, f, 0.04, x, y - h / 2 - f / 2, 0.02, frame),
    box(f, h, 0.04, x - w / 2 - f / 2, y, 0.02, frame), box(f, h, 0.04, x + w / 2 + f / 2, y, 0.02, frame),
    box(0.028, h, 0.03, x, y, 0.018, frame), box(w, 0.028, 0.03, x, y, 0.018, frame),
    box(w + 0.16, 0.04, 0.09, x, y - h / 2 - f - 0.02, 0.045, frame),
  ];
}
/** A door leaf that swings out towards the child on its hinge: `side` 1 hinges on the right, -1 on the left. */
function doorLeaf(door, color, side = 1) {
  const pivot = new THREE.Group();
  pivot.position.set(door.x + side * door.w / 2, 0, -0.03);
  const w = door.w - 0.01, h = door.h - 0.01, c = new THREE.Color(color);
  const pale = `#${c.clone().lerp(new THREE.Color('#ffffff'), 0.35).getHexString()}`;
  pivot.add(solid([
    box(w, h, 0.036, -side * w / 2, h / 2, 0, color),
    box(w - 0.14, h * 0.36, 0.01, -side * w / 2, h * 0.72, 0.022, pale), box(w - 0.14, h * 0.36, 0.01, -side * w / 2, h * 0.28, 0.022, pale),
    ball(0.028, -side * (w - 0.07), h * 0.5, 0.035, '#f4c23a'),
  ]));
  pivot.userData.side = side;
  return pivot;
}
/** Swing a door leaf open by `k` (0 shut, 1 wide open). */
const swing = (leaf, k) => { leaf.rotation.y = leaf.userData.side * 1.72 * k; };

/** A small face in a window: a driver. `look` is which way it is turned (-1 left, 1 right). */
function windowFace(r, x, y, z, { skin = '#d49a6c', hair = '#2a1710', cap = null } = {}) {
  const parts = [
    ball(r, x, y, z, skin, { sz: 0.32, n: 18, m: 12 }),
    { geometry: new THREE.SphereGeometry(r * 1.04, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), matrix: place(x, y, z - r * 0.02, { sz: 0.36 }), color: cap ?? hair },
    ...[-1, 1].map((s) => ball(r * 0.13, x + s * r * 0.36, y - r * 0.02, z + r * 0.3, '#22140e', { sz: 0.4, n: 8, m: 6 })),
    { geometry: new THREE.TorusGeometry(r * 0.24, r * 0.05, 6, 12, Math.PI), matrix: place(x, y - r * 0.32, z + r * 0.3, { rz: Math.PI }), color: '#8a2a1c' },
    ...[-1, 1].map((s) => ball(r * 0.14, x + s * r * 0.62, y - r * 0.3, z + r * 0.26, '#f2907e', { sz: 0.3, n: 8, m: 6 })),
  ];
  if (cap) parts.push(box(r * 1.5, r * 0.14, r * 0.3, x, y + r * 0.42, z + r * 0.3, '#2b2b33'));
  return parts;
}

/** The hospital: white, a teal trim, a big green plus on a round white board (never a red cross: that sign is not ours to use). */
function hospitalSet() {
  const g = new THREE.Group();
  const W = 2.4, H = 1.62, TEAL = '#2fb5aa';
  const door = { x: -0.62, w: 0.62, h: 1.42, frame: TEAL };
  g.add(solid([
    ...wall(W, H, '#ffffff', door), ...band(W, door, 0.1, 0.2, TEAL),
    box(W + 0.16, 0.1, 0.46, 0, H + 0.05, -0.13, TEAL),
    box(W, 0.13, 0.06, 0, H + 0.165, -0.01, '#ffffff'),
    disc(0.31, 0, H + 0.3, 0.05, '#ffffff', { t: 0.06, n: 40 }),
    torus(0.31, 0.03, 0, H + 0.3, 0.06, PLUS_GREEN, { n: 40 }),
    box(0.38, 0.125, 0.03, 0, H + 0.3, 0.09, PLUS_GREEN), box(0.125, 0.38, 0.03, 0, H + 0.3, 0.09, PLUS_GREEN),
    box(0.92, 0.05, 0.3, door.x, door.h + 0.17, 0.13, TEAL, { rx: 0.28 }),
    ...win(0.26, 0.74, 0.5, 0.6, TEAL), ...win(0.92, 0.74, 0.5, 0.6, TEAL),
    // A flower box under each window.
    ...[0.26, 0.92].flatMap((x) => [box(0.56, 0.09, 0.1, x, 0.33, 0.06, '#f4b63a'), ...[-0.18, 0, 0.18].map((d, i) => ball(0.05, x + d, 0.4, 0.07, i === 1 ? '#ff6b8b' : '#ff9a3c', { n: 8, m: 6 }))]),
  ]));
  const leaf = doorLeaf(door, '#8adbd3');
  g.add(leaf);
  return { g, leaf, door };
}

/** The police station: khaki, navy and red bands, a shield with a star, a blue lamp over the door. */
function policeSet() {
  const g = new THREE.Group();
  const W = 2.4, H = 1.6, NAVY = '#27408b', RED = '#d8362c', KHAKI = '#f1dfa8';
  const door = { x: -0.62, w: 0.62, h: 1.42, frame: NAVY };
  g.add(solid([
    ...wall(W, H, KHAKI, door), ...band(W, door, 0.1, 0.2, NAVY), ...band(W, door, 0.23, 0.06, RED, 0.02),
    box(W + 0.16, 0.09, 0.46, 0, H + 0.045, -0.13, NAVY), box(W + 0.1, 0.05, 0.44, 0, H + 0.115, -0.13, RED),
    box(1.0, 0.5, 0.08, 0, H + 0.39, -0.02, KHAKI), box(1.1, 0.06, 0.12, 0, H + 0.67, -0.02, NAVY),
    cut(shieldShape(0.36, 0.42), 0.04, 0, H + 0.39, 0.04, NAVY), cut(starShape(0.115), 0.02, 0, H + 0.4, 0.07, '#f4c23a'),
    box(0.03, 0.03, 0.14, door.x, door.h + 0.2, 0.07, NAVY), ball(0.075, door.x, door.h + 0.2, 0.15, '#3b8dff', { n: 16, m: 12 }),
    ...win(0.26, 0.74, 0.5, 0.6, NAVY), ...win(0.92, 0.74, 0.5, 0.6, NAVY),
  ]));
  const leaf = doorLeaf(door, '#4a66b8', -1);
  g.add(leaf);
  return { g, leaf, door };
}

/** The post office: red, a yellow roof band, a white envelope on a yellow board. */
function postSet() {
  const g = new THREE.Group();
  const W = 2.4, H = 1.6, RED = '#e23b2e', DARK = '#b82a20', YELLOW = '#ffd23c';
  const door = { x: -0.5, w: 0.62, h: 1.42, frame: WHITE };
  g.add(solid([
    ...wall(W, H, RED, door), ...band(W, door, 0.1, 0.2, DARK),
    box(W + 0.16, 0.1, 0.46, 0, H + 0.05, -0.13, YELLOW), box(W + 0.1, 0.04, 0.44, 0, H + 0.12, -0.13, WHITE),
    ...[-0.36, 0.36].map((x) => box(0.05, 0.16, 0.05, x, H + 0.2, -0.02, DARK)),
    box(1.04, 0.6, 0.06, 0, H + 0.4, -0.02, WHITE), box(0.96, 0.52, 0.03, 0, H + 0.4, 0.02, YELLOW),
    box(0.62, 0.38, 0.03, 0, H + 0.4, 0.045, WHITE),
    box(0.374, 0.024, 0.012, -0.155, H + 0.485, 0.066, RED, { rz: -0.595 }), box(0.374, 0.024, 0.012, 0.155, H + 0.485, 0.066, RED, { rz: 0.595 }),
    ...win(0.55, 0.78, 0.66, 0.6, WHITE),
    box(0.8, 0.05, 0.16, 0.55, 0.42, 0.08, YELLOW),
  ]));
  const leaf = doorLeaf(door, '#ffe27a');
  g.add(leaf);

  // The letter box: a red pillar with a black band, a slot, and a little door low down.
  const yard = new THREE.Group();
  const pillar = new THREE.Group();
  pillar.position.set(-1.14, 0, 0.5);
  pillar.add(solid([
    cyl(0.17, 0.18, 0.08, 0, 0.04, 0, DARK), cyl(0.15, 0.15, 0.68, 0, 0.42, 0, RED, { shade: [0.86, 1.04], n: 24 }),
    cyl(0.153, 0.153, 0.11, 0, 0.78, 0, '#2b2b33', { n: 24 }), cyl(0.18, 0.18, 0.035, 0, 0.85, 0, RED, { n: 24 }),
    ball(0.165, 0, 0.865, 0, RED, { sy: 0.55, n: 20, m: 12 }), ball(0.03, 0, 0.965, 0, '#f4c23a'),
    box(0.14, 0.034, 0.012, -0.11, 0.78, 0.11, '#fff3c4', { ry: -Math.PI / 4 }),
    box(0.11, 0.1, 0.01, 0, 0.6, 0.151, WHITE),
  ]));
  const hatch = new THREE.Group();
  hatch.position.set(0.085, 0.3, 0.152);
  hatch.add(solid([box(0.17, 0.22, 0.012, -0.085, 0, 0, '#c92f24'), ball(0.016, -0.15, 0, 0.012, '#f4c23a', { n: 8, m: 6 })], false));
  pillar.add(hatch);
  yard.add(pillar);
  return { g, leaf, door, yard, pillar, hatch, mini: true };
}

/** The bank: cream, white pillars, a blue gable with a gold coin; a counter on the left and the big safe on the right. */
function bankSet() {
  const g = new THREE.Group();
  const W = 2.4, H = 1.5, CREAM = '#fff4dc', BLUE = '#3f6fb5', GOLD = '#f6bd3a', WOOD = '#c98d4f';
  const cx = -0.62, sx = 0.58;
  const rupee = (x, y, z, s) => [
    box(0.17 * s, 0.03 * s, 0.014, x, y + 0.113 * s, z, '#9a5f00'), box(0.17 * s, 0.03 * s, 0.014, x, y + 0.055 * s, z, '#9a5f00'),
    { geometry: new THREE.TorusGeometry(0.056 * s, 0.015 * s, 6, 14, Math.PI), matrix: place(x - 0.01 * s, y + 0.057 * s, z, { rz: -Math.PI / 2 }), color: '#9a5f00' },
    box(0.19 * s, 0.03 * s, 0.014, x + 0.012 * s, y - 0.06 * s, z, '#9a5f00', { rz: -0.93 }),
  ];
  g.add(solid([
    ...wall(W, H, CREAM), box(W + 0.03, 0.2, 0.036, 0, 0.1, 0, BLUE),
    ...[-1.12, 0, 1.12].flatMap((x) => [cyl(0.065, 0.075, H - 0.2, x, H / 2 + 0.1, 0.08, WHITE, { shade: [0.9, 1.02] }), box(0.2, 0.05, 0.2, x, H - 0.025, 0.08, WHITE), box(0.2, 0.05, 0.2, x, 0.225, 0.08, WHITE)]),
    box(W + 0.16, 0.12, 0.46, 0, H + 0.06, -0.1, WHITE),
    cut(triangle(W + 0.16, 0.62), 0.3, 0, H + 0.12, -0.06, BLUE), cut(triangle(W - 0.5, 0.46), 0.02, 0, H + 0.17, 0.1, '#5b88cc'),
    disc(0.19, 0, H + 0.36, 0.13, GOLD, { t: 0.05, n: 36 }), torus(0.19, 0.022, 0, H + 0.36, 0.15, '#e09a1f', { n: 36 }),
    ...rupee(0, H + 0.325, 0.16, 1.15),
    // The counter: a dark window, a wooden counter in front of it, a striped shade over it.
    box(0.84, 0.82, 0.016, cx, 1.1, 0.008, '#2c4a7c'),
    box(0.94, 0.05, 0.05, cx, 1.535, 0.025, WHITE), box(0.05, 0.82, 0.05, cx - 0.445, 1.1, 0.025, WHITE), box(0.05, 0.82, 0.05, cx + 0.445, 1.1, 0.025, WHITE),
    box(0.9, 0.74, 0.38, cx, 0.37, 0.19, WOOD, { shade: [0.86, 1.02] }), box(0.98, 0.05, 0.46, cx, 0.765, 0.21, '#8a5a2b'),
    box(0.7, 0.3, 0.012, cx, 0.4, 0.386, '#e0a868'),
    ...[0, 1, 2, 3, 4].map((i) => box(0.196, 0.04, 0.42, cx - 0.392 + i * 0.196, 1.6, 0.2, i % 2 ? WHITE : BLUE, { rx: 0.3 })),
    // The safe's alcove.
    box(0.94, 1.22, 0.016, sx, 0.73, 0.008, '#33425c'),
    box(1.04, 0.05, 0.05, sx, 1.365, 0.025, WHITE), box(0.05, 1.22, 0.05, sx - 0.495, 0.73, 0.025, WHITE), box(0.05, 1.22, 0.05, sx + 0.495, 0.73, 0.025, WHITE),
    // The safe: thick steel walls round a dark inside, on four feet.
    box(0.76, 0.96, 0.26, sx, 0.64, 0.13, '#8fa0b5', { shade: [0.84, 1.04] }),
    box(0.6, 0.8, 0.012, sx, 0.64, 0.262, '#2f3b4f'), box(0.6, 0.024, 0.07, sx, 0.64, 0.29, '#6f8096'), box(0.6, 0.024, 0.07, sx, 0.25, 0.29, '#6f8096'),
    ...[-0.3, 0.3].map((d) => box(0.1, 0.16, 0.2, sx + d, 0.08, 0.13, '#5d6c80')),
  ]));
  // The safe's door, on its hinge at the right, and the wheel that locks it.
  const safeDoor = new THREE.Group();
  safeDoor.position.set(sx + 0.38, 0.64, 0.268);
  safeDoor.add(solid([
    box(0.76, 0.96, 0.075, -0.38, 0, 0.0375, '#a9b7c9', { shade: [0.86, 1.04] }),
    box(0.66, 0.86, 0.012, -0.38, 0, 0.08, '#bfcbda'),
    ...[-0.3, 0.3].map((d) => cyl(0.03, 0.03, 0.12, -0.02, d, 0.04, '#5d6c80')),
    disc(0.045, -0.62, 0.27, 0.09, '#f6bd3a', { t: 0.02, n: 16 }),
  ]));
  const wheel = new THREE.Group();
  wheel.position.set(-0.38, 0, 0.105);
  wheel.add(solid([
    torus(0.15, 0.022, 0, 0, 0, '#4a586c', { n: 30 }),
    ...[0, 1, 2].map((i) => box(0.3, 0.026, 0.02, 0, 0, 0, '#4a586c', { rz: (i * Math.PI) / 3 })),
    disc(0.05, 0, 0, 0.012, '#f6bd3a', { t: 0.03, n: 16 }),
  ], false));
  safeDoor.add(wheel);
  g.add(safeDoor);
  return { g, safeDoor, wheel, cx, sx };
}

/** The school: sunny yellow, a red roof with a bell on top, an open book over the door. */
function schoolSet() {
  const g = new THREE.Group();
  const W = 2.4, H = 1.42, YELLOW = '#ffd75a', RED = '#e2463a', BLUE = '#3d8fe0';
  const door = { x: 0.5, w: 0.62, h: 1.3, frame: WHITE };
  const top = H + 0.58;
  g.add(solid([
    ...wall(W, H, YELLOW, door), ...band(W, door, 0.1, 0.2, '#f08a3c'),
    cut(triangle(W + 0.3, 0.58), 0.5, 0, H, -0.12, RED), box(W + 0.34, 0.07, 0.54, 0, H + 0.01, -0.12, '#c63a30'),
    // An open book: two white pages on a blue cover.
    box(0.25, 0.27, 0.02, -0.118, H + 0.24, 0.15, BLUE, { ry: 0.3 }), box(0.25, 0.27, 0.02, 0.118, H + 0.24, 0.15, BLUE, { ry: -0.3 }),
    box(0.21, 0.23, 0.02, -0.112, H + 0.245, 0.166, WHITE, { ry: 0.3 }), box(0.21, 0.23, 0.02, 0.112, H + 0.245, 0.166, WHITE, { ry: -0.3 }),
    ...[-1, 1].flatMap((s) => [0.07, 0.01, -0.05].map((d) => box(0.13, 0.016, 0.01, s * 0.112, H + 0.245 + d, 0.18, '#9aa7b5', { ry: -s * 0.3 }))),
    // The bell's little house on the ridge.
    ...[-0.15, 0.15].map((x) => box(0.045, 0.3, 0.045, x, top + 0.05, -0.02, '#8a5a2b')),
    cut(triangle(0.5, 0.13), 0.24, 0, top + 0.2, -0.02, RED),
    ...win(-0.78, 0.72, 0.48, 0.56, BLUE), ...win(-0.18, 0.72, 0.48, 0.56, BLUE),
  ]));
  const leaf = doorLeaf(door, '#4fbf7a');
  g.add(leaf);
  const bell = new THREE.Group();
  bell.position.set(0, top + 0.19, -0.02);
  bell.add(solid([
    cyl(0.03, 0.085, 0.1, 0, -0.075, 0, '#f4c23a', { shade: [0.85, 1.1], n: 18 }), ball(0.034, 0, -0.03, 0, '#f4c23a'),
    cyl(0.09, 0.09, 0.014, 0, -0.128, 0, '#e0a020', { n: 18 }), ball(0.022, 0, -0.15, 0, '#8a5a2b', { n: 8, m: 6 }),
  ]));
  g.add(bell);

  // In front of it: a board on an easel, and a hopscotch on the ground.
  const yard = new THREE.Group();
  const easel = new THREE.Group();
  easel.position.set(-0.6, 0, 0.26);
  easel.add(solid([
    rod([-0.3, 0, 0.06], [-0.2, 1.2, -0.03], 0.018, '#c98d4f', 6), rod([0.3, 0, 0.06], [0.2, 1.2, -0.03], 0.018, '#c98d4f', 6), rod([0, 0, -0.3], [0, 1.15, -0.04], 0.018, '#b07a3f', 6),
    box(0.74, 0.54, 0.024, 0, 0.84, 0.02, '#c98d4f', { rx: -0.08 }), box(0.66, 0.46, 0.02, 0, 0.84, 0.036, '#2f6b4f', { rx: -0.08 }),
    box(0.74, 0.035, 0.07, 0, 0.565, 0.065, '#b07a3f'),
  ]));
  const marks = [
    bright(new THREE.CircleGeometry(0.085, 28), '#ffe14d'),
    bright(new THREE.ShapeGeometry(triangle(0.18, 0.16)), '#ff8fc0'),
    bright(new THREE.PlaneGeometry(0.15, 0.15), '#7fd0ff'),
  ];
  marks.forEach((m, i) => { m.position.set(-0.21 + i * 0.21, i === 1 ? 0.77 : 0.85, 0.052); m.rotation.x = -0.08; easel.add(m); });
  yard.add(easel);
  const squares = ['#ff7aa2', '#5bbcff', '#ffcf3c', '#7ad66f', '#b78cff'];
  const hopscotch = solid([box(1.08, 0.004, 0.27, 0.6, 0.003, 0.8, WHITE), ...squares.map((c, i) => box(0.18, 0.006, 0.2, 0.2 + i * 0.2, 0.005, 0.8, c))], false);
  yard.add(hopscotch);
  return { g, leaf, door, bell, yard, easel, marks };
}

/** The temple: steps, cream walls with saffron trim, a tower with a kalash and a small saffron flag, a bell on the porch. */
function templeSet() {
  const g = new THREE.Group();
  const SAND = '#fff1d6', PALE = '#ffe3b5', SAFFRON = '#ff8a1f', GOLD = '#f4b63a', MAROON = '#b03a2e';
  const tiers = [1.3, 1.1, 0.9, 0.7, 0.52, 0.36];
  const parts = [
    box(1.84, 0.07, 0.4, 0, 0.035, 0.2, '#e9d2ad'), box(1.6, 0.07, 0.26, 0, 0.105, 0.13, '#f4e2c2'),
    ...wall(2.0, 1.2, SAND, { x: 0, w: 0.62, h: 0.92, frame: SAFFRON }, '#8a4a22'),
    box(0.64, 0.16, 0.036, -0.69, 0.22, 0, SAFFRON),
    box(0.64, 0.16, 0.036, 0.69, 0.22, 0, SAFFRON),
    { geometry: new THREE.CircleGeometry(0.31, 24, 0, Math.PI), matrix: place(0, 0.975, 0.004), color: '#8a4a22' },
    torus(0.31, 0.04, 0, 0.975, 0.02, SAFFRON, { arc: Math.PI, n: 20 }),
    box(2.12, 0.08, 0.44, 0, 1.24, -0.13, SAFFRON), box(1.74, 0.07, 0.4, 0, 1.315, -0.13, PALE),
    ...tiers.flatMap((w, i) => [box(w, 0.1, 0.3, 0, 1.4 + i * 0.115, -0.15, i % 2 ? PALE : SAND), box(w + 0.03, 0.02, 0.32, 0, 1.455 + i * 0.115, -0.15, SAFFRON)]),
    cyl(0.15, 0.15, 0.05, 0, 2.065, -0.15, GOLD, { n: 20 }), ball(0.06, 0, 2.14, -0.15, GOLD), { geometry: new THREE.ConeGeometry(0.03, 0.08, 10), matrix: place(0, 2.22, -0.15), color: GOLD },
    cyl(0.008, 0.008, 0.22, 0.1, 2.17, -0.15, '#8a5a2b', { n: 6 }),
    // The porch: two pillars, a beam that reaches out to the left for the bell, a string of marigolds.
    ...[-0.58, 0.58].flatMap((x) => [cyl(0.05, 0.058, 0.98, x, 0.63, 0.2, WHITE, { shade: [0.9, 1.02] }), box(0.16, 0.04, 0.16, x, 1.13, 0.2, SAFFRON), box(0.16, 0.04, 0.16, x, 0.16, 0.2, SAFFRON)]),
    box(1.76, 0.08, 0.1, -0.16, 1.19, 0.2, MAROON),
    ...Array.from({ length: 11 }, (_, i) => ball(0.036, -0.5 + i * 0.1, 1.12 - 0.07 * Math.sin((i / 10) * Math.PI), 0.2, i % 2 ? '#ffb01f' : '#ff7a1a', { n: 8, m: 6, lumpy: 0.2 })),
    // A plate of flowers on the top step, and a lamp far inside.
    cyl(0.1, 0.08, 0.02, 0.36, 0.15, 0.16, '#e0a020', { n: 18 }),
    ...[0, 1, 2, 3].map((i) => ball(0.03, 0.36 + 0.045 * Math.cos(i * 1.57), 0.175, 0.16 + 0.045 * Math.sin(i * 1.57), i % 2 ? '#ffb01f' : '#ff5a4a', { n: 8, m: 6 })),
    cyl(0.05, 0.035, 0.03, 0, 0.3, -0.22, '#c9643a', { n: 12 }), cyl(0.02, 0.03, 0.26, 0, 0.14, -0.22, '#e0a020', { n: 10 }),
    // A diya at either end of the steps.
    ...[-0.72, 0.72].map((x) => cyl(0.06, 0.035, 0.035, x, 0.16, 0.2, '#c9643a', { n: 12 })),
  ];
  g.add(solid(parts));
  const flag = solid([cut(triangle(0.11, 0.2), 0.008, 0, 0, 0, SAFFRON, { rz: -Math.PI / 2 })], false);
  flag.position.set(0.105, 2.215, -0.15);
  g.add(flag);
  const flameGeometry = () => { const c = new THREE.ConeGeometry(0.022, 0.07, 8); c.translate(0, 0.035, 0); return c; };
  const flames = [[-0.72, 0.18, 0.2], [0.72, 0.18, 0.2], [0, 0.315, -0.22]].map(([x, y, z]) => { const m = bright(flameGeometry(), '#ffb42a'); m.position.set(x, y, z); g.add(m); return m; });
  const halo = glow('#ffd27a');
  g.add(halo);
  // The bell, hanging from the end of the beam.
  const bell = new THREE.Group();
  bell.position.set(-0.9, 1.15, 0.2);
  bell.scale.setScalar(1.7);
  bell.add(solid([
    cyl(0.006, 0.006, 0.07, 0, -0.035, 0, '#8a5a2b', { n: 6 }),
    cyl(0.035, 0.095, 0.13, 0, -0.135, 0, '#f4c23a', { shade: [0.85, 1.1], n: 20 }), ball(0.04, 0, -0.075, 0, '#f4c23a'),
    cyl(0.1, 0.1, 0.016, 0, -0.205, 0, '#e0a020', { n: 20 }), ball(0.024, 0, -0.235, 0, '#8a5a2b', { n: 8, m: 6 }),
  ]));
  g.add(bell);
  return { g, flag, flames, halo, bell };
}

/** A round toy tree. */
const treeParts = (x, z, h, a = '#6cc06a', b = '#84d27e') => [
  cyl(0.045 * h, 0.065 * h, 0.5 * h, x, 0.25 * h, z, '#a9744a'),
  ball(0.3 * h, x, 0.72 * h, z, a, { lumpy: 0.14, shade: [0.82, 1.08], n: 16, m: 12 }),
  ball(0.2 * h, x - 0.2 * h, 0.58 * h, z + 0.04, b, { lumpy: 0.14, shade: [0.85, 1.08], n: 12, m: 10 }),
  ball(0.2 * h, x + 0.2 * h, 0.6 * h, z + 0.04, b, { lumpy: 0.14, shade: [0.85, 1.08], n: 12, m: 10 }),
];

/** The park: a green gate with a tree on its board, a white fence, two trees; in front a swing and a slide on the grass. */
function parkSet() {
  const g = new THREE.Group();
  const GREEN = '#3fae6a';
  const pickets = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i += 1) {
      const x = s * (0.66 + i * 0.105);
      pickets.push(box(0.07, 0.46, 0.03, x, 0.23, -0.05, WHITE), cut(triangle(0.07, 0.06), 0.03, x, 0.46, -0.05, WHITE));
    }
    pickets.push(box(0.74, 0.04, 0.02, s * 0.975, 0.16, -0.07, '#e9eef2'), box(0.74, 0.04, 0.02, s * 0.975, 0.36, -0.07, '#e9eef2'));
  }
  g.add(solid([
    ...[-0.48, 0.48].flatMap((x) => [box(0.12, 1.25, 0.12, x, 0.625, -0.05, GREEN, { shade: [0.88, 1.04] }), ball(0.08, x, 1.3, -0.05, '#ffd23c')]),
    torus(0.48, 0.055, 0, 1.25, -0.05, GREEN, { arc: Math.PI, n: 24 }),
    disc(0.25, 0, 1.86, -0.03, WHITE, { t: 0.05, n: 36 }), torus(0.25, 0.028, 0, 1.86, -0.02, GREEN, { n: 36 }),
    box(0.05, 0.14, 0.02, 0, 1.76, 0.005, '#a9744a'), disc(0.115, 0, 1.9, 0.005, '#58b368', { t: 0.02, n: 24 }),
    disc(0.07, -0.085, 1.84, 0.006, '#58b368', { t: 0.02, n: 18 }), disc(0.07, 0.085, 1.84, 0.006, '#58b368', { t: 0.02, n: 18 }),
    ...pickets,
    ...treeParts(-0.98, -0.34, 1.62), ...treeParts(1.0, -0.38, 1.5, '#5fb86a', '#7ccc74'),
    ...[-1.2, -0.9, 0.82, 1.14].map((x, i) => ball(0.05, x, 0.06, 0.02, ['#ff6b8b', '#ffd23c', '#ff9a3c', '#c58bff'][i], { n: 8, m: 6 })),
  ]));

  const yard = new THREE.Group();
  const lawn = solid([box(3.5, 0.012, 1.06, 0, 0.006, 0.44, '#9ad67f')], false);
  lawn.userData.receiveShadow = true;
  yard.add(lawn);
  // The swing, seen from its side: its seat swings across the picture.
  const BLUE = '#3d8fe0';
  const swing = new THREE.Group();
  swing.position.set(-1.05, 0, 0.55);
  swing.add(solid([
    ...[-0.25, 0.25].flatMap((z) => [rod([0, 1.78, z], [-0.5, 0, z], 0.024, BLUE, 8), rod([0, 1.78, z], [0.5, 0, z], 0.024, BLUE, 8)]),
    rod([0, 1.78, -0.3], [0, 1.78, 0.3], 0.028, '#e8452c', 8),
  ]));
  const seat = new THREE.Group();
  seat.position.set(0, 1.78, 0);
  seat.add(solid([
    ...[-0.14, 0.14].map((z) => cyl(0.008, 0.008, 1.27, 0, -0.635, z, '#f4b63a', { n: 6 })),
    box(0.2, 0.03, 0.36, 0, -1.275, 0, '#e8452c'),
  ]));
  swing.add(seat);
  yard.add(swing);
  // The slide, seen from its side: a ladder on the right, the chute down to the left.
  const slide = new THREE.Group();
  slide.position.set(0.46, 0, 0.6);
  const tilt = Math.atan2(0.82, 0.9), long = Math.hypot(0.82, 0.9);
  slide.add(solid([
    box(long, 0.03, 0.34, -0.17, 0.51, 0, '#ffd23c', { rz: tilt }),
    ...[-0.17, 0.17].map((z) => box(long, 0.1, 0.026, -0.17, 0.55, z, '#e8452c', { rz: tilt })),
    box(0.2, 0.03, 0.34, -0.7, 0.1, 0, '#ffd23c'), ...[-0.14, 0.14].map((z) => cyl(0.02, 0.02, 0.1, -0.74, 0.05, z, BLUE, { n: 8 })),
    box(0.26, 0.03, 0.34, 0.4, 0.92, 0, '#ffd23c'),
    ...[-0.15, 0.15].flatMap((z) => [rod([0.64, 0, z], [0.52, 0.95, z], 0.02, BLUE, 8), rod([0.3, 0, z], [0.3, 0.92, z], 0.02, BLUE, 8), rod([0.52, 0.95, z], [0.52, 1.2, z], 0.016, BLUE, 8), rod([0.52, 1.2, z], [0.3, 1.2, z], 0.016, BLUE, 8)]),
    ...[0.17, 0.36, 0.55, 0.74].map((y) => rod([0.64 - y * 0.126, y, -0.15], [0.64 - y * 0.126, y, 0.15], 0.016, '#e8452c', 6)),
  ]));
  yard.add(slide);
  return { g, yard, seat, swing, slide, mini: true };
}

/** The railway station: brick red, a cream roof, a big clock in the gable, a yellow board with a train on it. */
function stationSet() {
  const g = new THREE.Group();
  const W = 2.4, H = 1.4, BRICK = '#d9765a', CREAM = '#fff1d6', NAVY = '#27408b', INKY = '#2b2b33';
  const cy = H + 0.31;
  g.add(solid([
    ...wall(W, H, BRICK), box(W + 0.03, 0.2, 0.036, 0, 0.1, 0, '#b85a44'),
    box(W + 0.2, 0.09, 0.5, 0, H + 0.045, -0.1, CREAM),
    cut(triangle(1.36, 0.58), 0.3, 0, H + 0.09, -0.06, '#b85a44'), cut(triangle(1.5, 0.64), 0.26, 0, H + 0.07, -0.1, CREAM),
    disc(0.2, 0, cy, 0.1, WHITE, { t: 0.04, n: 36 }), torus(0.2, 0.024, 0, cy, 0.11, NAVY, { n: 36 }),
    ...[0, 1, 2, 3].map((i) => box(0.02, 0.045, 0.01, 0.155 * Math.sin(i * 1.5708), cy + 0.155 * Math.cos(i * 1.5708), 0.125, NAVY, { rz: -i * 1.5708 })),
    // The door, shut, with an arch over it.
    box(0.6, 1.14, 0.03, -0.56, 0.57, 0.015, '#2f8f7f'), box(0.5, 0.44, 0.01, -0.56, 0.84, 0.032, '#5cb8a8'), box(0.5, 0.44, 0.01, -0.56, 0.32, 0.032, '#5cb8a8'),
    { geometry: new THREE.CircleGeometry(0.3, 20, 0, Math.PI), matrix: place(-0.56, 1.14, 0.012), color: CREAM },
    box(0.05, 1.14, 0.05, -0.885, 0.57, 0.02, CREAM), box(0.05, 1.14, 0.05, -0.235, 0.57, 0.02, CREAM), ball(0.026, -0.76, 0.56, 0.04, '#f4c23a'),
    // The ticket window.
    ...win(0.6, 0.62, 0.6, 0.5, CREAM), box(0.78, 0.05, 0.14, 0.6, 0.3, 0.07, CREAM),
    // The board: a little engine and a coach, in black on yellow.
    box(1.0, 0.34, 0.05, 0.56, 1.16, 0.025, INKY), box(0.94, 0.28, 0.03, 0.56, 1.16, 0.045, '#ffd23c'),
    box(0.2, 0.09, 0.012, 0.74, 1.15, 0.064, INKY), box(0.1, 0.15, 0.012, 0.62, 1.18, 0.064, INKY), box(0.04, 0.08, 0.012, 0.81, 1.22, 0.064, INKY),
    box(0.26, 0.13, 0.012, 0.36, 1.17, 0.064, INKY), box(0.07, 0.05, 0.014, 0.3, 1.185, 0.066, '#ffd23c'), box(0.07, 0.05, 0.014, 0.42, 1.185, 0.066, '#ffd23c'),
    ...[0.28, 0.44, 0.62, 0.72, 0.81].map((x) => disc(0.03, x, 1.09, 0.064, INKY, { t: 0.012, n: 12 })),
  ]));
  // The clock's two hands.
  const hands = [[0.13, 0.016], [0.09, 0.022]].map(([long, wide], i) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, cy, 0.128 + i * 0.006);
    pivot.add(solid([box(wide, long, 0.008, 0, long / 2 - 0.01, 0, INKY)], false));
    g.add(pivot);
    return pivot;
  });
  g.add(solid([disc(0.022, 0, cy, 0.14, '#e8452c', { t: 0.012, n: 12 })], false));
  // The platform's yellow line.
  const yard = new THREE.Group();
  yard.add(solid([box(4.6, 0.006, 0.05, -0.6, 0.004, 0.92, '#ffd23c')], false));
  return { g, yard, hands };
}

/* ------------------------------------------------------- things on wheels -- */

const wheelParts = (x, r, z, hub = '#e9edf2') => [disc(r, x, r, z, '#2b2b33', { t: 0.06, n: 22 }), disc(r * 0.5, x, r, z + 0.032, hub, { t: 0.01, n: 14 }), disc(r * 0.16, x, r, z + 0.04, '#8a93a0', { t: 0.01, n: 8 })];

/** The green of the hospital's plus and the ambulance's. */
const PLUS_GREEN = '#17a05a';

/** A white ambulance with a green plus on its side and its front, a green stripe, and a lamp on its roof. It faces left. */
function ambulance() {
  const g = new THREE.Group();
  g.add(solid([
    box(1.1, 0.05, 0.42, 0.02, 0.115, 0, '#39424f'),
    box(0.74, 0.46, 0.44, 0.2, 0.36, 0, WHITE, { shade: [0.9, 1.02] }), box(0.36, 0.33, 0.44, -0.35, 0.295, 0, WHITE, { shade: [0.9, 1.02] }),
    box(0.02, 0.17, 0.38, -0.532, 0.36, 0, GLASS), box(0.22, 0.17, 0.012, -0.36, 0.36, 0.222, GLASS),
    ...windowFace(0.07, -0.37, 0.355, 0.228, { cap: '#3d8fe0' }),
    box(1.1, 0.06, 0.012, 0.02, 0.215, 0.222, PLUS_GREEN),
    box(0.22, 0.07, 0.012, 0.22, 0.42, 0.222, PLUS_GREEN), box(0.07, 0.22, 0.012, 0.22, 0.42, 0.222, PLUS_GREEN),
    box(0.012, 0.03, 0.085, -0.536, 0.228, -0.03, PLUS_GREEN), box(0.012, 0.085, 0.03, -0.536, 0.228, -0.03, PLUS_GREEN),
    box(0.05, 0.06, 0.46, -0.555, 0.15, 0, '#aab4c0'), ball(0.03, -0.535, 0.24, 0.15, '#ffe27a', { n: 8, m: 6 }),
    ...wheelParts(-0.32, 0.1, 0.2), ...wheelParts(0.36, 0.1, 0.2),
    box(0.2, 0.03, 0.1, -0.02, 0.6, 0, '#aab4c0'),
  ]));
  const lamps = ['#ff3b30', '#2f7bff'].map((color, i) => { const m = bright(new THREE.SphereGeometry(0.042, 12, 10), color); m.scale.y = 0.8; m.position.set(-0.07 + i * 0.1, 0.635, 0); g.add(m); return m; });
  const light = glow('#ff6b5a');
  g.add(light);
  g.visible = false;
  return { g, lamps, light };
}

/** A little red car with its driver. It faces left. */
function car() {
  const g = new THREE.Group();
  const RED = '#f0563d';
  g.add(solid([
    box(0.98, 0.04, 0.4, 0, 0.1, 0, '#39424f'),
    box(1.0, 0.2, 0.44, 0, 0.21, 0, RED, { shade: [0.86, 1.04] }),
    box(0.54, 0.2, 0.4, 0.06, 0.41, 0, RED), box(0.5, 0.03, 0.38, 0.06, 0.52, 0, '#ff7a5f'),
    box(0.21, 0.14, 0.012, -0.07, 0.4, 0.202, GLASS), box(0.21, 0.14, 0.012, 0.19, 0.4, 0.202, GLASS), box(0.012, 0.14, 0.34, -0.212, 0.4, 0, GLASS),
    ...windowFace(0.062, -0.07, 0.395, 0.208, { hair: '#22130c' }),
    box(0.05, 0.05, 0.46, -0.51, 0.15, 0, '#aab4c0'), ball(0.032, -0.495, 0.25, 0.15, '#ffe27a', { n: 8, m: 6 }), ball(0.026, 0.495, 0.25, 0.15, '#ff3b30', { n: 8, m: 6 }),
    ...wheelParts(-0.3, 0.095, 0.2, '#ffd23c'), ...wheelParts(0.3, 0.095, 0.2, '#ffd23c'),
  ]));
  g.visible = false;
  return { g };
}

/** The postman's red bicycle, with a box of letters behind the seat. It faces right. */
function bicycle() {
  const g = new THREE.Group();
  const RED = '#e23b2e', R = 0.2;
  const BB = [-0.02, 0.22, 0], back = [-0.36, R, 0], front = [0.36, R, 0], seat = [-0.16, 0.6, 0], neck = [0.24, 0.62, 0];
  g.add(solid([
    rod(BB, seat, 0.016, RED, 8), rod([-0.14, 0.54, 0], [0.245, 0.58, 0], 0.016, RED, 8), rod(BB, [0.26, 0.5, 0], 0.016, RED, 8),
    rod(BB, back, 0.013, RED, 8), rod(back, [-0.14, 0.54, 0], 0.013, RED, 8), rod([0.26, 0.5, 0], front, 0.014, '#c9ced6', 8),
    rod([0.26, 0.5, 0], [0.22, 0.72, 0], 0.014, '#c9ced6', 8), rod([0.22, 0.72, -0.15], [0.22, 0.72, 0.15], 0.014, '#2b2b33', 8),
    box(0.17, 0.035, 0.1, -0.165, 0.615, 0, '#5a3a22'),
    box(0.26, 0.016, 0.14, -0.42, 0.46, 0, '#c9ced6'), box(0.22, 0.15, 0.15, -0.42, 0.545, 0, RED, { shade: [0.88, 1.04] }),
    box(0.11, 0.075, 0.01, -0.42, 0.545, 0.077, WHITE),
    disc(0.05, BB[0], BB[1], 0.03, '#8a93a0', { t: 0.012, n: 14 }),
    ball(0.03, 0.2, 0.75, 0.1, '#c9ced6', { n: 10, m: 8 }),
  ]));
  const wheels = [back, front].map(([x]) => {
    const w = new THREE.Group();
    w.position.set(x, R, 0);
    w.add(solid([torus(R - 0.022, 0.022, 0, 0, 0, '#2b2b33', { n: 26 }), ...[0, 1, 2].map((i) => box(2 * R - 0.05, 0.008, 0.008, 0, 0, 0, '#c9ced6', { rz: (i * Math.PI) / 3 })), disc(0.025, 0, 0, 0, '#8a93a0', { t: 0.04, n: 10 })]));
    g.add(w);
    return w;
  });
  g.visible = false;
  return { g, wheels, R, seat };
}

/** A bright toy train: an engine and two open coaches to stand in. It faces right; its middle is the middle of the first coach. */
function train() {
  const g = new THREE.Group();
  const RED = '#e2463a', BLUE = '#3d6fd0', YELLOW = '#ffd23c', DARK = '#39424f';
  const parts = [];
  // The engine, 1.1 m ahead.
  const E = 1.1;
  parts.push(
    box(1.06, 0.06, 0.42, E, 0.15, 0, RED),
    cyl(0.17, 0.17, 0.58, E + 0.15, 0.37, 0, BLUE, { rz: Math.PI / 2, n: 24, shade: [0.86, 1.06] }),
    cyl(0.176, 0.176, 0.04, E + 0.02, 0.37, 0, YELLOW, { rz: Math.PI / 2, n: 24 }), cyl(0.176, 0.176, 0.04, E + 0.3, 0.37, 0, YELLOW, { rz: Math.PI / 2, n: 24 }),
    cyl(0.14, 0.14, 0.03, E + 0.45, 0.37, 0, '#2b2b33', { rz: Math.PI / 2, n: 24 }), ball(0.05, E + 0.47, 0.37, 0, '#ffe27a'),
    cyl(0.045, 0.058, 0.2, E + 0.31, 0.63, 0, '#2b2b33', { n: 14 }), cyl(0.08, 0.05, 0.055, E + 0.31, 0.75, 0, '#2b2b33', { n: 14 }),
    ball(0.075, E + 0.08, 0.53, 0, YELLOW, { sy: 0.9 }),
    box(0.36, 0.52, 0.44, E - 0.33, 0.44, 0, RED, { shade: [0.86, 1.04] }), box(0.46, 0.045, 0.52, E - 0.33, 0.72, 0, YELLOW),
    box(0.22, 0.2, 0.012, E - 0.33, 0.52, 0.222, GLASS),
    ...windowFace(0.075, E - 0.33, 0.51, 0.228, { skin: '#c68a5a', cap: '#3d6fd0' }),
    cut(triangle(0.2, 0.14, 0.1), 0.4, E + 0.5, 0.06, 0, DARK),
    ...wheelParts(E - 0.3, 0.12, 0.2, RED), ...wheelParts(E + 0.02, 0.12, 0.2, RED), ...wheelParts(E + 0.33, 0.085, 0.2, RED),
    box(0.4, 0.02, 0.012, E - 0.14, 0.12, 0.245, '#c9ced6'),
  );
  // Two open coaches: the first under the middle, the second behind it.
  [[0, '#4fbf7a', '#3ea468'], [-1.1, YELLOW, '#f4b63a']].forEach(([x, color, rim], n) => {
    parts.push(
      box(0.98, 0.05, 0.4, x, 0.145, 0, DARK),
      box(0.92, 0.36, 0.54, x, 0.35, 0, color, { shade: [0.86, 1.04] }),
      box(0.96, 0.045, 0.58, x, 0.535, 0, rim), box(0.84, 0.012, 0.46, x, 0.561, 0, '#4a3a30'),
      box(0.92, 0.06, 0.012, x, 0.3, 0.272, WHITE),
      ...[-0.3, 0, 0.3].map((d) => cut(starShape(0.045), 0.01, x + d, 0.42, 0.274, n ? '#e8452c' : '#ffd23c')),
      box(0.92, 0.15, 0.02, x, 0.095, 0.25, DARK),
      ...wheelParts(x - 0.3, 0.09, 0.27, n ? RED : YELLOW), ...wheelParts(x + 0.3, 0.09, 0.27, n ? RED : YELLOW),
      box(0.16, 0.03, 0.05, x + 0.55, 0.16, 0, DARK),
    );
  });
  g.add(solid(parts));
  g.visible = false;
  return { g, chimney: [E + 0.31, 0.8] };
}

/* ---------------------------------------------------------- small things -- */

function piggyBank() {
  const PINK = '#ff9fbd', DEEPER = '#f47fa4';
  const m = solid([
    ball(0.115, 0, 0, 0, PINK, { sx: 1.18, sy: 0.92, sz: 0.9, n: 20, m: 14, shade: [0.88, 1.06] }),
    cyl(0.045, 0.05, 0.05, 0.14, -0.005, 0, DEEPER, { rz: Math.PI / 2, n: 14 }),
    ...[-0.016, 0.016].map((z) => ball(0.008, 0.167, -0.005, z, '#8a2a4a', { n: 6, m: 5 })),
    ...[-0.05, 0.05].map((z) => ({ geometry: new THREE.ConeGeometry(0.03, 0.055, 8), matrix: place(0.07, 0.105, z, { rx: z > 0 ? 0.3 : -0.3 }), color: DEEPER })),
    ...[[-0.07, -0.05], [-0.07, 0.05], [0.07, -0.05], [0.07, 0.05]].map(([x, z]) => cyl(0.024, 0.024, 0.06, x, -0.115, z, DEEPER, { n: 10 })),
    ball(0.013, 0.105, 0.035, 0.07, '#22140e', { n: 8, m: 6 }), ball(0.013, 0.105, 0.035, -0.07, '#22140e', { n: 8, m: 6 }),
    box(0.075, 0.012, 0.022, -0.01, 0.106, 0, '#8a2a4a'),
    torus(0.02, 0.007, -0.14, 0.02, 0, DEEPER, { n: 10, ry: Math.PI / 2 }),
  ], false);
  m.visible = false;
  return m;
}
const coinGeometry = () => new THREE.CylinderGeometry(0.068, 0.068, 0.024, 22);
function playBall() {
  const m = solid([
    ball(0.09, 0, 0, 0, '#ffd23c', { n: 20, m: 14, shade: [0.9, 1.06] }),
    torus(0.088, 0.012, 0, 0, 0, '#e8452c', { rx: Math.PI / 2, n: 20 }), torus(0.088, 0.012, 0, 0, 0, '#3d8fe0', { n: 20 }),
  ], false);
  m.visible = false;
  return m;
}
function letter() {
  const m = solid([box(0.16, 0.105, 0.008, 0, 0, 0, WHITE), box(0.03, 0.035, 0.004, 0.052, 0.025, 0.006, '#e23b2e'), box(0.07, 0.008, 0.004, -0.025, -0.005, 0.006, '#9aa7b5'), box(0.07, 0.008, 0.004, -0.025, -0.025, 0.006, '#9aa7b5')], false);
  m.visible = false;
  return m;
}
function suitcase() {
  const m = solid([
    box(0.3, 0.22, 0.11, 0, 0.11, 0, '#b0683a', { shade: [0.86, 1.04] }), box(0.31, 0.03, 0.115, 0, 0.16, 0, '#7a3b1e'), box(0.31, 0.03, 0.115, 0, 0.06, 0, '#7a3b1e'),
    torus(0.04, 0.01, 0, 0.225, 0, '#5a3a22', { arc: Math.PI, n: 10 }),
  ], false);
  m.visible = false;
  return m;
}

/* --------------------------------------------------------------- the play -- */

/** Where things stand on the ribbon: its top is the entity's place, the children walk along z = 0. */
const BX = 1.05, BZ = -0.7, ROAD = 0.63, ROAD_Y = -0.03;
/** The eight places, in the order the last line names them, and where each small front stands then: [x, row]. */
const TOWN = ['hospital', 'police', 'post', 'bank', 'school', 'temple', 'park', 'station'];
/* Where the eight stand at the end, and how big: the first four on a terrace at the back, the last four on the footpath
   in front of it, with a gap in the middle where the two children stand, small, and cover nothing. Every front is at least
   120 px tall in the flat view, and the front row's feet are well above the two-row caption. */
const TERRACE = 0.86;
const BACK = { y: TERRACE, z: -0.8, size: 0.44, hop: 0.08 }, FRONT = { y: 0, z: 0, size: 0.34, hop: 0.05 };
const TOWN_AT = [[-2.082, BACK], [-0.694, BACK], [0.694, BACK], [2.082, BACK], [-1.957, FRONT], [-1.03, FRONT], [0.933, FRONT], [1.984, FRONT]];
const SMALL = 0.62;

AFRAME.registerComponent('sairnatak', {
  schema: {
    acts: { type: 'string', default: '' },
    /** How high the ribbon stands: its top is the entity's place. */
    high: { type: 'number', default: 0.45 },
    /** For the last line, when each of the eight names is said, per language: "en:0.4 1.1 …;hi:…". */
    named: { type: 'string', default: '' },
    /** And when the line after the names begins. */
    after: { type: 'string', default: '' },
    /** How long the first step is, in seconds: its walk ends where the next step's walk begins. */
    walk: { type: 'number', default: 9 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const table = (text) => Object.fromEntries(text.split(';').filter(Boolean).map((v) => { const [lang, times] = v.split(':'); return [lang.trim(), times.trim().split(/\s+/).map(Number)]; }));
    this.named = table(this.data.named);
    this.after = table(this.data.after);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    const H = this.data.high, LONG = 28;

    // The ribbon: earth, a lip of grass, the road, a kerb, the footpath, a strip of lawn.
    const ribbon = solid([
      box(LONG, H - 0.05, 2.28, 0, -0.05 - (H - 0.05) / 2, -0.11, '#e3b47c', { shade: [0.84, 1.0] }),
      box(LONG, 0.05, 0.1, 0, -0.025, 0.98, '#7ccc66'),
      box(LONG, 0.02, 0.6, 0, -0.04, ROAD, '#77818f'),
      box(LONG, 0.062, 0.05, 0, -0.019, 0.305, '#fbf6ea'),
      box(LONG, 0.05, 0.78, 0, -0.025, -0.11, '#f2d3a0'),
      box(LONG, 0.05, 0.75, 0, -0.025, -0.875, '#86d06c'),
    ], false);
    ribbon.userData.receiveShadow = true;
    root.add(ribbon);

    // What slides past: the road's dashes and the joints of the paving, a low hedge, lamp posts, trees.
    const near = [], hedge = [];
    for (let i = -15; i <= 15; i += 1) near.push(box(0.46, 0.006, 0.05, i + 0.5, ROAD_Y + 0.003, ROAD, WHITE));
    for (let i = -30; i <= 30; i += 1) near.push(box(0.012, 0.004, 0.78, i * 0.5, 0.002, -0.11, '#dfba82'));
    for (let i = -30; i <= 30; i += 1) hedge.push(ball(0.165, i * 0.5, 0.04, -1.13, i % 2 ? '#6fc45f' : '#5db556', { sy: 0.78, n: 8, m: 6, lumpy: 0.12, shade: [0.84, 1.06] }));
    this.near = solid(near, false);
    this.hedge = solid(hedge, false);
    root.add(this.near, this.hedge);
    const POST = '#40577a';
    const lampGeometry = mergeParts([
      cyl(0.05, 0.06, 0.08, 0, 0.04, 0, POST), cyl(0.02, 0.026, 1.2, 0, 0.6, 0, POST, { n: 10 }),
      { geometry: new THREE.TorusGeometry(0.16, 0.017, 6, 10, Math.PI / 2), matrix: place(0, 1.2, 0.16, { ry: Math.PI / 2 }), color: POST },
      box(0.1, 0.045, 0.17, 0, 1.372, 0.25, POST),
    ]);
    this.lamps = [0, 1, 2, 3, 4].map(() => {
      const lamp = new THREE.Group();
      const post = new THREE.Mesh(lampGeometry, flatMaterial());
      post.userData.castShadow = true;
      const bulb = bright(new THREE.SphereGeometry(0.045, 12, 8), '#fff1b0');
      bulb.scale.y = 0.6; bulb.position.set(0, 1.34, 0.26);
      lamp.add(post, bulb);
      lamp.position.z = -0.44;
      root.add(lamp);
      return lamp;
    });
    const treeGeometry = mergeParts(treeParts(0, 0, 1.55));
    this.trees = [0, 1].map(() => { const tree = new THREE.Mesh(treeGeometry, flatMaterial()); tree.userData.castShadow = true; tree.position.z = -0.9; tree.scale.setScalar(0.86); root.add(tree); return tree; });

    // The people: a sister and her brother, two more children, a woman and a man who play every grown-up.
    this.didi = person({ girl: true, skin: '#dba274', hair: '#2a1710', size: 1.1, seed: 0.4, shoe: '#d4335c' });
    this.bhai = person({ skin: '#cf9566', hair: '#22130c', size: 1.02, seed: 1.9 });
    this.kid = person({ skin: '#c98d5e', hair: '#1f120b', size: 0.9, seed: 3.1 });
    this.kid2 = person({ girl: true, skin: '#e0ab80', hair: '#2a1710', size: 0.95, seed: 4.4, shoe: '#2b2b33' });
    this.mum = person({ girl: true, adult: true, skin: '#d49a6c', hair: '#22130c', size: 1.08, seed: 5.2, shoe: '#7a3b1e' });
    this.dad = person({ adult: true, skin: '#c68a5a', hair: '#1f120b', size: 1.08, seed: 6.6, shoe: '#2b2b33' });
    this.cast = [this.didi, this.bhai, this.kid, this.kid2, this.mum, this.dad];
    for (const who of this.cast) root.add(who.group);

    // The eight places.
    this.sets = { hospital: hospitalSet(), police: policeSet(), post: postSet(), bank: bankSet(), school: schoolSet(), temple: templeSet(), park: parkSet(), station: stationSet() };
    for (const s of Object.values(this.sets)) {
      s.g.visible = false; root.add(s.g);
      if (s.yard) { s.yard.visible = false; root.add(s.yard); }
    }
    this.glows = TOWN.map(() => { const s = glow('#fff3a0'); root.add(s); return s; });
    // The terrace the back row of the small town stands on at the end.
    this.terrace = solid([
      box(5.9, TERRACE - 0.04, 0.75, 0, (TERRACE - 0.04) / 2, -0.875, '#8fd07c', { shade: [0.9, 1.03] }), box(5.96, 0.04, 0.79, 0, TERRACE - 0.02, -0.875, '#b9e6a4'),
    ], false);
    this.terrace.visible = false;
    root.add(this.terrace);

    // The rails that take the road's place at the station.
    this.rails = solid([
      box(LONG, 0.012, 0.56, 0, ROAD_Y + 0.006, ROAD, '#c4ad8e'),
      ...[-0.17, 0.17].flatMap((d) => [box(LONG, 0.034, 0.03, 0, ROAD_Y + 0.045, ROAD + d, '#6b7380'), box(LONG, 0.006, 0.02, 0, ROAD_Y + 0.064, ROAD + d, '#c9ced6')]),
    ], false);
    const sleepers = [];
    for (let i = -58; i <= 58; i += 1) sleepers.push(box(0.08, 0.022, 0.5, i * 0.25, ROAD_Y + 0.02, ROAD, '#8a6444'));
    this.sleepers = solid(sleepers, false);
    this.rails.visible = false; this.sleepers.visible = false;
    root.add(this.rails, this.sleepers);

    // Things on wheels.
    this.ambulance = ambulance(); this.car = car(); this.bike = bicycle(); this.train = train();
    root.add(this.ambulance.g, this.car.g, this.bike.g, this.train.g);
    const puffGeometry = mergeParts([ball(0.5, 0, 0, 0, '#ffffff', { lumpy: 0.16, n: 12, m: 9, shade: [0.9, 1.02] }), ball(0.34, 0.36, -0.08, 0.05, '#ffffff', { lumpy: 0.16, n: 10, m: 8, shade: [0.9, 1.02] }), ball(0.3, -0.36, -0.1, 0.05, '#ffffff', { lumpy: 0.16, n: 10, m: 8, shade: [0.9, 1.02] })]);
    this.puffs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(puffGeometry, flatMaterial()); m.userData.castShadow = false; m.visible = false; root.add(m); return m; });

    // Small things.
    this.piggy = piggyBank();
    const coin = coinGeometry();
    this.coins = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(coin, new THREE.MeshStandardMaterial({ color: '#f6bd3a', roughness: 0.45, metalness: 0.2 })); m.userData.castShadow = false; m.visible = false; root.add(m); return m; });
    this.ball = playBall();
    this.letters = [0, 1, 2].map(() => { const l = letter(); root.add(l); return l; });
    this.case = suitcase();
    root.add(this.piggy, this.ball, this.case);
    this.sparks = dots(18, 0.085, (i) => (i % 2 ? '#fff1a8' : '#ffc93c'));
    root.add(this.sparks);
  },

  /** Where a figure's hand is, on the ribbon. */
  hand(who, i, out) {
    who.group.updateMatrixWorld(true);
    who.hands[i].getWorldPosition(out);
    return this.root.worldToLocal(out);
  },
  /** Halfway between a figure's two hands. */
  hands(who, out) {
    this.hand(who, 0, out);
    this.hand(who, 1, Q);
    return out.add(Q).multiplyScalar(0.5);
  },

  /** Stand a place at (x, y, z), `size` big, folded up by `up` (0 flat on its back, 1 standing). */
  stand(name, x, y, z, size, up, yard = true) {
    const s = this.sets[name];
    s.g.visible = up > 0.001;
    s.g.position.set(x, y, z);
    s.g.scale.setScalar(size);
    s.g.rotation.x = -(Math.PI / 2) * (1 - up);
    if (s.yard) {
      s.yard.visible = yard && up > 0.5;
      s.yard.position.set(x, y, z);
      s.yard.scale.setScalar(size * Math.min(1, (up - 0.5) * 2.2));
    }
  },

  tick() {
    if (!showing(this.el)) return;
    const act = this.acts[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const { didi, bhai, kid, kid2, mum, dad } = this;

    /* Everything at rest and put away; the act then brings out what it needs. */
    for (const who of this.cast) { rest(who); who.group.visible = false; }
    wear(didi, 'didi'); wear(bhai, 'bhai');
    for (const s of Object.values(this.sets)) { s.g.visible = false; if (s.yard) s.yard.visible = false; }
    for (const g of this.glows) g.visible = false;
    for (const p of this.puffs) p.visible = false;
    this.terrace.visible = false;
    this.ambulance.g.visible = false; this.car.g.visible = false; this.bike.g.visible = false; this.train.g.visible = false;
    this.piggy.visible = false; this.ball.visible = false; this.case.visible = false; this.sparks.visible = false;
    for (const c of this.coins) c.visible = false;
    for (const l of this.letters) { l.visible = false; l.scale.setScalar(1); l.rotation.set(0, 0, 0); }

    /* The walk: how far the road has slid, and how much they are walking. */
    const STOP = 1.2, SPEED = 1.25, RUN = 1;
    const atPlace = act !== 'hello' && act !== 'bye';
    /* Where the sister and her brother stand in each act. A step begins where the one before it ended, so nothing jumps:
       they drift to their new places while the road slides, and the road slides that much further. Every walk is a whole
       number of metres, and so is everything that repeats along the road, so the road too is where it was. */
    const homes = (a) => (a === 'hello' ? [-0.28, 0.26] : a === 'bye' ? [-0.32, 0.09] : a === 'post' ? [-0.74, -1.28] : [-1.28, -0.74]);
    const index = Math.max(0, stepNumber() - 1);
    const back = (from, to) => ((from[0] < from[1]) === (to[0] < to[1]) ? Math.max(0, from[0] - to[0]) : 0);
    const was = homes(this.acts[index - 1] ?? act), now = homes(act);
    // How much of the walk is still to go: it begins at the pace of the long first walk and eases to a stop.
    const gone = clamp01(t / (act === 'bye' ? 0.8 : STOP)), togo = 1 - 1.5 * gone + 0.5 * gone ** 3;
    const slid = act === 'hello' ? SPEED * (t - this.data.walk) - RUN - back(now, homes(this.acts[index + 1] ?? act))
      : atPlace ? -(RUN + back(was, now)) * togo : 0;
    const walking = act === 'hello' ? 1 : act === 'bye' ? 1 - ramp(t, 0.55, 0.9) : 1 - ramp(t, 0.8, STOP + 0.1);
    const station = act === 'station';
    this.near.visible = !station; this.near.position.x = -mod(slid, 1);
    this.rails.visible = station; this.sleepers.visible = station; this.sleepers.position.x = -mod(slid, 0.25);
    this.hedge.position.x = -mod(slid, 1);
    // Lamp posts and trees slide past on the long first walk; as the first place folds up, they fold down, and the page is plain.
    const posts = act === 'hello' ? 1 : this.acts[index - 1] === 'hello' ? 1 - ramp(t, 0.1, 0.7) : 0;
    this.lamps.forEach((lamp, i) => { lamp.position.x = mod(2.75 + 5.5 * i - slid + 13.75, 27.5) - 13.75; lamp.visible = posts > 0.01; lamp.rotation.x = -(Math.PI / 2) * (1 - posts); });
    this.trees.forEach((tree, i) => { tree.position.x = mod((i ? 5.5 : -5.5) - slid + 13.75, 27.5) - 13.75; tree.visible = posts > 0.01; tree.rotation.x = -(Math.PI / 2) * (1 - posts); });

    /* The moves the acts share. */
    const blink = (who, mouth = 'smile') => look(who, (T + who.seed * 2.1) % 3.6 < 0.13 ? 'shut' : 'open', mouth);
    const bounce = (who, high = 0.05, speed = 4, phase = 0) => { who.body.position.y = high * Math.abs(Math.sin(T * speed + phase + who.seed)); };
    const wave = (who, i, much) => { if (much > 0.01) armPose(who, i, 0.22 + much * (1.95 + 0.28 * Math.sin(T * 7 + who.seed)), 0.3 * much); };
    const cheer = (who, much) => { if (much > 0.01) who.arms.forEach((a, i) => armPose(who, i, 0.22 + much * (1.95 + 0.2 * Math.sin(T * 8 + i * 2 + who.seed)), 0.25 * much)); };
    const standAt = (who, x, z = 0, turn = 0) => { who.group.position.set(x, 0, z); who.group.rotation.y = turn; };
    /** Turn a head towards a place on the ribbon, as far as a neck goes. */
    const headTo = (who, x, z, much = 1) => {
      let d = Math.atan2(x - who.group.position.x, z - who.group.position.z) - who.group.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      who.head.rotation.y = Math.max(-1.1, Math.min(1.1, d)) * much;
    };
    /** Head back towards the child, whichever way the body is turned. */
    const headOut = (who, much = 1) => { who.head.rotation.y = Math.max(-1.1, Math.min(1.1, -who.group.rotation.y)) * much; };
    /** Both hands together in front of the chest, and a bow. */
    const namaste = (who, much, bow = 0) => {
      if (much <= 0.01) return;
      const g = who.group, a = g.rotation.y, s = who.size, lift = who.upper.position.y;
      const fx = Math.sin(a), fz = Math.cos(a);
      for (const i of [0, 1]) {
        const side = (i ? 1 : -1) * (0.118 - 0.1 * much);
        armTo(who, i, g.position.x + (fx * 0.3 * much + fz * side) * s, (0.25 + lift + 0.2 * much) * s, g.position.z + (fz * 0.3 * much - fx * side) * s);
      }
      who.body.rotation.x = 0.2 * bow; who.head.rotation.x = 0.3 * bow;
    };
    /** Both hands out in front, to hold something: returns nothing, the thing is put between them. */
    const hold = (who, high = 0.5, out = 0.24) => {
      const g = who.group, a = g.rotation.y, s = who.size;
      for (const i of [0, 1]) {
        const side = (i ? 1 : -1) * 0.06;
        armTo(who, i, g.position.x + (Math.sin(a) * out + Math.cos(a) * side) * s, (high + who.upper.position.y) * s, g.position.z + (Math.cos(a) * out - Math.sin(a) * side) * s);
      }
    };
    /** A thing thrown from a to b: where it is `k` of the way, `high` up in the middle. */
    const arc = (out, a, b, k, high) => out.copy(a).lerp(b, k).setY(mix(a.y, b.y, k) + high * 4 * k * (1 - k));
    const salute = (who, much) => { if (much > 0.5) { who.arms[0].visible = false; who.extras.salute.visible = true; } else if (much > 0.01) armPose(who, 0, 0.22 + much * 2.4, 0.2 * much); };
    /** Small lights that rise and fade round a place. */
    const rise = (n, x, y, z, wide, high, much, speed = 0.32) => {
      const points = this.sparks;
      points.visible = much > 0.01;
      points.material.opacity = much;
      const p = points.geometry.getAttribute('position');
      for (let i = 0; i < points.userData.count; i += 1) {
        if (i >= n) { p.setXYZ(i, 0, -50, 0); continue; }
        const k = (T * speed * (0.7 + 0.6 * rnd(i, 5)) + rnd(i, 6)) % 1;
        p.setXYZ(i, x + (rnd(i, 7) - 0.5) * wide + 0.05 * Math.sin(T * 2 + i), y + k * high, z + (rnd(i, 8) - 0.5) * 0.2);
      }
      p.needsUpdate = true;
    };

    /* The two children: walking hand in hand until the walk stops, then standing to watch. */
    const crossing = (was[0] < was[1]) !== (now[0] < now[1]);
    const depth = (xs, i) => (xs === now && act === 'bye' ? 0.12 : xs[i] < xs[1 - i] ? 0.05 : -0.02);
    [didi, bhai].forEach((who, i) => {
      // Trading places, she passes in front of him.
      const round = crossing ? (i ? -0.08 : 0.22) * Math.sin(Math.PI * togo) : 0;
      const x = mix(now[i], was[i], togo);
      standAt(who, x, mix(depth(now, i), depth(was, i), togo) + round, 0.72 * walking + 0.26 * (1 - walking) * (atPlace ? 1 : 0));
      // At the end they step back among the small fronts, and are small with them.
      if (act === 'bye') who.group.scale.setScalar(who.size * mix(SMALL, 1, togo));
      stride(who, (slid + x) * 7.5 + i * 0.5, walking);
      headOut(who, 0.75);
      blink(who);
    });
    if (walking > 0.5 && !(crossing && togo > 0)) {
      const [first, second] = now[0] < now[1] ? [didi, bhai] : [bhai, didi];
      const hx = (didi.group.position.x + bhai.group.position.x) / 2, hy = 0.34 + 0.02 * Math.sin(slid * 7.5);
      armTo(first, 1, hx, hy, 0.02); armTo(second, 0, hx, hy, 0.02);
    }
    /** The place folds up behind the footpath as the walk stops. */
    const u = clamp01((t - 0.3) / 0.8), e = 1 - (1 - u) * (1 - u) * (1 - u);
    const up = u <= 0 ? 0 : Math.min(1.06, e + 0.07 * Math.sin(u * Math.PI * 2.5) * (1 - u));
    const here = t > STOP + 0.15;
    /** While they only watch: turn to what is happening, and say so with their faces. */
    const watch = (x, z, mouth = 'smile') => { for (const who of [didi, bhai]) { if (here) headTo(who, x, z, 0.8); blink(who, mouth); } };

    switch (act) {

      case 'hello':
      default: {
        const hi = during(t, 0.4, 3.6, 0.4);
        wave(didi, 0, hi); wave(bhai, 1, hi);
        blink(didi, hi > 0.3 ? 'laugh' : 'smile'); blink(bhai, hi > 0.3 ? 'laugh' : 'smile');
        didi.head.rotation.z = 0.05 * Math.sin(T * 2.2); bhai.head.rotation.z = -0.05 * Math.sin(T * 2.2 + 1);
        break;
      }

      case 'hospital': {
        const S = this.sets.hospital, DX = BX + S.door.x;
        this.stand('hospital', BX - slid, 0, BZ, 1, up);
        swing(S.leaf, ramp(t, 1.3, 1.8));
        // The boy she has made well comes out first: his arm is still in its bandage, and he is smiling.
        if (t > 1.4) {
          wear(kid, 'patient');
          const moving = go(kid, t, [[1.5, DX, BZ - 0.17], [2.1, DX + 0.02, BZ + 0.5], [2.9, -0.33, 0.05]], -0.12);
          armPose(kid, 0, 0.42, 0.8);
          wave(kid, 1, during(t, 2.9, 5.4) + during(t, 11, 13.6));
          kid.body.position.y += 0.07 * (hop(t, 11.2) + hop(t, 11.8) + hop(t, 12.4));
          if (!moving) headTo(kid, t > 4.6 && t < 8.4 ? 1.6 : -1, 0.6, 0.5);
          blink(kid, 'laugh');
        }
        // Then the doctor, who stands by her door and waves him off; later she steps to the kerb to meet the ambulance.
        // She is never behind it, and nobody walks in front of her.
        if (t > 2.3) {
          wear(mum, 'doctor');
          go(mum, t, [[2.4, DX, BZ - 0.17], [3.2, DX - 0.27, BZ + 0.4], [8.4, DX - 0.27, BZ + 0.4], [9.3, DX + 0.02, 0.14]], track(t, [[8.4, 0], [9.3, 0.4]]));
          wave(mum, 1, during(t, 3.3, 4.8) + during(t, 9.6, 11.6));
          if (t > 3.2 && t < 8.4) headTo(mum, -0.33, 0.3, during(t, 3.3, 4.8, 0.4) * 0.7);
          if (t > 5.0 && t < 8.4) headTo(mum, 2.2, ROAD, 0.5);
          blink(mum, t > 9.4 ? 'laugh' : 'smile');
        }
        // The ambulance rolls up along the road and stops beside the door, its lamp flashing softly.
        if (t > 3.9) {
          const A = this.ambulance, k = clamp01((t - 3.9) / 3.3);
          A.g.visible = true;
          A.g.position.set(1.34 + 3.66 * (1 - k) * (1 - k), ROAD_Y + 0.012 * hop(t, 7.2, 0.5), ROAD);
          const beat = Math.sin(T * 5.5);
          A.lamps[0].material.color.set(beat > 0 ? '#ff3b30' : '#8a2a26'); A.lamps[1].material.color.set(beat > 0 ? '#1f3f8a' : '#2f7bff');
          A.light.material.color.set(beat > 0 ? '#ff6b5a' : '#6ba0ff');
          shine(A.light, (beat > 0 ? -0.07 : 0.03), 0.66, 0.03, 0.34 + 0.06 * Math.abs(beat), 0.5 * Math.abs(beat));
        }
        const see = t > 4.5 && t < 8.6;
        watch(see ? 2.2 : DX, see ? ROAD : BZ, see ? 'oh' : 'smile');
        if (here) {
          wave(didi, 0, during(t, 4.2, 6.2));
          cheer(didi, during(t, 8.4, 9.8)); cheer(bhai, during(t, 8.6, 10));
          if (t > 8.6) { headOut(didi, 0.9); headOut(bhai, 0.9); blink(didi, 'laugh'); blink(bhai, 'laugh'); }
          wave(didi, 0, during(mod(t, 6), 0.4, 2.2) * (t > 12 ? 1 : 0));
        }
        break;
      }

      case 'police': {
        const S = this.sets.police, DX = BX + S.door.x;
        this.stand('police', BX - slid, 0, BZ, 1, up);
        swing(S.leaf, ramp(t, 1.0, 1.5));
        const B = this.ball, r = 0.09;
        // The officer: out of his door, a salute; then to the kerb with his hand up, onto the road for the ball, and back.
        if (t > 1.0) {
          wear(dad, 'officer');
          const still = track(t, [[5.2, 0], [5.9, 0.5], [7.9, 0.5], [8.7, 0.3], [9.4, 0.3], [10.2, -0.6], [11.0, -0.6], [11.4, 0.5], [12.7, 0.5], [13.3, 0]]);
          go(dad, t, [[1.25, DX, BZ - 0.17], [2.2, 0.42, -0.26], [5.2, 0.42, -0.26], [5.9, 0.46, 0.14], [7.9, 0.46, 0.14], [8.7, -0.02, 0.5], [9.4, -0.02, 0.5], [10.2, -0.36, 0.14], [12.7, -0.36, 0.14], [13.3, -0.24, 0.04]], still);
          salute(dad, during(t, 2.5, 4.4, 0.35) + during(t, 13.5, 16.2, 0.35));
          if (t > 5.7 && t < 7.9) { armTo(dad, 1, dad.group.position.x + 0.55, 1.18, dad.group.position.z + 0.24); headTo(dad, 3, ROAD, 0.3); }
          dad.body.rotation.x = 0.55 * during(t, 8.7, 9.3, 0.25);
          if (t > 8.7 && t < 9.3) armTo(dad, 0, -0.1, 0.12, 0.6);
          if (t > 11.4 && t < 12.7) { armPose(dad, 1, 1.35 + 0.5 * Math.sin(T * 6), 0.3); headTo(dad, 3, ROAD, 0.3); }
          blink(dad, t > 9.4 ? 'laugh' : 'smile');
        }
        // The ball: in his hands, bounced once, then away over the kerb and onto the road.
        const front = P.set(bhai.group.position.x + 0.14, 0.52, bhai.group.position.z + 0.2);
        if (t > 1.3 && t < 4.4) { hold(bhai, 0.42, 0.22); B.visible = true; this.hands(bhai, B.position); B.position.y += 0.03; B.scale.setScalar(pop(t, 1.3)); }
        else if (t >= 4.4 && t < 5.0) { const k = (t - 4.4) / 0.6; hold(bhai, 0.42, 0.22); B.visible = true; B.position.set(front.x - 0.05, r + (0.5 - r) * Math.abs(Math.cos(Math.PI * k)), front.z + 0.04); }
        else if (t >= 5.0 && t < 6.4) {
          B.visible = true;
          const k1 = clamp01((t - 5.0) / 0.4), k2 = clamp01((t - 5.4) / 0.45), k3 = clamp01((t - 5.85) / 0.55);
          if (t < 5.4) B.position.set(mix(front.x - 0.05, -0.5, k1), mix(0.55, r, k1 * k1), mix(front.z + 0.04, 0.4, k1));
          else if (t < 5.85) B.position.set(mix(-0.5, -0.28, k2), r + ROAD_Y * k2 + 0.24 * 4 * k2 * (1 - k2), mix(0.4, 0.56, k2));
          else B.position.set(mix(-0.28, -0.1, smooth(k3)), r + ROAD_Y, mix(0.56, 0.62, smooth(k3)));
          B.rotation.z = -(t - 5.0) * 5;
        } else if (t >= 6.4 && t < 9.05) { B.visible = true; B.position.set(-0.1, r + ROAD_Y, 0.62); }
        else if (t >= 9.05 && t < 10.3) { B.visible = true; armPose(dad, 0, 0.5, 0.5); this.hand(dad, 0, B.position); B.position.y -= 0.02; }
        else if (t >= 10.3) {
          B.visible = true;
          hold(bhai, t > 13 ? 0.42 + 0.3 * during(t, 13, 14.6, 0.4) : 0.42, 0.22);
          this.hands(bhai, Q); Q.y += 0.03;
          if (t < 10.9) { armTo(dad, 0, Q.x, Q.y, Q.z); this.hand(dad, 0, P); B.position.copy(P).lerp(Q, smooth((t - 10.3) / 0.6)); } else B.position.copy(Q);
        }
        if (t < 5.0 || t >= 9.05) B.rotation.z = 0;
        // The car comes along, sees his hand, and stops; when the road is clear he waves it on.
        if (t > 5.2 && t < 15.6) {
          const C = this.car, k = clamp01((t - 5.2) / 2.3), off = clamp01((t - 11.7) / 2.0);
          C.g.visible = true;
          C.g.position.set(0.9 + 4.2 * (1 - k) * (1 - k) - 10 * off * off, ROAD_Y + 0.01 * hop(t, 7.5, 0.5), ROAD);
        }
        // The children: he reaches for his ball, she holds him back; then thank you, and a salute.
        if (here) {
          const fright = during(t, 5.0, 9.2, 0.3);
          if (fright > 0) {
            bhai.group.position.x += 0.12 * fright; bhai.group.position.z += 0.1 * fright;
            if (t > 5.0 && t < 9.05) armTo(bhai, 1, B.position.x, B.position.y, B.position.z);
            armTo(didi, 1, bhai.group.position.x - 0.08, 0.6, bhai.group.position.z);
            headTo(bhai, B.position.x, B.position.z, 0.9); headTo(didi, B.position.x, B.position.z, 0.8);
            look(bhai, 'open', 'oh'); look(didi, 'open', 'oh');
          } else if (t < 5) { watch(DX + 0.3, BZ + 0.4); if (t > 4.4) headTo(bhai, front.x, 3, 0.4); }
          else {
            headTo(didi, dad.group.position.x, dad.group.position.z, t < 13.2 ? 0.8 : 0); headTo(bhai, dad.group.position.x, dad.group.position.z, t < 12 ? 0.8 : 0);
            blink(didi, 'laugh'); blink(bhai, 'laugh');
            cheer(didi, during(t, 10.9, 12.4));
            salute(didi, during(t, 13.8, 16.2, 0.35));
            if (t > 13.2) { headOut(didi, 0.9); headOut(bhai, 0.9); }
          }
        }
        break;
      }

      case 'post': {
        const S = this.sets.post, DX = BX + S.door.x;
        this.stand('post', BX - slid, 0, BZ, 1, up);
        swing(S.leaf, ramp(t, 4.7, 5.2));
        const BOX = P.set(BX + S.pillar.position.x, 0, BZ + S.pillar.position.z).clone();
        S.pillar.scale.set(1, 1 - 0.07 * hop(t, 3.95, 0.4), 1);
        S.hatch.rotation.y = 1.5 * (ramp(t, 7.1, 7.5) - ramp(t, 9.0, 9.4));
        // She shows her letter, walks to the letter box and posts it.
        const L = this.letters[0];
        if (here) {
          go(didi, t, [[2.0, -0.74, -0.02], [2.8, -0.46, -0.1], [4.5, -0.46, -0.1], [5.2, -0.74, -0.02]], track(t, [[2.0, 0.26], [2.8, 0.85], [4.5, 0.85], [5.2, 0.2]]));
          const slot = Q.set(BOX.x - 0.12, 0.78, BOX.z + 0.12).clone();
          if (t < 4.0) {
            if (t < 2.9) armPose(didi, 0, 1.75 * ramp(t, 1.3, 1.7), 0.35); else armTo(didi, 0, slot.x - 0.02, slot.y + 0.02, slot.z);
            L.visible = t > 1.3;
            this.hand(didi, 0, L.position);
            L.position.y += 0.06;
            const into = ramp(t, 3.3, 3.95);
            L.position.lerp(slot, into); L.scale.set((1 - 0.85 * into) * pop(t, 1.3), pop(t, 1.3), 1);
            L.rotation.y = -0.6 * ramp(t, 2.6, 3.2);
          }
          headTo(didi, t < 4.4 ? BOX.x : dad.group.position.x, t < 4.4 ? BOX.z : dad.group.position.z, t > 2 && t < 10.6 ? 0.7 : 0);
          blink(didi, t > 3.9 ? 'laugh' : 'smile');
          didi.body.position.y += 0.08 * (hop(t, 4.2) + hop(t, 4.75));
          headTo(bhai, t < 4.6 ? BOX.x : dad.group.position.x, 0.2, t < 10.8 ? 0.75 : 0);
        }
        // The postman comes out, opens the box, takes the letters into his bag, and rides away on his bicycle.
        const K = this.bike, KS = 0.96, KZ = 0.22, kx = 1.62, ride = clamp01((t - 11.0) / 3.8), away = kx + 5.2 * ride * ride;
        if (t < 14.7) {
          K.g.visible = up > 0.5; K.g.scale.setScalar(KS * Math.min(1, (up - 0.5) * 2.2)); K.g.position.set(away, 0, KZ);
          K.wheels.forEach((w) => { w.rotation.z = -(away - kx) / K.R; });
        }
        if (t > 4.7 && t < 14.7) {
          wear(dad, 'postman');
          const sx = away + K.seat[0] * KS, onBike = ramp(t, 10.5, 10.95);
          go(dad, t, [[5.1, DX, BZ - 0.17], [5.8, DX - 0.1, -0.34], [6.9, BOX.x + 0.42, BOX.z + 0.06], [9.6, BOX.x + 0.42, BOX.z + 0.06], [10.5, kx - 0.3, 0.16]], track(t, [[6.9, -0.7], [9.6, -0.7], [10.4, 1.1]]));
          if (t > 6.9 && t < 9.5) { dad.body.rotation.x = 0.28 * during(t, 7.0, 9.3, 0.4); armTo(dad, 0, BOX.x + 0.08, 0.36, BOX.z + 0.2); }
          wave(dad, 0, during(t, 9.3, 10.2));
          if (onBike > 0) {
            dad.group.position.set(mix(kx - 0.3, sx, onBike), mix(0, K.seat[1] * KS - 0.44 * dad.size, onBike) + 0.12 * hop(t, 10.5, 0.45), mix(0.16, KZ, onBike));
            dad.group.rotation.y = mix(1.1, 1.25, onBike);
            dad.head.rotation.y = -1.05 * onBike;
            if (onBike >= 1) {
              const turn = (away - kx) * 4 + 0.6;
              dad.legs[0].rotation.x = -0.75 + 0.45 * Math.sin(turn); dad.legs[1].rotation.x = -0.75 - 0.45 * Math.sin(turn);
              dad.body.rotation.x = 0.16;
              armTo(dad, 0, away + 0.22 * KS, 0.72 * KS, KZ - 0.14); armTo(dad, 1, away + 0.22 * KS, 0.72 * KS, KZ + 0.14);
            }
          }
          blink(dad, 'laugh');
          // The letters hop out of the box and into his bag.
          const bag = this.hand(dad, 1, Q).clone();
          this.letters.forEach((l, i) => {
            const k = (t - (7.6 + i * 0.42)) / 0.42;
            if (k <= 0 || k >= 1) return;
            l.visible = true; l.scale.setScalar(0.85);
            arc(l.position, V.set(BOX.x + 0.02, 0.32, BOX.z + 0.2), bag, k, 0.22);
            l.rotation.z = k * 4;
          });
        }
        if (here && t > 11) { wave(didi, 0, during(t, 11.1, 14.4)); wave(bhai, 1, during(t, 11.4, 14.2)); headTo(didi, away, ROAD, t < 14.4 ? 0.8 : 0); headTo(bhai, away, ROAD, t < 14.4 ? 0.8 : 0); blink(bhai, 'laugh'); if (t > 14.4) { headOut(didi, 0.9); headOut(bhai, 0.9); } }
        break;
      }

      case 'bank': {
        const S = this.sets.bank;
        this.stand('bank', BX - slid, 0, BZ, 1, up);
        const CX = BX + S.cx, SX = BX + S.sx;
        // The lady at the counter.
        if (up > 0.9) {
          wear(mum, 'teller');
          standAt(mum, CX, BZ + 0.1, 0);
          mum.group.scale.setScalar(mum.size * Math.min(1, (up - 0.9) * 12));
          headTo(mum, t < 6 ? -0.2 : t < 11.8 ? SX : 0, t < 6 ? 0.2 : t < 11.8 ? BZ + 0.6 : 3, 0.7);
          if (t > 6.1 && t < 8.9) armTo(mum, 1, CX + 0.3, 0.95, BZ + 0.3);
          wave(mum, 1, during(t, 12.2, 14.4));
          blink(mum, t > 11.8 ? 'laugh' : 'smile');
        }
        // He brings his piggy bank to the counter and tips the coins out.
        const tray = (i, out) => out.set(CX - 0.2 + i * 0.1, 0.803, BZ + 0.3);
        const shelf = (i, out) => out.set(SX - 0.02 + (i % 2) * 0.03, 0.276 + i * 0.025, BZ + 0.27);
        if (here) {
          const there = t > 12;
          go(bhai, t, [[1.9, -0.74, -0.02], [3.0, CX - 0.52, BZ + 0.58], [12.0, CX - 0.52, BZ + 0.58], [12.7, CX - 0.62, BZ + 0.7]], track(t, [[1.9, 0.26], [3.0, 0.8], [12.0, 0.8], [12.7, 0.1]]));
          const tip = during(t, 3.3, 6.1, 0.3);
          const G = this.piggy;
          G.visible = t > 1.3; G.scale.setScalar(1.15 * pop(t, 1.3));
          if (!there) {
            hold(bhai, 0.42 + 0.16 * ramp(t, 2.6, 3.2), 0.22);
            this.hands(bhai, G.position); G.position.y += 0.07;
            G.rotation.set(0, bhai.group.rotation.y - 1.2, -1.0 * tip + 0.12 * Math.sin(T * 14) * tip);
          } else {
            // Empty now, and his money is safe: he holds it up high.
            hold(bhai, 0.5, 0.22);
            this.hands(bhai, G.position); G.position.y += 0.08;
            G.rotation.set(0, -1.2, 0);
            bhai.body.position.y += 0.06 * (hop(t, 13.2) + hop(t, 13.75) + hop(t, 14.3));
          }
          headTo(bhai, t < 6.2 ? CX : SX, BZ, t > 1.9 && t < 12 ? 0.7 : 0);
          if (t >= 12) headOut(bhai, 0.9);
          blink(bhai, t > 11.6 ? 'laugh' : 'smile');
          // The coins: out of the piggy bank onto the counter, then one by one into the safe.
          this.coins.forEach((c, i) => {
            const a = (t - (3.5 + i * 0.5)) / 0.45, b = (t - (6.3 + i * 0.5)) / 0.6;
            if (a <= 0) return;
            c.visible = true;
            if (a < 1) { arc(c.position, V.copy(G.position).setY(G.position.y + 0.06), tray(i, Q), a, 0.22); c.rotation.set(a * 9, 0, 0); }
            else if (b <= 0) { tray(i, c.position); c.rotation.set(0, 0, 0); }
            else if (b < 1) { arc(c.position, tray(i, V), shelf(i, Q), b, 0.38); c.rotation.set(b * 12, 0, 0); }
            else { shelf(i, c.position); c.rotation.set(0, 0, 0); }
          });
          headTo(didi, t < 6.2 ? CX : SX, BZ, t < 12 ? 0.8 : 0);
          cheer(didi, during(t, 12.2, 14.2));
          blink(didi, t > 11.6 ? 'laugh' : 'smile');
          if (t > 12) headOut(didi, 0.9);
        }
        // The safe: open while the coins go in, then its heavy door swings shut and the wheel turns to lock it.
        S.safeDoor.rotation.y = 1.3 * (1 - ramp(t, 9.3, 10.4));
        S.wheel.rotation.z = -Math.PI * 3 * ramp(t, 10.5, 11.9);
        if (t > 11.7) rise(10, SX, 0.5, BZ + 0.5, 0.7, 0.6, during(t, 11.7, 13.4, 0.4), 0.7);
        break;
      }

      case 'school': {
        const S = this.sets.school;
        this.stand('school', BX - slid, 0, BZ, 1, up);
        swing(S.leaf, 1);
        S.bell.rotation.z = 0.55 * Math.sin(T * 9) * (during(t, 1.3, 3.1, 0.5) + during(t, 8.6, 10, 0.5));
        const EX = BX + S.easel.position.x, EZ = BZ + S.easel.position.z;
        const shown = [5.3, 6.3, 7.3];
        S.marks.forEach((m, i) => { m.scale.setScalar(Math.max(0.001, pop(t, shown[i], 0.4) * (1 + 0.18 * hop(t, shown[i] + 0.4, 0.5)))); });
        // The teacher by her board.
        if (up > 0.9) {
          wear(mum, 'teacher');
          standAt(mum, EX - 0.52, EZ - 0.04, 0.3);
          mum.group.scale.setScalar(mum.size * Math.min(1, (up - 0.9) * 12));
          wave(mum, 1, during(t, 2.0, 4.2));
          const at = t > 7.1 ? 2 : t > 6.1 ? 1 : 0;
          if (t > 5.0 && t < 8.5) armTo(mum, 1, EX - 0.21 + at * 0.21, 0.86, EZ + 0.06);
          headTo(mum, t < 4.6 ? 3 : EX + 1, t < 4.6 ? 0.1 : 0.3, t < 9.6 ? 0.7 : 0);
          blink(mum, t > 9.6 ? 'laugh' : 'smile');
        }
        // Two children run up with their bags, learn their shapes, and then it is time to play.
        if (t > 1.5) {
          wear(kid2, 'schoolgirl'); wear(kid, 'schoolboy');
          const play = t > 10.6;
          go(kid2, t, [[1.6, 3.4, 0.05], [4.0, EX + 0.72, 0.0], [9.9, EX + 0.72, 0.0], [10.6, BX + 0.2, 0.1]], play ? 0.2 : -0.42);
          go(kid, t, [[2.0, 3.7, 0.12], [4.4, EX + 1.2, 0.08], [9.9, EX + 1.2, 0.08], [10.6, EX + 0.5, 0.14]], play ? -0.85 : -0.42);
          const hand = (who, from, to) => { if (t > from && t < to) armPose(who, 0, 2.7, 0.1); };
          hand(kid2, 5.5, 6.2); hand(kid, 6.5, 7.2); hand(kid2, 7.5, 8.4); hand(kid, 7.6, 8.4);
          if (t > 4.4 && t < 9.9) { kid.head.rotation.y = -0.2; kid2.head.rotation.y = -0.2; kid.body.position.y += 0.05 * hop(t, 7.6); kid2.body.position.y += 0.05 * hop(t, 7.7); }
          blink(kid, 'laugh'); blink(kid2, 'laugh');
          if (play) {
            kid.extras.bag.visible = false; kid2.extras.bag.visible = false;
            // Hopscotch: along the five squares and back.
            const q = mod(t - 10.6, 5.6), fwd = q < 2.8, n = Math.min(4, Math.floor((fwd ? q : q - 2.8) / 0.5)), k = clamp01(((fwd ? q : q - 2.8) - n * 0.5) / 0.5);
            const sq = (j) => BX + 0.2 + (fwd ? j : 4 - j) * 0.2;
            kid2.group.position.set(mix(sq(n), sq(Math.min(4, n + 1)), n < 4 ? smooth(k) : 0), 0.13 * (n < 4 ? 4 * k * (1 - k) : 0), BZ + 0.8);
            kid2.group.rotation.y = fwd ? 0.2 : -0.85;
            kid2.legs[n % 2].rotation.x = -0.9;
            cheer(kid2, 0.5);
            // A ball, thrown to and fro.
            const B = this.ball, p = mod(t - 11.0, 2.8) / 2.8;
            B.visible = true; B.scale.setScalar(pop(t, 10.7));
            standAt(bhai, -0.74, -0.02, 1.0);
            hold(kid, 0.5, 0.2); hold(bhai, 0.5, 0.2);
            const a = this.hands(kid, V).clone(), b = this.hands(bhai, Q).clone();
            a.y += 0.05; b.y += 0.05;
            if (t < 11.0) B.position.copy(a);
            else if (p < 0.4) { arc(B.position, a, b, p / 0.4, 0.2); cheer(kid, 0.55); }
            else if (p < 0.5) B.position.copy(b);
            else if (p < 0.9) { arc(B.position, b, a, (p - 0.5) / 0.4, 0.2); cheer(bhai, 0.55); }
            else B.position.copy(a);
            B.rotation.z = T * 3;
            headTo(bhai, B.position.x, 0.4, 0.5); headTo(kid, B.position.x, 0.4, 0.5);
            blink(bhai, 'laugh');
          }
        }
        if (here) {
          if (t < 10.6) { headTo(didi, t < 4.4 ? 3 : EX, t < 4.4 ? 0 : EZ, 0.8); headTo(bhai, t < 4.4 ? 3 : EX, t < 4.4 ? 0 : EZ, 0.8); }
          wave(didi, 0, during(t, 2.2, 4.2));
          if (t > 7.5 && t < 8.4) armPose(didi, 0, 2.7, 0.1);
          cheer(didi, during(mod(t, 5.6), 0.2, 1.6) * (t > 11 ? 1 : 0));
          if (t > 10.6) { headTo(didi, 0.9, 0.3, 0.6); blink(didi, 'laugh'); didi.body.position.y += 0.05 * Math.abs(Math.sin(T * 3.4)); }
        }
        break;
      }

      case 'temple': {
        const S = this.sets.temple;
        this.stand('temple', BX - slid, 0, BZ, 1, up);
        S.flag.rotation.y = 0.5 * Math.sin(T * 5) + 0.2 * Math.sin(T * 8.3);
        S.flames.forEach((f, i) => { f.scale.set(1 + 0.1 * Math.sin(T * 13 + i), 1 + 0.16 * Math.sin(T * 11 + i * 2), 1); });
        shine(S.halo, 0, 0.42, -0.18, 0.62 + 0.04 * Math.sin(T * 7), 0.55 * up);
        const BELL = P.set(BX + S.bell.position.x, S.bell.position.y - 0.38, BZ + S.bell.position.z).clone();
        const ring = during(t, 4.0, 6.7, 0.5);
        S.bell.rotation.z = 0.5 * Math.sin((t - 4.0) * 10) * ring;
        if (ring > 0) rise(9, BELL.x, BELL.y - 0.05, BELL.z + 0.1, 0.5, 0.5, ring, 0.8);
        else if (t > 8) rise(7, BX, 0.3, BZ + 0.25, 1.3, 1.0, 0.7 * ramp(t, 8, 9.5), 0.14);
        const fold = (who, from) => namaste(who, ramp(t, from, from + 0.6), during(t, from + 0.8, from + 2.8, 0.5));
        const calm = (who, from) => { if (t > from + 0.6) look(who, 'happy', 'smile'); else blink(who); };
        // A mother and her little boy come to pray: she rings the bell, he jumps to reach it too.
        if (t > 1.4) {
          wear(mum, 'mother'); wear(kid, 'kurta');
          go(mum, t, [[1.5, 3.3, 0.1], [3.1, BELL.x + 0.1, 0.1], [3.7, BELL.x - 0.4, BELL.z + 0.14]], 0.8);
          go(kid, t, [[1.8, 3.6, 0.2], [3.5, BELL.x + 0.7, 0.18], [4.0, BELL.x + 0.34, BELL.z + 0.42]], track(t, [[6.6, -0.5], [7.2, 0.55]]));
          if (t > 3.8 && t < 6.8) armTo(mum, 0, BELL.x, BELL.y, BELL.z);
          if (t > 4.2 && t < 6.6) { kid.body.position.y += 0.2 * Math.abs(Math.sin((t - 4.2) * 4.6)); armTo(kid, 0, BELL.x, BELL.y, BELL.z); look(kid, 'open', 'laugh'); } else calm(kid, 7.2);
          if (t > 3.7) { headTo(mum, t < 6.8 ? BELL.x : BX, t < 6.8 ? BELL.z + 0.6 : BZ + 0.6, 0.4); mum.head.rotation.x = -0.25 * during(t, 3.9, 6.7, 0.4); }
          fold(mum, 7.0); fold(kid, 7.2);
          calm(mum, 7.0);
        }
        // The two of them fold their hands and bow too.
        if (here) {
          for (const who of [didi, bhai]) { who.group.rotation.y = mix(0.26, 0.75, ramp(t, 7.6, 8.6)); headTo(who, t < 7 ? BELL.x : BX, t < 7 ? BELL.z : BZ, t < 8.2 ? 0.8 : 0); }
          if (t > 4.2 && t < 6.8) { look(didi, 'open', 'laugh'); look(bhai, 'open', 'laugh'); }
          fold(didi, 8.4); fold(bhai, 8.6);
          calm(didi, 8.4); calm(bhai, 8.6);
        }
        break;
      }

      case 'park': {
        const S = this.sets.park;
        this.stand('park', BX - slid, 0, BZ, 1, up);
        // She runs to the swing and swings.
        const SW = P.set(BX + S.swing.position.x, 1.78, BZ + S.swing.position.z).clone();
        const a = 0.62 * ramp(t, 2.5, 6) * Math.sin((t - 2.5) * 2.42);
        S.seat.rotation.z = a;
        if (here) {
          if (t < 2.5) {
            go(didi, t, [[1.4, -1.28, 0.05], [2.15, SW.x - 0.34, SW.z + 0.02]], track(t, [[1.4, 0.26], [2.15, 1.0]]));
            const on = ramp(t, 2.15, 2.5);
            didi.group.position.x += 0.34 * on; didi.group.position.y = 0.26 * on + 0.1 * hop(t, 2.15, 0.35);
            didi.legs.forEach((l) => { l.rotation.x = -1.2 * on; });
          } else {
            const L = 1.245 + 0.25 * didi.size;
            didi.group.position.set(SW.x + Math.sin(a) * L, SW.y - Math.cos(a) * L, SW.z);
            didi.group.rotation.set(0, 1.0, a);
            didi.legs.forEach((l) => { l.rotation.x = -1.25 - 0.5 * Math.sin((t - 2.5) * 2.42) * ramp(t, 2.5, 6); });
            for (const i of [0, 1]) armPose(didi, i, 0.75, 0.5);
            didi.head.rotation.y = -0.55;
            look(didi, (T + 1) % 3.6 < 0.13 ? 'shut' : 'happy', 'laugh');
          }
          // He runs to the slide, climbs the ladder, and comes down the chute; then round and up again.
          const SL = BX + S.slide.position.x, SZ = BZ + S.slide.position.z;
          if (t < 2.5) go(bhai, t, [[1.4, -0.74, -0.02], [1.9, 0.3, 0.22], [2.5, SL + 0.74, 0.2]], track(t, [[1.4, 0.26], [2.5, -1.2]]));
          else {
            const q = mod(t - 2.5, 6.2);
            if (q < 1.1) {
              const k = q / 1.1;
              bhai.group.position.set(SL + mix(0.76, 0.56, k), 0.92 * k, mix(0.2, SZ, ramp(k, 0, 0.25)));
              bhai.group.rotation.y = -1.25;
              const c = Math.sin(k * 16);
              bhai.legs[0].rotation.x = -0.5 - 0.4 * c; bhai.legs[1].rotation.x = -0.5 + 0.4 * c;
              armPose(bhai, 0, 0.6, 0.7 + 0.25 * c); armPose(bhai, 1, 0.6, 0.7 - 0.25 * c);
              blink(bhai);
            } else if (q < 2.7) {
              const sit = ramp(q, 1.1, 1.5), k = clamp01((q - 1.6) / 1.0), down = k * k * (3 - 2 * k) * 0.5 + k * 0.5;
              bhai.group.position.set(SL + mix(mix(0.56, 0.3, sit), -0.62, down), mix(0.92 - 0.2 * sit, 0.1 - 0.16, down) + 0.04, SZ);
              bhai.group.rotation.set(0, -1.15, 0.28 * Math.sin(Math.PI * clamp01(k)) * (k < 1 ? 1 : 0));
              bhai.legs.forEach((l) => { l.rotation.x = -1.3 * sit; });
              cheer(bhai, ramp(q, 1.5, 1.9));
              look(bhai, 'happy', 'laugh');
            } else if (q < 4.0) {
              const k = ramp(q, 2.7, 3.1);
              bhai.group.position.set(SL - 0.62 - 0.24 * k, mix(-0.06, 0, k) + 0.1 * hop(q, 2.7, 0.4), mix(SZ, 0.14, k));
              bhai.group.rotation.y = mix(-1.15, 0, k);
              bhai.legs.forEach((l) => { l.rotation.x = -1.3 * (1 - k); });
              cheer(bhai, during(q, 3.0, 4.0, 0.25));
              bhai.body.position.y += 0.06 * (hop(q, 3.2, 0.35) + hop(q, 3.6, 0.35));
              look(bhai, 'happy', 'laugh');
            } else {
              go(bhai, q, [[4.0, SL - 0.86, 0.14], [5.2, SL + 0.3, 0.24], [6.2, SL + 0.76, 0.2]], track(q, [[4.0, 0], [6.2, -1.25]]));
              blink(bhai, 'laugh');
            }
          }
        }
        break;
      }

      case 'station': {
        const S = this.sets.station;
        this.stand('station', BX - slid, 0, BZ, 1, up);
        S.hands[0].rotation.z = -t * 0.5 - 0.4; S.hands[1].rotation.z = 1.05 - t * 0.04;
        // The train rolls in from the left along the rails and stops at the platform.
        const R = this.train, k = clamp01((t - 3.6) / 4.2), in0 = -0.07 - 8 * (1 - k) * (1 - k), stopped = t > 7.8;
        if (t > 3.6) {
          R.g.visible = true;
          R.g.position.set(in0, ROAD_Y + 0.064, ROAD);
          // Its steam.
          this.puffs.forEach((p, i) => {
            const life = mod(T * 0.55 + i * 0.25, 1);
            p.visible = true;
            p.position.set(in0 + R.chimney[0] + mix(-0.6, 0.22, ramp(t, 6.8, 8.2)) * life, ROAD_Y + R.chimney[1] + 0.12 + 0.62 * life, ROAD - 0.05);
            p.scale.setScalar(Math.max(0.001, (0.08 + 0.22 * life) * Math.min(1, life * 6) * Math.min(1, (1 - life) * 3)));
          });
        }
        // Where each of them stands in the coaches, and how deep: only their heads and shoulders show over the side.
        const seats = [[bhai, -1.1 + 0.24, 8.3], [didi, -1.1 - 0.24, 8.75], [kid, -0.24, 9.25], [mum, 0.24, 9.75]];
        // A mother and her boy wait on the platform with a suitcase.
        if (up > 0.9) {
          wear(mum, 'traveller'); wear(kid, 'little');
          const grow = Math.min(1, (up - 0.9) * 12);
          standAt(mum, -0.08, -0.06, 0); standAt(kid, -0.44, 0.03, 0);
          mum.group.scale.setScalar(mum.size * grow); kid.group.scale.setScalar(kid.size * grow);
          this.case.visible = t < 9.75; this.case.scale.setScalar(grow); this.case.position.set(0.24, 0, -0.02);
          if (t < 8) {
            mum.head.rotation.y = 0.5 * during(t, 1.6, 3.0, 0.4); mum.head.rotation.x = -0.3 * during(t, 1.6, 3.0, 0.4);
            if (t > 3.4) { headTo(mum, -4, ROAD, 0.8); headTo(kid, -4, ROAD, 0.9); armTo(kid, 0, -3, 0.8, ROAD); kid.body.position.y += 0.07 * Math.abs(Math.sin(T * 6)) * during(t, 3.6, 6.5); look(kid, 'open', 'laugh'); }
            else { blink(mum); blink(kid); }
          }
        }
        if (here && t < 8) {
          const coming = t > 3.4;
          for (const who of [didi, bhai]) { headTo(who, coming ? -4 : BX, coming ? ROAD : BZ, 0.8); blink(who, coming && t > 4.4 ? 'laugh' : 'smile'); }
          if (t > 4.0 && t < 7.2) armTo(bhai, 0, -3, 0.8, ROAD);
          cheer(didi, during(t, 4.6, 7.0) * 0.8);
        }
        // Everyone climbs in, one after another, and waves.
        if (stopped) {
          for (const [who, sx, at] of seats) {
            const j = clamp01((t - at) / 0.7), e2 = smooth(j);
            if (j <= 0) { blink(who, 'laugh'); headTo(who, in0 + sx, ROAD, 0.5); continue; }
            const from = who.group.position;
            who.group.position.set(mix(from.x, in0 + sx, e2), mix(0, 0.565 - (0.558 + who.upper.position.y) * who.size, e2) + 0.52 * 4 * j * (1 - j), mix(from.z, ROAD - 0.02, e2));
            who.group.rotation.y = 0;
            if (j < 1) { cheer(who, 0.8); who.legs.forEach((l) => { l.rotation.x = -0.6 * Math.sin(Math.PI * j); }); look(who, 'happy', 'laugh'); }
            else {
              const w = during(mod(t + who.seed, 4.4), 0.2, 3.2, 0.4);
              wave(who, who === didi || who === mum ? 0 : 1, 0.35 + 0.65 * w);
              who.body.position.y = 0.03 * Math.abs(Math.sin(T * 3 + who.seed));
              who.head.rotation.z = 0.06 * Math.sin(T * 2 + who.seed);
              look(who, (T + who.seed * 2.1) % 3.6 < 0.13 ? 'shut' : 'happy', 'laugh');
            }
          }
        }
        break;
      }

      case 'bye': {
        // The little town: eight small fronts in two rows, each one lighting and hopping as its name is said.
        const lang = spoken();
        const when = this.named[lang] ?? this.named.en ?? TOWN.map((_, i) => 0.45 + i * 0.7);
        const after = (this.after[lang] ?? this.after.en ?? [6.8])[0];
        this.terrace.visible = true;
        const grown = pop(t, 0.05, 0.5);
        this.terrace.scale.set(1, Math.max(0.001, Math.min(1, grown)), 1);
        let now = -1;
        TOWN.forEach((name, i) => {
          const [x, row] = TOWN_AT[i];
          const said = t - when[i];
          if (said > 0) now = i;
          const jump = hop(said, 0, 0.5) + 0.35 * hop(said, 0.5, 0.35);
          const size = row.size * (1 + 0.07 * hop(said, 0, 0.5)) * Math.min(1, grown);
          this.stand(name, x, row.y * Math.min(1, grown) + row.hop * jump, row.z, size, 1, Boolean(this.sets[name].mini));
          shine(this.glows[i], x, row.y + row.size * 1.15 + row.hop * jump, row.z - 0.06, row.size * 3.3 * (0.8 + 0.4 * hop(said, 0, 0.7)), said > 0 ? 0.5 + 0.5 * hop(said, 0, 0.9) : 0);
        });
        const S = this.sets;
        swing(S.hospital.leaf, 0); swing(S.police.leaf, 0); swing(S.post.leaf, 0); swing(S.school.leaf, 0);
        S.post.hatch.rotation.y = 0; S.post.pillar.scale.setScalar(1);
        S.bank.safeDoor.rotation.y = 0; S.bank.wheel.rotation.z = 0; S.school.bell.rotation.z = 0; S.temple.bell.rotation.z = 0;
        S.school.marks.forEach((m) => { m.scale.setScalar(1); });
        S.park.seat.rotation.z = 0;
        S.temple.halo.visible = false;
        S.temple.flag.rotation.y = 0.4 * Math.sin(T * 5);
        // The two of them in the middle: they look at each place as it is named, then cheer.
        const done = t > after;
        [didi, bhai].forEach((who, i) => {
          if (now >= 0 && !done) { const [x, row] = TOWN_AT[now]; headTo(who, x, row === BACK ? row.z + 1.4 : 0.9, 0.85); who.head.rotation.x = row === BACK ? -0.3 : 0; }
          if (now >= 0 && !done && t > 0.9 && (TOWN_AT[now][0] < 0) === (i === 0)) armPose(who, i ? 1 : 0, TOWN_AT[now][1] === BACK ? 2.3 : 1.5, 0.5);
          if (done) { cheer(who, during(t, after, after + 2.6, 0.35)); wave(who, i ? 1 : 0, t > after + 2.6 ? 0.9 : 0); bounce(who, 0.06, 4, i * 1.4); look(who, 'happy', 'laugh'); }
          else blink(who, now >= 0 ? 'laugh' : 'smile');
        });
        break;
      }
    }
  },

  remove() { this.el.removeObject3D('mesh'); },
});
