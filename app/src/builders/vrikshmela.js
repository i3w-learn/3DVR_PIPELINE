/**
 * "Trees around us" as a little play on one page of soft sky
 * (tools/build/trees.js).
 *
 *   vrikshmela   a low round of grass close to the child with a pale round of
 *                light behind it, one girl in a red frock (vriksh-girl.js) and
 *                one big tree a step, which she stands under and looks up at
 *                (vriksh-trees.js). Two sparrows and a calf: vriksh-animals.js
 *
 * Every frame asks only "it is second 2.1 of step 3" (lesson-seconds.js), so
 * it is the same on every headset and holds still when the teacher pauses.
 * What must fall on a word falls on it in each of the four recordings: CUES
 * has the second each word is said. The steps are three times as long as
 * their voices, so each act goes on, slowly, after its line is said.
 *
 * Everything is in the land's own metres: the child is at 0 0 0, eyes 1.25 m
 * up, looking along -z.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { mergeParts, place } from './terrain.js';
import { makeBird, makeCalf, makeNest, makeTwig } from './vriksh-animals.js';
import {
  armTo, clap, cutRound, fill, gaze, inWind, look, makeGirl, placeOf, puffCheeks, reachFor, rest, spread, stride, unmakeGirl, wave,
} from './vriksh-girl.js';
import {
  BRANCH, coconut, clamp, clamp01, lerp, limb, makeBanana, makeBanyan, makeCoconut, makeMango, makeNeem, makePeeling, makePeepal, makeSapling, mangoShape,
  rnd, smooth, solid, wind, wood,
} from './vriksh-trees.js';

const TAU = Math.PI * 2;
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 between two moments, 0 outside, `soft` seconds to rise and to fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.16 * Math.sin(Math.PI * u)); };
const bump = (t, at, long) => { const u = (t - at) / long; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };

const EYE = 1.25, FOCAL = 437;
/** The place that is at (`sx`, `sy`) of the teacher's flat picture (1280 by 720) when it is `d` metres off. */
const spot = (sx, sy, d) => new THREE.Vector3(((sx - 640) / FOCAL) * d, EYE + ((360 - sy) / FOCAL) * d, -d);

const UP = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), H0 = new THREE.Vector3(), H1 = new THREE.Vector3();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), TINT = new THREE.Color();

/** The top of the stand, and its middle. */
const TOP = 0.45, STAND = { x: 0, z: -2.62, rx: 2.85, rz: 0.92 };
/** Where the tree of the step stands. */
const TREE = [0.66, -2.75];
const BANYAN = [0.86, -2.78];
const SIZE = 0.78;

/* ---------------------------------------------------------------- cues -- */

/** The second of its step at which each word is said, in each recording (read off the clips' loudness). */
const CUES = {
  hello: { walk: { en: 1.55, hi: 1.5, mr: 1.85, or: 2.2 }, trees: { en: 3.2, hi: 3.5, mr: 4.6, or: 5.1 } },
  mango: { name: { en: 1.05, hi: 0.6, mr: 0.5, or: 0.85 }, sweet: { en: 3.1, hi: 3.4, mr: 3.2, or: 2.95 } },
  neem: { name: { en: 0.95, hi: 0.6, mr: 0.45, or: 0.75 }, twig: { en: 2.3, hi: 2.6, mr: 2.9, or: 2.65 }, clean: { en: 3.05, hi: 3.7, mr: 4.0, or: 3.85 } },
  banyan: { name: { en: 0.9, hi: 0.75, mr: 0.6, or: 0.7 }, big: { en: 2.3, hi: 2.6, mr: 2.2, or: 2.35 }, shade: { en: 3.75, hi: 4.15, mr: 4.85, or: 4.15 } },
  coconut: { name: { en: 0.95, hi: 0.6, mr: 0.6, or: 0.8 }, tall: { en: 2.35, hi: 2.45, mr: 2.75, or: 2.5 }, gives: { en: 3.7, hi: 4.45, mr: 5.05, or: 4.6 } },
  banana: { name: { en: 0.85, hi: 0.6, mr: 0.5, or: 0.75 }, gives: { en: 3.0, hi: 3.2, mr: 2.85, or: 2.95 } },
  peepal: { name: { en: 1.05, hi: 0.6, mr: 0.4, or: 0.8 }, birds: { en: 2.35, hi: 2.75, mr: 2.65, or: 2.85 }, nest: { en: 3.0, hi: 3.45, mr: 3.55, or: 3.85 } },
  plant: { plant: { en: 0.9, hi: 0.95, mr: 0.9, or: 1.2 }, water: { en: 2.35, hi: 2.7, mr: 3.1, or: 3.6 } },
  bye: { fruit: { en: 1.3, hi: 1.0, mr: 1.25, or: 1.35 }, shade: { en: 1.85, hi: 1.45, mr: 2.0, or: 2.1 }, air: { en: 2.6, hi: 2.6, mr: 3.05, or: 2.8 }, save: { en: 3.8, hi: 3.85, mr: 4.8, or: 4.45 } },
};
const ACTS = Object.keys(CUES);

/** The language the class is hearing: the folder of the clip that is playing, or else the one the page was opened in. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* ------------------------------------------------------------- drawing -- */

const ball = (r, x, y, z, color, turn = {}, shade = [0.88, 1.05], across = 14, up = 10) => ({ geometry: new THREE.SphereGeometry(r, across, up), matrix: place(x, y, z, turn), color, shade });
const post = (top, foot, long, x, y, z, color, turn = {}, sides = 20) => ({ geometry: new THREE.CylinderGeometry(top, foot, long, sides), matrix: place(x, y, z, turn), color, shade: [0.9, 1.05] });

/** A round of light (or of shade), soft at its rim. */
function light(size, color, core = 0.86, basic = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 127);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(core, 'rgba(255,255,255,0.92)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, fog: false, toneMapped: false, ...basic }));
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

const RIM = 72;
const rimAt = (i, k = 1) => [STAND.x + Math.cos((i / RIM) * TAU) * STAND.rx * k, STAND.z + Math.sin((i / RIM) * TAU) * STAND.rz * k];
function makeStand() {
  const round = (r, high, y, color, shade) => ({ geometry: new THREE.CylinderGeometry(r, r, high, RIM), matrix: place(STAND.x, y, STAND.z, { sx: STAND.rx, sz: STAND.rz }), color, shade });
  const turf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const top = solid([round(1, 0.1, TOP - 0.05, '#ffffff', [0.93, 1])], turf, { shadow: false, takes: true });
  const base = solid([round(0.985, 0.36, TOP - 0.28, '#fbf3df', [0.8, 1])], wood(), { shadow: false, takes: true });
  // New grass: it spreads over the bare ground from the foot of the little tree to the edge of the stand.
  const g = new THREE.BufferGeometry(), at = new Float32Array((RIM + 1) * 3), up = new Float32Array((RIM + 1) * 3), index = [];
  for (let i = 0; i <= RIM; i += 1) up[i * 3 + 1] = 1;
  for (let i = 0; i < RIM; i += 1) index.push(0, 1 + ((i + 1) % RIM), 1 + i);
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setIndex(index);
  const green = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#86cc66', roughness: 0.95, metalness: 0 }));
  green.frustumCulled = false; green.userData.castShadow = false; green.userData.receiveShadow = true;
  const from = (x, z, k) => {
    const p = g.getAttribute('position');
    p.setXYZ(0, x, TOP + 0.004, z);
    for (let i = 0; i < RIM; i += 1) { const [rx, rz] = rimAt(i, 0.999), a = (i / RIM) * TAU, soft = clamp01(k * (1 + (0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7)) * (1 - k))); p.setXYZ(i + 1, lerp(x, rx, soft), TOP + 0.004, lerp(z, rz, soft)); }
    p.needsUpdate = true;
  };
  return { top, base, turf, green, from };
}

/** Small tufts of grass and a few daisies near the edge of the stand. */
const TUFTS = 26;
function makeTufts() {
  const blade = (x, turn, tall) => ({ geometry: new THREE.ConeGeometry(0.013, tall, 5), matrix: place(x, tall / 2, 0, { rz: turn }), color: '#5fb046', shade: [0.85, 1.2] });
  const mesh = new THREE.InstancedMesh(mergeParts([blade(0, 0, 0.12), blade(0.024, -0.35, 0.095), blade(-0.024, 0.35, 0.09)]), wood(), TUFTS);
  mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  const where = Array.from({ length: TUFTS }, (_, i) => {
    const a = (i / TUFTS) * TAU + rnd(i, 1) * 0.2, k = 0.8 + 0.13 * rnd(i, 2);
    return [STAND.x + Math.cos(a) * STAND.rx * k, STAND.z + Math.sin(a) * STAND.rz * k, 0.75 + 0.5 * rnd(i, 3)];
  });
  return { mesh, where };
}

