/**
 * The player of the musical instruments lesson, and the bird who listens.
 *
 * One small boy in a teal kurta, made like a soft toy: a big round head with
 * bright eyes and a smile, short arms with an elbow, and hands with fingers,
 * because in this lesson the hands are what matters: they tap, press,
 * strum, pluck and hold. A hand is put where it is wanted (`touch`) and the
 * shoulder, elbow and wrist are worked out, so a finger rests ON the key.
 *
 * He stands, or sits with his legs crossed. His cheeks puff when he blows.
 * Everything he does is set afresh each frame from `rest`, so a paused
 * lesson holds still. In the style of the figures of the other polished
 * lessons. Registers nothing; vadyanatak.js uses it.
 */

import { mergeParts, place } from './terrain.js';

const INK = '#3a2414', SKIN = '#e3a57a', HAIR = '#2d1c14';
const KURTA = '#12998f', TRIM = '#ffcf4a', PYJAMA = '#fff1da', SHOE = '#c8553d';
const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4();
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Vector3();

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

export const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.06], across = 14, up = 10) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
export const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 22, shade = [0.84, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
export const pill = (r, long, x, y, z, color, turn = {}, shade = [0.86, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 10), matrix: place(x, y, z, turn), color, shade });
export const slab = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });

/** A capsule from one point to another. */
function limb(from, to, r, color) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), way = b.clone().sub(a);
  const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()), new THREE.Vector3(1, 1, 1));
  return { geometry: new THREE.CapsuleGeometry(r, way.length(), 4, 10), matrix, color };
}

let paint = null;
/** The one soft matte paint everything in this lesson is made with. */
export function toyPaint() {
  paint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
  return paint;
}
export function made(parts, { casts = true, takes = true, material = toyPaint() } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

const BODY = { leg: 0.42, torso: 0.4, head: 0.31, wide: 0.17, upper: 0.33 };

function face(r) {
  const f = {}, wide = r * 0.37, y = -r * 0.04, z = r * 0.88;
  const plain = { casts: false, takes: false };
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(r * 0.2, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1], 16, 12)), plain));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(r * 0.13, s * wide * 0.96, y - r * 0.01, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1], 14, 10),
    ball(r * 0.044, s * wide * 0.96 + r * 0.045, y + r * 0.045, z + r * 0.078, '#ffffff', {}, [1, 1], 8, 6),
  ]), plain);
  f.open.add(f.middles);
  f.happy = made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.034, 6, 14, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.035), color: INK })), plain);
  f.shut = made([-1, 1].map((s) => slab(r * 0.26, r * 0.045, r * 0.03, s * wide, y - r * 0.02, z + r * 0.035, INK)), plain);
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], plain);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.03), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.04, { sy: 0.55 }), color: '#f27a84' },
  ], plain);
  // Lips drawn together to blow.
  f.blow = made([{ geometry: new THREE.TorusGeometry(r * 0.07, r * 0.035, 8, 16), matrix: place(0, y - r * 0.4, z + r * 0.04), color: '#b9503f' }], plain);
  f.always = made([
    ...[-1, 1].map((s) => ball(r * 0.12, s * wide * 1.72, y - r * 0.27, z - r * 0.17, '#f0907c', { sz: 0.4 }, [1, 1], 12, 8)),
    ball(r * 0.055, 0, y - r * 0.13, z + r * 0.055, '#d98f66', { sy: 0.8 }, [0.92, 1.02], 10, 8),
    ...[-1, 1].map((s) => slab(r * 0.2, r * 0.045, r * 0.03, s * wide, y + r * 0.27, z - r * 0.01, HAIR, { rz: -s * 0.12 })),
  ], plain);
  f.puffs = [-1, 1].map((s) => {
    const puff = made([ball(r * 0.27, 0, 0, 0, '#f3a184', {}, [0.95, 1.06], 14, 10)], plain);
    puff.position.set(s * r * 0.52, y - r * 0.38, z - r * 0.24);
    return puff;
  });
  return f;
}

