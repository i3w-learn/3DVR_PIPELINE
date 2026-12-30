/**
 * "Our clothes" as a dressing-up play on one low round stand
 * (tools/build/clothes.js).
 *
 *   kapdeplay   the page behind everything, which changes with the season;
 *               the stand and the clothes rail on it; a boy, his sister and
 *               their mother, made to order; every piece of clothing; and the
 *               three weathers
 *
 * The lesson was first told in a hill-town lane: a small rail between brick
 * shops, one small garment on it, and a different person fetched from the
 * library for every step, none of whom could change what they wore. A lesson
 * about clothes has to show clothes being PUT ON, so the people here are
 * drawn, not fetched: round heads, big eyes, a real smile, and a body that
 * any of the clothes fits. Each piece of clothing is made once as a pattern
 * and used twice: flat, for the rail and for showing itself big to the class,
 * and on the body of whoever wears it.
 *
 * So every line can be SEEN as it is said:
 *
 *   T-shirt    leaves the rail, shows itself, lands on the boy; he and his
 *              sister kick a ball
 *   frock      lands on the girl; she twirls and the skirt flies out
 *   kurta      lands on the boy; a string of marigolds, and a diya in his hands
 *   saree      Mother comes; it lands on her; the children hug her
 *   uniform    shirt, tie, shorts and the bag on his back; his sister rings
 *              the bell and he marches off to school
 *   summer     the page turns yellow, a hot sun; he fans himself, changes into
 *              light cotton and a cap, and drinks cool water
 *   winter     the page turns pale blue, snow falls; he shivers
 *   sweater    a sweater, a woollen cap and a muffler; he is warm, and snow
 *              lands on the cap
 *   rain       the page turns grey-blue, a cloud, rain, a puddle
 *   raincoat   a yellow raincoat and red gumboots; the umbrella opens with a
 *              pop and he jumps in the puddle
 *   every season   the same boy three times, each under his own bit of sky
 *
 * Everything is laid out in the stand's own metres: across from its middle,
 * up from the ground it stands on, and out towards the child. Every frame
 * asks only "it is second 2.1 of step 3" (lesson-seconds.js), so it is the
 * same on every headset and holds still when the teacher pauses.
 */

import { box, drum, pot } from './habithome.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2;
/** The two sides of a body: the child's left of it, and the child's right. */
const SIDES = [-1, 1];
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, and a soft climb between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** One rise and fall, `long` seconds from `from`. */
const bump = (t, from, long) => (t > from && t < from + long ? Math.sin((Math.PI * (t - from)) / long) : 0);
/** Something arriving with a little spring: 0 until `t` is 0. */
const popUp = (t, over = 0.45) => (t <= 0 ? 0 : smooth(t / over) * (1 + 0.14 * Math.sin(clamp01(t / (over * 1.8)) * Math.PI)));
/** The same number from 0 to 1 for the same whole number, every time. */
const whim = (n) => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

/* -------------------------------------------------------------- colours -- */

const SKIN = '#d9a074', SKIN_DEEP = '#c98c62', HAIR = '#2b1c16', EYE_INK = '#2a1a12', LIP = '#9a2f28', CHEEK = '#f08a72', ROSY = '#f4604e';
const STAND_SIDE = '#e39a74', STAND_LIP = '#f6cfa8', STAND_TOP = '#f6dcb9', STAND_IN = '#fbe9d0';
const WOOD = '#d2a06a', WOOD_DEEP = '#b98450', STEEL = '#aab4c2';
const WHITE = '#ffffff', CREAM = '#fff6e2', GOLD = '#f4c430';
const BLUE = '#2f86eb', RED = '#e5383b', STAR = '#ffd23f';
const GREEN = '#2a9d5c';
const NAVY = '#2b3a8f', BLACK = '#22223b', BAG = '#f77f00', BAG_DEEP = '#d96a00';
const SKY = '#8ecae6', CAP = '#3f8fd8';
const WOOL = '#e63946', WOOL_DEEP = '#b5172a', TEAL = '#1fa39a', MUFFLER = '#ffbe0b', MUFFLER_DEEP = '#f08c00', TROUSER = '#3d4a7a', BOOT = '#8d5a3b';
const COAT = '#ffd60a', COAT_DEEP = '#f2a900', BUTTON = '#3a86ff', GUMBOOT = '#ef233c';
const PINK = '#ff5c8a', PINK_SOFT = '#ff8fab', PINK_DEEP = '#c9184a', LILAC = '#cdb4db';
const SAREE = '#7b2cbf', SAREE_LIGHT = '#9d4edd', BLOUSE = '#f79d2a', PETTICOAT = '#eadcf5';
const SUN = '#ffb703', SUN_RAY = '#fb8500', SUN_INK = '#7a3b00';
const CLOUD = '#ffffff', CLOUD_INK = '#62728a';
const DROP = '#3d8ff5', PUDDLE = '#7cc4f4', PUDDLE_IN = '#b3e0ff';
const CLAY = '#c8683a', CLAY_LIP = '#a8502a', FLAME = '#ff9f1c', FLAME_IN = '#fff3b0';
const MARIGOLD = ['#ff9f1c', '#ffd60a'];
const BRASS = '#f2b830', BRASS_DEEP = '#d1901a';
const RAINBOW = ['#ef476f', '#ff9f1c', '#ffd60a', '#52c26a', '#1fa39a', '#3a86ff', '#7b2cbf', '#ff70a6'];

/** The page behind everything, a step at a time: warm cream, then yellow for summer, pale blue for winter, grey-blue for rain. */
const PAGE = ['#fdebd2', '#fdebd2', '#fdebd2', '#fdebd2', '#fdebd2', '#fdebd2', '#ffe493', '#c3e0f8', '#c3e0f8', '#b9d0e6', '#b9d0e6', '#fdebd2'];
/** The three bits of sky of the last step. */
const SKIES = ['#ffd766', '#aed6f7', '#a3bcdb'];

/* ------------------------------------------------------------- measures -- */

/** How high the top of the stand is; where its middle is, and how far across and how deep it is. */
const TOP = 0.42;
const STAND = { x: -0.1, rx: 2.5, rz: 0.95 };
/** How many metres a person one unit tall is. */
const K = 1.2;
/** The eyes of the child watching, in the stand's own metres. */
const EYE = { x: 0, y: 1.25, z: 2.3 };
/** The clothes rail: its two posts, how far back it stands, and how high its bar is. */
const RAIL = { x0: -2.0, x1: -0.3, z: -0.42, bar: TOP + 1.02 };
/** The clothes are what the first step is about: there the rail stands nearer (its middle, how far out, how big). It goes back as the second step begins. */
const RAIL_NEAR = { x: -0.55, z: 0.38, k: 1.02 };
/** Where a piece of clothing shows itself to the class: the middle of it, the most it may be tall and wide, and how it is turned to face the child. */
const SHOW = { x: -0.585, y: 0.98, z: 0.75, high: 1.04, wide: 1.15, turn: 0.3 };
/** The end of the stand that people come on at and go off at; they grow as they step on and dwindle as they step off. */
const WINGS = 2.2;
/** How far out from the body the arms hang when nothing else is asked of them, and how far they are held out for clothes to land on. */
const REST = 0.14, OPEN = 0.5;
/** How far from front to back a body is, for each metre across. */
const DEEP = 0.82;
/** The puddle. */
const PUDDLE_AT = { x: 0.78, z: 0.5, rx: 0.52, rz: 0.2 };
/** The string of marigolds: its two ends, how high they are, how far it sags, how far back it is. */
const GARLAND = { x0: 0.12, x1: 1.3, y: 2.06, sag: 0.2, z: -0.2, count: 13 };
/** How far the open umbrella leans in over the head of the one who holds it. */
const LEAN = 0.27;

/* -------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, across = 14, down = 10, shade = [0.88, 1.05]) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });
/** A sleeve or a trouser leg on a limb that hangs from its joint: from `from` below the joint to `to` below it. */
const cuff = (rFrom, rTo, from, to, color, sides = 12) =>
  ({ geometry: new THREE.CylinderGeometry(rFrom, rTo, to - from, sides), matrix: place(0, -(from + to) / 2, 0), color });
/** A round piece of a body or of a dress, standing up: how wide at its foot and at its top, between two heights. */
const tube = (rFoot, rTop, y0, y1, color, sides = 20, deep = DEEP) =>
  ({ geometry: new THREE.CylinderGeometry(rTop, rFoot, y1 - y0, sides), matrix: place(0, (y0 + y1) / 2, 0, { sz: deep }), color, shade: [0.9, 1.04] });
/** A curved line: a smile if it hangs down, a brow or a laughing eye if it stands up. */
const arc = (radius, thick, sweep, x, y, z, color, up = false) =>
  ({ geometry: new THREE.TorusGeometry(radius, thick, 6, 14, sweep), matrix: place(x, y, z, { rz: (up ? HALF : -HALF) - sweep / 2 }), color });
/** A ring lying flat. */
const hoop = (radius, thick, x, y, z, color, turn = {}) =>
  ({ geometry: new THREE.TorusGeometry(radius, thick, 6, 18), matrix: place(x, y, z, { rx: HALF, ...turn }), color });

/** Parts as one thing of matte colour. `from` is the place its own middle is to be: a joint it turns about. */
function made(parts, { casts = true, from = null } = {}) {
  const geometry = mergeParts(parts);
  if (from) geometry.translate(-from[0], -from[1], -from[2]);
  const mesh = new THREE.Mesh(geometry, flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Parts as one thing that is not shaded: its colours are exactly as they are given. */
let plain = null;
function laid(parts) {
  plain ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  const mesh = new THREE.Mesh(mergeParts(parts), plain);
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A flat sheet of one colour that is not shaded, and may be seen through. */
function sheet(geometry, color, opacity = 1) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A star of five points, flat, facing the child. */
function star(r, x, y, z, color, turn = {}) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = HALF + (i * TAU) / 10, k = i % 2 ? r * 0.46 : r;
    if (i === 0) shape.moveTo(Math.cos(a) * k, Math.sin(a) * k); else shape.lineTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  shape.closePath();
  return { geometry: new THREE.ShapeGeometry(shape), matrix: place(x, y, z, turn), color };
}

/** A snowflake one metre from tip to tip, flat, facing the child. */
const flakeParts = (color = WHITE) => [
  ...[0, 1, 2].map((i) => box(1, 0.11, 0.04, 0, 0, 0, color, { rz: (i * Math.PI) / 3 })),
  ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.085, Math.cos((i * Math.PI) / 3) * 0.5, Math.sin((i * Math.PI) / 3) * 0.5, 0, color, {}, 6, 5, [1, 1])),
  ball(0.12, 0, 0, 0, color, {}, 8, 6, [1, 1]),
];

/** A raindrop one metre tall, its point up. */
const dropParts = (color = DROP) => [
  ball(0.24, 0, 0.24, 0, color, {}, 10, 8, [0.92, 1.08]),
  { geometry: new THREE.ConeGeometry(0.215, 0.62, 10), matrix: place(0, 0.66, 0), color, shade: [1, 1.12] },
];

/* --------------------------------------------------------------- people -- */

/** A child, one unit tall; and Mother, in the same units. */
const CHILD = { hipY: 0.3, hipX: 0.062, legR: 0.047, body: [0.128, 0.098, 0.27, 0.6], shoulderY: 0.552, shoulderX: 0.13, upper: 0.125, fore: 0.115, armR: 0.036, hand: 0.045, neckY: 0.6, headUp: 0.185, R: 0.2 };
const MOTHER = { hipY: 0.5, hipX: 0.06, legR: 0.045, body: [0.132, 0.104, 0.47, 0.885], shoulderY: 0.838, shoulderX: 0.136, upper: 0.17, fore: 0.155, armR: 0.035, hand: 0.043, neckY: 0.885, headUp: 0.165, R: 0.172 };