/** The smiling sun: a round face with soft rays. */
function makeSun() {
  const group = new THREE.Group(), stuff = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const flat = (geometry, x, y, z, color, turn = {}) => ({ geometry, matrix: place(x, y, z, turn), color });
  const rays = new THREE.Mesh(mergeParts(Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU, far = i % 2 ? 0.68 : 0.72;
    return flat(new THREE.ConeGeometry(0.1, i % 2 ? 0.2 : 0.3, 12), Math.cos(a) * far, Math.sin(a) * far, -0.03, '#ffb52e', { rz: a - Math.PI / 2, sz: 0.2 });
  })), stuff);
  const face = new THREE.Mesh(mergeParts([
    flat(new THREE.CircleGeometry(0.52, 44), 0, 0, 0, '#ffcf33'), flat(new THREE.CircleGeometry(0.45, 44), 0, 0.01, 0.006, '#ffdc5c'),
    ...[-1, 1].flatMap((s) => [
      flat(new THREE.CircleGeometry(0.056, 20), s * 0.17, 0.08, 0.012, '#4a2c12'), flat(new THREE.CircleGeometry(0.019, 12), s * 0.17 + 0.018, 0.102, 0.016, '#ffffff'),
      flat(new THREE.CircleGeometry(0.066, 20), s * 0.28, -0.06, 0.012, '#ffa95c'),
    ]),
    flat(new THREE.TorusGeometry(0.15, 0.023, 6, 24, Math.PI), 0, -0.05, 0.014, '#4a2c12', { rz: Math.PI, sz: 0.2 }),
  ]), stuff);
  for (const m of [rays, face]) { m.userData.castShadow = false; m.userData.receiveShadow = false; }
  group.add(rays, face);
  return { group, rays };
}

/** A white twinkle with four points. */
function makeTwinkle() {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU + Math.PI / 2, r = i % 2 ? 0.2 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false, side: THREE.DoubleSide }));
  m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
}

/** The neem twig, 1 long from the hand (0 0 0) up +y; its far end is a small brush of soft threads. */
const makeStick = (stuff) => solid([
  post(0.03, 0.036, 0.84, 0, 0.42, 0, '#8d6a3f', {}, 10), post(0.034, 0.03, 0.03, 0, 0.8, 0, '#6f9a35', {}, 10),
  ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * TAU, r = i === 6 ? 0 : 0.026; return post(0.011, 0.012, 0.15, Math.cos(a) * r * 1.35, 0.9, Math.sin(a) * r * 1.35, '#e8d9a8', { rz: -Math.cos(a) * 0.12, rx: Math.sin(a) * 0.12 }, 6); }),
], stuff);

function makeTrowel(stuff) {
  return solid([post(0.024, 0.024, 0.13, 0, 0.0, 0, '#e8782a', {}, 12), post(0.012, 0.012, 0.09, 0, -0.1, 0, '#9aa5ae', {}, 8), { geometry: new THREE.SphereGeometry(0.07, 14, 10), matrix: place(0, -0.2, 0, { sx: 0.8, sy: 1.25, sz: 0.28 }), color: '#b4bec6', shade: [0.85, 1.1] }], stuff);
}
/** A watering can; its handle's top is at 0 0 0, its spout points to +x. */
const ROSE = [0.31, -0.06, 0];
function makeCan(stuff) {
  return solid([
    post(0.105, 0.125, 0.21, 0, -0.19, 0, '#2f8fe0', {}, 26), post(0.108, 0.108, 0.02, 0, -0.085, 0, '#1f6fba', {}, 26), post(0.128, 0.128, 0.022, 0, -0.29, 0, '#1f6fba', {}, 26),
    limb([[0.09, -0.24, 0], [0.18, -0.18, 0], [0.29, -0.07, 0]], 0.032, 0.02, '#1f6fba', { along: 8 }),
    post(0.052, 0.024, 0.05, ROSE[0], ROSE[1], 0, '#ffc83a', { rz: -0.85 }, 16),
    limb([[-0.085, -0.09, 0], [-0.05, -0.005, 0], [0.05, -0.005, 0], [0.085, -0.09, 0]], 0.015, 0.015, '#1f6fba', { along: 14, sides: 8 }),
  ], stuff);
}
const DROPS = 26;
function makeDrops() {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ color: '#3fa4f0', roughness: 0.2, metalness: 0 }), DROPS);
  m.frustumCulled = false; m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
}
/** The small heap of soil the little tree stands in. */
const makeSoil = (stuff) => solid([
  ball(1, 0, 0, 0, '#7a4e2c', { sx: 0.24, sy: 0.055, sz: 0.15 }, [0.8, 1.1], 22, 10),
  ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; return ball(0.032 + 0.014 * rnd(i, 1), Math.cos(a) * 0.21, 0.008, Math.sin(a) * 0.13, i % 2 ? '#8a5a34' : '#6d4426', { sy: 0.7 }, [0.85, 1.1], 9, 7); }),
], stuff);

/* ---------------------------------------------------------------- play -- */

/** The one place of every name: its middle, the foot of its letters, the foot of its card. */
const NAME = { at: spot(330, 0, 2.9), letters: spot(0, 146, 2.9).y, card: spot(0, 194, 2.9).y };

/** Where she stands on each step: across, away, and which way she is turned. */
const GIRL = {
  hello: [-0.12, -1.95, 0], mango: [-0.42, -2.0, 0.22], neem: [-0.7, -2.15, 0.15], banyan: [-0.12, -2.12, 0.1], coconut: [-0.36, -2.0, 0.22],
  banana: [-0.12, -2.08, 0.3], peepal: [-0.92, -2.02, 0.3], plant: [-0.22, -2.02, 0.5], bye: [-0.12, -1.98, 0],
};
/** All six together: where each stands and how big it is. */
const GROVE = {
  neem: [spot(212, 0, 2.9).x, -2.9, 0.5], banana: [spot(346, 0, 2.7).x, -2.7, 0.6], mango: [spot(486, 0, 2.85).x, -2.85, 0.58],
  coconut: [spot(722, 0, 2.6).x, -2.6, 0.68], banyan: [spot(886, 0, 2.9).x, -2.9, 0.46], peepal: [spot(1078, 0, 2.8).x, -2.8, 0.47],
};
const KINDS = Object.keys(GROVE);
/** The close picture: a round of `r` (one metre off) about this place. */
const CLOSE = { x: (478 - 640) / FOCAL, y: (360 - 388) / FOCAL, r: 172 / FOCAL };
const PLANT = [0.36, -2.2];
/** How big the open coconut is in her hands. */
const CUP = 0.235;
/** And how long the picked banana is. */
const LONG_ONE = 0.29;

