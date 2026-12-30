/**
 * जादुई शब्द: the magic words, as small scenes that are acted.
 *
 * A small paved square in the gold of late afternoon: a tiled house with its
 * door, a shop, the Wishing Tree with seven unlit lanterns (WISHING_LANTERNS says
 * where they hang), a low wall with trees and houses hazy behind it (all
 * quiet in colour), and close to the child only the people of the scene and the
 * one thing it needs. A little girl is in every scene. She waves hello to a
 * friend; joins her hands to a grandfather; asks a sweet seller for one
 * laddoo, please, and thanks him for it; bumps into her friend, says sorry and
 * picks up his blocks; asks two grown-ups to let her pass; waits her turn for
 * a glass of water; and at the end does each small gesture again as its
 * word is said. Each time a magic word is spoken soft sparkles rise from her
 * and the other person's face lights up: that is the magic.
 *
 *   jadushabd   `plan` is JSON from tools/build/magicwords.js: the words, and
 *               for each step what happens (`act`) and when the voice says
 *               what in each language (`at`)
 *
 * Nothing here remembers anything: each frame everybody is asked "it is second
 * 3 of the step called `sorry`, where are you and what are you doing?", and
 * the answer is a sum. So a paused lesson holds still, a step gone back to
 * starts again, and thirty headsets agree.
 *
 * The people are jadu-folk.js. What everything is made of (cloth, skin, wood,
 * clay, steel), every soft picture and the rim light are finish-kit.js. The
 * houses and trees are the stage's (tools/build/magicwords.js); the paving, the
 * earth and the haze are here.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { loadOutlines } from './letter3d.js';
import {
  armTo, blink, bow, breathe, chat, faceTo, feel, fingers, glance, gripOf, kneel, look, namaste, onChest, palmAt, palmTo, person, rest, settle, squash, stride, toMouth, trail, unmake, wave, wonder,
} from './jadu-folk.js';
import { Khel, leafTuft } from './jadukhel.js';
import { as, finished as made, glowStar, letGo, softBox, softDot, softShadow, sprites, studioLight, turned } from './finish-kit.js';
import { finishGround, groundMap, groundUniforms } from '../scene/ground-material.js';
import { seeded } from './random.js';
import { place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Part of the way from one way of facing to another, by the shorter way round. */
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** 0 until `from`, and 1 from `over` seconds after it. */
const after = (t, from, over = 0.3) => smooth((t - from) / over);
/** 0 before `from` and after `to`, 1 between them, eased over `fade` seconds at each end. */
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** Grows from nothing, a little too big, and settles. */
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** One hop, `high` metres, that starts at `from`. */
const hop = (t, from, high = 0.1, over = 0.4) => { const k = (t - from) / over; return k > 0 && k < 1 ? high * 4 * k * (1 - k) : 0; };

/* ------------------------------------------------------------- where -- */

/** The height of the ground they stand on. */
const F = 0.3;
/** The rim light: from behind and to the right, warm, so hair and shoulders have a bright edge. */
const LIGHT = { color: '#ffdcae', strong: 2.0 };
/** Where most scenes are played. */
const Z = -2.0;

const KID = { leg: 0.372, torso: 0.414, head: 0.228, wide: 0.138, arm: 0.33 };
const GROWN = { iris: 'eyeDark', eye: 0.165, tall: 1.05, eyeX: 0.35, eyeY: 0.0, nose: 0.15, noseWide: 0.088, noseLow: -0.22, bridge: 0.055, jaw: 0.17, chin: 0.06, mouth: 0.26, mouthY: -0.51, browLong: 0.2, browY: 0.26, shades: 'faceMan' };
const FOLK = {
  hero: {
    pieces: 0.94, ...KID, dress: 'frock', hair: 'plaits', print: 'flowers', printed: 0.1, sash: '#d9433a', bangles: true,
    skin: '#c48a62', locks: '#2a1710', top: '#ffb81f', trim: '#fffaf0', ribbon: '#e0402f', shoe: '#c93328', pocket: '#ffc648', shoes: 'strap', seed: 0.4,
    face: { lash: 1, eye: 0.21, brow: 0.026, iris: 'eyeWarm', lip: '#cf5f58', cheek: 0.06 },
  },
  friend: {
    pieces: 0.86, ...KID, dress: 'tee', hair: 'swept', print: 'stripes', printed: 0.12, collar: '#fff6e6', sockTop: '#1f8f88',
    skin: '#a56d49', locks: '#1d100a', top: '#1c9189', bottom: '#2f4a80', trim: '#fff6e6', shoe: '#d9622b', shoeTrim: '#fffaf0', shoes: 'laces', seed: 1.9,
    face: { eye: 0.195, tall: 1.06, slant: -0.03, brow: 0.034, arch: 0.04, jaw: 0.1, noseWide: 0.088, nose: 0.1, ear: 0.23, mouth: 0.215, lip: '#a9604c' },
  },
  grandpa: {
    pieces: 0.76, leg: 0.607, torso: 0.52, head: 0.21, wide: 0.18, arm: 0.52, dress: 'kurta', hair: 'old',
    skin: '#bd8760', locks: '#eceef2', top: '#fff1d6', bottom: '#f3e6cc', trim: '#9c3b34', shoe: '#7a4526', shoes: 'slip', moustache: { color: '#f1f2f5', big: true }, brows: '#e6e8ee', glasses: '#8a6a3c', seed: 3.1,
    face: { ...GROWN, shades: 'faceOld', eye: 0.155, slant: -0.09, nose: 0.18, noseWide: 0.1, brow: 0.042, arch: 0.07, ear: 0.25, cheek: 0.07, jaw: 0.14, long: 1.06, lip: '#b8705c' },
  },
  seller: {
    pieces: 0.76, leg: 0.607, torso: 0.52, head: 0.21, wide: 0.19, arm: 0.54, dress: 'shirt', hair: 'capped', print: 'pins', printed: 0.055,
    skin: '#8d5a3b', locks: '#1d100a', top: '#dc4f3f', collar: '#ffe6cf', bottom: '#5b4a8a', trim: '#e9c89a', shoe: '#54301e', shoes: 'laces', moustache: { color: '#1d100a', big: true }, brows: '#1d100a', cap: '#fbf4e8', apron: '#fbf4e8', seed: 4.3,
    face: { ...GROWN, cheek: 0.1, jaw: 0.08, long: 0.99, chin: 0.03, noseWide: 0.105, nose: 0.15, brow: 0.04, eye: 0.162, lip: '#a35a45' },
  },
  aunty: {
    pieces: 0.8, leg: 0.546, torso: 0.49, head: 0.207, wide: 0.17, arm: 0.45, dress: 'saree', hair: 'bun', bangles: true,
    skin: '#c08258', locks: '#22120c', top: '#c2307f', blouse: '#7a1f55', ribbon: '#ff9f43', shoe: '#8a5230', shoes: 'sandal', bindi: '#c8102e', earrings: '#f2c14a', seed: 5.2,
    face: { ...GROWN, shades: 'faceGrown', lash: 1.1, eye: 0.178, slant: 0.1, brow: 0.024, arch: 0.075, nose: 0.13, noseWide: 0.074, jaw: 0.2, lips: 0.04, lip: '#c23a4c', long: 1.05 },
  },
  uncle: {
    pieces: 0.76, leg: 0.607, torso: 0.5, head: 0.206, wide: 0.182, arm: 0.5, dress: 'shirt', hair: 'neat', print: 'checks', printed: 0.075, watch: true,
    skin: '#a06a46', locks: '#1d100a', top: '#4d8fd8', collar: '#dce8f6', bottom: '#3a3f55', trim: '#dbeaff', shoe: '#33211a', shoes: 'laces', moustache: { color: '#1d100a' }, brows: '#1d100a', seed: 2.6,
    face: { ...GROWN, jaw: 0.2, long: 1.09, chin: 0.09, nose: 0.17, noseWide: 0.082, brow: 0.034, slant: 0.0, eye: 0.16, lip: '#a9604c' },
  },
  kid1: { ...KID, small: true, dress: 'tee', hair: 'straight', print: 'madras', printed: 0.1, collar: '#ef6a45', skin: '#c0855c', locks: '#1d100a', top: '#ef6a45', bottom: '#3c4a6b', trim: '#ffe08a', shoe: '#33508f', shoeTrim: '#fffaf0', shoes: 'laces', seed: 6.1, face: { cheek: 0.08, jaw: 0.06, eye: 0.19, long: 1.0, brow: 0.034 } },
  kid2: { ...KID, small: true, dress: 'frock', hair: 'bunches', print: 'dots', printed: 0.06, sash: '#ffd35c', skin: '#8c5838', locks: '#1d100a', top: '#2f9e52', trim: '#fffaf0', ribbon: '#ffcf4a', shoe: '#7a46b8', shoes: 'strap', seed: 7.4, face: { lash: 1, eye: 0.21, slant: 0.09, brow: 0.024, nose: 0.09, lip: '#b9584f', jaw: 0.16 } },
  kid3: { ...KID, small: true, dress: 'tee', hair: 'crew', print: 'pins', printed: 0.05, collar: '#fffaf0', skin: '#ab744e', locks: '#26140c', top: '#5a8dee', bottom: '#8f5530', trim: '#ffffff', shoe: '#e0483a', shoeTrim: '#fffaf0', shoes: 'laces', seed: 8.8, face: { eye: 0.195, tall: 1.15, slant: -0.05, brow: 0.034, arch: 0.035, noseWide: 0.094, ear: 0.24, mouth: 0.2 } },
};

/* ------------------------------------------------------------ things -- */

const box = (w, h, d, x, y, z, color, turn = {}, soft = 0.012) => ({ geometry: softBox(w, h, d, soft), matrix: place(x, y, z, turn), color, shade: [0.92, 1.03] });
const ball = (r, x, y, z, color, turn = {}, across = 20, up = 14) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade: [0.88, 1.05] });
const ring = (r, thick, x, y, z, color, turn = {}) => ({ geometry: new THREE.TorusGeometry(r, thick, 6, 22), matrix: place(x, y, z, turn), color });
/** Something turned on a wheel, standing at a place. */
const pot = (profile, x, y, z, color, how = {}, turn = {}) => ({ geometry: turned(profile, how), matrix: place(x, y, z, turn), color, shade: [0.88, 1.04] });

/** A laddoo: a golden ball covered with grains of boondi, its middle at the origin. */
const LADDOO = 0.078;
function laddooParts(x = 0, y = 0, z = 0, spin = 0, grains = 46) {
  const parts = [{ ...ball(LADDOO * 0.97, x, y, z, '#e88a08', {}, 16, 10), shade: [0.8, 1.08] }];
  for (let i = 0; i < grains; i += 1) {
    const v = 1 - (2 * (i + 0.5)) / grains, a = i * 2.399963 + spin, r = Math.sqrt(1 - v * v), big = (0.135 + 0.04 * ((i * 0.618) % 1)) * Math.sqrt(46 / grains);
    const grain = new THREE.IcosahedronGeometry(LADDOO * big, 0);
    grain.setAttribute('normal', grain.getAttribute('position').clone()); grain.normalizeNormals();
    parts.push({ geometry: grain, matrix: place(x + Math.cos(a) * r * LADDOO * 0.95, y + v * LADDOO * 0.95, z + Math.sin(a) * r * LADDOO * 0.95), color: ['#ffb020', '#f59a0c', '#ffc244', '#e07c06'][i % 4], shade: [0.9, 1.05] });
  }
  return as('sugar', parts);
}

/** The sweet seller's little counter: a table under a cloth that hangs in folds, and a brass plate of laddoos, the topmost gone once it is taken. */
const TABLE = { x: 1.0, z: -1.98, top: 0.5 };
/** The laddoo that is given: where it sits on the plate, on top of the heap. */
const TOPMOST = [0, TABLE.top + 0.05 + LADDOO + LADDOO * 1.36 * 2, 0];
/** Where she stands to ask: close by the end of the counter, so that his hand reaches hers. */
const ASKS = { x: 0.1, z: -2.06 };
/** A cloth hanging round a table `w` by `d`, from `top` down to the floor. */
function drape(w, d, top) {
  const g = turned([[1, top, 0], [1.0, top - 0.06, 0.004], [1.01, top * 0.55, 0.016], [1.03, top * 0.2, 0.03], [1.045, 0.012, 0.036]], { across: 130, rows: 6, folds: 26 }), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), c = Math.abs(x / r), s = Math.abs(z / r), far = ((c / (w / 2)) ** 9 + (s / (d / 2)) ** 9) ** (-1 / 9);
    p.setX(i, (x / r) * far * 1 + (x / r) * (r - 1) * 0.42); p.setZ(i, (z / r) * far + (z / r) * (r - 1) * 0.42);
  }
  g.computeVertexNormals();
  g.userData.spread = [2 * (w + d), top];
  return g;
}
function counter() {
  const h = TABLE.top, parts = as('cloth', { geometry: drape(0.86, 0.5, h - 0.03), color: '#7f5cc0', shade: [0.8, 1.06] }, box(0.96, 0.05, 0.6, 0, h - 0.025, 0, '#f6ead8', {}, 0.022));
  // The edge of the cloth: a row of soft scallops.
  for (let i = 0; i < 8; i += 1) parts.push(...as('cloth', ball(0.054, -0.378 + i * 0.108, h - 0.052, 0.293, i % 2 ? '#ff7da6' : '#f6ead8', { sz: 0.24, sy: 0.92 }, 14, 7)));
  parts.push(...as('satin', pot([[0, 0.014], [0.2, 0.014], [0.285, 0.018], [0.33, 0.046], [0.345, 0.052], [0.348, 0.044], [0.31, 0.012], [0.25, 0.0], [0, 0.0]], 0, h + 0.001, 0, '#dfae54', { across: 40, rows: 14 }, { sz: 0.8 })));
  const y = h + 0.036 + LADDOO, d = LADDOO * 2.02, up = LADDOO * 1.36, heap = [[-1, 0, 0.5], [0, 0, 0.5], [1, 0, 0.5], [-0.5, 0, -0.4], [0.5, 0, -0.4], [-0.5, up, 0.15], [0.5, up, 0.15]].map(([a, b, c]) => [a * d, y + b, c * d]);
  // Each sweet darkens the ones beside it and the plate under it.
  const shades = heap.map(([a, b, c]) => [a, b, c, LADDOO * 0.92, 0.55]), all = made(parts, { shades });
  all.add(made(heap.flatMap(([a, b, c], i) => laddooParts(a, b, c, i * 1.7, 30)), { shades, casts: false }));
  return all;
}

