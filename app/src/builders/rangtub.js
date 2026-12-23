/**
 * "Sorting by colour" as a little play on one plain page
 * (tools/build/sortcolour.js, page app/stages/rangtubpage.json).
 *
 *   rangtub   a low wide stand, a girl, a cane basket of eight mixed things,
 *             and big tubs: red, blue, yellow, and later green
 *
 * Every thing goes the same way: out of the basket and up in her hands, big,
 * as its colour is named; the tubs glint one after another while she looks
 * along them, and the thing and its own tub glow together; then it flies over
 * in an arc and lands beside the others of its colour. Nothing ever leaves its
 * tub again: the piles that grow are the lesson.
 *
 * When each word is said is in rangtub-plan.js. Everything here is a sum of the
 * step's own clock (lesson-seconds.js): every headset shows the same moment,
 * and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { mergeParts, place } from './terrain.js';
import { armTo, cheer, clap, gaze, handAt, look, makeGirl, point, rest, stride, unmakeGirl, wave } from './rangtub-girl.js';
import { TUB, makeBasket, makeThing, makeTub, paint } from './rangtub-things.js';
import { COLOURS, THINGS, TIMES, TITLES } from './rangtub-plan.js';

/* ------------------------------------------------------------- the plan -- */

/** The stand's top and its front edge. */
const TOP = 0.4, FRONT = -1.9;
/** Metres to the side that are `px` from the middle of the flat view, at `z`; and the height that is `px` down the picture. */
const side = (px, z) => (px * -z) / 437;
const height = (py, z) => 1.25 + ((360 - py) * -z) / 437;

const KEYS = Object.keys(COLOURS);
/** The row of tubs: with three, and moved a little back to make room for four. */
const ROW3 = { z: -2.42, px: [-132, 54, 240, 760] };
const ROW4 = { z: -2.86, px: [-200, -43, 114, 271] };
const WIDE = 0.97;
/** Where the two things of a colour lie in their tub, in tubs: [x, y, z, roll], and how big a thing is there. */
const SLOT = [[-0.2, 0.7, -0.14, 0.14], [0.2, 0.61, 0.07, -0.12]], IN_TUB = 0.5;
const slotOf = THINGS.map(([, colour], i) => THINGS.slice(0, i).filter(([, c]) => c === colour).length);

/** The girl: beside the basket, and where she shows a thing (nearer in, while there are three tubs). */
const GIRL_Z = -2.16, GIRL = 1.05, HOME = side(-356, GIRL_Z), SHOW3 = side(-296, GIRL_Z), SHOW4 = side(-352, GIRL_Z);
const CANE = { x: side(-486, -2.3), z: -2.3, wide: 0.76 };
/** The eight in the basket, in baskets: [x, y, z, roll]. The first out lies on top. */
const HEAP = [
  [-0.05, 0.98, 0.0, 0.2], [0.27, 0.84, 0.02, -0.25], [-0.3, 0.8, 0.04, 0.35], [0.06, 0.72, 0.22, 0],
  [0.16, 0.66, -0.12, -0.2], [-0.2, 0.62, 0.2, 0.1], [-0.12, 0.6, -0.1, -0.1], [0.22, 0.56, 0.16, 0.15],
];
const IN_CANE = 0.44;
/** How tall a thing is in her hands, in metres, and how far it is moved from the usual place so that her hands touch it. */
const HELD = 1.1, HOLD = { x: 0.76, y: 1.98, z: -2.16 };
const GRIP = { shirt: [0, -0.02], bucket: [-0.02, -0.02], towel: [0, 0], ball: [-0.05, -0.05], duck: [-0.02, -0.05], mug: [0.03, 0.03] };
/** A cup and a bucket are tipped over a little more up there, so the child sees into them. */
const TIP = { bucket: 0.32, mug: 0.42 };
const FLY = 0.9;

const WORD = { x: 192, y: 128, h: 50, z: -2.7 };
const SMALL = { h: 31 };

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
const ramp = (t, from, to) => smooth((t - from) / (to - from));
const during = (t, from, to, soft = 0.2) => smooth(Math.min((t - from) / soft, (to - t) / soft));
const pop = (t, at, long = 0.36) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.25 * Math.sin(Math.PI * u)); };
const jump = (t, from, high, long = 0.42) => { const u = (t - from) / long; return u <= 0 || u >= 1 ? 0 : high * 4 * u * (1 - u); };

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
/** The language the class hears: a headset is only told it by the clip that plays (see space-labels.js). */
function spokenLanguage() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang;
}

