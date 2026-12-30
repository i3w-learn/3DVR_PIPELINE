/**
 * "Measurement" as a small play on one low wide stand
 * (tools/build/measurement.js).
 *
 *   naapkhel   the stand and the pale round of light behind it; a built girl
 *              who does every measuring with her own hands and feet, and her
 *              mother for one step; the table, the mat, the plank and ruler,
 *              the balance, the jug and its cups; every number and every
 *              English word (the Hindi cards are the lesson's own objects)
 *
 * The acts, in step order:
 *
 *   hello    she waves; plank and ruler, balance, jug and cup come in turn
 *   span     her spread hand goes along the front of a table: five spans
 *   steps    she walks heel to toe along a mat: six feet
 *   ruler    Mother's hand needs three spans and hers five; then a ruler is
 *            laid along a plank that is exactly as long
 *   balance  the melon goes on one pan, which sinks; a feather on the other
 *   weigh    four apples, one by one in a row, until the beam is level
 *   cups     four cups of water fill the jug, mark by mark
 *   bye      the three questions again, each lit as it is said
 *
 * The voice counts fast and the four languages count at different moments, so
 * WHEN each thing happens is in `CUES`, one row a language, read off the
 * pauses in the clips. If a clip is recorded again, change its row there.
 *
 * Everything is a pure sum of the step's own clock (lesson-seconds.js): every
 * headset shows the same moment, and Pause holds it.
 */

import { loadOutlines } from './letter3d.js';
import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

/* ---------------------------------------------------------------- when -- */

/** Seconds into each step at which a thing is said. Read off the clips with ffmpeg silencedetect. */
const CUES = {
  en: {
    hello: { ask: [3.75, 4.98, 6.16] },
    span: { hand: 2.45, count: [3.87, 4.42, 4.9, 5.2, 5.64], told: 7.1 },
    steps: { count: [2.93, 3.45, 4.1, 4.42, 4.9, 5.3], told: 6.3 },
    ruler: { same: 1.7, ruler: 3.94, metre: 5.95 },
    balance: { melon: 2.06, down: 4.4, feather: 5.43, up: 7.7 },
    weigh: { count: [3.15, 4.16, 4.91, 5.2], level: 6.95, equal: 7.86 },
    cups: { fill: 2.85, count: [4.54, 5.26, 5.88, 6.14], told: 7.5 },
    bye: { long: [0.43, 0.96, 1.86], heavy: 3.6, much: 5.87, done: 7.57 },
  },
  hi: {
    hello: { ask: [3.74, 5.52, 7.01] },
    span: { hand: 2.96, count: [5.03, 5.44, 5.64, 5.9, 6.45], told: 7.1 },
    steps: { count: [2.92, 3.25, 3.48, 3.72, 4.24, 4.52], told: 5.4 },
    ruler: { same: 1.6, ruler: 3.49, metre: 7.19 },
    balance: { melon: 1.67, down: 5.25, feather: 7.19, up: 9.7 },
    weigh: { count: [2.78, 3.3, 3.55, 3.76], level: 5.2, equal: 6.48 },
    cups: { fill: 2.03, count: [4.08, 4.34, 4.87, 5.12], told: 6.1 },
    bye: { long: [0.31, 1.12, 1.62], heavy: 4.13, much: 7.34, done: 10.29 },
  },
  mr: {
    hello: { ask: [4.19, 5.74, 7.03] },
    span: { hand: 2.95, count: [4.83, 5.1, 5.85, 6.42, 6.88], told: 7.98 },
    steps: { count: [3.43, 4.09, 4.5, 4.78, 5.12, 5.88], told: 6.6 },
    ruler: { same: 1.6, ruler: 3.39, metre: 7.41 },
    balance: { melon: 1.94, down: 4.8, feather: 6.32, up: 8.7 },
    weigh: { count: [2.93, 3.25, 3.69, 4.0], level: 5.35, equal: 6.88 },
    cups: { fill: 2.62, count: [4.61, 4.93, 5.65, 6.02], told: 6.95 },
    bye: { long: [0.2, 0.89, 1.65], heavy: 3.67, much: 5.82, done: 8.16 },
  },
  or: {
    hello: { ask: [4.39, 6.11, 7.62] },
    span: { hand: 3.54, count: [5.62, 6.56, 7.12, 7.48, 7.84], told: 9.6 },
    steps: { count: [4.28, 4.6, 4.86, 5.24, 5.56, 5.88], told: 7.1 },
    ruler: { same: 2.1, ruler: 4.7, metre: 8.07 },
    balance: { melon: 1.97, down: 4.95, feather: 6.02, up: 8.4 },
    weigh: { count: [4.99, 5.25, 6.22, 6.66], level: 8.8, equal: 9.88 },
    cups: { fill: 2.59, count: [5.07, 5.32, 6.2, 6.56], told: 7.8 },
    bye: { long: [0.32, 1.29, 2.06], heavy: 4.95, much: 7.64, done: 9.81 },
  },
};

/** The language the class is hearing: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* --------------------------------------------------------------- where -- */

/** The stand: its top, its front and back, how wide. */
const TOP = 0.67;
const STAND = { front: -1.5, back: -2.55, wide: 3.3 };
/** How big the girl and her mother are drawn. */
const KID = 0.82, MUM = 0.82;
/** The table: five of the girl's spans long, three of her mother's. `face` is the tall front board the hand lies on. */
const TABLE = { long: 1.6, top: TOP + 0.4, front: -1.56, deep: 0.3, face: 0.31 };
const SPAN = TABLE.long / 5, BIGSPAN = TABLE.long / 3;
/** The strip of spans along the foot of the board. */
const STRIP = { high: 0.13, y: TABLE.top - TABLE.face + 0.075 };
/** The table of the hand spans: a little higher, with a deeper front board, so that five whole hand prints stand above their numbers. */
const HIGH = { top: TOP + 0.46, face: 0.435, strip: TOP + 0.1 };
/** How long her foot is, and the mat: six of her steps long. */
const FOOT = 0.25, STEP = 0.315;
const MAT = { x0: -1.2, long: STEP * 6, z: -1.68, deep: 0.58, slope: 1 };
/** Her toes point a little outwards as she walks, and her two feet go a little to each side of the middle line. */
const SPLAY = 0.42, ASTRIDE = 0.045;
/** How high the middle line of the mat is. */
const MATUP = TOP + (MAT.deep / 2) * Math.sin(MAT.slope) + 0.012;
/** The plank and the ruler are as long as each other. */
const PLANK = { long: 1.5, high: 0.17, ruler: 0.17 };
/** The balance. */
const SCALE = { x: 0.2, z: -1.92, pivot: 1.06, arm: 0.62, hang: 0.68, pan: 0.36, most: 0.32 };
/** Where the girl stands beside the balance: on the melon's side, then on the apples' side. */
const BESIDE = { melon: -1.17, apples: 1.56, back: -2.05 };
/** How far apart the four apples stand in their pan: one row across the view, a gap between each two. */
const ROW = 0.178;
/** The jug: how high the water stands when it is full, and its radius. */
const JUG = { x: 0.45, z: -1.7, high: 0.66, full: 0.56, r: 0.155 };
const CUP = { high: 0.247, r: 0.117 };

/* --------------------------------------------------------------- sums -- */

const TAU = Math.PI * 2, HALF = Math.PI / 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const ramp = (t, from, to) => smooth((t - from) / Math.max(1e-4, to - from));
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const pop = (t, at = 0, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : (0.2 + 0.8 * smooth(u)) * (1 + 0.16 * Math.sin(Math.PI * u)); };
const hop = (t, at, high = 0.08, long = 0.5) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * Math.sin(Math.PI * u); };
/** A thing that swings to a stop: 0 at `at`, past 1, then 1. */
const swing = (t, at, long = 1.5) => { const u = t - at; return u <= 0 ? 0 : 1 - Math.exp((-4.2 * u) / long * 1.4) * Math.cos((TAU * u) / (long * 0.62)); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/* -------------------------------------------------------------- shapes -- */

const part = (geometry, x, y, z, color, turn, shade) => ({ geometry, matrix: place(x, y, z, turn ?? {}), color, shade });
const cyl = (rt, rb, h, x, y, z, color, turn, shade, sides = 22) => part(new THREE.CylinderGeometry(rt, rb, h, sides), x, y, z, color, turn, shade);
const ball = (r, x, y, z, color, turn, shade) => part(new THREE.SphereGeometry(r, 20, 13), x, y, z, color, turn, shade);
const slab = (w, h, d, x, y, z, color, turn, shade) => part(new THREE.BoxGeometry(w, h, d), x, y, z, color, turn, shade);
const spun = (outline, x, y, z, color, turn, shade, sides = 32) => part(new THREE.LatheGeometry(outline.map(([r, h]) => new THREE.Vector2(r, h)), sides), x, y, z, color, turn, shade);
const ring = (R, r, x, y, z, color, turn) => part(new THREE.TorusGeometry(R, r, 7, 28), x, y, z, color, turn);
/** A straight stick between two places. */
function stick(a, b, r, color, sides = 8) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), d = to.clone().sub(from);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  return { geometry: new THREE.CapsuleGeometry(r, d.length(), 3, sides), matrix: new THREE.Matrix4().compose(from.add(to).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), color };
}
/** A flat board with round corners, `d` thick, its middle at 0. */
function rounded(w, h, r, d = 0) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -HALF, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, HALF);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, HALF, Math.PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  if (!d) return new THREE.ShapeGeometry(s, 8);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -d / 2);
  return g;
}

function made(parts, { material = flatMaterial(), cast = true, take = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = cast;
  mesh.userData.receiveShadow = take;
  return mesh;
}
/** A flat thing of one colour that no light changes. */
function flat(geometry, color, opacity = 1) {
  const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
}
function painted(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
let glowMap = null;
function glow(color, additive = false) {
  glowMap ??= painted(128, 128, (c) => {
    const soft = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.5, 'rgba(255,255,255,0.5)'); soft.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = soft; c.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  s.userData.castShadow = false;
  s.visible = false;
  return s;
}

/* ------------------------------------------------- words and numbers -- */

const WORD = '#e4521b', NUMBER = '#6b3fc4';
const GAP = 0.34;

/** An outline of letters-3d.json as three.js shapes, `shift` font units along the row. */
function shapesFor(glyph, unitsPerEm, shift) {
  const path = new THREE.ShapePath(), s = 1 / unitsPerEm, x = (v) => (v + shift) * s;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s);
    else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s);
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s);
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  return path.toShapes(false);
}
/**
 * Solid letters, `high` metres tall, standing on their foot and centred on
 * their place. Letters named in `first` colour (the leading number of
 * "5 SPANS") are drawn in the numbers' own colour.
 */
