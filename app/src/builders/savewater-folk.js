/**
 * The girl and her mother of the save-water lesson, made like soft toys.
 *
 * They go with the round blue drop of water: a big round head with bright
 * eyes and a real smile, a small body in plain clothes, all by one hand. Their
 * faces change with the story (`feel`): a smile, a laugh, and a worried "oh!"
 * with the brows drawn up when water is being wasted.
 *
 * The way they are made and moved is that of the workers of the "people at
 * work" lesson (jobs-folk.js), copied here and cut down to what these two
 * need, so that neither lesson can change the other. A hand is put where it
 * is wanted (`armTo`) and the elbow is worked out.
 *
 * Registers nothing.
 */

import { mergeParts, place } from './terrain.js';

const INK = '#3a2414';
const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();

/**
 * Who they are, in metres: `leg`, `torso`, `head` (its half-width), `wide`
 * (half the shoulders), `arm`. The girl at her bath is the same girl in a
 * bathing dress, her plaits rolled up into two buns out of the water's way; her
 * arms are longer, so that a mug goes up over her own shoulder.
 */
export const FOLK = {
  girl: {
    leg: 0.34, torso: 0.35, head: 0.215, wide: 0.122, arm: 0.47, dress: 'frock', hair: 'plaits',
    skin: '#d79c6c', locks: '#2a1710', top: '#ee3f86', trim: '#fff1d8', ribbon: '#ffc21f', shoe: '#e2442f', brows: '#2a1710', nose: '#c98a5c', seed: 0.4,
  },
  mother: {
    leg: 0.58, torso: 0.49, head: 0.212, wide: 0.147, arm: 0.6, dress: 'saree', hair: 'bun',
    skin: '#d79c6c', locks: '#2a1710', top: '#7d49c0', blouse: '#f08a1d', trim: '#ffcb3a', ribbon: '#fff6e6', shoe: '#8a5230',
    bindi: '#c8102e', earrings: '#ffcb3a', brows: '#2a1710', nose: '#c98a5c', seed: 3.4,
  },
};
FOLK.bather = { ...FOLK.girl, dress: 'bath', hair: 'buns', arm: 0.6, top: '#ff5f9e', shoe: '#d79c6c', seed: 0.9 };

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
 * some a bindi). `r` is the head's half-width.
 */
function face(r, paint, { bindi, brows, nose }) {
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
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 5, 14, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], paint, false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], paint, false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(r * 0.11, 18), matrix: place(0, y - r * 0.42, z + r * 0.02, { sy: 1.15 }), color: '#6a1814' }], paint, false);

  const always = [-1, 1].map((s) => ball(r * 0.12, s * wide * 1.72, y - r * 0.27, z - r * 0.17, '#f2907e', { sz: 0.4 }, [1, 1], 10, 6));
  if (nose) always.push(ball(r * 0.055, 0, y - r * 0.13, z + r * 0.055, nose, { sy: 0.8 }, [0.92, 1.02], 8, 6));
  if (bindi) always.push(ball(r * 0.05, 0, y + r * 0.4, r * 0.895, bindi, { sz: 0.45 }, [1, 1], 8, 5));
  // Two pairs of brows: easy ones, and ones whose inner ends go up, for a worried face.
  const browsAt = (tip, lift) => made([-1, 1].map((s) => slab(r * 0.23, r * 0.05, r * 0.03, s * wide, y + r * lift, z - r * 0.01, brows, { rz: s * tip })), paint, false);
  f.calm = browsAt(-0.14, 0.3);
  f.worried = browsAt(-0.42, 0.36);
  f.always = made(always, paint, false);
  return f;
}

/** Show one face: which eyes ('open', 'happy', 'shut'), which mouth ('smile', 'laugh', 'oh'). */
export function look(who, eyes, mouth, worried = false) {
  const f = who.face;
  f.calm.visible = !worried;
  f.worried.visible = worried;
  for (const e of ['open', 'happy', 'shut']) f[e].visible = e === eyes;
  for (const m of ['smile', 'laugh', 'oh']) f[m].visible = m === mouth;
}