/** The water cart: a counter on two wheels with a clay pot, and a place for the glasses. */
const CART = { x: 1.2, z: -2.02, top: 0.42 };
function cart() {
  const h = CART.top, trim = [], parts = [
    ...as('painted', box(0.8, 0.2, 0.42, 0, h - 0.12, 0, '#1f97ad', {}, 0.02), box(0.8, 0.035, 0.02, 0, h - 0.13, 0.215, '#ffc93c', {}, 0.008), box(0.8, 0.018, 0.016, 0, h - 0.2, 0.212, '#ffc93c', {}, 0.006)),
    ...as('wood', { ...box(0.88, 0.045, 0.5, 0, h, 0, '#eed3a6', {}, 0.018), cross: true }),
    ...as('wood', rod([-0.32, h - 0.2, 0.12], [-0.32, 0, 0.12], 0.025, '#8a5230', 10), rod([-0.32, h - 0.2, -0.12], [-0.32, 0, -0.12], 0.025, '#8a5230', 10), rod([-0.32, 0.12, -0.12], [-0.32, 0.12, 0.12], 0.014, '#8a5230', 7)),
  ];
  for (const z of [-0.25, 0.25]) {
    parts.push(...as('wood', { ...ring(0.14, 0.024, 0.2, 0.165, z, '#74452a'), cross: true }), ...as('brass', { geometry: new THREE.SphereGeometry(0.036, 18, 12), matrix: place(0.2, 0.165, z, { sz: 0.85 }), color: '#f2c14a' }));
    for (let i = 0; i < 6; i += 1) { const a = (i * Math.PI) / 3; trim.push(...as('wood', rod([0.2, 0.165, z], [0.2 + Math.cos(a) * 0.138, 0.165 + Math.sin(a) * 0.138, z], 0.0105, '#a8623a', 6))); }
  }
  // The pot (matka) on its ring, with a lid and a band of white dots.
  const px = 0.25, py = h + 0.2;
  parts.push(...as('cloth', ring(0.09, 0.022, px, h + 0.04, 0, '#c98f4a', { rx: Math.PI / 2 })),
    ...as('clay', pot([[0.1, 0.205], [0.112, 0.2], [0.112, 0.19], [0.088, 0.172], [0.09, 0.156], [0.13, 0.12], [0.172, 0.055], [0.182, -0.005], [0.168, -0.07], [0.12, -0.13], [0.05, -0.16], [0, -0.165]], px, py, 0, '#cf5f30', { across: 24, rows: 13 }),
      pot([[0, 0.046], [0.05, 0.041], [0.1, 0.02], [0.115, 0.006], [0.108, 0], [0, 0]], px, py + 0.205, 0, '#b9582c', { across: 24, rows: 5 }), ball(0.024, px, py + 0.262, 0, '#a34a22')),
    ...as('plain', ring(0.1735, 0.0035, px, py + 0.058, 0, '#f6e6cf', { rx: Math.PI / 2 }), ring(0.18, 0.0035, px, py + 0.012, 0, '#f6e6cf', { rx: Math.PI / 2 })));
  for (let i = 0; i < 16; i += 1) { const a = (i * TAU) / 16; trim.push(...as('plain', ball(0.0125, px + Math.cos(a) * 0.1775, py + 0.035, Math.sin(a) * 0.1775, '#f6e6cf', {}, 5, 4))); }
  // The small things on it throw no shadow of their own.
  const shades = [[px, py, 0, 0.17, 0.6]], all = made(parts, { shades });
  all.add(made(trim, { shades, casts: false }));
  return all;
}

/** A glass of water, its foot at the origin. Its wall is clear and takes the light of the sky at its edges. */
const GLASS = 0.17;
let clear = null;
function glass() {
  const g = new THREE.Group();
  clear ??= new THREE.MeshStandardMaterial({ color: '#f2fbff', transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false });
  const full = GLASS * 0.76, inside = made([
    ...as('eye', { geometry: turned([[0, full], [0.053, full], [0.0565, full - 0.003], [0.05, full * 0.5], [0.0445, 0.016], [0, 0.016]], { across: 14, rows: 5 }), color: '#3aa9ea', shade: [0.75, 1.1] }),
    ...as('eye', { geometry: new THREE.TorusGeometry(0.0555, 0.0026, 3, 16), matrix: place(0, full, 0, { rx: Math.PI / 2 }), color: '#d8f3ff' }),
    ...as('eye', { geometry: turned([[0.046, 0.014], [0.05, 0.008], [0.048, 0], [0, 0]], { across: 14, rows: 2 }), color: '#cfeaf6' }),
  ], { takes: false });
  const wall = new THREE.Mesh(turned([[0.0615, GLASS], [0.064, GLASS + 0.001], [0.065, GLASS - 0.004], [0.058, GLASS * 0.5], [0.0515, 0]], { across: 18, rows: 4 }), clear);
  wall.renderOrder = 3;
  wall.userData.castShadow = false; wall.userData.receiveShadow = false;
  g.add(inside, wall);
  return g;
}

/** A shiny toy block, its middle at the origin. */
const BLOCK = 0.17;
function block(color, pale) {
  const parts = [box(BLOCK, BLOCK, BLOCK, 0, 0, 0, color, {}, 0.02)], s = BLOCK * 0.62, o = BLOCK / 2;
  for (const f of [-1, 1]) parts.push(box(s, s, 0.008, 0, 0, f * o, pale, {}, 0.004), box(0.008, s, s, f * o, 0, 0, pale, {}, 0.004), box(s, 0.008, s, 0, f * o, 0, pale, {}, 0.004));
  return made(as('plastic', parts));
}

/** The grandfather's stick: its handle at the origin, its foot 0.76 below. */
const STICK = 0.76;
function stick() {
  return made([
    ...as('wood', rod([0, 0, 0], [0, -STICK, 0], 0.017, '#8a4f2b', 18), { geometry: new THREE.TorusGeometry(0.05, 0.0185, 12, 24, Math.PI), matrix: place(0.05, 0, 0), color: '#8a4f2b' }, ball(0.0195, 0.1, 0, 0, '#8a4f2b')),
    ...as('brass', ring(0.018, 0.006, 0, -0.05, 0, '#e8b443', { rx: Math.PI / 2 })), ...as('plain', pot([[0.02, 0.034], [0.024, 0.02], [0.025, 0.002], [0, 0]], 0, -STICK, 0, '#3a2a20', { across: 18, rows: 6 })),
  ]);
}

/* ---------------------------------------------------------- the place -- */

/**
 * The paving: flat stones laid in rows, each a little different in tone and
 * height, with an edge that takes the light and earth in the joints. The square
 * itself is a low terrace (its top is F), two steps up from the lane where the
 * child is; the lane's own stones give out raggedly into the earth and grass.
 */
