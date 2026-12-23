/**
 * Who gives us what: a little play on one low green stand close to the child
 * (tools/build/animalproducts.js).
 *
 *   animalgifts   the pale round of light, the stand, a cow, a hen, a sheep
 *                 and a bee, one toy child, the thing each animal gives, and
 *                 the words
 *
 * The acts, in step order:
 *
 *   1 hello    the child walks in and waves; the four animals peep in from
 *              the sides; milk, an egg, a ball of wool and honey pop up small
 *   2 cow      she walks to the middle, swings her tail and her bell
 *   3 milk     the child milks her into a pail, pours a glass, drinks
 *   4 hen      she trots in, flaps and pecks
 *   5 eggs     she stands up off three white eggs; they go into a basket
 *   6 sheep    it trots in and gives a skip
 *   7 wool     a gentle haircut; one cloud of wool; a ball of yarn; needles
 *              knit a sweater; the child wears it and hugs the sheep
 *   8 bee      it flies in and does a loop
 *   9 flowers  it dips into three flowers, a golden sparkle from each
 *  10 honey    a honeycomb fills, honey runs into a jar, the child tastes it
 *
 * Everything is a pure sum of the step's own clock (lesson-seconds.js), so
 * every headset shows the same moment and Pause holds it. When each word is
 * spoken, in each of the four languages, is in SPOKEN.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { mergeParts, place } from './terrain.js';

/* ------------------------------------------------------------- the clock -- */

/**
 * Seconds from the start of the step to each word that is acted, measured in
 * the clips. `name`: the animal's name. `gives`: where the giving starts.
 * `thing`: the name of what is given.
 */
const SPOKEN = {
  en: { 1: { animals: 1.6, what: 4.3 }, 2: { name: 1.05 }, 3: { gives: 0.95, thing: 1.5 }, 4: { name: 0.95 }, 5: { gives: 1.1, thing: 1.6 }, 6: { name: 1.0 }, 7: { gives: 1.0, thing: 1.6, makes: 2.8 }, 8: { name: 0.95 }, 9: { gives: 0.9, thing: 2.1 }, 10: { gives: 0.95, thing: 1.5 } },
  hi: { 1: { animals: 1.55, what: 4.7 }, 2: { name: 0.5 }, 3: { gives: 0.8, thing: 1.05 }, 4: { name: 0.5 }, 5: { gives: 0.85, thing: 1.3 }, 6: { name: 0.5 }, 7: { gives: 0.8, thing: 1.2, makes: 2.75 }, 8: { name: 0.45 }, 9: { gives: 0.9, thing: 0.95 }, 10: { gives: 0.9, thing: 1.35 } },
  mr: { 1: { animals: 1.7, what: 5.25 }, 2: { name: 0.5 }, 3: { gives: 1.0, thing: 1.55 }, 4: { name: 0.5 }, 5: { gives: 1.1, thing: 1.65 }, 6: { name: 0.5 }, 7: { gives: 0.85, thing: 1.35, makes: 3.1 }, 8: { name: 0.6 }, 9: { gives: 1.0, thing: 1.15 }, 10: { gives: 1.1, thing: 1.7 } },
  or: { 1: { animals: 2.3, what: 6.6 }, 2: { name: 0.85 }, 3: { gives: 0.8, thing: 1.25 }, 4: { name: 0.95 }, 5: { gives: 0.95, thing: 1.4 }, 6: { name: 0.9 }, 7: { gives: 1.2, thing: 1.85, makes: 3.7 }, 8: { name: 0.85 }, 9: { gives: 0.9, thing: 1.6 }, 10: { gives: 1.0, thing: 1.65 } },
};
/** The language the class hears: the folder of the clip that plays, or the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return SPOKEN[lang] ?? SPOKEN.en;
}

/** How long each step lasts, in seconds: the last moment of one act is where the next begins. The builder tool sets it. */
let LONG = [];

const { PI } = Math;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** Arrives fast and settles slowly. */
const settle = (t, from, to) => { const k = 1 - clamp01((t - from) / (to - from)); return 1 - k * k * k; };
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.28 * Math.sin(PI * u)); };
const mixn = (a, b, k) => a + (b - a) * k;
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };
/** Every place is [x, y, z] on the stand: metres right, up from its top, and towards the child. */
const between = (a, b, k) => [mixn(a[0], b[0], k), mixn(a[1], b[1], k), mixn(a[2], b[2], k)];
/** From one place to another over a hill `up` high. */
const over = (a, b, k, up) => { const p = between(a, b, k); p[1] += up * Math.sin(PI * clamp01(k)); return p; };

/* ------------------------------------------------------------- materials -- */

let made = null;
function stuff() {
  if (made) return made;
  const std = (more) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, toneMapped: false, ...more });
  made = {
    soft: std({ roughness: 0.82 }),
    shiny: std({ roughness: 0.24 }),
    steel: std({ roughness: 0.3, metalness: 0.35, side: THREE.DoubleSide }),
    cloth: std({ roughness: 0.9, side: THREE.DoubleSide }),
    honey: new THREE.MeshStandardMaterial({ color: '#ffa000', emissive: '#c86a00', emissiveIntensity: 0.3, roughness: 0.16, toneMapped: false }),
    milk: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.18, roughness: 0.4, toneMapped: false }),
    glass: new THREE.MeshStandardMaterial({ color: '#eefaff', roughness: 0.08, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }),
    wing: new THREE.MeshBasicMaterial({ color: '#f4fcff', toneMapped: false, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }),
  };
  return made;
}
function mesh(parts, material = stuff().soft, shadow = true) {
  const m = new THREE.Mesh(Array.isArray(parts) ? mergeParts(parts) : parts, material);
  m.userData.castShadow = shadow;
  m.userData.receiveShadow = false;
  return m;
}
/** A see-through thing, drawn after the rest and in a fixed order. */
function clear(geometry, material, order) {
  const m = mesh(geometry, material, false);
  m.renderOrder = order;
  return m;
}
const ball = (r, across = 18, down = 13) => new THREE.SphereGeometry(r, across, down);
const lathe = (outline, sides = 32) => new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), sides);
const V = (a) => new THREE.Vector3(...a);
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
/** A soft tube through a list of places. */
const tube = (points, r, color, { bits = 14, sides = 8, shade } = {}) => ({ geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(V)), bits, r, sides), color, shade });
/** A round limb between two places, thicker at one end. */
function limb(a, b, r0, r1, color, shade) {
  const from = V(a), axis = V(b).sub(from), long = axis.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, axis.normalize());
  const m = new THREE.Matrix4().compose(V(a).add(V(b)).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  return [
    { geometry: new THREE.CylinderGeometry(r1, r0, long, 16, 1, true), matrix: m, color, shade },
    { geometry: ball(r0, 14, 10), matrix: place(...a), color, shade },
    { geometry: ball(r1, 14, 10), matrix: place(...b), color, shade },
  ];
}
const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
/** A point on the front of an egg-shaped thing at (x, y), a hair in front of it. */
const front = ([cx, cy, cz], [rx, ry, rz], x, y, out = 0.004) => [x, y, cz + rz * Math.sqrt(Math.max(0.02, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)) + out];
/** A smile drawn on the front of an egg-shaped thing. */
function smile(c, r, { y, wide, drop, thick, color }) {
  const at = [];
  for (let i = -4; i <= 4; i += 1) at.push(front(c, r, (i / 4) * wide, y + drop * (i / 4) ** 2));
  return [tube(at, thick, color, { bits: 20, sides: 7 }), ...[at[0], at[8]].map((p) => ({ geometry: ball(thick * 1.25, 8, 6), matrix: place(...p), color }))];
}
/** A patch of colour lying on an egg-shaped thing, looking out along `dir`, `wide` radians across, with a wavy edge. */
function patch(c, r, dir, wide, color, seed = 0, wave = 0.16) {
  const g = new THREE.SphereGeometry(1, 40, 9, 0, PI * 2, 0, wide);
  const p = g.getAttribute('position'), q = new THREE.Quaternion().setFromUnitVectors(UP, V(dir).normalize()), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const round = Math.atan2(v.z, v.x), away = Math.acos(clamp01(v.y)) * (1 + wave * Math.sin(3 * round + seed) + wave * 0.6 * Math.sin(2 * round + seed * 2.3));
    v.set(Math.sin(away) * Math.cos(round), Math.cos(away), Math.sin(away) * Math.sin(round)).applyQuaternion(q);
    p.setXYZ(i, c[0] + v.x * r[0] * 1.012, c[1] + v.y * r[1] * 1.012, c[2] + v.z * r[2] * 1.012);
  }
  g.computeVertexNormals();
  return { geometry: g, color };
}

/* ------------------------------------------------------------- the faces -- */

const INK = '#2a1a14';
/**
 * Two eyes, the same kind for everyone in the play: white, a big dark middle,
 * a spark of light; or two little hills when they are glad. `x` is how far
 * each is from the middle, `turn` how far each looks out to its own side.
 */
function eyes(parent, { x, y, z, r, turn = 0.25, ink = INK, tip = 0 }) {
  const sides = [-1, 1].map((s) => {
    const at = joint(parent, s * x, y, z);
    at.rotation.set(tip, s * turn, 0);
    const open = joint(at), glad = mesh([{ geometry: new THREE.TorusGeometry(r * 0.72, r * 0.17, 7, 18, PI), matrix: place(0, -r * 0.3, r * 0.52), color: ink }], stuff().soft, false);
    open.add(mesh([{ geometry: ball(r, 22, 16), matrix: place(0, 0, 0, { sy: 1.12, sz: 0.55 }), color: '#ffffff' }], stuff().shiny, false));
    const middle = mesh([
      { geometry: ball(r * 0.68, 18, 13), matrix: place(0, 0, r * 0.3, { sy: 1.1, sz: 0.5 }), color: '#1d1210' },
      { geometry: ball(r * 0.2, 9, 7), matrix: place(r * 0.22, r * 0.3, r * 0.6), color: '#ffffff' },
      { geometry: ball(r * 0.1, 8, 6), matrix: place(-r * 0.2, -r * 0.25, r * 0.62), color: '#ffffff' },
    ], stuff().shiny, false);
    open.add(middle);
    at.add(glad);
    return { open, glad, middle };
  });
  return {
    r,
    /** `glad` 0 or 1; `side` and `up` (-1 to 1) where they look; they blink in their own time. */
    set(glad, side = 0, up = 0, T = 0, seed = 0) {
      const beat = (T + seed * 1.37) % (3.1 + seed * 0.23);
      const shut = beat < 0.13;
      for (const e of sides) {
        e.open.visible = !glad; e.glad.visible = Boolean(glad);
        e.open.scale.y = shut ? 0.1 : 1;
        e.middle.position.set(side * r * 0.24, up * r * 0.24, 0);
      }
    },
  };
}
const cheek = (p, r, color = '#ff9f96') => ({ geometry: ball(r, 14, 10), matrix: place(...p, { sz: 0.35 }), color });

/* --------------------------------------------------------------- the cow -- */

