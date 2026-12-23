/**
 * The people of "Things in my classroom", made like soft toys.
 *
 * A teacher in a sari, a boy and a girl in school uniform: a big round head
 * with bright eyes and a real smile, and a small body in plain bright clothes.
 * All by one hand, in the way the people of the family, festivals and
 * communication lessons are (this file began as a copy of sandesh-folk.js).
 *
 * The children have knees, because they sit on a bench and swing their legs.
 * A hand is put where it is wanted (`armTo`, `reachFor`) and the joints
 * between are worked out. What the wind of the fan can move is its own piece:
 * the girl's plaits, the boy's tuft and the end of the teacher's sari.
 *
 * Registers nothing; kakshanatak.js uses it.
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
 * some a bindi, brows). `r` is the head's half-width.
 */
function face(r, paint, { bindi, brows, nose }) {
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
  if (brows) {
    for (const s of [-1, 1]) always.push(slab(r * 0.2, r * 0.045, r * 0.03, s * wide, y + r * 0.245, z + r * 0.0, brows, { rz: s * 0.16 }));
  }
  f.always = always;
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

function hairOf(style, R, color, ribbon) {
  const cap = (back = -0.42, reach = 0.53, grow = 1.035) => ({
    geometry: new THREE.SphereGeometry(R * grow, 28, 14, 0, Math.PI * 2, 0, Math.PI * reach),
    matrix: place(0, 0, -R * 0.02, { rx: back, sy: 0.97, sz: 0.97 }), color, shade: [0.9, 1.5],
  });
  const fringe = (s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, color, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]);
  const parts = [];
  if (style === 'plaits') {
    // A parting; the plaits themselves hang from their own pivots, so the wind can move them.
    parts.push(cap(), fringe(-1), fringe(1));
  } else if (style === 'bun') {
    // Parted in the middle and drawn back into a bun that shows over the top of the head.
    parts.push(cap(-0.5), fringe(-1), fringe(1));
    parts.push(ball(R * 0.44, 0, R * 0.86, -R * 0.42, color, { sy: 0.9 }, [0.88, 1.5], 16, 12));
    if (ribbon) parts.push({ geometry: new THREE.TorusGeometry(R * 0.3, R * 0.05, 6, 16), matrix: place(0, R * 0.66, -R * 0.3, { rx: Math.PI / 2 - 0.5 }), color: ribbon });
    if (ribbon) for (let i = 0; i < 6; i += 1) parts.push(ball(R * 0.1, R * 0.42 + R * 0.12 * Math.cos(i * 1.047), R * 0.98 + R * 0.12 * Math.sin(i * 1.047), -R * 0.08, i % 2 ? ribbon : '#ffffff', {}, [1, 1], 8, 6));
  } else if (style === 'boy') {
    // Short, brushed to one side, a tuft at the crown.
    parts.push(cap());
    parts.push(ball(R * 0.5, -R * 0.175, R * 0.625, R * 0.525, color, { sx: 1.5, sy: 0.55, sz: 0.55, rz: 0.22 }, [0.95, 1.5]));
  }
  return parts;
}

/* --------------------------------------------------------------- people -- */