/** A hand: a palm, four fingers and a thumb. The fingers point along -y and the palm faces +z. */
function handOf(s) {
  const hand = new THREE.Group();
  hand.add(made([ball(0.062, 0, 0, 0, SKIN, { sz: 0.72 }, [0.92, 1.04], 12, 10), pill(0.02, 0.04, -s * 0.058, -0.022, 0.012, SKIN, { rz: -s * 0.75 })]));
  const fingers = [-1.5, -0.5, 0.5, 1.5].map((k) => {
    const pivot = new THREE.Group();
    pivot.position.set(k * 0.026, -0.045, 0);
    pivot.rotation.z = k * 0.07;
    pivot.add(made([pill(0.0165, 0.042, 0, -0.026, 0, SKIN, {}, [0.96, 1.04])]));
    hand.add(pivot);
    return pivot;
  });
  return { hand, fingers };
}
/** From the middle of the palm to a fingertip. */
export const FINGER = 0.108;

export function player() {
  const { leg: L, torso: T, head: R, wide: SW, upper: a } = BODY;
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips);
  hips.add(body);

  const lr = 0.052;
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.085, 0, 0);
    pivot.add(made([
      pill(lr, L - lr * 2 - 0.03, 0, -(L - 0.03) / 2, 0, PYJAMA),
      ball(0.064, 0, -L + 0.036, 0.028, SHOE, { sy: 0.58, sz: 1.45 }),
    ]));
    hips.add(pivot);
    return pivot;
  });
  // Legs crossed, as one sits on the floor to play.
  const crossed = made([-1, 1].flatMap((s) => [
    limb([s * 0.08, 0.0, 0.0], [s * 0.31, -0.015, 0.2], 0.066, PYJAMA),
    limb([s * 0.31, -0.02, 0.2], [-s * 0.05, -0.035, s > 0 ? 0.31 : 0.25], 0.056, PYJAMA),
    ball(0.058, -s * 0.12, -0.035, s > 0 ? 0.32 : 0.26, SKIN, { sx: 1.45, sy: 0.75 }),
  ]));
  hips.add(crossed);

  const skirt = made([
    tube(SW * 1.0, SW * 1.3, L * 0.52, 0, -L * 0.26, 0, KURTA, { sz: 0.86 }, 24),
    tube(SW * 1.305, SW * 1.31, 0.028, 0, -L * 0.52 + 0.02, 0, TRIM, { sz: 0.862 }, 24),
  ]);
  hips.add(skirt);
  body.add(made([
    tube(SW * 0.92, SW * 1.01, T, 0, T / 2 - 0.01, 0, KURTA, { sz: 0.86 }),
    ball(SW * 0.93, 0, T * 0.975, 0, KURTA, { sy: 0.42, sz: 0.86 }, [0.84, 1.04], 18, 10),
    slab(0.05, T * 0.5, 0.012, 0, T * 0.74, SW * 0.83, TRIM, { rx: -0.03 }),
    ...[0.58, 0.74, 0.9].map((k) => ball(0.0125, 0, T * k, SW * 0.86, '#ffffff', {}, [1, 1], 8, 6)),
    tube(R * 0.27, R * 0.3, 0.07, 0, T + 0.01, 0, SKIN, {}, 12, [0.8, 0.9]),
  ]));

  const head = new THREE.Group();
  head.position.set(0, T + 0.02, 0);
  body.add(head);
  const skull = new THREE.Group();
  skull.position.y = R * 0.93;
  head.add(skull);
  skull.add(made([
    ball(R, 0, 0, 0, SKIN, { sy: 0.96, sz: 0.95 }, [0.88, 1.06], 32, 22),
    ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.98, -R * 0.06, 0, SKIN, { sx: 0.6 }, [0.9, 1.04], 12, 8)),
  ], { takes: false }));
  skull.add(made([
    { geometry: new THREE.SphereGeometry(R * 1.035, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -R * 0.02, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: HAIR, shade: [0.9, 1.5] },
    ball(R * 0.5, -R * 0.175, R * 0.625, R * 0.525, HAIR, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }, [0.95, 1.5]),
    { geometry: new THREE.ConeGeometry(R * 0.17, R * 0.36, 8), matrix: place(R * 0.15, R * 1.02, -R * 0.1, { rz: -0.5 }), color: HAIR, shade: [1, 1.5] },
  ], { takes: false }));
  const f = face(R);
  for (const key of ['open', 'happy', 'shut', 'smile', 'laugh', 'blow', 'always']) skull.add(f[key]);
  skull.add(...f.puffs);

  const ar = 0.043;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + 0.012), T - 0.045, 0);
    const upper = made([pill(ar * 1.15, a - ar * 1.6, 0, -a / 2, 0, KURTA)]);
    shoulder.add(made([ball(ar * 1.3, 0, 0, 0, KURTA)]), upper);
    const elbow = new THREE.Group();
    elbow.position.set(0, -a, 0);
    const fore = made([
      ball(ar * 1.16, 0, 0, 0, KURTA),
      tube(ar * 1.12, ar * 1.12, a * 0.4, 0, -a * 0.2, 0, KURTA, {}, 14),
      tube(ar * 1.16, ar * 1.16, 0.022, 0, -a * 0.4, 0, TRIM, {}, 14),
      pill(ar * 0.86, a * 0.5, 0, -a * 0.62, 0, SKIN),
    ]);
    elbow.add(fore);
    const { hand, fingers } = handOf(s);
    hand.position.set(0, -a, 0);
    elbow.add(hand);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, hand, fingers, upper, fore, s };
  });

  const who = { group, hips, body, head, skull, face: f, arms, legs, crossed, skirt, R, L, T, a };
  group.traverse((o) => { if (o.isMesh && o.parent === skull) o.userData.receiveShadow = false; });
  look(who, 'open', 'smile');
  return who;
}

