/**
 * "Air around us" as a little play on one page of soft sky
 * (tools/build/airaround.js).
 *
 *   hawakhel   a low green stand close to the child with a pale round of
 *              light behind it, one girl (hawa-girl.js), and each thing the
 *              wind moves, made to order: a wind sock, a kite, a pinwheel,
 *              three wet clothes, a heap of leaves, far windmills and a
 *              house, a boat on water, a balloon, a feather
 *
 * The voice says "we cannot see air", so air is never drawn: no streaks, no
 * swirls. It is seen only by what it moves, and it always goes the same way,
 * from the child's left to the right. When it is still, everything hangs.
 *
 * Every frame asks only "it is second 2.1 of step 3" (lesson-seconds.js), so
 * it is the same on every headset and holds still when the teacher pauses.
 * What must fall on a word falls on it in each of the four recordings: CUES
 * has the second each word is said.
 *
 * Everything is in the land's own metres: the child is at 0 0 0, eyes
 * 1.25 m up, looking along -z.
 */

import {
  Ribbon, armTo, clap, fill, gaze, inWind, look, makeGirl, placeOf, puffCheeks, reachFor, rest, spread, streamLine, stride, unmakeGirl, wave,
} from './hawa-girl.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2, HALF = Math.PI / 2;
const clamp = (k, low, high) => (k < low ? low : k > high ? high : k);
const clamp01 = (k) => clamp(k, 0, 1);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 between two moments, 0 outside, `soft` seconds to rise and to fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.2 * Math.sin(Math.PI * u)); };
const rnd = (i, salt = 0) => { const n = Math.sin(i * 127.1 + salt * 311.7 + 0.37) * 43758.5453; return n - Math.floor(n); };

const EYE = 1.25, FOCAL = 437;
/** The place that is at (`sx`, `sy`) of the teacher's flat picture (1280 by 720) when it is `d` metres off. */
const spot = (sx, sy, d) => new THREE.Vector3(((sx - 640) / FOCAL) * d, EYE + ((360 - sy) / FOCAL) * d, -d);

const UP = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
const V3 = new THREE.Vector3(), TINT = new THREE.Color();
const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), EUL = new THREE.Euler();

/** The top of the stand, and its middle. */
const TOP = 0.45, STAND = { x: 0, z: -2.6, rx: 2.5, rz: 0.86 };

/* ---------------------------------------------------------------- cues -- */

/** The second of its step at which each word is said, in each recording (read off the clips' loudness). */
const CUES = {
  hello: { feel: { en: 2.0, hi: 2.3, mr: 2.4, or: 2.9 }, word: { en: 4.3, hi: 5.4, mr: 6.2, or: 7.5 } },
  sock: {
    feel: { en: 2.1, hi: 2.2, mr: 2.5, or: 3.3 }, word: { en: 4.4, hi: 5.25, mr: 5.2, or: 6.6 },
    look: { en: 5.1, hi: 6.4, mr: 6.2, or: 8.2 }, fills: { en: 5.95, hi: 8.3, mr: 8.3, or: 10.3 },
  },
  kite: {
    lifts: { en: 0.8, hi: 0.55, mr: 0.8, or: 0.6 }, up1: { en: 1.75, hi: 1.15, mr: 1.7, or: 1.2 },
    up2: { en: 2.7, hi: 1.8, mr: 2.7, or: 2.15 }, high: { en: 3.4, hi: 2.7, mr: 3.8, or: 3.3 },
  },
  pinwheel: { turns: { en: 0.8, hi: 0.55, mr: 0.8, or: 0.75 }, round: { en: 1.95, hi: 1.35, mr: 1.85, or: 1.65 } },
  clothes: { flaps: { en: 0.75, hi: 2.3, mr: 2.6, or: 3.5 }, dry: { en: 3.6, hi: 4.4, mr: 4.7, or: 6.0 } },
  leaves: { whoosh: { en: 0.4, hi: 0.3, mr: 0.25, or: 0.3 }, word: { en: 1.95, hi: 1.35, mr: 2.1, or: 2.6 }, dance: { en: 3.2, hi: 3.4, mr: 4.3, or: 5.3 } },
  windmill: { turns: { en: 1.3, hi: 1.9, mr: 2.2, or: 3.0 }, word: { en: 2.6, hi: 2.1, mr: 2.9, or: 3.7 }, light: { en: 4.8, hi: 5.15, mr: 5.8, or: 7.35 } },
  sailboat: { push: { en: 0.9, hi: 1.0, mr: 1.1, or: 1.3 }, word: { en: 2.4, hi: 2.3, mr: 2.6, or: 2.45 }, moves: { en: 2.8, hi: 2.9, mr: 3.3, or: 3.1 } },
  balloon: { blow: { en: 0.6, hi: 0.9, mr: 0.9, or: 0.9 }, word: { en: 1.6, hi: 0.6, mr: 0.7, or: 0.7 }, big1: { en: 3.15, hi: 3.35, mr: 3.5, or: 3.8 }, big2: { en: 4.15, hi: 4.4, mr: 4.55, or: 4.85 } },
  breathe: { in: { en: 0.6, hi: 0.8, mr: 0.8, or: 1.0 }, out: { en: 2.0, hi: 2.75, mr: 3.2, or: 3.6 }, live: { en: 3.4, hi: 4.15, mr: 4.85, or: 5.4 } },
  bye: { all: { en: 1.8, hi: 1.6, mr: 1.7, or: 2.3 }, every: { en: 3.7, hi: 4.0, mr: 4.3, or: 5.2 } },
};
const ACTS = Object.keys(CUES);

/** The language the class is hearing: the folder of the clip that is playing, or else the one the page was opened in. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* ------------------------------------------------------------- drawing -- */

function solid(parts, { material = flatMaterial(), shadow = true, takes = false } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = takes;
  return mesh;
}
const own = (more = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, ...more });

/** A flat piece cut to a shape. `draw` is given the THREE.Shape. */
function cut(draw, thick) {
  const shape = new THREE.Shape();
  draw(shape);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 10 });
  geometry.translate(0, 0, -thick / 2);
  return geometry;
}
const corners = (points) => (s) => { points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); };

function bar(from, to, r0, r1, color, sides = 10) {
  A.fromArray(from); B.fromArray(to);
  const axis = B.clone().sub(A), long = axis.length();
  const matrix = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, axis.normalize()), new THREE.Vector3(1, 1, 1));
  return { geometry: new THREE.CylinderGeometry(r1, r0, long, sides), matrix, color, shade: [0.9, 1.05] };
}

