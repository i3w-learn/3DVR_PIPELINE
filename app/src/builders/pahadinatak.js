/**
 * "Jack and Jill" as a little play on one round toy hill
 * (tools/build/rhymejackjill.js). Nothing else is on the page.
 *
 *   pahadinatak   a smooth green hill seen from the side, a winding path of
 *                 pale stones up its left slope, a few flowers, a stone well
 *                 with a roof, a rope and a handle on its top; Jack and Jill
 *                 (pahadi-folk.js) and a red pail
 *
 * Each line of the rhyme is an act, and each act is told WHEN its words are
 * said (`words`: a table for each language, in seconds from the start of the
 * step), so the same acts are played a line at a time (steps 2 to 5), and
 * again, quicker, when the whole rhyme is said (step 7):
 *
 *   climb    up the path step by step, a rest halfway, on to the top
 *   fetch    the pail goes down the well, Jill winds it up full
 *   fall     Jack slips, the water flies, he rolls to the foot, holds his head
 *   after    Jill reaches out, slips and rolls after him; the pail comes last
 *            and lands on Jack's head like a hat
 *   up       they pull each other up, dust off, laugh, and dance round
 *
 * Every pose is worked out from the step's own clock (lesson-seconds.js) and
 * from nothing else: every headset shows the same moment, and Pause holds it.
 * Each act begins as the one before it ends, so nothing jumps between steps.
 *
 * Front and back: the child sits at 0 0 0 and looks along -z. The path runs
 * three metres off. A thing `d` away and `x` to the side is 437·x/d pixels
 * from the middle of the flat view.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { armTo, child, clap, curl, gaze, handAt, look, reachFor, rest, sit, stepTo, unmake, wave } from './pahadi-folk.js';
import { seeded } from './random.js';
import { mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp = (k, a, b) => (k < a ? a : k > b ? b : k);
const clamp01 = (k) => clamp(k, 0, 1);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`: eased, and straight. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
const line = (t, from, to) => clamp01((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased over `soft` seconds at each end. */
const during = (t, from, to, soft = 0.3) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Up and down again, once, between two moments. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));
/** Something that pops up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.2 * Math.sin(Math.PI * u)); };
/** Steady, but gently begun and ended (a tenth of the way at each end). */
const glide = (k) => { const c = clamp01(k), e = 0.14; const m = 1 / (1 - e); return c < e ? (m * c * c) / (2 * e) : c > 1 - e ? 1 - (m * (1 - c) * (1 - c)) / (2 * e) : m * (c - e / 2); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };
const V = new THREE.Vector3(), H1 = new THREE.Vector3(), H2 = new THREE.Vector3(), N = new THREE.Vector3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), ZERO = new THREE.Vector3(0, 0, 0);
const XAXIS = new THREE.Vector3(1, 0, 0), YAXIS = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------- where everything is -- */

/** The hill: its middle, half its width, the line of its ridge, how deep it is in front and behind. */
const HILL = { x: 0.05, half: 2.85, ridge: -3.5, front: 1.5, back: 1.0, slab: 0.2, rise: 1.43, foot: -1.5, brow: 0.62, far: 2.0, end: 3.15 };
/** Places along the path: the two at the foot (Jill's, then Jack's), Jack's and Jill's at the well. */
const LEFT = -2.16, RIGHT = -1.54, TOP = 0.74, HANDLE = 2.02;
const WELL = { x: 1.3, z: -3.2, r: 0.31, ring: 0.36, bar: 0.93 };
/** The stone Jack's foot slips on, and where the pail comes to rest behind it. */
const STONE = { x: 0.3, z: -2.94 };
const NOOK = { x: 0.1, z: -3.42 };
const FRONT = -2.68;

/** A slope with soft ends: 0 at 0, 1 at 1, straight between. */
const slope = (k) => { const c = clamp01(k), e = 0.2, m = 1 / (1 - e); return c < e ? (m * c * c) / (2 * e) : c > 1 - e ? 1 - (m * (1 - c) * (1 - c)) / (2 * e) : m * (c - e / 2); };
const edgeAt = (x) => (1 - Math.min(1, Math.abs((x - HILL.x) / HILL.half)) ** 2.8) ** (1 / 2.8);
const ridgeAt = (x) => HILL.slab * Math.min(1, edgeAt(x) * 1.6) + HILL.rise * slope((x - HILL.foot) / (HILL.brow - HILL.foot)) * (1 - smooth((x - HILL.far) / (HILL.end - HILL.far)));
/** How high the ground is at a place. */
function ground(x, z) {
  const e = edgeAt(x);
  if (e <= 0) return 0;
  const u = (z - HILL.ridge) / ((z > HILL.ridge ? HILL.front : HILL.back) * e);
  return ridgeAt(x) * Math.max(0, 1 - Math.abs(u) ** 2.2);
}
/** The middle of the winding path. */
const pathZ = (x) => -3.0 + 0.16 * Math.sin((x + 1.62) * 4.3) * smooth((x + 1.6) / 0.4) * smooth((0.75 - x) / 0.3);
function normalAt(x, z, out) {
  const d = 0.02;
  return out.set(ground(x - d, z) - ground(x + d, z), 2 * d, ground(x, z - d) - ground(x, z + d)).normalize();
}

/** The written lines: their middle, their rows, and how tall a capital is. */
const VERSE = { x: -1.98, y: 2.86, z: -3.0, tall: 0.235, row: 0.41, hindi: 2.11 };

const INK = '#23365f';
/** The lines, a row at a time; the key word stands between stars, in `ink`. */
const WRITTEN = {
  title: { rows: ['*Jack and Jill*'], hindi: 'जैक और जिल', ink: '#e2531f', side: '#8f2f0c' },
  climb: { rows: ['Jack and Jill', 'went up the *hill,*'], hindi: 'पहाड़ी', ink: '#e2531f', side: '#8f2f0c' },
  fetch: { rows: ['To fetch a', 'pail of *water.*'], hindi: 'पानी', ink: '#1766d8', side: '#0c3a80' },
  fall: { rows: ['Jack *fell down*', 'and broke his crown,'], hindi: 'गिर गया', ink: '#8432cc', side: '#481778' },
  after: { rows: ['And Jill came', '*tumbling* after.'], hindi: 'लुढ़कती', ink: '#dc2a82', side: '#7a1147' },
  up: { rows: ['Jack and Jill', 'are *fine!*'], hindi: 'ठीक हैं', ink: '#d96a00', side: '#874000' },
  bye: { rows: ['*Bye-bye!*'], hindi: 'टाटा', ink: '#e2531f', side: '#8f2f0c' },
};

const JACK = { leg: 0.4, torso: 0.35, head: 0.215, wide: 0.13, arm: 0.47, skin: '#e0a778', locks: '#2b1710', top: '#ffc21f', bottom: '#34407c', trim: '#ffffff', shoe: '#7a4326', seed: 0.7 };
const JILL = { leg: 0.38, torso: 0.36, head: 0.215, wide: 0.125, arm: 0.46, girl: true, skin: '#e6b183', locks: '#3a1c10', top: '#f0428c', trim: '#ffffff', ribbon: '#ffd21f', shoe: '#7a3fc4', seed: 2.3 };

/* --------------------------------------------------------------- the set -- */

const PLAIN = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, toneMapped: false });
function solid(parts, paint, shadow = true, takes = false) {
  const mesh = new THREE.Mesh(mergeParts(parts), paint);
  mesh.userData.castShadow = shadow; mesh.userData.receiveShadow = takes;
  return mesh;
}

