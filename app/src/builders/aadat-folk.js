/**
 * The people of the good habits lesson, made like a set of soft toys: one
 * little girl, and her grandmother and grandfather.
 *
 * A big round head with bright eyes and a real smile, a small body in plain
 * bright clothes. Arms have an elbow: a hand is put where it is wanted
 * (`armTo`) and the shoulder and the elbow are worked out.
 *
 * The girl (`child`) can change what she wears (`wear`: her frock, her night
 * suit, a big towel; in the bath only her shoulders show over the foam), and
 * her hair can be loose, in a mess, or neat in two bunches (`hairdo`). Her
 * mouth can also open wide to be brushed, or show all her teeth.
 *
 * Registers nothing; aadatplay.js uses it.
 */

import { mergeParts, place } from './terrain.js';

const INK = '#3a2414';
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
const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.06], across = 14, up = 10) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 22, shade = [0.84, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
const rim = (r, long, x, y, z, color, sides = 22) => ({ geometry: new THREE.CylinderGeometry(r, r, long, sides, 1, true), matrix: place(x, y, z), color, shade: [0.95, 1.04] });
/** A band round something at a height. */
const rimAt = (r, long, x, y, color, sides = 20) => rim(r, long, x, y, 0, color, sides);
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.86, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 10), matrix: place(x, y, z, turn), color, shade });
const slab = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });

/* ---------------------------------------------------------------- faces -- */

/**
 * A face's pieces, each its own mesh so it can be shown or hidden: three
 * kinds of eyes, three mouths, and what is always there (cheeks, and for
 * some a bindi, a moustache, glasses). `r` is the head's half-width.
 */
function face(r, paint, { bindi, moustache, glasses, brows, nose }) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const arc = (s, lift = 0) => ({
    geometry: new THREE.TorusGeometry(r * 0.125, r * 0.032, 6, 14, Math.PI),
    matrix: place(s * wide, y + lift, z + r * 0.035),
    color: INK,
  });
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(r * 0.2, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1], 16, 12)), paint, false));
  f.open.userData.middles = made([-1, 1].flatMap((s) => [
    ball(r * 0.125, s * wide * 0.96, y - r * 0.015, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1], 14, 10),
    ball(r * 0.042, s * wide * 0.96 + r * 0.045, y + r * 0.04, z + r * 0.075, '#ffffff', {}, [1, 1], 8, 6),
  ]), paint, false);
  f.open.add(f.open.userData.middles);
  f.open.userData.reach = r * 0.065;
  // Laughing eyes: two arcs, like little hills. A blink: two short lines.
  f.happy = made([-1, 1].map((s) => arc(s, -r * 0.05)), paint, false);
  f.shut = made([-1, 1].map((s) => slab(r * 0.26, r * 0.045, r * 0.03, s * wide, y - r * 0.02, z + r * 0.035, INK)), paint, false);
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], paint, false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], paint, false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(r * 0.11, 18), matrix: place(0, y - r * 0.42, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }], paint, false);

  const always = [-1, 1].map((s) => ball(r * 0.12, s * wide * 1.72, y - r * 0.27, z - r * 0.17, '#f2907e', { sz: 0.4 }, [1, 1], 12, 8));
  if (nose) always.push(ball(r * 0.055, 0, y - r * 0.13, z + r * 0.055, nose, { sy: 0.8 }, [0.92, 1.02], 10, 8));
  if (bindi) always.push(ball(r * 0.05, 0, y + r * 0.4, r * 0.895, bindi, { sz: 0.45 }, [1, 1], 10, 8));
  if (moustache) {
    const big = moustache.big ? 1.3 : 1;
    for (const s of [-1, 1]) {
      always.push(ball(r * 0.1 * big, s * r * 0.12 * big, y - r * 0.235, z + r * 0.045, moustache.color, { sx: 1.55, sy: 0.55, sz: 0.5, rz: -s * (moustache.big ? 0.42 : 0.2) }, [0.94, 1.04], 12, 8));
    }
  }
  if (brows) {
    for (const s of [-1, 1]) always.push(slab(r * 0.2, r * 0.045, r * 0.03, s * wide, y + r * 0.245, z + r * 0.0, brows, { rz: s * 0.16 }));
  }
  if (glasses) {
    for (const s of [-1, 1]) {
      always.push({ geometry: new THREE.TorusGeometry(r * 0.215, r * 0.022, 6, 22), matrix: place(s * wide, y, z + r * 0.045), color: glasses });
      always.push(slab(r * 0.22, r * 0.03, r * 0.025, s * r * 0.74, y + r * 0.03, z - r * 0.11, glasses, { ry: s * 1.0 }));
    }
    always.push(slab(r * 0.32, r * 0.03, r * 0.025, 0, y + r * 0.04, z + r * 0.07, glasses));
  }
  f.always = made(always, paint, false);
  return f;
}

