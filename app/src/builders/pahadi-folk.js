/**
 * Jack and Jill, made like two soft toys: a big round head with bright eyes
 * and a real smile, a small body in plain bright clothes. Jack has shorts and
 * a T-shirt; Jill a frock and two plaits that swing.
 *
 * Arms have a shoulder and an elbow, legs a hip, a knee and an ankle, and
 * both are worked out from where the hand or the foot is wanted (`armTo`,
 * `stepTo`), so feet stay on the ground of a slope and the two can climb,
 * sit, curl up and roll.
 *
 * The figure style and much of the face, hair and arm code are copied from
 * the family of the "my family" lesson (parivar-folk.js), so that neither
 * lesson can disturb the other.
 *
 * Registers nothing; pahadinatak.js uses it.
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

/** A face's pieces, each its own mesh so it can be shown or hidden. `r` is the head's half-width. */
function face(r, paint, { brows }) {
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
  // Screwed-up eyes, > and <: "ow!", in a funny picture's way.
  f.squeeze = made([-1, 1].flatMap((s) => [1, -1].map((v) => slab(r * 0.24, r * 0.05, r * 0.03, s * wide, y + v * r * 0.05, z + r * 0.035, INK, { rz: s * v * 0.42 }))), paint, false);
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], paint, false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], paint, false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(r * 0.11, 18), matrix: place(0, y - r * 0.42, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }], paint, false);

  // "Ow!": a small wobbly open mouth.
  f.ow = made([{ geometry: new THREE.CircleGeometry(r * 0.15, 20), matrix: place(0, y - r * 0.42, z + r * 0.02, { sx: 1.25, sy: 0.72 }), color: '#6a1814' }], paint, false);

  const always = [-1, 1].map((s) => ball(r * 0.12, s * wide * 1.72, y - r * 0.27, z - r * 0.17, '#f2907e', { sz: 0.4 }, [1, 1], 12, 8));
  if (brows) {
    for (const s of [-1, 1]) always.push(slab(r * 0.2, r * 0.045, r * 0.03, s * wide, y + r * 0.27, z - r * 0.01, brows, { rz: -s * 0.2 }));
  }
  f.always = made(always, paint, false);
  return f;
}

/** Show one face: which eyes ('open', 'happy', 'shut', 'squeeze'), which mouth ('smile', 'laugh', 'oh', 'ow'). */
export function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut', 'squeeze']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh', 'ow']) f[m].visible = m === mouth;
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

/** A plait: a string of beads of hair from `from` to `to`, a ribbon at its end. */
function plait(from, to, thick, color, ribbon, beads = 5) {
  const parts = [];
  for (let i = 0; i < beads; i += 1) {
    const k = i / (beads - 1);
    parts.push(ball(thick * (1 - 0.28 * k), from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k, color, { sy: 1.12 }, [0.85, 1.5], 12, 8));
  }
  if (ribbon) {
    parts.push(ball(thick * 0.62, to[0], to[1] - thick * 0.9, to[2], ribbon, {}, [0.95, 1.05], 10, 8));
    parts.push({ geometry: new THREE.ConeGeometry(thick * 0.6, thick * 1.5, 8), matrix: place(to[0], to[1] - thick * 2.0, to[2]), color, shade: [0.9, 1.4] });
  }
  return parts;
}

const hairCap = (R, color) => ({
  geometry: new THREE.SphereGeometry(R * 1.035, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.53),
  matrix: place(0, 0, -R * 0.02, { rx: -0.5, sy: 0.97, sz: 0.97 }), color, shade: [0.9, 1.5],
});
function hairOf(girl, R, color) {
  if (girl) {
    const fringe = (s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, color, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]);
    return [hairCap(R, color), fringe(-1), fringe(1)];
  }
  return [
    hairCap(R, color),
    ball(R * 0.5, -R * 0.175, R * 0.625, R * 0.525, color, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }, [0.95, 1.5]),
    { geometry: new THREE.ConeGeometry(R * 0.175, R * 0.4, 8), matrix: place(R * 0.15, R * 1.025, -R * 0.1, { rz: -0.5 }), color, shade: [1, 1.5] },
  ];
}

/* ------------------------------------------------------------- children -- */

/**
 * One child. Its group's place is the ground under its feet and it faces +z.
 *
 * @param {object} spec `leg`, `torso`, `head` (half its width), `wide` (half
 *   the shoulders), `arm`, `girl`, and the colours `skin`, `locks`, `top`,
 *   `bottom`, `trim`, `ribbon`, `shoe`
 */
