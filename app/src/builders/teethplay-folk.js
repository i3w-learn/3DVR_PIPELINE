/**
 * The people of the teeth lesson, and Toothy, made like one set of soft toys.
 *
 *   person   the little girl (in a frock, or in her night clothes) and the
 *            dentist in a white coat: a big round head with bright eyes and a
 *            real smile, a small body in plain clothes, legs that swing from
 *            the hip, arms with an elbow
 *   toothy   a big white tooth with a kind face, arms, legs and shoes
 *
 * Both have the same handles (`body`, `arms`, `legs`, `face`), so one set of
 * poses moves them all (`armTo`, `reachFor`, `wave`). A lesson about teeth is
 * a lesson about mouths, so a face here has more mouths than eyes: a smile, a
 * laugh that shows a row of white teeth, a mouth opened wide for the dentist
 * with its teeth above and below, a grin with the teeth together for
 * brushing, a yawn, a small round one for spitting, full lips for rinsing,
 * and one sad one, which only Toothy wears and only while the voice says so.
 *
 * Every piece of a face is laid on the curve of the head it is on (`Paper`),
 * so a mouth is on the face and not floating before it when the head turns.
 *
 * Registers nothing; teethplay.js uses it. (The figures grew from those of
 * the family and festivals lessons, copied and not shared, so that each
 * lesson can change its own.)
 */

import { mergeParts, place } from './terrain.js';

const INK = '#3a2414';
const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

export const toyPaint = (more = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, ...more });

/** Many parts, one mesh. */
export function made(parts, paint, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}
export const ball = (r, x, y, z, color, turn = {}, shade = [0.86, 1.06], across = 14, up = 10) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
export const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 22, shade = [0.84, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
export const rim = (r, long, x, y, z, color, sides = 22) => ({ geometry: new THREE.CylinderGeometry(r, r, long, sides, 1, true), matrix: place(x, y, z), color, shade: [0.95, 1.04] });
export const pill = (r, long, x, y, z, color, turn = {}, shade = [0.86, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 12), matrix: place(x, y, z, turn), color, shade });
export const slab = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });

/**
 * A soft block: a ball pushed out towards a box, `w` by `h` by `d` over all.
 * `n` is how square it is (2 is an egg, 4 a cushion). `bend(p)` may move each
 * point once it is shaped (p.x, p.y, p.z in metres).
 */
export function cushion(w, h, d, n = 3, bend = null, across = 20, up = 14) {
  const g = new THREE.SphereGeometry(1, across, up);
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const k = (Math.abs(v.x) ** n + Math.abs(v.y) ** n + Math.abs(v.z) ** n) ** (-1 / n);
    v.set((v.x * k * w) / 2, (v.y * k * h) / 2, (v.z * k * d) / 2);
    if (bend) bend(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------------------------------------------------------------- faces -- */

/** Cut-out pieces laid on a curved face. `surf(x, y)` is how far out the face is there. */
class Paper {
  constructor(surf, unit) { this.surf = surf; this.unit = unit; this.parts = []; }

  lay(g, color, lift) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) p.setZ(i, this.surf(p.getX(i), p.getY(i)) + lift * this.unit);
    g.computeVertexNormals();
    this.parts.push({ geometry: g, matrix: place(0, 0, 0), color });
    return this;
  }

  /** A round or a part of one: `from` and `long` in radians, counted from the right. */
  disc(x, y, rx, ry, color, lift = 0.02, from = 0, long = Math.PI * 2) {
    const g = new THREE.RingGeometry(0.001, 1, 28, 5, from, long);
    g.scale(rx, ry, 1); g.translate(x, y, 0);
    return this.lay(g, color, lift);
  }

  strip(x, y, w, h, color, lift = 0.03) {
    const g = new THREE.PlaneGeometry(w, h, 10, 3);
    g.translate(x, y, 0);
    return this.lay(g, color, lift);
  }

  /** A line bent round a piece of an oval. */
  line(x, y, rx, ry, thick, from, to, color, lift = 0.02) {
    const at = [];
    for (let i = 0; i <= 14; i += 1) {
      const a = from + ((to - from) * i) / 14, px = x + rx * Math.cos(a), py = y + ry * Math.sin(a);
      at.push(new THREE.Vector3(px, py, this.surf(px, py) + lift * this.unit));
    }
    const curve = new THREE.CatmullRomCurve3(at);
    this.parts.push({ geometry: new THREE.TubeGeometry(curve, 18, thick, 6), matrix: place(0, 0, 0), color });
    for (const end of [at[0], at[14]]) this.parts.push(ball(thick, end.x, end.y, end.z, color, {}, [1, 1], 8, 6));
    return this;
  }

  mesh(paint) { return made(this.parts, paint, false); }
}