function words(text, high, color = WORD, { depth = 0.14 } = {}) {
  const group = new THREE.Group();
  group.visible = false;
  loadOutlines().then(({ unitsPerEm, glyphs }) => {
    const em = high / 0.714;
    let pen = 0;
    const sets = [[], []];
    for (const char of text) {
      if (char === ' ') { pen += GAP * unitsPerEm; continue; }
      const glyph = glyphs[char];
      if (!glyph) { console.warn(`[naapkhel] no outline for "${char}"`); continue; }
      sets[/\d/.test(char) ? 1 : 0].push(...shapesFor(glyph, unitsPerEm, pen));
      pen += glyph.advance + 0.05 * unitsPerEm;
    }
    const made = sets.map((shapes, i) => {
      if (!shapes.length) return null;
      const geometry = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: 0.024, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 });
      const face = new THREE.Color(i ? (color === WORD ? NUMBER : color) : color);
      const m = new THREE.Mesh(geometry, [
        new THREE.MeshStandardMaterial({ color: face, roughness: 0.55, emissive: face, emissiveIntensity: 0.22 }),
        new THREE.MeshStandardMaterial({ color: face.clone().multiplyScalar(0.6), roughness: 0.6 }),
      ]);
      m.userData.castShadow = false; m.userData.receiveShadow = false;
      return m;
    }).filter(Boolean);
    const box = new THREE.Box3();
    for (const m of made) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
    for (const m of made) { m.scale.setScalar(em); m.position.x = (-(box.min.x + box.max.x) / 2) * em; group.add(m); }
  });
  return group;
}
/** Two words, one above the other, standing on the foot of the lower one. */
function stacked(over, under, high) {
  const g = new THREE.Group(), a = words(over, high), b = words(under, high);
  a.position.y = high * 1.4; a.visible = b.visible = true;
  g.add(a, b);
  g.visible = false;
  return g;
}
/** Show a word or a thing at a place, this big. */
function put(thing, x, y, z, k = 1) {
  thing.visible = k > 0.002;
  thing.position.set(x, y, z);
  thing.scale.setScalar(Math.max(0.001, k));
}

/* ------------------------------------------------------------ the set -- */

const CREAM = '#fff0d6', TEAL = '#2f9c95', TEAL_DEEP = '#21776f', BOARD = '#fffaf0', WOOD = '#d9994f', WOOD_DEEP = '#b87834', GOLD = '#f3b53a', BRASS = '#eeb033';
const PINKS = ['#f4699c', '#f994ba'], BLUES = ['#3d8fe0', '#6fb0ee'];
/** Under the white numbers of the five spans: both strong enough for white to stand on. */
const DEEP_PINKS = ['#dd2f74', '#ec5a94'];

function stand() {
  const { front, back, wide } = STAND, deep = front - back, z = (front + back) / 2;
  const plate = (w, d, r, h, y, color, shade) => part(rounded(w, d, r, h), 0, y, z, color, { rx: HALF }, shade);
  return made([
    plate(wide - 0.12, deep - 0.12, 0.3, TOP - 0.05, (TOP - 0.05) / 2, '#f2cf9b'),
    plate(wide, deep, 0.34, 0.06, TOP - 0.031, CREAM),
  ], { take: true });
}

function table({ top, face } = TABLE) {
  const g = new THREE.Group(), { long, front, deep } = TABLE, z = front - deep / 2, w = long;
  g.add(made([
    slab(w, 0.035, deep, 0, top - 0.0175, z, TEAL),
    slab(w, face - 0.035, 0.03, 0, top - 0.035 - (face - 0.035) / 2, front - 0.016, BOARD),
    ...[-1, 1].flatMap((s) => [front - 0.05, front - deep + 0.04].map((lz) => slab(0.06, top - TOP - 0.03, 0.06, s * (w / 2 - 0.032), TOP + (top - TOP - 0.03) / 2, lz, TEAL_DEEP))),
  ], { take: true }));
  return g;
}

/** A strip of `n` marks along the board, each with its number: what was measured, left behind. */
function strip(n, colours, y) {
  const wide = TABLE.long / n;
  return Array.from({ length: n }, (_, i) => {
    const g = new THREE.Group();
    const bar = flat(rounded(wide - 0.012, STRIP.high, 0.03), colours[i % 2]);
    const digit = words(String(i + 1), 0.095, '#ffffff', { depth: 0.05 });
    digit.position.set(0, -0.047, 0.004);
    digit.visible = true;
    g.add(bar, digit);
    g.userData = { x: -TABLE.long / 2 + wide * (i + 0.5), y };
    g.visible = false;
    return g;
  });
}
/** Show a mark this big, `up` higher than its place. Its colour never pales: the white number needs it. */
function showMark(mark, k, up = 0, y = mark.userData.y) {
  put(mark, mark.userData.x, y + up, TABLE.front + 0.004, k);
}

function mat() {
  const g = new THREE.Group(), { x0, long, z, deep, slope } = MAT, parts = [], ends = 16;
  parts.push(slab(long, 0.018, deep, 0, -0.009, 0, '#35a59c'));
  for (const s of [-1, 1]) parts.push(slab(long, 0.004, 0.04, 0, 0.001, s * (deep / 2 - 0.045), '#ffd76a'));
  for (let i = 0; i < ends; i += 1) for (const s of [-1, 1]) parts.push(cyl(0.007, 0.007, 0.05, s * (long / 2 + 0.022), -0.008, -deep / 2 + (deep * (i + 0.5)) / ends, '#ffd76a', { rz: HALF }, undefined, 5));
  // It lies on a sloping board, its far edge much higher, so that the child looks AT the prints and not along them.
  parts.push(slab(long + 0.12, 0.03, deep + 0.04, 0, -0.034, 0, '#f7ddb0'));
  const tilted = made(parts, { take: true, cast: false });
  tilted.rotation.x = slope;
  tilted.position.set(x0 + long / 2, MATUP, z);
  // The wedge that holds the board up.
  const run = deep * Math.cos(slope), side = new THREE.Shape([[0, 0], [run, 0], [run, run * Math.tan(slope)]].map(([a, b]) => new THREE.Vector2(a, b)));
  const wedge = new THREE.ExtrudeGeometry(side, { depth: long, bevelEnabled: false });
  const block = made([part(wedge, x0, TOP - 0.035, z + run / 2, '#f0cf9a', { ry: HALF })], { take: true });
  g.add(tilted, block);
  return g;
}
/** The print of a bare foot seen from above, `long` from heel to toe, toes to the right, the big toe on the near side. */
function footprint(long = FOOT - 0.012) {
  const sole = new THREE.Shape(), at = (x, y) => [x * long, y * long], to = (...p) => sole.bezierCurveTo(...at(p[0], p[1]), ...at(p[2], p[3]), ...at(p[4], p[5]));
  // A round heel, a waist hollowed on the inner side, a broad ball; then five toes, each apart.
  sole.moveTo(...at(-0.5, 0.01));
  to(-0.5, 0.13, -0.42, 0.19, -0.31, 0.185);
  to(-0.14, 0.18, -0.02, 0.27, 0.1, 0.28);
  to(0.22, 0.285, 0.26, 0.14, 0.275, 0.03);
  to(0.29, -0.09, 0.3, -0.29, 0.15, -0.295);
  to(0.02, -0.3, -0.08, -0.09, -0.24, -0.15);
  to(-0.4, -0.21, -0.5, -0.12, -0.5, 0.01);
  const toes = [[0.395, -0.2, 0.1], [0.415, -0.045, 0.062], [0.385, 0.075, 0.056], [0.335, 0.18, 0.051], [0.265, 0.27, 0.046]].map(([x, y, r]) => {
    const toe = new THREE.Shape();
    toe.absellipse(x * long, y * long, r * 1.05 * long, r * 0.92 * long, 0, TAU);
    return toe;
  });
  return new THREE.ShapeGeometry([sole, ...toes], 10);
}

/** The plank: a thick board of brown wood standing on its long edge. */
function plank() {
  const parts = [slab(PLANK.long, PLANK.high, 0.05, 0, PLANK.high / 2, 0, '#a8683a', {}, [0.92, 1.06])];
  for (const [y, k] of [[0.3, 1], [0.55, 0.7], [0.78, 0.9]]) parts.push(slab(PLANK.long * k * 0.94, 0.006, 0.002, PLANK.long * (1 - k) * 0.3, PLANK.high * y, 0.0258, '#8a5128'));
  return made(parts);
}
/** The ruler: yellow wood, bold black marks, ten big and ten small, with 0, 50 and 100 written large. The `small` one, drawn far smaller, has only its two ends written. */
function ruler(small = false) {
  const picture = painted(2048, 232, (c) => {
    c.fillStyle = '#ffd873'; c.fillRect(0, 0, 2048, 232);
    c.fillStyle = '#eebc4c'; c.fillRect(0, 214, 2048, 18);
    c.fillStyle = '#2d2016';
    c.textAlign = 'center'; c.font = `bold ${small ? 216 : 150}px Helvetica, Arial, sans-serif`;
    for (let i = 0; i <= 20; i += 1) {
      const x = 7 + (i / 20) * 2034, big = i % 2 === 0;
      c.fillRect(x - (big ? 7 : 4), 0, big ? 14 : 8, small ? (big ? 48 : 0) : big ? 84 : 52);
      if (i % (small ? 20 : 10) === 0) c.fillText(String(i * 5), i === 0 ? (small ? 84 : 64) : i === 20 ? (small ? 1838 : 1898) : x, small ? 212 : 204);
    }
  });
  const side = new THREE.MeshStandardMaterial({ color: '#e0a93c', roughness: 0.8 });
  const face = new THREE.MeshStandardMaterial({ map: picture, roughness: 0.75 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(PLANK.long, PLANK.ruler, 0.025), [side, side, side, side, face, side]);
  m.geometry.translate(0, PLANK.ruler / 2, 0);
  m.userData.castShadow = true;
  return m;
}

/** A balance: a post on a round foot, a beam that tips, two pans that always hang straight down. Its place is under its foot. */
function balance() {
  const g = new THREE.Group(), { pivot, arm: A, hang, pan: R } = SCALE;
  g.add(made([
    cyl(0.25, 0.28, 0.05, 0, 0.025, 0, TEAL, {}, undefined, 36),
    cyl(0.13, 0.2, 0.05, 0, 0.075, 0, TEAL_DEEP, {}, undefined, 30),
    cyl(0.03, 0.042, pivot - 0.08, 0, pivot / 2 + 0.03, 0, TEAL, {}, undefined, 18),
    ball(0.055, 0, pivot + 0.075, 0, GOLD),
  ]));
  const beam = new THREE.Group();
  beam.position.y = pivot;
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffb400', emissiveIntensity: 0 });
  beam.add(made([
    part(rounded(A * 2 + 0.1, 0.075, 0.036, 0.055), 0, 0, 0.035, '#f28c28'),
    cyl(0.055, 0.055, 0.1, 0, 0, 0.03, GOLD, { rx: HALF }),
    ...[-1, 1].map((s) => ball(0.026, s * A, 0, 0.07, '#fff3d0')),
  ], { material: wood }));
  g.add(beam);
  const pans = [-1, 1].map(() => {
    const p = new THREE.Group();
    const parts = [
      spun([[0, 0], [R * 0.6, 0.004], [R * 0.88, 0.022], [R, 0.055], [R * 1.03, 0.056], [R * 0.9, 0.014], [R * 0.6, -0.012], [0, -0.016]], 0, 0, 0, BRASS, {}, [0.85, 1.08], 40),
      ring(0.02, 0.006, 0, hang - 0.01, 0, '#8a6a30'),
    ];
    // Two strings at the sides and one behind, so none crosses what lies in the pan.
    for (const a of [-0.3, -HALF, Math.PI + 0.3]) { parts.push(stick([0, hang - 0.025, 0], [Math.cos(a) * R, 0.055, Math.sin(a) * R], 0.0045, '#8a6a30', 5)); }
    p.add(made(parts));
    g.add(p);
    return p;
  });
  /** Tip it: 1 is the left side all the way down, 0 is level. */
  const tip = (k) => {
    const a = k * SCALE.most;
    beam.rotation.z = a;
    pans.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(s * A * Math.cos(a), pivot + s * A * Math.sin(a) - hang, 0.035); });
  };
  tip(0);
  return { group: g, beam, pans, tip, wood };
}

