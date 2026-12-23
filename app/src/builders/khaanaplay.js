/**
 * "Top, middle and bottom; before, after, between" as a small play on one
 * low stand (tools/build/topmiddle.js, page app/stages/khaanapage.json).
 *
 *   khaanaplay   a shoe rack of three shelves, a ginger cat, a pair of
 *                chappals and a pair of shoes; then three little boats with
 *                4, 5 and 6 on their sails; and one built girl who tidies
 *                the rack, thinks, and points
 *
 *   hello    the three shelves light, one by one, as they are named
 *   top      the cat jumps up on the top shelf
 *   middle   the chappals go from the girl's hands to the middle shelf
 *   bottom   the shoes go to the bottom shelf
 *   all      each lights and hops again on its own shelf
 *   boats    the water rises, and on it three boats, 4 first, then 5, then 6; each is counted
 *   before   five lights; who is before it? four, on its left
 *   after    five lights; who is after it? six, on its right
 *   between  four and six light; five stands up between them
 *   bye      the rack and the boats together, all six words once more
 *
 * The board of every shelf is painted in the colour its word is written in,
 * and the word stands right beside its own shelf. BEFORE, AFTER and BETWEEN
 * come in on the middle of the front of the water as the question says them,
 * and give nothing away; with the answer they slide to under its boat.
 *
 * The four languages say each word at a different moment, so WHEN is in
 * `CUES`, read off the clips. If a clip is recorded again, change its row.
 *
 * Everything is a pure sum of the step's own clock (lesson-seconds.js): every
 * headset shows the same moment, and Pause holds it.
 */

import { loadOutlines, shapesFor } from './letter3d.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { armTo, blink, breathe, cheer, clap, faceTo, gaze, look, person, reachFor, rest, stride, unmake, wave } from './khaana-folk.js';
import { RACK, SAIL, makeBoat, makeCat, makeChappals, makeRack, makeShoes, poseCat, rounded, stuff } from './khaana-things.js';
import { mergeParts, place } from './terrain.js';

/* ---------------------------------------------------------------- when -- */

/**
 * Seconds into each step at which a word is said.
 * `word`: the position word, each time it is said. `jump`: "jumps up".
 * `go`: the thing leaves her hands, to land as its shelf is named.
 * In the questions: `ref` is [boat, second] for the numbers of the question
 * and of the answer's sentence, `ans` the answer, each time it is said.
 */
const CUES = {
  en: {
    hello: { words: [2.45, 3.04, 3.6], end: 4.4 },
    top: { jump: 0.85, word: [3.0, 4.0] }, middle: { go: 1.15, word: [1.68, 3.0] }, bottom: { go: 0.85, word: [1.38, 2.76] },
    all: { thing: [0.44, 2.2, 4.0], word: [1.2, 3.1, 4.95] },
    boats: { count: [3.24, 3.76, 4.5] },
    before: { word: [1.52, 3.95], ref: [[5, 1.88], [5, 4.32]], ans: [2.6, 3.16] },
    after: { word: [1.35, 4.0], ref: [[5, 1.8], [5, 4.4]], ans: [2.45, 3.3] },
    between: { word: [1.2, 4.4], ref: [[4, 1.7], [6, 2.2]], ans: [3.12, 3.84] },
    bye: { shelf: [2.6, 3.08, 3.5], sea: [4.32, 4.84, 5.15], done: 5.9 },
  },
  hi: {
    hello: { words: [2.1, 2.68, 3.28], end: 4.2 },
    top: { jump: 0.6, word: [2.8, 5.0] }, middle: { go: 0.5, word: [0.95, 2.72] }, bottom: { go: 0.5, word: [0.95, 2.88] },
    all: { thing: [0.28, 1.44, 3.36], word: [0.6, 1.95, 3.7] },
    boats: { count: [3.08, 3.72, 4.32] },
    before: { word: [0.6, 4.75], ref: [[5, 0.28], [5, 4.36]], ans: [3.08, 3.72] },
    after: { word: [0.65, 5.15], ref: [[5, 0.28], [5, 4.8]], ans: [3.28, 4.0] },
    between: { word: [1.08, 4.75], ref: [[4, 0.28], [6, 0.72]], ans: [3.88, 4.48] },
    bye: { shelf: [1.56, 2.16, 2.84], sea: [3.88, 4.48, 5.08], done: 5.8 },
  },
  mr: {
    hello: { words: [2.6, 3.0, 3.72], end: 4.9 },
    top: { jump: 0.7, word: [3.6, 5.32] }, middle: { go: 0.3, word: [0.75, 3.12] }, bottom: { go: 0.55, word: [1.05, 2.6] },
    all: { thing: [0.2, 1.64, 3.5], word: [0.7, 2.1, 3.85] },
    boats: { count: [2.92, 3.48, 4.4] },
    before: { word: [0.62, 4.4], ref: [[5, 0.22], [5, 4.04]], ans: [2.84, 3.68] },
    after: { word: [0.75, 5.4], ref: [[5, 0.32], [5, 5.1]], ans: [3.65, 4.7] },
    between: { word: [1.4, 4.65], ref: [[4, 0.24], [6, 0.9]], ans: [3.48, 4.28] },
    bye: { shelf: [1.84, 2.56, 3.48], sea: [4.44, 4.85, 5.25], done: 5.9 },
  },
  or: {
    hello: { words: [3.2, 3.75, 4.6], end: 5.9 },
    top: { jump: 0.9, word: [3.5, 5.4] }, middle: { go: 0.3, word: [0.75, 2.68] }, bottom: { go: 0.65, word: [1.15, 3.16] },
    all: { thing: [0.32, 2.08, 3.84], word: [1.0, 2.5, 4.2] },
    boats: { count: [4.08, 4.5, 5.0] },
    before: { word: [0.64, 4.15], ref: [[5, 0.32], [5, 3.76]], ans: [2.88, 3.35] },
    after: { word: [0.68, 4.0], ref: [[5, 0.32], [5, 3.6]], ans: [2.4, 3.24] },
    between: { word: [1.4, 5.3], ref: [[4, 0.32], [6, 0.95]], ans: [4.4, 4.96] },
    bye: { shelf: [1.98, 2.76, 3.48], sea: [4.24, 4.76, 5.24], done: 6.2 },
  },
};