/**
 * A face's pieces, each its own mesh so that it can be shown or hidden.
 * `r` is what everything is measured by (half a head), `y` where the eyes
 * are, `apart` how far each eye is from the middle.
 */
function face(r, paint, surf, { y = 0, apart = 0.36, brows, lashes, nose, cheek = '#f2907e', drop = 0 }) {
  const f = { root: new THREE.Group() };
  const wide = r * apart, my = y - r * (0.36 + drop);
  const paper = () => new Paper(surf, r);
  const eyeZ = surf(wide, y);

  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(r * 0.205, s * wide, y, eyeZ - r * 0.05, '#ffffff', { sy: 1.12, sz: 0.5 }, [1, 1], 18, 12)), paint, false));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(r * 0.135, s * wide * 0.96, y - r * 0.015, eyeZ + r * 0.03, '#22140e', { sy: 1.1, sz: 0.42 }, [1, 1], 16, 10),
    ball(r * 0.046, s * wide * 0.96 + r * 0.05, y + r * 0.055, eyeZ + r * 0.085, '#ffffff', { sz: 0.5 }, [1, 1], 8, 6),
  ]), paint, false);
  f.open.add(f.middles);
  f.reach = r * 0.06;

  const eyes = (fn) => { const p = paper(); for (const s of [-1, 1]) fn(p, s * wide, s); return p.mesh(paint); };
  // Laughing eyes are two little hills; shut (a blink, sleep) two little bowls.
  f.happy = eyes((p, x) => p.line(x, y - r * 0.05, r * 0.15, r * 0.15, r * 0.034, 0.15, Math.PI - 0.15, INK));
  f.shut = eyes((p, x) => p.line(x, y + r * 0.03, r * 0.15, r * 0.09, r * 0.03, Math.PI + 0.15, Math.PI * 2 - 0.15, INK));

  const DARK = '#8a2430', TONGUE = '#f4808c', WHITE = '#ffffff', LINE = '#d9e2ea';
  f.smile = paper().line(0, my + r * 0.06, r * 0.22, r * 0.17, r * 0.034, Math.PI + 0.2, Math.PI * 2 - 0.2, '#8a2a1c').mesh(paint);
  {
    // A laugh: a half round, a row of white teeth along its top, a tongue.
    const p = paper(), rx = r * 0.36, ry = r * 0.34, ty = my + r * 0.08;
    p.disc(0, ty, rx, ry, DARK, 0.02, Math.PI, Math.PI);
    p.disc(0, ty - ry * 0.98, rx * 0.5, ry * 0.42, TONGUE, 0.03, 0.12, Math.PI - 0.24);
    p.strip(0, ty - ry * 0.155, rx * 1.86, ry * 0.31, WHITE, 0.04);
    for (const i of [-2, -1, 0, 1, 2]) p.strip(i * rx * 0.31, ty - ry * 0.165, r * 0.012, ry * 0.25, LINE, 0.05);
    p.strip(0, ty + r * 0.005, rx * 2.0, r * 0.032, DARK, 0.055); // the lip over the teeth: Toothy's white teeth ran into his white face
    f.laugh = p.mesh(paint);
  }
  {
    // Open wide: a big round, teeth all along the top and the bottom, a tongue between.
    const p = paper(), rx = r * 0.36, ry = r * 0.36, cy = my - r * 0.1;
    p.disc(0, cy, rx, ry, DARK, 0.02);
    p.disc(0, cy - ry * 0.42, rx * 0.52, ry * 0.34, TONGUE, 0.03);
    for (let i = 0; i < 6; i += 1) { const a = Math.PI * (0.2 + 0.12 * i); p.disc(rx * 0.8 * Math.cos(a), cy + ry * 0.76 * Math.sin(a), rx * 0.175, ry * 0.19, WHITE, 0.045); }
    for (let i = 0; i < 6; i += 1) { const a = Math.PI * (1.2 + 0.12 * i); p.disc(rx * 0.8 * Math.cos(a), cy + ry * 0.78 * Math.sin(a), rx * 0.172, ry * 0.165, WHITE, 0.045); }
    f.wide = p.mesh(paint);
    f.wideAt = [0, cy, surf(0, cy)];
  }
  {
    // A grin, the teeth together: how a mouth is held to brush.
    const p = paper(), rx = r * 0.36, ry = r * 0.18, cy = my - r * 0.02;
    p.disc(0, cy, rx * 1.09, ry * 1.18, '#c2555a', 0.02);
    p.disc(0, cy, rx, ry, WHITE, 0.035);
    p.strip(0, cy, rx * 1.96, r * 0.018, LINE, 0.05);
    for (const i of [-2, -1, 0, 1, 2]) p.strip(i * rx * 0.31, cy, r * 0.014, ry * (2 - 0.26 * Math.abs(i)), LINE, 0.05);
    f.grin = p.mesh(paint);
  }
  {
    const p = paper(), cy = my - r * 0.12;
    p.disc(0, cy, r * 0.25, r * 0.33, DARK, 0.02);
    p.disc(0, cy - r * 0.17, r * 0.16, r * 0.13, TONGUE, 0.03);
    f.yawn = p.mesh(paint);
  }
  f.oh = paper().disc(0, my - r * 0.02, r * 0.1, r * 0.11, DARK, 0.03).mesh(paint);
  f.lips = paper().line(0, my + r * 0.0, r * 0.09, r * 0.03, r * 0.04, Math.PI, Math.PI * 2, '#b5484a').mesh(paint);
  f.sad = paper().line(0, my - r * 0.2, r * 0.2, r * 0.17, r * 0.036, 0.25, Math.PI - 0.25, '#7a4038').mesh(paint);
  // Worried brows, up in the middle: only with the sad mouth.
  f.worry = eyes((p, x, s) => p.line(x - s * r * 0.12, y + r * 0.22, r * 0.27, r * 0.13, r * 0.026, s > 0 ? 0.3 : Math.PI - 0.3, s > 0 ? 1.7 : Math.PI - 1.7, INK));

  const always = paper();
  for (const s of [-1, 1]) always.disc(s * wide * 1.72, y - r * 0.3, r * 0.13, r * 0.1, cheek, 0.012);
  if (nose) always.parts.push(ball(r * 0.06, 0, y - r * 0.15, surf(0, y - r * 0.15) + r * 0.01, nose, { sy: 0.8 }, [0.92, 1.02], 10, 8));
  if (brows) for (const s of [-1, 1]) always.line(s * wide, y + r * 0.2, r * 0.17, r * 0.12, r * 0.024, Math.PI * 0.28, Math.PI * 0.72, brows);
  if (lashes) for (const s of [-1, 1]) always.line(s * (wide + r * 0.13), y + r * 0.02, r * 0.14, r * 0.17, r * 0.02, s > 0 ? 0.25 : Math.PI - 0.25, s > 0 ? 0.95 : Math.PI - 0.95, INK, 0.05);
  f.always = always.mesh(paint);

  for (const key of [...EYES, ...MOUTHS, 'worry', 'always']) f.root.add(f[key]);
  f.mouthAt = new THREE.Object3D();
  f.mouthAt.position.set(0, my - r * 0.05, surf(0, my - r * 0.05));
  f.root.add(f.mouthAt);
  return f;
}
const EYES = ['open', 'happy', 'shut'];
const MOUTHS = ['smile', 'laugh', 'wide', 'grin', 'yawn', 'oh', 'lips', 'sad'];