const YARD = { x: 6.3, front: -1.32, back: -11.1, near: 3.4, stone: 0.62, step: 0.3 };
function yard() {
  const random = seeded(23), at = [], uv = [], tint = [], index = [], c = new THREE.Color(), S = YARD.stone;
  /** One stone, `top` its height; its sides go `down` where they can be seen. */
  const stone = (x0, x1, z0, z1, top, down) => {
    const turn = random() * 40, side = random(), gap = 0.003 + 0.003 * random(), soft = 0.009, b = at.length / 3, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 - gap, hz = (z1 - z0) / 2 - gap;
    c.set(['#dfccb1', '#d2bfa6', '#e3d4bd', '#c9b9a6', '#d8c1a4'][Math.floor(random() * 5)]).multiplyScalar(0.86 + 0.16 * side);
    for (const [out, y, k] of [[0, top, 1], [soft, top - 0.01, 0.8], [soft, top - down, 0.5]]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const px = cx + sx * (hx - soft + out), pz = cz + sz * (hz - soft + out);
      at.push(px, y, pz); uv.push(px * 0.42 + turn + (top - y) * 0.42, pz * 0.42 + turn * 0.37 + (top - y) * 0.42); tint.push(c.r * k, c.g * k, c.b * k);
    }
    index.push(b, b + 2, b + 1, b, b + 3, b + 2);
    // The sides go all the way down only where a side can be seen.
    for (const r of down > 0.05 && (z1 > YARD.front - 0.01 || z0 < YARD.back + 0.3 || x0 < -YARD.x + 0.01 || x1 > YARD.x - 0.01) ? [0, 4] : [0]) for (let e = 0; e < 4; e += 1) { const n = (e + 1) % 4; index.push(b + r + e, b + r + n, b + r + 4 + e, b + r + n, b + r + 4 + n, b + r + 4 + e); }
  };
  const rowOf = (z0, z1, top, down, off, keep = () => true) => { for (let x = -YARD.x - off; x < YARD.x - 0.05;) { const w = S * (0.95 + 0.75 * random()), a = Math.max(-YARD.x, x), b = YARD.x - x - w < 0.3 ? YARD.x : x + w; if (b - a > 0.05 && keep((a + b) / 2)) stone(a, b, z0, z1, top - 0.003 * random(), down); x = b; } };
  let row = 0;
  for (let z = YARD.front; z > YARD.back; z -= S, row += 1) rowOf(z - S, z, F, F, (row % 2) * S * 0.7);
  rowOf(YARD.front, YARD.front + YARD.step, F / 2 + 0.008, F / 2, 0.3);
  for (let z = YARD.front + YARD.step; z < YARD.near; z += S, row += 1) rowOf(z, z + S, 0.016, 0.02, (row % 2) * S * 0.7, (x) => Math.hypot(x / YARD.x, Math.max(0, z) / 3.2) < 0.88 + 0.2 * random());
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.setIndex(index);
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); g.dispose();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: groundMap('paving_color.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('paving_normal.jpg', 1), roughness: 0.92 });
  const mesh = new THREE.Mesh(flat, material);
  mesh.userData.castShadow = false;
  return mesh;
}
/** Earth in the joints of the terrace, just under its stones. */
const joints = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(YARD.x * 2 - 0.04, YARD.front - YARD.back - 0.04), new THREE.MeshStandardMaterial({ color: '#7d6a55', roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(0, F - 0.014, (YARD.front + YARD.back) / 2); m.userData.castShadow = false; return m; };

/** The low plastered wall far behind the square, with a tiled top and a pillar here and there. */
function backWall() {
  const parts = [box(15, 1.35, 0.3, 0, 0.67, 0, '#dcc4a0', {}, 0.03), box(15.1, 0.34, 0.36, 0, 0.17, 0, '#a8694c', {}, 0.03), box(15.2, 0.12, 0.44, 0, 1.4, 0, '#a8694c', {}, 0.04)];
  for (let i = 0; i < 4; i += 1) parts.push(box(0.5, 1.62, 0.5, -7.5 + i * 5, 0.81, 0, '#d3b893', {}, 0.04), box(0.62, 0.12, 0.62, -7.5 + i * 5, 1.66, 0, '#a8694c', {}, 0.04));
  const wall = made(as('clay', parts), { casts: false });
  wall.position.set(0.2, 0, -18.5);
  return wall;
}

/* ------------------------------------------------- the Wishing Tree -- */

/** Where it stands: at the back of the terrace, a little to the right, clear of the words. */
const TREE = { x: 5.3, z: -8.5 };
/** From the tree: to the right as the child sees it, and towards the child. */
const ASIDE = new THREE.Vector3(-TREE.z, 0, TREE.x).normalize(), HITHER = new THREE.Vector3(-TREE.x, 0, -TREE.z).normalize();
const byTree = (aside, up, near) => new THREE.Vector3(TREE.x, F + up, TREE.z).addScaledVector(ASIDE, aside * 0.79).addScaledVector(HITHER, near * 0.8);
/**
 * THE SEVEN LANTERNS OF THE WISHING TREE: the middle of each, in the room, in
 * metres, from the left to the right as the child sees them. They hang unlit.
 * Each can be seen from the child's seat over the heads of the players.
 */
export const WISHING_LANTERNS = [[-2.05, 3.98, 0.7], [-1.4, 4.62, 0.9], [-0.76, 3.86, 1.15], [0, 4.5, 1.25], [0.76, 3.86, 1.15], [1.4, 4.62, 0.9], [2.05, 3.98, 0.7]].map(([a, u, n]) => byTree(a, u, n).toArray().map((v) => Math.round(v * 1000) / 1000));
/** How tall the paper of a lantern is, and how wide. */
export const LANTERN = { tall: 0.5, wide: 0.2 };

/** A limb of the tree through some points, thinning from `r0` to `r1`. */
function bough(points, r0, r1, across = 8, steps = 9, flare = 0) {
  const line = new THREE.CatmullRomCurve3(points), at = [], uv = [], index = [], long = line.getLength(), side = new THREE.Vector3(), up = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= steps; i += 1) {
    const k = i / steps; line.getPoint(k, p); line.getTangent(k, t);
    side.set(0.31, 0.1, 0.94).cross(t).normalize(); up.crossVectors(t, side);
    for (let j = 0; j <= across; j += 1) {
      const a = (j / across) * TAU, r = mix(r0, r1, k ** 0.8) * (1 + 0.07 * Math.sin(a * 3 + i * 0.9)) + flare * (1 - k) ** 7 * (0.7 + 0.5 * Math.cos(a * 4 + 0.6));
      at.push(p.x + r * (Math.cos(a) * side.x + Math.sin(a) * up.x), p.y + r * (Math.cos(a) * side.y + Math.sin(a) * up.y), p.z + r * (Math.cos(a) * side.z + Math.sin(a) * up.z)); uv.push(j / across, k);
    }
  }
  for (let i = 0; i < steps; i += 1) for (let j = 0; j < across; j += 1) { const a = i * (across + 1) + j, b = a + across + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  g.userData.spread = [TAU * r0, long];
  return { geometry: g, color: '#80604a', shade: [0.9, 1.05] };
}

/** One lantern, its middle at the origin: six sides of paper, dark inside, between two wooden caps, on a string from the bough. */
function lantern() {
  const h = LANTERN.tall / 2, r = LANTERN.wide, parts = [
    ...as('plain', { geometry: turned([[r * 0.78, h], [r, h * 0.55], [r, -h * 0.55], [r * 0.78, -h]], { across: 6, rows: 4 }), color: '#a4876a', shade: [0.62, 1.0] }),
    ...as('wood', { geometry: turned([[0.001, h + 0.07], [r * 0.35, h + 0.06], [r * 1.12, h + 0.005], [r * 1.1, h - 0.02], [0.001, h - 0.02]], { across: 6, rows: 4 }), color: '#5a3b28' }, { geometry: turned([[0.001, -h + 0.015], [r * 0.95, -h + 0.015], [r * 0.95, -h - 0.02], [r * 0.3, -h - 0.05], [0.001, -h - 0.05]], { across: 6, rows: 4 }), color: '#5a3b28' }),
    ...as('plain', rod([0, h + 0.06, 0], [0, STRING, 0], 0.011, '#4a3527', 5), rod([0, -h - 0.05, 0], [0, -h - 0.2, 0], 0.02, '#a5473a', 6)),
  ];
  for (let e = 0; e < 6; e += 1) { const a = (e * TAU) / 6, x = Math.sin(a) * r * 1.02, z = Math.cos(a) * r * 1.02; parts.push(...as('wood', rod([x, -h * 0.62, z], [x, h * 0.62, z], 0.01, '#5a3b28', 4))); }
  return made(parts, { casts: false });
}
/** From the middle of a lantern up to its bough. */
const STRING = 0.68;

/** The Wishing Tree: a stout old trunk in a round stone seat, seven low boughs with a paper lantern on each, and a full crown. */
function wishingTree() {
  const g = new THREE.Group(), wood = [], random = seeded(77), clumps = [];
  const fork = byTree(0, 2.75, 0.1);
  wood.push(...as('wood', bough([byTree(0, 0.3, 0), byTree(0.06, 1.2, 0.02), byTree(-0.05, 2, 0.08), byTree(0, 3.3, 0), byTree(0.05, 5.6, -0.1)], 0.4, 0.13, 12, 12, 0.24)));
  WISHING_LANTERNS.forEach(([x, y, z]) => {
    const end = new THREE.Vector3(x, y + STRING, z), out = end.clone().sub(fork), mid = fork.clone().addScaledVector(out, 0.5); mid.y += 0.32;
    const tip = end.clone().addScaledVector(out, 0.2); tip.y += 0.28;
    wood.push(...as('wood', bough([fork.clone().addScaledVector(HITHER, -0.1), mid, end, tip], 0.17, 0.04, 7, 9)));
    clumps.push([tip.clone().add(new THREE.Vector3(0, 0.38, 0)), 0.52]);
  });
  // The seat of stone round its foot.
  const seat = as('clay', { geometry: turned([[1.02, 0.36], [1.24, 0.37], [1.27, 0.35], [1.27, 0.3], [1.2, 0.29], [1.2, 0]], { across: 40, rows: 8 }), matrix: place(TREE.x, F, TREE.z), color: '#cdb497', shade: [0.8, 1.02] }, { geometry: turned([[0.001, 0.33], [1.05, 0.33]], { across: 24, rows: 1 }), matrix: place(TREE.x, F, TREE.z), color: '#75604b' });
  g.add(made([...wood, ...seat], { casts: false }));
  // The seven lanterns are one thing to draw, each moved by itself (`sway`).
  const one7 = lantern(), lamps = new THREE.InstancedMesh(one7.geometry, one7.material, WISHING_LANTERNS.length);
  lamps.instanceMatrix.setUsage(THREE.DynamicDrawUsage); lamps.frustumCulled = false; lamps.userData.castShadow = false; lamps.userData.receiveShadow = false;
  g.add(lamps);
  // The crown: rounded heaps of leaves. A leaf is lit as the heap it lies on is, so the whole looks soft and full.
  for (const [a, u, n, r] of [[-1.5, 5.35, 0.2, 0.95], [1.5, 5.35, 0.2, 0.95], [-0.65, 5.75, 0.7, 1.0], [0.7, 5.75, 0.7, 1.0], [0, 6.45, 0.1, 1.15], [-1.1, 6.25, -0.2, 0.95], [1.1, 6.3, -0.2, 0.95], [0, 5.2, 0.9, 0.75], [0, 5.6, -1.0, 1.2]]) clumps.push([byTree(a, u + 0.3, n), r * 0.87]);
  const at = [], normal = [], paint = [], uv = [], index = [], sun = new THREE.Vector3(-0.52, 0.55, 0.65).normalize(), deep = new THREE.Color('#4a6a2e'), bright = new THREE.Color('#a9b44a'), c = new THREE.Color(), out = new THREE.Vector3(), one = new THREE.Vector3(), two = new THREE.Vector3(), p = new THREE.Vector3();
  const put = (q, n, color, u, v) => { at.push(q.x, q.y, q.z); normal.push(n.x, n.y, n.z); paint.push(color.r, color.g, color.b); uv.push(u, v); return at.length / 3 - 1; };
  for (const [centre, r] of clumps) {
    // Dark inside, so that no sky shows through the middle of a heap.
    const core = new THREE.IcosahedronGeometry(r * 0.74, 1), cp = core.getAttribute('position');
    for (let i = 0; i < cp.count; i += 1) { out.fromBufferAttribute(cp, i).normalize(); p.copy(centre).addScaledVector(out, r * 0.74); p.y -= out.y * r * 0.18; index.push(put(p, out, c.copy(deep).multiplyScalar(0.62 + 0.25 * out.y), 0.5, 0.5)); }
    core.dispose();
    // Tufts of small round leaves all over it, each turned a little its own way.
    const many = Math.round(74 * r * r + 12);
    for (let i = 0; i < many; i += 1) {
      const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963 + random() * 0.6, q = Math.sqrt(1 - v * v), far = r * (0.76 + 0.24 * random());
      out.set(Math.cos(a) * q, v, Math.sin(a) * q); p.copy(centre).add(one.copy(out).multiplyScalar(far).setY(out.y * far * 0.8));
      two.copy(out).add(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.9)).normalize();
      one.set(random() - 0.5, random() - 0.5, random() - 0.5).cross(two).normalize(); two.cross(one).normalize();
      const half = 0.24 + 0.09 * random();
      c.copy(deep).lerp(bright, clamp01(0.32 + 0.55 * out.dot(sun) + 0.3 * (random() - 0.4))).multiplyScalar(0.72 + 0.42 * clamp01((out.y + 0.7) / 1.4));
      const corner = (s, t) => put(p.clone().addScaledVector(one, s * half).addScaledVector(two, t * half), out, c, (s + 1) / 2, (t + 1) / 2), b = corner(-1, -1); corner(1, -1); corner(1, 1); corner(-1, 1);
      index.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); leaves.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); leaves.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); leaves.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); leaves.setIndex(index);
  const crown = new THREE.Mesh(leaves, new THREE.MeshStandardMaterial({ map: leafTuft(), vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.38, alphaToCoverage: true }));
  /** `gold` and `rainbow`: how strongly each shimmer runs over the leaves; `beat` is the clock. */
  const shine = { gold: { value: 0 }, rainbow: { value: 0 }, beat: { value: 0 } };
  // foliage.js finishes every cut-out leaf in its own way: these leaves are finished already.
  crown.material.userData.leafFinished = true;
  crown.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shine);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gold; uniform float rainbow; uniform float beat; varying vec3 vSpot;')
      // Both faces of a leaf are lit as its heap is.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize( vNormal );')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float wave = vSpot.y * 0.55 + vSpot.x * 0.22;
        vec3 hue = 0.5 + 0.5 * cos( 6.2832 * ( wave * 0.5 - beat * 0.16 + vec3( 0.0, 0.33, 0.67 ) ) );
        float run = 0.5 + 0.5 * sin( wave * 3.0 - beat * 2.6 );
        totalEmissiveRadiance += diffuseColor.rgb * hue * rainbow * ( 1.9 + 1.0 * run ) + hue * rainbow * 0.2;
        totalEmissiveRadiance += vec3( 1.0, 0.72, 0.25 ) * gold * ( 0.1 + 0.55 * pow( run, 3.0 ) ) * ( 0.3 + diffuseColor.g );`);
  };
  crown.material.customProgramCacheKey = () => 'jadu-leaves-2';
  crown.userData.castShadow = false; crown.userData.receiveShadow = false;
  g.add(crown);
  g.userData = { lamps, shine };
  return g;
}

/** A piece of other ground that fades out at its own ragged edge: bare earth under the stones and about the trees. */
function patch(file, x, z, rx, rz, tint, tiles, y) {
  const across = 40, at = [0, 0, 0], uv = [0.5 * tiles, 0.5 * tiles], paint = [1, 1, 1, 1], index = [], random = seeded(Math.round(x * 7 + z * 13 + 400));
  for (let ringNo = 1; ringNo <= 3; ringNo += 1) for (let i = 0; i < across; i += 1) {
    const a = (i / across) * TAU, k = [0, 0.62, 0.86, 1.08][ringNo] * (1 + (ringNo > 1 ? 0.12 * (random() - 0.5) : 0)), px = Math.cos(a) * rx * k, pz = Math.sin(a) * rz * k, b = 1 + (ringNo - 1) * across, n = (i + 1) % across;
    at.push(px, 0, pz); uv.push((0.5 + px / (2 * Math.max(rx, rz))) * tiles, (0.5 + pz / (2 * Math.max(rx, rz))) * tiles); paint.push(1, 1, 1, [1, 1, 0.75, 0][ringNo]);
    if (ringNo === 1) index.push(0, b + n, b + i); else index.push(b - across + i, b + n, b + i, b - across + i, b - across + n, b + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 4)); g.setIndex(index); g.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ color: tint, map: groundMap(`${file}_color.jpg`, 1, THREE.SRGBColorSpace), normalMap: groundMap(`${file}_normal.jpg`, 1), roughness: 1, transparent: true, vertexColors: true, depthWrite: false });
  finishGround(material, groundUniforms());
  const mesh = new THREE.Mesh(g, material);
  mesh.position.set(x, y, z); mesh.renderOrder = -7; mesh.userData.castShadow = false;
  return mesh;
}

/** The evening haze: a golden veil in the air, thick where the sky meets the land and thin higher up. The words hang in front of it. */
function haze() {
  const g = new THREE.SphereGeometry(70, 32, 40), p = g.getAttribute('position'), paint = new Float32Array(p.count * 4), low = new THREE.Color('#ffd9a6'), high = new THREE.Color('#f8dccb'), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    const up = p.getY(i) / 70, front = 0.5 - (0.5 * p.getZ(i)) / Math.hypot(p.getX(i), p.getZ(i), 1e-6);
    c.copy(low).lerp(high, smooth(up / 0.4));
    paint.set([c.r, c.g, c.b, up < -0.02 ? 0 : mix(0.82, 0.2, smooth((up - 0.02) / 0.8)) * mix(0.75, 1, front)], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(paint, 4));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false, dithering: true }));
  mesh.renderOrder = -8; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

/** A smooth unevenness that comes round to itself after `turns` steps across. */
const lumps = (seed, turns, high) => {
  const random = seeded(seed), grid = Array.from({ length: turns * high }, () => random());
  return (u, v) => { const x = u * turns, y = v * high, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), at = (p, q) => grid[(((q % high) + high) % high) * turns + (((p % turns) + turns) % turns)]; return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); };
};
/** A far line of trees all round, soft with evening haze: heaps of leaves lit from the sun's side. As numbers, like every soft picture here. */
function treeline(radius, tall, { seed, leaf, dark, air, misty }) {
  const W = 2048, H = 128, data = new Uint8Array(W * H * 4), big = lumps(seed, 23, 1), mid = lumps(seed + 1, 71, 7), small = lumps(seed + 2, 260, 26), fine = lumps(seed + 3, 900, 70);
  const lit = new THREE.Color(leaf), low = new THREE.Color(dark), mist = new THREE.Color(air), c = new THREE.Color();
  for (let i = 0, at = 0; i < H; i += 1) for (let j = 0; j < W; j += 1, at += 4) {
    const u = j / W, v = i / H, top = 0.3 + 0.38 * big(u, 0) + 0.2 * mid(u, 0) + 0.07 * small(u, 0.3);
    const up = v / top, body = mid(u, v) * 0.45 + small(u, v) * 0.35 + fine(u, v) * 0.2, above = mid(u - 0.004, v + 0.06) * 0.6 + small(u - 0.0012, v + 0.02) * 0.4;
    c.copy(low).lerp(lit, clamp01(0.15 + 0.55 * up + 1.5 * (body - above))).lerp(mist, clamp01(misty + (1 - misty) * 0.75 * (1 - smooth(v / 0.3))));
    c.convertLinearToSRGB();
    data[at] = c.r * 255; data[at + 1] = c.g * 255; data[at + 2] = c.b * 255;
    data[at + 3] = 255 * smooth((top - v + 0.05 * (small(u, v) - 0.5) + 0.055 * (fine(u, v) - 0.5)) / 0.03);
  }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, tall, 48, 1, true), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
  mesh.position.y = tall / 2 - 0.05; mesh.renderOrder = radius > 50 ? -7.6 : -7.5; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

/** The houses, trees and pots are the quiet part of the picture: less colour and less shine than the players. */
const QUIET = { colour: 0.55, light: 0.86 };
/** All the plainly painted pieces of a model become one, so that a shop is not sixteen things to draw. */
function join(root) {
  root.updateMatrixWorld(true);
  const home = new THREE.Matrix4().copy(root.matrixWorld).invert(), plain = [];
  root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.material.isMeshStandardMaterial && !o.material.map && !o.material.normalMap && !o.material.transparent && o.geometry.getAttribute('normal')) plain.push(o); });
  if (plain.length < 2) return;
  const at = [], normal = [], paint = [], index = [], turn = new THREE.Matrix3(), m = new THREE.Matrix4();
  for (const o of plain) {
    const g = o.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), own = g.getAttribute('color'), b = at.length / 3, c = o.material.color;
    m.multiplyMatrices(home, o.matrixWorld); turn.getNormalMatrix(m);
    for (let i = 0; i < p.count; i += 1) {
      A.fromBufferAttribute(p, i).applyMatrix4(m); at.push(A.x, A.y, A.z);
      A.fromBufferAttribute(n, i).applyMatrix3(turn).normalize(); normal.push(A.x, A.y, A.z);
      paint.push(c.r * (own ? own.getX(i) : 1), c.g * (own ? own.getY(i) : 1), c.b * (own ? own.getZ(i) : 1));
    }
    const list = g.index; for (let i = 0; i < (list ? list.count : p.count); i += 1) index.push(b + (list ? list.getX(i) : i));
    o.removeFromParent(); g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setIndex(index);
  const one = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  one.receiveShadow = true;
  root.add(one);
}
function quieten(root) {
  join(root);
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      if (!m?.isMeshStandardMaterial || m.userData.quiet) continue;
      m.userData.quiet = true;
      m.roughness = Math.max(m.roughness, 0.8); m.metalness = Math.min(m.metalness, 0.2);
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.21, 0.72, 0.07 ) ) ), diffuseColor.rgb, ${QUIET.colour.toFixed(2)} ) * vec3( 1.0, 0.985, 0.95 ) * ${QUIET.light.toFixed(2)};`);
      };
      m.customProgramCacheKey = () => 'jadu-quiet'; m.needsUpdate = true;
    }
  });
}