/** Which eyes ('open', 'happy', 'shut') and which mouth ('smile', 'laugh', 'blow'). */
export function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'blow']) f[m].visible = m === mouth;
}
export function blink(who, t, mouth = 'smile') { look(who, (t + 1.3) % 3.7 < 0.12 ? 'shut' : 'open', mouth); }
export function gaze(who, side = 0, up = 0) {
  who.face.middles.position.set(clamp(side, -1, 1) * who.R * 0.065, clamp(up, -1, 1) * who.R * 0.055, 0);
}
/** Puff the cheeks: 0 as they are, 1 full of air. */
export function puff(who, much) {
  for (const cheek of who.face.puffs) { cheek.visible = much > 0.02; cheek.scale.setScalar(0.62 + 0.5 * much); }
}

/** Standing at rest, arms a little out. `sat` 0 to 1: legs crossed, hips `seat` high over the group's place. */
export function rest(who, t, sat = 0, seat = 0.1) {
  const k = smooth(sat);
  who.hips.position.set(0, who.L + (seat - who.L) * k, 0);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0.012 * Math.sin(t * 0.9));
  who.body.scale.set(1, 1 + 0.008 * Math.sin(t * 1.7), 1);
  who.head.rotation.set(0, 0, 0.02 * Math.sin(t * 0.8));
  const down = k > 0.5;
  who.crossed.visible = down;
  who.legs.forEach((leg) => { leg.visible = !down; leg.rotation.set(-1.2 * k, 0, leg.position.x * 6 * k); });
  who.skirt.scale.set(1 + 0.25 * k, 1 - 0.78 * k, 1 + 0.5 * k);
  who.arms.forEach((arm) => {
    stretch(who, arm, 1);
    arm.shoulder.rotation.set(0, 0, arm.s * 0.2);
    arm.elbow.rotation.set(-0.25, 0, 0);
    arm.hand.quaternion.identity();
    arm.fingers.forEach((finger) => { finger.rotation.x = 0; });
  });
  puff(who, 0);
  gaze(who, 0, 0);
}

export function walk(who, gone, much) {
  const phase = (Math.PI * gone) / 0.42, swing = Math.sin(phase) * 0.5 * much;
  who.legs[0].rotation.x = swing;
  who.legs[1].rotation.x = -swing;
  who.hips.position.y += 0.022 * Math.abs(Math.cos(phase)) * much;
  who.arms.forEach((arm) => { arm.shoulder.rotation.x += arm.s * swing * 0.7; });
}