/** Show one face: which eyes, which mouth. */
export function look(who, eyes, mouth) {
  const f = who.face;
  for (const e of EYES) f[e].visible = e === eyes;
  for (const m of MOUTHS) f[m].visible = m === mouth;
  f.worry.visible = mouth === 'sad';
}
/** A face that is alive: it blinks now and then. */
export function blink(who, T, mouth = 'smile') { look(who, (T + who.seed * 2.1) % 3.9 < 0.12 ? 'shut' : 'open', mouth); }
/** Where open eyes look: -1 is the figure's own -x side, 1 its +x; `up` likewise. */
export function gaze(who, side = 0, up = 0) {
  who.face.middles.position.set(clamp(side, -1, 1) * who.face.reach, clamp(up, -1, 1) * who.face.reach * 0.8, 0);
}

/* --------------------------------------------------------------- people -- */

function plait(from, to, thick, color, ribbon, beads = 5) {
  const parts = [];
  for (let i = 0; i < beads; i += 1) {
    const k = i / (beads - 1);
    parts.push(ball(thick * (1 - 0.28 * k), from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k, color, { sy: 1.12 }, [0.85, 1.5], 12, 8));
  }
  parts.push(ball(thick * 0.66, to[0], to[1] - thick * 0.9, to[2], ribbon, {}, [0.95, 1.05], 10, 8));
  parts.push({ geometry: new THREE.ConeGeometry(thick * 0.6, thick * 1.4, 8), matrix: place(to[0], to[1] - thick * 1.9, to[2]), color, shade: [0.9, 1.4] });
  return parts;
}

