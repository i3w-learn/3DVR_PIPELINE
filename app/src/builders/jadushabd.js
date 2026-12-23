/**
 * जादुई शब्द: the magic words, as small scenes that are acted.
 *
 * One plain page (studio.js), one low wide stand close to the child, a pale
 * round of light behind it, and on it only the people of the scene and the one
 * thing it needs. A little girl is in every scene. She waves hello to a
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
 * The people are jadu-folk.js.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import {
  armTo, blink, bow, breathe, chat, clap, faceTo, fingers, handAt, kneel, look, namaste, onChest, person, reachFor, rest, stride, toMouth, unmake, wave,
} from './jadu-folk.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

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

/** The top of the stand. */
const F = 0.46;
const STAND = { z: -2.12, rx: 2.02, rz: 1.02 };
/** Where most scenes are played. */
const Z = -2.0;

const KID = { leg: 0.345, torso: 0.414, head: 0.253, wide: 0.138, arm: 0.48 };
const FOLK = {
  hero: {
    ...KID, dress: 'frock', hair: 'plaits',
    skin: '#dfa97c', locks: '#2a1710', top: '#ffb81f', trim: '#ffffff', ribbon: '#e8453a', shoe: '#e8453a', pocket: '#f08a1a', seed: 0.4,
  },
  friend: {
    ...KID, dress: 'tee', hair: 'boy',
    skin: '#cf9468', locks: '#22130c', top: '#1fa39a', bottom: '#33508f', trim: '#ffffff', shoe: '#e07b39', seed: 1.9,
  },
  grandpa: {
    leg: 0.58, torso: 0.52, head: 0.235, wide: 0.18, arm: 0.6, dress: 'kurta', hair: 'short',
    skin: '#d6a077', locks: '#f3f4f7', top: '#fff3da', bottom: '#f0e2c6', trim: '#b8483f', shoe: '#8a5230', moustache: { color: '#f3f4f7', big: true }, brows: '#e3e5ec', glasses: '#5a3a2a', seed: 3.1,
  },
  seller: {
    leg: 0.58, torso: 0.52, head: 0.235, wide: 0.19, arm: 0.66, dress: 'shirt', hair: 'short',
    skin: '#c98f64', locks: '#22130c', top: '#e2574c', bottom: '#5b4a8a', trim: '#ffd9c9', shoe: '#6b3f28', moustache: { color: '#22130c', big: true }, brows: '#22130c', seed: 4.3,
  },
  aunty: {
    leg: 0.52, torso: 0.49, head: 0.232, wide: 0.17, arm: 0.56, dress: 'saree', hair: 'bun',
    skin: '#d6a077', locks: '#2a1710', top: '#c2408f', blouse: '#7d2463', trim: '#ffd35c', ribbon: '#ff9f43', shoe: '#8a5230', bindi: '#c8102e', earrings: '#f7c531', seed: 5.2,
  },
  uncle: {
    leg: 0.58, torso: 0.5, head: 0.23, wide: 0.182, arm: 0.6, dress: 'shirt', hair: 'short',
    skin: '#cf9468', locks: '#22130c', top: '#3f8ae0', bottom: '#3c4a6b', trim: '#dbeaff', shoe: '#4a3324', moustache: { color: '#22130c' }, brows: '#22130c', seed: 2.6,
  },
  kid1: { ...KID, dress: 'tee', hair: 'boy', skin: '#dfa97c', locks: '#22130c', top: '#ef5a4c', bottom: '#3c4a6b', trim: '#ffe08a', shoe: '#33508f', seed: 6.1 },
  kid2: { ...KID, dress: 'frock', hair: 'bun', skin: '#c98f64', locks: '#2a1710', top: '#3fae5a', trim: '#ffffff', ribbon: '#ffd35c', shoe: '#8a4fd0', seed: 7.4 },
  kid3: { ...KID, dress: 'tee', hair: 'boy', skin: '#d6a077', locks: '#2a1710', top: '#5a8dee', bottom: '#a8623a', trim: '#ffffff', shoe: '#e8453a', seed: 8.8 },
};

/* ------------------------------------------------------------ things -- */

const box = (w, h, d, x, y, z, color, turn = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turn), color });
const drum = (top, foot, h, x, y, z, color, turn = {}, sides = 28) => ({ geometry: new THREE.CylinderGeometry(top, foot, h, sides), matrix: place(x, y, z, turn), color });
const ball = (r, x, y, z, color, turn = {}) => ({ geometry: new THREE.SphereGeometry(r, 16, 12), matrix: place(x, y, z, turn), color, shade: [0.88, 1.05] });
const ring = (r, thick, x, y, z, color, turn = {}) => ({ geometry: new THREE.TorusGeometry(r, thick, 8, 28), matrix: place(x, y, z, turn), color });

function made(parts, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = takes;
  return mesh;
}

/** A laddoo: a golden ball with grains of boondi, its middle at the origin. */
const LADDOO = 0.078;
function laddooParts(x = 0, y = 0, z = 0) {
  const parts = [{ ...ball(LADDOO, x, y, z, '#f29a10'), shade: [0.86, 1.1] }];
  for (let i = 0; i < 22; i += 1) {
    const v = 1 - (2 * (i + 0.5)) / 22, a = i * 2.399963, r = Math.sqrt(1 - v * v);
    parts.push({ geometry: new THREE.IcosahedronGeometry(LADDOO * 0.17, 0), matrix: place(x + Math.cos(a) * r * LADDOO * 0.93, y + v * LADDOO * 0.93, z + Math.sin(a) * r * LADDOO * 0.93), color: i % 3 ? '#ffb733' : '#dd7a08' });
  }
  return parts;
}

