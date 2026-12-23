/**
 * What the "My toys" play is made of, before there is any toy: the small
 * drawing helpers, and the one toy child who plays with every toy.
 *
 * The child is the soft-toy boy of the action-words play (kriyanatak.js),
 * copied here so that neither lesson can change the other: a big round head
 * with a kind face, arms and legs that bend at elbow and knee. New here:
 * `reach` puts a hand on any place in the play, `kneel` puts him on his knees.
 *
 * Registers nothing; khilauna.js and khilauna-toys.js import it.
 */

import { mergeParts, place } from './terrain.js';

const clamp = (k, a = 0, b = 1) => Math.min(b, Math.max(a, k));
const smooth = (k) => { const c = clamp(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };

const PI = Math.PI, TAU = PI * 2;
const DOWN = new THREE.Vector3(0, -1, 0);
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const A = vec(), B = vec(), C = vec(), D = vec(), Q = new THREE.Quaternion(), R = new THREE.Quaternion();

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

const ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
const capsule = (r, long, a = 12) => new THREE.CapsuleGeometry(r, long, 5, a);

/** What everything lit is made of. This play's own. */
let stuff = null;
const cloth = () => (stuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide, toneMapped: false }));

/** One lit mesh of plain colours. */
function solid(parts, { cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), cloth());
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = take;
  return mesh;
}
/** One mesh of one colour that the light does not change. */
function plain(geometry, color, more = {}) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, side: THREE.DoubleSide, ...more }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };

let dotMap = null;
/** A soft round dot. */
function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  dotMap = new THREE.CanvasTexture(canvas);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}
function puff(color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}
function starShape(r, inner = 0.46) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = PI / 2 + (i / 10) * TAU, d = i % 2 ? r * inner : r;
    if (i) s.lineTo(Math.cos(a) * d, Math.sin(a) * d); else s.moveTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  return new THREE.ShapeGeometry(s);
}

/* ----------------------------------------------------------- the child -- */