function hairOf(style, R, color, ribbon) {
  const fringe = (s) => ball(R * 0.375, s * R * 0.425, R * 0.6, R * 0.57, color, { sx: 1.25, sy: 0.56, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5]);
  const parts = [{
    geometry: new THREE.SphereGeometry(R * 1.035, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.53),
    matrix: place(0, 0, -R * 0.02, { rx: style === 'bun' ? -0.5 : -0.42, sy: 0.97, sz: 0.97 }), color, shade: [0.9, 1.5],
  }, fringe(-1), fringe(1)];
  if (style === 'plaits') {
    for (const s of [-1, 1]) parts.push(...plait([s * R * 1.02, -R * 0.12, -R * 0.12], [s * R * 1.24, -R * 0.95, -R * 0.02], R * 0.24, color, ribbon, 4));
  } else {
    parts.push(ball(R * 0.44, 0, R * 0.86, -R * 0.42, color, { sy: 0.9 }, [0.88, 1.5], 16, 12));
    parts.push({ geometry: new THREE.TorusGeometry(R * 0.3, R * 0.05, 6, 16), matrix: place(0, R * 0.66, -R * 0.3, { rx: Math.PI / 2 - 0.5 }), color: ribbon });
  }
  return parts;
}

/** The arms of anybody: a sleeve to the elbow, a forearm, a hand with a thumb that is only seen when it is wanted. */
function armsOn(body, paint, { shoulder: [sx, sy], length: A, thick: ar, sleeve, cuff, skin, puff, hand: big = 1.45 }) {
  const a = A / 2;
  return [-1, 1].map((s) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * sx, sy, 0);
    const upper = [pill(ar * 1.1, Math.max(0.01, a - ar * 1.4), 0, -a / 2, 0, sleeve)];
    if (puff) upper.push(ball(ar * 1.75, 0, -ar * 0.5, 0, puff, { sy: 0.85 }));
    shoulder.add(made(upper, paint));
    const elbow = new THREE.Group();
    elbow.position.set(0, -a, 0);
    elbow.add(made([
      pill(ar, Math.max(0.01, a - ar * 1.4), 0, -a / 2, 0, cuff),
      ball(ar * big, 0, -a - ar * 0.2, 0, skin, {}, [0.9, 1.04], 14, 10),
    ], paint));
    const hand = new THREE.Object3D();
    hand.position.set(0, -a - ar * 0.2, 0);
    elbow.add(hand);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, hand, s };
  });
}

/** Where a round head's skin is. */
const headSkin = (R) => (x, y) => R * 0.95 * Math.sqrt(Math.max(0.02, 1 - (x / R) ** 2 - (y / (0.96 * R)) ** 2));

/**
 * The girl or the dentist. The group's place is the ground under the feet and
 * it faces +z. `spec`: `leg`, `torso`, `head` (half its width), `wide` (half
 * the shoulders), `arm`, `dress` ('frock', 'night', 'coat'), `hair`, colours.
 */
