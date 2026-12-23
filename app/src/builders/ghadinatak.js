/**
 * "Time: o'clock" as a play for one big kind clock and one child
 * (tools/build/clocktime.js).
 *
 *   ghadinatak   the page behind everything, whose colour is the time of day;
 *                a low stand; a big round clock on a wide block; and, beside
 *                it, what we do at that hour
 *
 * The clock is the thing taught, so it is the biggest thing there is: a white
 * face, twelve numbers, a SHORT thick red hand and a LONG thin blue one. The
 * two keep their colours all through, and the hour and the "o'clock" written
 * on the block under the clock are in the same two colours. Nothing points at
 * anything: the hand, or the number, that is spoken of lights up by itself
 * and the rest goes pale.
 *
 *   1    the clock pops up, and its hands run round from ten to twelve
 *   2    its twelve numbers come one by one
 *   3    the short hand lights, wags, and steps from hour to hour
 *   4    the long hand lights, wags, and goes once all the way round
 *   5    the long hand goes to 12, then the short hand to 3
 *   6    seven: he wakes, stretches, and brushes his teeth
 *   7    eight: his bag is on; he waves and walks in at the school door
 *   8    one: he eats his lunch from a thali
 *   9    four: he plays with a ball
 *   10   nine: night; he yawns, gets into bed and sleeps
 *   11   both hands on twelve; he and the clock cheer
 *
 * At every o'clock the long hand is straight up and the short hand straight at
 * the hour: the two angles are worked out from the hour, never drawn by eye.
 *
 * Everything is a plain sum of which step the class is on and how many seconds
 * into it (lesson-seconds.js), so it is the same on every headset and holds
 * still when the teacher pauses. All of it is drawn from simple shapes.
 */

import { box, drum } from './habithome.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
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
const STAND_SIDE = '#e39a74', STAND_LIP = '#f6cfa8', STAND_TOP = '#f8e2c4';
const WHITE = '#ffffff', GOLD = '#f4c430', STAR = '#ffd23f';
const BLUE = '#2f86eb', RED = '#e5383b', NAVY = '#2b3a8f', BLACK = '#22223b', BAG = '#f77f00', BAG_DEEP = '#d96a00';
/** The clock: its rim, its face, its numbers, and its two hands. */
const RIM = '#14a098', RIM_DEEP = '#0d7f79', DIAL = '#fffdf7', INK = '#26325f', PALE = '#d8d5cf';
const SHORT = '#e0202c', LONG = '#1f63e0', BOTH = '#7a2bc4';
const BLOCK = '#ffe2ab', BLOCK_EDGE = '#e9a45a';

/** The page behind everything, a step at a time: cream; then the colour of the hour. */
const PAGE = ['#fdeed6', '#fdeed6', '#fdeed6', '#fdeed6', '#fdeed6', '#ffe79c', '#fff0bd', '#c9e9ff', '#ffcf98', '#1c2859', '#cdeeff'];

/* ------------------------------------------------------------- measures -- */

/** How high the top of the stand is, and how far across and how deep the stand is. */
const TOP = 0.2, STAND = { rx: 3.0, rz: 0.92 };
/** The clock: how big its face is, alone and with the child beside it; where it stands then; how much wider its rim is. */
const FACE = { alone: 0.98, beside: 0.83, x: -1.53, rim: 1.095 };
/** The block under it: how wide, how high and how deep. */
const BASE = { w: 2.5, h: 0.66, d: 0.36 };
/** How many metres a person one unit tall is. */
const K = 1.5;
/** The eyes of the child watching, in the stand's own metres. */
const EYE = { x: 0, y: 1.25, z: 2.5 };
/** How far out from the body the arms hang when nothing else is asked of them. */
const REST = 0.14;
const DEEP = 0.82;
/** The bed: its middle, half its length, and how high its mattress is. */
const BED = { x: 1.5, z: -0.12, half: 0.92, high: 0.36 };
/** Where he is in it: his hips, above the stand. */
const HIPS = { x: BED.x + 0.14, y: BED.high + 0.17, z: BED.z };
/** The school, the low table, and the window. */
const SCHOOL = { x: 2.1, z: -0.55 }, TABLE = { x: 1.12, z: 0.2, high: 0.3 }, WINDOW = { x: 2.2, y: 2.52, z: -0.75 };
/** How long each step is, for finishing off the one before. */
const LAST = 7.4;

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

/** A soft round light, white, nothing at its edge. */
let softMap = null;
function soft(w, h, color, opacity = 1) {
  if (!softMap) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const c = canvas.getContext('2d'), fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(0.5, 'rgba(255,255,255,0.5)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
    softMap = new THREE.CanvasTexture(canvas);
    softMap.colorSpace = THREE.SRGBColorSpace;
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: softMap, color, transparent: true, depthWrite: false, toneMapped: false, fog: false, opacity }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** One flat shape in a colour of its own that can be changed. */
function flat(geometry, color) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A flat board with round corners, its middle at nothing. */
function rounded(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -HALF, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, HALF);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, HALF, Math.PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
const slab = (w, h, d, r, x, y, z, color, turn = {}) =>
  ({ geometry: new THREE.ExtrudeGeometry(rounded(w, h, r), { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2), matrix: place(x, y, z, turn), color });

const show = (thing, k) => { thing.visible = k > 0.01; if (thing.visible) thing.scale.setScalar(k); };

/* ---------------------------------------------------------------- clock -- */

/** A number in flat shapes, `high` tall, its middle at nothing. */
function numeral({ unitsPerEm, glyphs }, text, high) {
  const shapes = [], s = high / (0.714 * unitsPerEm);
  let pen = 0;
  for (const char of text) {
    const path = new THREE.ShapePath(), X = (v) => (v + pen) * s, Y = (v) => -v * s;
    for (const c of glyphs[char].commands) {
      if (c[0] === 'M') path.moveTo(X(c[1]), Y(c[2]));
      else if (c[0] === 'L') path.lineTo(X(c[1]), Y(c[2]));
      else if (c[0] === 'Q') path.quadraticCurveTo(X(c[1]), Y(c[2]), X(c[3]), Y(c[4]));
      else if (c[0] === 'C') path.bezierCurveTo(X(c[1]), Y(c[2]), X(c[3]), Y(c[4]), X(c[5]), Y(c[6]));
      else if (c[0] === 'Z') path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false));
    pen += glyphs[char].advance;
  }
  const geometry = new THREE.ShapeGeometry(shapes, 10);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  return geometry.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, 0);
}

/** A hand: a bar with round ends from a little behind the middle to `long`, pointing straight up. */
function bar(long, wide, tail) {
  const s = new THREE.Shape(), r = wide / 2;
  s.moveTo(r, -tail); s.lineTo(r, long - r); s.absarc(0, long - r, r, 0, Math.PI); s.lineTo(-r, -tail); s.absarc(0, -tail, r, Math.PI, TAU);
  return new THREE.ShapeGeometry(s, 10);
}

