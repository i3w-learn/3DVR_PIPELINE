/**
 * Who is in the poem "तितली रानी": the Butterfly Queen, her small friends,
 * the child, and three flowers with faces. All built here from simple
 * shapes, by one hand, like a set of soft toys (titlinatak.js plays them).
 *
 * The child is made the way the family of parivar-folk.js is (a big round
 * head, bright eyes, a real smile, arms with an elbow that go where the hand
 * is wanted), with two more things this poem needs: eyes that go wide, and a
 * finger to land on.
 *
 * Registers nothing.
 */

import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const INK = '#3a2414';
const DOWN = new THREE.Vector3(0, -1, 0);
const V = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

let shared = null;
const clay = () => (shared ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }));
function made(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), clay());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}
const ball = (r, x, y, z, color, turn = {}, shade = [0.88, 1.05], across = 16, up = 12) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const tube = (top, foot, long, x, y, z, color, turn = {}, sides = 22, shade = [0.86, 1.04]) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade });
const rim = (r, long, x, y, z, color, sides = 26) => ({ geometry: new THREE.CylinderGeometry(r, r, long, sides, 1, true), matrix: place(x, y, z), color, shade: [0.95, 1.04] });
const pill = (r, long, x, y, z, color, turn = {}, shade = [0.88, 1.03]) => ({ geometry: new THREE.CapsuleGeometry(r, long, 4, 10), matrix: place(x, y, z, turn), color, shade });

/* ---------------------------------------------------------------- faces -- */

const EYES = ['open', 'wide', 'happy', 'shut'], MOUTHS = ['smile', 'laugh', 'oh'];

/**
 * A face's pieces, each its own mesh so it can be shown or hidden. `r` is the
 * head's half-width, `flat` a face on a disc and not on a ball (a flower).
 */
function face(r, { flat = false, lashes = false, z = r * 0.88, y = -r * 0.06, wide = r * 0.37, cheek = '#f58f80', eye = 1 } = {}) {
  const f = {};
  const mz = flat ? z + r * 0.02 : z + r * 0.03;
  const lash = (s, up = 0) => (lashes ? [0.25, 0.75].map((k) => pill(r * 0.018, r * 0.07, s * (wide + r * (0.13 + 0.07 * k)), y + r * (0.2 - 0.11 * k) + up, z + r * 0.02, INK, { rz: -s * (0.5 + 0.5 * k) }, [1, 1])) : []);
  const whites = (k) => [-1, 1].flatMap((s) => [ball(r * 0.2 * k, s * wide, y, z - r * 0.09, '#ffffff', { sz: 0.55 }, [1, 1], 18, 12), ...lash(s, r * 0.04 * (k - 1) * 5)]);
  const darks = (k) => [-1, 1].flatMap((s) => [
    ball(r * 0.132 * k, s * wide * 0.96, y - r * 0.01, z + r * 0.015, '#22140e', { sz: 0.55 }, [1, 1], 14, 10),
    ball(r * 0.046 * k, s * wide * 0.96 + r * 0.045, y + r * 0.045, z + r * 0.08, '#ffffff', {}, [1, 1], 8, 6),
  ]);
  for (const [key, k] of [['open', eye], ['wide', eye * 1.22]]) {
    f[key] = new THREE.Group();
    f[key].add(made(whites(k), false));
    const middles = made(darks(k), false);
    f[key].add(middles);
    f[key].userData.middles = middles;
    f[key].userData.reach = r * 0.05;
  }
  const arc = (s, turn, lift) => ({ geometry: new THREE.TorusGeometry(r * 0.13, r * 0.034, 6, 14, Math.PI), matrix: place(s * wide, y + lift, z + r * 0.04, { rz: turn }), color: INK });
  f.happy = made([-1, 1].map((s) => arc(s, 0, -r * 0.05)), false);
  f.shut = made([-1, 1].map((s) => arc(s, Math.PI, r * 0.04)), false);
  f.smile = made([{ geometry: new THREE.TorusGeometry(r * 0.2, r * 0.036, 6, 20, Math.PI), matrix: place(0, y - r * 0.28, mz, { rz: Math.PI }), color: '#8a2a1c' }], false);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(r * 0.25, 22, Math.PI, Math.PI), matrix: place(0, y - r * 0.28, mz), color: '#7a1c18' },
    { geometry: new THREE.CircleGeometry(r * 0.13, 16, Math.PI, Math.PI), matrix: place(0, y - r * 0.43, mz + r * 0.01, { sy: 0.55 }), color: '#f27a84' },
  ], false);
  f.oh = made([{ geometry: new THREE.CircleGeometry(r * 0.095, 18), matrix: place(0, y - r * 0.38, mz + r * 0.02, { sy: 1.1 }), color: '#7a1c18' }], false);
  f.cheeks = made([-1, 1].map((s) => ball(r * 0.125, s * wide * 1.72, y - r * 0.26, z - r * (flat ? 0.03 : 0.17), cheek, { sz: flat ? 0.15 : 0.4 }, [1, 1], 12, 8)), false);
  return f;
}
/** Show one face: which eyes ('open', 'wide', 'happy', 'shut'), which mouth ('smile', 'laugh', 'oh'). */
export function look(who, eyes, mouth) {
  for (const e of EYES) who.face[e].visible = e === eyes;
  for (const m of MOUTHS) who.face[m].visible = m === mouth;
}
/** A face that is alive: it blinks now and then. `T` is the lesson's clock. */
export function blink(who, T, mouth = 'smile') { look(who, (T + who.seed * 1.7) % 3.7 < 0.12 ? 'shut' : 'open', mouth); }
/** Where open eyes look, from the figure's own middle: `side` and `up`, -1 to 1. */
export function gaze(who, side = 0, up = 0) {
  for (const e of ['open', 'wide']) {
    const { middles, reach } = who.face[e].userData;
    middles.position.set(clamp(side, -1, 1) * reach, clamp(up, -1, 1) * reach * 0.8, 0);
  }
}