export function child(spec) {
  const { leg: L, torso: T, head: R, wide: SW, arm: A, skin, girl } = spec;
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  group.rotation.order = 'YXZ';
  hips.position.y = L;
  group.add(hips);
  hips.add(body);
  const { top, bottom: low, trim } = spec;

  // Legs: a thigh from the hip, a shin from the knee, a shoe that stays flat on the ground.
  const lr = 0.036 + L * 0.03, hw = Math.max(lr + 0.012, SW * 0.47), half = L / 2;
  const legs = [-1, 1].map((s) => {
    const thigh = new THREE.Group(), shin = new THREE.Group(), foot = new THREE.Group();
    thigh.position.set(s * hw, 0, 0);
    const upper = [pill(lr * 1.03, half - lr * 0.7, 0, -half / 2, 0, skin)];
    if (!girl) upper.push(tube(lr + 0.02, lr + 0.03, half * 1.02, 0, -half * 0.45, 0, low, {}, 16));
    thigh.add(made(upper, paint));
    shin.position.y = -half;
    shin.add(made([pill(lr * 0.95, half - lr * 1.6, 0, -half / 2 + 0.012, 0, skin), rim(lr * 1.06, 0.04, 0, -half + 0.085, 0, '#ffffff', 14)], paint));
    foot.position.y = -half + 0.04;
    foot.add(made([ball(0.05 + L * 0.03, 0, -0.004, 0.026, spec.shoe, { sy: 0.62, sz: 1.45 })], paint));
    shin.add(foot);
    thigh.add(shin);
    hips.add(thigh);
    return { thigh, shin, foot, x: s * hw };
  });

  const cloth = [];
  const waist = SW * 0.86;
  if (girl) {
    cloth.push(tube(waist * 0.85, SW * 1.85, T * 0.75, 0, T * 0.14, 0, top, {}, 26));
    cloth.push(tube(SW * 0.84, waist * 0.85, T * 0.5, 0, T * 0.74, 0, top));
    cloth.push(ball(SW * 0.86, 0, T * 0.97, 0, top, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    cloth.push(rim(SW * 1.83, 0.045, 0, -T * 0.21, 0, trim, 26), rim(waist * 0.88, 0.035, 0, T * 0.5, 0, trim));
  } else {
    cloth.push(tube(SW * 0.95, SW * 0.99, T + 0.02, 0, T / 2 - 0.01, 0, top));
    cloth.push(ball(SW * 0.95, 0, T * 0.985, 0, top, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    cloth.push(rim(SW * 0.985, T * 0.15, 0, T * 0.52, 0, trim), rim(SW * 1.0, T * 0.22, 0, T * 0.02, 0, low));
  }
  cloth.push(tube(R * 0.26, R * 0.29, 0.07, 0, T + 0.01, 0, skin, {}, 12, [0.8, 0.9]));
  body.add(made(cloth, paint));

  const head = new THREE.Group();
  head.position.set(0, T + 0.02, 0);
  body.add(head);
  const skull = new THREE.Group();
  skull.position.y = R * 0.93;
  head.add(skull);
  skull.add(made([
    ball(R, 0, 0, 0, skin, { sy: 0.96, sz: 0.95 }, [0.86, 1.06], 32, 22),
    ...[-1, 1].map((s) => ball(R * 0.21, s * R * 0.98, -R * 0.075, 0, skin, { sx: 0.6 }, [0.9, 1.04], 12, 8)),
  ], paint));
  skull.add(made(hairOf(girl, R, spec.locks), paint));
  const f = face(R, paint, { brows: spec.locks });
  Object.values(f).forEach((piece) => skull.add(piece));

  // Jill's plaits: each hangs from behind an ear and can fly out.
  const plaits = girl ? [-1, 1].map((s) => {
    const p = new THREE.Group();
    p.position.set(s * R * 0.98, -R * 0.2, -R * 0.12);
    p.add(made(plait([0, 0, 0], [s * R * 0.2, -R * 1.25, R * 0.2], R * 0.23, spec.locks, spec.ribbon), paint));
    skull.add(p);
    return p;
  }) : [];

  const a = A / 2, ar = 0.03 + A * 0.022;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + ar * 0.35), T - ar * 1.05, 0);
    const upper = [pill(ar * 1.12, Math.max(0.01, a - ar * 1.6), 0, -a / 2, 0, girl ? skin : top)];
    if (girl) upper.push(ball(ar * 1.75, 0, -ar * 0.5, 0, top, { sy: 0.8 }));
    shoulder.add(made(upper, paint));
    const elbow = new THREE.Group();
    elbow.position.set(0, -a, 0);
    elbow.add(made([pill(ar, Math.max(0.01, a - ar * 1.6), 0, -a / 2, 0, skin), ball(ar * 1.42, 0, -a - ar * 0.2, 0, skin, {}, [0.9, 1.04], 12, 10)], paint));
    const hand = new THREE.Object3D();
    hand.position.set(0, -a - ar * 0.2, 0);
    elbow.add(hand);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, hand, s };
  });

  const who = {
    group, hips, body, head, skull, face: f, arms, legs, plaits, paint, spec, seed: spec.seed ?? 0,
    leg: L, torso: T, R, wide: SW, reach: A, upper: a, half,
    eyesHigh: L + T + 0.02 + R * 0.9, front: SW * 0.95,
    tall: L + T + 0.02 + R * 1.89,
  };
  look(who, 'open', 'smile');
  return who;
}

