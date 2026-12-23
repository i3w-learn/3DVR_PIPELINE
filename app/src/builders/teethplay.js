/**
 * "Our teeth" as a little play on one low stand close to the child
 * (tools/build/ourteeth.js).
 *
 *   teethplay   the page (one fresh colour all round; morning and night on
 *               the brushing step), a pale round of light, the stand, and the
 *               players: Toothy the tooth, the big friendly smile, a little
 *               girl and her dentist (teethplay-folk.js, teethplay-things.js)
 *
 * The acts, in step order:
 *
 *   hello    Toothy runs in and waves; the big smile hops in; its teeth sparkle
 *   milk     small milk teeth glow; one wiggles, pops out, Toothy catches it;
 *            a bigger, brighter tooth rises into the gap
 *   front    the front teeth light up; they close on Toothy's apple; the apple
 *            comes away with a clean bite out of it
 *   back     the smile turns; the back teeth light up and grind a piece of
 *            apple into crumbs
 *   brush    the girl brushes; a big 2; a sunny morning, then a moonlit night
 *   updown   Toothy brushes the big smile: up and down, round and round, then
 *            every tooth, each one turning bright
 *   rinse    a glass of water, full cheeks left and right, out into the basin;
 *            then once more
 *   sweets   sweets rain down in heaps beside Toothy; a dark hole; he is sad
 *   fruit    fruit on one side, vegetables on the other, each under its own
 *            name; the sweets are pushed out, he shines again
 *   dentist  the girl opens wide, the dentist looks with a little mirror
 *   bye      brush, food, smile, and everybody waves
 *
 * ## Said and done at the same moment
 *
 * The clips of the four languages say the same things at different seconds.
 * `WHEN` is where each word falls in each clip, read off the clips
 * themselves, and every act goes by it. The names over the steps are the
 * lesson's own objects (`word<act>A`, `word<act>B`, `hindi<act>`), and are
 * brought up here as their word is said.
 *
 * Everything is a sum of the step's own clock (lesson-seconds.js), so every
 * headset shows the same moment and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import './teethplay-cards.js';
import { place } from './terrain.js';
import { armTo, blink, breathe, cheer, clap, gaze, look, made, person, reachFor, rest, sit, stride, toothy, toyPaint, wave } from './teethplay-folk.js';
import {
  BRUSH, appleBit, appleToy, bananaToy, basinToy, brushToy, candyToy, carrotToy, chairToy, cucumberToy, glassToy, lollyToy, mirrorToy,
  moonToy, smileModel, starShape, sunToy, toffeeToy,
} from './teethplay-things.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops up: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
/** A hop: how high, between `at` and `at + long`. */
const hop = (t, at, high, long = 0.45) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * 4 * u * (1 - u); };
const TAU = Math.PI * 2;

const LANGS = ['en', 'hi', 'mr', 'or'];
/** The language the class hears: a headset is only told it by the folder of the clip that is playing. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return Math.max(0, LANGS.indexOf(lang));
}

/** The second each word is said, in English, Hindi, Marathi and Odia. `word` is when the name over the step comes. */
const WHEN = {
  hello: { clinic: [2.5, 1.9, 2.1, 1.5], teeth: [5.1, 6.05, 7.05, 3.4], word: [3.3, 3.0, 3.2, 2.3] },
  milk: { milk: [1.4, 1.5, 1.4, 1.45], falls: [4.5, 6.55, 5.45, 5.2], fresh: [5.5, 8.5, 7.2, 7.6], grows: [6.85, 9.4, 8.3, 9.2], word: [1.4, 1.5, 1.4, 1.45] },
  front: { front: [0.6, 0.6, 0.6, 0.6], cut: [2.85, 3.15, 3.7, 3.9], bite: [3.3, 3.45, 5.0, 5.0], apple: [4.75, 4.6, 6.2, 6.5], word: [0.6, 0.6, 0.6, 0.6] },
  back: { back: [0.7, 0.65, 0.8, 0.6], chew: [3.6, 4.8, 4.8, 4.45], grind: [4.2, 5.6, 6.0, 5.6], word: [0.7, 0.65, 0.8, 0.6] },
  brush: { two: [2.1, 1.2, 0.9, 1.1], morning: [3.2, 3.0, 3.3, 3.2], night: [4.3, 4.1, 4.2, 4.2], word: [0.5, 0.5, 0.4, 0.5] },
  updown: { up: [1.45, 1.95, 2.0, 2.5], round: [2.55, 3.55, 3.1, 3.7], every: [4.45, 5.2, 4.4, 5.0], word: [1.4, 1.8, 1.9, 2.3] },
  rinse: { rinse: [0.95, 1.7, 2.35, 1.85], spit: [3.65, 4.15, 4.75, 4.3], word: [0.8, 1.6, 2.2, 1.7] },
  sweets: { sweets: [1.35, 1.2, 0.6, 0.8], toffees: [1.85, 2.2, 1.55, 1.6], hurt: [2.3, 3.8, 3.3, 3.15], ohno: [3.7, 5.6, 4.3, 4.6], sad: [4.5, 6.45, 5.2, 5.7], word: [1.3, 1.2, 0.6, 0.8] },
  fruit: { fruit: [0.45, 0.3, 0.25, 0.4], veg: [0.95, 0.85, 0.95, 1.05], strong: [2.75, 2.95, 2.45, 2.7], happy: [4.9, 6.0, 6.0, 5.85], word: [0.45, 0.3, 0.25, 0.4] },
  dentist: { dentist: [1.1, 1.4, 1.9, 2.3], open: [3.15, 3.5, 2.95, 5.3], healthy: [4.55, 5.5, 4.35, 7.4], word: [1.1, 1.4, 1.8, 2.2] },
  bye: { brush: [0.4, 0.3, 0.2, 0.4], eat: [1.6, 1.85, 1.35, 2.4], smile: [2.65, 3.15, 2.8, 3.8], bye: [3.3, 4.2, 3.85, 4.65], word: [2.55, 3.1, 2.7, 3.7] },
};

/** Each page: the colour of the wall, and of the round of light on it. */
const PAGES = {
  mint: ['#a5e3d8', '#d9f6ef'],
  morning: ['#ffe7a0', '#fff7da'],
  night: ['#26357f', '#3f52ab'],
};

/** The big smile's place, and Toothy's at the end of each act (x, z, how big). */
const SMILE = { x: -0.6, z: -0.1, s: 1.16 };
const TOOTHY_AT = {
  hello: [1.28, 0.3, 1], milk: [1.2, 0.34, 1], front: [1.46, 0.3, 1], back: [1.32, 0.3, 1], brush: [1.38, 0.24, 1], updown: [1.0, 0.36, 1], rinse: [1.38, 0.24, 1],
  sweets: [-0.42, 0.1, 1.42], fruit: [-0.17, 0.1, 1.34], dentist: [1.38, 0.24, 1], bye: [0.62, 0.24, 1],
};
/** The good food: x, z, how big, how high its middle is over its foot. The fruit is on the left, the vegetables on the right, each pair under its name. */
const FOOD = { apple: [-1.72, 0.08, 1.05, 0.27], banana: [-1.2, 0.3, 0.92, 0], carrot: [1.14, 0.24, 0.98, 0], cucumber: [1.62, 0.1, 1, 0] };

const V = new THREE.Vector3(), W = new THREE.Vector3(), H = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
const M = new THREE.Matrix4(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
const c1 = new THREE.Color(), c2 = new THREE.Color();

let starMap = null;
/** A four-pointed twinkle, drawn once. */
function twinkleMap() {
  if (starMap) return starMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.translate(64, 64);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
  g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(-64, -64, 128, 128);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(0, -60);
  for (const [x, y] of [[60, 0], [0, 60], [-60, 0], [0, -60]]) ctx.quadraticCurveTo(0, 0, x, y);
  ctx.fill();
  starMap = new THREE.CanvasTexture(canvas);
  starMap.colorSpace = THREE.SRGBColorSpace;
  return starMap;
}

let lightMap = null;
/** A soft round of warm light, drawn once. */
function glowMap() {
  if (lightMap) return lightMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d'), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,236,140,1)'); g.addColorStop(0.45, 'rgba(255,236,150,0.75)'); g.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  lightMap = new THREE.CanvasTexture(canvas);
  lightMap.colorSpace = THREE.SRGBColorSpace;
  return lightMap;
}