/** Show one face: which eyes ('open', 'happy', 'shut'), which mouth ('smile', 'laugh', 'oh'; the girl has 'grin' and 'wide' too). */
export function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh', 'grin', 'wide']) if (f[m]) f[m].visible = m === mouth;
}

/** A face that is alive: it blinks now and then. `T` is the lesson's clock. */
export function blink(who, T, mouth = 'smile') {
  look(who, (T + who.seed * 2.1) % 3.6 < 0.13 ? 'shut' : 'open', mouth);
}

/** Where open eyes look: -1 is the figure's own -x side, 1 its +x; `up` likewise. */
export function gaze(who, side = 0, up = 0) {
  const e = who.face.open;
  e.userData.middles.position.set(clamp(side, -1, 1) * e.userData.reach, clamp(up, -1, 1) * e.userData.reach * 0.8, 0);
}

/* ----------------------------------------------------------------- hair -- */

function hairOf(style, R, color, ribbon) {
  const cap = (back = -0.42, reach = 0.53, grow = 1.035) => ({
    geometry: new THREE.SphereGeometry(R * grow, 28, 14, 0, Math.PI * 2, 0, Math.PI * reach),
    matrix: place(0, 0, -R * 0.02, { rx: back, sy: 0.97, sz: 0.97 }), color, shade: [0.9, 1.5],
  });
  const fringe = (s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, color, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]);
  const parts = [];
  if (style === 'bun') {
    // Parted in the middle and drawn back into a bun that shows over the top of the head.
    parts.push(cap(-0.5), fringe(-1), fringe(1));
    parts.push(ball(R * 0.44, 0, R * 0.86, -R * 0.42, color, { sy: 0.9 }, [0.88, 1.5], 16, 12));
    if (ribbon) parts.push({ geometry: new THREE.TorusGeometry(R * 0.3, R * 0.05, 6, 16), matrix: place(0, R * 0.66, -R * 0.3, { rx: Math.PI / 2 - 0.5 }), color: ribbon });
  } else if (style === 'thin') {
    // An old man's: gone on top, white over the ears and round the back.
    parts.push({ geometry: new THREE.SphereGeometry(R * 1.03, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), matrix: place(0, -R * 0.02, -R * 0.03, { rx: -1.32, sy: 0.97, sz: 0.97 }), color, shade: [0.9, 1.2] });
    for (const s of [-1, 1]) parts.push(ball(R * 0.3, s * R * 0.9, R * 0.12, -R * 0.02, color, { sx: 0.6, sy: 1.15 }, [0.9, 1.2]));
  }
  return parts;
}

/* --------------------------------------------------------------- people -- */

/**
 * One of the family. Its group's place is the ground under its feet and it
 * faces +z. Everything is in metres as it stands.
 *
 * @param {object} spec  `leg`, `torso`,
 *   `head` (its half-width), `wide` (half the shoulders), `arm`, `dress`,
 *   `hair`, the colours `skin`, `locks`, `top`, `bottom`, `trim`, `shoe`,
 *   and what is on the face
 */
