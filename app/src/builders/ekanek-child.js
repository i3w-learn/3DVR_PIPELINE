/**
 * The boy of "One and many" (ekanek.js): a soft toy in a yellow shirt and blue
 * dungarees, built the way the girl of the air lesson is. What this lesson
 * adds is his hands. Each is two hands: an open one with its fingers spread,
 * for "many" and for waving, and a fist with ONE finger out, for "one".
 *
 * Registers nothing; ekanek.js uses it.
 */

import { mergeParts, place } from './terrain.js';

const INK = '#33201a', SKIN = '#d99a6c', HAIR = '#24140f', SHIRT = '#ffc21e', DENIM = '#2f6fd0', DARK = '#2559ad', SHOE = '#e8402f';
/** Leg, trunk, head, half the trunk's width, and the whole arm. */
const L = 0.31, T0 = 0.33, R = 0.235, SW = 0.125, A = 0.42;

const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

function made(parts, paint, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.05], across = 14, up = 10) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, shade = [0.86, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, 22), matrix: place(x, y, z, turn), color, shade });
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.88, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 10), matrix: place(x, y, z, turn), color, shade });
const slab = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });

function face(paint) {
  const f = {}, r = R, wide = r * 0.37, y = -r * 0.05, z = r * 0.88;
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(r * 0.2, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1], 16, 12)), paint, false));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(r * 0.13, s * wide * 0.96, y - r * 0.01, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1]),
    ball(r * 0.045, s * wide * 0.96 + r * 0.045, y + r * 0.045, z + r * 0.078, '#ffffff', {}, [1, 1], 8, 6),
  ]), paint, false);
  f.open.add(f.middles);
  // Laughing eyes are little hills.
  f.happy = made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.036, 6, 14, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.035), color: INK })), paint, false);
  f.shut = made([-1, 1].map((s) => slab(r * 0.26, r * 0.045, r * 0.03, s * wide, y - r * 0.02, z + r * 0.035, INK)), paint, false);
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], paint, false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.26, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.29, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.44, z + r * 0.03, { sy: 0.6 }), color: '#f27a84' },
  ], paint, false);
  f.always = made([
    ball(r * 0.055, 0, y - r * 0.13, z + r * 0.055, '#c4845a', { sy: 0.8 }, [0.95, 1.02], 10, 8),
    ...[-1, 1].map((s) => ball(r * 0.13, s * wide * 1.5, y - r * 0.3, z - r * 0.2, '#f08a72', { sz: 0.5 }, [1, 1])),
    ...[-1, 1].map((s) => pill(r * 0.026, r * 0.17, s * wide, y + r * 0.3, z - r * 0.01, INK, { rz: Math.PI / 2 - s * 0.14 }, [1, 1])),
  ], paint, false);
  return f;
}
const EYES = ['open', 'happy', 'shut'], MOUTHS = ['smile', 'laugh'];

/** Show one face. */
export function look(who, eyes, mouth) {
  for (const e of EYES) who.face[e].visible = e === eyes;
  for (const m of MOUTHS) who.face[m].visible = m === mouth;
}
/** Where open eyes look: 1 is the child's right. */
export function gaze(who, side = 0, up = 0) {
  who.face.middles.position.set(clamp(side, -1, 1) * R * 0.065, clamp(up, -1, 1) * R * 0.05, 0);
}