/** The language the class is hearing: the folder of the clip the narrator is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

/* --------------------------------------------------------------- where -- */

const FLOOR = 0.1;
/** Where a thing must stand to be seen `px` pixels right of the middle in the flat teacher view, `far` metres off. */
const X = (px, far) => (px * far) / 437;

const BASE = { x: X(-72, 2.6), z: -2.62 };
const HOME = { x: X(-332, 2.55), z: -2.55 };
const GIRL = 1.22;
/** The cat: her size, and where she sits before she jumps (from the rack's own foot). */
const CAT = { tall: 1.0, wait: [1.34, 0, -0.02] };
/** The water: a long low tank; from its own middle, on the floor. */
const SEA = { x: X(92, 2.85), z: -2.86, wide: 3.84, deep: 0.92, high: 0.5, gap: 1.24 };
const NAMES = ['top', 'middle', 'bottom'], ORDER = ['before', 'after', 'between'];
const INK = { top: '#e0402f', middle: '#1f6fd0', bottom: '#2c9440', before: '#7a3cc8', after: '#c81f72', between: '#d05a08' };
const NAVY = new THREE.Color('#24346b');
/** Which boat a word stands under. */
const UNDER = { before: 4, after: 6, between: 5 };
const LETTERS = 0.2, HINDI = 0.15;
/** Where the names beside the shelves begin, all three on one line down the page. */
const COLUMN = X(112, 2.4);

/* ---------------------------------------------------------------- sums -- */

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
const ramp = (t, from, to) => smooth((t - from) / Math.max(1e-4, to - from));
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const pop = (t, at = 0, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : (0.2 + 0.8 * smooth(u)) * (1 + 0.16 * Math.sin(Math.PI * u)); };
const hop = (t, at, high = 0.08, long = 0.5) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * Math.sin(Math.PI * u); };
const hops = (t, list, high, long) => list.reduce((sum, at) => sum + hop(t, at, high, long), 0);
const lights = (t, list, long = 0.9) => list.reduce((most, at) => Math.max(most, during(t, at - 0.06, at + long, 0.16)), 0);

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
function put(thing, x, y, z, k = 1) {
  thing.visible = k > 0.004;
  thing.position.set(x, y, z);
  thing.scale.setScalar(Math.max(0.001, k));
}
const quiet = (mesh) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return mesh; };

/* --------------------------------------------------------------- words -- */

/** Solid letters, `high` metres tall, on their foot and centred. */
function solid(font, text, high, material, deep = 0.07) {
  const shapes = [];
  let pen = 0;
  for (const char of text) {
    const glyph = font.glyphs[char];
    if (!glyph) { console.warn(`[khaanaplay] no outline for "${char}"`); continue; }
    shapes.push(...shapesFor(glyph, font.unitsPerEm, pen));
    pen += glyph.advance + 0.05 * font.unitsPerEm;
  }
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: deep, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 6 });
  geometry.computeBoundingBox();
  const box = geometry.boundingBox, em = high / 0.714;
  geometry.translate(-(box.min.x + box.max.x) / 2, 0, 0);
  geometry.scale(em, em, em);
  return quiet(new THREE.Mesh(geometry, material));
}
const inks = (color) => [
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, emissive: color, emissiveIntensity: 0.06 }),
  new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.6), roughness: 0.65 }),
];

let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('KhaanaHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
  .then((f) => { document.fonts.add(f); }).catch((e) => console.error('[khaanaplay] could not load the Hindi letters', e)));