export function person(spec) {
  const { leg: L, torso: T, head: R, wide: SW, arm: A, dress, skin } = spec;
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips);
  hips.add(body);
  const top = spec.top, low = spec.bottom ?? spec.top, trim = spec.trim ?? '#ffffff';
  const waist = SW * 0.86;

  // Legs: each swings from the hip. What is on them goes by the clothes.
  const legColor = dress === 'saree' ? skin : low;
  const lr = 0.036 + L * 0.03 + (dress === 'kurta' ? 0.008 : 0);
  const hw = Math.max(lr + 0.012, SW * 0.47);
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * hw, 0, 0);
    const parts = [pill(lr, Math.max(0.01, L - lr * 2 - 0.04), 0, -(L - 0.03) / 2, 0, legColor)];
    parts.push(ball(0.05 + L * 0.03, 0, -L + 0.036, 0.026, spec.shoe ?? '#8a5230', { sy: 0.62, sz: 1.45 }));
    pivot.add(made(parts, paint));
    hips.add(pivot);
    return pivot;
  });

  // The clothes on the body, from the hips up.
  const cloth = [];
  let skirt = null;
  if (dress === 'saree') {
    // The blouse, and over one shoulder the end of the saree; the long skirt of it is its own piece (it folds when she kneels).
    cloth.push(tube(SW * 0.9, waist, T * 0.6, 0, T * 0.69, 0, spec.blouse ?? top));
    cloth.push(ball(SW * 0.9, 0, T * 0.97, 0, spec.blouse ?? top, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    const reach = Math.hypot(SW * 1.5, T * 0.66), tilt = Math.atan2(SW * 1.5, T * 0.66);
    cloth.push(slab(SW * 0.62, reach, 0.03, -SW * 0.1, T * 0.66, waist * 1.04, top, { rz: tilt, rx: -0.1 }));
    cloth.push(slab(0.022, reach, 0.034, -SW * 0.1 + SW * 0.27 * Math.cos(tilt), T * 0.66 + SW * 0.27 * Math.sin(tilt), waist * 1.04, trim, { rz: tilt, rx: -0.1 }));
    cloth.push(ball(SW * 0.36, -SW * 0.82, T * 0.99, 0, top, { sy: 0.5, sz: 1.2 }));
    cloth.push(slab(SW * 0.6, T * 0.8, 0.03, -SW * 0.72, T * 0.6, -waist * 0.96, top, { rx: 0.08 }));
    skirt = made([
      tube(waist * 1.02, SW * 1.32, L + T * 0.42 - 0.05, 0, (T * 0.42 - L + 0.05) / 2, 0, top, {}, 26),
      rim(SW * 1.325, 0.07, 0, -L + 0.085, 0, trim, 26),
    ], paint);
    hips.add(skirt);
  } else if (dress === 'kurta') {
    // A long kurta, and a waistcoat over it that is open down the front.
    cloth.push(tube(SW * 0.95, SW * 1.1, T + L * 0.5, 0, (T - L * 0.5) / 2, 0, top, {}, 24));
    cloth.push(ball(SW * 0.95, 0, T * 0.985, 0, top, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    cloth.push({ geometry: new THREE.CylinderGeometry(SW * 1.0, SW * 1.06, T * 0.82, 24, 1, true, 0.42, Math.PI * 2 - 0.84), matrix: place(0, T * 0.56, 0), color: trim, shade: [0.84, 1.04] });
    cloth.push({ geometry: new THREE.SphereGeometry(SW * 1.0, 18, 8, 0.42, Math.PI * 2 - 0.84, Math.PI * 0.2, Math.PI * 0.3), matrix: place(0, T * 0.94, 0, { sy: 0.5 }), color: trim });
    for (let i = 0; i < 3; i += 1) cloth.push(ball(0.013, 0, T * (0.36 + 0.2 * i), SW * 1.0, '#e8b443', {}, [1, 1], 8, 6));
  }
  cloth.push(tube(R * 0.26, R * 0.29, 0.07, 0, T + 0.01, 0, skin, {}, 12, [0.8, 0.9]));
  body.add(made(cloth, paint));

  // The head: it turns and tips on the neck.
  const head = new THREE.Group();
  head.position.set(0, T + 0.02, 0);
  body.add(head);
  const skull = new THREE.Group();
  skull.position.y = R * 0.93;
  head.add(skull);
  const round = [
    ball(R, 0, 0, 0, skin, { sy: 0.96, sz: 0.95 }, [0.86, 1.06], 32, 22),
    ...[-1, 1].map((s) => ball(R * 0.21, s * R * 0.98, -R * 0.075, 0, skin, { sx: 0.6 }, [0.9, 1.04], 12, 8)),
  ];
  if (spec.earrings) for (const s of [-1, 1]) round.push(ball(R * 0.07, s * R * 1.04, -R * 0.26, R * 0.04, spec.earrings, {}, [1, 1], 8, 6));
  skull.add(made(round, paint));
  skull.add(made(hairOf(spec.hair, R, spec.locks, spec.ribbon), paint));
  const f = face(R, paint, spec);
  Object.values(f).forEach((piece) => skull.add(piece));

  // Arms: a sleeve to the elbow, a forearm and a hand.
  const a = A / 2, ar = 0.03 + A * 0.022;
  const sleeve = dress === 'saree' ? (spec.blouse ?? top) : top;
  const cuff = dress === 'kurta' ? top : skin;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + ar * 0.35), T - ar * 1.05, 0);
    const upper = [pill(ar * 1.12, Math.max(0.01, a - ar * 1.6), 0, -a / 2, 0, sleeve)];
    shoulder.add(made(upper, paint));
    const elbow = new THREE.Group();
    elbow.position.set(0, -a, 0);
    elbow.add(made([
      pill(ar, Math.max(0.01, a - ar * 1.6), 0, -a / 2, 0, cuff),
      ball(ar * 1.42, 0, -a - ar * 0.2, 0, skin, {}, [0.9, 1.04], 12, 10),
    ], paint));
    const hand = new THREE.Object3D();
    hand.position.set(0, -a - ar * 0.2, 0);
    elbow.add(hand);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, hand, s };
  });

  const who = {
    group, hips, body, head, skull, face: f, arms, legs, skirt, paint,
    spec, seed: spec.seed ?? 0,
    leg: L, torso: T, R, wide: SW, reach: A, upper: a,
    /** How tall, to the top of the head. */
    tall: L + T + 0.02 + R * 1.89,
    /** How high the shoulders, the chest and the top of the head are when standing. */
    shoulderHigh: L + T - 0.04, chestHigh: L + T * 0.6, eyesHigh: L + T + 0.02 + R * 0.9,
    front: SW * 0.95,
  };
  look(who, 'open', 'smile');
  return who;
}

/* ---------------------------------------------------------------- poses -- */