/* ---------------------------------------------------------- the queen's wings -- */

/** The five colours of her wings, in the order they light up. */
export const GLASS = ['#f0303f', '#ffc917', '#2487f2', '#27b557', '#ff5fae'];

const UPPER = [[0.02, 0.03], [0.10, 0.24], [0.27, 0.43], [0.47, 0.5], [0.63, 0.44], [0.675, 0.28], [0.59, 0.1], [0.4, -0.015], [0.18, -0.04]];
const LOWER = [[0.02, -0.02], [0.2, -0.055], [0.38, -0.08], [0.51, -0.17], [0.52, -0.32], [0.42, -0.46], [0.28, -0.5], [0.16, -0.4], [0.07, -0.2]];
/** The panes: [which wing, angle from, angle to (degrees), out from, out to (shares of the way to the edge), colour]. */
const PANES = [
  [0, 63, 44, 0.6, 0.9, 0], [0, 40, 23, 0.6, 0.9, 1], [0, 18, -1, 0.6, 0.9, 2], [0, 62, 35, 0.2, 0.54, 4], [0, 30, -4, 0.2, 0.54, 3],
  [1, -14, -34, 0.6, 0.89, 4], [1, -39, -62, 0.62, 0.89, 1], [1, -17, -64, 0.24, 0.55, 2],
];