const INK = '#3a2414';

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const no = { cast: false };
  const arcs = (turn, lift) => solid([-1, 1].map((s) => ({
    geometry: new THREE.TorusGeometry(r * 0.13, r * 0.034, 6, 14, PI),
    matrix: place(s * wide, y + lift, z + r * 0.035, { rz: turn }), color: INK,
  })), no);
  f.open = group();
  f.open.add(solid([-1, 1].map((s) => ({ geometry: ball(r * 0.2), matrix: place(s * wide, y, z - r * 0.09, { sz: 0.55 }), color: '#ffffff' })), no));
  f.middles = solid([-1, 1].flatMap((s) => [
    { geometry: ball(r * 0.13, 14, 10), matrix: place(s * wide * 0.96, y - r * 0.015, z + r * 0.015, { sz: 0.55 }), color: '#22140e' },
    { geometry: ball(r * 0.045, 8, 6), matrix: place(s * wide * 0.96 + r * 0.045, y + r * 0.045, z + r * 0.075), color: '#ffffff' },
  ]), no);
  f.open.add(f.middles);
  f.reach = r * 0.065;
  f.happy = arcs(0, -r * 0.05);      // laughing eyes: two little hills
  f.asleep = arcs(PI, r * 0.03);     // sleeping eyes: two little bowls
  f.shut = solid([-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(r * 0.26, r * 0.045, r * 0.03), matrix: place(s * wide, y - r * 0.02, z + r * 0.035), color: INK })), no);
  f.smile = solid([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: PI }), color: '#8a2a1c' }], no);
  f.laugh = solid([
    { geometry: new THREE.CircleGeometry(r * 0.26, 22, PI, PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.14, 16, PI, PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], no);
  f.oh = solid([{ geometry: new THREE.CircleGeometry(r * 0.16, 20), matrix: place(0, y - r * 0.4, z + r * 0.02, { sy: 1.1 }), color: '#6a1814' }], no);
  f.cheeks = solid([-1, 1].map((s) => ({ geometry: ball(r * 0.13, 12, 8), matrix: place(s * wide * 1.72, y - r * 0.28, z - r * 0.18, { sz: 0.4 }), color: '#f2907e' })), no);
  f.pieces = [f.open, f.happy, f.asleep, f.shut, f.smile, f.laugh, f.oh, f.cheeks];
  return f;
}

/** How a child is put together (before `size`): the hip's height, a thigh, a shin, from ankle to sole; an upper arm, a forearm. */
const HIP = 0.36, THIGH = 0.165, SHIN = 0.155, SOLE = 0.04, UPPER = 0.135, FORE = 0.15;

const SHOULDER = [0.125, 0.212];

function child({ skin, hair, top, trim, bottom, shoe, size, seed }) {
  const g = group();
  const body = group(g, 0, 0, 0);

  const legs = [-1, 1].map((s) => {
    const thigh = group(body, s * 0.068, HIP, 0);
    thigh.add(solid([
      { geometry: capsule(0.05, THIGH - 0.03), matrix: place(0, -THIGH / 2, 0), color: skin, shade: [0.92, 1.02] },
      { geometry: new THREE.CylinderGeometry(0.078, 0.082, 0.13, 18), matrix: place(0, -0.055, 0), color: bottom, shade: [0.86, 1.05] },
    ]));
    const shin = group(thigh, 0, -THIGH, 0);
    shin.add(solid([
      { geometry: capsule(0.045, SHIN - 0.03), matrix: place(0, -SHIN / 2, 0), color: skin, shade: [0.9, 1.02] },
      { geometry: new THREE.CylinderGeometry(0.049, 0.049, 0.05, 14), matrix: place(0, -SHIN + 0.03, 0), color: '#ffffff', shade: [0.9, 1.02] },
    ]));
    const foot = group(shin, 0, -SHIN, 0);
    foot.add(solid([
      { geometry: ball(0.062), matrix: place(0, -0.004, 0.03, { sy: 0.62, sz: 1.5 }), color: shoe, shade: [0.85, 1.12] },
      { geometry: ball(0.063), matrix: place(0, -0.026, 0.03, { sy: 0.24, sz: 1.52 }), color: '#ffffff' },
    ]));
    return { thigh, shin, foot, h: 0, k: 0 };
  });

  const torso = group(body, 0, HIP, 0);
  torso.add(solid([
    { geometry: new THREE.CylinderGeometry(0.108, 0.13, 0.235, 26), matrix: place(0, 0.095, 0), color: top, shade: [0.86, 1.04] },
    { geometry: ball(0.114, 22, 12), matrix: place(0, 0.205, 0, { sy: 0.44 }), color: top, shade: [0.96, 1.06] },
    { geometry: new THREE.CylinderGeometry(0.1165, 0.1255, 0.06, 26, 1, true), matrix: place(0, 0.115, 0), color: trim },
    { geometry: new THREE.CylinderGeometry(0.122, 0.12, 0.06, 22), matrix: place(0, -0.04, 0), color: bottom, shade: [0.9, 1] },
  ]));

  const head = group(torso, 0, 0.232, 0);
  const RAD = 0.2, up = 0.185;
  const skull = group(head, 0, up, 0);
  skull.add(solid([
    { geometry: ball(RAD, 36, 26), matrix: place(0, 0, 0, { sy: 0.96, sz: 0.95 }), color: skin, shade: [0.88, 1.05] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.042, 12, 8), matrix: place(s * 0.196, -0.015, 0, { sx: 0.6 }), color: skin })),
    { geometry: new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matrix: place(0, -up + 0.01, 0), color: skin, shade: [0.8, 0.9] },
  ]));
  const locks = [{ geometry: new THREE.SphereGeometry(RAD * 1.04, 32, 16, 0, TAU, 0, PI * 0.53), matrix: place(0, 0, -0.004, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: hair, shade: [0.9, 1.6] }];
  locks.push({ geometry: ball(0.1, 18, 10), matrix: place(-0.035, 0.125, 0.105, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }), color: hair, shade: [0.95, 1.55] });
  locks.push({ geometry: new THREE.ConeGeometry(0.038, 0.09, 10), matrix: place(0.03, 0.205, -0.02, { rz: -0.5 }), color: hair, shade: [1, 1.5] });
  skull.add(solid(locks));
  const f = face(RAD);
  f.pieces.forEach((m) => skull.add(m));

  const arms = [-1, 1].map((s) => {
    const upper = group(torso, s * SHOULDER[0], SHOULDER[1], 0);
    upper.add(solid([
      { geometry: capsule(0.036, UPPER - 0.02), matrix: place(0, -UPPER / 2, 0), color: skin, shade: [0.94, 1.02] },
      { geometry: capsule(0.05, 0.05), matrix: place(0, -0.035, 0), color: top, shade: [0.9, 1.04] },
    ]));
    const fore = group(upper, 0, -UPPER, 0);
    fore.add(solid([
      { geometry: capsule(0.035, FORE - 0.04), matrix: place(0, -FORE / 2 + 0.01, 0), color: skin, shade: [0.92, 1.02] },
      { geometry: ball(0.049), matrix: place(0, -FORE, 0), color: skin },
      { geometry: ball(0.02, 8, 6), matrix: place(-s * 0.04, -FORE + 0.012, 0.018), color: skin },
    ]));
    return { upper, fore, s };
  });

  return { g, body, torso, head, skull, face: f, arms, legs, size, seed };
}

