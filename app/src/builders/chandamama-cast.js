/**
 * Who and what is in the poem "चंदा मामा दूर के": the Moon with his
 * grandfatherly face and two mitten hands, little Munna in his kurta, his two
 * friends, and the pan, the puas, the big plate, the little cup, the new cups
 * and the bowl of milk. All built here from simple shapes, in one soft toy
 * style (chandamama.js plays them).
 *
 * The children are made the way the girl of titli-cast.js is (a big round
 * head, bright eyes, arms with an elbow that go where the hand is wanted),
 * with what this poem needs besides: a pout with the lower lip out, cheeks
 * that puff, brows that sulk, legs that sit down, and a moustache of cream.
 *
 * Registers nothing.
 */

import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const INK = '#3a2414';
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const materials = {};
const clay = () => (materials.clay ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, toneMapped: false }));
/** Glazed: for the cups, the plate and the bowl. */
const glaze = () => (materials.glaze ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05, side: THREE.DoubleSide, toneMapped: false }));
/** The Moon's own light: his skin glows a little by itself, so his face reads on the dark page. */
const lunar = () => (materials.lunar ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, emissive: '#ffa41f', emissiveIntensity: 0.12, toneMapped: false }));

function made(parts, shadow = true, material = clay()) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const ball = (r, x, y, z, color, turn = {}, shade = [0.88, 1.05], across = 16, up = 12) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 22, shade = [0.86, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
const rim = (r, long, x, y, z, color, sides = 26) => ({ geometry: new THREE.CylinderGeometry(r, r, long, sides, 1, true), matrix: place(x, y, z), color, shade: [0.95, 1.04] });
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.88, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 10), matrix: place(x, y, z, turn), color, shade });
const ring = (r, thick, x, y, z, color, turn = {}, across = 28, arc = TAU) => ({ geometry: new THREE.TorusGeometry(r, thick, 8, across, arc), matrix: place(x, y, z, turn), color });
const string = (points, r, color, sides = 7, steps = 16) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), steps, r, sides), matrix: place(0, 0, 0), color });
/** A turned pot: [radius, height] from the middle of the foot, up the outside, over the lip and down inside. */
const turned = (points, color, from = 0, much = TAU, across = 28, shade = [0.9, 1.04]) => ({ geometry: new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), across, from, much), matrix: place(0, 0, 0), color, shade });

/* ---------------------------------------------------------------- faces -- */

const EYES = ['open', 'wide', 'happy', 'shut'];

/** Show one face: which eyes and which mouth. */
export function look(who, eyes, mouth) {
  for (const e of EYES) who.face[e].visible = e === eyes;
  for (const m of who.mouths) who.face[m].visible = m === mouth;
}
/** Where open eyes look: `side` and `up`, -1 to 1. */
export function gaze(who, side = 0, up = 0) {
  for (const e of ['open', 'wide']) {
    const { middles, reach } = who.face[e].userData;
    middles.position.set(clamp(side, -1, 1) * reach, clamp(up, -1, 1) * reach * 0.8, 0);
  }
}