/** A Hindi word written straight on the page, joined by the browser. Its place is the middle of its top line; `tall` is the body of a letter. */
function hindi(text, tall, color) {
  const group = new THREE.Group();
  loadHindi().then(() => {
    const SIZE = 160, PAD = 44, canvas = document.createElement('canvas'), c = canvas.getContext('2d'), font = `${SIZE}px KhaanaHindi, sans-serif`;
    c.font = font;
    canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    c.font = font; c.fillStyle = c.strokeStyle = color; c.lineWidth = 5; c.lineJoin = 'round';
    c.fillText(text, PAD, SIZE * 1.25); c.strokeText(text, PAD, SIZE * 1.25);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const metre = tall / (SIZE * 0.62);
    const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(canvas.width * metre, canvas.height * metre), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
    // The head line of the letters is 0.62 of their size above the line they stand on.
    mesh.position.y = -(canvas.height / 2 - (SIZE * 1.25 - SIZE * 0.62)) * metre;
    mesh.renderOrder = 6;
    group.add(mesh);
  });
  return group;
}
/** An English word over its Hindi. Its place is the foot of the English letters. */
function word(font, en, hi, color) {
  const g = new THREE.Group(), under = hindi(hi, HINDI, new THREE.Color(color).multiplyScalar(0.8).getStyle());
  const over = solid(font, en, LETTERS, inks(color));
  over.geometry.computeBoundingBox();
  g.userData.wide = over.geometry.boundingBox.max.x * 2;
  under.position.set(0, -0.092, 0.03);
  g.add(over, under);
  return g;
}

/* ------------------------------------------------------------- the set -- */

function painted(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
let softMap = null;
function glow() {
  softMap ??= painted(128, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
  });
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: softMap, color: '#ffd23f', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })));
  s.visible = false;
  return s;
}

/** A board of water with a wavy top edge, `wide` metres, its waves standing on y = 0. */
function waves(wide, high, color, count) {
  const s = new THREE.Shape(), step = wide / count;
  s.moveTo(-wide / 2, -0.04); s.lineTo(wide / 2, -0.04);
  for (let i = 0; i < count; i += 1) { const x = wide / 2 - i * step; if (!i) s.lineTo(x, high * 0.5); s.bezierCurveTo(x - step * 0.3, high * 0.42, x - step * 0.3, high, x - step * 0.5, high); s.bezierCurveTo(x - step * 0.7, high, x - step * 0.7, high * 0.42, x - step, high * 0.5); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 5 });
  return quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.15 })));
}

function makeSea() {
  const g = new THREE.Group(), { wide: W, deep: D, high: H } = SEA;
  const tank = new THREE.Mesh(mergeParts([
    { geometry: rounded(W, D, 0.16, H, 0.02), matrix: place(0, H / 2, 0, { rx: Math.PI / 2 }), color: '#a9def6', shade: [1, 1] },
    { geometry: rounded(W - 0.1, D - 0.1, 0.13, 0.02, 0.004), matrix: place(0, H + 0.008, 0, { rx: Math.PI / 2 }), color: '#3ea6e2', shade: [1, 1] },
  ]), stuff({ roughness: 0.85 }));
  tank.userData.castShadow = true; tank.userData.receiveShadow = true;
  const front = waves(W - 0.3, 0.17, '#1f86d0', 13), back = waves(W - 0.34, 0.2, '#74c4f0', 11);
  front.position.set(0, H + 0.01, D / 2 - 0.12); back.position.set(0, H + 0.01, -0.34);
  g.add(tank, front, back);
  return { group: g, tank, front, back };
}

/* ------------------------------------------------------------ the play -- */

const FOLK = {
  leg: 0.27, torso: 0.31, head: 0.19, wide: 0.105, arm: 0.36, dress: 'frock', hair: 'plaits',
  skin: '#dfa97c', locks: '#2a1710', top: '#ef4f8f', trim: '#ffffff', ribbon: '#ffc93a', shoe: '#7a3cc8', seed: 0.4,
};