/* -------------------------------------------------------- set and light -- */

const quiet = (mesh, casts = false, takes = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; return mesh; };

/** A slab lying down with round corners, its top at 0. */
function slab(w, d, r, thick, bevel = 0.02) {
  const a = w / 2 - bevel - r, b = d / 2 - bevel - r, s = new THREE.Shape();
  s.absarc(a, b, r, 0, Math.PI / 2, false);
  s.absarc(-a, b, r, Math.PI / 2, Math.PI, false);
  s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5, false);
  s.absarc(a, -b, r, Math.PI * 1.5, TAU, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -thick + bevel, 0);
  return g;
}

/** A soft round of light, white so that it can be any colour; and a four-pointed gleam. */
function picture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
const softRound = () => picture((ctx) => {
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of [[0, 1], [0.5, 0.75], [0.75, 0.3], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
});
const gleam = () => picture((ctx) => {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(128, 6);
  for (const [x, y] of [[250, 128], [128, 250], [6, 128], [128, 6]]) ctx.quadraticCurveTo(128, 128, x, y);
  ctx.fill();
});
function sprite(map, color, order) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
  s.renderOrder = order;
  return quiet(s);
}

/* ------------------------------------------------------------ the words -- */

/** The outline of one letter as shapes, in em (see letter3d.js: y comes pointing down). */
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
/** A solid word 1 m tall in its capitals, each letter with a dark edge all round it. */
function solidWord(text, color, edge, font) {
  const em = 1 / 0.714, group = new THREE.Group(), gap = 0.13;
  const face = new THREE.MeshStandardMaterial({ color, roughness: 0.5, toneMapped: false, emissive: new THREE.Color(color), emissiveIntensity: 0 });
  const dark = new THREE.MeshBasicMaterial({ color: edge, toneMapped: false });
  let pen = 0;
  const made = [];
  for (const char of text) {
    if (char === ' ') { pen += 0.26; continue; }
    const shapes = shapesFor(font.glyphs[char], font.unitsPerEm);
    const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 3, curveSegments: 10 });
    const e = new THREE.ExtrudeGeometry(shapes, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 });
    g.computeBoundingBox();
    const low = g.boundingBox.min.x, wide = g.boundingBox.max.x - low;
    g.translate(pen - low, 0, 0.02); e.translate(pen - low, 0, -0.045);
    pen += wide + gap;
    made.push([g, face], [e, dark]);
  }
  for (const [g, m] of made) { g.translate(-(pen - gap) / 2, 0, 0); g.scale(em, em, em); group.add(quiet(new THREE.Mesh(g, m))); }
  return { group, face };
}
let hindiFace = null;
const loadHindi = () => { hindiFace ??= new FontFace('RangHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((error) => console.error('[rangtub] could not load the Hindi letters', error)); return hindiFace; };
/** A Hindi word, drawn by the browser, which joins the letters: the dark edge first, the colour over it. */
function hindiWord(text, color, edge) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280; canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.font = '200px RangHindi, sans-serif';
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = edge; ctx.lineWidth = 18; ctx.strokeText(text, 640, 245);
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 3; ctx.fillText(text, 640, 245); ctx.strokeText(text, 640, 245);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // 1 m of this is about one capital: the word is sized with its English.
  return quiet(new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.68), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false, fog: false })));
}

/* -------------------------------------------------------------- the play -- */