/** A child's face. `r` is the head's half-width. */
function childFace(r) {
  const f = {}, z = r * 0.88, y = -r * 0.06, wide = r * 0.37, mz = z + r * 0.03;
  const whites = (k) => [-1, 1].map((s) => ball(r * 0.2 * k, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1], 18, 12));
  const darks = (k) => [-1, 1].flatMap((s) => [
    ball(r * 0.132 * k, s * wide * 0.96, y - r * 0.01, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1], 14, 10),
    ball(r * 0.046 * k, s * wide * 0.96 + r * 0.045, y + r * 0.045, z + r * 0.08, '#ffffff', {}, [1, 1], 8, 6),
  ]);
  for (const [key, k] of [['open', 1], ['wide', 1.22]]) {
    f[key] = new THREE.Group();
    const middles = made(darks(k), false);
    f[key].add(made(whites(k), false), middles);
    f[key].userData.middles = middles;
    f[key].userData.reach = r * 0.055;
  }
  const arc = (s, turn, lift) => ring(r * 0.13, r * 0.034, s * wide, y + lift, z + r * 0.04, INK, { rz: turn }, 14, Math.PI);
  f.happy = made([-1, 1].map((s) => arc(s, 0, -r * 0.05)), false);
  f.shut = made([-1, 1].map((s) => arc(s, Math.PI, r * 0.04)), false);
  const line = '#8a2a1c', deep = '#7a1c18';
  f.smile = made([ring(r * 0.2, r * 0.036, 0, y - r * 0.28, mz, line, { rz: Math.PI }, 20, Math.PI)], false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.28, mz), color: deep },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.43, mz + r * 0.01, { sy: 0.55 }), color: '#f27a84' },
  ], false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(r * 0.105, 18), matrix: place(0, y - r * 0.4, mz + r * 0.02, { sy: 1.15 }), color: deep }], false);
  // Sulking: the mouth bent down, and the lower lip pushed out under it.
  f.pout = made([
    ring(r * 0.15, r * 0.034, 0, y - r * 0.5, mz, line, {}, 18, Math.PI),
    ball(r * 0.105, 0, y - r * 0.475, mz - r * 0.015, '#e8766f', { sy: 0.62, sz: 0.9 }, [0.92, 1.08], 14, 10),
  ], false);
  // Nearly giving in: a small crooked line, one end already up.
  f.wobble = made([string([[-r * 0.17, y - r * 0.42, mz], [-r * 0.07, y - r * 0.45, mz + r * 0.02], [r * 0.05, y - r * 0.43, mz + r * 0.02], [r * 0.18, y - r * 0.33, mz]], r * 0.034, line)], false);
  // Lips at the edge of a cup.
  f.sip = made([ball(r * 0.09, 0, y - r * 0.4, mz - r * 0.01, '#d9635c', { sy: 0.6, sz: 0.7 }, [1, 1], 12, 8)], false);
  f.cheeks = [-1, 1].map((s) => {
    const cheek = made([ball(r * 0.14, 0, 0, 0, '#f58f80', { sz: 0.45 }, [1, 1], 14, 10)], false);
    cheek.position.set(s * wide * 1.68, y - r * 0.27, z - r * 0.18);
    return cheek;
  });
  f.brows = [-1, 1].map((s) => {
    const brow = made([pill(r * 0.036, r * 0.2, 0, 0, 0, INK, { rz: Math.PI / 2 }, [1, 1])], false);
    brow.position.set(s * wide, y + r * 0.33, z - r * 0.03);
    brow.userData.home = brow.position.clone(); brow.userData.side = s;
    return brow;
  });
  // The cream left on a lip.
  f.cream = made([-1, 1].map((s) => ball(r * 0.1, s * r * 0.095, y - r * 0.29, mz + r * 0.005, '#fffdf6', { sx: 1.45, sy: 0.62, sz: 0.6, rz: -s * 0.22 }, [0.96, 1.04], 12, 8)), false);
  return f;
}

/* ------------------------------------------------------------ a child -- */

const BUILD = { leg: 0.33, torso: 0.33, head: 0.285, wide: 0.115, arm: 0.42 };
export const FOLK = {
  munna: { skin: '#cf8a55', locks: '#2f1a14', top: '#ff7a1c', trim: '#ffd64a', under: '#fff4e0', shoe: '#c9402f', kurta: true },
  girl: { skin: '#d99a68', locks: '#3a2017', top: '#f0438a', trim: '#ffe0ec', under: '#d99a68', shoe: '#ffd23f', ribbon: '#ffd23f', plaits: true },
  boy: { skin: '#b97845', locks: '#241511', top: '#22b07a', trim: '#e6fff2', under: '#3f66d8', shoe: '#ffffff', kurta: false },
};