/** What they feel, `t` seconds into the step: 'smile', 'laugh' (eyes shut with joy), 'glad' (a laugh with open eyes) or 'oh' (worried). Open eyes blink now and then. */
export function feel(who, t, what = 'smile') {
  const eyes = what === 'laugh' ? 'happy' : (t + who.seed * 2.1) % 3.6 < 0.12 ? 'shut' : 'open';
  look(who, eyes, what === 'oh' ? 'oh' : what === 'smile' ? 'smile' : 'laugh', what === 'oh');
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
    parts.push(ball(thick * (1 - 0.28 * k), from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k, color, { sy: 1.12 }, [0.85, 1.5], 9, 6));
  }
  if (ribbon) {
    parts.push(ball(thick * 0.62, to[0], to[1] - thick * 0.9, to[2], ribbon, {}, [0.95, 1.05], 8, 6));
    parts.push({ geometry: new THREE.ConeGeometry(thick * 0.6, thick * 1.5, 8), matrix: place(to[0], to[1] - thick * 2.0, to[2]), color, shade: [0.9, 1.4] });
  }
  return parts;
}

function hairOf(style, R, color, ribbon) {
  const cap = (back = -0.42, reach = 0.53, grow = 1.035) => ({
    geometry: new THREE.SphereGeometry(R * grow, 22, 9, 0, Math.PI * 2, 0, Math.PI * reach),
    matrix: place(0, 0, -R * 0.02, { rx: back, sy: 0.97, sz: 0.97 }), color, shade: [0.9, 1.5],
  });
  const fringe = (s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, color, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]);
  const parts = [];
  if (style === 'plaits') {
    // A parting, and a plait down each side with a red ribbon.
    parts.push(cap(), fringe(-1), fringe(1));
    for (const s of [-1, 1]) parts.push(...plait([s * R * 1.0, -R * 0.2, -R * 0.12], [s * R * 1.18, -R * 1.55, R * 0.05], R * 0.25, color, ribbon));
  } else if (style === 'buns') {
    // The same plaits, rolled up into a bun on each side.
    parts.push(cap(), fringe(-1), fringe(1));
    for (const s of [-1, 1]) {
      parts.push(ball(R * 0.36, s * R * 0.86, R * 0.74, -R * 0.12, color, { sy: 0.94 }, [0.88, 1.5], 14, 9));
      if (ribbon) parts.push({ geometry: new THREE.TorusGeometry(R * 0.25, R * 0.06, 5, 16), matrix: place(s * R * 0.7, R * 0.56, -R * 0.1, { rx: Math.PI / 2, ry: s * 0.75 }), color: ribbon });
    }
  } else if (style === 'bun') {
    // Parted in the middle and drawn back into a bun that shows over the top of the head.
    parts.push(cap(-0.5), fringe(-1), fringe(1));
    parts.push(ball(R * 0.44, 0, R * 0.86, -R * 0.42, color, { sy: 0.9 }, [0.88, 1.5], 14, 9));
    if (ribbon) parts.push({ geometry: new THREE.TorusGeometry(R * 0.3, R * 0.05, 4, 14), matrix: place(0, R * 0.66, -R * 0.3, { rx: Math.PI / 2 - 0.5 }), color: ribbon });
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
 * One of the two. Its group's place is the ground under its feet and it
 * faces +z. Everything is in metres as it stands.
 *
 * @param {object} spec  one of FOLK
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
  const top = spec.top, trim = spec.trim ?? '#ffffff';
  const waist = SW * 0.86;

  // Legs: a thigh from the hip and a shin from the knee. What is on them goes by the clothes.
  const lr = 0.036 + L * 0.03;
  const hw = Math.max(lr + 0.012, SW * 0.47), half = L / 2;
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * hw, 0, 0);
    const thigh = [pill(lr, Math.max(0.01, half - lr * 0.9), 0, -half / 2, 0, skin)];
    // The bathing dress has short legs.
    if (dress === 'bath') thigh.push(tube(lr * 1.3, lr * 1.36, half * 0.62, 0, -half * 0.3, 0, top), rim(lr * 1.38, 0.016, 0, -half * 0.6, 0, trim));
    pivot.add(made(thigh, paint));
    const knee = new THREE.Group();
    knee.position.y = -half;
    const shin = [pill(lr * 0.96, Math.max(0.01, half - lr * 1.4), 0, -half / 2 + 0.015, 0, skin)];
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
  if (dress === 'frock') {
    cloth.push(tube(waist * 0.85, SW * 1.85, T * 0.75, 0, T * 0.14, 0, top, {}, 26));
    cloth.push(tube(SW * 0.84, waist * 0.85, T * 0.5, 0, T * 0.74, 0, top));
    cloth.push(ball(SW * 0.86, 0, T * 0.97, 0, top, { sy: 0.42 }, [0.84, 1.04], 16, 6));
    cloth.push(rim(SW * 1.83, 0.04, 0, -T * 0.215, 0, trim, 26), rim(waist * 0.87, 0.028, 0, T * 0.5, 0, trim));
  } else if (dress === 'saree') {
    // The blouse, and over one shoulder the end of the saree; the long skirt of it is its own piece (it folds when she kneels).
    cloth.push(tube(SW * 0.9, waist, T * 0.6, 0, T * 0.69, 0, spec.blouse));
    cloth.push(ball(SW * 0.9, 0, T * 0.97, 0, spec.blouse, { sy: 0.42 }, [0.84, 1.04], 16, 6));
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
  } else {
    // For the bath: a plain bathing dress, her arms and shoulders bare.
    cloth.push(ball(SW * 1.1, 0, T * 0.02, 0, top, { sy: 0.5 }, [0.84, 1.0], 16, 6));
    cloth.push(tube(SW * 0.93, SW * 1.1, T * 0.78, 0, T * 0.37, 0, top));
    cloth.push(tube(SW * 0.86, SW * 0.93, T * 0.2, 0, T * 0.84, 0, skin), ball(SW * 0.9, 0, T * 0.95, 0, skin, { sy: 0.42 }, [0.9, 1.04], 16, 6));
    cloth.push(rim(SW * 0.95, 0.024, 0, T * 0.755, 0, trim));
    for (const s of [-1, 1]) cloth.push(slab(0.026, T * 0.3, 0.016, s * SW * 0.5, T * 0.87, SW * 0.86, top, { rx: -0.34 }));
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
  const sleeve = dress === 'saree' ? spec.blouse : skin;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + ar * 0.35), T - ar * 1.05, 0);
    const upper = [pill(ar * 1.12, Math.max(0.01, a - ar * 1.6), 0, -a / 2, 0, sleeve)];
    if (dress === 'frock') upper.push(ball(ar * 1.75, 0, -ar * 0.5, 0, top, { sy: 0.8 }));
    shoulder.add(made(upper, paint));
    const elbow = new THREE.Group();
    elbow.position.set(0, -a, 0);
    elbow.add(made([
      pill(ar, Math.max(0.01, a - ar * 1.6), 0, -a / 2, 0, skin),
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

/** Sitting on something `seat` high, both feet flat on the ground in front of it: the higher the seat, the more the thighs slope down. */
export function sitOn(who, seat) {
  const r = 0.036 + who.leg * 0.03, half = who.leg / 2;
  who.hips.position.y = seat + r;
  const slope = Math.asin(clamp((seat + r - half) / half, 0, 1));
  who.legs.forEach((leg, i) => {
    leg.rotation.set(slope - Math.PI / 2, 0, (i ? 1 : -1) * 0.1);
    leg.knee.rotation.set(Math.PI / 2 - slope, 0, 0);
  });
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
  // The knee of the leg that is coming forward bends.
  who.legs[0].knee.rotation.x = Math.max(0, -Math.cos(phase)) * (0.7 + 0.35 * run) * (who.leg < 0.4 ? 0.6 : 1) * much;
  who.legs[1].knee.rotation.x = Math.max(0, Math.cos(phase)) * (0.7 + 0.35 * run) * (who.leg < 0.4 ? 0.6 : 1) * much;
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