/** The hill itself: rows of points from its front edge over the ridge to its back edge. */
function hillShape() {
  const ACROSS = 96, DEEP = 30, at = [], dye = [], index = [];
  const low = new THREE.Color('#57b145'), high = new THREE.Color('#86cf5c'), c = new THREE.Color();
  for (let i = 0; i <= ACROSS; i += 1) {
    // Closer together at the two ends, where the outline turns round.
    const x = HILL.x - HILL.half * 0.9999 * Math.cos((i / ACROSS) * Math.PI);
    for (let j = 0; j <= DEEP; j += 1) {
      const v = Math.sin(((j / DEEP) * 2 - 1) * Math.PI / 2);
      const z = HILL.ridge + v * edgeAt(x) * (v > 0 ? HILL.front : HILL.back), y = ground(x, z);
      at.push(x, y, z);
      c.copy(low).lerp(high, smooth(y / 1.6));
      dye.push(c.r, c.g, c.b);
      if (i < ACROSS && j < DEEP) { const a = i * (DEEP + 1) + j, b = a + DEEP + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(dye, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A thing laid on the ground at a place, tipped with the slope there. */
function lying(x, z, lift, ry, sx, sy, sz) {
  Q.setFromUnitVectors(YAXIS, normalAt(x, z, N)).multiply(Q2.setFromAxisAngle(YAXIS, ry));
  return new THREE.Matrix4().compose(new THREE.Vector3(x, ground(x, z) + lift, z), Q, new THREE.Vector3(sx, sy, sz));
}

function pathAndFlowers() {
  const parts = [], random = seeded(31);
  const pale = ['#f3e2ba', '#e6d0a2', '#eedaae'];
  let n = 0;
  for (let x = -1.36; x < 0.86; x += 0.158) {
    parts.push({ geometry: new THREE.SphereGeometry(1, 14, 8), matrix: lying(x, pathZ(x) + (n % 2 ? 0.05 : -0.05), 0.004, random() * 0.6 - 0.3, 0.088 + random() * 0.012, 0.026, 0.12 + random() * 0.02), color: pale[n % 3], shade: [0.86, 1.03] });
    n += 1;
  }
  // The stone at Jack's foot: rounder, greyer.
  parts.push({ geometry: new THREE.SphereGeometry(1, 14, 10), matrix: lying(STONE.x, STONE.z, 0.015, 0.4, 0.085, 0.06, 0.08), color: '#a3a9ba', shade: [0.75, 1.05] });
  const flowers = [
    [-0.72, -2.62, '#ff6f9f'], [-0.4, -2.5, '#ffd43a'], [0.12, -2.5, '#ffffff'], [0.42, -2.36, '#ff6f9f'], [0.86, -2.55, '#ffd43a'], [1.42, -2.42, '#ffffff'], [1.78, -2.58, '#ff6f9f'],
    [2.25, -2.74, '#ffd43a'], [-0.08, -2.3, '#ff6f9f'], [1.1, -2.28, '#ff6f9f'], [2.42, -3.05, '#ffffff'], [-2.55, -3.4, '#ffd43a'], [-1.3, -3.62, '#ffffff'],
  ];
  for (const [x, z, color] of flowers) {
    const y = ground(x, z), h = 0.1 + random() * 0.04, r = 0.03;
    parts.push({ geometry: new THREE.CylinderGeometry(0.007, 0.009, h, 6), matrix: place(x, y + h / 2, z), color: '#3f9a3c' });
    for (let i = 0; i < 5; i += 1) parts.push({ geometry: new THREE.SphereGeometry(r, 9, 6), matrix: place(x + Math.sin((i / 5) * TAU) * r * 1.05, y + h + Math.cos((i / 5) * TAU) * r * 1.05, z + 0.008, { sz: 0.45 }), color });
    parts.push({ geometry: new THREE.SphereGeometry(r * 0.72, 9, 6), matrix: place(x, y + h, z + 0.018, { sz: 0.6 }), color: color === '#ffd43a' ? '#f08a1c' : '#ffc21f' });
  }
  return parts;
}

/** The well: three rounds of stones, two posts, a little tiled roof; and, apart, the roller with its handle. */
function wellParts() {
  const { r, ring } = WELL, parts = [], grey = ['#b9c1d4', '#a5aec6', '#c8cede', '#b0b8cd'], random = seeded(8);
  const row = 0.135, rows = 5, foot = ring - rows * row;
  for (let k = 0; k < rows; k += 1) {
    const many = 11, wide = TAU / many;
    for (let i = 0; i < many; i += 1) {
      parts.push({ geometry: new THREE.CylinderGeometry(r, r * 1.02, row * 0.88, 4, 1, false, (i + (k % 2) / 2) * wide + 0.03, wide - 0.06), matrix: place(0, foot + (k + 0.5) * row, 0), color: grey[Math.floor(random() * 4)], shade: [0.9, 1.04] });
    }
  }
  parts.push({ geometry: new THREE.CylinderGeometry(r * 0.95, r * 0.95, rows * row, 24, 1, true), matrix: place(0, foot + (rows * row) / 2 - 0.01, 0), color: '#8f96aa' });
  parts.push({ geometry: new THREE.TorusGeometry(r * 0.97, 0.04, 10, 34), matrix: place(0, ring, 0, { rx: Math.PI / 2 }), color: '#d9deea', shade: [0.86, 1.03] });
  for (const s of [-1, 1]) parts.push({ geometry: new THREE.BoxGeometry(0.06, 1.36, 0.07), matrix: place(s * 0.345, 0.48, 0), color: '#b9753b', shade: [0.84, 1.05] });
  // The roof: two slopes meeting over the middle, its open end to us.
  const long = 0.56, tilt = 0.62;
  for (const s of [-1, 1]) {
    parts.push({ geometry: new THREE.BoxGeometry(long, 0.05, 0.62), matrix: place(s * (long / 2 - 0.02) * Math.cos(tilt), 1.36 - (long / 2 - 0.02) * Math.sin(tilt), 0, { rz: -s * tilt }), color: '#e4572e', shade: [0.86, 1.05] });
    for (const z of [0.315]) parts.push({ geometry: new THREE.BoxGeometry(long + 0.02, 0.065, 0.03), matrix: place(s * (long / 2 - 0.02) * Math.cos(tilt), 1.36 - (long / 2 - 0.02) * Math.sin(tilt), z, { rz: -s * tilt }), color: '#ffd9a8' });
  }
  return parts;
}
function rollerParts() {
  return [
    { geometry: new THREE.CylinderGeometry(0.04, 0.04, 0.78, 14), matrix: place(0.03, 0, 0, { rz: Math.PI / 2 }), color: '#8c5527' },
    { geometry: new THREE.CylinderGeometry(0.058, 0.058, 0.15, 14), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: '#f0dcae' },
    { geometry: new THREE.BoxGeometry(0.035, 0.2, 0.045), matrix: place(0.415, 0.075, 0), color: '#4d5468' },
    { geometry: new THREE.CylinderGeometry(0.026, 0.026, 0.17, 12), matrix: place(0.5, 0.15, 0, { rz: Math.PI / 2 }), color: '#e4572e' },
  ];
}

/** The pail: its foot at 0, its mouth up. Its water is a dome that stands a little over the brim, so it is seen from below too. */
const PAIL = { foot: 0.1, mouth: 0.138, tall: 0.24, bow: 0.13 };
function makePail(paint) {
  const p = new THREE.Group(), { foot, mouth, tall, bow } = PAIL;
  p.add(solid([
    { geometry: new THREE.CylinderGeometry(mouth, foot, tall, 26, 1, true), matrix: place(0, tall / 2, 0), color: '#e63329', shade: [0.86, 1.05] },
    { geometry: new THREE.CylinderGeometry(foot, foot, 0.012, 26), matrix: place(0, 0.008, 0), color: '#c4241c' },
    { geometry: new THREE.TorusGeometry(mouth, 0.013, 8, 28), matrix: place(0, tall, 0, { rx: Math.PI / 2 }), color: '#ffffff' },
    { geometry: new THREE.CylinderGeometry(mouth * 0.93 + 0.003, mouth * 0.88 + 0.003, 0.035, 26, 1, true), matrix: place(0, tall * 0.62, 0), color: '#ffffff' },
  ], paint));
  p.bow = new THREE.Group();
  p.bow.position.y = tall;
  p.bow.add(solid([{ geometry: new THREE.TorusGeometry(mouth, 0.009, 7, 22, Math.PI), matrix: place(0, 0, 0, { sy: bow / mouth }), color: '#6a7084' }, { geometry: new THREE.CylinderGeometry(0.017, 0.017, 0.08, 10), matrix: place(0, bow, 0, { rz: Math.PI / 2 }), color: '#ffe0a8' }], paint));
  p.water = quiet(new THREE.Mesh(new THREE.SphereGeometry(mouth * 0.97, 24, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1f8ff0', roughness: 0.25, toneMapped: false })));
  p.water.position.y = tall - 0.012;
  p.add(p.bow, p.water);
  return p;
}

function starShape() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) { const r = i % 2 ? 0.46 : 1, a = Math.PI / 2 + (i * Math.PI) / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.12, bevelSegments: 1 });
}

/** A butterfly with two wings that beat. */
function makeButterfly() {
  const b = new THREE.Group(), paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
  b.wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.add(quiet(solid([
      { geometry: new THREE.CircleGeometry(0.062, 18), matrix: place(s * 0.058, 0.035, 0, { sy: 1.15 }), color: '#8b4be0' },
      { geometry: new THREE.CircleGeometry(0.044, 16), matrix: place(s * 0.044, -0.045, 0), color: '#ff8a3a' },
      { geometry: new THREE.CircleGeometry(0.024, 12), matrix: place(s * 0.066, 0.045, 0.003), color: '#ffe066' },
    ], paint, false)));
    b.add(w);
    return w;
  });
  b.add(quiet(solid([{ geometry: new THREE.CapsuleGeometry(0.011, 0.09, 4, 8), matrix: place(0, 0, 0.004), color: '#3a2414' }], paint, false)));
  return b;
}

/* ---------------------------------------------------- the written lines -- */

/** One character of the outlines as flat shapes, `pen` along the row, in em. Those the file lacks are made from what it has. */
function shapesOf(font, char, pen) {
  const path = new THREE.ShapePath(), k = 1 / font.unitsPerEm;
  const dot = (x, y, r) => { path.moveTo(x + r, y); for (let i = 1; i <= 16; i += 1) path.lineTo(x + r * Math.cos((-i / 16) * TAU), y + r * Math.sin((-i / 16) * TAU)); };
  if (char === '.') { dot(pen + 0.13, 0.06, 0.07); return [path.toShapes(false), 0.27]; }
  if (char === '-') { path.moveTo(pen + 0.04, 0.31); path.lineTo(pen + 0.3, 0.31); path.lineTo(pen + 0.3, 0.21); path.lineTo(pen + 0.04, 0.21); path.lineTo(pen + 0.04, 0.31); return [path.toShapes(false), 0.36]; }
  if (char === '!') {
    dot(pen + 0.14, 0.06, 0.07);
    path.moveTo(pen + 0.07, 0.72); path.lineTo(pen + 0.21, 0.72); path.lineTo(pen + 0.18, 0.21); path.lineTo(pen + 0.1, 0.21); path.lineTo(pen + 0.07, 0.72);
    return [path.toShapes(false), 0.3];
  }
  // A comma is an apostrophe let down to the line.
  const glyph = font.glyphs[char === ',' ? "'" : char];
  if (!glyph) return [[], 0.26];
  const x = (v) => v * k + pen, y = (v) => -v * k - (char === ',' ? 0.58 : 0);
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
    else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
    else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
    else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
  }
  return [path.toShapes(false), glyph.advance * k + 0.03];
}
/** A line in solid letters, its rows centred one under the other. */
function writing(font, { rows, ink, side }, tall = VERSE.tall) {
  const em = tall / 0.714, parts = [], dyes = [];
  rows.forEach((row, n) => {
    let pen = 0, key = false;
    const here = [];
    for (const char of row) {
      if (char === '*') { key = !key; continue; }
      const [shapes, wide] = shapesOf(font, char, pen);
      if (shapes.length) here.push([shapes, key]);
      pen += wide;
    }
    for (const [shapes, isKey] of here) {
      const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 1, curveSegments: 6 });
      const count = (g.index ? g.index.count : g.getAttribute('position').count);
      dyes.push([count, isKey ? ink : INK, isKey ? side : '#8fa3cc']);
      parts.push({ geometry: g, matrix: new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(-pen / 2, ((rows.length - 1) / 2 - n) * (VERSE.row / em), 0)), color: '#ffffff' });
    }
  });
  const letters = mergeParts(parts), way = letters.getAttribute('normal'), dye = letters.getAttribute('color');
  let i = 0;
  for (const [count, face, edge] of dyes) {
    const front = new THREE.Color(face), round = new THREE.Color(edge);
    for (const to = i + count; i < to; i += 1) { const c = way.getZ(i) > 0.5 ? front : round; dye.setXYZ(i, c.r, c.g, c.b); }
  }
  return quiet(new THREE.Mesh(letters, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
}
/** The key word in Hindi, drawn by the browser (it joins the letters rightly), with room to spare all round. */
let hindiFace = null;
function hindi(word, ink) {
  hindiFace ??= new FontFace('PahadiDevanagari', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[pahadinatak] no Devanagari face', e));
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false })));
  mesh.visible = false;
  hindiFace.then(() => {
    const px = 150, canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    const font = `${px}px PahadiDevanagari`;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(word).width) + 120; canvas.height = 300;
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.fillText(word, canvas.width / 2, 195); ctx.strokeText(word, canvas.width / 2, 195);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    mesh.material.map = map; mesh.material.needsUpdate = true;
    const high = 0.68;
    mesh.scale.set((high * canvas.width) / canvas.height, high, 1);
    mesh.visible = true;
  });
  return mesh;
}