/** A soft toy's arm gives a little: `k` times its length, so a hand always gets where it is going. */
function stretch(who, arm, k) {
  arm.upper.scale.y = arm.fore.scale.y = k;
  arm.elbow.position.y = arm.hand.position.y = -who.a * k;
}

/** Put the middle of a hand at a place in the body's own space. `out` is which way the elbow goes. */
function armTo(who, i, x, y, z, much, out) {
  const arm = who.arms[i];
  D.set(x, y, z).sub(arm.shoulder.position);
  const more = clamp(D.length() / (who.a * 1.97), 1, 1.36), a = who.a * more;
  stretch(who, arm, 1 + (more - 1) * much);
  /** How far short of its place the hand stays, in metres: 0 when it is there. */
  arm.miss = Math.max(0, D.length() - a * 1.995);
  arm.long = more;
  const far = clamp(D.length(), 0.05, a * 1.995);
  D.normalize();
  const bend = Math.acos(clamp(far / (2 * a), -1, 1));
  P.set(arm.s * out[0], out[1], out[2]);
  P.addScaledVector(D, -P.dot(D));
  if (P.lengthSq() < 1e-6) P.set(arm.s, 0, 0);
  P.normalize();
  E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
  V.copy(D).multiplyScalar(far).addScaledVector(E, -a).normalize();
  Q.setFromUnitVectors(DOWN, E);
  arm.shoulder.quaternion.slerp(Q, much);
  V.applyQuaternion(Q2.copy(Q).invert());
  Q.setFromUnitVectors(DOWN, V);
  arm.elbow.quaternion.slerp(Q, much);
}

const ELBOW = [0.6, -0.75, -0.35];

/**
 * Put a FINGERTIP at a place in the room. `f` is the way the fingers point
 * and `n` the way the palm faces, both in the room. `much` is how far to go
 * from the arm as it is. `grip` puts the middle of the palm there instead.
 */
export function touch(who, i, at, f, n, { much = 1, grip = false, out = ELBOW } = {}) {
  const k = smooth(much);
  if (k <= 0) return;
  const arm = who.arms[i];
  Y.set(-f[0], -f[1], -f[2]).normalize();
  C.set(at.x, at.y, at.z);
  if (!grip) C.addScaledVector(Y, FINGER);
  who.group.updateWorldMatrix(true, true);
  who.body.worldToLocal(C);
  armTo(who, i, C.x, C.y, C.z, k, out);
  arm.shoulder.updateWorldMatrix(true, true);
  Z.set(n[0], n[1], n[2]).addScaledVector(Y, -(n[0] * Y.x + n[1] * Y.y + n[2] * Y.z)).normalize();
  X.crossVectors(Y, Z);
  Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  arm.elbow.getWorldQuaternion(Q2).invert();
  arm.hand.quaternion.slerp(Q2.multiply(Q), k);
}

/** Bend the fingers of a hand: each number is radians toward the palm, first to last. */
export function bend(who, i, angles) {
  who.arms[i].fingers.forEach((finger, k) => { finger.rotation.x = -(Array.isArray(angles) ? angles[k] : angles); });
}

/** One hand up, waving; the palm to the class. */
export function wave(who, i, t, much) {
  const arm = who.arms[i];
  arm.shoulder.getWorldPosition(D);
  const at = { x: D.x + arm.s * (0.27 + 0.07 * Math.sin(t * 8.5)), y: D.y + 0.34, z: D.z + 0.12 };
  touch(who, i, at, [arm.s * (0.15 + 0.4 * Math.sin(t * 8.5)), 1, 0], [0, 0, 1], { much, grip: true });
}

/** Both arms open: "look!" */
export function welcome(who, much, which = who.arms) {
  for (const arm of which) {
    who.group.updateWorldMatrix(true, true);
    arm.shoulder.getWorldPosition(D);
    touch(who, arm.s < 0 ? 0 : 1, { x: D.x + arm.s * 0.42, y: D.y + 0.1, z: D.z + 0.22 }, [arm.s * 0.8, 0.7, 0.1], [0, 0.3, 1], { much, grip: true });
  }
}