/** Standing, facing the way the group faces, arms down. Each act then moves what it needs. */
export function rest(who) {
  who.group.visible = true;
  who.group.scale.setScalar(1);
  who.hips.position.set(0, who.leg, 0);
  who.hips.rotation.set(0, 0, 0);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0);
  who.legs.forEach((leg) => leg.rotation.set(0, 0, 0));
  if (who.skirt) who.skirt.scale.set(1, 1, 1);
  who.arms.forEach((arm) => { arm.shoulder.rotation.set(0, 0, arm.s * 0.16); arm.elbow.rotation.set(-0.18, 0, 0); });
  gaze(who, 0, 0);
}

/** Alive while standing: a breath, and a very small sway. */
export function breathe(who, T) {
  const k = Math.sin(T * 1.7 + who.seed * 3.1);
  who.body.scale.y = 1 + 0.008 * k;
  who.body.rotation.z += 0.012 * Math.sin(T * 0.9 + who.seed);
  who.head.rotation.z += 0.02 * Math.sin(T * 0.8 + who.seed * 2);
}

/**
 * Walking: the legs swing from the hip, the arms the other way, the body
 * rises on each step and leans into it. `gone` is how far it has walked, in
 * metres, so the feet go with the ground; `much` is 0 standing to 1 in
 * stride; `run` is 0 for a walk and 1 for a run.
 */
export function stride(who, gone, much, run = 0) {
  if (much <= 0) return;
  const pace = who.leg * (1.15 + 0.5 * run) + 0.12;
  const phase = (Math.PI * gone) / pace;
  const swing = Math.sin(phase) * (0.5 + 0.34 * run) * much;
  who.legs[0].rotation.x = swing;
  who.legs[1].rotation.x = -swing;
  who.hips.position.y = who.leg - who.leg * 0.03 * much + who.leg * (0.05 + 0.1 * run) * Math.abs(Math.cos(phase)) * much;
  who.body.rotation.x += (0.05 + 0.2 * run) * much;
  who.body.rotation.z += 0.035 * Math.sin(phase) * much;
  who.head.rotation.x -= (0.03 + 0.14 * run) * much;
  for (const arm of who.arms) {
    arm.shoulder.rotation.set(arm.s * swing * (0.7 + 0.3 * run), 0, arm.s * 0.14);
    arm.elbow.rotation.set(-0.3 - 0.75 * run * much - 0.25 * Math.max(0, -arm.s * swing), 0, 0);
  }
}

/**
 * Put a hand at a place given as the body sees it: from the middle of the
 * hips, +x the figure's +x side, +y up the body, +z in front of it. The
 * shoulder and the elbow are worked out, the elbow hanging down and a
 * little out and back, as an elbow does. `much` is how far to go from the
 * arm as it is (0) to the place (1). `elbow` is another way for the elbow
 * to go: [out, up, forward].
 */
export function armTo(who, i, x, y, z, much = 1, elbow = null) {
  if (much <= 0) return;
  const arm = who.arms[i], a = who.upper, b = who.upper;
  D.set(x, y, z).sub(arm.shoulder.position);
  const far = clamp(D.length(), 0.02, (a + b) * 0.995);
  D.normalize();
  const bend = Math.acos(clamp(far / (a + b), -1, 1));
  // Which way the elbow goes: down, out and a little back, squared to the line of the arm.
  if (elbow) P.set(arm.s * elbow[0], elbow[1], elbow[2]); else P.set(arm.s * 0.55, -0.75, -0.4);
  P.addScaledVector(D, -P.dot(D));
  if (P.lengthSq() < 1e-6) P.set(arm.s, 0, 0);
  P.normalize();
  E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
  // The forearm, from the elbow to the place.
  V.copy(D).multiplyScalar(far).addScaledVector(E, -a).normalize();
  Q.setFromUnitVectors(DOWN, E);
  const k = smooth(much);
  if (k >= 1) arm.shoulder.quaternion.copy(Q); else arm.shoulder.quaternion.slerp(Q, k);
  V.applyQuaternion(Q2.copy(Q).invert());
  Q.setFromUnitVectors(DOWN, V);
  if (k >= 1) arm.elbow.quaternion.copy(Q); else arm.elbow.quaternion.slerp(Q, k);
}

/** Put a hand at a place in the room (the figure's place, turn and lean must already be set). */
export function reachFor(who, i, x, y, z, much = 1) {
  if (much <= 0) return;
  who.group.updateWorldMatrix(true, true);
  V.set(x, y, z);
  who.body.worldToLocal(V);
  armTo(who, i, V.x, V.y, V.z, much);
}

/** Where a hand is, in the room, once the arm has been posed. */
export function handAt(who, i, out) {
  who.group.updateWorldMatrix(true, true);
  return who.arms[i].hand.getWorldPosition(out);
}

