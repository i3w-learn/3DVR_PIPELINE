/**
 * "Wild animals" as a small parade on one plain page (page
 * app/stages/wildpage.json, lesson tools/build/wildanimals.js).
 *
 *   wildplay   a round of light, one low round stand, ten soft toy animals
 *              and a small child
 *
 * The animals come one at a time, from the child's left, on their own legs.
 * At its name the animal is there and its name is written beside its head;
 * then it DOES the one thing the voice says about it, at the word:
 *
 *   hello     the child walks in and waves; four heads peep over the stand
 *   lion      a small gold crown comes down on the king's head; he lifts his
 *             chin and roars, and his mane shakes
 *   tiger     turns side-on; his stripes light one after another
 *   elephant  the child comes to his knee; he lifts his trunk to her
 *   giraffe   stretches up to the top leaves of a tree and eats them
 *   bear      stands up and lifts a log over his head
 *   zebra     her black stripes light one by one, then her white ones
 *   deer      runs across the stand and back in quick leaps
 *   monkey    leaps to a branch, hangs by one hand and his tail, and swings
 *   fox       fluffs up his tail, swishes it, and curls it round his feet
 *   rhino     lowers his head, and the horn on his nose gleams
 *
 * and walks off to the right as the next one comes in from the left.
 *
 * What is said when is in wildplay-plan.js; the animals are
 * wildplay-animals.js, made of the clay of wildplay-clay.js and moved by
 * wildplay-pose.js. Everything is a sum of the step's own clock
 * (lesson-seconds.js): every headset shows the same moment, Pause holds it.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { mergeParts, place } from './terrain.js';
import { animal, NAMES } from './wildplay-animals.js';
import { openMouth, orb, piece, roll } from './wildplay-clay.js';
import { makeChild, poseChild } from './wildplay-folk.js';
import { aim, aimChain, clamp01, during, look, mix, ramp, rest, smooth, walk } from './wildplay-pose.js';
import { CAST, LONG, TIMES, TITLE } from './wildplay-plan.js';

const DEG = Math.PI / 180, TAU = Math.PI * 2;

/* ------------------------------------------------------------- the plan -- */

/** The stand: its middle, how far it reaches to the side and front to back, and how high it is. */
const STAND = { z: -3.1, wide: 3.1, deep: 1.75, high: 0.34 };
/** Where an animal stands to be named. */
const SPOT = -0.62;
/** Where the name is written, and how tall its capitals are. */
const NAME = { x: 1.42, y: 2.03, z: -2.95, h: 0.235 };
const TITLE_AT = { x: 0, y: 2.18, z: -2.95, h: 0.29 };
/** Where an animal is as its own step begins, and where it is quite out of the picture. */
const EDGE = -2.35, AWAY = 6.4;
/** Seconds before the end of a step: when the animal goes, and when the next one is seen coming. */
const GO = 2.3, NEXT = 1.7;

/** How high each stands, in metres; how it turns to be looked at (0 faces the child, 90 looks right); how long its stride. */
const HOW = {
  lion: { tall: 2.25, turn: 36, stride: 1.25 },
  tiger: { tall: 2.25, turn: 42, stride: 1.25 },
  elephant: { tall: 2.2, turn: 36, stride: 1.4 },
  giraffe: { tall: 2.75, turn: 42, stride: 1.6 },
  bear: { tall: 2.1, turn: 36, stride: 1.2 },
  zebra: { tall: 2.4, turn: 50, stride: 1.4 },
  deer: { tall: 2.25, turn: 48, stride: 1.4 },
  monkey: { tall: 1.8, turn: 20, stride: 0.95 },
  fox: { tall: 1.95, turn: 46, stride: 1.05 },
  rhino: { tall: 2.0, turn: 46, stride: 1.25 },
};

/** How high the ground is: the stand, its round shoulder, the page. */
function ground(x, z) {
  const e = Math.hypot(x / STAND.wide, (z - STAND.z) / STAND.deep);
  return STAND.high * (1 - smooth((e - 0.6) / 0.4));
}

/* ---------------------------------------------------------- small things -- */

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
/** The language the class hears: a headset is only told it by the clip that plays (see space-labels.js). */
function spokenLanguage() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang;
}
const quiet = (mesh, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = false; return mesh; };
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
/** Go through [second, value] pairs, eased between each two. */
function through(t, list) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i += 1) if (t < list[i][0]) return mix(list[i - 1][1], list[i][1], smooth((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0])));
  return list[list.length - 1][1];
}