/** A face's pieces, each its own mesh so it can be shown or hidden. `R` is half the width of the head. */
function makeFace(R, lip = LIP) {
  const f = {};
  /** How far forward the skin is at a place on the face. */
  const skin = (x, y) => 0.93 * Math.sqrt(Math.max(0, R * R - x * x - (y / 0.95) ** 2));
  const ex = R * 0.37, ey = -R * 0.04, ez = skin(ex, ey);
  const quiet = { casts: false };
  // Open eyes: dark and shining.
  f.open = made(SIDES.flatMap((s) => [
    ball(R * 0.2, s * ex, ey, ez - R * 0.045, EYE_INK, { sx: 0.84, sy: 1.1, sz: 0.5 }, 14, 10, [1, 1]),
    ball(R * 0.072, s * ex + R * 0.06, ey + R * 0.085, ez + R * 0.045, WHITE, { sz: 0.6 }, 8, 6, [1, 1]),
    ball(R * 0.036, s * ex - R * 0.055, ey - R * 0.075, ez + R * 0.048, WHITE, { sz: 0.6 }, 6, 5, [1, 1]),
  ]), quiet);
  // Laughing eyes: two curves, like hills.
  f.happy = made(SIDES.map((s) => arc(R * 0.15, R * 0.038, 2.5, s * ex, ey - R * 0.08, ez + R * 0.02, EYE_INK, true)), quiet);
  f.brows = made(SIDES.map((s) => arc(R * 0.2, R * 0.026, 1.0, s * ex, ey + R * 0.15, skin(ex, ey + R * 0.36) + R * 0.02, HAIR, true)), quiet);
  f.smile = made([arc(R * 0.25, R * 0.04, 2.3, 0, -R * 0.25, skin(R * 0.18, -R * 0.4) + R * 0.03, lip)], quiet);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(R * 0.27, 20, Math.PI, Math.PI), matrix: place(0, -R * 0.3, skin(R * 0.27, -R * 0.3) + R * 0.05, { rx: 0.3 }), color: '#6d1a17' },
    { geometry: new THREE.CircleGeometry(R * 0.15, 14, Math.PI, Math.PI), matrix: place(0, -R * 0.42, skin(R * 0.15, -R * 0.44) + R * 0.075, { rx: 0.3, sy: 0.7 }), color: '#ff7b8a' },
  ], quiet);
  f.oh = made([{ geometry: new THREE.CircleGeometry(R * 0.115, 16), matrix: place(0, -R * 0.42, skin(0, -R * 0.42) + R * 0.05, { rx: 0.25, sy: 1.15 }), color: '#6d1a17' }], quiet);
  const cheek = (r, color) => made(SIDES.map((s) => ball(r, s * R * 0.6, -R * 0.3, skin(R * 0.6, -R * 0.3) - R * 0.04, color, { sz: 0.35 }, 10, 8, [1, 1])), quiet);
  f.cheeks = cheek(R * 0.15, CHEEK);
  f.rosy = cheek(R * 0.2, ROSY);
  return f;
}

/** Show one face: which eyes, which mouth, and whether the cheeks glow. */
function look(f, eyes, mouth, rosy = false) {
  const { face } = f;
  face.open.visible = eyes === 'open';
  face.happy.visible = eyes === 'happy';
  face.smile.visible = mouth === 'smile';
  face.laugh.visible = mouth === 'laugh';
  face.oh.visible = mouth === 'oh';
  face.cheeks.visible = !rosy;
  face.rosy.visible = rosy;
}

/** A cap of hair, or a hat or a hood: a ball cut off `reach` round from its top, and tipped back. */
const dome = (r, reach, tip, color, across = 22, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down, 0, TAU, 0, reach), matrix: place(0, 0, 0, { rx: -tip }), color, shade: [0.86, 1.08] });
/** A band round the edge of such a cap. */
function band(r, reach, tip, thick, color) {
  const up = r * Math.cos(reach), out = r * Math.sin(reach);
  return { geometry: new THREE.TorusGeometry(out, thick, 8, 24), matrix: place(0, up * Math.cos(tip), -up * Math.sin(tip), { rx: HALF - tip }), color };
}

/**
 * A person: a body that stands, turns, bends its arms at shoulder and elbow
 * and swings its legs, with a face; and clothes to be put on it (`dress`).
 * `kind` is 'boy', 'girl' or 'mother'.
 */
function makeFigure(name, kind, seed) {
  const P = kind === 'mother' ? MOTHER : CHILD, R = P.R;
  const f = { name, kind, P, seed, size: kind === 'mother' ? 1.16 : 1, root: new THREE.Group(), body: new THREE.Group(), torso: new THREE.Group(), head: new THREE.Group(), box: new THREE.Group(), arm: [], fore: [], leg: [], plait: [], sets: {}, hats: {} };
  f.root.add(f.body);
  f.body.add(f.torso);
  f.torso.position.set(0, P.hipY, 0);
  f.head.position.set(0, P.neckY - P.hipY, 0);
  f.box.position.set(0, P.headUp, 0);
  f.head.add(f.box);
  f.torso.add(f.head);

  const [rFoot, rTop, y0, y1] = P.body;
  f.torso.add(made([tube(rFoot, rTop, y0, y1, SKIN), drum(0.043, 0.047, 0.08, 0, P.neckY + 0.012, 0, SKIN, {}, 12)], { from: [0, P.hipY, 0] }));
  SIDES.forEach((s, i) => {
    const arm = new THREE.Group(), fore = new THREE.Group(), leg = new THREE.Group();
    arm.position.set(s * P.shoulderX, P.shoulderY - P.hipY, 0);
    fore.position.set(0, -P.upper, 0);
    arm.add(made([ball(P.armR * 1.08, 0, 0, 0, SKIN, {}, 10, 8), cuff(P.armR, P.armR * 0.94, 0, P.upper, SKIN)]), fore);
    fore.add(made([ball(P.armR * 0.96, 0, 0, 0, SKIN, {}, 10, 8), cuff(P.armR * 0.94, P.armR * 0.86, 0, P.fore, SKIN), ball(P.hand, 0, -P.fore - P.hand * 0.55, 0, SKIN, {}, 12, 9)]));
    f.torso.add(arm);
    leg.position.set(s * P.hipX, P.hipY, 0);
    leg.add(made([cuff(P.legR, P.legR * 0.88, 0, P.hipY - 0.035, SKIN), ball(0.05, 0, -(P.hipY - 0.03), 0.02, SKIN, { sy: 0.55, sz: 1.35 }, 10, 8)]));
    f.body.add(leg);
    f.arm[i] = arm; f.fore[i] = fore; f.leg[i] = leg;
  });

  // The head: skin, ears and a small nose; hair; a face.
  f.box.add(made([
    ball(R, 0, 0, 0, SKIN, { sy: 0.95, sz: 0.93 }, 26, 18, [0.9, 1.04]),
    ...SIDES.map((s) => ball(R * 0.18, s * R * 0.97, -R * 0.1, 0, SKIN, { sz: 0.6 }, 10, 8)),
    ball(R * 0.07, 0, -R * 0.15, 0.93 * R * 0.985, SKIN_DEEP, {}, 8, 6),
  ]));
  const hair = [dome(R * 1.035, 1.75, 0.7, HAIR)];
  if (kind === 'boy') hair.push(ball(R * 0.16, R * 0.1, R * 1.05, -R * 0.1, HAIR, { sy: 0.8 }, 8, 6));
  if (kind === 'mother') {
    hair.push(ball(R * 0.42, 0, R * 0.5, -R * 0.95, HAIR, {}, 14, 10));
    for (let i = 0; i < 5; i += 1) hair.push(ball(R * 0.09, Math.cos(i * 1.256) * R * 0.3, R * 0.5 + Math.sin(i * 1.256) * R * 0.3, -R * 1.25, WHITE, {}, 6, 5));
  }
  f.box.add(made(hair));
  // The hair that falls on the forehead: put away under a hat.
  const fringe = kind === 'mother'
    ? SIDES.map((s) => ball(R * 0.34, s * R * 0.42, R * 0.6, R * 0.6, HAIR, { sy: 0.5, sz: 0.5, rz: -s * 0.5 }, 10, 8))
    : [-0.6, 0, 0.6].map((a) => ball(R * 0.3, R * Math.sin(0.98) * Math.sin(a), R * 0.56, R * Math.sin(0.98) * Math.cos(a) * 0.93, HAIR, { sy: 0.52, sz: 0.5 }, 10, 8));
  f.fringe = made(fringe);
  f.box.add(f.fringe);
  if (kind === 'girl') {
    // Two plaits, each with a ribbon at its top and at its end; they fly out when she spins.
    SIDES.forEach((s, i) => {
      const plait = new THREE.Group();
      plait.position.set(s * R * 0.93, -R * 0.2, -R * 0.05);
      const parts = [];
      for (let n = 0; n < 5; n += 1) parts.push(ball(R * (0.21 - 0.02 * n), s * 0.012 * n, -R * 0.3 * (n + 0.5), 0.004 * n, HAIR, { sy: 1.05 }, 10, 8));
      for (const y of [-R * 0.02, -R * 1.5]) {
        parts.push(ball(R * 0.13, -R * 0.13 + s * 0.012 * (y < -0.1 ? 4 : 0), y, R * 0.06, PINK, { sy: 0.7 }, 8, 6), ball(R * 0.13, R * 0.13 + s * 0.012 * (y < -0.1 ? 4 : 0), y, R * 0.06, PINK, { sy: 0.7 }, 8, 6));
      }
      parts.push(ball(R * 0.12, s * 0.06, -R * 1.72, 0.02, HAIR, { sy: 1.3 }, 8, 6));
      plait.add(made(parts));
      f.box.add(plait);
      f.plait[i] = plait;
    });
  }
  if (kind === 'mother') {
    f.box.add(made([
      ball(R * 0.075, 0, R * 0.3, 0.93 * R * 0.955, '#d0102a', { sz: 0.5 }, 8, 6, [1, 1]),
      ...SIDES.map((s) => ball(R * 0.085, s * R * 0.99, -R * 0.36, R * 0.05, GOLD, {}, 8, 6)),
    ], { casts: false }));
    // Her toes, under the hem.
    f.body.add(made(SIDES.map((s) => ball(0.04, s * 0.055, 0.02, 0.175, SKIN_DEEP, { sy: 0.5, sz: 1.3 }, 8, 6))));
  }
  f.face = makeFace(R, kind === 'boy' ? LIP : '#b5283c');
  for (const mesh of Object.values(f.face)) f.box.add(mesh);
  look(f, 'open', 'smile');
  return f;
}

/** Make a set of clothes for a person from its pattern, and hang it on their body, not yet worn. */
function dress(f, key, pattern) {
  const { P } = f, set = [];
  const add = (group, parts, from) => {
    if (!parts?.length) return null;
    const mesh = made(parts, from ? { from } : {});
    mesh.visible = false;
    group.add(mesh);
    set.push(mesh);
    return mesh;
  };
  add(f.torso, [...(pattern.torso ?? []), ...(pattern.under ?? [])], [0, P.hipY, 0]);
  if (pattern.skirt) {
    // The skirt of a frock is its own piece, hung from the waist, so it can fly out.
    f.skirt = add(f.torso, pattern.skirt, [0, pattern.waist, 0]);
    f.skirt.position.set(0, pattern.waist - P.hipY, 0);
  }
  SIDES.forEach((s, i) => {
    add(f.arm[i], pattern.upper?.(s));
    add(f.fore[i], pattern.fore?.(s));
    add(f.leg[i], [...(pattern.leg?.(s) ?? []), ...(pattern.foot?.(s) ?? [])]);
  });
  add(f.box, pattern.head);
  f.sets[key] = set;
  f.hats[key] = Boolean(pattern.hat);
}

/** Put one set of clothes on, and every other away. */
function wear(f, key) {
  if (f.wearing === key) return;
  for (const [name, set] of Object.entries(f.sets)) for (const mesh of set) mesh.visible = name === key;
  f.fringe.visible = !f.hats[key];
  f.wearing = key;
}

/** A set of clothes by itself, laid out flat with its sleeves held out: for the rail, and for showing to the class. */
function flatOf(P, pattern) {
  const parts = [...(pattern.torso ?? []), ...(pattern.skirt ?? [])];
  const put = (matrix, list) => { for (const part of list ?? []) parts.push({ ...part, matrix: matrix.clone().multiply(part.matrix ?? new THREE.Matrix4()) }); };
  for (const s of SIDES) {
    const shoulder = place(s * P.shoulderX, P.shoulderY, 0, { rz: s * OPEN });
    put(shoulder, pattern.upper?.(s));
    put(shoulder.clone().multiply(place(0, -P.upper, 0)), pattern.fore?.(s));
    if (pattern.legs) put(place(s * P.hipX, P.hipY, 0), pattern.leg?.(s));
  }
  // A hat is as big as a head; laid out it is shown smaller, sitting on the hanger's hook.
  const hat = pattern.hatShow ?? 1;
  put(place(0, P.neckY + (pattern.hatUp ?? P.headUp), 0, { sx: hat, sy: hat, sz: hat }), pattern.head);
  const hook = P.neckY + 0.11;
  const mesh = made(parts);
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox;
  const hanger = made([
    rod([-0.11, P.neckY - 0.012, 0], [0, P.neckY + 0.05, 0], 0.007, STEEL, 6),
    rod([0.11, P.neckY - 0.012, 0], [0, P.neckY + 0.05, 0], 0.007, STEEL, 6),
    rod([0, P.neckY + 0.05, 0], [0, hook, 0], 0.007, STEEL, 6),
  ], { casts: false });
  const group = new THREE.Group();
  group.add(mesh, hanger);
  const high = max.y - min.y, wide = max.x - min.x;
  return { group, hanger, hook, middle: (min.y + max.y) / 2, railScale: Math.min(K * 0.85, 0.46 / high, 0.42 / wide), showScale: Math.min(SHOW.high / high, SHOW.wide / wide) };
}