/** Each animal is made about 1 tall; `size` is then its height in metres. Its place is the ground under it; it looks along +z. */
function makeCow() {
  const white = '#fffaf2', brown = '#8f4f2a', pink = '#ffb3ae', horn = '#f2dfb4', lit = [0.8, 1.03];
  const root = new THREE.Group(), body = joint(root);
  const C = [0, 0.51, -0.05], R = [0.205, 0.2, 0.335];
  body.add(mesh([
    { geometry: ball(1, 34, 24), matrix: place(...C, { sx: R[0], sy: R[1], sz: R[2] }), color: white, shade: lit },
    patch(C, R, [0.95, 0.42, -0.12], 0.5, brown, 0.6), patch(C, R, [-0.95, 0.42, 0.1], 0.52, brown, 2.1),
    patch(C, R, [0.55, 0.75, -0.95], 0.4, brown, 3.3), patch(C, R, [-0.6, 0.7, -0.95], 0.36, brown, 1.2),
    patch(C, R, [0.95, 0.05, 0.62], 0.26, brown, 4.4), patch(C, R, [-0.95, -0.1, 0.6], 0.24, brown, 5.4),
    ...limb([0, 0.57, 0.16], [0, 0.72, 0.29], 0.135, 0.115, white, lit),
    // The udder.
    { geometry: ball(0.1, 20, 14), matrix: place(0, 0.325, -0.16, { sy: 0.86, sz: 1.12 }), color: pink, shade: [0.86, 1.04] },
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => limb([a * 0.046, 0.26, -0.16 + b * 0.046], [a * 0.05, 0.215, -0.16 + b * 0.05], 0.02, 0.016, '#f7948f')),
  ]));
  const legs = [[0.115, 0.15], [-0.115, 0.15], [0.12, -0.25], [-0.12, -0.25]].map(([x, z]) => {
    const g = joint(body, x, 0.4, z);
    g.add(mesh([
      ...limb([0, 0, 0], [0, -0.32, 0], 0.08, 0.058, white, [0.86, 1.02]),
      { geometry: new THREE.CylinderGeometry(0.062, 0.074, 0.075, 18), matrix: place(0, -0.363, 0), color: '#6b4630', shade: [0.85, 1.1] },
    ]));
    return g;
  });
  // The tail, in two pieces, with its brown tuft.
  const tail = joint(body, 0, 0.64, -0.355);
  tail.add(mesh([tube([[0, 0, 0], [0, 0.02, -0.06], [0, -0.05, -0.09], [0, -0.17, -0.09]], 0.018, white)]));
  const tuft = joint(tail, 0, -0.17, -0.09);
  tuft.add(mesh([...limb([0, 0, 0], [0, -0.09, 0], 0.018, 0.016, white), { geometry: ball(0.042, 14, 10), matrix: place(0, -0.13, 0, { sy: 1.6 }), color: brown, shade: [0.8, 1.15] }]));
  // The collar and the bell.
  const bell = joint(body, 0, 0.615, 0.335);
  body.add(mesh([{ geometry: new THREE.TorusGeometry(0.13, 0.021, 10, 32), matrix: place(0, 0.655, 0.235, { rx: 0.88 }), color: '#d8342c' }]));
  bell.add(mesh([
    { geometry: lathe([[0, 0], [0.026, -0.004], [0.038, -0.035], [0.045, -0.075], [0.062, -0.1], [0.055, -0.106], [0, -0.1]], 24), color: '#ffc42e', shade: [0.82, 1.1] },
    { geometry: ball(0.018, 10, 8), matrix: place(0, -0.112, 0), color: '#b9761a' },
  ], stuff().shiny));
  // The head.
  const head = joint(body, 0, 0.75, 0.3);
  head.rotation.order = 'YXZ';
  const S = [0, 0.055, 0.075], SR = [0.142, 0.15, 0.14], M = [0, -0.035, 0.17], MR = [0.118, 0.082, 0.092];
  head.add(mesh([
    { geometry: ball(1, 30, 22), matrix: place(...S, { sx: SR[0], sy: SR[1], sz: SR[2] }), color: white, shade: [0.88, 1.03] },
    patch(S, SR, [0.75, 0.32, 0.62], 0.62, brown, 1.1, 0.08), patch(S, SR, [-0.75, 0.32, 0.62], 0.62, brown, 2.6, 0.08),
    { geometry: ball(1, 26, 18), matrix: place(...M, { sx: MR[0], sy: MR[1], sz: MR[2] }), color: '#ffc9bd', shade: [0.9, 1.03] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.015, 10, 8), matrix: place(...front(M, MR, s * 0.045, -0.012, -0.004), { sy: 1.3, sz: 0.5 }), color: '#a8564e' })),
    ...smile(M, MR, { y: -0.075, wide: 0.06, drop: 0.022, thick: 0.0062, color: '#8e3b38' }),
    ...[-1, 1].map((s) => cheek([s * 0.118, 0.0, 0.155], 0.024, '#ff9d94')),
    // Horns, a tuft between them.
    ...[-1, 1].flatMap((s) => [
      { geometry: new THREE.ConeGeometry(0.026, 0.1, 14), matrix: place(s * 0.082, 0.232, 0.06, { rz: s * 0.12 }), color: horn, shade: [0.85, 1.08] },
    ]),
    ...[[-0.03, 0.2, 0.12], [0.03, 0.2, 0.12], [0, 0.215, 0.13], [0, 0.17, 0.165]].map((p) => ({ geometry: ball(0.036, 12, 9), matrix: place(...p, { sy: 0.8 }), color: brown, shade: [0.9, 1.15] })),
  ]));
  const ears = [-1, 1].map((s) => {
    const e = joint(head, s * 0.125, 0.125, 0.04);
    e.add(mesh([
      { geometry: ball(0.075, 18, 12), matrix: place(s * 0.065, 0, 0, { sy: 0.52, sz: 0.36 }), color: brown, shade: [0.86, 1.08] },
      { geometry: ball(0.05, 14, 10), matrix: place(s * 0.068, -0.002, 0.018, { sy: 0.5, sz: 0.3 }), color: '#ffb9ae' },
    ]));
    return e;
  });
  const eye = eyes(head, { x: 0.068, y: 0.078, z: 0.188, r: 0.036, turn: 0.3 });
  return { root, body, legs, tail, tuft, bell, head, ears, eye, seed: 1, leg: 1.125, stands: 0.05, teats: [0, 0.2, -0.16] };
}

/* --------------------------------------------------------------- the hen -- */

function makeHen() {
  const red = '#b4522c', dark = '#7d2f1c', pale = '#e08a4c', comb = '#e52b2b', yellow = '#ffb820';
  const root = new THREE.Group(), body = joint(root);
  const lit = [0.78, 1.08];
  body.add(mesh([
    { geometry: ball(1, 32, 22), matrix: place(0, 0.43, -0.02, { sx: 0.225, sy: 0.225, sz: 0.27, rx: -0.25 }), color: red, shade: lit },
    { geometry: ball(1, 26, 18), matrix: place(0, 0.45, 0.12, { sx: 0.175, sy: 0.2, sz: 0.165 }), color: pale, shade: [0.86, 1.03] },
    // Feathers of the breast: rows of little scallops.
    ...[[0, 0.36], [-0.075, 0.38], [0.075, 0.38], [-0.04, 0.44], [0.04, 0.44], [-0.1, 0.46], [0.1, 0.46], [0, 0.5], [-0.065, 0.52], [0.065, 0.52]].map(([x, y]) => (
      { geometry: ball(0.026, 12, 8), matrix: place(...front([0, 0.45, 0.12], [0.175, 0.2, 0.165], x, y, -0.006), { sy: 1.2, sz: 0.5 }), color: '#f0a868', shade: [0.8, 1.05] })),
    ...limb([0, 0.52, 0.09], [0, 0.72, 0.15], 0.135, 0.095, red, [0.86, 1.06]),
    // The tail: a fan of dark feathers.
    ...[-2, -1, 0, 1, 2].map((i) => ({ geometry: ball(1, 16, 12), matrix: new THREE.Matrix4().makeRotationZ(i * 0.3).setPosition(i * 0.02, 0.55, -0.22).multiply(place(0, 0.13 - Math.abs(i) * 0.012, -0.05, { sx: 0.05, sy: 0.16, sz: 0.05, rx: -0.5 })), color: i % 2 ? '#9c3d22' : dark, shade: [0.85, 1.15] })),
  ]));
  const wings = [-1, 1].map((s) => {
    const w = joint(body, s * 0.2, 0.53, 0.03);
    w.rotation.order = 'ZXY';
    w.add(mesh([
      { geometry: ball(1, 20, 14), matrix: place(s * 0.012, -0.1, -0.05, { sx: 0.045, sy: 0.125, sz: 0.17, rx: -0.3 }), color: '#9c3d22', shade: [0.85, 1.12] },
      ...[0, 1, 2].map((i) => ({ geometry: ball(1, 14, 10), matrix: place(s * 0.022, -0.135 + i * 0.035, -0.16 + i * 0.012, { sx: 0.034, sy: 0.04, sz: 0.11, rx: 0.25 }), color: i % 2 ? pale : dark, shade: [0.9, 1.1] })),
    ]));
    return w;
  });
  const legs = [-1, 1].map((s) => {
    const g = joint(body, s * 0.09, 0.25, 0.0);
    g.add(mesh([
      ...limb([0, 0, 0], [0, -0.23, 0.01], 0.022, 0.018, yellow),
      ...[-0.5, 0, 0.5].flatMap((a) => limb([0, -0.232, 0.01], [Math.sin(a) * 0.085, -0.234, 0.01 + Math.cos(a) * 0.085], 0.017, 0.014, yellow)),
      ...limb([0, -0.232, 0.01], [0, -0.234, -0.045], 0.016, 0.012, yellow),
    ]));
    return g;
  });
  const head = joint(body, 0, 0.74, 0.15);
  head.rotation.order = 'YXZ';
  head.add(mesh([
    { geometry: ball(0.115, 28, 20), matrix: place(0, 0.05, 0.02), color: red, shade: [0.9, 1.08] },
    ...[[0.055, 0.17, 0.044], [0.01, 0.195, 0.05], [-0.045, 0.175, 0.044], [-0.085, 0.14, 0.034]].map(([z, y, r]) => ({ geometry: ball(r, 14, 10), matrix: place(0, y, z, { sx: 0.5 }), color: comb, shade: [0.86, 1.08] })),
    ...[-1, 1].map((s) => ({ geometry: ball(0.03, 12, 10), matrix: place(s * 0.022, -0.055, 0.118, { sy: 1.5, sx: 0.8, sz: 0.7 }), color: comb, shade: [0.86, 1.08] })),
    { geometry: new THREE.ConeGeometry(0.042, 0.1, 20), matrix: place(0, 0.034, 0.165, { rx: PI / 2 + 0.12, sz: 0.62 }), color: yellow, shade: [0.92, 1.05] },
    ...[-1, 1].map((s) => cheek([s * 0.088, 0.012, 0.09], 0.02, '#ff8f78')),
  ]));
  const jaw = joint(head, 0, 0.018, 0.12);
  jaw.add(mesh([{ geometry: new THREE.ConeGeometry(0.033, 0.075, 18), matrix: place(0, -0.008, 0.035, { rx: PI / 2 + 0.1, sz: 0.5 }), color: '#ef9a10' }]));
  const eye = eyes(head, { x: 0.058, y: 0.075, z: 0.105, r: 0.032, turn: 0.5 });
  return { root, body, legs, wings, head, jaw, eye, seed: 2 };
}

/* ------------------------------------------------------------- the sheep -- */

const WOOL = '#fff1d6';
/** Curls of wool all over an egg-shaped thing. */
function curls(count, c, r, size, skip = () => false) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / count, ring = Math.sqrt(1 - y * y), a = i * 2.39996 + (rnd(i, 8) - 0.5) * 0.5;
    const d = [Math.cos(a) * ring, y, Math.sin(a) * ring];
    if (skip(d)) continue;
    const s = size * (0.84 + 0.42 * rnd(i, 3));
    parts.push({ geometry: ball(s, 12, 9), matrix: place(c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]), color: WOOL, shade: [0.74, 1.03] });
  }
  return parts;
}
function makeSheep() {
  const face = '#5a4640', leg = '#4c3a35';
  const root = new THREE.Group(), body = joint(root);
  const C = [0, 0.53, -0.05];
  // The short coat is always there; the thick one lies over it and comes away.
  body.add(mesh([
    { geometry: ball(1, 28, 20), matrix: place(...C, { sx: 0.188, sy: 0.19, sz: 0.285 }), color: '#fff6e6', shade: [0.82, 1.03] },
    ...curls(96, C, [0.18, 0.182, 0.275], 0.04),
    ...limb([0, 0.58, 0.12], [0, 0.7, 0.23], 0.1, 0.09, '#fff6e6', [0.86, 1.02]),
    ...curls(9, [0, 0.56, -0.33], [0.025, 0.025, 0.025], 0.034),
  ]));
  const coat = mesh([
    { geometry: ball(1, 22, 16), matrix: place(...C, { sx: 0.235, sy: 0.22, sz: 0.325 }), color: WOOL, shade: [0.74, 1] },
    ...curls(74, C, [0.225, 0.212, 0.315], 0.077),
  ]);
  body.add(coat);
  const legs = [[0.095, 0.12], [-0.095, 0.12], [0.1, -0.2], [-0.1, -0.2]].map(([x, z]) => {
    const g = joint(body, x, 0.42, z);
    g.add(mesh([
      ...limb([0, 0, 0], [0, -0.33, 0], 0.052, 0.042, leg, [0.86, 1.1]),
      { geometry: new THREE.CylinderGeometry(0.046, 0.056, 0.07, 16), matrix: place(0, -0.385, 0), color: '#33241f', shade: [0.9, 1.2] },
    ]));
    return g;
  });
  const head = joint(body, 0, 0.72, 0.26);
  head.rotation.order = 'YXZ';
  const F = [0, 0.0, 0.07], FR = [0.105, 0.14, 0.115], M = [0, -0.06, 0.13], MR = [0.078, 0.066, 0.075];
  head.add(mesh([
    { geometry: ball(1, 28, 20), matrix: place(...F, { sx: FR[0], sy: FR[1], sz: FR[2] }), color: face, shade: [0.92, 1.12] },
    { geometry: ball(1, 22, 16), matrix: place(...M, { sx: MR[0], sy: MR[1], sz: MR[2] }), color: '#8a6d62', shade: [0.92, 1.06] },
    { geometry: ball(0.02, 12, 9), matrix: place(...front(M, MR, 0, -0.03, -0.004), { sx: 1.3, sy: 0.8, sz: 0.6 }), color: '#33211c' },
    ...smile(M, MR, { y: -0.085, wide: 0.04, drop: 0.017, thick: 0.0058, color: '#ffe3d6' }),
    ...[-1, 1].map((s) => cheek([s * 0.078, -0.032, 0.133], 0.02, '#e88d80')),
    // The woolly cap.
    ...[[0, 0.135, 0.06, 0.062], [-0.06, 0.12, 0.05, 0.052], [0.06, 0.12, 0.05, 0.052], [0, 0.11, 0.125, 0.044], [-0.042, 0.1, 0.112, 0.04], [0.042, 0.1, 0.112, 0.04], [-0.05, 0.11, -0.01, 0.055], [0.05, 0.11, -0.01, 0.055]].map(([x, y, z, r]) => ({ geometry: ball(r, 14, 10), matrix: place(x, y, z), color: WOOL, shade: [0.8, 1.03] })),
  ]));
  const ears = [-1, 1].map((s) => {
    const e = joint(head, s * 0.088, 0.05, 0.04);
    e.add(mesh([
      { geometry: ball(0.066, 16, 12), matrix: place(s * 0.056, -0.012, 0, { sy: 0.5, sz: 0.36, rz: -s * 0.3 }), color: face, shade: [0.9, 1.12] },
      { geometry: ball(0.043, 14, 10), matrix: place(s * 0.058, -0.016, 0.016, { sy: 0.46, sz: 0.3, rz: -s * 0.3 }), color: '#e79b8e' },
    ]));
    return e;
  });
  const eye = eyes(head, { x: 0.047, y: 0.022, z: 0.166, r: 0.032, turn: 0.28, ink: '#fff0e4' });
  return { root, body, legs, head, ears, eye, coat, seed: 3, leg: 0.8, stands: -0.084 };
}

/* --------------------------------------------------------------- the bee -- */