/** A round green melon with dark stripes, its foot at its place. */
const MELON = 0.165;
function melon() {
  const skin = painted(1024, 256, (c) => {
    c.fillStyle = '#7ccb52'; c.fillRect(0, 0, 1024, 256);
    c.fillStyle = '#25803a';
    for (let i = 0; i < 9; i += 1) {
      const x = (i / 9) * 1024 + 56;
      c.beginPath();
      for (let k = 0; k <= 32; k += 1) c.lineTo(x - 21 - 9 * Math.sin(k * 1.7 + i), k * 8);
      for (let k = 32; k >= 0; k -= 1) c.lineTo(x + 21 + 9 * Math.sin(k * 2.1 + i * 2), k * 8);
      c.fill();
    }
  });
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(MELON, 32, 22), new THREE.MeshStandardMaterial({ map: skin, roughness: 0.42 }));
  body.scale.set(1.1, 1, 1); body.position.y = MELON; body.rotation.y = 0.3;
  body.userData.castShadow = true;
  g.add(body, made([cyl(0.009, 0.013, 0.05, 0, MELON * 2.08, 0, '#5d7a2c', { rz: 0.35 }, undefined, 8)]));
  return g;
}
const APPLE = 0.073;
function apple() {
  const o = [[0, 0.09], [0.35, 0], [0.72, 0.14], [0.98, 0.62], [1, 1.02], [0.82, 1.5], [0.48, 1.72], [0.16, 1.62], [0, 1.48]].map(([r, y]) => new THREE.Vector2(r * APPLE, y * APPLE));
  const outline = new THREE.SplineCurve(o).getPoints(18).map((p) => { p.x = Math.max(0, p.x); return p; });
  return made([
    { geometry: new THREE.LatheGeometry(outline, 22), matrix: place(0, 0, 0), color: '#e32f2b', shade: [0.8, 1.12] },
    cyl(0.005, 0.007, 0.045, 0.004, APPLE * 1.75, 0, '#6b4421', { rz: -0.25 }, undefined, 6),
    ball(0.024, 0.03, APPLE * 1.93, 0, '#4fae3d', { rz: 0.45, sx: 1.15, sy: 0.3, sz: 0.65 }),
  ]);
}
/**
 * A blue feather along x, `L` long, its bare brown quill at -x: a curved shaft,
 * a soft smooth vane, lighter above the shaft and deeper below it, and
 * fine barbs that lean toward the tip.
 * Its place is a third of the way up the shaft.
 */
const FEATHER = 0.74;
function feather(L = FEATHER) {
  const g = new THREE.Group(), N = 48, from = 0.24;
  const spine = (u) => [(u - 0.34) * L, L * 0.34 * (u - 0.34) ** 2];
  const wide = (u, side) => { const v = clamp01((u - from) / (1 - from)); return L * (side > 0 ? 0.15 : 0.125) * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.62); };
  // One small split on each side, no more: a feather, not a torn thing.
  const splits = { 1: [0.66, 0.3], [-1]: [0.52, 0.3] };
  const edge = (u, side) => {
    const [at, deep] = splits[side], near = Math.max(0, 1 - Math.abs(u - at) / 0.02), w = wide(u, side) * (1 - deep * near), [x, y] = spine(u);
    return [x + w * 0.3, y + side * w];
  };
  const us = Array.from({ length: N + 1 }, (_, i) => from + ((1 - from) * i) / N);
  const half = (side, color, z) => {
    const shape = new THREE.Shape();
    shape.moveTo(...spine(from));
    for (const u of us) shape.lineTo(...edge(u, side));
    for (const u of [...us].reverse()) shape.lineTo(...spine(u));
    const m = flat(new THREE.ShapeGeometry(shape), color);
    m.position.z = z;
    return m;
  };
  g.add(half(1, '#3f8ff0', 0), half(-1, '#2468cc', 0));
  const lines = [];
  for (let i = 0; i < 11; i += 1) for (const side of [-1, 1]) {
    const u = from + 0.05 + i * 0.06, [x, y] = spine(u), w = wide(u, side) * 0.82;
    lines.push(stick([x, y, 0.003], [x + w * 0.6, y + side * w, 0.003], 0.0016, side > 0 ? '#8cc0ff' : '#5b98ec', 3));
  }
  // The quill, bare and thick at its foot, runs on up the middle.
  for (let i = 0; i < 10; i += 1) lines.push(stick([...spine(i * 0.095), 0.008], [...spine((i + 1) * 0.095), 0.008], 0.011 - i * 0.0008, i < 3 ? '#a4631c' : '#ffe3a6', 6));
  g.add(made(lines, { cast: false }));
  return g;
}
/** How the feather rests in its pan: the quill down in the bowl, the tip standing up out of it. */
const REST = { x: -0.09, y: 0.125, turn: 0.4 };

/** The clear jug with four marks, a handle and a lip. Its water stands at `fill` (0 to 1). */
function jug() {
  const g = new THREE.Group(), { high, full, r } = JUG;
  const clear = (opacity) => new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r, high, 40, 1, true), clear(0.2));
  wall.position.y = high / 2;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.025, 40), clear(0.75));
  foot.position.y = 0.0125;
  const lines = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.009, 8, 44), lines);
  lip.rotation.x = HALF; lip.position.y = high;
  const base = lip.clone(); base.scale.setScalar(0.98); base.position.y = 0.012;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.017, 10, 26, Math.PI), new THREE.MeshStandardMaterial({ color: '#8ccbe8', roughness: 0.3 }));
  // On the right and a little behind: the girl and the numbers are on the left.
  handle.rotation.set(0, 0.2, -HALF, 'YXZ'); handle.position.set(r * 1.06 * Math.cos(0.2), high * 0.56, -r * 1.06 * Math.sin(0.2));
  const water = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.965, r * 0.955, 1, 36), new THREE.MeshStandardMaterial({ color: '#1b86ec', roughness: 0.25, transparent: true, opacity: 0.88, emissive: '#1c74d8', emissiveIntensity: 0.3 }));
  water.geometry.translate(0, 0.5, 0); water.position.y = 0.026;
  const skin = flat(new THREE.CircleGeometry(r * 0.965, 36), '#8fd0ff');
  skin.rotation.x = -HALF;
  g.add(water, skin, foot, wall, base, lip, handle);
  const marks = [1, 2, 3, 4].map((n) => {
    const y = 0.026 + (full * n) / 4;
    const m = flat(new THREE.CylinderGeometry(r * 1.035, r * 1.035, 0.011, 24, 1, true, -0.75, 1.5), '#1d3f73');
    m.position.y = y;
    g.add(m);
    return y;
  });
  for (const m of [wall, foot, lip, base, water, handle]) { m.userData.castShadow = false; m.userData.receiveShadow = false; }
  water.renderOrder = 2; skin.renderOrder = 3; foot.renderOrder = 4; wall.renderOrder = 5; lip.renderOrder = 6;
  const fill = (k) => { water.visible = skin.visible = k > 0.004; water.scale.y = Math.max(0.001, k * full); skin.position.y = 0.028 + k * full; };
  fill(0);
  return { group: g, fill, marks };
}
/** A cup of water. Its place is the middle of its foot. */
function cup() {
  const g = new THREE.Group(), { high, r } = CUP;
  g.add(made([
    spun([[0, 0.012], [r * 0.78, 0.012], [r * 0.98, high], [r * 1.07, high], [r * 0.86, 0], [0, 0]], 0, 0, 0, '#ff9d2e', {}, [0.88, 1.06], 30),
    part(new THREE.TorusGeometry(r * 1.02, 0.008, 7, 30), 0, high, 0, '#fff1d6', { rx: HALF }),
  ], { material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }) }));
  const water = flat(new THREE.CircleGeometry(r * 0.94, 26), '#58b6fb');
  water.rotation.x = -HALF; water.position.y = high * 0.88;
  g.add(water);
  return { group: g, water };
}

/* ---------------------------------------------------------- the people -- */

const INK = '#2a1a14', SKIN = '#e3a878';
const UP = new THREE.Vector3(0, 1, 0);