/** Show one face: which eyes, which mouth. */
function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut', 'asleep']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh']) f[m].visible = m === mouth;
}
/** Where open eyes look: -1 the picture's left, 1 its right; `up` likewise. */
const gaze = (who, side = 0, up = 0) => who.face.middles.position.set(side * who.face.reach, up * who.face.reach * 0.9, 0);

/** An arm by angles: swung `fwd` forward and `out` to the side from hanging, bent `bend` at the elbow. */
function swing(who, i, fwd, out, bend) {
  const { upper, fore, s } = who.arms[i];
  upper.rotation.set(-fwd, 0, s * out);
  fore.rotation.set(-bend, 0, 0);
}
/** Two bones by the ways they point (in the space they hang in). */
function aim(first, second, a, b) {
  Q.setFromUnitVectors(DOWN, a.normalize());
  R.setFromUnitVectors(DOWN, b.normalize());
  first.quaternion.copy(Q);
  second.quaternion.copy(Q.invert()).multiply(R);
}
/** Put a hand at a place in the torso's space (its foot is the hip), the elbow falling outward and down. */
function hand(who, i, x, y, z, k = 1) {
  const { upper, fore, s } = who.arms[i];
  A.set(x, y, z).sub(upper.position);
  const far = clamp(A.length(), 0.05, UPPER + FORE - 0.004);
  A.normalize();
  const along = (UPPER * UPPER - FORE * FORE + far * far) / (2 * far);
  const off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
  C.set(s * 0.8, -0.75, -0.15);
  C.addScaledVector(A, -C.dot(A)).normalize();
  B.copy(A).multiplyScalar(along).addScaledVector(C, off);   // the elbow
  D.copy(A).multiplyScalar(far).sub(B);                      // from it to the hand
  const u0 = upper.quaternion.clone(), f0 = fore.quaternion.clone();
  aim(upper, fore, B, D);
  if (k < 1) { upper.quaternion.copy(u0.slerp(upper.quaternion, k)); fore.quaternion.copy(f0.slerp(fore.quaternion, k)); }
}
/** A leg: the thigh swung `h` forward, the knee bent `k`. */
function leg(who, i, h, k) {
  const l = who.legs[i];
  l.h = h; l.k = k;
  l.thigh.rotation.set(-h, 0, 0);
  l.shin.rotation.set(k, 0, 0);
  l.foot.rotation.set(clamp((h - k) * 0.75, -0.7, 0.5), 0, 0);
}
/** Set the lower foot on the ground, whatever the knees do, then lift the child by `air`. */
function ground(who, air = 0) {
  const low = Math.max(...who.legs.map((l) => THIGH * Math.cos(l.h) + SHIN * Math.cos(l.k - l.h)));
  who.body.position.y = low + SOLE - HIP + air / who.size;
}