/* ------------------------------------------------------------- patterns -- */

const sleeveShort = (color, to = 0.085) => [ball(0.052, 0, 0, 0, color, {}, 10, 8), cuff(0.05, 0.057, 0, to, color)];
const sleeveLong = (color, r = 0.05) => [ball(r + 0.002, 0, 0, 0, color, {}, 10, 8), cuff(r, r - 0.004, 0, 0.125, color)];
const sleeveFore = (color, trim, to = 0.1, r = 0.046) => [ball(r, 0, 0, 0, color, {}, 10, 8), cuff(r, r - 0.002, 0, to - 0.014, color), cuff(r + 0.002, r + 0.002, to - 0.018, to, trim)];
const shoe = (color, hip = 0.3, big = 1) => ball(0.058 * big, 0, -(hip - 0.032 * big), 0.028, color, { sy: 0.56, sz: 1.5 }, 12, 8);
const collar = (color, r = 0.056, y = 0.6, thick = 0.014) => hoop(r, thick, 0, y, 0, color, { sy: DEEP });
/** How far forward the front of a shirt is at a height: `foot` and `top` are how wide it is at `y0` and at the shoulders. */
const front = (foot, top, y0, y, y1 = 0.6) => lerp(foot, top, (y - y0) / (y1 - y0)) * DEEP + 0.004;
/** How far a strip down that front leans back. */
const lean = (foot, top, y0, y1 = 0.6) => ((top - foot) / (y1 - y0)) * DEEP;

const BOY = {
  /** What he has on before anything comes off the rail: a vest and shorts. */
  home: () => ({
    torso: [tube(0.134, 0.106, 0.3, 0.588, CREAM), tube(0.139, 0.137, 0.262, 0.335, '#f08c2e')],
    leg: () => [cuff(0.061, 0.064, 0, 0.085, '#f08c2e')],
    foot: () => [shoe('#8a5a3c')],
  }),
  tshirt: () => ({
    torso: [tube(0.139, 0.108, 0.31, 0.6, BLUE), collar(WHITE), star(0.058, 0, 0.47, front(0.139, 0.108, 0.31, 0.47) + 0.002, STAR, { rx: lean(0.139, 0.108, 0.31) })],
    under: [tube(0.139, 0.137, 0.262, 0.335, RED)],
    upper: () => [...sleeveShort(BLUE), cuff(0.058, 0.058, 0.072, 0.088, WHITE)],
    leg: () => [cuff(0.061, 0.064, 0, 0.09, RED)],
    foot: () => [shoe(WHITE), cuff(0.05, 0.049, 0.215, 0.262, WHITE)],
  }),
  kurta: () => ({
    torso: [
      tube(0.15, 0.108, 0.195, 0.6, GREEN), tube(0.1525, 0.1505, 0.195, 0.222, GOLD), collar(GOLD, 0.058),
      box(0.03, 0.16, 0.008, 0, 0.52, front(0.15, 0.108, 0.195, 0.52), GOLD, { rx: lean(0.15, 0.108, 0.195) }),
      ...[0.57, 0.52, 0.47].map((y) => ball(0.011, 0, y, front(0.15, 0.108, 0.195, y) + 0.006, WHITE, {}, 8, 6)),
    ],
    upper: () => sleeveLong(GREEN),
    fore: () => sleeveFore(GREEN, GOLD),
    leg: () => [cuff(0.056, 0.047, 0, 0.262, CREAM)],
    foot: () => [shoe('#b5651d'), ball(0.022, 0, -0.262, 0.105, '#b5651d', {}, 8, 6)],
  }),
  uniform: () => ({
    legs: true,
    torso: [
      tube(0.139, 0.108, 0.31, 0.6, WHITE), collar('#dfe7f1', 0.058),
      ...SIDES.map((s) => box(0.052, 0.03, 0.01, s * 0.032, 0.59, front(0.139, 0.108, 0.31, 0.59) + 0.003, '#eef2f8', { rz: -s * 0.55 })),
      box(0.036, 0.13, 0.01, 0, 0.51, front(0.139, 0.108, 0.31, 0.51) + 0.004, NAVY, { rx: lean(0.139, 0.108, 0.31) }),
      box(0.03, 0.03, 0.01, 0, 0.443, front(0.139, 0.108, 0.31, 0.443) + 0.004, NAVY, { rz: Math.PI / 4 }),
      box(0.046, 0.032, 0.014, 0, 0.583, front(0.139, 0.108, 0.31, 0.583) + 0.006, NAVY),
      tube(0.14, 0.138, 0.262, 0.335, NAVY), tube(0.1415, 0.1405, 0.322, 0.346, BLACK),
      box(0.03, 0.026, 0.008, 0, 0.334, 0.1405 * DEEP + 0.004, GOLD),
    ],
    under: [
      box(0.2, 0.21, 0.085, 0, 0.455, -0.158, BAG), box(0.205, 0.08, 0.09, 0, 0.535, -0.16, BAG_DEEP), box(0.08, 0.06, 0.02, 0, 0.42, -0.205, STAR),
      ...SIDES.map((s) => box(0.022, 0.25, 0.01, s * 0.084, 0.475, front(0.139, 0.108, 0.31, 0.475) + 0.004, BAG_DEEP, { rx: lean(0.139, 0.108, 0.31) })),
    ],
    upper: () => sleeveShort(WHITE),
    leg: () => [cuff(0.061, 0.064, 0, 0.095, NAVY)],
    foot: () => [shoe(BLACK), cuff(0.05, 0.049, 0.2, 0.262, WHITE)],
  }),
  /** Light cotton for summer: a thin white kurta, shorts and a cap. */
  cottons: () => ({
    legs: true, hat: true, hatShow: 0.6, hatUp: 0.07,
    torso: [
      tube(0.146, 0.108, 0.255, 0.6, WHITE), tube(0.148, 0.1465, 0.255, 0.277, SKY), collar(SKY, 0.058),
      box(0.022, 0.13, 0.008, 0, 0.53, front(0.146, 0.108, 0.255, 0.53), SKY, { rx: lean(0.146, 0.108, 0.255) }),
      tube(0.141, 0.14, 0.228, 0.29, SKY),
    ],
    upper: () => [...sleeveShort(WHITE, 0.08), cuff(0.058, 0.058, 0.068, 0.084, SKY)],
    leg: () => [cuff(0.061, 0.066, 0, 0.115, SKY)],
    foot: () => [shoe('#8a5a3c')],
    head: [dome(0.214, 1.3, 0.12, CAP), band(0.214, 1.3, 0.12, 0.012, WHITE), ball(0.022, 0, 0.214, -0.026, WHITE, {}, 8, 6), ball(0.1, 0, 0.066, 0.25, CAP, { sx: 1.2, sy: 0.085, sz: 0.85, rx: 0.3 }, 16, 6)],
  }),
  /** For winter: a sweater, a woollen cap and a muffler; and, not shown on the rail, long trousers and mittens. */
  woollens: () => ({
    hat: true, hatShow: 0.62, hatUp: 0.075,
    torso: [
      tube(0.144, 0.112, 0.285, 0.6, WOOL), tube(0.146, 0.1445, 0.285, 0.322, WOOL_DEEP),
      tube(0.1335, 0.1325, 0.43, 0.438, WHITE), tube(0.1265, 0.1255, 0.5, 0.508, WHITE),
      ...[-1.2, -0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9, 1.2].map((a) => box(0.03, 0.03, 0.006, Math.sin(a) * 0.131, 0.469, Math.cos(a) * 0.131 * DEEP + 0.001, WHITE, { ry: a, rz: Math.PI / 4 })),
      hoop(0.076, 0.036, 0, 0.615, 0, MUFFLER),
      box(0.066, 0.17, 0.028, 0.058, 0.52, 0.112, MUFFLER, { rz: 0.07 }), box(0.068, 0.02, 0.03, 0.062, 0.475, 0.112, MUFFLER_DEEP, { rz: 0.07 }), box(0.068, 0.02, 0.03, 0.065, 0.445, 0.112, MUFFLER_DEEP, { rz: 0.07 }),
    ],
    upper: () => sleeveLong(WOOL, 0.052),
    fore: () => [...sleeveFore(WOOL, WOOL_DEEP, 0.1, 0.048), ball(0.054, 0, -0.142, 0, TEAL, {}, 12, 9)],
    foot: () => [cuff(0.058, 0.053, 0, 0.255, TROUSER), shoe(BOOT, 0.3, 1.12)],
    head: [dome(0.215, 1.25, 0.2, TEAL), band(0.215, 1.25, 0.2, 0.03, WHITE), ball(0.058, 0, 0.245, -0.05, WHITE, {}, 12, 9)],
  }),
  raincoat: () => ({
    legs: true, hat: true,
    torso: [
      tube(0.178, 0.112, 0.15, 0.6, COAT, 22), tube(0.1805, 0.1785, 0.15, 0.172, COAT_DEEP, 22), collar(COAT_DEEP, 0.066, 0.6, 0.02),
      box(0.034, 0.4, 0.008, 0, 0.375, front(0.178, 0.112, 0.15, 0.375, 0.6), COAT_DEEP, { rx: lean(0.178, 0.112, 0.15) }),
      ...[0.52, 0.42, 0.32].map((y) => ball(0.017, 0, y, front(0.178, 0.112, 0.15, y) + 0.006, BUTTON, {}, 8, 6)),
      ...SIDES.map((s) => box(0.06, 0.012, 0.008, s * 0.085, 0.3, front(0.178, 0.112, 0.15, 0.3) - 0.012, COAT_DEEP, { ry: s * 0.5 })),
    ],
    upper: () => sleeveLong(COAT, 0.054),
    fore: () => sleeveFore(COAT, COAT_DEEP, 0.1, 0.05),
    leg: () => [cuff(0.063, 0.06, 0.12, 0.27, GUMBOOT), ball(0.066, 0, -0.262, 0.034, GUMBOOT, { sy: 0.62, sz: 1.5 }, 12, 8), cuff(0.066, 0.066, 0.118, 0.134, '#ffd6dc')],
    head: [dome(0.22, 2.0, 0.78, COAT)],
  }),
};

const GIRL = {
  /** A plain slip. */
  home: () => ({
    torso: [tube(0.168, 0.106, 0.2, 0.595, CREAM), tube(0.17, 0.1685, 0.2, 0.222, LILAC)],
    foot: () => [shoe('#8a5a3c')],
  }),
  frock: () => ({
    waist: 0.425,
    torso: [
      tube(0.127, 0.108, 0.415, 0.6, PINK), tube(0.131, 0.129, 0.4, 0.44, PINK_DEEP),
      ...SIDES.map((s) => ball(0.04, s * 0.036, 0.6, 0.074, WHITE, { sy: 0.3, sz: 0.8 }, 10, 6)),
      ball(0.026, -0.03, 0.42, 0.112, PINK_DEEP, { sy: 0.7 }, 8, 6), ball(0.026, 0.03, 0.42, 0.112, PINK_DEEP, { sy: 0.7 }, 8, 6), ball(0.014, 0, 0.42, 0.118, WHITE, {}, 6, 5),
    ],
    skirt: [
      tube(0.225, 0.118, 0.165, 0.425, PINK, 26, 0.92), tube(0.236, 0.225, 0.15, 0.18, WHITE, 26, 0.92),
      ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + 0.3; return ball(0.015, Math.sin(a) * 0.184, 0.265, Math.cos(a) * 0.184 * 0.92, WHITE, {}, 6, 5); }),
    ],
    upper: () => [ball(0.064, 0, -0.012, 0, PINK_SOFT, {}, 12, 9), cuff(0.046, 0.046, 0.052, 0.066, WHITE)],
    foot: () => [shoe(PINK_DEEP), cuff(0.05, 0.049, 0.2, 0.262, WHITE)],
  }),
};