/**
 * One person. The group's place is the ground under its feet and it
 * faces +z. Everything is in metres as it stands.
 *
 * @param {object} spec  one of FOLK in kakshanatak.js: `leg`, `torso`,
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
  const waist = SW * 0.86, long = dress === 'saree';

  // Legs: each swings from the hip. What is on them goes by the clothes.
  const legColor = { pinafore: skin, saree: skin, uniform: skin }[dress];
  const lr = 0.036 + L * 0.03;
  const hw = Math.max(lr + 0.012, SW * 0.47);
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * hw, 0, 0);
    if (spec.knees) {
      const half = L / 2, knee = new THREE.Group();
      knee.position.y = -half;
      const thigh = [pill(lr, half - lr, 0, -half / 2, 0, legColor)];
      if (dress === 'uniform') thigh.push(tube(lr + 0.026, lr + 0.034, half * 0.98, 0, -half * 0.42, 0, low, {}, 16));
      pivot.add(made(thigh, paint), knee);
      // A long white sock and a black shoe.
      knee.add(made([
        pill(lr * 0.9, half - lr, 0, -half / 2 + 0.02, 0, legColor), tube(lr * 1.02, lr * 1.0, half * 0.62, 0, -half * 0.55, 0, '#ffffff', {}, 14),
        ball(0.05 + L * 0.03, 0, -half + 0.036, 0.03, spec.shoe ?? '#2b2b33', { sy: 0.62, sz: 1.45 }),
      ], paint));
      pivot.userData.knee = knee;
      hips.add(pivot);
      return pivot;
    }
    const parts = [pill(lr, Math.max(0.01, L - lr * 2 - 0.04), 0, -(L - 0.03) / 2, 0, legColor)];
    parts.push(ball(0.05 + L * 0.03, 0, -L + 0.036, 0.026, spec.shoe ?? '#8a5230', { sy: 0.62, sz: 1.45 }));
    pivot.add(made(parts, paint));
    hips.add(pivot);
    return pivot;
  });

  // The clothes on the body, from the hips up.
  const cloth = [];
  let skirt = null;
  if (dress === 'pinafore') {
    // The girl's: a white blouse with a round collar, a blue pinafore with straps over it, a red bow.
    cloth.push(tube(waist * 0.9, SW * 1.75, T * 0.75, 0, T * 0.14, 0, low, {}, 26));
    cloth.push(tube(SW * 0.88, waist * 0.88, T * 0.5, 0, T * 0.74, 0, trim));
    cloth.push(ball(SW * 0.88, 0, T * 0.97, 0, trim, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    cloth.push(tube(waist * 0.93, waist * 0.95, T * 0.34, 0, T * 0.62, 0, low));
    for (const s of [-1, 1]) cloth.push(slab(SW * 0.3, T * 0.42, 0.02, s * SW * 0.45, T * 0.88, SW * 0.72, low, { rx: -0.42 }), slab(SW * 0.3, T * 0.42, 0.02, s * SW * 0.45, T * 0.88, -SW * 0.72, low, { rx: 0.42 }));
    cloth.push(rim(waist * 0.96, 0.035, 0, T * 0.46, 0, spec.belt), rim(SW * 1.72, 0.03, 0, -T * 0.2, 0, spec.belt, 26));
    for (const s of [-1, 1]) cloth.push(ball(SW * 0.24, s * SW * 0.2, T * 0.93, SW * 0.86, spec.belt, { sy: 0.7, sz: 0.5, rz: s * 0.35 }, [0.95, 1.05], 10, 8));
    cloth.push(ball(SW * 0.1, 0, T * 0.93, SW * 0.98, spec.belt, {}, [1, 1], 8, 6));
  } else if (dress === 'uniform') {
    // The boy's: a white shirt, blue shorts and a red tie.
    cloth.push(tube(SW * 0.95, SW * 0.99, T + 0.02, 0, T / 2 - 0.01, 0, trim));
    cloth.push(ball(SW * 0.95, 0, T * 0.985, 0, trim, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    cloth.push(tube(SW * 1.01, SW * 1.06, T * 0.26, 0, T * 0.05, 0, low), rim(SW * 1.03, 0.035, 0, T * 0.17, 0, '#2b2b33'));
    for (const s of [-1, 1]) cloth.push(slab(SW * 0.5, 0.05, 0.022, s * SW * 0.27, T * 0.95, SW * 0.8, '#ffffff', { rz: s * 0.5, rx: -0.5 }));
    cloth.push(ball(SW * 0.17, 0, T * 0.9, SW * 0.96, spec.belt, { sz: 0.6 }, [1, 1], 10, 8), slab(SW * 0.28, T * 0.42, 0.022, 0, T * 0.66, SW * 1.0, spec.belt), slab(SW * 0.2, SW * 0.2, 0.0215, 0, T * 0.45, SW * 1.0, spec.belt, { rz: Math.PI / 4 }));
  } else if (dress === 'saree') {
    // The blouse, and over one shoulder the end of the saree; the long skirt of it is its own piece (it folds when she kneels).
    cloth.push(tube(SW * 0.9, waist, T * 0.6, 0, T * 0.69, 0, spec.blouse ?? top));
    cloth.push(ball(SW * 0.9, 0, T * 0.97, 0, spec.blouse ?? top, { sy: 0.42 }, [0.84, 1.04], 18, 10));
    const reach = Math.hypot(SW * 1.5, T * 0.66), tilt = Math.atan2(SW * 1.5, T * 0.66);
    cloth.push(slab(SW * 0.62, reach, 0.03, -SW * 0.1, T * 0.66, waist * 0.93, top, { rz: tilt, rx: -0.1 }));
    cloth.push(slab(0.022, reach, 0.034, -SW * 0.1 + SW * 0.27 * Math.cos(tilt), T * 0.66 + SW * 0.27 * Math.sin(tilt), waist * 0.93, trim, { rz: tilt, rx: -0.1 }));
    cloth.push(ball(SW * 0.36, -SW * 0.82, T * 0.99, 0, top, { sy: 0.5, sz: 1.2 }));
    skirt = made([
      tube(waist * 1.02, SW * 1.32, L + T * 0.42 - 0.05, 0, (T * 0.42 - L + 0.05) / 2, 0, top, {}, 26),
      rim(SW * 1.325, 0.07, 0, -L + 0.085, 0, trim, 26),
    ], paint);
    hips.add(skirt);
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
  // Head, hair and what never moves on the face are one mesh: the fewer the pieces, the lighter the headset's work.
  const { always, ...f } = face(R, paint, spec);
  skull.add(made([...round, ...hairOf(spec.hair, R, spec.locks, spec.ribbon), ...always], paint));
  // What the wind can take hold of.
  const loose = [];
  if (spec.hair === 'plaits') {
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(s * R * 1.0, -R * 0.1, -R * 0.12);
      // The plait, and a bow where it begins.
      g.add(made([
        ...plait([0, -R * 0.1, 0], [s * R * 0.16, -R * 1.3, R * 0.16], R * 0.24, spec.locks, spec.ribbon),
        ...[-1, 1].map((k) => ball(R * 0.17, s * R * 0.1 + k * R * 0.13, R * 0.06, R * 0.16, spec.ribbon, { sy: 0.7, sz: 0.5, rz: k * 0.4 }, [0.95, 1.05], 10, 8)),
      ], paint));
      skull.add(g);
      loose.push({ at: g, s, much: 1 });
    }
  } else if (spec.hair === 'boy') {
    for (const [x, lean, big] of [[0.16, -0.5, 1], [-0.06, 0.05, 0.85], [0.34, -0.9, 0.75]]) {
      const g = new THREE.Group();
      g.position.set(R * x, R * 0.9, -R * 0.1);
      g.add(made([{ geometry: new THREE.ConeGeometry(R * 0.16 * big, R * 0.46 * big, 8), matrix: place(-lean * -R * 0.12, R * 0.16, 0, { rz: lean }), color: spec.locks, shade: [1, 1.5] }], paint, false));
      skull.add(g);
      loose.push({ at: g, s: 1, much: 1.2 });
    }
  } else if (dress === 'saree') {
    const g = new THREE.Group();
    g.position.set(-SW * 0.86, T * 0.98, -waist * 0.8);
    g.add(made([slab(SW * 0.62, T * 0.95, 0.03, 0, -T * 0.46, 0, top), slab(SW * 0.63, 0.05, 0.034, 0, -T * 0.91, 0, trim)], paint));
    body.add(g);
    loose.push({ at: g, s: -1, much: 0.7 });
  }
  Object.values(f).forEach((piece) => skull.add(piece));

  // Arms: a sleeve to the elbow, a forearm and a hand.
  const a = A / 2, ar = 0.03 + A * 0.022;
  const sleeve = { pinafore: skin, uniform: skin, saree: spec.blouse ?? top }[dress];
  const cuff = skin;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + ar * 0.35), T - ar * 1.05, 0);
    const upper = [pill(ar * 1.12, Math.max(0.01, a - ar * 1.6), 0, -a / 2, 0, sleeve)];
    if (dress === 'pinafore') upper.push(ball(ar * 1.75, 0, -ar * 0.5, 0, trim, { sy: 0.8 }));
    if (dress === 'uniform') upper.push(tube(ar * 1.3, ar * 1.7, a * 0.62, 0, -a * 0.27, 0, trim, {}, 14));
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
    group, hips, body, head, skull, face: f, arms, legs, skirt, paint, loose,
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
  who.legs.forEach((leg) => { leg.rotation.set(0, 0, 0); leg.userData.knee?.rotation.set(0, 0, 0); });
  who.loose.forEach(({ at }) => at.rotation.set(0, 0, 0));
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
  who.legs.forEach((leg, i) => leg.userData.knee?.rotation.set(Math.max(0, (i ? 1 : -1) * Math.cos(phase)) * 0.9 * much, 0, 0));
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

/** Talking: the mouth opens and shuts. */
export function chat(who, t, eyes = 'open') {
  look(who, eyes, Math.sin(t * 12 + who.seed) + 0.6 * Math.sin(t * 7.3) > 0 ? 'laugh' : 'smile');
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

/**
 * Sitting on something `high` off the ground: the hips on it, the thighs
 * straight out, the shins hanging. `much` is 0 standing to 1 sat; `swing`
 * is how far the feet swing, one after the other.
 */
export function sitOn(who, high, much = 1, t = 0, swing = 0) {
  const k = smooth(much);
  who.hips.position.y = who.leg + (high + 0.055 - who.leg) * k;
  who.legs.forEach((leg, i) => {
    leg.rotation.set(-(Math.PI / 2 - 0.12) * k, (i ? 1 : -1) * 0.1 * k, 0);
    leg.userData.knee?.rotation.set((Math.PI / 2 - 0.2) * k - swing * k * (0.35 + 0.65 * Math.sin(t * 4.4 + i * Math.PI)), 0, 0);
  });
}

/** Bending down to the floor: the knees go, the back leans over. */
export function stoop(who, much = 1) {
  const k = smooth(much), half = who.leg / 2, bend = 1.0 * k;
  who.legs.forEach((leg) => { leg.rotation.x = -bend; leg.userData.knee?.rotation.set(2 * bend, 0, 0); });
  who.hips.position.y = who.leg - 2 * half * (1 - Math.cos(bend));
  who.body.rotation.x += 0.62 * k;
  who.head.rotation.x -= 0.4 * k;
}

/** The wind of the fan in the hair (and in the end of the sari): `much` 0 to 1. */
export function flutter(who, t, much) {
  who.loose.forEach(({ at, s, much: m }, i) => {
    at.rotation.set(0.24 * m * much * Math.sin(t * 11 + i * 1.7 + who.seed), 0, s * much * m * (0.42 + 0.24 * Math.sin(t * 9 + i * 2.1 + who.seed)));
  });
}
