/**
 * The people of "States of India" (rajyayatra.js), one soft-toy style: round
 * head, bright eyes, a real smile. The child who travels (a red frock, two
 * bunches of hair, a yellow backpack), the farmer of Punjab (a turban, a
 * bundle of wheat on his shoulder) and the boatman of Kerala.
 *
 * A person stands on their group's own place and faces +z, 1.27 high before
 * `size`. Each act is posed afresh for the moment. Registers nothing.
 */

import { mergeParts, place } from './terrain.js';

const INK = '#3a2414';
const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

let stuff = null;
const paint = () => (stuff ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, toneMapped: false, side: THREE.DoubleSide }));
function made(parts, casts = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint());
  mesh.castShadow = casts;
  mesh.userData.castShadow = casts; mesh.userData.receiveShadow = false;
  return mesh;
}
const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.06], across = 14, up = 10) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 20, shade = [0.84, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
const rim = (r, long, x, y, z, color, sides = 20) => ({ geometry: new THREE.CylinderGeometry(r, r, long, sides, 1, true), matrix: place(x, y, z), color, shade: [0.95, 1.04] });
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.86, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 10), matrix: place(x, y, z, turn), color, shade });
const slab = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });

/* Hips above the ground, body, head, half shoulder width, arm. */
const L = 0.27, T0 = 0.33, R = 0.21, SW = 0.11, A = 0.37;

function face(r, skin, { nose = '#c98d62', brow = INK, bindi = false } = {}) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(r * 0.2, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1], 16, 12)), false));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(r * 0.132, s * wide * 0.96, y - r * 0.015, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1], 14, 10),
    ball(r * 0.046, s * wide * 0.96 + r * 0.045, y + r * 0.045, z + r * 0.075, '#ffffff', {}, [1, 1], 8, 6),
  ]), false);
  f.open.add(f.middles);
  f.happy = made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.036, 6, 14, Math.PI), matrix: place(s * wide, y - r * 0.05, z + r * 0.035), color: INK })), false);
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.28, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.43, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], false);
  f.oh = made([
    { geometry: new THREE.TorusGeometry(r * 0.085, r * 0.04, 8, 18), matrix: place(0, y - r * 0.4, z + r * 0.02), color: '#c85a50' },
    { geometry: new THREE.CircleGeometry(r * 0.08, 16), matrix: place(0, y - r * 0.4, z + r * 0.022), color: '#6a1814' },
  ], false);
  f.always = made([
    ...[-1, 1].map((s) => ball(r * 0.13, s * wide * 1.5, y - r * 0.3, z - r * 0.2, '#f2907e', { sz: 0.5 }, [1, 1], 12, 8)),
    ball(r * 0.05, 0, y - r * 0.13, z + r * 0.055, nose, { sy: 0.8 }, [0.95, 1.02], 10, 8),
    ...(bindi ? [ball(r * 0.05, 0, y + r * 0.42, r * 0.895, '#d3263c', { sz: 0.45 }, [1, 1], 10, 8)] : []),
  ], false);
  f.brows = [-1, 1].map((s) => {
    const b = new THREE.Group();
    b.position.set(s * wide, y + r * 0.28, z);
    b.add(made([slab(r * 0.21, r * 0.042, r * 0.03, 0, 0, 0, brow)], false));
    return b;
  });
  return f;
}
const EYES = ['open', 'happy'], MOUTHS = ['smile', 'laugh', 'oh'];
/** Show one face. */
export function look(who, eyes, mouth) {
  for (const e of EYES) who.face[e].visible = e === eyes;
  for (const m of MOUTHS) who.face[m].visible = m === mouth;
}
/** Where open eyes look: 1 is the person's own +x side; `up` likewise. */
export function gaze(who, side = 0, up = 0) { who.face.middles.position.set(clamp(side, -1, 1) * R * 0.065, clamp(up, -1, 1) * R * 0.055, 0); }

/**
 * @param {object} o  skin, top (its colour), trim, legs ('bare' | colour of trousers), shoe,
 *                    hair ('bunches' | 'short' | 'turban'), hairColour, turban, beard, pack, frock
 */