/** A child: group's place is the ground; it faces +z. Arms and legs 0 is at its right hand (-x), 1 at +x. */
export function child(kind) {
  const { leg: L, torso: T, head: R, wide: SW, arm: A } = BUILD;
  const c = FOLK[kind];
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  group.add(hips); hips.add(body);
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.066, 0, 0);
    pivot.add(made([pill(c.kurta ? 0.058 : 0.05, L - 0.15, 0, -(L - 0.03) / 2, 0, c.under), ball(0.064, 0, -L + 0.04, 0.026, c.shoe, { sy: 0.64, sz: 1.45 })]));
    hips.add(pivot);
    return pivot;
  });
  const waist = SW * 0.9;
  const parts = [ball(SW * 0.88, 0, T * 0.96, 0, c.top, { sy: 0.45 }, [0.86, 1.04], 18, 10), tube(R * 0.26, R * 0.29, 0.07, 0, T + 0.01, 0, c.skin, {}, 12, [0.82, 0.92])];
  if (c.plaits) {
    parts.push(tube(waist * 0.85, SW * 1.8, T * 0.75, 0, T * 0.14, 0, c.top, {}, 28), tube(SW * 0.84, waist * 0.85, T * 0.5, 0, T * 0.74, 0, c.top), rim(SW * 1.79, 0.04, 0, -T * 0.21, 0, c.trim, 28), rim(waist * 0.88, 0.03, 0, T * 0.5, 0, c.trim));
    parts.push(...[-1, 1].map((s) => ball(0.05, s * 0.04, T * 0.96, SW * 0.7, c.trim, { sx: 1.1, sy: 0.75, sz: 0.4, rx: -0.4 })));
  } else if (c.kurta) {
    // A long kurta to the knee, a gold hem, a gold placket with three buttons.
    parts.push(tube(SW * 0.86, SW * 1.3, T * 1.32, 0, T * 0.3, 0, c.top, {}, 28), rim(SW * 1.305, 0.035, 0, -T * 0.33, 0, c.trim, 28));
    parts.push(pill(0.018, T * 0.4, 0, T * 0.72, SW * 0.93, c.trim, { rx: -0.09 }, [1, 1]), ...[0.88, 0.7, 0.52].map((k) => ball(0.011, 0, T * k, SW * (1.1 + (0.9 - k) * 0.2), '#c9402f', {}, [1, 1], 8, 6)), ring(R * 0.31, 0.017, 0, T * 1.0, 0.012, c.trim, { rx: Math.PI / 2 }));
  } else {
    parts.push(tube(SW * 0.86, SW * 1.06, T * 0.95, 0, T * 0.5, 0, c.top, {}, 26), rim(SW * 1.05, 0.05, 0, T * 0.36, 0, c.trim), tube(SW * 0.98, SW * 1.02, 0.15, 0, -0.005, 0, c.under, {}, 24));
    parts.push(...[-1, 1].map((s) => ball(0.045, s * 0.04, T * 0.97, SW * 0.68, c.trim, { sx: 1.1, sy: 0.7, sz: 0.4, rx: -0.4 })));
  }
  body.add(made(parts));

  const head = new THREE.Group(), skull = new THREE.Group();
  head.position.set(0, T + 0.02, 0); body.add(head);
  skull.position.y = R * 0.93; head.add(skull);
  const round = [ball(R, 0, 0, 0, c.skin, { sy: 0.96, sz: 0.95 }, [0.88, 1.06], 32, 22), ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.98, -R * 0.075, 0, c.skin, { sx: 0.6 }, [0.9, 1.04], 12, 8))];
  round.push({ geometry: new THREE.SphereGeometry(R * 1.035, 28, 14, 0, TAU, 0, Math.PI * 0.53), matrix: place(0, 0, -R * 0.02, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: c.locks, shade: [0.9, 1.5] });
  round.push(ball(R * 0.05, 0, -R * 0.2, R * 0.945, c.skin, { sy: 0.8 }, [0.9, 0.96], 10, 8));
  if (c.plaits) {
    round.push(...[-1, 1].map((s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, c.locks, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5])));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) round.push(ball(R * (0.23 - 0.03 * i), s * R * (1.02 + 0.045 * i), -R * (0.32 + 0.33 * i), -R * 0.1 + R * 0.05 * i, c.locks, { sy: 1.1 }, [0.85, 1.5], 12, 8));
      round.push(ball(R * 0.12, s * R * 1.05, -R * 0.14, -R * 0.02, c.ribbon), ...[-1, 1].map((k) => ball(R * 0.13, s * R * 1.05 + k * R * 0.13, -R * 0.12, R * 0.04, c.ribbon, { sy: 0.7, sz: 0.5, rz: k * 0.4 })));
    }
  } else if (c.kurta) {
    // Munna: a soft fringe swept to one side, and a curl that will not lie down.
    round.push(ball(R * 0.36, -R * 0.4, R * 0.6, R * 0.6, c.locks, { sx: 1.35, sy: 0.6, sz: 0.5, rz: 0.5 }, [0.95, 1.5]), ball(R * 0.34, R * 0.25, R * 0.66, R * 0.62, c.locks, { sx: 1.5, sy: 0.55, sz: 0.5, rz: -0.3 }, [0.95, 1.5]));
    round.push(string([[0, R * 0.95, 0], [R * 0.05, R * 1.2, 0], [R * 0.22, R * 1.27, 0.01], [R * 0.27, R * 1.13, 0.02]], R * 0.055, c.locks));
  } else {
    // The other boy: short springy curls.
    for (let i = 0; i < 9; i += 1) { const a = -1.15 + (i / 8) * 2.3; round.push(ball(R * 0.2, Math.sin(a) * R * 0.88, R * (0.42 + 0.4 * Math.cos(a)), R * (0.62 - 0.2 * Math.abs(a)), c.locks, {}, [0.95, 1.5], 12, 8)); }
  }
  skull.add(made(round));
  const f = childFace(R);
  for (const piece of Object.values(f)) skull.add(...[piece].flat());

  const a = A / 2, ar = 0.038;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group(), elbow = new THREE.Group();
    shoulder.position.set(s * (SW + ar * 0.3), T - ar, 0);
    const sleeve = c.kurta ? c.top : c.skin;
    shoulder.add(made([pill(ar * (c.kurta ? 1.25 : 1.08), a - ar * 1.6, 0, -a / 2, 0, sleeve), ball(ar * 1.7, 0, -ar * 0.5, 0, c.top, { sy: 0.9 })]));
    elbow.position.set(0, -a, 0);
    elbow.add(made([pill(ar * (c.kurta ? 1.12 : 1), a - ar * 2, 0, -a / 2 + ar * 0.3, 0, sleeve), ball(ar * 1.45, 0, -a - ar * 0.2, 0, c.skin, {}, [0.9, 1.04], 14, 10), ...(c.kurta ? [ring(ar * 1.1, 0.012, 0, -a + ar * 0.9, 0, c.trim, { rx: Math.PI / 2 }, 14)] : [])]));
    shoulder.add(elbow); body.add(shoulder);
    return { shoulder, elbow, s };
  });
  return { group, hips, body, head, skull, face: f, mouths: ['smile', 'laugh', 'oh', 'pout', 'wobble', 'sip'], arms, legs, leg: L, torso: T, R, wide: SW, upper: a };
}

