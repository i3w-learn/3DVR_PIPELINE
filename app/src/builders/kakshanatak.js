/**
 * कक्षा नाटक: the things in my classroom, each one used.
 *
 *   kakshanatak   `plan` is JSON from tools/build/classthings.js: the words,
 *                 and for each step what happens (`act`) and when the voice
 *                 says what in each language (`at`)
 *
 * One plain warm page (studio.js), one low wide stand close to the child, one
 * pale round of light, and on the stand only the thing the voice is naming,
 * big, with the person who uses it. A teacher draws on the blackboard, writes
 * A, B, C with the chalk and wipes them away; a girl piles her books on the
 * desk; a boy sits on the bench and takes a book out of his bag; the girl
 * opens hers, writes in her notebook and rubs it out; the clock ticks round to
 * three; the paper goes in the dustbin; the fan blows everybody's hair. In the
 * first step the twelve things peep up in two rows; in the last they stand
 * there again, and each lights and hops as it is named.
 *
 * The name always stands at the upper left, on plain page; whoever acts is
 * on the right; the thing is in the middle.
 *
 * Nothing here remembers anything: each frame everybody is asked "it is
 * second 3 of the step called `chalk`, where are you and what are you
 * doing?", and the answer is a sum. So a paused lesson holds still, a step
 * gone back to starts again, and thirty headsets agree.
 *
 * The people are kaksha-folk.js, the things kaksha-things.js.
 */

import {
  armTo, blink, breathe, cheer, clap, faceTo, flutter, handAt, look, person, reachFor, rest, show, sitOn, stoop, stride, unmake, wave,
} from './kaksha-folk.js';
import {
  BOARD, BOOK, bench, blackboard, book, bow, chalkStick, chalks, clock, clockFoot, desk, drum, duster, dustbin, eraser, fan, flatBook, line, looseSheet, made, notebook, pad, paperBall, penAt, pencil, picture, schoolBag, smallBook, speck, unmakeThing, writing,
} from './kaksha-things.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { place } from './terrain.js';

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

/** The top of the stand; and of the riser that comes up at the back of it in the first and the last step. */
const FLOOR = 0.45, RISER = 0.5;
const STAND = { z: -2.4, rx: 2.3, rz: 0.82 };
const PAGE_LIGHT = '#fff4e0';

const FOLK = {
  teacher: {
    leg: 0.52, torso: 0.48, head: 0.222, wide: 0.16, arm: 0.62, dress: 'saree', hair: 'bun',
    skin: '#e2ae82', locks: '#2a1710', top: '#d6336c', blouse: '#f2a93b', trim: '#ffd35c', ribbon: '#ffffff', shoe: '#8a5230', bindi: '#c8102e', earrings: '#f7c531', seed: 2.2,
  },
  boy: {
    leg: 0.36, torso: 0.38, head: 0.226, wide: 0.13, arm: 0.48, dress: 'uniform', hair: 'boy', knees: true,
    skin: '#dba475', locks: '#22130c', top: '#ffffff', bottom: '#2f5fb8', trim: '#ffffff', belt: '#e0342b', shoe: '#2b2b33', seed: 1.3,
  },
  girl: {
    leg: 0.36, torso: 0.38, head: 0.226, wide: 0.125, arm: 0.48, dress: 'pinafore', hair: 'plaits', knees: true,
    skin: '#e8b78c', locks: '#2a1710', top: '#2f5fb8', bottom: '#2f5fb8', trim: '#ffffff', belt: '#e0342b', ribbon: '#e0342b', shoe: '#2b2b33', seed: 0.4,
  },
};

/* ------------------------------------------------- what is written -- */

/** On the board: a line of ground, and a smiling sun over it. */
const SUN = (() => {
  const x = -0.3, y = 0.1, r = 0.2, strokes = [line([0.68, -0.38], [0.25, -0.35], [-0.2, -0.38], [-0.72, -0.35]), bow(x, y, r, r, 0.25, 1.25, 40)];
  for (let i = 0; i < 8; i += 1) { const a = ((i + 2) * Math.PI) / 4; strokes.push(line([x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3], [x + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.8])); }
  strokes.push(bow(x - 0.07, y + 0.045, 0.012, 0.018, 0, 1, 8), bow(x + 0.07, y + 0.045, 0.012, 0.018, 0, 1, 8), bow(x, y - 0.015, 0.1, 0.09, 0.55, 0.95, 16));
  return writing(strokes);
})();
const LETTERS = (() => {
  const top = 0.32, low = -0.3, mid = 0.03, at = [-0.55, 0, 0.55];
  return {
    at,
    A: writing([line([at[0], top], [at[0] - 0.22, low]), line([at[0], top], [at[0] + 0.22, low]), line([at[0] - 0.14, -0.08], [at[0] + 0.14, -0.08])]),
    B: writing([line([at[1] - 0.17, top], [at[1] - 0.17, low]), [[at[1] - 0.17, top], ...bow(at[1] + 0.0, (top + mid) / 2, 0.145, (top - mid) / 2, 0.25, -0.25), [at[1] - 0.17, mid], ...bow(at[1] + 0.02, (mid + low) / 2, 0.175, (mid - low) / 2, 0.25, -0.25), [at[1] - 0.17, low]]]),
    C: writing([bow(at[2] + 0.02, (top + low) / 2, 0.23, (top - low) / 2, 0.13, 0.87, 40)]),
  };
})();
/** Three wide strokes of the duster, one over each letter. */
const WIPES = LETTERS.at.map((x) => writing([line([x - 0.2, 0.36], [x - 0.12, -0.36], [x + 0.02, 0.36], [x + 0.12, -0.36], [x + 0.22, 0.3])]));
/** In the notebook: a, a, a, standing on the ruled line, each two lines high. */
const SMALL_A = (() => {
  const base = -0.184, r = 0.143;
  return [-0.37, -0.03, 0.31].map((x) => writing([[...bow(x, base + r, r * 0.86, r, 0.1, 1.0, 36), ...line([x + r * 0.86, base + r * 2], [x + r * 0.86, base + 0.03]), [x + r * 1.05, base], [x + r * 1.3, base + 0.03]]]));
})();
const A_AT = [-0.37, -0.03, 0.31];
const RUBS = A_AT.map((x) => writing([line([x - 0.15, 0.09], [x + 0.17, 0.09], [x - 0.15, -0.01], [x + 0.18, -0.03], [x - 0.15, -0.11], [x + 0.18, -0.14], [x - 0.13, -0.19], [x + 0.21, -0.19])]));

/* ------------------------------------------------------- the place -- */

function theStand() {
  const { z, rx, rz } = STAND;
  return made([
    { geometry: new THREE.CylinderGeometry(1, 1, FLOOR - 0.03, 80), matrix: place(0, (FLOOR - 0.03) / 2, z, { sx: rx, sz: rz }), color: '#e08e5c', shade: [0.92, 1.02] },
    { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 80), matrix: place(0, FLOOR - 0.025, z, { sx: rx + 0.03, sz: rz + 0.03 }), color: '#f4cd9f' },
  ]);
}
/** The riser: the back row and the people stand on it, so nobody is hidden by the front row. Its top is at 0. */
const theRiser = () => made([pad(3.66, RISER, 1.0, 0.06, 0, -RISER / 2 - 0.02, 0, '#e9a274'), pad(3.7, 0.045, 1.04, 0.02, 0, -0.022, 0, '#f4cd9f')]);