export function makePerson(o) {
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group(), upper = new THREE.Group();
  hips.position.y = L;
  group.add(hips); hips.add(body); body.add(upper);
  const waist = SW * 0.88;

  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.058, 0, 0);
    const cloth = o.legs !== 'bare';
    pivot.add(made([
      pill(cloth ? 0.056 : 0.045, L - 0.128, 0, -(L - 0.03) / 2, 0, cloth ? o.legs : o.skin),
      ...(cloth ? [] : [rim(0.048, 0.05, 0, -L + 0.095, 0, '#ffffff', 14)]),
      ball(0.06, 0, -L + 0.037, 0.026, o.shoe, { sy: 0.62, sz: 1.45 }),
    ]));
    hips.add(pivot);
    return pivot;
  });

  const long = o.frock ? 0.78 : 0.62, flare = o.frock ? 1.95 : 1.28;
  body.add(made([
    { geometry: new THREE.CylinderGeometry(waist * 0.9, SW * flare, T0 * long, 26, 3), matrix: place(0, T0 * (0.51 - long / 2), 0), color: o.top, shade: [0.84, 1.04] },
    rim(SW * (flare - 0.01), 0.036, 0, T0 * (0.51 - long) + 0.02, 0, o.trim, 26),
    tube(SW * 0.88, waist * 0.9, T0 * 0.5, 0, T0 * 0.74, 0, o.top),
    ball(SW * 0.9, 0, T0 * 0.97, 0, o.top, { sy: 0.42 }, [0.84, 1.04], 18, 10),
    rim(waist * 0.93, 0.03, 0, T0 * 0.5, 0, o.trim),
    tube(R * 0.26, R * 0.29, 0.07, 0, T0 + 0.01, 0, o.skin, {}, 12, [0.8, 0.9]),
    { geometry: new THREE.TorusGeometry(SW * 0.6, 0.022, 8, 22), matrix: place(0, T0 - 0.004, 0.004, { rx: Math.PI / 2 - 0.12, sz: 0.8 }), color: o.trim, shade: [0.9, 1.04] },
    ...(o.pack ? [
      // The backpack: a round-cornered bag, its flap and pocket, and two straps over the shoulders.
      ball(0.13, 0, T0 * 0.62, -SW - 0.075, o.pack, { sy: 1.2, sz: 0.72 }, [0.82, 1.06], 18, 12),
      ball(0.128, 0, T0 * 0.86, -SW - 0.085, '#f08a1d', { sy: 0.55, sz: 0.76 }, [0.9, 1.06], 18, 10),
      ball(0.075, 0, T0 * 0.4, -SW - 0.15, '#ffe08a', { sy: 0.8, sz: 0.5 }, [0.9, 1.05], 14, 8),
      ball(0.018, 0, T0 * 0.68, -SW - 0.175, '#ffffff', {}, [1, 1], 8, 6),
      ...[-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.105, 0.017, 6, 18), matrix: place(s * 0.068, T0 * 0.72, -0.005, { ry: Math.PI / 2, sx: 1.02 }), color: '#f08a1d' })),
    ] : []),
  ]));

  const head = new THREE.Group(), skull = new THREE.Group();
  head.position.y = T0 + 0.02;
  skull.position.y = R * 0.93;
  upper.add(head); head.add(skull);
  const HAIR = o.hairColour ?? '#2a1710';
  const fringe = (s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, HAIR, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]);
  const cap = { geometry: new THREE.SphereGeometry(R * 1.035, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -R * 0.02, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: HAIR, shade: [0.9, 1.5] };
  const top = {
    bunches: () => [cap, fringe(-1), fringe(1),
      ...[-1, 1].flatMap((s) => [
        ball(R * 0.42, s * R * 1.06, R * 0.62, -R * 0.12, HAIR, {}, [0.85, 1.5], 16, 12),
        { geometry: new THREE.TorusGeometry(R * 0.2, R * 0.075, 8, 18), matrix: place(s * R * 0.83, R * 0.5, -R * 0.1, { ry: Math.PI / 2, rx: 0, rz: s * 0.6 }), color: '#ffc21a' },
      ])],
    short: () => [cap, fringe(-1), fringe(1), ball(R * 0.3, 0, R * 0.72, R * 0.45, HAIR, { sx: 1.4, sy: 0.6 }, [0.95, 1.5])],
    turban: () => [
      // Folds wound round the head, one over the other, rising to a peak in front.
      ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(R * (0.92 - i * 0.13), R * 0.23, 10, 26), matrix: place(0, R * (0.4 + i * 0.2), -R * 0.05, { rx: Math.PI / 2 - 0.12, ry: s * (0.3 - i * 0.03), sz: 0.9 }), color: s > 0 ? o.turban : o.turbanFold, shade: [0.9, 1.06] }))),
      ball(R * 0.62, 0, R * 0.98, -R * 0.08, o.turban, { sy: 0.55 }, [0.9, 1.05]),
      ball(R * 0.2, 0, R * 0.62, R * 0.86, o.turbanFold, { sy: 1.4, sz: 0.5 }, [0.95, 1.05]),
    ],
  }[o.hair]();
  skull.add(made([
    ball(R, 0, 0, 0, o.skin, { sy: 0.96, sz: 0.95 }, [0.9, 1.05], 30, 20),
    ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.98, -R * 0.075, 0, o.skin, { sx: 0.6 }, [0.9, 1.04], 12, 8)),
    ...top,
    ...(o.beard ? [
      // A soft beard round the jaw, open at the mouth, and a moustache that turns up.
      ...Array.from({ length: 9 }, (_, i) => { const a = -1.15 + (i / 8) * 2.3; return ball(R * 0.26, Math.sin(a) * R * 0.84, -R * (0.5 + 0.36 * Math.cos(a)), R * (0.12 + 0.5 * Math.cos(a)), o.beard, {}, [0.85, 1.3], 10, 8); }),
    ] : []),
  ]));
  const f = face(R, o.skin, { nose: o.nose, brow: o.beard ?? INK, bindi: o.bindi });
  for (const [key, bit] of Object.entries(f)) { if (key === 'middles') continue; for (const one of Array.isArray(bit) ? bit : [bit]) skull.add(one); }
  if (o.beard) skull.add(made([-1, 1].map((s) => ({ geometry: new THREE.CapsuleGeometry(R * 0.055, R * 0.2, 4, 8), matrix: place(s * R * 0.16, -R * 0.275, R * 0.95, { rz: Math.PI / 2 + s * 0.32 }), color: o.beard, shade: [0.95, 1.2] })), false));

  const a = A / 2, ar = 0.038;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + ar * 0.35), T0 - ar * 1.05, 0);
    const sleeve = o.sleeves ? o.top : o.skin;
    shoulder.add(made([pill(ar * (o.sleeves ? 1.25 : 1.1), a - ar * 1.6, 0, -a / 2, 0, sleeve), ball(ar * 1.7, 0, -ar * 0.5, 0, o.top, { sy: 0.8 })]));
    const elbow = new THREE.Group();
    elbow.position.y = -a;
    elbow.add(made([pill(ar * (o.sleeves ? 1.15 : 1), a - ar * 1.6, 0, -a / 2, 0, sleeve), ball(ar * 1.42, 0, -a - ar * 0.2, 0, o.skin, {}, [0.9, 1.04], 12, 10)]));
    const hand = new THREE.Object3D();
    hand.position.y = -a - ar * 0.2;
    elbow.add(hand); shoulder.add(elbow); upper.add(shoulder);
    return { shoulder, elbow, hand, s };
  });
  const who = { group, hips, body, upper, head, skull, face: f, arms, legs, leg: L, torso: T0, R, wide: SW, reach: A, half: a };
  look(who, 'open', 'smile');
  return who;
}

