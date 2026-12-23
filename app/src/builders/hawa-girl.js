/**
 * The girl of "Air around us" (hawakhel.js), made like a soft toy.
 *
 * Nobody can see the wind, so she is how it is felt: two plaits, a long
 * scarf and the hem of her frock, which hang straight down in still air and
 * stream to the child's right when it blows. She is built in the way the
 * family of parivarlife is (a big round head, bright eyes, a real smile),
 * with three things added that this lesson needs: cheeks that puff, a chest
 * that fills, and everything loose on her drawn as a string that the wind
 * lifts (`Streamer`).
 *
 * Registers nothing; hawakhel.js uses it.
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

/* ------------------------------------------------------- loose things -- */

/**
 * The line a loose thing makes in the wind: `out` gets `count` + 1 places,
 * from where it is tied to its free end. Still, it hangs straight down; the
 * harder it blows the nearer level it streams, and a wave runs down it.
 * All of it is in the room's own directions: +x is where the wind goes.
 *
 * @param {number} blow  0 still air to 1 a strong wind
 */
export function streamLine(out, count, long, blow, T, { seed = 0, lift = 1.45, wave = 0.3, away = 0 } = {}) {
  const b = smooth(blow), piece = long / count;
  let x = 0, y = 0, z = 0;
  out[0].set(0, 0, 0);
  for (let i = 1; i <= count; i += 1) {
    const k = i / count;
    // Near where it is tied it still hangs a little; further along the wind has it.
    const turn = b * (lift - 0.55 * (1 - k)) + (0.02 + wave * b) * k * Math.sin(T * (2 + 7 * b) - k * 4.2 + seed) + 0.03 * (1 - b) * Math.sin(T * 1.3 + seed) * k;
    const deep = away * b + 0.35 * b * k * Math.sin(T * 6.1 - k * 3.4 + seed * 1.7);
    x += Math.sin(turn) * Math.cos(deep) * piece;
    y -= Math.cos(turn) * piece;
    z += Math.sin(turn) * Math.sin(deep) * piece;
    out[i].set(x, y, z);
  }
  return out;
}