/** He stands on his group's own place and faces +z. 1.11 m tall before `size`. */
export function makeBoy() {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips); hips.add(body);

  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.064, 0, 0);
    pivot.add(made([
      tube(0.068, 0.066, L - 0.1, 0, -(L - 0.1) / 2, 0, DENIM),
      tube(0.074, 0.074, 0.035, 0, -L + 0.105, 0, '#7fb0f0'),
      ball(0.066, 0, -L + 0.04, 0.028, SHOE, { sy: 0.62, sz: 1.4 }),
    ], paint));
    hips.add(pivot);
    return pivot;
  });

  body.add(made([
    ball(SW * 1.08, 0, 0.035, 0, DENIM, { sy: 0.72, sz: 0.92 }, [0.86, 1.02], 22, 12),
    tube(SW * 0.98, SW * 1.07, 0.13, 0, 0.09, 0, DENIM, { sz: 0.9 }),
    tube(SW * 0.86, SW * 0.98, T0 - 0.15, 0, 0.15 + (T0 - 0.15) / 2, 0, SHIRT, { sz: 0.9 }),
    ball(SW * 0.88, 0, T0 - 0.01, 0, SHIRT, { sy: 0.4, sz: 0.9 }, [0.95, 1.04], 18, 10),
    // The bib, its pocket, its straps and two buttons.
    slab(0.145, 0.12, 0.02, 0, 0.205, SW * 0.86, DENIM, { rx: -0.06 }),
    slab(0.075, 0.05, 0.012, 0, 0.19, SW * 0.96, DARK, { rx: -0.06 }),
    ...[-1, 1].flatMap((s) => [
      slab(0.032, 0.1, 0.014, s * 0.066, 0.295, SW * 0.78, DENIM, { rx: -0.35 }),
      ball(0.013, s * 0.062, 0.25, SW * 0.96, '#ffe27a', {}, [1, 1], 8, 6),
    ]),
    tube(R * 0.27, R * 0.3, 0.07, 0, T0 + 0.02, 0, SKIN, {}, [0.8, 0.9]),
  ], paint));

  const head = new THREE.Group(), skull = new THREE.Group();
  head.position.y = T0 + 0.025;
  skull.position.y = R * 0.92;
  body.add(head); head.add(skull);
  const lock = (x, y, z, r, rz) => ball(R * r, R * x, R * y, R * z, HAIR, { sx: 1.35, sy: 0.55, sz: 0.55, rz }, [0.95, 1.5]);
  skull.add(made([
    ball(R, 0, 0, 0, SKIN, { sy: 0.96, sz: 0.95 }, [0.9, 1.05], 32, 22),
    ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.99, -R * 0.08, 0, SKIN, { sx: 0.6 }, [0.9, 1.04], 12, 8)),
    { geometry: new THREE.SphereGeometry(R * 1.045, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), matrix: place(0, 0, -R * 0.03, { rx: -0.45, sy: 0.98, sz: 0.98 }), color: HAIR, shade: [0.9, 1.5] },
    // Hair swept to one side, and a tuft that will not lie down.
    lock(-0.42, 0.6, 0.6, 0.34, 0.5), lock(0.02, 0.7, 0.62, 0.36, 0.12), lock(0.45, 0.6, 0.58, 0.33, -0.5),
    ball(R * 0.11, R * 0.05, R * 1.06, -R * 0.05, HAIR, { sy: 2, rz: -0.5 }, [0.95, 1.4]),
    ball(R * 0.09, -R * 0.08, R * 1.04, -R * 0.08, HAIR, { sy: 1.8, rz: 0.45 }, [0.95, 1.4]),
  ], paint));
  const f = face(paint);
  for (const [key, piece] of Object.entries(f)) if (key !== 'middles') skull.add(piece);

  const a = A / 2, ar = 0.042;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + ar * 0.2), T0 - ar * 0.9, 0);
    shoulder.add(made([pill(ar, a - ar * 1.6, 0, -a / 2, 0, SKIN), pill(ar * 1.42, a * 0.36, 0, -a * 0.24, 0, SHIRT)], paint));
    const elbow = new THREE.Group();
    elbow.position.y = -a;
    // A hand hangs along -y, its back to +z. The one finger is long and stands clear of the fist.
    const open = made([
      ball(0.05, 0, -a - 0.022, 0, SKIN, { sz: 0.62 }),
      ...[-0.62, -0.22, 0.2, 0.6].map((q) => pill(0.0145, 0.052, Math.sin(q) * 0.082, -a - 0.026 - Math.cos(q) * 0.08, 0, SKIN, { rz: q })),
      pill(0.016, 0.036, -s * 0.062, -a - 0.012, 0.008, SKIN, { rz: s * -1.15 }),
    ], paint);
    const one = made([
      ball(0.054, 0, -a - 0.03, 0, SKIN, { sz: 0.85 }),
      ...[-0.012, 0.012, 0.034].map((x) => pill(0.0145, 0.014, x * -s, -a - 0.056, 0.036, SKIN, {}, [0.8, 0.94])),
      pill(0.0195, 0.105, s * 0.022, -a - 0.13, 0.004, SKIN, {}, [0.96, 1.05]),
    ], paint);
    one.visible = false;
    elbow.add(made([pill(ar * 0.92, a - ar * 1.5, 0, -a / 2, 0, SKIN)], paint), open, one);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, open, one, s };
  });

  const who = { group, hips, body, head, face: f, arms, legs, paint };
  look(who, 'open', 'smile');
  return who;
}