/** The clock, its face one metre from middle to edge. Its numbers come when their outlines have been fetched. */
function makeClock() {
  const c = { root: new THREE.Group(), disc: new THREE.Group(), base: new THREE.Group(), numbers: [], glows: [] };
  c.base.add(made([
    slab(BASE.w, BASE.h, BASE.d, 0.14, 0, BASE.h / 2, 0, BLOCK),
    slab(BASE.w + 0.1, 0.09, BASE.d + 0.08, 0.045, 0, 0.045, 0, BLOCK_EDGE), slab(BASE.w + 0.1, 0.07, BASE.d + 0.08, 0.035, 0, BASE.h - 0.02, 0, BLOCK_EDGE),
  ]));
  c.disc.add(made([
    { geometry: new THREE.CylinderGeometry(FACE.rim, FACE.rim, 0.2, 64), matrix: place(0, 0, -0.08, { rx: HALF }), color: RIM_DEEP },
    { geometry: new THREE.TorusGeometry(1.045, 0.055, 12, 72), matrix: place(0, 0, 0.03), color: RIM },
  ]));
  const dial = flat(new THREE.CircleGeometry(1.0, 72), DIAL);
  dial.position.z = 0.025;
  c.disc.add(dial);

  // A small kind face, low on the dial, which moves out of the way of the short hand.
  const smile = (big) => laid(big
    ? [{ geometry: new THREE.CircleGeometry(0.1, 20, Math.PI, Math.PI), matrix: place(0, -0.075, 0), color: '#8f2f3a' }, { geometry: new THREE.CircleGeometry(0.05, 14, Math.PI, Math.PI), matrix: place(0, -0.12, 0.001, { sy: 0.8 }), color: '#ff8a97' }]
    : [arc(0.1, 0.014, 2.2, 0, -0.035, 0, '#8f4a3a')]);
  c.kind = new THREE.Group();
  c.eyes = laid(SIDES.flatMap((s) => [
    { geometry: new THREE.CircleGeometry(0.042, 18), matrix: place(s * 0.13, 0.02, 0, { sy: 1.25 }), color: '#4a3030' },
    { geometry: new THREE.CircleGeometry(0.015, 10), matrix: place(s * 0.13 + 0.013, 0.04, 0.001), color: WHITE },
  ]));
  c.smile = smile(false); c.laugh = smile(true);
  c.kind.add(c.eyes, c.smile, c.laugh, laid(SIDES.map((s) => ({ geometry: new THREE.CircleGeometry(0.036, 14), matrix: place(s * 0.21, -0.07, -0.001), color: '#ffc2b5' }))));
  c.disc.add(c.kind);

  // The short hand, thick and red; over it the long hand, thin and blue, with a white edge so the two are told apart when one lies on the other.
  c.short = new THREE.Group(); c.long = new THREE.Group();
  c.shortGlow = soft(0.4, 0.8, '#ffb3a8', 0); c.shortGlow.position.y = 0.26;
  c.longGlow = soft(0.34, 0.98, '#9cc4ff', 0); c.longGlow.position.y = 0.32;
  c.shortBar = flat(bar(0.485, 0.125, 0.0), SHORT);
  c.longEdge = flat(bar(0.645, 0.066, 0.1), DIAL); c.longEdge.position.z = -0.002;
  c.longBar = flat(bar(0.635, 0.048, 0.1), LONG);
  // Both soft lights lie behind both hands, so neither hand is ever misted over.
  c.shortGlow.position.z = -0.006; c.longGlow.position.z = -0.0195;
  c.short.add(c.shortGlow, c.shortBar); c.long.add(c.longGlow, c.longEdge, c.longBar);
  c.short.position.z = 0.045; c.long.position.z = 0.058;
  c.pin = laid([{ geometry: new THREE.CircleGeometry(0.075, 24), matrix: place(0, 0, 0), color: INK }, { geometry: new THREE.CircleGeometry(0.035, 18), matrix: place(0, 0, 0.001), color: STAR }]);
  c.pin.position.z = 0.066;
  c.disc.add(c.short, c.long, c.pin);
  c.disc.position.z = 0.02;
  c.root.add(c.base, c.disc);

  loadOutlines().then((outlines) => {
    for (let n = 1; n <= 12; n += 1) {
      const a = (n * TAU) / 12, x = Math.sin(a) * 0.805, y = Math.cos(a) * 0.805;
      const glow = soft(0.52, 0.52, '#ffd84a', 0), mesh = flat(numeral(outlines, String(n), 0.21), INK);
      glow.position.set(x, y, 0.03); mesh.position.set(x, y, 0.036);
      c.disc.add(glow, mesh);
      c.glows.push(glow); c.numbers.push(mesh);
    }
  });
  return c;
}

/* --------------------------------------------------------------- people -- */

/** A child, one unit tall. */
const CHILD = { hipY: 0.3, hipX: 0.062, legR: 0.047, body: [0.128, 0.098, 0.27, 0.6], shoulderY: 0.552, shoulderX: 0.13, upper: 0.125, fore: 0.115, armR: 0.036, hand: 0.045, neckY: 0.6, headUp: 0.185, R: 0.2 };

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
  // Eyes shut: two curves hanging down, as in sleep.
  f.shut = made(SIDES.map((s) => arc(R * 0.15, R * 0.036, 2.3, s * ex, ey + R * 0.04, ez + R * 0.02, EYE_INK)), quiet);
  f.brows = made(SIDES.map((s) => arc(R * 0.2, R * 0.026, 1.0, s * ex, ey + R * 0.15, skin(ex, ey + R * 0.36) + R * 0.02, HAIR, true)), quiet);
  f.smile = made([arc(R * 0.25, R * 0.04, 2.3, 0, -R * 0.25, skin(R * 0.18, -R * 0.4) + R * 0.03, lip)], quiet);
  f.laugh = made([
    { geometry: new THREE.CircleGeometry(R * 0.27, 20, Math.PI, Math.PI), matrix: place(0, -R * 0.3, skin(R * 0.27, -R * 0.3) + R * 0.05, { rx: 0.3 }), color: '#6d1a17' },
    { geometry: new THREE.CircleGeometry(R * 0.15, 14, Math.PI, Math.PI), matrix: place(0, -R * 0.42, skin(R * 0.15, -R * 0.44) + R * 0.075, { rx: 0.3, sy: 0.7 }), color: '#ff7b8a' },
  ], quiet);
  f.oh = made([{ geometry: new THREE.CircleGeometry(R * 0.115, 16), matrix: place(0, -R * 0.42, skin(0, -R * 0.42) + R * 0.05, { rx: 0.25, sy: 1.15 }), color: '#6d1a17' }], quiet);
  f.yawn = made([
    { geometry: new THREE.CircleGeometry(R * 0.19, 20), matrix: place(0, -R * 0.42, skin(0, -R * 0.42) + R * 0.065, { rx: 0.28, sy: 1.2 }), color: '#6d1a17' },
    { geometry: new THREE.CircleGeometry(R * 0.11, 14), matrix: place(0, -R * 0.52, skin(0, -R * 0.52) + R * 0.085, { rx: 0.3, sy: 0.7 }), color: '#ff7b8a' },
  ], quiet);
  const cheek = (r, color) => made(SIDES.map((s) => ball(r, s * R * 0.6, -R * 0.3, skin(R * 0.6, -R * 0.3) - R * 0.04, color, { sz: 0.35 }, 10, 8, [1, 1])), quiet);
  f.cheeks = cheek(R * 0.15, CHEEK);
  f.rosy = cheek(R * 0.2, ROSY);
  return f;
}

/** Show one face: which eyes, which mouth, and whether the cheeks glow. */
function look(f, eyes, mouth, rosy = false) {
  const { face } = f;
  for (const key of ['open', 'happy', 'shut']) face[key].visible = eyes === key;
  for (const key of ['smile', 'laugh', 'oh', 'yawn']) face[key].visible = mouth === key;
  face.cheeks.visible = !rosy;
  face.rosy.visible = rosy;
}