const outline = (points) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(64).slice(0, 64);
/** How far it is from the wing's root to its edge, going out at an angle. */
function reachOf(edge, root, angle) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let far = 0.05;
  edge.forEach((a, i) => {
    const b = edge[(i + 1) % edge.length], ex = b.x - a.x, ey = b.y - a.y, det = dx * -ey + ex * dy;
    if (Math.abs(det) < 1e-9) return;
    const ax = a.x - root[0], ay = a.y - root[1];
    const u = (-ax * ey + ex * ay) / det, w = (dx * ay - dy * ax) / det;
    if (w >= 0 && w <= 1 && u > far) far = u;
  });
  return far;
}
/** A flat shape made a little thick, its middle at z = 0. */
function slice(points, thick) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(p.x, p.y))), { depth: thick, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -thick / 2);
  return g;
}
/** Corners cut off, twice over: a pane with round corners. */
function rounded(points, times = 2) {
  let now = points;
  for (let n = 0; n < times; n += 1) {
    now = now.flatMap((a, i) => { const b = now[(i + 1) % now.length]; return [new THREE.Vector2(a.x * 0.75 + b.x * 0.25, a.y * 0.75 + b.y * 0.25), new THREE.Vector2(a.x * 0.25 + b.x * 0.75, a.y * 0.25 + b.y * 0.75)]; });
  }
  return now;
}

/** The right wing's pieces: the dark leading, the white dots on its rim, and the panes by colour. */
function wingParts(edgeColor, glass, dotColor = '#ffffff') {
  const wings = [{ edge: outline(UPPER), root: [0.02, 0.0] }, { edge: outline(LOWER), root: [0.02, -0.01] }];
  const lead = wings.map(({ edge }, i) => ({ geometry: slice(edge, 0.02), matrix: place(0, 0, -0.008 * i), color: edgeColor }));
  const spot = (w, deg, out) => { const a = deg * Math.PI / 180, r = reachOf(wings[w].edge, wings[w].root, a) * out; return [wings[w].root[0] + Math.cos(a) * r, wings[w].root[1] + Math.sin(a) * r]; };
  for (const [w, degs] of [[0, [56, 47, 38, 29, 20, 11]], [1, [-20, -30, -40, -50, -59]]]) {
    for (const d of degs) { const [x, y] = spot(w, d, 0.945); lead.push(ball(0.0125, x, y, -0.008 * w, dotColor, { sz: 1.05 }, [1, 1], 8, 6)); }
  }
  const panes = glass.map(() => []);
  for (const [w, from, to, inner, outer, c] of PANES) {
    const ring = [];
    for (let i = 0; i <= 4; i += 1) ring.push(new THREE.Vector2(...spot(w, from + (to - from) * (i / 4), outer)));
    for (let i = 4; i >= 0; i -= 1) ring.push(new THREE.Vector2(...spot(w, from + (to - from) * (i / 4), inner)));
    panes[c].push({ geometry: slice(rounded(ring), 0.036), matrix: place(0, 0, -0.008 * w), color: glass[c] });
  }
  return { lead, panes };
}

/** A tube through some places. */
const string = (points, r, color, sides = 6, steps = 14) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), steps, r, sides), matrix: place(0, 0, 0), color });

/**
 * A butterfly, one metre from the top of her wings to the bottom, looking at
 * us, standing up in the air as a storybook one does. The queen has a crown,
 * arms, a tongue and wings whose colours can light up one by one; a friend
 * is the same made plainer.
 */
