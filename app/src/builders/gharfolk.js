/**
 * The people of the "types of houses" walk (gharsair.js), made like soft toys.
 *
 * Two sizes of people, one hand:
 *
 *   person()   a figure with legs that swing from the hip and arms with an
 *              elbow: the child who goes from house to house with a small
 *              backpack, and the man who carries the tent. The way they are
 *              made and moved is that of the festivals and family lessons.
 *   peg()      a little peg doll, a body, a round smiling head and one arm
 *              that waves: the families who live in the houses.
 *
 * Registers nothing; gharsair.js and gharghar.js use it.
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

  // A flat mouth stands off the chin when the head is seen from the side: lay each one round the head.
  for (const mouth of [f.smile, f.laugh, f.oh]) {
    const p = mouth.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i), up = p.getY(i) / 0.96, off = p.getZ(i) - z;
      p.setZ(i, Math.sqrt(Math.max(0, r * r - x * x - up * up)) * 0.95 + off * 0.9 - r * 0.004);
    }
    p.needsUpdate = true;
  }

  const always = [-1, 1].map((s) => ball(r * 0.12, s * wide * 1.72, y - r * 0.27, z - r * 0.17, '#f2907e', { sz: 0.4 }, [1, 1], 12, 8));
  if (nose) always.push(ball(r * 0.055, 0, y - r * 0.13, z + r * 0.055, nose, { sy: 0.8 }, [0.92, 1.02], 10, 8));
  if (bindi) always.push(ball(r * 0.05, 0, y + r * 0.4, r * 0.895, bindi, { sz: 0.45 }, [1, 1], 10, 8));
  if (moustache) {
    const big = moustache.big ? 1.3 : 0.85;
    for (const s of [-1, 1]) {
      always.push(ball(r * 0.1 * big, s * r * 0.12 * big, y - r * 0.235, z + r * 0.045, moustache.color, { sx: 1.55, sy: 0.55, sz: 0.5, rz: -s * (moustache.big ? 0.42 : 0.2) }, [0.94, 1.04], 12, 8));
    }
  }
  if (brows) {
    for (const s of [-1, 1]) always.push(slab(r * 0.2, r * 0.045, r * 0.03, s * wide, y + r * 0.245, z + r * 0.0, brows, { rz: -s * 0.14 }));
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

/** Show one face: which eyes ('open', 'happy', 'shut'), which mouth ('smile', 'laugh', 'oh'). */
export function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh']) f[m].visible = m === mouth;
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

function hairOf(style, R, color) {
  const cap = (back = -0.42, reach = 0.53, grow = 1.035) => ({
    geometry: new THREE.SphereGeometry(R * grow, 28, 14, 0, Math.PI * 2, 0, Math.PI * reach),
    matrix: place(0, 0, -R * 0.02, { rx: back, sy: 0.97, sz: 0.97 }), color, shade: [0.9, 1.5],
  });
  const parts = [];
  if (style === 'short') {
    // A man's hair: short, brushed to one side.
    parts.push(cap(-0.36, 0.5));
    parts.push(ball(R * 0.5, -R * 0.16, R * 0.62, R * 0.5, color, { sx: 1.5, sy: 0.5, sz: 0.55, rz: 0.2 }, [0.95, 1.5]));
  } else if (style === 'boy') {
    // Short, brushed to one side, a tuft at the crown.
    parts.push(cap());
    parts.push(ball(R * 0.5, -R * 0.175, R * 0.625, R * 0.525, color, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }, [0.95, 1.5]));
    parts.push({ geometry: new THREE.ConeGeometry(R * 0.175, R * 0.4, 8), matrix: place(R * 0.15, R * 1.025, -R * 0.1, { rz: -0.5 }), color, shade: [1, 1.5] });
  }
  return parts;
}

/* --------------------------------------------------------------- people -- */

/**
 * One of the family. Its group's place is the ground under its feet and it
 * faces +z. Everything is in metres as it stands.
 *
 * @param {object} spec  one of FOLK in parivar-plan.js: `leg`, `torso`,
 *   `head` (its half-width), `wide` (half the shoulders), `arm`, `dress`,
 *   `hair`, the colours `skin`, `locks`, `top`, `bottom`, `trim`, `shoe`,
 *   and what is on the face
 */