/** A ribbon of cloth tied at one end: striped, soft, drawn as one mesh that is bent every frame. */
export class Ribbon {
  constructor(long, wide, colours, { count = 12, end = 1, lie = 0 } = {}) {
    Object.assign(this, { long, wide, count, end, lie });
    this.line = Array.from({ length: count + 1 }, () => new THREE.Vector3());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 4 * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 4 * 3), 3));
    const colour = new Float32Array(count * 4 * 3), index = [], c = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      c.set(colours[Math.floor((i / count) * colours.length * 0.9999 * (colours.repeat ?? 1)) % colours.length]);
      for (let j = 0; j < 4; j += 1) colour.set([c.r, c.g, c.b], (i * 4 + j) * 3);
      const a = i * 4;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = true;
    this.mesh.userData.receiveShadow = false;
  }

  /** Bend it to the wind. Its width is across the line, turned `lie` out of the picture. */
  blow(blow, T, more) {
    streamLine(this.line, this.count, this.long, blow, T, more);
    // Hanging, it lies over the flare of her skirt instead of going into it.
    if (more?.over) this.line.forEach((v, i) => { v.z += (1 - smooth(blow)) * Math.max(0, (i / this.count) * this.long - 0.14) * more.over; });
    // What would go into the ground lies along it.
    if (more?.floor !== undefined) this.line.forEach((v) => { if (v.y < more.floor) { v.x += (more.floor - v.y) * 0.8; v.y = more.floor; } });
    const p = this.mesh.geometry.getAttribute('position'), n = this.mesh.geometry.getAttribute('normal');
    const edge = (i, side, out) => {
      const a = this.line[Math.max(0, i - 1)], b = this.line[Math.min(this.count, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const k = i / this.count, w = (this.wide / 2) * (1 + (this.end - 1) * k) * side;
      return out.set(this.line[i].x + (-dy / d) * w, this.line[i].y + (dx / d) * w, this.line[i].z + w * this.lie);
    };
    for (let i = 0; i < this.count; i += 1) {
      const dz = (this.line[i + 1].z - this.line[i].z) / (this.long / this.count);
      const dx = this.line[i + 1].x - this.line[i].x, dy = this.line[i + 1].y - this.line[i].y, d = Math.hypot(dx, dy) || 1;
      for (let j = 0; j < 4; j += 1) {
        edge(i + (j >> 1), j & 1 ? 1 : -1, V);
        p.setXYZ(i * 4 + j, V.x, V.y, V.z);
        n.setXYZ(i * 4 + j, (-dx / d) * dz, (-dy / d) * dz, 1);
      }
    }
    p.needsUpdate = true; n.needsUpdate = true;
  }
}

/* --------------------------------------------------------------- a face -- */

function face(r, paint) {
  const f = {};
  const wide = r * 0.37, y = -r * 0.06, z = r * 0.88;
  const arc = (s, up) => ({
    geometry: new THREE.TorusGeometry(r * 0.13, r * 0.034, 6, 14, Math.PI),
    matrix: place(s * wide, y - r * 0.05 * (up ? 1 : -1), z + r * 0.035, { rz: up ? 0 : Math.PI }), color: INK,
  });
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(r * 0.2, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1], 16, 12)), paint, false));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(r * 0.125, s * wide * 0.96, y - r * 0.015, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1], 14, 10),
    ball(r * 0.042, s * wide * 0.96 + r * 0.045, y + r * 0.04, z + r * 0.075, '#ffffff', {}, [1, 1], 8, 6),
  ]), paint, false);
  f.open.add(f.middles);
  f.reach = r * 0.065;
  // Laughing eyes are little hills; eyes gently closed are little bowls with lashes.
  f.happy = made([-1, 1].map((s) => arc(s, true)), paint, false);
  f.calm = made([-1, 1].flatMap((s) => [arc(s, false), ...[-0.6, 0, 0.6].map((a) => slab(r * 0.02, r * 0.07, r * 0.02, s * wide + Math.sin(a) * r * 0.165, y + r * 0.05 - Math.cos(a) * r * 0.165, z + r * 0.03, INK, { rz: a }))]), paint, false);
  f.shut = made([-1, 1].map((s) => slab(r * 0.26, r * 0.045, r * 0.03, s * wide, y - r * 0.02, z + r * 0.035, INK)), paint, false);
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.034, 6, 20, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02, { rz: Math.PI }), color: '#8a2a1c' }], paint, false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.3, z + r * 0.02), color: '#6a1814' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.45, z + r * 0.03, { sy: 0.55 }), color: '#f27a84' },
  ], paint, false);
  // Lips round a breath: a small ring of lip with the dark inside.
  f.oh = made([
    { geometry: new THREE.TorusGeometry(r * 0.09, r * 0.04, 8, 18), matrix: place(0, y - r * 0.42, z + r * 0.02), color: '#c85a50' },
    { geometry: new THREE.CircleGeometry(r * 0.085, 16), matrix: place(0, y - r * 0.42, z + r * 0.022), color: '#6a1814' },
  ], paint, false);
  f.cheeks = [-1, 1].map((s) => {
    const c = new THREE.Group();
    c.position.set(s * wide * 1.5, y - r * 0.3, z - r * 0.2);
    c.add(made([ball(r * 0.13, 0, 0, 0, '#f2907e', { sz: 0.5 }, [1, 1], 14, 10)], paint, false));
    return c;
  });
  f.always = made([
    ball(r * 0.05, 0, y - r * 0.13, z + r * 0.055, '#c98d62', { sy: 0.8 }, [0.95, 1.02], 10, 8),
    ball(r * 0.05, 0, y + r * 0.42, r * 0.895, '#d3263c', { sz: 0.45 }, [1, 1], 10, 8),
    ...[-1, 1].map((s) => slab(r * 0.2, r * 0.04, r * 0.03, s * wide, y + r * 0.26, z, INK, { rz: -s * 0.12 })),
  ], paint, false);
  return f;
}
const EYES = ['open', 'happy', 'calm', 'shut'], MOUTHS = ['smile', 'laugh', 'oh'];