/** The bee is about 1 long. Its place is its middle. */
function makeBee() {
  const yellow = '#ffc31a', black = '#33241c';
  const root = new THREE.Group(), body = joint(root);
  // Stripes: slices of an egg that lies along z.
  const cuts = [0, 0.17, 0.31, 0.45, 0.59, 0.73, 1].map((k) => k * PI);
  const slices = cuts.slice(0, -1).map((from, i) => ({
    geometry: new THREE.SphereGeometry(1, 34, 7, 0, PI * 2, from, cuts[i + 1] - from),
    matrix: place(0, 0, -0.17, { rx: -PI / 2, sx: 0.215, sy: 0.32, sz: 0.215 }), color: i % 2 ? black : yellow,
  }));
  body.add(mesh([
    ...slices.map((s, i) => ({ ...s, color: i === 0 || i === 2 || i === 4 ? black : yellow })),
    { geometry: new THREE.ConeGeometry(0.022, 0.07, 12), matrix: place(0, 0, -0.51, { rx: -PI / 2 }), color: black },
    // A soft collar.
    ...Array.from({ length: 14 }, (_, i) => ({ geometry: ball(0.06, 12, 9), matrix: place(Math.cos((i / 14) * PI * 2) * 0.13, Math.sin((i / 14) * PI * 2) * 0.13, 0.07), color: '#ffe49a', shade: [0.86, 1.03] })),
  ]));
  const legs = joint(body);
  legs.add(mesh([-1, 1].flatMap((s) => [0.02, -0.1, -0.22].flatMap((z) => [
    ...limb([s * 0.1, -0.16, z], [s * 0.15, -0.25, z + 0.015], 0.02, 0.018, black),
    { geometry: ball(0.027, 10, 8), matrix: place(s * 0.155, -0.262, z + 0.03, { sz: 1.3 }), color: black },
  ]))));
  const wings = [-1, 1].map((s) => {
    const w = joint(body, s * 0.07, 0.17, -0.06);
    w.rotation.order = 'YZX';
    const shape = (long, wide, back) => {
      const g = new THREE.SphereGeometry(1, 26, 14);
      g.applyMatrix4(place(s * long * 0.95, 0, 0, { sx: long, sy: 0.014, sz: wide }));
      g.applyMatrix4(place(0, 0, 0, { ry: s * back }));
      return g;
    };
    w.add(clear(shape(0.25, 0.125, 0.25), stuff().wing, 6), clear(shape(0.17, 0.09, 0.85), stuff().wing, 5));
    // A fine blue edge and two veins, so a clear wing still shows on a pale page.
    const edge = (long, wide, back) => tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * PI * 2, v = new THREE.Vector3(s * long * (0.95 + Math.cos(a)), 0, Math.sin(a) * wide).applyAxisAngle(UP, s * back); return [v.x, v.y, v.z]; }), 0.0055, '#5fa3c9', { bits: 40, sides: 6 });
    w.add(mesh([edge(0.25, 0.125, 0.25), edge(0.17, 0.09, 0.85), tube([[0, 0, 0], [s * 0.2, 0, -0.08], [s * 0.38, 0, -0.13]], 0.005, '#8cc3e0'), tube([[0, 0, 0], [s * 0.18, 0, -0.01], [s * 0.36, 0, -0.03]], 0.005, '#8cc3e0')], stuff().soft, false));
    return w;
  });
  const head = joint(body, 0, 0.045, 0.2);
  head.rotation.order = 'YXZ';
  const H = [0, 0, 0.02], HR = [0.185, 0.18, 0.165];
  head.add(mesh([
    { geometry: ball(1, 32, 24), matrix: place(...H, { sx: HR[0], sy: HR[1], sz: HR[2] }), color: '#ffcd34', shade: [0.88, 1.04] },
    ...smile(H, HR, { y: -0.088, wide: 0.068, drop: 0.036, thick: 0.0095, color: '#8a3020' }),
    ...[-1, 1].map((s) => cheek(front(H, HR, s * 0.12, -0.048, -0.008), 0.027, '#ff9a6a')),
  ]));
  const feelers = [-1, 1].map((s) => {
    const f = joint(head, s * 0.06, 0.15, 0.05);
    f.add(mesh([
      tube([[0, 0, 0], [s * 0.02, 0.07, 0.01], [s * 0.06, 0.12, 0.05]], 0.011, black),
      { geometry: ball(0.03, 14, 10), matrix: place(s * 0.064, 0.126, 0.055), color: black },
    ]));
    return f;
  });
  const eye = eyes(head, { x: 0.074, y: 0.032, z: 0.148, r: 0.05, turn: 0.38, tip: -0.12 });
  return { root, body, wings, head, feelers, eye, seed: 4 };
}

/* ------------------------------------------------------------- the child -- */

const SKIN = '#c98955', HAIR = '#2b1a14', FROCK = '#ee5a8f', SWEATER = '#ff7a1f';
const ARM = 0.16;
/** The rows of a knitted sweater, from the bottom up: a list of parts, in the order they are knitted. */
function knitted() {
  const rows = [];
  const ringOf = (rx, rz, thick, color, m) => ({ geometry: new THREE.TorusGeometry(1, thick, 7, 34), matrix: m.multiply(place(0, 0, 0, { rx: PI / 2, sx: rx, sy: rz, sz: 1 })), color, shade: [0.92, 1.04] });
  const band = (i) => (i < 2 ? WOOL : i === 6 || i === 8 ? WOOL : i === 7 ? '#d8342c' : SWEATER);
  const N = 15, tall = 0.36;
  const sleeve = (s, k) => {
    const at = new THREE.Matrix4().makeTranslation(s * 0.13, 0.3, 0).multiply(place(0, 0, 0, { rz: s * 0.72 })).multiply(place(0, -0.025 - 0.19 * k, 0));
    return ringOf(0.068 - 0.014 * k, 0.066 - 0.012 * k, 0.0155, k > 0.8 ? WOOL : k > 0.45 && k < 0.6 ? '#d8342c' : SWEATER, at);
  };
  for (let i = 0; i < N; i += 1) {
    const k = i / (N - 1), y = k * tall;
    const high = Math.max(0, (k - 0.78) / 0.22);
    rows.push({ geometry: ringOf(mixn(0.182, 0.135, k) - 0.062 * high * high, mixn(0.165, 0.118, k) - 0.03 * high * high, 0.0155, i >= N - 1 ? WOOL : band(i), place(0, y, 0)) });
  }
  const list = rows.map((r) => r.geometry);
  for (let i = 0; i <= 10; i += 1) for (const s of [-1, 1]) list.push(sleeve(s, i / 10));
  return list;
}
function makeChild() {
  const root = new THREE.Group(), body = joint(root);
  const M = stuff();
  const legs = [-1, 1].map((s) => {
    const hip = joint(body, s * 0.066, 0.25, 0);
    hip.add(mesh([
      ...limb([0, 0, 0], [0, -0.17, 0], 0.046, 0.042, SKIN, [0.9, 1.02]),
      { geometry: ball(0.06, 16, 11), matrix: place(0, -0.21, 0.026, { sy: 0.66, sz: 1.45 }), color: '#3767c9' },
      { geometry: new THREE.CylinderGeometry(0.049, 0.047, 0.05, 16, 1, true), matrix: place(0, -0.155, 0), color: '#ffffff' },
    ]));
    return hip;
  });
  const frock = mesh([
    { geometry: lathe([[0.222, 0.215], [0.226, 0.23], [0.19, 0.32], [0.142, 0.43], [0.118, 0.52], [0.112, 0.565], [0.075, 0.605], [0, 0.615]], 34), color: FROCK, shade: [0.86, 1.06] },
    { geometry: new THREE.TorusGeometry(0.221, 0.013, 8, 36), matrix: place(0, 0.228, 0, { rx: PI / 2 }), color: '#fff2d8' },
    ...[-1, 1].map((s) => ({ geometry: ball(0.052, 14, 10), matrix: place(s * 0.046, 0.592, 0.072, { sy: 0.42, sz: 0.7, rz: -s * 0.3 }), color: '#fff6e8' })),
    ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * PI * 2 + 0.28; return { geometry: ball(0.017, 10, 7), matrix: place(Math.sin(a) * 0.187, 0.305, Math.cos(a) * 0.187), color: '#fff2d8' }; }),
  ], M.cloth);
  body.add(frock);
  // The sweater she wears at the end of the wool: the same rows, on her.
  const worn = joint(body, 0, 0.27, 0);
  worn.add(mesh(knitted().slice(0, 15), M.cloth), mesh([{ geometry: lathe([[0.178, 0.0], [0.13, 0.32], [0.075, 0.352]], 34), matrix: place(0, 0, 0, { sx: 0.97, sz: 0.87 }), color: '#e8650f' }], M.cloth));

  const head = joint(body, 0, 0.6, 0);
  head.rotation.order = 'YXZ';
  const skull = joint(head, 0, 0.19, 0);
  const H = [0, 0, 0], HR = [0.205, 0.195, 0.192];
  skull.add(mesh([
    { geometry: ball(1, 38, 28), matrix: place(...H, { sx: HR[0], sy: HR[1], sz: HR[2] }), color: SKIN, shade: [0.9, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.052, 0.058, 0.08, 14), matrix: place(0, -0.18, 0), color: SKIN, shade: [0.8, 0.92] },
    ...[-1, 1].map((s) => ({ geometry: ball(0.04, 14, 10), matrix: place(s * 0.2, -0.02, 0, { sx: 0.6 }), color: SKIN })),
    { geometry: ball(0.021, 12, 9), matrix: place(...front(H, HR, 0, -0.035, -0.004)), color: '#bb7746' },
    ...[-1, 1].map((s) => cheek(front(H, HR, s * 0.118, -0.062, -0.006), 0.03, '#f08d7c')),
    // Hair: a cap tipped back, a fringe, two bunches with ribbons.
    { geometry: new THREE.SphereGeometry(1, 34, 16, 0, PI * 2, 0, PI * 0.54), matrix: place(0, 0.004, -0.008, { rx: -0.44, sx: 0.214, sy: 0.204, sz: 0.204 }), color: HAIR, shade: [0.95, 1.5] },
    ...[-1, 1].flatMap((s) => [
      { geometry: ball(0.082, 16, 12), matrix: place(s * 0.082, 0.118, 0.112, { sx: 1.25, sy: 0.58, sz: 0.5, rz: -s * 0.5 }), color: HAIR, shade: [0.95, 1.5] },
      { geometry: ball(0.078, 18, 13), matrix: place(s * 0.245, 0.04, -0.035, { sy: 1.35, rz: s * 0.25 }), color: HAIR, shade: [0.9, 1.5] },
      { geometry: ball(0.034, 12, 9), matrix: place(s * 0.196, 0.106, -0.02, { sx: 0.7 }), color: '#ffd23c' },
      { geometry: ball(0.034, 12, 9), matrix: place(s * 0.205, 0.145, -0.01, { sy: 0.7, rz: s * 0.7 }), color: '#ffd23c' },
      { geometry: ball(0.034, 12, 9), matrix: place(s * 0.24, 0.115, 0.01, { sx: 0.7, rz: s * 0.7 }), color: '#ffd23c' },
    ]),
  ]));
  const brows = mesh([-1, 1].map((s) => tube([-1, 0, 1].map((k) => front(H, HR, s * 0.078 + k * 0.028, 0.073 - 0.007 * k * k, 0.002)), 0.0068, HAIR, { bits: 8 })), M.soft, false);
  skull.add(brows);
  const eye = eyes(skull, { x: 0.076, y: 0.012, z: 0.166, r: 0.037, turn: 0.36 });
  const closed = mesh(smile(H, HR, { y: -0.108, wide: 0.055, drop: 0.024, thick: 0.007, color: '#8a2a1c' }), M.soft, false);
  // An open, laughing mouth, laid on the curve of the face.
  const mouthShape = (w, h, y0, out) => {
    const s = new THREE.Shape();
    s.moveTo(-w, 0); s.quadraticCurveTo(0, -h * 0.24, w, 0); s.quadraticCurveTo(w * 0.8, -h, 0, -h); s.quadraticCurveTo(-w * 0.8, -h, -w, 0);
    const g = new THREE.ShapeGeometry(s, 12), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) p.setXYZ(i, ...front(H, HR, p.getX(i), p.getY(i) + y0, out));
    g.computeVertexNormals();
    return g;
  };
  const laugh = mesh([{ geometry: mouthShape(0.062, 0.062, -0.082, 0.006), color: '#7a1c18' }, { geometry: mouthShape(0.034, 0.024, -0.12, 0.009), color: '#f4808a' }], M.cloth, false);
  const sip = mesh([{ geometry: new THREE.TorusGeometry(0.02, 0.0085, 8, 18), matrix: place(...front(H, HR, 0, -0.105, 0.004), { rx: 0.4 }), color: '#a8443a' }], M.soft, false);
  // The milk moustache: a white bow over the lip.
  const beard = mesh([...smile(H, HR, { y: -0.071, wide: 0.058, drop: -0.012, thick: 0.0135, color: '#ffffff' }), { geometry: ball(0.017, 12, 9), matrix: place(...front(H, HR, -0.026, -0.068, 0.002)), color: '#ffffff' }, { geometry: ball(0.017, 12, 9), matrix: place(...front(H, HR, 0.026, -0.068, 0.002)), color: '#ffffff' }], M.shiny, false);
  skull.add(closed, laugh, sip, beard);

  const arms = [-1, 1].map((s) => {
    const make = (r0, r1, end) => {
      const g = joint(body);
      g.add(mesh(limb([0, 0, 0], [0, -ARM, 0], r0, r1, SKIN, [0.95, 1.02]).concat(end ? [{ geometry: ball(0.05, 16, 12), matrix: place(0, -ARM - 0.02, 0), color: SKIN }] : [])));
      return g;
    };
    const upper = make(0.042, 0.037, false), lower = make(0.037, 0.035, true);
    upper.add(mesh([{ geometry: ball(0.062, 16, 12), matrix: place(0, -0.02, 0, { sy: 1.05 }), color: FROCK, shade: [0.9, 1.05] }], M.cloth));
    // Its knitted sleeve.
    const ring = (y, r, color) => ({ geometry: new THREE.TorusGeometry(r, 0.0145, 7, 22), matrix: place(0, y, 0, { rx: PI / 2 }), color, shade: [0.94, 1.03] });
    const tops = mesh([{ geometry: ball(0.062, 16, 12), matrix: place(0, 0, 0), color: SWEATER }, ...[0, 1, 2, 3, 4, 5, 6].map((i) => ring(-0.012 - i * 0.024, 0.055 - i * 0.0012, i === 5 ? '#d8342c' : SWEATER))], M.cloth);
    const cuffs = mesh([0, 1, 2, 3, 4, 5].map((i) => ring(-i * 0.024, 0.047 - i * 0.0012, i > 3 ? WOOL : SWEATER)), M.cloth);
    upper.add(tops); lower.add(cuffs);
    return { s, upper, lower, sleeves: [tops, cuffs], from: new THREE.Vector3(s * 0.122, 0.55, 0.005) };
  });
  return { root, body, legs, frock, worn, head, skull, eye, closed, laugh, sip, beard, arms, seed: 5 };
}