/** Put a hand at a place as the body sees it; the shoulder and elbow are worked out. */
export function armTo(who, i, x, y, z, front = 0) {
  const arm = who.arms[i], a = who.upper;
  D.set(x, y, z).sub(arm.shoulder.position);
  const far = clamp(D.length(), 0.02, a * 2 * 0.995);
  D.normalize();
  const bend = Math.acos(clamp(far / (a * 2), -1, 1));
  P.set(arm.s * (0.55 + 0.25 * front), -0.7, -0.4 + 0.5 * front);
  P.addScaledVector(D, -P.dot(D));
  if (P.lengthSq() < 1e-6) P.set(arm.s, 0, 0);
  P.normalize();
  E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
  V.copy(D).multiplyScalar(far).addScaledVector(E, -a).normalize();
  Q.setFromUnitVectors(DOWN, E);
  arm.shoulder.quaternion.copy(Q);
  V.applyQuaternion(Q2.copy(Q).invert());
  arm.elbow.quaternion.setFromUnitVectors(DOWN, V);
}

/* ------------------------------------------------------------- the Moon -- */

const FLAT = 0.52;
/** How far out his face is at a place on it, for a Moon of half-width 1. */
const out = (x, y) => FLAT * Math.sqrt(Math.max(0, 1 - x * x - y * y));