const SPARK = ['#ffae00', '#ff5f9a', '#ffc72e', '#8560ff'];

/* ------------------------------------------------------- the words -- */

/** One height of letter and one place for every word: over the players, in the clear sky beside the tree. */
const WORD = { x: -0.58, y: 2.5, z: -2.6, cap: 0.25, hindi: 0.15, hindiY: 2.31 };
/** The last step's five, in three rows over her head. */
const ROWS = { x: -0.74, z: -2.6, cap: 0.17, hindi: 0.1, y: [3.17, 2.75, 2.33], drop: 0.14, gap: 0.2, pale: '#d6c4c6' };

function solidWord(font, text, color, cap, round = true) {
  const shapes = [];
  let pen = 0;
  for (const char of [...text]) {
    if (char === ' ') { pen += 0.3; continue; }
    const glyph = font.glyphs[char];
    if (!glyph) continue;
    const path = new THREE.ShapePath(), s = 1 / font.unitsPerEm, at = pen, x = (v) => v * s + at;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s);
      else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s);
      else if (c[0] === 'Z') path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false));
    pen += glyph.advance * s + 0.05;
  }
  const size = cap / 0.714;
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.07, bevelEnabled: round, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 1, curveSegments: round ? 4 : 3 });
  geometry.translate(-(pen - 0.05) / 2, 0, 0);
  geometry.scale(size, size, size);
  // In its own full colour, whatever the light: a word is there to be read.
  // The faces and the darker sides are one thing to draw.
  const tone = new Float32Array(geometry.getAttribute('position').count * 3);
  for (const { start, count, materialIndex } of geometry.groups) tone.fill(materialIndex ? 0.5 : 1, start * 3, (start + count) * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(tone, 3)); geometry.clearGroups();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  mesh.userData.wide = (pen - 0.05) * size;
  return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
  .then((f) => { document.fonts.add(f); }).catch((e) => console.error('[jadushabd] could not load the Hindi letters', e)));