export function person(spec) {
  const { leg: L, torso: T, head: R, wide: SW, arm: A, dress, skin } = spec;
  const paint = toyPaint({ roughness: 0.9 });
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L;
  group.add(hips); hips.add(body);
  const { top, trim } = spec, low = spec.bottom ?? top, waist = SW * 0.86;

  const lr = 0.042 + L * 0.03 + (dress === 'frock' ? 0 : 0.012);
  const hw = Math.max(lr + 0.012, SW * 0.47);
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * hw, 0, 0);
    pivot.add(made([
      pill(lr, Math.max(0.01, L - lr * 2 - 0.04), 0, -(L - 0.03) / 2, 0, dress === 'frock' ? skin : low),
      ball(0.055 + L * 0.03, 0, -L + 0.04, 0.026, spec.shoe, { sy: 0.66, sz: 1.4 }),
    ], paint));
    hips.add(pivot);
    return pivot;
  });

  // Sitting (the frock hides a leg held forward): thighs over the seat, knees, shins and shoes hanging down.
  const sitting = dress === 'frock' ? [-1, 1].map((s) => {
    const thigh = new THREE.Group(), shin = new THREE.Group();
    thigh.position.set(s * hw * 1.12, 0.012, 0);
    thigh.add(made([pill(lr * 1.04, 0.24, 0, 0, 0.17, skin, { rx: Math.PI / 2 })], paint));
    shin.position.set(0, 0, 0.31);
    shin.add(made([
      ball(lr * 1.16, 0, 0, 0, skin),
      pill(lr * 0.96, 0.16, 0, -0.115, 0, skin),
      rim(lr * 1.08, 0.03, 0, -0.17, 0, trim, 14),
      ball(0.055 + L * 0.03, 0, -0.235, 0.026, spec.shoe, { sy: 0.7, sz: 1.4 }),
    ], paint));
    thigh.add(shin); hips.add(thigh); thigh.visible = false;
    return { thigh, shin };
  }) : null;

  const cloth = [];
  const yoke = (w, c) => ball(w, 0, T * 0.975, 0, c, { sy: 0.42 }, [0.84, 1.04], 18, 10);
  if (dress === 'frock') {
    cloth.push(tube(waist * 0.85, SW * 1.75, T * 0.75, 0, T * 0.14, 0, top, {}, 26));
    cloth.push(tube(SW * 0.84, waist * 0.85, T * 0.5, 0, T * 0.74, 0, top), yoke(SW * 0.86, top));
    cloth.push(rim(SW * 1.73, 0.04, 0, -T * 0.215, 0, trim, 26), rim(waist * 0.87, 0.03, 0, T * 0.5, 0, trim));
  } else if (dress === 'night') {
    // Night clothes: a loose top with a round collar, big buttons and stars, and trousers of the same.
    cloth.push(tube(SW * 0.95, SW * 1.16, T + 0.05, 0, T / 2 - 0.03, 0, top, {}, 24), yoke(SW * 0.95, top));
    cloth.push(rim(SW * 1.165, 0.035, 0, -0.035, 0, trim, 24));
    for (const s of [-1, 1]) cloth.push(ball(0.05, s * SW * 0.3, T * 0.94, SW * 0.72, trim, { sy: 0.6, sz: 0.5, rz: -s * 0.4 }));
    for (let i = 0; i < 3; i += 1) cloth.push(ball(0.017, 0, T * (0.16 + 0.24 * i), SW * (1.12 - 0.07 * i), '#ffffff', {}, [1, 1], 8, 6));
    for (const [a, h] of [[-0.6, 0.25], [0.65, 0.42], [-0.7, 0.66], [0.55, 0.08]]) cloth.push(ball(0.02, Math.sin(a) * SW * 1.1, T * h, Math.cos(a) * SW * 1.1, '#ffe27a', {}, [1, 1], 5, 3));
  } else {
    // The dentist's white coat, open at the neck over a bright top, with a pocket.
    cloth.push(tube(SW * 0.98, SW * 1.22, T + L * 0.5, 0, (T - L * 0.5) / 2, 0, top, {}, 26), yoke(SW * 0.98, top));
    cloth.push({ geometry: new THREE.CylinderGeometry(SW * 1.0, SW * 1.03, T * 0.42, 12, 1, true, -0.34, 0.68), matrix: place(0, T * 0.76, 0), color: spec.blouse });
    for (const s of [-1, 1]) cloth.push(slab(SW * 0.3, T * 0.42, 0.018, s * SW * 0.4, T * 0.77, SW * 0.97, '#ffffff', { rz: s * 0.2, ry: s * 0.36 }));
    cloth.push(slab(0.012, T * 0.52 + L * 0.45, 0.012, 0, (T * 0.54 - L * 0.45) / 2, SW * 1.13, '#cfdbe4'));
    for (let i = 0; i < 3; i += 1) cloth.push(ball(0.016, SW * 0.13, T * (0.44 - 0.22 * i), SW * (1.09 + 0.03 * i), '#7cc7bd', {}, [1, 1], 8, 6));
    for (const s of [-1, 1]) cloth.push(slab(SW * 0.52, T * 0.24, 0.016, s * SW * 0.62, T * 0.06, SW * 0.98, '#eef4f8', { ry: s * 0.58 }));
  }
  cloth.push(tube(R * 0.26, R * 0.29, 0.07, 0, T + 0.01, 0, skin, {}, 12, [0.8, 0.9]));
  body.add(made(cloth, paint));

  const head = new THREE.Group(), skull = new THREE.Group();
  head.position.set(0, T + 0.02, 0);
  body.add(head);
  skull.position.y = R * 0.93;
  head.add(skull);
  skull.add(made([
    ball(R, 0, 0, 0, skin, { sy: 0.96, sz: 0.95 }, [0.88, 1.06], 32, 22),
    ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.98, -R * 0.075, 0, skin, { sx: 0.6 }, [0.9, 1.04], 12, 8)),
    ...(spec.earrings ? [-1, 1].map((s) => ball(R * 0.07, s * R * 1.04, -R * 0.26, R * 0.04, spec.earrings, {}, [1, 1], 8, 6)) : []),
  ], paint));
  skull.add(made(hairOf(spec.hair, R, spec.locks, spec.ribbon), paint));
  const f = face(R, paint, headSkin(R), { y: -R * 0.03, brows: spec.locks, lashes: true, nose: spec.nose });
  skull.add(f.root);
  // Cheeks full of water: two soft rounds that swell, one or both.
  const cheeks = [-1, 1].map((s) => {
    const m = made([ball(R * 0.36, 0, 0, 0, skin, {}, [0.92, 1.05], 16, 12), ball(R * 0.13, s * R * 0.12, R * 0.05, R * 0.27, '#f2907e', { sz: 0.35 }, [1, 1], 10, 8)], paint, false);
    m.position.set(s * R * 0.52, -R * 0.42, R * 0.52);
    m.visible = false;
    skull.add(m);
    return m;
  });

  const ar = 0.038 + A * 0.02;
  const arms = armsOn(body, paint, {
    shoulder: [SW + ar * 0.35, T - ar * 1.05], length: A, thick: ar, skin, hand: dress === 'coat' ? 1.35 : 1.4,
    sleeve: dress === 'frock' ? skin : top, cuff: dress === 'frock' ? skin : top, puff: dress === 'frock' ? top : null,
  });
  // A thumb for "well done": it stands up from the fist.
  const thumb = made([pill(ar * 0.52, ar * 1.25, 0, ar * 1.7, 0, skin), ball(ar * 1.42, 0, 0, 0, skin, {}, [0.92, 1.04], 14, 10)], paint, false);
  thumb.visible = false;
  body.add(thumb);

  const who = {
    group, hips, body, head, skull, face: f, cheeks, arms, legs, sitting, paint, thumb,
    spec, seed: spec.seed ?? 0, leg: L, torso: T, R, wide: SW, reach: A, upper: A / 2,
  };
  look(who, 'open', 'smile');
  return who;
}