/* ----------------------------------------------------------- the things -- */

function makeStool() {
  return mesh([
    { geometry: lathe([[0, 0.24], [0.17, 0.24], [0.19, 0.255], [0.19, 0.28], [0.17, 0.295], [0, 0.295]], 30), color: '#c98a4a', shade: [0.86, 1.08] },
    ...[0, 1, 2].flatMap((i) => { const a = (i / 3) * PI * 2 + 0.5; return limb([Math.sin(a) * 0.09, 0.25, Math.cos(a) * 0.09], [Math.sin(a) * 0.15, 0.02, Math.cos(a) * 0.15], 0.024, 0.02, '#a86a34'); }),
  ]);
}
function makePail() {
  const root = new THREE.Group(), M = stuff();
  root.add(mesh([
    { geometry: lathe([[0, 0], [0.15, 0], [0.155, 0.01], [0.205, 0.3], [0.217, 0.305], [0.217, 0.318], [0.198, 0.318], [0.148, 0.02], [0, 0.02]], 40), color: '#c6d2dc', shade: [0.78, 1.14] },
    { geometry: new THREE.TorusGeometry(0.176, 0.008, 8, 40), matrix: place(0, 0.11, 0, { rx: PI / 2 }), color: '#eef5fa' },
    { geometry: new THREE.TorusGeometry(0.196, 0.008, 8, 40), matrix: place(0, 0.225, 0, { rx: PI / 2 }), color: '#eef5fa' },
    ...[-1, 1].map((s) => ({ geometry: ball(0.021, 12, 9), matrix: place(s * 0.214, 0.29, 0), color: '#8b99a6' })),
  ], M.steel));
  const handle = joint(root, 0, 0.29, 0);
  handle.add(mesh([{ geometry: new THREE.TorusGeometry(0.213, 0.0105, 8, 30, PI), color: '#8b99a6' }], M.steel));
  const milk = mesh(lathe([[0, 0.03], [0.09, 0.026], [0.2, 0.004], [0.2, 0]], 36), M.milk, false);
  root.add(milk);
  return { root, handle, milk };
}
/** A tall glass, 1 tall, and what is in it. `fill` 0 to 1. */
function makeGlass() {
  const root = new THREE.Group(), M = stuff();
  const milk = mesh(lathe([[0, 0], [0.235, 0], [0.285, 0.98], [0.27, 1], [0, 1]], 34), M.milk);
  milk.position.y = 0.055;
  const cup = clear(lathe([[0, 0], [0.25, 0], [0.262, 0.03], [0.325, 0.99], [0.318, 1], [0.308, 0.99], [0.247, 0.05], [0, 0.045]], 36), M.glass, 4);
  const rim = mesh([{ geometry: new THREE.TorusGeometry(0.318, 0.011, 8, 40), matrix: place(0, 0.995, 0, { rx: PI / 2 }), color: '#ffffff' }, { geometry: new THREE.TorusGeometry(0.255, 0.012, 8, 36), matrix: place(0, 0.012, 0, { rx: PI / 2 }), color: '#dff2fa' }], M.shiny, false);
  root.add(milk, cup, rim);
  return { root, fill(k) { milk.visible = k > 0.01; milk.scale.set(0.95 + 0.05 * k, Math.max(0.001, 0.86 * k), 0.95 + 0.05 * k); } };
}
const eggShape = (h) => lathe([[0, 0], [0.16, 0.02], [0.3, 0.12], [0.37, 0.28], [0.375, 0.42], [0.33, 0.62], [0.24, 0.81], [0.12, 0.95], [0, 1]].map(([x, y]) => [x * h, y * h]), 28);
const makeEgg = () => mesh([{ geometry: eggShape(1), color: '#fff4e4', shade: [0.7, 1.04] }], stuff().shiny);
function makeNest() {
  const straw = ['#e8bb55', '#d9a440', '#f3d07a', '#c88f34'];
  const parts = [
    { geometry: new THREE.TorusGeometry(0.42, 0.115, 12, 40), matrix: place(0, 0.09, 0, { rx: PI / 2 }), color: '#cf9a3c', shade: [0.8, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.4, 0.4, 0.05, 32), matrix: place(0, 0.03, 0), color: '#b98630' },
  ];
  for (let i = 0; i < 150; i += 1) {
    const a = rnd(i, 1) * PI * 2, up = rnd(i, 2) * PI * 1.15 - 0.3, r = 0.42 + Math.cos(up) * 0.118, long = 0.2 + 0.16 * rnd(i, 4);
    parts.push({ geometry: new THREE.CylinderGeometry(0.0085, 0.0085, long, 5), matrix: new THREE.Matrix4().makeRotationY(-a).multiply(place(r, 0.09 + Math.sin(up) * 0.118, 0, { rx: PI / 2 + (rnd(i, 5) - 0.5) * 0.7, rz: (rnd(i, 6) - 0.5) * 0.6 })), color: straw[i % 4] });
  }
  return mesh(parts);
}
function makeBasket() {
  const parts = [];
  for (let i = 0; i < 9; i += 1) parts.push({ geometry: new THREE.TorusGeometry(0.175 + 0.075 * Math.sqrt(i / 8), 0.0185, 7, 34), matrix: place(0, 0.02 + i * 0.026, 0, { rx: PI / 2 }), color: i % 2 ? '#c98238' : '#e0a052', shade: [0.88, 1.06] });
  for (let i = 0; i < 18; i += 1) { const a = (i / 18) * PI * 2; parts.push(...limb([Math.cos(a) * 0.187, 0.01, Math.sin(a) * 0.187], [Math.cos(a) * 0.262, 0.225, Math.sin(a) * 0.262], 0.011, 0.011, '#a9662a').slice(0, 1)); }
  parts.push({ geometry: new THREE.CylinderGeometry(0.18, 0.17, 0.02, 28), matrix: place(0, 0.012, 0), color: '#a9662a' });
  parts.push({ geometry: new THREE.TorusGeometry(0.255, 0.017, 8, 30, PI), matrix: place(0, 0.235, 0, { sy: 1.35 }), color: '#c98238', shade: [0.9, 1.08] });
  return mesh(parts);
}
/** Round-ended scissors. They lie along +x; the holes are at their back. */
function makeScissors() {
  const root = new THREE.Group();
  const blades = [-1, 1].map((s) => {
    const g = joint(root);
    g.add(mesh([
      { geometry: ball(1, 16, 10), matrix: place(0.12, 0, 0.004 * s, { sx: 0.16, sy: 0.026, sz: 0.009 }), color: '#dfe8ee' },
      { geometry: new THREE.TorusGeometry(0.052, 0.017, 9, 22), matrix: place(-0.125, -s * 0.05, 0), color: '#ff7a3c' },
      ...limb([0, 0, 0], [-0.075, -s * 0.028, 0], 0.017, 0.017, '#ff7a3c'),
    ], stuff().shiny));
    return g;
  });
  return { root, blades };
}
/** One soft cloud of wool, about 1 across. */
const makeCloud = () => mesh([{ geometry: ball(0.3, 18, 13), matrix: place(0, 0, 0, { sx: 1.25 }), color: WOOL, shade: [0.8, 1] }, ...curls(46, [0, 0, 0], [0.4, 0.27, 0.29], 0.125)]);
/** A round ball of yarn, 1 across. Its colour comes with `material.color`. */
function makeYarn() {
  const parts = [{ geometry: ball(0.44, 28, 20), color: '#e4e4e4', shade: [0.86, 1] }];
  // Wound one way all over, then a broad band over that, and another across it.
  const wound = (tip, from, to, size) => {
    const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tip));
    for (let off = from; off <= to + 0.001; off += 0.074) parts.push({ geometry: new THREE.TorusGeometry(Math.sqrt(Math.max(0.004, size * size - off * off)), 0.039, 8, 36), matrix: turn.clone().multiply(place(0, 0, off)), color: '#ffffff', shade: [0.82, 1.03] });
  };
  wound([0.2, 1.1, 0], -0.444, 0.444, 0.45);
  wound([1.25, 0.35, 0], -0.15, 0.15, 0.475);
  wound([-0.5, 0.45, 0.4], 0.02, 0.25, 0.49);
  return mesh(parts, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, toneMapped: false }));
}
const makeNeedle = (color) => mesh([...limb([0, 0, 0], [0.62, 0, 0], 0.0135, 0.009, '#e9c48a'), { geometry: ball(0.034, 14, 10), matrix: place(0, 0, 0), color }], stuff().shiny);

function makeFlower(petal, inside, heart, count) {
  const root = new THREE.Group();
  const sway = joint(root), tall = 1;
  sway.add(mesh([
    tube([[0, 0, 0], [0.02, tall * 0.35, 0.02], [-0.01, tall * 0.7, 0], [0, tall, 0]], 0.024, '#4f9e3e', { shade: [0.85, 1.05] }),
    ...[[1, 0.26], [-1, 0.42]].map(([s, y]) => ({ geometry: ball(1, 18, 10), matrix: place(s * 0.12, y + 0.05, 0.02, { sx: 0.13, sy: 0.022, sz: 0.055, rz: s * 0.55 }), color: '#5fb24a', shade: [0.88, 1.08] })),
  ]));
  const head = joint(sway, 0, tall, 0);
  const petals = [];
  for (let ring = 0; ring < 2; ring += 1) for (let i = 0; i < count; i += 1) {
    const a = ((i + ring * 0.5) / count) * PI * 2, r = ring ? 0.15 : 0.19;
    petals.push({ geometry: ball(1, 16, 10), matrix: new THREE.Matrix4().makeRotationZ(a).multiply(place(0, r, ring ? 0.03 : 0, { sx: ring ? 0.062 : 0.082, sy: ring ? 0.12 : 0.15, sz: 0.022, rx: 0.32 })), color: ring ? inside : petal, shade: [0.92, 1.03] });
  }
  petals.push({ geometry: ball(0.1, 22, 14), matrix: place(0, 0, 0.035, { sz: 0.5 }), color: heart, shade: [0.92, 1.06] });
  for (let i = 0; i < 22; i += 1) { const a = i * 2.4, r = 0.019 * Math.sqrt(i + 0.4); petals.push({ geometry: ball(0.013, 8, 6), matrix: place(Math.cos(a) * r, Math.sin(a) * r, 0.084 - r * r * 2.4), color: '#ffe48a' }); }
  head.add(mesh(petals));
  /** How tall its stem is. */
  return { root, sway, head, tall(k) { sway.children[0].scale.y = k; head.position.y = k; } };
}
let starMap = null;
/** A little golden spark of light. */
function spark() {
  if (!starMap) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); x.translate(64, 64);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 62);
    g.addColorStop(0, 'rgba(255,190,20,1)'); g.addColorStop(0.4, 'rgba(255,176,10,0.6)'); g.addColorStop(1, 'rgba(255,190,20,0)');
    x.fillStyle = g; x.fillRect(-64, -64, 128, 128);
    x.fillStyle = '#fff6c4'; x.beginPath();
    for (let i = 0; i < 8; i += 1) { const r = i % 2 ? 9 : 46, a = (i / 8) * PI * 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    x.fill();
    starMap = new THREE.CanvasTexture(c); starMap.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starMap, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  s.renderOrder = 8;
  return s;
}

/** Where the three flowers stand, in the order the bee visits them: how far to the side, and how tall their stems are. */
const FLOWERS = [[1.12, 0.56], [0, 0.4], [-1.12, 0.56]];
const BLOOM = 1.42;