/** The stand: one smooth round, flat on top, green like short grass. */
function standShape() {
  const rings = [], AROUND = 72, colour = [], position = [], index = [];
  for (let i = 0; i <= 10; i += 1) rings.push((i / 10) * 0.6);
  for (let i = 1; i <= 16; i += 1) rings.push(0.6 + (i / 16) * 0.4);
  const top = new THREE.Color('#79bf4a'), light = new THREE.Color('#8fd05c'), low = new THREE.Color('#4f9a34'), c = new THREE.Color();
  for (const e of rings) for (let j = 0; j <= AROUND; j += 1) {
    const a = (j / AROUND) * TAU;
    const x = Math.cos(a) * e * STAND.wide, z = Math.sin(a) * e * STAND.deep;
    const y = ground(x, STAND.z + z);
    position.push(x, y + 0.002, STAND.z + z);
    c.copy(light).lerp(top, smooth(e / 0.6)).lerp(low, 1 - y / STAND.high);
    colour.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < rings.length - 1; i += 1) for (let j = 0; j < AROUND; j += 1) { const a = i * (AROUND + 1) + j, b = a + AROUND + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The king's crown: small, round, gold, with five points and three red stones. */
function crown() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.15, side: THREE.DoubleSide, emissive: '#8a5a00', emissiveIntensity: 0.35 });
  const N = 5, across = 60, r = 0.115, position = [], index = [], colour = [];
  const c = new THREE.Color('#ffc928');
  for (let j = 0; j <= across; j += 1) {
    const a = (j / across) * TAU, tooth = Math.abs((((j / across) * N) % 1) * 2 - 1);
    for (const [y, out] of [[0, 1], [0.052 + 0.075 * tooth, 1.16]]) { position.push(Math.sin(a) * r * out, y, Math.cos(a) * r * out); colour.push(c.r, c.g, c.b); }
    if (j < across) { const q = j * 2; index.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  const band = new THREE.BufferGeometry();
  band.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  band.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  band.setIndex(index); band.computeVertexNormals();
  g.add(quiet(new THREE.Mesh(band, gold), true));
  const beads = [];
  for (let i = 0; i < N; i += 1) {
    const a = (i / N) * TAU;
    beads.push(orb(Math.sin(a) * r * 1.17, 0.136, Math.cos(a) * r * 1.17, 0.019, 0.019, 0.019, '#ffe07a', {}, [0.95, 1.05], 10));
    const b = a + TAU / N / 2;
    beads.push(orb(Math.sin(b) * r * 1.07, 0.03, Math.cos(b) * r * 1.07, 0.015, 0.017, 0.012, i % 2 ? '#2f7de0' : '#e23a3a', { ry: b }, [0.95, 1.1], 10));
  }
  beads.push({ geometry: new THREE.TorusGeometry(r * 1.01, 0.013, 8, 36), matrix: place(0, 0.004, 0, { rx: Math.PI / 2 }), color: '#ffd755', shade: [0.95, 1.05] });
  g.add(piece(beads, gold));
  return g;
}

/** A tree: a round trunk, a branch or none, and a crown of soft leaf balls. Its foot is at 0. */
function tree({ trunk, branch = null, leaves }) {
  const bark = '#9a6a3f', greens = ['#4fa83f', '#5db84a', '#6cc657', '#449a3a'];
  const parts = [...roll(trunk, 0.17, 0.1, bark, [0.9, 1.05], 14)];
  if (branch) parts.push(...roll(branch, 0.085, 0.05, bark, [0.9, 1.05], 12));
  const crownParts = leaves.map(([x, y, z, r], i) => ({ geometry: new THREE.IcosahedronGeometry(1, 3), matrix: place(x, y, z, { sx: r, sy: r * 0.82, sz: r }), color: greens[i % 4], shade: [0.8, 1.12] }));
  const g = new THREE.Group();
  g.add(piece(parts), piece(crownParts));
  g.visible = false;
  return g;
}
/** A leafy twig: what the giraffe pulls off. */
function twig() {
  const parts = [...roll([[0, 0, 0], [0.05, -0.02, 0], [0.12, 0, 0]], 0.009, 0.006, '#8a5f36')];
  for (const [x, y, a] of [[0.05, 0.04, 0.9], [0.06, -0.05, -0.9], [0.11, 0.04, 0.6], [0.12, -0.04, -0.6], [0.17, 0.005, 0]]) parts.push(orb(x, y, 0, 0.055, 0.026, 0.012, '#4fa83f', { rz: a }, [0.9, 1.1], 10));
  const g = new THREE.Group(); g.add(piece(parts)); g.visible = false; return g;
}
function log() {
  const long = 1.7, r = 0.135, g = new THREE.Group();
  const cut = (s) => [0.98, 0.72, 0.45, 0.2].map((k, i) => ({ geometry: new THREE.CircleGeometry(r * k, 24), matrix: place(s * (long / 2 + 0.002 + i * 0.0015), 0, 0, { ry: s * Math.PI / 2 }), color: ['#e9c48c', '#d3a765', '#e9c48c', '#d3a765'][i] }));
  g.add(piece([
    { geometry: new THREE.CylinderGeometry(r, r * 1.04, long, 22, 1), matrix: place(0, 0, 0, { rz: Math.PI / 2 }), color: '#8b5a30' },
    ...[-0.5, -0.1, 0.35].map((x, i) => ({ geometry: new THREE.TorusGeometry(r * 1.015, 0.008, 6, 24), matrix: place(x, 0, 0, { ry: Math.PI / 2, rx: i }), color: '#6f4522' })),
    ...cut(1), ...cut(-1),
    ...roll([[0.42, r * 0.7, 0.03], [0.5, r * 1.75, 0.05]], 0.034, 0.028, '#8b5a30'),
    orb(0.55, r * 1.95, 0.05, 0.075, 0.034, 0.02, '#5db84a', { rz: 0.5 }),
  ]));
  g.visible = false;
  return g;
}

/** A four-pointed glint of light, drawn once. */
function glint() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.translate(64, 64);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
  g.addColorStop(0, 'rgba(255,226,120,.9)'); g.addColorStop(1, 'rgba(255,226,120,0)');
  ctx.fillStyle = g; ctx.fillRect(-64, -64, 128, 128);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU, r = i % 2 ? 9 : 60; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill();
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  m.renderOrder = 5; m.visible = false;
  return m;
}

/* --------------------------------------------------------------- words -- */