export function butterfly({ queen = false, glass = GLASS, edge = '#4a2a86', body = '#7c4fd0', skin = '#ffc27d', seed = 0 } = {}) {
  const group = new THREE.Group(), tilt = new THREE.Group();
  group.add(tilt);
  const who = { group, tilt, seed, wings: [], panes: [] };
  const { lead, panes } = wingParts(edge, glass);
  const lit = queen ? glass.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, fog: false })) : null;
  for (const s of [-1, 1]) {
    const side = new THREE.Group(), hinge = new THREE.Group();
    side.scale.x = s; side.position.z = -0.05;
    side.add(hinge); tilt.add(side);
    if (queen) {
      hinge.add(made(lead));
      panes.forEach((list, c) => {
        const mesh = new THREE.Mesh(mergeParts(list), lit[c]);
        mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
        hinge.add(mesh);
      });
    } else hinge.add(made([...lead, ...panes.flat()]));
    who.wings.push(hinge);
  }
  who.lit = lit; who.glass = glass.map((c) => new THREE.Color(c));

  // Her body: a round chest with a soft collar, and a striped tail end.
  const parts = [ball(0.088, 0, -0.01, 0, body, { sy: 1.1 })];
  for (let i = 0; i < 6; i += 1) parts.push(ball(0.08 - i * 0.0085, 0, -0.085 - i * 0.048, -0.002 * i, i % 2 ? body : '#ffd76a', { sy: 0.72 }, [0.9, 1.04], 14, 10));
  if (queen) parts.push(...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; return ball(0.03, Math.cos(a) * 0.075, 0.055, Math.sin(a) * 0.075, '#fff3dc', {}, [0.95, 1.05], 8, 6); }));
  for (const s of [-1, 1]) parts.push(pill(0.013, 0.09, s * 0.04, -0.33, 0.035, edge, { rz: s * 0.18 }), ball(0.026, s * 0.052, -0.395, 0.048, '#ff6f61', { sy: 0.7, sz: 1.3 }, [0.9, 1.05], 10, 8));
  tilt.add(made(parts));

  const head = new THREE.Group();
  head.position.set(0, 0.075, 0.02);
  tilt.add(head);
  const R = queen ? 0.158 : 0.165, up = 0.125;
  const top = [ball(R, 0, up, 0, skin, { sy: 0.96, sz: 0.94 }, [0.9, 1.05], 30, 20)];
  for (const s of [-1, 1]) {
    top.push(string([[s * 0.06, up + R * 0.85, 0], [s * 0.1, up + R * 1.45, 0.01], [s * 0.19, up + R * 1.75, 0.02]], 0.0095, edge), ball(0.026, s * 0.2, up + R * 1.77, 0.02, '#ff8a3c', {}, [0.95, 1.1], 10, 8));
  }
  if (queen) {
    // A tiny gold crown: a band, five points, a pearl on each, a red stone in front.
    const y = up + R * 0.93, N = 25;
    const band = new THREE.CylinderGeometry(0.088, 0.078, 0.075, N * 2, 1, true);
    const at = band.getAttribute('position');
    for (let i = 0; i < at.count; i += 1) if (at.getY(i) > 0) { const a = Math.atan2(at.getX(i), at.getZ(i)); at.setY(i, 0.022 + 0.05 * Math.abs(Math.cos((a * 6) / 2)) ** 1.4); }
    band.computeVertexNormals();
    top.push({ geometry: band, matrix: place(0, y + 0.035, 0.005), color: '#ffbf1f', shade: [0.92, 1.12] });
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; top.push(ball(0.0145, Math.sin(a) * 0.088, y + 0.112, 0.005 + Math.cos(a) * 0.088, '#fff6df', {}, [1, 1], 8, 6)); }
    top.push(ball(0.017, 0, y + 0.03, 0.089, '#e8263f', { sz: 0.6 }, [1, 1.1], 10, 8));
    who.crown = new THREE.Object3D(); who.crown.position.set(0, y + 0.09, 0.09); head.add(who.crown);
  }
  head.add(made(top));
  const skull = new THREE.Group();
  skull.position.y = up;
  head.add(skull);
  who.face = face(R, { lashes: queen, eye: 1.12 });
  Object.values(who.face).forEach((m) => skull.add(m));
  who.head = head; who.skull = skull; who.R = R;

  who.arms = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.075, 0.02, 0.03);
    arm.add(made([pill(0.014, 0.1, 0, -0.065, 0, edge), ball(0.026, 0, -0.135, 0, skin, {}, [0.95, 1.05], 10, 8)]));
    tilt.add(arm);
    return arm;
  });
  look(who, 'open', 'smile');
  return who;
}
/** Where her feet are and her mouth, from her middle, in her own metres. */
export const FEET = -0.405;
export const LIPS = [0, 0.145, 0.165];

/** Fold both wings back: 0 flat open to us, 1 shut behind her. */
export function fold(who, k) { for (const w of who.wings) w.rotation.y = k * 1.45; }