/** The cells of the honeycomb, from the middle out. */
const CELLS = (() => {
  const list = [];
  for (let q = -2; q <= 2; q += 1) for (let r = -2; r <= 2; r += 1) if (Math.abs(q + r) <= 2) list.push([Math.sqrt(3) * (q + r / 2), 1.5 * r]);
  return list.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
})();
function makeComb() {
  const root = new THREE.Group(), M = stuff(), R = 0.1;
  const hex = (r, hole) => {
    const s = new THREE.Shape(); const ring = (into, k) => { for (let i = 0; i <= 6; i += 1) { const a = PI / 6 + (i / 6) * PI * 2; into[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } };
    ring(s, r);
    if (hole) { const h = new THREE.Path(); ring(h, hole); s.holes.push(h); }
    return s;
  };
  root.add(mesh([
    ...CELLS.map(([x, y]) => ({ geometry: new THREE.ExtrudeGeometry(hex(R * 1.03, R * 0.8), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2 }), matrix: place(x * R, y * R, -0.05), color: '#f3ae2c', shade: [0.92, 1.08] })),
    ...CELLS.map(([x, y]) => ({ geometry: new THREE.ShapeGeometry(hex(R)), matrix: place(x * R, y * R, -0.035), color: '#a8641a' })),
    // The bough it hangs from.
    tube([[-0.5, 0.52, -0.02], [-0.2, 0.5, 0], [0.12, 0.52, 0], [0.4, 0.56, -0.02]], 0.03, '#8a5a34', { shade: [0.85, 1.1] }),
    ...[-0.17, 0.17].map((x) => limb([x, 0.4, 0], [x * 0.9, 0.51, 0], 0.045, 0.03, '#e09a24')).flat(),
    ...[[0.36, 0.6, 0.5], [0.45, 0.55, -0.4], [-0.46, 0.57, 2.6]].map(([x, y, a]) => ({ geometry: ball(1, 16, 9), matrix: place(x + Math.cos(a) * 0.06, y + Math.sin(a) * 0.05, 0.01, { sx: 0.085, sy: 0.034, sz: 0.012, rz: a }), color: '#5fb24a', shade: [0.9, 1.08] })),
  ]));
  const gold = CELLS.map(([x, y]) => {
    const g = mesh(new THREE.ExtrudeGeometry(hex(R * 0.8), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.0, bevelSegments: 3 }), M.honey, false);
    g.position.set(x * R, y * R, -0.03);
    root.add(g);
    return g;
  });
  return { root, gold };
}
function makeJar() {
  const root = new THREE.Group(), M = stuff();
  const honey = mesh(lathe([[0, 0], [0.32, 0], [0.37, 0.05], [0.375, 0.5], [0.375, 0.98], [0.35, 1], [0, 1]], 36), M.honey);
  honey.position.y = 0.045;
  const cup = clear(lathe([[0, 0], [0.34, 0], [0.4, 0.05], [0.41, 0.12], [0.41, 0.72], [0.37, 0.82], [0.32, 0.87], [0.32, 0.99], [0.3, 1], [0.3, 0.86], [0.39, 0.7], [0.39, 0.12], [0.33, 0.04], [0, 0.04]], 38), M.glass, 4);
  const rims = mesh([{ geometry: new THREE.TorusGeometry(0.32, 0.026, 9, 40), matrix: place(0, 0.985, 0, { rx: PI / 2 }), color: '#ffffff' }, { geometry: new THREE.TorusGeometry(0.33, 0.016, 8, 40), matrix: place(0, 0.89, 0, { rx: PI / 2 }), color: '#eaf6fb' }, { geometry: new THREE.TorusGeometry(0.36, 0.016, 8, 40), matrix: place(0, 0.02, 0, { rx: PI / 2 }), color: '#eaf6fb' }], M.shiny, false);
  root.add(honey, cup, rims);
  return { root, fill(k) { honey.visible = k > 0.01; honey.scale.y = Math.max(0.001, 0.72 * k); } };
}
function makeSpoon() {
  const root = new THREE.Group();
  root.add(mesh([
    ...limb([0, 0, 0], [-0.24, 0.05, 0], 0.012, 0.016, '#dfe6ec'),
    { geometry: ball(1, 18, 10), matrix: place(0.05, -0.008, 0, { sx: 0.062, sy: 0.02, sz: 0.044 }), color: '#dfe6ec', shade: [0.8, 1.1] },
  ], stuff().shiny));
  const honey = mesh(ball(1, 16, 12), stuff().honey, false);
  honey.scale.set(0.052, 0.03, 0.037); honey.position.set(0.05, 0.012, 0);
  root.add(honey);
  return { root, honey };
}
/** A round stream from one place to another. */
function makeStream(material, r) {
  const m = mesh(new THREE.CylinderGeometry(r, r, 1, 14), material, false);
  return m;
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion();
function stretch(m, a, b, thick = 1) {
  A.set(...a); B.set(...b);
  const long = A.distanceTo(B);
  m.visible = long > 0.01 && thick > 0.02;
  m.position.copy(A).add(B).multiplyScalar(0.5);
  B.sub(A).normalize();
  m.quaternion.setFromUnitVectors(UP, B);
  m.scale.set(thick, Math.max(0.001, long), thick);
}

/* ------------------------------------------------------------- the words -- */

const WORD = { color: '#c42a3c', side: '#7d1430', tall: 0.3, y: 2.12, z: -0.32, gap: 0.2 };
const NAMES = {
  cow: ['COW', 'गाय'], milk: ['MILK', 'दूध'], hen: ['HEN', 'मुर्गी'], eggs: ['EGGS', 'अंडे'], sheep: ['SHEEP', 'भेड़'],
  wool: ['WOOL', 'ऊन'], bee: ['BEE', 'मधुमक्खी'], flowers: ['FLOWERS', 'फूल'], honey: ['HONEY', 'शहद'],
};
const CAP = 0.714;
/** An English word in solid letters, its left foot at 0, 0. */
function solidWord(font, text, tall) {
  const size = tall / CAP, per = size / font.unitsPerEm;
  const group = new THREE.Group();
  const faces = [new THREE.MeshBasicMaterial({ color: WORD.color, toneMapped: false, fog: false }), new THREE.MeshBasicMaterial({ color: WORD.side, toneMapped: false, fog: false })];
  let x = 0;
  for (const c of text) {
    const glyph = font.glyphs[c], path = new THREE.ShapePath();
    for (const k of glyph.commands) {
      const [op, ...n] = k; const v = n.map((a, i) => (i % 2 ? -a : a) * per);
      if (op === 'M') path.moveTo(...v); else if (op === 'L') path.lineTo(...v); else if (op === 'Q') path.quadraticCurveTo(...v); else if (op === 'C') path.bezierCurveTo(...v); else if (op === 'Z') path.currentPath?.closePath();
    }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(path.toShapes(false), { depth: 0.03, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }), faces);
    m.position.x = x; m.userData.castShadow = false; m.userData.receiveShadow = false;
    group.add(m);
    x += glyph.advance * per + size * 0.05;
  }
  return { group, wide: x - size * 0.05 };
}
/** A Hindi word, shaped by the browser itself, as tall as the English one from its foot to its top line. */
function hindiWord(text, tall) {
  const px = 200, c = document.createElement('canvas'), pad = 70;
  let x = c.getContext('2d');
  const face = `${px}px GiftsDevanagari, "Noto Sans Devanagari", sans-serif`;
  x.font = face;
  const w = x.measureText(text).width;
  c.width = Math.ceil(w + pad * 2); c.height = 420;
  x = c.getContext('2d'); x.font = face; x.fillStyle = WORD.color; x.strokeStyle = WORD.color; x.lineWidth = 4; x.lineJoin = 'round'; x.textBaseline = 'alphabetic';
  // A dark copy a little down and to the left: the thick side of the solid word beside it.
  x.fillStyle = WORD.side; x.strokeStyle = WORD.side; x.strokeText(text, pad - 5, 286); x.fillText(text, pad - 5, 286);
  x.fillStyle = WORD.color; x.strokeStyle = WORD.color;
  x.strokeText(text, pad, 280); x.fillText(text, pad, 280);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  // Noto's top line is 0.64 of the type size above the foot of the letters.
  const per = tall / (px * 0.64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width * per, c.height * per), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, fog: false, depthWrite: false }));
  m.position.set((w * per) / 2, (c.height / 2 - (c.height - 280)) * per, 0.03);
  m.renderOrder = 9; m.userData.castShadow = false; m.userData.receiveShadow = false;
  const group = new THREE.Group(); group.add(m);
  return { group, wide: w * per };
}
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('GiftsDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {}));

/* -------------------------------------------------------------- the play -- */

AFRAME.registerComponent('animalgifts', {
  schema: {
    /** How long each step lasts, in seconds, one after another. */
    long: { type: 'string', default: '9.5 6 7.5 6 7.5 6 7.5 6 7 7.5' },
    stand: { type: 'color', default: '#84c46c' },
    light: { type: 'color', default: '#d3edf7' },
    /** How high the top of the stand is off the floor. */
    high: { type: 'number', default: 0.35 },
  },

  init() {
    LONG = [0, ...this.data.long.split(/\s+/).map(Number)];
    const root = this.root = new THREE.Group(), M = stuff();
    // The round of light behind, and the stand.
    const round = new THREE.Mesh(new THREE.CircleGeometry(2.75, 72), new THREE.MeshBasicMaterial({ color: this.data.light, fog: false, toneMapped: false }));
    round.position.set(0, 0.86, -1.75); round.userData.castShadow = false; round.userData.receiveShadow = false;
    const h = this.data.high;
    const stand = mesh([
      { geometry: lathe([[0, 0], [0.955, 0], [0.985, -0.012], [1, -0.04], [1, -0.085], [0.985, -0.1], [0.96, -0.1]], 72), matrix: place(0, 0, 0, { sx: 1.78, sz: 0.68 }), color: this.data.stand, shade: [0.86, 1] },
      { geometry: lathe([[0.965, -0.09], [0.94, -h]], 72), matrix: place(0, 0, 0, { sx: 1.78, sz: 0.68 }), color: '#f4e3c2', shade: [0.84, 1] },
    ], M.cloth);
    stand.userData.receiveShadow = true; stand.userData.castShadow = false;
    root.add(round, stand);

    const all = this.all = {
      cow: makeCow(), hen: makeHen(), sheep: makeSheep(), bee: makeBee(), kid: makeChild(),
      stool: { root: makeStool() }, pail: makePail(), glass: makeGlass(), nest: { root: makeNest() }, basket: { root: makeBasket() },
      egg0: { root: makeEgg() }, egg1: { root: makeEgg() }, egg2: { root: makeEgg() },
      scissors: makeScissors(), cloud: { root: makeCloud() }, yarn: { root: makeYarn() },
      needle0: { root: makeNeedle('#d8342c') }, needle1: { root: makeNeedle('#2f7fd0') },
      flower0: makeFlower('#ff7fb0', '#ffb3d0', '#ffb01f', 8), flower1: makeFlower('#ffffff', '#fff3da', '#ffb01f', 9), flower2: makeFlower('#a884e8', '#cdb6fa', '#ffb01f', 8),
      comb: makeComb(), jar: makeJar(), spoon: makeSpoon(),
    };
    // The sweater being knitted: it is drawn row by row.
    const rows = knitted(), sizes = rows.map((r) => (r.geometry.index ?? r.geometry.getAttribute('position')).count);
    const sweater = mesh(rows, M.cloth);
    let sum = 0; const upTo = sizes.map((n) => (sum += n));
    all.sweater = { root: sweater, knit(k) { const n = Math.ceil(clamp01(k) * upTo.length); sweater.geometry.setDrawRange(0, n ? upTo[n - 1] : 0); } };
    for (let i = 0; i < 2; i += 1) all[`squirt${i}`] = { root: makeStream(M.milk, 0.017) };
    all.pour = { root: makeStream(M.milk, 0.034) };
    all.strand = { root: makeStream(M.soft, 0.011) };
    all.strand.root.material = new THREE.MeshStandardMaterial({ color: WOOL, roughness: 0.9, toneMapped: false });
    all.run = { root: makeStream(M.honey, 0.042) };
    all.drop = { root: mesh(ball(1, 20, 14), M.honey) };
    for (let i = 0; i < 6; i += 1) all[`spark${i}`] = { root: spark() };
    for (const o of Object.values(all)) { o.root.visible = false; root.add(o.root); }

    this.words = {};
    Promise.all([loadOutlines(), loadHindi()]).then(([font]) => {
      if (!this.root) return;
      for (const [key, [en, hi]] of Object.entries(NAMES)) {
        const a = solidWord(font, en, WORD.tall), b = hindiWord(hi, WORD.tall);
        const g = new THREE.Group(), wide = a.wide + WORD.gap + b.wide;
        a.group.position.x = -wide / 2; b.group.position.x = -wide / 2 + a.wide + WORD.gap;
        g.add(a.group, b.group); g.position.set(0, WORD.y, WORD.z); g.visible = false;
        this.words[key] = g; root.add(g);
      }
      this.el.setObject3D('mesh', root);
    }).catch((e) => console.error('animalgifts words', e));
    this.el.setObject3D('mesh', root);
    this.tick();
  },

  tick() {
    if (!this.root) return;
    for (let o = this.el.object3D; o; o = o.parent) if (!o.visible) return;
    const n = Math.max(1, Math.min(10, stepNumber())), t = stepSeconds(), T = this.T = lessonSeconds();
    void T;
    for (const o of Object.values(this.all)) o.root.visible = false;
    for (const w of Object.values(this.words)) w.visible = false;
    this.W = spoken();
    // Those of the act before go off to the side as the next one comes in.
    if ([2, 4, 6, 8].includes(n) && t < 0.7) {
      this.act(n - 1, LONG[n - 1]);
      for (const w of Object.values(this.words)) w.visible = false;
      const away = 3.8 * ramp(t, -0.05, 0.6);
      for (const [key, o] of Object.entries(this.all)) {
        if (!o.root.visible) continue;
        if (n === 2) { if (key === 'cow') continue; if (key === 'bee') o.root.position.z -= 0.7; o.root.position.x += (o.root.position.x < 0.05 ? -1 : 1) * away; } else o.root.position.x += (n === 8 || n === 6 ? -1 : 1) * away;
      }
    }
    this.act(n, t);
  },

  /** A word in its place. `was`: the word that stood there before it. */
  word(key, t, at, was) {
    const w = this.words[key], b = was && this.words[was];
    if (b) { const k = 1 - ramp(t, at - 0.12, at); b.visible = k > 0.01; b.scale.setScalar(Math.max(0.001, k)); }
    if (!w) return;
    const k = pop(t, at, 0.4);
    w.visible = k > 0.01; w.scale.setScalar(Math.max(0.001, k));
  },
  put(o, p, size = 1, ry = 0) {
    o.root.visible = size > 0.004;
    o.root.position.set(...p); o.root.rotation.set(0, ry, 0); o.root.scale.setScalar(Math.max(0.001, size));
  },
  /** Where a point of one thing is, on the stand. */
  where(node, p) {
    this.root.updateWorldMatrix(true, false); node.updateWorldMatrix(true, false);
    return this.root.worldToLocal(node.localToWorld(V(p))).toArray();
  },

  /* ---- how each one stands and moves ---- */

  /** Four legs going: `far` is how many metres it has walked, `on` whether it is walking. */
  trot(a, far, on, size) {
    const w = (far / (size * 0.42)) * PI;
    a.legs.forEach((leg, i) => { leg.rotation.set(Math.sin(w + (i === 0 || i === 3 ? 0 : PI)) * 0.5 * on, 0, 0); leg.scale.y = a.leg; });
    a.body.position.y = a.stands + Math.abs(Math.sin(w)) * 0.025 * on;
  },
  cow(p, size, ry, { far = 0, on = 0, look = 0, nod = 0, tilt = 0, swish = 0.25, ring = 0, glad = 0, gaze = 0 } = {}) {
    const a = this.all.cow, T = this.T;
    this.put(a, p, size, ry);
    this.trot(a, far, on, size);
    a.body.scale.y = 1 + 0.008 * Math.sin(T * 2.1);
    a.head.rotation.set(nod + 0.03 * Math.sin(T * 1.7), look, tilt);
    a.tail.rotation.set(-0.12 - 0.2 * swish, 0, Math.sin(T * 4.4) * 0.85 * swish);
    a.tuft.rotation.set(0, 0, Math.sin(T * 4.4 - 0.9) * 0.9 * swish);
    a.bell.rotation.set(0.1, 0, Math.sin(T * 9) * (0.6 * ring + 0.35 * on) + Math.sin(T * 1.7) * 0.05);
    a.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (-0.18 + 0.2 * Math.max(0, Math.sin(T * 2.6 + i * 0.6)) ** 6); });
    a.eye.set(glad, gaze, 0, T, a.seed);
  },
  hen(p, size, ry, { far = 0, on = 0, look = 0, nod = 0, flap = 0, sit = 0, talk = 0, glad = 0, hop = 0, puff = 0 } = {}) {
    const a = this.all.hen, T = this.T;
    this.put(a, p, size, ry);
    const w = (far / (size * 0.3)) * PI;
    a.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(w + i * PI) * 0.6 * on; leg.scale.y = Math.max(0.05, 1 - sit); });
    a.body.position.y = -0.2 * sit + 0.03 * Math.abs(Math.sin(w)) * on + hop;
    a.body.rotation.x = 0.35 * Math.max(0, nod) - 0.12 * puff;
    a.body.scale.set(1 + 0.05 * puff, 1 + 0.01 * Math.sin(T * 2.4), 1);
    a.head.rotation.set(nod, look, 0);
    a.head.position.z = 0.15 + 0.025 * Math.sin(w * 2) * on;
    a.wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * flap * (0.75 + 0.7 * Math.sin(T * 21)); g.rotation.x = 0; });
    a.jaw.rotation.x = 0.5 * talk * Math.max(0, Math.sin(T * 13));
    a.eye.set(glad, 0, 0, T, a.seed);
  },
  sheep(p, size, ry, { far = 0, on = 0, look = 0, nod = 0, tilt = 0, thick = 1, glad = 0, lift = 0, kick = 0, gaze = 0 } = {}) {
    const a = this.all.sheep, T = this.T;
    this.put(a, p, size, ry);
    this.trot(a, far, on, size);
    a.body.position.y += lift;
    a.body.rotation.x = -0.22 * kick;
    a.legs.forEach((leg, i) => { leg.rotation.x += (i < 2 ? -0.75 : 0.75) * Math.abs(kick); });
    a.head.rotation.set(nod + 0.03 * Math.sin(T * 1.9), look, tilt);
    a.coat.visible = thick > 0.02; a.coat.scale.setScalar(Math.max(0.01, thick)); a.coat.position.y = 0.53 * (1 - thick);
    a.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.1 + 0.35 * lift + 0.22 * Math.max(0, Math.sin(T * 2.3 + i)) ** 6); });
    a.eye.set(glad, gaze, 0, T, a.seed);
  },
  bee(p, size, ry, { pitch = 0, look = 0, nod = 0, glad = 0, gaze = 0, up = 0 } = {}) {
    const a = this.all.bee, T = this.T;
    this.put(a, [p[0], p[1] + 0.03 * Math.sin(T * 3.1), p[2]], size, ry);
    a.body.rotation.x = pitch;
    a.head.rotation.set(nod, look, 0.05 * Math.sin(T * 2.2));
    a.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.62 + 0.24 * Math.sin(T * 34)); });
    a.feelers.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * 0.1 * Math.sin(T * 4.3 + i); });
    a.eye.set(glad, gaze, up, T, a.seed);
  },
  /**
   * The child. `hands`: where each hand is, on the stand (left of the picture
   * when she faces us, then right), or nothing to let it hang. `mouth`:
   * smile, laugh or sip.
   */
  kid(p, ry, { size = 1.22, far = 0, on = 0, sit = 0, look = 0, nod = 0, tilt = 0, lean = 0, mouth = 'smile', glad = 0, gaze = 0, up = 0, milky = 0, warm = 0, hop = 0, hands = [] } = {}) {
    const k = this.all.kid, T = this.T;
    this.put(k, p, size, ry);
    const w = (far / (size * 0.26)) * PI;
    k.legs.forEach((leg, i) => { leg.rotation.set(mixn(Math.sin(w + i * PI) * 0.6 * on, -1.3, sit), 0, (i ? 1 : -1) * 0.12 * sit); });
    k.body.position.y = 0.05 * sit + 0.02 * Math.abs(Math.sin(w)) * on + hop;
    k.body.rotation.set(lean, 0, 0);
    k.head.rotation.set(nod, look, tilt + 0.02 * Math.sin(T * 1.6));
    k.eye.set(glad, gaze, up, T, k.seed);
    k.closed.visible = mouth === 'smile'; k.laugh.visible = mouth === 'laugh'; k.sip.visible = mouth === 'sip';
    k.beard.visible = milky > 0;
    k.worn.visible = warm > 0; k.worn.scale.setScalar(Math.max(0.01, warm));
    k.body.updateWorldMatrix(true, false); this.root.updateWorldMatrix(true, false);
    k.arms.forEach((arm, i) => {
      const to = hands[i], h = new THREE.Vector3();
      if (to) k.body.worldToLocal(this.root.localToWorld(h.set(...to))); else h.set(arm.s * 0.215, 0.285 + 0.01 * Math.sin(T * 1.6), 0.05 + Math.sin(w + (i ? 0 : PI)) * 0.1 * on);
      arm.sleeves.forEach((m) => { m.visible = warm > 0.5; });
      // Two pieces that meet at an elbow; if the hand is too far they stretch a little.
      const S = arm.from, d = h.clone().sub(S), long = Math.max(0.02, d.length()), each = Math.max(ARM, long * 0.502);
      const out = new THREE.Vector3(arm.s * 0.75, -0.7, -0.35); d.normalize(); out.addScaledVector(d, -out.dot(d)).normalize();
      const elbow = S.clone().addScaledVector(d, long / 2).addScaledVector(out, Math.sqrt(Math.max(0, each * each - (long * long) / 4)));
      for (const [g, a, b] of [[arm.upper, S, elbow], [arm.lower, elbow, h]]) {
        g.position.copy(a); g.quaternion.setFromUnitVectors(DOWN, b.clone().sub(a).normalize()); g.scale.set(1, each / ARM, 1);
      }
    });
  },
  /** Where her mouth is, on the stand. */
  mouthAt(out = 0.03) { return this.where(this.all.kid.skull, [0, -0.1, 0.17 + out]); },
  /** A waving hand, on her right as we look (1) or left (0), up beside her head. */
  waving(p, side, size = 1.22) { const s = side ? 1 : -1, T = this.T; return [p[0] + s * (0.33 + 0.07 * Math.sin(T * 8)) * size, p[1] + (0.82 + 0.02 * Math.cos(T * 8)) * size, p[2] + 0.1 * size]; },
  twinkle(i, p, size, k) { const s = this.all[`spark${i}`].root; s.visible = k > 0.01; s.position.set(...p); s.scale.setScalar(Math.max(0.001, size * k)); s.material.rotation = this.T * 0.8 + i; s.material.opacity = clamp01(k * 1.4); },

  /* ---- the ten acts ---- */

  act(n, t) {
    const { all, W, T } = this, w = W[n];
    const LOOK = 0.75; // how far a standing animal turns to the side it walked in along

    switch (n) {
      case 1: {
        const go = settle(t, 0, 1.3), p = [mixn(-2.4, 0, go), 0, 0.0];
        const wave = during(t, 0.6, 4.0, 0.3);
        const show = w.what;
        const at = (i) => show + i * 0.33;
        const looks = t > w.animals && t < show ? Math.sin((t - w.animals) * 2.6) : 0;
        const open = ramp(t, show, show + 0.4);
        const kidHands = [null, null];
        if (wave > 0.01) { const rest = [p[0] - 0.26, 0.35, 0.06]; kidHands[0] = between(rest, this.waving(p, 0), wave); }
        if (open > 0.01) { kidHands[0] = between(kidHands[0] ?? [-0.26, 0.35, 0.06], [-0.34, 0.42, 0.3], open); kidHands[1] = between([0.26, 0.35, 0.06], [0.34, 0.42, 0.3], open); }
        this.kid(p, 1.0 * (1 - ramp(t, 0.7, 1.3)), { far: go * 2.4, on: 1 - ramp(t, 0.8, 1.3), look: 0.35 * looks, gaze: looks, mouth: t > 0.5 ? 'laugh' : 'smile', hands: kidHands, nod: 0.12 * open, up: -0.4 * open, hop: 0.03 * Math.abs(Math.sin(T * 4)) * during(t, w.animals, show, 0.3) });
        const inn = (i) => settle(t, w.animals + i * 0.22, w.animals + 0.85 + i * 0.22);
        const bob = (i) => 0.02 * Math.abs(Math.sin(T * 3 + i));
        const s = inn(0), h = inn(1), b = inn(2), c = inn(3);
        const down = 0.2 * open;
        this.sheep([mixn(-3, -1.3, s), 0, -0.14], 1.3, 0.62, { far: s * 1.7, on: 1 - ramp(s, 0.9, 1), nod: down, tilt: 0.1 * Math.sin(T * 2) });
        this.hen([mixn(-2.6, -0.72, h), bob(1) * 0.3, 0.0], 0.92, 0.45, { far: h * 1.9, on: 1 - ramp(h, 0.9, 1), nod: down });
        this.bee([mixn(2.8, 0.63, b), 1.02 + 0.25 * (1 - b), -0.02], 0.72, -0.45, { nod: down });
        this.cow([mixn(3.2, 1.33, c), 0, -0.18], 1.32, -0.62, { far: c * 1.9, on: 1 - ramp(c, 0.9, 1), nod: down, tilt: 0.08 * Math.sin(T * 2.1) });
        if (t > show) {
          const spin = (i) => 0.02 * Math.abs(Math.sin(T * 3 + i * 1.3));
          this.put(all.yarn, [-0.98, 0.145 + spin(0), 0.4], 0.29 * pop(t, at(2)), 0.4);
          all.yarn.root.material.color.set(WOOL);
          this.put(all.egg0, [-0.4, spin(1), 0.46], 0.27 * pop(t, at(1)));
          this.put(all.jar, [0.36, spin(2), 0.46], 0.29 * pop(t, at(3))); all.jar.fill(1);
          this.put(all.glass, [0.86, spin(3), 0.44], 0.33 * pop(t, at(0))); all.glass.fill(1);
        }
        break;
      }

      case 2: {
        const go = settle(t, 0, 1.25), hi = during(t, 1.9, 5.2, 0.4);
        const x = mixn(1.33, 0.02, go);
        this.cow([x, 0, mixn(-0.18, -0.08, go)], mixn(1.32, 1.6, go), mixn(-0.62, -0.92, go), { far: (1.33 - x) * 1.6, on: 1 - ramp(t, 0.8, 1.25), look: 0.6 * go, swish: 0.25 + 0.9 * hi, ring: hi, nod: 0.16 * hi * Math.sin(T * 4.5), tilt: 0.1 * hi * Math.sin(T * 2.25), glad: t > 2.3 && t < 3.6 ? 1 : 0 });
        this.word('cow', t, w.name);
        break;
      }

      case 3: {
        // She steps to the left and turns her side to us; the child runs in, sits, and milks her.
        const go = ramp(t, 0, 0.7);
        const cowAt = [mixn(0.02, -0.52, go), 0, mixn(-0.08, -0.16, go)], cowSize = mixn(1.6, 1.56, go);
        const give = w.gives, POUR = give + 2.35, FULL = POUR + 1.15, DRINK = FULL + 0.45, DONE = DRINK + 1.35;
        const thanks = ramp(t, DONE, DONE + 0.4);
        this.cow(cowAt, cowSize, mixn(-0.92, -1.12, go), { far: go * 0.7, on: during(t, 0, 0.7, 0.15), look: mixn(0.6, 0.95, go), swish: 0.3 + 0.3 * thanks, glad: (t > give && t < POUR) || t > DONE ? 1 : 0, nod: 0.06 * Math.sin(T * 2) });
        const teats = this.where(all.cow.body, all.cow.teats);
        const come = settle(t, 0, 0.85), sit = ramp(t, 0.6, 0.9);
        const seat = [mixn(2.3, 0.6, come), 0, 0.12];
        const turn = ramp(t, POUR - 0.45, POUR);
        const pailUnder = [teats[0] + 0.02, 0, teats[2] + 0.12], glassAt = [1.18, 0, 0.3];
        this.put(all.stool, [seat[0], 0, seat[2] - 0.02]);
        // The pail: carried in, under the cow, then up and tipped over the glass, then down by the stool.
        const carry = [seat[0] - 0.3, 0.25, 0.35], lip = [1.0, 0.76, 0.3], restAt = [0.36, 0, 0.42];
        let pail = between(carry, pailUnder, ramp(t, 0.35, 0.8)), tip = 0;
        const lift = ramp(t, POUR - 0.55, POUR), back = ramp(t, FULL, FULL + 0.4);
        if (lift > 0) { pail = over(pailUnder, lip, lift, 0.16); tip = ramp(t, POUR - 0.1, POUR + 0.2) * (1 - ramp(t, FULL - 0.1, FULL + 0.15)); }
        if (back > 0) pail = over(lip, restAt, back, 0.1);
        const S = 0.8;
        this.put(all.pail, pail, S);
        all.pail.root.rotation.z = -1.02 * tip;
        all.pail.handle.rotation.x = lift > 0.05 && back < 0.9 ? 0.15 : 1.25;
        const milked = ramp(t, give + 0.1, give + 1.8), poured = ramp(t, POUR + 0.1, FULL);
        const level = milked * (1 - 0.6 * poured);
        all.pail.milk.visible = level > 0.02; all.pail.milk.position.y = 0.03 + 0.268 * level; all.pail.milk.scale.set(0.74 + 0.235 * level, 1, 0.74 + 0.235 * level);
        all.pail.milk.rotation.z = 0.75 * tip;
        // Two white streams, one after the other.
        const milking = during(t, give, give + 1.75, 0.08);
        [0, 1].forEach((i) => {
          const beat = 0.35 + 0.65 * Math.max(0, Math.sin(t * 9 + i * PI));
          const top = this.where(all.cow.body, [i ? -0.03 : 0.05, 0.215, -0.16 + (i ? 0.05 : -0.05)]);
          if (milking > 0.05) stretch(all[`squirt${i}`].root, top, [pail[0] + (i ? -0.07 : 0.07), (0.05 + 0.26 * level) * S, pail[2] + 0.03], milking * (0.7 + 0.7 * beat));
        });
        // The glass, tall and white in front.
        const cup = pop(t, w.thing + 0.05), up = ramp(t, DRINK - 0.4, DRINK), drunk = ramp(t, DRINK + 0.1, DRINK + 1.1), low = ramp(t, DONE - 0.15, DONE + 0.35);
        const tall = 0.62;
        const kidTurn = mixn(-1.0, 0.18, turn);
        const milky = t > DRINK + 0.5;
        const held = [0.9, 0.42, 0.34];
        const pose = { sit, lean: 0.14 * (1 - turn), far: come * 1.7, on: 1 - ramp(t, 0.55, 0.8), nod: 0.12 * (1 - turn) - 0.28 * up * (1 - low), mouth: t > DONE ? 'laugh' : up > 0.6 ? 'sip' : 'smile', glad: (up > 0.7 && low < 0.3) || (t > DONE + 0.5 && t < DONE + 1.3) ? 1 : 0, gaze: turn > 0.5 && up < 0.2 ? 0.8 : 0, up: turn > 0.5 && up < 0.2 ? -0.4 : 0, look: 0.35 * during(t, POUR - 0.2, FULL + 0.2), milky: milky ? 1 : 0 };
        // First where her mouth is, then the glass, then her hands on it.
        this.kid(seat, kidTurn, pose);
        const m = this.mouthAt(0.05);
        const sipSize = 0.34;
        let g = glassAt, gs = tall * cup, gt = 0;
        if (up > 0) { g = between(glassAt, [m[0] - 0.045, m[1] - sipSize * 0.93, m[2] + 0.12], up); gs = mixn(tall, sipSize, up); gt = 0.55 * up * (1 - low); }
        if (low > 0) { g = between(g, held, low); gs = mixn(sipSize, 0.42, low); }
        this.put(all.glass, g, gs);
        all.glass.root.rotation.x = gt ? -gt : 0;
        all.glass.fill(poured * (1 - 0.35 * drunk));
        if (tip > 0.5 && t < FULL) {
          const mouth = this.where(all.pail.root, [0.2, 0.312, 0]);
          stretch(all.pour.root, mouth, [mouth[0] * 0.3 + glassAt[0] * 0.7, 0.06 + tall * 0.86 * poured, glassAt[2]], during(t, POUR + 0.05, FULL, 0.12));
        }
        const hands = [[pail[0] + 0.14, pail[1] + 0.32, pail[2]], [pail[0] - 0.05, pail[1] + 0.3, pail[2] + 0.15]];
        if (t > 0.75 && lift < 0.05) { hands[0] = [teats[0] - 0.07, teats[1] + 0.09 + 0.03 * Math.sin(t * 9), teats[2] + 0.02]; hands[1] = [teats[0] + 0.11, teats[1] + 0.09 - 0.03 * Math.sin(t * 9), teats[2] + 0.1]; }
        if (lift >= 0.05 && t < FULL + 0.3) { hands[0] = this.where(all.pail.root, [-0.17, 0.16, 0.12]); hands[1] = this.where(all.pail.root, [0.03, 0.06, 0.2]); }
        if (t >= FULL + 0.3) { const grip = 0.27 * gs; const a = ramp(t, DRINK - 0.55, DRINK - 0.25); hands[0] = between([0.45, 0.45, 0.38], [g[0] - grip, g[1] + gs * 0.42, g[2] + 0.02], a); hands[1] = between([0.86, 0.45, 0.35], [g[0] + grip, g[1] + gs * 0.42, g[2] + 0.02], a); }
        if (low > 0) hands[0] = between(hands[0], [0.42, 0.4, 0.36], low);
        this.kid(seat, kidTurn, { ...pose, hands });
        this.word('milk', t, w.thing, 'cow');
        break;
      }

      case 4: {
        const go = settle(t, 0.05, 1.2), x = mixn(-2.6, 0, go);
        const flap = during(t, 1.7, 2.9, 0.15), peck = during(t, 3.1, 4.5, 0.1);
        const dip = peck * Math.max(0, Math.sin((t - 3.1) * 2 * PI * 1.43));
        this.hen([x, 0, 0], 1.66, LOOK - 0.1, { far: x + 2.6, on: 1 - ramp(t, 0.75, 1.2), look: -0.3 * go * (1 - peck), flap, hop: 0.06 * flap * Math.abs(Math.sin(t * 8)), nod: 1.0 * dip, glad: t > 1.7 && t < 2.9 ? 1 : 0, talk: flap });
        this.word('hen', t, w.name);
        break;
      }

      case 5: {
        // A nest grows under her, she sits; she stands up, and there they are.
        const give = w.gives, go = ramp(t, 0, 0.7);
        const nestAt = [-0.62, 0, 0.12];
        const size = mixn(1.66, 1.42, go);
        const rise = ramp(t, give, give + 0.35), sit = ramp(t, 0.35, 0.65) * (1 - rise), back = ramp(t, give + 0.05, give + 0.6);
        const henAt = [mixn(0, -0.62, go) - 0.18 * back, 0.1 * go * (1 - back) + 0.12 * Math.sin(PI * go), mixn(0, 0.0, go) - 0.42 * back];
        const crow = during(t, give, give + 1.0, 0.15), ry = mixn(LOOK - 0.1, 0.5, go);
        const DONE = give + 3.5;
        this.hen(henAt, size, ry, { sit, look: mixn(-0.3, -0.1, go), flap: 0.75 * crow + 0.6 * during(t, DONE + 0.3, DONE + 1.5), talk: crow, puff: 0.6 * during(t, give, DONE), glad: crow > 0.5 || t > DONE ? 1 : 0, nod: 0.18 * during(t, give + 1.0, DONE) });
        this.put(all.nest, nestAt, 1.12 * pop(t, 0.05, 0.5));
        // The child, with a basket.
        const come = settle(t, 0.05, 0.95), kidAt = [mixn(2.4, 0.46, come), 0, 0.05];
        const lay = [[-0.88, 0.12, 0.2], [-0.36, 0.12, 0.2], [-0.62, 0.12, 0.38]];
        const up = ramp(t, DONE - 0.3, DONE + 0.35);
        const basket = between([kidAt[0] + 0.42, 0.26, 0.34], [1.13, 0.4, 0.34], up), bs = mixn(1.12, 1.4, up);
        this.put(all.basket, basket, bs, 0.1);
        const slots = [[-0.115, 0.115, 0.03], [0.115, 0.115, 0.03], [0, 0.135, -0.03]];
        const E = 0.36, take = [2, 0, 1].map((i, k) => [i, w.thing + 0.75 + k * 0.72]);
        const reach = [null, null];
        for (const [i, at] of take) {
          const slot = slots[take.findIndex((e) => e[0] === i)];
          const k = ramp(t, at, at + 0.6), inside = [basket[0] + slot[0] * bs, basket[1] + slot[1] * bs, basket[2] + slot[2] * bs];
          const named = 0.05 * Math.sin(PI * clamp01((t - w.thing - i * 0.08) / 0.4));
          const p = over([lay[i][0], lay[i][1] + named, lay[i][2]], inside, k, 0.22);
          this.put(all[`egg${i}`], p, E * (t > give - 0.05 ? 1 : 0) * mixn(1, bs * 0.8, k));
          all[`egg${i}`].root.rotation.z = [0.22, -0.22, 0.05][i] * (1 - k) + [0.12, -0.12, 0][take.findIndex((e) => e[0] === i)] * k;
          if (t > at - 0.3 && t < at + 0.62) reach[0] = between([p[0] + 0.1, p[1] + 0.13, p[2] + 0.02], [kidAt[0] - 0.2, 0.55, 0.25], clamp01((at - 0.05 - t) / 0.25));
        }
        const lean = reach[0] ? 1 : 0;
        const kidLook = t < DONE ? -0.35 : 0;
        this.kid(kidAt, mixn(-0.9, t < DONE - 0.3 ? -0.45 : 0.05, come) * (1 - up) + 0.05 * up, { far: come * 1.9, on: 1 - ramp(t, 0.6, 0.95), look: kidLook * (1 - up), gaze: t > give && t < DONE - 0.2 ? -0.9 : 0, up: t > give && t < DONE - 0.2 ? -0.5 : 0, mouth: t > give ? 'laugh' : 'smile', glad: t > DONE + 0.4 && t < DONE + 1.4 ? 1 : 0, lean: 0.05 * lean, hop: 0.05 * Math.abs(Math.sin(T * 5)) * during(t, DONE + 0.4, DONE + 1.4),
          hands: [reach[0] ?? between([basket[0] - 0.23 * bs, basket[1] + 0.1, basket[2] + 0.02], this.waving(kidAt, 0), up), between([basket[0] + 0.24 * bs, basket[1] + 0.1, basket[2] + 0.02], [basket[0] - 0.25 * bs, basket[1] + 0.15 * bs, basket[2] + 0.1], up)] });
        this.word('eggs', t, w.thing, 'hen');
        break;
      }

      case 6: {
        const go = settle(t, 0.05, 1.2), x = mixn(2.7, 0.02, go);
        const skip = (at) => Math.sin(PI * clamp01((t - at) / 0.55));
        const lift = 0.12 * (skip(1.9) + skip(2.5) + 0.7 * skip(3.9)), kick = 0.8 * (skip(1.9) + skip(2.5)) + 0.5 * skip(3.9);
        this.sheep([x, 0, -0.04], 1.74, -LOOK, { far: 2.7 - x, on: 1 - ramp(t, 0.8, 1.2), look: 0.38 * go, lift, kick, glad: t > 1.9 && t < 3.1 ? 1 : 0, tilt: 0.12 * during(t, 3.0, 5.2, 0.4) * Math.sin(T * 2.6) });
        this.word('sheep', t, w.name);
        break;
      }

      case 7: {
        const cut = w.gives, OFF = w.thing + 0.35, BALL = Math.max(OFF + 0.6, w.makes - 0.55), KNIT = Math.max(w.makes, BALL + 0.65), KNITTED = KNIT + 1.75, WEAR = KNITTED + 0.25, ON = WEAR + 0.55, HUG = ON + 0.45;
        const go = ramp(t, 0, 0.8);
        const sheepAt = [mixn(0.02, -0.72, go), 0, mixn(-0.04, -0.12, go)], size = mixn(1.74, 1.56, go);
        const hug = ramp(t, HUG, HUG + 0.45);
        const off = ramp(t, OFF, OFF + 0.55);
        const buzz = during(t, cut, OFF, 0.1);
        this.sheep(sheepAt, size, mixn(-LOOK, -1.05, go), { far: go * 0.7, on: during(t, 0, 0.8, 0.15), look: mixn(0.38, 0.95, go), thick: t < OFF ? 1 + 0.012 * buzz * Math.sin(t * 60) : 0, glad: (t > cut && t < OFF + 0.8) || t > HUG ? 1 : 0, tilt: 0.1 * hug + 0.08 * buzz * Math.sin(t * 9), lift: 0.05 * Math.sin(PI * clamp01((t - OFF - 0.2) / 0.5)) });
        const flank = this.where(all.sheep.body, [0.2, 0.68, -0.08]);
        // The child comes in on the right.
        const come = settle(t, 0, 0.8);
        const kidAt = [mixn(mixn(2.4, 0.32, come), mixn(0.26, -0.06, hug), ramp(t, OFF + 0.1, OFF + 0.6)), 0, mixn(0.2, 0.12, hug)];
        const reach = [null, null];
        if (t > 0.3 && t < OFF + 0.3) {
          const k = clamp01((t - cut) / (OFF - cut));
          const tip = [flank[0] + mixn(0.1, -0.1, k), flank[1] + 0.1 + 0.05 * Math.sin(t * 12), flank[2] + 0.2];
          const s = [tip[0] + 0.2, tip[1] + 0.05, tip[2]];
          this.put(all.scissors, between(s, [kidAt[0] - 0.05, 0.4, 0.4], ramp(t, OFF, OFF + 0.3)), 1.7 * (1 - ramp(t, OFF + 0.12, OFF + 0.3)));
          all.scissors.root.rotation.z = PI + 0.25; const snip = 0.24 * Math.abs(Math.sin(t * 11)) * buzz + 0.05;
          all.scissors.blades[0].rotation.z = -snip; all.scissors.blades[1].rotation.z = snip;
          reach[0] = [s[0] + 0.2, s[1] + 0.05, s[2] - 0.02];
        }
        // The coat, as one cloud: off her back, over to the front, and round and round into a ball.
        const coatAt = this.where(all.sheep.body, [0, 0.53, -0.05]);
        const float = [-0.42, 1.5, -0.1], ballAt = [1.1, 0.24, 0.24];
        const wind = ramp(t, BALL, BALL + 0.65);
        if (t >= OFF && wind < 1) {
          let p = over(coatAt, float, off, 0.12);
          p = between(p, [0.55, 1.45, -0.05], ramp(t, BALL - 0.2, BALL + 0.65));
          this.put(all.cloud, p, mixn(mixn(0.92, 0.88, off), 0.1, wind), 0.5 * off);
          all.cloud.root.rotation.z = -3 * wind;
          if (wind > 0) { stretch(all.strand.root, p, [ballAt[0], ballAt[1] + 0.12, ballAt[2]], 1); all.strand.root.material.color.set(WOOL); }
        }
        const used = ramp(t, KNIT, KNITTED);
        if (wind > 0) {
          const s = 0.5 * smooth(wind * 1.2) * (1 - 0.45 * used) * (1 - ramp(t, KNITTED, KNITTED + 0.25));
          this.put(all.yarn, [ballAt[0], s * 0.5 + 0.003, ballAt[2] + 0.02], s, 0);
          all.yarn.root.rotation.set(0.3, 0, -9 * wind - 7 * used);
          all.yarn.root.material.color.set(WOOL).lerp(new THREE.Color(SWEATER), ramp(t, BALL + 0.35, KNIT + 0.3));
        }
        // The needles knit it, row by row, big and up in front.
        const frame = [1.1, 0.66, 0.0], big = 1.7;
        const kidSize = 1.22;
        const jump = ramp(t, WEAR, ON);
        if (t > KNIT && t < ON) {
          const k = (t - KNIT) / (KNITTED - KNIT);
          all.sweater.knit(k * 1.02);
          const head = [kidAt[0], 0.27 * kidSize, kidAt[2]];
          this.put(all.sweater, over(frame, head, jump, 0.42), mixn(big, kidSize, jump), 0);
          const y = frame[1] + Math.min(1, k * 26 / 15) * 0.36 * big;
          if (k < 1) {
            const c = Math.sin(t * 15);
            [0, 1].forEach((i) => {
              const s = i ? 1 : -1, nd = all[`needle${i}`];
              this.put(nd, [frame[0] + s * (0.44 + 0.03 * c * s), y + 0.2 + 0.03 * c * s, frame[2] + 0.24], 1);
              nd.root.rotation.z = i ? PI + 0.42 + 0.1 * c : -0.42 - 0.1 * c;
            });
            stretch(all.strand.root, [ballAt[0], ballAt[1] + 0.05, ballAt[2] + 0.1], [frame[0] + 0.1, y, frame[2] - 0.05], 1);
            all.strand.root.material.color.set(SWEATER);
          }
        }
        const warm = t >= ON ? 1 + 0.06 * Math.sin(PI * clamp01((t - ON) / 0.3)) : 0;
        if (hug > 0) {
          const neck = this.where(all.sheep.body, [0.16, 0.6, 0.0]);
          reach[0] = between([kidAt[0] - 0.3, 0.45, 0.2], [neck[0] - 0.02, neck[1] + 0.06, neck[2] + 0.02], hug); reach[1] = between([kidAt[0] + 0.3, 0.45, 0.2], [neck[0] + 0.12, neck[1] - 0.12, neck[2] + 0.1], hug);
        } else if (t > WEAR - 0.35) { const a = during(t, WEAR - 0.35, ON + 0.3, 0.3); reach[0] = between([kidAt[0] - 0.26, 0.4, 0.1], [kidAt[0] - 0.36, 1.0, 0.1], a); reach[1] = between([kidAt[0] + 0.26, 0.4, 0.1], [kidAt[0] + 0.36, 1.0, 0.1], a); }
        const watching = t > OFF + 0.3 && t < WEAR;
        this.kid(kidAt, mixn(-0.85 * (1 - ramp(t, OFF, OFF + 0.4)), -0.55, hug), { size: kidSize, far: come * 2, on: 1 - ramp(t, 0.5, 0.8), look: watching ? 0.3 : 0.3 * hug, gaze: watching ? 0.9 : 0, up: watching ? 0.3 : 0, mouth: t > OFF ? 'laugh' : 'smile', glad: t > ON - 0.1 ? 1 : 0, warm, tilt: 0.16 * hug, hop: 0.06 * Math.sin(PI * clamp01((t - ON) / 0.4)), hands: reach });
        this.word('wool', t, w.thing, 'sheep');
        break;
      }

      case 8: {
        const p = this.beeHome(t, true);
        this.bee(p.at, 1.75 - 0.4 * p.side, p.ry, { pitch: p.pitch, look: 0.12 + 0.45 * p.side, glad: t > 1.9 && t < 3.4 ? 1 : 0 });
        this.word('bee', t, w.name);
        break;
      }

      case 9: {
        // Three flowers come up; the bee goes to each, dips its head in, and a golden spark comes out.
        const spots = FLOWERS;
        const first = Math.max(0.95, w.gives), EVERY = 1.35, IN = 0.45;
        const visit = [0, 1, 2].map((i) => first + 0.12 + i * EVERY), home = visit[2] + 0.95;
        const heads = [];
        const named = during(t, w.thing, w.thing + 1.0, 0.2), end = during(t, home, home + 1.4, 0.3);
        [2, 1, 0].forEach((f) => {
          const i = 2 - f, [x, tall] = spots[i], fl = all[`flower${f}`];
          this.put(fl, [x, 0, f === 1 ? 0.22 : 0.02], BLOOM * pop(t, 0.0 + i * 0.12, 0.5));
          fl.tall(tall);
          const dip = during(t, visit[i] + IN - 0.05, visit[i] + 0.98, 0.15);
          const nod = Math.sin(T * 7 + i) * 0.13 * Math.max(named, end) + 0.02 * Math.sin(T * 1.5 + i);
          fl.sway.rotation.z = nod + 0.05 * dip; fl.head.rotation.set(-0.42 + 0.12 * dip + 0.18 * Math.max(named, end) * Math.sin(T * 7 + i + 1), 0, 0);
          heads[i] = this.where(fl.head, [0, 0, 0.06]);
        });
        const start = { at: [0, 0.94, 0], ry: -0.55, size: 1.75 };
        const S = 0.92;
        // Where it hangs when its nose is in a flower.
        const sip = (i) => [heads[i][0] + 0.34, heads[i][1] + 0.3, heads[i][2] + 0.16];
        let at = start.at, size = start.size, ry = start.ry, pitch = 0;
        [0, 1, 2].forEach((i) => {
          const k = ramp(t, visit[i] - (i ? 0.4 : 0.5), visit[i] + IN);
          if (k > 0) { at = over(at, sip(i), k, i ? 0.28 : 0.1); size = mixn(size, S, i ? 1 : k); ry = mixn(ry, -1.0, k); }
        });
        const nose = Math.max(...visit.map((v) => during(t, v + 0.25, v + 0.98, 0.18)));
        pitch = 0.72 * nose;
        const back = ramp(t, home, home + 0.7);
        at = over(at, [0.05, 1.25, 0.05], back, 0.05); size = mixn(size, 1.0, back); ry = mixn(ry, -0.5, back);
        this.bee(at, size, ry, { pitch, look: 0.25 * (1 - nose), glad: nose > 0.5 || back > 0.7 ? 1 : 0 });
        visit.forEach((v, i) => {
          const k = (t - v - IN) / 0.95;
          if (k > 0 && k < 1) for (let j = 0; j < 2; j += 1) this.twinkle(i * 2 + j, [heads[i][0] - 0.1 + j * 0.2 - 0.12 * k, heads[i][1] + 0.02 + 0.42 * k + j * 0.07, heads[i][2] + 0.22], 0.46 - j * 0.16, Math.sin(PI * k));
        });
        this.word('flowers', t, w.thing, 'bee');
        break;
      }

      case 10:
      default: {
        const give = w.gives, combAt = [-0.98, 1.12, -0.12], jarAt = [-0.98, 0, 0.1];
        // The flowers go down again.
        const gone = 1 - ramp(t, 0, 0.45);
        if (gone > 0.01) FLOWERS.forEach(([x, tall], i) => { const fl = all[`flower${2 - i}`]; this.put(fl, [x, 0, i === 1 ? 0.22 : 0.02], BLOOM * gone); fl.tall(tall); fl.sway.rotation.z = 0; fl.head.rotation.set(-0.42, 0, 0); });
        const comb = pop(t, 0.15, 0.5);
        this.put(all.comb, combAt, 0.92 * comb, 0.28);
        all.comb.root.rotation.z = 0.03 * Math.sin(T * 1.6);
        all.comb.gold.forEach((g, i) => { const k = pop(t, give + 0.1 + i * 0.075, 0.25); g.visible = k > 0.01; g.scale.set(Math.min(1, k), Math.min(1, k), Math.max(0.01, k)); });
        // The thick drop, then the run of honey, and the jar filling.
        const RUN = Math.max(w.thing, give + 0.5), FULL = RUN + 2.5, top = [combAt[0], combAt[1] - 0.4, 0.05];
        const fall = ramp(t, RUN, RUN + 0.55) ** 1.6, full = ramp(t, RUN + 0.5, FULL), J = 0.66;
        const floor = 0.03 + J * 0.76 * full, low = mixn(top[1], floor, fall);
        this.put(all.jar, jarAt, J * pop(t, 0.3, 0.45)); all.jar.fill(full);
        const thin = 1 - ramp(t, FULL - 0.1, FULL + 0.35);
        if (t > RUN - 0.2) {
          const d = all.drop.root, swell = pop(t, RUN - 0.25, 0.3);
          if (fall < 1) { d.visible = true; d.position.set(top[0], low, top[2]); d.scale.set(0.07 * swell, 0.092 * swell, 0.07 * swell); }
          if (thin > 0.02) stretch(all.run.root, top, [top[0], low, mixn(top[2], jarAt[2] - 0.02, fall)], thin * (0.8 + 0.08 * Math.sin(T * 7)));
        }
        // The bee: to the comb, along it, then up beside the child to watch.
        const fly = ramp(t, 0.1, give), hover = ramp(t, RUN + 0.7, RUN + 1.5);
        let at = over([0.05, 1.25, 0.05], [-0.34, 1.16, 0.2], fly, 0.0);
        at[1] += 0.1 * Math.sin((t - give) * 4) * during(t, give, RUN + 0.7, 0.2);
        at = over(at, [1.14, 1.1, -0.1], hover, 0.2);
        at[2] -= 0.42 * Math.sin(PI * hover);
        this.bee(at, mixn(1.0, 0.84, fly) + 0.1 * hover, mixn(mixn(-0.5, -1.05, fly), -0.6, hover), { pitch: 0.12 * fly * (1 - hover), look: 0.35 * fly * (1 - hover), glad: (t > give && t < RUN + 0.6) || t > FULL + 1.2 ? 1 : 0 });
        // The child, with a spoon.
        const come = settle(t, 0.4, 1.4), kidAt = [mixn(2.4, 0.3, come), 0, 0.02];
        const DIP = FULL + 0.05, EAT = DIP + 0.85;
        const dip = ramp(t, DIP - 0.4, DIP), lift = ramp(t, DIP + 0.15, EAT), away = ramp(t, EAT + 0.45, EAT + 0.85);
        const pose = { far: come * 2.4, on: 1 - ramp(t, 1.05, 1.4), look: mixn(-0.5 * come, 0, lift), gaze: lift < 0.5 ? -0.9 : 0, up: lift < 0.5 ? 0.1 : 0, mouth: away > 0.3 ? 'laugh' : lift > 0.7 ? 'sip' : lift > 0.1 ? 'laugh' : 'smile', glad: lift > 0.8 ? 1 : 0, tilt: 0.14 * Math.sin(T * 5) * away, hop: 0.05 * Math.abs(Math.sin(T * 5)) * away };
        const ry = mixn(-0.75, mixn(-0.3, 0.0, lift), come);
        this.kid(kidAt, ry, pose);
        const m = this.mouthAt(0.03);
        let s = between([kidAt[0] - 0.3, 0.62, 0.36], [jarAt[0] + 0.1, J + 0.06, jarAt[2] + 0.05], dip);
        s = over(s, [m[0] - 0.07, m[1] - 0.065, m[2] + 0.02], lift, 0.1); s = between(s, [kidAt[0] - 0.44, 1.02, 0.2], away);
        this.put(all.spoon, s, 1.15 * pop(t, 0.5, 0.2));
        all.spoon.root.rotation.set(0, PI * (1 - lift), -0.5 * dip * (1 - lift) + 0.75 * lift + 0.65 * away);
        all.spoon.honey.visible = t > DIP + 0.1 && t < EAT + 0.25;
        const grip = this.where(all.spoon.root, [-0.2, 0.045, 0]);
        this.kid(kidAt, ry, { ...pose, hands: [grip, away > 0 ? between([0.25, 0.35, 0.2], [0.3, 0.75, 0.3], away) : null] });
        this.word('honey', t, w.thing, 'flowers');
        break;
      }
    }
  },

  /** The bee's own flight on the step that names it: in from the right, a loop, and still. */
  beeHome(t) {
    const go = settle(t, 0.05, 1.15), at = [mixn(2.9, 0, go), 0.94 + 0.35 * (1 - go), 0];
    const k = clamp01((t - 1.9) / 1.5), a = PI * 2 * smooth(k), r = 0.3;
    // A loop: back over its own head, seen from the side it flies to.
    if (k > 0 && k < 1) { at[0] -= Math.sin(a) * r * 1.2; at[1] += (1 - Math.cos(a)) * r * 0.75 - 0.06; }
    const side = during(t, 1.6, 3.7, 0.35);
    return { at, side, ry: mixn(mixn(-1.1, -0.55, ramp(t, 0.6, 1.2)), -1.4, side), pitch: k > 0 && k < 1 ? -a : 0.12 * (1 - go) };
  },

  remove() {
    this.root = null;
    this.el.removeObject3D('mesh');
  },
});