/** A string between two places, that can hang a little: a row of thin bars, set anew each frame. */
class Cord {
  constructor(count, r, color) {
    this.count = count;
    this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 6), new THREE.MeshBasicMaterial({ color }), count);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
  }

  set(from, to, sag) {
    const at = (k, out) => { out.lerpVectors(from, to, k); out.y -= sag * 4 * k * (1 - k); return out; };
    for (let i = 0; i < this.count; i += 1) {
      at(i / this.count, A); at((i + 1) / this.count, B);
      C.copy(B).sub(A);
      const long = C.length() || 0.001;
      M.compose(V.copy(A).add(B).multiplyScalar(0.5), Q.setFromUnitVectors(UP, C.divideScalar(long)), S.set(1, long * 1.02, 1));
      this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** A round of light, soft at its rim. */
function light(size, color, strong = 1, core = 0.86) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 127);
  g.addColorStop(0, `rgba(255,255,255,${strong})`);
  g.addColorStop(core, `rgba(255,255,255,${strong * (core > 0.5 ? 0.92 : 0.5)})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

function makeStand() {
  const round = (r, high, y, color, shade) => ({ geometry: new THREE.CylinderGeometry(r, r, high, 56), matrix: place(STAND.x, y, STAND.z, { sx: STAND.rx, sz: STAND.rz }), color, shade });
  return solid([
    round(1, 0.1, TOP - 0.05, '#86cc66', [0.94, 1]),
    round(0.985, 0.36, TOP - 0.28, '#fbf3df', [0.8, 1]),
  ], { shadow: false, takes: true });
}

/* ----------------------------------------------------------- wind sock -- */

const SOCK = { rings: 20, round: 20, long: 1.12, mouth: 0.225, end: 0.12 };
/** On its pole; the group's place is the foot of the pole. The cloth is bent each frame: limp, it hangs from its hoop; the wind fills it from the mouth to the end. */
function makeSock() {
  const group = new THREE.Group(), high = 1.86;
  group.add(solid([
    { geometry: new THREE.CylinderGeometry(0.17, 0.2, 0.07, 24), matrix: place(0, 0.035, 0), color: '#c98d4c' },
    { geometry: new THREE.CylinderGeometry(0.028, 0.034, high, 14), matrix: place(0, high / 2, 0), color: '#f7f7f4' },
    { geometry: new THREE.SphereGeometry(0.05, 14, 10), matrix: place(0, high + 0.02, 0), color: '#ffcf3a' },
    bar([0, high - 0.02, 0], [0.13, high - 0.02, 0.0], 0.018, 0.018, '#8d99a6'),
    { geometry: new THREE.TorusGeometry(SOCK.mouth, 0.016, 8, 30), matrix: place(0.13, high - 0.02, 0, { ry: HALF }), color: '#8d99a6' },
  ]));
  const { rings, round } = SOCK, bands = 5, per = rings / bands;
  const g = new THREE.BufferGeometry(), index = [], colour = [], c = new THREE.Color();
  for (let b = 0; b < bands; b += 1) {
    c.set(b % 2 ? '#ffffff' : '#ff5200');
    for (let i = 0; i <= per; i += 1) for (let j = 0; j <= round; j += 1) colour.push(c.r, c.g, c.b);
    const first = b * (per + 1) * (round + 1);
    for (let i = 0; i < per; i += 1) for (let j = 0; j < round; j += 1) {
      const a = first + i * (round + 1) + j, d = a + round + 1;
      index.push(a, d, a + 1, a + 1, d, d + 1);
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(colour.length), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colour), 3));
  g.setIndex(index);
  const cloth = new THREE.Mesh(g, own());
  cloth.position.set(0.13, high - 0.02, 0);
  cloth.frustumCulled = false;
  cloth.userData.castShadow = true;
  group.add(cloth);
  const spine = Array.from({ length: rings + 1 }, () => ({ x: 0, y: 0, turn: 0, full: 0 }));
  const blow = (k, T) => {
    let x = 0, y = 0;
    spine.forEach((s, i) => {
      const u = i / rings;
      const full = smooth(k * 1.7 - 0.7 * u);
      const hang = HALF * Math.exp(-i / 1.5) + 0.04 * Math.sin(T * 1.4 - u * 2) * (1 - full);
      s.turn = lerp(hang, HALF - 0.05 + 0.07 * full * u * Math.sin(T * 9 - u * 5), full);
      s.full = full;
      if (i) { x += Math.sin(s.turn) * (SOCK.long / rings); y -= Math.cos(s.turn) * (SOCK.long / rings); }
      s.x = x; s.y = y;
    });
    const p = g.getAttribute('position');
    let n = 0;
    for (let b = 0; b < bands; b += 1) for (let i = 0; i <= per; i += 1) {
      const s = spine[b * per + i], u = (b * per + i) / rings;
      const r = lerp(SOCK.mouth, SOCK.end, u), near = Math.exp(-(b * per + i) / 1.6);
      // Limp cloth falls together: flat from front to back it is still as wide, but creased.
      const wide = r * lerp(0.62, 1.04 + 0.03 * Math.sin(T * 13 + u * 9), Math.max(s.full, near)), deep = r * lerp(0.3, 1.04, Math.max(s.full, near));
      const crease = 0.2 * (1 - Math.max(s.full, near));
      for (let j = 0; j <= round; j += 1) {
        const a = (j / round) * TAU, k2 = 1 + crease * Math.cos(a * 4 + 0.5);
        const e = Math.cos(a) * wide * k2;
        p.setXYZ(n, s.x + Math.cos(s.turn) * e, s.y + Math.sin(s.turn) * e, Math.sin(a) * deep * k2);
        n += 1;
      }
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  };
  return { group, blow };
}

/* ---------------------------------------------------------------- kite -- */

const KITE = { up: 0.44, down: 0.62, side: 0.46 };
function makeKite() {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const { up, down, side } = KITE;
  const paper = own();
  body.add(solid([
    { geometry: cut(corners([[0, 0], [0, up], [-side, 0]]), 0.012), color: '#f0142f' },
    { geometry: cut(corners([[0, 0], [0, up], [side, 0]]), 0.012), color: '#ffb400' },
    { geometry: cut(corners([[0, 0], [0, -down], [-side, 0]]), 0.012), color: '#ffb400' },
    { geometry: cut(corners([[0, 0], [0, -down], [side, 0]]), 0.012), color: '#f0142f' },
    bar([0, -down, 0.014], [0, up, 0.014], 0.011, 0.011, '#8a4b1f', 8),
    bar([-side, 0, 0.018], [side, 0, 0.018], 0.011, 0.011, '#8a4b1f', 8),
  ], { material: paper }));
  const tail = new Ribbon(1.0, 0.03, ['#c43b2a'], { count: 16 });
  const bows = [0, 1, 2, 3].map((i) => {
    const color = ['#19a7a0', '#ff7a2e', '#7a55d8', '#19a7a0'][i];
    const b = solid([-1, 1].map((s) => ({ geometry: new THREE.ConeGeometry(0.06, 0.13, 10), matrix: place(s * 0.06, 0, 0, { rz: s * HALF, sz: 0.4 }), color, shade: [0.94, 1.04] })));
    group.add(b);
    return b;
  });
  group.add(tail.mesh);
  const blow = (k, T, floor = -99) => {
    tail.mesh.position.set(0, -down, 0).applyEuler(body.rotation);
    tail.blow(k * 0.9, T, { seed: 0.7, lift: 1.25, wave: 0.42, floor: floor - tail.mesh.position.y });
    bows.forEach((b, i) => {
      const at = 4 * (i + 1) - 1, p = tail.line[at], q = tail.line[Math.min(16, at + 1)];
      b.position.copy(tail.mesh.position).add(p);
      b.rotation.z = Math.atan2(q.y - p.y, q.x - p.x) + HALF;
    });
  };
  return { group, body, blow, paper };
}

/* ------------------------------------------------------------ pinwheel -- */

/** The group's place is where the hand holds the stick; the wheel is `stick` up it. */
const WHEEL = { r: 0.55, stick: 0.72 };
function makePinwheel() {
  const group = new THREE.Group();
  const { r, stick } = WHEEL;
  group.add(solid([
    bar([0, -0.32, 0], [0, stick, 0], 0.022, 0.02, '#ffffff', 12),
    ...[0, 1, 2, 3, 4].map((i) => ({ geometry: new THREE.CylinderGeometry(0.0235, 0.0235, 0.07, 12), matrix: place(0, -0.26 + i * 0.2, 0), color: '#ff5a7a' })),
  ]));
  const wheel = new THREE.Group();
  wheel.position.set(0, stick, 0.05);
  const parts = [];
  [['#f0142f', '#a80d22'], ['#ffb000', '#d97a00'], ['#0f6fe8', '#0a48a0'], ['#12a045', '#0a6e2c']].forEach(([front, fold], i) => {
    const m = place(0, 0, 0, { rz: i * HALF });
    // The sail, and the corner of it that is brought to the middle: the darker back of the paper.
    parts.push({ geometry: cut((s) => { s.moveTo(0, 0); s.lineTo(0, r); s.quadraticCurveTo(r * 0.5, r * 0.98, r * 0.66, r * 0.52); s.quadraticCurveTo(r * 0.5, r * 0.12, 0, 0); }, 0.012), matrix: m.clone(), color: front });
    parts.push({ geometry: cut((s) => { s.moveTo(0, 0); s.lineTo(0, r); s.quadraticCurveTo(r * 0.3, r * 0.55, 0, 0); }, 0.014), matrix: m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.012)), color: fold });
  });
  parts.push({ geometry: new THREE.SphereGeometry(0.065, 18, 12), matrix: place(0, 0, 0.03, { sz: 0.6 }), color: '#ffffff' });
  wheel.add(solid(parts, { material: own() }));
  group.add(wheel);
  return { group, wheel };
}

/* ------------------------------------------------------------- clothes -- */

const LINE = { high: 1.98, step: 0.63, w: 0.57, h: 1.34 };
function clothPicture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 488;
  const c = canvas.getContext('2d');
  const shape = (color, points) => { c.fillStyle = color; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  if (kind === 'shirt') {
    shape('#f0301f', [[62, 6], [100, 6], [128, 34], [156, 6], [194, 6], [252, 96], [206, 140], [192, 118], [192, 400], [64, 400], [64, 118], [50, 140], [4, 96]]);
    // Yellow, not white: white bands were lost against the pale round of light and the shirt fell to pieces.
    c.fillStyle = '#ffc21f';
    for (const y of [180, 250, 320]) c.fillRect(64, y, 128, 30);
    c.fillStyle = '#c9362c'; c.fillRect(64, 388, 128, 12);
  } else if (kind === 'frock') {
    shape('#ffb300', [[78, 6], [102, 6], [106, 40], [150, 40], [154, 6], [178, 6], [184, 150], [250, 440], [6, 440], [72, 150]]);
    c.fillStyle = '#f02a7c'; c.fillRect(70, 142, 116, 24);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i += 1) for (let j = 0; j < 6; j += 1) { c.beginPath(); c.arc(16 + j * 46 + (i % 2) * 22, 200 + i * 46, 10, 0, TAU); c.fill(); }
    c.fillStyle = '#f02a7c'; c.fillRect(0, 418, 256, 22);
    c.globalCompositeOperation = 'source-over';
  } else {
    shape('#0f6fe8', [[50, 6], [206, 6], [232, 460], [144, 460], [128, 170], [112, 460], [24, 460]]);
    c.fillStyle = '#ffffff'; c.fillRect(48, 6, 160, 26);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#9fd0ff';
    for (let y = 80; y < 440; y += 62) c.fillRect(0, y, 256, 16);
    c.fillStyle = '#ffb400'; c.fillRect(0, 436, 256, 24);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
/** Two poles, a line and three wet clothes; the group's place is on the ground under the middle of the line. */
function makeClothes() {
  const group = new THREE.Group(), half = LINE.step * 1.5 + 0.1;
  const parts = [];
  for (const s of [-1, 1]) {
    const px = s > 0 ? half + 0.3 : -half;
    parts.push(bar([px, 0, 0], [px, LINE.high + 0.07, 0], 0.032, 0.026, '#c98d4c', 12));
    parts.push({ geometry: new THREE.CylinderGeometry(0.13, 0.16, 0.06, 20), matrix: place(px, 0.03, 0), color: '#a8703a' });
    parts.push({ geometry: new THREE.SphereGeometry(0.045, 12, 8), matrix: place(px, LINE.high + 0.09, 0), color: '#ffcf3a' });
  }
  parts.push(bar([-half, LINE.high, 0], [half + 0.3, LINE.high, 0], 0.009, 0.009, '#6b5a4a', 6));
  const down = 14, over = 8;
  const cloths = ['shirt', 'frock', 'pants'].map((kind, i) => {
    const map = clothPicture(kind);
    const material = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, metalness: 0, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(LINE.w, LINE.h, over, down), material);
    // Nearer the left pole than the right: they stream to the right and must not cross that pole.
    mesh.position.set([-0.73, -0.22, 0.34][i], LINE.high - 0.005, 0.02);
    mesh.frustumCulled = false;
    mesh.userData.castShadow = true;
    group.add(mesh);
    for (const s of [-1, 1]) parts.push({ geometry: new THREE.BoxGeometry(0.03, 0.09, 0.05), matrix: place(mesh.position.x + s * [0.12, 0.09, 0.16][i], LINE.high + 0.01, 0.015), color: '#ff7a2e' });
    return { mesh, material, line: Array.from({ length: down + 1 }, () => new THREE.Vector3()), foot: [0.96, 1.06, 1.1][i] };
  });
  group.add(solid(parts));
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 10, 8), new THREE.MeshStandardMaterial({ color: '#2f9df0', roughness: 0.2, metalness: 0, emissive: '#2f9df0', emissiveIntensity: 0.25 }), 15);
  drops.frustumCulled = false;
  drops.userData.castShadow = false;
  group.add(drops);
  const wet = new THREE.Color('#5d6878'), dryC = new THREE.Color('#ffffff');
  const blow = (k, dry, T) => {
    cloths.forEach(({ mesh, material, line }, i) => {
      streamLine(line, down, LINE.h, k, T, { seed: i * 0.5, lift: 0.98, wave: 0.42 });
      const p = mesh.geometry.getAttribute('position');
      for (let r = 0; r <= down; r += 1) for (let c = 0; c <= over; c += 1) {
        const u = (c / over - 0.5) * LINE.w, v = r / down;
        p.setXYZ(r * (over + 1) + c, u + line[r].x * 0.87, line[r].y, (0.012 + 0.075 * k) * v * Math.sin(T * (1 + 8 * k) - v * 5 + u * 9 + i * 1.3));
      }
      p.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      material.color.copy(wet).lerp(dryC, dry);
      material.emissiveIntensity = 0.1 * dry;
    });
    // Drops from the hems: big and often while they are wet, fewer and fewer, then none.
    for (let i = 0; i < 15; i += 1) {
      const cloth = cloths[i % 3], u = (T * 0.85 + rnd(i, 3)) % 1, hem = cloth.line[down - 1];
      const across = [[-0.13, -0.02, 0.12, -0.08, 0.06], [-0.26, 0, 0.26, -0.13, 0.13], [-0.18, 0.18, -0.13, 0.13, 0.22]][i % 3][Math.floor(i / 3)];
      const y0 = cloth.mesh.position.y + hem.y * [0.84, 0.91, 0.95][i % 3];
      const fall = 1.15 * u * u, size = dry * 1.25 < rnd(i, 5) + 0.12 && y0 - fall > 0.02 && dry < 0.9 ? Math.min(1, u * 7) : 0.0001;
      M.compose(V.set(cloth.mesh.position.x + hem.x * 0.87 + across + k * 0.12 * u, y0 - fall, 0.04), Q.identity(), S.set(size, size * 1.5, size));
      drops.setMatrixAt(i, M);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
  return { group, blow };
}

/* -------------------------------------------------------------- leaves -- */

const LEAVES = 36;
function makeLeaves() {
  const shape = cut((s) => { s.moveTo(0, -0.12); s.bezierCurveTo(0.1, -0.06, 0.085, 0.06, 0, 0.14); s.bezierCurveTo(-0.085, 0.06, -0.1, -0.06, 0, -0.12); }, 0.006);
  const g = mergeParts([
    { geometry: shape, color: '#ffffff', shade: [0.86, 1.05] },
    { geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.3, 5), matrix: place(0, -0.02, 0.004), color: '#b98a54' },
    { geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.3, 5), matrix: place(0, -0.02, -0.004), color: '#b98a54' },
  ]);
  const mesh = new THREE.InstancedMesh(g, own(), LEAVES);
  const c = new THREE.Color();
  for (let i = 0; i < LEAVES; i += 1) mesh.setColorAt(i, c.set(['#ef5206', '#ffab00', '#2f9320', '#d8230f', '#ff8200', '#6fb013'][i % 6]));
  mesh.frustumCulled = false;
  mesh.userData.castShadow = true;
  return mesh;
}

/* ----------------------------------------------------------- windmills -- */

/** One tall white windmill, `high` to its hub; the group's place is its foot. */
function makeMill(high) {
  const group = new THREE.Group(), rotor = new THREE.Group(), r = high * 0.52;
  group.add(solid([
    { geometry: new THREE.CylinderGeometry(high * 0.022, high * 0.05, high, 16), matrix: place(0, high / 2, 0), color: '#ffffff', shade: [0.9, 1] },
    { geometry: new THREE.CapsuleGeometry(high * 0.04, high * 0.08, 4, 12), matrix: place(0, high, 0, { rx: HALF }), color: '#f2f5f8' },
  ], { material: own(), shadow: false }));
  rotor.position.set(0, high, high * 0.1);
  rotor.add(solid([
    { geometry: new THREE.SphereGeometry(high * 0.045, 14, 10), color: '#ff7a5a', matrix: place(0, 0, 0) },
    ...[0, 1, 2].map((i) => ({
      geometry: cut((s) => { s.moveTo(-r * 0.035, 0); s.quadraticCurveTo(-r * 0.05, r * 0.6, 0, r); s.quadraticCurveTo(r * 0.12, r * 0.42, r * 0.05, 0); }, high * 0.012),
      matrix: place(0, 0, 0, { rz: (i * TAU) / 3 }), color: '#ffffff', shade: [0.95, 1],
    })),
    ...[0, 1, 2].map((i) => ({
      geometry: cut(corners([[-r * 0.02, r * 0.8], [r * 0.038, r * 0.8], [r * 0.012, r * 0.95], [-r * 0.008, r * 0.95]]), high * 0.016),
      matrix: place(0, 0, 0, { rz: (i * TAU) / 3 }), color: '#ff7a5a',
    })),
  ], { material: own(), shadow: false }));
  group.add(rotor);
  return { group, rotor, high };
}
/** The far hill with three windmills, a small house, and the wire between. Built where it stands. */
function makeFar() {
  const group = new THREE.Group(), D = 10;
  const at = (sx, sy, d = D) => spot(sx, sy, d);
  group.add(solid([
    { geometry: new THREE.SphereGeometry(1, 36, 16), matrix: place(at(835, 0).x, at(0, 486).y, -D - 0.4, { sx: 5.6, sy: 1.15, sz: 1.6 }), color: '#bfe3b4', shade: [0.9, 1.03] },
  ], { material: own(), shadow: false }));
  const mills = [[716, 440, 3.7], [858, 436, 5.0], [1000, 441, 4.0]].map(([sx, sy, high]) => {
    const mill = makeMill(high);
    mill.group.position.copy(at(sx, sy));
    mill.group.rotation.y = -0.18;
    group.add(mill.group);
    return mill;
  });
  // A small house, nearer than they are.
  const house = new THREE.Group();
  house.position.copy(at(806, 462, 7.4));
  house.rotation.y = -0.08;
  const w = 1.62, h = 0.92;
  house.add(solid([
    { geometry: new THREE.BoxGeometry(w, h, 0.9), matrix: place(0, h / 2, 0), color: '#fff1d6', shade: [0.92, 1] },
    { geometry: cut(corners([[-w * 0.6, 0], [w * 0.6, 0], [0, 0.72]]), 1.06), matrix: place(0, h, 0), color: '#ea4522', shade: [0.9, 1.05] },
    { geometry: new THREE.BoxGeometry(0.34, 0.58, 0.04), matrix: place(0, 0.29, 0.46), color: '#19a7a0' },
    ...[-1, 1].map((s) => ({ geometry: new THREE.BoxGeometry(0.44, 0.44, 0.03), matrix: place(s * 0.5, 0.5, 0.455), color: '#ffffff' })),
  ], { material: own(), shadow: false }));
  const glass = new THREE.MeshBasicMaterial({ color: '#53677f', toneMapped: false });
  const glows = [-1, 1].map((s) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), glass);
    pane.position.set(s * 0.5, 0.5, 0.475);
    const glow = light(1.5, '#ffb91e', 0.95, 0.3);
    glow.position.set(s * 0.5, 0.5, 0.52);
    house.add(pane, glow);
    return glow;
  });
  house.add(solid([-1, 1].flatMap((s) => [
    { geometry: new THREE.BoxGeometry(0.03, 0.4, 0.02), matrix: place(s * 0.5, 0.5, 0.485), color: '#ffffff' },
    { geometry: new THREE.BoxGeometry(0.4, 0.03, 0.02), matrix: place(s * 0.5, 0.5, 0.485), color: '#ffffff' },
  ]), { shadow: false }));
  group.add(house);
  // The wire, from the tallest windmill's foot to the roof, and the light that runs along it.
  const from = mills[1].group.position.clone().add(new THREE.Vector3(0.1, 2.3, 0.3)), to = house.position.clone().add(new THREE.Vector3(0.12, h + 0.66, 0));
  const wire = new Cord(12, 0.022, '#51606e');
  wire.set(from, to, 0.25);
  group.add(wire.mesh);
  const spark = light(1.25, '#ffae00', 1, 0.35);
  group.add(spark);
  return { group, mills, glass, glows, spark, from, to };
}

/* ------------------------------------------------------- water and boat -- */

function makeWater() {
  const g = new THREE.CylinderGeometry(1, 1, 0.03, 56);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#1590e0', roughness: 0.35, metalness: 0 }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  // Small bright wavelets that go with the boat's own wind.
  const waves = Array.from({ length: 9 }, (_, i) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.009, 5, 14, Math.PI * 0.8), new THREE.MeshBasicMaterial({ color: '#d6f1ff', transparent: true, toneMapped: false }));
    w.rotation.set(-HALF, 0, 0.32);
    w.userData.castShadow = false;
    w.userData.home = [rnd(i, 1), (i % 3) / 2.4 - 0.36 + 0.1 * rnd(i, 2)];
    group.add(w);
    return w;
  });
  return { group, mesh, waves };
}
const BOAT = { long: 1.75, mast: 0.26, yard: 1.85, foot: 0.62, wide: 1.16, turn: 0.62 };
/** The group's place is the middle of the boat at the waterline; its bow is towards +x. */
function makeBoat() {
  const group = new THREE.Group(), half = BOAT.long / 2;
  const hull = (k, y0, y1, thick) => cut((s) => {
    s.moveTo(-half * k, y1); s.lineTo(half * k * 1.06, y1 + 0.05); s.quadraticCurveTo(half * k * 0.82, y0, half * k * 0.5, y0); s.lineTo(-half * k * 0.72, y0); s.quadraticCurveTo(-half * k * 0.92, y0, -half * k, y1);
  }, thick);
  group.add(solid([
    { geometry: hull(1, -0.06, 0.27, 0.46), matrix: place(0, 0, 0), color: '#e02c14', shade: [0.8, 1.04] },
    { geometry: hull(1.02, 0.2, 0.275, 0.5), matrix: place(0, 0, 0), color: '#ffffff', shade: [0.96, 1] },
    bar([BOAT.mast, 0, 0], [BOAT.mast, 2.02, 0], 0.03, 0.024, '#a8703a', 12),
    { geometry: cut(corners([[0, 0], [0, 0.17], [0.26, 0.085]]), 0.012), matrix: place(BOAT.mast + 0.01, 1.92, 0), color: '#ffcf3a' },
  ]));
  const down = 12, over = 10;
  const g = new THREE.PlaneGeometry(1, 1, over, down);
  const canvas = document.createElement('canvas');
  canvas.width = 8; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 5; i += 1) { ctx.fillStyle = i % 2 ? '#ffb400' : '#ffffff'; ctx.fillRect(0, Math.round(i * 51.2), 8, 52); }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sail = new THREE.Mesh(g, own({ vertexColors: false, map }));
  sail.frustumCulled = false;
  sail.userData.castShadow = true;
  sail.position.set(BOAT.mast, 0, 0.035);
  group.add(sail);
  const ax = Math.cos(BOAT.turn), az = Math.sin(BOAT.turn);
  const yard = solid([bar([-ax * BOAT.wide * 0.4, BOAT.yard, -az * BOAT.wide * 0.4], [ax * BOAT.wide * 0.4, BOAT.yard, az * BOAT.wide * 0.4], 0.02, 0.02, '#a8703a', 10)]);
  yard.position.copy(sail.position);
  group.add(yard);
  /** The sail: 0 hanging in folds, 1 round and full, its belly towards the right. */
  const blow = (k, T) => {
    const p = g.getAttribute('position'), high = BOAT.yard - BOAT.foot;
    for (let i = 0; i <= down; i += 1) for (let j = 0; j <= over; j += 1) {
      const v = i / down, u = j / over - 0.5;
      const wide = BOAT.wide * lerp(0.8, 1.06, v) * lerp(lerp(1, 0.52, v), 1, k);
      const belly = k * 0.46 * Math.sin(Math.PI * clamp01(0.12 + 0.86 * v)) * (1 - 2.6 * u * u) + k * 0.02 * Math.sin(T * 8 + v * 5);
      const fold = (1 - k) * 0.05 * v * Math.sin(u * 22 + T * 0.8);
      // Along the yard, and out from it: the belly goes to the right and a little to the child.
      const out = belly + fold;
      p.setXYZ(i * (over + 1) + j, u * wide * ax + out * 0.86, BOAT.yard - v * high + k * 0.07 * v * (1 - 4 * u * u), u * wide * az + out * 0.5);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  };
  return { group, blow };
}

/* ------------------------------------------------- balloon and feather -- */

/** The balloon's neck is at the group's place and it grows along +y. Drawn one metre across. */
function makeBalloon() {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#ee0f32', roughness: 0.28, metalness: 0, emissive: '#ee0f32', emissiveIntensity: 0.12 });
  const points = [];
  for (let i = 0; i <= 26; i += 1) {
    const a = (i / 26) * Math.PI;
    points.push(new THREE.Vector2(Math.max(0.0001, 0.5 * Math.sin(a) * (a < HALF ? 1 - 0.14 * Math.cos(a) ** 2 : 1)), 0.56 - 0.56 * Math.cos(a)));
  }
  const ball = new THREE.Mesh(new THREE.LatheGeometry(points, 32), skin);
  ball.userData.castShadow = true;
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffd9df', transparent: true, opacity: 0.85 }));
  shine.userData.castShadow = false;
  group.add(ball, shine);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.07, 14), skin);
  neck.userData.castShadow = false;
  group.add(neck);
  /** `wide` metres across. */
  const size = (wide) => {
    ball.scale.set(wide, wide * 0.98, wide);
    ball.position.y = 0.03;
    // The gleam stays to the upper left, where the light is.
    shine.position.set(0, wide * 0.62, 0);
  };
  return { group, ball, shine, neck, skin, size };
}

function makeFeather() {
  // Two soft halves, each with two small partings, and a pale quill.
  const half = (s) => cut((p) => {
    p.moveTo(0, -0.13); p.bezierCurveTo(s * 0.06, -0.15, s * 0.1, -0.08, s * 0.1, -0.03);
    p.lineTo(s * 0.065, -0.02); p.quadraticCurveTo(s * 0.108, 0.02, s * 0.1, 0.07);
    p.lineTo(s * 0.062, 0.075); p.bezierCurveTo(s * 0.1, 0.12, s * 0.07, 0.2, 0, 0.26);
  }, 0.006);
  return solid([
    { geometry: half(-1), color: '#ff8fae', shade: [0.96, 1.02] },
    { geometry: half(1), color: '#f0437a', shade: [0.96, 1.02] },
    bar([0, -0.24, 0.002], [0, 0.23, 0.002], 0.008, 0.004, '#fff3f6', 6),
  ], { material: own() });
}

/* ---------------------------------------------------------------- words -- */

/** The one place of every name: its middle, the foot of its letters, the foot of its card. */
const NAME = { at: spot(392, 0, 2.9), letters: spot(0, 214, 2.9).y, card: spot(0, 277, 2.9).y };
/** A card just wide enough for its Hindi: marks that sit on a letter take no room of their own. */
const cardWide = (hindi, high) => high * (0.42 * [...hindi.trim()].filter((c) => !/[\u0901\u093a-\u094f\u0955-\u0957\u0962\u0963]/.test(c)).length + 0.5);

/* ---------------------------------------------------------------- play -- */

/** Where she stands on each step: across, away, and which way she is turned. */
const GIRL = {
  hello: [0.05, -1.95, 0], sock: [-0.26, -2.05, 0.12], kite: [-0.3, -2.1, 0.32], pinwheel: [-0.4, -2.05, 0.12], clothes: [-0.5, -2.0, 0.3],
  leaves: [0.32, -2.5, 0], windmill: [-0.46, -2.0, 0.25], sailboat: [-0.6, -2.55, 0.3], balloon: [-0.42, -2.0, 0.98], breathe: [0.02, -1.9, 0.2], bye: [0, -2.1, 0],
};
/** Where the kite is after each lift: beside her on the grass, then up in three. */
const KITE_AT = [spot(778, 366, 2.5), spot(794, 304, 2.6), spot(818, 236, 2.75), spot(848, 182, 2.9), spot(872, 150, 3.0)];

AFRAME.registerComponent('hawakhel', {
  schema: {
    /** What each step plays, in order (the keys of CUES). */
    acts: { type: 'string', default: ACTS.join(' ') },
    /** The names, one for each step, `|` between them; the Hindi likewise; their colours with spaces. */
    words: { type: 'string', default: '' },
    hindi: { type: 'string', default: '' },
    colours: { type: 'string', default: '' },
    /** How tall the letters and the Hindi card are, in metres. */
    letters: { type: 'number', default: 0.26 },
    card: { type: 'number', default: 0.375 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    this.root = root;
    const add = (o) => { root.add(o); return o; };

    this.halo = add(light(15, '#eefaff', 1));
    this.halo.position.copy(spot(665, 315, 11.5));
    this.halo.renderOrder = -8;
    add(makeStand());

    this.girl = makeGirl(); add(this.girl.group);
    this.girl.group.scale.setScalar(1.1);
    this.sock = makeSock(); add(this.sock.group);
    this.kite = makeKite(); add(this.kite.group);
    this.string = new Cord(14, 0.006, '#7a5a3c'); add(this.string.mesh);
    this.wheel = makePinwheel(); add(this.wheel.group);
    this.clothes = makeClothes(); add(this.clothes.group);
    this.leaves = add(makeLeaves());
    this.far = makeFar(); add(this.far.group);
    this.water = makeWater(); add(this.water.group);
    this.boat = makeBoat(); add(this.boat.group);
    this.balloon = makeBalloon(); add(this.balloon.group);
    this.thread = new Cord(6, 0.008, '#7a5a3c'); add(this.thread.mesh);
    this.feathers = [0, 1].map(() => add(makeFeather()));

    const words = this.data.words.split('|'), hindi = this.data.hindi.split('|'), colours = this.data.colours.split(/\s+/);
    this.names = words.map((word, i) => {
      const holder = document.createElement('a-entity');
      const solidWord = document.createElement('a-entity'), card = document.createElement('a-entity');
      solidWord.setAttribute('letter3d', { char: word, height: this.data.letters, depth: 0.035, drop: 0, color: colours[i], float: false, shadow: false, spacing: 0.06 });
      card.setAttribute('glyph', { char: hindi[i], height: this.data.card, width: cardWide(hindi[i], this.data.card), card: '#fff3c4' });
      holder.append(solidWord, card);
      this.el.appendChild(holder);
      return { holder, solidWord, card };
    });

    this.hand = new THREE.Vector3(); this.aim = new THREE.Vector3(); this.mouth = new THREE.Vector3();
  },

  remove() {
    unmakeGirl(this.girl);
    const shared = flatMaterial();
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      if (o.material !== shared) { o.material.map?.dispose?.(); o.material.dispose(); }
    });
    this.el.removeObject3D('mesh');
  },

  tick() {
    for (let o = this.el.object3D; o; o = o.parent) if (!o.visible) return;
    const n = clamp(stepNumber(), 1, this.acts.length);
    const act = this.acts[n - 1], before = this.acts[n - 2] ?? '';
    const t = stepSeconds(), T = lessonSeconds(), lang = spoken();
    const at = (word) => { const c = CUES[act][word]; return c[lang] ?? c.en; };
    const { girl } = this;
    this.act = act; this.before = before; this.t = t; this.T = T; this.at = at;

    this.halo.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;

    /* The name, when it is said. */
    const said = { hello: 'word', sock: 'word', kite: 'lifts', pinwheel: 'turns', clothes: 'flaps', leaves: 'word', windmill: 'word', sailboat: 'word', balloon: 'word', breathe: 'in', bye: 'every' }[act];
    const lag = { kite: 0.45, pinwheel: 0.5, clothes: 0.35 }[act] ?? 0;
    this.names.forEach(({ holder, solidWord, card }, i) => {
      holder.object3D.visible = i === n - 1;
      if (i !== n - 1) return;
      const k = Math.max(0.001, pop(t, at(said) + lag)), c = Math.max(0.001, pop(t, at(said) + lag + 0.2));
      solidWord.object3D.position.set(NAME.at.x, NAME.letters, NAME.at.z);
      card.object3D.position.set(NAME.at.x, NAME.card, NAME.at.z);
      solidWord.object3D.visible = k > 0.05; card.object3D.visible = c > 0.05;
      solidWord.object3D.scale.setScalar(k); card.object3D.scale.setScalar(c);
    });

    /* She walks to where this step needs her. */
    const to = GIRL[act], from = GIRL[before] ?? to;
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]), walk = ramp(t, 0, 0.75);
    girl.group.position.set(lerp(from[0], to[0], walk), TOP, lerp(from[1], to[1], walk));
    girl.group.rotation.y = lerp(from[2], to[2], walk);
    rest(girl, T);
    stride(girl, far * walk, during(t, 0, 0.75, 0.2) * (far > 0.05 ? 1 : 0));
    look(girl, (T + 0.8) % 3.7 < 0.13 ? 'shut' : 'open', 'smile');

    /* Everything is away unless the step brings it. */
    this.show = (group, k, size = 1) => { group.visible = k > 0.004; group.scale.setScalar(Math.max(0.0001, k * size)); };
    for (const g of [this.sock.group, this.kite.group, this.wheel.group, this.clothes.group, this.far.group, this.water.group, this.boat.group, this.balloon.group, ...this.feathers]) g.visible = false;
    this.string.mesh.visible = false; this.thread.mesh.visible = false; this.leaves.visible = false;
    if (before) this.leaving(before, t);

    const wind = this[`play_${act}`](t, T);
    inWind(girl, wind, T);
  },

  /** What the step before left standing shrinks away while the new one begins. */
  leaving(before, t) {
    const k = 1 - ramp(t, 0, 0.35);
    if (k <= 0) return;
    const { T } = this;
    if (before === 'sock') { this.setSock(k, 1); }
    if (before === 'kite') { this.kite.group.position.lerpVectors(spot(1000, 40, 3.4), KITE_AT[4], k); this.kite.body.rotation.set(0, 0, -0.3); this.show(this.kite.group, k, 1.2); this.kite.blow(1, T); }
    if (before === 'clothes') { this.setClothes(k, 0.9, 1); }
    if (before === 'windmill') { this.setFar(k, 9, 1); }
    if (before === 'balloon') { this.balloon.group.position.copy(this.lastBalloon ?? V.set(0.4, 1.4, -2)); this.show(this.balloon.group, k); }
  },

  /** Turn her head and eyes to a place in the room, keeping most of her face to the child. */
  watch(where, much = 1, eyes = much) {
    const { girl } = this;
    V.copy(where).sub(girl.group.position);
    V.y -= girl.eyesHigh * 1.1;
    V.applyAxisAngle(UP, -girl.group.rotation.y);
    const side = Math.atan2(V.x, Math.max(0.15, V.z)), up = Math.atan2(V.y, Math.hypot(V.x, V.z));
    girl.head.rotation.y += clamp(side, -1, 1) * 0.55 * much;
    girl.head.rotation.x -= clamp(up, -0.7, 0.8) * 0.6 * much;
    gaze(girl, side * 1.3 * eyes, up * 1.5 * eyes);
  },
  hop(at, high = 0.09, long = 0.45) {
    const u = (this.t - at) / long;
    if (u > 0 && u < 1) this.girl.group.position.y += high * Math.sin(Math.PI * u);
  },

  setSock(k, blow, where = [0.66, -2.62], size = 1) {
    this.sock.group.position.set(where[0], TOP, where[1]);
    this.show(this.sock.group, k, size);
    this.sock.blow(blow, this.T);
  },
  setClothes(k, blow, dry, where = [0.775, -2.4], size = 0.92) {
    this.clothes.group.position.set(where[0], TOP, where[1]);
    this.show(this.clothes.group, k, size);
    this.clothes.blow(blow, dry, this.T);
  },
  setFar(k, turned, lit) {
    const { far } = this;
    far.group.visible = k > 0.004;
    // It rises from behind the stand and sinks behind it again.
    far.group.position.y = -5 * (1 - k);
    far.mills.forEach((m, i) => { m.rotor.rotation.z = -turned * (1 - i * 0.07) - i * 0.7; });
    far.glass.color.set('#53677f').lerp(TINT.set('#ffd23a'), lit);
    far.glows.forEach((g) => { g.visible = lit > 0.01; g.material.opacity = lit * (0.88 + 0.08 * Math.sin(this.T * 3)); });
  },

  /* ------------------------------------------------------------- acts -- */

  play_hello(t, T) {
    const { girl, at } = this, feel = at('feel');
    const b = ramp(t, feel - 0.15, feel + 0.6);
    // "Hello kids!" with a wave; then she shuts her eyes and stands quite still, and the breeze comes.
    const hi = during(t, 0.2, 1.35, 0.25);
    wave(girl, 0, T, hi);
    const calm = t > 1.35 && t < feel + 1.0;
    if (hi > 0.4) look(girl, 'open', 'laugh');
    if (calm) look(girl, 'calm', 'smile');
    if (t >= feel + 1.0) look(girl, 'happy', 'laugh');
    if (t > at('word') + 1.2) look(girl, (T + 0.8) % 3.7 < 0.13 ? 'shut' : 'open', 'laugh');
    girl.head.rotation.x -= 0.16 * during(t, 1.5, at('word'), 0.5);
    const open = ramp(t, feel + 0.2, feel + 1.1);
    for (const i of [0, 1]) spread(girl, i, 0.22 + 0.07 * Math.sin(T * 1.8 + i), open);
    fill(girl, 0.1 + 0.35 * open);
    this.hop(at('word'));
    return b * 0.92;
  },

  play_sock(t, T) {
    const { girl, at } = this;
    const feel = at('feel'), fills = at('fills');
    const breeze = ramp(t, feel, feel + 0.5) * 0.72, gust = ramp(t, fills, fills + 0.9);
    // Only the hem and the scarf feel a breeze; the heavy sock just stirs until the gust.
    this.setSock(pop(t, 0.15), gust);
    if (t < feel) {
      // She looks for the air: to one side, to the other, up. Nothing there.
      const side = Math.sin(clamp01((t - 0.35) / (feel - 0.35)) * TAU);
      girl.head.rotation.y += side * 0.62;
      girl.head.rotation.x -= 0.12;
      gaze(girl, side * 1.2, 0.5);
      const k = during(t, 0.3, feel - 0.05, 0.3);
      armTo(girl, 0, -0.1, girl.torso + 0.31, girl.R + 0.06, k);
    } else if (t < at('look')) {
      look(girl, 'happy', 'smile');
      const k = during(t, feel, at('look'), 0.4);
      spread(girl, 0, 0.1, k); spread(girl, 1, 0.1, k * 0.9);
    } else {
      this.watch(V3.set(1.0, 2.1, -2.4), 0.9 * ramp(t, at('look'), at('look') + 0.4));
      look(girl, 'open', gust > 0.3 ? 'laugh' : 'smile');
      spread(girl, 1, 0.35, ramp(t, at('look'), at('look') + 0.4) * (1 - ramp(t, fills + 1.6, fills + 2)), 0.05);
      if (t > fills + 1.7) clap(girl, T, ramp(t, fills + 1.7, fills + 2.1));
      this.hop(fills + 0.7);
    }
    return Math.max(breeze, gust);
  },

  /** Hold the kite's string in her +x hand. */
  fly(where, size, T, blow, lean = -0.3) {
    const { girl, kite } = this;
    kite.group.position.copy(where);
    kite.body.rotation.set(-0.12, 0.1 * Math.sin(T * 1.7), lean + 0.09 * blow * Math.sin(T * 2.6));
    this.show(kite.group, 1, size);
    kite.blow(blow, T, (TOP + 0.1 - where.y) / Math.max(0.01, size));
    placeOf(girl, girl.arms[1].hand, this.hand);
    V3.copy(where);
    this.string.mesh.visible = true;
    this.string.set(this.hand, W.copy(V3), 0.05 + 0.03 * Math.sin(T * 2));
  },
  play_kite(t, T) {
    const { girl, at } = this;
    const marks = [at('lifts'), at('up1'), at('up2'), at('high')];
    const where = this.aim.copy(KITE_AT[0]);
    marks.forEach((m, i) => where.lerp(KITE_AT[i + 1], ramp(t, m, m + 0.62)));
    const b = ramp(t, marks[0] - 0.35, marks[0] + 0.3);
    where.x += 0.05 * b * Math.sin(T * 1.3); where.y += 0.04 * b * Math.sin(T * 2.1);
    this.watch(where, 0.75, 1);
    look(girl, 'open', t > marks[0] ? 'laugh' : 'smile');
    // Her hand goes up with it, and gives a tug at each "up".
    const up = ramp(t, marks[0], marks[3] + 0.4);
    let tug = 0;
    marks.forEach((m) => { tug += during(t, m, m + 0.4, 0.2); });
    armTo(girl, 1, 0.27, lerp(0.2, 0.52, up) - 0.05 * tug, 0.2);
    armTo(girl, 0, 0.13, lerp(0.14, 0.36, up) - 0.05 * tug, 0.26, 1);
    for (const m of marks.slice(1)) this.hop(m, 0.05, 0.35);
    this.fly(where, 1.2 * pop(t, 0.05), T, b, -0.1 - 0.2 * b);
    return b * 0.95;
  },

  /** How far round the wheel has gone: slowly from `turns`, fast from `round`. */
  wheelTurn(t, turns, round) {
    const a = Math.max(0, t - turns), b = Math.max(0, t - round);
    const slow = 2.2 * (a - Math.min(a, 0.8) * 0.5 * (a < 0.8 ? 2 - a / 0.8 : 1));
    return slow + 9.5 * (b < 0.6 ? (b * b) / 1.2 : b - 0.3);
  },
  play_pinwheel(t, T) {
    const { girl, at, wheel } = this;
    const turns = at('turns'), round = at('round');
    const b = 0.55 * ramp(t, turns - 0.2, turns + 0.4) + 0.4 * ramp(t, round - 0.1, round + 0.5);
    armTo(girl, 1, 0.26, 0.27, 0.24); armTo(girl, 0, 0.17, 0.12, 0.3);
    placeOf(girl, girl.arms[1].hand, this.hand);
    wheel.group.position.copy(this.hand);
    wheel.group.rotation.set(0, -0.12, -0.66 - 0.05 * b * Math.sin(T * 5));
    this.show(wheel.group, pop(t, 0.1));
    wheel.wheel.rotation.z = -this.wheelTurn(t, turns, round);
    this.watch(V3.set(0.45, 1.95, -1.7), 0.7, 1);
    look(girl, t > round ? 'happy' : 'open', t > turns ? 'laugh' : 'smile');
    if (t > round) girl.group.position.y += 0.035 * Math.abs(Math.sin(T * 5)) * during(t, round, round + 3, 0.3);
    return b;
  },

  play_clothes(t, T) {
    const { girl, at } = this;
    const flaps = at('flaps'), dry = at('dry');
    const b = ramp(t, flaps, flaps + 0.5), d = ramp(t, dry, dry + 1.5);
    this.setClothes(pop(t, 0.05), b * (0.84 + 0.07 * Math.sin(T * 2.3)), d);
    this.watch(V3.set(0.6, 1.7, -2.2), 0.55, 1);
    look(girl, 'open', t > flaps ? 'laugh' : 'smile');
    spread(girl, 1, 0.3, during(t, 0.5, dry + 0.9, 0.4), 0.1);
    if (t > dry + 1.2) { clap(girl, T, ramp(t, dry + 1.2, dry + 1.6)); look(girl, 'happy', 'laugh'); }
    this.hop(dry + 1.2);
    return b * 0.95;
  },

  /** The heap goes up at `whoosh` and whirls round her: past her knees in front, over and behind her head at the back. */
  setLeaves(t, whoosh, dance, { x = 0.32, z = -2.5, size = 1, wide = 1, k = 1, crown = false } = {}) {
    const { leaves } = this;
    leaves.visible = true;
    for (let i = 0; i < LEAVES; i += 1) {
      const a = rnd(i, 1) * TAU, out = Math.sqrt(rnd(i, 2));
      A.set(x - 0.72 + Math.cos(a) * out * 0.46, TOP + 0.02 + (1 - out) * 0.26 * rnd(i, 4), -2.05 + Math.sin(a) * out * 0.2);
      const start = whoosh + 0.55 * rnd(i, 5), gone = t - start;
      const up = ramp(gone, 0, 1.0 + 0.4 * rnd(i, 6));
      const quick = 1.7 + 0.5 * rnd(i, 7);
      const phase = -0.5 + gone * quick + rnd(i, 8) * 1.2 + (i % 6) * (TAU / 6) * ramp(gone, 0, 1.4);
      const r = (0.62 + 0.52 * rnd(i, 9)) * wide, front = Math.sin(phase);
      B.set(x - r * Math.cos(phase), TOP + 1.12 - 0.62 * front + 0.4 * (rnd(i, 10) - 0.5) + 0.07 * Math.sin(this.T * 3 + i), z + 0.42 * front);
      // At the end only a few, going round over her head, clear of everything else.
      if (crown) B.set(x - (0.34 + 0.2 * rnd(i, 9)) * Math.cos(phase), TOP + 1.86 + 0.13 * Math.sin(phase) + 0.12 * (rnd(i, 10) - 0.5), z + 0.3 * front);
      A.lerp(B, crown ? 1 : up);
      // Never over her face: what is in front of her goes by below her chin.
      const near = clamp01((A.z - (z + 0.02)) / 0.12) * clamp01((0.5 - Math.abs(A.x - x)) / 0.12), chin = TOP + 0.74 - 0.35 * rnd(i, 14);
      if (!crown && A.y > chin) A.y = lerp(A.y, chin, near);
      const spin = gone > 0 ? gone * (2 + 2.5 * rnd(i, 11)) : 0;
      const flat = crown ? 1 : up;
      EUL.set(lerp(-1.2 + 0.5 * rnd(i, 12), 0.5 * Math.sin(spin + i), flat), lerp(0, 0.7 * Math.sin(spin * 0.7 + i * 2), flat), rnd(i, 13) * TAU + spin * 0.6);
      const s = crown && i >= 11 ? 0.0001 : size * k * lerp(1, 1.15, up);
      M.compose(A, Q.setFromEuler(EUL), S.set(s, s, s));
      leaves.setMatrixAt(i, M);
    }
    leaves.instanceMatrix.needsUpdate = true;
  },
  play_leaves(t, T) {
    const { girl, at } = this;
    const whoosh = at('whoosh'), dance = at('dance');
    this.setLeaves(t, whoosh + 0.15, dance, { k: pop(t, 0, 0.25) });
    const b = ramp(t, whoosh, whoosh + 0.4);
    look(girl, t > dance ? 'happy' : 'open', t > whoosh ? 'laugh' : 'smile');
    if (t < dance) this.watch(V3.set(lerp(-0.6, 0.9, ramp(t, whoosh, whoosh + 1.6)), lerp(0.7, 2.2, b), -1.9), 0.7, 1);
    // "Dance": arms up, she turns once right round with them, then rocks from foot to foot.
    const d = ramp(t, dance, dance + 0.4);
    for (const i of [0, 1]) spread(girl, i, 0.5 + 0.2 * Math.sin(T * 4 + i * 2), Math.max(d, 0.5 * b));
    girl.group.rotation.y += TAU * ramp(t, dance + 0.15, dance + 1.75);
    girl.body.rotation.z += 0.1 * d * Math.sin(T * 4);
    girl.group.position.y += 0.05 * d * Math.abs(Math.sin(T * 4));
    return b;
  },

  play_windmill(t, T) {
    const { girl, at, far } = this;
    const turns = at('turns'), lightAt = at('light');
    const a = Math.max(0, t - turns), spun = 2.7 * (a < 1.4 ? (a * a) / 2.8 : a - 0.7);
    const lit = ramp(t, lightAt + 0.35, lightAt + 0.8);
    this.setFar(ramp(t, 0, 0.65), spun, lit);
    const run = clamp01((t - lightAt + 0.35) / 0.8);
    far.spark.visible = run > 0 && run < 1;
    far.spark.position.lerpVectors(far.from, far.to, run); far.spark.position.y -= 1.0 * run * (1 - run); far.spark.position.z += 0.1;
    this.watch(V3.set(1.4, 2.0, -3), 0.6, 1);
    look(girl, 'open', t > turns + 0.4 ? 'laugh' : 'smile');
    // She shades her eyes to look far, then points, then claps when the windows light.
    armTo(girl, 0, -0.09, girl.torso + 0.32, girl.R + 0.07, during(t, 0.3, lightAt, 0.4));
    spread(girl, 1, 0.42, during(t, turns - 0.2, lightAt + 0.6, 0.4), 0.02);
    if (t > lightAt + 0.6) { clap(girl, T, ramp(t, lightAt + 0.6, lightAt + 1)); look(girl, 'happy', 'laugh'); }
    this.hop(lightAt + 0.6);
    return ramp(t, turns - 0.3, turns + 0.6) * 0.95;
  },

  setWater(k, blow, where = [STAND.x, STAND.z], rx = STAND.rx * 0.955, rz = STAND.rz * 0.93) {
    const { water } = this;
    water.group.visible = k > 0.004;
    water.group.position.set(where[0], TOP + 0.004, where[1]);
    water.mesh.scale.set(rx * Math.max(0.001, k), 1, rz * Math.max(0.001, k));
    water.waves.forEach((w, i) => {
      const [h, z] = w.userData.home, u = (h + this.T * 0.035 * (0.4 + 2 * blow)) % 1;
      const x = (u * 2 - 1) * rx * Math.sqrt(Math.max(0.05, 1 - (z / 1.0) ** 2)) * 0.92;
      w.position.set(x, 0.022, z * rz * 1.6);
      w.material.opacity = k > 0.95 ? 0.9 * Math.min(1, u * 6, (1 - u) * 6) : 0;
      w.scale.setScalar(rx / 2.4 + 0.1 * Math.sin(this.T * 2 + i));
    });
  },
  play_sailboat(t, T) {
    const { girl, at, boat } = this;
    const push = at('push'), moves = at('moves');
    const full = ramp(t, push, push + 0.7), b = ramp(t, push - 0.15, push + 0.5);
    this.setWater(ramp(t, 0, 0.45), b);
    const glide = ramp(t, moves - 0.1, moves + 2.8);
    const x = lerp(-0.18, 1.0, glide) + 0.03 * full, bob = 0.018 * Math.sin(T * 2.4);
    boat.group.position.set(x, TOP + 0.05 + bob, -2.5);
    boat.group.rotation.set(0, 0, -0.035 * full + 0.02 * Math.sin(T * 1.7));
    this.show(boat.group, pop(t, 0.1));
    boat.blow(full, T);
    // She hops in at the back and rides.
    const inn = ramp(t, 0.1, 0.7);
    girl.group.position.set(lerp(girl.group.position.x, x - 0.42, inn), lerp(TOP, TOP + 0.13 + bob, inn) + 0.16 * Math.sin(Math.PI * inn), lerp(girl.group.position.z, -2.5, inn));
    girl.group.rotation.y = 0.3;
    this.watch(V3.set(x + 0.7, 1.75, -1.9), 0.55, 1);
    look(girl, 'open', t > push ? 'laugh' : 'smile');
    armTo(girl, 1, 0.33, 0.27, 0.1, ramp(t, 0.6, 1.0));
    const hail = ramp(t, moves + 0.5, moves + 0.9);
    wave(girl, 0, T, hail);
    if (hail > 0.5) { look(girl, (T + 0.8) % 3.7 < 0.13 ? 'shut' : 'open', 'laugh'); girl.head.rotation.y *= 0.3; gaze(girl, 0, 0); }
    return b * 0.95;
  },

  play_balloon(t, T) {
    const { girl, at, balloon } = this;
    const puffs = [at('blow'), at('big1'), at('big2')], sizes = [0.1, 0.34, 0.66, 0.98];
    let wide = sizes[0], cheeks = 0, breath = 0.2;
    puffs.forEach((p, i) => {
      const long = i ? 0.85 : 1.1;
      wide = lerp(wide, sizes[i + 1], ramp(t, p, p + long));
      cheeks = Math.max(cheeks, during(t, p - 0.12, p + long + 0.05, 0.15));
      // A breath in before each puff.
      breath = Math.max(breath, during(t, p - 0.5, p + 0.4, 0.3));
    });
    wide *= 1 + 0.012 * Math.sin(T * 5) * (1 - cheeks) + 0.03 * cheeks * Math.sin(T * 16);
    const done = ramp(t, puffs[2] + 1.05, puffs[2] + 1.7);
    fill(girl, breath);
    puffCheeks(girl, cheeks);
    if (done < 0.3) look(girl, 'open', 'oh'); else look(girl, t > puffs[2] + 2.4 && (T % 3) < 1.6 ? 'happy' : 'open', 'laugh');
    // While she blows she faces along the balloon; then she lifts it up and turns to show the child.
    girl.group.rotation.y = lerp(girl.group.rotation.y, 0.1, done);
    girl.head.rotation.x -= 0.1 * (1 - done);
    gaze(girl, 0.5 * (1 - done) + 0.6 * done, 0.2 + 0.4 * done);
    placeOf(girl, girl.mouth, this.mouth);
    this.mouth.x += 0.05; this.mouth.z += 0.02;
    const held = V3.set(girl.group.position.x + 0.42, TOP + 0.76, girl.group.position.z + 0.2);
    const where = W.copy(this.mouth).lerp(held, done);
    const lean = lerp(-1.2, -0.42 + 0.05 * Math.sin(T * 1.6), done);
    balloon.group.position.copy(where);
    balloon.group.rotation.set(0, lerp(0.3, 0, done), lean);
    this.show(balloon.group, pop(t, 0.05, 0.25));
    this.setBalloon(wide);
    (this.lastBalloon ??= new THREE.Vector3()).copy(where);
    this.aim.copy(where);
    // Her fingers hold the neck from below, so that her lips and her round cheeks are seen.
    this.aim.y -= 0.085 * (1 - done);
    reachFor(girl, 1, this.aim, 1);
    this.aim.y -= 0.04; this.aim.x -= 0.03; this.aim.z += 0.05;
    reachFor(girl, 0, this.aim, 1 - done);
    if (done > 0.5) { armTo(girl, 0, -0.34, 0.3, 0.14, ramp(done, 0.5, 1)); }
    this.hop(puffs[2] + 1.3);
    return 0;
  },
  setBalloon(wide) {
    const { balloon } = this;
    balloon.size(wide);
    // The gleam: up and to the left in the room, on the side of the child.
    V.set(-0.5, 0.55, 0.72).normalize();
    Q.setFromEuler(balloon.group.rotation).invert();
    V.applyQuaternion(Q).multiplyScalar(wide * 0.47);
    balloon.shine.position.set(V.x, V.y + wide * 0.56 + 0.03, V.z);
    balloon.shine.scale.setScalar(wide);
  },

  play_breathe(t, T) {
    const { girl, at, feathers } = this;
    const live = at('live');
    const rounds = [[at('in'), at('out')], [live + 2.3, live + 3.6]];
    let air = 0.08, blowing = 0;
    rounds.forEach(([i, o]) => {
      const last = 1.25;
      air = Math.max(air, ramp(t, i, i + Math.min(1.15, o - i - 0.05)) * (1 - ramp(t, o, o + last)));
      blowing = Math.max(blowing, during(t, o - 0.05, o + last, 0.18));
    });
    fill(girl, air * 1.5);
    // The whole of her goes up with it, on her toes a little, and down again.
    girl.arms.forEach((arm) => { arm.shoulder.rotation.z += arm.s * 0.2 * air; });
    girl.head.rotation.x -= 0.13 * air;
    girl.group.rotation.y = 0.22;
    const heart = during(t, live, rounds[1][0] - 0.1, 0.4) + ramp(t, rounds[1][1] + 1.35, rounds[1][1] + 1.8);
    if (blowing > 0.3) look(girl, 'open', 'oh');
    else if (heart > 0.5) look(girl, 'happy', 'laugh');
    else if (air > 0.3) look(girl, 'calm', 'smile');
    puffCheeks(girl, 0.35 * blowing);
    if (blowing > 0.3) gaze(girl, 0.8, 0.1);
    // One hand holds a feather up beside her mouth; a breath sends it off to the right.
    const palm = 1 - smooth(heart);
    armTo(girl, 1, 0.27, 0.36, 0.26, palm);
    armTo(girl, 0, 0.02, girl.torso * 0.72, girl.wide * 1.5 + 0.05 + 0.05 * air, smooth(heart));
    placeOf(girl, girl.arms[1].hand, this.hand);
    feathers.forEach((f, i) => {
      const go = rounds[i][1] + 0.12, gone = t - go;
      const here = i ? (t > rounds[0][1] + 2.2 ? pop(t, rounds[1][0] - 0.25) : 0) : pop(t, 0.15);
      A.copy(this.hand); A.y += 0.15; A.z += 0.03;
      let turn = -0.35;
      if (gone > 0) {
        // Off with the breath, quick at first; then it rocks down through the air like a feather.
        const u = 1 - Math.exp(-gone * 0.75);
        B.copy(this.away?.[i] ?? A);
        A.set(B.x + (i ? 0.75 : 0.95) * u, B.y + 0.42 * Math.sin(Math.min(1.35, gone * 0.62) * 1.9) - 0.12 * Math.max(0, gone - 2), B.z - 0.15 * u);
        A.y = Math.max(TOP + 0.12, A.y + 0.05 * Math.sin(gone * 3.1));
        turn = -0.35 - 1.15 * smooth(gone) + 0.42 * Math.sin(gone * 3.1);
      } else { (this.away ??= [new THREE.Vector3(), new THREE.Vector3()])[i].copy(A); }
      f.position.copy(A);
      f.rotation.set(0, 0.25 * Math.sin(gone * 2), turn);
      this.show(f, here, 1.15);
    });
    return 0;
  },

  play_bye(t, T) {
    const { girl, at, wheel, boat, balloon } = this;
    const all = at('all'), every = at('every');
    // First nobody sees a thing: she looks about. Then, one after another, everything the wind moves is there.
    const b = ramp(t, all - 0.1, all + 0.5);
    const come = (i) => pop(t, all - 0.15 + i * 0.14);
    this.setClothes(come(0), b * 0.9, 1, [-1.6, -2.86], 0.5);
    this.setSock(come(3), b, [1.04, -3.0], 0.74);
    // Its own small pond.
    this.setWater(come(4), b, [1.28, -2.24], 0.5, 0.2);
    const x = 1.3 + 0.05 * Math.sin((t - all) * 0.9);
    boat.group.position.set(x, TOP + 0.03 + 0.008 * Math.sin(T * 2.4), -2.28);
    boat.group.rotation.set(0, 0, -0.03 + 0.03 * Math.sin(T * 1.7));
    this.show(boat.group, come(4), 0.35); boat.blow(b, T);
    // The balloon, tied to the grass, leans with the wind.
    const tied = this.mouth.set(2.0, TOP + 0.02, -2.6), knot = V3;
    const lean = -0.25 * b + 0.05 * Math.sin(T * 2.2);
    knot.copy(tied).add(V.set(Math.sin(-lean) * 0.8, Math.cos(lean) * 0.8, 0));
    balloon.group.position.copy(knot); balloon.group.rotation.set(0, 0, lean);
    this.show(balloon.group, come(2)); this.setBalloon(0.42);
    this.thread.mesh.visible = come(2) > 0.5; this.thread.set(tied, knot, 0.02);
    this.setLeaves(t, all, 0, { x: 0.02, z: -2.4, size: 0.8, k: come(1), crown: true });

    const open = ramp(t, every, every + 0.5), hold = ramp(t, all, all + 0.4);
    if (t < all) {
      const side = Math.sin(clamp01((t - 0.3) / (all - 0.3)) * TAU);
      girl.head.rotation.y += side * 0.55; gaze(girl, side, 0.3);
    } else look(girl, open > 0.4 && (T % 3.4) < 1.8 ? 'happy' : 'open', 'laugh');
    armTo(girl, 1, 0.3, 0.36, 0.18, hold); armTo(girl, 0, -0.3, 0.34, 0.18, hold);
    for (const i of [0, 1]) spread(girl, i, 0.42 + 0.06 * Math.sin(T * 2 + i), open);
    this.hop(every + 0.1);
    // The kite is in one hand, the pinwheel in the other.
    if (come(5) > 0.01) {
      this.aim.copy(spot(812, 108, 3.1)); this.aim.x += 0.06 * Math.sin(T * 1.3); this.aim.y += 0.04 * Math.sin(T * 2.1);
      // It goes up out of her hand on its string.
      placeOf(girl, girl.arms[1].hand, this.hand);
      this.aim.lerpVectors(this.hand, W.copy(this.aim), ramp(t, all + 0.55, all + 1.35));
      this.fly(this.aim, 0.72 * come(5), T, b);
    }
    placeOf(girl, girl.arms[0].hand, this.hand);
    wheel.group.position.copy(this.hand);
    wheel.group.rotation.set(0, 0, 0.12);
    this.show(wheel.group, come(5), 0.42);
    wheel.wheel.rotation.z = -this.wheelTurn(t, all, all + 0.4);
    return b * 0.95;
  },
});