/** A cap of hair, or a hat or a hood: a ball cut off `reach` round from its top, and tipped back. */
const dome = (r, reach, tip, color, across = 22, down = 12) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down, 0, TAU, 0, reach), matrix: place(0, 0, 0, { rx: -tip }), color, shade: [0.86, 1.08] });

/** The boy: a body that stands, turns, bends its arms and swings its legs, with a face; and clothes to be put on it (`dress`). */
function makeBoy() {
  const P = CHILD, R = P.R;
  const f = { P, root: new THREE.Group(), body: new THREE.Group(), torso: new THREE.Group(), head: new THREE.Group(), box: new THREE.Group(), arm: [], fore: [], leg: [], sets: {}, hats: {} };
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
  hair.push(ball(R * 0.16, R * 0.1, R * 1.05, -R * 0.1, HAIR, { sy: 0.8 }, 8, 6));
  f.box.add(made(hair));
  // The hair that falls on the forehead: put away under a hat.
  const fringe = [-0.6, 0, 0.6].map((a) => ball(R * 0.3, R * Math.sin(0.98) * Math.sin(a), R * 0.56, R * Math.sin(0.98) * Math.cos(a) * 0.93, HAIR, { sy: 0.52, sz: 0.5 }, 10, 8));
  f.fringe = made(fringe);
  f.box.add(f.fringe);
  f.face = makeFace(R, LIP);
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

/* ------------------------------------------------------------- clothes -- */

const sleeveShort = (color, to = 0.085) => [ball(0.052, 0, 0, 0, color, {}, 10, 8), cuff(0.05, 0.057, 0, to, color)];
const sleeveLong = (color, r = 0.05) => [ball(r + 0.002, 0, 0, 0, color, {}, 10, 8), cuff(r, r - 0.004, 0, 0.125, color)];
const sleeveFore = (color, trim, to = 0.1, r = 0.046) => [ball(r, 0, 0, 0, color, {}, 10, 8), cuff(r, r - 0.002, 0, to - 0.014, color), cuff(r + 0.002, r + 0.002, to - 0.018, to, trim)];
const shoe = (color, hip = 0.3, big = 1) => ball(0.058 * big, 0, -(hip - 0.032 * big), 0.028, color, { sy: 0.56, sz: 1.5 }, 12, 8);
const collar = (color, r = 0.056, y = 0.6, thick = 0.014) => hoop(r, thick, 0, y, 0, color, { sy: DEEP });
/** How far forward the front of a shirt is at a height: `foot` and `top` are how wide it is at `y0` and at the shoulders. */
const front = (foot, top, y0, y, y1 = 0.6) => lerp(foot, top, (y - y0) / (y1 - y0)) * DEEP + 0.004;
/** How far a strip down that front leans back. */
const lean = (foot, top, y0, y1 = 0.6) => ((top - foot) / (y1 - y0)) * DEEP;

const NIGHT = '#8fc1f2', NIGHT_TRIM = '#ffffff';
const CLOTHES = {
  /** Pyjamas: soft blue, long sleeves and legs, white trim and yellow stars. */
  pyjamas: () => ({
    torso: [
      tube(0.143, 0.11, 0.255, 0.6, NIGHT), tube(0.145, 0.1435, 0.255, 0.276, NIGHT_TRIM), collar(NIGHT_TRIM, 0.058),
      ...[0.53, 0.455, 0.38].map((y) => ball(0.0105, 0, y, front(0.143, 0.11, 0.255, y) + 0.005, WHITE, {}, 8, 6)),
      ...[[-0.066, 0.49], [0.068, 0.43], [-0.072, 0.35], [0.06, 0.53]].map(([x, y]) => star(0.021, x, y, front(0.143, 0.11, 0.255, y) - 0.008, STAR, { rx: lean(0.143, 0.11, 0.255), ry: x * 6 })),
    ],
    upper: () => sleeveLong(NIGHT, 0.05),
    fore: () => sleeveFore(NIGHT, NIGHT_TRIM),
    leg: () => [cuff(0.062, 0.057, 0, 0.25, NIGHT), cuff(0.0585, 0.0585, 0.232, 0.252, NIGHT_TRIM)],
  }),
  tshirt: () => ({
    torso: [tube(0.139, 0.108, 0.31, 0.6, BLUE), collar(WHITE), star(0.058, 0, 0.47, front(0.139, 0.108, 0.31, 0.47) + 0.002, STAR, { rx: lean(0.139, 0.108, 0.31) })],
    under: [tube(0.139, 0.137, 0.262, 0.335, RED)],
    upper: () => [...sleeveShort(BLUE), cuff(0.058, 0.058, 0.072, 0.088, WHITE)],
    leg: () => [cuff(0.061, 0.064, 0, 0.09, RED)],
    foot: () => [shoe(WHITE), cuff(0.05, 0.049, 0.215, 0.262, WHITE)],
  }),
  uniform: () => ({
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
};

/* --------------------------------------------------------------- things -- */

function bedGroup() {
  const { half: H, high } = BED, W = 0.36, WOOD = '#d79a63', WOOD_DEEP = '#bd7f4a';
  const g = new THREE.Group();
  g.add(made([
    slab(0.09, 0.74, W * 2 + 0.06, 0.04, -H, 0.4, 0, WOOD), slab(0.09, 0.5, W * 2 + 0.06, 0.04, H, 0.27, 0, WOOD),
    box(H * 2, 0.12, W * 2, 0, 0.2, 0, WOOD_DEEP),
    slab(H * 2 - 0.08, 0.15, W * 2 - 0.02, 0.05, 0, high - 0.07, 0, '#ffffff'),
    // The pillow.
    ball(0.3, -H + 0.38, high + 0.045, -0.04, '#fff8e8', { sx: 1.05, sy: 0.42, sz: 0.95 }, 20, 12),
  ]));
  // The blanket over his legs, with a turned-down edge and a few big spots.
  const R = 0.31, L = 1.0, x = 0.36;
  const blanket = made([
    { geometry: new THREE.CylinderGeometry(R, R, L, 24, 1, false, 0, Math.PI), matrix: place(x, high - 0.02, 0, { rz: HALF }).multiply(place(0, 0, 0, { ry: 0, sx: 1.22, sz: 1.16 })), color: '#ff7f6b' },
    { geometry: new THREE.SphereGeometry(R, 24, 8, 0, TAU, 0, HALF), matrix: place(x + L / 2, high - 0.02, 0, { sx: 0.3, sy: 1.22, sz: 1.16 }), color: '#ff7f6b' },
    box(L + 0.02, 0.17, 0.02, x, high - 0.085, R * 1.16, '#ff7f6b'),
    { geometry: new THREE.CylinderGeometry(R * 1.03, R * 1.03, 0.16, 24, 1, false, 0, Math.PI), matrix: place(x - L / 2 + 0.04, high - 0.02, 0, { rz: HALF }).multiply(place(0, 0, 0, { sx: 1.24, sz: 1.17 })), color: '#fff2d8' },
    box(0.16, 0.17, 0.024, x - L / 2 + 0.04, high - 0.085, R * 1.175, '#fff2d8'),
  ]);
  g.add(blanket);
  g.position.set(BED.x, TOP, BED.z);
  return g;
}

/** A window with the sky in it: the morning's sun, or the night's moon. */
function windowGroup() {
  const g = new THREE.Group(), w = 1.16, h = 1.06;
  const pane = flat(new THREE.PlaneGeometry(w, h), '#bfe6ff');
  const frame = laid([
    box(w + 0.16, 0.09, 0.08, 0, h / 2, 0.02, '#ffffff'), box(w + 0.3, 0.1, 0.16, 0, -h / 2 - 0.01, 0.04, '#f0b877'),
    ...SIDES.map((s) => box(0.09, h, 0.08, (s * w) / 2, 0, 0.02, '#ffffff')),
  ]);
  const R = 0.27;
  const sun = new THREE.Group();
  sun.userData.rays = laid(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU, long = i % 2 ? 0.36 : 0.5; return { geometry: new THREE.CircleGeometry(R * 0.24, 3), matrix: place(Math.cos(a) * R * (1.05 + long / 2), Math.sin(a) * R * (1.05 + long / 2), 0, { rz: a }), color: '#ff9d1e' }; }));
  sun.add(sun.userData.rays, laid([
    { geometry: new THREE.CircleGeometry(R, 40), matrix: place(0, 0, 0.004), color: '#ffc21f' },
    ...SIDES.map((s) => ({ geometry: new THREE.CircleGeometry(R * 0.11, 14), matrix: place(s * R * 0.34, R * 0.12, 0.006, { sy: 1.25 }), color: '#7a3b00' })),
    ...SIDES.map((s) => ({ geometry: new THREE.CircleGeometry(R * 0.14, 14), matrix: place(s * R * 0.6, -R * 0.18, 0.005), color: '#ff9150' })),
    arc(R * 0.34, R * 0.05, 2.2, 0, 0, 0.006, '#7a3b00'),
  ]));
  const moon = new THREE.Group();
  moon.add(laid([
    { geometry: new THREE.CircleGeometry(R * 1.12, 40), matrix: place(0, 0, 0.004), color: '#fff3c0' },
    ...SIDES.map((s) => arc(R * 0.13, R * 0.036, 2.2, s * R * 0.38, R * 0.14, 0.006, '#8a7440')),
    ...SIDES.map((s) => ({ geometry: new THREE.CircleGeometry(R * 0.14, 14), matrix: place(s * R * 0.64, -R * 0.2, 0.005), color: '#ffd29a' })),
    arc(R * 0.3, R * 0.045, 2.0, 0, -R * 0.06, 0.006, '#8a7440'),
  ]));
  sun.position.z = moon.position.z = 0.01;
  g.add(pane, frame, sun, moon);
  Object.assign(g.userData, { pane, sun, moon });
  g.position.set(WINDOW.x, WINDOW.y, WINDOW.z);
  return g;
}

/** A small school: a wall, a red roof with a bell in it, and an open door. */
function schoolGroup() {
  const g = new THREE.Group(), W = 1.7, H = 1.95, door = 0.92, up = 1.72;
  const roof = new THREE.Shape();
  roof.moveTo(-W / 2 - 0.16, 0); roof.lineTo(W / 2 + 0.16, 0); roof.lineTo(0.0, 0.66); roof.closePath();
  const arch = (w, h, color, z) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI); s.closePath(); return { geometry: new THREE.ShapeGeometry(s, 16), matrix: place(0, 0, z), color }; };
  g.add(made([
    box(W, H, 0.3, 0, H / 2, -0.2, '#ffd9a0'),
    { geometry: new THREE.ExtrudeGeometry(roof, { depth: 0.42, bevelEnabled: false }), matrix: place(0, H, -0.38), color: '#e4574b' },
    ball(0.13, 0, H + 0.24, 0.05, '#fff2d8', { sz: 0.2 }, 20, 12),
    { geometry: new THREE.CylinderGeometry(0.03, 0.085, 0.12, 14), matrix: place(0, H + 0.25, 0.09), color: GOLD }, ball(0.022, 0, H + 0.18, 0.09, '#b7791f', {}, 8, 6),
    box(1.2, 0.05, 0.3, 0, 0.025, 0.05, '#e9b98a'),
  ]));
  g.add(laid([arch(door + 0.16, up + 0.08, '#ffffff', -0.044), arch(door, up, '#8a5a3c', -0.04)]));
  // The two halves of the door, standing open against the wall.
  g.add(made(SIDES.map((s) => slab(0.24, up - 0.34, 0.05, 0.02, s * (door / 2 + 0.13), (up - 0.34) / 2, 0.0, '#2a9d8f')).concat(SIDES.map((s) => ball(0.03, s * (door / 2 + 0.06), 0.7, 0.04, GOLD, {}, 8, 6)))));
  g.position.set(SCHOOL.x, TOP, SCHOOL.z);
  return g;
}