/** Show one face. */
export function look(who, eyes, mouth) {
  for (const e of EYES) who.face[e].visible = e === eyes;
  for (const m of MOUTHS) who.face[m].visible = m === mouth;
}
/** Where open eyes look: 1 is her own +x side; `up` likewise. */
export function gaze(who, side = 0, up = 0) {
  who.face.middles.position.set(clamp(side, -1, 1) * who.face.reach, clamp(up, -1, 1) * who.face.reach * 0.8, 0);
}
/** Cheeks full of air: 0 as they are, 1 quite round. */
export function puffCheeks(who, k) {
  who.face.cheeks.forEach((c, i) => {
    c.scale.set(1 + 0.75 * k, 1 + 0.75 * k, 1 + 1.6 * k);
    c.position.x = (i ? 1 : -1) * who.R * 0.555 * (1 + 0.06 * k);
  });
}

/* ------------------------------------------------------------- the girl -- */

const L = 0.27, T0 = 0.33, R = 0.2, SW = 0.11, A = 0.37;
const SKIN = '#dfa97c', HAIR = '#2a1710', FROCK = '#ff6a00', TRIM = '#fff3d0', SHOE = '#d01545';
const BEADS = 7;

/** She stands on her group's own place and faces +z. 1.27 m tall before `size`. */
export function makeGirl() {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips); hips.add(body);
  const waist = SW * 0.86;

  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.056, 0, 0);
    pivot.add(made([
      pill(0.044, L - 0.128, 0, -(L - 0.03) / 2, 0, SKIN),
      rim(0.047, 0.05, 0, -L + 0.095, 0, '#ffffff', 14),
      ball(0.058, 0, -L + 0.036, 0.026, SHOE, { sy: 0.62, sz: 1.45 }),
    ], paint));
    hips.add(pivot);
    return pivot;
  });

  // The skirt is its own piece, so that the wind can take its hem.
  const skirt = made([
    { geometry: new THREE.CylinderGeometry(waist * 0.87, SW * 1.9, T0 * 0.78, 28, 5), matrix: place(0, T0 * 0.12, 0), color: FROCK, shade: [0.84, 1.04] },
    rim(SW * 1.89, 0.04, 0, -T0 * 0.245, 0, TRIM, 28),
  ], paint);
  skirt.userData.still = skirt.geometry.getAttribute('position').array.slice();
  body.add(skirt);

  // The bodice, which fills when she breathes in. Its middle is at its own middle, so it swells all round.
  const chest = new THREE.Group();
  chest.position.y = T0 * 0.74;
  chest.add(made([
    tube(SW * 0.86, waist * 0.87, T0 * 0.5, 0, 0, 0, FROCK),
    ball(SW * 0.88, 0, T0 * 0.23, 0, FROCK, { sy: 0.42 }, [0.84, 1.04], 18, 10),
    rim(waist * 0.9, 0.028, 0, -T0 * 0.24, 0, TRIM),
    ...[0, 1].map((i) => ball(0.013, 0, T0 * (0.1 - 0.17 * i), SW * (0.9 - 0.05 * i), TRIM, {}, [1, 1], 8, 6)),
  ], paint));
  body.add(chest);

  // All that goes up with a breath: the shoulders, the scarf and the head.
  const upper = new THREE.Group();
  body.add(upper);
  upper.add(made([
    tube(R * 0.26, R * 0.29, 0.07, 0, T0 + 0.01, 0, SKIN, {}, 12, [0.8, 0.9]),
    // The scarf, once round the neck.
    { geometry: new THREE.TorusGeometry(SW * 0.72, 0.034, 10, 26), matrix: place(0, T0 + 0.005, 0.006, { rx: Math.PI / 2 - 0.16, sz: 0.9 }), color: '#008f8a', shade: [0.82, 1.08] },
  ], paint));

  const head = new THREE.Group();
  head.position.y = T0 + 0.02;
  upper.add(head);
  const skull = new THREE.Group();
  skull.position.y = R * 0.93;
  head.add(skull);
  skull.add(made([
    ball(R, 0, 0, 0, SKIN, { sy: 0.96, sz: 0.95 }, [0.9, 1.05], 32, 22),
    ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.98, -R * 0.075, 0, SKIN, { sx: 0.6 }, [0.9, 1.04], 12, 8)),
    ...[-1, 1].map((s) => ball(R * 0.07, s * R * 1.05, -R * 0.27, R * 0.04, '#ffcf3a', {}, [1, 1], 8, 6)),
  ], paint));
  const fringe = (s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, HAIR, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]);
  skull.add(made([
    { geometry: new THREE.SphereGeometry(R * 1.035, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), matrix: place(0, 0, -R * 0.02, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: HAIR, shade: [0.9, 1.5] },
    fringe(-1), fringe(1),
  ], paint));
  const f = face(R, paint);
  for (const piece of Object.values(f)) {
    if (piece instanceof THREE.Object3D && piece !== f.middles) skull.add(piece);
    if (Array.isArray(piece)) piece.forEach((c) => skull.add(c));
  }

  // The plaits: strings of beads tied behind the ears; they follow the wind, not the head's own turn.
  const plaits = [-1, 1].map((s) => {
    const tie = new THREE.Object3D();
    tie.position.set(s * R * 0.98, -R * 0.3, -R * 0.3);
    skull.add(tie);
    const beads = Array.from({ length: BEADS }, (_, i) => made([ball(R * 0.25 * (1 - 0.32 * (i / BEADS)), 0, 0, 0, HAIR, { sy: 1.1 }, [0.85, 1.5], 12, 8)], paint));
    const bow = made([
      ball(R * 0.13, 0, 0, 0, '#f0164f', {}, [1, 1], 10, 8),
      ...[-1, 1].map((q) => ({ geometry: new THREE.ConeGeometry(R * 0.17, R * 0.34, 10), matrix: place(q * R * 0.17, 0, 0, { rz: q * Math.PI / 2, sz: 0.6 }), color: '#f0164f', shade: [0.9, 1.05] })),
    ], paint);
    const tuft = made([{ geometry: new THREE.ConeGeometry(R * 0.15, R * 0.4, 10), matrix: place(0, -R * 0.2, 0, { rz: Math.PI }), color: HAIR, shade: [0.9, 1.4] }], paint);
    group.add(...beads, bow, tuft);
    return { tie, beads, bow, tuft, s, line: Array.from({ length: BEADS + 3 }, () => new THREE.Vector3()) };
  });

  // The scarf's two ends, tied at the front on her +x side.
  const knot = new THREE.Object3D();
  knot.position.set(SW * 0.52, T0 - 0.012, SW * 0.86);
  upper.add(knot);
  const knob = made([ball(0.042, 0, 0, 0, '#008f8a', { sz: 0.8 }, [0.85, 1.08])], paint);
  knot.add(knob);
  const scarf = [0.46, 0.35].map((long) => {
    const stripes = ['#008f8a', '#008f8a', '#ffcf3a', '#008f8a', '#008f8a', '#ffcf3a', '#008f8a', '#ff5a7a'];
    const r = new Ribbon(long, 0.105, stripes, { count: 16, end: 1.25 });
    group.add(r.mesh);
    return r;
  });

  const a = A / 2, ar = 0.038;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (SW + ar * 0.35), T0 - ar * 1.05, 0);
    shoulder.add(made([pill(ar * 1.1, a - ar * 1.6, 0, -a / 2, 0, SKIN), ball(ar * 1.75, 0, -ar * 0.5, 0, FROCK, { sy: 0.8 })], paint));
    const elbow = new THREE.Group();
    elbow.position.y = -a;
    elbow.add(made([pill(ar, a - ar * 1.6, 0, -a / 2, 0, SKIN), ball(ar * 1.42, 0, -a - ar * 0.2, 0, SKIN, {}, [0.9, 1.04], 12, 10)], paint));
    const hand = new THREE.Object3D();
    hand.position.y = -a - ar * 0.2;
    elbow.add(hand);
    shoulder.add(elbow);
    upper.add(shoulder);
    return { shoulder, elbow, hand, s };
  });

  // Where her breath comes from.
  const mouth = new THREE.Object3D();
  mouth.position.set(0, -R * 0.48, R * 1.0);
  skull.add(mouth);

  const who = { group, hips, body, upper, chest, head, skull, face: f, arms, legs, skirt, paint, plaits, scarf, knot, mouth, leg: L, torso: T0, R, wide: SW, reach: A, half: a, tall: L + T0 + 0.02 + R * 1.89, eyesHigh: L + T0 + 0.02 + R * 0.9 };
  look(who, 'open', 'smile');
  return who;
}