/* --------------------------------------------------------------- Toothy -- */

/** Toothy's own measures: his body's middle is `MID` over the ground. */
const TOOTH = { w: 0.74, h: 0.84, d: 0.52, n: 3, mid: 0.68, leg: 0.27 };

/** A big tooth with a face. Its group's place is the ground under its feet; it is 1.12 m tall. */
export function toothy() {
  const { w, h, d, n, mid, leg: L } = TOOTH;
  const paint = toyPaint({ roughness: 0.42 });
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = mid;
  group.add(hips); hips.add(body);
  const shell = cushion(w, h, d, n, (p) => {
    // Two soft bumps on top, and two roots below with a gap between.
    const mdl = Math.exp(-((p.x / 0.13) ** 2));
    if (p.y > 0) p.y -= 0.085 * mdl * smooth(p.y / (h * 0.4));
    else { p.y += 0.17 * mdl * smooth(-p.y / (h * 0.42)); const k = smooth(-p.y / (h * 0.5)); p.x *= 1 - 0.13 * k; p.z *= 1 - 0.2 * k; }
  }, 40, 30);
  body.add(made([{ geometry: shell, matrix: place(0, 0, 0), color: '#ffffff', shade: [0.86, 1.02] }], paint));

  const surf = (x, y) => (d / 2) * Math.max(0.05, 1 - Math.abs(x / (w / 2)) ** n - Math.abs(y / (h / 2)) ** n) ** (1 / n);
  const f = face(0.33, paint, surf, { y: 0.09, apart: 0.42, cheek: '#ffa9b0' });
  body.add(f.root);

  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.17, -mid + L, 0);
    pivot.add(made([
      pill(0.062, L - 0.12, 0, -L / 2 + 0.03, 0, '#f3f7fb', {}, [0.86, 1]),
      ball(0.095, 0, -L + 0.06, 0.035, '#ff5a34', { sy: 0.68, sz: 1.4 }),
      ball(0.05, 0, -L + 0.085, 0.09, '#ffffff', { sy: 0.4, sz: 0.7 }),
    ], paint));
    hips.add(pivot);
    return pivot;
  });
  const arms = armsOn(body, paint, { shoulder: [w / 2 - 0.035, 0.0], length: 0.53, thick: 0.05, sleeve: '#f3f7fb', cuff: '#f3f7fb', skin: '#ffffff', hand: 1.6 });
  // The strong arms: a round of muscle on each, seen only when he squeezes.
  const muscles = arms.map((arm) => { const m = made([ball(0.085, 0, 0, 0, '#ffffff', { sy: 1.15 }, [0.9, 1.03])], paint, false); m.position.set(0, -0.13, 0); m.visible = false; arm.shoulder.add(m); return m; });
  // The dark spot the sweets leave.
  const spotPaper = new Paper(surf, 0.33);
  const spot = new THREE.Group(); // it grows from its own middle
  // A small pit: a thin grey rim and a nearly black middle, so it is a hole and not a piece of toffee.
  spotPaper.disc(0.19, -0.19, 0.035, 0.031, '#8d8077', 0.018); spotPaper.disc(0.188, -0.187, 0.026, 0.023, '#1d1411', 0.026);
  const spotMesh = spotPaper.mesh(paint);
  const mz = surf(0.19, -0.19);
  spot.position.set(0.18, -0.19, mz * 0.93); spotMesh.position.set(-0.19, 0.19, -mz);
  spot.add(spotMesh); spot.visible = false; body.add(spot);

  const who = { group, hips, body, head: null, face: f, arms, legs, muscles, spot, paint, seed: 0.7, leg: mid, reach: 0.53, upper: 0.265, tall: 1.12 };
  look(who, 'open', 'smile');
  return who;
}