/** Uncle Moon, half-width 1, facing +z: his face, his two hands, his nightcap. */
export function moon() {
  const group = new THREE.Group(), head = new THREE.Group();
  group.add(head);
  const skin = '#ffbf52', soft = '#eda338';
  const parts = [ball(1, 0, 0, 0, skin, { sz: FLAT }, [0.95, 1.0], 56, 36)];
  // A few soft hollows round the edge, as a full moon has, kept off his face.
  for (const [x, y, r] of [[-0.6, 0.52, 0.12], [-0.36, 0.76, 0.07], [0.66, 0.44, 0.1], [0.5, 0.68, 0.06], [-0.6, -0.5, 0.09], [0.55, -0.56, 0.11]]) {
    // Each lies flat on his round face, whichever way it slopes there.
    const n = new THREE.Vector3(x, y, out(x, y) / (FLAT * FLAT)).normalize();
    parts.push({ geometry: new THREE.SphereGeometry(r, 18, 10), matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, out(x, y)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 0.07)), color: soft });
  }
  head.add(made(parts, false, lunar()));

  const f = {}, ey = 0.2, ex = 0.3, ez = out(ex, ey);
  const whites = (k) => [-1, 1].map((s) => ball(0.155 * k, s * ex, ey, ez - 0.02, '#ffffff', { sz: 0.5 }, [1, 1], 22, 14));
  const darks = (k) => [-1, 1].flatMap((s) => [ball(0.1 * k, s * ex * 0.97, ey - 0.01, ez + 0.038, '#2b1a3f', { sz: 0.5 }, [1, 1], 18, 12), ball(0.034 * k, s * ex * 0.97 + 0.035, ey + 0.035, ez + 0.09, '#ffffff', {}, [1, 1], 8, 6)]);
  for (const [key, k] of [['open', 1], ['wide', 1.2]]) {
    f[key] = new THREE.Group();
    const middles = made(darks(k), false);
    f[key].add(made(whites(k), false), middles);
    f[key].userData.middles = middles; f[key].userData.reach = 0.045;
  }
  const arc = (s, turn, lift) => ring(0.12, 0.028, s * ex, ey + lift, ez + 0.04, '#5a3410', { rz: turn }, 18, Math.PI);
  f.happy = made([-1, 1].map((s) => arc(s, 0, -0.05)), false);
  f.shut = made([-1, 1].map((s) => arc(s, Math.PI, 0.04)), false);

  // His mouth, under a white moustache; then the moustache, the nose, the brows and the cheeks.
  const my = -0.36, mz = out(0, my - 0.1) + 0.035;
  f.smile = made([ring(0.2, 0.028, 0, my + 0.03, mz, '#9a3a1c', { rz: Math.PI }, 22, Math.PI)], false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(0.25, 26, Math.PI, Math.PI), matrix: place(0, my + 0.03, mz, { rx: 0.1 }), color: '#7a1c18' },
    { geometry: new THREE.CircleGeometry(0.13, 18, Math.PI, Math.PI), matrix: place(0, my - 0.115, mz + 0.012, { sy: 0.55, rx: 0.1 }), color: '#f27a84' },
  ], false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(0.085, 20), matrix: place(0, my - 0.11, mz + 0.01), color: '#7a1c18' }], false);
  f.yawn = made([{ geometry: new THREE.CircleGeometry(0.16, 26), matrix: place(0, my - 0.15, mz + 0.02, { sy: 1.2, rx: 0.12 }), color: '#7a1c18' }, { geometry: new THREE.CircleGeometry(0.09, 18), matrix: place(0, my - 0.25, mz + 0.03, { sy: 0.6, rx: 0.12 }), color: '#f27a84' }], false);
  f.worry = made([ring(0.12, 0.026, 0, my - 0.2, mz - 0.01, '#9a3a1c', {}, 18, Math.PI)], false);
  // A funny face: a wide mouth with the tongue right out.
  f.tongue = made([
    { geometry: new THREE.CircleGeometry(0.21, 24, Math.PI, Math.PI), matrix: place(0, my + 0.0, mz, { rx: 0.1 }), color: '#7a1c18' },
    ball(0.11, 0.02, my - 0.2, mz + 0.02, '#ff7a8a', { sy: 1.35, sz: 0.4 }, [0.95, 1.05], 16, 12),
  ], false);
  f.munch = made([ball(0.07, 0, my - 0.1, mz - 0.01, '#c9543a', { sy: 0.55, sz: 0.6 }, [1, 1], 12, 8)], false);
  const white = '#fffaf0';
  const tash = [];
  for (const s of [-1, 1]) {
    tash.push(ball(0.12, s * 0.1, -0.245, out(0.1, -0.245) + 0.035, white, { sx: 1.25, sy: 0.72, sz: 0.55, rz: -s * 0.2 }, [0.93, 1.03], 18, 12), ball(0.09, s * 0.235, -0.262, out(0.235, -0.26) + 0.03, white, { sx: 1.35, sy: 0.62, sz: 0.55, rz: s * 0.1 }, [0.93, 1.03], 16, 10), string([[s * 0.28, -0.265, out(0.28, -0.26) + 0.035], [s * 0.38, -0.235, out(0.38, -0.23) + 0.03], [s * 0.425, -0.16, out(0.42, -0.16) + 0.03]], 0.026, white));
  }
  f.nose = made([ball(0.095, 0, -0.1, out(0, -0.1) + 0.05, '#ffb04a', { sz: 0.9, sx: 1.1 }, [0.94, 1.08], 18, 12), ...tash], false);
  f.brows = [-1, 1].map((s) => {
    const brow = made([ball(0.065, -0.07, 0, 0, white, { sx: 1.3, sy: 0.75, sz: 0.5 }, [0.95, 1.03], 12, 8), ball(0.07, 0.03, 0.02, 0, white, { sx: 1.3, sy: 0.75, sz: 0.5 }, [0.95, 1.03], 12, 8), ball(0.05, 0.12, 0.005, 0, white, { sx: 1.3, sy: 0.7, sz: 0.5 }, [0.95, 1.03], 12, 8)], false);
    brow.position.set(s * ex, ey + 0.235, out(ex, ey + 0.23) + 0.02);
    if (s < 0) brow.scale.x = -1;
    brow.userData.home = brow.position.clone(); brow.userData.side = s;
    return brow;
  });
  f.cheeks = [-1, 1].map((s) => {
    const cheek = made([ball(0.15, 0, 0, 0, '#ff9c7a', { sz: 0.4 }, [0.97, 1.04], 20, 12)], false);
    cheek.position.set(s * 0.56, -0.1, out(0.56, -0.1) - 0.02);
    return cheek;
  });
  for (const piece of Object.values(f)) head.add(...[piece].flat());

  // Two soft mittens on short round arms, the same warm gold.
  const hands = [-1, 1].map((s) => {
    const hand = made([ball(0.17, 0, 0, 0, '#ffcb68', { sz: 0.72 }, [0.93, 1.06], 22, 14), ball(0.075, -s * 0.13, 0.09, 0.02, '#ffcb68', { sy: 1.25, rz: s * 0.6 }, [0.93, 1.06], 14, 10), ring(0.115, 0.045, 0, -0.15, 0, '#fff6e2', { rx: Math.PI / 2, sz: 0.9 }, 20)], false, lunar());
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.15, 1, 18), new THREE.MeshStandardMaterial({ color: skin, emissive: '#ffa41f', emissiveIntensity: 0.12, roughness: 0.9, toneMapped: false }));
    arm.userData.castShadow = false; arm.userData.receiveShadow = false;
    group.add(hand, arm);
    return { hand, arm, s };
  });

  // His nightcap: a soft bent cone, striped, a white band and a pompom.
  const cap = new THREE.Group();
  const N = 7, bits = [];
  for (let i = 0; i < N; i += 1) {
    const k = i / N, a = 0.15 + k * 1.75;
    bits.push(tube(0.46 * (1 - (i + 1) / N) ** 0.8 + 0.03, 0.46 * (1 - k) ** 0.8 + 0.03, 0.19, 0.55 * (1 - Math.cos(a * 0.85)), 0.08 + 0.42 * Math.sin(a * 0.9), 0, i % 2 ? '#ffffff' : '#5b8dff', { rz: -a * 0.72, sz: 0.72 }, 24, [0.94, 1.04]));
  }
  bits.push(ring(0.47, 0.085, 0, 0, 0, '#ffffff', { rx: Math.PI / 2, sy: 0.72 }, 30), ball(0.115, 0.6, 0.47, 0, '#ffffff', {}, [0.92, 1.03], 16, 12));
  cap.add(made(bits, false));
  cap.rotation.z = -0.14; cap.position.set(0.1, 0.86, 0.02);
  head.add(cap);
  return { group, head, face: f, mouths: ['smile', 'laugh', 'oh', 'yawn', 'worry', 'tongue', 'munch'], hands, cap };
}