AFRAME.registerComponent('teethplay', {
  schema: {
    acts: { type: 'string', default: '' },
    /** How tall the stand is: its top is the entity's place. */
    stand: { type: 'number', default: 0.45 },
    wide: { type: 'number', default: 2.05 },
    deep: { type: 'number', default: 0.76 },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    const { stand: S, wide, deep } = this.data;

    this.wall = new THREE.Mesh(new THREE.SphereGeometry(44, 32, 20), new THREE.MeshBasicMaterial({ color: PAGES.mint[0], side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    this.wall.renderOrder = -9; this.wall.frustumCulled = false;
    this.halo = new THREE.Mesh(new THREE.CircleGeometry(1.95, 72), new THREE.MeshBasicMaterial({ color: PAGES.mint[1], fog: false, toneMapped: false }));
    this.halo.position.set(-0.78, 0.95, -1.35);
    for (const m of [this.wall, this.halo]) { m.userData.castShadow = false; m.userData.receiveShadow = false; }
    root.add(this.wall, this.halo);

    const table = made([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.07, 72), matrix: place(0, -0.035, 0, { sx: wide, sz: deep }), color: '#fff4e2' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, S - 0.07, 72, 1, true), matrix: place(0, -0.07 - (S - 0.07) / 2, 0, { sx: wide, sz: deep }), color: '#ff8a6b', shade: [0.86, 1.02] },
    ], toyPaint({ roughness: 0.9 }), false);
    table.userData.receiveShadow = true;
    root.add(table);

    const add = (o) => { root.add(o.group ?? o); return o; };
    this.toothy = add(toothy());
    this.smile = add(smileModel());
    const GIRL = { leg: 0.25, torso: 0.3, head: 0.265, wide: 0.135, arm: 0.36, skin: '#d99a6c', locks: '#2a1710', hair: 'plaits', ribbon: '#ff6f61', nose: '#cf8d5f', seed: 0.4 };
    this.girl = add(person({ ...GIRL, dress: 'frock', top: '#ff9512', trim: '#ffffff', shoe: '#ff6f61' }));
    this.sleepy = add(person({ ...GIRL, dress: 'night', top: '#8f7cf0', bottom: '#8f7cf0', trim: '#e9e4ff', shoe: '#ff9fc0' }));
    this.dentist = add(person({
      leg: 0.42, torso: 0.4, head: 0.25, wide: 0.165, arm: 0.5, dress: 'coat', skin: '#cf9063', locks: '#241410', hair: 'bun', ribbon: '#2bb5a4', nose: '#c08254', seed: 1.7,
      top: '#ffffff', blouse: '#2bb5a4', bottom: '#2a8f9c', shoe: '#5a4a8a', earrings: '#ffcf4a',
    }));

    this.apple = add(appleToy(0.27));
    this.bitten = add(appleToy(0.27, true));
    this.bit = add(appleBit(0.2));
    this.banana = add(bananaToy(0.86)); this.carrot = add(carrotToy(1.0)); this.cucumber = add(cucumberToy(0.86));
    this.brush = add(brushToy());
    this.small = add(brushToy('#ff6f61'));
    this.glass = add(glassToy(0.36));
    this.basin = add(basinToy(0.66, 0.36));
    this.chair = add(chairToy(0.5, 0.62));
    this.mirror = add(mirrorToy(0.082));
    this.sun = add(sunToy(0.27)); this.moon = add(moonToy(0.29));

    // The milk tooth that comes out: the very tooth, in Toothy's hands.
    const gone = this.gone = this.smile.teeth.find((one) => one.row === 'lower' && one.side === 1 && one.k === 0);
    this.loose = add(new THREE.Mesh(gone.mesh.geometry, new THREE.MeshStandardMaterial({ color: '#ffeec2', roughness: 0.3 })));
    this.loose.userData.castShadow = true;

    // The sweets: what each is and where it lies on the stand (x, z, its turn, and how far up when it lies on another).
    this.sweets = [
      { what: candyToy(0.34, '#ff5a4f', '#ffe45e'), lie: [-1.34, 0.42, 0.3], at: 0 },
      { what: candyToy(0.32, '#8b6cf0', '#ffffff'), lie: [0.56, 0.44, -0.35], at: 0.08 },
      { what: lollyToy(0.46, '#ffb02e', '#ff5a4f'), lie: [0.62, 0.0, 0.08], up: true, at: 0.16 },
      { what: lollyToy(0.46, '#8b6cf0', '#ffe45e'), lie: [-1.6, 0.0, -0.08], up: true, at: 0.24 },
      { what: candyToy(0.34, '#ff7ab8', '#ffffff'), lie: [1.32, 0.3, 0.35], at: 0.32 },
      { what: candyToy(0.32, '#23b7d9', '#ffffff'), lie: [-1.72, 0.26, -0.4], at: 0.4 },
      { what: lollyToy(0.42, '#ff5d8f', '#ffffff'), lie: [1.2, 0.02, -0.05], up: true, at: 0.48 },
      { what: toffeeToy(0.34), lie: [0.94, 0.42, 0.25], at: 0, toffee: true },
      { what: toffeeToy(0.34, '#7a4322', '#ff9f43'), lie: [-1.06, 0.3, -0.3], at: 0.12, toffee: true },
      { what: toffeeToy(0.32, '#8a4b22', '#ffc94a'), lie: [0.76, 0.42, -0.1, 0.17], at: 0.3, toffee: true },
      { what: toffeeToy(0.32, '#a8642c', '#ff7a59'), lie: [-1.52, 0.36, 0.15, 0.18], at: 0.4, toffee: true },
      { what: toffeeToy(0.3, '#7a4322', '#ffc94a'), lie: [1.62, 0.2, -0.3], at: 0.5, toffee: true },
    ];
    for (const s of this.sweets) add(s.what);

    /* Many small things drawn as one: foam, crumbs, drops of water. */
    const many = (geometry, material, count) => {
      const m = new THREE.InstancedMesh(geometry, material, count);
      m.frustumCulled = false; m.userData.castShadow = false; m.userData.receiveShadow = false;
      root.add(m); return m;
    };
    this.foam = many(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: '#f2fbff', roughness: 0.25, emissive: '#bfe4f5', emissiveIntensity: 0.18 }), 46);
    this.crumbs = many(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffe9b0', roughness: 0.8 }), 22);
    this.drops = many(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({ color: '#4fbdf5', roughness: 0.15, emissive: '#2f9fe0', emissiveIntensity: 0.25 }), 34);

    // A soft warm light behind the fruit, and one behind the vegetables, as each is named.
    this.glows = [0, 1].map(() => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      m.renderOrder = 1; m.userData.castShadow = false; root.add(m); return m;
    });

    // Twinkles, and small gold stars.
    this.twinkles = Array.from({ length: 22 }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: twinkleMap(), transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
      s.renderOrder = 5; s.userData.castShadow = false; root.add(s); return s;
    });
    this.stars = Array.from({ length: 7 }, () => {
      const m = new THREE.Mesh(starShape(0.075), new THREE.MeshBasicMaterial({ color: '#ffbf1f', fog: false, toneMapped: false, side: THREE.DoubleSide }));
      m.userData.castShadow = false; root.add(m); return m;
    });

    this.props = [this.smile, this.girl, this.sleepy, this.dentist, this.apple, this.bitten, this.bit, this.banana, this.carrot, this.cucumber, this.brush, this.small,
      this.glass, this.basin, this.chair, this.mirror, this.sun, this.moon, this.loose, ...this.sweets.map((s) => s.what)].map((o) => o.group ?? o);
    this.words = new Map();
  },

  /* ------------------------------------------------------- small helpers -- */

  /** A place on something, as the stand has it. */
  on(object, x, y, z, out) {
    object.updateWorldMatrix(true, false);
    return this.root.worldToLocal(object.localToWorld(out.set(x, y, z)));
  },
  /** Put somebody's hand at a place on the stand. */
  reach(who, i, v, much = 1, up = 0) { reachFor(who, i, this.root.localToWorld(H.copy(v)), much, up); },
  /** One twinkle at a place: `size` in metres, 0 for none. */
  twinkle(x, y, z, size, color = '#ffffff', turn = 0) {
    if (size <= 0.004 || this.lit >= this.twinkles.length) return;
    const s = this.twinkles[this.lit]; this.lit += 1;
    s.visible = true; s.position.set(x, y, z); s.scale.setScalar(size); s.material.color.set(color); s.material.rotation = turn;
  },
  /** Stars flying out from a place, `t` seconds after it happened. */
  burst(x, y, z, t, wide = 0.42) {
    if (t < 0 || t > 0.95) return;
    this.stars.forEach((m, i) => {
      const a = (i / this.stars.length) * TAU + 0.3, k = 1 - (1 - t / 0.95) ** 2;
      m.visible = true; m.position.set(x + Math.cos(a) * wide * k, y + Math.sin(a) * wide * k, z);
      m.scale.setScalar(1.3 * Math.sin(Math.PI * Math.min(1, 0.15 + t / 1.1))); m.rotation.z = a + t * 3;
    });
  },
  many(mesh, i, x, y, z, s, sy = s) { M.makeScale(s, sy, s); M.setPosition(x, y, z); mesh.setMatrixAt(i, M); mesh.instanceMatrix.needsUpdate = true; mesh.visible = true; },
  hideMany(mesh) { mesh.visible = false; M.makeScale(0, 0, 0); for (let i = 0; i < mesh.count; i += 1) mesh.setMatrixAt(i, M); mesh.instanceMatrix.needsUpdate = true; },
  show(o, x, y, z, s = 1) { const g = o.group ?? o; g.visible = s > 0.001; g.position.set(x, y, z); g.scale.setScalar(Math.max(0.001, s)); return g; },

  /** The big smile: where, how open, which way. */
  mouth({ x = SMILE.x, y = 0, z = SMILE.z, s = 1, turn = 0, tip = 0, open = 0.5, slide = 0 }) {
    const { smile } = this;
    this.show(smile, x, y, z, SMILE.s * s);
    smile.turn.rotation.y = turn; smile.tip.rotation.x = tip;
    smile.pose({ open, slide });
  },
  /** How one tooth looks: `light` a warm glow (the milk teeth), `shine` white and bright (the ones being taught: the others stay plain white, never dull), `size`. */
  tooth(one, { light = 0, shine = 0, size = 1, tall = size, tint = null }) {
    c1.set(tint ?? '#ffffff');
    if (light) c1.lerp(c2.set('#fff6c4'), light * 0.8);
    one.mat.color.copy(c1);
    one.mat.emissive.set(shine ? '#fff3cf' : '#ffb800'); one.mat.emissiveIntensity = shine ? 0.3 * shine : 0.16 * light;
    one.mesh.scale.set(size, tall, size);
  },
  /** The teeth being taught stand out: bigger and bright white, and a hop of light runs along them again and again. The others stay white and only draw back a little. `turn` is a tooth's place in the run. */
  taught(one, is, light, since, turn, stars = true) {
    if (!is) { this.tooth(one, { size: 1 - 0.07 * light }); return; }
    const u = ((since - turn * 0.13) % 2.6) / 0.55, k = since > turn * 0.13 && u < 1 ? Math.sin(Math.PI * u) : 0;
    this.tooth(one, { shine: light * (0.7 + 0.6 * k), size: 1 + (0.1 + 0.1 * k) * light });
    if (stars && k > 0 && one.row === (one.order % 2 ? 'upper' : 'lower')) { this.on(one.hold, 0, 0.19, 0.13, V); this.twinkle(V.x, V.y, V.z + 0.04, 0.3 * k * light, '#ffffff', since * 2); }
  },
  /** Lay a brush at a place: `handle` the way its handle goes, `inward` the way its bristles point. */
  layBrush(group, at, handle, inward) {
    Z.copy(inward).normalize().negate();
    X.copy(handle).addScaledVector(Z, -handle.dot(Z)).normalize();
    Y.crossVectors(Z, X);
    M.makeBasis(X, Y, Z);
    group.quaternion.setFromRotationMatrix(M);
    group.position.copy(at);
  },

  /** The names: each comes up as its word is said, and stays. */
  names(act, t, w) {
    const up = (key, at) => {
      for (const [i, id] of [`word${key}A`, `word${key}B`, `word${key}C`, `hindi${key}`].entries()) {
        let el = this.words.get(id);
        if (!el) { el = document.getElementById(id); if (el) this.words.set(id, el); }
        if (el) el.object3D.scale.setScalar(Math.max(0.001, pop(t, at + [0, 0.12, 0.24, 0.3][i], 0.4)));
      }
    };
    up(act, w.word);
    if (act === 'fruit') up('veg', w.veg);
    // On the night page the red of the letters is lifted, so it is read on deep blue.
    if (act === 'brush') {
      const paint = this.words.get('wordbrushA')?.components.letter3d?.face;
      if (paint) paint.color.set('#e0301e').lerp(c2.set('#ffc06a'), ramp(t, w.night, w.night + 0.5));
    }
    const two = this.words.get('numTwo') ?? document.getElementById('numTwo');
    if (two && act === 'brush') {
      this.words.set('numTwo', two);
      two.object3D.scale.setScalar(Math.max(0.001, pop(t, w.two, 0.45)));
      this.twoY ??= two.object3D.position.y;
      two.object3D.position.y = this.twoY + hop(t, w.morning, 0.12) + hop(t, w.night + 0.1, 0.12);
    }
  },

  /** The girl's own brush, at her teeth: going to and fro, up and down. Returns nothing; her hand follows. */
  brushing(who, T, much, scale) {
    const at = this.on(who.face.mouthAt, 0.03 * Math.sin(T * 13), 0.018 * Math.sin(T * 6.5), 0.062, V);
    const g = this.small.group;
    this.show(this.small, 0, 0, 0, 0.36 * scale);
    this.small.paste.visible = false;
    who.skull.getWorldQuaternion(QA);
    this.layBrush(g, at, W.set(0.95, -0.3, 0.12).applyQuaternion(QA), B.set(0, 0, -1).applyQuaternion(QA));
    this.on(g, BRUSH.hold * 0.82, 0, 0.02, W);
    this.reach(who, 1, W, much, 0.25);
  },
  /** Soft foam round a mouth. */
  froth(who, T, k, first = 0) {
    if (k <= 0) return;
    for (let i = 0; i < 9; i += 1) {
      const a = Math.PI * (1.05 + 0.11 * i), grow = 0.75 + 0.25 * Math.sin(T * 3 + i * 1.9);
      this.on(who.face.mouthAt, 0.088 * Math.cos(a), 0.02 + 0.058 * Math.sin(a), 0.022, V);
      this.many(this.foam, first + i, V.x, V.y, V.z, (0.022 + 0.012 * ((i * 7) % 3) / 2) * k * grow * 1.5);
    }
  },

  /* --------------------------------------------------------------- play -- */

  tick() {
    for (let o = this.el.object3D; o; o = o.parent) if (!o.visible) return;
    const n = Math.max(0, stepNumber() - 1), act = this.acts[n] ?? 'hello', before = this.acts[n - 1];
    const t = stepSeconds(), T = lessonSeconds(), lang = spoken();
    const w = Object.fromEntries(Object.entries(WHEN[act]).map(([k, v]) => [k, v[lang]]));
    const { toothy: tt, girl, sleepy, dentist, smile } = this;

    /* The page. */
    this.wall.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    let from = 'mint', to = 'mint', k = 1;
    if (act === 'brush') { if (t < w.night) { to = 'morning'; k = ramp(t, w.morning - 0.25, w.morning + 0.3); } else { from = 'morning'; to = 'night'; k = ramp(t, w.night - 0.05, w.night + 0.6); } } else if (before === 'brush') { from = 'night'; k = ramp(t, 0, 0.5); }
    this.wall.material.color.set(PAGES[from][0]).lerp(c1.set(PAGES[to][0]), k);
    this.halo.material.color.set(PAGES[from][1]).lerp(c1.set(PAGES[to][1]), k);

    /* Everything at rest and put away; the act then brings out what it needs. */
    for (const g of this.props) g.visible = false;
    for (const m of this.twinkles) m.visible = false;
    for (const m of this.stars) m.visible = false;
    for (const m of this.glows) m.visible = false;
    for (const m of [this.foam, this.crumbs, this.drops]) if (m.visible) this.hideMany(m);
    this.lit = 0;
    rest(tt); rest(girl); rest(sleepy); rest(dentist);
    girl.group.visible = sleepy.group.visible = dentist.group.visible = false;
    this.brush.paste.visible = true;
    for (const one of smile.teeth) { one.hold.position.copy(one.home); one.mesh.position.set(0, 0, 0); one.mesh.rotation.set(0, 0, 0); one.mesh.visible = true; this.tooth(one, {}); }
    this.names(act, t, w);

    // Toothy goes from where the last act left him to where this one wants him.
    const [x0, z0, s0] = TOOTHY_AT[before] ?? [2.0, 0.1, 1], [x1, z1, s1] = TOOTHY_AT[act];
    const goes = act === 'hello' ? 1.1 : act === 'sweets' || act === 'dentist' || act === 'bye' ? 0.8 : 0.6;
    const g = ramp(t, 0, goes);
    const tx = mix(x0, x1, g), tz = mix(z0, z1, g), ts = mix(s0, s1, g), far = Math.hypot(x1 - x0, z1 - z0);
    const walk = far > 0.03 ? during(t, 0, goes, 0.15) : 0;
    tt.group.position.set(tx, 0, tz); tt.group.scale.setScalar(ts);
    tt.group.rotation.y = -Math.atan2(tx, 2.6 - tz) * 0.8 + (x1 > x0 ? 0.6 : -0.6) * walk;
    breathe(tt, T); stride(tt, far * g * 1.4, walk);
    blink(tt, T, 'smile');
    const stage = this;

    /** What the last act had and this one has not: it hops down and is gone. */
    const leaves = (fn) => { if (t < 0.36) fn(1 - ramp(t, 0, 0.35)); };
    const hers = (who, x, z, s, turn = 0) => { who.group.visible = s > 0.001; who.group.position.set(x, 0, z); who.group.scale.setScalar(Math.max(0.001, s)); who.group.rotation.y = turn; };

    switch (act) {
      case 'hello': {
        const hi = during(t, 0.9, 99, 0.35);
        wave(tt, 1, T, hi); look(tt, 'open', 'laugh');
        tt.hips.position.y += hop(t, 1.15, 0.1) + hop(t, w.teeth, 0.12) + hop(t, w.teeth + 0.6, 0.12);
        // The big smile hops in beside him.
        const c = w.clinic - 0.15, up = pop(t, c, 0.5);
        this.mouth({ s: up, y: hop(t, c, 0.35, 0.55), open: 0.15 + 0.4 * ramp(t, c + 0.5, c + 0.9) + 0.12 * Math.sin(T * 2.2), turn: 0.1 * Math.sin(T * 0.9) });
        if (t > c + 0.6 && t < w.teeth - 0.2) { gaze(tt, -1, 0.1); armTo(tt, 0, -0.72, 0.18, 0.2, during(t, c + 0.5, w.teeth - 0.2)); }
        this.sparkleRow(t, w.teeth - 0.15, 0.11, 1);
        if (t > w.teeth + 1.6) this.sparkleRow((t - w.teeth) % 2.2, 0, 0.09, 0.8);
        break;
      }

      case 'milk': {
        const glow = during(t, w.milk - 0.1, w.milk + 1.4, 0.35), MILK = 0.8;
        const bow = ramp(t, 0, 0.7);
        this.mouth({ open: 0.55 + 0.25 * bow, tip: 0.1 * bow });
        for (const one of smile.teeth) {
          this.tooth(one, { size: mix(1, MILK, ramp(t, 0.1, 0.7)) * (1 + 0.06 * glow * Math.sin(T * 7 + one.order)), light: glow * 0.8, tint: '#fffaf0' });
        }
        const { gone, loose } = this, OUT = w.falls;
        // It wiggles twice, then out it pops, over to Toothy's hands.
        if (t < OUT) gone.mesh.rotation.z = 0.36 * during(t, OUT - 0.95, OUT + 0.3, 0.12) * Math.sin(((t - OUT + 0.95) / 0.475) * TAU);
        const start = this.on(gone.hold, 0, 0, 0, new THREE.Vector3());
        if (t < OUT) { /* still in its place */ } else {
          gone.mesh.visible = false;
          const f = clamp01((t - OUT) / 0.75);
          const hold = W.set(tx - 0.44, 0.34 + 0.02 * Math.sin(T * 3), tz + 0.2);
          this.show(loose, mix(start.x, hold.x, f), mix(start.y, hold.y, f) + 2.0 * f * (1 - f), mix(start.z + 0.1, hold.z, f), SMILE.s * mix(MILK, 0.95, f));
          loose.rotation.set(0.15, 0, -TAU * f * 1.0);
          this.burst(start.x, start.y + 0.1, start.z + 0.18, t - OUT);
          if (f > 0.4) for (const i of [0, 1]) this.reach(tt, i, V.set(hold.x + (i ? 0.14 : -0.14), hold.y + 0.08, hold.z - 0.02), ramp(f, 0.4, 0.95));
          // The new tooth: slowly up out of the gum, bigger and brighter than the rest.
          const up = ramp(t, w.fresh, w.grows + 0.75);
          if (up > 0.001) {
            gone.mesh.visible = true;
            gone.mesh.rotation.z = 0;
            this.tooth(gone, { size: mix(0.75, 1.02, up), tall: mix(0.12, 1.16, up), light: during(t, w.fresh, w.grows + 2.6, 0.5) * 0.35 });
            this.on(gone.hold, 0.05, 0.24 * up, 0.1, V);
            const shine = ramp(t, w.grows + 0.5, w.grows + 0.9);
            this.twinkle(V.x, V.y, V.z + 0.05, shine * (0.32 + 0.1 * Math.sin(T * 5)), '#ffffff', T * 0.6);
            this.twinkle(V.x - 0.17, V.y + 0.1, V.z + 0.05, shine * (0.16 + 0.08 * Math.sin(T * 6 + 2)), '#fff3b0', -T);
            this.twinkle(V.x + 0.12, V.y - 0.12, V.z + 0.05, shine * (0.14 + 0.08 * Math.sin(T * 6 + 4)), '#fff3b0', -T);
          }
        }
        const watch = t > OUT - 1 ? (t > OUT + 0.9 && t < w.fresh ? 0 : 1) : 0;
        gaze(tt, watch ? -1 : -0.3, t > OUT + 0.9 && t < w.fresh ? -1 : 0);
        look(tt, 'open', t > OUT - 1 && t < OUT + 0.6 ? 'oh' : t > OUT ? 'laugh' : 'smile');
        tt.hips.position.y += hop(t, OUT + 0.8, 0.09) + hop(t, w.grows + 0.7, 0.1);
        break;
      }

      case 'front': {
        // The smile keeps its face to the child; Toothy brings the apple to its front teeth.
        const TURN = 0.3, bring = ramp(t, w.cut - 1.15, w.cut - 0.25), away = ramp(t, w.bite + 0.75, w.apple + 0.25);
        const turn = TURN * ramp(t, w.cut - 1.4, w.cut - 0.5), light = during(t, w.front - 0.1, 99, 0.35);
        const shutAt = w.bite + 0.1;
        // Teeth touch the apple at "cut", close at "bite", open again to let it go.
        const wideOpen = 0.45 + 0.75 * ramp(t, w.cut - 1.3, w.cut - 0.5);
        let open = mix(wideOpen, 0.62, ramp(t, w.cut - 0.05, w.cut + 0.2));
        open = mix(open, 0.04, ramp(t, shutAt - 0.05, shutAt + 0.22));
        const after = t - w.apple;
        if (after > 0.2) open = 0.04 + 0.32 * ramp(after, 0.2, 0.6) * (after < 2.6 ? 0.6 + 0.4 * Math.sin(T * 7) : 1);
        this.mouth({ turn, open, tip: 0.05 });
        for (const one of smile.teeth) {
          const f = one.kind === 'cut';
          this.taught(one, f, light, t - w.front, one.order - 2, t < w.cut - 0.7 || away > 0.6); // no twinkle over the apple
        }
        const bitten = t > shutAt + 0.12, A = bitten ? this.bitten : this.apple;
        const lips = this.on(smile.turn, 0, ARCH_MEET - 0.06 + 0.05 * open, 0.5 + 0.15, new THREE.Vector3());
        const inHand = W.set(tx - 0.66, 0.44, tz + 0.24);
        const kIn = bring * (1 - away);
        const s = pop(t, w.cut - 1.7, 0.4) * mix(0.86, 1.05, away);
        const px = mix(inHand.x, lips.x, kIn), py = mix(inHand.y, lips.y, kIn) + 0.06 * Math.sin(Math.PI * away), pz = mix(inHand.z, lips.z, kIn);
        const ap = this.show(A, px, py, pz, s);
        // The bite faces the mouth; when it comes away the apple is turned to show it.
        ap.rotation.set(0.1 * away, mix(Math.PI + TURN, TAU - 0.3, away), 0.12 * away * Math.sin(T * 2.5));
        for (const i of [0, 1]) this.reach(tt, i, V.set(px + 0.27 * s, py - 0.06 + (i ? 0.02 : -0.13), pz + (i ? -0.02 : 0.08)), ramp(t, w.cut - 1.8, w.cut - 1.4), i ? 0.2 : 0);
        gaze(tt, -0.9, 0); look(tt, 'open', bitten ? 'laugh' : 'smile');
        const near = Math.max(0, tx - 0.3 - Math.max(px, -9)) * 0.62;
        tt.group.position.x -= Math.max(0, near - 0.12);
        if (bitten) this.burst(lips.x, lips.y, lips.z + 0.1, t - shutAt - 0.1, 0.3);
        break;
      }

      case 'back': {
        const turn = mix(0.3, 1.08, ramp(t, 0, 0.8)), light = during(t, w.back - 0.1, 99, 0.35);
        const CH = w.chew, begun = t - CH, END = Math.max(w.grind + 3.0, 7.6);
        const munch = during(t, CH, END, 0.25);
        let open = mix(0.36, 0.92, ramp(t, 0.1, 0.8)), slide = 0;
        if (begun > -0.1) {
          const across = ramp(t, w.grind - 0.2, w.grind + 0.2);
          open = mix(open, 0.2 + mix(0.62, 0.34, across) * (0.5 + 0.5 * Math.cos(begun * 7)), munch);
          slide = 0.06 * across * munch * Math.sin(begun * 6.2);
        }
        if (t > END) open = 0.5;
        this.mouth({ turn, open, slide, tip: 0.16 * ramp(t, 0, 0.8), y: 0.13 * ramp(t, 0, 0.8), z: SMILE.z - 0.24 * ramp(t, 0, 0.8), x: SMILE.x + 0.06 });
        for (const one of smile.teeth) {
          const b = one.kind === 'grind';
          this.taught(one, b, light, t - w.back, one.side < 0 ? 4 - one.k : one.k - 1);
        }
        // A piece of the apple between the near back teeth, squashed smaller at every bite.
        const seat = smile.teeth.find((q) => q.row === 'lower' && q.side === -1 && q.k === 3);
        this.on(seat.hold, 0.03, 0.4, 0.03, V);
        const lies = V.clone(), fly = ramp(t, CH - 1.1, CH - 0.3);
        const eaten = ramp(t, w.grind + 0.2, END - 0.8);
        if (t > CH - 1.2 && eaten < 1) {
          const sz = pop(t, CH - 1.2, 0.3) * mix(1.5, 0.5, eaten);
          const b = this.show(this.bit, mix(tx - 0.4, lies.x, fly), mix(0.95, lies.y - 0.02, fly) + 1.0 * fly * (1 - fly), mix(tz + 0.3, lies.z, fly), sz);
          b.scale.y *= mix(1, 0.45 + 0.6 * Math.min(1, open), munch); b.rotation.set(0.2, 0.5 + slide * 5, 0);
        } else this.bit.visible = false;
        for (let i = 0; i < 22; i += 1) {
          const b = w.grind + 0.1 + i * 0.13, u = t - b;
          if (u < 0) continue;
          const a = i * 2.4, r = 0.05 + 0.11 * ((i * 5) % 7) / 7, down = Math.min(1, u / 0.5);
          this.many(this.crumbs, i, lies.x + Math.cos(a) * r * (0.5 + down) * 1.1, lies.y - 0.09 + 0.1 * Math.sin(Math.PI * down) - 0.02 * down, lies.z + 0.05 + Math.abs(Math.sin(a)) * r * 1.1, 0.03 + 0.016 * ((i * 3) % 4) / 3);
        }
        gaze(tt, -0.9, 0.1);
        if (munch > 0.3) { look(tt, 'happy', begun % 0.45 < 0.22 ? 'lips' : 'smile'); tt.body.scale.y *= 1 + 0.02 * Math.sin(begun * 14); } else if (t > END) { look(tt, 'happy', 'laugh'); clap(tt, T, during(t, END, 99, 0.3)); }
        armTo(tt, 0, -0.75, 0.1, 0.25, during(t, w.back, CH - 1.4, 0.3));
        break;
      }

      case 'brush': {
        leaves((q) => { stage.mouth({ s: q, turn: 1.08, open: 0.5 }); });
        const night = t >= w.night + 0.12, who = night ? sleepy : girl;
        const swap = 1 - 0.16 * during(t, w.night - 0.02, w.night + 0.26, 0.13);
        const s = 1.62 * pop(t, 0.05, 0.4) * swap;
        hers(who, -0.52, 0.2, s, 0.12);
        breathe(who, T);
        const YAWN = Math.max(7.6, w.night + 3.2), yawn = during(t, YAWN, YAWN + 1.9, 0.35), done = ramp(t, YAWN - 0.5, YAWN);
        const scrub = night ? ramp(t, w.night + 0.3, w.night + 0.55) * (1 - done) : ramp(t, 0.55, 0.85);
        { this.brushing(who, T, 1, 1.62); this.froth(who, T, night ? scrub * Math.min(1, t - w.night) : Math.min(1, Math.max(0, t - 0.9))); }
        look(who, night ? ((T % 2.6) < 1.5 ? 'open' : 'shut') : 'happy', 'grin');
        who.head.rotation.z += 0.05 * Math.sin(T * 6.5) * scrub;
        if (done > 0) {
          // Clean teeth, a big smile, and then a yawn behind her free hand. The brush stays in the other, held up beside her.
          look(who, yawn > 0.25 ? 'shut' : 'happy', yawn > 0.25 ? 'yawn' : 'laugh');
          who.head.rotation.x -= 0.16 * yawn;
          armTo(who, 0, -0.19, who.torso + 0.52, 0.02, yawn, 0.9);
          const g = this.small.group, from = V.copy(g.position), q0 = new THREE.Quaternion().copy(g.quaternion);
          const was = new THREE.Vector3().copy(from), grip = this.on(who.body, 0.37, 0.17, 0.2, new THREE.Vector3());
          const long = BRUSH.hold * 0.82 * 0.36 * 1.62, lean = W.set(0.3 + 0.04 * Math.sin(T * 2.2), 1, 0.05).normalize();
          const head = new THREE.Vector3().copy(grip).addScaledVector(lean, long);
          this.show(this.small, 0, 0, 0, 0.36 * 1.62);
          this.layBrush(g, head, H.copy(lean).negate(), B.set(-0.7, 0.1, 0.7));
          g.quaternion.slerpQuaternions(q0, new THREE.Quaternion().copy(g.quaternion), done);
          g.position.lerpVectors(was, head, done); g.position.z += 0.25 * Math.sin(Math.PI * done);
          this.on(g, BRUSH.hold * 0.82, 0, 0.02, W); this.reach(who, 1, W, 1, 0.1);
        }
        const day = during(t, w.morning - 0.15, w.night + 0.1, 0.35), dark = ramp(t, w.night, w.night + 0.7);
        this.show(this.sun, -2.2, mix(1.0, 1.55, ramp(t, w.morning - 0.15, w.morning + 0.5)), -0.5, 1.2 * day); this.sun.rays.rotation.z = T * 0.3;
        this.show(this.moon, -2.2, mix(1.0, 1.55, dark), -0.5, 1.2 * dark);
        this.moon.stars.forEach((m, i) => m.scale.setScalar(0.85 + 0.2 * Math.sin(T * 2.6 + i * 1.7)));
        gaze(tt, -0.8, 0.1);
        if (night) look(tt, yawn > 0.3 ? 'shut' : 'open', yawn > 0.3 ? 'yawn' : 'smile'); else look(tt, 'open', 'laugh');
        // "Two times": he holds up both hands, one for each.
        cheer(tt, T * 0.4, during(t, w.two - 0.1, w.two + 1.0, 0.25));
        break;
      }

      case 'updown': {
        leaves((q) => hers(sleepy, -0.52, 0.2, 1.62 * q, 0.12));
        const UP = w.up, RO = w.round, EV = w.every, SWEEP = EV + 0.75, LONG = 3.4;
        const side = during(t, RO - 0.35, EV + 0.35, 0.45);
        // How far the brush has got along the row on "every tooth".
        const along = clamp01((t - SWEEP) / LONG);
        const seen = mix(-0.7, 0.7, along), toBack = ramp(t, RO - 0.35, RO + 0.05), toFront = ramp(t, EV, EV + 0.6);
        // At the end the brush is first lifted (`rise`) and then stood upright (`over`), so its handle never dips to the floor.
        const rise = ramp(t, SWEEP + LONG + 0.1, SWEEP + LONG + 0.6), over = ramp(t, SWEEP + LONG + 0.35, SWEEP + LONG + 1.0);
        // The smile turns under the brush, so that each tooth comes round to Toothy and the brush never leaves his hand.
        const rowTurn = 0.45 - 0.8 * seen * 1.62;
        const turn = mix(mix(-0.92 * side, rowTurn, toFront), 0, over), aside = Math.abs(turn) / 0.92;
        this.mouth({ s: pop(t, 0.05, 0.45), open: 0.2, turn, tip: 0.04 + 0.04 * Math.min(1, aside), y: 0.06 * aside, z: SMILE.z - 0.2 * aside });
        for (const one of smile.teeth) {
          const mine = SWEEP + (LONG * one.order) / 9, clean = ramp(t, mine - 0.1, mine + 0.25);
          const front = one.k < 2 ? ramp(t, UP, UP + 1.6) * 0.45 : one.k > 2 && one.side === 1 ? ramp(t, RO, RO + 1.4) * 0.45 : 0;
          this.tooth(one, { tint: '#ffffff' });
          one.mat.color.set('#ffedb0').lerp(c1.set('#ffffff'), Math.max(front, clean));
          one.mat.emissive.set('#ffffff'); one.mat.emissiveIntensity = 0.12 * clean;
          one.mesh.scale.setScalar(1 + 0.12 * during(t, mine, mine + 0.45, 0.2));
          const tw = Math.sin(Math.PI * clamp01((t - mine - 0.05) / 0.7));
          if (tw > 0 && one.row === (one.order % 2 ? 'upper' : 'lower')) { this.on(one.hold, 0, 0.17, 0.13, V); this.twinkle(V.x, V.y, V.z + 0.04, 0.34 * tw, '#ffffff', t * 2); }
        }
        // Where the brush is: held up to be seen, then on the front teeth, then on the back ones, then along the row.
        const point = (sArc, y, off, out) => {
          const th = sArc; // an angle round the arch
          return stage.on(smile.turn, (0.8 + off) * Math.sin(th), y, (0.52 + off) * Math.cos(th), out);
        };
        const MID = 0.52, OFF = 0.29;
        const upDown = MID + 0.17 * Math.sin((t - UP) * TAU / 0.62), circ = (t - RO) * TAU / 0.72;
        const here = point(0.05, t > UP - 0.1 ? upDown : MID, OFF, new THREE.Vector3());
        const backAt = point(1.13 + 0.16 * Math.cos(circ), MID + 0.14 * Math.sin(circ), OFF, new THREE.Vector3());
        const rowAt = point(seen * 1.62, MID + 0.13 * Math.sin((t - EV) * TAU / 0.5), OFF, new THREE.Vector3());
        const at = here.lerp(backAt, toBack).lerp(rowAt, toFront);
        const angle = mix(mix(0.05, 1.13, toBack), seen * 1.62, toFront) + turn;
        const inward = new THREE.Vector3(-Math.sin(angle), 0.12, -Math.cos(angle) * 1.1);
        // Its handle goes to Toothy: held up to be seen first, and upright beside the clean teeth at the end.
        const shown = new THREE.Vector3(0.1, 1.16, 0.62), lift = ramp(t, UP - 0.75, UP - 0.1), flatK = lift * (1 - over);
        at.lerpVectors(shown, at.clone(), lift).lerp(H.set(0.46, 1.2, 0.56), rise);
        const handle = new THREE.Vector3(mix(1, 0.34, over), mix(mix(-0.88, -0.2, lift), -1, over), 0.1);
        const bg = this.brush.group;
        // Before: the bristles up, with the paste on them. After: the bristles towards the teeth.
        this.layBrush(bg, at, handle, over > 0 ? B.set(-1, -0.2, 0.45) : B.set(0.66, 0.75, 0.3)); QA.copy(bg.quaternion);
        this.layBrush(bg, at, handle, inward); bg.quaternion.slerpQuaternions(QA, QB.copy(bg.quaternion), flatK);
        this.show(this.brush, at.x, at.y, at.z, pop(t, 0.1, 0.4) * 0.86);
        this.brush.paste.visible = flatK < 0.5 && over === 0;
        // Foam where the brush has been.
        const foamy = ramp(t, UP + 0.1, UP + 0.8) * (1 - ramp(t, SWEEP + LONG - 0.2, SWEEP + LONG + 0.6));
        if (foamy > 0) for (let i = 0; i < 46; i += 1) {
          const a = i * 2.399, r = 0.09 + 0.2 * ((i * 13) % 17) / 17, puff = 0.55 + 0.45 * Math.sin(T * 2.6 + i * 1.3);
          V.set(at.x + Math.cos(a) * r * 1.25, at.y + Math.sin(a) * r * 0.85, at.z - 0.13 * Math.cos(angle) + 0.03);
          this.many(this.foam, i, V.x, V.y, V.z, (0.024 + 0.026 * ((i * 7) % 5) / 4) * foamy * (0.7 + 0.3 * puff));
        }
        // Toothy goes with the handle, the end of it always in his near hand (the far one would cross his face).
        this.on(bg, BRUSH.hold * 0.93, 0, 0.02, W);
        tt.group.position.x = W.x + 0.37; tt.group.position.z = Math.max(0.2, W.z - 0.27);
        tt.group.rotation.y = -0.5;
        tt.hips.position.y += hop(t, SWEEP + LONG + 0.9, 0.08) + hop(t, SWEEP + LONG + 1.5, 0.08);
        this.reach(tt, 0, W, 1);
        gaze(tt, -0.6, 0); look(tt, t > SWEEP + LONG ? 'happy' : 'open', 'laugh');
        if (t > SWEEP + LONG + 0.9) this.sparkleRow((t - SWEEP - LONG - 0.9) % 2, 0, 0.06, 0.8);
        break;
      }

      case 'rinse': {
        leaves((q) => { stage.mouth({ s: q, open: 0.2 }); });
        // Twice: once with the words, slowly, and once more in the time that is left.
        const END = 11.0, OUT1 = 1.5, A = w.spit + OUT1 + 0.35, L = END - A;
        const again = t > A, RI = again ? A + 0.27 * L : w.rinse, SP = again ? A + 0.66 * L : w.spit, OUT = again ? 0.27 * L : OUT1;
        hers(girl, -0.72, 0.16, 1.62 * pop(t, 0.02, 0.35), 0.42);
        breathe(girl, T);
        this.show(this.basin, 0.2, 0, 0.3, pop(t, 0.0, 0.35));
        const lean = during(t, SP - 0.45, SP + OUT + 0.35, 0.35), sip = during(t, again ? A + 0.1 : Math.max(0.35, RI - 1.25), RI - 0.02, 0.28), full = during(t, RI - 0.05, SP + 0.05, 0.14);
        girl.body.rotation.x = 0.42 * lean; girl.head.rotation.x = 0.16 * lean - 0.2 * sip; girl.group.rotation.y = 0.42 + 0.5 * lean;
        // The glass in one hand: its rim up to her lower lip, then down again. It hangs below the lips and the hand holds it low, so nose and eyes stay clear.
        const SMALL = 0.76, gl = this.show(this.glass, 0, 0, 0, SMALL * pop(t, 0.02, 0.35));
        gl.rotation.set(-0.34 * sip, girl.group.rotation.y, 0, 'YXZ');
        this.on(girl.body, 0.2, 0.17, 0.3, V); V.y -= 0.12;
        this.on(girl.face.mouthAt, 0, -0.022, 0.012, W);
        W.sub(H.set(0, 0.36, -0.108).multiplyScalar(SMALL).applyQuaternion(gl.quaternion));
        gl.position.copy(V.lerp(W, sip));
        this.glass.water.scale.y = mix(again ? 0.6 : 1, again ? 0.2 : 0.6, ramp(t, RI - 0.8, RI));
        this.on(gl, 0.13, mix(0.16, 0.07, sip), 0, W); this.reach(girl, 1, W, 1, 0);
        look(girl, 'open', 'smile'); gaze(girl, 0.4, 0);
        if (sip > 0.4) look(girl, 'shut', 'lips');
        if (full > 0) {
          // Swish: the water goes from one cheek to the other.
          const sw = Math.sin((t - RI) * TAU / 1.0);
          girl.cheeks.forEach((m, i) => { const q = full * (0.72 + 0.42 * (i ? sw : -sw)); m.visible = q > 0.05; m.scale.setScalar(Math.max(0.01, q)); });
          look(girl, lean > 0.5 ? 'open' : 'happy', 'lips'); girl.head.rotation.z += 0.12 * sw * full * (1 - lean);
        }
        const spit = during(t, SP, SP + OUT, 0.1);
        if (t > SP - 0.02 && lean > 0.02) {
          look(girl, 'happy', spit > 0 ? 'oh' : 'smile');
          this.on(girl.face.mouthAt, 0, 0, 0.03, V);
          const bx = 0.2, by = this.basin.h - 0.06, bz = 0.3;
          for (let i = 0; i < 34; i += 1) {
            const u = ((t - SP) * 2.1 + i / 34) % 1, began = t - u / 2.1;
            if (began < SP || began > SP + OUT) { this.many(this.drops, i, 0, -5, 0, 0.001); continue; }
            this.many(this.drops, i, mix(V.x, bx, u), mix(V.y, by, u * u), mix(V.z, bz, u) + 0.012 * Math.sin(i * 5), 0.03 + 0.016 * u);
          }
        }
        if (again && t > SP + OUT + 0.3) {
          // All clean: a big smile that shines.
          look(girl, 'happy', 'laugh'); girl.body.position.y = 0.03 * Math.abs(Math.sin(T * 3.4));
          this.on(girl.face.mouthAt, 0.05, 0.012, 0.05, V);
          this.twinkle(V.x, V.y, V.z, 0.18 * (0.6 + 0.4 * Math.sin(T * 5)) * ramp(t, SP + OUT + 0.4, SP + OUT + 0.7), '#ffffff', T);
          clap(tt, T, during(t, SP + OUT + 0.4, 99, 0.3));
        }
        this.basin.water.scale.setScalar(1 + 0.03 * Math.sin(T * 6) * spit);
        gaze(tt, -0.9, 0); look(tt, 'open', t > SP ? 'laugh' : 'smile');
        break;
      }

      case 'sweets': {
        leaves((q) => { hers(girl, -0.72, 0.16, 1.62 * q, 0.42); look(girl, 'happy', 'laugh'); stage.show(stage.basin, 0.2, 0, 0.3, q); });
        this.rainSweets(t, w);
        const hurt = ramp(t, w.hurt, w.hurt + 0.6), sad = t > w.sad - 0.15, worry = t > w.ohno - 0.1;
        tt.spot.visible = hurt > 0.01; tt.spot.scale.set(Math.max(0.01, 1.2 * hurt), Math.max(0.01, 1.2 * hurt), 1);
        look(tt, 'open', t < w.sweets + 0.2 ? 'smile' : t < w.hurt ? 'oh' : worry ? 'sad' : 'lips');
        gaze(tt, t < w.hurt ? 0.5 * Math.sin(t * 3) : worry ? 0 : -0.7, t < w.hurt ? 0.9 : worry ? -0.6 : 0.8);
        cheer(tt, T, during(t, w.sweets + 0.1, w.hurt + 0.1, 0.25) * 0.8);
        const ache = during(t, w.ohno - 0.1, 99, 0.45);
        // He holds his cheek, and droops.
        armTo(tt, 0, -0.245, -0.075, 0.285, ache, 0.1);
        armTo(tt, 1, 0.42, -0.36, 0.1, ache);
        tt.body.rotation.z += 0.1 * ache; tt.body.rotation.x += 0.06 * ache; tt.body.position.y -= 0.02 * ache * (1 + Math.sin(T * 2.2)) / 2;
        tt.body.position.x = 0.012 * Math.sin(t * 34) * during(t, w.hurt, w.hurt + 0.7, 0.2);
        if (sad) tt.body.rotation.z += 0.03 * Math.sin(T * 2);
        break;
      }

      case 'fruit': {
        const F = w.fruit - 0.15, G = w.veg - 0.1;
        const foods = [
          [this.apple, FOOD.apple, F], [this.banana, FOOD.banana, F + 0.15], [this.carrot, FOOD.carrot, G], [this.cucumber, FOOD.cucumber, G + 0.15],
        ];
        // The sweets are pushed off as the good food comes.
        this.rainSweets(99, { sweets: 0, toffees: 0 }, t - F + 0.3);
        for (const [i, [what, [x, z, s, base], at]] of foods.entries()) {
          const into = ramp(t, at, at + 0.55), dance = ramp(t, at + 0.55, at + 0.9);
          const beat = T * 4.6 + i * 0.9;
          const g = this.show(what, x + (x < 0 ? -1 : 1) * 0.75 * (1 - into), base * s + 0.32 * 4 * into * (1 - into) * 0.6 + 0.07 * Math.abs(Math.sin(beat)) * dance, z, s * pop(t, at, 0.35));
          g.rotation.set(0, 0, 0.13 * Math.sin(beat) * dance + (i === 1 ? -0.1 : 0));
        }
        // Each pair lights up at its own name: first the fruit, then the vegetables, then both softly.
        for (const [i, [x, at, end]] of [[-1.7, w.fruit, w.veg + 0.15], [1.6, w.veg, w.strong]].entries()) {
          const k = ramp(t, at - 0.1, at + 0.25) * mix(1, 0.5, ramp(t, end, end + 0.6)), m = this.glows[i];
          m.visible = k > 0.01; m.position.set(x, 0.46, -0.25); m.scale.set(1.75, 1.7, 1); m.material.opacity = k;
        }
        const strong = w.strong, heal = ramp(t, F + 0.8, strong + 0.35);
        tt.spot.visible = heal < 0.99; tt.spot.scale.set(1.2 * (1 - heal) + 0.01, 1.2 * (1 - heal) + 0.01, 1);
        const happy = w.happy;
        look(tt, t > happy ? 'happy' : 'open', t < F + 0.5 ? 'sad' : t < strong - 0.2 ? 'smile' : t < happy ? 'smile' : 'laugh');
        if (t < F + 1.0) armTo(tt, 0, -0.245, -0.075, 0.285, 1 - ramp(t, F + 0.5, F + 1.0), 0.1);
        gaze(tt, t < strong ? Math.sin(t * 3) * 0.9 : 0, 0);
        // Strong arms: up, bent, and squeezed.
        const flex = during(t, strong - 0.25, happy - 0.1, 0.35), squeeze = 0.5 + 0.5 * Math.sin((t - strong) * 7);
        for (const i of [0, 1]) {
          const sgn = i ? 1 : -1;
          armTo(tt, i, sgn * (0.52 - 0.04 * squeeze), 0.3 - 0.04 * squeeze, 0.16, flex, 0.35);
          tt.muscles[i].visible = flex > 0.5; tt.muscles[i].scale.setScalar(0.85 + 0.4 * squeeze);
        }
        const jump = Math.max(0, t - happy);
        // Both arms up, but not into the names beside him.
        const up = during(t, happy - 0.15, 99, 0.45);
        for (const i of [0, 1]) armTo(tt, i, (i ? 1 : -1) * (0.44 + 0.03 * Math.sin(T * 8 + i)), 0.4, 0.08, up);
        tt.hips.position.y += 0.19 * Math.abs(Math.sin(jump * 5.2)) * (jump < 3.0 ? 1 : 0.35);
        const glow = ramp(t, strong, strong + 0.4);
        for (const [i, [x, y, s]] of [[-0.44, 0.52, 0.3], [0.4, 0.6, 0.26], [0.5, -0.12, 0.2], [-0.5, -0.05, 0.2]].entries()) {
          this.on(tt.body, x, y, 0.2, V); this.twinkle(V.x, V.y, V.z, glow * s * (0.75 + 0.45 * Math.sin(T * 5 + i * 1.8)), '#ffffff', T * 0.5);
        }
        break;
      }

      case 'dentist': {
        leaves((q) => { for (const [key, [x, z, s, y]] of Object.entries(FOOD)) stage.show(stage[key], x, y * s, z, q * s).rotation.set(0, 0, 0); });
        const SC = 1.42, CX = -0.12, CZ = 0.02, open = during(t, w.open - 0.1, w.healthy - 0.1, 0.12), well = ramp(t, w.healthy - 0.15, w.healthy + 0.25);
        const ch = this.show(this.chair, CX, 0, CZ, pop(t, 0.1, 0.4)); ch.rotation.y = -0.05;
        hers(girl, CX, CZ + 0.04, SC * pop(t, 0.2, 0.4), -0.05);
        // Sat on the seat, her legs hanging and swinging a little.
        girl.hips.position.y = 0.5 / SC + 0.05;
        sit(girl, T);
        breathe(girl, T);
        armTo(girl, 0, -0.2, 0.06, 0.18, 1); armTo(girl, 1, 0.2, 0.06, 0.18, 1);
        blink(girl, T, 'smile'); gaze(girl, -0.5, 0.1);
        if (open > 0.3) { look(girl, 'open', 'wide'); girl.head.rotation.x -= 0.14 * open; gaze(girl, -0.2, 0.5); }
        if (well > 0) { look(girl, 'happy', 'laugh'); girl.body.position.y += 0.02 * Math.abs(Math.sin(T * 4)); }
        // The dentist comes in beside her.
        const come = ramp(t, w.dentist - 0.8, w.dentist + 0.1), dx = mix(-1.95, -1.16, come);
        hers(dentist, dx, -0.12, 1.42 * ramp(t, w.dentist - 0.85, w.dentist - 0.5), mix(0.9, 0.42, come));
        breathe(dentist, T); stride(dentist, come * 1.5, during(t, w.dentist - 0.8, w.dentist + 0.1, 0.15));
        blink(dentist, T, 'smile');
        const hello = during(t, w.dentist + 0.1, w.open - 0.7, 0.3);
        wave(dentist, 0, T, hello); if (hello > 0.3) look(dentist, 'open', 'laugh');
        const bend = during(t, w.open - 0.4, w.healthy + 0.0, 0.4);
        dentist.body.rotation.x += 0.12 * bend; dentist.head.rotation.y += 0.2 * bend; dentist.head.rotation.x += 0.14 * bend;
        gaze(dentist, 0.9 * bend, -0.4 * bend);
        // The little mirror, held beside the open mouth and never over it.
        const m = this.show(this.mirror, 0, 0, 0, 1.15 * ramp(t, w.dentist - 0.3, w.dentist));
        this.on(dentist.body, 0.3, 0.3, 0.3, W);
        this.on(girl.face.mouthAt, -0.155 + 0.03 * Math.sin(t * 3), -0.015 + 0.025 * Math.cos(t * 3), 0.1, V);
        W.lerp(V, bend); m.position.copy(W); m.rotation.set(0, 0.35 * bend, mix(0.15, -1.0, bend));
        this.on(m, 0, -0.3, 0, W); this.reach(dentist, 1, W, come);
        // "Your teeth are healthy": thumbs up, and her teeth shine.
        if (well > 0) {
          look(dentist, 'happy', 'laugh');
          armTo(dentist, 0, -0.36, 0.22, 0.3, well);
          dentist.group.updateWorldMatrix(true, true);
          dentist.arms[0].hand.getWorldPosition(V); dentist.body.worldToLocal(V);
          dentist.thumb.visible = true; dentist.thumb.position.copy(V); dentist.thumb.scale.setScalar(1.1 + 0.3 * well + 0.08 * Math.sin(T * 6)); dentist.thumb.rotation.set(-0.1, 0, 0.05);
          for (const [i, [x, y, s]] of [[-0.055, 0.012, 0.17], [0.06, 0.014, 0.15], [0.005, 0.01, 0.12]].entries()) { this.on(girl.face.mouthAt, x, y, 0.05, V); this.twinkle(V.x, V.y, V.z, s * well * (0.6 + 0.5 * Math.sin(T * 5.5 + i * 2.1)), '#ffffff', T * 0.8); }
        }
        gaze(tt, -0.9, 0); look(tt, well > 0 ? 'happy' : 'open', well > 0 ? 'laugh' : 'smile'); cheer(tt, T, during(t, w.healthy + 0.1, 99, 0.3));
        tt.hips.position.y += 0.07 * Math.abs(Math.sin(T * 4.4)) * well;
        break;
      }

      case 'bye':
      default: {
        leaves((q) => { stage.show(stage.chair, -0.12, 0, 0.02, q); });
        const smileNow = t > w.smile - 0.1, byeNow = during(t, w.bye - 0.15, 99, 0.3), go = ramp(t, 0, 0.6);
        hers(girl, mix(-0.12, -0.66, go), mix(0.06, 0.26, go), mix(1.42, 1.22, go), 0.1);
        hers(dentist, mix(-1.16, -1.92, go), mix(-0.12, -0.05, go), mix(1.42, 1.34, go), mix(0.42, 0.3, go));
        if (go < 0.35) sit(girl, T);
        for (const [who, i] of [[girl, 0], [dentist, 0]]) {
          breathe(who, T); blink(who, T, 'smile');
          if (smileNow) look(who, 'happy', 'laugh');
          wave(who, i, T + who.seed, byeNow);
          who.body.position.y += 0.03 * Math.abs(Math.sin(T * 4 + who.seed)) * (smileNow ? 1 : 0);
        }
        girl.hips.position.y = mix(0.5 / 1.42 + 0.05, girl.leg, go);
        if (t < w.smile) { gaze(girl, 0.9, 0.1); gaze(dentist, 0.9, 0); }
        // Toothy holds the brush up like a flag.
        look(tt, 'open', t < w.smile - 0.1 ? 'smile' : 'laugh'); if (smileNow && (t < w.bye + 0.6 || T % 3 < 1.6)) look(tt, 'happy', 'laugh');
        this.on(tt.body, 0.5, -0.17 + 0.05 * during(t, w.brush, w.brush + 0.7), 0.26, V);
        const b = this.show(this.brush, 0, 0, 0, 0.52 * pop(t, w.brush - 0.2, 0.35));
        this.layBrush(b, W.set(V.x + 0.1, V.y + 0.47, V.z), H.set(-0.13 + 0.05 * Math.sin(T * 3), -1, 0), B.set(-1, 0.1, 0.35));
        this.on(b, 0.86, 0, 0.02, W); this.reach(tt, 1, W, ramp(t, w.brush - 0.25, w.brush + 0.1), 0.1);
        wave(tt, 0, T, byeNow);
        tt.hips.position.y += hop(t, w.brush, 0.1) + 0.06 * Math.abs(Math.sin(T * 4.2)) * byeNow;
        // Good food hops in beside him.
        for (const [i, [what, x, z, s, base]] of [[this.apple, 1.52, 0.3, 0.8, 0.27], [this.carrot, 1.88, 0.12, 0.86, 0]].entries()) {
          const at = w.eat - 0.15 + i * 0.28, into = ramp(t, at, at + 0.5), dance = ramp(t, at + 0.5, at + 0.8);
          const g2 = this.show(what, x + 0.5 * (1 - into), base * s + 1.0 * into * (1 - into) + 0.06 * Math.abs(Math.sin(T * 4.4 + i)) * dance, z, s * pop(t, at, 0.3));
          g2.rotation.set(0, 0, 0.12 * Math.sin(T * 4.4 + i) * dance);
        }
        if (smileNow) {
          for (const [who, s] of [[girl, 0.17], [dentist, 0.15], [tt, 0.18]]) { this.on(who.face.mouthAt, 0.05, 0.014, 0.05, V); this.twinkle(V.x, V.y, V.z, s * ramp(t, w.smile, w.smile + 0.3) * (0.55 + 0.5 * Math.sin(T * 5 + who.seed * 3)), '#ffffff', T * 0.8); }
        }
        break;
      }
    }
  },

  /** The big smile's teeth twinkle, one after another from the left. */
  sparkleRow(t, at, every, size) {
    for (const one of this.smile.teeth) {
      const u = (t - at - one.order * every) / 0.6;
      if (u <= 0 || u >= 1) continue;
      const k = Math.sin(Math.PI * u);
      one.mesh.scale.setScalar(1 + 0.12 * k);
      if (one.row !== (one.order % 2 ? 'upper' : 'lower')) continue;
      this.on(one.hold, 0, 0.17, 0.12, V);
      this.twinkle(V.x, V.y, V.z + 0.04, 0.36 * k * size, '#ffffff', u * 2);
    }
  },

  /** The sweets: they fall, and lie on the stand on both sides of Toothy, never on him. `off` seconds after they are pushed away. */
  rainSweets(t, w, off = -1) {
    this.sweets.forEach((s, i) => {
      const at = (s.toffee ? w.toffees : w.sweets) - 0.25 + s.at, u = clamp01((t - at) / 0.55);
      if (u <= 0) return;
      const [x0, z, turn, up = 0] = s.lie, rests = s.up ? 0.54 : 0.12 + up;
      let x = x0, y = mix(2.5, rests, u * u) + (t < 90 ? hop(t, at + 0.55, 0.09, 0.3) : 0), size = 1, spin = (1 - u) * 5 * (i % 2 ? 1 : -1);
      if (off > 0) {
        // Pushed: over the edge to its own side, getting smaller.
        const k = clamp01((off - i * 0.03) / 0.7), way = x0 < -0.45 ? -1 : 1;
        x += way * 1.3 * k; y += 0.5 * k * (1 - k) * 4 - 0.5 * k * k; size = 1 - k * k; spin += way * -5 * k;
      }
      if (size <= 0.01) return;
      this.show(s.what, x, y, z, size); s.what.rotation.set(0, 0.15, turn + spin);
    });
  },

  remove() {
    this.root.traverse((o) => { o.geometry?.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});

/** Where the two rows of the big smile meet, over its foot. */
const ARCH_MEET = 0.5;