/** A child at rest: standing, facing the child, breathing. Each act then moves what it needs. */
function rest(who, x, z, T) {
  who.g.visible = true;
  who.g.position.set(x, 0, z);
  who.g.rotation.set(0, 0, 0);
  who.g.scale.setScalar(who.size);
  who.body.position.set(0, 0, 0);
  who.torso.rotation.set(0, 0, 0);
  who.torso.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0.03 * Math.sin(T * 1.3 + who.seed));
  const breath = Math.sin(T * 2.1 + who.seed);
  who.arms.forEach((_, i) => swing(who, i, 0.05, 0.24 + 0.02 * breath, 0.25));
  who.legs.forEach((_, i) => leg(who, i, 0, 0));
  gaze(who);
  blink(who, T);
}
function blink(who, T, mouth = 'smile') {
  look(who, (T + who.seed * 3) % 3.3 < 0.13 ? 'shut' : 'open', mouth);
}

/** Running on the spot: `c` counts the strides. */
function runPose(who, c, k = 1) {
  const p = c * TAU;
  who.legs.forEach((_, i) => {
    const q = p + i * PI;
    leg(who, i, (0.32 + 0.95 * Math.sin(q)) * k, (0.35 + 1.4 * Math.max(0, Math.cos(q + 0.35))) * k);
    swing(who, i, -1.05 * Math.sin(q) * k, 0.16, mix(0.25, 1.55, k));
  });
  who.torso.rotation.set(0.27 * k, 0.12 * Math.sin(p) * k, 0);
  who.head.rotation.x = -0.18 * k;
  ground(who, 0.09 * Math.abs(Math.sin(p)) * k);
}
/** Walking on the spot: `c` counts the strides. */
function walkPose(who, c, k = 1) {
  const p = c * TAU;
  who.legs.forEach((_, i) => {
    const q = p + i * PI;
    leg(who, i, (0.06 + 0.52 * Math.sin(q)) * k, (0.08 + 0.55 * Math.max(0, Math.cos(q + 0.2))) * k);
    swing(who, i, -0.5 * Math.sin(q) * k, 0.14, 0.22);
  });
  who.torso.rotation.set(0.02, 0.07 * Math.sin(p), 0.025 * Math.sin(p));
  ground(who);
}
/** One jump off the ground at `at`: crouch, up, down, land. Gives back how high (0 to 1). */
const AIR = 0.68;
function jumpPose(who, t, at, high) {
  const u = (t - at) / AIR;
  const crouch = u < 0 ? ramp(t, at - 0.42, at - 0.12) * (1 - ramp(t, at - 0.12, at)) : (1 - ramp(t, at + AIR + 0.06, at + AIR + 0.3)) * ramp(t, at + AIR - 0.06, at + AIR + 0.06) * 0.75;
  const air = u > 0 && u < 1 ? 4 * u * (1 - u) : 0;
  if (crouch < 0.001 && !air) return 0;
  const tuck = air ? Math.sin(clamp(u) * PI) : 0;
  who.legs.forEach((_, i) => leg(who, i, crouch * 1.0 + tuck * (i ? 0.75 : 0.35), crouch * 1.85 + tuck * (i ? 1.5 : 1.25)));
  who.torso.rotation.x = crouch * 0.42;
  who.head.rotation.x = -crouch * 0.25 - tuck * 0.12;
  ground(who, 0);
  if (air) who.body.position.y = Math.max(0, who.body.position.y * 0.2) + (air * high) / who.size;
  const up = u > 0 ? smooth(u / 0.18) * (1 - smooth((u - 0.8) / 0.35)) : 0;
  who.arms.forEach((_, i) => {
    const s = i ? 1 : -1;
    swing(who, i, mix(0.05, -0.95, crouch), 0.25, 0.3);
    if (up > 0.001) { A.set(s * 0.62, 0.8, 0.05); B.set(s * 0.42, 1, 0.05); const { upper, fore } = who.arms[i]; const a = upper.quaternion.clone(), b = fore.quaternion.clone(); aim(upper, fore, A, B); upper.quaternion.copy(a.slerp(upper.quaternion, up)); fore.quaternion.copy(b.slerp(fore.quaternion, up)); }
  });
  if (air) look(who, 'happy', 'laugh');
  return air;
}
/** Hands together in front of the chest, once every `every` seconds. Gives back how shut they are. */
function clapPose(who, t, every, k = 1, high = 0.13) {
  const u = (((t / every) % 1) + 1) % 1;
  const open = Math.pow(Math.abs(Math.sin(u * PI)), 0.8);
  who.arms.forEach((_, i) => hand(who, i, (i ? 1 : -1) * (0.04 + 0.17 * open), high + 0.02 * open, 0.22 - 0.03 * open, k));
  const b = 0.1 * (1 - open) * k;
  who.legs.forEach((_, i) => leg(who, i, b * 1.6, b * 3));
  ground(who);
  return 1 - open;
}
/** An arm up, waving from side to side. */
function wavePose(who, i, t, k = 1, wide = 0.58) {
  const { upper, fore, s } = who.arms[i];
  const w = Math.sin(t * 7.2);
  A.set(s * 0.95, 0.46 + 0.12 * w, 0.16);
  B.set(s * (0.62 + wide * w), 1, 0.16);
  const a = upper.quaternion.clone(), b = fore.quaternion.clone();
  aim(upper, fore, A, B);
  upper.quaternion.copy(a.slerp(upper.quaternion, k));
  fore.quaternion.copy(b.slerp(fore.quaternion, k));
}