let roundMap = null, glowMap = null;
const softRound = () => (roundMap ??= picture(256, 256, (c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.9, 'rgba(255,255,255,1)'); g.addColorStop(0.95, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
}).map);
const softGlow = () => (glowMap ??= picture(128, 128, (c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
}).map);
function light(map, color, opacity = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false }));
  m.userData.castShadow = false; m.userData.receiveShadow = false;
  return m;
}

/* ------------------------------------------------------- the words -- */

/** One height of letter and one place for every name: upper left, on plain page. */
const WORD = { x: -2.16, y: 2.3, z: -2.75, cap: 0.19, hindi: 0.15, hindiY: 2.12 };

function solidWord(font, text, color, cap) {
  const shapes = [];
  let pen = 0;
  for (const char of [...text]) {
    if (char === ' ') { pen += 0.3; continue; }
    const glyph = font.glyphs[char];
    if (!glyph) continue;
    const path = new THREE.ShapePath(), s = 1 / font.unitsPerEm, x = (v) => v * s + pen;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s);
      else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s);
      else if (c[0] === 'Z') path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false));
    pen += glyph.advance * s + 0.04;
  }
  const size = cap / 0.714;
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2, curveSegments: 5 });
  geometry.translate(-(pen - 0.04) / 2, 0, 0);
  geometry.scale(size, size, size);
  const mesh = new THREE.Mesh(geometry, [new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 0.7 })]);
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('KakshaHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
  .then((f) => { document.fonts.add(f); }).catch((e) => console.error('[kakshanatak] could not load the Hindi letters', e)));