/* ---------------------------------------------------------------- poses -- */

/** Standing still, arms down, everything put away. Each act then moves what it needs. */
export function rest(who) {
  who.group.visible = true;
  who.group.rotation.set(0, 0, 0);
  who.hips.position.set(0, who.leg, 0);
  who.hips.rotation.set(0, 0, 0);
  who.body.position.set(0, 0, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head?.rotation.set(0, 0, 0);
  who.legs.forEach((leg) => { leg.visible = true; leg.rotation.set(0, 0, 0); });
  who.sitting?.forEach((one) => { one.thigh.visible = false; });
  // Toothy stands with his hands by his hips, as a cheerful tooth does; people let their arms hang.
  who.arms.forEach((arm) => { arm.shoulder.rotation.set(0, 0, arm.s * (who.spot ? 0.75 : 0.24)); arm.elbow.rotation.set(-0.25, 0, who.spot ? -arm.s * 1.15 : 0); });
  who.muscles?.forEach((m) => { m.visible = false; });
  who.cheeks?.forEach((m) => { m.visible = false; });
  if (who.spot) who.spot.visible = false;
  if (who.thumb) who.thumb.visible = false;
  gaze(who, 0, 0);
}

/** Sat on a seat: knees at its edge, shins hanging and swinging a little. */
export function sit(who, T) {
  who.legs.forEach((leg) => { leg.visible = false; });
  who.sitting.forEach((one, i) => { one.thigh.visible = true; one.shin.rotation.x = 0.05 + 0.13 * Math.sin(T * 2.4 + i * Math.PI); });
}

/** Alive while standing: a breath, and a very small sway. */
export function breathe(who, T) {
  who.body.scale.y *= 1 + 0.01 * Math.sin(T * 1.9 + who.seed * 3.1);
  who.body.rotation.z += 0.014 * Math.sin(T * 1.0 + who.seed);
  if (who.head) who.head.rotation.z += 0.03 * Math.sin(T * 0.9 + who.seed * 2);
}

/** Running or walking on the spot it is moved over: `gone` metres so far, `much` 0 to 1. */
export function stride(who, gone, much) {
  if (much <= 0) return;
  const swing = Math.sin(gone * 8.5) * 0.75 * much;
  who.legs[0].rotation.x = swing;
  who.legs[1].rotation.x = -swing;
  who.hips.position.y += 0.05 * Math.abs(Math.cos(gone * 8.5)) * much;
  for (const arm of who.arms) { arm.shoulder.rotation.set(arm.s * swing, 0, arm.s * 0.3); arm.elbow.rotation.set(-1.0 * much, 0, 0); }
}

/**
 * Put a hand at a place given as the body sees it. The shoulder and the elbow
 * are worked out, the elbow hanging down and a little out. `much` is how far
 * to go from the arm as it is (0) to the place (1); `up` lifts the elbow.
 */
export function armTo(who, i, x, y, z, much = 1, up = 0) {
  if (much <= 0) return;
  const arm = who.arms[i], a = who.upper;
  D.set(x, y, z).sub(arm.shoulder.position);
  const far = clamp(D.length(), 0.02, a * 1.99);
  D.normalize();
  const bend = Math.acos(clamp(far / (a * 2), -1, 1));
  P.set(arm.s * 0.6, -0.75 + 1.4 * up, -0.35);
  P.addScaledVector(D, -P.dot(D));
  if (P.lengthSq() < 1e-6) P.set(arm.s, 0, 0);
  P.normalize();
  E.copy(D).multiplyScalar(Math.cos(bend)).addScaledVector(P, Math.sin(bend));
  V.copy(D).multiplyScalar(far).addScaledVector(E, -a).normalize();
  Q.setFromUnitVectors(DOWN, E);
  const k = smooth(much);
  if (k >= 1) arm.shoulder.quaternion.copy(Q); else arm.shoulder.quaternion.slerp(Q, k);
  V.applyQuaternion(Q2.copy(Q).invert());
  Q.setFromUnitVectors(DOWN, V);
  if (k >= 1) arm.elbow.quaternion.copy(Q); else arm.elbow.quaternion.slerp(Q, k);
}

/** Put a hand at a place in the room (its owner's place, turn and lean must already be set). */
export function reachFor(who, i, at, much = 1, up = 0) {
  if (much <= 0) return;
  who.group.updateWorldMatrix(true, true);
  const v = who.body.worldToLocal(new THREE.Vector3().copy(at));
  armTo(who, i, v.x, v.y, v.z, much, up);
}

/** A wave with one arm: up and out, the hand going from side to side. */
export function wave(who, i, t, much = 1) {
  const arm = who.arms[i], A = who.reach, to = Math.sin(t * 8.5);
  armTo(who, i, arm.shoulder.position.x + arm.s * A * (0.42 + 0.16 * to), arm.shoulder.position.y + A * 0.7, A * 0.22, much);
}

/** Both arms up and out: hurray. */
export function cheer(who, t, much = 1) {
  const A = who.reach;
  who.arms.forEach((arm, i) => armTo(who, i, arm.shoulder.position.x + arm.s * A * (0.5 + 0.06 * Math.sin(t * 8 + i)), arm.shoulder.position.y + A * 0.76, A * 0.14, much));
}

/** Clapping in front of the chest. */
export function clap(who, t, much = 1) {
  const apart = Math.abs(Math.sin(t * Math.PI * 2.2)) ** 0.6, A = who.reach;
  const y = who.arms[0].shoulder.position.y - A * (who.spot ? 0.44 : 0.12), // Toothy's face is on his body: he claps under it
    z = (who.wide ?? TOOTH.d / 2) + A * 0.3;
  armTo(who, 0, -A * (0.06 + 0.22 * apart), y, z, much);
  armTo(who, 1, A * (0.06 + 0.22 * apart), y, z, much);
}