function face(head, R, hu, { bindi = false } = {}) {
  const f = {}, zAt = (x, y) => Math.sqrt(Math.max(0.0001, R * R - x * x - y * y));
  const piece = (parts) => { const m = made(parts, { cast: false }); head.add(m); return m; };
  const ex = 0.35 * R, ey = 0.06 * R, ez = zAt(ex, ey);
  f.open = new THREE.Group();
  f.open.add(made([-1, 1].map((s) => ball(0.19 * R, s * ex, hu + ey, ez - 0.07 * R, '#ffffff', { sz: 0.55 })), { cast: false }));
  f.middles = made([-1, 1].flatMap((s) => [
    ball(0.118 * R, s * ex * 0.97, hu + ey - 0.01 * R, ez + 0.022 * R, '#1c1410', { sz: 0.55 }),
    ball(0.04 * R, s * ex * 0.97 + 0.04 * R, hu + ey + 0.04 * R, ez + 0.075 * R, '#ffffff'),
  ]), { cast: false });
  f.open.add(f.middles);
  f.open.add(made([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.17 * R, 0.02 * R, 5, 12, Math.PI * 0.56), matrix: place(s * ex, hu + ey + 0.15 * R, zAt(ex, ey + 0.3 * R) + 0.004, { rz: Math.PI * 0.22 }), color: INK })), { cast: false }));
  head.add(f.open);
  const arc = (s, turn, lift) => ({ geometry: new THREE.TorusGeometry(0.13 * R, 0.032 * R, 6, 16, Math.PI), matrix: place(s * ex, hu + ey + lift, ez + 0.02 * R, { rz: turn }), color: INK });
  f.shut = piece([-1, 1].map((s) => arc(s, Math.PI, 0.04 * R)));
  f.happy = piece([-1, 1].map((s) => arc(s, 0, -0.05 * R)));
  const my = -0.34 * R, mz = zAt(0, my) + 0.012 * R;
  f.smile = piece([{ geometry: new THREE.TorusGeometry(0.2 * R, 0.034 * R, 6, 20, Math.PI), matrix: place(0, hu + my + 0.06 * R, mz - 0.01 * R, { rz: Math.PI }), color: '#8a2a1e' }]);
  f.laugh = piece([
    { geometry: new THREE.CircleGeometry(0.25 * R, 22, Math.PI, Math.PI), matrix: place(0, hu + my + 0.07 * R, mz), color: '#5a1612' },
    { geometry: new THREE.CircleGeometry(0.13 * R, 16, Math.PI, Math.PI), matrix: place(0, hu + my - 0.09 * R, mz + 0.004, { sy: 0.55 }), color: '#f0707c' },
  ]);
  const cx = 0.6 * R, cy = -0.24 * R;
  piece([-1, 1].map((s) => ball(0.11 * R, s * cx, hu + cy, zAt(cx, cy) - 0.055 * R, '#f08a78', { sz: 0.4 })));
  if (bindi) piece([ball(0.05 * R, 0, hu + 0.44 * R, zAt(0, 0.44 * R) - 0.012 * R, '#d0102a', { sz: 0.5 })]);
  f.reach = 0.07 * R;
  return f;
}
function look(who, eyes, mouth) {
  const f = who.face;
  f.open.visible = eyes === 'open'; f.shut.visible = eyes === 'shut'; f.happy.visible = eyes === 'happy';
  f.smile.visible = mouth === 'smile'; f.laugh.visible = mouth === 'laugh';
}

/**
 * A hand spread wide, lying flat and facing the class with its fingers down:
 * from the tip of the thumb to the tip of the little finger it is `wide`.
 * Its place is the wrist.
 */
function spread(wide, bangles = false, { color = SKIN, wrist = true } = {}) {
  const h = wide / 2, y = -h * 0.42, parts = [ball(h * 0.4, 0, y, 0, color, { sx: 1, sy: 1.02, sz: 0.42 })];
  if (wrist) parts.push(cyl(h * 0.2, h * 0.24, h * 0.4, 0, -h * 0.1, 0, color, {}, undefined, 14));
  // Thumb, first, middle, ring, little: where each begins and where its tip is.
  const r = h * 0.105;
  for (const [x0, y0, x1, y1, k] of [[-0.25, -0.3, -1 + 0.115, -0.42, 1.15], [-0.24, -0.6, -0.56, -1.0, 1], [-0.07, -0.68, -0.13, -1.13, 1.04], [0.11, -0.66, 0.32, -1.06, 1], [0.26, -0.5, 1 - 0.1, -0.62, 0.95]]) parts.push(stick([x0 * h, y0 * h, 0], [x1 * h, y1 * h, 0], r * k, color, 10));
  if (bangles) for (const [i, c] of [[0, GOLD], [1, '#e2352b'], [2, GOLD]]) parts.push(ring(h * 0.25, h * 0.035, 0, h * (0.02 + i * 0.08), 0, c, { rx: HALF }));
  return made(parts);
}

/**
 * A whole open hand, fingers down, `wide` from the tip of the thumb to the tip
 * of the little finger and nearly as tall: wrist, broad palm, five fingers.
 * Its place is the top of the wrist.
 */
function openHand(wide, color = SKIN) {
  const h = wide / 2, bone = (x0, y0, x1, y1, r) => stick([x0 * h, y0 * h, 0], [x1 * h, y1 * h, 0], r * h, color, 12);
  const g = made([
    cyl(0.23 * h, 0.27 * h, 0.42 * h, 0, -0.21 * h, 0, color, {}, undefined, 16),
    // The palm: four broad bones side by side, and the soft foot of the thumb.
    bone(-0.12, -0.5, -0.27, -0.98, 0.18), bone(-0.04, -0.5, -0.08, -1.04, 0.18), bone(0.05, -0.5, 0.12, -1.02, 0.18), bone(0.14, -0.52, 0.29, -0.93, 0.17), bone(-0.14, -0.5, -0.38, -0.72, 0.17),
    // Thumb, first, middle, ring, little.
    bone(-0.38, -0.7, -0.86, -0.92, 0.135), bone(-0.31, -1.05, -0.55, -1.62, 0.115), bone(-0.09, -1.1, -0.13, -1.76, 0.12), bone(0.14, -1.08, 0.32, -1.66, 0.115), bone(0.34, -0.96, 0.895, -1.26, 0.105),
  ]);
  g.geometry.scale(1, 1, 0.55);
  return g;
}

/** One span as a block, `wide` long: the pink of the table's marks, with the print of a spread hand on it that reaches from end to end. It stands on its place. */
function spanBlock(wide, high = 0.23) {
  const g = new THREE.Group(), print = spread(wide - 0.02, false, { color: '#fff6ea', wrist: false });
  g.add(made([part(rounded(wide, high, 0.035, 0.05), 0, high / 2, 0, PINKS[0])]));
  print.rotation.z = Math.PI; print.scale.z = 0.25; print.position.set(0, 0.022, 0.027);
  print.userData.castShadow = false;
  g.add(print);
  return g;
}

/** The girl in her frock, with legs that walk; or (`kid: false`) her mother in a sari. Heights are from her own feet. */
function person({ kid = true, dress, sleeve, sash }) {
  const hair = '#2b1a14', skin = SKIN;
  const m = kid
    ? { hip: 0.42, shoulder: 0.9, sx: 0.15, neck: 0.975, R: 0.185, L: 0.25, arm: 0.041, hand: 0.056 }
    : { hip: 0.8, shoulder: 1.17, sx: 0.2, neck: 1.262, R: 0.2, L: 0.33, arm: 0.046, hand: 0.064 };
  const group = new THREE.Group(), torso = new THREE.Group();
  torso.position.y = m.hip;
  group.add(torso);
  const Y = (y) => y - m.hip;
  const outline = kid
    ? [[0, 0.36], [0.24, 0.36], [0.245, 0.38], [0.175, 0.68], [0.15, 0.78], [0.155, 0.86], [0.13, 0.92], [0.08, 0.955], [0.06, 0.97]]
    : [[0.26, 0], [0.25, 0.45], [0.2, 0.86], [0.185, 0.96], [0.2, 1.06], [0.2, 1.13], [0.17, 1.19], [0.1, 1.235], [0.07, 1.25]];
  const body = [spun(outline.map(([r, y]) => [r, Y(y)]), 0, 0, 0, dress, {}, [0.88, 1.05]), cyl(m.R * 0.3, m.R * 0.34, 0.07, 0, Y(m.neck), 0, skin)];
  if (kid) {
    body.push(ring(0.082, 0.022, 0, Y(0.95), 0, '#ffffff', { rx: HALF }), ring(0.241, 0.013, 0, Y(0.385), 0, '#ffffff', { rx: HALF }), ring(0.157, 0.015, 0, Y(0.735), 0, '#ffffff', { rx: HALF }));
  } else {
    const rz = 0.6, cy = Y(1.03), band = (r, h, y, x, c) => part(new THREE.CylinderGeometry(r, r, h, 32, 1, true), x, y, 0, c, { rz });
    body.push(band(0.212, 0.11, cy, 0, sash));
    for (const s of [-1, 1]) body.push(band(0.2135, 0.016, cy + Math.cos(rz) * 0.055 * s, -Math.sin(rz) * 0.055 * s, GOLD));
    body.push(ring(0.09, 0.011, 0, Y(1.23), 0.012, GOLD, { rx: HALF }));
  }
  torso.add(made(body));

  const head = new THREE.Group();
  head.position.y = Y(m.neck);
  const R = m.R, hu = R * 0.93;
  const top = [ball(R, 0, hu, 0, skin, {}, [0.9, 1.04]), ball(R * 1.045, 0, hu + R * 0.1, -R * 0.17, hair), ball(R * 0.07, 0, hu - R * 0.1, R * 0.99, '#cf9264')];
  if (kid) {
    for (const s of [-1, 1]) top.push(ball(R * 0.4, s * R * 1.2, hu + R * 0.5, -R * 0.1, hair), ball(R * 0.15, s * R * 0.95, hu + R * 0.62, -R * 0.02, '#3d8fe0'));
    top.push(ball(R * 0.52, 0, hu + R * 0.66, R * 0.56, hair, { sx: 1.35, sy: 0.42, sz: 0.62 }));
  } else {
    top.push(ball(R * 0.46, 0, hu + R * 0.25, -R * 1.08, hair));
    for (const s of [-1, 1]) top.push(ball(R * 0.075, s * R * 1.03, hu - R * 0.3, R * 0.12, GOLD));
  }
  head.add(made(top));
  torso.add(head);

  const arms = [-1, 1].map(() => {
    const up = made([
      ball(m.arm * 1.4, 0, 0, 0, sleeve), cyl(m.arm * 1.14, m.arm * 1.34, m.L * 0.5, 0, m.L * 0.25, 0, sleeve, {}, undefined, 12),
      cyl(m.arm, m.arm * 1.04, m.L * 0.5, 0, m.L * 0.75, 0, skin, {}, undefined, 12), ball(m.arm * 1.02, 0, m.L, 0, skin),
    ]);
    const fore = made([cyl(m.arm * 0.84, m.arm, m.L, 0, m.L / 2, 0, skin, {}, undefined, 12), ...(kid ? [] : [0.78, 0.87].map((at) => ring(m.arm * 0.98, 0.009, 0, m.L * at, 0, GOLD, { rx: HALF })))]);
    const fist = made([ball(m.hand, 0, 0, 0, skin)]);
    torso.add(up, fore, fist);
    return { up, fore, fist };
  });
  const legs = kid ? [-1, 1].map((s) => {
    const leg = made([cyl(0.04, 0.046, 1, 0, -0.5, 0, skin, {}, undefined, 12)]);
    const half = FOOT / KID / 2;
    const shoe = made([
      ball(1, 0, 0.042, 0, '#3d8fe0', { sx: 0.062, sy: 0.05, sz: half }),
      ball(1, 0, 0.018, 0, '#ffffff', { sx: 0.064, sy: 0.022, sz: half }),
      cyl(0.047, 0.05, 0.05, 0, 0.09, -half * 0.45, '#ffffff', {}, undefined, 12),
    ]);
    // For the step on the mat her shoes are off: the prints have toes.
    const bare = made([
      ball(1, 0, 0.034, -half * 0.42, skin, { sx: 0.046, sy: 0.04, sz: half * 0.5 }), ball(1, 0, 0.026, half * 0.2, skin, { sx: 0.06, sy: 0.028, sz: half * 0.55 }), cyl(0.04, 0.042, 0.06, 0, 0.075, -half * 0.45, skin, {}, undefined, 12),
      ...[[-0.04, 0.8, 0.022], [-0.012, 0.86, 0.016], [0.013, 0.81, 0.015], [0.035, 0.73, 0.014], [0.054, 0.62, 0.013]].map(([x, z, r]) => ball(r, s * x, 0.018, half * z, skin)),
    ]);
    bare.visible = false;
    const both = new THREE.Group();
    both.rotation.order = 'ZYX'; // turned out first, then leaned to the slope
    bare.scale.setScalar((STEP - 0.022) / FOOT);
    both.add(shoe, bare);
    group.add(leg, both);
    return { leg, shoe: both, off: (yes) => { shoe.visible = !yes; bare.visible = yes; }, s, back: half * 0.45 };
  }) : [];
  return { group, torso, head, face: face(head, R, hu, { bindi: !kid }), arms, legs, S: [-1, 1].map((s) => new THREE.Vector3(s * m.sx, Y(m.shoulder), 0)), m, kid };
}