/** A Hindi word, set by the browser's own shaper so every vowel sign sits where it should; `tall` is the body of a letter. */
function hindiWord(text, tall, color) {
  const SIZE = 128, PAD = 40;
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  mesh.renderOrder = 4;
  loadHindi().then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "KakshaHindi", sans-serif`;
    c.font = font;
    canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    c.font = font; c.textBaseline = 'alphabetic'; c.fillStyle = color; c.strokeStyle = color; c.lineWidth = 4; c.lineJoin = 'round';
    c.fillText(text, PAD, SIZE * 1.25); c.strokeText(text, PAD, SIZE * 1.25);
    map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
  });
  return mesh;
}

/* ---------------------------------------------------------- the play -- */

/**
 * The twelve in their two rows, in the order the voice names them: six on the
 * riser, five on the stand in front of them, and the fan hanging over the
 * middle. `size` is each one's scale there, `lift` what brings its foot to the
 * floor, `turn` how it leans, `dx` what brings it to the middle of its place, and
 * `fat` makes a thin thing thick enough to be seen so small; `short` draws the
 * fan's rod in, so its blades turn well above the teacher's head; `grow` is how much
 * bigger it gets as it is named. The children's legs show in the gaps between the
 * chalks and the duster, and between the desk and the bench.
 */
const ROWS = [
  { key: 'blackboard', x: -1.53, back: true, size: 0.25 },
  { key: 'chalks', x: -1.03, back: true, size: 0.34, fat: 1.35, lift: 0.14, turn: 0.38, grow: 0.12 },
  { key: 'duster', x: -0.31, back: true, size: 0.48 },
  { key: 'desk', x: 0.3, back: true, size: 0.4, grow: 0.25 },
  { key: 'bench', x: 1.03, back: true, size: 0.36, grow: 0.25 },
  { key: 'bag', x: 1.55, back: true, size: 0.46 },
  { key: 'book', x: -1.12, size: 0.43, dx: -BOOK.w / 2 },
  { key: 'pencil', x: -0.56, size: 0.58, fat: 1.7, lift: 0.27, turn: 1.0 },
  { key: 'eraser', x: 0, size: 0.46, lift: 0.1 },
  { key: 'clock', x: 0.56, size: 0.44, lift: 0.22 },
  { key: 'bin', x: 1.12, size: 0.47 },
  { key: 'fan', x: 0, hang: 3.2, size: 0.42, short: 0.8, grow: 0.25 },
];
/** The three people behind the rows, a little smaller than when they act. */
const ROW_FOLK = 0.96;
const ROW_Z = { back: -2.22, front: -1.83, folk: -2.66, riser: -2.55, fan: -2.75 };

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
const X = new THREE.Vector3(1, 0, 0);

AFRAME.registerComponent('kakshanatak', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan);
    const root = new THREE.Group();
    this.root = root;

    this.disc = light(softRound(), PAGE_LIGHT);
    this.disc.position.set(0, 1.75, -5.6);
    this.disc.scale.setScalar(7.4);
    this.disc.renderOrder = -5;
    this.glow = light(softGlow(), '#ffe48a', 0);
    this.glow.renderOrder = -4;
    this.riser = theRiser();
    root.add(this.disc, this.glow, theStand(), this.riser);

    this.people = {};
    for (const [name, spec] of Object.entries(FOLK)) { const who = person(spec); this.people[name] = who; root.add(who.group); }

    this.things = {
      blackboard: blackboard(), chalks: chalks(), duster: duster(), desk: desk(), bench: bench(), bag: schoolBag(), book: book(), pencil: new THREE.Group().add(pencil()), eraser: eraser(), clock: clock(), clockFoot: clockFoot(), bin: dustbin(), fan: fan(),
      chalkInHand: chalkStick(), dusterInHand: duster(), pencilInHand: pencil(), eraserInHand: eraser(),
      notebook: notebook(), book1: flatBook('#e8483c'), book2: flatBook('#2f9c5a'), book3: flatBook('#2f7fe0'), hisBook: smallBook(), paper: paperBall(), paper2: paperBall(), loose: looseSheet(),
    };
    // Dust and crumbs, placed one by one.
    this.dust = Array.from({ length: 10 }, () => light(softGlow(), '#ffffff', 0));
    this.dust.forEach((one) => { one.renderOrder = 6; });
    this.crumbs = Array.from({ length: 15 }, (_, i) => speck(0.013 + (i % 3) * 0.004, i % 2 ? '#ff8296' : '#7d8391'));
    root.add(...Object.values(this.things), ...this.dust, ...this.crumbs);

    this.words = [];
    this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      const seen = new Map();
      this.words = this.plan.steps.map(({ word, hindi, color }) => {
        if (seen.has(word)) return seen.get(word);
        const g = new THREE.Group(), en = solidWord(font, word, color, WORD.cap), hi = hindiWord(hindi, WORD.hindi, '#4a2a3a');
        en.position.set(WORD.x, WORD.y, WORD.z); hi.position.set(WORD.x, WORD.hindiY, WORD.z);
        g.add(en, hi); g.visible = false; g.userData = { en, hi };
        root.add(g); seen.set(word, g);
        return g;
      });
    });
    this.el.setObject3D('play', root);
  },

  remove() {
    this.gone = true;
    for (const who of Object.values(this.people)) unmake(who);
    unmakeThing(this.root);
    roundMap = null; glowMap = null;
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
    for (const who of Object.values(this.people)) { rest(who); who.group.visible = false; who.group.rotation.set(0, 0, 0); }
    for (const thing of Object.values(this.things)) { thing.visible = false; }
    for (const one of this.dust) one.visible = false;
    for (const one of this.crumbs) one.visible = false;
    this.riser.visible = false;
    this.glow.material.opacity = 0;
    this.things.bag.userData.open(0, 0);
    this.things.book.userData.open(0, 0);
    this.things.clock.userData.set(2, 0);
    this.things.bin.userData.swing(0);
    this.things.fan.userData.spin(0.35, 0);
    this.things.blackboard.userData.marks.visible = true;

    this[step.act](t, T);

    this.words.forEach((w) => { w.visible = false; });
    const w = this.words[number - 1];
    if (w) {
      const k = pop(t, T.word - 0.05, 0.35), h = after(t, T.word + 0.12, 0.2);
      w.visible = k > 0.01;
      const { en, hi } = w.userData;
      en.scale.setScalar(Math.max(0.001, k));
      hi.visible = h > 0.01; hi.material.opacity = h;
    }
  },

  /* ---- helpers ---- */

  /** Stand somebody somewhere, alive: they breathe and blink. */
  stand(name, x, z, turn = 0, y = FLOOR) {
    const who = this.people[name];
    who.group.visible = true;
    who.group.position.set(x, y, z);
    who.group.rotation.y = turn;
    breathe(who, this.clock); blink(who, this.clock);
    return who;
  },

  /** Walk somebody through places [[second, x, z], ...]; between them they stand turned `idle`. They come in from the side at the height of the stand, so their feet are never lost. */
  walk(name, t, places, idle = 0, { run = 0, keep = 1, y = null } = {}) {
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
    const x = mix(x0, x1, e), z = mix(z0, z1, e);
    const up = y ? y(x, z) : FLOOR;
    const who = this.stand(name, x, z, veer(idle, Math.atan2(x1 - x0, z1 - z0), smooth(going) * keep), up);
    stride(who, gone, going, run);
    return who;
  },

  put(thing, x, y, z, size = 1, ry = 0, rx = 0, rz = 0) {
    thing.visible = size > 0.004;
    thing.position.set(x, y, z);
    thing.rotation.set(rx, ry, rz);
    thing.scale.setScalar(Math.max(0.001, size));
    return thing;
  },

  /** A thing that comes in big (at `near`) and, at second `at`, goes to the place where it is used or rests (`home`). Each is [x, y, z, size, ry, rx, rz]. */
  come(thing, t, near, home, at, over = 0.5) {
    const k = smooth((t - at) / over), p = near.map((v, i) => mix(v ?? 0, home[i] ?? 0, k));
    const s = pop(t, 0.08, 0.45);
    p[3] *= s;
    return this.put(thing, p[0], p[1] + 0.12 * Math.sin(k * Math.PI), p[2], p[3], p[4], p[5], p[6]);
  },

  /** What the step before left behind: it goes away small, in the first moments. */
  leave(thing, t, x, y, z, size, ...turn) { const k = 1 - after(t, 0, 0.28); if (k > 0.01) this.put(thing, x, y, z, size * k, ...turn); },

  /** A stick with its tip at A, pointing away along (x, y, z). */
  stick(thing, x, y, z, size = 1) {
    thing.visible = true;
    thing.position.copy(A);
    thing.quaternion.setFromUnitVectors(X, B.set(x, y, z).normalize());
    thing.scale.setScalar(size);
  },

  /** Little puffs of dust that start at (x, y, z) `from`, `n` of them, and drift down and out. */
  puff(t, from, x, y, z, first, n, big = 0.16, life = 1.1, color = '#ffffff') {
    const a = t - from;
    if (a < 0 || a > life) return;
    const k = a / life;
    for (let i = 0; i < n; i += 1) {
      const one = this.dust[(first + i) % this.dust.length], u = (i * 2.4) + first;
      one.visible = true;
      one.position.set(x + Math.cos(u) * 0.2 * smooth(k * 1.4), y + Math.sin(u) * 0.12 * smooth(k * 1.4) - 0.22 * k * k, z + 0.03 * i);
      one.scale.setScalar(big * (0.5 + 0.9 * k)); one.material.opacity = 0.6 * (1 - k) * Math.min(1, k * 8); one.material.color.set(color);
    }
  },

  /** The blackboard where it stands. */
  board(size = 1) { return this.put(this.things.blackboard, 0, FLOOR, BOARD_Z, size); },

  /** The teacher at the board with her hand at (px, py) on it; `x` is where she stands. She is always to the right of what she writes, so she never hides it. */
  atBoard(x, px, py, much) {
    const who = this.stand('teacher', x, -2.3, mix(-0.12, -0.55, much));
    A.set(px, FLOOR + BOARD.y + py, BOARD_Z + 0.07);
    if (much > 0) {
      who.body.rotation.z += 0.07 * much;
      reachFor(who, 0, A.x + 0.09, A.y - 0.02, A.z + 0.11, much);
      who.head.rotation.y -= 0.1 * much;
      faceTo(who, A.x, A.y, A.z + 0.3, 0.3 * much, much);
    }
    return who;
  },

  /** The twelve in their rows. `up(i)` is how far each has come up; `lit(i)` is how much it is the one being named. */
  rows(up, lit) {
    ROWS.forEach((one, i) => {
      const k = up(i), l = lit(i);
      if (k <= 0.01) return;
      const thing = this.things[one.key], size = one.size * k * (1 + (one.grow ?? 0.5) * l);
      const z = one.hang ? ROW_Z.fan : (one.back ? ROW_Z.back : ROW_Z.front) + 0.1 * l, floor = FLOOR + (one.back ? RISER : 0);
      const turn = one.turn ?? 0, dx = (one.dx ?? 0) * size * Math.cos(turn), y = one.hang ?? floor + (one.lift ?? 0) * (size / one.size);
      this.put(thing, one.x + dx, y + (one.hang ? 0 : 0.09 * l), z, size, one.hang ? 0 : -one.x * 0.1 * (1 - l), one.hang ? -0.12 : 0, turn);
      if (one.fat) { thing.scale.y *= one.fat; thing.scale.z *= one.fat; }
      if (one.short) thing.scale.y *= one.short;
      if (one.key === 'blackboard') this.things.blackboard.userData.marks.visible = false;
      if (l > 0.02) {
        this.glow.position.set(one.x * (one.hang ? 1 : 1.05), one.hang ? one.hang - 0.3 : floor + 0.24, one.back ? -3.0 : z - 0.16);
        this.glow.scale.setScalar(one.hang ? 1.7 : one.back ? 1.7 : 1.0);
        this.glow.material.opacity = Math.max(this.glow.material.opacity, 0.7 * l);
      }
    });
  },

  riserUp(k) { this.riser.visible = k > 0.01; this.riser.position.set(0, FLOOR + RISER * k, ROW_Z.riser); },

  /* ---- the steps ---- */

  /** "Hello kids! This is our classroom. Let's see the things in it!" */
  hello(t, T) {
    this.riserUp(1);
    // They come up the steps at the back, all three, waving.
    const up = (x, z) => (FLOOR + RISER) * smooth((z + 3.55) / 0.55);
    const all = [['boy', -0.8, 0.1], ['teacher', 0, 0], ['girl', 0.8, -0.1]].map(([name, x, turn], i) => this.walk(name, t, [[-0.5, x * 1.1, -3.7], [0.75 + i * 0.12, x, ROW_Z.folk]], turn, { y: up, keep: 1 }));
    const peep = T.things;
    all.forEach((who, i) => {
      who.group.scale.setScalar(ROW_FOLK);
      const hello = during(t, 0.15, peep - 0.3, 0.3);
      wave(who, i === 0 ? 0 : 1, t + i * 0.3, hello);
      look(who, (t + i) % 2.4 < 1.5 ? 'open' : 'happy', 'laugh');
      const see = after(t, peep, 0.4);
      if (see > 0) {
        const at = clamp01((t - peep) / 2.0) * 2 - 1;
        faceTo(who, at * 1.3, 0.75, -1.5, 0.4 * see * (1 - after(t, peep + 2.4, 0.4)), see * (1 - after(t, peep + 2.4, 0.4)));
        if (i === 1) { for (const j of [0, 1]) armTo(who, j, (j ? 1 : -1) * 0.34, 0.12, 0.34, see); } else clap(who, t, during(t, peep + 1.9, 9, 0.3), 2);
      }
    });
    this.rows((i) => pop(t, peep + i * 0.13, 0.45), () => 0);
    if (t > peep + 2.2) ROWS.forEach((one, i) => { if (!one.hang) this.things[one.key].position.y += hop((t - peep - 2.2) % 2.6, i * 0.12, 0.06, 0.34); });
  },

  /** "This is the blackboard. The teacher writes on it." */
  blackboard(t, T) {
    this.riserUp(1 - after(t, 0, 0.35));
    this.board(pop(t, 0.1, 0.5));
    const start = T.write, end = start + 3.9, k = clamp01((t - start) / (end - start));
    const pen = penAt(SUN, k), at = clamp01((t - T.walk) / Math.max(0.3, start - T.walk));
    const near = after(t, start - 0.3, 0.3) * (1 - after(t, end + 0.05, 0.4)), off = after(t, end + 0.1, 0.7);
    // She walks up from the right, draws from there, and steps aside again to let it be seen.
    const x = t < start ? null : mix(mix(1.24, clamp01((pen.x + 0.72) / 1.4) * 1.2 + 0.0, after(t, start, 0.25)), SIDE, off);
    let who;
    if (x === null) {
      who = this.walk('teacher', t, [[0.1, 2.9, -2.3], [1.35, SIDE, -2.3], [Math.max(1.4, T.walk), SIDE, -2.3], [start, 1.24, -2.3]], -0.3, { keep: 0.6 });
      if (at <= 0 && t > 1.3) show(who, 0, during(t, 1.2, T.walk + 0.1, 0.25), 0.2);
      if (near > 0) reachFor(who, 0, pen.x + 0.09, FLOOR + BOARD.y + pen.y - 0.02, BOARD_Z + 0.18, near);
    } else {
      who = this.atBoard(x, pen.x, pen.y, near);
      if (off > 0) { show(who, 0, off, 0.1); look(who, t % 3 < 1.6 ? 'happy' : 'open', 'laugh'); }
    }
    this.things.blackboard.userData.marks.userData.write([{ id: 'sun', work: SUN, k: t < start ? 0 : k, color: '#fdfdf6', wide: 0.026 }]);
    this.holdChalk(who, pen, near);
  },

  /** The bit of chalk in her hand: its tip on the board while she writes, else just held. */
  holdChalk(who, pen, near) {
    handAt(who, 0, C);
    A.set(pen.x, FLOOR + BOARD.y + pen.y, BOARD_Z + 0.045);
    B.copy(C).add(A.clone().sub(C).setLength(0.1));
    A.lerpVectors(B.setY(C.y + 0.05), A, near);
    this.stick(this.things.chalkInHand, C.x - A.x + 0.03, C.y - A.y + 0.01, C.z - A.z + 0.02, 1.6);
  },

  /** "This is chalk. The teacher writes A, B, C with the chalk." */
  chalk(t, T) {
    this.board();
    const [a, b, c] = T.abc, end = c + 0.5;
    this.come(this.things.chalks, t, [-0.12, 1.4, -1.74, 1.1, 0, 0.25, 0.33], [-0.3, FLOOR + 0.095, -1.78, 0.92, 0, 0, 0], T.walk - 0.32, 0.42);
    const spans = [[a - 0.12, b - 0.1], [b - 0.06, c - 0.1], [c - 0.06, end]], works = [LETTERS.A, LETTERS.B, LETTERS.C];
    const ks = spans.map(([from, to]) => clamp01((t - from) / (to - from)));
    const now = t >= spans[2][0] ? 2 : t >= spans[1][0] ? 1 : 0;
    const pen = penAt(works[now], ks[now]);
    this.things.blackboard.userData.marks.userData.write(works.map((work, i) => ({ id: 'ABC'[i], work, k: ks[i], color: '#ffffff', wide: 0.052 })));
    // She stands to the right of each letter, on board that is still empty.
    const near = after(t, a - 0.45, 0.32) * (1 - after(t, end + 0.05, 0.4)), off = after(t, end + 0.1, 0.8);
    const along = mix(mix(LETTERS.at[0], LETTERS.at[1], after(t, spans[1][0] - 0.12, 0.28)), LETTERS.at[2], after(t, spans[2][0] - 0.12, 0.28));
    let who;
    if (t < a - 0.5) who = this.walk('teacher', t, [[T.walk - 0.1, SIDE, -2.3], [a - 0.45, LETTERS.at[0] + 0.62, -2.3]], -0.12, { keep: 0.5 });
    else who = this.atBoard(mix(along * 0.7 + pen.x * 0.3 + 0.62, SIDE, off), pen.x, pen.y, near);
    if (off > 0) { show(who, 0, off, 0.1); look(who, t % 3 < 1.6 ? 'happy' : 'open', 'laugh'); }
    this.holdChalk(who, pen, near);
    // A little dust falls from each letter.
    spans.forEach(([, to], i) => this.puff(t, to - 0.12, LETTERS.at[i], FLOOR + BOARD.y - 0.32, BOARD_Z + 0.12, i * 3, 3, 0.12, 0.9));
  },

  /** "This is a duster. It wipes the blackboard clean." */
  duster(t, T) {
    this.board();
    const each = 0.62, start = T.wipe, end = start + each * 3;
    this.come(this.things.duster, t, [-0.18, 1.12, -1.9, 1.42, -0.3, 0.3, 0.12], [-0.62, FLOOR, -1.82, 0.62, 0.3, 0, 0], T.wipe - 0.88, 0.42);
    const ks = [0, 1, 2].map((i) => clamp01((t - start - i * each) / (each - 0.06))), now = t >= start + 2 * each ? 2 : t >= start + each ? 1 : 0;
    const pen = penAt(WIPES[now], ks[now]);
    const list = ['A', 'B', 'C'].map((id) => ({ id, work: LETTERS[id], k: 1, color: '#ffffff', wide: 0.052 }));
    WIPES.forEach((work, i) => list.push({ id: `rub${i}`, work, k: ks[i], wide: 0.24, rub: true }));
    this.things.blackboard.userData.marks.userData.write(list);
    const near = after(t, start - 0.35, 0.3) * (1 - after(t, end + 0.05, 0.4)), off = after(t, end + 0.1, 0.7);
    const along = mix(mix(LETTERS.at[0], LETTERS.at[1], after(t, start + each - 0.15, 0.3)), LETTERS.at[2], after(t, start + each * 2 - 0.15, 0.3));
    let who;
    if (t < start - 0.36) who = this.walk('teacher', t, [[start - 0.82, SIDE, -2.3], [start - 0.36, LETTERS.at[0] + 0.66, -2.3]], -0.12, { keep: 0.5 });
    else who = this.atBoard(mix(along + 0.66, SIDE, off), pen.x, pen.y, near);
    if (off > 0) look(who, t % 3 < 1.6 ? 'happy' : 'open', 'laugh');
    // Clean: she holds the duster up and gives it one pat.
    if (off > 0) armTo(who, 0, -0.36, 0.2, 0.34, off);
    handAt(who, 0, C);
    const small = this.things.dusterInHand;
    A.set(pen.x, FLOOR + BOARD.y + pen.y, BOARD_Z + 0.05);
    B.set(C.x - 0.02, C.y + 0.02, C.z - 0.04).lerp(A, near);
    this.put(small, B.x, B.y, B.z, 0.3, 0, Math.PI / 2 * near, 0.25 * near);
    // Dust under each stroke, and one soft puff at the end.
    [0, 1, 2].forEach((i) => this.puff(t, start + i * each + 0.25, LETTERS.at[i], FLOOR + BOARD.y - 0.2, BOARD_Z + 0.14, i * 3, 3, 0.2, 1.0));
    this.puff(t, end + 0.75, C.x, C.y + 0.1, C.z + 0.1, 0, 6, 0.2, 1.2);
  },

  /** "This is a desk. We keep our books on the desk." */
  desk(t, T) {
    this.leave(this.things.blackboard, t, 0, FLOOR, BOARD_Z, 1);
    this.things.blackboard.userData.marks.visible = false;
    const [one] = T.books, at = [-0.24, FLOOR, -2.05, 1.08, 0.1, 0, 0];
    const top = this.come(this.things.desk, t, [-0.2, FLOOR, -2.12, 1.5, 0.12, 0, 0], at, one - 1.0, 0.5);
    const g = this.walk('girl', t, [[one - 1.75, 2.7, -1.98], [one - 0.3, 1.07, -1.98]], -0.5, { keep: 0.75 });
    g.group.visible = t > one - 1.75;
    const books = [this.things.book1, this.things.book2, this.things.book3];
    // They ride in her arms, and go down on the desk one, two, three.
    g.group.updateWorldMatrix(true, true); top.updateWorldMatrix(true, true);
    const last = T.books[2] + 0.35, holds = 1 - after(t, last, 0.3);
    let moving = null;
    books.forEach((bk, i) => {
      const down = clamp01((t - T.books[i] + 0.32) / 0.4), left = 2 - i;
      A.set(0.03, 0.4 + left * 0.088, 0.3).applyMatrix4(g.group.matrixWorld);
      B.set(-0.05 + i * 0.012, 0.69 + i * 0.079, 0.02 + i * 0.02).applyMatrix4(top.matrixWorld);
      const e = smooth(down);
      A.lerp(B, e); A.y += 0.22 * Math.sin(e * Math.PI);
      if (g.group.visible) this.put(bk, A.x, A.y, A.z, 0.92, mix(g.group.rotation.y, 0.1 + i * 0.06 - 0.06, e), 0.26 * e, 0);
      if (down > 0 && down < 1) moving = A.clone();
    });
    if (holds > 0.01) {
      C.set(0.17, 0.42, 0.26).applyMatrix4(g.group.matrixWorld);
      reachFor(g, 1, C.x, C.y, C.z, holds);
      if (moving) { g.body.rotation.x += 0.08; reachFor(g, 0, moving.x + 0.1, moving.y + 0.05, moving.z + 0.05, 1); } else { C.set(-0.17, 0.42, 0.28).applyMatrix4(g.group.matrixWorld); reachFor(g, 0, C.x, C.y, C.z, holds); }
    }
    faceTo(g, -0.1, 1.15, -1.7, 0.25, 0.9 * (1 - after(t, last + 0.3, 0.3)));
    if (t > last) { const k = after(t, last + 0.1, 0.3); look(g, 'happy', 'laugh'); show(g, 0, k * (1 - during(t, last + 1.0, last + 2.6, 0.3)), 0.35); clap(g, t, during(t, last + 1.0, last + 2.6, 0.3)); }
  },

  /** "This is a bench. The boy sits on the bench." */
  bench(t, T) {
    this.leave(this.things.desk, t, -0.24, FLOOR, -2.05, 1.08, 0.1);
    const s = 1.24, z = -2.18, sit = T.sit;
    this.come(this.things.bench, t, [0, FLOOR, -2.0, 1.52, 0.12, 0, 0], [0, FLOOR, z, s, 0, 0, 0], sit - 1.05, 0.5);
    const b = this.walk('boy', t, [[sit - 1.6, 2.7, -1.72], [sit - 0.12, 0.05, -1.72]], 0, { keep: 0.85, run: 0.35 });
    b.group.visible = t > sit - 1.6;
    const down = after(t, sit - 0.1, 0.45);
    this.sitting(b, 0.05, z, s, down, t, after(t, sit + 0.5, 0.4));
    if (down > 0.5) look(b, t % 2.6 < 1.4 ? 'happy' : 'open', 'laugh');
  },

  /** The boy sat on the bench that stands at z, `s` its size: his hands on the edge of it, his legs swinging. */
  sitting(b, x, z, s, down, t, swing) {
    if (down <= 0) return;
    b.group.position.x = x;
    b.group.position.z = mix(b.group.position.z, z + 0.1, down);
    sitOn(b, 0.4 * s, down, t, swing * 0.75);
    b.body.rotation.x += 0.12 * Math.sin(down * Math.PI);
    b.body.rotation.z += 0.05 * Math.sin(t * 2.2) * swing;
    for (const i of [0, 1]) armTo(b, i, (i ? 1 : -1) * 0.26, 0.03, 0.1, down);
  },

  /** "This is a school bag. The boy takes out his book." */
  bag(t, T) {
    const s = 1.24, z = -2.18, bx = 0.62, slide = after(t, 0, 0.45);
    // The bench he sits on moves over to make room.
    this.put(this.things.bench, mix(0, bx, slide), FLOOR, z, s);
    const b = this.stand('boy', 0, z + 0.1);
    this.sitting(b, mix(0.05, 0.6, slide), z, s, 1, t, 0.5 * (1 - after(t, T.zip - 0.4, 0.3)) + 0.5 * after(t, T.out + 1.6, 0.4));
    const home = [-0.22, FLOOR, -1.98, 1.0, 0.1, 0, 0];
    const bag = this.come(this.things.bag, t, [-0.36, FLOOR, -1.9, 1.3, 0.1, 0, 0], home, T.zip - 0.55, 0.45);
    const run = clamp01((t - T.zip) / 0.42), back = after(t, T.zip + 0.4, 0.3);
    bag.userData.open(run, back);
    bag.updateWorldMatrix(true, true);
    const out = after(t, T.out - 0.1, 0.5), take = after(t, T.out + 0.5, 0.5);
    b.body.rotation.z += 0.34 * during(t, T.zip - 0.35, T.out + 0.4, 0.3);
    // His hand on the zip, then in the bag, then up with the book.
    A.setFromMatrixPosition(bag.userData.slider.matrixWorld);
    const on = during(t, T.zip - 0.3, T.zip + 0.55, 0.25);
    if (on > 0) reachFor(b, 0, A.x + 0.03, A.y + 0.02, A.z + 0.05, on);
    const book = this.things.hisBook;
    if (t > T.zip + 0.4) {
      A.set(0.02, mix(0.42, 0.93, out), 0.04 + 0.1 * out).applyMatrix4(bag.matrixWorld);
      B.set(b.group.position.x, FLOOR + 0.4 * s + 0.24, b.group.position.z + 0.33);
      const y = mix(A.y, B.y, after(t, T.out + 0.4, 0.3));
      A.lerp(B, take); A.y = y; A.z += 0.14 * Math.sin(take * Math.PI);
      this.put(book, A.x, A.y, A.z, mix(1.0, 1.08, take), mix(0.1, 0, take), -0.12 * take, mix(0.06, 0, take));
      reachFor(b, 0, A.x + mix(0.12, -0.19, take), A.y + mix(0.12, -0.04, take), A.z + 0.02, after(t, T.zip + 0.45, 0.2));
      reachFor(b, 1, A.x + 0.19, A.y - 0.04, A.z + 0.02, after(t, T.out + 0.45, 0.4));
    }
    const watch = during(t, T.zip - 0.4, T.out + 1.0, 0.3);
    faceTo(b, -0.1, 1.2, -1.5, 0.4 * watch, watch);
    if (take > 0.5) look(b, t % 2.6 < 1.4 ? 'happy' : 'open', 'laugh');
  },

  /** "This is a book. The girl opens her book." */
  book(t, T) {
    this.leave(this.things.bag, t, -0.22, FLOOR, -1.98, 1.0, 0.1);
    const s = 1.18, X0 = -0.26, Z0 = -2.28, open = T.open;
    this.come(this.things.book, t, [-0.44, FLOOR + 0.02, -1.92, s, 0, -0.06, 0], [X0, FLOOR + 0.02, Z0, s, 0, -0.06, 0], open - 0.45, 0.45);
    const c = smooth((t - open) / 0.95), turn = open + 2.6, l = smooth((t - turn) / 1.05);
    this.things.book.userData.open(c, l);
    const g = this.walk('girl', t, [[0.3, 2.7, -1.95], [Math.max(1.5, open - 0.55), 1.1, -2.05]], -0.3, { keep: 0.75 });
    // Her hand takes the edge of the cover (then of the page) and sends it over.
    const sends = (k, from, high) => {
      const a = Math.PI * 0.965 * k, m = during(t, from - 0.35, from + 0.62, 0.28);
      if (m > 0) { reachFor(g, 0, X0 + Math.cos(a) * BOOK.w * s, FLOOR + high, Z0 + 0.06 + Math.sin(a) * BOOK.w * s, m); g.body.rotation.z += 0.1 * m; }
    };
    sends(c, open, 0.72); sends(l, turn, 0.6);
    const reads = after(t, open + 0.9, 0.4);
    faceTo(g, 0.05, 1.1, -1.4, 0.3, 0.8);
    if (reads > 0.5 && t < turn - 0.35) show(g, 0, during(t, open + 1.0, turn - 0.3, 0.3), 0.35);
    if (t > turn + 1.0) { look(g, t % 2.6 < 1.5 ? 'happy' : 'open', 'laugh'); show(g, 0, after(t, turn + 1.1, 0.4), 0.35); } else if (reads > 0.5) look(g, 'open', 'laugh');
  },

  /** The notebook on the stand, and where a place on its page is. */
  page() {
    const n = this.put(this.things.notebook, NOTE_AT.x, FLOOR, NOTE_AT.z, NOTE_AT.s, 0, -0.14);
    n.updateWorldMatrix(true, true);
    return (x, y, off = 0.03) => A.set(x, y, off).applyMatrix4(n.userData.marks.matrixWorld);
  },

  /** "This is a pencil. She writes with her pencil." */
  pencil(t, T) {
    if (t < 0.3) { this.leave(this.things.book, t, -0.26, FLOOR + 0.02, -2.28, 1.18, 0, -0.06); this.things.book.userData.open(1, 1); }
    const start = T.write, each = 0.95, end = start + each * 3;
    const P = this.things.pencil; P.children[0].position.x = -0.5;
    this.come(P, t, [-0.12, 1.38, -1.75, 1.74, 0, 0.2, 0.4], [-0.42, FLOOR + 0.06, -1.74, 1.12, 0, 0, 0], start - 1.0, 0.5);
    const seen = after(t, start - 1.1, 0.45), g = this.stand('girl', 1.0, -1.95, -0.3);
    const at = this.page(); this.things.notebook.scale.setScalar(Math.max(0.001, NOTE_AT.s * seen)); this.things.notebook.visible = seen > 0.01;
    this.things.notebook.updateWorldMatrix(true, true);
    const ks = [0, 1, 2].map((i) => clamp01((t - start - i * each) / (each - 0.12))), now = t >= start + 2 * each ? 2 : t >= start + each ? 1 : 0;
    this.things.notebook.userData.marks.userData.write(SMALL_A.map((work, i) => ({ id: `a${i}`, work, k: ks[i], color: '#59606e', wide: 0.027 })));
    const pen = penAt(SMALL_A[now], ks[now]), near = after(t, start - 0.35, 0.3) * (1 - after(t, end, 0.35));
    this.atPage(g, t, near, at, pen, now, start, each, end);
    if (near < 1) armTo(g, 0, -0.4, 0.2, 0.26, seen * (1 - near));
    at(pen.x, pen.y, 0.006);
    handAt(g, 0, C);
    if (seen > 0.5) {
      B.copy(C).add(D.set(-0.05, -0.1, 0.05));
      A.lerpVectors(B, A, near);
      this.stick(this.things.pencilInHand, C.x - A.x + 0.02, C.y - A.y + 0.05, C.z - A.z + 0.03, 0.46);
    }
    if (t > end) look(g, t % 2.6 < 1.4 ? 'happy' : 'open', 'laugh');
  },

  /** The girl beside her page: she stands to the right of the letter she is at, and moves along with it. */
  atPage(g, t, near, at, pen, now, start, each, end) {
    const along = mix(mix(A_AT[0], A_AT[1], after(t, start + each - 0.2, 0.35)), A_AT[2], after(t, start + each * 2 - 0.2, 0.35));
    const x = mix(1.2, NOTE_AT.x + along * NOTE_AT.s + 0.5, after(t, start - 0.55, 0.4) * (1 - after(t, end + 0.05, 0.5)));
    g.group.position.x = Math.max(x, 0.1);
    g.group.position.z = -1.78;
    g.group.rotation.y = mix(-0.25, -0.5, near);
    at(pen.x, pen.y, 0.03);
    if (near > 0) { g.body.rotation.x += 0.05 * near; reachFor(g, 0, A.x + 0.13, A.y + 0.07, A.z + 0.1, near); }
    at(pen.x, pen.y, 0.03);
    faceTo(g, A.x, A.y, A.z + 0.2, 0.3 * near, near);
  },

  /** "This is an eraser. It rubs out the pencil marks." */
  eraser(t, T) {
    const start = T.rub, each = 0.8, end = start + each * 3;
    this.come(this.things.eraser, t, [-0.22, 1.34, -1.84, 1.52, -0.25, 0.25, 0.2], [-0.62, FLOOR + 0.13, -1.76, 0.6, 0.25, 0, 0], start - 0.95, 0.5);
    const g = this.stand('girl', 1.0, -1.95, -0.3), at = this.page();
    const ks = [0, 1, 2].map((i) => clamp01((t - start - i * each) / (each - 0.08))), now = t >= start + 2 * each ? 2 : t >= start + each ? 1 : 0;
    const list = SMALL_A.map((work, i) => ({ id: `a${i}`, work, k: 1, color: '#59606e', wide: 0.027 }));
    RUBS.forEach((work, i) => list.push({ id: `r${i}`, work, k: ks[i], wide: 0.15, rub: true }));
    this.things.notebook.userData.marks.userData.write(list);
    const pen = penAt(RUBS[now], ks[now]), near = after(t, start - 0.35, 0.3) * (1 - after(t, end, 0.35));
    this.atPage(g, t, near, at, pen, now, start, each, end);
    if (near < 1) armTo(g, 0, -0.32, 0.3, 0.3, after(t, start - 0.8, 0.3) * (1 - near));
    at(pen.x, pen.y, 0.04);
    handAt(g, 0, C);
    if (t > start - 0.7) { B.set(C.x - 0.04, C.y - 0.01, C.z + 0.05); A.lerpVectors(B, A, near); this.put(this.things.eraserInHand, A.x, A.y, A.z, 0.24, 0, 0, -0.5); }
    // Tiny crumbs fall from under it.
    this.crumbs.forEach((one, i) => {
      const from = start + i * ((each * 3) / this.crumbs.length) + 0.08, a = t - from;
      if (a < 0 || a > 6) return;
      const j = Math.min(2, Math.floor((from - start) / each)), k = clamp01((from - start - j * each) / each), p = penAt(RUBS[j], k);
      at(p.x, p.y, 0.05);
      const floor = FLOOR + 0.012, y = Math.max(floor, A.y - 2.6 * a * a), fell = clamp01(a / 0.5);
      one.visible = true; one.position.set(A.x + 0.1 * Math.sin(i * 2.3) * fell, y, A.z + (0.08 + 0.07 * (i % 3)) * fell); one.scale.setScalar(1 - after(a, 5, 0.8));
    });
    if (t > end) look(g, t % 2.6 < 1.4 ? 'happy' : 'open', 'laugh');
  },

  /** "This is a clock. Tick, tock! It tells us the time." */
  clockStep(t, T) {
    const [tick, tock] = T.tick, c = this.things.clock;
    if (t < 0.3) { this.page(); this.things.notebook.scale.multiplyScalar(1 - after(t, 0, 0.28)); this.things.notebook.userData.marks.userData.write([]); }
    // It leans one way at "tick" and the other at "tock", once each; its red hand jumps at both.
    const lean = 0.16 * during(t, tick - 0.06, tock - 0.02, 0.14) - 0.16 * during(t, tock - 0.06, tock + 0.42, 0.14);
    const jump = 5 * (after(t, tick - 0.04, 0.1) + after(t, tock - 0.04, 0.1));
    const sweep = smooth((t - T.time) / 1.8), hours = 2 + sweep, seconds = jump + (60 - 10) * sweep;
    c.userData.set(hours, seconds);
    this.put(c, 0, 1.52, -2.5, 1.66 * pop(t, 0.1, 0.5), 0, 0, lean);
    // It stands in the hollow of a wooden block, and rocks there.
    this.put(this.things.clockFoot, 0, FLOOR, -2.5, pop(t, 0.05, 0.4));
    const cheerAt = T.time + 1.9;
    for (const [name, x, from, turn] of [['girl', 1.24, 1.2, -0.45], ['boy', -1.24, -2.8, 0.45]]) {
      const who = this.walk(name, t, [[0.05, from, name === 'girl' ? -1.78 : -2.0], [name === 'girl' ? 0.6 : 1.4, x, -2.0]], turn, { keep: 0.7 });
      const i = name === 'boy' ? 1 : 0, up = after(t, T.time - 0.2, 0.35) * (1 - after(t, cheerAt + 1.6, 0.4));
      faceTo(who, 0, 1.75, -2.0, 0.45, 1);
      who.head.rotation.x -= 0.12;
      who.head.rotation.z += -lean * 0.8;
      // They point up at it as it tells the time.
      if (up > 0) reachFor(who, i, x + (i ? 0.42 : -0.42), 1.62, -2.0, up);
      if (t > cheerAt) { look(who, 'happy', 'laugh'); who.group.position.y += hop(t, cheerAt, 0.08, 0.4); }
    }
  },

  /** "This is a dustbin. The girl throws paper in the dustbin." */
  dustbin(t, T) {
    this.leave(this.things.clock, t, 0, 1.52, -2.5, 1.66);
    this.leave(this.things.clockFoot, t, 0, FLOOR, -2.5, 1);
    this.things.clock.userData.set(3, 0);
    const pick = T.throw - 0.1, drop = Math.max(T.bin + 0.1, pick + 1.15), s = 1.12, bin = [-0.2, -2.05];
    const b = this.come(this.things.bin, t, [0, FLOOR, -1.98, 1.36, 0.15, 0, 0], [bin[0], FLOOR, bin[1], s, 0.28, 0, 0], pick - 0.75, 0.5);
    b.updateWorldMatrix(true, true);
    // Two balls of paper lie there. She throws one in at the words, and then, as nobody has more to say, the other.
    const again = drop + 3.3, throws = [
      { ball: this.things.paper, lie: [1.06, FLOOR + 0.11, -1.72], pick, drop, pats: 1.5 },
      { ball: this.things.paper2, lie: [0.36, FLOOR + 0.11, -1.68], pick: again, drop: again + 1.2, pats: 2.0 },
    ];
    const g = this.walk('girl', t, [
      [0.2, 1.24, -2.0], [1.0, 1.5, -1.86], [pick + 0.3, 1.5, -1.86], [drop - 0.3, 0.7, -1.88],
    ], -0.45, { keep: 0.7 });
    const one = throws[t < again - 1.2 ? 0 : 1];
    const down = during(t, one.pick - 0.5, one.pick + 0.42, 0.42);
    if (down > 0) stoop(g, down);
    // Her hand goes to the ball on the floor, carries it, and holds it over the lid.
    if (down > 0 && t < one.pick + 0.1) reachFor(g, 0, one.lie[0] + 0.05, one.lie[1] + 0.05, one.lie[2], after(t, one.pick - 0.45, 0.35));
    else if (t > one.pick && t < one.drop + 0.6) {
      const p = g.group.position, lift = after(t, one.drop - 0.32, 0.3);
      A.set(mix(p.x - 0.36, bin[0] + 0.3, lift), mix(FLOOR + 0.42, FLOOR + 0.98, lift), mix(p.z + 0.2, bin[1] + 0.46, lift));
      reachFor(g, 0, A.x, A.y, A.z, 1 - after(t, one.drop + 0.2, 0.3));
    }
    let swing = 0;
    for (const { ball, lie, pick: from, drop: to } of throws) {
      // On the floor, in her hand, over the lid, and in.
      const has = after(t, from - 0.12, 0.12), fly = clamp01((t - to) / 0.34);
      handAt(g, 0, C);
      A.set(C.x - 0.07, C.y - 0.03 + 0.08 * after(t, to - 0.32, 0.3), C.z + 0.05);
      B.set(...lie).lerp(A, has);
      if (fly > 0) { C.set(0, 0.86, 0.02).applyMatrix4(b.matrixWorld); B.lerp(C, fly); B.y += 0.16 * Math.sin(fly * Math.PI); }
      if (fly < 1) this.put(ball, B.x, B.y, B.z, (0.9 - 0.2 * fly) * pop(t, 0.15, 0.4), fly * 5 + lie[0], fly * 4);
      const a = t - to - 0.12;
      if (a > 0 && a < 3) swing = 1.0 * Math.exp(-1.5 * a) * Math.abs(Math.cos(a * 5.2)) * Math.min(1, a * 9);
    }
    b.userData.swing(swing);
    const seeks = t < one.pick;
    faceTo(g, seeks ? one.lie[0] : bin[0], seeks ? 0.6 : 1.2, -1.6, 0.25, t < one.drop + 0.8 ? 1 : 0);
    // Clean hands: pat, pat, and a smile.
    for (const { drop: to, pats } of throws) {
      const dusts = during(t, to + 0.65, to + 0.65 + pats, 0.25);
      if (dusts > 0) { const q = Math.sin(t * 9) * 0.07; armTo(g, 0, -0.02, 0.22 + q, 0.3, dusts); armTo(g, 1, 0.02, 0.22 - q, 0.3, dusts); }
    }
    if (t > drop + 0.4) look(g, t % 2.6 < 1.5 ? 'happy' : 'open', 'laugh');
  },

  /** "This is a fan. Whirr! The fan goes round and round." */
  fan(t, T) {
    this.leave(this.things.bin, t, -0.2, FLOOR, -2.05, 1.12, 0.28);
    const f = this.things.fan, slow = T.whirr, fast = T.round;
    // It speeds up at "whirr", and again at "round and round": the angle is the sum of two ramps.
    const ramp = (from, over, top) => { const a = Math.max(0, t - from), r = Math.min(a, over); return (top * r * r) / (2 * over) + top * Math.max(0, a - over); };
    const blur = after(t, fast - 0.15, 0.9), wind = 0.3 * after(t, slow + 0.4, 0.7) + 0.7 * blur;
    f.userData.spin(0.35 + ramp(slow - 0.05, 0.8, 5.5) + ramp(fast - 0.15, 0.9, 13), 0.85 * blur);
    this.put(f, 0, 3.6, -3.6, 1.28 * pop(t, 0.08, 0.5), 0, -0.13);
    const d = this.put(this.things.desk, 0, FLOOR, -2.05, 0.95 * pop(t, 0.15, 0.4)), sheet = this.things.loose;
    d.updateWorldMatrix(true, true);
    A.set(0.0, 0.73, -0.14).applyMatrix4(d.matrixWorld);
    this.put(sheet, A.x, A.y, A.z, 1.1 * pop(t, 0.25, 0.4), 0.05 + 0.05 * Math.sin(t * 5) * wind, 0.26);
    sheet.userData.blow(t, wind * 1.5);
    [['boy', -0.98, 0.25], ['girl', 0.98, -0.25]].forEach(([name, x, turn], i) => {
      const who = this.stand(name, x, -1.98, turn);
      who.group.scale.setScalar(Math.max(0.001, pop(t, 0.1 + i * 0.1, 0.4)));
      faceTo(who, 0, 2.6, -2.2, 0.4, 1);
      who.head.rotation.x -= 0.1;
      flutter(who, t, wind);
      if (wind > 0.5) {
        look(who, 'happy', 'laugh');
        const k = after(t, fast + 0.4, 0.5);
        for (const j of [0, 1]) armTo(who, j, (j ? 1 : -1) * (0.42 + 0.02 * Math.sin(t * 6 + j)), 0.44 + 0.05 * Math.sin(t * 5 + j * 2), 0.12, k);
        who.body.rotation.z += 0.05 * Math.sin(t * 2.4 + i) * k;
      } else look(who, 'open', t > slow ? 'laugh' : 'smile');
    });
  },

  /** "Blackboard, chalk, duster, desk, bench, bag, book, pencil, eraser, clock, dustbin and fan. Bye bye, kids!" */
  bye(t, T) {
    this.riserUp(1);
    const all = [['boy', -0.8, 0.08], ['teacher', 0, 0], ['girl', 0.8, -0.08]].map(([name, x, turn]) => this.stand(name, x, ROW_Z.folk, turn, FLOOR + RISER));
    let now = -1;
    T.names.forEach((from, i) => { if (t >= from - 0.08) now = i; });
    const lit = (i) => { const from = T.names[i] - 0.08, to = Math.min(T.names[i + 1] ?? T.bye, from + 1.3); return after(t, from, 0.14) * (1 - after(t, to - 0.06, 0.16)); };
    this.rows(() => 1, lit);
    ROWS.forEach((one, i) => { if (!one.hang) this.things[one.key].position.y += hop(t, T.names[i] - 0.02, 0.09, 0.36); });
    const spin = Math.max(0, t - T.names[11]);
    this.things.fan.userData.spin(0.35 + Math.min(spin, 0.6) ** 2 * 6 + Math.max(0, spin - 0.6) * 7, 0);
    const bye = after(t, T.bye - 0.1, 0.35);
    all.forEach((who, j) => {
      who.group.scale.setScalar(ROW_FOLK);
      if (now >= 0 && bye < 1) { const one = ROWS[now]; faceTo(who, one.x * 1.2, one.hang ?? (one.back ? 1.1 : 0.7), -1.6, 0.35 * (1 - bye), 1 - bye); }
      wave(who, j === 0 ? 0 : 1, t + j * 0.3, bye);
      look(who, bye > 0.5 && (t + j) % 2.6 < 1.3 ? 'happy' : 'open', bye > 0.5 ? 'laugh' : 'smile');
      who.hips.position.y += 0.03 * Math.abs(Math.sin(t * 5 + j)) * bye;
    });
  },
});

const BOARD_Z = -2.68;
/** Where the teacher waits beside the board. */
const SIDE = 1.5;
const NOTE_AT = { x: -0.24, z: -2.15, s: 1.16 };
const D = new THREE.Vector3();