/** How far forward the front of Mother's skirt is at a height. */
const hem = (y) => lerp(0.212, 0.136, (y - 0.02) / 0.65) * 0.9 + 0.004;
const blouse = () => tube(0.138, 0.112, 0.64, 0.885, BLOUSE);
const MUM = {
  /** What she comes in: a blouse and a plain skirt. */
  base: () => ({
    torso: [blouse(), tube(0.2, 0.132, 0.02, 0.66, PETTICOAT, 24, 0.9), hoop(0.068, 0.008, 0, 0.878, 0.012, GOLD)],
    upper: () => [ball(0.05, 0, 0, 0, BLOUSE, {}, 10, 8), cuff(0.048, 0.05, 0, 0.075, BLOUSE)],
    fore: () => [cuff(0.04, 0.04, 0.105, 0.115, GOLD), cuff(0.04, 0.04, 0.12, 0.13, GOLD)],
  }),
  saree: () => ({
    torso: [
      blouse(), hoop(0.068, 0.008, 0, 0.878, 0.012, GOLD),
      tube(0.212, 0.136, 0.02, 0.67, SAREE, 26, 0.9), tube(0.2165, 0.2125, 0.02, 0.09, GOLD, 26, 0.9), tube(0.2075, 0.2065, 0.1, 0.112, '#ffd6ff', 26, 0.9),
      ...[-0.95, -0.5, 0.5, 0.95].flatMap((a) => [0.24, 0.47].map((y, n) => { const r = lerp(0.212, 0.136, (y + 0.05 * n * Math.sign(a) - 0.02) / 0.65) + 0.002; return ball(0.012, Math.sin(a) * r, y + 0.05 * n * Math.sign(a), Math.cos(a) * r * 0.9, GOLD, {}, 6, 5); })),
      // The pleats at the front.
      ...[-2, -1, 0, 1, 2].map((i) => box(0.02, 0.56, 0.012, i * 0.025, 0.38, hem(0.38) + 0.002, i % 2 ? SAREE : SAREE_LIGHT, { rx: -0.105 })),
      // The pallu: across her from the waist to her left shoulder, and down behind it.
      { geometry: new THREE.CylinderGeometry(0.139, 0.139, 0.13, 24, 1, true), matrix: place(0, 0.722, 0, { rz: 0.85, sx: 1.42, sz: 0.88 }), color: SAREE_LIGHT },
      { geometry: new THREE.CylinderGeometry(0.141, 0.141, 0.024, 24, 1, true), matrix: place(0, 0.722, 0, { rz: 0.85 }).multiply(place(0, 0.066, 0, { sx: 1.42, sz: 0.88 })), color: GOLD },
      ball(0.075, 0.128, 0.868, -0.012, SAREE_LIGHT, { sy: 0.5 }, 12, 8),
      box(0.13, 0.38, 0.02, 0.172, 0.69, -0.092, SAREE_LIGHT, { rz: -0.06 }), box(0.132, 0.05, 0.022, 0.184, 0.492, -0.092, GOLD, { rz: -0.06 }),
    ],
    upper: () => [ball(0.05, 0, 0, 0, BLOUSE, {}, 10, 8), cuff(0.048, 0.05, 0, 0.075, BLOUSE)],
    fore: () => [cuff(0.04, 0.04, 0.105, 0.115, GOLD), cuff(0.04, 0.04, 0.12, 0.13, GOLD)],
  }),
};

/** The clothes on the rail, in the order they hang: whose they are, and which half of the lesson has them out. */
const CLOTHES = [
  { key: 'tshirt', who: 'boy', half: 1 }, { key: 'frock', who: 'girl', half: 1 }, { key: 'kurta', who: 'boy', half: 1 },
  { key: 'saree', who: 'mother', half: 1 }, { key: 'uniform', who: 'boy', half: 1 },
  { key: 'cottons', who: 'boy', half: 2 }, { key: 'woollens', who: 'boy', half: 2 }, { key: 'raincoat', who: 'boy', half: 2 },
];
const PATTERNS = { boy: BOY, girl: GIRL, mother: MUM };

/* --------------------------------------------------------------- things -- */

function standGroup() {
  const group = new THREE.Group();
  const { x, rx, rz } = STAND;
  group.add(made([
    { geometry: new THREE.CylinderGeometry(1, 1.02, TOP - 0.05, 64), matrix: place(x, (TOP - 0.05) / 2, 0, { sx: rx, sz: rz }), color: STAND_SIDE, shade: [0.84, 1.02] },
    { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 64), matrix: place(x, TOP - 0.025, 0, { sx: rx + 0.03, sz: rz + 0.03 }), color: STAND_LIP },
  ]));
  const flat = (k, color, lift) => ({ geometry: new THREE.CircleGeometry(1, 64), matrix: place(x, TOP + lift, 0, { rx: -HALF, sx: (rx + 0.03) * k, sy: (rz + 0.03) * k }), color });
  group.add(laid([flat(1, STAND_TOP, 0.001), flat(0.88, STAND_IN, 0.002)]));
  return group;
}

/** A flat round sheet lying on the stand. */
const onStand = (lift, k = 1) => new THREE.CircleGeometry(1, 56).applyMatrix4(place(STAND.x, TOP + lift, 0, { rx: -HALF, sx: (STAND.rx + 0.03) * k, sy: (STAND.rz + 0.03) * k }));

function railGroup() {
  const group = new THREE.Group();
  const half = (RAIL.x1 - RAIL.x0) / 2, high = RAIL.bar - TOP;
  const parts = [];
  for (const s of SIDES) {
    parts.push(rod([s * half, 0, 0], [s * half, high + 0.1, 0], 0.026, WOOD, 10), ball(0.046, s * half, high + 0.13, 0, WOOD_DEEP, {}, 12, 8), box(0.09, 0.035, 0.44, s * half, 0.018, 0, WOOD_DEEP));
  }
  parts.push(rod([-half - 0.08, high, 0], [half + 0.08, high, 0], 0.02, WOOD_DEEP, 10), rod([-half, 0.14, 0], [half, 0.14, 0], 0.015, WOOD, 8));
  group.add(made(parts));
  group.position.set((RAIL.x0 + RAIL.x1) / 2, TOP, RAIL.z);
  return group;
}

function sunGroup(R = 0.33) {
  const group = new THREE.Group();
  const rays = laid(Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU, long = i % 2 ? 0.5 : 0.72;
    return { geometry: new THREE.ConeGeometry(R * 0.22, R * long, 4), matrix: place(Math.cos(a) * R * (1.1 + long / 2), Math.sin(a) * R * (1.1 + long / 2), -R * 0.06, { rz: a - HALF, sz: 0.25 }), color: SUN_RAY };
  }));
  const disc = laid([
    ball(R, 0, 0, 0, SUN, { sz: 0.28 }, 28, 18, [0.93, 1.06]),
    ...SIDES.map((s) => ball(R * 0.115, s * R * 0.34, R * 0.14, R * 0.26, SUN_INK, { sy: 1.25, sz: 0.4 }, 10, 8, [1, 1])),
    ...SIDES.map((s) => ball(R * 0.04, s * R * 0.34 + R * 0.04, R * 0.2, R * 0.3, WHITE, { sz: 0.4 }, 6, 5, [1, 1])),
    arc(R * 0.36, R * 0.055, 2.2, 0, R * 0.0, R * 0.275, SUN_INK),
    ...SIDES.map((s) => ball(R * 0.13, s * R * 0.6, -R * 0.14, R * 0.21, '#ff7b3a', { sz: 0.3 }, 10, 8, [1, 1])),
  ]);
  group.add(rays, disc);
  group.userData.rays = rays;
  return group;
}

function cloudGroup() {
  const puff = (r, x, y) => ball(r, x, y, 0, CLOUD, { sz: 0.6 }, 16, 12, [0.84, 1.02]);
  const group = new THREE.Group();
  group.add(laid([
    puff(0.2, -0.27, 0), puff(0.28, -0.03, 0.09), puff(0.22, 0.25, 0.03), puff(0.16, 0.43, -0.04), puff(0.15, -0.45, -0.05),
    ...SIDES.map((s) => arc(0.04, 0.011, 2.4, s * 0.1 - 0.02, 0.07, 0.17, CLOUD_INK, true)),
    arc(0.06, 0.012, 2.2, -0.02, 0.03, 0.175, CLOUD_INK),
    ...SIDES.map((s) => ball(0.035, s * 0.19 - 0.02, 0.0, 0.15, '#ffb3c1', { sz: 0.3 }, 8, 6, [1, 1])),
  ]));
  return group;
}

/** An umbrella: where it is held is its own middle, and its stick runs up from there. `open` is how far it is open. */
function makeUmbrella() {
  const STICK = 0.62, R = 0.36, HIGH = 0.14;
  const group = new THREE.Group(), canopy = new THREE.Group();
  group.add(made([
    rod([0, -0.07, 0], [0, STICK + 0.03, 0], 0.011, '#8d6e63', 8),
    { geometry: new THREE.TorusGeometry(0.034, 0.012, 6, 10, Math.PI), matrix: place(0.034, -0.07, 0, { rz: Math.PI }), color: '#e63946' },
    ball(0.02, 0, STICK + 0.045, 0, '#e63946', {}, 8, 6),
  ]));
  const big = (R * R + HIGH * HIGH) / (2 * HIGH), reach = Math.asin(R / big);
  canopy.add(made(RAINBOW.map((color, i) => ({ geometry: new THREE.SphereGeometry(big, 3, 5, (i * TAU) / 8, TAU / 8, 0, reach), matrix: place(0, -big * Math.cos(reach), 0), color, flat: true }))));
  group.add(canopy);
  const umbrella = { group, canopy, R, HIGH, STICK };
  setUmbrella(umbrella, 0);
  return umbrella;
}
function setUmbrella(umbrella, open) {
  const wide = lerp(0.13, 1, open), tall = lerp(2.7, 1, clamp01(open));
  umbrella.canopy.scale.set(wide, tall, wide);
  umbrella.canopy.position.y = umbrella.STICK - umbrella.HIGH * tall;
  umbrella.open = open;
}

const diyaParts = () => [
  { geometry: new THREE.SphereGeometry(0.08, 16, 8, 0, TAU, HALF, HALF), matrix: place(0, 0.048, 0, { sy: 0.6 }), color: CLAY, shade: [0.85, 1.05] },
  drum(0.082, 0.082, 0.012, 0, 0.05, 0, CLAY_LIP, {}, 16),
  ball(0.03, 0, 0.03, 0.078, CLAY, { sy: 0.55 }, 8, 6),
];
const flameMesh = () => laid([
  { geometry: new THREE.ConeGeometry(0.032, 0.1, 10), matrix: place(0, 0.135, 0.03), color: FLAME },
  ball(0.032, 0, 0.085, 0.03, FLAME, {}, 10, 8, [1, 1]),
  ball(0.016, 0, 0.088, 0.045, FLAME_IN, { sy: 1.6 }, 8, 6, [1, 1]),
]);
/** A little clay lamp with its flame. */
function diyaGroup() {
  const group = new THREE.Group(), flame = flameMesh();
  group.add(made(diyaParts()), flame);
  group.userData.flame = flame;
  return group;
}

/** A piece of sky for one of the three boys of the last step: a tall card with a round top. */
function skyCard(color, w = 0.94, h = 1.36) {
  const r = w / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h - r);
  shape.absarc(0, h - r, r, 0, Math.PI, false);
  shape.lineTo(-w / 2, 0);
  const group = new THREE.Group();
  group.add(sheet(new THREE.ShapeGeometry(shape, 24), color));
  return group;
}

/** A soft pool of light on the page behind the stand. */
function glowSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d'), fade = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  fade.addColorStop(0, 'rgba(255,255,255,0.8)');
  fade.addColorStop(0.5, 'rgba(255,255,255,0.32)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = fade;
  c.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, fog: false, opacity: 0.6 }));
  mesh.position.set(0.3, 1.7, -5);
  mesh.renderOrder = -8;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** Many of one small thing, each placed every frame: snowflakes, or raindrops. */
function swarm(parts, count) {
  const mesh = new THREE.InstancedMesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), count);
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ----------------------------------------------------------------- plan -- */

/** What each has on at the END of each step. */
const OUTFIT = {
  boy: ['home', 'tshirt', 'tshirt', 'kurta', 'kurta', 'uniform', 'cottons', 'cottons', 'woollens', 'cottons', 'raincoat', 'raincoat'],
  girl: ['home', 'home', 'frock', 'frock', 'frock', 'frock', 'frock', 'frock', 'frock', 'frock', 'frock', 'frock'],
  mother: ['base', 'base', 'base', 'base', 'saree', 'saree', 'saree', 'saree', 'saree', 'saree', 'saree', 'saree'],
};
/**
 * The piece of clothing each step brings: when it leaves the rail (`out`),
 * between which seconds it shows itself big (`big`; none, and it goes
 * straight on), and when it lands on its wearer (`on`).
 */