/** How her wings shine: `glow[c]` for each colour, -1 pale, 0 as they are, 1 lit. */
const WHITE = new THREE.Color('#fff8ee');
export function shineWings(who, glow) {
  who.lit.forEach((m, c) => {
    const g = glow[c];
    const pale = clamp(-g, 0, 1), up = clamp(g, 0, 1.6);
    // As they are: the true colour. Lit: brighter still, towards light itself, and then back.
    m.color.copy(who.glass[c]).lerp(WHITE, pale * 0.82 + 0.42 * clamp(up, 0, 1));
  });
}

/* -------------------------------------------------------------- flowers -- */

/**
 * A toy flower on a short stem, a face in its middle. `r` is its half-width,
 * `stem` how high its middle is. Its group's place is the ground.
 */
export function flower({ r, stem, petal, inner, disc = '#ffe39a', petals = 9, seed = 0, leaf = '#58b368' }) {
  const group = new THREE.Group(), stalk = new THREE.Group(), head = new THREE.Group();
  group.add(stalk);
  stalk.add(made([tube(0.022, 0.03, stem, 0, stem / 2, -0.02, leaf, {}, 10)]));
  const leaves = [-1, 1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(s * 0.02, stem * 0.3, 0.02);
    hinge.add(made([ball(r * 0.42, s * r * 0.4, 0, 0, leaf, { sy: 0.42, sz: 0.2 }, [0.85, 1.12], 16, 10)]));
    stalk.add(hinge);
    return hinge;
  });
  head.position.set(0, stem, 0);
  stalk.add(head);
  const parts = [];
  for (const [ring, color, out, wide, z, k] of [[0, petal, 0.63, 0.37, -0.03, 1], [1, inner, 0.5, 0.29, 0.01, 0.92]]) {
    for (let i = 0; i < petals; i += 1) {
      const a = ((i + ring * 0.5) / petals) * TAU + Math.PI / 2;
      parts.push(ball(r * wide, Math.cos(a) * r * out * k, Math.sin(a) * r * out * k, z, color, { sy: 0.68, sz: 0.22, rz: a, ry: 0 }, [0.93, 1.07], 16, 10));
    }
  }
  const d = r * 0.62;
  parts.push(ball(d, 0, 0, 0.02, disc, { sz: 0.34 }, [0.93, 1.05], 28, 18));
  head.add(made(parts));
  // The little cup of nectar at the top of its middle: where she drinks, over the face.
  const cup = [0, d * 0.7, 0.02 + d * 0.3];
  head.add(made([ball(d * 0.2, cup[0], cup[1], cup[2] - d * 0.05, '#e08a12', { sz: 0.35, sy: 0.7 }, [0.95, 1.05], 14, 10)], false));
  const drop = new THREE.Mesh(new THREE.SphereGeometry(d * 0.17, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffb400', emissive: '#ff9d00', emissiveIntensity: 0.55, roughness: 0.15 }));
  drop.userData.castShadow = false;
  drop.position.set(cup[0], cup[1], cup[2] + d * 0.06);
  head.add(drop);
  const who = { group, stalk, head, leaves, drop, seed, r, stem, face: face(d * 0.98, { flat: true, z: 0.02 + d * 0.33, y: -d * 0.06, cheek: '#ff8f7a', eye: 1.1 }) };
  Object.values(who.face).forEach((m) => head.add(m));
  look(who, 'open', 'smile');
  return who;
}

/* ------------------------------------------------------------ the child -- */

const KID = { leg: 0.33, torso: 0.33, head: 0.285, wide: 0.115, arm: 0.4, skin: '#cf8a55', locks: '#3a2017', top: '#ff6433', trim: '#fff3dc', shoe: '#3f7fd6', ribbon: '#ffd23f' };

/** The child: a girl in an orange frock with two plaits. Her group's place is the ground; she faces +z. */
export function child(seed = 1) {
  const { leg: L, torso: T, head: R, wide: SW, arm: A, skin, locks, top, trim, shoe, ribbon } = KID;
  const group = new THREE.Group(), hips = new THREE.Group(), body = new THREE.Group();
  hips.position.y = L; group.add(hips); hips.add(body);
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.06, 0, 0);
    pivot.add(made([pill(0.046, L - 0.13, 0, -(L - 0.03) / 2, 0, skin), rim(0.05, 0.05, 0, -L + 0.1, 0, '#ffffff', 14), ball(0.062, 0, -L + 0.04, 0.026, shoe, { sy: 0.64, sz: 1.45 })]));
    hips.add(pivot);
    return pivot;
  });
  const waist = SW * 0.86;
  body.add(made([
    tube(waist * 0.85, SW * 1.9, T * 0.75, 0, T * 0.14, 0, top, {}, 28),
    tube(SW * 0.84, waist * 0.85, T * 0.5, 0, T * 0.74, 0, top),
    ball(SW * 0.86, 0, T * 0.97, 0, top, { sy: 0.42 }, [0.86, 1.04], 18, 10),
    rim(SW * 1.88, 0.045, 0, -T * 0.21, 0, trim, 28), rim(waist * 0.88, 0.03, 0, T * 0.5, 0, trim),
    // A round white collar, and a little daisy pinned on.
    ...[-1, 1].map((s) => ball(0.05, s * 0.04, T * 0.96, SW * 0.7, trim, { sx: 1.1, sy: 0.75, sz: 0.4, rx: -0.4 })),
    tube(R * 0.26, R * 0.29, 0.07, 0, T + 0.01, 0, skin, {}, 12, [0.82, 0.92]),
  ]));

  const head = new THREE.Group();
  head.position.set(0, T + 0.02, 0);
  body.add(head);
  const skull = new THREE.Group();
  skull.position.y = R * 0.93;
  head.add(skull);
  const round = [ball(R, 0, 0, 0, skin, { sy: 0.96, sz: 0.95 }, [0.88, 1.06], 32, 22), ...[-1, 1].map((s) => ball(R * 0.2, s * R * 0.98, -R * 0.075, 0, skin, { sx: 0.6 }, [0.9, 1.04], 12, 8))];
  round.push(
    { geometry: new THREE.SphereGeometry(R * 1.035, 28, 14, 0, TAU, 0, Math.PI * 0.53), matrix: place(0, 0, -R * 0.02, { rx: -0.42, sy: 0.97, sz: 0.97 }), color: locks, shade: [0.9, 1.5] },
    ...[-1, 1].map((s) => ball(R * 0.375, s * R * 0.425, R * 0.575, R * 0.59, locks, { sx: 1.25, sy: 0.6, sz: 0.5, rz: -s * 0.5 }, [0.95, 1.5])),
    ball(R * 0.05, 0, -R * 0.2, R * 0.945, '#c98553', { sy: 0.8 }, [0.95, 1.02], 10, 8),
  );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) round.push(ball(R * (0.23 - 0.03 * i), s * R * (1.02 + 0.045 * i), -R * (0.32 + 0.33 * i), -R * 0.1 + R * 0.05 * i, locks, { sy: 1.1 }, [0.85, 1.5], 12, 8));
    round.push(ball(R * 0.12, s * R * 1.05, -R * 0.14, -R * 0.02, ribbon), ...[-1, 1].map((k) => ball(R * 0.13, s * R * 1.05 + k * R * 0.13, -R * 0.12, R * 0.04, ribbon, { sy: 0.7, sz: 0.5, rz: k * 0.4 })));
    round.push({ geometry: new THREE.ConeGeometry(R * 0.11, R * 0.26, 8), matrix: place(s * R * 1.17, -R * 1.58, R * 0.05), color: locks, shade: [0.9, 1.4] });
  }
  skull.add(made(round));
  const f = face(R);
  Object.values(f).forEach((piece) => skull.add(piece));

  const a = A / 2, ar = 0.038;
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group(), elbow = new THREE.Group(), hand = new THREE.Object3D();
    shoulder.position.set(s * (SW + ar * 0.3), T - ar, 0);
    shoulder.add(made([pill(ar * 1.08, a - ar * 1.6, 0, -a / 2, 0, skin), ball(ar * 1.8, 0, -ar * 0.5, 0, top, { sy: 0.85 })]));
    elbow.position.set(0, -a, 0);
    elbow.add(made([pill(ar, a - ar * 1.6, 0, -a / 2, 0, skin), ball(ar * 1.4, 0, -a - ar * 0.2, 0, skin, {}, [0.9, 1.04], 14, 10)]));
    // One finger held out, for a butterfly to stand on.
    const finger = made([pill(0.016, 0.07, 0, -a - ar * 0.2 - 0.075, 0, skin)]);
    elbow.add(finger);
    hand.position.set(0, -a - ar * 0.2, 0);
    elbow.add(hand); shoulder.add(elbow); body.add(shoulder);
    return { shoulder, elbow, hand, finger, s };
  });
  const who = { group, hips, body, head, skull, face: f, arms, legs, seed, leg: L, torso: T, R, wide: SW, reach: A, upper: a, front: SW * 0.95, eyesHigh: L + T + 0.02 + R * 0.9 };
  look(who, 'open', 'smile');
  return who;
}