/** A low table with a thali on it, tipped a little so the food is seen. */
function lunchGroup() {
  const g = new THREE.Group();
  g.add(made([
    slab(1.1, 0.07, 0.52, 0.03, 0, TABLE.high - 0.035, 0, '#d79a63'),
    ...SIDES.flatMap((s) => [-1, 1].map((d) => drum(0.04, 0.032, TABLE.high - 0.06, s * 0.45, (TABLE.high - 0.06) / 2, d * 0.18, '#bd7f4a', {}, 10))),
  ]));
  const thali = new THREE.Group(), R = 0.33, STEEL = '#dfe6ee', LIPS = '#b9c4d1';
  const bowl = (x, y, color) => [drum(0.088, 0.07, 0.06, x, 0.035, y, STEEL, {}, 18), drum(0.074, 0.074, 0.012, x, 0.062, y, color, {}, 18)];
  thali.add(made([
    drum(R, R * 0.94, 0.03, 0, 0, 0, STEEL, {}, 40), hoop(R, 0.014, 0, 0.018, 0, LIPS),
    ...bowl(-0.18, -0.13, '#f2b01e'), ...bowl(0.0, -0.215, '#5fae3b'), ...bowl(0.18, -0.13, '#fffaf0'),
    // Rice, two rotis, a slice of tomato and of cucumber.
    ball(0.105, 0.13, 0.02, 0.1, '#ffffff', { sy: 0.55 }, 16, 10),
    drum(0.13, 0.13, 0.014, -0.11, 0.024, 0.1, '#e8b56c', {}, 24), drum(0.12, 0.12, 0.014, -0.1, 0.036, 0.09, '#f0c583', {}, 24),
    ...[[-0.13, 0.06], [-0.07, 0.12], [-0.05, 0.05]].map(([x, y]) => drum(0.02, 0.02, 0.004, x, 0.045, y, '#b9793a', {}, 10)),
    drum(0.045, 0.045, 0.014, 0.0, 0.024, -0.04, '#e5383b', {}, 16), drum(0.04, 0.04, 0.014, 0.05, 0.03, 0.0, '#8fd16a', {}, 16),
  ]));
  thali.position.set(0, TABLE.high + 0.12, 0.02);
  thali.rotation.x = 0.42;
  g.add(thali);
  g.position.set(TABLE.x, TOP, TABLE.z);
  // The food is turned to the class; the table stands square.
  thali.rotation.order = 'YXZ';
  thali.rotation.y = -0.38;
  return g;
}

function ballThing() {
  const g = new THREE.Group(), r = 0.17;
  g.add(made([ball(r, 0, 0, 0, STAR, {}, 22, 16), hoop(r * 0.97, r * 0.14, 0, 0, 0, '#ef476f'), hoop(r * 0.97, r * 0.14, 0, 0, 0, '#2f86eb', { rx: 0 })]));
  return g;
}

