/**
 * Mummy, Papa and their boy, made like a set of soft toys, for the home
 * safety lesson (surakshaplay.js).
 *
 * The lesson had two photographed people whose faces could not move, and
 * they looked stern. These are built the way the people of the "people at
 * work" lesson are (jobs-folk.js, from which this is copied: that file is
 * another lesson's and is not touched): a big round head with bright eyes and
 * a real smile, a small body in plain clothes, knees and elbows. A hand or
 * a foot is put where it is wanted (`reachFor`, `footTo`) and the joints
 * between are worked out. One mesh a person.
 *
 * Registers nothing.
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
const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.06], across = 10, up = 7) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 18, shade = [0.84, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
const rim = (r, long, x, y, z, color, sides = 18) => ({ geometry: new THREE.CylinderGeometry(r, r, long, sides, 1, true), matrix: place(x, y, z), color, shade: [0.95, 1.04] });
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.86, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 3, 9), matrix: place(x, y, z, turn), color, shade });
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
    geometry: new THREE.TorusGeometry(r * 0.125, r * 0.032, 4, 10, Math.PI),
    matrix: place(s * wide, y + lift, z + r * 0.035),
    color: INK,
  });
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(r * 0.2, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1], 14, 8)), paint, false));
  f.open.userData.middles = made([-1, 1].flatMap((s) => [
    ball(r * 0.125, s * wide * 0.96, y - r * 0.015, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1], 12, 7),
    ball(r * 0.042, s * wide * 0.96 + r * 0.045, y + r * 0.04, z + r * 0.075, '#ffffff', {}, [1, 1], 6, 4),
  ]), paint, false);
  f.open.add(f.open.userData.middles);
  f.open.userData.reach = r * 0.065;
  // Laughing eyes: two arcs, like little hills. A blink: two short lines.
  f.happy = made([-1, 1].map((s) => arc(s, -r * 0.05)), paint, false);
  f.shut = made([-1, 1].map((s) => slab(r * 0.26, r * 0.045, r * 0.03, s * wide, y - r * 0.02, z + r * 0.035, INK)), paint, false);
  // The mouths lean back with the curve of the chin, or from the side they stand out from the face.
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 5, 14, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.035, { rx: 0.42, rz: Math.PI }), color: '#8a2a1c' }], paint, false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.045, { rx: 0.42 }), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z - r * 0.01, { rx: 0.42, sy: 0.55 }), color: '#f27a84' },
  ], paint, false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(r * 0.11, 18), matrix: place(0, y - r * 0.42, z - r * 0.01, { rx: 0.5, sy: 1.15 }), color: '#6a1814' }], paint, false);

  // A mouth that minds what it is doing: short and nearly straight.
  f.calm = made([slab(r * 0.24, r * 0.045, r * 0.03, 0, y - r * 0.4, z + r * 0.0, '#8a2a1c', { rx: 0.42 })], paint, false);

  const always = [-1, 1].map((s) => ball(r * 0.12, s * wide * 1.72, y - r * 0.27, z - r * 0.17, '#f2907e', { sz: 0.4 }, [1, 1], 10, 6));
  if (nose) always.push(ball(r * 0.055, 0, y - r * 0.13, z + r * 0.055, nose, { sy: 0.8 }, [0.92, 1.02], 8, 6));
  if (bindi) always.push(ball(r * 0.05, 0, y + r * 0.4, r * 0.895, bindi, { sz: 0.45 }, [1, 1], 8, 5));
  if (moustache) {
    const big = moustache.big ? 1.3 : 1;
    for (const s of [-1, 1]) {
      always.push(ball(r * 0.1 * big, s * r * 0.12 * big, y - r * 0.235, z + r * 0.045, moustache.color, { sx: 1.55, sy: 0.55, sz: 0.5, rz: -s * (moustache.big ? 0.42 : 0.2) }, [0.94, 1.04], 10, 6));
    }
  }
  if (brows) {
    for (const s of [-1, 1]) always.push(slab(r * 0.2, r * 0.045, r * 0.03, s * wide, y + r * 0.245, z + r * 0.0, brows, { rz: -s * 0.13 }));
  }
  if (glasses) {
    for (const s of [-1, 1]) {
      always.push({ geometry: new THREE.TorusGeometry(r * 0.215, r * 0.022, 4, 18), matrix: place(s * wide, y, z + r * 0.045), color: glasses });
      always.push(slab(r * 0.22, r * 0.03, r * 0.025, s * r * 0.74, y + r * 0.03, z - r * 0.11, glasses, { ry: s * 1.0 }));
    }
    always.push(slab(r * 0.32, r * 0.03, r * 0.025, 0, y + r * 0.04, z + r * 0.07, glasses));
  }
  f.always = made(always, paint, false);
  return f;
}

/** Show one face: which eyes ('open', 'happy', 'shut'), which mouth ('smile', 'laugh', 'oh', 'calm'). */
export function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh', 'calm']) f[m].visible = m === mouth;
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
    geometry: new THREE.SphereGeometry(R * grow, 22, 9, 0, Math.PI * 2, 0, Math.PI * reach),
    matrix: place(0, 0, -R * 0.02, { rx: back, sy: 0.97, sz: 0.97 }), color, shade: [0.9, 1.5],
  });
  const fringe = (s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, color, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]);
  const parts = [];
  if (style === 'bun') {
    // Parted in the middle and drawn back into a bun that shows over the top of the head.
    parts.push(cap(-0.5), fringe(-1), fringe(1));
    parts.push(ball(R * 0.44, 0, R * 0.86, -R * 0.42, color, { sy: 0.9 }, [0.88, 1.5], 14, 9));
    if (ribbon) parts.push({ geometry: new THREE.TorusGeometry(R * 0.3, R * 0.05, 4, 14), matrix: place(0, R * 0.66, -R * 0.3, { rx: Math.PI / 2 - 0.5 }), color: ribbon });
  } else if (style === 'short') {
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

/* ------------------------------------------------------- one skin for all -- */

/**
 * Draw a whole body in one go. The body is made as some fifteen pieces, each
 * hung on its joint; drawn so, seven people cost a headset two hundred
 * draws, and as many again for their shadows. Here the pieces that throw a
 * shadow (and those in `more`) become one mesh that is moved by the same
 * joints: every point belongs to the joint its piece hung on, wholly.
 * A piece must hang on its joint without a place or turn of its own.
 */
function oneSkin(group, skin, more = []) {
  const pieces = [];
  group.traverse((o) => { if (o.isMesh && (o.userData.castShadow || more.includes(o))) pieces.push(o); });
  const bones = [...new Set(pieces.map((o) => o.parent))];
  const total = pieces.reduce((sum, o) => sum + o.geometry.attributes.position.count, 0);
  const out = new THREE.BufferGeometry(), joint = new Uint8Array(total * 4), weight = new Uint8Array(total * 4);
  for (const name of ['position', 'normal', 'color']) {
    const all = new Float32Array(total * 3);
    let at = 0;
    for (const o of pieces) { all.set(o.geometry.attributes[name].array, at); at += o.geometry.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  let at = 0;
  for (const o of pieces) {
    const which = bones.indexOf(o.parent), count = o.geometry.attributes.position.count;
    for (let i = 0; i < count; i += 1, at += 1) { joint[at * 4] = which; weight[at * 4] = 255; }
    o.removeFromParent(); o.geometry.dispose();
  }
  out.setAttribute('skinIndex', new THREE.BufferAttribute(joint, 4));
  out.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true));
  const mesh = new THREE.SkinnedMesh(out, skin);
  // The points are already in the space of their joints, so no joint has a resting place to undo.
  mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  mesh.frustumCulled = false; // it is where its joints are, not where its own points say; people off the stand are hidden anyway
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  group.add(mesh);
}

/* --------------------------------------------------------------- people -- */

/**
 * One of the family. Its group's place is the ground under its feet and it
 * faces +z. Everything is in metres as it stands.
 *
 * @param {object} spec  one of FOLK in suraksha-plan.js: `leg`, `torso`,
 *   `head` (its half-width), `wide` (half the shoulders), `arm`, `dress`,
 *   `hair`, the colours `skin`, `locks`, `top`, `bottom`, `trim`, `shoe`,
 *   and what is on the face
 * @param {{skin: THREE.Material, face: THREE.Material}} inks  what everybody is
 *   painted with, shared by all: `skin` for the body and `face` for the eyes and mouth
 */
export function person(spec, inks) {
  const { leg: L, torso: T, head: R, wide: SW, arm: A, dress, skin } = spec;
  const paint = inks.face;
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips);
  hips.add(body);
  const top = spec.top, low = spec.bottom ?? spec.top, trim = spec.trim ?? '#ffffff';
  const waist = SW * 0.86;

  // Legs: a thigh from the hip and a shin from the knee. What is on them goes by the clothes.
  const legColor = { saree: skin, shirt: low, tee: skin }[dress];
  const lr = 0.036 + L * 0.03 + (spec.bottom ? 0.008 : 0);
  const hw = Math.max(lr + 0.012, SW * 0.47), half = L / 2;
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * hw, 0, 0);
    const thigh = [pill(lr, Math.max(0.01, half - lr * 0.9), 0, -half / 2, 0, legColor)];
    if (dress === 'tee') thigh.push(tube(lr + 0.02, lr + 0.028, L * 0.44, 0, -L * 0.2, 0, low, {}, 14));
    pivot.add(made(thigh, paint));
    const knee = new THREE.Group();
    knee.position.y = -half;
    const shin = [pill(lr * 0.96, Math.max(0.01, half - lr * 1.4), 0, -half / 2 + 0.015, 0, legColor)];
    shin.push(ball(0.05 + L * 0.03, 0, -half + 0.036, 0.026, spec.shoe ?? '#8a5230', { sy: 0.62, sz: 1.45 }));
    knee.add(made(shin, paint));
    pivot.add(knee);
    pivot.knee = knee;
    hips.add(pivot);
    return pivot;
  });

  // The clothes on the body, from the hips up.
  const cloth = [];
  let skirt = null;
  if (dress === 'saree') {
    // The blouse, and over one shoulder the end of the saree; the long skirt of it is its own piece (it folds when she kneels).
    cloth.push(tube(SW * 0.9, waist, T * 0.6, 0, T * 0.69, 0, spec.blouse ?? top));
    cloth.push(ball(SW * 0.9, 0, T * 0.97, 0, spec.blouse ?? top, { sy: 0.42 }, [0.84, 1.04], 16, 6));
    const reach = Math.hypot(SW * 1.5, T * 0.66), tilt = Math.atan2(SW * 1.5, T * 0.66);
    cloth.push(slab(SW * 0.62, reach, 0.03, -SW * 0.1, T * 0.66, waist * 0.93, top, { rz: tilt, rx: -0.1 }));
    cloth.push(slab(0.022, reach, 0.034, -SW * 0.1 + SW * 0.27 * Math.cos(tilt), T * 0.66 + SW * 0.27 * Math.sin(tilt), waist * 0.93, trim, { rz: tilt, rx: -0.1 }));
    cloth.push(ball(SW * 0.36, -SW * 0.82, T * 0.99, 0, top, { sy: 0.5, sz: 1.2 }));
    cloth.push(slab(SW * 0.6, T * 0.8, 0.03, -SW * 0.72, T * 0.6, -waist * 0.96, top, { rx: 0.08 }));
    skirt = new THREE.Group();
    skirt.add(made([
      tube(waist * 1.02, SW * 1.32, L + T * 0.42 - 0.05, 0, (T * 0.42 - L + 0.05) / 2, 0, top, {}, 26),
      rim(SW * 1.325, 0.07, 0, -L + 0.085, 0, trim, 26),
    ], paint));
    hips.add(skirt);
  } else if (dress === 'shirt') {
    cloth.push(tube(SW * 0.96, waist * 1.02, T + 0.03, 0, T / 2 - 0.02, 0, top));
    cloth.push(ball(SW * 0.96, 0, T * 0.985, 0, top, { sy: 0.42 }, [0.84, 1.04], 16, 6));
    cloth.push(rim(waist * 1.04, 0.045, 0, -0.01, 0, '#4a3324'));
    for (const s of [-1, 1]) cloth.push(slab(SW * 0.36, 0.05, 0.02, s * SW * 0.24, T * 0.96, SW * 0.74, trim, { rz: s * 0.5, rx: -0.5 }));
    for (let i = 0; i < 3; i += 1) cloth.push(ball(0.014, 0, T * (0.3 + 0.2 * i), SW * 0.97 + 0.004, trim, {}, [1, 1], 6, 4));
  } else if (dress === 'tee') {
    cloth.push(tube(SW * 0.95, SW * 0.99, T + 0.02, 0, T / 2 - 0.01, 0, top));
    cloth.push(ball(SW * 0.95, 0, T * 0.985, 0, top, { sy: 0.42 }, [0.84, 1.04], 16, 6));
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
    ball(R, 0, 0, 0, skin, { sy: 0.96, sz: 0.95 }, [0.86, 1.06], 24, 15),
    ...[-1, 1].map((s) => ball(R * 0.21, s * R * 0.98, -R * 0.075, 0, skin, { sx: 0.6 }, [0.9, 1.04], 9, 6)),
  ];
  if (spec.earrings) for (const s of [-1, 1]) round.push(ball(R * 0.07, s * R * 1.04, -R * 0.26, R * 0.04, spec.earrings, {}, [1, 1], 6, 4));
  skull.add(made(round, paint));
  skull.add(made([...hairOf(spec.hair, R, spec.locks, spec.ribbon)], paint));
  const f = face(R, paint, spec);
  Object.values(f).forEach((piece) => skull.add(piece));

  // Arms: a sleeve to the elbow, a forearm and a hand.
  const a = A / 2, ar = 0.03 + A * 0.022;
  const sleeve = dress === 'saree' ? spec.blouse ?? top : top;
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
      ball(ar * 1.42, 0, -a - ar * 0.2, 0, skin, {}, [0.9, 1.04], 10, 7),
    ], paint));
    const hand = new THREE.Object3D();
    hand.position.set(0, -a - ar * 0.2, 0);
    elbow.add(hand);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, hand, s };
  });

  oneSkin(group, inks.skin, [f.always]);

  const who = {
    group, hips, body, head, skull, face: f, arms, legs, skirt,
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

/** Give back everything a person was made of (the inks are shared, and are given back by whoever made them). */
export function unmake(who) {
  who.group.removeFromParent();
  who.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); });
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
  who.legs.forEach((leg) => { leg.rotation.set(0, 0, 0); leg.knee.rotation.set(0, 0, 0); });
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
  // In a long saree the steps are small: a leg must not come through the cloth.
  const loose = who.skirt ? 0.3 : 1, swing = Math.sin(phase) * (0.5 + 0.34 * run) * much;
  who.legs[0].rotation.x = swing * loose;
  who.legs[1].rotation.x = -swing * loose;
  // The knee of the leg that is coming forward bends.
  who.legs[0].knee.rotation.x = Math.max(0, -Math.cos(phase)) * (0.7 + 0.35 * run) * (who.leg < 0.4 ? 0.6 : 1) * loose * much;
  who.legs[1].knee.rotation.x = Math.max(0, Math.cos(phase)) * (0.7 + 0.35 * run) * (who.leg < 0.4 ? 0.6 : 1) * loose * much;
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
 * arm as it is (0) to the place (1). With `over` the elbow goes up and out
 * instead, for a hand that reaches over the top of something held in front.
 */