/** Give back everything a child was made of. */
export function unmake(who) {
  who.group.removeFromParent();
  who.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  who.paint.dispose();
}

/* ---------------------------------------------------------------- poses -- */

/** Standing straight, arms down. Each act then moves what it needs. */
export function rest(who) {
  who.group.visible = true;
  who.group.position.set(0, 0, 0);
  who.group.rotation.set(0, 0, 0);
  who.hips.position.set(0, who.leg, 0);
  who.hips.rotation.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0);
  for (const leg of who.legs) { leg.thigh.rotation.set(0, 0, 0); leg.shin.rotation.set(0, 0, 0); leg.foot.rotation.set(0, 0, 0); }
  who.plaits.forEach((p) => p.rotation.set(0, 0, 0));
  who.arms.forEach((arm) => { arm.shoulder.rotation.set(0, 0, arm.s * 0.16); arm.elbow.rotation.set(-0.18, 0, 0); });
  gaze(who, 0, 0);
}

/** Put a foot at a place seen from the hips: `f` in front, `y` up (so below is minus). The knee bends forwards. */
export function stepTo(who, i, f, y) {
  const leg = who.legs[i], far = clamp(Math.hypot(f, y), who.leg * 0.35, who.leg * 0.999);
  const aim = -Math.atan2(f, -y), bend = Math.acos(far / who.leg);
  leg.thigh.rotation.x = aim - bend;
  leg.shin.rotation.x = 2 * bend;
  leg.foot.rotation.x = -(aim + bend);
}

/** Sitting like a doll, the legs straight out in front. `much` is 0 standing to 1 sat. */
export function sit(who, much = 1) {
  const k = smooth(much), low = 0.075;
  who.hips.position.y += (low - who.hips.position.y) * k;
  who.legs.forEach((leg, i) => {
    leg.thigh.rotation.x += (-(Math.PI / 2 - 0.05) - leg.thigh.rotation.x) * k;
    leg.thigh.rotation.y = (i ? 1 : -1) * 0.24 * k;
    leg.shin.rotation.x *= 1 - k;
    leg.foot.rotation.x *= 1 - k;
  });
}

/** Curled up like a ball, to roll. */
export function curl(who, much = 1) {
  const k = smooth(much);
  for (const leg of who.legs) {
    leg.thigh.rotation.x += (-1.75 - leg.thigh.rotation.x) * k;
    leg.thigh.rotation.y *= 1 - k;
    leg.shin.rotation.x += (1.7 - leg.shin.rotation.x) * k;
    leg.foot.rotation.x *= 1 - k;
  }
  who.body.rotation.x += (0.42 - who.body.rotation.x) * k;
  who.head.rotation.x += (0.32 - who.head.rotation.x) * k;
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
  armTo(who, i, arm.shoulder.position.x + arm.s * A * (0.66 + 0.13 * to), arm.shoulder.position.y + A * (0.56 - 0.05 * to), A * 0.2, much);
  who.body.rotation.z += -arm.s * 0.04 * smooth(much);
}

/** Clapping in front of the chest: apart slowly, together quickly. */
export function clap(who, t, much = 1, beats = 2.4) {
  const apart = Math.abs(Math.sin(t * Math.PI * beats)) ** 0.6;
  const y = who.torso * 0.62, z = who.front + who.reach * 0.3;
  armTo(who, 0, -who.reach * (0.03 + 0.2 * apart), y, z, much);
  armTo(who, 1, who.reach * (0.03 + 0.2 * apart), y, z, much);
}