/** A Hindi word, set by the browser's own shaper so every vowel sign sits where it should; `tall` is the body of a letter. */
function hindiWord(text, tall) {
  const SIZE = 128, PAD = 40;
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  mesh.renderOrder = 4;
  loadHindi().then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "JaduHindi", sans-serif`;
    c.font = font;
    canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    c.font = font; c.textBaseline = 'alphabetic'; c.fillStyle = '#3b2f5c'; c.strokeStyle = '#3b2f5c'; c.lineWidth = 4; c.lineJoin = 'round';
    c.fillText(text, PAD, SIZE * 1.25); c.strokeText(text, PAD, SIZE * 1.25);
    map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
  });
  return mesh;
}

/* ---------------------------------------------------------- the play -- */

/** In each scene of the game: who asks, who answers, and where the bubble's lower edge is. */
const TALKS = { hi: ['friend', 'friend', -0.2, 1.7], namaste: ['grandpa', 'grandpa', -0.38, 2.04], please: ['seller', 'seller', -0.12, 2.0], thanks: ['seller', 'seller', -0.12, 2.0], sorry: ['friend', 'friend', -0.2, 1.7], excuse: ['hero', 'aunty', -0.58, 1.94], turn: ['seller', 'seller', -0.08, 1.84] };

const A = new THREE.Vector3(), B = new THREE.Vector3(), H1 = new THREE.Vector3(), ONCE = new THREE.Euler(), TURN = new THREE.Matrix4();
/** Where the seller holds a sweet out to the child, and a glass from the cart. */
const OUT = new THREE.Vector3(TABLE.x - 0.33, F + 0.8, TABLE.z + 0.1), POUR = new THREE.Vector3(CART.x - 0.36, F + 0.6, CART.z + 0.16);
/** Where a gift comes to rest: in front of the child, within reach. */
const GIFT = new THREE.Vector3(-0.36, 0.84, -1.35);
const PALE = new THREE.Color(ROWS.pale);

AFRAME.registerComponent('jadushabd', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan);
    const root = new THREE.Group();
    this.root = root;

    this.dust = sprites(30, softDot(), { order: -4 });
    this.under = sprites(80, softShadow(), { flat: true, order: 1 });
    this.sparks = sprites(48, glowStar(), { order: 2 });
    this.light = studioLight(root, LIGHT);
    root.add(this.dust.mesh, this.under.mesh, this.sparks.mesh, yard(), joints(), backWall(), (this.wish = wishingTree()),
      patch('sand', 0, -2.4, 9.4, 8.2, '#8f7c66', 9, 0.004), patch('sand', -8, -9, 7, 5, '#b09a80', 6, 0.003), patch('sand', 8, -9, 7, 5, '#b09a80', 6, 0.003));
    // The air and what is far off in it.
    this.far = new THREE.Group();
    this.far.add(haze(), treeline(56, 12, { seed: 5, leaf: '#d0bd90', dark: '#a39a80', air: '#f6d9b2', misty: 0.55 }), treeline(40, 6.4, { seed: 31, leaf: '#c2b069', dark: '#6b7048', air: '#f0d2a8', misty: 0.26 }));
    root.add(this.far);

    this.people = {};
    for (const [key, spec] of Object.entries(FOLK)) { const who = person(spec); this.people[key] = who; root.add(who.group); }

    this.things = {
      counter: counter(), laddoo: made(laddooParts(), { casts: false }), laddoo2: made(laddooParts(), { casts: false }), cart: cart(), stick: stick(),
      block0: block('#e8453a', '#ff9d8f'), block1: block('#3f8ae0', '#a9d0ff'), block2: block('#43b05c', '#b4ecbf'),
      glass0: glass(), glass1: glass(), glass2: glass(), glass3: glass(), glass4: glass(),
    };
    root.add(...Object.values(this.things));

    this.game = new Khel({ el: this.el, root, lanterns: WISHING_LANTERNS, size: LANTERN });
    this.words = new Map();
    this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      for (const { word, hindi, color } of this.plan.steps) if (!this.words.has(word)) this.words.set(word, this.hang(font, word, hindi, color, WORD));
      // The last step's five words: in three short lines, clear of the tree.
      const all = this.plan.row.map(({ word, hindi, color }) => this.hang(font, word, hindi, color, ROWS));
      [[0, 1], [2, 3], [4]].forEach((line, r) => {
        const wide = line.reduce((sum, i) => sum + all[i].userData.en.userData.wide, 0) + ROWS.gap * (line.length - 1);
        let x = ROWS.x - wide / 2;
        for (const i of line) {
          const { en, hi } = all[i].userData, w = en.userData.wide;
          en.position.set(x + w / 2, ROWS.y[r], ROWS.z); hi.position.set(x + w / 2, ROWS.y[r] - ROWS.drop, ROWS.z);
          x += w + ROWS.gap;
        }
      });
      this.row = all;
    });
    this.el.setObject3D('play', root);
  },

  hang(font, word, hindi, color, how) {
    const g = new THREE.Group(), en = solidWord(font, word, color, how.cap, how === WORD), hi = hindiWord(hindi, how.hindi);
    en.position.set(WORD.x, WORD.y, WORD.z); hi.position.set(WORD.x, WORD.hindiY, WORD.z);
    g.add(en, hi); g.visible = false; g.userData = { en, hi, color: new THREE.Color(color) };
    this.root.add(g);
    return g;
  },

  /** Prints, shaders and the game's small pictures are made in the dark, before the first word (get-ready.js). */
  getReady(how) { return getReady(this, how); },

  remove() {
    this.gone = true;
    for (const who of Object.values(this.people)) unmake(who);
    this.light.remove(); this.game.remove();
    if (this.airFog && this.el.sceneEl.object3D.fog === this.airFog) this.el.sceneEl.object3D.fog = this.wasFog;
    for (const many of [this.dust, this.under, this.sparks]) { many.mesh.removeFromParent(); many.dispose(); }
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) { m?.map?.dispose?.(); m?.dispose?.(); }
    });
    clear = null;
    letGo();
    this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() {
    const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
    return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  },

  tick(time, delta) {
    const number = Math.min(stepNumber(), this.plan.steps.length), step = this.plan.steps[number - 1], t = stepSeconds();
    const T = step.at[this.spoken()] ?? step.at.en;
    this.game.see(number, step, t, T, this.spoken());
    // The scene itself is over by then; what comes after is the game.
    this.long = T.yours + 0.2; this.E = T.yours; this.W = this.game.right; this.X = this.game.wrong;
    this.light.tick();
    // The set is loaded piece by piece: each is made quiet as it comes in.
    // Haze that thickens with distance as air does.
    const world = this.el.sceneEl.object3D;
    if (world.fog && !world.fog.isFogExp2) { this.wasFog = world.fog; this.airFog = new THREE.FogExp2(world.fog.color.getHex(), 0.027); this.airFog.name = world.fog.name; world.fog = this.airFog; }
    if (this.loud !== 0) { const set = [...document.querySelectorAll('#stage .prop[gltf-model]')]; this.loud = set.filter((el) => { const o = el.getObject3D('mesh'); if (o && !o.userData.quiet) { quieten(o); o.userData.quiet = true; } return !o; }).length; if (!set.length) this.loud = 1; }

    // First where everybody was a moment ago, so that plaits and skirts can follow late; then now.
    this.setOut(step, number, Math.max(0, t - 0.13), T);
    const was = {};
    for (const [key, who] of Object.entries(this.people)) if (who.group.visible) was[key] = { at: who.group.position.clone(), high: who.hips.position.y, turn: who.group.rotation.y + who.body.rotation.y + who.head.rotation.y * 0.7, lean: who.body.rotation.z + who.head.rotation.z };
    this.setOut(step, number, t, T);
    for (const [key, who] of Object.entries(this.people)) {
      if (!who.group.visible) continue;
      const g = who.group, w = was[key], c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), drift = { x: 0, y: 0, z: 0, turn: 0 };
      if (w) {
        const dx = w.at.x - g.position.x, dz = w.at.z - g.position.z;
        drift.x = c * dx - s * dz; drift.z = s * dx + c * dz; drift.y = w.at.y + w.high - g.position.y - who.hips.position.y;
        drift.turn = w.turn - (g.rotation.y + who.body.rotation.y + who.head.rotation.y * 0.7);
      }
      trail(who, drift, this.clock); settle(who);
      // Who asks lifts one brow, until the word is found.
      if (key === TALKS[step.act]?.[0]) wonder(who, during(t, this.E + 0.35, Math.min(this.W, this.X, this.E + 3.4), 0.3));
      feel(who, Math.max(0, delta ?? 16) / 1000, this.clock); who.skinOf.sync();
    }
    for (const who of Object.values(this.people)) if (!who.group.visible) who.face.now = null;
    this.ground(); this.air();
    this.sparks.end();
    this.wishes(step, t, T, Math.min(0.1, (delta ?? 16) / 1000));
    for (const w of this.words.values()) w.visible = false;
    const w = this.words.get(step.word), last = step.act === 'bye';
    this.row?.forEach((one, i) => {
      one.visible = last;
      if (!last) return;
      const { en, hi, color } = one.userData, from = T.names[i] - 0.1, k = after(t, from, 0.18), up = during(t, from, from + 0.75, 0.2);
      en.material.color.copy(PALE).lerp(color, k);
      en.scale.setScalar(1 + 0.16 * up);
      hi.material.opacity = mix(0.28, 1, k);
    });
    if (w && !last) {
      const k = pop(t, T.word, 0.4), { en, hi } = w.userData;
      w.visible = k > 0.01;
      en.scale.setScalar(Math.max(0.001, k));
      // In the game it goes up a little, and leaves its place to the bubble.
      const up = step.act === 'hello' ? 0 : 0.58 * after(t, T.yours - 0.25, 0.7);
      en.position.x = WORD.x - (step.act === 'hello' ? 0.16 : 0); hi.position.x = en.position.x;
      en.position.y = WORD.y + (1 - clamp01(k)) * 0.1 + up; hi.position.y = WORD.hindiY + up;
      hi.visible = pop(t, T.word + 0.2, 0.35) > 0.5;
    }
  },

  /** Everybody and everything where they are at second `t` of a step. */
  setOut(step, number, t, T) {
    this.clock = number * 7.3 + t;
    this.sparks.begin(); this.used = 0;
    for (const who of Object.values(this.people)) { rest(who); who.waits = 0; who.group.visible = false; who.group.rotation.set(0, 0, 0); }
    for (const thing of Object.values(this.things)) thing.visible = false;
    this[step.act](t, T);
  },

  /** What stands on the floor darkens it: a tight patch under each foot that pales as the foot lifts, a wide faint one under the body, and one under each thing. */
  ground() {
    const u = this.under, y = F + 0.004, shade = '#3a2c22';
    u.begin();
    // What the houses, trees and pots throw on the ground: soft, and away from the sun.
    for (const [x, z, w, d, turn, strong] of this.plan.shade) u.add(x, Math.abs(x) < YARD.x && z > YARD.back && z < YARD.front ? F + 0.003 : 0.018, z, w, d, shade, strong, turn);
    for (const who of Object.values(this.people)) {
      if (!who.group.visible) continue;
      const g = who.group, size = g.scale.x, up = g.position.y - F, big = who.leg / 0.345, down = who.kneeling;
      u.add(g.position.x + 0.02, y, g.position.z - 0.01, size * who.wide * (4.6 + down), size * who.wide * (3.4 + 1.4 * down), shade, 0.36 * Math.max(0.25, 1 - up * 4), g.rotation.y);
      g.updateWorldMatrix(true, true);
      if (down < 0.5) for (const leg of who.legs) {
        leg.userData.foot.getWorldPosition(A);
        const high = Math.max(0, A.y - F - who.ankle * size), wide = size * (0.13 + 0.045 * big);
        A.x += Math.sin(g.rotation.y) * 0.03 * size; A.z += Math.cos(g.rotation.y) * 0.03 * size;
        u.add(A.x, y + 0.001, A.z, wide * (1 + high * 3), wide * 1.55 * (1 + high * 3), shade, 0.8 * Math.max(0, 1 - high / 0.14), g.rotation.y);
      }
    }
    const n = this.things, on = (thing, w, d, strong) => { if (thing.visible) u.add(thing.position.x, y, thing.position.z, w, d, shade, strong, thing.rotation.y); };
    on(n.counter, 1.3, 0.92, 0.62); on(n.cart, 1.2, 0.85, 0.4);
    if (n.cart.visible) { const c = n.cart.position; for (const [x, z, w] of [[-0.32, 0.12, 0.14], [-0.32, -0.12, 0.14], [0.2, 0.25, 0.26], [0.2, -0.25, 0.26]]) u.add(c.x + x, y + 0.001, c.z + z, w, 0.13, shade, 0.75); }
    for (const b of [n.block0, n.block1, n.block2]) if (b.visible) on(b, 0.3, 0.3, 0.75 * Math.max(0, 1 - (b.position.y - F - BLOCK / 2) / 0.3));
    if (n.stick.visible) u.add(n.stick.position.x + STICK * Math.sin(n.stick.rotation.z), y + 0.001, n.stick.position.z, 0.1, 0.1, shade, 0.75 * Math.max(0, 1 - (n.stick.position.y - F - STICK) / 0.08));
    u.end();
  },

  /** The air: the haze, and a few motes of dust in the sun, out at the sides. Dark when the teacher says "eyes on me". */
  air() {
    const seen = !this.el.sceneEl.getAttribute('sky-environment')?.blackout, T = this.clock;
    this.far.visible = seen; this.dust.mesh.visible = seen;
    this.dust.begin();
    for (let i = 0; i < 30; i += 1) {
      const a = (i * 0.618034) % 1, b = (i * 0.754878) % 1, c = (i * 0.569840) % 1, side = i % 2 ? 1 : -1;
      const x = side * mix(1.5, 4.2, a) + 0.12 * Math.sin(T * 0.23 + i), y = 0.75 + ((b * 2.9 + T * 0.012 * (1 + c)) % 2.9), z = -3.2 - 1.0 * c;
      this.dust.add(x, y, z, (i % 5 ? 0.014 + 0.016 * c : 0.05), (i % 5 ? 0.014 + 0.016 * c : 0.05), i % 5 ? '#ffe2a0' : '#ffcf5a', (i % 5 ? 0.55 : 0.8) * (0.55 + 0.45 * Math.sin(T * 0.7 + i * 2.1)) * Math.min(1, (y - 0.7) * 3, (3.65 - y) * 3));
    }
    this.dust.end();
  },

  /** The game's own part of the picture: who asks and who answers, where the bubble is, and the tree. */
  wishes(step, t, T, dt) {
    const [asks, answers, x, y] = TALKS[step.act] ?? [];
    const top = (key) => { const p = this.people[key].group.position; return { x: p.x, y: F + this.people[key].tall * this.people[key].group.scale.x, z: p.z }; };
    const at = step.act === 'hello' ? { x: 0.95, y: 2.0, z: -2.3, up: true, size: 0.98 } : step.act === 'bye' ? { x: 0, y: 0.42, z: -1.5, size: 0.74, px: 92, most: 3 } : { x, y };
    const intro = step.act === 'hello' ? { x: 1.3 } : null, { lamps, shine } = this.wish.userData;
    // In the first step the lanterns swing as the tree is named; afterwards they hang almost still.
    const swing = 0.035 + (step.act === 'hello' ? 0.22 * during(t, T.yours - 0.2, T.yours + 4, 0.9) : step.act === 'bye' ? 0.05 : 0);
    const sway = (i, m) => {
      const [lx, ly, lz] = WISHING_LANTERNS[i];
      ONCE.set(swing * 0.5 * Math.sin(this.clock * 1.7 + i), i * 0.5, swing * Math.sin(this.clock * 2.1 + i * 1.3), 'XZY'); m.makeRotationFromEuler(ONCE);
      A.set(0, -STRING, 0).applyMatrix4(m); return m.setPosition(lx + A.x, ly + STRING + A.y, lz + A.z);
    };
    for (let i = 0; i < WISHING_LANTERNS.length; i += 1) lamps.setMatrixAt(i, sway(i, TURN));
    lamps.instanceMatrix.needsUpdate = true;
    this.game.show(t, dt, { from: asks ? top(asks) : intro, answers: answers ? top(answers) : intro, at, sway });
    shine.beat.value = this.clock;
    shine.gold.value = (step.act === 'hello' ? during(t, T.yours, T.yours + 3.4, 0.8) : 0) + 0.7 * during(t, this.W + 1.7, this.W + 3.2, 0.5);
    shine.rainbow.value = step.act === 'bye' ? after(t, T.yours - 0.2, 1.2) * (0.7 + 0.3 * Math.sin(t * 2.2)) : 0;
  },

  /** Somebody turns from the scene to the child, who is to answer. A card that does not fit: the head tips, kindly. The right one: two jumps for joy. */
  toChild(who, t, { from = this.E, high = 0.1, turn = 0.9 } = {}) {
    const k = after(t, from - 0.1, 0.7), p = who.group.position, oops = during(t, this.X + 0.05, this.X + 1.9, 0.45) * (1 - after(t, this.W, 0.2)), b = t - this.X;
    who.group.rotation.y = veer(who.group.rotation.y, Math.atan2(-p.x, 0.22 - p.z) * turn, k);
    who.head.rotation.y *= 1 - 0.9 * k; who.head.rotation.x *= 1 - 0.6 * k;
    // The eyes go first, and the head and the body after them.
    if (k > 0) faceTo(who, 0, 1.3, 0.22, 0.6 * k, 0);
    glance(who, 0, 1.3, 0.22, after(t, from - 0.45, 0.3));
    if (k > 0.5) look(who, 'open', 'smile');
    if (oops > 0) { who.head.rotation.z += 0.24 * oops; who.body.rotation.z += 0.05 * Math.sin(b * 3.6) * oops; }
    if (t > this.W) { this.beam(who); this.leap(who, t, this.W + 0.22, high); this.leap(who, t, this.W + 1.08, high * 0.85); }
    return k;
  },
  /** A thing given to the child: from where it is held it comes gliding, stays a while in front, and is gone. */
  gift(thing, t, from, size = 1, ry = 0) {
    const go = after(t, this.W + 0.95, 0.9), end = 1 - after(t, this.W + 5.0, 0.4);
    B.copy(from).lerp(GIFT, go); B.y += 0.14 * Math.sin(Math.PI * go) + 0.012 * Math.sin(t * 2) * go;
    this.put(thing, B.x, B.y, B.z, size * mix(1, 1.15, go) * end, ry + go * 1.2 * Math.sin((t - this.W) * 0.8));
    return go;
  },

  /* ---- helpers ---- */

  /** Stand somebody somewhere, alive: they breathe and blink. */
  stand(key, x, z, turn = 0, size = 1) {
    const who = this.people[key];
    who.group.visible = true;
    who.group.position.set(x, F, z);
    who.group.rotation.y = turn;
    who.group.scale.setScalar(size);
    breathe(who, this.clock); blink(who, this.clock);
    return who;
  },

  /**
   * Walk somebody through places [[second, x, z], ...]; between them they stand
   * turned `idle`. `keep` is how much of the way they turn to where they are
   * going; the head stays more with the child. Somebody who was not there
   * (`enter`, the second they come) is not seen before.
   */
  walk(key, t, places, idle = 0, { keep = 0.6, size = 1, enter = null } = {}) {
    let i = 0;
    while (i < places.length - 2 && t >= places[i + 1][0]) i += 1;
    const [t0, x0, z0] = places[i], [t1, x1, z1] = places[Math.min(i + 1, places.length - 1)];
    const k = t1 > t0 ? clamp01((t - t0) / (t1 - t0)) : 1, e = k * 0.55 + smooth(k) * 0.45;
    const far = Math.hypot(x1 - x0, z1 - z0), going = far > 0.01 ? smooth(Math.min((t - t0) / 0.3, (t1 - t) / 0.35)) : 0;
    const yaw = veer(idle, Math.atan2(x1 - x0, z1 - z0), going * keep), grow = 1;
    const who = this.stand(key, mix(x0, x1, e), mix(z0, z1, e), yaw, size * grow);
    if (enter !== null) who.group.visible = t >= enter;
    if (far > 0.01 && t > t0 && t < t1) {
      const dx = (x1 - x0) / far, dz = (z1 - z0) / far, c = Math.cos(yaw), s = Math.sin(yaw);
      stride(who, (far * e) / size, far / size, c * dx - s * dz, s * dx + c * dz);
    }
    // Having arrived, the weight settles.
    if (far > 0.01 && t > t1 && t < t1 + 0.8) { const d = t - t1; who.hips.position.y -= 0.016 * Math.sin(d * 9) * Math.exp(-d * 5) * who.leg / 0.37; who.body.rotation.x -= 0.05 * Math.sin(d * 8) * Math.exp(-d * 5); }
    who.head.rotation.y -= Math.max(-0.5, Math.min(0.5, yaw - idle * 0.4)) * 0.5 * going;
    return who;
  },

  /** A jump for joy: the knees give first, up at `from`, and a soft landing. */
  leap(who, t, from, high = 0.1, over = 0.42) {
    const h = hop(t, from, high, over), size = who.group.scale.x;
    who.group.position.y += h * size;
    const low = Math.max(during(t, from - 0.2, from + 0.05, 0.12), 0.8 * during(t, from + over - 0.03, from + over + 0.3, 0.12));
    squash(who, low);
    if (h > 0) for (const foot of who.feet) { foot.tip = Math.max(foot.tip, Math.min(0.55, h * 7)); foot.y -= h * 0.12; }
  },

  /** Where along x somebody walking through `places` is. */
  along(places, t) {
    let i = 0;
    while (i < places.length - 2 && t >= places[i + 1][0]) i += 1;
    const [t0, x0] = places[i], [t1, x1] = places[i + 1], k = clamp01((t - t0) / Math.max(0.001, t1 - t0));
    return mix(x0, x1, k * 0.55 + smooth(k) * 0.45);
  },

  put(thing, x, y, z, size = 1, ry = 0, rx = 0, rz = 0) {
    thing.visible = size > 0.004;
    thing.position.set(x, y, z);
    thing.rotation.set(rx, ry, rz);
    thing.scale.setScalar(Math.max(0.001, size));
    return thing;
  },

  /** One sparkle. Its light reaches past it, so the picture is larger than the star. */
  spark(x, y, z, size, turn = 0) {
    if (this.used >= this.sparks.count || size < 0.004) return;
    this.sparks.add(x, y, z, size * 1.35, size * 1.35, SPARK[this.used % SPARK.length], Math.min(1, size * 14), turn);
    this.used += 1;
  },

  /** The magic: soft sparkles that rise from somebody and go out. */
  magic(t, from, x, z, { many = 14, low = 0.55, high = 1.55, wide = 0.5, over = 1.5 } = {}) {
    for (let i = 0; i < many; i += 1) {
      const k = (t - from - (i % 5) * 0.09) / over;
      if (k <= 0 || k >= 1) continue;
      const side = ((i * 0.618) % 1) * 2 - 1, e = 1 - (1 - k) ** 2;
      const s = Math.sin(Math.PI * Math.min(1, k * 1.1)) * (0.095 + 0.06 * ((i * 0.37) % 1));
      this.spark(x + side * wide * (0.75 + 0.55 * e), F + mix(low, high, e) * (0.72 + 0.36 * ((i * 0.77) % 1)), z - 0.32, s, 0.5 * Math.sin(i + t * 2));
    }
  },

  /** Beam at each other. */
  beam(...all) { for (const who of all) look(who, 'happy', 'laugh'); },

  /* ---- the nine scenes ---- */

  /** "Hello kids! Today we will learn the magic words." */
  hello(t, T) {
    const c = this.walk('hero', t, [[-0.7, -2.3, Z - 0.1], [Math.min(1.85, T.magic - 0.1), 0, Z]], 0, { keep: 0.5 });
    wave(c, 1, t, during(t, T.hi - 0.25, T.magic + 0.1, 0.5));
    if (t < T.magic) look(c, 'open', 'laugh');
    const m = after(t, T.magic - 0.1, 0.5);
    if (m > 0) {
      // Both hands open and low, and the sparkles turn round her.
      for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(c, i, s * 0.37, c.torso * 0.62 + 0.03 * Math.sin(t * 3), 0.2, [s, 0.25, 0.6], [0, 0.8, 0.6], { much: m, hold: 'give' }); }
      look(c, 'happy', 'laugh');
      this.leap(c, t, T.magic + 0.12, 0.1); this.leap(c, t, T.magic + 2.3, 0.07);
      c.body.rotation.y += 0.16 * Math.sin((t - T.magic) * 1.5) * m;
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * TAU + t * 1.25, y = [0.3, 0.56, 1.42][i % 3] + 0.04 * Math.sin(t * 2 + i);
        // None behind the word that hangs over her.
        if (i % 3 === 2 && Math.abs(Math.sin(a)) < 0.62) continue;
        // Nor in front of her.
        if (Math.cos(a) > 0 && Math.abs(Math.sin(a)) < 0.6) continue;
        this.spark(Math.sin(a) * 0.62, F + y, Z + 0.05 + Math.cos(a) * 0.42, m * (0.1 + 0.03 * Math.sin(t * 4 + i * 2)), 0.4 * Math.sin(t + i));
      }
    }
  },

  /** "When we meet a friend, we wave and say hello!" */
  hi(t, T) {
    const c = this.walk('hero', t, [[-0.1, -0.12, Z], [0.8, -0.5, Z]], 0.5, { keep: 0.3 });
    const f = this.walk('friend', t, [[-0.7, 2.9, Z - 0.5], [Math.max(T.wave + 0.15, 1.6), 0.5, Z]], -0.5, { keep: 0.45 });
    faceTo(c, 0.6, F + 1.0, Z + 0.4, 0.4 * after(t, 0.3), after(t, 0.3)); faceTo(f, -0.6, F + 1.0, Z + 0.4, 0.4, 1);
    const w = after(t, T.wave - 0.1, 0.5) * (1 - after(t, this.long - 1.3, 0.6));
    wave(c, 0, t, w); wave(f, 1, t + 0.2, w * after(t, T.wave, 0.5));
    // The game: he waves at the child, and she looks on.
    const E = this.E, W = this.W;
    this.toChild(f, t); this.toChild(c, t, { from: E + 0.2, high: 0.07 });
    const again = Math.max(during(t, E + 0.3, Math.min(W + 0.1, E + 4.2), 0.5), during(t, E + 6, Math.min(W + 0.1, E + 8.4), 0.5), during(t, W + 0.1, W + 4.6, 0.45));
    wave(f, 1, t, again); wave(c, 0, t + 0.3, during(t, W + 0.5, W + 4.2, 0.45));
    if (t > T.hello - 0.1) {
      if (t < E || t > W) this.beam(c, f);
      this.leap(c, t, T.hello + 0.05, 0.11); this.leap(c, t, T.hello + 1.6, 0.08); this.leap(f, t, T.hello + 0.22, 0.11); this.leap(f, t, T.hello + 1.8, 0.08);
    } else if (t > T.friend) look(c, 'open', 'laugh');
    if (t > E + 0.4 && t < W) { look(f, 'open', 'laugh'); look(c, 'open', 'smile'); }
    this.magic(t, T.hello, -0.5, Z);
  },

  /** "When we meet an elder, we join our hands and say namaste." */
  namaste(t, T) {
    const g = this.walk('grandpa', t, [[-1.2, -0.35, -5.3], [T.join + 0.45, 0.66, Z - 0.1]], -0.5, { keep: 0.4 });
    // Turned to him, and half way to the child as her hands join, so they are seen.
    const j = after(t, T.join, 0.5), b = during(t, T.namaste - 0.15, T.namaste + 2.0, 0.4);
    const c = this.stand('hero', -0.52, Z, mix(0.55, 0.22, j));
    // His stick goes down with every second step.
    const walking = t < T.join + 0.45 ? 1 : 0, tap = walking * 0.04 * Math.max(0, Math.sin(t * 5));
    const gp = g.group.position;
    const s = g.group.scale.x;
    A.set(gp.x + 0.2 * s, F + STICK * s + tap, gp.z + 0.32 * s);
    this.lean(g);
    this.put(this.things.stick, A.x, A.y, A.z, g.group.visible ? s : 0, 0.2, 0, 0.04);
    faceTo(c, gp.x, F + 1.35, Z + 0.3, 0.45, 1); faceTo(g, -0.52, F + 1.0, Z + 0.4, 0.45, 1);
    if (t < T.join) look(c, 'open', 'laugh');
    // The game: he turns to the child, leaning on his stick, and blesses the child too.
    const E = this.E, W = this.W, mine = this.toChild(g, t, { high: 0.045 }); this.toChild(c, t, { from: E + 0.2, high: 0.07 });
    if (mine > 0) { A.set(gp.x + mix(0.2, 0.3, mine) * s, F + STICK * s, gp.z + mix(0.32, 0.24, mine) * s); this.lean(g); this.put(this.things.stick, A.x, A.y, A.z, s, 0.2, 0, mix(0.04, -0.03, mine)); }
    namaste(c, Math.max(j * (1 - after(t, E, 0.6)), during(t, W + 0.2, W + 4.4, 0.5)), b * 0.7 + 0.5 * during(t, W + 0.8, W + 2.4, 0.4), 0.03);
    if (t > T.namaste - 0.1 && (t < E || t > W)) look(c, 'happy', b > 0.6 ? 'smile' : 'laugh');
    // The blessing: his open hand, raised over her.
    const bless = Math.max(after(t, T.namaste + 0.45, 0.5) * (1 - after(t, E - 0.2, 0.6)), during(t, W + 0.35, W + 4.6, 0.5));
    if (bless > 0) {
      palmTo(g, 0, -0.27, g.torso * 1.06 + 0.02 * Math.sin(t * 3), 0.33, [-0.06, 1, 0.16], [-0.3, -0.15, 1], { much: bless, hold: 'open' });
      g.head.rotation.x += 0.12 * bless;
    }
    if ((t > T.namaste + 0.3 && t < E) || t > W) this.beam(g);
    this.magic(t, T.namaste, -0.52, Z);
  },

  /** The seller behind his counter, with the one laddoo that is given: 0 on the heap, 1 held out. */
  shop(taken) {
    this.put(this.things.counter, TABLE.x, F, TABLE.z);
    const s = this.stand('seller', TABLE.x - 0.1, TABLE.z - 0.44, -0.42);
    palmTo(s, 1, 0.26, 0.05, 0.27, [-0.15, 0, 1], [0, -1, 0], { hold: 'flat' });
    A.set(TABLE.x + TOPMOST[0], F + TOPMOST[1], TABLE.z + TOPMOST[2]);
    B.set(TABLE.x - 0.4, F + 0.95, TABLE.z - 0.04);
    return s;
  },

  /** "When we ask for something, we say please. One sweet, please!" */
  please(t, T) {
    const c = this.walk('hero', t, [[-0.7, -2.2, Z - 0.2], [Math.max(1.7, T.ask + 0.65), ASKS.x, ASKS.z]], 0.55, { keep: 0.45 });
    const s = this.shop();
    const pick = after(t, T.one + 0.6, 0.55), lift = after(t, T.one + 1.2, 0.6);
    // Looking at the sweets, then at him.
    const ask = after(t, T.please - 0.15, 0.35), one = during(t, T.one - 0.2, T.one + 1.75, 0.45), ready = after(t, T.one + 1.4, 0.55);
    faceTo(c, TABLE.x, F + mix(0.7, 1.35, ask), TABLE.z + 0.4, 0.3, 1);
    if (t > T.ask && t < T.please - 0.2) look(c, 'open', 'laugh');
    // One open hand held out, the head tilted.
    palmTo(c, 1, 0.17, c.torso * 0.7, 0.36, [0.1, 0.12, 1], [-0.12, 1, 0.1], { much: ask * (1 - ready), hold: 'give' });
    c.head.rotation.z += 0.17 * ask * (1 - ready);
    if (ask > 0.5) look(c, 'open', 'laugh');
    // One finger up, beside her face.
    palmTo(c, 0, -0.37, c.torso * 1.1, 0.2, [-0.1, 1, 0.08], [0.15, 0, 1], { much: one, hold: 'one' });
    this.hold(c, ready * (1 - after(t, this.E - 0.1, 0.6)));
    this.magic(t, T.please, ASKS.x, ASKS.z);
    if (T.again) this.magic(t, T.again, ASKS.x, ASKS.z, { many: 10 });
    // He listens, lights up, nods, and takes one from the top.
    faceTo(s, 0, F + 1.0, Z + 0.3, 0.45, 1 - pick);
    if (t > T.please + 0.25) this.beam(s);
    s.head.rotation.x += 0.2 * Math.sin((t - T.one - 0.35) * 11) * during(t, T.one + 0.3, T.one + 1.0, 0.12) + 0.2 * pick * (1 - lift);
    // The game: he turns to the child, the sweet held out; the right word, and it comes gliding.
    if (this.toChild(s, t, { high: 0.06 }) > 0) this.toChild(c, t, { from: this.E + 0.2, high: 0.08 });
    this.offer(s, t, this.carry(s, pick, lift, after(t, this.E, 0.7)));
  },

  /** Both open hands held out together, waiting. */
  hold(c, much) {
    if (much <= 0) return;
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(c, i, s * 0.05, c.torso * 0.78, 0.35, [-s * 0.1, 0.16, 1], [-s * 0.16, 1, 0], { much, hold: 'give' }); }
  },

  /** What he holds out is given: the hand opens and stays a moment, the sweet goes to the child. */
  offer(s, t, l) {
    if (t < this.W) return;
    H1.copy(l.position); this.gift(l, t, H1, 1.12);
    fingers(s, 0, 'give', after(t, this.W + 0.85, 0.35));
  },
  /** The seller's hand goes to the top laddoo (`pick`) and brings it up (`lift`), and out to the child (`out`); the laddoo is wherever that puts it. */
  carry(s, pick, lift, out = 0, l = this.things.laddoo) {
    s.body.rotation.x += 0.12 * pick;
    const h = A.clone().lerp(B, lift).lerp(OUT, out);
    h.y += 0.05 * Math.sin(Math.PI * lift);
    palmAt(s, 0, h.x, h.y, h.z, [0.1, -0.35, 1], [0, -1, -0.3], { off: LADDOO, much: pick, hold: 'sweet' });
    glance(s, h.x, h.y, h.z, Math.min(1, pick * 1.5) * (1 - lift));
    if (lift > 0) { gripOf(s, 0, l.position, LADDOO * 1.02); this.put(l, l.position.x, l.position.y, l.position.z, 1 + 0.12 * lift); } else this.put(l, A.x, A.y, A.z);
    return l;
  },

  /** "When someone gives us something, we say thank you." */
  thanks(t, T) {
    const s = this.shop(), c = this.stand('hero', ASKS.x, ASKS.z, mix(0.55, 0.75, during(t, 0, T.thanks, 0.5)));
    const give = after(t, T.gives - 0.25, 0.6), mine = after(t, T.gives + 0.4, 0.15), hug = after(t, T.thanks - 0.2, 0.45);
    const l = this.carry(s, 1, 1);
    this.hold(c, 1);
    faceTo(c, TABLE.x, F + 1.35, TABLE.z + 0.4, 0.3 * (1 - hug * 0.6), 1);
    // His hand comes down to hers, lets go, and goes back empty.
    gripOf(c, 0, A, LADDOO * 1.1); gripOf(c, 1, B, LADDOO * 1.1);
    const hers = A.clone().add(B).multiplyScalar(0.5), back = after(t, T.gives + 0.6, 0.5);
    B.copy(l.position).lerp(hers, give);
    s.body.rotation.x += 0.2 * give * (1 - back); s.body.rotation.y -= 0.22 * give * (1 - back);
    palmAt(s, 0, B.x, B.y + 0.07 * mine, B.z, [0.1, -0.35, 1], [0, -1, -0.3], { off: LADDOO * 1.1, hold: 'sweet' });
    if (mine < 1) { gripOf(s, 0, A, LADDOO * 1.1); B.copy(A).lerp(hers, mine); } else B.copy(hers);
    if (mine > 0) { fingers(s, 0, 'open', mine); palmTo(s, 0, -0.24, 0.05, 0.27, [0.15, 0, 1], [0, -1, 0], { much: back, hold: 'flat' }); }
    // To the chest between her two hands, and a bow with a big smile.
    const b = during(t, T.thanks, T.thanks + 1.7, 0.4);
    bow(c, b);
    if (hug > 0) {
      const y = c.torso * 0.62, z = c.front + LADDOO * 1.12;
      for (const i of [0, 1]) { const o = i ? 1 : -1; palmTo(c, i, 0, y, z, [-o * 0.3, 0.75, 0.6], [-o, -0.1, -0.1], { off: LADDOO * 1.12, much: hug, hold: 'sweet' }); }
      c.body.updateWorldMatrix(true, false);
      B.lerp(c.body.localToWorld(A.set(0, y, z)), hug);
    }
    this.put(l, B.x, B.y, B.z, 1.12);
    glance(c, B.x, B.y, B.z, during(t, T.gives - 0.3, T.thanks + 0.1, 0.25));
    if (t < T.thanks - 0.2) look(c, 'open', 'laugh'); else this.beam(c);
    faceTo(s, 0, F + 1.0, Z + 0.3, 0.45, 1);
    if (t < 0.4 || t > T.gives + 0.3) this.beam(s); else look(s, 'open', 'laugh');
    wave(s, 1, t, during(t, T.thanks + 0.5, this.long - 0.35, 0.55));
    // The game: he takes another sweet from the heap, turns to the child and holds it out.
    const E = this.E, W = this.W;
    if (this.toChild(s, t, { from: E + 0.15, high: 0.06 }) > 0 || t > E - 0.15) {
      this.toChild(c, t, { from: E + 0.2, high: 0.08 });
      A.set(TABLE.x + LADDOO * 1.01, F + TOPMOST[1] - LADDOO * 1.37, TABLE.z + LADDOO * 0.3); B.set(TABLE.x - 0.15, F + 0.92, TABLE.z + 0.03);
      this.offer(s, t, this.carry(s, after(t, E - 0.15, 0.45), after(t, E + 0.3, 0.5), after(t, E + 0.55, 0.6), this.things.laddoo2));
      onChest(s, 1, during(t, W + 1.5, W + 4.4, 0.5));
    }
    this.magic(t, T.thanks, ASKS.x, ASKS.z);
  },

  /** "Oops! When we bump into someone by mistake, we say sorry." */
  sorry(t, T) {
    const hit = T.oops + 0.08, S = T.sorry, down = S + 1.6, up = S + 2.7, give = S + 3.0;
    const c = this.walk('hero', t, [[hit - 1.0, -0.95, Z], [hit, -0.2, Z], [hit + 0.4, -0.36, Z]], 0.6, { keep: t < hit ? 0.35 : 0 });
    const f = this.walk('friend', t, [[hit - 1.0, 0.85, Z], [hit, 0.42, Z], [hit + 0.4, 0.56, Z]], -0.55, { keep: t < hit ? 0.35 : 0 });
    const jolt = during(t, hit, hit + 0.5, 0.14);
    c.body.rotation.x -= 0.16 * jolt; f.body.rotation.x -= 0.16 * jolt;
    // She was looking at her sweet; then it goes safe into her pocket.
    const sweet = this.things.laddoo, away = after(t, hit + 0.25, 0.4), eyes = after(t, hit, 0.12);
    palmTo(c, 1, 0.13, c.torso * 0.74, 0.3, [-0.2, 0.2, 1], [-0.15, 1, 0], { much: 1 - away, hold: 'sweet' });
    palmTo(c, 1, 0.13, c.torso * 0.2, 0.25, [-0.1, -1, 0.2], [0, 0.1, -1], { much: during(t, hit + 0.25, hit + 0.95, 0.25), hold: 'sweet' });
    if (away < 1) { gripOf(c, 1, A, LADDOO * 1.02); this.put(sweet, A.x, A.y, A.z, 1 - after(t, hit + 0.5, 0.15)); }
    if (t < hit) { c.head.rotation.x += 0.22; look(c, 'open', 'laugh'); } else if (t < S - 0.1) look(c, 'open', t < hit + 0.7 ? 'oh' : 'sad');
    if (t >= hit && t < S + 0.35) look(f, 'open', 'oh');

    // The blocks: in his arms, down on the floor, up into hers, and back to him.
    const low = during(t, down, up + 0.05, 0.3);
    kneel(c, low);
    const back = after(t, give, 0.4), LIE = [[-0.05, -1.8, 0.5], [0.17, -1.76, -0.35], [0.4, -1.79, 0.9]];
    const hold = 1 - after(t, hit, 0.35);
    const his = new THREE.Vector3(f.group.position.x - 0.2, F + 0.37, f.group.position.z + 0.24);
    const hers = new THREE.Vector3(c.group.position.x + 0.23, F + mix(0.37, 0.22, low), c.group.position.z + 0.27);
    const packed = hers.clone().lerp(his, back);
    const E = this.E, W = this.W, SPILT = [[-0.12, -1.8, 0.5], [0.2, -1.72, -0.35], [0.52, -1.78, 0.9]];
    const took = (i) => after(t, down + 0.25 + i * 0.22, 0.34);
    for (let i = 0; i < 3; i += 1) {
      const k = clamp01((t - hit - i * 0.05) / 0.55), [lx, lz, turn] = LIE[i], b = this.things[`block${i}`], y0 = his.y + i * BLOCK, rest0 = F + BLOCK / 2;
      const u = took(i);
      let x = his.x, y = y0, z = his.z, spin = 0, ry = -0.35;
      if (k > 0) {
        x = mix(his.x, lx, k); z = mix(his.z, lz, k);
        y = mix(y0, rest0, k * k) + 0.16 * Math.sin(Math.PI * k) + (k >= 1 ? hop(t, hit + i * 0.05 + 0.55, 0.05, 0.22) : 0);
        spin = -(1 - (1 - k) ** 2) * TAU / 4 * (1 + i % 2); ry = turn * k;
      }
      // The game: they slip from his arms once more; and at the right word they float up and build themselves into a tower.
      if (t > E) {
        const d = clamp01((t - E - 0.12 - i * 0.06) / 0.5), [gx, gz, gt] = SPILT[i], w = after(t, W + 0.75 + i * 0.32, 0.95), h = his.y + i * BLOCK;
        const fx = mix(his.x, gx, d), fz = mix(his.z, gz, d), fy = mix(h, rest0, d * d) + 0.12 * Math.sin(Math.PI * d) + (d >= 1 ? hop(t, E + 0.62 + i * 0.06, 0.04, 0.2) : 0);
        this.put(b, mix(fx, 0.03, w), mix(fy, F + BLOCK * (i + 0.5), w) + (0.34 + 0.1 * i) * Math.sin(Math.PI * w), mix(fz, -1.72, w), 1, mix(mix(-0.35, gt, d), 0.25 - 0.2 * i, w) + TAU * w * (i % 2 ? 1 : -1), 0, -(TAU / 4) * d * (1 + i % 2) * (1 - w));
        continue;
      }
      if (u > 0) { x = mix(x, packed.x, u); y = mix(y, packed.y + i * BLOCK, u) + 0.08 * Math.sin(Math.PI * u); z = mix(z, packed.z, u); ry = mix(ry, 0.3, u); }
      this.put(b, x, y, z, 1, ry, 0, spin);
    }
    this.cradle(f, his, hold);
    // By mistake: her hand to her mouth. Sorry: the hand to her chest, and her head bowed.
    toMouth(c, 0, during(t, Math.max(T.mistake - 0.25, hit + 0.4), S + 0.15, 0.4));
    const sorry = during(t, S - 0.15, down + 0.25, 0.42);
    onChest(c, 0, sorry); bow(c, sorry * 0.6);
    // Her face is sorry until the blocks are all picked up.
    if (t > S - 0.1 && t < up) look(c, 'open', 'sad');
    if (t >= up && t < give + 0.3) look(c, 'open', 'smile');
    const carries = after(t, down + 0.1, 0.4) * (1 - after(t, give + 0.4, 0.5));
    this.cradle(c, packed, carries);
    const takes = after(t, give + 0.05, 0.3) * (1 - after(t, E + 0.05, 0.3));
    this.cradle(f, his, takes);
    faceTo(c, f.group.position.x, F + mix(1.0, 0.3, low), Z + 0.4, 0.4 * eyes * (1 - sorry), eyes); faceTo(f, c.group.position.x, F + mix(1.0, 0.6, low), Z + 0.4, 0.4, 1);
    if (t > S + 0.35) look(f, 'open', 'smile');
    if (t > give + 0.3) { this.beam(c, f); this.leap(c, t, give + 0.75, 0.09); f.head.rotation.x += 0.14 * during(t, give + 0.5, give + 1.2, 0.2); }
    if (t > E - 0.1) {
      this.toChild(f, t, { from: E + 0.55 }); this.toChild(c, t, { from: E + 0.7, high: 0.08 });
      if (t < W) { const oh = t < E + 0.95; for (const who of [c, f]) look(who, 'open', oh ? 'oh' : 'smile'); }
      // The palms go up: "oh no". Then they clap the tower on.
      const oh = during(t, E + 0.1, E + 2.2, 0.35), yes = during(t, W + 0.7, W + 3.6, 0.4);
      for (const who of [f, c]) for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * 0.24, who.torso * 0.74, 0.22, [s * 0.35, 0.5, 0.6], [0, 0.6, 0.8], { much: oh, hold: 'give' }); palmTo(who, i, s * 0.27, who.torso * (1.02 + 0.06 * Math.sin(t * 9 + s)), 0.2, [s * 0.2, 1, 0.1], [0, 0, 1], { much: yes, hold: 'open' }); }
    }
    this.magic(t, S, c.group.position.x, Z);
  },

  /** The lowest block between two flat hands, one at each side of it. */
  cradle(who, at, much) {
    if (much <= 0) return;
    who.body.updateWorldMatrix(true, false);
    const p = who.body.worldToLocal(at.clone());
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, p.x + s * BLOCK * 0.5, p.y - 0.01, p.z, [-s * 0.1, 0.1, 1], [-s, 0, -0.1], { much, hold: 'flat' }); }
  },

  /** His hand round the stick, a little under its crook. */
  lean(g) { palmAt(g, 1, A.x, A.y - 0.09 * g.group.scale.x, A.z, [-0.1, -0.12, 1], [-1, 0, 0], { off: 0.017, along: 0.43, hold: 'stick' }); },

  /** "When we want to pass, we say excuse me." */
  excuse(t, T) {
    const E = T.excuse, part = E + 0.95, go = E + 1.65, there = go + 1.3;
    // The game's turn: she goes round to the side, the two are in the way once more, and part once more for the child.
    const G = this.E, W = this.W, stop = Math.max(1.5, T.pass + 0.55), back = -2.62;
    const c = this.walk('hero', t, [[-0.1, -1.15, back], [stop, 0, back], [go, 0, back], [there, 0, -1.72], [G - 1.35, 0, -1.72], [G + 0.15, -1.5, -1.9]], 0, { keep: 0.5, enter: 0 });
    const mid = after(t, G - 0.4, 0.6) * (1 - after(t, W + 0.1, 0.5)), talk = Math.max(1 - after(t, E + 0.3, 0.5), mid * (1 - during(t, this.X, this.X + 2.2, 0.4))), done = after(t, part, 0.55);
    const a = this.walk('aunty', t, [[part, -0.46, -2.12], [part + 0.8, -0.98, -2.2], [G - 0.55, -0.98, -2.2], [G + 0.35, -0.44, -2.14], [W + 0.75, -0.44, -2.14], [W + 1.6, -0.86, -2.2]], mix(0.95, 0.45, done * (1 - mid)), { keep: 0.2 });
    const u = this.walk('uncle', t, [[part, 0.46, -2.12], [part + 0.8, 1.0, -2.2], [G - 0.55, 1.0, -2.2], [G + 0.35, 0.44, -2.14], [W + 0.75, 0.44, -2.14], [W + 1.6, 0.92, -2.2]], mix(-0.95, -0.45, done * (1 - mid)), { keep: 0.2 });
    // The two of them are busy talking, their hands filling the way.
    if (talk > 0) {
      const mine = Math.floor(t / 0.85) % 2 === 0, s = Math.sin(t * 5.5);
      if (mine) { chat(a, t); look(u, 'open', 'smile'); } else { chat(u, t); look(a, 'open', 'smile'); }
      palmTo(a, 1, 0.08, 0.25 + 0.05 * s, 0.34, [-0.1, 0.3, 1], [-0.1, 1, 0], { much: talk, hold: 'give' }); palmTo(u, 0, -0.08, 0.25 - 0.05 * s, 0.34, [0.1, 0.3, 1], [0.1, 1, 0], { much: talk, hold: 'give' });
      a.head.rotation.x += mine ? 0 : 0.08 * Math.max(0, s); u.head.rotation.x += mine ? 0.08 * Math.max(0, s) : 0;
    }
    // They hear her: they turn to her, smile, and step apart.
    const p = c.group.position, sees = after(t, E + 0.35, 0.3) * (1 - after(t, G - 0.6, 0.4));
    a.group.rotation.y += 0.12 * sees * (1 - done); u.group.rotation.y -= 0.12 * sees * (1 - done);
    if (sees > 0.3) { faceTo(a, p.x, F + 0.8, p.z + 0.5, 0.45 * sees, sees); faceTo(u, p.x, F + 0.8, p.z + 0.5, 0.45 * sees, sees); this.beam(a, u); }
    const show = Math.max(during(t, part + 0.2, there + 0.35, 0.5), during(t, W + 0.95, W + 4.6, 0.5));
    palmTo(a, 0, -0.42, a.torso * 0.6, 0.24, [-1, 0.1, 0.5], [0, 0.75, 0.7], { much: show, hold: 'give' }); palmTo(u, 1, 0.42, u.torso * 0.6, 0.24, [1, 0.1, 0.5], [0, 0.75, 0.7], { much: show, hold: 'give' });
    // One hand up a little, and a polite look up at them.
    const ask = during(t, E - 0.25, go + 0.25, 0.45);
    if (ask > 0) { palmTo(c, 1, 0.3, c.torso * 0.98, 0.24, [0.1, 1, 0.1], [-0.1, 0, 1], { much: ask, hold: 'open' }); c.head.rotation.x -= 0.14 * ask; c.head.rotation.z += 0.08 * ask; }
    if (t < stop) look(c, 'open', 'smile');
    if (t > E - 0.1) look(c, 'open', 'laugh');
    if (t > there) { this.beam(c); const w = during(t, there, this.long - 0.25, 0.55); wave(c, 1, t, w); wave(a, 0, t, w); wave(u, 1, t + 0.3, w); }
    // They have not seen the child yet: they look round at a word that does not fit, and at the right one.
    const oops = this.X < W ? this.X : Infinity, heard = Math.min(W, oops);
    if (t > G) {
      const again = t > W ? Infinity : oops + 2.6, turned = after(t, heard, 0.5) * (1 - after(t, again, 0.6));
      for (const who of [a, u]) { const p2 = who.group.position; who.group.rotation.y = veer(who.group.rotation.y, Math.atan2(-p2.x, 0.22 - p2.z) * 0.9, turned); who.head.rotation.y *= 1 - 0.9 * turned; if (turned > 0) faceTo(who, 0, 1.3, 0.22, 0.6 * turned, turned); if (turned > 0.4) look(who, 'open', 'smile'); }
      const tip = during(t, oops + 0.1, oops + 2.0, 0.45) * (t > W ? 0 : 1);
      for (const [who, o] of [[a, 1], [u, -1]]) { who.head.rotation.z += 0.22 * tip * o; who.body.rotation.z += (tip > 0 ? 0.045 * Math.sin((t - oops) * 3.6) * tip : 0); }
      if (t > W) { this.beam(a, u); for (const [who, late] of [[a, 0.2], [u, 0.3]]) { this.leap(who, t, W + late, 0.05); this.leap(who, t, W + late + 1.75, 0.05); } }
      this.toChild(c, t, { from: G + 0.1 });
      // She points the way, then waves them through.
      palmTo(c, 1, 0.3, c.torso * 0.8, 0.28, [0.9, 0.2, 0.7], [0, 1, 0.3], { much: during(t, G + 0.3, Math.min(W, G + 3.6), 0.5), hold: 'give' }); wave(c, 0, t, during(t, W + 0.6, W + 4.4, 0.5));
    }
    this.magic(t, E, 0, back, { low: 0.7, high: 1.7 });
  },

  /** "We stand in a line and wait for our turn." */
  turn(t, T) {
    const K = 0.8, GAP = 0.48, HEAD = 0.44, pace = 1.2, first = T.wait + 3.3;
    // All four stand in the line, waiting, until well after "wait for our turn" has been said.
    const gives = (i) => first + i * pace, moves = (i) => gives(i) + 0.42;
    const slot = (n) => HEAD - GAP * n;
    // The line runs at a slant: its end is nearer to the child than the cart is, so every face is seen.
    const deep = (n) => -2.08 + 0.085 * n, ahead = (x) => 0.5 + 0.1 * Math.max(0, (HEAD - x) / GAP);
    this.put(this.things.cart, CART.x, F, CART.z);
    const s = this.stand('seller', CART.x - 0.1, CART.z - 0.42, -0.5, K);
    this.beam(s);
    // Where each stands: up one place each time somebody has been served.
    const ways = [0, 1, 2, 3].map((i) => {
      const way = i === 3 ? [[-0.7, -2.6, deep(3) - 0.1], [Math.max(1.35, T.line + 0.75), slot(3), deep(3)]] : [[-1, slot(i), deep(i)]];
      for (let m = 0; m < i; m += 1) way.push([moves(m) + 0.09 * (i - m - 1), slot(i - m), deep(i - m)], [moves(m) + 0.68 + 0.09 * (i - m - 1), slot(i - m - 1), deep(i - m - 1)]);
      return way;
    });
    const away = [-1.62, -1.03, -0.44], took = [2.3, 1.8, 1.3], near = gives(3) + 0.6;
    const keys = ['kid1', 'kid2', 'kid3', 'hero'];
    const line = keys.map((key, i) => {
      const leave = gives(i) + 0.35, way = ways[i], gone = i < 3 && t > leave, home = leave + 0.35 + took[i];
      if (gone) way.push([leave, slot(0), deep(0)], [leave + 0.45, slot(0) - 0.12, -2.5], [home, away[i], -2.46], [near + i * 0.12, away[i], -2.46], [near + 0.8 + i * 0.12, away[i] * 0.98, -2.12 + 0.05 * (i % 2)]);
      const x = way.length > 1 ? this.along(way, t) : way[0][1];
      const who = this.walk(key, t, way, i < 3 ? mix(ahead(Math.max(x, slot(3))), 0.3, after(t, leave - 0.1, 0.6)) : mix(ahead(x), 0.35, after(t, gives(3) + 0.4, 0.5)), { keep: gone ? 0.4 : 0.25, size: K });
      // Waiting: one after another they lean out to see how far it is, and go up on their toes.
      if (i > 0) {
        const peek = during(t, T.wait + 0.5 + (3 - i) * 0.75, T.wait + 1.5 + (3 - i) * 0.75, 0.3);
        who.body.rotation.z -= 0.07 * peek; who.body.rotation.x += 0.07 * peek; who.head.rotation.y -= 0.3 * peek; who.head.rotation.z -= 0.1 * peek;
        who.waits = peek;
      }
      return who;
    });
    // The glasses: on the cart, in his hand, in theirs.
    line.forEach((who, i) => {
      const g = gives(i), have = after(t, g, 0.18), take = during(t, g - 0.7, g + 0.5, 0.4), glassy = this.things[`glass${i}`];
      if (take > 0) { s.body.rotation.x += 0.1 * take; palmAt(s, 0, mix(CART.x - 0.3, HEAD + 0.24, after(t, g - 0.35, 0.3)), F + 0.6, CART.z + 0.1, [0.25, 0.05, 1], [1, 0.1, -0.2], { off: 0.055, along: 0.42, much: take, hold: 'glass' }); }
      const wants = after(t, g - 0.4, 0.38), sip = i < 3 ? during(t, g + 0.85 + took[i], g + 2.0 + took[i], 0.4) : during(t, g + 0.95, g + 1.8, 0.35);
      if (wants > 0) for (const h of [0, 1]) palmTo(who, h, 0, who.torso * mix(0.7, 1.13, sip), mix(0.31, 0.35, sip), [(h ? -1 : 1) * 0.2, 0.3, 1], [h ? -1 : 1, 0, -0.15], { off: 0.07, along: 0.42, much: wants, hold: 'glass' });
      A.set(CART.x - 0.33 + 0.12 * (i % 2), F + CART.top + 0.025, CART.z - 0.1 + 0.16 * (i >> 1));
      if (take > 0.5 && have < 1) { gripOf(s, 0, B, 0.055, 0.42); B.y -= GLASS * 0.42; A.lerp(B, after(t, g - 0.38, 0.12)); }
      if (have > 0) { gripOf(who, 0, B, 0.056, 0.42); const P = B.clone(); gripOf(who, 1, B, 0.056, 0.42); P.add(B).multiplyScalar(0.5); P.y -= GLASS * 0.42; A.lerp(P, have); }
      glance(who, A.x, A.y + 0.05, A.z, during(t, g - 0.5, g + 0.75, 0.25));
      this.put(glassy, A.x, A.y, A.z, 0.95, 0, -0.35 * sip * (i < 3 ? 1 : 0.7));
      if (have > 0.5) { if (sip > 0.4) look(who, 'happy', 'smile'); else this.beam(who); } else faceTo(who, CART.x, F + 0.8, -1.4, 0.2, 1 - 0.8 * (who.waits ?? 0));
    });
    const now = Math.max(0, Math.min(3, Math.ceil((t - first - 0.35) / pace)));
    const p = line[now].group.position;
    faceTo(s, p.x, F + 0.8, p.z + 0.3, 0.5, 1);
    const c = line[3], G = gives(3), E = this.E, W = this.W;
    // The game: one more glass, held out to the child, who has waited.
    const last = this.things.glass4, grab = after(t, E - 0.1, 0.45), out = after(t, E + 0.4, 0.6);
    A.set(CART.x - 0.09, F + CART.top + 0.025, CART.z + 0.1);
    if (this.toChild(s, t, { from: E + 0.1, high: 0.06 }) > 0) for (const who of line) this.toChild(who, t, { from: E + 0.4 + who.seed * 0.05, high: 0.07 });
    if (grab > 0) {
      B.copy(A); B.y += GLASS * 0.42; B.lerp(POUR, out);
      palmAt(s, 0, B.x, B.y, B.z, [0.25, 0.05, 1], [1, 0.1, -0.2], { off: 0.055, along: 0.42, much: grab, hold: 'glass' });
      gripOf(s, 0, B, 0.055, 0.42); B.y -= GLASS * 0.42; A.lerp(B, after(t, E + 0.25, 0.15));
      fingers(s, 0, 'give', after(t, W + 0.85, 0.35));
    }
    if (t > W) { H1.copy(A); this.gift(last, t, H1, 1); last.position.x += 0.33 * after(t, W + 0.95, 0.9); last.position.y -= 0.06 * after(t, W + 0.95, 0.9); } else this.put(last, A.x, A.y, A.z, 0.95);
    this.leap(c, t, G + 0.4, 0.07, 0.38);
    this.magic(t, G + 0.2, HEAD, deep(0), { wide: 0.34, low: 0.45, high: 1.3 });
  },

  /** "Hello, namaste, please, thank you, sorry. Magic words make everyone happy!" */
  bye(t, T) {
    const c = this.stand('hero', 0, Z + 0.05, 0), N = T.names, H = T.happy;
    const act = (i) => during(t, N[i] - 0.28, i < 4 ? N[i + 1] + 0.1 : Math.max(N[4] + 1.0, H - 0.5), 0.38);
    look(c, 'open', 'laugh');
    wave(c, 1, t, act(0));
    namaste(c, act(1), act(1) * 0.7);
    const p = act(2); if (p > 0) { palmTo(c, 1, 0.26, c.torso * 0.7, 0.31, [0.4, 0.15, 1], [-0.1, 1, 0.25], { much: p, hold: 'give' }); c.head.rotation.z += 0.16 * p; }
    const k = act(3); if (k > 0) { onChest(c, 0, k, 0.6); onChest(c, 1, k, 0.72); bow(c, k * 0.45); }
    const s = act(4); if (s > 0) { onChest(c, 1, s); bow(c, s * 0.85); if (s > 0.5) look(c, 'shut', 'smile'); }
    if (p > 0.5 || k > 0.5) look(c, 'happy', 'laugh');
    for (let i = 0; i < 5; i += 1) this.magic(t, N[i], 0, Z, { many: 7, over: 0.95 });

    // The others were by the house, the wall and the shop; now they come across the square, and all are happy together.
    const from = H - 3.1, to = H + 0.75, all = after(t, to - 0.35, 0.55), up = after(t, H - 0.1, 0.5);
    const crowd = [
      this.walk('grandpa', t, [[from, -2.35, -5.4], [to, -1.08, -2.36]], 0.3, { keep: 0.45 }), this.walk('friend', t, [[from + 0.3, 1.1, -4.7], [to - 0.1, 0.55, -2.08]], -0.2, { keep: 0.45 }),
      this.walk('seller', t, [[from, 2.7, -5.1], [to + 0.1, 1.5, -2.25]], -0.35, { keep: 0.45 }),
    ];
    crowd.forEach((who) => this.beam(who));
    const g = crowd[0], gp = g.group.position;
    { const s = g.group.scale.x; A.set(gp.x + 0.3 * s, F + STICK * s, gp.z + 0.24 * s); this.lean(g); this.put(this.things.stick, A.x, A.y, A.z, s, 0.2, 0, -0.03); }
    if (up > 0) this.beam(c);
    wave(c, 0, t, up); wave(g, 0, t + 0.2, all); wave(crowd[1], 1, t + 0.4, all); wave(crowd[2], 1, t + 0.1, all);
    this.leap(c, t, H + 0.15, 0.1); this.leap(c, t, H + 1.1, 0.08); this.leap(c, t, H + 2.1, 0.08);
    this.leap(crowd[1], t, H + 1.3, 0.1); this.leap(crowd[1], t, H + 2.3, 0.08); squash(g, 0.35 * during(t, H + 1.4, H + 1.9, 0.2)); squash(crowd[2], 0.5 * during(t, H + 1.6, H + 2.1, 0.2));
    // A soft shower.
    if (up > 0) {
      for (let i = this.used, n = 0; i < 48; i += 1, n += 1) {
        const life = 2.6, a = t - H + n * 0.19, q = (a % life) / life, born = t - q * life;
        if (born < H - 0.6 && q > (t - H + 0.6) / life) continue;
        const x = (((n * 0.618) % 1) * 2 - 1) * 1.95;
        this.spark(x + 0.06 * Math.sin(t * 2 + n), F + mix(Math.abs(x) < 1.5 ? 1.62 : 2.4, 0.3, q), -2.72 - 0.2 * ((n * 0.37) % 1), Math.sin(Math.PI * q) * (0.12 + 0.04 * (n % 3)) * up, 0.6 * Math.sin(t + n));
      }
    }
  },
});