/** The sweet seller's little counter: a cloth-covered table with a brass tray of laddoos, one place at the near left empty once it is taken. */
const TABLE = { x: 1.0, z: -1.98, top: 0.5 };
/** The laddoo that is given: where it sits on the tray, on top of the heap. */
const TOPMOST = [0, TABLE.top + 0.05 + LADDOO + LADDOO * 1.36 * 2, 0];
function counter() {
  const h = TABLE.top, parts = [
    box(0.86, h - 0.04, 0.5, 0, (h - 0.04) / 2, 0, '#8f6bd1'),
    box(0.96, 0.05, 0.6, 0, h - 0.025, 0, '#fff6e6'),
  ];
  // The edge of the cloth: a row of soft scallops.
  for (let i = 0; i < 8; i += 1) parts.push(drum(0.06, 0.06, 0.02, -0.42 + i * 0.12, h - 0.055, 0.3, i % 2 ? '#ff8fb3' : '#fff6e6', { rx: Math.PI / 2 }, 16));
  parts.push(drum(0.34, 0.27, 0.035, 0, h + 0.018, 0, '#e8b443', { sz: 0.8 }), ring(0.34, 0.016, 0, h + 0.036, 0, '#f7cf6a', { rx: Math.PI / 2, sy: 0.8 }));
  const y = h + 0.04 + LADDOO, d = LADDOO * 2.02, up = LADDOO * 1.36;
  for (const [x, z] of [[-1, 0.5], [0, 0.5], [1, 0.5], [-0.5, -0.4], [0.5, -0.4]]) parts.push(...laddooParts(x * d, y, z * d));
  for (const [x, z] of [[-0.5, 0.15], [0.5, 0.15]]) parts.push(...laddooParts(x * d, y + up, z * d));
  return made(parts);
}

/** The water cart: a counter on two wheels with a clay pot, and a place for the glasses. */
const CART = { x: 1.2, z: -2.02, top: 0.42 };
function cart() {
  const h = CART.top, parts = [
    box(0.8, 0.2, 0.42, 0, h - 0.12, 0, '#2ea3b7'), box(0.88, 0.045, 0.5, 0, h, 0, '#fff6e6'),
    box(0.8, 0.035, 0.02, 0, h - 0.13, 0.215, '#ffd35c'),
    rod([-0.32, h - 0.2, 0.12], [-0.32, 0, 0.12], 0.025, '#8a5230', 8), rod([-0.32, h - 0.2, -0.12], [-0.32, 0, -0.12], 0.025, '#8a5230', 8),
  ];
  for (const z of [-0.25, 0.25]) {
    parts.push(ring(0.14, 0.024, 0.2, 0.165, z, '#6b3f28'), drum(0.035, 0.035, 0.05, 0.2, 0.165, z, '#ffd35c', { rx: Math.PI / 2 }, 12));
    for (let i = 0; i < 3; i += 1) parts.push(box(0.27, 0.02, 0.018, 0.2, 0.165, z, '#a8623a', { rz: (i * Math.PI) / 3 }));
  }
  // The pot (matka) on its ring, with a lid and a band of white dots.
  const px = 0.25, py = h + 0.2;
  parts.push(ring(0.09, 0.02, px, h + 0.035, 0, '#c98f4a', { rx: Math.PI / 2 }), { ...ball(0.18, px, py, 0, '#d8693a', { sy: 0.94 }), shade: [0.84, 1.08] },
    drum(0.1, 0.12, 0.05, px, py + 0.175, 0, '#c75b30'), ring(0.105, 0.02, px, py + 0.2, 0, '#e07b48', { rx: Math.PI / 2 }), ball(0.105, px, py + 0.205, 0, '#b96f30', { sy: 0.35 }), ball(0.025, px, py + 0.255, 0, '#8a5230'));
  for (let i = 0; i < 14; i += 1) { const a = (i * TAU) / 14; parts.push(ball(0.013, px + Math.cos(a) * 0.177, py + 0.03, Math.sin(a) * 0.177, '#fff6e6')); }
  return made(parts);
}

/** A glass of water, its foot at the origin. */
const GLASS = 0.17;
function glass() {
  const g = new THREE.Group();
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, GLASS * 0.72, 18), new THREE.MeshStandardMaterial({ color: '#4db8f0', roughness: 0.35 }));
  water.position.y = GLASS * 0.42;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.05, GLASS, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#eef9ff', transparent: true, opacity: 0.5, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false }));
  wall.position.y = GLASS / 2; wall.renderOrder = 3;
  const lip = made([ring(0.062, 0.006, 0, GLASS, 0, '#ffffff', { rx: Math.PI / 2 }), drum(0.05, 0.05, 0.014, 0, 0.007, 0, '#dff2fb')], { casts: false });
  water.userData.castShadow = true; wall.userData.castShadow = false;
  g.add(water, wall, lip);
  return g;
}

/** A toy block, its middle at the origin. */
const BLOCK = 0.17;
function block(color, pale) {
  const parts = [box(BLOCK, BLOCK, BLOCK, 0, 0, 0, color)], s = BLOCK * 0.62, o = BLOCK / 2;
  for (const f of [-1, 1]) parts.push(box(s, s, 0.008, 0, 0, f * o, pale), box(0.008, s, s, f * o, 0, 0, pale), box(s, 0.008, s, 0, f * o, 0, pale));
  return made(parts);
}

/** The grandfather's stick: its handle at the origin, its foot 0.62 below. */
const STICK = 0.66;
function stick() {
  return made([rod([0, 0, 0], [0, -STICK, 0], 0.017, '#8a5230', 10), { geometry: new THREE.TorusGeometry(0.05, 0.018, 8, 14, Math.PI), matrix: place(0.05, 0, 0), color: '#8a5230' }, drum(0.022, 0.022, 0.03, 0, -STICK + 0.015, 0, '#3a2a20', {}, 10)]);
}

function theStand() {
  const { z, rx, rz } = STAND;
  return made([
    { geometry: new THREE.CylinderGeometry(1, 1, F - 0.03, 80), matrix: place(0, F / 2 - 0.015, z, { sx: rx, sz: rz }), color: '#b79be6', shade: [0.92, 1.02] },
    { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 80), matrix: place(0, F - 0.025, z, { sx: rx + 0.03, sz: rz + 0.03 }), color: '#ffeedb' },
  ]);
}