/* ----------------------------------------------------------------- hands -- */

/** The hour each step ends on. */
const HOUR = [12, 12, 12, 1, 3, 7, 8, 1, 4, 9, 12];
/** Clockwise from one hour to another. */
const onward = (from, to) => (((to - from) % 12) + 12) % 12;

/**
 * The clock at a moment: where its short hand is (in hours) and its long hand
 * (in turns); how much each is lit and how pale; and each number, how much of
 * it is there, how much it is lit and in what colour.
 */
function timeOf(step, t) {
  const s = { hour: 12, turn: 0, litS: 0, litL: 0, paleS: 0, paleL: 0, there: Array(12).fill(1), lit: Array(12).fill(0), ink: Array(12).fill(SHORT), wagS: 0, wagL: 0, hush: 0 };
  const light = (n, k, ink) => { const i = (n + 11) % 12; if (k > s.lit[i]) { s.lit[i] = k; s.ink[i] = ink; } };
  if (step === 1) {
    // Ten to twelve, both hands turning together as a clock's do.
    const T = 10 + 2 * ramp(t, 3.0, 6.8);
    s.hour = T; s.turn = T;
  } else if (step === 2) {
    s.paleS = s.paleL = 1;
    for (let i = 0; i < 12; i += 1) {
      const at = 1.5 + 0.36 * i;
      s.there[i] = t < 0.5 ? 1 - ramp(t, 0.05 + 0.02 * i, 0.25 + 0.02 * i) : popUp(t - at, 0.3);
      light(i + 1, Math.max(during(t, at, at + 0.75, 0.18), bump(t, 6.5 + 0.09 * i, 0.5)), i % 2 ? LONG : SHORT);
    }
  } else if (step === 3) {
    s.paleL = ramp(t, 0, 0.4); s.litS = ramp(t, 0.3, 0.7);
    s.wagS = 0.3 * Math.sin((t - 0.7) * 9) * during(t, 0.7, 2.1, 0.25);
    for (let i = 0; i < 12; i += 1) {
      const at = 2.4 + 0.5 * i;
      s.hour += ramp(t, at, at + 0.26);
      light(i + 1, i === 11 ? ramp(t, at + 0.16, at + 0.34) : during(t, at + 0.12, at + 0.62, 0.14), SHORT);
    }
    s.hour -= 12;
  } else if (step === 4) {
    s.paleS = ramp(t, 0, 0.4); s.litL = ramp(t, 0.3, 0.7);
    s.wagL = 0.2 * Math.sin((t - 0.7) * 9) * during(t, 0.7, 1.9, 0.25);
    const k = clamp01((t - 2.0) / 4.4), go = lerp(k, smooth(k), 0.5);
    s.turn = go; s.hour = 12 + go;
    for (let i = 1; i <= 12; i += 1) light(i, k > 0 ? clamp01(1 - Math.abs(go * 12 - i) * 0.9) * (i === 12 ? 1 : 1) : 0, LONG);
  } else if (step === 5) {
    s.turn = ramp(t, 0.15, 1.6);
    s.hour = 1 + 2 * ramp(t, 2.4, 3.5);
    s.litL = during(t, 0.1, 2.3, 0.25) + ramp(t, 4.2, 4.6); s.litS = during(t, 2.3, 4.3, 0.25) + ramp(t, 4.2, 4.6);
    s.paleS = 1 - ramp(t, 2.0, 2.4);
    light(12, ramp(t, 1.5, 1.75), LONG); light(3, ramp(t, 3.4, 3.65), SHORT);
  } else if (step < 11) {
    const was = HOUR[step - 2], now = HOUR[step - 1];
    s.turn = ramp(t, 0.25, 1.25);
    s.hour = was + onward(was, now) * ramp(t, 0.25, 1.25);
    s.litS = s.litL = during(t, 1.1, 2.4, 0.3);
    light(now, ramp(t, 1.15, 1.4), SHORT); light(12, 0.45 * ramp(t, 1.15, 1.4), LONG);
  } else {
    s.turn = ramp(t, 0.15, 0.95);
    s.hour = 9 + 3 * ramp(t, 0.9, 1.75);
    s.litS = s.litL = ramp(t, 0.1, 0.5);
    light(12, ramp(t, 1.65, 1.9), BOTH);
  }
  return s;
}

/* ----------------------------------------------------------------- poses -- */

const DOWN = new THREE.Vector3(0, -1, 0), aim = new THREE.Vector3(), pole = new THREE.Vector3(), upper = new THREE.Vector3(), lower = new THREE.Vector3();
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
/** Put a hand at a place (in the child's own units, standing), the elbow bending down and out; `k` is how far of the way there. */
function reach(f, i, [x, y, z], k = 1) {
  if (k <= 0) return;
  const { P } = f, s = SIDES[i], A = P.upper, B = P.fore + P.hand * 0.55;
  aim.set(x - s * P.shoulderX, y - P.shoulderY, z);
  const d = Math.max(0.05, Math.min(A + B - 0.002, aim.length()));
  aim.normalize();
  const cos = Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d)));
  pole.set(s * 0.7, -1, 0.1).addScaledVector(aim, -pole.dot(aim)).normalize();
  upper.copy(aim).multiplyScalar(cos).addScaledVector(pole, Math.sqrt(1 - cos * cos)).normalize();
  lower.copy(aim).multiplyScalar(d).addScaledVector(upper, -A).normalize();
  qa.setFromUnitVectors(DOWN, upper);
  qb.setFromUnitVectors(DOWN, lower).premultiply(qa.clone().invert());
  f.arm[i].quaternion.slerp(qa, smooth(k));
  f.fore[i].quaternion.slerp(qb, smooth(k));
}
const both = (f, [x, y, z], k) => SIDES.forEach((s, i) => reach(f, i, [s * x, y, z], k));

/** Standing easy, breathing, blinking, smiling: what every pose starts from. */
function rest(f, now) {
  f.x = 1.2; f.y = 0; f.z = 0; f.turn = null; f.grow = 1;
  f.body.position.set(0, 0.004 * Math.sin(now * 2), 0);
  f.body.rotation.set(0, 0, 0);
  f.torso.rotation.set(0, 0, 0);
  f.head.rotation.set(0, 0, 0.03 * Math.sin(now * 0.9));
  SIDES.forEach((s, i) => {
    f.arm[i].rotation.set(0, 0, s * REST);
    f.fore[i].rotation.set(0, 0, 0);
    f.leg[i].rotation.set(0, 0, 0);
  });
  f.face.open.scale.y = now % 3.7 < 0.13 ? 0.12 : 1;
  look(f, 'open', 'smile');
}
/** One hand up beside his head, waving. */
function waving(f, i, k, now) {
  const s = SIDES[i];
  reach(f, i, [s * (0.33 + 0.045 * Math.sin(now * 9)), 0.72, 0.05], k);
}
/** Lying in bed (1) or sitting up in it (0): his legs stay along the bed under the blanket. */
function inBed(f, lying) {
  f.x = HIPS.x; f.y = HIPS.y - f.P.hipY * K; f.z = HIPS.z; f.turn = 0;
  f.torso.rotation.z = HALF * lying;
  SIDES.forEach((s, i) => { f.leg[i].rotation.z = HALF; f.arm[i].rotation.z = lerp(s * 0.3, s * 0.08, lying); });
}

/* ------------------------------------------------------------- the play -- */

const tint = new THREE.Color(), other = new THREE.Color();
const STARS = 34;