function shapesFor(glyph, unitsPerEm) {
  const path = new THREE.ShapePath(), s = 1 / unitsPerEm;
  for (const c of glyph.commands) {
    if (c[0] === 'M') path.moveTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'L') path.lineTo(c[1] * s, -c[2] * s);
    else if (c[0] === 'Q') path.quadraticCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s);
    else if (c[0] === 'C') path.bezierCurveTo(c[1] * s, -c[2] * s, c[3] * s, -c[4] * s, c[5] * s, -c[6] * s);
    else if (c[0] === 'Z') path.currentPath?.closePath();
  }
  return path.toShapes(false);
}
const INK = '#d8371f';
let inks = null;
/** A word in solid letters, `h` tall, about its own middle and standing on 0. */
function solidText(text, h, font, gap = 0.1) {
  inks ??= [new THREE.MeshStandardMaterial({ color: INK, roughness: 0.5, toneMapped: false }), new THREE.MeshStandardMaterial({ color: '#8f1f12', roughness: 0.6, toneMapped: false })];
  const em = h / 0.714, group = new THREE.Group(), made = [];
  let pen = 0;
  for (const char of text) {
    if (char === ' ') { pen += 0.3; continue; }
    const g = new THREE.ExtrudeGeometry(shapesFor(font.glyphs[char], font.unitsPerEm), { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2, curveSegments: 8 });
    g.computeBoundingBox();
    const low = g.boundingBox.min.x, wide = g.boundingBox.max.x - low;
    g.translate(pen - low, 0, -0.045);
    pen += wide + gap;
    made.push(g);
  }
  for (const g of made) { g.translate(-(pen - gap) / 2, 0, 0); g.scale(em, em, em); group.add(quiet(new THREE.Mesh(g, inks))); }
  group.visible = false;
  return group;
}
let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('WildHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((face) => { document.fonts.add(face); })
    .catch((error) => console.error('[wildplay] could not load the Hindi letters', error));
  return hindiFace;
}
/** A Hindi word, drawn by the browser, which joins the letters; a little bolder than the font is. */
function hindiWord(text, size) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.font = '170px WildHindi, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.fillStyle = ctx.strokeStyle = '#3a241c';
  ctx.lineWidth = 8;
  ctx.fillText(text, 512, 240); ctx.strokeText(text, 512, 240);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(size * 2.667, size), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false, fog: false })));
  mesh.visible = false;
  return mesh;
}

/* -------------------------------------------------------------- the play -- */

const G = new THREE.Vector3(), H = new THREE.Vector3();