/* ------------------------------------------------------------- the play -- */

/** The language of the voice: from the folder of the clip that is playing, or the page's own. */
function spoken(tables) {
  const src = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(src))?.[1] ?? document.body.dataset.lang ?? 'en';
  return tables[lang] ?? tables.en;
}

/** Stand a child on the ground, facing `yaw` (0 is to us, + to the right), its feet on the slope. `gone` metres walked, `much` in stride. */
function stand(who, x, z, yaw, { gone = 0, much = 0, hop = 0, stepLong = 0.24, lift = 0.075 } = {}) {
  const y = ground(x, z), sin = Math.sin(yaw), cos = Math.cos(yaw);
  who.group.position.set(x, y + hop, z);
  who.group.rotation.set(0, yaw, 0);
  const feet = who.legs.map((leg, i) => {
    const u = (((gone / stepLong + i) / 2) % 1 + 1) % 1;
    const down = u < 0.5, k = down ? u * 2 : u * 2 - 1;
    const f = (down ? mix(0.5, -0.5, k) : mix(-0.5, 0.5, smooth(k))) * stepLong * much;
    const up = down ? 0 : Math.sin(Math.PI * k) * lift * much;
    return { f, up, y: ground(x + f * sin + leg.x * cos, z + f * cos - leg.x * sin) - y };
  });
  const reach = who.leg * (hop > 0.001 ? 1 : 0.992);
  const hips = Math.min(who.leg, ...feet.map(({ f, y: low }) => low + Math.sqrt(Math.max(0.01, reach * reach - f * f))));
  who.hips.position.y = hips;
  feet.forEach(({ f, up, y: low }, i) => stepTo(who, i, f, low + up - hips - hop * 0.12));
  if (much > 0) {
    const swing = Math.sin((Math.PI * gone) / stepLong) * 0.6 * much;
    who.arms.forEach((arm) => { arm.shoulder.rotation.x += arm.s * swing; arm.elbow.rotation.x -= 0.5 * much; });
    who.body.rotation.z += 0.04 * Math.sin((Math.PI * gone) / stepLong) * much;
    who.plaits.forEach((p, i) => { p.rotation.z += (i ? 1 : -1) * (0.1 + 0.12 * Math.abs(Math.cos((Math.PI * gone) / stepLong))) * much; });
  }
}

/**
 * Roll a child along the path from `a` to `b`, head over heels, `turns` times.
 * `k` runs from 0 (standing at `a`) to 1 (sitting at `b`, facing `end`).
 */
function tumble(who, k, a, b, turns, begin, end, from = 'stand') {
  const u = glide(k), x = mix(a, b, u), z = mix(pathZ(a), -3.0, u), angle = u * turns * TAU;
  const yaw = mix(begin, end, smooth((k - 0.72) / 0.28));
  if (k < 0.12 && from === 'stand') stand(who, x, z, yaw); else { who.group.rotation.set(0, yaw, 0); who.hips.position.y = who.leg; }
  if (from === 'sit' && k < 0.12) sit(who, 1);
  curl(who, smooth(k / 0.12) * smooth((1 - k) / 0.13));
  if (k > 0.86) sit(who, smooth((k - 0.86) / 0.14));
  const deep = Math.max(0, 1 - Math.max(0, 0.12 - k) / 0.12) * smooth((1 - k) / 0.12);
  // The middle of the ball: over the ground, higher when the big head is under it, with a little bounce at each turn.
  const middle = who.hips.position.y + who.torso * 0.36;
  normalAt(x, z, N);
  const high = 0.395 - 0.12 * Math.cos(angle) + 0.07 * Math.abs(Math.sin(angle * 0.5)) * bell(k, 0, 1);
  Q.setFromAxisAngle(YAXIS, yaw).multiply(Q2.setFromAxisAngle(XAXIS, angle));
  V.set(0, middle, 0.05).applyQuaternion(Q);
  const gy = ground(x, z);
  const rx = x + N.x * high * 0.7 - V.x, ry = gy + high * mix(1, N.y, 0.4) - V.y, rz = z + 0.06 - V.z;
  who.group.quaternion.copy(Q);
  who.group.position.set(mix(x, rx, deep), mix(gy, ry, deep), mix(z, rz, deep));
  // Arms and plaits fly out while it rolls.
  const fly = bell(k, 0.02, 0.98);
  armTo(who, 0, -who.reach * 0.75, who.torso * (0.75 + 0.35 * Math.sin(angle)), who.reach * 0.45, smooth(fly * 2));
  armTo(who, 1, who.reach * 0.75, who.torso * (0.75 - 0.35 * Math.sin(angle)), who.reach * 0.45, smooth(fly * 2));
  who.plaits.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * 1.35 * smooth(fly * 2) + 0.3 * Math.sin(angle * 2); });
}