/** Standing still, arms down. Each act then moves what it needs. */
export function rest(who) {
  who.group.rotation.set(0, 0, 0);
  who.hips.position.set(0, who.leg, 0);
  who.body.rotation.set(0, 0, 0);
  who.body.scale.set(1, 1, 1);
  who.head.rotation.set(0, 0, 0);
  who.legs.forEach((leg) => leg.rotation.set(0, 0, 0));
  who.arms.forEach((arm) => { arm.shoulder.rotation.set(0, 0, arm.s * 0.3); arm.elbow.rotation.set(-0.2, 0, 0); arm.finger.visible = false; });
  gaze(who, 0, 0);
}
/** Put a hand at a place as the body sees it; the shoulder and elbow are worked out. `much` is how far to go there from the arm as it is. */
export function armTo(who, i, x, y, z, much = 1) {
  if (much <= 0) return;
  const arm = who.arms[i], a = who.upper;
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
export function reachFor(who, i, x, y, z, much = 1) {
  if (much <= 0) return;
  who.group.updateWorldMatrix(true, true);
  V.set(x, y, z);
  who.body.worldToLocal(V);
  armTo(who, i, V.x, V.y, V.z, much);
}
export function wave(who, i, t, much = 1) {
  const arm = who.arms[i], A = who.reach, to = Math.sin(t * 8);
  armTo(who, i, arm.shoulder.position.x + arm.s * A * (0.72 + 0.12 * to), arm.shoulder.position.y + A * 0.6, A * 0.2, much);
}
export function clap(who, t, much = 1) {
  const apart = Math.abs(Math.sin(t * Math.PI * 2)) ** 0.6, y = who.torso * 0.6, z = who.front + who.reach * 0.36;
  armTo(who, 0, -who.reach * (0.06 + 0.22 * apart), y, z, much);
  armTo(who, 1, who.reach * (0.06 + 0.22 * apart), y, z, much);
}
/** Look at a place in the room: the head goes `much` of the way, the eyes `eyes`. */
export function faceTo(who, x, y, z, much = 1, eyes = much) {
  who.group.updateWorldMatrix(true, false);
  V.set(x, y, z);
  who.group.worldToLocal(V);
  const side = Math.atan2(V.x, Math.max(0.05, V.z)), up = Math.atan2(V.y - who.eyesHigh, Math.hypot(V.x, V.z));
  who.head.rotation.y += clamp(side, -0.9, 0.9) * 0.75 * much;
  who.head.rotation.x += -clamp(up, -0.6, 0.6) * 0.7 * much;
  gaze(who, clamp(side * 1.4, -1, 1) * eyes, clamp(up * 1.6, -1, 1) * eyes);
}