/* ------------------------------------------------- new for the toy play -- */

const P = vec();
/** Put a hand at a place in the play's own space (`root`), as near as the arm can reach. */
export function reach(root, who, i, x, y, z, k = 1) {
  who.torso.updateWorldMatrix(true, false);
  P.set(x, y, z);
  root.localToWorld(P);
  who.torso.worldToLocal(P);
  hand(who, i, P.x, P.y, P.z, k);
}
/** Where a hand is, in the play's own space. */
export function palm(root, who, i, out) {
  const { fore } = who.arms[i];
  fore.updateWorldMatrix(true, false);
  out.set(0, -FORE, 0);
  fore.localToWorld(out);
  return root.worldToLocal(out);
}
/** Up on both knees, `k` of the way. */
export function kneel(who, k = 1) {
  who.legs.forEach((_, i) => { leg(who, i, 0.12 * Math.sin(k * PI), k * PI * 0.5); });
  who.body.position.y = -(SHIN + SOLE - 0.05) * k;
}

/**
 * A string: a flat ribbon that always faces the child, `n` pieces long, so it
 * can be bent again on every picture without making anything new.
 */
export function rope(n, wide, color) {
  const g = new THREE.BufferGeometry();
  const p = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3);
  g.setAttribute('position', p);
  const index = [];
  for (let i = 0; i < n; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setIndex(index);
  const m = plain(g, color);
  m.frustumCulled = false;
  const a = vec(), b = vec(), c = vec();
  /** `at(k, out)`: the place `k` of the way along. */
  m.userData.bend = (at) => {
    for (let i = 0; i <= n; i += 1) {
      at(i / n, a); at(Math.max(0, i - 0.5) / n, b); at(Math.min(n, i + 0.5) / n, c);
      const dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy) || 1;
      p.setXYZ(i * 2, a.x - (dy / d) * wide / 2, a.y + (dx / d) * wide / 2, a.z);
      p.setXYZ(i * 2 + 1, a.x + (dy / d) * wide / 2, a.y - (dx / d) * wide / 2, a.z);
    }
    p.needsUpdate = true;
  };
  return m;
}
const from = vec(), to = vec();
/** The matrix that lays a cylinder one unit tall between two places. */
export function between(ax, ay, az, bx, by, bz, wide = 1) {
  from.set(ax, ay, az); to.set(bx, by, bz);
  const d = to.clone().sub(from), long = d.length();
  return new THREE.Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), d.normalize()), vec(wide, long, wide));
}

export {
  A, B, C, PI, TAU, aim, ball, blink, capsule, child, clamp, clapPose, cloth, during, gaze, ground, group, hand, jumpPose, leg, look,
  mix, pop, plain, puff, ramp, rest, runPose, showing, smooth, softDot, solid, starShape, swing, vec, walkPose, wavePose,
};