/** Give back everything she was made of. */
export function unmakeGirl(who) {
  who.group.removeFromParent();
  who.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  who.scarf.forEach((r) => r.mesh.material.dispose());
  who.paint.dispose();
}

/** Standing, arms down, a breath and a small sway. Each act then moves what it needs. */
export function rest(who, T) {
  who.hips.position.set(0, who.leg, 0);
  who.hips.rotation.set(0, 0, 0);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0.012 * Math.sin(T * 0.9));
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0.02 * Math.sin(T * 0.8));
  who.legs.forEach((leg) => leg.rotation.set(0, 0, 0));
  who.arms.forEach((arm) => { arm.shoulder.rotation.set(0, 0, arm.s * 0.16); arm.elbow.rotation.set(-0.18, 0, 0); });
  fill(who, 0.06 + 0.06 * Math.sin(T * 1.7));
  gaze(who, 0, 0);
  puffCheeks(who, 0);
}
/** Her chest: 0 empty, 1 full of air. The shoulders and the head go up with it. */
export function fill(who, k) {
  who.chest.scale.set(1 + 0.34 * k, 1 + 0.12 * k, 1 + 0.42 * k);
  who.upper.position.y = 0.065 * k;
  who.arms.forEach((arm) => { arm.shoulder.position.x = arm.s * (SW + 0.013 + 0.03 * k); });
  who.knot.position.z = SW * (0.86 + 0.34 * k);
}