const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _h = new THREE.Vector3(), _w = new THREE.Vector3();
const _m = new THREE.Matrix4();
function aim(mesh, from, to, long) {
  mesh.position.copy(from);
  _d.subVectors(to, from);
  const l = _d.length();
  if (l < 1e-4) return;
  mesh.scale.set(1, l / long, 1);
  mesh.quaternion.setFromUnitVectors(UP, _d.normalize());
}
/** Put hand `i` (0: the picture's left, 1: its right) at a place measured from her own feet; the elbow finds its own. A far place stretches the arm a little. */
function arm(who, i, x, y, z) {
  const S = who.S[i], side = i ? 1 : -1;
  _v.set(x - S.x, y - who.m.hip - S.y, z - S.z);
  let far = _v.length();
  const L = Math.min(who.m.L * 1.45, Math.max(who.m.L, far / 1.99)), most = L * 1.995;
  if (far > most) { _v.multiplyScalar(most / far); far = most; }
  if (far < 0.03) { _v.set(0, -0.03, 0); far = 0.03; }
  _p.set(side * 0.8, -1, -0.5);
  _d.copy(_v).normalize();
  _p.addScaledVector(_d, -_p.dot(_d));
  if (_p.lengthSq() < 1e-6) _p.set(side, 0, 0);
  _p.normalize();
  _e.copy(S).addScaledVector(_v, 0.5).addScaledVector(_p, Math.sqrt(Math.max(0, L * L - (far * far) / 4)));
  _h.copy(S).add(_v);
  aim(who.arms[i].up, S, _e, who.m.L);
  aim(who.arms[i].fore, _e, _h, who.m.L);
  who.arms[i].fist.position.copy(_h);
}
/** Put hand `i` at a place on the stage. `k`: how far it has got there from where it is at rest. */
function reach(who, i, x, y, z, k = 1) {
  who.group.updateMatrix(); who.torso.updateMatrix();
  _m.multiplyMatrices(who.group.matrix, who.torso.matrix).invert();
  _w.set(x, y, z).applyMatrix4(_m);
  const s = i ? 1 : -1;
  arm(who, i, lerp(s * who.rest[0], _w.x, k), lerp(who.rest[1], _w.y + who.m.hip, k), lerp(who.rest[2], _w.z, k));
}
/** Put a shoe down: how far ahead of her it is, how high, and its leg from hip to ankle. `ahead` is along the way she faces; `roll` leans the shoe to a slope, `out` turns its toe outwards. */
function foot(who, i, ahead = 0, high = 0, apart = 0.075, roll = 0, out = 0) {
  const l = who.legs[i];
  l.shoe.rotation.set(0, l.s * out, roll);
  l.shoe.position.set(l.s * apart, high, ahead + 0.03);
  _e.set(l.s * Math.max(0.05, apart), who.torso.position.y - 0.02, 0);
  _h.set(l.s * apart, high + 0.07, ahead + 0.03 - l.back);
  l.leg.position.copy(_e);
  _d.subVectors(_e, _h);
  l.leg.scale.set(1, _d.length(), 1);
  l.leg.quaternion.setFromUnitVectors(UP, _d.normalize());
}

/* -------------------------------------------------------------- the play -- */

/** Where the three questions stand, and how big, on the first step and the last. */
const TRIO = [{ x: -0.57 }, { x: 0.45 }, { x: 1.23 }];
// The three questions stand over their things; the two on the right are nudged apart so they never read as one line.
const ASK = [-0.57, 0.38, 1.29];
/** How big the plank with its ruler is there, and where the girl stands. */
const SMALL = 0.66, ASIDE = -1.38;