export function person(spec) {
  const { leg: L, torso: T, head: R, wide: SW, arm: A, dress, skin } = spec;
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips);
  hips.add(body);
  const top = spec.top, low = spec.bottom ?? spec.top, trim = spec.trim ?? '#ffffff';
  const waist = SW * 0.86;

  // Legs: each swings from the hip. What is on them goes by the clothes.
  const legColor = dress === 'shirt' ? low : skin;
  const lr = 0.036 + L * 0.03;
  const hw = Math.max(lr + 0.012, SW * 0.47);
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * hw, 0, 0);
    const parts = [pill(lr, Math.max(0.01, L - lr * 2 - 0.04), 0, -(L - 0.03) / 2, 0, legColor)];
    parts.push(ball(0.05 + L * 0.03, 0, -L + 0.036, 0.026, spec.shoe ?? '#8a5230', { sy: 0.62, sz: 1.45 }));
    if (dress === 'tee') parts.push(tube(lr + 0.022, lr + 0.03, L * 0.42, 0, -L * 0.2, 0, low, {}, 16));
    pivot.add(made(parts, paint));
    hips.add(pivot);
    return pivot;
  });

  // The clothes on the body, from the hips up.
  const cloth = [];
  if (dress === 'shirt') {
    cloth.push(tube(SW * 0.96, waist * 1.02, T + 0.03, 0, T / 2 - 0.02, 0, top));
    cloth.push(ball(SW * 0.96, 0, T * 0.985, 0, top, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    cloth.push(rim(waist * 1.04, 0.045, 0, -0.01, 0, '#4a3324'));
    for (const s of [-1, 1]) cloth.push(slab(SW * 0.36, 0.05, 0.02, s * SW * 0.24, T * 0.96, SW * 0.74, trim, { rz: s * 0.5, rx: -0.5 }));
    for (let i = 0; i < 3; i += 1) cloth.push(ball(0.014, 0, T * (0.3 + 0.2 * i), SW * 0.97 + 0.004, trim, {}, [1, 1], 8, 6));
  } else if (dress === 'tee') {
    cloth.push(tube(SW * 0.95, SW * 0.99, T + 0.02, 0, T / 2 - 0.01, 0, top));
    cloth.push(ball(SW * 0.95, 0, T * 0.985, 0, top, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    cloth.push(rim(SW * 0.985, T * 0.16, 0, T * 0.5, 0, trim), rim(SW * 1.0, T * 0.2, 0, T * 0.03, 0, low));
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
  skull.add(made(hairOf(spec.hair, R, spec.locks), paint));
  const f = face(R, paint, spec);
  Object.values(f).forEach((piece) => skull.add(piece));

  // Arms: a sleeve to the elbow, a forearm and a hand.
  const a = A / 2, ar = 0.03 + A * 0.022;
  const sleeve = top;
  const cuff = skin;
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
    group, hips, body, head, skull, face: f, arms, legs, paint,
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

/** Give back everything a person was made of. */
export function unmake(who) {
  who.group.removeFromParent();
  who.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  who.paint.dispose();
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
 * arm as it is (0) to the place (1).
 */
export function armTo(who, i, x, y, z, much = 1) {
  if (much <= 0) return;
  const arm = who.arms[i], a = who.upper, b = who.upper;
  D.set(x, y, z).sub(arm.shoulder.position);
  const far = clamp(D.length(), 0.02, (a + b) * 0.995);
  D.normalize();
  const bend = Math.acos(clamp(far / (a + b), -1, 1));
  // Which way the elbow goes: down, out and a little back, squared to the line of the arm.
  P.set(arm.s * 0.55, -0.75, -0.4);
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
  if (who.fingers && much > 0.3) who.fingers[i].visible = true;
  armTo(who, i, arm.shoulder.position.x + arm.s * A * (0.42 + 0.14 * to), arm.shoulder.position.y + A * 0.62, A * 0.2, much);
  who.body.rotation.z += -arm.s * 0.04 * smooth(much);
}

/** Clapping in front of the chest: apart slowly, together quickly. */
export function clap(who, t, much = 1, beats = 2.4) {
  const apart = Math.abs(Math.sin(t * Math.PI * beats)) ** 0.6;
  const y = who.torso * 0.62, z = who.front + who.reach * 0.3;
  armTo(who, 0, -who.reach * (0.03 + 0.2 * apart), y, z, much);
  armTo(who, 1, who.reach * (0.03 + 0.2 * apart), y, z, much);
}

/** An arm held out, open, towards something at the figure's side: "come and see". */
export function show(who, i, much = 1, forward = 0.2) {
  const arm = who.arms[i], A = who.reach;
  armTo(who, i, arm.shoulder.position.x + arm.s * A * 0.82, arm.shoulder.position.y - A * 0.1, A * forward, much);
}

/** Both arms up and out: hurray. */
export function cheer(who, t, much = 1) {
  const A = who.reach;
  for (let i = 0; i < 2; i += 1) {
    const arm = who.arms[i];
    armTo(who, i, arm.shoulder.position.x + arm.s * A * (0.5 + 0.05 * Math.sin(t * 7 + i)), arm.shoulder.position.y + A * 0.74, A * 0.12, much);
  }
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


/** Thumbs up: the fist held up in front of the shoulder. The thumb itself is `who.thumbs[i]`. */
export function thumbUp(who, i, much = 1) {
  const arm = who.arms[i], A = who.reach;
  armTo(who, i, arm.shoulder.position.x + arm.s * A * 0.42, arm.shoulder.position.y + A * 0.1, A * 0.62, much);
  who.thumbs[i].visible = much > 0.4;
}

/** For each hand a thumb that stands straight up and five open fingers, both put away until they are wanted (`who.thumbs`, `who.fingers`). */
export function thumbs(who) {
  who.thumbs = who.arms.map((arm) => {
    const thumb = made([pill(0.026, 0.07, 0, 0.075, 0.01, who.spec.skin)], who.paint);
    thumb.visible = false;
    arm.hand.add(thumb);
    return thumb;
  });
  who.fingers = who.arms.map((arm) => {
    const r = 0.026;
    const open = made([-1.5, -0.5, 0.5, 1.5].map((f) => pill(r * 0.62, 0.05, f * r * 1.15, -0.062 + Math.abs(f) * 0.006, 0, who.spec.skin, { rz: f * 0.16 }))
      .concat(pill(r * 0.62, 0.035, -arm.s * 0.056, -0.012, 0.008, who.spec.skin, { rz: -arm.s * 1.0 })), who.paint);
    open.visible = false;
    arm.hand.add(open);
    return open;
  });
  return who;
}

/** Keep the thumbs upright whatever the arm does. */
export function thumbsStand(who) {
  who.group.updateWorldMatrix(true, true);
  for (const thumb of who.thumbs) {
    if (!thumb.visible) continue;
    thumb.parent.getWorldQuaternion(Q);
    thumb.quaternion.copy(Q.invert());
  }
}

/** A small backpack: the bag behind, a pocket, and two straps over the shoulders in front. */
export function backpack(who, color = '#e4572e', trim = '#ffd166') {
  const { torso: T, wide: SW } = who;
  const parts = [
    { geometry: new THREE.CapsuleGeometry(T * 0.34, T * 0.34, 5, 14), matrix: place(0, T * 0.56, -SW * 1.35, { sx: 1.15, sz: 0.72 }), color, shade: [0.86, 1.05] },
    ball(T * 0.24, 0, T * 0.4, -SW * 1.35 - T * 0.2, trim, { sy: 0.85, sz: 0.5 }),
    { geometry: new THREE.TorusGeometry(T * 0.09, 0.012, 6, 12), matrix: place(0, T * 1.08, -SW * 1.25), color: trim },
  ];
  for (const s of [-1, 1]) {
    parts.push(slab(0.034, T * 0.6, 0.02, s * SW * 0.68, T * 0.66, SW * 0.86, color, { rx: -0.08 }));
    parts.push(slab(0.044, 0.02, SW * 1.7, s * SW * 0.6, T * 1.05, 0, color));
  }
  const bag = made(parts, who.paint);
  who.body.add(bag);
  return bag;
}

/* ------------------------------------------------------------- peg dolls -- */

const PEG = {
  man: { tall: 1, top: '#2f7ed8', hair: 'short', moustache: true },
  woman: { tall: 0.94, top: '#e0457b', hair: 'bun' },
  girl: { tall: 0.72, top: '#f4b81f', hair: 'bunches' },
  boy: { tall: 0.7, top: '#43a86b', hair: 'short' },
  gran: { tall: 0.86, top: '#8b6fd0', hair: 'bun', grey: true },
  snow: { tall: 0.8, top: '#d9643a', hair: 'hood' },
};

/**
 * A little peg doll `size` metres tall if it were the man (the others are
 * shorter), its foot at its own zero, facing +z. `wave(t, much)` lifts its
 * arm and waves it, and rocks the doll a little.
 */
export function peg(kind, size, paint, top) {
  const spec = PEG[kind], k = size * spec.tall;
  const skin = kind === 'gran' ? '#d59a6c' : '#c98855', dark = spec.grey ? '#e9e6e2' : '#2e1d16';
  const coat = top ?? spec.top;
  const R = 0.255, hy = 0.74;
  const parts = [
    tube(0.17, 0.235, 0.46, 0, 0.23, 0, coat, {}, 16),
    ball(0.17, 0, 0.46, 0, coat, { sy: 0.6 }, [0.9, 1.04], 14, 8),
    ball(R, 0, hy, 0, skin, { sy: 0.97 }, [0.9, 1.05], 18, 14),
  ];
  const face = R * 0.93;
  for (const s of [-1, 1]) {
    parts.push(ball(R * 0.13, s * R * 0.36, hy + R * 0.04, face * 0.98, '#22140e', { sz: 0.5 }, [1, 1], 10, 8));
    parts.push(ball(R * 0.045, s * R * 0.36 + R * 0.05, hy + R * 0.1, face + R * 0.09, '#ffffff', {}, [1, 1], 6, 5));
    parts.push(ball(R * 0.14, s * R * 0.62, hy - R * 0.22, face * 0.8, '#f2907e', { sz: 0.45 }, [1, 1], 10, 6));
  }
  parts.push({ geometry: new THREE.TorusGeometry(R * 0.26, R * 0.05, 6, 14, Math.PI), matrix: place(0, hy - R * 0.2, face + R * 0.02, { rz: Math.PI }), color: '#8a2a1c' });
  if (spec.moustache) for (const s of [-1, 1]) parts.push(ball(R * 0.13, s * R * 0.13, hy - R * 0.14, face + R * 0.05, dark, { sx: 1.4, sy: 0.5, sz: 0.5, rz: -s * 0.25 }, [1, 1], 8, 6));
  if (kind === 'woman') parts.push(ball(R * 0.06, 0, hy + R * 0.36, face * 0.97, '#c81e3a', {}, [1, 1], 8, 6));
  if (spec.hair === 'hood') {
    // A hood with a thick soft edge of fur round the face.
    parts.push({ geometry: new THREE.SphereGeometry(R * 1.12, 18, 14), matrix: place(0, hy, -R * 0.22), color: coat, shade: [0.9, 1.04] });
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      parts.push(ball(R * 0.24, Math.cos(a) * R * 0.98, hy + Math.sin(a) * R * 0.98, R * 0.34, i % 2 ? '#fff4e2' : '#efdcc0', {}, [0.95, 1.05], 8, 6));
    }
  } else {
    parts.push({ geometry: new THREE.SphereGeometry(R * 1.05, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), matrix: place(0, hy, -R * 0.03, { rx: -0.45 }), color: dark, shade: [0.95, 1.3] });
    if (spec.hair === 'bun') parts.push(ball(R * 0.42, 0, hy + R * 0.95, -R * 0.3, dark, {}, [0.95, 1.3], 12, 8));
    if (spec.hair === 'bunches') for (const s of [-1, 1]) parts.push(ball(R * 0.36, s * R * 1.08, hy + R * 0.34, -R * 0.1, dark, {}, [0.95, 1.3], 10, 8));
  }
  // The arm that stays down.
  parts.push(pill(0.05, 0.2, -0.2, 0.36, 0.05, coat, { rz: -0.35 }), ball(0.055, -0.245, 0.24, 0.06, skin, {}, [1, 1], 8, 6));

  const group = new THREE.Group();
  group.scale.setScalar(k);
  group.add(made(parts, paint));
  const arm = new THREE.Group();
  arm.position.set(0.17, 0.46, 0.04);
  arm.add(made([pill(0.05, 0.22, 0, 0.14, 0, coat), ball(0.07, 0, 0.32, 0, skin, {}, [1, 1], 10, 8)], paint));
  group.add(arm);
  const seed = spec.tall * 9;
  return {
    group,
    size: k,
    wave(t, much = 1) {
      const m = smooth(much);
      arm.rotation.set(0.1, 0, -(2.6 - 1.9 * m) + 0.38 * Math.sin(t * 8 + seed) * m);
      group.rotation.z = 0.05 * Math.sin(t * 3.4 + seed) * (0.3 + 0.7 * m);
    },
  };
}