/** A place on the lips, in the room. */
export function lips(who, out) {
  who.group.updateWorldMatrix(true, true);
  return who.skull.localToWorld(out.set(0, -who.R * 0.44, who.R * 0.96));
}

/* ------------------------------------------------------------- the bird -- */

/** A little round bird. Its place is the ground under its feet; it faces +z. */
export function bird() {
  const group = new THREE.Group(), body = new THREE.Group();
  const blue = '#3d8fe0', deep = '#2a6fbe', cream = '#fff3dc', beakc = '#ff9a2e';
  body.add(made([
    ball(0.13, 0, 0.17, 0, blue, { sy: 1.04 }, [0.88, 1.08], 20, 14),
    ball(0.104, 0, 0.145, 0.043, cream, { sy: 1.0 }, [0.95, 1.03], 16, 12),
    { geometry: new THREE.ConeGeometry(0.05, 0.13, 8), matrix: place(0, 0.16, -0.16, { rx: -1.9, sx: 1.2 }), color: deep },
    ...[-1, 0, 1].map((k) => ({ geometry: new THREE.ConeGeometry(0.014, 0.07, 6), matrix: place(k * 0.018, 0.325, -0.01, { rz: -k * 0.45 }), color: deep })),
    ...[-1, 1].map((s) => tube(0.008, 0.008, 0.06, s * 0.045, 0.028, 0, beakc, {}, 6)),
    ...[-1, 1].map((s) => ball(0.026, s * 0.045, 0.01, 0.016, beakc, { sy: 0.4, sz: 1.5 })),
    ...[-1, 1].map((s) => ball(0.018, s * 0.082, 0.185, 0.103, '#ff9d93', { sz: 0.4 }, [1, 1], 8, 6)),
  ]));
  const plain = { casts: false, takes: false };
  const open = made([-1, 1].flatMap((s) => [ball(0.024, s * 0.05, 0.22, 0.107, '#1d1210', { sz: 0.6 }, [1, 1], 12, 8), ball(0.008, s * 0.05 + 0.008, 0.229, 0.122, '#ffffff', {}, [1, 1], 6, 5)]), plain);
  const wideEyes = made([-1, 1].flatMap((s) => [ball(0.036, s * 0.053, 0.225, 0.1, '#ffffff', { sz: 0.6 }, [1, 1], 12, 8), ball(0.017, s * 0.052, 0.225, 0.122, '#1d1210', { sz: 0.6 }, [1, 1], 10, 8)]), plain);
  const happy = made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.02, 0.0065, 6, 12, Math.PI), matrix: place(s * 0.05, 0.213, 0.118, { rx: -0.2 }), color: '#1d1210' })), plain);
  const beak = new THREE.Group();
  beak.position.set(0, 0.188, 0.122);
  const upper = made([{ geometry: new THREE.ConeGeometry(0.026, 0.055, 8), matrix: place(0, 0, 0.022, { rx: Math.PI / 2, sx: 1.15 }), color: beakc }], plain);
  const lower = made([{ geometry: new THREE.ConeGeometry(0.02, 0.042, 8), matrix: place(0, -0.008, 0.016, { rx: Math.PI / 2 }), color: '#e67f16' }], plain);
  beak.add(upper, lower);
  const wings = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.115, 0.21, 0);
    pivot.add(made([ball(0.07, s * 0.012, -0.055, 0, deep, { sx: 0.36, sy: 1.1, sz: 0.85 })]));
    body.add(pivot);
    return pivot;
  });
  body.add(open, wideEyes, happy, beak);
  group.add(body);
  return { group, body, open, wideEyes, happy, upper, lower, wings };
}
export function birdLooks(b, eyes, mouth = 0, spread = 0) {
  b.open.visible = eyes === 'open'; b.wideEyes.visible = eyes === 'wide'; b.happy.visible = eyes === 'happy';
  b.upper.rotation.x = -0.3 * mouth; b.lower.rotation.x = 0.55 * mouth;
  b.wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * spread * 1.9; });
}