AFRAME.registerComponent('naapkhel', {
  schema: {
    /** What happens on each step, in step order. */
    acts: { type: 'string', default: '' },
    /** The English name of each step, `|` between them. It stands at `sign`. */
    names: { type: 'string', default: '' },
    sign: { type: 'vec3', default: { x: -1.05, y: 2.31, z: -2.35 } },
    letters: { type: 'number', default: 0.19 },
    /** One act whose name stands elsewhere: the act, then how far to the right and how far up. */
    over: { type: 'string', default: '' },
  },

  init() {
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const add = (...all) => { root.add(...all); return all; };

    const disc = flat(new THREE.CircleGeometry(1.12, 72), '#f7fcfa');
    disc.position.set(0.12, 1.32, -2.75);
    add(disc, stand());
    this.shine = glow('#fff2b8'); this.shine.renderOrder = 1;
    this.beamGlow = glow('#ffc83d');
    add(this.shine, this.beamGlow);

    this.table = table(); this.highTable = table(HIGH);
    this.pink = strip(5, DEEP_PINKS, STRIP.y);
    this.blue = strip(3, BLUES, STRIP.y + STRIP.high + 0.012);
    // The print her hand leaves on the board above each mark, as wide as the mark: five hands, five spans.
    this.hands = this.pink.map((m, i) => {
      const h = openHand(SPAN - 0.012);
      h.material = new THREE.MeshBasicMaterial({ color: i % 2 ? '#f0689d' : '#e23a7c', toneMapped: false, fog: false });
      h.userData.castShadow = false;
      return h;
    });
    this.mat = mat();
    this.prints = Array.from({ length: 6 }, (_, i) => {
      return flat(footprint(STEP - 0.022), i % 2 ? '#ff8fb8' : '#e63e7e');
    });
    this.stepNumbers = Array.from({ length: 6 }, (_, i) => words(String(i + 1), 0.115, NUMBER, { depth: 0.08 }));
    this.plank = plank(); this.ruler = ruler(); this.smallRuler = ruler(true);
    this.scale = balance();
    this.melon = melon(); this.apples = Array.from({ length: 4 }, () => apple()); this.feather = feather();
    this.jug = jug(); this.cups = Array.from({ length: 4 }, () => cup());
    this.streams = [0, 1].map(() => {
      const s = flat(new THREE.CylinderGeometry(0.013, 0.017, 1, 10), '#58b6fb');
      s.geometry.translate(0, -0.5, 0);
      return s;
    });
    this.markNumbers = [1, 2, 3, 4].map((n) => words(String(n), 0.095, NUMBER, { depth: 0.08 }));
    this.icon = { span: spanBlock(0.32), foot: new THREE.Group() };
    // Two prints side by side, toes up, standing on their heels.
    for (const s of [-1, 1]) { const p = flat(footprint(), s < 0 ? '#ff7eab' : '#f4699c'); p.position.set(s * 0.095, FOOT / 2, 0); p.rotation.z = HALF; p.scale.y = s; this.icon.foot.add(p); }

    // The girl, her mother, and the spread hand of each.
    this.kid = person({ dress: '#ffb52e', sleeve: '#ffb52e' });
    this.mum = person({ kid: false, dress: '#e8487e', sleeve: '#b82c62', sash: '#f4688f' });
    this.kid.rest = [0.27, 0.56, 0.08]; this.mum.rest = [0.06, 0.86, 0.24];
    this.kid.palm = spread(SPAN - 0.012); this.mum.palm = spread(BIGSPAN - 0.012, true);
    this.kid.open = openHand(SPAN - 0.012);

    this.names = this.data.names.split('|').map((n) => words(n, this.data.letters));
    this.said = {
      five: words('5 SPANS', 0.21), six: words('6 STEPS', 0.19), metre: words('1 METRE', 0.135), cups: words('4 CUPS', 0.19),
      heavy: words('HEAVY', 0.135), light: words('LIGHT', 0.135), melon: words('MELON', 0.115), apples: words('4 APPLES', 0.115),
      long: stacked('HOW', 'LONG', 0.145), weight: stacked('HOW', 'HEAVY', 0.145), much: stacked('HOW', 'MUCH', 0.145),
    };
    this.counts = [1, 2, 3, 4].map((n) => words(String(n), 0.26, NUMBER));

    this.things = [this.table, this.highTable, ...this.pink, ...this.blue, ...this.hands, this.mat, ...this.prints, ...this.stepNumbers, this.plank, this.ruler, this.smallRuler, this.scale.group, this.melon, ...this.apples, this.feather,
      this.jug.group, ...this.cups.map((c) => c.group), ...this.streams, ...this.markNumbers, this.icon.span, this.icon.foot, this.mum.group, this.kid.palm, this.kid.open, this.mum.palm, ...this.names, ...Object.values(this.said), ...this.counts];
    add(...this.things, this.kid.group);
  },

  tick() {
    if (!showing(this.el)) return;
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1)), act = this.acts[index];
    const t = stepSeconds(), T = lessonSeconds();
    const cue = (CUES[spoken()] ?? CUES.en)[act];
    if (!cue) return;
    const { kid, mum, said, scale: sc } = this;

    // Everything put away; each act brings out what it needs.
    for (const g of this.things) { g.visible = false; g.scale.setScalar(1); g.rotation.set(0, 0, 0); }
    this.prints.forEach((p) => { p.rotation.x = MAT.slope - HALF; });
    this.shine.visible = this.beamGlow.visible = false;
    sc.wood.emissiveIntensity = 0; sc.tip(0);
    this.jug.fill(0);
    this.cups.forEach((c) => { c.water.visible = true; });

    for (const who of [kid, mum]) {
      who.group.rotation.set(0, 0, 0); who.torso.rotation.set(0, 0, 0); who.head.rotation.set(0, 0, 0);
      who.group.scale.setScalar(who.kid ? KID : MUM);
      who.torso.position.y = who.m.hip + 0.004 * Math.sin(T * 2 + (who.kid ? 0 : 1));
      who.face.middles.position.set(0, 0, 0);
      look(who, 'open', 'smile');
      for (const i of [0, 1]) { arm(who, i, (i ? 1 : -1) * who.rest[0], who.rest[1], who.rest[2]); who.arms[i].fist.visible = true; }
    }
    foot(kid, 0); foot(kid, 1);
    for (const l of kid.legs) l.off(act === 'steps');

    const { sign } = this.data;
    const [who, right, up] = this.data.over.split(' '), moved = who === act;
    put(this.names[index], sign.x + (moved ? +right : 0), sign.y + (moved ? +up : 0), sign.z, pop(t, act === 'hello' ? 1.6 : 0.15));

    this[`act_${act}`](t, cue, {
      stand: (who, x, z, y = TOP) => who.group.position.set(x, y, z),
      watch: (who, x, y) => {
        const dx = x - who.group.position.x, dy = y - (who.group.position.y + (who.m.neck + who.m.R) * who.group.scale.x);
        who.face.middles.position.set(clamp(dx * 2) * who.face.reach, clamp(dy * 2) * who.face.reach * 0.75, 0);
        who.head.rotation.y = clamp(dx * 0.7) * 0.42; who.head.rotation.x = clamp(-dy * 0.7) * 0.22;
      },
      wave: (who, i, k) => {
        if (k <= 0) return;
        const s = i ? 1 : -1, r = who.rest, up = who.m.shoulder + who.m.L * 1.15;
        arm(who, i, lerp(s * r[0], s * (who.m.sx + 0.2) + 0.07 * Math.sin(t * 8), k), lerp(r[1], up, k), lerp(r[2], 0.1, k));
      },
      cheer: (who, at, wide = 0.42) => {
        const k = ramp(t, at, at + 0.35);
        if (k <= 0) return;
        look(who, 'happy', 'laugh');
        who.group.position.y += 0.07 * Math.abs(Math.sin((t - at) * 5)) * k * during(t, at, at + 2.6, 0.2);
        for (const i of [0, 1]) { const s = i ? 1 : -1, r = who.rest; arm(who, i, lerp(s * r[0], s * (wide + 0.03 * Math.sin(t * 9)), k), lerp(r[1], who.m.shoulder + who.m.L * 1.62, k), lerp(r[2], 0.08, k)); }
      },
    });
    if (kid.face.open.visible && T % 3.9 < 0.12) look(kid, 'shut', 'smile');
    if (mum.face.open.visible && (T + 1.7) % 4.3 < 0.12) look(mum, 'shut', 'smile');
  },

  light(x, y, size, k) {
    this.shine.visible = k > 0.01;
    this.shine.position.set(x, y, -2.7); this.shine.scale.set(size, size, 1); this.shine.material.opacity = 0.85 * clamp01(k);
  },

  /** The three questions in small: a plank with its ruler, the balance, the jug and a cup. `at`: when each comes; `lit`: how much each is lit now. */
  trio(t, at, lit) {
    const s = SMALL, z = -1.74, up = (i) => 0.035 * lit[i];
    const k = at.map((a) => pop(t, a));
    this.plank.position.set(TRIO[0].x, TOP + PLANK.ruler * s + up(0), z);
    put(this.plank, TRIO[0].x, TOP + PLANK.ruler * s + up(0), z, k[0] * s);
    put(this.smallRuler, TRIO[0].x, TOP + up(0), z, k[0] * s);
    put(sc0(this), TRIO[1].x, TOP + up(1), z, k[1] * 0.5);
    this.scale.tip(k[1] * (0.85 + 0.12 * Math.sin(t * 2.2)));
    this.onPan(this.melon, 0, 0, 0, 1.35, k[1]);
    this.onPan(this.feather, 1, REST.x, REST.y, 1, k[1]);
    this.feather.rotation.set(-0.15, 0, REST.turn);
    put(this.jug.group, TRIO[2].x, TOP + up(2), z, k[2] * 0.8);
    put(this.cups[0].group, TRIO[2].x + 0.3, TOP + up(2), z + 0.06, k[2] * 0.68);
    this.jug.fill(0.75);
    const best = lit.indexOf(Math.max(...lit));
    this.light(TRIO[best].x * 1.5, 1.15, 1.7, lit[best]);
  },
  /** Lay a thing in a pan of the balance: `side` 0 left, 1 right; `k` its size against the balance's own. */
  onPan(thing, side, x, y, k = 1, seen = 1) {
    const g = this.scale.group, p = this.scale.pans[side].position, s = g.scale.x;
    put(thing, g.position.x + (p.x + x) * s, g.position.y + (p.y + 0.008 + y) * s, g.position.z + p.z * s, seen > 0 ? k * s : 0);
  },

  act_hello(t, cue, { stand: at, watch, wave }) {
    const { kid } = this, a = cue.ask, over = ramp(t, a[0] - 0.9, a[0] - 0.2);
    at(kid, lerp(-0.05, ASIDE, over), lerp(-1.85, -1.95, over));
    walk(kid, t, during(t, a[0] - 0.9, a[0] - 0.2, 0.15), -1);
    wave(kid, 0, during(t, 0.25, a[0] - 1.0, 0.3));
    if (t < 1.3) look(kid, 'happy', 'laugh');
    const lit = a.map((s, i) => during(t, s, (a[i + 1] ?? s + 1.6) + 0.1, 0.25));
    this.trio(t, a, lit);
    const now = a.findLastIndex((s) => t > s);
    if (now >= 0) { watch(kid, TRIO[now].x, 1.0); reach(kid, 1, ASIDE + 0.42, 1.22, -1.75, ramp(t, a[0], a[0] + 0.4)); }
    [this.said.long, this.said.weight, this.said.much].forEach((w, i) => put(w, ASK[i], 1.43, -1.8, pop(t, a[i] + 0.2)));
  },

  act_span(t, cue, { stand: at, watch, cheer }) {
    const { kid } = this, c = cue.count, y = HIGH.top - 0.002, z = TABLE.front + 0.03;
    this.highTable.visible = true;
    // Where the hand is: held up and shown, then on span 1, 2, 3, 4, 5.
    const spot = (i) => -TABLE.long / 2 + SPAN * (i + 0.5);
    let x = spot(0), lift = 0;
    for (let i = 1; i < 5; i += 1) { const go = Math.min(0.3, (c[i] - c[i - 1]) * 0.75), u = clamp01((t - (c[i] - go)) / go); x = lerp(x, spot(i), smooth(u)); lift += Math.sin(Math.PI * u) * 0.045; }
    const down = ramp(t, c[0] - 0.4, c[0]), off = ramp(t, c[4] + 0.55, c[4] + 0.95);
    const shown = ramp(t, 0.5, 0.95);
    at(kid, x + 0.2, -1.97);
    kid.torso.rotation.x = 0.2 * down * (1 - off);
    const hx = lerp(x + 0.02, x, down), hy = lerp(1.62, y + lift, down), hz = lerp(-1.62, z, down);
    if (off < 1) {
      // Fingers up while she shows it, fingers down on the table.
      const w = 0.24 * Math.sin(t * 5) * during(t, 0.9, c[0] - 0.6, 0.3) * 0.5;
      kid.open.rotation.z = Math.PI * (1 - down) + w;
      const palm = shown * (1 - off);
      put(kid.open, hx - 0.1 * (1 - down), hy - 0.2 * (1 - down), hz, palm > 0.05 ? palm : 0);
      reach(kid, 0, hx - 0.1 * (1 - down), hy - 0.2 * (1 - down) + 0.01 * down, hz - 0.02, shown * (1 - off));
      kid.arms[0].fist.visible = palm < 0.3;
    }
    if (t < c[0] - 0.3) watch(kid, lerp(kid.group.position.x, hx, shown), 1.5); else watch(kid, x, 1.0);
    this.pink.forEach((m, i) => showMark(m, pop(t, c[i], 0.25), hop(t, cue.told + i * 0.08, 0.016, 0.4), HIGH.strip));
    this.hands.forEach((h, i) => { h.visible = t > c[i]; h.position.set(spot(i), HIGH.top - 0.002, TABLE.front + 0.001); h.scale.set(1, 1, 0.03); });
    cheer(kid, cue.told + 0.2);
    put(this.said.five, -0.2, 1.3, -1.95, pop(t, cue.told));
  },

  act_steps(t, cue, { stand: at, watch, cheer }) {
    const { kid } = this, c = cue.count, z = MAT.z;
    this.mat.visible = true;
    const toe = (i) => MAT.x0 + STEP * (i + 0.5);            // the middle of foot number i on the mat (its number stands in front of it, nearer the class, so a little closer to the middle)
    // Before the mat she stands on the same slope's edge. Shoe 1 takes steps 0, 2, 4 and shoe 0 takes 1, 3, 5; both start just behind the mat.
    const shoe = [toe(-1) + 0.07, toe(-1)], up = [0, 0];
    c.forEach((s, i) => {
      const who = i % 2 ? 0 : 1, from = c[i - 1] ?? s - 0.5, go = Math.min(0.42, (s - from) * 0.9), u = clamp01((t - (s - go)) / go);
      if (u <= 0) return;
      shoe[who] = lerp(shoe[who], toe(i), smooth(u)); up[who] += Math.sin(Math.PI * u) * 0.09;
    });
    // Afterwards she hops off the far end and turns to the class.
    const away = ramp(t, c[5] + 0.45, c[5] + 0.95), turn = HALF * (1 - ramp(t, c[5] + 0.5, c[5] + 1.0));
    const mid = (shoe[0] + shoe[1]) / 2, end = MAT.x0 + MAT.long + 0.42;
    // Behind the mat she is on the stand; on it, a little higher.
    const rise = (x) => (MATUP + 0.006 - TOP) * ramp(x, MAT.x0 - 0.12, MAT.x0 + 0.1), stood = TOP + rise(mid);
    at(kid, lerp(mid, end, away), z, lerp(stood, TOP, away) + 0.16 * Math.sin(Math.PI * away));
    kid.group.rotation.y = turn;
    const side = 1 - away;
    kid.torso.position.y -= 0.06 * side; // knees a little bent: she is watching her feet
    // Her shoes lean with the slope they stand on, and one is a little higher up it than the other.
    const on = (i) => ramp(shoe[i], MAT.x0 - 0.12, MAT.x0 + 0.1) * side, tilt = (i) => MAT.slope * on(i), lift = (i) => ((i ? 1 : -1) * ASTRIDE * Math.sin(MAT.slope) * on(i)) / KID;
    const apart = lerp(0.075, (ASTRIDE * Math.cos(MAT.slope)) / KID, side);
    foot(kid, 0, ((shoe[0] - mid) / KID) * side - 0.03 * side, (up[0] + (TOP + rise(shoe[0]) - stood) * side) / KID + lift(0), apart, tilt(0), SPLAY * on(0));
    foot(kid, 1, ((shoe[1] - mid) / KID) * side - 0.03 * side, (up[1] + (TOP + rise(shoe[1]) - stood) * side) / KID + lift(1), apart, tilt(1), SPLAY * on(1));
    // Arms out a little for balance, looking down at her feet, but with her face half to the class.
    if (away < 1) {
      kid.head.rotation.set(0.12 * side, -0.62 * side, 0);
      for (const i of [0, 1]) arm(kid, i, (i ? 1 : -1) * 0.38, 0.72 + 0.04 * Math.sin(t * 5 + i * 2), 0.05);
    } else watch(kid, 0, 1.0);
    c.forEach((s, i) => {
      const k = pop(t, s, 0.25), told = hop(t, cue.told + i * 0.07, 0.035, 0.4);
      const p = this.prints[i];
      // The far foot (1, 3, 5) and the near one (2, 4, 6): toes a little out, big toe on the inner side.
      const far = i % 2 ? -1 : 1, off = far * ASTRIDE;
      put(p, toe(i), MATUP + 0.006 + off * Math.sin(MAT.slope), z + 0.002 - off * Math.cos(MAT.slope), k);
      p.rotation.z = far * SPLAY; p.scale.y *= far * 1.28;
      put(this.stepNumbers[i], toe(i) * 0.885, TOP - 0.135 + told, STAND.front + 0.004, k);
    });
    cheer(kid, cue.told + 0.1);
    put(this.said.six, MAT.x0 + MAT.long / 2 + 0.15, 1.5, -1.95, pop(t, cue.told));
  },

  act_ruler(t, cue, { stand: at, watch }) {
    const { kid, mum } = this, { same, ruler: bring, metre } = cue;
    this.table.visible = true;
    const lifted = ramp(t, same + 0.75, same + 1.15), y = TABLE.top + 0.005, z = TABLE.front + 0.024;
    // Two hands side by side on the one table: a small span and a big one.
    const kx = -TABLE.long / 2 + SPAN * 1.5, mx = TABLE.long / 2 - BIGSPAN / 2;
    const gone = ramp(t, bring - 0.35, bring + 0.15), back = ramp(t, bring + 0.15, bring + 1.15);
    at(kid, lerp(kx + 0.02, -0.64, ramp(t, bring - 0.2, bring + 0.4)), -1.97);
    at(mum, lerp(mx, 1.75, gone) + (0.9 - 1.75) * back, -2.05);
    mum.group.visible = true;
    const on = ramp(t, 0.15, 0.55) * (1 - lifted);
    for (const [who, i, x, size] of [[kid, 1, kx, 1], [mum, 0, mx, 1]]) {
      const palm = who.palm;
      if (on > 0) {
        who.torso.rotation.x = 0.16 * on;
        put(palm, x, y + 0.12 * (1 - on), z, on * size);
        reach(who, i, x, y + 0.02 + 0.12 * (1 - on), z - 0.02, on);
        who.arms[i].fist.visible = on < 0.3;
        watch(who, x, 1.0);
      }
    }
    if (t > same && t < bring) { watch(kid, 0.4, 1.0); watch(mum, -0.3, 0.95); }
    this.pink.forEach((m) => showMark(m, 1 - ramp(t, bring - 0.3, bring), 0));
    this.blue.forEach((m, i) => showMark(m, pop(t, same + 0.95 + i * 0.16, 0.25) * (1 - ramp(t, bring - 0.3, bring)), 0));
    // The plank lands on the table; Mother slides the ruler in along it, end to end.
    const pk = pop(t, bring, 0.4), slide = ramp(t, bring + 0.35, bring + 1.15);
    put(this.plank, 0, TABLE.top, TABLE.front - 0.03, pk);
    if (t > bring + 0.15) put(this.ruler, lerp(1.6, 0, slide), TABLE.top - PLANK.ruler - 0.001, TABLE.front + 0.014, 1);
    if (t > bring) {
      const rest = ramp(t, bring + 0.1, bring + 0.5), py = TABLE.top + PLANK.high + 0.03;
      reach(kid, 0, -0.73, py, TABLE.front - 0.04, rest); reach(kid, 1, -0.5, py, TABLE.front - 0.04, rest);
      reach(mum, 1, lerp(1.6, 0, slide) + 0.7, TABLE.top - 0.03 + (PLANK.high + 0.06) * slide, TABLE.front + lerp(0.03, -0.04, slide), back);
      watch(kid, lerp(0.8, 0.1, slide), 1.0); watch(mum, 0, 1.0);
    }
    if (t > metre) { look(kid, 'happy', 'laugh'); look(mum, 'happy', 'smile'); this.light(0, 1.3, 2.3, ramp(t, metre, metre + 0.4)); }
    put(this.said.metre, 0.095, 1.5, -1.8, pop(t, metre));
  },

  act_balance(t, cue, { stand: at, watch }) {
    const { kid } = this, { melon: m, down, feather: f, up } = cue;
    put(this.scale.group, SCALE.x, TOP, SCALE.z, 1);
    const tilt = 0.7 * swing(t, down) + 0.3 * swing(t, up);
    this.scale.tip(tilt);
    at(kid, BESIDE.melon, -1.92);
    // She shows the balance; hugs the melon, which is heavy; and sets it on the pan.
    const have = pop(t, m, 0.4), set = ramp(t, down - 0.75, down - 0.1);
    const sag = 0.035 * Math.sin(t * 9) * during(t, m + 0.4, down - 0.8, 0.2);
    const pan = this.scale.pans[0].position, px = SCALE.x + pan.x, py = TOP + pan.y + 0.008;
    const hx = BESIDE.melon + 0.24, hy = 1.0 + sag, hz = -1.6;
    const x = lerp(hx, px, set), y = lerp(hy, py, set) + 0.12 * Math.sin(Math.PI * set), z = lerp(hz, SCALE.z + 0.035, set);
    put(this.melon, x, y, z, have);
    const hold = ramp(t, m, m + 0.3) * (1 - ramp(t, down, down + 0.35));
    kid.torso.rotation.z = -0.08 * hold; kid.group.rotation.y = 0.5 * hold;
    if (hold > 0) { reach(kid, 0, x - 0.15, y + 0.1, z + 0.06, hold); reach(kid, 1, x + 0.1, y + 0.03, z + 0.13, hold); } else reach(kid, 1, BESIDE.melon + 0.4, 1.4, -1.85, during(t, 0.3, m - 0.1, 0.3));
    watch(kid, t < m ? SCALE.x : t < f ? x : SCALE.x + SCALE.arm, t < m ? 1.6 : t < f ? y + 0.1 : 1.3);
    // The feather rocks down out of the air on to the other pan.
    const fall = clamp01((t - f) / (up - 0.25 - f)), q = this.scale.pans[1].position;
    if (t > f) {
      const free = 1 - smooth(fall * fall);
      put(this.feather, SCALE.x + q.x + REST.x + 0.17 * Math.sin((t - f) * 4.2) * free, lerp(1.95, TOP + q.y + REST.y, fall), SCALE.z + 0.06, pop(t, f, 0.3));
      this.feather.rotation.set(-0.15, 0, REST.turn * (1 - free) + 0.5 * Math.cos((t - f) * 4.2) * free);
    }
    put(this.said.heavy, SCALE.x - SCALE.arm + 0.1, 1.77, SCALE.z, pop(t, down + 0.1));
    put(this.said.light, SCALE.x + SCALE.arm + 0.06, 2.07, SCALE.z, pop(t, up + 0.1));
    if (t > up + 0.5) look(kid, 'happy', 'laugh');
  },

  act_weigh(t, cue, { stand: at, watch, cheer }) {
    const { kid } = this, c = cue.count;
    put(this.scale.group, SCALE.x, TOP, SCALE.z, 1);
    // Each apple brings its pan a step down; after the fourth the beam comes slowly level, and is level at the word.
    let tilt = 1;
    c.forEach((s, i) => { tilt -= (i === 3 ? 0.1 : 0.22) * ramp(t, s, s + 0.22); });
    tilt -= 0.24 * ramp(t, c[3] + 0.22, cue.level + 0.1);
    tilt += 0.05 * Math.sin((t - cue.level - 0.1) * 7) * Math.exp(-(t - cue.level - 0.1) * 2.6) * (t > cue.level + 0.1 ? 1 : 0);
    this.scale.tip(tilt);
    this.onPan(this.melon, 0, 0, hop(t, cue.equal, 0.06, 0.45));
    // The feather blows away; she goes round behind to the apples.
    const blow = ramp(t, 0.2, 1.5), q = this.scale.pans[1].position;
    if (blow < 1) { put(this.feather, SCALE.x + q.x + REST.x + blow * 1.1, TOP + q.y + REST.y + blow * 0.75, SCALE.z + 0.06, 1 - ramp(t, 1.0, 1.5)); this.feather.rotation.set(-0.15, 0, REST.turn + 1.2 * blow); }
    const cross = ramp(t, 0.1, 1.3);
    at(kid, lerp(BESIDE.melon, BESIDE.apples, cross), lerp(-1.92, BESIDE.back, cross) - 0.36 * Math.sin(Math.PI * cross));
    walk(kid, t, during(t, 0.1, 1.3, 0.15), 1);
    let hand = null;
    this.apples.forEach((a, i) => {
      const x0 = 0.58 + i * 0.185, y0 = TOP, z0 = -1.63, k = pop(t, 0.9 + i * 0.12);
      const go = 0.38, u = clamp01((t - (c[i] - go)) / go), e = smooth(u);
      // Side by side, the far one first, so no apple passes over one that lies there.
      const dx = (i - 1.5) * ROW, x1 = SCALE.x + q.x + dx, y1 = TOP + q.y + (i % 3 ? 0.026 : 0.034) + hop(t, cue.equal + 0.15 + i * 0.09, 0.05, 0.4), z1 = SCALE.z + 0.05;
      // Up in front of the pan first, then in over its rim: never through it.
      put(a, lerp(x0, x1, e), lerp(y0, y1, Math.sqrt(e)) + 0.2 * Math.sin(Math.PI * e), lerp(z0, z1, e * e) + 0.3 * Math.sin(Math.PI * Math.sqrt(e)), k);
      if (t > c[i] - go && t < c[i] + 0.12) hand = a.position;
    });
    const busy = during(t, c[0] - 0.5, c[3] + 0.35, 0.25);
    if (busy > 0) { const p = hand ?? this.apples[3].position; const k = (hand ? 1 : 0.8) * busy; reach(kid, 0, lerp(1.16, p.x + 0.14, 0.75), lerp(1.2, p.y + 0.12, 0.7), p.z + 0.02, k); }
    if (cross >= 1) watch(kid, SCALE.x + SCALE.arm, 1.0);
    // The number of apples, over their pan.
    this.counts.forEach((n, i) => { const until = c[i + 1] ?? cue.equal; if (t >= c[i] && t < until) put(n, SCALE.x + SCALE.arm, 1.93, SCALE.z, pop(t, c[i], 0.22)); });
    const level = ramp(t, cue.level - 0.1, cue.level + 0.3);
    this.scale.wood.emissiveIntensity = level * (0.42 + 0.16 * Math.sin(t * 4));
    this.beamGlow.visible = level > 0; this.beamGlow.position.set(SCALE.x, TOP + SCALE.pivot, SCALE.z - 0.12); this.beamGlow.scale.set(1.75, 0.5, 1); this.beamGlow.material.opacity = 0.75 * level;
    put(this.said.melon, SCALE.x - SCALE.arm - 0.64, 1.14, SCALE.z, pop(t, cue.equal));
    put(this.said.apples, SCALE.x + SCALE.arm - 0.04, 1.9, SCALE.z, pop(t, cue.equal + 0.1));
    cheer(kid, cue.level, 0.34);
  },

  act_cups(t, cue, { stand: at, watch, cheer }) {
    const { kid } = this, c = cue.count;
    // She stands well to the left of the jug, half turned to it; her cups wait on her other side.
    const free = ramp(t, cue.told - 0.25, cue.told + 0.1);
    at(kid, JUG.x - 0.72, -1.98);
    kid.group.rotation.y = 0.6 * ramp(t, cue.fill - 0.2, cue.fill + 0.3) * (1 - free);
    put(this.jug.group, JUG.x, TOP, JUG.z, 1);
    const pour = [0, 1].map((h) => Math.min(0.42, (c[h + 2] - c[h]) * 0.45));
    const mouth = TOP + JUG.high;
    let level = 0;
    const hands = [null, null];
    this.cups.forEach((one, i) => {
      // Cups 1 and 3 are poured by the near hand (0), 2 and 4 by the far one (1), a little higher and behind.
      const h = i % 2, P = pour[h], x0 = JUG.x - 1.02 - [2, 3, 0, 1][i] * 0.255, z0 = JUG.z + 0.02;
      // A hand sets its first cup down before it takes the next one.
      const rest = Math.min(0.26, (c[h + 2] - c[h]) * 0.2), start = i < 2 ? cue.fill + 0.1 + h * 0.2 : c[i - 2] + P + rest, there = i < 2 ? cue.fill + 0.9 + h * 0.2 : c[i] - 0.06;
      const a = ramp(t, start, Math.max(start + 0.15, there)), tipIn = ramp(t, c[i] - 0.2, c[i] + 0.02), b = ramp(t, c[i] + P, c[i] + P + (i < 2 ? rest + 0.06 : 0.45));
      const out = tipIn * (1 - ramp(t, c[i] + P, c[i] + P + 0.2)), up = a * (1 - b);
      // Upright it waits just this side of the jug's mouth; tipped, its lip is over the mouth.
      const lx = JUG.x - 0.34 + 0.03 * out, ly = mouth + 0.075 + h * 0.25 + (0.14 - h * 0.14) * out, lz = JUG.z + (h ? -0.09 : 0.09);
      const g = one.group;
      put(g, lerp(x0, lx, up), lerp(TOP, ly, up), lerp(z0, lz, up), 1);
      g.position.z += 0.2 * Math.sin(Math.PI * up); // round in front of her, and below her face
      g.position.y += 0.16 * Math.sin(Math.PI * clamp01(up / 0.4)) - 0.2 * Math.sin(Math.PI * up) ** 3; // (first up over the other cups)
      g.rotation.z = -1.92 * out;
      one.water.visible = t < c[i] + P * 0.85;
      const flow = during(t, c[i] - 0.02, c[i] + P, 0.06);
      level += ramp(t, c[i], c[i] + P);
      if (flow > 0.02) {
        const st = this.streams[h], top = ly - 0.145, x = JUG.x - 0.08;
        st.visible = true; st.position.set(x, top, JUG.z + (h ? -0.06 : 0.06));
        st.scale.set(flow, Math.max(0.02, top - (TOP + 0.03 + (level / 4) * JUG.full)), flow);
      }
      _p.set(-CUP.r * 0.9, CUP.high * 0.45, 0).applyEuler(g.rotation).add(g.position);
      if (i < 2) { if (t > start) hands[h] = { at: _p.clone(), k: ramp(t, start, start + 0.3) }; }
      else if (t > start - 0.14) hands[h] = { at: hands[h].at.lerp(_p, ramp(t, start - 0.14, start + 0.02)), k: 1 - ramp(t, c[i] + P + 0.4, c[i] + P + 0.65) };
    });
    hands.forEach((o, h) => {
      if (!o) return;
      reach(kid, h, o.at.x, o.at.y, o.at.z, o.k);
    });
    this.jug.fill(level / 4);
    this.markNumbers.forEach((n, i) => put(n, JUG.x - JUG.r - 0.07, TOP + this.jug.marks[i] - 0.05, JUG.z + 0.05, pop(t, c[i], 0.25) * (1 + 0.3 * during(t, cue.told + i * 0.06, cue.told + 0.4 + i * 0.06, 0.15))));
    watch(kid, JUG.x, 1.25);
    if (t > c[3] + 0.8) cheer(kid, cue.told);
    this.light(JUG.x * 1.55, 1.1, 1.9, ramp(t, cue.told, cue.told + 0.4));
    put(this.said.cups, 1.36, 1.36, -2.05, pop(t, cue.told));
  },

  act_bye(t, cue, { stand: at, watch, cheer }) {
    const { kid } = this, { long, heavy, much, done } = cue;
    at(kid, ASIDE, -1.95);
    const lit = [during(t, long[0], heavy, 0.25), during(t, heavy, much, 0.25), during(t, much, done, 0.25)];
    if (t > done) lit.fill(ramp(t, done, done + 0.4) * 0.6);
    this.trio(t + 1, [0, 0.1, 0.2], lit);
    // Spans, steps and a ruler: a hand, a foot, the ruler, each as it is said.
    // A block one hand span long and two shoe prints stand on the plank, clear of each other and of the girl.
    const x = TRIO[0].x, y = TOP + (PLANK.high + PLANK.ruler) * SMALL, rule = hop(t, long[2], 0.05, 0.5), up = this.plank.position.y - (TOP + PLANK.ruler * SMALL) + rule;
    put(this.icon.span, x - 0.09, y + up, -1.72, pop(t, long[0]));
    put(this.icon.foot, x + 0.33, y + up + 0.006, -1.72, pop(t, long[1]) * 0.95);
    this.smallRuler.position.y += rule; this.plank.position.y += rule;
    [this.said.long, this.said.weight, this.said.much].forEach((w, i) => put(w, ASK[i], 1.43, -1.8, pop(t, [long[2] + 0.4, heavy + 0.5, much + 0.5][i])));
    const now = t < heavy ? 0 : t < much ? 1 : 2;
    if (t < done) { watch(kid, TRIO[now].x, 1.0); reach(kid, 1, ASIDE + 0.42, 1.22, -1.75, ramp(t, 0.1, 0.4)); }
    cheer(kid, done);
  },

  remove() { this.el.removeObject3D('mesh'); },
});

const clamp = (v) => Math.max(-1, Math.min(1, v));
const sc0 = (play) => play.scale.group;
/** Little steps while she goes from one place to another, turned the way she goes (`way` -1 to the picture's left, 1 to its right). */
function walk(who, t, k, way) {
  if (k <= 0) return;
  who.group.rotation.y = way * 0.95 * k;
  const p = t * 13;
  foot(who, 0, 0.13 * Math.sin(p) * k, Math.max(0, 0.06 * Math.cos(p)) * k);
  foot(who, 1, -0.13 * Math.sin(p) * k, Math.max(0, -0.06 * Math.cos(p)) * k);
}
