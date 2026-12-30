/**
 * Feelings: one day at a girl's home, and what she feels in it.
 *
 * She stands on the open veranda of her house, the paved yard behind her. Her
 * grandfather gives her a gift, her ice cream falls, a ball knocks down her
 * tower, thunder and rain come, a toy jumps out of a box, and the day ends in
 * bed under the first stars. Each time her FACE and her whole body say what
 * she feels (`mood`), the set comes gently nearer, and then it is the
 * child's turn: "How does she feel?" (mankhel.js). The last step asks the
 * child: how do YOU feel today?
 *
 *   manghar   `plan` is JSON from tools/build/feelings.js: the words, what
 *             happens in each step (`act`), and when the voice says what in
 *             each language (`at`)
 *
 * Nothing here remembers anything but the child's choices: each frame
 * everybody is asked "it is second 3 of the step called `sad`: where are you
 * and what are you doing?" So a paused lesson holds still, and a step gone
 * back to starts again. What falls was worked out once, as bodies with weight
 * (manghar-things.js), and is read like a page.
 *
 * The house, the yard, the rain and the puddles are manghar-place.js; the sky
 * and the hours manghar-sky.js; the people jadu-folk.js.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import {
  armTo, blink, bow, breathe, faceTo, feel, fingers, glance, gripOf, kneel, look as show, onChest, palmAt, palmTo, person, rest, settle, squash, stride, toMouth, trail, unmake, wave,
} from './jadu-folk.js';
import { glowStar, letGo, softDot, softShadow, sprites, studioLight } from './finish-kit.js';
import { COLOURS, FaceKhel, FEELINGS } from './mankhel.js';
import { letPeopleGo, living } from './manghar-skin.js';
import { DRAWN } from './manghar-probe.js';
import { between, HOURS } from './manghar-sky.js';
import { EDGE, F, Home, POST, Y } from './manghar-place.js';
import { BALL, beachball, BED, BLOCK, block, BOARD, board, bouncing, charpai, cone, CRATE, GIFT, gift, mat, posy, scoop, SCOOP, SHEET, sheet, shoes, splat, spring, surprise, tear, teddy, toppling } from './manghar-things.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const hop = (t, from, high = 0.1, over = 0.4) => { const k = (t - from) / over; return k > 0 && k < 1 ? high * 4 * k * (1 - k) : 0; };
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

/** A smile here is one of lips that lie on each other; only a moustache needs more. */
const look = (who, eyes, mouth, brow = mouth) => { const kind = (m) => (m === 'smile' && !who.face.hairy ? 'soft' : m); show(who, eyes, kind(mouth), kind(brow)); };

/** Where she stands in most scenes; the tower, the box with the toy, and her bed. */
const Z = -2.0, HER = -0.36, TOWER = 0.8, CRATE_AT = [0.5, -1.98], BED_AT = [-0.12, -2.42];

const KID = { leg: 0.372, torso: 0.414, head: 0.228, wide: 0.138, arm: 0.33 };
const GROWN = { iris: 'eyeDark', eye: 0.165, tall: 1.05, eyeX: 0.35, eyeY: 0.0, nose: 0.15, noseWide: 0.088, noseLow: -0.22, bridge: 0.055, jaw: 0.17, chin: 0.06, mouth: 0.26, mouthY: -0.51, browLong: 0.2, browY: 0.26, shades: 'faceMan' };
const FOLK = {
  hero: {
    pieces: 0.94, ...KID, dress: 'frock', hair: 'plaits', print: 'flowers', printed: 0.1, sash: '#d9433a', bangles: true,
    skin: '#c48a62', locks: '#2a1710', top: '#ffb81f', trim: '#fffaf0', ribbon: '#e0402f', shoe: '#c93328', pocket: '#ffc648', shoes: 'strap', seed: 0.4,
    face: { lash: 1, eye: 0.21, brow: 0.026, iris: 'eyeWarm', lip: '#c9605a', cheek: 0.06, wisps: 7, softLips: true },
  },
  friend: {
    pieces: 0.86, ...KID, dress: 'tee', hair: 'swept', print: 'stripes', printed: 0.12, collar: '#fff6e6', sockTop: '#1f8f88',
    skin: '#a56d49', locks: '#1d100a', top: '#1c9189', bottom: '#2f4a80', trim: '#fff6e6', shoe: '#d9622b', shoeTrim: '#fffaf0', shoes: 'laces', seed: 1.9,
    face: { eye: 0.195, tall: 1.06, slant: -0.03, brow: 0.034, arch: 0.04, jaw: 0.1, noseWide: 0.088, nose: 0.1, ear: 0.23, mouth: 0.215, lip: '#a9604c', softLips: true },
  },
  grandpa: {
    pieces: 0.76, leg: 0.607, torso: 0.52, head: 0.21, wide: 0.18, arm: 0.52, dress: 'kurta', hair: 'old',
    skin: '#bd8760', locks: '#eceef2', top: '#fff1d6', bottom: '#f3e6cc', trim: '#9c3b34', shoe: '#7a4526', shoes: 'slip', moustache: { color: '#f1f2f5', big: true }, brows: '#e6e8ee', glasses: '#8a6a3c', seed: 3.1,
    face: { ...GROWN, shades: 'faceOld', eye: 0.155, slant: -0.09, nose: 0.18, noseWide: 0.1, brow: 0.042, arch: 0.07, ear: 0.25, cheek: 0.07, jaw: 0.14, long: 1.06, lip: '#b8705c', softLips: true },
  },
  aunty: {
    pieces: 0.8, leg: 0.546, torso: 0.49, head: 0.207, wide: 0.17, arm: 0.45, dress: 'saree', hair: 'bun', bangles: true,
    skin: '#c08258', locks: '#22120c', top: '#2c8f7e', blouse: '#a8323a', ribbon: '#ff9f43', shoe: '#8a5230', shoes: 'sandal', bindi: '#c8102e', earrings: '#f2c14a', seed: 5.2,
    face: { ...GROWN, shades: 'faceGrown', lash: 1.1, eye: 0.178, slant: 0.1, brow: 0.024, arch: 0.075, nose: 0.13, noseWide: 0.074, jaw: 0.2, lips: 0.044, lip: '#b8434c', long: 1.05, wisps: 5, softLips: true },
  },
};

/* ------------------------------------------------------- the words -- */

/** The house stands this much further off than its own numbers say, so that every foot and all that falls is seen over the bar of the teacher's page. */
const BACK = 0.45;
/** One place and one height of letter for every word: the painted board that hangs from the beam. */
const WORD = { x: -0.2, y: 3.05, z: -2.6, cap: 0.205, wide: 1.5, up: -0.005, hindi: 0.11, down: -0.135 }, HINDI = '#4a2c1e';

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
  .then((f) => { document.fonts.add(f); }).catch((e) => console.error('[manghar] could not load the Hindi letters', e)));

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
    c.font = font; c.textBaseline = 'alphabetic'; c.fillStyle = '#ffffff'; c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.lineJoin = 'round';
    c.fillText(text, PAD, SIZE * 1.25); c.strokeText(text, PAD, SIZE * 1.25);
    map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
  });
  return mesh;
}

/* ---------------------------------------------------------- the play -- */

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), LEAF = new THREE.Color(), hourOf = (name) => HOURS[name];
/** What the day does in each step: [second it begins to turn, over how long, from, to]; `yours` and `right` are moments of the game. */
const DAY = {
  hello: () => [0, 1, 'bright', 'bright'], happy: () => [0, 1, 'bright', 'bright'], sad: () => [0, 9, 'bright', 'gold'], angry: () => [1, 12, 'gold', 'gather'],
  scared: () => [-1.2, 3.4, 'gather', 'storm'], surprised: () => [0, 6, 'clearing', 'washed'], sleepy: () => [-2, 7, 'washed', 'dusk'], ask: () => [0, 2.6, 'dusk', 'fresh'],
};