AFRAME.registerComponent('vrikshmela', {
  schema: {
    /** What each step plays, in order (the keys of CUES). */
    acts: { type: 'string', default: ACTS.join(' ') },
    /** The names, one for each step, `|` between them; the Hindi likewise; their colours with spaces. */
    words: { type: 'string', default: '' },
    hindi: { type: 'string', default: '' },
    colours: { type: 'string', default: '' },
    /** How tall the letters and the Hindi card are, in metres. */
    letters: { type: 'number', default: 0.26 },
    card: { type: 'number', default: 0.25 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    this.root = root;
    const add = (o) => { root.add(o); return o; };
    const stuff = wood();

    this.halo = add(light(15.5, '#f3fbff'));
    this.halo.position.copy(spot(690, 300, 11.5));
    this.halo.renderOrder = -8;
    this.night = add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ color: '#28407f', side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })));
    this.night.renderOrder = -7; this.night.userData.castShadow = false; this.night.userData.receiveShadow = false;

    this.stand = makeStand();
    add(this.stand.top); add(this.stand.base); add(this.stand.green);
    this.tufts = makeTufts(); add(this.tufts.mesh);
    this.shade = add(light(1, '#17506a', 0.45));
    this.shade.rotation.x = -Math.PI / 2; this.shade.renderOrder = 2;

    this.girl = makeGirl(); add(this.girl.group);
    this.girl.group.scale.setScalar(SIZE);
    this.trees = { mango: makeMango(), neem: makeNeem(), banyan: makeBanyan(), coconut: makeCoconut(), banana: makeBanana(), peepal: makePeepal() };
    KINDS.forEach((k) => add(this.trees[k].group));
    this.sun = makeSun(); add(this.sun.group);
    this.calf = makeCalf(); add(this.calf.group);

    this.eaten = [0, 1, 2].map((n) => { const m = new THREE.Mesh(mangoShape(n), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, color: '#ffffff' })); m.userData.castShadow = true; m.userData.receiveShadow = false; return add(m); });
    this.eaten.forEach((m) => { // Its skin is golden; where it is bitten it is paler inside.
      const c = m.geometry.getAttribute('color'), gold = TINT.set('#ffa60d');
      for (let i = 0; i < c.count; i += 1) if (Math.abs(c.getX(i) - c.getZ(i)) < 0.01) c.setXYZ(i, c.getX(i) * gold.r, c.getY(i) * gold.g, c.getZ(i) * gold.b);
    });
    this.cord = add(solid([post(0.007, 0.007, 1, 0, 0, 0, '#7c8a35', {}, 6)], stuff));
    this.nut = add(coconut(stuff)); this.cup = add(coconut(stuff, true));
    this.fruit = makePeeling(); add(this.fruit.group);
    this.stick = add(makeStick(stuff)); this.stick2 = add(makeStick(stuff));
    this.sprig = solid([-1, 1].flatMap((s) => [0.28, 0.5, 0.7].map((y) => ({ geometry: new THREE.SphereGeometry(1, 10, 6), matrix: place(s * 0.13, y, 0, { rz: -s * 1.0, sx: 0.05, sy: 0.15, sz: 0.012 }), color: '#8cc63f' }))), stuff);
    this.stick.add(this.sprig);
    this.stick2.userData.castShadow = false;

    // The close picture of her brushing her teeth.
    this.frame = add(new THREE.Mesh(new THREE.CircleGeometry(CLOSE.r, 72), new THREE.MeshBasicMaterial({ color: '#fff6dc', toneMapped: false, fog: false })));
    this.frame.userData.castShadow = false; this.frame.userData.receiveShadow = false;
    this.near = makeGirl(); add(this.near.group);
    this.near.group.traverse((o) => { if (o.isMesh) o.userData.castShadow = false; });
    this.round = cutRound(this.near, CLOSE.x, CLOSE.y, CLOSE.r);
    this.twinkles = [0, 1, 2, 3].map(() => add(makeTwinkle()));

    this.nest = makeNest(); add(this.nest.group);
    this.birds = [makeBird('sparrow', 0.33, 1), makeBird('sparrow', 0.31, 4)];
    this.chicks = [makeBird('chick', 0.24, 2), makeBird('chick', 0.23, 5)];
    this.birds.forEach((b) => { b.give('twig', makeTwig(0.85)); add(b.root); });
    this.chicks.forEach((b) => add(b.root));

    this.sapling = makeSapling(); add(this.sapling.group);
    this.soil = add(makeSoil(stuff)); this.trowel = add(makeTrowel(stuff)); this.can = add(makeCan(stuff)); this.drops = add(makeDrops());
    this.scoop = add(solid([ball(0.06, 0, 0, 0, '#7a4e2c', { sy: 0.6 })], stuff));
    this.hole = add(solid([post(1, 1, 0.006, 0, 0, 0, '#4a2c18', {}, 30)], stuff, { shadow: false }));

    this.things = [this.shade, this.sun.group, this.calf.group, ...this.eaten, this.cord, this.nut, this.cup, this.fruit.group, this.stick, this.stick2, this.frame, this.near.group, ...this.twinkles,
      this.nest.group, ...this.birds.map((b) => b.root), ...this.chicks.map((b) => b.root), this.sapling.group, this.soil, this.trowel, this.can, this.drops, this.scoop, this.hole];

    const words = this.data.words.split('|'), hindi = this.data.hindi.split('|'), colours = this.data.colours.split(/\s+/);
    this.names = words.map((word, i) => {
      const holder = document.createElement('a-entity');
      const card = document.createElement('a-entity');
      // The letters have no space among them: a name of several words is one solid thing for each word.
      const solids = word.split(' ').map((one) => {
        const e = document.createElement('a-entity');
        e.setAttribute('letter3d', { char: one, height: this.data.letters, depth: 0.03, drop: 0, color: colours[i], float: false, shadow: false, spacing: 0.06 });
        return e;
      });
      card.setAttribute('glyph', { char: hindi[i], height: this.data.card, card: '#fff3c4' });
      holder.append(...solids, card);
      this.el.appendChild(holder);
      return { holder, solids, card };
    });
  },

  remove() {
    unmakeGirl(this.girl); unmakeGirl(this.near);
    this.root.traverse((o) => {
      if (!o.isMesh || o.userData.kept) return;
      o.geometry.dispose();
      if (o.material.userData?.shared) return;
      o.material.map?.dispose?.();
      o.material.dispose();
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
    Object.assign(this, { act, before, t, T, at, air: 0.22 + 0.08 * Math.sin(T * 0.5) });

    const lit = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    this.halo.visible = lit; this.night.visible = false; this.halo.material.opacity = 1;

    /* The name, when it is said. */
    const said = { hello: 'trees', plant: 'plant', bye: 'save' }[act] ?? 'name';
    this.names.forEach(({ holder, solids, card }, i) => {
      holder.object3D.visible = i === n - 1;
      if (i !== n - 1) return;
      const k = Math.max(0.001, pop(t, at(said) - 0.05)), c = Math.max(0.001, pop(t, at(said) + 0.15));
      // How wide each word came out says where it goes.
      const wides = solids.map((e) => { const box = e.components.letter3d?.mesh?.geometry.boundingBox; return box ? (box.max.x - box.min.x) * e.components.letter3d.mesh.scale.x : 0; });
      const gap = this.data.letters * 0.42;
      let x = NAME.at.x - (wides.reduce((a, b) => a + b, 0) + gap * (wides.length - 1)) / 2;
      solids.forEach((e, j) => { e.object3D.position.set(x + wides[j] / 2, NAME.letters, NAME.at.z); x += wides[j] + gap; });
      card.object3D.position.set(NAME.at.x, NAME.card, NAME.at.z);
      solids.forEach((e) => { e.object3D.visible = k > 0.05; e.object3D.scale.setScalar(k); });
      card.object3D.visible = c > 0.05;
      card.object3D.scale.setScalar(c);
    });

    /* She walks to where this step needs her. */
    const to = GIRL[act], from = GIRL[before] ?? to;
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]), walk = ramp(t, 0, 0.9);
    girl.group.position.set(lerp(from[0], to[0], walk), TOP, lerp(from[1], to[1], walk));
    girl.group.rotation.y = lerp(from[2], to[2], walk) + clamp((to[0] - from[0]) * 2, -1, 1) * during(t, 0, 0.9, 0.3);
    girl.group.visible = true;
    rest(girl, T);
    stride(girl, (far * walk) / SIZE, during(t, 0, 0.9, 0.2) * (far > 0.05 ? 1 : 0));
    this.blink = (T + 0.8) % 3.7 < 0.13;
    look(girl, this.blink ? 'shut' : 'open', 'smile');

    /* The ground is grass; nothing else is there unless the step brings it. */
    this.stand.turf.color.set('#86cc66'); this.stand.green.visible = false;
    this.grass(() => 1);
    for (const g of this.things) g.visible = false;
    this.stick.scale.setScalar(1); this.sprig.visible = true;
    KINDS.forEach((k) => { this.trees[k].group.visible = false; });
    if (before) this.leaving(before, t);

    this[`play_${act}`](t, T);
    wind.uT.value = T; wind.uWind.value = this.air;
    inWind(girl, this.air, T);
  },

  show(o, k, size = 1) { o.visible = k > 0.004; o.scale.setScalar(Math.max(0.0001, k * size)); },
  grass(size) {
    const { mesh, where } = this.tufts;
    where.forEach(([x, z, s], i) => { const k = Math.max(0.0001, s * size(x, z)); mesh.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x, TOP, z)); });
    mesh.instanceMatrix.needsUpdate = true;
  },

  /** Stand a tree up: `k` 0 not there, 1 there. It comes up out of the ground, a little wider than it is tall at first. */
  tree(kind, k, where = TREE, size = 1) {
    const { group } = this.trees[kind];
    group.visible = k > 0.004;
    group.position.set(where[0], TOP, where[1]);
    const s = Math.max(0.0001, k * size);
    group.scale.set(s, s, s);
  },
  move(kind, k = 1) { this.trees[kind].move(this.T, k); },
  /** The tree of a step is up just as its name is said. */
  rise(kind, where = TREE, size = 1) { this.tree(kind, pop(this.t, Math.max(0.2, this.at('name') - 0.55), 0.7), where, size); },

  /** What the step before left standing goes down while the new one begins. */
  leaving(before, t) {
    const k = 1 - ramp(t, 0, 0.35);
    if (k <= 0) return;
    if (this.trees[before]) { this.tree(before, k, { banana: [0.7, -2.6], banyan: BANYAN }[before] ?? TREE, { banyan: 0.94, banana: 1.12 }[before] ?? 1); this.move(before, 1); }
    if (before === 'hello') KINDS.forEach((kind) => { this.tree(kind, k, GROVE[kind], GROVE[kind][2]); this.move(kind, kind === 'mango' ? 0.2 : 1); });
    if (before === 'peepal') { this.nest.group.position.copy(this.nestAt(V)); this.show(this.nest.group, k, 0.62); this.nest.build(1); }
    if (before === 'plant') { this.sapling.group.position.set(PLANT[0], TOP + 0.03, PLANT[1]); this.sapling.grow(1); this.show(this.sapling.group, k); }
    
  },
  nestAt(out) { return out.set(TREE[0] + BRANCH[0], TOP + BRANCH[1] + 0.02, TREE[1] + BRANCH[2]); },

  /** Turn her head and eyes to a place in the room, keeping most of her face to the child. */
  watch(where, much = 1, eyes = much) {
    const { girl } = this;
    V.copy(where).sub(girl.group.position);
    V.y -= girl.eyesHigh * SIZE;
    V.applyAxisAngle(UP, -girl.group.rotation.y);
    const side = Math.atan2(V.x, Math.max(0.15, V.z)), up = Math.atan2(V.y, Math.hypot(V.x, V.z));
    girl.head.rotation.y += clamp(side, -1, 1) * 0.55 * much;
    girl.head.rotation.x -= clamp(up, -0.7, 0.9) * 0.6 * much;
    gaze(girl, side * 1.3 * eyes, up * 1.5 * eyes);
  },
  hop(at, high = 0.07, long = 0.45) { this.girl.group.position.y += high * bump(this.t, at, long); },
  /** The middle between her two hands, in the room. */
  held(out) { placeOf(this.girl, this.girl.arms[0].hand, H0); placeOf(this.girl, this.girl.arms[1].hand, H1); return out.addVectors(H0, H1).multiplyScalar(0.5); },
  /** Something held in both hands: at her chest (0) or at her mouth (1). */
  hold(k, much = 1, wide = 0.075) { for (const i of [0, 1]) armTo(this.girl, i, (i ? 1 : -1) * wide, lerp(0.2, 0.36, k), lerp(0.27, 0.31, k), much); },
  /** Eating: cheeks that are full, and go on chewing. */
  chew(from, to) {
    const k = during(this.t, from, to, 0.2);
    if (k <= 0) return;
    puffCheeks(this.girl, k * (0.45 + 0.35 * Math.sin(this.T * 11)));
    look(this.girl, 'happy', 'smile');
    this.girl.head.rotation.x += 0.045 * k * Math.sin(this.T * 11);
  },
  /** A happy hand that goes round and round on her tummy. */
  rub(i, much) { armTo(this.girl, i, 0.045 * Math.cos(this.T * 5), 0.135 + 0.035 * Math.sin(this.T * 5), 0.2, much); },
  /** She stands under the tree and enjoys it: looks up, at us, up again. */
  enjoy(t, from, where) {
    const k = ramp(t, from, from + 0.5), up = 0.5 - 0.5 * Math.cos(Math.max(0, t - from) * 1.1);
    this.watch(where, 0.85 * k * up, k * up);
    if (up > 0.5) look(this.girl, this.blink ? 'shut' : 'open', 'laugh');
    this.girl.body.rotation.z += 0.035 * k * Math.sin(this.T * 1.6);
  },

  /* ------------------------------------------------------------- acts -- */

  play_hello(t, T) {
    const { girl, at } = this, walk = at('walk'), trees = at('trees');
    // In from the left with a wave; on along the lane when it is said; and the trees come up round her.
    const x = lerp(lerp(-2.0, -1.15, ramp(t, -0.3, 0.55)), GIRL.hello[0], ramp(t, walk - 0.1, trees - 0.05));
    const going = Math.max(during(t, -0.6, 0.6, 0.2), during(t, walk - 0.1, trees, 0.25));
    girl.group.position.x = x;
    girl.group.rotation.y = 1.0 * going;
    stride(girl, (x + 2) / SIZE, going);
    girl.head.rotation.y -= 0.65 * going;
    wave(girl, 0, T, during(t, 0.15, walk, 0.3));
    look(girl, this.blink ? 'shut' : 'open', 'laugh');
    const order = ['mango', 'banyan', 'banana', 'coconut', 'neem', 'peepal'];
    order.forEach((kind, i) => { this.tree(kind, pop(t, trees - 0.1 + i * 0.16, 0.6), GROVE[kind], GROVE[kind][2]); this.move(kind, kind === 'mango' ? 0.2 : 1); });
    const open = during(t, trees, trees + 2.6, 0.4);
    for (const i of [0, 1]) spread(girl, i, 0.42 + 0.08 * Math.sin(T * 2.2 + i), open);
    girl.head.rotation.y += 0.55 * Math.sin((t - trees) * 1.8) * open;
    gaze(girl, Math.sin((t - trees) * 1.8) * open, 0.5 * open);
    this.hop(trees + 0.9);
    wave(girl, 0, T, ramp(t, trees + 2.8, trees + 3.2));
  },

  play_mango(t, T) {
    const { girl, at } = this, sweet = at('sweet');
    this.rise('mango');
    const ripe = ramp(t, sweet - 0.1, sweet + 0.7);
    this.move('mango', ripe);
    // One comes down on its stalk into her hands.
    const tree = this.trees.mango, first = tree.fruits[0], down = ramp(t, sweet + 0.75, sweet + 2.5), off = sweet + 1.95;
    first.pivot.visible = t < sweet + 0.75;
    const bites = [sweet + 3.5, sweet + 5.6], up = Math.max(during(t, bites[0] - 0.5, bites[0] + 0.45, 0.4), during(t, bites[1] - 0.5, bites[1] + 0.45, 0.4));
    const done = sweet + 6.4;
    this.hold(up, ramp(t, sweet + 1.2, sweet + 1.9) * (1 - 0));
    if (t > done) { this.rub(1, ramp(t, done, done + 0.4)); }
    if (t >= sweet + 0.75) {
      const mango = this.eaten[t < bites[0] ? 0 : t < bites[1] ? 1 : 2];
      A.set(TREE[0] - 0.62, TOP + 1.4 - 0.16, TREE[1] + 0.72);
      this.held(B);
      if (t > done) B.lerp(placeOf(girl, girl.arms[0].hand, W), ramp(t, done, done + 0.4));
      B.y += 0.105; B.z += 0.015;
      if (up > 0) { // Its top comes to her lips.
        placeOf(girl, girl.mouth, W); W.y += 0.03; W.z += 0.045; B.lerp(W, up);
      }
      // Straight down beside her first; then its stalk lets go and it comes in to her hands, never across her face.
      const drop = smooth(clamp01((t - sweet - 0.75) / 1.25)), inn = ramp(t, sweet + 1.95, sweet + 2.6);
      mango.position.set(lerp(lerp(A.x, Math.max(A.x, -0.08), drop), B.x, inn), lerp(A.y, B.y, drop), lerp(lerp(A.z, B.z + 0.02, drop), B.z, inn));
      mango.rotation.set(-0.3 * up, 0.2 * down, 0.05 * Math.sin(T * 3) * (1 - down));
      this.show(mango, 1, 0.235);
      if (t < off + 0.25) {
        // Its stalk grows longer from the branch, then slips back up.
        const back = ramp(t, off - 0.05, off + 0.25);
        W.set(TREE[0] - 0.62, TOP + 1.42, TREE[1] + 0.72);
        V.copy(mango.position).lerp(W, back);
        this.line(this.cord, W, V);
      }
    }
    look(girl, this.blink ? 'shut' : 'open', t > sweet ? 'laugh' : 'smile');
    if (t < sweet + 0.8) this.watch(V.set(TREE[0], TOP + 1.7, TREE[1] + 0.8).clone(), 0.9 * ramp(t, 0.8, 1.3));
    else if (t < off + 0.4) this.watch(W.copy(this.eaten[0].position), 0.9);
    if (up > 0.5) look(girl, 'happy', t < bites[1] && t > bites[0] ? 'smile' : 'oh');
    this.chew(bites[0] + 0.15, bites[0] + 1.6); this.chew(bites[1] + 0.15, bites[1] + 1.5);
    if (t > done + 0.4) { look(girl, (T % 4) < 2.6 ? 'happy' : 'open', 'laugh'); girl.body.rotation.z += 0.05 * Math.sin(T * 3.2); girl.head.rotation.z += 0.06 * Math.sin(T * 3.2); }
    this.hop(done + 0.5); this.hop(sweet + 0.1, 0.04);
  },
  /** A thin line from one place to another. */
  line(mesh, from, to) {
    V.copy(to); W.copy(from);
    A.copy(V).sub(W); const long = A.length() || 0.001;
    mesh.position.addVectors(V, W).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, A.divideScalar(long));
    mesh.scale.set(1, long, 1); mesh.visible = long > 0.02;
  },
  /** Lay a stick `long` long from one place towards another. */
  lay(mesh, from, to, long) {
    A.copy(to).sub(from).normalize();
    mesh.position.copy(from); mesh.quaternion.setFromUnitVectors(UP, A); mesh.scale.setScalar(long); mesh.visible = true;
  },

  play_neem(t, T) {
    const { girl, at, near } = this, twig = at('twig'), clean = at('clean');
    this.rise('neem'); this.move('neem');
    this.enjoy(t, 0.9, W.set(TREE[0] - 0.3, 2.6, -2.3).clone());
    const shut = 12.6, open = pop(t, clean - 0.35, 0.45) * (1 - ramp(t, shut, shut + 0.35));
    // A twig comes down to her hand; she holds it up.
    const got = ramp(t, twig - 0.45, twig + 0.35), hail = 0.06 * Math.sin(T * 3) * ramp(t, shut + 0.5, shut + 1);
    armTo(girl, 1, 0.2, 0.42 + hail, 0.2, ramp(t, twig - 0.6, twig - 0.1));
    if (t > twig - 0.45) {
      placeOf(girl, girl.arms[1].hand, H1);
      A.set(-0.02, 2.0, -2.3).lerp(H1, got);
      H0.copy(A); B.copy(A).add(V.set(0.35 * (1 - got) + 0.12, 1, 0.1));
      this.lay(this.stick, H0, B, 0.3);
      this.sprig.visible = t < clean;
    }
    if (t < clean) this.watch(W.copy(this.stick.visible ? this.stick.position : H1.set(0.2, 2.4, -2.2)), 0.8);
    if (t > shut) { look(girl, this.blink ? 'shut' : 'open', 'teeth'); girl.head.rotation.x *= 0.3; girl.head.rotation.y *= 0.3; gaze(girl, 0, 0); this.hop(shut + 0.4); this.twinkle(3, W.set(girl.group.position.x + 0.07, TOP + 0.6, girl.group.position.z + 0.17), bump(t, shut + 0.8, 0.8) + bump(t, shut + 2.3, 0.8), 0.06); }
    girl.face.enamel.color.set('#ffffff');
    if (open <= 0.01) return;

    // The close picture opens over her: the same girl, brushing.
    const d = 1.8;
    this.frame.position.set(CLOSE.x * d, EYE + CLOSE.y * d, -d);
    this.show(this.frame, open, d);
    this.round.value.z = CLOSE.r * open;
    near.group.visible = true;
    const s = 1.55, deep = 1.42;
    near.group.scale.setScalar(s);
    near.group.position.set(CLOSE.x * deep, EYE + CLOSE.y * deep - 0.79 * s, -deep);
    near.group.rotation.y = 0;
    rest(near, T);
    const brushing = clean + 0.05, stop = 9.4;
    const on = during(t, brushing, stop, 0.25), white = ramp(t, clean + 0.8, stop - 1);
    near.face.enamel.color.set('#f3dc86').lerp(TINT.set('#ffffff'), white);
    const stroke = Math.sin(T * 9) * on;
    // The brush goes along her teeth, to one side and then the other.
    const over = 0.035 * Math.sin((t - brushing) * 0.9), away = ramp(t, stop, stop + 0.6);
    armTo(near, 1, lerp(0.2, 0.27, away) + 0.022 * stroke + over, lerp(0.37, 0.4, away) + 0.05 * away, lerp(0.3, 0.2, away));
    look(near, on > 0.5 ? ((T % 3.4) < 2.2 ? 'open' : 'happy') : (T % 3.6) < 1.7 ? 'happy' : 'open', 'teeth');
    gaze(near, 0.3 * on, -0.3 * on);
    near.head.rotation.y = 0.08 * Math.sin(t * 0.9) + 0.06; near.head.rotation.z = 0.04 * Math.sin(T * 1.3);
    placeOf(near, near.arms[1].hand, H1);
    near.group.updateWorldMatrix(true, true);
    B.set(0.022 * stroke / 2 + over * 0.6, -near.R * 0.42, near.R * 1.1).applyMatrix4(near.skull.matrixWorld);
    if (away > 0) B.lerp(W.copy(H1).add(V.set(0.03, 0.5, 0.05)), away);
    this.lay(this.stick2, H1, B, Math.max(0.3, away > 0.4 ? 0.42 : H1.distanceTo(B) * 1.02));
    this.stick2.visible = open > 0.9;
    inWind(near, this.air * 0.6, T);
    // A clean white twinkle.
    [[0.07, -0.02, 0], [-0.07, -0.03, 0.45], [0.02, -0.055, 0.9]].forEach(([x, y, late], i) => {
      W.set(x, y - 0.03, near.R * 1.12).applyMatrix4(near.skull.matrixWorld);
      const go = stop + 0.3 + late;
      this.twinkle(i, W, open > 0.9 ? bump(t, go, 0.9) + bump(t, go + 1.5, 0.9) : 0, 0.085);
    });
  },
  twinkle(i, where, k, size) {
    const m = this.twinkles[i];
    m.visible = k > 0.02; m.position.copy(where); m.scale.setScalar(Math.max(0.0001, k * size)); m.rotation.z = 0.4 * k;
  },

  /** The sun, facing the child. */
  setSun(where, k, size = 1) {
    this.sun.group.position.copy(where);
    this.sun.group.rotation.set(0, 0, 0);
    this.sun.rays.rotation.z = this.T * 0.25;
    this.show(this.sun.group, k < 0.12 ? 0 : k, size);
  },
  setShade(x, z, wide, deep, k) {
    this.shade.visible = k > 0.01;
    this.shade.position.set(x, TOP + 0.007, z); this.shade.scale.set(wide, deep, 1);
    this.shade.material.opacity = 0.42 * k;
  },
  play_banyan(t, T) {
    const { girl, at, calf } = this, big = at('big'), shade = at('shade');
    this.rise('banyan', BANYAN, 0.94);
    this.move('banyan', ramp(t, big - 0.15, big + 1.5));
    // She walks in under it from its edge, looking up; when the shade is named she sits down in it.
    const x0 = -1.12, walk = ramp(t, big, shade + 0.3), sit = ramp(t, shade + 0.4, shade + 1.1);
    const early = ramp(t, 0, 0.8);
    girl.group.position.x = t < big ? lerp(GIRL.neem[0], x0, early) : lerp(x0, GIRL.banyan[0], walk);
    const going = Math.max(during(t, 0, 0.8, 0.2), during(t, big, shade + 0.3, 0.3));
    girl.group.rotation.y = lerp(0.1, t < big ? -0.8 : 1.1, going);
    girl.arms.forEach((a) => a.shoulder.rotation.set(0, 0, a.s * 0.16));
    stride(girl, (girl.group.position.x + 2) / SIZE, going);
    if (t > 0.8 && t < shade) { this.watch(W.set(0.4, 2.7, -2.1).clone(), 0.8 * during(t, 0.8, shade + 0.2, 0.3)); look(girl, 'open', 'laugh'); }
    this.setSun(spot(1120, 84, 3.9), pop(t, shade - 0.15, 0.5), 0.86);
    this.setShade(0.75, -2.55, 3.9, 1.5, ramp(t, shade, shade + 0.8));
    if (sit > 0) {
      girl.hips.position.y = lerp(girl.leg, 0.085, sit);
      girl.legs.forEach((leg, i) => leg.rotation.set(-1.42 * sit, 0, (i ? 1 : -1) * 0.14 * sit));
      girl.body.rotation.x -= 0.04 * sit;
      // Hot at first: she fans her face with her hand. Then it is lovely and cool.
      const hot = during(t, shade + 0.7, shade + 3.4, 0.3), cool = ramp(t, shade + 3.4, shade + 3.9);
      armTo(girl, 1, 0.2 + 0.05 * Math.sin(T * 13), 0.42, 0.24, hot);
      look(girl, hot > 0.4 ? 'open' : (T % 5) < 3 ? 'happy' : 'open', cool > 0.5 ? 'laugh' : hot > 0.4 ? 'oh' : 'smile');
      if (cool > 0) {
        armTo(girl, 0, -0.2, 0.02, 0.04, cool); 
        const pat = during(t, shade + 6.3, shade + 11, 0.5);
        armTo(girl, 1, 0.31, 0.16 + 0.025 * Math.sin(T * 4), 0.12, pat);
        armTo(girl, 1, 0.2, 0.02, 0.04, cool * (1 - pat));
        girl.head.rotation.z += 0.05 * Math.sin(T * 1.3) * cool; girl.head.rotation.x -= 0.1 * cool * during(t, shade + 3.4, shade + 6, 0.5);
        if (pat > 0.3) { girl.head.rotation.y += 0.35 * pat; gaze(girl, 0.7 * pat, -0.3 * pat); }
        this.air = lerp(this.air, 0.42, cool);
      }
    }
    // A calf comes into the shade too, and lies down by her.
    const come = ramp(t, shade + 1.6, shade + 4.6), down = ramp(t, shade + 4.7, shade + 5.6), x = lerp(1.62, 0.62, come);
    calf.group.visible = t > shade + 1.6;
    calf.group.position.set(x, TOP, -2.02);
    const here = Math.max(0.001, ramp(t, shade + 1.6, shade + 2.1)); // It starts on the stand, never off its edge.
    calf.group.scale.set(-here, here, here);
    calf.pose(T, { gone: 1.62 - x, much: during(t, shade + 1.6, shade + 4.6, 0.3), down, happy: down > 0.9 && (T % 6) < 4 });
  },

  play_coconut(t, T) {
    const { girl, at } = this, tall = at('tall'), gives = at('gives');
    this.rise('coconut');
    const up = ramp(t, tall - 0.1, gives - 0.05);
    this.move('coconut', up);
    const tree = this.trees.coconut, nut = tree.nuts[0];
    nut.visible = t < gives;
    // Her head goes back and back as it rises; one hand is on her hair.
    this.watch(W.set(TREE[0] - 0.1, lerp(1.7, 3.1, up), TREE[1] + 0.35).clone(), 0.95 * during(t, 0.7, gives + 1.6, 0.4));
    girl.head.rotation.x = Math.max(-0.52, girl.head.rotation.x - 0.2 * up * (1 - ramp(t, gives + 0.6, gives + 1.8)));
    armTo(girl, 0, -0.17, 0.66, 0.05, during(t, tall, gives + 0.7, 0.4));
    look(girl, this.blink ? 'shut' : 'open', t > tall ? 'laugh' : 'smile');
    const land = gives + 2.1, down = clamp01((t - gives) / 2.1), open = land + 0.55;
    const sips = [[open + 0.7, open + 3.0], [open + 5.0, open + 7.4]];
    const drink = Math.max(...sips.map(([a, b]) => during(t, a - 0.4, b + 0.1, 0.4)));
    if (drink > 0) { girl.head.rotation.set(lerp(girl.head.rotation.x, 0.12, drink), lerp(girl.head.rotation.y, 0, drink), 0); }
    this.hold(-0.6, ramp(t, gives + 0.8, gives + 1.6), 0.12);
    if (t >= gives) {
      tree.group.updateWorldMatrix(true, true);
      nut.getWorldPosition(A);
      this.held(B); B.z += 0.02; B.y += 0.03;
      if (drink > 0) { // The end of the straw comes to her lips.
        placeOf(girl, girl.mouth, W); W.y -= 0.88 * CUP; W.z += 0.2 * CUP; B.lerp(W, drink);
        for (const i of [0, 1]) reachFor(girl, i, W.set(B.x + (i ? 1 : -1) * 0.45 * CUP, B.y - 0.02, B.z + 0.02), drink);
      }
      // It comes straight down beside her, well clear of her head, and only then in to her hands.
      const k = smooth(down * 1.18), inn = smooth((down - 0.62) / 0.38);
      const side = Math.min(A.x, 0.12);
      A.set(lerp(lerp(A.x, side, k), B.x, inn), lerp(A.y, B.y, k), lerp(lerp(A.z, B.z, k), B.z, inn));
      const cut = t > open - 0.2, it = cut ? this.cup : this.nut;
      it.position.copy(A); it.position.y += 0.02 * bump(t, land - 0.05, 0.3) + 0.05 * bump(t, open - 0.25, 0.4);
      it.rotation.set(0, 0, 0.25 * Math.sin(T * 2.2) * (1 - k));
      this.show(it, cut ? 0.8 + 0.2 * pop(t, open - 0.2, 0.3) : 1, lerp(0.215, CUP, k));
    }
    if (t > gives && t < land + 0.3) this.watch(W.copy(A), 0.6);
    if (drink > 0.5) {
      look(girl, (T % 2.6) < 1.6 ? 'calm' : 'open', 'oh');
      gaze(girl, 0, -0.8);
      puffCheeks(girl, 0.25 + 0.2 * Math.sin(T * 7));
    } else if (t > sips[0][1]) { look(girl, (T % 3) < 1.7 ? 'happy' : 'open', 'laugh'); girl.body.rotation.z += 0.05 * Math.sin(T * 3); }
    this.hop(land + 0.05); this.hop(sips[0][1] + 0.4); this.hop(sips[1][1] + 0.4);
  },

  play_banana(t, T) {
    const { girl, at, fruit } = this, gives = at('gives');
    this.rise('banana', [0.7, -2.6], 1.12);
    this.move('banana', ramp(t, gives - 0.15, gives + 0.75));
    if (t < gives + 0.7) this.watch(W.set(0.25, 1.6, -2.25), 0.9 * ramp(t, 0.6, 1.1));
    look(girl, this.blink ? 'shut' : 'open', t > gives ? 'laugh' : 'smile');
    // She reaches up to the bunch and picks one.
    const pick = gives + 1.5, home = pick + 0.8, peel = home + 0.2, bites = [peel + 2.0, peel + 3.9, peel + 5.8];
    const reach = during(t, gives + 0.6, home, 0.5);
    if (reach > 0) { girl.group.position.y += 0.06 * reach; this.watch(W.set(0.12, 1.3, -2.12), 0.7 * reach); reachFor(girl, 1, W.set(0.1, 1.3, -2.12), reach); }
    this.hop(pick + 0.05, 0.05);
    const up = Math.max(...bites.map((b) => during(t, b - 0.45, b + 0.4, 0.35)));
    const have = ramp(t, pick + 0.1, home);
    armTo(girl, 1, lerp(0.09, 0.05, up), lerp(0.17, 0.2, up), 0.3, have);
    // The other hand takes hold of the skin and draws it down, three times.
    const peeled = ramp(t, peel, peel + 1.5), pull = during(t, peel - 0.2, peel + 1.6, 0.25), tug = Math.abs(Math.sin((t - peel) * 2.1));
    if (t > bites[2] + 1.6) this.rub(0, ramp(t, bites[2] + 1.6, bites[2] + 2));
    if (t > pick) {
      let left = 1;
      bites.forEach((b) => { left -= 0.27 * ramp(t, b, b + 0.12); });
      // In front of her, below her chin; its top comes up to her mouth for each bite.
      placeOf(girl, girl.arms[1].hand, A); A.y -= 0.06; A.z += 0.02;
      B.set(0.1, 0.02, 0.33).applyMatrix4(girl.upper.matrixWorld);
      placeOf(girl, girl.mouth, W); W.y -= (0.47 + 0.55 * left) * LONG_ONE; W.x += 0.015; W.z += 0.01;
      B.lerp(W, up);
      fruit.group.position.lerpVectors(A, B, have);
      fruit.group.rotation.set(-0.05, 0.3, lerp(-0.7, 0.06, have));
      this.show(fruit.group, lerp(0.7, 1, have), LONG_ONE);
      reachFor(girl, 1, W.copy(fruit.group.position).add(V.set(0.015, 0.05, -0.01).clone()), have);
      if (pull > 0) reachFor(girl, 0, A.copy(fruit.group.position).add(H0.set(-0.04, LONG_ONE * (0.95 - 0.5 * tug), 0.03)), pull);
      fruit.set(peeled, left);
    }
    if (pull > 0.4) { gaze(girl, 0.1, -0.9); girl.head.rotation.x += 0.1; }
    if (up > 0.5) look(girl, 'open', 'oh');
    bites.forEach((b) => this.chew(b + 0.2, b + 1.4));
    if (t > bites[2] + 1.5) { look(girl, (T % 4) < 2.6 ? 'happy' : 'open', 'laugh'); girl.body.rotation.z += 0.05 * Math.sin(T * 3.2); }
    this.hop(bites[2] + 1.6);
  },

  play_peepal(t, T) {
    const { girl, at } = this, come = at('birds'), start = at('nest');
    this.rise('peepal'); this.move('peepal');
    const nest = this.nestAt(new THREE.Vector3()), size = 0.62, rim = nest.y + 0.35 * size;
    // Five loads of twigs; the nest takes shape from the first.
    const trips = [0, 1, 2, 3, 4].map((i) => start + 0.2 + i * 0.85), full = trips[4] + 0.4;
    let built = 0;
    trips.forEach((at0) => { built += ramp(t, at0, at0 + 0.55) / trips.length; });
    this.nest.group.position.copy(nest);
    this.show(this.nest.group, t > trips[0] ? 1 : 0, size);
    this.nest.build(built);

    const settle = full + 0.2, hatch = settle + 2.3;
    // Each bird goes out and back with a twig until the nest is done.
    this.birds.forEach((bird, i) => {
      const mine = trips.filter((_, k) => k % 2 === i), s = i ? 1 : -1;
      const perch = A.set(nest.x + s * 0.27, rim - 0.01, nest.z + 0.06).clone(), off = B.set(nest.x + (i ? 1.05 : 0.72), i ? 2.5 : 1.36, nest.z + 0.35).clone(), away = new THREE.Vector3(2.8, i ? 2.45 : 1.75, -2.0);
      let x = perch.x, y = perch.y, z = perch.z, fly = 0, yaw = -s * 55, twig = false, bow = 0;
      const first = come - 0.35 + i * 0.35;
      if (t < first) { bird.root.visible = false; return; }
      const go = (from, to, u, arc = 0.12) => { const k = smooth(u); x = lerp(from.x, to.x, k); y = lerp(from.y, to.y, k) + arc * Math.sin(Math.PI * u); z = lerp(from.z, to.z, k); fly = smooth(Math.min(u / 0.12, (1 - u) / 0.12)); yaw = to.x > from.x ? 62 : -62; };
      if (t < mine[0]) { go(away, perch, (t - first) / (mine[0] - first)); twig = true; if (t > mine[0] - 0.12) fly = 0; }
      for (let k = 0; k < mine.length; k += 1) {
        const a = mine[k], b = mine[k + 1];
        if (t < a) break;
        if (t < a + 0.5 || b === undefined) { x = perch.x; y = perch.y; z = perch.z; fly = 0; yaw = -s * 55; twig = t < a + 0.25; bow = 28 * bump(t, a, 0.5); continue; }
        if (t < b) { const u = (t - a - 0.5) / (b - a - 0.5); if (u < 0.5) go(perch, off, u * 2, 0.05); else { go(off, perch, u * 2 - 1, 0.05); twig = true; } fly = u > 0.06 && u < 0.94 ? 1 : 0; }
      }
      const pose = { x, y, z, yaw, fly, bow };
      if (i === 0 && t > settle) {
        // One sits down in it, then makes room for the little ones.
        const inn = ramp(t, settle, settle + 0.5), out = ramp(t, hatch - 0.6, hatch - 0.1);
        pose.x = lerp(lerp(perch.x, nest.x, inn), perch.x - 0.12, out); pose.y = lerp(lerp(perch.y, rim + 0.0, inn), rim - 0.17, out) + 0.1 * (bump(inn, 0, 1) + bump(out, 0, 1));
        pose.z = lerp(perch.z, nest.z, inn * (1 - out)); pose.sit = inn * (1 - out); pose.yaw = lerp(55, lerp(8, 40, out), inn); pose.happy = pose.sit > 0.9 && t > settle + 0.8 ? 1 : 0;
      }
      if (i === 1 && t > settle) { const o = ramp(t, hatch - 0.6, hatch - 0.1); pose.x = perch.x + 0.1 * o; pose.y = lerp(perch.y, rim - 0.16, o); pose.yaw = -40; }
      if (t > hatch) { pose.nod = 16; pose.jaw = 0.6 * Math.max(0, Math.sin(T * 6 + i * 2)) * during(t % 3, i * 1.4, i * 1.4 + 1.2, 0.2); }
      bird.hold(twig ? 'twig' : null);
      bird.pose(T, pose);
    });
    this.chicks.forEach((chick, i) => {
      const k = pop(t, hatch + i * 0.35, 0.5), sing = Math.max(0, Math.sin(T * 7 + i * 1.7));
      if (k <= 0) { chick.root.visible = false; return; }
      chick.pose(T, { x: nest.x + (i ? 0.085 : -0.085), y: rim - 0.02 - 0.14 * (1 - k) + 0.012 * sing, z: nest.z + 0.1, yaw: i ? -14 : 14, sit: 1, jaw: sing, turn: 12 * Math.sin(T * 1.5 + i * 2), nod: -8 });
    });

    if (t < come) this.enjoy(t, 0.7, W.set(TREE[0], 2.7, -2.2).clone());
    else {
      this.watch(W.set(nest.x + 0.1 * Math.sin(T), nest.y + 0.3, nest.z + 0.5), 0.9 * ramp(t, come, come + 0.3));
      look(girl, this.blink ? 'shut' : 'open', 'laugh');
      spread(girl, 1, 0.5, during(t, come + 0.1, start + 1.6, 0.4), 0.15);
      // Two hands on her cheeks for the little ones, then a wave to them.
      const oh = during(t, hatch + 0.2, hatch + 2.4, 0.4);
      for (const i of [0, 1]) armTo(girl, i, (i ? 1 : -1) * 0.16, 0.42, 0.18, oh);
      if (oh > 0.4) look(girl, 'happy', 'laugh');
      wave(girl, 1, T, ramp(t, hatch + 2.7, hatch + 3.1)); this.hop(hatch + 0.3);
    }
  },

  play_plant(t, T) {
    const { girl, at, stand } = this, plant = at('plant'), water = at('water'), end = 12.3;
    // Bare brown ground. It turns green again from the little tree outwards, a day at a time.
    const bare = '#b98a5c', long = (end - water) / 3, days = [0, 1, 2].map((i) => water + i * long);
    stand.turf.color.set('#86cc66').lerp(TINT.set(bare), ramp(t, 0, 0.45));
    let grow = 0, green = 0;
    days.forEach((d) => { grow += ramp(t, d + long * 0.45, d + long * 0.92) / 3; green += ramp(t, d + long * 0.4, d + long * 0.95) / 3; });
    const spread0 = [0, 0.3, 0.62, 1], g3 = green * 3, gi = Math.min(2, Math.floor(g3)), wide = lerp(spread0[gi], spread0[gi + 1], g3 - gi);
    stand.green.visible = wide > 0.004;
    stand.from(PLANT[0], PLANT[1], wide);
    if (wide > 0.97) stand.turf.color.lerp(TINT.set('#86cc66'), ramp(wide, 0.97, 1));
    this.grass((x, z) => Math.max(1 - ramp(t, 0, 0.4), ramp(wide, 0.86, 1)));

    // A hole, the sapling set in it, the soil patted round it.
    const dig = plant - 0.55, set = plant + 0.45, pat = set + 0.35;
    const down = during(t, dig - 0.3, water - 0.15, 0.3);
    girl.hips.position.y = lerp(girl.leg, 0.15, down); girl.legs.forEach((leg, i) => leg.rotation.set(-1.0 * down, 0, (i ? 1 : -1) * 0.1));
    girl.body.rotation.x += 0.24 * down;
    this.hole.visible = t > dig + 0.1 && t < pat + 0.3; this.hole.position.set(PLANT[0], TOP + 0.005, PLANT[1]);
    const h = ramp(t, dig + 0.1, dig + 0.6); this.hole.scale.set(0.15 * h + 0.001, 1, 0.09 * h + 0.001);
    this.soil.position.set(PLANT[0], TOP, PLANT[1]);
    this.show(this.soil, ramp(t, set + 0.1, pat + 0.2) * (1 - 0.35 * green), 1);
    const digging = during(t, dig - 0.25, set - 0.05, 0.15), beat = Math.sin((t - dig) * 12);
    if (digging > 0) {
      reachFor(girl, 1, W.set(PLANT[0] - 0.12, TOP + 0.2 + 0.05 * beat, PLANT[1] + 0.06), digging);
      placeOf(girl, girl.arms[1].hand, this.trowel.position); this.trowel.rotation.set(0, 0, 0.55 + 0.3 * beat); this.show(this.trowel, digging, 0.95);
      this.scoop.position.set(PLANT[0] - 0.2, TOP + 0.03, PLANT[1] + 0.1); this.show(this.scoop, h, 1.3);
    } else if (t < pat + 0.2 && t > dig) { this.scoop.position.set(PLANT[0] - 0.2, TOP + 0.03, PLANT[1] + 0.1); this.show(this.scoop, 1 - ramp(t, set, pat), 1.3); }
    if (t > set - 0.35) {
      const inn = ramp(t, set - 0.3, set + 0.15);
      this.sapling.group.position.set(lerp(PLANT[0] - 0.16, PLANT[0], inn), lerp(TOP + 0.3, TOP + 0.01, inn), lerp(PLANT[1] + 0.12, PLANT[1], inn));
      this.show(this.sapling.group, pop(t, set - 0.35, 0.25));
      this.sapling.grow(grow);
      this.sapling.group.scale.multiplyScalar(1 + 0.03 * days.reduce((a, d) => a + bump(t, d + long * 0.5, 0.6), 0));
    }
    const patting = during(t, set - 0.3, water - 0.1, 0.15), tap = Math.abs(Math.sin((t - pat) * 9));
    if (patting > 0) { reachFor(girl, 1, W.set(PLANT[0] - 0.13, TOP + 0.1 + 0.05 * tap, PLANT[1] + 0.12), patting); reachFor(girl, 0, W.set(PLANT[0] - 0.2, TOP + 0.1 + 0.05 * (1 - tap), PLANT[1] + 0.16), patting); }
    if (down > 0.3) { gaze(girl, 0.8, -0.8); girl.head.rotation.y += 0.2 * down; girl.head.rotation.x += 0.12 * down; }
    look(girl, this.blink ? 'shut' : 'open', 'laugh');

    // Water every day: the sun goes over three times, and each day she waters it once.
    let pour = 0, dark = 0;
    days.forEach((d, i) => {
      pour = Math.max(pour, during(t, d - 0.05, d + long * 0.5, 0.2));
      const u = (t - d + 0.12) / long;
      if (u > 0 && (u < 1 || i === 2)) {
        // On the third day it stays high and shines.
        const a = Math.PI * (i === 2 ? Math.min(u, 0.52) : u);
        this.setSun(W.set(...spot(884 - Math.cos(a) * 250, 540 - Math.sin(a) * 452, 5.2).toArray()).clone(), i === 2 ? 1 : during(u, 0, 1, 0.1), 1.12);
      }
      if (i) dark = Math.max(dark, during(t, d - long * 0.2, d + long * 0.12, long * 0.15));
    });
    this.night.visible = dark > 0.01 && this.halo.visible; this.night.material.opacity = 0.5 * dark; this.halo.material.opacity = 1 - 0.55 * dark;
    const have = ramp(t, water - 0.35, water - 0.05), last = days[2] + long * 0.62;
    const keep = have * (1 - ramp(t, last, last + 0.4));
    if (keep > 0) {
      armTo(girl, 1, 0.27, lerp(0.22, 0.3, pour), 0.17, keep); armTo(girl, 0, -0.02, lerp(0.1, 0.17, pour), 0.27, keep * 0.8);
      placeOf(girl, girl.arms[1].hand, this.can.position);
      this.can.rotation.set(0, 0.12, -0.62 * pour + 0.05); this.show(this.can, keep, 0.95);
      this.can.position.z += 0.02;
      this.can.updateMatrixWorld(true);
      A.set(...ROSE).applyMatrix4(this.can.matrixWorld);
      this.drops.visible = pour > 0.5;
      for (let i = 0; i < DROPS; i += 1) {
        const u = (T * 1.7 + i / DROPS + rnd(i, 1) * 0.2) % 1, side = (rnd(i, 2) - 0.5) * 0.12;
        V.set(A.x + 0.02 + (0.09 + side) * u, lerp(A.y - 0.01, TOP + 0.02, u * u * 0.75 + u * 0.25), A.z + (rnd(i, 3) - 0.5) * 0.09 * (0.4 + u));
        M.makeScale(1, 1.5, 1).setPosition(V); this.drops.setMatrixAt(i, M);
      }
      this.drops.instanceMatrix.needsUpdate = true;
      gaze(girl, 0.8, -0.5);
    }
    if (t > last) { clap(girl, T, ramp(t, last + 0.2, last + 0.6)); look(girl, (T % 3) < 1.6 ? 'happy' : 'open', 'laugh'); this.watch(W.set(PLANT[0], TOP + 1.3, PLANT[1]), 0.5); this.hop(last + 0.5); }
  },

  play_bye(t, T) {
    const { girl, at } = this, fruit = at('fruit'), shade = at('shade'), air = at('air'), save = at('save');
    const blow = during(t, air - 0.1, save + 0.5, 0.4);
    this.air = lerp(this.air, 1, blow) * 1;
    const order = ['mango', 'banyan', 'banana', 'coconut', 'neem', 'peepal'];
    order.forEach((kind, i) => {
      const hit = kind === 'mango' ? fruit : kind === 'banyan' ? shade : 99;
      const swell = 1 + 0.12 * during(t, hit - 0.05, hit + 1.1, 0.25);
      this.tree(kind, pop(t, 0.05 + i * 0.09, 0.5), GROVE[kind], GROVE[kind][2] * swell);
      this.move(kind, kind === 'mango' ? ramp(t, fruit - 0.15, fruit + 0.3) : 1);
    });
    this.trees.mango.fruits[0].pivot.visible = true;
    if (t > fruit - 0.1) this.trees.mango.fruits.forEach((f) => f.fruit.scale.multiplyScalar(1 + 0.35 * ramp(t, fruit - 0.1, fruit + 0.3)));
    this.setSun(spot(930, 88, 4.4), pop(t, shade - 0.25, 0.4), 0.9);
    this.setShade(GROVE.banyan[0], -2.75, 2.3, 1.1, ramp(t, shade - 0.1, shade + 0.4));

    look(girl, this.blink ? 'shut' : 'open', 'laugh');
    // She shows the mango tree, then the banyan; breathes in with her arms wide; then hugs a trunk, and waves.
    const m = during(t, fruit - 0.3, shade - 0.05, 0.2), b = during(t, shade - 0.15, air - 0.05, 0.2);
    spread(girl, 0, 0.35, m); spread(girl, 1, 0.35, b);
    girl.head.rotation.y += -0.5 * m + 0.5 * b; gaze(girl, b - m, 0.3);
    const breath = during(t, air - 0.1, save + 0.05, 0.4);
    for (const i of [0, 1]) spread(girl, i, 0.3 + 0.1 * breath, breath);
    fill(girl, 0.08 + 0.9 * breath * ramp(t, air, air + 0.9));
    girl.head.rotation.x -= 0.18 * breath;
    if (breath > 0.4) look(girl, 'calm', 'smile');
    // The hug.
    const go = ramp(t, save - 0.05, save + 0.7), hug = ramp(t, save + 0.45, save + 0.9);
    const trunk = GROVE.coconut;
    girl.group.position.x = lerp(girl.group.position.x, trunk[0] - 0.2, go); girl.group.position.z = lerp(girl.group.position.z, trunk[1] + 0.2, go);
    girl.group.rotation.y = lerp(girl.group.rotation.y, 0.85, go);
    if (go > 0 && go < 1) stride(girl, go * 1.3, during(go, 0, 1, 0.2));
    if (hug > 0) {
      const waving = ramp(t, save + 2.0, save + 2.4);
      reachFor(girl, 0, W.set(trunk[0] + 0.07, TOP + 0.4, trunk[1] + 0.13), hug);
      reachFor(girl, 1, W.set(trunk[0] + 0.04, TOP + 0.45, trunk[1] - 0.1), hug);
      look(girl, waving > 0.5 && (T % 3) > 1.4 ? 'open' : 'happy', 'laugh');
      girl.head.rotation.y -= 0.6 * hug; girl.head.rotation.z -= 0.12 * hug + 0.04 * Math.sin(T * 2);
      if (waving > 0) wave(girl, 0, T, waving);
      this.hop(save + 2.1, 0.05);
    }
  },
});