/** Walking `gone` metres: legs from the hip, arms the other way. */
export function stride(who, gone, much) {
  if (much <= 0) return;
  const phase = (Math.PI * gone) / 0.36, swing = Math.sin(phase) * 0.5 * much;
  who.legs[0].rotation.x = swing;
  who.legs[1].rotation.x = -swing;
  who.hips.position.y = who.leg + 0.02 * Math.abs(Math.cos(phase)) * much;
  who.body.rotation.x += 0.05 * much;
  for (const arm of who.arms) arm.shoulder.rotation.set(arm.s * swing * 0.7, 0, arm.s * 0.16);
}

/** Put a hand at a place in the body's own measure: +x her +x side, +y up from the hips, +z in front. */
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
/** Put a hand at a place in the room. */
export function reachFor(who, i, place3, much = 1) {
  if (much <= 0) return;
  who.group.updateWorldMatrix(true, true);
  V.copy(place3);
  who.upper.worldToLocal(V);
  armTo(who, i, V.x, V.y, V.z, much);
}
/** Where one of her marks (a hand, her mouth) is in the room. */
export function placeOf(who, mark, out) {
  who.group.updateWorldMatrix(true, true);
  return mark.getWorldPosition(out);
}
/** An arm out to the side, `up` from level (-1 to 1). */
export function spread(who, i, up, much = 1, forward = 0.12) {
  const arm = who.arms[i], e = up * 1.2;
  armTo(who, i, arm.shoulder.position.x + arm.s * who.reach * 0.95 * Math.cos(e), arm.shoulder.position.y + who.reach * 0.95 * Math.sin(e), forward, much);
}
export function wave(who, i, T, much = 1) {
  const arm = who.arms[i], to = Math.sin(T * 8.5);
  armTo(who, i, arm.shoulder.position.x + arm.s * who.reach * (0.5 + 0.14 * to), arm.shoulder.position.y + who.reach * 0.62, who.reach * 0.2, much);
}
export function clap(who, T, much = 1) {
  const apart = Math.abs(Math.sin(T * Math.PI * 2.4)) ** 0.6;
  for (const i of [0, 1]) armTo(who, i, (i ? 1 : -1) * who.reach * (0.04 + 0.22 * apart), who.torso * 0.66, who.wide + who.reach * 0.35, much);
}