/** Standing, arms down, a breath and a small sway; blinking now and then. Each act then moves what it needs. */
export function rest(who, T, mouth = 'smile') {
  who.hips.position.set(0, who.leg, 0);
  who.hips.rotation.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0.012 * Math.sin(T * 0.9));
  who.head.rotation.set(0, 0, 0.02 * Math.sin(T * 0.8));
  who.legs.forEach((leg) => { leg.rotation.set(0, 0, 0); leg.visible = true; });
  who.arms.forEach((arm) => { arm.shoulder.rotation.set(0, 0, arm.s * 0.16); arm.elbow.rotation.set(-0.18, 0, 0); });
  who.face.brows.forEach((b, i) => { b.position.y = -R * 0.06 + R * 0.28; b.rotation.z = i ? -0.12 : 0.12; });
  look(who, T % 4.1 > 3.98 ? 'happy' : 'open', mouth);
  gaze(who, 0, 0);
}
/** Walking `gone` metres: legs from the hip, arms the other way. */
export function stride(who, gone, much) {
  if (much <= 0) return;
  const phase = (Math.PI * gone) / 0.36, swing = Math.sin(phase) * 0.5 * much;
  who.legs[0].rotation.x = swing;
  who.legs[1].rotation.x = -swing;
  who.hips.position.y = who.leg + 0.02 * Math.abs(Math.cos(phase)) * much;
  for (const arm of who.arms) arm.shoulder.rotation.set(arm.s * swing * 0.7, 0, arm.s * 0.16);
}
/** Put a hand at a place in the body's own measure: +x its +x side, +y up from the hips, +z in front. */
export function armTo(who, i, x, y, z, much = 1) {
  if (much <= 0) return;
  const arm = who.arms[i], a = who.half;
  D.set(x, y, z).sub(arm.shoulder.position);
  const far = clamp(D.length(), 0.02, a * 2 * 0.995);
  D.normalize();
  const bend = Math.acos(clamp(far / (a * 2), -1, 1));
  P.set(arm.s * 0.55, -0.75, -0.4);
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
export function wave(who, i, T, much = 1) {
  const arm = who.arms[i], to = Math.sin(T * 8.5);
  armTo(who, i, arm.shoulder.position.x + arm.s * who.reach * (0.52 + 0.14 * to), arm.shoulder.position.y + who.reach * 0.66, who.reach * 0.24, much);
}
export function clap(who, T, much = 1) {
  const apart = Math.abs(Math.sin(T * Math.PI * 2.2)) ** 0.6;
  for (const i of [0, 1]) armTo(who, i, (i ? 1 : -1) * who.reach * (0.04 + 0.2 * apart), who.torso * 0.66, who.wide + who.reach * 0.38, much);
}
/** Both arms thrown up for joy. */
export function cheer(who, T, much = 1) {
  for (const i of [0, 1]) { const s = i ? 1 : -1; armTo(who, i, s * who.reach * (0.62 + 0.06 * Math.sin(T * 9 + i)), who.torso + who.reach * 0.55, who.reach * 0.2, much); }
}