/** A wave with one arm: up and out, the hand going from side to side. */
export function wave(who, i, t, much = 1) {
  const arm = who.arms[i], A = who.reach;
  const to = Math.sin(t * 8.5);
  armTo(who, i, arm.shoulder.position.x + arm.s * A * (0.42 + 0.14 * to), arm.shoulder.position.y + A * 0.62, A * 0.2, much);
  who.body.rotation.z += -arm.s * 0.04 * smooth(much);
}

/** Namaste: the palms together at the chest, the elbows down, and a small bow. */
export function namaste(who, much = 1) {
  const y = who.torso * 0.66, z = who.front + who.reach * 0.16;
  armTo(who, 0, -0.014, y, z, much);
  armTo(who, 1, 0.014, y, z, much);
  const k = smooth(much);
  who.head.rotation.x += 0.12 * k;
  who.body.rotation.x += 0.07 * k;
}

/** An arm held out, open, towards something at the figure's side: "come and see". */
export function show(who, i, much = 1, forward = 0.2) {
  const arm = who.arms[i], A = who.reach;
  armTo(who, i, arm.shoulder.position.x + arm.s * A * 0.82, arm.shoulder.position.y - A * 0.1, A * forward, much);
}

/**
 * Look at a place in the room: the head turns `much` of the way to it, and
 * the eyes go `eyes` of the way (all the way, unless told). A head that
 * turns only a little, with eyes that go the whole way, keeps a face to the
 * child while it looks at somebody beside it.
 */
export function faceTo(who, x, y, z, much = 1, eyes = much) {
  if (much <= 0 && eyes <= 0) return;
  who.group.updateWorldMatrix(true, false);
  V.set(x, y, z);
  who.group.worldToLocal(V);
  const side = Math.atan2(V.x, Math.max(0.05, V.z)), up = Math.atan2(V.y - who.eyesHigh, Math.hypot(V.x, V.z));
  const k = smooth(much), e = smooth(eyes);
  who.head.rotation.y += clamp(side, -0.9, 0.9) * 0.75 * k;
  who.head.rotation.x += -clamp(up, -0.6, 0.6) * 0.7 * k;
  gaze(who, clamp(side * 1.4, -1, 1) * e, clamp(up * 1.6, -1, 1) * e);
}


/* ------------------------------------------------------------- the girl -- */

export const SKIN = '#e0a375', LOCKS = '#2e1a12', RIBBON = '#ffd23f';
export const TOWEL = '#ffc93c';
const TOWEL_EDGE = '#ffffff';

/**
 * The girl's head: the round of it, the face, and the hair in all its pieces.
 * There are two of these: her own, and the one in the hand mirror.
 */