const line0 = new THREE.Vector3(), inv = new THREE.Matrix4();
/** Let the wind have her plaits, her scarf and the hem of her frock. Call it last, when she is posed. */
export function inWind(who, blow, T) {
  who.group.updateWorldMatrix(true, true);
  inv.copy(who.group.matrixWorld).invert();
  const back = -who.group.rotation.y;
  who.plaits.forEach((p) => {
    // The one on the child's left goes behind her neck, never across her face.
    streamLine(p.line, BEADS + 2, 0.4, blow * 0.95, T, { seed: p.s * 1.1, lift: p.s < 0 ? 1.5 : 1.52, wave: 0.2, away: p.s < 0 ? -0.35 : 0.05 });
    line0.setFromMatrixPosition(p.tie.matrixWorld).applyMatrix4(inv);
    p.line.forEach((v) => v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, back).add(line0));
    p.beads.forEach((bead, i) => bead.position.copy(p.line[i]));
    p.bow.position.copy(p.line[BEADS]);
    p.tuft.position.copy(p.line[BEADS]);
    V.copy(p.line[BEADS + 2]).sub(p.line[BEADS]).normalize();
    Q.setFromUnitVectors(DOWN, V);
    p.tuft.quaternion.copy(Q); p.bow.quaternion.copy(Q);
  });
  line0.setFromMatrixPosition(who.knot.matrixWorld).applyMatrix4(inv);
  who.scarf.forEach((r, i) => {
    r.mesh.position.copy(line0);
    r.mesh.position.z += 0.012 * (1 - i) + 0.012;
    r.mesh.rotation.y = back;
    r.blow(blow, T, { seed: i * 1.4, lift: 1.62 - i * 0.3, wave: 0.34, away: 0.22, over: 0.45 });
  });
  // The hem.
  const p = who.skirt.geometry.getAttribute('position'), still = who.skirt.userData.still, top = who.torso * 0.5, tall = who.torso * 0.76;
  const cx = Math.cos(back), cz = -Math.sin(back), b = smooth(blow);
  for (let i = 0; i < p.count; i += 1) {
    const x = still[i * 3], y = still[i * 3 + 1], z = still[i * 3 + 2];
    const k = clamp((top - y) / tall, 0, 1) ** 1.5;
    const push = b * k * (0.085 + 0.018 * Math.sin(T * 8 + x * 14 + z * 9));
    p.setXYZ(i, x + push * cx, y + b * k * Math.max(0, x * cx + z * cz) * 0.22, z + push * cz);
  }
  p.needsUpdate = true;
}