AFRAME.registerComponent('wildplay', {
  init() {
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    this.moon = quiet(new THREE.Mesh(new THREE.CircleGeometry(4.1, 80), new THREE.MeshBasicMaterial({ color: '#f0f9df', fog: false, toneMapped: false })));
    this.moon.position.set(0, 1.75, -7);
    root.add(this.moon);

    const stand = new THREE.Mesh(standShape(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    stand.userData.castShadow = false;
    stand.userData.receiveShadow = true;
    root.add(stand);

    this.kid = makeChild();
    this.crown = crown();
    this.log = log();
    this.twig = twig();
    this.glints = [glint(), glint()];
    // The giraffe's tree is to the child's left, its top leaves as high as he can reach; the monkey's has one long branch.
    this.tallTree = tree({
      trunk: [[0, 0, 0], [0.03, 0.8, 0], [-0.03, 1.6, 0], [0, 2.3, 0]],
      leaves: [[-0.15, 2.35, 0, 0.42], [0.22, 2.3, 0.1, 0.36], [-0.05, 2.62, 0.05, 0.4], [0.28, 2.62, 0, 0.3], [-0.38, 2.55, 0.05, 0.3], [0.05, 2.85, 0, 0.28]],
    });
    this.branchTree = tree({
      trunk: [[0, 0, 0], [0.04, 0.9, 0], [-0.02, 1.8, 0], [0.02, 2.4, 0]],
      branch: [[0, 2.12, 0], [0.5, 2.2, 0.08], [1.1, 2.22, 0.12], [1.95, 2.26, 0.12]],
      leaves: [[-0.2, 2.45, 0, 0.42], [0.2, 2.5, 0.05, 0.36], [0, 2.7, 0, 0.32], [-0.42, 2.25, 0.05, 0.28], [2.0, 2.3, 0.1, 0.17], [2.16, 2.24, 0.12, 0.13], [0.6, 2.4, 0.06, 0.12]],
    });
    const dust = new THREE.MeshStandardMaterial({ color: '#fffbe8', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
    const puff = new THREE.IcosahedronGeometry(1, 2);
    this.puffs = Array.from({ length: 21 }, () => { const m = quiet(new THREE.Mesh(puff, dust)); m.visible = false; root.add(m); return m; });
    root.add(this.kid.root, this.crown, this.log, this.twig, this.tallTree, this.branchTree, ...this.glints);

    this.pens = Object.fromEntries(NAMES.map((name) => { const pen = new THREE.Group(); pen.visible = false; root.add(pen); return [name, pen]; }));
    this.write();
    this.makeAhead();
  },

  /** Make the ten one after another, with a breath between, before the class needs them. */
  makeAhead() {
    const next = () => {
      if (!this.el.parentNode) return;
      const name = ['lion', 'elephant', 'giraffe', 'zebra', ...NAMES].find((one) => !this.pens[one].children.length);
      if (!name) { this.el.emit('object3dset', { type: 'mesh' }); return; }
      this.pet(name);
      setTimeout(next, 30);
    };
    next();
  },

  /** One of the ten, in its own pen (which is what is moved about). */
  pet(name) {
    const pen = this.pens[name], pet = animal(name);
    if (!pen.children.length) {
      pen.add(pet.root);
      pen.traverse((o) => { if (o.isMesh) { o.castShadow = o.userData.castShadow !== false; o.receiveShadow = o.userData.receiveShadow === true; } });
    }
    return pet;
  },

  async write() {
    const [font] = await Promise.all([loadOutlines(), loadHindi()]);
    if (!this.el.parentNode) return;
    const make = ({ word, hindi }, at) => {
      const en = solidText(word, at.h, font), hi = hindiWord(hindi, at.h * 2.75);
      en.position.set(at.x, at.y, at.z);
      hi.position.set(at.x, at.y - at.h * 0.92, at.z);
      this.root.add(en, hi);
      return { en, hi, at };
    };
    this.title = make(TITLE, TITLE_AT);
    this.names = CAST.map((one) => make(one, NAME));
    this.el.emit('object3dset', { type: 'mesh' });
  },

  /** A word comes at its moment and goes before the walk off. */
  say(word, t, from, to = 99) {
    const k = pop(t, from) * (1 - ramp(t, to, to + 0.25)), on = k > 0.01;
    word.en.visible = word.hi.visible = on;
    if (!on) return;
    word.en.scale.setScalar(k);
    word.hi.scale.setScalar(Math.max(0.01, pop(t, from + 0.12) * (1 - ramp(t, to, to + 0.25))));
  },

  /** Put an animal down: its feet on the ground there, its body along the slope. */
  put(name, x, z, turn, { up = 0, tall = HOW[name].tall } = {}) {
    const pen = this.pens[name], pet = this.pet(name), size = tall / pet.tall;
    const a = turn * DEG, half = 0.26 * size;
    const fore = ground(x + Math.sin(a) * half, z + Math.cos(a) * half), aft = ground(x - Math.sin(a) * half, z - Math.cos(a) * half);
    pen.visible = true;
    pen.scale.setScalar(size);
    pen.position.set(x, (fore + aft) / 2 + up, z);
    pen.rotation.set(0, a, 0);
    pen.rotation.order = 'YXZ';
    pen.rotation.x = -0.75 * Math.atan2(fore - aft, half * 2);
    return pet;
  },

  tick() {
    if (!showing(this.el)) return;
    this.moon.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    if (!this.names) return;
    const step = Math.max(1, Math.min(CAST.length + 1, stepNumber()));
    const at = (TIMES[spokenLanguage()] ?? TIMES.en)[step - 1];
    const T = lessonSeconds();
    for (const pen of Object.values(this.pens)) pen.visible = false;
    for (const p of this.puffs) p.visible = false;
    for (const g of this.glints) g.visible = false;
    for (const one of [this.kid.root, this.crown, this.log, this.twig, this.tallTree, this.branchTree]) one.visible = false;
    for (const w of [this.title, ...this.names]) w.en.visible = w.hi.visible = false;

    const name = step > 1 ? CAST[step - 2].id : 'hello';
    const long = LONG[name];
    // A step that is held past its end stays as it ended.
    const t = Math.min(stepSeconds(), long);
    if (step === 1) this.hello(t, T, at, long);
    else this.show(name, t, T, at, step <= CAST.length ? long - GO : 99);
    // The next one is seen coming.
    if (step <= CAST.length && t > long - NEXT) {
      const id = CAST[step - 1].id, how = HOW[id];
      const k = 1 - (t - (long - NEXT)) / NEXT, x = EDGE - 2.25 * NEXT * k;
      const pet = this.put(id, x, STAND.z, 90);
      rest(pet, T, step);
      walk(pet, x / how.stride, 1);
    }
  },

  /* ------------------------------------------------------- the greeting -- */

  hello(t, T, at, long) {
    const kid = this.kid, tall = 1.32, z = -2.75;
    // She walks in from the left, waves, and at the end walks off to the right.
    const off = long - 2.2;
    const x = t < off ? mix(-2.9, 0, 1 - (1 - clamp01(t / 1.3)) ** 2) : 5.6 * clamp01((t - off) / 2.0) ** 1.25;
    const going = Math.max(1 - ramp(t, 0.9, 1.35), ramp(t, off, off + 0.25));
    kid.root.visible = true;
    kid.root.scale.setScalar(tall);
    kid.root.position.set(x, ground(x, z), z);
    kid.root.rotation.y = going * 90 * DEG;
    const seen = ramp(t, at.n + 0.3, at.n + 0.7) * (1 - going);
    poseChild(kid, T, { walk: x / 0.75, stride: going, wave: during(t, 0.75, at.n + 0.1), joy: seen * (0.72 + 0.12 * Math.sin(T * 7)) });
    kid.body.position.y += 0.05 * seen * Math.abs(Math.sin(T * 6));

    // Four heads peep up from behind the stand, one after another.
    [['giraffe', -2.6, 2.15, 14, -0.62], ['lion', -1.5, 2.15, 10, -0.78], ['elephant', 1.6, 2.3, -8, -0.93], ['zebra', 2.8, 2.2, -16, -0.7]].forEach(([id, side, high, turn, deep], i) => {
      const k = pop(t, at.n - 0.05 + i * 0.2, 0.5) * (1 - ramp(t, off - 0.1 + i * 0.06, off + 0.35 + i * 0.06));
      if (k <= 0.01) return;
      const pet = this.put(id, side, -5.05, turn, { tall: high });
      this.pens[id].position.y = mix(-high * 1.05, deep, k);
      this.pens[id].rotation.x = 0;
      rest(pet, T, i);
      look(pet, 0.12 * Math.sin(T * 1.4 + i), 0.05);
      if (id === 'elephant') aimChain(pet, 'trunk', [[0.5, -0.7, 1], [0.7, -0.1, 0.9], [0.7, 0.8, 0.5], [0.3, 1, 0.1], [-0.4, 0.8, 0.2]], 0.95);
      openMouth(pet, id === 'lion' || id === 'giraffe' ? 0.5 : 0);
    });
    this.say(this.title, t, at.n, off);
  },

  /* ------------------------------------------------- one animal's step -- */

  show(name, t, T, at, go) {
    const how = HOW[name], act = this[name](t, T, at, go) ?? {};
    // In from the left to the spot, and at the end on to the right.
    const IN = 1.45;
    let x = mix(EDGE, act.spot ?? SPOT, 1 - (1 - clamp01(t / IN)) ** 1.7);
    const leaving = clamp01((t - go) / GO);
    const start = act.x ?? x;
    x = leaving > 0 ? mix(start, AWAY, leaving ** 1.45) : start;
    const z = act.z ?? STAND.z;
    const still = ramp(t, IN - 0.45, IN + 0.15), off = ramp(t, go - 0.1, go + 0.35);
    const turn = mix(mix(90, act.turn ?? how.turn, still), 90, off);
    const pet = this.put(name, x, z, turn, { up: act.up ?? 0 });
    rest(pet, T, CAST.findIndex((one) => one.id === name));
    const going = Math.max(1 - ramp(t, IN - 0.5, IN), off) * (act.legs ?? 1);
    walk(pet, x / how.stride, going);
    // Its head turns the rest of the way to the child.
    const gaze = (act.gaze ?? 1) * still * (1 - off);
    look(pet, -clamp01((turn - 6) / 60) * 0.95 * gaze + (act.side ?? 0), act.lift ?? 0);
    openMouth(pet, act.mouth ?? 0);
    act.pose?.(pet, T);
    this.pens[name].updateMatrixWorld(true);
    act.after?.(pet, T);
    this.say(this.names[CAST.findIndex((one) => one.id === name)], t, at.n, go - 0.15);
  },

  /** A crown comes down on the king's head; he lifts his chin and roars. */
  lion(t, T, at, go) {
    const down = ramp(t, at.f - 0.75, at.f + 0.1), roar = during(t, at.f + 0.75, at.f + 2.5, 0.22);
    const proud = ramp(t, at.f + 0.15, at.f + 0.6) * (1 - ramp(t, go - 0.4, go));
    return {
      lift: 0.15 * proud + 0.06 * roar, mouth: roar * (0.88 + 0.12 * Math.sin(T * 21)),
      pose: (pet) => {
        pet.mane.rotation.z = 0.1 * roar * Math.sin(T * 24);
        pet.mane.scale.setScalar(1 + roar * (0.07 + 0.03 * Math.sin(T * 31)));
        pet.bones.chest.scale.setScalar(1 + 0.035 * proud);
        // His tail is carried high.
        aimChain(pet, 'tail', [[0, 0.5, -1], [0, 1, -0.8], [0, 1, -0.2], [0.25 * Math.sin(T * 2.4), 1, 0.2]], 0.85);
      },
      after: (pet) => {
        if (down <= 0) return;
        const c = this.crown, fast = this.pens.lion.scale.x;
        c.visible = true;
        G.set(...pet.crownAt).sub(H.set(...pet.rest.head));
        pet.bones.head.localToWorld(G);
        this.root.worldToLocal(G);
        const bounce = 0.05 * Math.sin(Math.PI * clamp01((t - at.f - 0.1) / 0.22));
        c.position.set(G.x, G.y + (1 - down) * 0.3 + bounce, G.z);
        c.scale.setScalar(fast * 1.12 * smooth(clamp01((t - at.f + 0.75) / 0.25)));
        pet.bones.head.getWorldQuaternion(c.quaternion);
        c.rotateY((1 - down) * 3);
        const g = this.glints[0], shine = during(t, at.f + 0.1, at.f + 0.75, 0.25);
        g.visible = shine > 0.02;
        g.position.set(G.x + 0.12, G.y + 0.22, G.z + 0.22);
        g.scale.setScalar(0.34 * shine);
      },
    };
  },

  /** He turns side-on and his stripes light, one after another, from his head to his tail. */
  tiger(t, T, at, go) {
    const turned = ramp(t, at.f - 0.75, at.f - 0.05) * (1 - ramp(t, go - 0.6, go));
    return {
      spot: -0.85, turn: mix(HOW.tiger.turn, 80, turned), gaze: mix(1, 0.75, turned), mouth: 0.5 * during(t, at.f + 2.1, go - 0.3),
      pose: (pet) => {
        pet.live.uShow.value = mix(0.2, 1.12, clamp01((t - at.f + 0.05) / 2.1));
        if (t < at.f - 0.05) pet.live.uShow.value = -9;
        pet.live.uFlash.value = 0;
        aimChain(pet, 'tail', [[0, 0.2, -1], [0, 0.7, -1], [0, 1, -0.6], [0.3 * Math.sin(T * 2.6), 1, 0.1]], 0.9);
      },
    };
  },

  /** The child comes and stands by his leg, no higher than his knee; he lifts his trunk to her. */
  elephant(t, T, at, go) {
    const lift = ramp(t, at.g - 0.1, at.g + 0.7) * (1 - ramp(t, go - 0.45, go + 0.2));
    this.small(t, T, { from: at.f - 1.0, at: 0.36, z: -2.35, go, look: ramp(t, at.g, at.g + 0.5), wave: during(t, at.g + 0.5, go - 0.3) });
    return {
      spot: -0.95, lift: 0.06 * lift, side: 0.05 * lift,
      pose: (pet) => {
        const wave = Math.sin(T * 3.4) * 0.22 * lift;
        aimChain(pet, 'trunk', [[-0.1, -0.55, 1], [-0.1 + wave * 0.4, 0.05, 1], [-0.1 + wave, 0.8, 0.8], [wave * 1.4, 1, 0.15], [wave * 1.8, 0.8, 0.5]], lift);
        if (lift < 1) for (let i = 1; i <= 5; i += 1) pet.bones[`trunk${i}`].rotation.z += (1 - lift) * 0.07 * Math.sin(T * 1.9 - i * 0.5);
        for (const ear of pet.ears) ear.rotation.y = ear.userData.home.y + ear.userData.side * 0.3 * (0.5 + 0.5 * Math.sin(T * 2.6)) * (0.5 + 0.5 * lift);
      },
    };
  },

  /** The child as a measure: she comes from the right, looks up, and goes off again. */
  small(t, T, { from, at, z, go, look: seen, wave = 0, tall = 0.6 }) {
    if (t < from || t > go + 1.6) return;
    const kid = this.kid, k = clamp01((t - from) / 1.2), out = clamp01((t - go) / 1.6);
    const x = out > 0 ? at + 4.6 * out ** 1.2 : mix(3.4, at, 1 - (1 - k) ** 1.6);
    const going = Math.max(1 - ramp(t, from + 0.85, from + 1.2), ramp(t, go, go + 0.2));
    kid.root.visible = true;
    kid.root.scale.setScalar(tall);
    kid.root.position.set(x, ground(x, z), z);
    kid.root.rotation.y = (out > 0 ? 90 : mix(-28, -90, going)) * DEG;
    poseChild(kid, T, { walk: x / 0.42, stride: going, up: 0.5 * seen * (1 - out), turn: -0.55 * seen * (1 - out), wave });
  },

  /** A tree stands by her; she stretches up and eats its top leaves. */
  giraffe(t, T, at, go) {
    const grown = pop(t, at.f - 1.0, 0.5) * (1 - ramp(t, go - 0.3, go + 0.15));
    const tree_ = this.tallTree;
    tree_.visible = grown > 0.01;
    tree_.position.set(-1.98, ground(-1.98, -3.3), -3.3);
    tree_.scale.setScalar(Math.max(0.01, grown));
    this.small(t, T, { from: at.f - 0.9, at: 0.75, z: -2.5, go, look: ramp(t, at.f + 0.1, at.f + 0.6) });
    const turned = ramp(t, at.f - 0.85, at.f - 0.05) * (1 - ramp(t, go - 0.7, go));
    const up = ramp(t, at.f, at.g + 0.25) * (1 - ramp(t, go - 0.75, go - 0.1));
    const chew = during(t, at.g + 0.55, go - 0.7, 0.15);
    return {
      spot: -0.35, turn: mix(HOW.giraffe.turn, -52, turned), gaze: 0.55 * (1 - turned), side: 0.22 * up, lift: 0.55 * up - 0.3 * ramp(t, 1.0, 1.5) * (1 - turned) * (1 - ramp(t, go, go + 0.3)),
      mouth: chew * (0.35 + 0.35 * Math.sin(T * 11)),
      pose: (pet) => {
        // Her neck reaches: every bone of it a little longer, and straighter up.
        for (let i = 1; i <= 4; i += 1) { pet.bones[`neck${i}`].rotation.x -= 0.02 * up; if (i > 1) pet.bones[`neck${i}`].position.y *= 1 + 0.13 * up; }
        pet.bones.head.position.y *= 1 + 0.13 * up;
      },
      after: (pet) => {
        if (chew <= 0.05) return;
        const w = this.twig;
        G.set(0, 1.5, 0.73).sub(H.set(...pet.rest.head));
        pet.bones.head.localToWorld(G); this.root.worldToLocal(G);
        w.visible = true;
        w.position.copy(G);
        w.rotation.set(0, Math.PI, 0.25 * Math.sin(T * 11) - 0.3);
        w.scale.setScalar(1.9 * (1 - 0.75 * ramp(t, at.g + 1.1, go - 0.75)));
      },
    };
  },

  /** He stands up on his back legs, big; then lifts the log over his head, strong. */
  bear(t, T, at, go) {
    const stood = ramp(t, at.f - 0.5, at.f + 0.25) * (1 - ramp(t, go - 0.55, go));
    const hold = ramp(t, at.g - 0.5, at.g + 0.2) * (1 - ramp(t, go - 1.15, go - 0.5));
    const there = pop(t, 1.35, 0.35) * (1 - ramp(t, go - 0.1, go + 0.2));
    const pump = hold * 0.045 * Math.sin((t - at.g) * 5.2);
    return {
      spot: -0.8, turn: mix(HOW.bear.turn, 14, stood), gaze: 1 - 0.4 * stood, legs: 1 - stood, mouth: 0.75 * during(t, at.g + 0.2, go - 1.0),
      pose: (pet) => {
        const b = pet.bones;
        b.body.rotation.x -= 1.36 * stood;
        b.tail1.scale.setScalar(1 - 0.9 * stood);
        b.body.position.y += 0.02 * stood;
        for (const s of ['L', 'R']) {
          b[`legH${s}`].rotation.x += 1.36 * stood;
          const way = s === 'L' ? 1 : -1;
          // Arms: hanging a little forward as he stands, then straight up.
          const to = [way * mix(0.3, 0.5, hold), mix(-0.8, 1, hold), mix(0.75, 0.1, hold)];
          b[`shinF${s}`].position.y *= 1 + 0.4 * hold;
          aim(pet, `legF${s}`, [0, -1, 0], to, stood);
          aim(pet, `shinF${s}`, [0, -1, 0], [way * mix(0.12, 0.05, hold), mix(-0.6, 1, hold), mix(1, 0.08, hold)], stood);
          b[`shinF${s}`].scale.y = 1 + 0.35 * hold;
        }
        b.neck.rotation.x += 0.62 * stood;
        b.neck.position.z -= 0.07 * stood;
        b.head.rotation.x += 0.72 * stood;
      },
      after: (pet) => {
        const L = this.log;
        L.visible = there > 0.01;
        const size = this.pens.bear.scale.x;
        // On the ground before him, or on his two hands.
        G.set(0, 0, 0); H.set(0, 0, 0);
        for (const s of ['L', 'R']) { H.set(0, -pet.rest[`shinF${s}`][1] + 0.0, 0.03); pet.bones[`shinF${s}`].localToWorld(H); this.root.worldToLocal(H); G.addScaledVector(H, 0.5); }
        const lie = { x: -0.45, y: STAND.high + 0.14, z: -2.2 };
        const k = ramp(t, at.g - 0.5, at.g - 0.2) * (1 - ramp(t, go - 0.75, go - 0.5));
        L.position.set(mix(lie.x, G.x, k), mix(lie.y, G.y + 0.15 + pump, k), mix(lie.z, G.z, k));
        L.rotation.set(0, mix(8, 6, k) * DEG, 0.03 * hold * Math.sin(T * 3));
        L.scale.setScalar(Math.max(0.01, there) * (size / 1.95));
      },
    };
  },

  /** Side-on: her black stripes light one by one, then the white ones. */
  zebra(t, T, at, go) {
    const turned = ramp(t, at.f - 0.8, at.f - 0.1) * (1 - ramp(t, go - 0.6, go));
    const gap = Math.max(0.9, at.g - at.f + 0.35);
    return {
      spot: -0.85, turn: mix(HOW.zebra.turn, 80, turned), gaze: mix(0.75, 0.45, turned),
      pose: (pet) => {
        const wave = (from, long) => (t < from ? -9 : mix(-0.1, 1.15, clamp01((t - from) / long)));
        pet.live.uShow.value = wave(at.f - 0.1, gap);
        pet.live.uShowTwo.value = wave(at.g + 0.1, 1.5);
        pet.bones.tail1.rotation.y = 0.4 * Math.sin(T * 3);
      },
    };
  },

  /** She runs: to the left edge, to the right, and back, in quick leaps with puffs of dust. */
  deer(t, T, at, go) {
    const s = at.f - 0.1, LEAP = 0.36;
    // [second, place]: each run is whole leaps long.
    const way = [[s, SPOT], [s + LEAP * 2, -2.25], [s + LEAP * 2 + 0.22, -2.25], [s + LEAP * 5 + 0.22, 0.55], [s + LEAP * 5 + 0.44, 0.55], [s + LEAP * 8 + 0.44, -2.25], [s + LEAP * 8 + 0.66, -2.25], [s + LEAP * 10 + 0.66, SPOT]];
    if (t <= s || t >= way[7][0]) {
      const ready = during(t, s - 0.35, s, 0.15);
      return t <= s ? { turn: mix(HOW.deer.turn, -90, ramp(t, s - 0.4, s)), up: -0.03 * ready, gaze: 0.7 * (1 - ready) } : { gaze: 0.7 * ramp(t, way[7][0], way[7][0] + 0.4), turn: mix(90, HOW.deer.turn, ramp(t, way[7][0], way[7][0] + 0.4)), mouth: 0.6 * during(t, way[7][0] + 0.1, go - 0.2) };
    }
    let x = SPOT, turn = -90, leap = 0;
    for (let i = 0; i < 7; i += 1) {
      const [t0, a] = way[i], [t1, b] = way[i + 1];
      if (t < t0 || t > t1) continue;
      const k = (t - t0) / (t1 - t0);
      x = mix(a, b, k);
      if (a === b) { turn = mix(a < SPOT ? -90 : 90, a < SPOT ? 90 : -90, smooth(k)) ; if (a > SPOT) turn = mix(90, 270, smooth(k)); } else { turn = b < a ? -90 : 90; leap = ((t - t0) / LEAP) % 1; }
    }
    // Dust where each leap began.
    let n = 0;
    for (let i = 0; i < 7; i += 2) {
      const [t0, a] = way[i], [t1, b] = way[i + 1];
      for (let j = 0; j * LEAP < t1 - t0 - 0.01; j += 1) {
        const age = t - (t0 + j * LEAP), px = mix(a, b, (j * LEAP) / (t1 - t0));
        if (age <= 0 || age > 0.6) continue;
        for (let q = 0; q < 3 && n < this.puffs.length; q += 1, n += 1) {
          const p = this.puffs[n], k = age / 0.6;
          p.visible = true;
          p.position.set(px + (q - 1) * (0.1 + 0.2 * k) - Math.sign(b - a) * 0.25 * k, STAND.high + 0.04 + 0.17 * k * (q === 1 ? 1.4 : 0.8), STAND.z + 0.25);
          p.scale.setScalar(0.085 * Math.sin(Math.PI * Math.min(1, 0.25 + k * 0.75)) * (q === 1 ? 1.2 : 1));
        }
      }
    }
    const fly = Math.sin(Math.PI * leap);
    return {
      x, turn, up: 0.2 * fly, gaze: 0, legs: 0, mouth: 0.4,
      pose: (pet) => {
        const b = pet.bones, reach = Math.sin(TAU * leap - 0.4);
        // All four legs stretch out as she flies and gather as she lands.
        const open = fly;
        for (const s_ of ['L', 'R']) {
          const late = s_ === 'L' ? 0.12 : -0.12;
          b[`legF${s_}`].rotation.x = -0.95 * open + 0.45 * (1 - open) + late;
          b[`shinF${s_}`].rotation.x = 0.35 * open + 0.7 * (1 - open) * clamp01(1 - leap * 4);
          b[`legH${s_}`].rotation.x = 0.95 * open - 0.45 * (1 - open) + late;
          b[`shinH${s_}`].rotation.x = 0.15 + 0.3 * (1 - open);
        }
        b.body.rotation.x = -0.16 * reach;
        b.neck.rotation.x = 0.3; b.head.rotation.x = -0.18;
        b.tail1.rotation.x = 0.9;
        // In and out of the run without a jerk.
        const w = clamp01(Math.min((t - s) / 0.12, (way[7][0] - t) / 0.12));
        for (const key of ['legFL', 'legFR', 'legHL', 'legHR', 'shinFL', 'shinFR', 'shinHL', 'shinHR', 'body', 'neck', 'head', 'tail1']) b[key].rotation.x *= w;
      },
    };
  },

  /** He leaps to the branch, hangs by one hand and his tail, and swings. */
  monkey(t, T, at, go) {
    const tree_ = this.branchTree, foot = -2.05, back = -3.4;
    const grown = pop(t, 0, 0.45) * (1 - ramp(t, go + 0.2, go + 0.6));
    tree_.visible = grown > 0.01;
    tree_.position.set(foot, ground(foot, back), back);
    tree_.scale.setScalar(Math.max(0.01, grown));
    const size = HOW.monkey.tall / 1.03;
    // His hand is `reach` above his feet when it is up; the branch is where it has to be.
    const reach = 1.0 * size, spot = -0.55, hand = 0.17 * size;
    const branch = STAND.high + 2.23, gripX = spot + 0.02;
    const jump = at.f - 0.05, on = 0.45, let_ = go - 0.65;
    const k = clamp01((t - jump) / on), down = clamp01((t - let_) / 0.5);
    const hung = smooth(k) * (1 - smooth(down));
    const crouch = during(t, jump - 0.3, jump + 0.08, 0.14) + during(t, let_ + 0.42, let_ + 0.75, 0.14);
    const high = (branch - reach - STAND.high) * hung + 0.12 * Math.sin(Math.PI * k) * (1 - hung);
    const swing = hung * Math.sin((t - jump - on) * 3.3) * 0.34 * ramp(t, jump + on * 0.6, jump + on + 0.5);
    // He swings from the place his hand holds: turned about it, not about his feet.
    const hx = -hand, hy = reach;
    const dx = hx - (hx * Math.cos(swing) - hy * Math.sin(swing)), dy = hy - (hx * Math.sin(swing) + hy * Math.cos(swing));
    return {
      spot, turn: mix(HOW.monkey.turn, 4, hung), up: high - 0.06 * crouch + dy * hung,
      x: t > 1.45 && t < go ? spot + dx * hung + (gripX + hand - spot) * 0 : undefined,
      z: mix(STAND.z, -3.21, ramp(t, 1.0, 1.4) * (1 - ramp(t, go, go + 0.5))),
      gaze: 1 - hung * 0.6, mouth: 0.85 * during(t, jump + on, let_), legs: 1 - hung,
      pose: (pet) => {
        const b = pet.bones;
        this.pens.monkey.rotation.z = swing;
        // The hand on the child's left holds on; the other is flung out in joy.
        const sway = Math.sin((t - jump) * 3.3 - 0.8) * hung;
        aim(pet, 'legFR', [-0.07, -0.17, 0.01], [-0.06, 1, 0.0], Math.max(hung, 0.6 * during(t, jump - 0.05, jump + 0.4, 0.1)));
        aim(pet, 'shinFR', [-0.025, -0.16, 0.03], [-0.04, 1, 0.02], hung);
        aim(pet, 'legFL', [0.07, -0.17, 0.01], [1, 0.15 + 0.25 * sway, 0.2], hung);
        aim(pet, 'shinFL', [0.025, -0.16, 0.03], [0.8, 0.75 + 0.3 * sway, 0.2], hung);
        for (const [s, w] of [['L', 1], ['R', -1]]) {
          b[`legH${s}`].rotation.z += hung * w * (0.25 + 0.1 * sway); b[`legH${s}`].rotation.x -= 0.55 * hung + 0.7 * crouch; b[`shinH${s}`].rotation.x += 0.95 * hung + 1.1 * crouch;
        }
        // His tail goes up behind him and hooks over the branch.
        aimChain(pet, 'tail', [[1, -0.1, -0.5], [1, 0.45, 0], [0.55, 1, 0.1], [0.05, 1, 0.15], [-0.05, 1, 0.3], [0, 0.6, 1], [0, -1, 0.5]], hung);
      },
    };
  },

  /** Side-on: his tail fluffs up, swishes, and curls round his feet. */
  fox(t, T, at, go) {
    const turned = ramp(t, at.f - 0.7, at.f) * (1 - ramp(t, go - 0.5, go));
    const fluff = pop(t, at.g - 0.1, 0.5) * (1 - ramp(t, go - 0.35, go));
    const swish = during(t, at.f + 0.05, at.g + 1.75, 0.3), curl = ramp(t, at.g + 1.75, at.g + 2.45) * (1 - ramp(t, go - 0.45, go));
    return {
      spot: -0.4, turn: mix(HOW.fox.turn, 78, turned), gaze: mix(1, 0.85, turned),
      pose: (pet) => {
        const b = pet.bones, beat = Math.sin((t - at.f) * 6.2);
        const up = 0.55 * Math.max(turned, 0.25);
        // Swishing, and then round by his near side to his feet.
        const high = [
          [0.3 * beat * swish, up * 0.9, -1], [0.55 * beat * swish, up * 1.5, -1], [0.8 * beat * swish, up * 1.9, -0.9], [0.95 * beat * swish, up * 2.0, -0.7],
        ], low = [[-0.9, -0.95, -0.6], [-0.7, -0.6, 0.75], [-0.3, -0.12, 1], [0.1, 0.0, 1]];
        const by = -1.1 * Math.sin(Math.PI * curl);
        aimChain(pet, 'tail', high.map((a, n) => [mix(a[0], low[n][0], curl) + by, mix(a[1], low[n][1], curl), mix(a[2], low[n][2], curl)]), Math.max(turned, 0.3));
        const fat = 1 + 0.5 * fluff;
        b.tail2.scale.set(fat, fat, 1 + 0.22 * fluff + 0.25 * curl);
      },
    };
  },

  /** Side-on, head a little down: his horn stands clear against the page, and gleams. */
  rhino(t, T, at) {
    const turned = ramp(t, at.f - 0.75, at.f + 0.1), low = ramp(t, at.f - 0.1, at.g);
    const gleam = during(t, at.g - 0.1, at.g + 2.6, 0.25);
    return {
      spot: -1.15, turn: mix(HOW.rhino.turn, 74, turned), gaze: mix(0.5, 0.35, turned), lift: -0.16 * low,
      mouth: 0.4 * during(t, at.g + 1.9, 99),
      pose: (pet) => { pet.horn.emissiveIntensity = gleam * (0.2 + 0.16 * Math.sin((t - at.g) * 5)); },
      after: (pet) => {
        const g = this.glints[1];
        if (gleam < 0.02) return;
        pet.hornTip.getWorldPosition(G); this.root.worldToLocal(G);
        // The glint runs up the horn, again and again.
        const u = (((t - at.g + 0.1) / 0.85) % 1 + 1) % 1;
        g.visible = true;
        g.position.set(G.x - 0.06 + 0.02 * u, G.y - 0.4 + 0.5 * u, G.z + 0.16);
        g.scale.setScalar(gleam * (0.12 + 0.2 * Math.sin(Math.PI * u)));
      },
    };
  },
});