function girlHead(R, paint) {
  const skull = new THREE.Group();
  skull.add(made([
    ball(R, 0, 0, 0, SKIN, { sy: 0.96, sz: 0.95 }, [0.88, 1.06], 32, 22),
    ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.98, -R * 0.075, 0, SKIN, { sx: 0.6 }, [0.9, 1.04], 12, 8)),
  ], paint));

  const f = face(R, paint, {});
  const y = -R * 0.06, z = R * 0.88;
  // All her teeth: a big smile with a white row in it, and a mouth held wide open for the brush.
  f.grin = made([
    { geometry: new THREE.CircleGeometry(R * 0.3, 24, Math.PI, Math.PI), matrix: place(0, y - R * 0.27, z + R * 0.02, { sy: 0.86 }), color: '#8a2a1c' },
    { geometry: new THREE.CircleGeometry(R * 0.265, 24, Math.PI, Math.PI), matrix: place(0, y - R * 0.285, z + R * 0.03, { sy: 0.8 }), color: '#ffffff' },
    slab(R * 0.5, R * 0.014, R * 0.01, 0, y - R * 0.375, z + R * 0.034, '#c9d3da'),
    ...[-2, -1, 0, 1, 2].map((i) => slab(R * 0.011, R * 0.16, R * 0.01, i * R * 0.09, y - R * 0.37, z + R * 0.033, '#d6dee3')),
  ], paint, false);
  // The two rows of teeth, each one white band with thin lines in it.
  const row = (yy, long, tall) => [
    { geometry: new THREE.CapsuleGeometry(tall / 2, long - tall, 4, 12), matrix: place(0, yy, z + R * 0.03, { rz: Math.PI / 2, sz: 0.3 }), color: '#ffffff' },
    ...[-2, -1, 0, 1, 2].map((n) => slab(R * 0.01, tall * 0.8, R * 0.01, n * R * 0.082, yy, z + R * 0.055, '#cfd9df')),
  ];
  const teeth = [...row(y - R * 0.3, R * 0.48, R * 0.13), ...row(y - R * 0.555, R * 0.4, R * 0.11)];
  f.wide = made([
    { geometry: new THREE.CircleGeometry(R * 0.3, 28), matrix: place(0, y - R * 0.43, z + R * 0.02, { sy: 0.74 }), color: '#7a1c18' },
    ...teeth,
  ], paint, false);
  // Cheeks that can puff out when her mouth is full.
  f.puff = [-1, 1].map((s) => {
    const m = made([ball(R * 0.2, 0, 0, 0, '#eba07f', { sz: 0.7 }, [0.95, 1.05], 14, 10)], paint, false);
    m.position.set(s * R * 0.5, y - R * 0.38, z - R * 0.2);
    m.visible = false;
    return m;
  });
  for (const piece of Object.values(f)) for (const one of [piece].flat()) skull.add(one);

  /* The hair. A cap always; the rest comes and goes. */
  const shade = [0.95, 1.5], hair = {};
  skull.add(made([{
    geometry: new THREE.SphereGeometry(R * 1.035, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.53),
    matrix: place(0, 0, -R * 0.02, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: LOCKS, shade: [0.9, 1.5],
  }], paint));
  const part = (key, parts) => { const m = made(parts, paint); hair[key] = m; skull.add(m); return m; };
  // The two halves of the fringe, each side of a parting.
  part('fringeL', [ball(R * 0.375, -R * 0.425, R * 0.575, R * 0.59, LOCKS, { sx: 1.25, sy: 0.6, sz: 0.5, rz: 0.5 }, shade)]);
  part('fringeR', [ball(R * 0.375, R * 0.425, R * 0.575, R * 0.59, LOCKS, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -0.5 }, shade)]);
  // Loose: a short bob, down to the jaw at each side.
  ['looseL', 'looseR'].forEach((key, i) => {
    const s = i ? 1 : -1;
    part(key, [
      ball(R * 0.34, s * R * 0.9, -R * 0.22, -R * 0.12, LOCKS, { sx: 0.72, sy: 1.75, rz: s * 0.1 }, shade),
      ball(R * 0.42, s * R * 0.5, -R * 0.28, -R * 0.62, LOCKS, { sy: 1.4 }, shade),
    ]);
  });
  // Neat: a bunch high at each side, with a bow.
  ['bunchL', 'bunchR'].forEach((key, i) => {
    const s = i ? 1 : -1;
    const m = part(key, [
      ball(R * 0.4, s * R * 0.3, R * 0.02, -R * 0.12, LOCKS, { sy: 1.3, rz: s * 0.35 }, shade, 18, 12),
      ball(R * 0.17, s * R * 0.02, R * 0.26, -R * 0.02, RIBBON, { sx: 0.7 }, [0.95, 1.05], 10, 8),
      { geometry: new THREE.ConeGeometry(R * 0.16, R * 0.34, 10), matrix: place(-s * R * 0.03, R * 0.5, 0, { rz: Math.PI + s * 0.45 }), color: RIBBON },
      { geometry: new THREE.ConeGeometry(R * 0.16, R * 0.34, 10), matrix: place(s * R * 0.22, R * 0.42, 0, { rz: Math.PI - s * 0.75 }), color: RIBBON },
    ]);
    m.position.set(s * R * 0.92, R * 0.36, 0);
  });
  // A mess: tufts that stand up every way, in five parts from her right side (0) over the top to her left (4).
  hair.tufts = [];
  const lay = [
    [[-104, 0.34, 0.1], [-88, 0.44, -0.2], [-72, 0.36, 0.2]],
    [[-60, 0.5, 0.05], [-46, 0.36, 0.3], [-34, 0.46, -0.1]],
    [[-20, 0.36, 0.25], [-4, 0.56, 0.05], [14, 0.4, 0.3]],
    [[30, 0.5, -0.05], [44, 0.36, 0.3], [58, 0.48, 0.1]],
    [[72, 0.38, 0.15], [90, 0.46, -0.1], [106, 0.34, 0.15]],
  ];
  lay.forEach((zone, k) => {
    const g = new THREE.Group();
    zone.forEach(([deg, long, z0], i) => {
      const a = (deg * Math.PI) / 180, lean = ((i % 2) ? -1 : 1) * 0.4;
      const m = made([
        { geometry: new THREE.ConeGeometry(R * 0.19, R * long * 1.5, 9), matrix: place(0, R * long * 0.6, 0, { sz: 0.7 }), color: LOCKS, shade: [0.95, 1.6] },
      ], paint);
      m.position.set(Math.sin(a) * R * 0.86, Math.cos(a) * R * 0.86, R * z0);
      m.userData.stands = -a + lean;
      m.userData.lies = -a - Math.sign(a || 1) * 1.45;
      g.add(m);
    });
    skull.add(g);
    hair.tufts[k] = g;
  });
  // Ends that hang over her forehead while it is a mess.
  hair.ends = [-1, 0, 1].map((i) => {
    const m = made([{ geometry: new THREE.ConeGeometry(R * 0.13, R * 0.46, 9), matrix: place(0, -R * 0.12, 0, { rz: Math.PI, sz: 0.5 }), color: LOCKS, shade }], paint, false);
    m.position.set(i * R * 0.34 + R * 0.05, R * 0.56, R * 0.79);
    m.rotation.set(-0.3, 0, i * 0.5 + 0.2);
    skull.add(m);
    return m;
  });
  return { skull, face: f, hair };
}