AFRAME.registerComponent('khaanaplay', {
  schema: {
    /** What happens on each step, in step order. */
    acts: { type: 'string', default: '' },
    /** `key:ENGLISH:हिन्दी`, `|` between them. */
    words: { type: 'string', default: '' },
  },

  init() {
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);

    const disc = quiet(new THREE.Mesh(new THREE.CircleGeometry(2.72, 72), new THREE.MeshBasicMaterial({ color: '#f2faff', toneMapped: false, fog: false })));
    disc.position.set(0, 1.62, -4.4);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.02, FLOOR, 72), new THREE.MeshStandardMaterial({ color: '#ffe9c2', roughness: 0.95 }));
    stand.scale.set(3.5, 1, 1.15); stand.position.set(0, FLOOR / 2, -2.75);
    stand.userData.castShadow = false; stand.userData.receiveShadow = true;
    root.add(disc, stand);

    this.rack = makeRack(INK);
    this.cat = makeCat();
    this.chappals = makeChappals();
    this.shoes = makeShoes();
    this.glows = Array.from({ length: 3 }, glow);
    this.rack.group.add(this.cat.root, this.chappals, this.shoes);

    this.sea = makeSea();
    this.boats = [4, 5, 6].map((n) => makeBoat(n));
    this.boats.forEach((b) => this.sea.group.add(b.group));

    this.ink = { skin: stuff({ roughness: 0.9 }), face: stuff({ roughness: 0.9 }) };
    this.kid = person(FOLK, this.ink);
    root.add(this.rack.group, this.sea.group, this.kid.group, ...this.glows);

    this.words = {};
    loadOutlines().then((font) => {
      for (const one of this.data.words.split('|')) {
        const [key, en, hi] = one.split(':');
        this.words[key] = word(font, en, hi, INK[key]);
        this.words[key].visible = false;
        root.add(this.words[key]);
      }
      for (const b of this.boats) {
        b.ink = inks('#ffffff');
        b.digit = solid(font, String(b.number), SAIL.number, b.ink, 0.05);
        // It turns and grows about its own middle.
        b.digit.geometry.translate(0, -SAIL.number / 2, 0);
        b.digit.position.set(0, SAIL.y, 0.028);
        b.group.add(b.digit);
      }
      this.el.emit('model-loaded', { format: 'built', model: root }, false);
    });
  },

  tick() {
    if (!showing(this.el)) return;
    const act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))];
    const t = stepSeconds(), T = this.T = lessonSeconds(), cue = (CUES[spoken()] ?? CUES.en)[act];
    if (!cue) return;

    // Everything put away; each act brings out what it needs.
    for (const w of Object.values(this.words)) w.visible = false;
    for (const g of this.glows) g.visible = false;
    for (const g of [this.cat.root, this.chappals, this.shoes, this.rack.group, this.sea.group]) g.visible = false;
    for (const level of NAMES) this.rack.light(level, 0);
    this.lit = 0;
    this.girl(HOME.x, HOME.z);
    this[`act_${act}`](t, cue);
    breathe(this.kid, T);
  },

  /* ---- what every act uses ---- */

  girl(x, z, turn = 0) {
    rest(this.kid);
    this.kid.group.scale.setScalar(GIRL);
    this.kid.group.position.set(x, FLOOR, z);
    this.kid.group.rotation.y = turn;
    blink(this.kid, this.T);
  },
  /** She runs off to the picture's left and comes back with something: where she is at `t`. */
  fetch(t, from) {
    const k = ramp(t, from, from + 0.95) - ramp(t, from + 1.15, from + 2.25), away = 2.5;
    if (t < from - 0.12 || t > from + 2.3) return { gone: t > from + 1.1, k: 0 };
    const back = t > from + 1.1, x = HOME.x - away * k, side = back ? 1 : -1;
    this.girl(x, HOME.z, side * 1.15 * during(t, back ? from + 1.1 : from - 0.12, back ? from + 2.3 : from + 1.1, 0.2));
    stride(this.kid, (away * k) / GIRL, during(t, from, back ? from + 2.2 : from + 1.3, 0.12), 0.7);
    look(this.kid, 'open', 'laugh');
    return { gone: back, k };
  },
  /** Where what she carries is, before her and nearer the rack. */
  held() {
    const g = this.kid.group, x = g.position.x + 0.3 * Math.cos(g.rotation.y) + 0.2 * Math.sin(g.rotation.y);
    return [x, FLOOR + 0.24 + (this.kid.hips.position.y - this.kid.leg) * GIRL, g.position.z + 0.36];
  },
  /** Both her hands under a thing at a place. */
  hold(x, y, z, k = 1) {
    if (k <= 0) return;
    reachFor(this.kid, 0, x - 0.17, y + 0.1, z, k);
    reachFor(this.kid, 1, x + 0.13, y + 0.08, z + 0.04, k);
  },
  /** She looks at a place and, if asked, points an open hand to it. */
  see(x, y, z, point = 0, much = 0.75 * point) {
    faceTo(this.kid, x, y, z, much, Math.min(1, much * 1.35));
    if (point > 0) {
      // Never so steep that the hand comes before her own face.
      const s = this.kid.group.position, a = Math.max(-0.7, Math.min(0.62, Math.atan2(y - s.y - 0.66, x - s.x)));
      reachFor(this.kid, 1, s.x + 0.16 + Math.cos(a) * 0.44, s.y + 0.66 + Math.sin(a) * 0.44, s.z + 0.12, point);
    }
  },
  think(t, k) {
    if (k <= 0) return;
    const { kid } = this;
    armTo(kid, 1, 0.05, kid.torso - 0.035 + 0.01 * Math.sin(t * 7), 0.215, k);
    armTo(kid, 0, 0.04, kid.torso * 0.5, 0.17, k);
    kid.head.rotation.z = -0.13 * k;
    gaze(kid, 0.9, 0.8);
  },
  cheering(t, from, to = 99) {
    const k = during(t, from, to, 0.3);
    if (k <= 0) return;
    look(this.kid, 'happy', 'laugh');
    this.kid.hips.position.y += 0.055 * Math.abs(Math.sin((t - from) * 5.2)) * k;
    cheer(this.kid, t, k);
  },

  /** A soft light behind a thing. */
  shine(x, y, z, size, k, high = size) {
    if (k < 0.01) return;
    const g = this.glows[this.lit++ % this.glows.length];
    g.visible = true; g.position.set(x, y, z); g.scale.set(size, high, 1); g.material.opacity = 0.95 * clamp01(k);
  },
  /** The rack, and what is on it: `cat`, `chappals`, `shoes` are how far each is lifted, or null when it is not there. */
  shelves({ cat = null, chappals = null, shoes = null, x = BASE.x, z = BASE.z, k = 1, pose = {} } = {}) {
    put(this.rack.group, x, FLOOR, z, k);
    this.rack.group.rotation.set(0, 0, 0);
    if (cat !== null) {
      put(this.cat.root, 0, RACK.top + cat, 0.02, CAT.tall);
      this.cat.root.rotation.y = 0.08;
      poseCat(this.cat, this.T, pose);
    }
    if (chappals !== null) put(this.chappals, 0, RACK.middle + chappals, 0);
    if (shoes !== null) put(this.shoes, 0, RACK.bottom + shoes, 0);
  },
  /** Light one shelf and all that is on it. */
  lightShelf(level, k, { x = BASE.x, z = BASE.z, s = 1 } = {}) {
    this.rack.light(level, k);
    if (level === 'top') this.shine(x, FLOOR + (RACK.top + 0.46) * s, z - 0.4 * s, 1.75 * s, k, 1.5 * s);
  },
  /** A word beside its shelf. */
  side(level, t, at, lit = [], leave = 0) {
    const w = this.words[level];
    if (!w) return;
    const k = pop(t, at, 0.35) * (1 - leave) * (1 + hops(t, lit, 0.14, 0.5));
    // It grows away from the rack, never over it.
    put(w, COLUMN + (w.userData.wide / 2) * k, FLOOR + RACK[level] + 0.285, -2.4, k);
  },
  /** A word on the front of the water. `there`: how far it has gone from the middle (0) to under its own boat (1). */
  under(key, t, at, lit = [], leave = 0, { x = SEA.x, z = SEA.z, s = 1, gap = SEA.gap, size = 0.9, there = 1 } = {}) {
    const w = this.words[key];
    if (!w) return;
    const k = pop(t, at, 0.35) * (1 - leave) * (1 + hops(t, lit, 0.12, 0.5)) * s * size;
    put(w, x + (UNDER[key] - 5) * gap * s * there, FLOOR + (SEA.high - 0.024 - LETTERS * size) * s, z + (SEA.deep / 2 + 0.012) * s, k);
  },
  /**
   * The water and the three boats. `up`: how much each stands up out of its
   * row (0 to 1); `lit`: how brightly each is lit; `ink`: its number's colour
   * and how far it has it; `here`: how much of each has come up out of the
   * water; `rise`: how far the water itself is up from the floor; `narrow`:
   * how much of its width the block has.
   */
  water({ x = SEA.x, z = SEA.z, s = 1, up = [0, 0, 0], lit = [0, 0, 0], ink = [], here = [1, 1, 1], rise = 1, gap = SEA.gap, narrow = 1 } = {}) {
    const { T, sea } = this;
    put(sea.group, x, FLOOR, z, s);
    sea.group.scale.y = Math.max(0.001, s * rise);
    for (const one of [sea.tank, sea.front, sea.back]) one.scale.x = narrow;
    sea.front.position.x = 0.05 * Math.sin(T * 1.3); sea.back.position.x = 0.06 * Math.sin(T * 1.1 + 2);
    this.boats.forEach((b, i) => {
      const bob = 0.018 * Math.sin(T * 1.7 + i * 1.3);
      put(b.group, (i - 1) * gap, SEA.high + 0.1 + bob + 0.12 * up[i], 0.02 + 0.1 * up[i], (1 + 0.06 * up[i]) * here[i]);
      b.group.rotation.z = 0.025 * Math.sin(T * 1.4 + i) + 0.12 * Math.sin(here[i] * Math.PI * 2);
      b.flag.rotation.y = 0.35 * Math.sin(T * 4.5 + i);
      b.cloth.material.color.copy(SAILS[0]).lerp(SAILS[1], lit[i]);
      if (!b.digit) return;
      const [color, k] = ink[i] ?? [NAVY, 0];
      b.ink[0].color.copy(NAVY).lerp(TINT.set(color), k); b.ink[0].emissive.copy(b.ink[0].color);
      b.ink[1].color.copy(b.ink[0].color).multiplyScalar(0.6);
      b.digit.scale.setScalar(1 + 0.12 * up[i]);
      this.shine(x + b.group.position.x * s, FLOOR + (SEA.high + 1.05) * s, z - 0.35 * s, 2.0 * s, lit[i], 2.3 * s);
    });
  },
  boatAt: (n) => [SEA.x + (n - 5) * SEA.gap, FLOOR + SEA.high + SAIL.y, SEA.z],
  /** Look at a shelf. */
  shelfAt: (level) => [BASE.x, FLOOR + RACK[level] + (level === 'top' ? 0.5 : 0.28), BASE.z],

  /* ---- the acts ---- */

  act_hello(t, { words, end }) {
    const leave = ramp(t, end + 0.7, end + 1.0), come = clamp01((t - end - 0.75) / 1.15);
    this.shelves();
    NAMES.forEach((level, i) => {
      this.lightShelf(level, Math.max(during(t, words[i] - 0.06, words[i] + 0.7, 0.14), 0.9 * during(t, end + 0.1, end + 0.8, 0.15)));
      this.side(level, t, words[i] - 0.08, [end + 0.1 + i * 0.05], leave);
    });
    const now = words.findLastIndex((s) => t >= s - 0.3);
    if (now < 0) { wave(this.kid, 1, t, during(t, 0.15, words[0] - 0.4, 0.3)); if (t < 1.4) look(this.kid, 'happy', 'laugh'); } else if (t < end + 0.7) this.see(...this.shelfAt(NAMES[now]), during(t, words[0] - 0.3, end + 0.7, 0.3));
    // The cat comes bounding in and sits down by the rack.
    if (come > 0) { this.catAt(lerp(5.2, CAT.wait[0], 1 - (1 - come) ** 1.5), 0.16 * Math.abs(Math.sin(come * Math.PI * 4)) * (come < 1 ? 1 : 0), { leap: 0.35 * (come < 1 ? Math.abs(Math.sin(come * Math.PI * 4)) : 0) }, lerp(-1.2, -0.6, ramp(t, end + 1.8, end + 2.2))); this.see(BASE.x + this.cat.root.position.x, 0.8, BASE.z, 0, 0.75 * clamp01(come * 3)); look(this.kid, 'open', 'laugh'); }
  },
  /** The cat on the floor, or in the air. */
  catAt(x, y, pose, yaw, z = CAT.wait[2]) {
    put(this.cat.root, x, y, z, CAT.tall);
    this.cat.root.rotation.y = yaw;
    poseCat(this.cat, this.T, pose);
  },

  act_top(t, { jump, word: said }) {
    const { kid } = this, long = 0.8, u = clamp01((t - jump) / long), on = u >= 1;
    this.shelves();
    if (!on) {
      // She crouches, and up she goes: high over the corner of the shelf, and down on it.
      const low = ramp(t, jump - 0.4, jump - 0.1) * (1 - ramp(t, jump, jump + 0.12)), air = Math.sin(Math.PI * u);
      this.catAt(CAT.wait[0] * (1 - u ** 1.6), RACK.top * (3.08 * u - 2.08 * u * u), { squash: low - 0.5 * air, leap: air * (1 - 0.4 * u), turn: 0.2 }, lerp(-0.6, 0.08, ramp(u, 0.6, 1)), CAT.wait[2] + 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.1)));
    } else {
      const down = hop(t, jump + long, 1, 0.35), happy = lights(t, said, 0.8);
      this.shelves({ cat: hop(t, said[0], 0.1) + hop(t, said[1], 0.16), pose: { squash: 0.7 * down, wag: during(t, jump + 1, 8.8, 0.4) * 0.8, open: 0.9 * lights(t, [said[1]], 0.75), nod: happy * -0.05 } });
    }
    this.lightShelf('top', Math.max(lights(t, said, 1.1), 0.45 * ramp(t, said[0], said[0] + 0.3)));
    this.side('top', t, said[0] - 0.08, [said[1]]);
    // She follows the cat with her eyes, claps, and goes to fetch the chappals.
    const from = Math.max(6.1, said[1] + 0.8), { gone } = this.fetch(t, from);
    if (t < from - 0.1) {
      this.see(BASE.x + this.cat.root.position.x, FLOOR + this.cat.root.position.y + 0.6, BASE.z + 0.2, during(t, said[0] - 0.5, said[0] + 1.0, 0.3), 0.8 * (1 - ramp(t, from - 0.45, from - 0.12)));
      if (t > jump) look(kid, 'open', 'laugh');
      if (t > said[1]) { look(kid, 'happy', 'laugh'); clap(kid, t, during(t, said[1], from - 0.1, 0.2)); }
    } else if (gone) this.carry(this.chappals);
  },
  /** Something in her hands. */
  carry(thing, lift = 0, k = 0.62) {
    const [x, y, z] = this.held();
    put(thing, x - BASE.x, y + lift - FLOOR, z - BASE.z, k);
    this.hold(x, y + lift, z);
    return [x, y + lift, z];
  },
  /** A pair goes from her hands to its shelf; then she claps. */
  gives(t, thing, level, { go, word: said }, name) {
    const { kid } = this, long = 0.62, u = clamp01((t - go) / long), y = RACK[level];
    if (u < 1) {
      const up = 0.05 * ramp(t, 0.05, 0.3), [hx, hy, hz] = this.held();
      const k = smooth(u), from = [hx - BASE.x, hy + up - FLOOR, hz - BASE.z];
      put(thing, lerp(from[0], 0, k), lerp(from[1], y, k) + 0.2 * Math.sin(Math.PI * u), lerp(from[2], 0, Math.max(0, k * 1.5 - 0.5)), lerp(0.62, 1, k));
      this.hold(hx + 0.12 * ramp(u, 0, 0.3), hy + up, hz, 1 - ramp(u, 0.35, 0.8));
      this.see(BASE.x + thing.position.x, FLOOR + thing.position.y + 0.2, BASE.z + thing.position.z, 0, 0.75 * ramp(t, 0, 0.25));
      look(kid, 'open', 'laugh');
    } else {
      put(thing, 0, y + hop(t, go + long, 0.05, 0.25) + hop(t, said[1], 0.09), 0);
      const tail = during(t, said[1] + 0.9, 5.9, 0.25);
      this.see(...this.shelfAt(level), during(t, go + long, said[1] + 0.9, 0.3), 0.75 * (1 - tail));
      if (t > said[1]) { look(kid, tail > 0.3 ? 'happy' : 'open', 'laugh'); clap(kid, t, tail); }
    }
    this.lightShelf(level, Math.max(lights(t, said, 1.1), 0.5 * ramp(t, said[0], said[0] + 0.3)));
    this.side(level, t, said[0] - 0.08, [said[1]]);
    return name;
  },
  act_middle(t, cue) {
    this.shelves({ cat: 0, pose: { nod: 0.3 * during(t, cue.go, 6, 0.4), turn: -0.25 * during(t, 0, cue.go + 0.4, 0.3), wag: 0.4 * during(t, cue.word[1], 6, 0.4) } });
    this.side('top', 1, 0);
    this.gives(t, this.chappals, 'middle', cue);
    if (t > 5.95) { const { gone } = this.fetch(t, 6.05); if (gone) this.carry(this.shoes); }
  },
  act_bottom(t, cue) {
    this.shelves({ cat: 0, chappals: 0, pose: { nod: 0.38 * during(t, cue.go, 6, 0.4), turn: -0.25 * during(t, 0, cue.go + 0.4, 0.3), wag: 0.4 * during(t, cue.word[1], 6, 0.4) } });
    this.side('top', 1, 0); this.side('middle', 1, 0);
    this.gives(t, this.shoes, 'bottom', cue);
    if (t > 5.9) { this.cheering(t, 5.9, 8.8); }
  },

  act_all(t, { thing, word: said }) {
    const end = said[2] + 1.0, h = (i) => hop(t, thing[i], 0.1, 0.45) + hop(t, said[i], 0.07, 0.4) + hop(t, end + 0.35 + i * 0.22, 0.09, 0.45);
    this.shelves({ cat: h(0), chappals: h(1), shoes: h(2), pose: { wag: 0.8 * Math.max(during(t, thing[0], said[0] + 1, 0.3), during(t, end, 9.6, 0.3)), open: 0.8 * during(t, said[0], said[0] + 0.7, 0.15), nod: 0.3 * during(t, thing[1], said[2] + 0.6, 0.4) } });
    NAMES.forEach((level, i) => {
      this.lightShelf(level, Math.max(during(t, thing[i] - 0.06, said[i] + 0.85, 0.16), 0.8 * during(t, end + 0.3 + i * 0.22, 9.5, 0.2)));
      this.side(level, 5 + t, 0, [5 + said[i], 5 + end + 0.35 + i * 0.22]);
      
    });
    const now = Math.max(0, thing.findLastIndex((s) => t >= s - 0.15));
    if (t < end + 0.2) { this.see(...this.shelfAt(NAMES[now]), during(t, 0.05, end + 0.2, 0.25)); look(this.kid, 'open', 'laugh'); }
    this.cheering(t, end + 0.2, 9.8);
  },

  act_boats(t, { count }) {
    const { kid } = this, away = 1 - ramp(t, 0, 0.32);
    if (away > 0) { this.shelves({ cat: 0, chappals: 0, shoes: 0, k: away }); NAMES.forEach((l) => this.side(l, 1, 0, [], 1 - away)); }
    const last = count[2] + 1.1;
    // The water comes up where it is to stay, and each boat comes up on it at its own place: nothing crosses the edge of the picture.
    const here = [0, 1, 2].map((i) => pop(t, 0.55 + i * 0.3, 0.5));
    const up = count.map((s, i) => during(t, s - 0.08, s + 0.75, 0.18) + 0.7 * during(t, last + i * 0.45, last + i * 0.45 + 0.7, 0.2));
    this.water({ here, rise: pop(t, 0.2, 0.45), up, lit: up.map((k) => Math.min(1, k)) });
    if (t < 0.2) this.sea.group.visible = false;
    const now = count.findLastIndex((s) => t >= s - 0.2), again = clamp01((t - last) / 1.35);
    if (t < 1.9) { this.see(...this.boatAt(4 + Math.max(0, Math.min(2, Math.floor((t - 0.55) / 0.35)))), during(t, 0.1, 1.9, 0.25)); look(kid, 'open', 'laugh'); } else {
      const n = t > last - 0.2 ? 4 + Math.min(2, Math.floor(again * 3)) : 4 + Math.max(0, now);
      this.see(...this.boatAt(n), during(t, count[0] - 0.35, last + 1.6, 0.3));
      if (now >= 0) look(kid, 'open', 'laugh');
    }
    this.cheering(t, last + 1.6, 8.9);
  },

  /** A question about the row, and its answer. */
  asks(t, key, { word: said, ref, ans }, before) {
    const { kid } = this, n = UNDER[key], i = n - 4, last = Math.max(said[1], ans[1], ref[1][1]) + 1.1;
    const lit = [0, 0, 0], up = [0, 0, 0], ink = [];
    // The numbers of the question light first, and stay a little lit while the class thinks.
    for (const [m, at] of ref) {
      const k = Math.max(during(t, at - 0.06, at + 0.8, 0.16), at < ans[0] ? 0.5 * during(t, at, ans[0] + 0.1, 0.2) : 0);
      lit[m - 4] = Math.max(lit[m - 4], k); up[m - 4] = Math.max(up[m - 4], 0.45 * k);
    }
    // For "between" the two at the sides light again as the answer is said once more.
    if (key === 'between') for (const m of [4, 6]) lit[m - 4] = Math.max(lit[m - 4], 0.6 * during(t, said[1], said[1] + 1.2, 0.2));
    const won = ramp(t, ans[0] - 0.08, ans[0] + 0.2);
    lit[i] = Math.max(lit[i], won * (0.7 + 0.3 * lights(t, ans, 0.6)));
    up[i] = Math.max(up[i], won * (0.75 + 0.2 * Math.sin((t - ans[0]) * 3.2)) + 0.4 * hops(t, ans, 1, 0.45));
    ink[i] = [INK[key], won];
    this.water({ lit, up, ink });
    if (before && t < 0.4) this.under(before, 1, 0, [], ramp(t, 0, 0.25));
    this.under(key, t, Math.max(0.1, said[0] - 0.08), [ans[0], said[1], last], 0, { there: ramp(t, ans[0] - 0.05, ans[0] + 0.45) });
    const wonder = during(t, said[0] + 0.3, ans[0] - 0.05, 0.3);
    if (t < ans[0] - 0.15) {
      const asked = ref.findLast(([, at]) => t >= at - 0.1)?.[0];
      if (asked && wonder < 0.5) this.see(...this.boatAt(asked), during(t, ref[0][1] - 0.1, said[0] + 0.5, 0.2));
      this.think(t, wonder);
    } else if (t < last) { this.see(...this.boatAt(n), during(t, ans[0] - 0.15, last, 0.2)); look(kid, 'open', 'laugh'); }
    this.cheering(t, last, 8.9);
  },
  act_before(t, cue) { this.asks(t, 'before', cue); },
  act_after(t, cue) { this.asks(t, 'after', cue, 'before'); },
  act_between(t, cue) { this.asks(t, 'between', cue, 'after'); },

  act_bye(t, { shelf, sea, done }) {
    const { kid } = this, k = ramp(t, 0, 0.6), all = ramp(t, done, done + 0.3);
    const s = lerp(1, 0.76, k), at = { x: lerp(SEA.x, X(322, 2.7), k), z: lerp(SEA.z, -2.7, k), s, gap: lerp(SEA.gap, 1.15, k), size: lerp(0.9, 0.8, k) };
    const S = 0.9, W = 0.66, rackAt = { x: X(-280, 2.35), z: -2.6, s: S };
    const lit = [0, 0, 0], up = [0, 0, 0], ink = [];
    ORDER.forEach((key, j) => {
      const i = UNDER[key] - 4, on = during(t, sea[j] - 0.06, sea[j] + 0.6, 0.14);
      lit[i] = Math.max(on, 0.6 * all); up[i] = 0.9 * on + 0.6 * hop(t, done + 0.5 + i * 0.15, 1, 0.45); ink[i] = [INK[key], ramp(t, sea[j] - 0.06, sea[j] + 0.15)];
      this.under(key, t, sea[j] - 0.08, [done + 0.5 + i * 0.15], 0, at);
    });
    if (t < 0.3) this.under('between', 1, 0, [], ramp(t, 0, 0.25), at);
    this.water({ ...at, narrow: lerp(1, 0.885, k), lit: lit.map((v) => v * 0.9), up, ink });
    const h = (i) => hop(t, shelf[i], 0.12, 0.45) + hop(t, done + 0.1 + i * 0.13, 0.12, 0.45);
    this.shelves({ cat: h(0), chappals: h(1), shoes: h(2), x: rackAt.x, z: rackAt.z, k: pop(t, 0.15, 0.45) * S, pose: { wag: 0.8, open: 0.8 * during(t, done, 8.3, 0.2) } });
    NAMES.forEach((level, i) => {
      const w = this.words[level], a = shelf[i];
      this.lightShelf(level, Math.max(during(t, a - 0.06, a + 0.6, 0.14), 0.6 * all), rackAt);
      const size = pop(t, a - 0.08, 0.35) * W * (1 + hop(t, a, 0.12) + hop(t, done + 0.1 + i * 0.13, 0.1));
      if (w) put(w, X(-98, 2.4) + (w.userData.wide / 2) * size, FLOOR + RACK[level] * S + 0.27 * W + 0.03, -2.4, size);
    });
    // Well done! She jumps for joy, points along the shelves and the row, and jumps again.
    const x = X(-492, 2.4), run = ramp(t, 0, 0.45);
    this.girl(lerp(HOME.x, x, run), lerp(HOME.z, -2.4, run));
    this.cheering(t, 0.3, shelf[0] - 0.25);
    if (t > shelf[0] - 0.3 && t < done) {
      const j = shelf.findLastIndex((v) => t >= v - 0.1), m = sea.findLastIndex((v) => t >= v - 0.1);
      const to = m >= 0 ? [at.x + (UNDER[ORDER[m]] - 5) * at.gap * s, 1.1, at.z] : [rackAt.x, FLOOR + (RACK[NAMES[Math.max(0, j)]] + 0.3) * S, rackAt.z];
      this.see(...to, during(t, shelf[0] - 0.3, done, 0.2));
      look(kid, 'open', 'laugh');
    }
    this.cheering(t, done);
  },

  remove() {
    unmake(this.kid);
    this.root.traverse((o) => { if (o.isMesh || o.isSprite) { if (o.isMesh) o.geometry.dispose(); } });
    this.el.removeObject3D('mesh');
  },
});
const TINT = new THREE.Color();
const SAILS = [new THREE.Color('#fffaf0'), new THREE.Color('#ffe071')];