AFRAME.registerComponent('rangtub', {
  init() {
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);

    this.moon = quiet(new THREE.Mesh(new THREE.CircleGeometry(3.3, 80), new THREE.MeshBasicMaterial({ color: '#fbfaf8', fog: false, toneMapped: false })));
    this.moon.position.set(0, 1.3, -4.6);
    root.add(this.moon);

    root.add(quiet(new THREE.Mesh(mergeParts([
      { geometry: slab(5.7, 1.75, 0.4, 0.06), matrix: place(0, TOP, FRONT - 0.875), color: '#d9d0c8' },
      { geometry: slab(5.58, 1.66, 0.36, 0.38), matrix: place(0, TOP - 0.055, FRONT - 0.875), color: '#c2b7ad' },
    ]), paint(0.95)), false, true));

    const round = softRound(), star = gleam();
    this.tubs = KEYS.map((key) => {
      const tub = makeTub(COLOURS[key].color);
      tub.halo = sprite(round, COLOURS[key].color, -2);
      tub.star = sprite(star, '#ffffff', 6);
      root.add(tub.group, tub.halo, tub.star);
      return { ...tub, key, x: 0, y: 0, z: 0 };
    });
    this.things = THINGS.map(([kind, colour]) => {
      const one = makeThing(kind, COLOURS[colour].color);
      one.colour = KEYS.indexOf(colour);
      root.add(one.turn);
      return one;
    });
    this.halo = sprite(round, '#ffffff', -1);
    root.add(this.halo);
    this.basket = makeBasket();
    this.basket.scale.setScalar(CANE.wide);
    root.add(this.basket);
    this.girl = makeGirl();
    this.girl.group.scale.setScalar(GIRL);
    root.add(this.girl.group);
    this.write();
  },

  async write() {
    const [font] = await Promise.all([loadOutlines(), loadHindi()]);
    if (!this.el.parentNode) return;
    this.words = Object.fromEntries(Object.entries({ ...COLOURS, ...TITLES }).map(([key, w]) => {
      const group = new THREE.Group(), solid = solidWord(w.en, w.color, w.edge, font), hindi = hindiWord(w.hi, w.color, w.edge);
      hindi.position.set(0, -0.82, 0.02);
      group.add(solid.group, hindi);
      group.visible = false;
      this.root.add(group);
      return [key, { group, face: solid.face }];
    }));
    this.el.emit('object3dset', { type: 'mesh' });
  },

  tick() {
    if (!showing(this.el)) return;
    this.moon.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const step = Math.max(1, Math.min(10, stepNumber()));
    const at = TIMES[spokenLanguage()] ?? TIMES.en;
    const t = stepSeconds(), T = lessonSeconds();

    if (this.words) for (const w of Object.values(this.words)) { w.group.visible = false; w.face.emissiveIntensity = 0; }
    this.halo.material.opacity = 0;
    for (const tub of this.tubs) { tub.mat.emissiveIntensity = 0; tub.lip.emissive.set('#ffffff'); tub.lip.emissiveIntensity = 0; tub.halo.material.opacity = 0; tub.star.material.opacity = 0; }
    this.row(step < 8 ? 0 : 1, step < 8 ? 9 : -9);
    this.setBasket(CANE.x, TOP, CANE.z);

    const { girl } = this;
    rest(girl, T);
    girl.group.position.set(HOME, TOP, GIRL_Z);
    girl.group.rotation.set(0, 0, 0);
    look(girl, (T % 4.3) > 4.18 ? 'shut' : 'open', 'smile');

    if (step === 1) this.hello(t, T, at.hello);
    else if (step === 10) this.done(t, T, at.done);
    else this.sort(t, T, step, at.things[step - 2], at.tub);
    this.follow();
  },

  /** The row: `k` 0 with three tubs, 1 with four. The green one comes in `late` seconds ago, or not at all. */
  row(k) {
    this.tubs.forEach((tub, i) => {
      tub.z = mix(ROW3.z, ROW4.z, k);
      tub.x = mix(side(ROW3.px[i], ROW3.z), side(ROW4.px[i], ROW4.z), k);
      tub.y = TOP; tub.squash = 0; tub.up = 0;
      tub.yaw = Math.atan2(-tub.x, -tub.z);
      tub.group.visible = i < 3 || k > 0.001;
    });
    this.k4 = k;
  },
  hopTub(i, t, when, high = 0.12) {
    const tub = this.tubs[i];
    tub.y += jump(t, when, high, 0.4);
    tub.squash += 0.1 * Math.exp(-9 * Math.max(0, t - when - 0.4)) * (t > when + 0.4 ? Math.cos((t - when - 0.4) * 22) : 0) + 0.08 * during(t, when - 0.1, when + 0.06, 0.07);
  },
  glow(i, much) {
    const tub = this.tubs[i];
    tub.mat.emissiveIntensity = Math.max(tub.mat.emissiveIntensity, 0.32 * much);
    tub.halo.material.opacity = Math.max(tub.halo.material.opacity, 0.5 * much);
  },
  /** A gleam that runs along the front of the rim. */
  glint(i, t, when, long = 0.34) {
    const tub = this.tubs[i], u = (t - when) / long;
    if (u <= 0 || u >= 1) return;
    const k = Math.sin(Math.PI * u);
    tub.lip.emissiveIntensity = 0.45 * k;
    tub.star.material.opacity = k;
    tub.gleam = { a: mix(-0.9, 0.9, u), s: 0.1 + 0.2 * k };
  },

  /** Put everything that rides with a tub where the tub now is. */
  follow() {
    for (const tub of this.tubs) {
      tub.group.position.set(tub.x, tub.y, tub.z);
      tub.group.rotation.y = tub.yaw;
      tub.group.scale.set(WIDE * (1 + tub.squash * 0.5), WIDE * (1 - tub.squash), WIDE * (1 + tub.squash * 0.5));
      tub.halo.position.set(tub.x, tub.y + 0.42, tub.z - 0.55);
      tub.halo.scale.set(1.75, 1.75, 1);
      if (tub.star.material.opacity > 0) {
        const { a, s } = tub.gleam, z = Math.cos(a) * 0.49, b = a + tub.yaw;
        tub.star.position.set(tub.x + Math.sin(b) * 0.54 * WIDE, tub.y + WIDE * (TUB.high - TUB.slope * z + 0.02), tub.z + Math.cos(b) * 0.54 * WIDE);
        tub.star.scale.set(s, s, 1);
      }
      tub.star.visible = tub.star.material.opacity > 0; tub.halo.visible = tub.halo.material.opacity > 0.004;
    }
    this.things.forEach((one, i) => { if (one.stay) this.lay(one, this.slot(i), 0.03 * one.hop); });
    this.halo.visible = this.halo.material.opacity > 0.004;
  },
  /** The place of thing `i` in its tub, as the tub now stands. */
  slot(i) {
    const tub = this.tubs[THINGS[i] ? this.things[i].colour : 0], [x, y, z, roll] = SLOT[slotOf[i]];
    const c = Math.cos(tub.yaw), n = Math.sin(tub.yaw);
    return { x: tub.x + (x * c + z * n) * WIDE, y: tub.y + (y * (1 - tub.squash) + tub.up) * WIDE, z: tub.z + (z * c - x * n) * WIDE, roll, yaw: tub.yaw, size: IN_TUB * WIDE };
  },
  lay(one, p) {
    one.turn.visible = true;
    one.turn.position.set(p.x, p.y, p.z);
    one.turn.rotation.set(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0);
    one.turn.scale.setScalar(p.size);
  },
  /** The place of thing `i` in the basket. */
  heap(i, shake = 0, T = 0) {
    const [x, y, z, roll] = HEAP[i], b = this.basket.position, c = CANE.wide;
    return {
      x: b.x + (x + 0.03 * shake * Math.sin(T * 17 + i * 2.1)) * c, y: b.y + (y + 0.13 * shake * Math.abs(Math.sin(T * 8 + i * 1.3))) * c, z: b.z + z * c,
      roll: roll + 0.3 * shake * Math.sin(T * 13 + i), size: IN_CANE * c,
    };
  },
  /** Everything before thing `now` is in its tub, everything after it in the basket. */
  setThings(now, shake = 0, T = 0) {
    this.things.forEach((one, i) => {
      one.mat.emissiveIntensity = 0;
      one.stay = i < now; one.hop = 0;
      if (i > now) this.lay(one, this.heap(i, shake, T));
    });
  },
  setBasket(x, y, z, pitch = 0) { this.basket.position.set(x, y, z); this.basket.rotation.set(pitch, Math.atan2(-x, -z), -0.06, 'YXZ'); },

  /** A word: at the one usual place, or small over tub `over`. */
  word(key, t, when, again = -9, over = -1, till = 99) {
    const w = this.words?.[key], size = pop(t, when - 0.1) * (1 - ramp(t, till - 0.15, till));
    if (!w || size <= 0.01) return;
    const lit = Math.max(during(t, when, when + 0.8), during(t, again, again + 0.8));
    const h = over < 0 ? WORD.h : SMALL.h, tub = this.tubs[over];
    const z = over < 0 ? WORD.z : tub.z - 0.35;
    w.group.visible = true;
    // Over a tub it stands on the line from the eye to the tub's middle.
    if (over < 0) w.group.position.set(side(WORD.x, z), height(WORD.y, z), z);
    else w.group.position.set((tub.x / tub.z) * z, height(this.overY, z), z);
    w.group.scale.setScalar((h * -z / 437) * size * (1 + 0.08 * lit));
    w.face.emissiveIntensity = 0.12 * lit;
  },

  /** 1. She walks in with the basket and waves. The things jiggle; the tubs hop as they are named. */
  hello(t, T, at) {
    const { girl } = this, gone = ramp(t, 0, 0.95), down = ramp(t, 0.95, 1.35);
    const x = mix(-3.3, HOME, gone), going = during(t, -0.3, 0.98, 0.15);
    girl.group.position.x = x;
    girl.group.rotation.y = 0.55 * going;
    stride(girl, (HOME + 3.3) * gone, going);
    // She brings it in at her side, so her face is seen, and sets it down there.
    this.setBasket(mix(x - 0.6, CANE.x, down), TOP + mix(0.2, 0, down) + 0.05 * Math.sin(Math.PI * down), CANE.z);
    const b = this.basket.position, hold = 1 - ramp(t, 1.2, 1.45);
    handAt(girl, 0, b.x + 0.33, b.y + 0.42, b.z + 0.2, hold);
    const hi = during(t, 0.3, Math.max(2.3, at.sort + 0.1), 0.2);
    wave(girl, 1, T, hi);
    if (hi > 0.3) look(girl, 'open', 'laugh');
    // "Things by colour": the jumble shakes, and she looks at it.
    const shake = during(t, at.sort, at.sort + 1.35, 0.2);
    this.setThings(-1, shake, T);
    const turn = during(t, at.sort, at.red - 0.7, 0.3);
    girl.head.rotation.y = -0.5 * turn;
    gaze(girl, -turn);
    this.word('hello', t, at.sort);
    // "Look at the tubs."
    const show = ramp(t, at.red - 0.6, at.red - 0.2);
    point(girl, 1, 0.12, show);
    girl.group.rotation.y += 0.3 * show;
    girl.head.rotation.y += 0.35 * show;
    gaze(girl, show, 0);
    if (t > at.red) look(girl, t > at.yellow + 0.8 ? 'happy' : 'open', 'laugh');
    this.overY = 304;
    ['red', 'blue', 'yellow'].forEach((key, i) => {
      this.hopTub(i, t, at[key], 0.16);
      this.glow(i, during(t, at[key], at[key] + 0.8));
      this.word(key, t, at[key], -9, i);
    });
  },

  /** 2 to 9. One thing, from the basket to its tub. */
  sort(t, T, step, [name, again, go], tubIn) {
    const { girl } = this, i = step - 2, one = this.things[i], tub = one.colour, key = KEYS[tub];
    const from = step === 8 ? name - 0.6 : 0, up = Math.max(name, from + 0.55), land = go + FLY;
    this.setThings(i);

    // 8. The green tub slides in, and the others make room.
    if (step === 8) {
      const k = ramp(t, tubIn, tubIn + 0.95);
      this.row(k);
      const g = this.tubs[3];
      g.group.visible = t > tubIn - 0.05;
      g.x = mix(side(860, ROW4.z), side(ROW4.px[3], ROW4.z), k); g.yaw = Math.atan2(-g.x, -g.z);
      g.squash = 0.07 * during(t, tubIn + 0.85, tubIn + 1.15, 0.12);
      this.glow(3, during(t, tubIn + 0.6, tubIn + 1.5));
      const see = during(t, tubIn, from + 0.1, 0.25);
      point(girl, 1, 0.1, see);
      girl.head.rotation.y = 0.5 * see; gaze(girl, see);
      if (see > 0.2) look(girl, 'open', 'laugh');
    }

    // The girl: to the basket, in to show, and home again.
    const inward = ramp(t, from + 0.2, up + 0.05), home = ramp(t, land + 0.35, land + 0.95), show = mix(SHOW3, SHOW4, this.k4);
    const k = inward * (1 - home);
    girl.group.position.x = mix(HOME, show, k);
    stride(girl, Math.abs(show - HOME) * k, Math.max(during(t, from + 0.25, up, 0.1), during(t, land + 0.4, land + 0.9, 0.1)) * (step < 8 ? 0.8 : 0.3));

    // The thing: up out of the basket, held, thrown in an arc, landed.
    const lift = ramp(t, from + 0.12, up + 0.05), [gx, gy] = GRIP[one.kind];
    const held = { x: girl.group.position.x + HOLD.x + gx, y: HOLD.y + gy + 0.015 * Math.sin(T * 2.4), z: HOLD.z, roll: 0.05 * Math.sin(T * 2) - 0.45 * (TIP[one.kind] ?? 0), size: HELD, tip: TIP[one.kind] ?? 0 };
    const at0 = this.heap(i);
    let p;
    if (t < go) {
      p = { x: mix(at0.x, held.x, lift ** 1.7), y: mix(at0.y, held.y, lift ** 0.55) + 0.29 * Math.sin(Math.PI * lift), z: mix(at0.z, held.z, lift) + 0.1 * Math.sin(Math.PI * lift), roll: mix(at0.roll, held.roll, lift), size: mix(at0.size, held.size, lift ** 1.3), pitch: held.tip * lift };
      // A small dip before the throw.
      p.y -= 0.07 * during(t, go - 0.22, go + 0.1, 0.12);
    } else if (t < land) {
      const u = (t - go) / FLY, s = this.slot(i), e = mix(u, smooth(u), 0.5);
      held.x = show + HOLD.x + gx;
      p = { x: mix(held.x, s.x, e), y: mix(held.y, s.y, u ** 1.7) + 0.36 * u * (1 - u), z: mix(held.z, s.z, e), roll: mix(held.roll, s.roll, u) - (one.kind === 'ball' ? TAU * smooth(u) : 0.45 * Math.sin(Math.PI * u)), yaw: mix(0, s.yaw, u), pitch: held.tip * (1 - u), size: mix(held.size, s.size, smooth(u * 1.5)) };
    }
    this.hopTub(tub, t, land + 0.02, 0.17);
    if (p) { one.stay = false; this.lay(one, p); } else one.stay = true;

    // Her hands.
    const on = ramp(t, from, from + 0.2) * (1 - ramp(t, go + 0.12, go + 0.35));
    if (p && on > 0) {
      const s = p.size, carry = ramp(t, from + 0.3, up);
      armTo(girl, 0, -0.17, 0.08, 0.08, on * carry);
      handAt(girl, 1, p.x - 0.16 * s, p.y - 0.47 * s, p.z + 0.1 * s, on * carry);
      if (carry < 1) handAt(girl, 0, p.x, p.y - 0.3 * s, p.z + 0.1, on * (1 - carry));
    }
    const thrown = during(t, go, land + 0.05, 0.12);
    point(girl, 1, 0.45, thrown * ramp(t, go + 0.12, go + 0.35));
    girl.body.rotation.z += -0.06 * k * (1 - thrown) - 0.12 * thrown;

    // Where she looks: the thing; then along the tubs; then after it as it flies.
    const reach = during(t, from, from + 0.4, 0.15), hunt = again - 0.75, scan = during(t, hunt, again + 0.15, 0.15);
    let eye = 0.55 * ramp(t, from + 0.3, up) * (1 - home) - 0.6 * reach;
    if (scan > 0) eye = mix(eye, mix(0.15, 1, (t - hunt) / (again - hunt)), scan);
    girl.head.rotation.y = girl.head.rotation.y * (1 - k) + 0.6 * eye;
    girl.head.rotation.x = -0.12 * lift * (1 - scan) * (1 - ramp(t, go, land)) + 0.1 * scan;
    gaze(girl, eye * 1.3, scan > 0.3 || t > go + 0.4 ? -0.8 : 0.6 * lift);
    girl.group.rotation.y += 0.22 * k;

    // The tubs glint one after another; then the thing and its own tub glow together.
    const n = this.k4 > 0.5 ? 4 : 3, each = (again - 0.05 - hunt) / n;
    for (let q = 0; q < n; q += 1) this.glint(q, t, hunt + q * each, each * 1.6);
    const match = during(t, again, land + 0.1, 0.22), breath = 0.8 + 0.2 * Math.sin((t - again) * 9);
    this.glow(tub, Math.max(match * breath, during(t, land, land + 0.9)));
    one.mat.emissiveIntensity = 0.3 * match * breath;
    if (p && match > 0) {
      this.halo.material.color.set(COLOURS[key].color);
      this.halo.material.opacity = 0.5 * match * breath * (1 - ramp(t, go, go + 0.4));
      this.halo.position.set(p.x, p.y, p.z - 0.5);
      this.halo.scale.set(1.95 * p.size / HELD, 1.95 * p.size / HELD, 1);
    }

    // It is in: she cheers, and the ones of that colour nod to it.
    const glad = during(t, land + 0.05, land + 1.25, 0.2);
    cheer(girl, glad, 1 + 0.12 * Math.sin(T * 9));
    girl.group.position.y += jump(t, land + 0.12, 0.1);
    if (t > land) look(girl, t < land + 1.7 ? 'happy' : 'open', 'laugh'); else if (t > name - 0.1 && scan < 0.3) look(girl, 'open', 'laugh');
    if (step === 8) this.word('green', t, tubIn + 0.6, name); else this.word(key, t, name, go + 0.3);
  },

  /** 10. The basket is empty. Each colour rises, together with its own things. Everyone hops. */
  done(t, T, at) {
    const { girl } = this;
    this.setThings(99);
    // She picks the basket up, tips it to the child: nothing in it. Then sets it down.
    const lift = ramp(t, at.all - 0.3, at.all + 0.15) * (1 - ramp(t, at.red - 0.45, at.red - 0.02));
    this.setBasket(mix(CANE.x, CANE.x + 0.12, lift), TOP + 0.42 * lift, CANE.z, 0.95 * lift);
    const b = this.basket.position;
    for (const i of [0, 1]) handAt(girl, i, b.x + 0.31 + i * 0.05, b.y + 0.42 - 0.2 * i, b.z + 0.34, lift);
    if (lift > 0.3) look(girl, 'open', 'laugh');
    this.word('done', t, at.all);
    this.overY = 258;
    KEYS.forEach((key, i) => {
      const end = KEYS[i + 1] ? at[KEYS[i + 1]] - 0.05 : at.well - 0.05, on = during(t, at[key] - 0.05, Math.min(end, at[key] + 1.5) + 0.1, 0.22);
      const tub = this.tubs[i];
      tub.y += 0.12 * on; tub.up = (0.1 + 0.03 * Math.sin((t - at[key]) * 10)) * on;
      this.glow(i, on);
      for (const one of this.things) if (one.colour === i) one.mat.emissiveIntensity = 0.25 * on;
      this.word(key, t, at[key], -9, i, end);
      this.hopTub(i, t, at.well + 0.05, 0.16);
      this.hopTub(i, t, at.well + 0.75, 0.13);
    });
    const show = ramp(t, at.red - 0.1, at.red + 0.2) * (1 - ramp(t, at.well - 0.3, at.well - 0.05));
    const along = clamp01((t - at.red) / (at.green - at.red));
    point(girl, 1, 0.16 - 0.1 * along, show);
    girl.group.rotation.y += 0.3 * show;
    girl.head.rotation.y = (0.15 + 0.3 * along) * show;
    gaze(girl, show * (0.3 + 0.7 * along), -0.3 * show);
    const well = ramp(t, at.well - 0.05, at.well + 0.15);
    clap(girl, Math.abs(Math.sin((t - at.well) * 8.5)), well);
    if (well > 0.3) { look(girl, 'happy', 'laugh'); girl.group.position.y += jump(t, at.well + 0.05, 0.1) + jump(t, at.well + 0.75, 0.1); }
    else if (show > 0.3) look(girl, 'open', 'laugh');
  },

  remove() {
    unmakeGirl(this.girl);
    this.root.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); });
    this.el.removeObject3D('mesh');
  },
});