/**
 * How her hair is. `mess` is five numbers from her right side to her left (0
 * lies neat, 1 stands on end); `neat` is 0 for loose hair, 1 for two bunches
 * with bows.
 */
export function hairdo(one, mess, neat) {
  const { hair } = one;
  hair.tufts.forEach((g, k) => {
    const m = clamp(mess[k], 0, 1);
    g.visible = m > 0.02;
    for (const t of g.children) {
      t.scale.setScalar(0.25 + 0.75 * m);
      t.rotation.z = t.userData.lies + (t.userData.stands - t.userData.lies) * smooth(m);
    }
  });
  hair.ends.forEach((e, i) => { const m = clamp(mess[i + 1], 0, 1); e.visible = m > 0.05; e.scale.setScalar(Math.max(0.01, m)); });
  const n = clamp(neat, 0, 1.3);
  hair.bunchL.visible = hair.bunchR.visible = n > 0.02;
  hair.bunchL.scale.setScalar(Math.max(0.01, n)); hair.bunchR.scale.setScalar(Math.max(0.01, n));
  hair.looseL.visible = hair.looseR.visible = n < 0.5;
}

/** The girl. The same shape of answer as `person` gives, and `wear` and `hairdo` work on her. */
export function child() {
  const L = 0.3, T = 0.44, R = 0.33, SW = 0.17, A = 0.6;
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips);
  hips.add(body);
  const FROCK = '#f0567a', NIGHT = '#5b6fd6', PALE = '#cfd8ff';
  const worn = { day: [], night: [], towel: [], bath: [] };
  const on = (key, to, parts, shadow = true) => { const m = made(parts, paint, shadow); to.add(m); worn[key].push(m); };
  const both = (keys, to, parts) => { const m = made(parts, paint); to.add(m); for (const k of keys) worn[k].push(m); };

  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.085, 0, 0);
    both(['day', 'towel'], pivot, [pill(0.052, 0.15, 0, -0.14, 0, SKIN)]);
    on('day', pivot, [ball(0.075, 0, -L + 0.045, 0.03, '#fff3dc', { sy: 0.62, sz: 1.45 }), ball(0.024, 0, -L + 0.085, 0.07, RIBBON, {}, [1, 1], 8, 6)]);
    on('towel', pivot, [ball(0.068, 0, -L + 0.04, 0.03, SKIN, { sy: 0.6, sz: 1.45 })]);
    on('night', pivot, [pill(0.07, 0.13, 0, -0.125, 0, NIGHT), rimAt(0.073, 0.03, 0, -L + 0.085, PALE), ball(0.072, 0, -L + 0.04, 0.03, '#ffb3c4', { sy: 0.62, sz: 1.45 })]);
    hips.add(pivot);
    return pivot;
  });

  // Her frock, with a white collar and hem and a big button.
  on('day', body, [
    tube(0.135, 0.33, 0.34, 0, 0.06, 0, FROCK, {}, 30),
    tube(0.15, 0.135, 0.22, 0, 0.325, 0, FROCK),
    ball(0.155, 0, 0.425, 0, FROCK, { sy: 0.42 }, [0.84, 1.04], 18, 10),
    rimAt(0.325, 0.045, 0, -0.085, '#ffffff', 30), rimAt(0.141, 0.035, 0, 0.225, '#ffffff', 24),
    ...[-1, 1].map((s) => ball(0.075, s * 0.062, 0.425, 0.1, '#ffffff', { sy: 0.4, sz: 0.75, rz: -s * 0.35 }, [0.95, 1.05], 14, 8)),
  ]);
  // Her night suit, with a moon-coloured collar and stars that are dots.
  const spots = [[-0.07, 0.3], [0.075, 0.24], [-0.02, 0.17], [0.1, 0.09], [-0.1, 0.08], [0.02, 0.02]];
  on('night', body, [
    tube(0.15, 0.19, 0.44, 0, 0.2, 0, NIGHT, {}, 26),
    ball(0.155, 0, 0.425, 0, NIGHT, { sy: 0.42 }, [0.84, 1.04], 18, 10),
    rimAt(0.193, 0.03, 0, 0.0, PALE, 26),
    ...[-1, 1].map((s) => ball(0.075, s * 0.062, 0.425, 0.1, PALE, { sy: 0.4, sz: 0.75, rz: -s * 0.35 }, [0.95, 1.05], 14, 8)),
    ...spots.map(([x, yy]) => ball(0.02, x, yy, Math.sqrt(Math.max(0, (0.19 - 0.04 * (yy + 0.02) / 0.44) ** 2 - x * x)), '#ffe9a8', { sz: 0.5 }, [1, 1], 8, 6)),
  ]);
  // In the tub: shoulders; the foam hides the rest.
  on('bath', body, [tube(0.15, 0.15, 0.3, 0, 0.26, 0, SKIN), ball(0.16, 0, 0.415, 0, SKIN, { sy: 0.5 }, [0.9, 1.04], 18, 10)]);
  // The big towel, right round her from the neck to the shins, one edge over the other.
  on('towel', body, [
    tube(0.17, 0.27, 0.62, 0, 0.12, 0, TOWEL, {}, 28),
    ball(0.2, 0, 0.41, 0, TOWEL, { sy: 0.45 }, [0.88, 1.04], 20, 10),
    rimAt(0.268, 0.05, 0, -0.13, TOWEL_EDGE, 28), rimAt(0.258, 0.02, 0, -0.06, TOWEL_EDGE, 28),
    slab(0.05, 0.56, 0.02, 0.06, 0.12, 0.225, '#f2b01e', { rz: 0.16, rx: -0.16 }),
  ]);
  body.add(made([tube(R * 0.24, R * 0.27, 0.07, 0, T + 0.01, 0, SKIN, {}, 12, [0.8, 0.9])], paint));

  const head = new THREE.Group();
  head.position.set(0, T + 0.02, 0);
  body.add(head);
  const { skull, face: f, hair } = girlHead(R, paint);
  skull.position.y = R * 0.93;
  head.add(skull);
  // The towel over her head while she rubs her hair dry.
  const hood = made([
    { geometry: new THREE.SphereGeometry(R * 1.17, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.6), matrix: place(0, 0, -R * 0.03, { rx: -0.5 }), color: TOWEL, shade: [0.9, 1.05] },
    { geometry: new THREE.TorusGeometry(R * 1.115, R * 0.075, 8, 34), matrix: place(0, -R * 0.03, R * 0.0, { rx: -0.5 + Math.PI / 2 - 0.02 }), color: TOWEL_EDGE },
    ...[-1, 1].map((s) => ball(R * 0.3, s * R * 0.98, -R * 0.5, R * 0.05, TOWEL, { sx: 0.62, sy: 1.9, rz: s * 0.12 }, [0.9, 1.05], 16, 12)),
  ], paint);
  hood.visible = false;
  skull.add(hood);

  const a = A / 2, ar = 0.045;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + 0.01), T - 0.045, 0);
    shoulder.add(made([pill(ar, a - ar * 1.4, 0, -a / 2, 0, SKIN)], paint));
    on('day', shoulder, [ball(0.082, 0, -0.03, 0, FROCK, { sy: 0.95 }), rimAt(0.066, 0.028, 0, -0.1, '#ffffff', 16)]);
    on('night', shoulder, [pill(ar * 1.32, a - ar * 1.6, 0, -a / 2, 0, NIGHT)]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -a, 0);
    elbow.add(made([pill(ar * 0.94, a - ar * 1.4, 0, -a / 2, 0, SKIN), ball(0.07, 0, -a - 0.01, 0, SKIN, {}, [0.92, 1.04], 14, 10)], paint));
    on('night', elbow, [pill(ar * 1.28, a * 0.5, 0, -a * 0.36, 0, NIGHT), rimAt(ar * 1.34, 0.03, 0, -a * 0.76, PALE, 16)]);
    const hand = new THREE.Object3D();
    hand.position.set(0, -a - 0.01, 0);
    elbow.add(hand);
    // The muscle that comes up when she shows how strong she is.
    const muscle = made([ball(0.07, 0, 0, 0, SKIN, { sy: 1.15 }, [0.92, 1.06], 14, 10)], paint);
    muscle.position.set(0, -a * 0.62, 0);
    muscle.visible = false;
    shoulder.add(muscle);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, hand, muscle, s };
  });

  const who = {
    group, hips, body, head, skull, face: f, hair, arms, legs, skirt: null, paint, worn, hood,
    spec: { dress: 'girl' }, seed: 0.4, leg: L, torso: T, R, wide: SW, reach: A, upper: a,
    tall: L + T + 0.02 + R * 1.89, eyesHigh: L + T + 0.02 + R * 0.9, front: SW * 0.95,
    /** Where the middle of her mouth is, from the middle of her hips. */
    mouth: [0, T + 0.02 + R * (0.93 - 0.49), R * 0.92],
  };
  wear(who, 'day');
  look(who, 'open', 'smile');
  return who;
}

/** What she has on: 'day', 'night', 'bath' or 'towel'. */
export function wear(who, what) {
  for (const list of Object.values(who.worn)) for (const m of list) m.visible = false;
  for (const m of who.worn[what]) m.visible = true;
}

/** Her face as the hand mirror shows it: her head again, small and nearly flat. */
export function mirrored(size) {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
  const one = girlHead(size, paint);
  one.skull.traverse((o) => { if (o.isMesh) o.userData.castShadow = false; });
  hairdo(one, [0, 0, 0, 0, 0], 1);
  return one;
}