export function armTo(who, i, x, y, z, much = 1, over = false) {
  if (much <= 0) return;
  const arm = who.arms[i], a = who.upper, b = who.upper;
  D.set(x, y, z).sub(arm.shoulder.position);
  const far = clamp(D.length(), 0.02, (a + b) * 0.995);
  D.normalize();
  const bend = Math.acos(clamp(far / (a + b), -1, 1));
  // Which way the elbow goes: down, out and a little back, squared to the line of the arm.
  if (over) P.set(arm.s * 0.7, 0.75, 0); else P.set(arm.s * 0.55, -0.75, -0.4);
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
export function reachFor(who, i, x, y, z, much = 1, over = false) {
  if (much <= 0) return;
  who.group.updateWorldMatrix(true, true);
  V.set(x, y, z);
  who.body.worldToLocal(V);
  armTo(who, i, V.x, V.y, V.z, much, over);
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

/** Put a foot at a place in the room, the knee bending forward. The hips must already be where they are to be. */
export function footTo(who, i, x, y, z, much = 1) {
  if (much <= 0) return;
  const leg = who.legs[i], a = who.leg / 2;
  who.group.updateWorldMatrix(true, true);
  V.set(x, y, z);
  who.hips.worldToLocal(V);
  D.copy(V).sub(leg.position);
  const far = clamp(D.length(), 0.05, a * 2 * 0.998);
  D.normalize();
  const bend = Math.acos(clamp(far / (a * 2), -1, 1));
  P.set(0, 0.15, 1);
  P.addScaledVector(D, -P.dot(D)).normalize();
  E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
  V.copy(D).multiplyScalar(far).addScaledVector(E, -a).normalize();
  Q.setFromUnitVectors(DOWN, E);
  leg.quaternion.slerp(Q, smooth(much));
  V.applyQuaternion(Q2.copy(Q).invert());
  Q.setFromUnitVectors(DOWN, V);
  leg.knee.quaternion.slerp(Q, smooth(much));
}

/** Both hands behind the back: "I do not touch". */
export function handsBehind(who, much = 1) {
  if (much <= 0) return;
  for (const arm of who.arms) armTo(who, who.arms.indexOf(arm), arm.s * who.wide * 0.35, who.torso * 0.16, -who.wide * 1.25, much);
}