AFRAME.registerComponent('ghadinatak', {
  init() {
    const root = new THREE.Group();
    this.root = root;

    // The page: one colour all round, the time of day; and a soft light on it behind the clock.
    this.page = new THREE.Mesh(new THREE.SphereGeometry(38, 24, 16), new THREE.MeshBasicMaterial({ color: PAGE[0], side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    this.page.renderOrder = -9;
    this.page.frustumCulled = false;
    this.page.userData.castShadow = false;
    this.page.userData.receiveShadow = false;
    this.glow = soft(15, 9, WHITE, 0.6);
    this.glow.position.set(0, 1.9, -5);
    this.glow.renderOrder = -8;
    root.add(this.page, this.glow);

    // The stars of nine o'clock, on the page itself.
    this.stars = new THREE.Group();
    for (let i = 0; i < STARS; i += 1) {
      const one = flat(star(0.16, 0, 0, 0, STAR).geometry, i % 3 ? '#fff6cf' : '#ffe07a');
      one.position.set(-9.5 + 19 * ((i + 0.2 + 0.6 * whim(i)) / STARS), 3.2 + 4.2 * whim(i * 3 + 5), -5.5);
      one.rotation.z = whim(i + 9);
      this.stars.add(one);
    }
    root.add(this.stars);

    // The stand, and the shadows that fall on it.
    const { rx, rz } = STAND;
    root.add(made([
      { geometry: new THREE.CylinderGeometry(1, 1.02, TOP - 0.04, 64), matrix: place(0, (TOP - 0.04) / 2, 0, { sx: rx, sz: rz }), color: STAND_SIDE },
      { geometry: new THREE.CylinderGeometry(1, 1, 0.04, 64), matrix: place(0, TOP - 0.02, 0, { sx: rx + 0.03, sz: rz + 0.03 }), color: STAND_LIP },
    ]));
    const top = () => new THREE.CircleGeometry(1, 64).applyMatrix4(place(0, TOP + 0.002, 0, { rx: -HALF, sx: rx, sy: rz }));
    this.floor = flat(top(), STAND_TOP);
    const shade = new THREE.Mesh(top().translate(0, 0.008, 0), new THREE.ShadowMaterial({ color: '#8a5a2a', opacity: 0.26, fog: false, depthWrite: false }));
    shade.renderOrder = 3;
    shade.userData.castShadow = false;
    shade.userData.receiveShadow = true;
    root.add(this.floor, shade);

    this.clock = makeClock();
    root.add(this.clock.root);

    this.boy = makeBoy();
    for (const key of Object.keys(CLOTHES)) dress(this.boy, key, CLOTHES[key]());
    root.add(this.boy.root);

    // What each hour brings.
    this.bed = bedGroup();
    this.window = windowGroup();
    this.school = schoolGroup();
    this.lunch = lunchGroup();
    this.ball = ballThing();
    this.brush = made([
      rod([0, 0, 0], [0.2, -0.012, 0], 0.0105, '#ff4f7b', 8), box(0.055, 0.02, 0.022, -0.012, 0.002, 0, '#ff4f7b'), box(0.05, 0.03, 0.02, -0.012, 0.002, -0.018, WHITE),
    ], { casts: false });
    this.foam = made([[0, 0, 0.026], [-0.035, -0.012, 0.021], [0.034, -0.014, 0.02], [0.01, -0.03, 0.018]].map(([x, y, r]) => ball(r, x, y, 0, WHITE, {}, 10, 8, [0.98, 1.02])), { casts: false });
    this.boy.box.add(this.brush, this.foam);
    // A bite of roti in his fingers.
    this.bite = made([ball(0.03, 0, 0, 0, '#f0c583', { sy: 0.7 }, 8, 6)], { casts: false });
    this.bite.position.set(0, -CHILD.fore - 0.065, 0.015);
    this.boy.fore[1].add(this.bite);
    root.add(this.bed, this.window, this.school, this.lunch, this.ball);

    // "z z z"
    this.zeds = [];
    loadOutlines().then((outlines) => {
      if (this.left) return;
      for (let i = 0; i < 3; i += 1) { const z = flat(numeral(outlines, 'Z', 1), '#cfe0ff'); z.visible = false; root.add(z); this.zeds.push(z); }
    });

    this.el.setObject3D('life', root);
  },

  tick() {
    const step = Math.min(11, Math.max(1, stepNumber())), t = stepSeconds(), now = lessonSeconds();
    this.day(step, t, now);
    this.telling(step, t, now);
    this.living(step, t, now);
  },

  /** The page's colour, the stars, and the land's own light: all dim for nine o'clock. */
  day(step, t, now) {
    const dark = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    const was = PAGE[Math.max(0, step - 2)], is = PAGE[step - 1], k = ramp(t, 0, 1.2);
    this.page.visible = !dark;
    this.page.material.color.set(was).lerp(other.set(is), k);
    // From night to noon by way of a warm dawn, never through grey.
    if (step === 11) this.page.material.color.lerp(other.set('#ffc9a0'), 0.75 * Math.sin(Math.PI * k));
    const night = step === 10 ? k : step === 11 ? 1 - k : 0;
    this.night = night;
    this.glow.visible = !dark;
    this.glow.material.opacity = lerp(0.62, 0.1, night);
    this.stars.visible = night > 0.02 && !dark;
    if (this.stars.visible) this.stars.children.forEach((one, i) => { one.scale.setScalar(night * (0.72 + 0.28 * Math.sin(now * (1.4 + whim(i)) + i * 2))); });
    this.floor.material.color.set(STAND_TOP).lerp(other.set('#6c76b4'), night * 0.85);

    const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light');
    const scene = this.el.sceneEl.object3D;
    if (!sun) return;
    if (!this.was) {
      if (night === 0) return;
      this.was = { sun: sun.intensity, key: sun.color.clone(), fill: fill?.intensity ?? 0, air: scene.environmentIntensity ?? 1 };
    }
    sun.intensity = this.was.sun * lerp(1, 0.5, night);
    sun.color.copy(this.was.key).lerp(other.set('#b9c8ff'), night * 0.8);
    if (fill) fill.intensity = this.was.fill * lerp(1, 0.72, night);
    scene.environmentIntensity = this.was.air * lerp(1, 0.7, night);
  },

  /** The clock: where it stands, its hands, its numbers and its small face. */
  telling(step, t, now) {
    const c = this.clock, s = timeOf(step, t);
    const aside = step < 6 ? 0 : step === 6 ? ramp(t, 0, 1.0) : 1;
    c.root.position.set(FACE.x * aside, TOP, -0.05);
    const R = lerp(FACE.alone, FACE.beside, aside), come = step === 1 ? popUp(t - 0.1, 0.55) : 1;
    // It rocks as it says hello, and hops as it cheers.
    const hello = step === 1 ? during(t, 0.8, 2.6, 0.3) : 0, cheer = step === 11 ? ramp(t, 4.0, 4.4) : 0;
    const hop = 0.13 * Math.abs(Math.sin((t - 4.0) * 4.2)) * cheer;
    c.disc.scale.setScalar(Math.max(0.001, R * come));
    c.disc.position.y = BASE.h - 0.05 + R * FACE.rim * come + hop;
    c.disc.rotation.z = 0.07 * Math.sin(t * 7) * hello + 0.05 * Math.sin((t - 4.0) * 4.2) * cheer;

    c.short.rotation.z = -(s.hour / 12) * TAU - s.wagS;
    c.long.rotation.z = -s.turn * TAU - s.wagL;
    const beat = 0.5 + 0.5 * Math.sin(now * 6);
    const paint = (bar, glow, color, lit, pale) => {
      const k = clamp01(lit);
      bar.material.color.set(color).lerp(other.set(PALE), pale);
      bar.scale.set(1 + 0.22 * k, 1 + 0.02 * k, 1);
      glow.material.opacity = k * (0.55 + 0.3 * beat);
      glow.visible = k > 0.01;
    };
    paint(c.shortBar, c.shortGlow, SHORT, s.litS, s.paleS);
    paint(c.longBar, c.longGlow, LONG, s.litL, s.paleL);
    c.longEdge.scale.x = c.longBar.scale.x;
    c.numbers.forEach((mesh, i) => {
      const lit = s.lit[i], there = s.there[i];
      mesh.visible = there > 0.01;
      mesh.scale.setScalar(Math.max(0.001, there * (1 + 0.3 * lit)));
      mesh.material.color.set(INK).lerp(other.set(s.ink[i]), clamp01(lit * 2.2));
      c.glows[i].material.opacity = 0.95 * lit;
      c.glows[i].visible = lit > 0.01;
    });

    // The small face keeps out of the short hand's way: to the left of it before six, to the right after.
    const a = (((s.hour % 12) + 12) % 12), near = clamp01((2.0 - Math.abs(a - 6)) / 1.0);
    const away = near * (a <= 6 ? -1 : 1);
    if (this.kindStep !== step) { this.kindStep = step; }
    const slide = a > 5.6 && a < 6.4 ? lerp(-1, 1, smooth((a - 6.0) / 0.4)) : away;
    c.kind.position.set(0.17 * slide, -0.36, 0.028);
    const laughs = hello > 0.3 || cheer > 0.3;
    c.smile.visible = !laughs; c.laugh.visible = laughs;
    c.eyes.scale.y = (now + 1.3) % 4.1 < 0.13 ? 0.15 : 1;
  },

  /** What we do at that hour, beside the clock. */
  living(step, t, now) {
    const f = this.boy;
    // The step before is finished off first: it dwindles, and then this one comes.
    const old = step > 6 && t < 0.3;
    const at = old ? step - 1 : step, time = old ? LAST : t;
    const k = old ? 1 - ramp(t, 0, 0.28) : popUp(t - (step === 6 ? 0.7 : 0.32), 0.45);
    const there = at >= 6 && k > 0.01;
    f.root.visible = there;
    const on = (...steps) => (there && steps.includes(at) ? k : 0);
    show(this.bed, on(6, 10)); show(this.window, on(6, 8, 10)); show(this.school, on(7)); show(this.lunch, on(8));
    this.ball.visible = false; this.brush.visible = false; this.foam.visible = false; this.bite.visible = false;
    for (const z of this.zeds) z.visible = false;
    if (!there) return;
    rest(f, now);
    this[`at${at}`](f, time, now);
    f.root.position.set(f.x, TOP + f.y, f.z);
    // Whoever is not going somewhere faces the class.
    f.root.rotation.y = f.turn ?? Math.atan2(EYE.x - f.x, EYE.z - f.z) * 0.8;
    f.root.scale.setScalar(K * k * f.grow);
    // In bed he dwindles with the bed, not into the floor.
    if (at === 6 || at === 10) f.root.position.y = TOP + f.y * Math.min(1, k);
  },

  /** Seven: asleep; he wakes, sits up and stretches as the sun comes up at the window; then he brushes his teeth. */
  at6(f, t, now) {
    wear(f, 'pyjamas');
    const { pane, sun, moon } = this.window.userData;
    moon.visible = false;
    pane.material.color.set('#ffd9b0').lerp(other.set('#a9dcff'), ramp(t, 1.7, 2.9));
    show(sun, popUp(t - 1.8, 0.8));
    sun.userData.rays.rotation.z = now * 0.35;
    const up = ramp(t, 2.0, 2.6), out = ramp(t, 3.7, 4.3), k = clamp01((t - 3.7) / 0.6);
    inBed(f, 1 - up);
    const stretch = during(t, 2.6, 3.7, 0.28);
    SIDES.forEach((s, i) => reach(f, i, [s * (0.27 + 0.02 * Math.sin(now * 5)), 0.79, -0.02], stretch));
    f.torso.rotation.z += 0.09 * Math.sin((t - 2.6) * 5) * stretch;
    if (out > 0) {
      // Out of bed on to the floor beside it, round the front of the headboard.
      const stand = { x: 0.17, y: 0, z: 0.05 };
      f.x = lerp(f.x, stand.x, out); f.z = lerp(f.z, stand.z, out) + 0.42 * Math.sin(Math.PI * k); f.y = lerp(f.y, stand.y, out) + 0.16 * Math.sin(Math.PI * k);
      f.turn = lerp(0, 0.0, out);
      SIDES.forEach((s, i) => { f.leg[i].rotation.z = HALF * (1 - ramp(t, 3.7, 4.0)); });
    }
    const brushing = ramp(t, 4.3, 4.7), rub = 0.028 * Math.sin(now * 13) * brushing;
    if (brushing > 0) {
      this.brush.visible = true; this.foam.visible = t > 5.0;
      const R = CHILD.R, mz = 0.93 * R * 0.93 + 0.022;
      this.brush.position.set(0.012 + rub, -R * 0.4, mz);
      this.brush.rotation.y = 0.42;
      this.brush.scale.setScalar(popUp(t - 4.3, 0.35) || 0.001);
      this.foam.position.set(0, -R * 0.42, mz + 0.004);
      this.foam.scale.setScalar(Math.min(1.25, 0.5 + (t - 5.0) * 0.4) * (1 + 0.06 * Math.sin(now * 13)));
      reach(f, 1, [0.19 + rub, CHILD.neckY + CHILD.headUp - R * 0.47, 0.13], brushing);
      f.head.rotation.z = 0.05 * Math.sin(now * 6.5);
    }
    look(f, t < 2.05 ? 'shut' : stretch > 0.4 ? 'happy' : brushing > 0.5 && Math.sin(now * 1.7) > 0.2 ? 'happy' : 'open', stretch > 0.4 ? 'yawn' : 'smile');
  },

  /** Eight: his bag is on his back; he waves, walks to the school, and waves again from its door. */
  at7(f, t, now) {
    wear(f, 'uniform');
    const from = { x: 0.3, z: 0.1 }, to = { x: SCHOOL.x - 0.24, z: SCHOOL.z + 0.36 };
    const k = clamp01((t - 3.3) / 2.6), e = lerp(k, smooth(k), 0.6), going = k > 0 && k < 1 ? Math.min(1, Math.sin(Math.PI * k) * 2.4) : 0;
    f.x = lerp(from.x, to.x, e); f.z = lerp(from.z, to.z, e);
    waving(f, 0, during(t, 1.9, 3.2, 0.3) + ramp(t, 6.0, 6.4), now);
    const facing = Math.atan2(EYE.x - f.x, EYE.z - f.z) * 0.8;
    f.turn = lerp(facing, 1.05, going);
    const phase = t * 10.5;
    SIDES.forEach((s, i) => { f.leg[i].rotation.x = -s * 0.6 * Math.sin(phase) * going; if (going > 0) f.arm[i].rotation.x += s * 0.5 * Math.sin(phase) * going; });
    f.y = 0.03 * Math.abs(Math.sin(phase)) * going + 0.05 * bump(t, 1.9, 0.4);
    look(f, 'open', (t > 1.9 && t < 3.3) || t > 5.9 ? 'laugh' : 'smile');
  },

  /** One: he sits at a low table and eats. */
  at8(f, t, now) {
    wear(f, 'tshirt');
    // The sun is high at the window.
    const { pane, sun, moon } = this.window.userData;
    moon.visible = false;
    pane.material.color.set('#7cc4ff');
    show(sun, 1);
    sun.userData.rays.rotation.z = now * 0.35;
    f.x = TABLE.x; f.z = -0.2; f.y = -0.26 * K + 0.27; f.turn = -0.38;
    SIDES.forEach((s, i) => { f.leg[i].rotation.x = -0.75; f.leg[i].rotation.z = s * 0.12; });
    reach(f, 0, [-0.15, 0.36, 0.2], 1);
    // A bite every two seconds and a bit: down to the thali, up to his mouth, and a good chew.
    const T = t - 1.8, u = T > 0 ? (T % 2.1) / 2.1 : 0;
    const down = T > 0 ? during(u, 0.0, 0.32, 0.12) : 0, up = T > 0 ? during(u, 0.28, 0.6, 0.12) : 0;
    reach(f, 1, [0.17, 0.37, 0.2], 1);
    reach(f, 1, [0.03, 0.36, 0.27], down);
    reach(f, 1, [0.055, 0.665, 0.235], up);
    this.bite.visible = T > 0 && u > 0.18 && u < 0.5;
    f.torso.rotation.x = 0.1 * down;
    f.head.rotation.x = 0.16 * down - 0.04;
    const chew = T > 0 && u >= 0.6;
    if (chew) f.head.rotation.z += 0.06 * Math.sin(now * 11);
    look(f, chew ? 'happy' : 'open', up > 0.5 ? 'oh' : 'smile', chew);
  },

  /** Four: he bounces his ball, throws it high, and catches it. */
  at9(f, t, now) {
    wear(f, 'tshirt');
    f.x = 0.95; f.z = 0.02; f.turn = 0;
    this.ball.visible = true;
    const r = 0.17, bx = 0.5, hand = 0.46 * K, T = t - 1.9;
    // Two bounces of 0.6 s, then a throw of 1.2 s, over and over.
    const c = T > 0 ? T % 2.4 : -1, thrown = c >= 1.2, u = c < 0 ? 0 : thrown ? (c - 1.2) / 1.2 : (c % 0.6) / 0.6;
    const y = c < 0 ? hand : thrown ? hand + 1.0 * 4 * u * (1 - u) : r + (hand - r) * (1 - 2 * u) ** 2;
    this.ball.position.set(f.x + bx, TOP + y, 0.12);
    this.ball.rotation.set(0.3, 0, -T * 3 * (T > 0 ? 1 : 0));
    this.ball.scale.setScalar(popUp(t - 0.5, 0.4) || 0.001);
    const high = thrown ? smooth(Math.sin(Math.PI * u) * 1.6) : 0;
    const pat = c >= 0 && !thrown ? (1 - 2 * u) ** 2 : 1;
    reach(f, 1, [0.27, 0.42 + 0.08 * pat, 0.08], 1);
    reach(f, 1, [0.33, 0.73, 0.06], high);
    reach(f, 0, [-0.31, 0.68, 0.05], Math.max(high, T > 0 ? 0.25 : 0));
    f.y = 0.13 * Math.max(0, Math.sin(Math.PI * u)) * (thrown ? 1 : 0) + (T > 0 && !thrown ? 0.035 * Math.sin(Math.PI * u) : 0);
    f.head.rotation.y = 0.35 * (T > 0 ? 1 : 0);
    f.head.rotation.z = -0.16 * high;
    f.head.rotation.x = -0.12 * high + (T > 0 && !thrown ? 0.1 : 0);
    look(f, thrown && u > 0.75 ? 'happy' : 'open', T > 0 ? 'laugh' : 'smile');
  },

  /** Nine: he yawns, gets into bed, lies down and sleeps; the moon is at the window. */
  at10(f, t, now) {
    wear(f, 'pyjamas');
    const { pane, sun, moon } = this.window.userData;
    sun.visible = false;
    pane.material.color.set('#3a4a94');
    show(moon, 1);
    const yawns = during(t, 1.5, 2.7, 0.3), k = clamp01((t - 2.8) / 0.65), into = smooth(k), down = ramp(t, 4.3, 5.1);
    const stand = { x: 0.17, y: 0, z: 0.05 };
    inBed(f, down);
    f.x = lerp(stand.x, f.x, into); f.y = lerp(stand.y, f.y, into) + 0.16 * Math.sin(Math.PI * k); f.z = lerp(stand.z, f.z, into) + 0.42 * Math.sin(Math.PI * k);
    SIDES.forEach((s, i) => { f.leg[i].rotation.z = HALF * ramp(t, 3.15, 3.45); });
    SIDES.forEach((s, i) => reach(f, i, [s * 0.27, 0.76, -0.02], yawns));
    f.head.rotation.x = -0.14 * yawns;
    // "Good night!"
    waving(f, 1, during(t, 3.4, 4.3, 0.25), now);
    const asleep = down > 0.85;
    if (asleep) f.torso.scale.setScalar(1 + 0.012 * Math.sin(now * 1.8)); else f.torso.scale.setScalar(1);
    look(f, down > 0.4 || yawns > 0.5 ? 'shut' : 'open', yawns > 0.5 ? 'yawn' : 'smile');
    this.zeds.forEach((z, i) => {
      const life = ((t - 5.2) / 3.0 - i / 3), u = life - Math.floor(life);
      z.visible = life > 0;
      if (!z.visible) return;
      z.position.set(HIPS.x - 0.6 - 0.12 * u + 0.05 * Math.sin(u * 7), TOP + 1.02 + 0.85 * u, 0.1);
      z.scale.setScalar((0.12 + 0.13 * u) * Math.min(1, Math.sin(Math.PI * u) * 3));
      z.rotation.z = 0.12 * Math.sin(u * 6);
    });
  },

  /** Twelve: he watches the hands meet, and at "Well done" he and the clock cheer. */
  at11(f, t, now) {
    wear(f, 'tshirt');
    f.x = 1.05; f.z = 0.02;
    const cheer = ramp(t, 4.0, 4.4);
    f.head.rotation.y = -0.5 * during(t, 0.6, 3.8, 0.4);
    f.y = 0.2 * Math.abs(Math.sin((t - 4.0) * 4.2)) * cheer;
    SIDES.forEach((s, i) => reach(f, i, [s * (0.3 + 0.03 * Math.sin(now * 9 + i)), 0.76, 0.04], cheer));
    look(f, cheer > 0.5 && Math.sin(now * 2) > 0 ? 'happy' : 'open', cheer > 0.3 ? 'laugh' : 'smile');
  },

  remove() {
    this.left = true;
    // Put the land's light back.
    if (this.was) {
      const sun = document.querySelector('#sun')?.getObject3D('light'), fill = document.querySelector('#sun-sky')?.getObject3D('light');
      if (sun) { sun.intensity = this.was.sun; sun.color.copy(this.was.key); }
      if (fill) fill.intensity = this.was.fill;
      this.el.sceneEl.object3D.environmentIntensity = this.was.air;
    }
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (object.material !== flatMaterial() && object.material !== plain) object.material.dispose();
    });
    this.el.removeObject3D('life');
  },
});