AFRAME.registerComponent('pahadinatak', {
  schema: {
    /** When the words are said: { en: [{…step 1}, {…step 2}, …], hi: … }, seconds into the step. */
    words: { type: 'string', default: '{}' },
    /** How long each step lasts, in seconds. */
    lasts: { type: 'string', default: '[]' },
  },

  init() {
    this.words = JSON.parse(this.data.words);
    this.lasts = JSON.parse(this.data.lasts);
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    const paint = this.paint = PLAIN();

    const hill = new THREE.Mesh(hillShape(), paint);
    hill.userData.castShadow = false; hill.userData.receiveShadow = true;
    root.add(hill, solid(pathAndFlowers(), paint, false, true));

    this.wellBase = ground(WELL.x, WELL.z);
    this.well = new THREE.Group();
    this.well.position.set(WELL.x, this.wellBase, WELL.z);
    this.roller = solid(rollerParts(), paint);
    this.roller.position.y = WELL.bar;
    this.well.add(solid(wellParts(), paint, true, true), this.roller);
    this.rope = solid([{ geometry: new THREE.CylinderGeometry(0.011, 0.011, 1, 8), matrix: place(0, -0.5, 0), color: '#e9cf95' }], paint);
    this.well.add(this.rope);
    root.add(this.well);

    this.jack = child(JACK); this.jill = child(JILL);
    this.pail = makePail(paint);
    root.add(this.jack.group, this.jill.group, this.pail);

    // Jack's bump, and the stars that turn round it.
    this.bump = solid([{ geometry: new THREE.SphereGeometry(0.054, 18, 12), matrix: place(0, 0.004, 0, { sy: 0.95 }), color: '#f79a86', shade: [0.9, 1.06] }], paint);
    this.bump.position.set(0, JACK.head * 0.97, JACK.head * 0.3);
    this.bump.rotation.x = 0.25;
    this.jack.skull.add(this.bump);
    const starPaint = this.starPaint = new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ff9d00', emissiveIntensity: 0.35, roughness: 0.6, toneMapped: false });
    const star = starShape();
    this.stars = Array.from({ length: 5 }, () => { const s = quiet(new THREE.Mesh(star, starPaint)); root.add(s); return s; });

    this.butterfly = makeButterfly();
    root.add(this.butterfly);

    // Drops of water, and puffs of dust: each a few balls drawn as one.
    const many = (count, color, opacity) => {
      const m = quiet(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.3, toneMapped: false, transparent: opacity < 1, opacity }), count));
      m.frustumCulled = false;
      root.add(m);
      return m;
    };
    this.drops = many(70, '#3aa9f7', 1);
    this.dust = many(24, '#fffaf0', 0.8);
    const random = seeded(12);
    this.chance = Array.from({ length: 70 }, () => [random(), random(), random(), random()]);

    // The lines and the two names, when the outlines have come.
    this.lines = {};
    loadOutlines().then((font) => {
      for (const [key, w] of Object.entries(WRITTEN)) {
        const group = new THREE.Group(), letters = writing(font, w), under = hindi(w.hindi, w.ink);
        const two = w.rows.length > 1;
        group.position.set(VERSE.x, VERSE.y, VERSE.z);
        letters.position.y = 0;
        under.position.set(0, (two ? VERSE.hindi : VERSE.hindi + 0.2) - VERSE.y, 0.05);
        group.add(letters, under);
        group.visible = false;
        root.add(group);
        this.lines[key] = group;
      }
      this.names = [[JACK, 'JACK', '#c98200', '#7d5000'], [JILL, 'JILL', '#dc2a82', '#7a1147']].map(([, text, ink, side]) => {
        const w = writing(font, { rows: [`*${text}*`], ink, side }, 0.18);
        w.visible = false;
        root.add(w);
        return w;
      });
    }).catch(() => {});
  },

  /* ---------------------------------------------- what each act shows -- */

  /** Write a line up from second `at`. */
  write(key, t, at, until = 999) {
    const w = this.lines[key], k = Math.min(pop(t, at), 1.2 * smooth((until - t) / 0.2));
    if (w && k > 0.001) { w.visible = true; w.scale.setScalar(Math.max(0.001, Math.min(k, 1.2))); }
  },
  named(i, who, k) {
    const w = this.names?.[i];
    if (!w || k <= 0.001) return;
    w.visible = true;
    w.scale.setScalar(k);
    w.position.set(who.group.position.x + (i ? -0.05 : 0.05), ground(who.group.position.x, -3) + who.tall + 0.3, -2.95);
  },

  /** The pail hangs from a hand, `sway` radians to and fro. */
  held(i, who = this.jack, sway = 0, full = 0) {
    this.carry = () => {
      handAt(who, i, H1);
      const down = PAIL.tall + PAIL.bow;
      this.pail.position.set(H1.x + Math.sin(sway) * down, H1.y - Math.cos(sway) * down, H1.z);
      this.pail.rotation.set(0, 0.5, sway);
      this.fill(full);
    };
  },
  /** Put the pail somewhere, its foot at the place, turned. */
  laid(x, y, z, rx = 0, rz = 0, bow = 0) {
    this.carry = () => {
      this.pail.position.set(x, y, z);
      this.pail.rotation.set(rx, 0.35, rz);
      this.pail.bow.rotation.x = bow;
    };
  },
  /** On Jack's head, upside down, like a hat; `up` metres above it. */
  hat(up = 0, tilt = 0.12) {
    if (up < 0.1) this.swell(0);
    this.carry = () => {
      const { skull } = this.jack, R = JACK.head;
      skull.updateWorldMatrix(true, false);
      V.set(0.02, R * 0.72 + PAIL.tall + up, -R * 0.12);
      this.pail.position.copy(this.root.worldToLocal(skull.localToWorld(V)));
      skull.getWorldQuaternion(this.pail.quaternion);
      this.pail.quaternion.multiply(Q.setFromAxisAngle(XAXIS, Math.PI + 0.1)).multiply(Q2.setFromAxisAngle(new THREE.Vector3(0, 0, 1), tilt));
      this.pail.bow.rotation.x = 1.35;
    };
  },
  fill(k) { this.pail.water.visible = k > 0.02; this.pail.water.scale.set(1, Math.max(0.05, 0.62 * k), 1); },

  /** Jack's near hand holding the pail in front of him, at the height his arm likes. */
  carrying(i, high = 0.13, front = 0.1, out = 0.07) {
    const s = this.jack.arms[i];
    armTo(this.jack, i, s.shoulder.position.x + s.s * out, high, front);
  },

  /** `count` drops thrown from a place at second `at`: `speed` up, `wide` to the sides, drifting `drift`. They end where they meet the ground. */
  splash(t, at, x, y, z, { from = 0, count = 14, speed = 2, wide = 0.8, drift = 0, size = 0.03, spread = 0.05 } = {}) {
    const s = t - at;
    if (s <= 0 || s > 2) return;
    for (let i = from; i < Math.min(70, from + count); i += 1) {
      const [a, b, c, d] = this.chance[i], u = s - d * spread;
      if (u <= 0) continue;
      const px = x + (drift + (a - 0.5) * wide) * u, pz = z + (b - 0.35) * wide * 0.5 * u, py = y + speed * (0.62 + 0.5 * c) * u - 2.6 * u * u;
      if (py < ground(px, pz)) continue;
      const r = size * (0.55 + 0.8 * d) * smooth(u / 0.08);
      // A drop is long the way it flies.
      this.drops.setMatrixAt(i, M.compose(V.set(px, py, pz), Q.identity(), S.set(r, r * (1 + 0.25 * Math.min(2, Math.abs(speed * 0.8 - 5.2 * u))), r)));
    }
  },
  puff(t, at, x, y, z, from = 0, count = 8, size = 0.05) {
    const s = (t - at) / 0.7;
    if (s <= 0 || s >= 1) return;
    for (let i = from; i < Math.min(24, from + count); i += 1) {
      const a = ((i - from) / count) * TAU + 0.4, r = 0.12 + 0.24 * smooth(s), k = size * Math.sin(Math.PI * Math.sqrt(s)) * (0.7 + 0.5 * this.chance[i][0]);
      this.dust.setMatrixAt(i, M.compose(V.set(x + Math.cos(a) * r, y + 0.05 + 0.1 * s + 0.04 * Math.sin(a), z + 0.06 + Math.sin(a) * r * 0.5), Q.identity(), S.set(k, k, k)));
    }
  },
  /** Stars going round over Jack's head. */
  dizzy(T, k) {
    if (k <= 0.01) return;
    const { skull } = this.jack;
    skull.updateWorldMatrix(true, false);
    this.root.worldToLocal(skull.localToWorld(V.set(0, JACK.head * 1.5, JACK.head * 0.1)));
    this.stars.forEach((s, i) => {
      const a = T * 2.6 + (i / 5) * TAU;
      s.visible = true;
      s.position.set(V.x + Math.cos(a) * 0.29, V.y + 0.035 * Math.sin(a * 2), V.z + Math.sin(a) * 0.2);
      s.rotation.set(0, 0.4 * Math.cos(a), T * 1.5 + i);
      s.scale.setScalar(0.054 * k);
    });
  },
  swell(k) { this.bump.visible = k > 0.02; this.bump.scale.setScalar(Math.max(0.01, k)); },

  /** Winding: the roller and its handle turned by `turn`; the pail on the rope, its foot `high` over the well's floor. */
  roped(high, turn, full = 0) {
    this.roller.rotation.x = turn;
    const top = high + PAIL.tall + PAIL.bow - 0.02;
    this.rope.visible = true;
    this.rope.position.y = WELL.bar; this.rope.scale.y = Math.max(0.02, WELL.bar - top);
    this.carry = () => { this.pail.position.set(WELL.x, this.wellBase + high, WELL.z); this.pail.rotation.set(0.12, 0, 0); this.fill(full); };
  },
  /** Jill's two hands on the turning handle. */
  winding(turn, much = 1) {
    const y = this.wellBase + WELL.bar + 0.15 * Math.cos(turn), z = WELL.z + 0.15 * Math.sin(turn);
    reachFor(this.jill, 0, WELL.x + 0.5, y, z + 0.03, much);
    reachFor(this.jill, 1, WELL.x + 0.56, y, z + 0.05, much);
  },

  /** The two at the foot, side by side: how a line begins and how the play ends. Jack has the pail in his inner hand and waves with the other. */
  foot(t, T) {
    stand(this.jill, LEFT, -3, 0.12); stand(this.jack, RIGHT, -3, -0.06);
    this.carrying(0, 0.1);
    this.held(0, this.jack, 0.05 * Math.sin(T * 2.2));
  },
  /** The pail goes from Jack's outer hand (0) to his inner one (1), in front of him. */
  passed(k, high = 0.1, sway = 0) {
    const swap = Math.sin(Math.PI * clamp01(k)), i = k < 0.5 ? 1 : 0;
    if (k > 0.05 && k < 0.95) this.carrying(1 - i, high + 0.08 * swap, 0.1 + 0.16 * swap, 0.07 - 0.2 * swap);
    this.carrying(i, high + 0.08 * swap, 0.1 + 0.16 * swap, 0.07 - 0.2 * swap);
    this.held(i, this.jack, sway);
  },

  /**
   * Up the hill, from second `a`, at the top by `b`; Jill goes on in front of
   * the well to its handle by `c`. With `rest: [from, to]` they stop halfway.
   */
  climb(t, a, b, c, stop = null) {
    const { jack, jill } = this, half = -0.42;
    const way = (s) => {
      if (!stop) return line(s, a, b);
      const m = (half - RIGHT) / (TOP - RIGHT);
      return s < stop[1] ? m * glide(line(s, a, stop[0])) : m + (1 - m) * glide(line(s, stop[1], b));
    };
    const k = stop ? way(t) : glide(way(t)), late = stop ? way(t - 0.12) : glide(way(t - 0.1));
    const stopped = stop ? during(t, stop[0] - 0.1, stop[1] + 0.1, 0.25) : 0;
    const going = during(t, a, b + 0.1, 0.25) * (1 - stopped);
    const xJ = mix(RIGHT, TOP, k);
    const turned = ramp(t, a - 0.35, a + 0.15);
    const long = stop ? 0.22 : 0.3;
    // Jack in front, the pail in the hand that is nearer to us.
    const yawJ = mix(-0.06, 1.0, turned) - 0.55 * stopped;
    stand(jack, xJ, pathZ(xJ), yawJ, { gone: (xJ - RIGHT) * 1.35, much: going, stepLong: long, lift: 0.09 });
    jack.body.rotation.x += 0.24 * going + 0.05 * stopped; jack.head.rotation.x -= 0.12 * going;
    jack.head.rotation.y -= 0.3 * turned * (1 - stopped);
    this.carrying(0, mix(0.1, 0.15, turned), mix(0.1, 0.14, turned));
    this.held(0, jack, 0.12 * Math.sin((Math.PI * xJ) / long) * going);
    // Jill behind, then past the well in front of it.
    const first = mix(LEFT, TOP - 0.62, late), on = line(t, b - (stop ? 0.1 : 0.45), c), went = glide(on);
    const xI = mix(first, HANDLE, went);
    const zI = mix(pathZ(xI), FRONT, smooth(went / 0.35) * smooth((1 - went) / 0.3)) - 0.06 * smooth((went - 0.7) / 0.3);
    const goI = Math.max(going, during(t, b - (stop ? 0.1 : 0.45), c, 0.2));
    const end = ramp(t, c - 0.25, c + 0.2);
    stand(jill, xI, zI, mix(mix(0.12, 1.0, turned) - 0.45 * stopped, -0.75, end), { gone: (xI - LEFT) * 1.35, much: goI * (1 - end), stepLong: long, lift: 0.09 });
    jill.body.rotation.x += 0.24 * going; jill.head.rotation.y -= 0.3 * turned * (1 - stopped) * (1 - end); jill.head.rotation.x -= 0.1 * going;
    look(jack, 'open', going > 0.5 ? 'laugh' : 'smile'); look(jill, 'open', 'smile');
    return { end };
  },

  /**
   * At the well: Jack hangs the pail on the rope (`hang`), it goes down and
   * meets the water at `wet`, Jill winds it up by `up`, they lift it off by `off`.
   */
  fetch(t, T, hang, wet, windFrom, up, off) {
    const { jack, jill } = this, REST = 0.45, DEEP = -0.32;
    stand(jack, TOP, pathZ(TOP), mix(mix(1.0, 0.75, ramp(t, hang - 0.4, hang)), 0.12, ramp(t, off - 0.42, off + 0.02)));
    stand(jill, HANDLE, pathZ(HANDLE) - 0.06, -0.75);
    const lowered = line(t, hang, wet), wound = line(t, windFrom, up);
    const high = mix(mix(REST, DEEP, lowered * lowered), REST + 0.03, smooth(wound));
    const turn = -lowered * TAU * 1.2 + smooth(wound) * TAU * 3;
    const full = t > wet ? 1 : 0;
    // The rope, whoever has the pail.
    this.roped(high, turn, full);
    const hanging = this.carry;
    if (t < hang) { this.rope.visible = true; this.rope.scale.y = WELL.bar - (REST + PAIL.tall + PAIL.bow - 0.02); }
    if (t < hang) {
      const k = ramp(t, hang - 0.45, hang);
      this.carrying(0, 0.15, 0.14);
      reachFor(jack, 0, WELL.x - 0.06, this.wellBase + REST + PAIL.tall + 0.12, WELL.z + 0.06, k);
      jack.body.rotation.x += 0.12 * k;
      this.held(0, jack); const inHand = this.carry;
      this.carry = () => { inHand(); H2.copy(this.pail.position); hanging(); this.pail.position.lerp(H2, 1 - k); this.fill(0); };
    } else if (t < up + 0.05) {
      reachFor(jack, 0, WELL.x - 0.06, this.wellBase + REST + PAIL.tall + 0.12, WELL.z + 0.06, 1 - ramp(t, hang, hang + 0.35));
      // He bends to look down into it, then watches it come.
      jack.body.rotation.x += 0.2 * during(t, hang + 0.1, windFrom + 0.3, 0.3);
      jack.head.rotation.x += 0.22 * during(t, hang + 0.1, windFrom + 0.3, 0.3);
      if (t > windFrom) for (let i = 0; i < 2; i += 1) armTo(jack, i, (i ? 1 : -1) * 0.16, jack.torso * 0.62, 0.2, ramp(t, windFrom, windFrom + 0.4));
    } else {
      // Down together: Jack's two hands, and one of Jill's until it is over the wall.
      const k = ramp(t, up + 0.15, off), xTo = TOP + 0.3, zTo = pathZ(TOP) + 0.24, yTo = ground(TOP, pathZ(TOP)) + 0.22;
      const px = mix(WELL.x, xTo, k), pz = mix(WELL.z, zTo, smooth(k * 1.6)), py = mix(this.wellBase + REST + 0.03, yTo, k) + 0.1 * Math.sin(Math.PI * k);
      const grip = ramp(t, up - 0.1, up + 0.25);
      reachFor(jack, 1, px, py + PAIL.tall + PAIL.bow, pz, grip);
      reachFor(jack, 0, px - 0.05, py + PAIL.tall + PAIL.bow, pz + 0.01, grip * (1 - ramp(t, off, off + 0.3)));
      reachFor(jill, 0, px + 0.03, py + PAIL.tall + PAIL.bow, pz, during(t, up - 0.1, off - 0.1, 0.25));
      this.rope.scale.y = Math.max(0.02, WELL.bar - (REST + PAIL.tall + PAIL.bow));
      this.carry = () => { this.pail.position.set(px, py, pz); this.pail.rotation.set(0.12 * (1 - k), 0, 0); this.fill(1); };
    }
    // Jill at the handle.
    const holds = t < up + 0.1 ? ramp(t, 0, 0.45) : 1 - ramp(t, up, up + 0.25);
    if (holds > 0) { this.winding(turn, holds); jill.body.rotation.x += 0.12 + 0.1 * Math.cos(turn) * (wound > 0 && wound < 1 ? 1 : 0); }
    if (t > off) { clap(jill, t, during(t, off, off + 1.5)); jill.head.rotation.y -= 0.1; }
    // The splash in the well, and drops from the full pail.
    const mouth = this.wellBase + WELL.ring + 0.02;
    this.splash(t, wet, WELL.x, mouth - 0.05, WELL.z, { count: 20, speed: 2.1, wide: 0.75, size: 0.033 });
    this.splash(t, up - 0.15, WELL.x, this.wellBase + REST + 0.24, WELL.z + 0.08, { from: 20, count: 7, speed: 0.9, wide: 0.7, size: 0.024 });
    this.splash(t, off - 0.1, TOP + 0.3, ground(TOP, -2.8) + 0.46, -2.76, { from: 30, count: 6, speed: 0.8, wide: 0.6, size: 0.022 });
    const glad = t > wet && t < wet + 0.7 ? 'laugh' : t > up - 0.2 ? 'laugh' : 'smile';
    look(jack, t > off ? 'happy' : 'open', glad); look(jill, t > off ? 'happy' : 'open', glad);
    if (t <= off) gaze(jack, 0.6, t < windFrom ? -0.5 : 0.1), gaze(jill, -0.7, 0);
  },

  /**
   * Down with the full pail: Jack's foot slips at `slip`, he rolls and sits at
   * the foot by `land`, his hands go to his head at `crown`. `flop`: when his
   * own language says "he fell down" once more, he tips over again, dizzy.
   */
  fall(t, T, start, slip, land, crown, flop, run) {
    const { jack, jill } = this, SLIP = 0.42;
    const from = 0.12;
    if (t < slip) {
      const k = glide(line(t, start, slip)), x = mix(TOP, SLIP, k), turned = ramp(t, start - 0.1, Math.min(start + 0.3, slip - 0.05));
      stand(jack, x, pathZ(x), mix(from, -0.95, turned), { gone: (TOP - x) * 1.3, much: during(t, start, slip + 0.2, 0.15), stepLong: 0.2 });
      reachFor(jack, 1, mix(TOP + 0.3, x + 0.02, turned), ground(x, -3) + 0.24 + PAIL.tall + PAIL.bow - 0.02, pathZ(x) + mix(0.24, 0.3, turned));
      this.held(1, jack, 0.03 * Math.sin(T * 8) * turned, 1);
      look(jack, 'happy', 'laugh');
    } else if (t < land) {
      const k = line(t, slip, land);
      tumble(jack, k, SLIP, LEFT, 2, -0.95, 0.1);
      look(jack, k < 0.2 ? 'open' : k < 0.8 ? 'squeeze' : 'open', 'oh');
    } else this.dazed(t, T, land, crown, flop);
    // The pail goes up as he goes down, and its water in one arc.
    if (t >= slip) {
      const u = clamp01((t - slip) / 1.15), x0 = SLIP + 0.02, y0 = ground(SLIP, -3) + 0.22, zs = pathZ(SLIP) + 0.3;
      const x = mix(x0, NOOK.x, u), z = mix(zs, NOOK.z, smooth(u)), y = mix(y0, ground(NOOK.x, NOOK.z) + 0.1, u) + 1.35 * 4 * u * (1 - u) * 0.62;
      const after = t - slip - 1.15, bounce = after > 0 && after < 0.35 ? 0.1 * Math.sin((Math.PI * after) / 0.35) : 0;
      this.laid(x, y + bounce, z, 0.25 * u, mix(0, -TAU - 1.35, 1 - (1 - u) ** 1.4), 1.2 * u);
      this.fill(t < slip + 0.22 ? 1 : 0);
      this.splash(t, slip + 0.2, SLIP + 0.02, y0 + 0.62, -2.76, { from: 0, count: 52, speed: 2.35, wide: 1.45, drift: 0.26, size: 0.044, spread: 0.28 });
    }
    // Jill sees it: hands to her cheeks, then she runs across to the top of the slope and holds out her arms.
    const go = line(t, run, run + 1.35), g = glide(go), x = mix(HANDLE, 0.72, g);
    const z = mix(pathZ(x) - 0.06 * (1 - g), FRONT, smooth(g / 0.3) * smooth((1 - g) / 0.3));
    const turn = mix(-0.75, -1.05, ramp(t, run - 0.2, run + 0.2)) + 0.35 * ramp(t, run + 1.2, run + 1.6);
    stand(jill, x, z, turn, { gone: (HANDLE - x) * 1.3, much: during(t, run, run + 1.35, 0.2), stepLong: 0.28 });
    jill.head.rotation.y += 0.25;
    const gasp = during(t, slip + 0.1, run, 0.25), calls = ramp(t, run + 1.25, run + 1.7);
    armTo(jill, 0, -jill.R * 0.82, jill.torso + jill.R * 0.55, jill.R * 0.62, gasp); armTo(jill, 1, jill.R * 0.82, jill.torso + jill.R * 0.55, jill.R * 0.62, gasp);
    this.reaching(calls, T);
    look(jill, 'open', t < slip ? 'laugh' : 'oh');
    gaze(jill, t < slip ? -0.5 : -0.5, -0.5);
  },
  /** Jill holding out both arms down the slope. */
  reaching(k, T) {
    const { jill } = this;
    if (k <= 0) return;
    jill.body.rotation.x += 0.2 * smooth(k);
    armTo(jill, 0, -0.3, jill.torso * 0.62 + 0.03 * Math.sin(T * 5), 0.34, k); armTo(jill, 1, -0.02, jill.torso * 0.55 - 0.03 * Math.sin(T * 5), 0.42, k);
  },
  /** Jack sitting at the foot, both hands to the bump on his head, stars going round. */
  dazed(t, T, land, crown, flop, calm = 999) {
    const { jack } = this;
    const bounce = bell(t, land, land + 0.28) * 0.07;
    jack.group.position.set(LEFT, ground(LEFT, -3) + bounce, -3);
    jack.group.rotation.set(0, 0.1, 0);
    sit(jack, 1);
    const hold = ramp(t, crown - 0.22, crown + 0.08), over = flop ? ramp(t, flop, flop + 0.4) - ramp(t, flop + 1.0, flop + 1.7) : 0;
    jack.body.rotation.z = 0.07 * Math.sin(T * 2.6) * hold * (1 - over);
    // Tipped back flat, his legs in the air, and up again.
    jack.hips.rotation.x = -1.3 * over;
    jack.hips.position.y += 0.1 * over;
    this.onHead(hold);
    jack.head.rotation.z = 0.1 * Math.sin(T * 2.6 + 0.6) * hold;
    const dizzy = ramp(t, crown + 0.1, crown + 0.5);
    this.swell(pop(t, crown + 0.02, 0.5));
    this.dizzy(T, dizzy * (1 - over * 0.2));
    this.puff(t, land - 0.03, LEFT, ground(LEFT, -3), -2.9);
    if (flop) this.puff(t, flop + 0.33, LEFT, ground(LEFT, -3), -3.1, 8);
    look(jack, t > crown - 0.1 ? 'squeeze' : 'open', t > crown - 0.1 ? 'ow' : 'oh');
  },
  onHead(k) {
    const { jack } = this, R = jack.R, y = jack.torso + 0.02 + R * 1.72;
    const e = smooth(k), out = 0.1 * Math.sin(Math.PI * e);
    for (let i = 0; i < 2; i += 1) armTo(jack, i, (i ? 1 : -1) * (mix(0.17, R * 0.62, e) + out), mix(0.05, y, e), mix(0.14, R * 0.3, e) + 2.2 * out);
  },

  /**
   * Jill after him (`after` is a word A-Frame keeps for itself): a step at `came`, she trips at `trip` and rolls to sit by
   * Jack at `land`; with `pause: [from, to]` she sits a moment halfway. Then the
   * pail, from `roll` to `hat`, onto Jack's head.
   */
  follow(t, T, came, trip, land, pause, roll, hat) {
    const { jack, jill } = this, EDGE = 0.4, HALF = -0.5;
    if (t < trip) {
      const k = glide(line(t, came - 0.1, trip)), x = mix(0.72, EDGE, k);
      stand(jill, x, pathZ(x), -0.7, { gone: (0.72 - x) * 1.3, much: during(t, came - 0.1, trip + 0.1, 0.12), stepLong: 0.2 });
      jill.head.rotation.y += 0.25;
      this.reaching(1, T);
      look(jill, 'open', 'oh');
      gaze(jill, -0.5, -0.5);
    } else if (pause && t < pause[0]) {
      tumble(jill, line(t, trip, pause[0]), EDGE, HALF, 1, -0.9, -0.35);
      look(jill, 'open', 'oh');
      this.tilted(jill, line(t, trip, pause[0]));
    } else if (pause && t < pause[1]) {
      // Sat on the slope a moment, her arms going round: whoa!
      jill.group.position.set(HALF, ground(HALF, -3), -3);
      jill.group.rotation.set(0, mix(-0.35, -0.9, ramp(t, pause[1] - 0.4, pause[1])), 0);
      sit(jill, 1);
      this.tilted(jill, 1);
      jill.body.rotation.z += 0.12 * Math.sin(T * 7);
      for (let i = 0; i < 2; i += 1) { const a = T * 7 + i * Math.PI, s = i ? 1 : -1; armTo(jill, i, s * 0.42, jill.torso * 0.95 + 0.14 * Math.sin(a), 0.1 + 0.12 * Math.cos(a)); }
      look(jill, 'open', 'laugh');
    } else if (t < land) {
      const k = line(t, pause ? pause[1] : trip, land);
      if (pause) tumble(jill, k, HALF, RIGHT, 1, -0.9, -0.12, 'sit'); else tumble(jill, k, EDGE, RIGHT, 2, -0.9, -0.12);
      if (pause) this.tilted(jill, 1 - k);
      look(jill, k < 0.7 && k > 0.2 ? 'happy' : 'open', 'oh');
    } else {
      jill.group.position.set(RIGHT, ground(RIGHT, -3) + bell(t, land, land + 0.28) * 0.07, -3);
      jill.group.rotation.set(0, -0.12, 0);
      sit(jill, 1);
      look(jill, 'open', t < land + 0.5 ? 'oh' : 'smile');
      if (t < hat) { jill.head.rotation.y = 0.5 * during(t, roll, hat + 0.2); gaze(jill, 0.5 * during(t, roll, hat), 0.4); }
      jill.arms.forEach((arm) => { arm.shoulder.rotation.z = arm.s * 0.5; });
      this.puff(t, land - 0.03, RIGHT, ground(RIGHT, -3), -2.9, 16);
    }
    // Jack: still holding his head; he looks up as she comes; the pail lands on him.
    this.sat(jack, LEFT, 0.1);
    const free = ramp(t, trip + 0.2, trip + 0.8);
    this.onHead(1 - free);
    jack.body.rotation.z = 0.07 * Math.sin(T * 2.6) * (1 - free);
    jack.head.rotation.z = 0.1 * Math.sin(T * 2.6 + 0.6) * (1 - free);
    this.swell(1);
    this.dizzy(T, 1 - ramp(t, trip + 0.6, trip + 1.2) + 0);
    jack.head.rotation.y = 0.45 * during(t, trip + 0.2, land + 0.4);
    if (free < 0.4) look(jack, 'squeeze', 'ow'); else look(jack, 'open', t < land ? 'oh' : 'smile');
    // The pail wakes, rolls down behind them, hops up and is a hat.
    if (t < hat) {
      const k = line(t, roll, hat), hop = 0.72, a = clamp01(k / hop), b = clamp01((k - hop) / (1 - hop)), e = a * a * 0.5 + a * 0.5;
      const xEnd = RIGHT + 0.12, x = k < hop ? mix(NOOK.x, xEnd, e) : 0, z = mix(NOOK.z, -3.3, e);
      if (k < hop) this.laid(x, ground(x, z) + 0.13 + 0.09 * Math.abs(Math.sin(e * 11)) * smooth(k * 6), z, 0.25, -TAU - 1.35 + e * TAU * 2.3, 1.2);
      else {
        const y0 = ground(xEnd, -3.3) + 0.13, top = ground(LEFT, -3) + 0.075 + JACK.torso + 0.02 + JACK.head * 1.65 + PAIL.tall;
        this.laid(mix(xEnd, LEFT, b), mix(y0, top, b) + 0.62 * 4 * b * (1 - b) * 0.8, mix(-3.3, -3.0, b), 0.1 * b, -TAU - 1.35 + 2.3 * TAU + mix(0, 4.09 - 0.35 * TAU + 0.06, b), 1.3);
      }
    } else {
      this.hat(0, 0.12);
      const bonk = bell(t, hat, hat + 0.25);
      jack.body.scale.y = 1 - 0.07 * bonk;
      look(jack, t < hat + 0.45 ? 'squeeze' : 'open', t < hat + 0.45 ? 'oh' : 'smile');
      this.glance(t, hat + 0.5, 999);
      if (t > hat + 0.4) look(jill, 'happy', 'laugh');
    }
  },
  sat(who, x, yaw) {
    who.group.position.set(x, ground(x, -3), -3);
    who.group.rotation.set(0, yaw, 0);
    sit(who, 1);
  },
  /** Sitting on the slope: tipped with it. */
  tilted(who, k) { who.hips.position.y += 0.05 * smooth(k); for (const leg of who.legs) leg.thigh.rotation.x += 0.3 * smooth(k); },
  /** They look at each other. */
  glance(t, from, to) {
    const k = during(t, from, to, 0.35);
    this.jack.head.rotation.y += 0.42 * k; this.jill.head.rotation.y -= 0.42 * k;
    gaze(this.jack, 0.8 * k, 0); gaze(this.jill, -0.8 * k, 0);
  },

  /**
   * Up they get: `rise` to `stood` they pull each other up; at `fine` Jill lifts
   * the pail off and sets it down, and the bump goes down while they dust
   * themselves; at `laugh` they laugh till `spin`; hand in hand they dance half
   * round, by `spun`; she gives him the pail by `given`.
   */
  up(t, T, { rise, stood, fine, laugh, spin, spun, given }) {
    const { jack, jill } = this;
    const k = ramp(t, rise, stood), s = ramp(t, spin, spun);
    // Half a turn round the spot between them, always facing us.
    const mid = (LEFT + RIGHT) / 2, far = (RIGHT - LEFT) / 2, a = Math.PI * s;
    const dance = during(t, spin, spun, 0.25), hop = 0.07 * Math.abs(Math.sin((t - spin) * 6.5)) * dance;
    const at = (who, side) => {
      const x = mid + side * far * Math.cos(a) * 1.0, z = -3.0 - 0.2 * Math.sin(a) + side * 0.22 * Math.sin(a);
      stand(who, x, z, side * -0.1 * Math.cos(a), { gone: t * 0.7, much: 0.7 * dance, stepLong: 0.2, hop: hop + 0.05 * bell(t, stood - 0.15, stood + 0.2) });
      if (k < 1) { sit(who, 1 - k); who.body.rotation.x += 0.4 * Math.sin(Math.PI * k); }
    };
    at(jack, -1); at(jill, 1);
    // Hands joined between them: pulling up, and dancing.
    const join = Math.max(during(t, rise - 0.45, stood + 0.15, 0.3), during(t, spin - 0.2, spun + 0.1, 0.25));
    const inner = Math.cos(a) >= 0 ? 1 : 0;
    const y = mix(0.36, 0.52, k) + 0.12 * dance + hop + ground(mid, -3);
    if (join > 0) { reachFor(jack, inner, mid - 0.01, y, -2.9, join); reachFor(jill, 1 - inner, mid + 0.01, y, -2.9, join); }
    if (t < rise) this.glance(t, -1, rise + 0.1);
    // The bump goes down when the pail is off.
    const off = ramp(t, fine - 0.35, fine + 0.15);
    this.swell(1 - ramp(t, fine + 0.3, fine + 1.0));
    // Dusting: Jack his shorts, Jill her frock.
    const dustJ = during(t, fine + 0.1, laugh, 0.22), dustI = during(t, fine + 0.65, laugh + 0.05, 0.2);
    for (let i = 0; i < 2; i += 1) {
      const side = i ? 1 : -1, pat = Math.sin(t * 15 + i * 1.6);
      armTo(jack, i, side * (0.17 + 0.05 * pat), 0.02 + 0.04 * pat, 0.1, dustJ);
    }
    armTo(jill, 0, -0.17, 0.06 + 0.05 * Math.sin(t * 15), 0.19, dustI);
    if (dustJ > 0.5) { this.puff((t - fine) % 0.8 + 10, 10.1, LEFT, ground(LEFT, -3) + 0.3, -2.86, 0, 6, 0.03); this.puff((t - fine + 0.4) % 0.8 + 10, 10.1, RIGHT, ground(RIGHT, -3) + 0.28, -2.84, 8, 6, 0.03); }
    // Laughing: hands on tummies, bodies shaking.
    const ha = during(t, laugh - 0.05, spin - 0.1, 0.25), shake = Math.sin(t * 13);
    for (const [who, n] of [[jack, 0], [jill, 1]]) {
      const w = Math.sin(t * 13 + n * 1.2);
      who.body.rotation.x += (-0.1 + 0.06 * w) * ha; who.body.scale.y = 1 - 0.018 * w * ha;
      who.head.rotation.x += (-0.16 + 0.05 * w) * ha; who.head.rotation.z += (n ? -0.12 : 0.12) * ha;
      armTo(who, 0, -0.05, who.torso * 0.3, 0.19 + 0.01 * shake, ha);
      armTo(who, 1, 0.05, who.torso * 0.28, 0.2 + 0.01 * shake, ha);
    }
    // The pail: a hat; lifted off by Jill; set down between them; given back.
    if (off < 1) {
      this.hat(0.2 * off, 0.12);
      const hatted = this.carry;
      jill.group.updateWorldMatrix(true, true);
      jack.skull.updateWorldMatrix(true, false);
      V.set(0.12, JACK.head * 0.95 + 0.2 * off, JACK.head * 0.35); jack.skull.localToWorld(V);
      reachFor(jill, 0, V.x + 0.06, V.y, V.z, ramp(t, fine - 0.75, fine - 0.3));
      jill.body.rotation.z += 0.12 * ramp(t, fine - 0.75, fine - 0.3);
      this.carry = hatted;
    } else {
      // From over Jack's head down to the grass between them; and from there, by Jill's hand, to Jack's.
      const xd = mid + 0.02, zd = -2.8, yd = ground(xd, zd) + 0.005, tall = PAIL.tall + PAIL.bow;
      const down = ramp(t, fine + 0.15, fine + 0.8);
      this.hat(0.2);
      if (down < 1) {
        const above = this.carry;
        // The hand that takes it: over the head, then in front of the two of them.
        jack.skull.updateWorldMatrix(true, false);
        jack.skull.localToWorld(V.set(0.12, JACK.head * 1.15, JACK.head * 0.35));
        const hx = V.x, hy = V.y, hz = V.z;
        reachFor(jill, 0, mix(hx + 0.06, xd, down), mix(hy, yd + tall, down), mix(hz, zd, down) + 0.12 * Math.sin(Math.PI * down), 1 - ramp(t, fine + 0.7, fine + 1.0));
        this.carry = () => {
          above(); H2.copy(this.pail.position); Q.copy(this.pail.quaternion);
          this.pail.rotation.set(0, 0.5, 0); Q2.copy(this.pail.quaternion);
          const go = smooth(down * 1.25);
          this.pail.position.set(mix(H2.x, xd, go) + 0.17 * Math.sin(Math.PI * go), mix(H2.y, yd, down), mix(H2.z, zd, go) + 0.2 * Math.sin(Math.PI * go));
          this.pail.quaternion.copy(Q).slerp(Q2, down); this.pail.bow.rotation.x = 1.35;
        };
      } else {
        // The bow lies over until a hand takes it.
        const takes = ramp(t, given - 0.95, given - 0.65), lifts = ramp(t, given - 0.65, given - 0.1), his = ramp(t, given - 0.35, given);
        const hx = mix(xd, RIGHT - 0.2, lifts), hy = mix(yd + tall, ground(RIGHT, -3) + 0.45, lifts), hz = mix(zd, -2.88, lifts);
        const mine = takes * (1 - ramp(t, given - 0.15, given + 0.15));
        jill.body.rotation.x += 0.35 * takes * (1 - lifts); jill.head.rotation.x -= 0.15 * takes * (1 - lifts);
        reachFor(jill, 1, hx, hy, hz, mine);
        this.carrying(0, 0.1); // where his hand ends
        if (his < 1) { jack.arms[0].shoulder.rotation.set(0, 0, -0.16); jack.arms[0].elbow.rotation.set(-0.18, 0, 0); }
        if (ha > 0) armTo(jack, 0, -0.05, jack.torso * 0.3, 0.19 + 0.01 * shake, ha);
        if (join > 0 && inner === 0) reachFor(jack, 0, mid - 0.01, y, -2.9, join);
        if (his < 1) reachFor(jack, 0, hx, hy, hz, ramp(t, given - 0.75, given - 0.4));
        if (lifts < 1) this.carry = () => { this.pail.position.set(hx, hy - tall, hz); this.pail.rotation.set(0, 0.5, 0); this.pail.bow.rotation.x = 1.35 * (1 - takes); this.fill(0); };
        else {
          this.held(0, jack, 0.05 * Math.sin(T * 2.2) * his); const hand = this.carry;
          this.carry = () => { hand(); this.pail.position.lerp(H2.set(hx, hy - tall, hz), 1 - his); };
        }
      }
    }
    const merry = t > laugh - 0.1 && t < spun + 0.2;
    look(jack, t < rise ? 'open' : merry ? 'happy' : 'open', merry || k > 0.5 && t < stood + 0.5 ? 'laugh' : 'smile');
    look(jill, merry || t < rise ? 'happy' : 'open', merry || t < rise || k > 0.5 && t < stood + 0.5 ? 'laugh' : 'smile');
  },

  /**
   * Arms never snap: when one act takes an arm over from another, it gets there
   * over a few pictures. Only while the clock runs smoothly on; a jump in time
   * (a new step chosen, a picture of one moment) shows the pose itself.
   */
  soften(T) {
    const gone = T - (this.softT ?? -9), much = gone < 0 || gone > 0.2 ? 1 : 1 - Math.exp(-gone / 0.075);
    this.softT = T;
    let n = 0;
    this.soft ??= Array.from({ length: 8 }, () => new THREE.Quaternion());
    for (const who of [this.jack, this.jill]) for (const arm of who.arms) for (const o of [arm.shoulder, arm.elbow]) o.quaternion.copy(this.soft[n].slerp(o.quaternion, much)), n += 1;
  },

  /* --------------------------------------------------------- each step -- */

  tick() {
    if (this.root && showing(this.el)) this.act(clamp(stepNumber(), 1, 8), stepSeconds(), lessonSeconds(), spoken(this.words));
  },
  /** Everything as it is `t` seconds into a step (`T` into the lesson), by one language's times. */
  act(step, t, T, words) {
    const w = words[step - 1], { jack, jill } = this, last = this.lasts[step - 1];
    if (!w) return;
    rest(jack); rest(jill);
    for (const l of Object.values(this.lines)) l.visible = false;
    this.names?.forEach((n) => { n.visible = false; });
    this.stars.forEach((s) => { s.visible = false; });
    this.butterfly.visible = false;
    M.makeScale(0, 0, 0);
    for (let i = 0; i < 70; i += 1) this.drops.setMatrixAt(i, M);
    for (let i = 0; i < 24; i += 1) this.dust.setMatrixAt(i, M);
    this.swell(0);
    this.fill(0);
    this.pail.bow.rotation.x = 0;
    this.roller.rotation.x = 0;
    this.rope.visible = true;
    this.rope.position.y = WELL.bar; this.rope.scale.y = WELL.bar - 0.8;
    this.carry = null;

    this[`step${step}`](t, T, w, last);

    // A blink now and then, but never in the middle of a face that acts.
    for (const who of [jack, jill]) if (who.face.open.visible && who.face.smile.visible && (T + who.seed) % 3.7 < 0.12) look(who, 'shut', 'smile');
    for (const who of [jack, jill]) who.body.scale.y *= 1 + 0.008 * Math.sin(T * 1.8 + who.seed);
    this.soften(T);
    this.carry?.();
    this.drops.instanceMatrix.needsUpdate = true;
    this.dust.instanceMatrix.needsUpdate = true;
  },

  /** Hello: hand in hand round the foot of the hill, a wave, the title. */
  step1(t, T, w, last) {
    const { jack, jill } = this, k = glide(line(t, -0.3, 2.1)), going = during(t, -1, 2.15, 0.3);
    const xJ = mix(RIGHT - 0.32, RIGHT, k), xI = mix(LEFT - 0.05, LEFT, k), z = mix(-4.15, -3, k), gone = (z + 4.15) * 1.0;
    stand(jill, xI, z, 0.12, { gone, much: going, stepLong: 0.22 }); stand(jack, xJ, z, mix(0.25, -0.06, k), { gone, much: going, stepLong: 0.22 });
    this.passed(ramp(t, 2.25, 2.75), 0.1, 0.3 * Math.sin(T * 4.4) * going + 0.05 * Math.sin(T * 2.2));
    const joined = 1 - ramp(t, 1.9, 2.2), x = (xJ + xI) / 2;
    reachFor(jack, 0, x, ground(x, z) + 0.47, z + 0.05, joined); reachFor(jill, 1, x, ground(x, z) + 0.47, z + 0.05, joined);
    const waves = during(t, 2.2, last - 1.4, 0.4), hello = during(t, 0.2, 2.0, 0.3);
    wave(jill, 0, t, Math.max(waves, hello)); wave(jack, 1, t + 0.2, during(t, 2.75, last - 1.4, 0.4));
    const nod = bell(t, w.title, w.title + 0.4), nod2 = bell(t, w.title + 0.45, w.title + 0.85);
    jack.group.position.y += 0.12 * nod; jill.group.position.y += 0.12 * nod2;
    const talk = t < last - 1.4 ? 'laugh' : 'smile';
    look(jack, 'open', talk); look(jill, 'open', talk);
    this.write('title', t, w.title - 0.1);
  },

  /** Went up the hill. */
  step2(t, T, w, last) {
    const { jack, jill } = this, a = w.go, b = last - 2.55, stop = [a + 3.1, a + 6.0];
    if (t < a - 0.35) {
      this.foot(t, T);
      const h1 = bell(t, w.jack, w.jack + 0.42), h2 = bell(t, w.jill, w.jill + 0.42);
      jack.group.position.y += 0.15 * h1; jill.group.position.y += 0.15 * h2;
      wave(jack, 1, t, during(t, w.jack - 0.1, w.jack + 0.6, 0.2)); wave(jill, 0, t, during(t, w.jill - 0.1, w.jill + 0.6, 0.2));
      look(jack, 'open', 'laugh'); look(jill, 'open', 'laugh');
    } else {
      this.climb(t, a, b, last - 1.35, stop);
      // Halfway: phew! a hand across the brow; then they look up and point to the well.
      const wipe = during(t, stop[0] + 0.1, stop[0] + 1.35, 0.3), see = during(t, stop[0] + 1.4, stop[1] - 0.05, 0.35);
      for (const [who, i] of [[jack, 1], [jill, 1]]) {
        const R = who.R, x = R * mix(0.7, -0.5, 0.5 + 0.5 * Math.sin((t - stop[0]) * 4.6));
        armTo(who, i, x, who.torso + R * 1.5, R * 1.02, wipe);
        who.head.rotation.x -= 0.16 * see; who.head.rotation.y += 0.45 * see;
        if (see > 0) gaze(who, 0.8 * see, 0.6 * see);
      }
      if (wipe > 0.4) { look(jack, 'shut', 'oh'); look(jill, 'shut', 'oh'); }
      if (see > 0) {
        reachFor(jack, 1, jack.group.position.x + 0.5, jack.group.position.y + 1.02, -2.95, see);
        look(jack, 'open', 'laugh'); look(jill, 'open', 'laugh');
      }
      // At the top: hurray.
      const yes = during(t, b + 0.25, last - 0.9, 0.25);
      if (yes > 0) { wave(jack, 1, t, yes); look(jack, 'happy', 'laugh'); }
    }
    // A butterfly goes by while they rest.
    const f = line(t, stop[0] - 0.9, stop[1] + 1.6);
    if (f > 0 && f < 1) {
      const b1 = this.butterfly;
      b1.visible = true;
      // In from the right, round in front of the two of them, and away over the well: never across the words.
      b1.position.set(3.0 - 2.75 * Math.sin(Math.PI * f) ** 0.8, mix(1.55, 2.75, smooth(f)) + 0.08 * Math.sin(f * 19), -2.75);
      b1.rotation.set(0, 0.2, mix(0.5, -0.5, smooth((f - 0.4) / 0.2)) + 0.15 * Math.sin(f * 19));
      const beat = 0.25 + 0.95 * Math.abs(Math.sin(T * 9));
      b1.wings[0].rotation.y = beat; b1.wings[1].rotation.y = -beat;
      b1.scale.setScalar(1.5 * smooth(f / 0.06) * smooth((1 - f) / 0.06));
    }
    const up = (at) => Math.min(pop(t, at - 0.05), 1.2 * smooth((a + 0.1 - t) / 0.25));
    this.named(0, jack, up(w.jack)); this.named(1, jill, up(w.jill));
    this.write('climb', t, w.jack - 0.1);
  },

  /** To fetch a pail of water. */
  step3(t, T, w) {
    this.fetch(t, T, Math.min(0.75, w.water - 0.7), w.water, w.water + 0.55, w.water + 2.6, w.water + 3.6);
    this.write('fetch', t, w.first - 0.1);
  },

  /** Jack fell down and broke his crown. */
  step4(t, T, w) {
    const land = Math.max(w.fell + 1.75, w.crown - 0.05), crown = land + 0.18;
    this.fall(t, T, 0.05, w.fell - 0.08, land, crown, w.again, w.fell + 2.1);
    this.write('fall', t, w.first - 0.1);
  },

  /** And Jill came tumbling after. */
  step5(t, T, w) {
    const pause = w.again ? [w.tumbling + 1.35, w.again] : null;
    const land = w.again ? w.again + 1.15 : w.tumbling + 2.35;
    this.follow(t, T, w.came, w.tumbling - 0.05, land, pause, land + (w.again ? -0.35 : 0.15), land + (w.again ? 0.8 : 1.65));
    this.write('after', t, w.first - 0.1);
  },

  /** Up they get! */
  step6(t, T, w, last) {
    this.up(t, T, { rise: w.up - 0.05, stood: w.up + 1.0, fine: w.fine, laugh: Math.max(w.laugh, w.fine + 0.9), spin: last - 3.5, spun: last - 2.3, given: last - 1.15 });
    this.write('up', t, w.fine - 0.4);
  },

  /** The whole rhyme, each act at its own words. */
  step7(t, T, w, last) {
    const { jack, jill } = this;
    const go = w.jack + 0.35, wet = w.water, top = wet - 0.95, slip = clamp(wet + 1.45, w.fell - 0.05, w.fell + 0.3);
    const up = Math.min(wet + 0.75, slip - 0.85), off = up + 0.35;
    const land = Math.max(slip + 1.5, w.crown), trip = w.tumbling - 0.05, sat = trip + 2.0, roll = sat - 0.1, hat = sat + 1.2;
    const left = last - 1.2 - hat, rise = hat + left * 0.12;
    if (t < go - 0.35) {
      this.foot(t, T);
      const beat = during(t, 0.2, w.jack, 0.3);
      clap(jill, t, beat); wave(jack, 1, t, beat);
      jack.group.position.y += 0.1 * bell(t, w.jack, w.jack + 0.35); jill.group.position.y += 0.1 * bell(t, w.jack + 0.2, w.jack + 0.55);
      look(jack, 'open', 'laugh'); look(jill, 'open', 'laugh');
    } else if (t < top) this.climb(t, go, top - 0.2, wet - 0.24);
    else if (t < off + 0.05) {
      this.fetch(t, T, top + 0.35, wet, wet + 0.12, up, off);
      // Jill may still be on her way round to the handle.
      if (t < wet - 0.1) { const { carry } = this; const ropeY = this.rope.scale.y; rest(jill); this.crossing(t, go, top - 0.2, wet - 0.24); this.winding(-line(t, top + 0.35, wet) * TAU * 1.2, ramp(t, wet - 0.4, wet - 0.1)); this.carry = carry; this.rope.scale.y = ropeY; }
    } else if (t < w.came - 0.15) this.fall(t, T, off + 0.05, slip, land, land + 0.15, null, Math.min(land - 0.3, w.came - 1.75));
    else if (t < rise - 0.45) this.follow(t, T, w.came, trip, sat, null, roll, hat);
    else this.up(t, T, { rise, stood: rise + Math.min(1, left * 0.13), fine: hat + left * 0.36, laugh: hat + left * 0.45, spin: hat + left * 0.68, spun: hat + left * 0.83, given: hat + left });
    if (t > w.jack - 0.1) {
      const starts = [['climb', w.jack], ['fetch', w.first2], ['fall', w.first3], ['after', w.first4], ['up', hat + left * 0.3]];
      starts.forEach(([key, at], i) => this.write(key, t, at - 0.1, (starts[i + 1]?.[1] ?? 999) - 0.1));
    } else this.write('title', t, 0.1, w.jack - 0.1);
  },
  /** Only Jill's part of the climb: on round the well. */
  crossing(t, a, b, c) {
    const { jack } = this, keep = jack.group.position.clone(), turn = jack.group.rotation.clone();
    const bones = [jack.hips, jack.body, jack.head, ...jack.legs.flatMap((l) => [l.thigh, l.shin, l.foot]), ...jack.arms.flatMap((l) => [l.shoulder, l.elbow])].map((o) => [o, o.position.clone(), o.quaternion.clone()]);
    this.climb(t, a, b, c);
    jack.group.position.copy(keep); jack.group.rotation.copy(turn);
    for (const [o, p, q] of bones) { o.position.copy(p); o.quaternion.copy(q); }
  },

  /** Bye-bye: a wave, and hand in hand up the path again, carefully; from halfway, one more wave. */
  step8(t, T, w, last) {
    const { jack, jill } = this, a = w.bye + 2.3, b = Math.min(a + 3.9, last - 2.4), k = glide(line(t, a, b));
    const turned = ramp(t, a - 0.45, a) * (1 - ramp(t, b, b + 0.45)), going = during(t, a, b + 0.1, 0.25);
    const xJ = mix(RIGHT, -0.36, k), xI = mix(LEFT, -0.9, k);
    stand(jack, xJ, pathZ(xJ), mix(-0.06, 0.85, turned), { gone: (xJ - RIGHT) * 1.35, much: going, stepLong: 0.2, lift: 0.09 });
    stand(jill, xI, pathZ(xI), mix(0.1, 0.85, turned), { gone: (xI - LEFT) * 1.35 + 0.1, much: going, stepLong: 0.2, lift: 0.09 });
    for (const who of [jack, jill]) { who.body.rotation.x += 0.16 * turned; who.head.rotation.y -= 0.25 * turned; }
    const away = during(t, a - 0.75, b + 1.05, 0.5);
    this.passed(1 - away, 0.1 + 0.06 * k, 0.05 * Math.sin(T * 2.2));
    const join = during(t, a - 0.3, b + 0.5, 0.35), x = (xJ + xI) / 2, y = (jack.group.position.y + jill.group.position.y) / 2 + 0.5;
    reachFor(jack, 0, x + 0.02, y, pathZ(x) + 0.16, join); reachFor(jill, 1, x - 0.02, y, pathZ(x) + 0.16, join);
    const cheer = during(t, 0.1, w.bye - 0.15, 0.25);
    clap(jill, t, cheer); wave(jack, 1, t, cheer);
    jill.group.position.y += 0.08 * Math.abs(Math.sin(t * 5)) * cheer; jack.group.position.y += 0.08 * Math.abs(Math.cos(t * 5)) * cheer;
    const bye = during(t, w.bye - 0.1, a - 0.75, 0.3);
    wave(jill, 0, t, Math.max(bye, ramp(t, b + 0.4, b + 0.8))); wave(jack, 1, t + 0.15, Math.max(bye, ramp(t, b + 1.0, b + 1.35)));
    const m = turned > 0.5 ? 'smile' : 'laugh';
    look(jack, 'open', m); look(jill, 'open', m);
    this.write('bye', t, w.bye - 0.1);
  },

  remove() {
    unmake(this.jack); unmake(this.jill);
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material?.map) o.material.map.dispose(); if (o.material) o.material.dispose(); });
    this.el.removeObject3D('mesh');
    this.root = null;
  },
});