AFRAME.registerComponent('manghar', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan);
    const root = new THREE.Group(), set = new THREE.Group();
    root.add(set); this.root = root; this.set = set;
    this.light = studioLight(root, { color: '#ffe6c0', strong: 1.7, from: [4.2, 3.0, -5.8] });
    this.home = new Home(root, set);
    this.under = sprites(90, softShadow(), { flat: true, order: 1 }); this.stars = sprites(70, glowStar(), { order: -8, glow: 0.8 });
    this.sparks = sprites(60, glowStar(), { order: 4, glow: 0.4 }); this.aura = sprites(2, softDot(), { order: 0, glow: 0.35 }); this.blur = sprites(20, softDot(), { order: 2 });
    set.add(this.under.mesh, this.sparks.mesh, this.aura.mesh, this.blur.mesh); root.add(this.stars.mesh);

    this.people = {};
    for (const [key, spec] of Object.entries(FOLK)) { const who = person(spec); living(who); who.high = who.arms.map((a) => a.shoulder.position.y); this.people[key] = who; set.add(who.group); }
    this.home.reflect(this.people.hero);

    const toy = surprise();
    this.things = {
      gift: gift(), cone: cone(), scoop: scoop(), splat: splat(), ball: beachball(), teddy: teddy(), box: toy.box, lid: toy.lid, coil: toy.coil, toy: toy.toy, bed: charpai(), sheet: sheet(), shoes: shoes(), tear0: tear(), tear1: tear(),
      block0: block('#e8453a', '#ff9d8f'), block1: block('#3f8ae0', '#a9d0ff'), block2: block('#43b05c', '#b4ecbf'), block3: block('#ffb52e', '#ffe3a1'), block4: block('#8d62d6', '#d3bdf4'),
    };
    this.mat = mat(); this.mat.position.set(-1.72, F, -1.95); this.mat.rotation.y = 0.5;
    set.add(...Object.values(this.things), this.mat);
    this.fall = toppling(); this.sign = board(); this.sign.position.set(WORD.x, WORD.y, WORD.z); set.add(this.sign); this.posy = posy(); this.sign.add(this.posy);

    this.game = new FaceKhel({ el: this.el, root, set, post: POST, who: this.people.hero, pose: (i) => { const h = this.people.hero; rest(h); this.shoulders(h, 0); h.blink = 0; h.face.now = null; this.face(h, FEELINGS[i], 0.8); settle(h); trail(h, { x: 0, y: 0, z: 0, turn: 0 }, 0); feel(h, 9, 0); } });
    this.words = new Map(); this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      for (const { act, word, hindi, color } of this.plan.steps) {
        if (!word || this.words.has(word)) continue;
        const g = new THREE.Group(), en = solidWord(font, word, color, WORD.cap), hi = hindiWord(hindi, WORD.hindi);
        en.position.set(0, BOARD.y + WORD.up, 0.02); hi.position.set(0, BOARD.y + WORD.down, 0.021); en.material.color.set(color); hi.material.color.set(HINDI); g.add(en, hi); g.visible = false; g.userData = { en, hi }; this.sign.add(g); this.words.set(word, g);
      }
      this.ready = true;
    });
    this.el.setObject3D('play', root);
  },

  remove() {
    this.gone = true;
    for (const who of Object.values(this.people)) unmake(who);
    const scene = this.el.sceneEl.object3D, w = this.was;
    for (const { o, was, own } of this.trees ?? []) { o.material = was; delete o.userData.ours; own.dispose(); }
    this.light.remove(); this.game.remove(); this.home.remove();
    if (w) { scene.environmentIntensity = w.env; if (this.airFog && scene.fog === this.airFog) scene.fog = this.wasFog; if (w.sun) { w.sun.color.copy(w.sunColor); w.sun.intensity = w.sunPower; } if (w.fill) { w.fill.color.copy(w.fillColor); w.fill.groundColor.copy(w.fillGround); w.fill.intensity = w.fillPower; } }
    for (const many of [this.under, this.stars, this.sparks, this.aura, this.blur]) { many.mesh.removeFromParent(); many.dispose(); }
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap']) m?.[k]?.dispose?.(); m?.dispose?.(); }
    });
    letPeopleGo(); letGo();
    this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() {
    const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
    return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  },

  tick(time, delta) {
    const number = Math.min(stepNumber(), this.plan.steps.length), step = this.plan.steps[number - 1], t = stepSeconds(), T = step.at[this.spoken()] ?? step.at.en, sec = this.sec = Math.max(0, delta ?? 16) / 1000;
    this.game.portraits(this.el.sceneEl.object3D, this.el.sceneEl.renderer);
    this.game.see(number, step, t, T, this.spoken());
    this.E = T.yours; this.W = this.game.right; this.X = this.game.wrong; this.end = step.length / 1000;
    this.light.tick();
    this.weather(step, t, T);

    // First where everybody was a moment ago, so that plaits and skirts can follow late; then now.
    this.setOut(step, number, Math.max(0, t - 0.13), T);
    const was = {};
    for (const [key, who] of Object.entries(this.people)) if (who.group.visible) was[key] = { at: who.group.position.clone(), high: who.hips.position.y, turn: who.group.rotation.y + who.body.rotation.y + who.head.rotation.y * 0.7 };
    this.setOut(step, number, t, T);
    for (const [key, who] of Object.entries(this.people)) {
      if (!who.group.visible) { who.face.now = null; continue; }
      const g = who.group, w = was[key], c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), drift = { x: 0, y: 0, z: 0, turn: 0 };
      if (w) {
        const dx = w.at.x - g.position.x, dz = w.at.z - g.position.z;
        drift.x = c * dx - s * dz; drift.z = s * dx + c * dz; drift.y = w.at.y + w.high - g.position.y - who.hips.position.y;
        drift.turn = w.turn - (g.rotation.y + who.body.rotation.y + who.head.rotation.y * 0.7);
      }
      trail(who, drift, this.clock); settle(who);
      if (who === this.people.hero && this.lying > 0) for (const p of who.plaits) p.rotation.z = mix(p.rotation.z, p.userData.s > 0 ? -0.5 : 0.3, this.lying);
      feel(who, sec, this.clock); who.skinOf.sync();
    }
    // The close moment: the whole set comes a little nearer, and goes back.
    this.set.position.set(0, 0, this.near(step, t, T) - BACK);
    this.tears(step, t, T); this.ground(); this.sparks.end(); this.aura.end(); this.blur.end();

    const h = this.people.hero, p = h.group.position, from = { x: p.x, y: p.y + h.tall * 0.98, z: p.z + this.set.position.z, fills: step.act === 'angry' ? [0.62, 1.3] : [1.12, 1.35] };
    this.game.show(t, Math.min(0.1, sec), { from, at: step.act === 'ask' ? { x: 0, y: 1.52, z: -1.55, size: 0.6 } : { x: step.act === 'hello' ? 0 : step.act === 'happy' ? -0.31 : -0.25, y: 1.45, z: -1.24, size: 0.55 } });
    for (const w of this.words.values()) w.visible = false;
    const bare = step.act === 'ask' ? 0 : 1 - after(t, T.word - 0.35, 0.4); this.posy.visible = bare > 0.01; this.posy.material.opacity = 0.5 * bare;
    // The board moves a little in the wind, and nods when a word is put on it.
    const w = this.words.get(step.word || 'FEELINGS'), q = w ? Math.max(0, t - T.word - 0.15) : 0, nod = q > 0 ? 0.075 * Math.exp(-2.2 * q) * Math.sin(8 * q) : 0; this.sign.rotation.set(nod + 0.012 * Math.sin(this.clock * 1.3), 0, 0.006 * Math.sin(this.clock * 0.9)); if (!w) return;
    const k = pop(t, T.word, 0.42); w.visible = k > 0.01;
    w.userData.en.scale.setScalar(Math.max(0.001, k) * Math.min(1, WORD.wide / w.userData.en.userData.wide)); w.userData.hi.visible = pop(t, T.word + 0.2, 0.35) > 0.5;
  },

  /** How much nearer the set is: a feeling shows; a card did not fit; the feeling is found. */
  near(step, t, T) {
    if (!T.feel) return step.act === 'ask' ? 0.34 : 0.26;
    const E = this.E, W = this.W, X = this.X, a = step.act;
    return Math.max((a === 'sad' ? 0.36 : 0.42) * after(t, T.feel - 0.5, 1.5) * (1 - after(t, E - 0.45, 1.1)), 0.24 * after(t, X + 0.1, 0.9) * (1 - after(t, Math.min(W, X + 3.0), 0.8)), a === 'surprised' ? 0.3 * during(t, W + 0.1, W + 3.4, 0.7) + 0.5 * after(t, W + 3.3, 1.2) * (1 - after(t, this.end - 0.6, 0.6)) : a === 'sleepy' ? 0.5 * after(t, W + 0.6, 1.6) : 0.34 * after(t, W + 0.15, 1.2) * (1 - after(t, this.end - 0.9, 0.9)));
  },

  /** The hour, and the water in it. Everything is a sum of the second of the step. */
  weather(step, t, T) {
    const scene = this.el.sceneEl.object3D, a = step.act, W = this.W;
    this.sun ??= document.querySelector('#sun')?.getObject3D('light'); this.fill ??= document.querySelector('#sun-sky')?.getObject3D('light');
    this.was ??= { env: scene.environmentIntensity, sun: this.sun, sunColor: this.sun?.color.clone(), sunPower: this.sun?.intensity, fill: this.fill, fillColor: this.fill?.color.clone(), fillGround: this.fill?.groundColor.clone(), fillPower: this.fill?.intensity };
    if (scene.fog && !scene.fog.isFogExp2) { this.wasFog = scene.fog; this.airFog = new THREE.FogExp2(scene.fog.color.getHex(), 0.016); this.airFog.name = scene.fog.name; scene.fog = this.airFog; }
    const [from, over, h0, h1] = DAY[a](); let k = smooth((t - from) / over), one = h0, two = h1;
    if (a === 'scared' && t > W + 0.6) { one = 'storm'; two = 'clearing'; k = smooth((t - W - 0.6) / 3.6); }
    if (a === 'sleepy' && t > W + 0.4) { one = 'dusk'; two = 'night'; k = smooth((t - W - 0.4) / 3.4); }
    this.leaves(clamp01((hourOf(one).high + 0.13) / 0.29) * (1 - k) + clamp01((hourOf(two).high + 0.13) / 0.29) * k, one === 'storm' ? 1 - k : two === 'storm' ? k : 0);
    const water = { wet: 0, level: 0, rain: 0, flash: 0, wind: 0.25 }, end = this.end;
    if (a === 'angry') water.wind = 0.25 + 0.35 * k;
    if (a === 'scared') {
      const stop = Math.min(W + 0.5, end - 3.8);
      water.rain = after(t, 0.5, 2.2) * (1 - after(t, stop, 2.0)); water.wet = smooth((t - 0.7) / 5); water.level = smooth((t - 1.6) / 9) * 0.86 + 0.1 * smooth((t - 9) / 6); water.wind = 0.6 + 0.4 * water.rain - 0.5 * after(t, stop, 3);
      // Thunder is light that comes and goes far away, softly, twice.
      for (const [at, much] of [[T.thunder + 0.1, 0.6], [T.lightning, 1], [T.lightning + 0.55, 0.65], [T.lightning + 4.6, 0.45], [T.lightning + 9.2, 0.4]]) if (at < stop) water.flash = Math.max(water.flash, much * after(t, at - 0.12, 0.22) * Math.exp(-Math.max(0, t - at - 0.1) * 2.6));
    }
    if (a === 'surprised') { water.wet = 1 - 0.28 * smooth(t / 16); water.level = 0.98 - 0.05 * smooth(t / 18); }
    if (a === 'sleepy') { water.wet = 0.7 - 0.2 * smooth(t / 18); water.level = 0.92 - 0.05 * smooth(t / 18); water.wind = 0.15; }
    if (a === 'ask') { water.wet = 0.42 * (1 - smooth(t / 18)); water.level = 0.8 - 0.35 * smooth(t / 20); }
    const hour = between(one, two, k), dark = !!this.el.sceneEl.getAttribute('sky-environment')?.blackout, clock = stepNumber() * 41.3 + t;
    this.home.show(hour, clock, water, dark, { sun: this.sun, fill: this.fill, rim: this.light.rim, scene, renderer: this.el.sceneEl.renderer, seconds: this.sec, lit: () => { scene.traverse((o) => { if (o.isLight) o.layers.enable(DRAWN); }); for (const { o } of this.trees ?? []) o.layers.enable(DRAWN); } });
    // Stars, when the sky is dark enough;
    const night = clamp01((0.02 - hour.high) / 0.13); this.stars.begin();
    if (night > 0.01 && !dark) for (let i = 0; i < 64; i += 1) { const u = (some(i, 1) - 0.5) * 2.6, v = 0.2 + 0.85 * some(i, 2) ** 1.3, r = 58, tw = 0.65 + 0.35 * Math.sin(clock * (0.7 + some(i, 3)) + i), s = (0.5 + 1.1 * some(i, 4) ** 3) * tw; this.stars.add(Math.sin(u) * Math.cos(v) * r, 1.2 + Math.sin(v) * r, -Math.cos(u) * Math.cos(v) * r, s, s, '#fff3d6', night * tw); }
    this.stars.end();
  },

  /** The trees outside the wall are models with a green of their own: they are given a quieter one that follows the hour. */
  leaves(day, storm) {
    this.trees ??= [];
    if ((this.looked = (this.looked ?? 0) + 1) % 30 === 1 && this.looked < 1200) for (const el of document.querySelectorAll('[gltf-model]')) el.getObject3D('mesh')?.traverse((o) => {
      if (!o.isMesh || o.userData.ours) return;
      o.userData.ours = true; const was = o.material, own = was.clone(); own.roughness = 1; o.material = own; this.trees.push({ o, was, own, base: own.color.clone() });
    });
    const c = LEAF.setRGB(mix(0.2, 0.6, day), mix(0.25, 0.68, day), mix(0.36, 0.5, day)).multiplyScalar(1 - 0.3 * storm);
    for (const { own, base } of this.trees) own.color.copy(base).multiply(c);
  },

  /** Everybody and everything where they are at second `t` of a step. */
  setOut(step, number, t, T) {
    this.clock = number * 7.3 + t; this.sparks.begin(); this.aura.begin(); this.blur.begin(); this.used = 0; this.lying = 0; this.weep = 0;
    for (const who of Object.values(this.people)) { rest(who); this.shoulders(who, 0); who.group.visible = false; who.group.rotation.set(0, 0, 0); who.floor = null; }
    for (const thing of Object.values(this.things)) { thing.visible = false; thing.scale.set(1, 1, 1); }
    this.things.box.position.y = -9; { const h = this.people.hero; h.swing.visible = true; h.arms[1].shoulder.visible = true; h.swing.scale.set(1, 1, 1); for (const leg of h.legs) { leg.visible = true; leg.userData.foot.visible = true; } }
    this[step.act](t, T);
  },
  shoulders(who, up) { who.arms.forEach((a, i) => { a.shoulder.position.y = who.high[i] + up; }); },

  /** What stands on the floor darkens it. */
  ground() {
    const u = this.under, shade = '#2e221c'; u.begin();
    const floor = (z) => (z < EDGE ? Y : F) + 0.005;
    u.add(this.mat.position.x, F + 0.003, this.mat.position.z, 1.15, 0.85, shade, 0.4, -0.5); u.add(2.3, Y + 0.004, -6.6, 1.7, 1.7, shade, 0.7);
    for (const x of [-2.12, POST[0]]) u.add(x, F + 0.004, -2.7, 0.55, 0.5, shade, 0.7);
    for (const who of Object.values(this.people)) {
      if (!who.group.visible || (who === this.people.hero && this.lying > 0.3)) continue;
      const g = who.group, y = floor(g.position.z), up = g.position.y - y + 0.005, big = who.leg / 0.345; u.add(g.position.x + 0.02, y, g.position.z - 0.01, who.wide * 4.6, who.wide * 3.4, shade, 0.36 * Math.max(0.25, 1 - up * 4), g.rotation.y);
      g.updateWorldMatrix(true, true);
      for (const leg of who.legs) { leg.userData.foot.getWorldPosition(A); A.z -= this.set.position.z; const high = Math.max(0, A.y - y - who.ankle), wide = 0.13 + 0.045 * big; A.x += Math.sin(g.rotation.y) * 0.03; A.z += Math.cos(g.rotation.y) * 0.03; u.add(A.x, y + 0.001, A.z, wide * (1 + high * 3), wide * 1.55 * (1 + high * 3), shade, 0.8 * Math.max(0, 1 - high / 0.14), g.rotation.y); }
    }
    const n = this.things, on = (o, w, d, strong, low) => { if (o.visible) u.add(o.position.x, F + 0.005, o.position.z, w, d, shade, strong * Math.max(0, 1 - Math.max(0, o.position.y - F - low) / 0.32), o.rotation.y); };
    for (let i = 0; i < 5; i += 1) on(n[`block${i}`], 0.3, 0.3, 0.75, BLOCK / 2); on(n.ball, 0.26, 0.24, 0.8, BALL); on(n.box, 0.46, 0.44, 0.8, 0); on(n.gift, 0.42, 0.38, 0.7, 0); on(n.teddy, 0.3, 0.28, 0.7, 0.1); on(n.bed, BED.long + 0.3, BED.wide + 0.4, 0.62, 0); on(n.shoes, 0.2, 0.17, 0.7, 0); on(n.splat, 0.4, 0.4, 0.3, 0.01);
    if (n.bed.visible) for (const x of [-1, 1]) for (const z of [-1, 1]) u.add(n.bed.position.x + (x * BED.long) / 2, F + 0.006, n.bed.position.z + (z * BED.wide) / 2, 0.17, 0.17, shade, 0.8);
    u.end();
  },

  /* ---- helpers ---- */

  /** Stand somebody somewhere, alive: they breathe and blink. */
  stand(key, x, z, turn = 0, size = 1) {
    const who = this.people[key];
    who.group.visible = true;
    who.group.position.set(x, z < EDGE ? Y : F, z);
    who.group.rotation.y = turn;
    who.group.scale.setScalar(size);
    breathe(who, this.clock); blink(who, this.clock, who.face.hairy ? 'smile' : 'soft');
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

  put(thing, x, y, z, size = 1, ry = 0, rx = 0, rz = 0) {
    thing.visible = size > 0.004;
    thing.position.set(x, y, z);
    thing.rotation.set(rx, ry, rz);
    thing.scale.setScalar(Math.max(0.001, size));
    return thing;
  },

  /** One sparkle. */
  spark(x, y, z, size, color = '#ffd76a', turn = 0) { if (this.used < this.sparks.count && size > 0.004) { this.sparks.add(x, y, z, size * 1.35, size * 1.35, color, Math.min(1, size * 14), turn); this.used += 1; } },
  /** Slow small twinkles on something shiny: `list` of [x, y, z]. */
  glitter(t, list, size = 0.09, strong = 1) { list.forEach(([x, y, z], i) => { const k = Math.max(0, Math.sin(t * 1.5 + i * 2.3)) ** 8; if (k > 0.03) this.spark(x, y, z, size * k * strong, i % 2 ? '#fff3c8' : '#ffd76a', t * 0.4 + i); }); },
  /** The soft light of a feeling's colour behind her. */
  shine(who, name, much) { if (much > 0.02) { const p = who.group.position; this.aura.add(p.x, p.y + who.tall * 0.72, p.z - 0.42, 1.9, 1.9, COLOURS[name], 0.62 * much); } },
  /** Somebody turns to the child. */
  toChild(who, t, from, turn = 0.9) { const k = after(t, from, 0.7), p = who.group.position; if (k <= 0) return; who.group.rotation.y = veer(who.group.rotation.y, Math.atan2(-p.x, 0.22 - p.z) * turn, k); who.head.rotation.y *= 1 - 0.8 * k; faceTo(who, 0, 1.28, 0.22, 0.5 * k, k); },
  /** A thing between two flat hands, one at each side of it, `half` wide. */
  cradle(who, at, half, much = 1, up = 0) {
    if (much <= 0) return; who.body.updateWorldMatrix(true, false); A.copy(at); A.z += this.set.position.z; const p = who.body.worldToLocal(A);
    for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, p.x + s * half, p.y + up, p.z, [-s * 0.1, 0.12, 1], [-s, 0, -0.1], { much, hold: 'flat' }); }
  },
  /** A point given as somebody's body sees it, as a place of the set. */
  of(who, x, y, z, out = new THREE.Vector3()) { who.body.updateWorldMatrix(true, false); who.body.localToWorld(out.set(x, y, z)); out.z -= this.set.position.z; return out; },

  /* ---- the six feelings ---- */

  /** What her face does. */
  face(who, name, t) {
    const w = who.face.want;
    if (name === 'happy') look(who, 'happy', 'laugh');
    if (name === 'sad') { look(who, 'open', 'sad'); w.lid = 0; w.low = 0.2; w.wide = 0.35; w.tilt = 0.62; w.brow0 = w.brow1 = 0.07; w.up = -0.1; w.out = -0.03; w.top = -0.08; w.bottom = 0.085; w.gx = 0; w.gy = -0.1; }
    if (name === 'angry') { look(who, 'cross', 'pout'); w.top = -0.082; w.bottom = 0.08; }
    if (name === 'scared') { look(who, 'wide', 'worry'); w.lid = 0; w.low = 0; w.brow0 = w.brow1 = 0.055; w.tilt = 0.66; w.wide = 1; w.out = -0.115; w.up = -0.045; w.top = 0.02; w.bottom = -0.015 + 0.014 * Math.sin(t * 19); w.jaw = 0.35; w.cheek = 0; }
    if (name === 'surprised') look(who, 'wide', 'gasp');
    if (name === 'sleepy') { const y = this.yawning(t); look(who, 'heavy', y > 0.4 ? 'yawn' : 'smile', 'yawn'); w.lid = mix(0.56, 0.86, y); w.low = mix(0.12, 0.35, y); if (y <= 0.4) { w.up = 0.03; w.out = -0.035; w.cheek = 0.2; } }
  },
  /** A yawn every four seconds, 1.7 long. */
  yawning(t) { const k = ((t % 4.2) + 4.2) % 4.2; return during(k, 0.05, 1.8, 0.5); },
  /** The whole of her: `t` is since the feeling began, `much` how far she is in it. `holds`: her arms have something to do. */
  mood(who, name, t, much, { holds = false } = {}) {
    if (much <= 0) return; if (much > 0.35) this.face(who, name, t);
    const m = holds ? 0 : much, P = (i, x, y, z, f, n, hold = 'soft', k = m) => palmTo(who, i, x, y, z, f, n, { much: k, hold });
    if (name === 'happy') {
      const b = Math.sin(t * 7) * 0.03;
      for (const i of [0, 1]) { const s = i ? 1 : -1; P(i, s * (0.37 + b), who.torso * 1.42 + b, 0.1, [s * 0.35, 1, 0.1], [0, 0, 1], 'open'); }
      who.body.rotation.z += 0.05 * Math.sin(t * 5) * much; who.head.rotation.x -= 0.06 * much;
    }
    if (name === 'sad') {
      this.shoulders(who, -0.022 * much); who.head.rotation.x += 0.13 * much; who.body.rotation.x += 0.1 * much; who.head.rotation.z += 0.09 * much; who.hips.position.y -= 0.012 * much;
      for (const i of [0, 1]) { const s = i ? 1 : -1; P(i, s * 0.15, 0.02, 0.11, [0, -1, 0.12], [-s, 0, 0.2]); }
      const sniff = Math.max(0, Math.sin(t * 2.1)) ** 12; this.shoulders(who, -0.022 * much + 0.012 * sniff);
    }
    if (name === 'angry') {
      // Arms crossed high on the chest, chin down, and one foot that stamps.
      P(0, 0.085, who.torso * 0.6, who.front + 0.045, [1, 0.26, 0.1], [0, 0, -1], 'soft'); P(1, -0.07, who.torso * 0.68, who.front + 0.085, [-1, 0.12, -0.12], [0, 0.1, -1], 'soft');
      who.head.rotation.x += 0.1 * much; who.head.rotation.y += 0.1 * much * Math.sin(t * 0.9); who.body.rotation.x += 0.03 * much; this.shoulders(who, 0.012 * much);
      const st = t % 3.1, up = st < 0.22 ? smooth(st / 0.22) : st < 0.3 ? 1 - (st - 0.22) / 0.08 : 0; if (t > 0 && t < 7) { who.feet[1].y = 0.075 * up * much; who.feet[1].tip = -0.2 * up; who.hips.position.y -= 0.014 * Math.exp(-Math.max(0, st - 0.3) * 9) * (st > 0.3 ? 1 : 0) * much; }
      // A huff.
      const huff = Math.max(0, Math.sin(t * 2.4)); who.body.scale.z *= 1 + 0.04 * huff * much;
    }
    if (name === 'scared') {
      this.shoulders(who, 0.062 * much); const q = 0.008 * much; who.body.position.x += q * Math.sin(t * 43); who.head.rotation.z += 0.012 * much * Math.sin(t * 47); who.body.rotation.x -= 0.15 * much; who.hips.position.y -= 0.035 * much; who.head.rotation.x += 0.13 * much;
      for (const i of [0, 1]) { const s = i ? 1 : -1; P(i, s * 0.075, who.torso * 0.94, 0.17, [-s * 0.35, 1, 0.1], [-s * 0.4, 0, -1], 'fist'); }
    }
    if (name === 'surprised') {
      for (const i of [0, 1]) { const s = i ? 1 : -1; P(i, s * 0.33, who.torso * 1.32, 0.17, [s * 0.16, 1, 0], [-s * 0.45, 0, 1], 'open'); }
      who.head.rotation.x -= 0.07 * much; who.body.rotation.x -= 0.06 * much; this.shoulders(who, 0.018 * much);
    }
    if (name === 'sleepy') {
      const y = this.yawning(t), s = Math.sin(t * 1.25); who.body.rotation.z += 0.055 * s * much; who.head.rotation.z += (0.11 + 0.05 * s) * much; who.head.rotation.x += (0.12 - 0.24 * y) * much; this.shoulders(who, 0.02 * y * much);
      // One hand to the open mouth, so that the yawn is seen behind it; the other rubs an eye.
      P(1, 0.075, who.torso + who.R * 0.42, who.R * 1.22, [-0.62, 0.8, 0.05], [0.1, 0.1, -1], 'give', m * y);
      const rub = m * (1 - y); if (rub > 0) P(0, -who.R * 0.42 + 0.012 * Math.sin(t * 7), who.torso + who.R * 0.98 + 0.008 * Math.cos(t * 7), who.R * 1.13, [0.5, 0.8, 0], [0.2, 0, -1], 'fist', rub);
    }
  },
  /** Tears: they well up under an eye, run down the cheek, and are gone. */
  tears(step, t, T) {
    const w = this.weep; if (!w) return; const h = this.people.hero, R = h.R; h.skull.updateWorldMatrix(true, false);
    for (const i of [0, 1]) {
      const own = (w - i * 1.3) % 3.4, k = clamp01((own - 0.35) / 1.9), o = this.things[`tear${i}`]; if (w < i * 1.3 || own > 2.3) continue;
      const s = i ? 1 : -1, y = mix(-0.27, -0.62, k * k), x = s * mix(0.4, 0.46, k), z = Math.sqrt(Math.max(0, 0.93 - x * x * 1.05 - y * y * 0.8)) * 0.97 + 0.035; A.set(x * R, y * R, z * R); h.skull.localToWorld(A); A.z -= this.set.position.z;
      this.put(o, A.x, A.y, A.z, clamp01(own / 0.4) * (1 - after(own, 2.1, 0.18)) * 1.5);
    }
  },

  /* ---- the eight scenes ---- */

  /** "Hello kids! Today we will learn about feelings." Then she shows three, one after another. */
  hello(t, T) {
    const c = this.walk('hero', t, [[-0.7, -1.7, Z - 0.1], [Math.min(1.7, T.word - 0.4), 0, Z]], 0, { keep: 0.5 }), E = this.E; look(c, 'open', 'laugh');
    wave(c, 1, t, during(t, 0.15, T.word, 0.5));
    const m = during(t, T.word - 0.1, E + 0.3, 0.5); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(c, i, s * 0.33, c.torso * 0.64, 0.22, [s, 0.25, 0.6], [0, 0.8, 0.6], { much: m, hold: 'give' }); } if (m > 0.3) this.leap(c, t, T.word + 0.1, 0.08);
    ['happy', 'sad', 'surprised'].forEach((name, i) => { const a = E + 0.7 + i * 1.75, k = during(t, a, a + 1.8, 0.35); if (k > 0) { this.mood(c, name, t - a, k); this.shine(c, name, k); if (name === 'happy') this.leap(c, t, a + 0.45, 0.08); if (name === 'surprised') this.leap(c, t, a + 0.1, 0.06, 0.32); } });
    const bye = after(t, E + 6.0, 0.4); if (bye > 0) { look(c, 'happy', 'laugh'); wave(c, 1, t, bye); }
  },

  /** "She got a gift. She feels happy!" */
  happy(t, T) {
    const G = this.things.gift, W = this.W, g = this.stand('grandpa', 0.42, -2.1, mix(-0.75, -0.3, after(t, T.feel, 0.8))), c = this.stand('hero', HER, Z, mix(0.6, 0.1, after(t, T.feel - 0.35, 0.6))), have = after(t, T.gift - 0.12, 0.4), joy = after(t, T.feel - 0.1, 0.35);
    look(g, 'open', 'smile'); look(c, 'open', t < T.gift - 0.1 ? 'oh' : 'laugh');
    // From his hands to hers, down into hers with its weight, and hugged.
    const his = this.of(g, 0, g.torso * 0.3, 0.38), down = this.things.gift, away = after(t, W + 0.25, 0.5), dip = 0.05 * during(t, T.gift + 0.05, T.gift + 0.6, 0.22);
    const hers = this.of(c, 0, mix(0.09, 0.05, joy) - dip, mix(0.3, 0.235, joy)); B.copy(his).lerp(hers, have);
    if (away > 0) { B.lerp(C.set(-0.86, F, -1.86), away); B.y += 0.16 * Math.sin(Math.PI * away); } const r = c.body.rotation; this.put(down, B.x, B.y, B.z, 1, mix(mix(-0.6, c.group.rotation.y + r.y, have), 0.35, away), r.x * have * (1 - away), r.z * have * (1 - away));
    const mid = C.copy(B).setY(B.y + GIFT.h * 0.42).clone(); this.cradle(g, mid, GIFT.w * 0.5, 1 - after(t, T.gift + 0.15, 0.4)); this.cradle(c, mid, GIFT.w * 0.51, after(t, T.gift - 0.45, 0.35) * (1 - after(t, W + 0.2, 0.3)));
    faceTo(c, mid.x + 0.1, F + 1.0, Z + 0.5, 0.35 * (1 - joy), 1 - joy); faceTo(g, HER, F + 0.95, Z + 0.4, 0.45, 1);
    if (t > T.gift + 0.2) { onChest(g, 1, during(t, T.gift + 0.5, W + 1.0, 0.7)); look(g, 'happy', 'laugh'); }
    this.mood(c, 'happy', t - T.feel, joy, { holds: true }); this.mood(c, 'happy', t - W, after(t, W + 0.4, 0.4)); this.shine(c, 'happy', Math.max(during(t, T.feel, this.E, 0.6), during(t, W, this.end - 0.2, 0.5)));
    for (const a of [T.feel + 0.1, T.feel + 0.95, W + 0.5, W + 1.2, W + 2.3, W + 3.1]) this.leap(c, t, a, a > W ? 0.12 : 0.085);
    if (t > T.feel) c.head.rotation.z += 0.07 * Math.sin((t - T.feel) * 3) * (1 - after(t, W, 0.3));
    this.glitter(t, [[-0.1, 0.1], [0.11, 0.17], [0.02, 0.28], [-0.06, 0.21], [0.13, 0.05]].map(([x, y]) => [B.x + x, B.y + y, B.z + 0.16]), 0.1, joy);
    // "We share our joy!": grandfather lifts his arms too, and her friend comes running.
    const all = after(t, W + 0.9, 0.5); if (all > 0) { for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(g, i, s * 0.42, g.torso * 1.3 + 0.03 * Math.sin(t * 7), 0.2, [s * 0.2, 1, 0.1], [0, 0, 1], { much: all, hold: 'open' }); } squash(g, 0.35 * during(t, W + 1.7, W + 2.3, 0.25)); this.toChild(g, t, W + 0.6, 0.6); look(g, 'happy', 'laugh'); }
    if (t > W + 0.3) { const f = this.walk('friend', t, [[W + 0.3, -2.3, -2.7], [W + 1.6, -1.22, -2.12]], 0.35, { keep: 0.5 }); this.mood(f, 'happy', t - W + 0.4, after(t, W + 1.5, 0.4)); look(f, 'happy', 'laugh'); this.leap(f, t, W + 1.9, 0.12); this.leap(f, t, W + 2.7, 0.11); this.leap(f, t, W + 3.4, 0.1); }
    // An early answer leaves time: they dance.
    if (this.end - W > 7.4) for (let a = W + 4.9, i = 0; a < this.end - 0.7; a += 0.85, i += 1) { this.leap(c, t, a, 0.1); const f = this.people.friend; this.leap(f, t, a + 0.42, 0.1); const d = during(t, W + 4.7, this.end + 1, 0.5); if (!i) { c.group.rotation.y += 0.5 * Math.sin((t - W - 4.7) * 1.9) * d; f.group.rotation.y -= 0.5 * Math.sin((t - W - 4.7) * 1.9) * d; g.body.rotation.z += 0.06 * Math.sin((t - W) * 3.7) * d; } }
  },

  /** "Her ice cream fell down. She feels sad." */
  sad(t, T) {
    const W = this.W, E = this.E, land = T.fell + 0.12, c = this.stand('hero', HER, Z, 0.08), n = this.things, sad = after(t, T.feel - 0.35, 0.6) * (1 - 0.55 * after(t, W + 2.2, 1.0)), hug = after(t, W + 1.35, 0.6);
    // The cone in her hand: she is about to lick it; it leans, and the scoop slides over the rim and falls, faster and faster.
    const tip = after(t, land - 0.72, 0.42), low = after(t, T.feel - 0.2, 0.8), h = this.of(c, mix(0.13, 0.17, low), mix(c.torso * 0.98, 0.1, low), mix(0.29, 0.24, low)), lean = mix(0, -0.95, tip) * (1 - 0.5 * low); if (hug < 1) { this.put(n.cone, h.x, h.y, h.z, 1 - hug, 0, 0.1, lean); }
    C.copy(h); C.y -= 0.09; C.x -= Math.sin(-lean) * 0.075; A.copy(C); A.z += this.set.position.z; palmAt(c, 1, A.x, A.y, A.z, [-0.35, 0.25, 0.85], [-1, 0.1, 0.1], { off: 0.03, along: 0.42, much: 1 - hug, hold: 'glass' });
    const y0 = F + c.leg + c.torso * 0.98 + 0.03, floorY = F + SCOOP * 0.42, drop = Math.sqrt((2 * (y0 - floorY)) / 9.8), off = land - drop, slide = clamp01((t - off + 0.3) / 0.3) ** 2, f = Math.max(0, t - off), down = t >= land;
    const sx = Math.sin(-lean), cy = Math.cos(lean), rx = h.x + sx * SCOOP * 0.7 + slide * 0.065, ry = h.y + cy * SCOOP * 0.72 - slide * 0.035;
    if (!down) this.put(n.scoop, f > 0 ? h.x + sx * SCOOP * 0.7 + 0.065 + f * 0.35 : rx, f > 0 ? Math.max(floorY, mix(ry, y0, 0) - 4.9 * f * f * ((ry - floorY) / (y0 - floorY))) : ry, mix(h.z + 0.02, Z + 0.22, clamp01(f / drop)), 1, 0, 0, lean - f * 2.6);
    else { const q = t - land, w = 1 - Math.exp(-q * 7) * Math.cos(q * 22); this.put(n.scoop, HER + 0.33, F + SCOOP * mix(0.62, 0.34, w), Z + 0.22, 1, 0.3, 0, -0.12); const m = smooth((q - 1) / 14); n.scoop.scale.set(mix(1, 1.32, w) + 0.1 * m, mix(1, 0.56, w) - 0.16 * m, mix(1, 1.3, w) + 0.1 * m); this.put(n.splat, n.scoop.position.x, F + 0.004, n.scoop.position.z, 1, 0.6); const s = mix(0.1, 0.86, 1 - Math.exp(-q * 9)) + 0.42 * m; n.splat.scale.set(s, 1, s);
      // A few drops that fly out and fall.
      if (q < 0.6) for (let i = 0; i < 8; i += 1) { const a = i * 0.8, v = 0.55 + 0.4 * some(i, 1), y = F + 0.03 + (1.1 + 0.5 * some(i, 2)) * q - 4.9 * q * q; if (y > F) this.blur.add(n.scoop.position.x + Math.cos(a) * v * q, y, n.scoop.position.z + Math.sin(a) * v * q, 0.03, 0.03, '#ff9fbe', 0.95); } }
    if (f > 0.05 && !down) this.blur.add(n.scoop.position.x, n.scoop.position.y + 0.09, h.z, 0.12, 0.26, '#ff9fbe', 0.4);
    if (t < land - 0.5) { look(c, 'happy', 'smile'); c.head.rotation.x += 0.05; } else if (t < T.feel - 0.2) look(c, 'wide', 'oh');
    faceTo(c, 0, F + 0.05, Z + 0.7, 0.55 * during(t, land - 0.25, T.feel + 0.5, 0.25), during(t, land - 0.25, T.feel + 0.7, 0.25));
    this.mood(c, 'sad', t - T.feel, sad, { holds: true }); if (sad > 0) for (const i of hug > 0.02 ? [0, 1] : [0]) palmTo(c, i, (i ? 1 : -1) * 0.15, 0.02, 0.1, [0, -1, 0.12], [i ? -1 : 1, 0, 0.2], { much: sad * (i ? hug : 1), hold: 'soft' });
    this.weep = t > T.feel + 0.2 && t < W + 1.6 ? t - T.feel - 0.2 : 0; this.shine(c, 'sad', during(t, T.feel, E, 0.6) + during(t, W, this.end - 0.2, 0.5));
    // Her mother has seen it from the door; "A hug helps."
    if (t > E - 0.7) { const a = this.walk('aunty', t, [[E - 0.7, 3.7, -2.42], [E + 1.3, 1.02, -2.4], [W + 0.25, 1.02, -2.4], [W + 1.35, 0.17, -2.06]], mix(-0.7, -0.45, hug), { keep: 0.45 }); look(a, 'open', t > W ? 'smile' : 'sad'); if (t < W) a.face.want.bottom = 0.03; faceTo(a, HER, F + 0.95, Z + 0.2, 0.5, 1); this.hug(a, c, hug); if (hug > 0.6) { look(c, t > W + 2.6 ? 'happy' : 'shut', 'smile', t > W + 2.6 ? 'smile' : 'sad'); }
      // An early answer leaves time: comforted, she waves to the child.
      if (this.end - W > 7.4) { const again = during(t, W + 4.8, this.end - 0.8, 0.5); if (again > 0) { look(c, 'happy', 'laugh'); wave(c, 0, t, again); } } }
  },
  /** An arm round her shoulders and a hand on her arm; the two heads together. */
  hug(a, c, k) {
    if (k <= 0) return; kneel(a, k); a.body.rotation.x += 0.06 * k; a.body.rotation.z += 0.1 * k; a.head.rotation.z += 0.12 * k; c.body.rotation.z -= 0.09 * k; c.head.rotation.z -= 0.2 * k; c.head.rotation.x *= 1 - 0.6 * k;
    const p = c.group.position, z = this.set.position.z; palmAt(a, 0, p.x - 0.13, F + c.leg + c.torso * 0.78, p.z + 0.06 + z, [-0.85, -0.45, 0.45], [-0.1, -0.2, -1], { much: k, hold: 'soft' }); palmAt(a, 1, p.x + 0.12, F + c.leg + c.torso * 0.5, p.z + 0.12 + z, [-0.9, -0.1, 0.5], [-0.3, 0, -1], { much: k, hold: 'soft' });
  },

  /** "The ball knocked down her tower. She feels angry!" */
  angry(t, T) {
    const W = this.W, E = this.E, n = this.things, S = this.fall, hit = T.knocked + 0.06, now = S.at(t - hit + S.hit), cross = after(t, T.feel - 0.45, 0.5), calm = after(t, W + 0.6, 0.5), long = this.end - W > 7.4, c = this.walk('hero', t, [[0, HER - 0.04, Z], [W + 1.95, HER - 0.04, Z], [W + 2.65, 0.2, -2.2], [W + 2.9, 0.2, -2.2], [W + 3.8, 0.46, -2.2], ...(long ? [[W + 5.4, 0.46, -2.2], [W + 6.2, 0.26, -2.2], [W + 6.6, 0.26, -2.2], [W + 7.6, 0.44, -2.2]] : [])], mix(mix(0.5, 0.06, cross), 0.12, after(t, W + 2.0, 0.4)), { keep: 0.3 });
    // The blocks and the ball, as they were worked out. Afterwards some are carried back by hand: `lift` [block, second taken, where it is put, by whom].
    const LIFT = [[1, W + 1.55, 1, 'friend'], [4, W + 2.75, 2, 'hero'], ...(this.end - W > 7.4 ? [[2, W + 5.0, 3, 'friend'], [3, W + 6.5, 4, 'hero']] : [])], TOOK = 1.25, held = {}, places = now.slice(0, 5).map(([x, y, r], i) => {
      const o = { x: TOWER + x, y: F + y, z: -1.98 + (i > 1 ? 0.02 * (i - 3) : 0) * after(t, hit, 0.5), a: r, ry: 0.1 * (i - 2) * after(t, hit + 0.05, 0.5) }, l = LIFT.find(([n0]) => n0 === i); if (!l) return o;
      const [, from, level, by] = l, u = t - from; if (u > -0.6 && u < TOOK + 0.45) held[by] = { i, much: during(u, -0.6, TOOK + 0.45, 0.46) }; if (u <= 0) return o;
      // Up, across and down with the hands; let go, it drops the last bit and settles.
      const e = smooth(u / TOOK), q = Math.max(0, u - TOOK), top = F + BLOCK * (level + 0.5), up = 0.13 * Math.sin(Math.PI * Math.min(1, u / TOOK)), base = TOWER + this.fall.last[0][0];
      return { x: mix(o.x, base + 0.006 * (level % 2 ? 1 : -1), e), y: mix(o.y, top, smooth(u / (TOOK * 0.72))) + up + (q < 0.12 ? 0.012 * (1 - q / 0.12) : 0), z: mix(o.z, -1.98, e), a: mix(r, Math.round(r / (TAU / 4)) * (TAU / 4), e) + (q > 0.1 ? 0.035 * Math.exp(-7 * q) * Math.sin(26 * q) : 0), ry: mix(o.ry, 0.05 * (level % 2 ? 1 : -1), e) };
    });
    places.forEach((o, i) => this.put(n[`block${i}`], o.x, o.y, o.z, 1, o.ry, 0, o.a));
    const b = now[5]; this.put(n.ball, TOWER + b[0], F + b[1], -1.98 + 0.12 * after(t, hit, 0.8), 1, 0, 0, b[2]);
    if (t < hit && t > hit - S.hit) { const q = S.at(t - hit + S.hit - 0.05)[5]; for (let i = 1; i < 6; i += 1) this.blur.add(TOWER + mix(b[0], q[0], i / 3), F + mix(b[1], q[1], i / 3), -2.0, BALL * (2 - i * 0.22), BALL * (2 - i * 0.22), '#ffd9a8', 0.34 * (1 - i / 6)); }
    // She has just put on the last one; then "oh!"; then this.
    if (t < hit) { look(c, 'open', 'laugh'); faceTo(c, TOWER, F + 0.6, -1.9, 0.5, 1); palmTo(c, 1, 0.3, 0.32, 0.28, [0.6, 0.2, 0.8], [0, -1, 0.1], { much: 1 - after(t, hit - 0.3, 0.3), hold: 'give' }); } else if (cross < 0.4) { look(c, 'wide', 'gasp'); faceTo(c, TOWER - 0.2, F + 0.2, -1.9, 0.5, 1); }
    for (const i of [0, 1]) palmTo(c, i, (i ? 1 : -1) * 0.27, 0.36, 0.2, [i ? 0.4 : -0.4, 0.8, 0.4], [0, 0.3, 1], { much: during(t, hit, T.feel + 0.2, 0.3), hold: 'open' });
    this.mood(c, 'angry', t - T.feel, cross * (1 - calm)); this.shine(c, 'angry', during(t, T.feel, E, 0.6) + during(t, W, W + 2.0, 0.5));
    const f = this.walk('friend', t, [[hit + 0.5, 2.5, -2.2], [hit + 2.0, 1.42, -2.2], [W + 0.75, 1.42, -2.2], [W + 1.35, 1.12, -2.2], [W + 1.6, 1.12, -2.2], [W + 2.6, 1.0, -2.2], ...(long ? [[W + 4.1, 1.0, -2.2], [W + 4.7, 0.86, -2.3], [W + 5.0, 0.86, -2.3], [W + 6.0, 0.99, -2.2]] : [])], mix(-0.55, -0.12, after(t, W + 0.9, 0.4)), { keep: 0.35, enter: 0 });
    if (t < hit - 0.1) look(f, 'open', 'laugh'); else look(f, 'open', t < hit + 1.4 ? 'oh' : 'sad'); if (t < hit + 0.35) palmTo(f, 0, -0.2, 0.36, 0.3, [-0.5, 0.6, 0.6], [-0.3, 0, 1], { much: 1 - after(t, hit - 0.1, 0.4), hold: 'open' });
    toMouth(f, 0, during(t, hit + 0.2, W + 0.75, 0.6)); faceTo(f, HER, F + 1.0, Z + 0.3, 0.5, 1);
    // "Take a deep breath. In... and out." The arms go up with the air and down with it. He says sorry, and they build again.
    if (t > W + 0.4) {
      const a = W + 0.75, up = after(t, a, 0.95) * (1 - after(t, a + 1.05, 0.95)); if (t < a) look(c, 'open', 'smile', 'pout'); else if (t < a + 1.05) look(c, 'shut', 'smile'); else if (t < a + 1.95) look(c, 'shut', 'blow'); else look(c, 'happy', 'laugh');
      c.body.scale.x *= 1 + 0.05 * up; c.body.scale.z *= 1 + 0.12 * up; c.head.rotation.x -= 0.1 * up; this.shoulders(c, 0.028 * up); const free = calm * (1 - after(t, W + 2.0, 0.35)); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(c, i, s * mix(0.2, 0.4, up), mix(0.1, c.torso * 0.86, up), 0.14, [s * 0.75, mix(-0.6, 0.35, up), 0.3], [0, mix(-0.7, 0.9, up), 0.5], { much: free, hold: 'give' }); }
      onChest(f, 1, during(t, W + 0.1, W + 1.15, 0.4)); if (t > W + 1.2) look(f, 'happy', 'laugh');
      // Bend to a block, take it between two hands, and set it on the others.
      for (const [by, who] of [['friend', f], ['hero', c]]) { const h = held[by]; if (!h) continue; const o = places[h.i], low = clamp01((F + 0.46 - o.y) / 0.38) * h.much; kneel(who, 0.75 * low); bow(who, 1.05 * low + 0.12 * h.much); who.head.rotation.x += 0.12 * h.much; B.set(o.x, o.y, o.z); this.cradle(who, B, BLOCK * 0.5, h.much); }
      const glad = LIFT.at(-1)[1] + TOOK + 0.25; if (t > glad) { for (const who of [c, f]) for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(who, i, s * (0.035 + 0.075 * Math.abs(Math.sin(t * 8))), who.torso * 0.86, 0.27, [0, 1, 0.45], [-s, 0, 0], { much: after(t, glad + 0.05, 0.3), hold: 'flat' }); } this.leap(c, t, glad + 0.3, 0.09); this.leap(f, t, glad + 0.42, 0.09); if (this.end - glad > 2) { this.leap(c, t, glad + 1.3, 0.09); this.leap(f, t, glad + 1.42, 0.09); } }
    }
  },

  /** "Thunder and lightning! She feels scared." */
  scared(t, T) {
    const W = this.W, E = this.E, n = this.things, start = T.lightning, fear = after(t, start - 0.05, 0.45) * (1 - after(t, W + 1.9, 0.9)), hold = after(t, W + 1.3, 0.6), c = this.walk('hero', t, [[start, HER, Z + 0.06], [start + 0.45, HER - 0.07, Z - 0.16]], 0.05, { keep: 0 });
    // Her teddy: under one arm first, then hugged with both.
    const hug = after(t, T.thunder, 0.5), out = 0.5 * hold; if (t < start) { look(c, 'open', t < T.thunder + 0.2 ? 'smile' : 'oh'); faceTo(c, 1.5, 3, -6, 0.4 * during(t, T.thunder, start + 0.2, 0.25), during(t, T.thunder, start + 0.2, 0.25)); }
    this.mood(c, 'scared', t - start, fear, { holds: true }); const d = this.of(c, mix(-0.05, -0.02, hug), c.torso * mix(0.44, 0.5, hug), c.front + 0.085), r = c.body.rotation; this.put(n.teddy, d.x, d.y, d.z, 0.94, c.group.rotation.y + 0.1, r.x - 0.04, r.z + 0.1);
    palmTo(c, 0, -0.005, c.torso * 0.42, c.front + 0.175, [1, 0.12, -0.1], [0, 0, -1], { hold: 'soft' }); palmTo(c, 1, 0.045, c.torso * 0.64, c.front + 0.16, [-1, 0.2, 0], [0, 0, -1], { much: hug * (1 - hold), hold: 'soft' });
    this.shine(c, 'scared', during(t, T.feel - 0.3, E, 0.6) + during(t, W, this.end - 0.2, 0.5)); if (fear > 0.3) { c.face.want.gx = 0.35 * Math.sin(t * 0.9); c.face.want.gy = 0.3; }
    // "Hold a hand. You are safe."
    if (t > E - 0.7) { const a = this.walk('aunty', t, [[E - 0.7, 3.7, -2.42], [E + 1.3, 1.05, -2.4], [W + 0.15, 1.05, -2.4], [W + 1.25, 0.3, -2.18]], mix(-0.7, -0.3, hold), { keep: 0.45 }); look(a, 'open', 'smile'); faceTo(a, HER, F + 1.0, Z + 0.2, 0.5, 1);
      if (hold > 0) { kneel(a, hold); a.body.rotation.x += 0.06 * hold; a.head.rotation.z += 0.14 * hold; const x = -0.06, y = F + 0.62, z = Z + 0.2 + this.set.position.z; palmAt(c, 1, x, y, z, [0.9, 0.05, 0.5], [0, -1, 0.1], { much: hold, hold: 'soft' }); palmAt(a, 0, x + 0.02, y, z, [-0.9, -0.1, 0.5], [0, 1, 0.1], { much: hold, hold: 'give' }); palmAt(a, 1, x + 0.03, y + 0.035, z, [-0.9, -0.2, 0.4], [0, -1, 0], { much: hold * after(t, W + 1.8, 0.4), hold: 'flat' }); faceTo(c, 0.32, F + 1.4, Z + 0.4, 0.3 * hold, hold * during(t, W + 1.3, W + 2.9, 0.4)); } }
    if (t > W + 2.0) look(c, 'open', 'smile', t < W + 2.8 ? 'worry' : 'smile'); if (t > W + 3.1) look(c, 'happy', 'smile');
    // An early answer leaves time: safe now, she waves to the child, and teddy waves too.
    if (this.end - W > 7.4) { const again = during(t, W + 4.8, this.end - 0.8, 0.5); if (again > 0) { look(c, 'happy', 'laugh'); wave(c, 1, t, again); n.teddy.rotation.z += 0.22 * Math.sin(t * 6) * again; } }
  },

  /** "A toy jumped out of the box! She feels surprised!" */
  surprised(t, T) {
    const W = this.W, E = this.E, n = this.things, J = T.jumped, [bx, bz] = CRATE_AT, wow = after(t, J + 0.02, 0.22) * (1 - after(t, W + 0.5, 0.4)), run = W + 3.0;
    const places = [[J + 0.05, HER + 0.1, Z], [J + 0.4, HER - 0.08, Z - 0.05], [run, HER - 0.08, Z - 0.05], [run + 1.5, -0.62, -4.3]], c = this.walk('hero', t, places, mix(0.55, 0.08, after(t, J, 0.5)), { keep: t > run ? 0.85 : 0 });
    // The box, its lid thrown open, and the toy on its spring: up, past, back, and still; sideways it swings a little behind.
    const again = t > W + 0.15 ? t - W - 0.15 : 0, u = t - J, lid = spring(u, 15, 5), up = again ? 1 + 0.42 * Math.exp(-1.5 * again) * Math.sin(9.5 * again) : spring(u, 10.5, 1.7), side = (again ? 0.2 * Math.exp(-1.1 * again) * Math.sin(6.4 * again) : 0) + 0.24 * Math.exp(-0.9 * Math.max(0, u)) * Math.sin(6.4 * Math.max(0, u)), pre = t < J ? 0.03 * Math.sin(t * 38) * during(t, J - 0.45, J, 0.1) : 0;
    this.put(n.box, bx, F, bz, 1, -0.25, 0, pre * 0.5); this.put(n.lid, 0, 0, 0, 1); n.lid.position.set(0, CRATE + 0.012 + Math.abs(pre) * 0.4, -CRATE / 2 - 0.01).applyAxisAngle(UP, -0.25).add(n.box.position); n.lid.rotation.set(-1.95 * lid, -0.25, 0, 'YXZ');
    const tall = 0.06 + 0.34 * up; if (u > -0.02) { this.put(n.coil, bx, F + 0.03, bz, 1, -0.25, 0.05 * side, -side * 0.7); n.coil.scale.set(1, Math.max(0.05, tall + CRATE * 0.35), 1); const L = tall + CRATE * 0.35; this.put(n.toy, bx + Math.sin(side * 0.7) * L, F + 0.05 + Math.cos(side) * L, bz, 1, -0.3 + 0.4 * side, 0, -side * 1.3); const fast = u < 0.35 ? u : again && again < 0.3 ? 1 : 9; if (fast < 0.35) for (let i = 1; i < 5; i += 1) this.blur.add(n.toy.position.x, n.toy.position.y + 0.1 - i * 0.07, bz - 0.05, 0.2, 0.24, '#fff3e0', 0.26 * (1 - i / 5)); }
    if (t < J) { look(c, 'open', 'smile'); faceTo(c, bx, F + 0.3, bz + 0.2, 0.5, 1); palmTo(c, 1, 0.24, 0.16, 0.3, [0.4, -0.3, 0.9], [0, -1, 0.1], { much: during(t, -1, J, 0.25), hold: 'one' }); }
    this.leap(c, t, J + 0.04, 0.09, 0.36); this.mood(c, 'surprised', t - J, wow); this.shine(c, 'surprised', during(t, T.feel - 0.3, E, 0.6) + during(t, W, W + 1.5, 0.4)); if (wow > 0.5) faceTo(c, bx, F + 0.8, bz + 0.3, 0.2 * (1 - after(t, T.feel + 0.4, 0.6)), 1 - 0.8 * after(t, T.feel + 0.4, 0.6));
    // "Surprises can be fun!": she laughs and claps, then runs out into the shining yard and jumps by the puddle.
    if (t > W + 0.4) {
      look(c, 'happy', 'laugh'); this.toChild(c, t, W + 0.35, t > run ? 0 : 0.9); const clap = during(t, W + 0.5, W + 1.5, 0.35) + during(t, W + 2.2, run + 0.1, 0.3); palmTo(c, 1, 0.3, c.torso * 0.75, 0.3, [0.3, 0.3, 1], [-0.1, 1, 0.2], { much: during(t, W + 1.4, W + 2.4, 0.3), hold: 'give' }); for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(c, i, s * (0.035 + 0.075 * Math.abs(Math.sin(t * 8))), c.torso * 0.86, 0.27, [0, 1, 0.45], [-s, 0, 0], { much: clap, hold: 'flat' }); } this.leap(c, t, W + 0.75, 0.09); const there = run + 1.57; c.group.rotation.y = veer(c.group.rotation.y, 0.16, after(t, there - 0.25, 0.4)); this.mood(c, 'happy', t - there, after(t, there - 0.1, 0.35));
      for (const a of [there + 0.15, there + 0.75, there + 2.6, there + 3.2, there + 5.2, there + 5.8].filter((x) => x < this.end - 0.6)) { this.leap(c, t, a, 0.15, 0.44); const q = t - a - 0.44; if (q > 0 && q < 0.55) for (let i = 0; i < 12; i += 1) { const w = (i / 12) * TAU, v = 0.7 + 0.5 * some(i, 3), y = Y + (1.5 + 0.8 * some(i, 4)) * q - 4.9 * q * q; if (y > Y) this.blur.add(c.group.position.x + Math.cos(w) * v * q, y, c.group.position.z + 0.08 + Math.sin(w) * v * q * 0.7, 0.022, 0.05, '#eef6ff', 0.85); } }
    }
  },

  /** "It is bedtime. She feels sleepy." */
  sleepy(t, T) {
    const W = this.W, E = this.E, n = this.things, [bx, bz] = BED_AT, sat = after(t, W + 0.6, 0.45), go = after(t, W + 1.12, 0.8), c = this.stand('hero', HER, Z + 0.12, 0.05), tired = after(t, T.bed - 0.35, 0.6), cover = smooth((t - W - 1.9) / 0.95);
    this.put(n.bed, bx, F, bz, 1); look(c, 'open', 'smile'); this.mood(c, 'sleepy', t - T.feel + 0.35, tired * (1 - go)); this.shine(c, 'sleepy', 0.8 * during(t, T.feel, E, 0.6));
    if (sat > 0) {
      // Into bed: she hops up and sits on its edge with her legs hanging, her shoes drop, and she lets herself down on her side, her head to the pillow; the sheet comes up, and the lids go down.
      const g = c.group, e = go, up = c.leg * 0.985, roll = 1.6 * smooth(e * 1.05), hang = sat * (1 - smooth(e * 1.25));
      // Her hips lead: standing, on the edge, lying. The feet hang from them, and follow on to the bed.
      const hx = mix(mix(HER, bx - 0.08, sat), bx + 0.42 - up * Math.sin(1.6), e), hy = mix(mix(up, BED.top + 0.125, sat) + 0.07 * Math.sin(Math.PI * sat), BED.top + 0.215 + up * Math.cos(1.6), e) + 0.03 * Math.sin(Math.PI * e), hz = mix(mix(Z + 0.12, bz + 0.27, sat), bz + 0.03, e);
      g.position.set(hx + up * Math.sin(roll), F + hy - up * Math.cos(roll), hz); g.rotation.set(0, mix(0.05, 0, e), roll); this.lying = e; c.swing.rotation.x = -0.95 * hang; c.body.rotation.x += 0.14 * Math.sin(Math.PI * sat);
      c.feet.forEach((foot, i) => { foot.x = 0; foot.y = hang * (up - c.half - c.ankle) + 0.012 * hang * Math.sin(t * 5 + i * 2.4); foot.z = hang * c.half; foot.tip = 0.25 * hang; }); c.swing.scale.set(mix(1, 0.55, e), 1, mix(1, 0.7, e));
      // Her head sinks into the pillow, one hand lies under her cheek, the other before her under the blanket. Her shoes stand under the bed.
      c.head.rotation.z -= 0.04 * e; c.head.rotation.x += 0.06 * e; c.head.rotation.y += 0.3 * e; const off = clamp01((t - W - 1.02) / 0.2); for (const leg of c.legs) leg.userData.foot.visible = off <= 0; this.put(n.shoes, bx - 0.08, F + 0.15 * (1 - off * off), bz + 0.43, off > 0 ? 1 : 0, -0.12);
      look(c, e > 0.3 ? 'shut' : 'heavy', 'smile', 'soft'); c.face.want.out = 0; c.face.want.up = 0.05; palmTo(c, 0, -c.R * 0.5, c.torso + 0.02 + c.R * 0.62, c.R * 1.03, [-0.35, 1, -0.1], [0.55, 0.1, -1], { much: e, hold: 'flat' }); palmTo(c, 1, 0.03, c.torso * 0.22, 0.16, [-0.6, -0.6, 0.1], [0, 0, -1], { much: e, hold: 'soft' }); c.body.scale.z *= 1 + 0.04 * Math.sin(t * 2.2) * e;
      // What the blanket has covered need not be there.
      if (cover > 0.45) for (const leg of c.legs) leg.visible = false; if (cover > 0.62) c.swing.visible = false; if (cover > 0.93) c.arms[1].shoulder.visible = false;
      this.put(n.sheet, bx + 0.62, F + BED.top + 0.055, bz, cover > 0 ? 1 : 0); n.sheet.scale.set(Math.max(0.02, cover), 1 + 0.012 * Math.sin(t * 2.2), 1);
    }
    const tuck = [[W + 0.9, 1.02, -2.52], [W + 1.7, 0.6, -2.92], [W + 2.75, -0.02, -2.92]], a = this.walk('aunty', t, [[T.bed - 0.7, 4.0, -2.42], [T.bed + 1.4, 1.02, -2.52], ...tuck], mix(-0.6, -0.25, after(t, W + 0.9, 0.6)), { keep: 0.4, enter: 0 }); look(a, 'open', 'smile'); faceTo(a, go > 0.5 ? -0.55 : HER, go > 0.5 ? F + 0.5 : F + 1.0, Z, 0.5, 1);
    if (cover > 0) { a.body.rotation.x += 0.36 * during(t, W + 1.7, this.end + 1, 0.5); const x = bx + 0.62 - SHEET * cover + 0.05, z = this.set.position.z, up = F + BED.top + 0.06 + 0.34 * smooth(cover * 1.6), much = after(t, W + 1.8, 0.35); palmAt(a, 0, x, up, bz - 0.06 + z, [-0.5, -0.4, 0.8], [0, -1, 0.2], { much, hold: 'soft' }); palmAt(a, 1, x + 0.26, up - 0.03, bz - 0.06 + z, [-0.3, -0.4, 0.8], [0, -1, 0.2], { much, hold: 'soft' }); }
    if (go >= 0.98) for (let i = 0; i < 3; i += 1) { const k = ((t - W) * 0.4 + i / 3) % 1; this.spark(-0.6 + 0.1 * Math.sin(t + i * 2) + 0.16 * k, F + 0.95 + 0.6 * k, bz + 0.1, 0.06 * Math.sin(Math.PI * k), '#cfd8ff'); }
  },

  /** "How do you feel today? Happy, sad, angry, scared, surprised or sleepy?" */
  ask(t, T) {
    const c = this.stand('hero', 0, Z, 0), s = this.game.shown(t), end = this.end, N = T.names; look(c, 'open', 'laugh');
    // An open hand to the child; then each feeling as it is named; then the child's own.
    const ask = Math.max(during(t, 0.2, N[0] - 0.15, 0.4), t > this.E && !s && t < end - 4 ? during((t - this.E) % 5, 0.4, 3.4, 0.5) * (1 - after(t, end - 4.5, 0.45)) : 0); palmTo(c, 1, 0.3, c.torso * 0.72, 0.33, [0.25, 0.1, 1], [-0.1, 1, 0.2], { much: ask, hold: 'give' }); c.head.rotation.z += 0.1 * ask;
    if (s) { const name = FEELINGS[s.i], last = s.mine ? 5.2 : (N[s.i + 1] ?? N[s.i] + 1.2) - N[s.i], k = during(t, s.at, s.at + last, Math.min(0.3, last * 0.42)); this.mood(c, name, t - s.at + (name === 'sleepy' ? 0.1 : 0), k); this.shine(c, name, k); if (name === 'happy' && s.mine) { this.leap(c, t, s.at + 0.5, 0.11); this.leap(c, t, s.at + 1.2, 0.1); this.leap(c, t, s.at + 2.6, 0.09); } if (name === 'surprised') this.leap(c, t, s.at + 0.05, 0.07, 0.34); if (name === 'sad' && s.mine) this.weep = t - s.at > 0.4 && t - s.at < 3.6 ? t - s.at - 0.4 : 0;
      // For a hard feeling she comes round to a kind smile, and gives a hand.
      if (s.mine && s.i > 0 && s.i < 4) { const kind = during(t, s.at + 3.1, s.at + 5.2, 0.4); if (kind > 0.4) look(c, 'open', 'smile'); palmTo(c, 1, 0.16, c.torso * 0.72, 0.34, [0, 0.1, 1], [-0.1, 1, 0.2], { much: kind, hold: 'give' }); } }
    const bye = after(t, end - 4.0, 0.5); if (bye > 0) { look(c, 'happy', 'laugh'); wave(c, 1, t, bye); wave(c, 0, t + 0.4, bye * after(t, end - 2.4, 0.5)); this.leap(c, t, end - 3.2, 0.1); this.leap(c, t, end - 1.6, 0.1);
      const from = end - 4.6; for (const [key, x0, x, z, i] of [['grandpa', -3.4, -1.32, -3.5, 0], ['aunty', 3.4, 1.32, -3.5, 1]]) { const w = this.walk(key, t, [[from, x0, z - 1], [from + 1.9, x, z]], -x * 0.22, { keep: 0.5 }); look(w, 'happy', 'laugh'); wave(w, i, t + x, after(t, from + 1.7, 0.5)); } }
  },
});