const SHOWS = {
  2: { key: 'tshirt', who: 'boy', out: 0.15, big: [0.8, 2.5], on: 3.1 },
  3: { key: 'frock', who: 'girl', out: 0.15, big: [0.8, 2.5], on: 3.1 },
  4: { key: 'kurta', who: 'boy', out: 0.15, big: [0.8, 2.5], on: 3.1 },
  5: { key: 'saree', who: 'mother', out: 0.3, big: [0.95, 2.6], on: 3.2 },
  6: { key: 'uniform', who: 'boy', out: 0.15, big: [0.8, 2.5], on: 3.1 },
  7: { key: 'cottons', who: 'boy', out: 2.5, big: [3.0, 4.1], on: 4.7 },
  9: { key: 'woollens', who: 'boy', out: 0.15, big: [0.7, 2.2], on: 2.8 },
  10: { key: 'cottons', who: 'boy', out: 0.1, big: null, on: 0.8 },
  11: { key: 'raincoat', who: 'boy', out: 0.15, big: [0.7, 2.0], on: 2.6 },
};
/** Where each stands at the END of each step: across, and out from the middle of the stand. */
const AWAY = [WINGS, -0.05];
const SPOT = {
  boy: [[0.76, 0], [0.38, 0.5], [1.58, 0.08], [0.45, 0.25], [0.6, 0.14], [0.45, 0.25], [0.45, 0.25], [0.45, 0.25], [0.45, 0.25], [0.45, 0.25], [0.78, 0.42], [1.24, 0.2]],
  girl: [[1.52, 0], [1.58, 0.1], [0.5, 0.25], [1.58, 0.08], [1.5, 0.14], [1.58, 0.1], AWAY, AWAY, AWAY, AWAY, AWAY, AWAY],
  mother: [AWAY, AWAY, AWAY, AWAY, [1.05, -0.02], AWAY, AWAY, AWAY, AWAY, AWAY, AWAY, AWAY],
};
/** Who is drawn bigger than life in a step, so that what they have on is seen: the boy in his T-shirt. */
const CLOSE = { boy2: 1.2 };
/** Between which seconds of a step each walks to their place, where that is not at its start. */
const MOVES = { boy5: [4.1, 4.9], girl5: [4.2, 5.0], mother5: [0, 1.7], mother6: [0, 1.8], girl7: [0, 1.6], boy11: [4.2, 4.9] };
/** Which way round each goes when two change places. */
const ROUND = { boy: -1, girl: 1, mother: 0 };

/** What somebody has on at a moment. */
function wornNow(who, step, t) {
  const show = SHOWS[step], list = OUTFIT[who];
  return show && show.who === who && t < show.on ? list[Math.max(0, step - 2)] : list[step - 1];
}

/* ----------------------------------------------------------------- poses -- */

/** Turn a joint part of the way to a bend: forwards (`x`, back is more than 0) and out to the side (`z`). */
function bend(joint, x, z, k) {
  joint.rotation.x = lerp(joint.rotation.x, x, k);
  joint.rotation.z = lerp(joint.rotation.z, z, k);
}

/** Standing easy, breathing, blinking, smiling: what every pose starts from. */
function rest(f, now) {
  f.lift = 0; f.grow = 1; f.away = false;
  f.body.position.set(0, 0.004 * Math.sin(now * 2 + f.seed), 0);
  f.body.rotation.set(0, 0, 0);
  f.torso.rotation.set(0, 0, 0);
  f.head.rotation.set(0, 0, 0.03 * Math.sin(now * 0.9 + f.seed));
  SIDES.forEach((s, i) => {
    f.arm[i].rotation.set(0, 0, s * REST);
    f.fore[i].rotation.set(0, 0, 0);
    f.leg[i].rotation.set(0, 0, 0);
    if (f.plait[i]) f.plait[i].rotation.set(0, 0, s * 0.06 * Math.sin(now * 1.4 + i));
  });
  if (f.skirt) f.skirt.scale.set(1, 1, 1);
  const blink = (now + f.seed * 1.7) % 3.6 < 0.13;
  f.face.open.scale.y = blink ? 0.12 : 1;
  look(f, 'open', 'smile');
}

const armsOut = (f, k) => SIDES.forEach((s, i) => bend(f.arm[i], 0, s * OPEN, k));
function waving(f, i, k, now, fast = 8) {
  const s = SIDES[i];
  bend(f.arm[i], 0, s * 2.1, k);
  bend(f.fore[i], 0, s * (0.6 + 0.4 * Math.sin(now * fast)), k);
}
function clapping(f, k, now, fast = 10) {
  const c = 0.5 + 0.5 * Math.sin(now * fast);
  SIDES.forEach((s, i) => { bend(f.arm[i], -1.0, -s * (0.1 + 0.16 * c), k); bend(f.fore[i], -0.8, 0, k); });
}
/** Both hands together before the chest, holding something small. */
const holding = (f, k) => SIDES.forEach((s, i) => { bend(f.arm[i], -0.42, -s * 0.08, k); bend(f.fore[i], -1.05, -s * 0.55, k); });
/** Namaste. */
const namaste = (f, k) => SIDES.forEach((s, i) => { bend(f.arm[i], -0.72, -s * 0.16, k); bend(f.fore[i], -1.9, -s * 0.4, k); });
/** Arms crossed tight over the chest, and all of them shaking. */
function shiver(f, k, now, shake = 1) {
  SIDES.forEach((s, i) => { bend(f.arm[i], -0.55, -s * 0.05, k); bend(f.fore[i], -1.35, -s * 0.95, k); bend(f.leg[i], 0, -s * 0.07, k); });
  f.body.position.x += 0.011 * Math.sin(now * 40) * k * shake;
  f.torso.rotation.z += 0.028 * Math.sin(now * 40 + 1) * k * shake;
  f.torso.rotation.x += 0.07 * k;
}
const handsOnHead = (f, k) => SIDES.forEach((s, i) => { bend(f.arm[i], 0.25, s * 2.3, k); bend(f.fore[i], 0, s * 1.6, k); });
/** One hand held out before them with a stick in it, upright. */
const carrying = (f, i, k, now = 0) => { bend(f.arm[i], -0.62 + 0.04 * Math.sin(now * 2.1), SIDES[i] * 0.62, k); bend(f.fore[i], -0.95, 0, k); };
/** A child's arms round somebody. */
const hugging = (f, k) => SIDES.forEach((s, i) => { bend(f.arm[i], -1.25, -s * 0.25, k); bend(f.fore[i], -0.5, -s * 0.5, k); });
/** Legs and arms swinging as on a walk; `phase` counts the steps. */
function stepping(f, phase, k) {
  SIDES.forEach((s, i) => { f.leg[i].rotation.x += -s * 0.55 * Math.sin(phase) * k; f.arm[i].rotation.x += s * 0.5 * Math.sin(phase) * k; });
  f.lift += 0.018 * Math.abs(Math.sin(phase)) * k;
}
/** Turn their head towards a place, as far as a neck goes. */
function lookTo(f, x, z, k) {
  const want = Math.atan2(x - f.x, z - f.z) - f.turn;
  const turn = Math.max(-0.95, Math.min(0.95, Math.atan2(Math.sin(want), Math.cos(want))));
  f.head.rotation.y = lerp(f.head.rotation.y, turn, k);
}

/** A place between two: where a thing is, how big, and how it is turned. `arc` lifts it on the way. */
function between(a, b, k, lift = 0) {
  const e = smooth(k);
  return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) + lift * Math.sin(Math.PI * e), z: lerp(a.z, b.z, e), s: lerp(a.s, b.s, e), ry: lerp(a.ry, b.ry, e), rz: lerp(a.rz, b.rz, e) };
}

/* ------------------------------------------------------------- the play -- */

const SNOW = 46, RAIN = 64, DRIPS = 6, SPLASH = 8;
const OUT = new THREE.Vector3(0, 0, 1), dummy = new THREE.Object3D(), point = new THREE.Vector3(), turned = new THREE.Quaternion(), upright = new THREE.Quaternion(), leaning = new THREE.Quaternion(), tint = new THREE.Color(), other = new THREE.Color();