/** Put one of his hands (0 at -x, 1 at +x) at a place, in his own half-widths; its arm follows. */
export function mitten(who, i, x, y, z, turn = 0) {
  const { hand, arm, s } = who.hands[i];
  // The arm comes out of his side for a hand held wide, and from under his chin for one held in front.
  const side = clamp(s * x + 0.35, 0.45, 0.8), low = -Math.sqrt(0.81 - side * side);
  V.set(s * side, low, out(side, low) * 0.5);
  P.set(x, y, z);
  hand.position.copy(P);
  D.subVectors(P, V);
  const long = Math.max(0.05, D.length());
  // The mitten points the way the arm goes, and `turn` more.
  hand.rotation.set(0, 0, Math.atan2(-D.x, D.y) * 0.85 + turn);
  arm.position.copy(V).addScaledVector(D, 0.45);
  arm.scale.set(0.105, long * 0.92, 0.105);
  arm.quaternion.setFromUnitVectors(UP, D.normalize());
}

/* ------------------------------------------------------------ the things -- */

/** A pua: a round golden cake with a frilled edge and a browner middle. */
export function pua() {
  const parts = [ball(0.105, 0, 0, 0, '#f5a623', { sy: 0.34 }, [0.86, 1.1], 22, 12), ball(0.07, 0, 0.016, 0, '#ffc552', { sy: 0.36 }, [1, 1.06], 18, 8)];
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * TAU; parts.push(ball(0.027, Math.cos(a) * 0.095, 0, Math.sin(a) * 0.095, '#e58a1a', { sy: 0.75 }, [0.9, 1.1], 8, 6)); }
  const group = new THREE.Group(), sugar = made(Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, r = 0.075 * Math.sqrt(i / 13); return ball(0.009, Math.cos(a) * r, 0.039 - r * 0.12, Math.sin(a) * r, '#ffffff', {}, [1, 1], 6, 4); }), false);
  group.add(made(parts), sugar);
  group.userData.sugar = sugar;
  return group;
}
/** The pan, its middle at the origin, its handle to +x. */
export function pan() {
  const group = new THREE.Group();
  group.add(made([turned([[0, -0.03], [0.3, -0.03], [0.37, 0.06], [0.385, 0.06], [0.385, 0.075], [0.36, 0.07], [0.295, -0.012], [0, -0.012]], '#e2513f'), { geometry: new THREE.CircleGeometry(0.3, 32), matrix: place(0, -0.008, 0, { rx: -Math.PI / 2 }), color: '#4b3a4f' }, pill(0.03, 0.26, 0.54, 0.06, 0, '#8a4a24', { rz: Math.PI / 2 - 0.1 })], true, glaze()));
  return group;
}
/** A small round stove with a door of fire. */
export function stove() {
  const group = new THREE.Group();
  group.add(made([tube(0.25, 0.29, 0.22, 0, 0.11, 0, '#fff0d2', {}, 32), ring(0.25, 0.022, 0, 0.215, 0, '#d8a765', { rx: Math.PI / 2 }), ...[0, 1, 2].map((i) => ball(0.032, Math.cos(i * 2.1 + 0.5) * 0.2, 0.235, Math.sin(i * 2.1 + 0.5) * 0.2, '#8a7a6a', {}, [1, 1], 10, 8)), ball(0.1, 0, 0.085, 0.225, '#5a3428', { sz: 0.55, sy: 0.8 }, [1, 1], 18, 12)]));
  const fire = new THREE.Mesh(mergeParts([ball(0.055, -0.035, 0.07, 0.275, '#ff7a1a', { sy: 1.1, sz: 0.4 }, [1, 1], 12, 8), ball(0.05, 0.035, 0.068, 0.275, '#ff7a1a', { sy: 1, sz: 0.4 }, [1, 1], 12, 8), ball(0.034, 0, 0.06, 0.3, '#ffe04a', { sy: 1.25, sz: 0.4 }, [1, 1], 12, 8)]), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  fire.userData.castShadow = false; fire.userData.receiveShadow = false;
  group.add(fire);
  group.userData.fire = fire;
  return group;
}
/** The big plate: a steel thaali, seen from above when it is tipped. */
export function thaali() {
  const group = new THREE.Group();
  group.add(made([turned([[0, -0.02], [0.42, -0.02], [0.5, 0.055], [0.525, 0.06], [0.525, 0.045], [0.5, 0.075], [0.41, 0.0], [0, 0.0]], '#b4c6dc', 0, TAU, 44), ring(0.515, 0.014, 0, 0.062, 0, '#e4edf7', { rx: Math.PI / 2 }, 44), ring(0.36, 0.006, 0, 0.004, 0, '#8ea6c4', { rx: Math.PI / 2 }, 40)], true, glaze()));
  return group;
}

const CUP = [[0, 0], [0.062, 0], [0.066, 0.016], [0.058, 0.024], [0.1, 0.07], [0.128, 0.165], [0.133, 0.17], [0.12, 0.17], [0.09, 0.08], [0.05, 0.042], [0, 0.036]];
const cupRow = (y) => { for (let i = 3; i < 5; i += 1) if (y <= CUP[i + 1][1]) return CUP[i][0] + ((y - CUP[i][1]) / (CUP[i + 1][1] - CUP[i][1])) * (CUP[i + 1][0] - CUP[i][0]) + 0.002; return 0.13; };
function cupParts(color, band, from = 0, much = TAU, across = 28) {
  const inner = `#${new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5).getHexString()}`;
  const bandOf = (a, b) => turned([[cupRow(a), a], [cupRow(b), b]], band, from, much, across, [1, 1]);
  // Paler inside, so that a piece lying on its back is seen to be a piece of a cup.
  return [turned(CUP, color, from, much, across), bandOf(0.115, 0.138), turned([[0.1175, 0.168], [0.0875, 0.081], [0.0475, 0.0445], [0, 0.0385]], inner, from, much, across, [1, 1])];
}
/** Munna's little cup, made of the four pieces it breaks into. Its foot is the origin. */
export function breakingCup() {
  const group = new THREE.Group();
  const cuts = [[0, 0.27], [0.27, 0.22], [0.49, 0.29], [0.78, 0.22]];
  group.userData.pieces = cuts.map(([from, much]) => {
    const piece = made(cupParts('#3fb4ff', '#ffffff', from * TAU, much * TAU, 9), true, glaze());
    // The lathe starts at +z and turns toward +x: which way this piece faces.
    piece.userData.way = (from + much / 2) * TAU;
    group.add(piece);
    return piece;
  });
  return group;
}
/** A disc of milk with a spoon of cream on it, for any pot: `r` across, `y` high. */
function milk(r, y, puff) {
  const group = new THREE.Group();
  group.add(made([{ geometry: new THREE.CircleGeometry(r, 28), matrix: place(0, y, 0, { rx: -Math.PI / 2 }), color: '#fffdf4' }], false));
  const cream = made([ball(puff, 0, y, 0, '#fff6dc', { sy: 0.5 }, [0.94, 1.04], 16, 10), ball(puff * 0.7, puff * 0.5, y + puff * 0.2, puff * 0.2, '#fffbea', { sy: 0.6 }, [0.94, 1.04], 14, 8), ball(puff * 0.6, -puff * 0.5, y + puff * 0.15, puff * 0.3, '#fffbea', { sy: 0.6 }, [0.94, 1.04], 14, 8)], false);
  group.add(cream);
  group.userData.cream = cream;
  return group;
}
export function newCup(color, band = '#fff2b8') {
  const group = new THREE.Group();
  group.add(made(cupParts(color, band), true, glaze()));
  const inside = milk(0.112, 0.145, 0.05);
  group.add(inside);
  group.userData.milk = inside;
  return group;
}
/** The big bowl of milk and cream. Its foot is the origin. */
export function milkBowl() {
  const group = new THREE.Group();
  group.add(made([turned([[0, 0], [0.13, 0], [0.14, 0.02], [0.21, 0.07], [0.275, 0.2], [0.29, 0.215], [0.262, 0.215], [0.19, 0.09], [0, 0.04]], '#ffb21f', 0, TAU, 36), rim(0.262, 0.03, 0, 0.165, 0, '#fff2c8', 36), ring(0.278, 0.016, 0, 0.212, 0, '#ffd668', { rx: Math.PI / 2 }, 36)], true, glaze()), milk(0.255, 0.185, 0.1));
  return group;
}
export function broom() {
  const group = new THREE.Group();
  group.add(made([pill(0.014, 0.36, 0, 0.36, 0, '#c98a4a'), tube(0.03, 0.095, 0.2, 0, 0.1, 0, '#ffd668', { sz: 0.55 }, 16, [0.8, 1.05]), rim(0.036, 0.03, 0, 0.19, 0, '#e2513f', 14)]));
  return group;
}
export function dustpan() {
  const group = new THREE.Group();
  group.add(made([{ geometry: new THREE.BoxGeometry(0.4, 0.014, 0.28), matrix: place(0, 0.008, 0), color: '#7ed0a6' }, { geometry: new THREE.BoxGeometry(0.4, 0.08, 0.016), matrix: place(0, 0.045, -0.14), color: '#5cb88a' }, { geometry: new THREE.BoxGeometry(0.016, 0.08, 0.28), matrix: place(0.2, 0.045, 0), color: '#5cb88a' }, pill(0.02, 0.12, 0.29, 0.05, 0, '#5cb88a', { rz: Math.PI / 2 - 0.4 })]));
  return group;
}