/* ---------------------------------------------------------- the light -- */

function canvasMap(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
const softRound = () => canvasMap(256, (c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.86, 'rgba(255,255,255,1)'); g.addColorStop(0.93, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
});
/** A small star of four points with a soft light round it. */
const starShape = () => canvasMap(128, (c, s) => {
  const m = s / 2, g = c.createRadialGradient(m, m, 0, m, m, m * 0.8);
  g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
  c.fillStyle = '#fff'; c.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * TAU) / 4 - Math.PI / 2, b = a + TAU / 8;
    c[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * m * 0.95, m + Math.sin(a) * m * 0.95);
    c.lineTo(m + Math.cos(b) * m * 0.27, m + Math.sin(b) * m * 0.27);
  }
  c.closePath(); c.fill();
});
const lit = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, fog: false, toneMapped: false });
const SPARK = ['#ffb300', '#ff6fa5', '#ffcf3f', '#8f6bff'];

/* ------------------------------------------------------- the words -- */

/** One height of letter and one place for every word: over the stand, in the middle. */
const WORD = { y: 2.56, z: -2.6, cap: 0.25, hindi: 0.15, hindiY: 2.37 };
/** The last step's five, in two rows over her head. */
const ROWS = { z: -2.6, cap: 0.185, hindi: 0.115, y: [2.97, 2.44], drop: 0.155, gap: 0.26, pale: '#cfc3e6' };

function solidWord(font, text, color, cap) {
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
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2, curveSegments: 7 });
  geometry.translate(-(pen - 0.05) / 2, 0, 0);
  geometry.scale(size, size, size);
  const mesh = new THREE.Mesh(geometry, [new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 0.7 })]);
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

const A = new THREE.Vector3(), B = new THREE.Vector3();
const PALE = new THREE.Color(ROWS.pale);