AFRAME.registerComponent('kapdeplay', {
  init() {
    const root = new THREE.Group();
    this.root = root;

    // The page: one colour all round, which this play changes with the season, and a soft light on it behind the stand.
    this.page = new THREE.Mesh(new THREE.SphereGeometry(38, 24, 16), new THREE.MeshBasicMaterial({ color: PAGE[0], side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    this.page.renderOrder = -9;
    this.page.frustumCulled = false;
    this.page.userData.castShadow = false;
    this.page.userData.receiveShadow = false;
    this.glow = glowSheet();
    root.add(this.page, this.glow);

    root.add(standGroup());
    // Snow that settles on the stand, the puddle the rain leaves, and over both the shadows of whoever stands there.
    this.snowOn = sheet(onStand(0.004), WHITE, 0.001);
    this.snowOn.renderOrder = 1;
    this.puddle = new THREE.Group();
    this.puddle.add(laid([
      { geometry: new THREE.CircleGeometry(1, 40), matrix: place(0, 0, 0, { rx: -HALF, sx: PUDDLE_AT.rx, sy: PUDDLE_AT.rz }), color: PUDDLE },
      { geometry: new THREE.CircleGeometry(1, 32), matrix: place(-0.06, 0.001, -0.02, { rx: -HALF, sx: PUDDLE_AT.rx * 0.62, sy: PUDDLE_AT.rz * 0.55 }), color: PUDDLE_IN },
    ]));
    this.puddle.position.set(PUDDLE_AT.x, TOP + 0.007, PUDDLE_AT.z);
    const shade = new THREE.Mesh(onStand(0.012), new THREE.ShadowMaterial({ color: '#8a5a2a', opacity: 0.3, fog: false, depthWrite: false }));
    shade.renderOrder = 3;
    shade.userData.castShadow = false;
    shade.userData.receiveShadow = true;
    root.add(this.snowOn, this.puddle, shade);

    this.rail = railGroup();
    root.add(this.rail);

    // The people.
    this.boy = makeFigure('boy', 'boy', 0.3);
    this.girl = makeFigure('girl', 'girl', 1.9);
    this.mother = makeFigure('mother', 'mother', 3.1);
    // The same boy twice more, for the last step: one in his summer clothes, one in his winter ones.
    this.boyS = makeFigure('boyS', 'boy', 0.9);
    this.boyW = makeFigure('boyW', 'boy', 2.4);
    for (const key of Object.keys(BOY)) dress(this.boy, key, BOY[key]());
    for (const key of Object.keys(GIRL)) dress(this.girl, key, GIRL[key]());
    for (const key of Object.keys(MUM)) dress(this.mother, key, MUM[key]());
    dress(this.boyS, 'cottons', BOY.cottons());
    dress(this.boyW, 'woollens', BOY.woollens());
    wear(this.boyS, 'cottons');
    wear(this.boyW, 'woollens');
    this.folk = [this.boy, this.girl, this.mother, this.boyS, this.boyW];
    for (const f of this.folk) root.add(f.root);

    // The clothes, flat: on the rail, or showing themselves, or on their way to somebody.
    const slots = { 1: 0, 2: 0 };
    this.clothes = CLOTHES.map((one) => {
      const P = one.who === 'mother' ? MOTHER : CHILD;
      const flat = flatOf(P, PATTERNS[one.who][one.key]());
      const slot = slots[one.half];
      slots[one.half] += 1;
      const railX = one.half === 1 ? lerp(RAIL.x0 + 0.22, RAIL.x1 - 0.22, slot / 4) : lerp(RAIL.x0 + 0.3, RAIL.x1 - 0.5, slot / 2);
      root.add(flat.group);
      return { ...one, ...flat, slot, railX };
    });

    // What the lines bring with them.
    this.ball = new THREE.Group();
    this.ball.add(made([ball(0.13, 0, 0, 0, STAR, {}, 18, 12), hoop(0.126, 0.018, 0, 0, 0, '#ef476f'), hoop(0.126, 0.018, 0, 0, 0, '#3a86ff', { rx: 0, ry: 0 })]));
    root.add(this.ball);

    this.diya = diyaGroup();
    this.diya.position.set(0, 0.425 - CHILD.hipY, 0.21);
    this.boy.torso.add(this.diya);
    this.lamps = [[0.0, 0.47], [0.98, 0.47]].map(([x, z]) => { const lamp = diyaGroup(); lamp.position.set(x, TOP + 0.01, z); lamp.scale.setScalar(1.3); root.add(lamp); return lamp; });
    this.marigolds = Array.from({ length: GARLAND.count }, (_, i) => {
      const u = i / (GARLAND.count - 1);
      const parts = [ball(0.062, 0, 0, 0, MARIGOLD[i % 2], { sy: 0.85 }, 12, 8), ball(0.03, 0, 0, 0.045, MARIGOLD[(i + 1) % 2], {}, 8, 6)];
      // At each end a short tail hangs down.
      if (i === 0 || i === GARLAND.count - 1) for (let n = 1; n <= 3; n += 1) parts.push(ball(0.05 - 0.004 * n, 0, -0.1 * n, 0, MARIGOLD[(i + n) % 2], { sy: 0.85 }, 10, 8));
      const mesh = made(parts, { casts: false });
      mesh.position.set(lerp(GARLAND.x0, GARLAND.x1, u), GARLAND.y - GARLAND.sag * (1 - (2 * u - 1) ** 2), GARLAND.z);
      root.add(mesh);
      return mesh;
    });

    // The two posts it hangs from, in the wood of the rail.
    this.posts = [GARLAND.x0, GARLAND.x1].map((x) => {
      const high = GARLAND.y + 0.05 - TOP;
      const post = made([rod([0, 0, 0], [0, high, 0], 0.024, WOOD, 10), ball(0.044, 0, high + 0.03, 0, WOOD_DEEP, {}, 12, 8), drum(0.09, 0.1, 0.035, 0, 0.018, 0, WOOD_DEEP, {}, 16)]);
      post.position.set(x, TOP, GARLAND.z - 0.07);
      root.add(post);
      return post;
    });

    // The school bell, in the girl's hand: its handle is where she holds it, its mouth hangs down.
    this.bell = new THREE.Group();
    this.bell.add(made([
      pot([[0.066, 0], [0.062, 0.016], [0.046, 0.052], [0.036, 0.088], [0.022, 0.108], [0.001, 0.114]], 0, 0, -0.16, BRASS, { rx: HALF }, 16),
      { geometry: new THREE.CylinderGeometry(0.013, 0.013, 0.075, 8), matrix: place(0, 0, -0.01, { rx: HALF }), color: '#8d5a3b' },
      ball(0.02, 0, 0, -0.165, BRASS_DEEP, {}, 8, 6),
    ]));
    this.bell.position.set(0, -CHILD.fore - 0.04, 0);
    this.girl.fore[0].add(this.bell);

    // A glass of water, in the boy's hand.
    this.glass = made([
      { geometry: new THREE.CylinderGeometry(0.031, 0.026, 0.09, 12), matrix: place(0, 0, 0, { rx: HALF }), color: '#eef9ff' },
      { geometry: new THREE.CylinderGeometry(0.0315, 0.0285, 0.05, 12), matrix: place(0, 0, -0.012, { rx: HALF }), color: '#7cc4f4' },
      { geometry: new THREE.CylinderGeometry(0.027, 0.027, 0.006, 12), matrix: place(0, 0, 0.044, { rx: HALF }), color: '#5bb8f5' },
    ]);
    this.glass.position.set(0, -CHILD.fore - 0.04, 0.035);
    this.boy.fore[1].add(this.glass);

    // Drops of sweat by his forehead, and the white breath of a cold day.
    this.sweat = made([-1, 1, 1].map((s, i) => { const [drop, tip] = dropParts('#6ec1ff'); const m = place(s * (0.205 + 0.03 * i), 0.07 - 0.085 * i, 0.1, { sx: 0.06, sy: 0.06, sz: 0.06 }); return [{ ...drop, matrix: m.clone().multiply(drop.matrix) }, { ...tip, matrix: m.clone().multiply(tip.matrix) }]; }).flat(), { casts: false });
    this.boy.box.add(this.sweat);
    this.breath = [0, 1].map(() => { const puff = made([ball(0.045, 0, 0, 0, WHITE, {}, 10, 8, [1, 1]), ball(0.035, 0.04, 0.012, 0, WHITE, {}, 8, 6, [1, 1]), ball(0.03, -0.035, 0.01, 0, WHITE, {}, 8, 6, [1, 1])], { casts: false }); this.boy.box.add(puff); return puff; });
    // Snow that has landed on a woollen cap.
    const flecks = () => made([[0.07, 0.2, 0.06], [-0.09, 0.185, 0.04], [0.0, 0.215, 0.0], [0.12, 0.15, 0.1], [-0.05, 0.17, 0.13]].map(([x, y, z]) => ball(0.022, x, y, z, WHITE, { sy: 0.6 }, 8, 6, [1, 1])), { casts: false });
    this.flecks = flecks();
    this.boy.box.add(this.flecks);
    this.boyW.box.add(flecks());

    this.sun = sunGroup();
    this.cloud = cloudGroup();
    root.add(this.sun, this.cloud);

    // The umbrella twice: by itself, shut, on the rail and on its way; and in his hand.
    this.brolly = makeUmbrella();
    this.brolly.group.scale.setScalar(K);
    root.add(this.brolly.group);
    this.held = makeUmbrella();
    this.held.group.position.set(0, -CHILD.fore - 0.03, 0.02);
    this.held.group.rotation.x = HALF;
    this.boy.fore[1].add(this.held.group);

    this.snow = swarm(flakeParts(), SNOW);
    this.rain = swarm(dropParts(), RAIN + DRIPS + SPLASH);
    root.add(this.snow, this.rain);

    // The three bits of sky of the last step, each with its own weather on it.
    this.skies = SKIES.map((color, i) => {
      // The rainy one is wider and taller: its umbrella would hide a small one.
      const card = i === 2 ? skyCard(color, 1.16, 1.66) : skyCard(color);
      const things = [];
      if (i === 0) {
        const sun = sunGroup(0.15);
        sun.position.set(0, 1.13, 0.03);
        card.add(sun);
        card.userData.sun = sun;
      } else {
        for (let n = 0; n < (i === 1 ? 7 : 10); n += 1) {
          const thing = laid(i === 1 ? flakeParts() : dropParts());
          thing.scale.setScalar(i === 1 ? 0.1 + 0.05 * whim(n + 3) : 0.085);
          thing.userData.x = -0.36 + 0.72 * whim(n * 7 + i);
          thing.userData.y = whim(n * 5 + 11 + i);
          thing.userData.fast = i === 1 ? 0.1 + 0.05 * whim(n) : 0.42 + 0.1 * whim(n);
          card.add(thing);
          things.push(thing);
        }
        if (i === 2) {
          const cloud = cloudGroup();
          cloud.scale.setScalar(0.52);
          cloud.position.set(-0.02, 1.39, 0.03);
          card.add(cloud);
        }
        if (i === 1) {
          const flake = laid(flakeParts());
          flake.scale.setScalar(0.27);
          flake.position.set(0, 1.14, 0.03);
          card.add(flake);
          card.userData.flake = flake;
        }
      }
      card.userData.things = things;
      root.add(card);
      return card;
    });

    this.el.setObject3D('life', root);
  },

  tick() {
    const step = Math.min(12, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    this.season(step, t, now);
    this.act(step, t, now);
    this.root.updateMatrixWorld(true);
    this.dressing(step, t, now);
    this.things(step, t, now);
    this.weather(step, t, now);
  },

  /** The page's colour, and the pool of light on it; both go dark with the sky when the teacher asks for eyes on her. */
  season(step, t) {
    const dark = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    this.page.visible = !dark;
    this.glow.visible = !dark;
    const was = PAGE[Math.max(0, step - 2)], is = PAGE[step - 1], k = ramp(t, 0, 1.0);
    tint.set(was).lerp(other.set(is), k);
    // From one season to the next the page goes through light, never through grey.
    if (was !== is) tint.lerp(other.set('#fff7e8'), 0.7 * Math.sin(Math.PI * k));
    this.page.material.color.copy(tint);
  },

  /** Where everybody stands, what each has on, and what each is doing. */
  act(step, t, now) {
    const { boy, girl, mother, boyS, boyW } = this;
    const show = SHOWS[step];
    for (const f of this.folk) rest(f, now);
    for (const f of [boy, girl, mother]) {
      this.walk(f, step, t);
      wear(f, wornNow(f.name, step, t));
    }
    boyS.away = boyW.away = true;

    if (show) {
      const f = this[show.who];
      // Everybody looks at what is showing itself; whoever it is for holds their arms out for it, and hops as it lands.
      if (show.big) for (const one of [boy, girl, mother]) if (!one.away) lookTo(one, SHOW.x, SHOW.z, 0.75 * during(t, show.big[0] - 0.2, show.big[1] + 0.1));
      const from = show.big ? show.big[1] : show.out;
      armsOut(f, ramp(t, from - 0.3, from + 0.25) * (1 - ramp(t, show.on + 0.15, show.on + 0.6)));
      f.lift += 0.07 * bump(t, show.on, 0.45);
    }
    const on = show ? t >= show.on : true;

    switch (step) {
      case 1: {
        const k = ramp(t, 0.5, 1.1);
        // With the hand away from the rail: the clothes are not to be covered.
        waving(boy, 1, k, now);
        // His forearm stays up straight, clear of his sister's face.
        bend(boy.fore[1], 0, 1.15 + 0.3 * Math.sin(now * 8), k);
        waving(girl, 1, k, now + 0.4);
        boy.lift += 0.06 * bump(t, 5.4, 0.45);
        girl.lift += 0.06 * bump(t, 5.65, 0.45);
        look(boy, 'open', 'laugh');
        break;
      }
      case 2: {
        // They kick the ball to and fro. He stays facing the child, so the front of
        // the T-shirt is always seen, and kicks sideways; only his head turns to her.
        const k = ramp(t, 3.9, 4.4);
        boy.turn += 0.12 * k;
        boy.head.rotation.y += 0.3 * k;
        girl.turn = lerp(girl.turn, -0.7, ramp(t, 3.3, 3.9));
        const T0 = 4.0, GAP = 0.65;
        if (t > T0 - 0.3) {
          const mine = ((t - T0 + GAP) % (2 * GAP)) - GAP, hers = ((t - T0 + 2 * GAP) % (2 * GAP)) - GAP;
          boy.leg[1].rotation.z = 0.75 * Math.max(0, 1 - Math.abs(mine) / 0.2);
          if (t > T0 + GAP - 0.3) girl.leg[0].rotation.x = -1.05 * Math.max(0, 1 - Math.abs(hers) / 0.2);
          SIDES.forEach((s, i) => { bend(boy.arm[i], 0, s * 0.6, 0.6); bend(girl.arm[i], 0, s * 0.6, 0.6 * ramp(t, T0, T0 + 0.5)); });
        }
        if (on) { look(boy, 'open', 'laugh'); if (t > T0) look(girl, 'open', 'laugh'); }
        break;
      }
      case 3: {
        // She spins, twice round, and the skirt flies out; then a little curtsy.
        const spin = clamp01((t - 3.5) / 2.9), flare = Math.sin(Math.PI * spin);
        girl.turn += TAU * 2 * smooth(spin);
        if (on) {
          const arms = ramp(t, 3.3, 3.8), end = ramp(t, 6.4, 6.8);
          SIDES.forEach((s, i) => { bend(girl.arm[i], 0, s * lerp(1.25, 0.75, end), arms); if (girl.plait[i]) girl.plait[i].rotation.z += s * 0.95 * flare; });
          girl.skirt.scale.set(1 + 0.1 + 0.42 * flare, 1 - 0.16 * flare, 1 + 0.1 + 0.42 * flare);
          girl.lift += 0.025 * flare - 0.035 * bump(t, 6.5, 0.8);
          girl.head.rotation.z += 0.14 * bump(t, 6.5, 0.8);
          look(girl, spin > 0.04 && spin < 0.96 ? 'happy' : 'open', 'laugh');
          clapping(boy, ramp(t, 3.7, 4.1), now);
          look(boy, 'open', t > 3.7 ? 'laugh' : 'smile');
        }
        break;
      }
      case 4: {
        // A festival: a diya in his hands, and his sister's hands together.
        if (on) {
          holding(boy, ramp(t, 3.3, 3.9));
          boy.torso.rotation.z += 0.035 * Math.sin(now * 1.7) * ramp(t, 4, 4.6);
          namaste(girl, ramp(t, 3.9, 4.4));
          look(boy, t > 5.4 ? 'happy' : 'open', t > 5.4 ? 'laugh' : 'smile');
          look(girl, t > 4.6 ? 'happy' : 'open', 'smile');
        }
        break;
      }
      case 5: {
        // Mother comes; the saree lands on her; the children run to her.
        holding(boy, 1 - ramp(t, 0, 0.4));
        namaste(girl, 1 - ramp(t, 0, 0.4));
        const sees = during(t, 0.3, 4.0) * (1 - during(t, show.big[0], show.big[1]));
        lookTo(boy, mother.x, mother.z, sees);
        lookTo(girl, mother.x, mother.z, sees);
        namaste(mother, during(t, 1.4, 2.6, 0.3));
        if (on) {
          mother.turn += 0.42 * Math.sin((t - 3.35) * 3.1) * during(t, 3.35, 4.4, 0.3);
          const hug = ramp(t, 4.6, 5.2);
          // They hug her from her two sides, so the saree is still seen between them.
          boy.turn = lerp(boy.turn, 0.95, ramp(t, 4.1, 4.9));
          girl.turn = lerp(girl.turn, -0.95, ramp(t, 4.2, 5.0));
          hugging(boy, hug);
          hugging(girl, hug);
          boy.head.rotation.y -= 0.55 * hug;
          girl.head.rotation.y += 0.55 * hug;
          boy.head.rotation.z -= 0.14 * hug;
          girl.head.rotation.z += 0.14 * hug;
          SIDES.forEach((s, i) => { bend(mother.arm[i], 0.3, s * 0.5, hug); bend(mother.fore[i], -0.1, -s * 0.15, hug); });
          mother.head.rotation.x += 0.16 * hug;
          mother.head.rotation.z += 0.1 * Math.sin(now * 1.2) * hug;
          look(mother, hug > 0.5 ? 'happy' : 'open', t > 3.4 ? 'laugh' : 'smile');
          look(boy, hug > 0.5 ? 'happy' : 'open', 'smile');
          look(girl, hug > 0.5 ? 'happy' : 'open', 'smile');
        }
        break;
      }
      case 6: {
        // He turns to show the bag on his back, then marches off to school; she rings the bell.
        if (on) {
          boy.turn += -2.5 * during(t, 3.5, 5.0, 0.5);
          const march = ramp(t, 5.3, 5.8);
          stepping(boy, now * 6.5, march);
          look(boy, 'open', march > 0.5 ? 'laugh' : 'smile');
        }
        const lifts = ramp(t, 3.6, 4.1), rings = ramp(t, 4.2, 4.6);
        bend(girl.arm[0], -1.0, -0.45, lifts);
        bend(girl.fore[0], -0.75, 0, lifts);
        girl.fore[0].rotation.z += 0.3 * Math.sin(now * 17) * rings;
        if (rings > 0.3) look(girl, 'open', 'laugh');
        break;
      }
      case 7: {
        // Hot: he fans himself in his uniform; then cool cotton, and a drink of water.
        const hot = during(t, 0.9, 4.0, 0.35);
        bend(boy.arm[1], -0.95, 0.1, hot);
        bend(boy.fore[1], -1.45 + 0.24 * Math.sin(now * 15), -0.35, hot);
        boy.head.rotation.x -= 0.1 * hot;
        if (hot > 0.4) look(boy, 'open', 'oh');
        if (on) {
          const has = ramp(t, 5.1, 5.5), sips = during(t, 5.9, 7.0, 0.3);
          bend(boy.arm[1], lerp(-0.6, -1.0, sips), lerp(0.05, 0.0, sips), has);
          bend(boy.fore[1], lerp(-0.97, -1.6, sips), lerp(-0.25, -0.45, sips), has);
          boy.head.rotation.x -= 0.16 * sips;
          look(boy, sips > 0.4 || t > 7.2 ? 'happy' : 'open', t > 7.1 ? 'laugh' : 'smile');
        }
        break;
      }
      case 8: {
        const cold = ramp(t, 1.2, 1.9);
        boy.head.rotation.x -= 0.3 * during(t, 0.3, 1.3);
        shiver(boy, cold, now);
        if (cold > 0.3) look(boy, 'open', 'oh');
        break;
      }
      case 9: {
        shiver(boy, 1 - ramp(t, 1.9, 2.4), now);
        if (!on && t < 2.1) look(boy, 'open', 'oh');
        if (on) {
          // Warm: he hugs himself, then holds his arms up to the snow.
          shiver(boy, during(t, 3.0, 4.2, 0.3), now, 0);
          const up = ramp(t, 4.3, 4.9);
          SIDES.forEach((s, i) => { bend(boy.arm[i], 0.2, s * (2.0 + 0.14 * Math.sin(now * 3 + i * 2)), up); bend(boy.fore[i], 0, s * 0.45, up); });
          boy.head.rotation.x -= 0.2 * up;
          boy.lift += 0.09 * (bump(t, 5.3, 0.5) + bump(t, 6.5, 0.5) + bump(t, 7.6, 0.5));
          look(boy, t < 4.3 ? 'happy' : 'open', 'laugh', true);
        }
        break;
      }
      case 10: {
        // A drop on his hand; then the rain, and he covers his head and laughs.
        const feels = during(t, 1.2, 2.6, 0.3), covers = ramp(t, 2.6, 3.1);
        bend(boy.arm[1], -1.15, 0.2, feels);
        bend(boy.fore[1], -0.3, 0, feels);
        boy.head.rotation.x -= 0.3 * feels;
        handsOnHead(boy, covers);
        boy.lift += 0.035 * Math.abs(Math.sin(now * 8)) * covers;
        boy.turn += 0.22 * Math.sin(now * 2.2) * covers;
        look(boy, 'open', covers > 0.3 ? 'laugh' : feels > 0.4 ? 'oh' : 'smile');
        break;
      }
      case 11: {
        handsOnHead(boy, 1 - ramp(t, 1.4, 1.9));
        boy.lift += 0.035 * Math.abs(Math.sin(now * 8)) * (1 - ramp(t, 1.2, 1.7));
        if (on) {
          // The umbrella in one hand, the other out for balance; then into the puddle with both feet.
          carrying(boy, 1, ramp(t, 2.7, 3.1), now);
          const jumps = bump(t, 5.3, 0.55) + bump(t, 6.3, 0.55) + bump(t, 7.3, 0.55);
          bend(boy.arm[0], 0, -(0.75 + 0.5 * jumps), ramp(t, 3.4, 3.9));
          boy.lift += 0.17 * jumps;
          SIDES.forEach((s, i) => { boy.leg[i].rotation.z += s * 0.22 * jumps; });
          look(boy, jumps > 0.2 ? 'happy' : 'open', 'laugh');
        } else look(boy, 'open', 'laugh');
        break;
      }
      default: {
        // The same boy three times: in summer, in winter, in the rain. All wave.
        boyS.away = boyW.away = false;
        boy.grow = lerp(1, 0.85, ramp(t, 0.1, 1.1));
        boyS.grow = 0.85 * popUp(t - 0.5);
        boyW.grow = 0.85 * popUp(t - 0.8);
        [[boyS, -0.58], [boyW, 0.4]].forEach(([f, x]) => { f.x = x; f.z = 0.2; f.turn = Math.atan2(EYE.x - x, EYE.z - 0.2); });
        carrying(boy, 1, 1, now);
        waving(boy, 0, ramp(t, 1.8, 2.3), now);
        waving(boyS, 0, ramp(t, 1.9, 2.4), now + 0.3);
        waving(boyW, 0, ramp(t, 2.0, 2.5), now + 0.6);
        const hop = 0.08 * (bump(t, 4.2, 0.5) + bump(t, 6.4, 0.5));
        for (const f of [boy, boyS, boyW]) { f.lift += hop; look(f, 'open', 'laugh', f === boyW); }
        break;
      }
    }

    for (const f of this.folk) {
      f.root.visible = !f.away && f.grow > 0.01;
      f.root.position.set(f.x ?? 0, TOP + f.lift, f.z ?? 0);
      f.root.rotation.y = f.turn ?? 0;
      f.root.scale.setScalar(K * f.size * Math.max(0.01, f.grow));
    }
  },

  /** Walk somebody from where the last step left them to where this one wants them. */
  walk(f, step, t) {
    const here = SPOT[f.name][step - 1], was = SPOT[f.name][Math.max(0, step - 2)];
    const [from, to] = MOVES[f.name + step] ?? [0.1, 1.2];
    const k = clamp01((t - from) / (to - from)), e = smooth(k);
    const dx = here[0] - was[0], dz = here[1] - was[1], far = Math.hypot(dx, dz);
    const going = far > 0.05 ? Math.sin(Math.PI * k) : 0;
    f.x = lerp(was[0], here[0], e);
    // Two who change places go round one another.
    f.z = lerp(was[1], here[1], e) + (far > 0.6 && far < 2 ? ROUND[f.name] * 0.24 * Math.sin(Math.PI * e) : 0);
    f.turn = Math.atan2(EYE.x - f.x, EYE.z - f.z);
    if (going > 0) {
      // Nobody turns their back on the child: at most side-on, and a little this way.
      f.turn = lerp(f.turn, Math.max(-1.2, Math.min(1.2, Math.atan2(dx, dz))), Math.min(1, going * 1.7) * 0.85);
      if (f.kind === 'mother') f.lift += 0.012 * Math.abs(Math.sin(t * 8)) * going;
      else stepping(f, t * 10, Math.min(1, going * 1.5));
    }
    f.grow = smooth((WINGS - f.x) / 0.6) * lerp(CLOSE[f.name + (step - 1)] ?? 1, CLOSE[f.name + step] ?? 1, e);
    f.away = f.grow < 0.02;
  },

  /** Where the rail itself is: its middle, how far out it stands, and how big it is. */
  railAt(step, t) {
    const k = step === 1 ? 1 : step === 2 ? 1 - ramp(t, 0, 0.8) : 0;
    return { x: lerp((RAIL.x0 + RAIL.x1) / 2, RAIL_NEAR.x, k), z: lerp(RAIL.z, RAIL_NEAR.z, k), k: lerp(1, RAIL_NEAR.k, k) };
  },

  /** Where a piece of clothing hangs on the rail; nothing, when the rail has not got it out. */
  onRail(one, step, t, now) {
    let k = 1;
    if (one.half === 1) {
      if (step > 7) return null;
      if (step === 7) k = 1 - ramp(t, 0, 0.5);
    } else {
      if (step < 7) return null;
      if (step === 7) k = ramp(t, 0.3, 0.8);
      if (step === 12) k = 1 - ramp(t, 0, 0.5);
    }
    if (k < 0.01) return null;
    const near = this.railAt(step, t), mid = (RAIL.x0 + RAIL.x1) / 2;
    const s = one.railScale * k * near.k, rz = 0.045 * Math.sin(now * 1.3 + one.slot * 1.7);
    // On the first step they hop along the rail one after another.
    const hop = step === 1 ? 0.08 * bump(t, 1.5 + 0.45 * one.slot, 0.5) : 0;
    return { x: near.x + (one.railX - mid) * near.k + Math.sin(rz) * one.hook * s, y: TOP + (RAIL.bar - TOP) * near.k - one.hook * s + hop, z: near.z + 0.05 + 0.014 * one.slot, s, ry: 0, rz, rail: true };
  },

  /** Each piece of clothing: on the rail, showing itself, on its way, or worn (and then it is the wearer's own that is seen). */
  dressing(step, t, now) {
    const show = SHOWS[step];
    const onto = (f) => ({ x: f.x, y: TOP + f.lift, z: f.z, s: K * f.size * f.grow, ry: f.turn, rz: 0 });
    for (const one of this.clothes) {
      const rail = this.onRail(one, step, t, now);
      const worn = ['boy', 'girl', 'mother'].some((who) => PATTERNS[who][one.key] && wornNow(who, step, t) === one.key);
      let pose = rail;
      if (worn) pose = null;
      else if (show && show.key === one.key) {
        const wearer = onto(this[show.who]);
        if (t < show.out || !rail) pose = rail;
        else if (!show.big) pose = between(rail, wearer, (t - show.out) / (show.on - show.out), 0.3);
        else {
          const s = one.showScale;
          const big = { x: SHOW.x, y: SHOW.y - one.middle * s + 0.025 * Math.sin(t * 2.3), z: SHOW.z, s, ry: SHOW.turn + 0.2 * Math.sin(t * 2.0), rz: 0 };
          if (t < show.big[0]) pose = between(rail, big, (t - show.out) / (show.big[0] - show.out), 0.16);
          else if (t < show.big[1]) pose = big;
          else pose = between(big, wearer, (t - show.big[1]) / (show.on - show.big[1]), 0.1);
        }
      } else if (show && t >= show.on && t < show.on + 0.8 && OUTFIT[show.who][Math.max(0, step - 2)] === one.key && PATTERNS[show.who][one.key]) {
        // What was taken off goes back to the rail.
        const home = rail ?? { x: (RAIL.x0 + RAIL.x1) / 2, y: RAIL.bar - 0.3, z: RAIL.z, s: 0.01, ry: 0, rz: 0 };
        pose = between(onto(this[show.who]), home, (t - show.on) / 0.8, 0.3);
      }
      one.group.visible = Boolean(pose);
      if (!pose) continue;
      one.group.position.set(pose.x, pose.y, pose.z);
      one.group.rotation.set(0, pose.ry, pose.rz);
      one.group.scale.setScalar(Math.max(0.001, pose.s));
      one.hanger.visible = Boolean(pose.rail);
    }
    const railOut = step === 12 ? 1 - ramp(t, 0, 0.6) : 1;
    this.rail.visible = railOut > 0.01;
    const near = this.railAt(step, t);
    this.rail.position.set(near.x, TOP, near.z);
    this.rail.scale.setScalar(Math.max(0.001, railOut * near.k));
  },

  /** The small things the lines bring: the ball, the lamps and the marigolds, the bell, the glass, the umbrella. */
  things(step, t, now) {
    const { boy, girl } = this;
    const size = (thing, k) => { thing.visible = k > 0.01; if (thing.visible) thing.scale.setScalar(k); };

    // The ball, kicked from one to the other.
    const kicks = step === 2 ? popUp(t - 3.35) : 0;
    size(this.ball, kicks);
    if (kicks > 0.01) {
      const T0 = 4.0, GAP = 0.65, his = boy.x + 0.34, hers = girl.x - 0.3;
      const u = (t - T0) / GAP, n = Math.floor(u), part = u - n;
      const x = u < 0 ? his : n % 2 ? lerp(hers, his, part) : lerp(his, hers, part);
      this.ball.position.set(x, TOP + 0.13 * kicks + (u < 0 ? 0 : 0.22 * Math.sin(Math.PI * part)), lerp(boy.z + 0.08, girl.z + 0.26, (x - his) / (hers - his)));
      this.ball.rotation.set(0.4, 0, -x / 0.13);
    }

    // The festival: a diya in his hands, two more at his feet, and marigolds overhead.
    const festive = step === 4 ? 1 : step === 5 ? 1 - ramp(t, 0, 0.4) : 0;
    const flicker = (lamp, i) => lamp.userData.flame.scale.set(1 + 0.08 * Math.sin(now * 13 + i), 1 + 0.16 * Math.sin(now * 9 + i * 2), 1);
    size(this.diya, 0.85 * festive * (step === 4 ? popUp(t - 3.5) : 1));
    flicker(this.diya, 0);
    this.lamps.forEach((lamp, i) => { size(lamp, 1.3 * festive * (step === 4 ? popUp(t - 4.4 - 0.3 * i) : 1)); flicker(lamp, i + 1); });
    const posted = festive * (step === 4 ? ramp(t, 2.9, 3.4) : 1);
    for (const post of this.posts) { post.visible = posted > 0.01; post.scale.set(1, Math.max(0.01, posted), 1); }
    this.marigolds.forEach((flower, i) => size(flower, festive * (step === 4 ? popUp(t - 3.4 - 0.07 * i, 0.3) : 1)));

    // The bell: it swings as she rings it.
    const rung = step === 6 ? popUp(t - 3.9) : step === 7 ? 1 - ramp(t, 0, 0.3) : 0;
    size(this.bell, 1.5 * rung);
    this.bell.rotation.x = step === 6 ? 0.55 * Math.sin(now * 17 + 1) * ramp(t, 4.2, 4.6) : 0;

    size(this.glass, step === 7 ? popUp(t - 5.2) : step === 8 ? 1 - ramp(t, 0, 0.3) : 0);
    const hot = step === 7 ? during(t, 0.9, 4.4, 0.3) : 0;
    size(this.sweat, hot);
    this.sweat.position.y = -0.03 * ((now * 0.9) % 1);
    const cold = step === 8 ? ramp(t, 1.9, 2.3) : step === 9 ? 1 - ramp(t, 1.6, 2.0) : 0;
    this.breath.forEach((puff, i) => {
      const life = (now * 0.7 + i * 0.5) % 1;
      size(puff, cold * Math.sin(Math.PI * life) * (0.35 + 0.5 * life));
      puff.position.set(0.15 + 0.14 * life, -0.1 + 0.07 * life, 0.17 + 0.06 * life);
    });
    // Snow lands on his cap, a fleck at a time.
    this.flecks.visible = step === 9 && t > 4.6;
    if (this.flecks.visible) this.flecks.scale.setScalar(Math.min(1, 0.4 + (t - 4.6) * 0.25));

    // The umbrella: shut on the rail through the seasons, then to his hand, where it opens with a pop.
    const { brolly, held } = this;
    const given = step === 11 ? ramp(t, 2.7, 3.2) : step === 12 ? 1 : 0;
    const railK = step < 7 ? 0 : step === 7 ? ramp(t, 0.3, 0.8) : 1;
    setUmbrella(held, given < 1 ? 0 : step === 12 ? 1 : popUp(t - 3.3, 0.4));
    // However his arm is held, the stick stands up beside his face; as it opens it leans in over his head.
    leaning.setFromAxisAngle(OUT, LEAN * smooth((held.open - 0.3) / 0.7));
    held.group.parent.getWorldQuaternion(turned).invert();
    this.root.getWorldQuaternion(upright);
    held.group.quaternion.copy(turned.multiply(upright)).multiply(leaning);
    held.group.updateMatrixWorld(true);
    held.group.visible = given >= 1;
    brolly.group.visible = given < 1 && railK > 0.01;
    if (brolly.group.visible) {
      // It hangs by its crook, point down, and turns the right way up on its way to him.
      const hung = { x: RAIL.x1 - 0.16, y: RAIL.bar - 0.11 * K, z: RAIL.z + 0.06 };
      held.group.getWorldPosition(point);
      this.root.worldToLocal(point);
      const k = smooth(given);
      brolly.group.position.set(lerp(hung.x, point.x, k), lerp(hung.y, point.y, k) + 0.3 * Math.sin(Math.PI * k), lerp(hung.z, point.z, k));
      brolly.group.rotation.z = (Math.PI + 0.05 * Math.sin(now * 1.2)) * (1 - k);
      brolly.group.scale.setScalar(K * railK);
    }
  },

  /** The sun, the snow, the cloud and the rain, the puddle; and the three bits of sky of the last step. */
  weather(step, t, now) {
    const size = (thing, k) => { thing.visible = k > 0.01; if (thing.visible) thing.scale.setScalar(k); };

    const sunny = step === 7 ? popUp(t - 0.3, 0.6) : step === 8 ? 1 - ramp(t, 0, 0.7) : 0;
    size(this.sun, sunny);
    this.sun.position.set(1.62, 2.36 + 0.02 * Math.sin(now * 1.3), -0.65);
    this.sun.userData.rays.rotation.z = now * 0.3;
    this.sun.userData.rays.scale.setScalar(1 + 0.06 * Math.sin(now * 3));

    const snowing = step === 8 ? ramp(t, 0.4, 2.2) : step === 9 ? 1 : step === 10 ? 1 - ramp(t, 0, 0.9) : 0;
    const settled = step === 8 ? ramp(t, 1.0, 5.5) : step === 9 ? 1 : step === 10 ? 1 - ramp(t, 0, 1.6) : 0;
    this.snowOn.visible = settled > 0.01;
    this.snowOn.material.opacity = 0.94 * settled;
    const raining = step === 10 ? ramp(t, 0.9, 2.6) : step === 11 ? 1 : step === 12 ? 1 - ramp(t, 0, 0.7) : 0;
    const clouded = step === 10 ? ramp(t, 0.2, 1.6) : step === 11 ? 1 : step === 12 ? 1 - ramp(t, 0, 0.9) : 0;
    size(this.cloud, clouded > 0.01 ? 1 : 0);
    // It makes room as the umbrella opens under it.
    const aside = step === 11 ? ramp(t, 2.4, 3.3) : step === 12 ? 1 : 0;
    this.cloud.position.set(lerp(3.9, 1.2 + 0.62 * aside, clouded) + 0.04 * Math.sin(now * 0.7), 2.5 + 0.07 * aside + 0.02 * Math.sin(now * 1.1), -0.75);
    const pooled = step === 10 ? ramp(t, 2.0, 6.0) : step === 11 ? 1 : step === 12 ? 1 - ramp(t, 0, 0.9) : 0;
    size(this.puddle, pooled);

    // Everything that falls on the child's left is behind the rail and the name; on their right it falls all round the boy.
    const HIGH = 3.3, FALL = HIGH - TOP - 0.03;
    const where = (i) => {
      const x = -2.5 + 5.0 * whim(i * 3 + 1);
      return [x, x < 0.05 ? -1.75 + 0.6 * whim(i * 3 + 2) : -1.1 + 1.95 * whim(i * 3 + 2)];
    };
    this.snow.visible = snowing > 0.01;
    if (this.snow.visible) {
      for (let i = 0; i < SNOW; i += 1) {
        const [x, z] = where(i), fast = 0.3 + 0.28 * whim(i + 40);
        const y = HIGH - ((whim(i + 50) * FALL + fast * now) % FALL);
        dummy.position.set(x + 0.1 * Math.sin(now * 0.9 + i), y, z);
        dummy.rotation.set(0, 0.5 * Math.sin(now * 0.6 + i), now * (0.3 + 0.5 * whim(i + 60)));
        dummy.scale.setScalar(whim(i + 90) < snowing ? 0.075 + 0.07 * whim(i + 7) : 0.0001);
        dummy.updateMatrix();
        this.snow.setMatrixAt(i, dummy.matrix);
      }
      this.snow.instanceMatrix.needsUpdate = true;
    }

    this.rain.visible = raining > 0.01;
    if (this.rain.visible) {
      // Under the open umbrella it is dry.
      const { held } = this, open = held.group.visible ? clamp01(held.open) : 0;
      held.canopy.getWorldPosition(point);
      this.root.worldToLocal(point);
      const reach = held.R * K * this.boy.grow * open, roof = point.y + held.HIGH * K;
      dummy.rotation.set(0, 0, 0);
      for (let i = 0; i < RAIN; i += 1) {
        const [x, z] = where(i + 200), fast = 2.2 + 0.7 * whim(i + 240);
        const y = HIGH - ((whim(i + 250) * FALL + fast * now) % FALL);
        // Nor does any fall between him and the child: on a face a drop is a tear.
        const dry = open > 0.5 && ((y < roof && (x - point.x) ** 2 + (z - point.z) ** 2 < reach * reach) || (z > this.boy.z && Math.abs(x - this.boy.x) < 0.42));
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(!dry && whim(i + 290) < raining ? 0.085 + 0.03 * whim(i + 7) : 0.0001);
        dummy.updateMatrix();
        this.rain.setMatrixAt(i, dummy.matrix);
      }
      // It runs off the umbrella's edge, a drop at a time.
      for (let i = 0; i < DRIPS; i += 1) {
        const a = 0.35 + (i / (DRIPS - 1)) * (Math.PI - 0.7), life = (now * 1.2 + i * 0.37) % 1;
        dummy.position.set(point.x + Math.cos(a) * reach, point.y - 0.02 - 0.85 * life * life, point.z + Math.sin(a) * reach);
        dummy.scale.setScalar(open > 0.9 && Math.abs(dummy.position.x - this.boy.x) > 0.36 ? 0.07 * Math.min(1, life * 6) : 0.0001);
        dummy.updateMatrix();
        this.rain.setMatrixAt(RAIN + i, dummy.matrix);
      }
      // And the puddle splashes when he lands in it.
      const landed = step === 11 ? [5.85, 6.85, 7.85].map((at) => t - at).filter((age) => age > 0 && age < 0.5)[0] : undefined;
      for (let i = 0; i < SPLASH; i += 1) {
        const a = (i / SPLASH) * TAU + 0.4, age = landed ?? -1, far = 0.2 + 1.0 * age;
        dummy.position.set(PUDDLE_AT.x + Math.cos(a) * far * 1.3, TOP + 0.02 + 2.4 * age * (0.5 - age) * 1.6, PUDDLE_AT.z + Math.sin(a) * far * 0.5);
        dummy.scale.setScalar(age >= 0 ? 0.075 * (1 - age) : 0.0001);
        dummy.updateMatrix();
        this.rain.setMatrixAt(RAIN + DRIPS + i, dummy.matrix);
      }
      this.rain.instanceMatrix.needsUpdate = true;
    }

    // The last step: behind each boy his own bit of sky comes up, and its weather goes on in it.
    const three = [this.boyS, this.boyW, this.boy];
    this.skies.forEach((card, i) => {
      const up = step === 12 ? ramp(t, 0.5 + 0.25 * i, 1.2 + 0.25 * i) : 0;
      card.visible = up > 0.01;
      if (!card.visible) return;
      const f = three[i], x = i === 2 ? 1.52 : f.x;
      card.position.set(x, TOP + 0.005, -0.42);
      card.scale.set(1, Math.max(0.01, up), 1);
      if (card.userData.sun) { card.userData.sun.userData.rays.rotation.z = now * 0.4; card.userData.sun.position.y = 1.13 + 0.015 * Math.sin(now * 1.5); }
      if (card.userData.flake) card.userData.flake.rotation.z = now * 0.35;
      for (const thing of card.userData.things) {
        const down = (thing.userData.y + thing.userData.fast * now) % 1;
        // The card's top is round: what falls keeps inside it.
        if (i === 2) {
          // The rain falls from the cloud, down both sides of him.
          thing.position.set(thing.userData.x * 1.4, 1.3 - 1.24 * down, 0.02);
          continue;
        }
        const y = 1.3 - 1.24 * down, half = (y > 0.89 ? Math.sqrt(Math.max(0, 0.47 * 0.47 - (y - 0.89) ** 2)) : 0.47) - 0.08;
        thing.visible = half > 0.05;
        thing.position.set(Math.max(-half, Math.min(half, thing.userData.x)), y, 0.02);
        if (i === 1) thing.rotation.z = now * 0.5 + thing.userData.y * 6;
      }
    });
  },

  remove() {
    this.left = true;
    this.el.removeObject3D('life');
  },
});