/** Standing, arms down, hands open, a breath and a small sway. Each act then moves what it needs. */
export function rest(who, T) {
  who.hips.position.set(0, L, 0);
  who.body.rotation.set(0, 0, 0.014 * Math.sin(T * 1.1));
  who.body.scale.set(1, 1 + 0.008 * Math.sin(T * 2), 1);
  who.head.rotation.set(0, 0, 0.025 * Math.sin(T * 0.9));
  who.legs.forEach((leg) => leg.rotation.set(0, 0, 0));
  who.arms.forEach((arm) => {
    arm.shoulder.rotation.set(0, 0, arm.s * 0.2);
    arm.elbow.rotation.set(-0.2, 0, 0);
    arm.open.visible = true; arm.one.visible = false;
  });
  gaze(who);
}
/** Walking `gone` metres. */
export function stride(who, gone, much) {
  if (much <= 0) return;
  const phase = (Math.PI * gone) / 0.34, swing = Math.sin(phase) * 0.6 * much;
  who.legs[0].rotation.x = swing;
  who.legs[1].rotation.x = -swing;
  who.hips.position.y = L + 0.025 * Math.abs(Math.cos(phase)) * much;
  for (const arm of who.arms) arm.shoulder.rotation.x = arm.s * swing * 0.8;
}
/** Put a hand at a place in the body's own measure: +x the child's right, +y up from the hips, +z in front. */
export function armTo(who, i, x, y, z, much = 1, elbowUp = false) {
  if (much <= 0) return;
  const arm = who.arms[i], a = A / 2;
  D.set(x, y, z).sub(arm.shoulder.position);
  const far = clamp(D.length(), 0.02, a * 2 * 0.995);
  D.normalize();
  const bend = Math.acos(clamp(far / (a * 2), -1, 1));
  P.set(arm.s * 0.75, elbowUp ? 0.12 : -0.75, elbowUp ? 0 : -0.3);
  P.addScaledVector(D, -P.dot(D));
  if (P.lengthSq() < 1e-6) P.set(arm.s, 0, 0);
  P.normalize();
  E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
  V.copy(D).multiplyScalar(far).addScaledVector(E, -a).normalize();
  Q.setFromUnitVectors(DOWN, E);
  const k = smooth(much);
  arm.shoulder.quaternion.slerp(Q, k);
  V.applyQuaternion(Q2.copy(Q).invert());
  Q.setFromUnitVectors(DOWN, V);
  arm.elbow.quaternion.slerp(Q, k);
}
const finger = (who, i, much) => { if (much > 0.35) { who.arms[i].one.visible = true; who.arms[i].open.visible = false; } };
/** ONE: a fist beside the head with one finger straight up. */
export function showOne(who, i, much, beat = 0) {
  const arm = who.arms[i];
  armTo(who, i, arm.s * 0.355, T0 + 0.16 + beat, 0.14, much);
  finger(who, i, much);
}
/** Point one finger along a level arm, `up` from level. */
export function point(who, i, up, much, forward = 0.1) {
  const arm = who.arms[i], from = arm.shoulder.position;
  armTo(who, i, from.x + arm.s * A * Math.cos(up), from.y + A * Math.sin(up), forward, much);
  finger(who, i, much);
}
/** MANY: both arms thrown wide, hands open. */
export function throwWide(who, much, up = 0.42) {
  for (const i of [0, 1]) {
    const arm = who.arms[i], from = arm.shoulder.position;
    armTo(who, i, from.x + arm.s * A * Math.cos(up), from.y + A * Math.sin(up), 0.08, much);
  }
}
export function wave(who, i, T, much) {
  const arm = who.arms[i];
  armTo(who, i, arm.s * (0.36 + 0.07 * Math.sin(T * 9)), T0 + 0.2, 0.1, much);
}
/** A flat hand over the brows, to see far. */
export function shadeEyes(who, i, much) {
  const arm = who.arms[i];
  armTo(who, i, arm.s * 0.195, T0 + 0.225, 0.165, much, true);
  // The palm turns down, so the hand lies over the eyes like the peak of a cap.
  arm.elbow.rotateY(-arm.s * 1.25 * smooth(much));
}

export function unmakeBoy(who) {
  who.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  who.paint.dispose();
}