AFRAME.registerComponent('jadushabd', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan);
    const root = new THREE.Group();
    this.root = root;

    this.disc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lit(softRound(), '#fdfbff'));
    this.disc.position.set(0, 1.62, -4.3);
    this.disc.scale.setScalar(5.9);
    this.disc.renderOrder = -5;
    this.disc.userData.castShadow = false; this.disc.userData.receiveShadow = false;
    root.add(this.disc, theStand());

    this.people = {};
    for (const [key, spec] of Object.entries(FOLK)) { const who = person(spec); this.people[key] = who; root.add(who.group); }
    // The seller's white cap, and his apron.
    const s = this.people.seller, R = s.R, W = s.wide;
    s.skull.add(made([drum(R * 0.98, R * 1.02, R * 0.36, 0, R * 0.68, -R * 0.08, '#fffaf0', { rx: -0.1 }), ball(R * 0.98, 0, R * 0.84, -R * 0.1, '#fffaf0', { sy: 0.3, rx: -0.1 })]));
    s.body.add(made([
      { geometry: new THREE.CylinderGeometry(W * 1.02, W * 1.08, s.torso * 0.62, 20, 1, true, -0.95, 1.9), matrix: place(0, s.torso * 0.36, 0), color: '#fffaf0' },
      { geometry: new THREE.CylinderGeometry(W * 1.08, W * 1.2, 0.3, 20, 1, true, -0.95, 1.9), matrix: place(0, -0.1, 0), color: '#fffaf0' },
    ]));

    this.things = {
      counter: counter(), laddoo: made(laddooParts()), cart: cart(), stick: stick(),
      block0: block('#e8453a', '#ff9d8f'), block1: block('#3f8ae0', '#a9d0ff'), block2: block('#43b05c', '#b4ecbf'),
      glass0: glass(), glass1: glass(), glass2: glass(), glass3: glass(),
    };
    root.add(...Object.values(this.things));

    const star = starShape(), shapes = new THREE.PlaneGeometry(1, 1), paints = SPARK.map((c) => lit(star, c));
    this.sparks = Array.from({ length: 48 }, (_, i) => {
      const m = new THREE.Mesh(shapes, paints[i % paints.length]);
      m.userData.castShadow = false; m.userData.receiveShadow = false; m.renderOrder = 2;
      root.add(m);
      return m;
    });

    this.words = new Map();
    this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      for (const { word, hindi, color } of this.plan.steps) if (!this.words.has(word)) this.words.set(word, this.hang(font, word, hindi, color, WORD));
      // The last step's five words: the first three over the other two.
      const all = this.plan.row.map(({ word, hindi, color }) => this.hang(font, word, hindi, color, ROWS));
      [[0, 1, 2], [3, 4]].forEach((line, r) => {
        const wide = line.reduce((sum, i) => sum + all[i].userData.en.userData.wide, 0) + ROWS.gap * (line.length - 1);
        let x = -wide / 2;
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
    const g = new THREE.Group(), en = solidWord(font, word, color, how.cap), hi = hindiWord(hindi, how.hindi);
    en.position.set(0, WORD.y, WORD.z); hi.position.set(0, WORD.hindiY, WORD.z);
    g.add(en, hi); g.visible = false; g.userData = { en, hi, color: new THREE.Color(color) };
    this.root.add(g);
    return g;
  },

  remove() {
    this.gone = true;
    for (const who of Object.values(this.people)) unmake(who);
    const shared = flatMaterial();
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m !== shared) { m.map?.dispose?.(); m.dispose(); }
    });
    this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() {
    const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
    return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  },

  tick() {
    const number = Math.min(stepNumber(), this.plan.steps.length), step = this.plan.steps[number - 1], t = stepSeconds();
    const T = step.at[this.spoken()] ?? step.at.en;
    this.clock = number * 7.3 + t;
    this.long = step.length / 1000;
    this.used = 0;
    for (const who of Object.values(this.people)) { rest(who); who.group.visible = false; who.group.rotation.set(0, 0, 0); }
    for (const thing of Object.values(this.things)) thing.visible = false;

    this[step.act](t, T);

    for (let i = this.used; i < this.sparks.length; i += 1) this.sparks[i].visible = false;
    for (const w of this.words.values()) w.visible = false;
    const w = this.words.get(step.word), last = step.act === 'bye';
    this.row?.forEach((one, i) => {
      one.visible = last;
      if (!last) return;
      const { en, hi, color } = one.userData, from = T.names[i] - 0.1, k = after(t, from, 0.18), up = during(t, from, from + 0.75, 0.2);
      en.material[0].color.copy(PALE).lerp(color, k);
      en.material[1].color.copy(en.material[0].color).multiplyScalar(mix(0.85, 0.62, k));
      en.scale.setScalar(1 + 0.16 * up);
      hi.material.opacity = mix(0.28, 1, k);
    });
    if (w && !last) {
      const k = pop(t, T.word, 0.4), { en, hi } = w.userData;
      w.visible = k > 0.01;
      en.scale.setScalar(Math.max(0.001, k));
      en.position.y = WORD.y + (1 - clamp01(k)) * 0.1;
      hi.visible = pop(t, T.word + 0.2, 0.35) > 0.5;
    }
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

  /** Walk somebody through places [[second, x, z], ...]; between them they stand turned `idle`. `keep` is how much of the way they turn to where they are going. */
  walk(key, t, places, idle = 0, { run = 0, keep = 0.8, size = 1 } = {}) {
    let i = 0;
    while (i < places.length - 2 && t >= places[i + 1][0]) i += 1;
    const [t0, x0, z0] = places[i], [t1, x1, z1] = places[Math.min(i + 1, places.length - 1)];
    const k = t1 > t0 ? clamp01((t - t0) / (t1 - t0)) : 1;
    const e = k * 0.7 + smooth(k) * 0.3;
    let gone = 0;
    for (let j = 0; j < i; j += 1) gone += Math.hypot(places[j + 1][1] - places[j][1], places[j + 1][2] - places[j][2]);
    const long = Math.hypot(x1 - x0, z1 - z0);
    gone += long * e;
    const going = long > 0.01 && t > t0 && t < t1 ? Math.min(1, (t - t0) / 0.18, (t1 - t) / 0.18) : 0;
    const who = this.stand(key, mix(x0, x1, e), mix(z0, z1, e), veer(idle, Math.atan2(x1 - x0, z1 - z0), smooth(going) * keep), size);
    stride(who, gone / size, going, run);
    return who;
  },

  put(thing, x, y, z, size = 1, ry = 0, rx = 0, rz = 0) {
    thing.visible = size > 0.004;
    thing.position.set(x, y, z);
    thing.rotation.set(rx, ry, rz);
    thing.scale.setScalar(Math.max(0.001, size));
    return thing;
  },

  spark(x, y, z, size, turn = 0) {
    const m = this.sparks[this.used];
    if (!m || size < 0.004) return;
    this.used += 1;
    m.visible = true;
    m.position.set(x, y, z); m.scale.setScalar(size); m.rotation.z = turn;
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
    const c = this.walk('hero', t, [[-0.35, -1.6, Z], [1.45, 0, Z]], 0, { keep: 0.7 });
    wave(c, 1, t, during(t, T.hi - 0.1, T.magic + 0.05, 0.25));
    if (t < T.magic) look(c, 'open', 'laugh');
    const m = after(t, T.magic, 0.35);
    if (m > 0) {
      // Both hands open and low, and the sparkles turn round her.
      for (const i of [0, 1]) { const s = i ? 1 : -1; armTo(c, i, s * 0.42, c.torso * 0.62 + 0.03 * Math.sin(t * 3), 0.16, m); if (m > 0.4) fingers(c, i, 'open'); }
      look(c, 'happy', 'laugh');
      c.group.position.y += hop(t, T.magic + 0.1, 0.09, 0.42);
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * TAU + t * 1.25, y = [0.3, 0.56, 1.42][i % 3] + 0.04 * Math.sin(t * 2 + i);
        // None behind the word that hangs over her.
        if (i % 3 === 2 && Math.abs(Math.sin(a)) < 0.62) continue;
        this.spark(Math.sin(a) * 0.62, F + y, Z + 0.05 + Math.cos(a) * 0.42, m * (0.1 + 0.03 * Math.sin(t * 4 + i * 2)), 0.4 * Math.sin(t + i));
      }
    }
  },

  /** "When we meet a friend, we wave and say hello!" */
  hi(t, T) {
    const c = this.walk('hero', t, [[-0.1, 0, Z], [0.7, -0.5, Z]], 0.55, { keep: 0.45 });
    const f = this.walk('friend', t, [[Math.max(0, T.friend - 0.35), 1.85, Z], [Math.max(T.wave - 0.05, 1.3), 0.5, Z]], -0.55);
    f.group.visible = t > Math.max(0, T.friend - 0.35);
    faceTo(c, 0.6, F + 1.0, Z + 0.4, 0.4 * after(t, 0.3), after(t, 0.3)); faceTo(f, -0.6, F + 1.0, Z + 0.4, 0.4, 1);
    const w = after(t, T.wave, 0.25) * (1 - after(t, this.long - 1.6, 0.4));
    wave(c, 0, t, w); wave(f, 1, t + 0.2, w);
    if (t > T.hello - 0.1) {
      this.beam(c, f);
      c.group.position.y += hop(t, T.hello, 0.11) + hop(t, T.hello + 1.6, 0.08); f.group.position.y += hop(t, T.hello + 0.15, 0.11) + hop(t, T.hello + 1.75, 0.08);
    } else if (t > T.friend) look(c, 'open', 'laugh');
    this.magic(t, T.hello, -0.5, Z);
  },

  /** "When we meet an elder, we join our hands and say namaste." */
  namaste(t, T) {
    const g = this.walk('grandpa', t, [[Math.max(0, T.elder - 0.9), 1.8, Z - 0.1], [T.join + 0.45, 0.66, Z - 0.1]], -0.6);
    const c = this.stand('hero', -0.52, Z, 0.6);
    // His stick goes down with every second step.
    const walking = t < T.join + 0.45 ? 1 : 0, tap = walking * 0.04 * Math.max(0, Math.sin(t * 5));
    const gp = g.group.position;
    A.set(gp.x + 0.2, F + STICK + tap, gp.z + 0.32);
    reachFor(g, 1, A.x, A.y + 0.01, A.z);
    this.put(this.things.stick, A.x, A.y, A.z, 1, 0.2, 0, 0.04);
    faceTo(c, gp.x, F + 1.35, Z + 0.3, 0.45, 1); faceTo(g, -0.52, F + 1.0, Z + 0.4, 0.45, 1);
    if (t < T.join) look(c, 'open', 'laugh');
    const j = after(t, T.join, 0.35), b = during(t, T.namaste - 0.15, T.namaste + 2.0, 0.4);
    namaste(c, j, b);
    if (t > T.namaste - 0.1) look(c, 'happy', b > 0.6 ? 'smile' : 'laugh');
    // The blessing: his open hand, raised over her.
    const bless = after(t, T.namaste + 0.45, 0.5);
    if (bless > 0) {
      armTo(g, 0, -0.24, g.torso * 0.95 + 0.03 * Math.sin(t * 3), 0.42, bless);
      if (bless > 0.4) fingers(g, 0, 'open');
      g.head.rotation.x += 0.12 * bless;
    }
    if (t > T.namaste + 0.3) this.beam(g);
    this.magic(t, T.namaste, -0.52, Z);
  },

  /** The seller behind his counter, with the one laddoo that is given: 0 on the heap, 1 held out. */
  shop(taken) {
    this.put(this.things.counter, TABLE.x, F, TABLE.z);
    const s = this.stand('seller', TABLE.x + 0.08, TABLE.z - 0.46, -0.4);
    armTo(s, 1, 0.3, 0.1, 0.24, 1);
    A.set(TABLE.x + TOPMOST[0], F + TOPMOST[1], TABLE.z + TOPMOST[2]);
    B.set(TABLE.x - 0.46, F + 0.98, TABLE.z + 0.06);
    return s;
  },

  /** "When we ask for something, we say please. One sweet, please!" */
  please(t, T) {
    const c = this.walk('hero', t, [[-0.1, -1.6, Z + 0.05], [Math.max(1.45, T.ask + 0.65), -0.08, Z + 0.05]], 0.55);
    const s = this.shop();
    const pick = after(t, T.one + 0.75, 0.4), lift = after(t, T.one + 1.2, 0.6);
    // Looking at the sweets, then at him.
    const ask = after(t, T.please - 0.15, 0.35), one = during(t, T.one - 0.1, T.one + 1.7, 0.25), ready = after(t, T.one + 1.4, 0.4);
    faceTo(c, TABLE.x, F + mix(0.7, 1.35, ask), TABLE.z + 0.4, 0.3, 1);
    if (t > T.ask && t < T.please - 0.2) look(c, 'open', 'laugh');
    // One open hand held out, the head tilted.
    armTo(c, 1, 0.2, c.torso * 0.64, 0.46, ask * (1 - ready)); if (ask > 0.4) fingers(c, 1, 'open');
    c.head.rotation.z += 0.17 * ask * (1 - ready);
    if (ask > 0.5) look(c, 'open', 'laugh');
    // One finger up, beside her face.
    if (one > 0) { armTo(c, 0, -0.4, c.torso * 1.22, 0.14, one); if (one > 0.35) fingers(c, 0, 'one'); }
    this.hold(c, ready);
    this.magic(t, T.please, -0.08, Z);
    if (T.again) this.magic(t, T.again, -0.08, Z, { many: 10 });
    // He listens, lights up, nods, and takes one from the top.
    faceTo(s, 0, F + 1.0, Z + 0.3, 0.45, 1 - pick);
    if (t > T.please + 0.25) this.beam(s);
    s.head.rotation.x += 0.2 * Math.sin((t - T.one - 0.35) * 11) * during(t, T.one + 0.3, T.one + 1.0, 0.12) + 0.2 * pick * (1 - lift);
    this.carry(s, pick, lift);
  },

  /** Both open hands held out together, waiting. */
  hold(c, much) {
    if (much <= 0) return;
    armTo(c, 0, -0.035, c.torso * 0.62, 0.42, much); armTo(c, 1, 0.075, c.torso * 0.62, 0.45, much);
    if (much > 0.4) { fingers(c, 0, 'open'); fingers(c, 1, 'open'); }
  },

  /** The seller's hand goes to the top laddoo (`pick`) and brings it up (`lift`); the laddoo is wherever that puts it. */
  carry(s, pick, lift) {
    s.body.rotation.x += 0.12 * pick;
    const h = A.clone(); h.y += LADDOO * 1.2;
    const up = B.clone(); up.y += LADDOO * 0.6;
    h.lerp(up, lift);
    reachFor(s, 0, h.x, h.y, h.z, pick);
    const l = this.things.laddoo;
    if (lift > 0) { handAt(s, 0, l.position); this.put(l, l.position.x - 0.02, l.position.y - LADDOO * 0.75, l.position.z + 0.05, 1.12); } else this.put(l, A.x, A.y, A.z);
    return l;
  },

  /** "When someone gives us something, we say thank you." */
  thanks(t, T) {
    const s = this.shop(), c = this.stand('hero', -0.08, Z + 0.05, 0.55);
    const give = after(t, T.gives - 0.25, 0.6), mine = after(t, T.gives + 0.4, 0.15), hug = after(t, T.thanks - 0.2, 0.4);
    const l = this.carry(s, 1, 1);
    this.hold(c, 1);
    faceTo(c, TABLE.x, F + 1.35, TABLE.z + 0.4, 0.3 * (1 - hug * 0.6), 1);
    // His hand comes down to hers, and goes back empty.
    handAt(c, 0, A); handAt(c, 1, B); A.add(B).multiplyScalar(0.5); A.y += LADDOO * 1.25; A.z += 0.02;
    const P = A.clone();
    B.copy(l.position).lerp(P, give);
    s.body.rotation.x += 0.14 * give * (1 - mine);
    reachFor(s, 0, B.x + 0.05, B.y + LADDOO * 1.1, B.z - 0.02, 1);
    if (mine > 0) { const back = after(t, T.gives + 0.5, 0.4); armTo(s, 0, -0.3, 0.12, 0.26, back); }
    // To the chest, and a bow with a big smile.
    armTo(c, 0, -0.06, c.torso * 0.56, c.front + 0.1, hug); armTo(c, 1, 0.06, c.torso * 0.56, c.front + 0.1, hug);
    if (hug > 0.5) { fingers(c, 0, null); fingers(c, 1, null); }
    const b = during(t, T.thanks, T.thanks + 1.7, 0.4);
    bow(c, b);
    if (hug > 0) { handAt(c, 0, A); handAt(c, 1, P); A.add(P).multiplyScalar(0.5); A.y += LADDOO * 1.05; A.z += 0.06; B.lerp(A, hug); }
    this.put(l, B.x, B.y, B.z, 1.12);
    if (t < T.thanks - 0.2) look(c, 'open', 'laugh'); else this.beam(c);
    faceTo(s, 0, F + 1.0, Z + 0.3, 0.45, 1);
    if (t < 0.4 || t > T.gives + 0.3) this.beam(s); else look(s, 'open', 'laugh');
    wave(s, 1, t, during(t, T.thanks + 0.5, this.long - 0.6, 0.35));
    this.magic(t, T.thanks, -0.08, Z);
  },

  /** "Oops! When we bump into someone by mistake, we say sorry." */
  sorry(t, T) {
    const hit = T.oops + 0.08, S = T.sorry, down = S + 0.95, up = S + 2.05, give = S + 2.35;
    const c = this.walk('hero', t, [[hit - 1.15, -1.25, Z], [hit, -0.2, Z], [hit + 0.35, -0.36, Z]], 0.7, { keep: t < hit ? 0.75 : 0 });
    const f = this.walk('friend', t, [[hit - 1.0, 0.8, Z], [hit, 0.42, Z], [hit + 0.35, 0.56, Z]], -0.6, { keep: t < hit ? 0.8 : 0 });
    const jolt = during(t, hit, hit + 0.5, 0.14);
    c.body.rotation.x -= 0.16 * jolt; f.body.rotation.x -= 0.16 * jolt;
    // She was looking at her sweet; then it goes safe into her pocket.
    const sweet = this.things.laddoo, away = after(t, hit + 0.25, 0.4), eyes = after(t, hit, 0.12);
    armTo(c, 1, 0.1, c.torso * 0.75, 0.32, 1 - away);
    armTo(c, 1, 0.11, c.torso * 0.12, 0.26, during(t, hit + 0.25, hit + 0.95, 0.25));
    handAt(c, 1, A);
    if (away < 1) this.put(sweet, A.x + 0.01, A.y + LADDOO * 1.1, A.z + 0.03, 1 - after(t, hit + 0.55, 0.12));
    if (t < hit) { c.head.rotation.x += 0.22; look(c, 'open', 'laugh'); } else if (t < T.mistake + 0.9) look(c, 'open', 'oh');
    if (t >= hit && t < hit + 1.0) look(f, 'open', 'oh');

    // The blocks: in his arms, down on the floor, up into hers, and back to him.
    const low = during(t, down, up + 0.05, 0.3);
    kneel(c, low);
    const back = after(t, give, 0.4), LIE = [[-0.05, -1.8, 0.5], [0.17, -1.76, -0.35], [0.4, -1.79, 0.9]];
    const hold = 1 - after(t, hit, 0.12);
    const his = new THREE.Vector3(f.group.position.x - 0.2, F + 0.37, f.group.position.z + 0.24);
    const hers = new THREE.Vector3(c.group.position.x + 0.23, F + mix(0.37, 0.22, low), c.group.position.z + 0.27);
    const packed = hers.clone().lerp(his, back);
    const took = (i) => after(t, down + 0.3 + i * 0.24, 0.24);
    for (let i = 0; i < 3; i += 1) {
      const k = clamp01((t - hit - i * 0.05) / 0.55), [lx, lz, turn] = LIE[i], b = this.things[`block${i}`], y0 = his.y + i * BLOCK, rest0 = F + BLOCK / 2;
      const u = took(i);
      let x = his.x, y = y0, z = his.z, spin = 0, ry = -0.35;
      if (k > 0) {
        x = mix(his.x, lx, k); z = mix(his.z, lz, k);
        y = mix(y0, rest0, k * k) + 0.16 * Math.sin(Math.PI * k) + (k >= 1 ? hop(t, hit + i * 0.05 + 0.55, 0.05, 0.22) : 0);
        spin = -(1 - (1 - k) ** 2) * TAU / 4 * (1 + i % 2); ry = turn * k;
      }
      if (u > 0) { x = mix(x, packed.x, u); y = mix(y, packed.y + i * BLOCK, u) + 0.08 * Math.sin(Math.PI * u); z = mix(z, packed.z, u); ry = mix(ry, 0.3, u); }
      this.put(b, x, y, z, 1, ry, 0, spin);
    }
    const w = BLOCK * 0.62;
    if (hold > 0) for (const i of [0, 1]) reachFor(f, i, his.x + (i ? w : -w), his.y - 0.02, his.z + 0.02, hold);
    // By mistake: her hand to her mouth. Sorry: the hand to her chest, and her head bowed.
    toMouth(c, 0, during(t, Math.max(T.mistake - 0.15, hit + 0.45), S - 0.05, 0.25));
    const sorry = during(t, S - 0.1, down + 0.1, 0.25);
    onChest(c, 0, sorry); bow(c, sorry);
    if (t > S - 0.1 && t < down) look(c, 'shut', 'smile');
    if (t >= down && t < give + 0.3) look(c, 'open', 'smile');
    const carries = after(t, down + 0.15, 0.25) * (1 - after(t, give + 0.45, 0.35));
    for (const i of [0, 1]) reachFor(c, i, packed.x + (i ? w : -w), packed.y - 0.02, packed.z + 0.02, carries);
    const takes = after(t, give + 0.05, 0.3);
    for (const i of [0, 1]) reachFor(f, i, his.x + (i ? w : -w), his.y - 0.02, his.z + 0.02, takes);
    faceTo(c, f.group.position.x, F + mix(1.0, 0.3, low), Z + 0.4, 0.4 * eyes * (1 - sorry), eyes); faceTo(f, c.group.position.x, F + mix(1.0, 0.6, low), Z + 0.4, 0.4, 1);
    if (t > S + 0.35) look(f, 'open', 'smile');
    if (t > give + 0.3) { this.beam(c, f); c.group.position.y += hop(t, give + 0.7, 0.09); f.head.rotation.x += 0.14 * during(t, give + 0.5, give + 1.2, 0.2); }
    this.magic(t, S, c.group.position.x, Z);
  },

  /** "When we want to pass, we say excuse me." */
  excuse(t, T) {
    const E = T.excuse, part = E + 0.95, go = E + 1.65, there = go + 1.15;
    const stop = Math.max(1.5, T.pass + 0.55), back = -2.62;
    const c = this.walk('hero', t, [[-0.1, -1.55, back], [stop, 0, back], [go, 0, back], [there, 0, -1.72]], 0, { keep: 0.75 });
    const talk = 1 - after(t, E + 0.35, 0.3), done = after(t, part, 0.3);
    const a = this.walk('aunty', t, [[part, -0.46, -2.12], [part + 0.65, -0.92, -2.2]], mix(1.05, 0.5, done), { keep: 0.35 });
    const u = this.walk('uncle', t, [[part, 0.46, -2.12], [part + 0.65, 0.92, -2.2]], mix(-1.05, -0.5, done), { keep: 0.35 });
    // The two of them are busy talking, their hands filling the way.
    if (talk > 0) {
      const mine = Math.floor(t / 0.85) % 2 === 0, s = Math.sin(t * 5.5);
      if (mine) { chat(a, t); look(u, 'open', 'smile'); } else { chat(u, t); look(a, 'open', 'smile'); }
      armTo(a, 1, 0.06, 0.2 + 0.05 * s, 0.38, talk); armTo(u, 0, -0.06, 0.2 - 0.05 * s, 0.38, talk);
      a.head.rotation.x += mine ? 0 : 0.08 * Math.max(0, s); u.head.rotation.x += mine ? 0.08 * Math.max(0, s) : 0;
    }
    // They hear her: they turn to her, smile, and step apart.
    const p = c.group.position, sees = after(t, E + 0.35, 0.3);
    a.group.rotation.y += 0.12 * sees * (1 - done); u.group.rotation.y -= 0.12 * sees * (1 - done);
    if (sees > 0.3) { faceTo(a, p.x, F + 0.8, p.z + 0.5, 0.45 * sees, sees); faceTo(u, p.x, F + 0.8, p.z + 0.5, 0.45 * sees, sees); this.beam(a, u); }
    const show = during(t, part + 0.2, there + 0.2, 0.35);
    armTo(a, 0, -0.42, a.torso * 0.55, 0.2, show); armTo(u, 1, 0.42, u.torso * 0.55, 0.2, show);
    if (show > 0.4) { fingers(a, 0, 'open'); fingers(u, 1, 'open'); }
    // One hand up a little, and a polite look up at them.
    const ask = during(t, E - 0.15, go + 0.1, 0.3);
    if (ask > 0) { armTo(c, 1, 0.2, c.torso * 1.18, 0.26, ask); if (ask > 0.4) fingers(c, 1, 'open'); c.head.rotation.x -= 0.14 * ask; c.head.rotation.z += 0.08 * ask; }
    if (t < stop) look(c, 'open', 'smile');
    if (t > E - 0.1) look(c, 'open', 'laugh');
    if (t > there) { this.beam(c); const w = during(t, there, this.long - 0.5, 0.3); wave(c, 1, t, w); wave(a, 0, t, w); wave(u, 1, t + 0.3, w); }
    this.magic(t, E, 0, back, { low: 0.7, high: 1.7 });
  },

  /** "We stand in a line and wait for our turn." */
  turn(t, T) {
    const K = 0.8, GAP = 0.47, HEAD = 0.46, LINE = -2.0, pace = 1.6, first = T.wait + 0.55;
    const gives = (i) => first + i * pace, moves = (i) => gives(i) + 0.75;
    const slot = (n) => HEAD - GAP * n;
    this.put(this.things.cart, CART.x, F, CART.z);
    const s = this.stand('seller', CART.x - 0.1, CART.z - 0.42, -0.5, K);
    this.beam(s);
    // Where each stands: up one place each time somebody has been served.
    const ways = [0, 1, 2, 3].map((i) => {
      const way = i === 3 ? [[-0.2, -1.95, LINE], [Math.max(1.35, T.line + 0.75), slot(3), LINE]] : [[-1, slot(i), LINE]];
      for (let m = 0; m < i; m += 1) way.push([moves(m) + 0.1 * (i - m - 1), slot(i - m), LINE], [moves(m) + 0.5 + 0.1 * (i - m - 1), slot(i - m - 1), LINE]);
      return way;
    });
    const away = [-1.56, -1.03, -0.5];
    const keys = ['kid1', 'kid2', 'kid3', 'hero'];
    const line = keys.map((key, i) => {
      const leave = gives(i) + 0.5, way = ways[i], gone = i < 3 && t > leave;
      if (gone) way.push([leave, slot(0), LINE], [leave + 0.3, slot(0) - 0.1, -2.46], [leave + 1.9, away[i], -2.42], [leave + 2.1, away[i], -2.36]);
      const who = this.walk(key, t, way, i < 3 ? mix(1.02, 0.25, after(t, leave + 1.7, 0.4)) : mix(1.02, 0.45, after(t, gives(3) + 0.5, 0.4)), { keep: 0.85, size: K });
      return who;
    });
    // The glasses: on the cart, in his hand, in theirs.
    line.forEach((who, i) => {
      const g = gives(i), have = after(t, g, 0.18), take = during(t, g - 0.6, g + 0.35, 0.25), glassy = this.things[`glass${i}`];
      if (take > 0) { reachFor(s, 0, mix(CART.x - 0.3, HEAD + 0.24, after(t, g - 0.35, 0.3)), F + 0.62, CART.z + 0.1, take); s.body.rotation.x += 0.1 * take; }
      const wants = after(t, g - 0.3, 0.25), sip = i < 3 ? during(t, g + 2.8, g + 3.9, 0.35) : during(t, g + 1.5, g + 2.6, 0.35);
      if (wants > 0) for (const h of [0, 1]) armTo(who, h, (h ? 1 : -1) * 0.055, who.torso * mix(0.62, 0.98, sip), mix(0.36, 0.3, sip), wants);
      A.set(CART.x - 0.33 + 0.12 * (i % 2), F + CART.top + 0.025, CART.z - 0.1 + 0.16 * (i >> 1));
      if (take > 0.5 && have < 1) { handAt(s, 0, B); B.y -= GLASS * 0.35; B.z += 0.03; A.lerp(B, after(t, g - 0.38, 0.12)); }
      if (have > 0) { handAt(who, 0, B); const P = B.clone(); handAt(who, 1, B); P.add(B).multiplyScalar(0.5); P.y -= GLASS * 0.35; A.lerp(P, have); }
      this.put(glassy, A.x, A.y, A.z, 0.95, 0, -0.35 * sip * (i < 3 ? 1 : 0.7));
      if (have > 0.5) this.beam(who); else faceTo(who, CART.x, F + 0.8, LINE + 0.4, 0.2, 1);
    });
    const now = Math.max(0, Math.min(3, Math.ceil((t - first - 0.5) / pace)));
    const p = line[now].group.position;
    faceTo(s, p.x, F + 0.8, p.z + 0.3, 0.5, 1);
    const c = line[3], G = gives(3);
    if (t < G) look(c, (t % 2.8) < 2.5 ? 'open' : 'shut', 'smile');
    c.group.position.y += hop(t, G + 0.6, 0.09) + hop(t, G + 1.05, 0.06);
    this.magic(t, G + 0.2, HEAD, LINE, { wide: 0.34, low: 0.45, high: 1.3 });
  },

  /** "Hello, namaste, please, thank you, sorry. Magic words make everyone happy!" */
  bye(t, T) {
    const c = this.stand('hero', 0, Z + 0.05, 0), N = T.names, H = T.happy;
    const act = (i) => during(t, N[i] - 0.12, i < 4 ? N[i + 1] + 0.02 : Math.max(N[4] + 1.0, H - 0.6), 0.17);
    look(c, 'open', 'laugh');
    wave(c, 1, t, act(0));
    namaste(c, act(1), act(1) * 0.7);
    const p = act(2); if (p > 0) { armTo(c, 1, 0.34, c.torso * 0.66, 0.36, p); if (p > 0.4) fingers(c, 1, 'open'); c.head.rotation.z += 0.16 * p; }
    const k = act(3); if (k > 0) { onChest(c, 0, k, 0.56); onChest(c, 1, k, 0.66); bow(c, k * 0.45); }
    const s = act(4); if (s > 0) { onChest(c, 1, s); bow(c, s * 0.85); if (s > 0.5) look(c, 'shut', 'smile'); }
    if (p > 0.5 || k > 0.5) look(c, 'happy', 'laugh');
    for (let i = 0; i < 5; i += 1) this.magic(t, N[i], 0, Z, { many: 7, over: 0.95 });

    // Everyone comes in, and all are happy together.
    const from = H - 0.55, to = H + 0.75, all = after(t, to - 0.25, 0.3), up = after(t, H, 0.3);
    const crowd = [
      this.walk('grandpa', t, [[from, -2.2, -2.5], [to, -1.08, -2.36]], 0.3), this.walk('friend', t, [[from, 1.9, -2.1], [to - 0.1, 0.72, -2.08]], -0.2),
      this.walk('seller', t, [[from + 0.1, 2.6, -2.5], [to + 0.1, 1.42, -2.4]], -0.35),
    ];
    crowd.forEach((who) => { who.group.visible = t > from; this.beam(who); });
    const g = crowd[0], gp = g.group.position;
    if (t > from) { A.set(gp.x + 0.3, F + STICK, gp.z + 0.24); reachFor(g, 1, A.x, A.y, A.z); this.put(this.things.stick, A.x, A.y, A.z, 1, 0.2, 0, -0.03); }
    if (up > 0) this.beam(c);
    wave(c, 0, t, up); wave(g, 0, t + 0.2, all); wave(crowd[1], 0, t + 0.4, all); wave(crowd[2], 1, t + 0.1, all);
    c.group.position.y += (hop(t, H + 0.1, 0.1) + hop(t, H + 1.0, 0.08) + hop(t, H + 1.9, 0.08));
    crowd[1].group.position.y += hop(t, H + 1.15, 0.1) + hop(t, H + 2.0, 0.08);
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
