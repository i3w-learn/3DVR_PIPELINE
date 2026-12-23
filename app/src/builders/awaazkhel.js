/**
 * "Listening: sounds around me", as a guessing game on one low stand
 * (tools/build/soundsaround.js, page app/stages/sunopage.json).
 *
 *   awaazkhel   `plan` is JSON from the build tool: the ten sounds with their
 *               words, what happens on each step (`act`), and when the voice
 *               says what in each language (`at`)
 *
 * A girl listens. In a question step a thing stands beside her as one flat
 * pale shape. She puts a hand to her ear; then the real sound plays, and the
 * shape makes it: it shakes, swings or hoots in time with the sound. In the
 * answer step the colour runs into it as its name is said, its name stands
 * over it, and it makes its sound again, big and close: the button is
 * pressed, the whistle jumps and steams, the handset leaps, rain falls on the
 * tin, the car shakes as it hoots, the bell swings, the hands tick, the train blows, a
 * friend knocks, the children clap. At the end all ten stand in two rows of
 * five and each lights as it is named.
 *
 * WHEN a sound is made is not decided here. The lesson plays the sounds
 * (`soundsource` objects, `calls` seconds into a step); this moves with them.
 * Where the beats fall in each sound file is `BEATS`, read off the files.
 *
 * Nothing here remembers anything: each frame everything is asked where it is
 * at this second of this step, and the answer is a sum. So a paused lesson
 * holds still, a step gone back to starts again, and thirty headsets agree.
 *
 * The things are awaaz-things.js and the children awaaz-folk.js.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { armTo, blink, breathe, faceTo, fingers, look, person, reachFor, rest, stride, unmake, wave } from './awaaz-folk.js';
import { MAKE, glow, makeInk, shine } from './awaaz-things.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const hop = (t, from, high = 0.1, over = 0.4) => { const k = (t - from) / over; return k > 0 && k < 1 ? high * 4 * k * (1 - k) : 0; };
const veer = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/* --------------------------------------------------------------- when -- */

const ticks = (n, gap) => Array.from({ length: n }, (_, i) => [i * gap, i * gap + 0.4]);
/** When each sound file is sounding, in seconds from its beginning: each stretch is one beat. */
const BEATS = {
  doorbell: [[0, 1.05], [1.1, 2.6]],
  cooker: [[1.55, 3.4]],
  phone: [[0, 0.5], [0.68, 1.2], [2.52, 3.05], [3.22, 3.75]],
  rain: [[0, 7.4]],
  horn: [[0.4, 0.78], [1.0, 1.46]],
  bell: [[0, 5.3]],
  clock: ticks(7, 0.74),
  train: [[0, 4.35]],
  knock: [[0, 0.3], [0.4, 0.7], [0.8, 1.2], [2.0, 2.3], [2.4, 2.7], [2.8, 3.2]],
  clap: ticks(6, 0.5),
};
/** How long a beat lasts when only the voice says it ("Ding dong!"). */
const SAID = { doorbell: 0.45, cooker: 0.95, phone: 0.32, rain: 1.0, horn: 0.24, bell: 0.55, clock: 0.35, train: 1.0, knock: 0.25, clap: 0.3 };

/* -------------------------------------------------------------- where -- */

/** The top of the stand. */
const F = 0.46;
const STAND = { z: -2.5, rx: 2.6, rz: 0.94 };
/** Where the one thing stands, and the girl beside it. */
const SPOT = { x: 0.2, z: -2.58 }, GIRL = { x: -1.26, z: -2.36, turn: 0.3, size: 1.12 }, NEAR = -0.72;
/** How big the one thing stands: this tall or this wide, whichever it comes to first. */
const HERO = { high: 1.62, wide: 1.8 };
/** The two rows at the end. */
const GRID = { x: -0.76, gap: 0.64, high: 0.6, wide: 0.58, near: -2.12, far: -2.72, shelf: 0.76 };
/** The first step: how big the ten things are round the girl, and where the five on her one side stand (the other five mirror them). */
const ROUND = { high: 0.56, wide: 0.63, at: [[2.3, 0.01], [1.36, 0.2], [1.27, 0.92], [2.2, 0.74], [1.84, 1.56]] };

/** A colour as numbers for an ink's flat paint. */
const tint = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const SHAPE = tint('#7cb9c0'), FADED = tint('#c4e2e2');
const GUESS = 0.88, REST = 0.6;

const KID = { leg: 0.345, torso: 0.414, head: 0.253, wide: 0.138, arm: 0.48 };
const FOLK = {
  girl: { ...KID, dress: 'frock', hair: 'plaits', skin: '#dfa97c', locks: '#2a1710', top: '#ff6f61', trim: '#fff3da', ribbon: '#ffc933', shoe: '#7a4fd0', pocket: '#ffc933', seed: 0.4 },
  boy: { ...KID, dress: 'tee', hair: 'boy', skin: '#cf9468', locks: '#22130c', top: '#ffb81f', bottom: '#33508f', trim: '#ffffff', shoe: '#e2483c', seed: 1.9 },
  friend: { ...KID, dress: 'frock', hair: 'bun', skin: '#c98f64', locks: '#2a1710', top: '#8a5bd8', trim: '#ffffff', ribbon: '#ffd35c', shoe: '#e2483c', seed: 7.4 },
};

/* -------------------------------------------------------------- words -- */

/** One place and one height for every name; and one for what the thing "says". */
const WORD = { x: 0, y: 2.7, z: -2.6, cap: 0.24, hindi: 0.165, drop: 0.3 };
const SAY = { x: 1.62, y: [2.02, 1.7], z: -2.4, cap: 0.2, hindi: 0.145, drop: 0.27 };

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
  const size = cap / 0.714, wide = pen - 0.05;
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2, curveSegments: 6 });
  geometry.translate(-wide / 2, 0, 0);
  geometry.scale(size, size, size);
  const mesh = new THREE.Mesh(geometry, [new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.62), roughness: 0.7 })]);
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('AwaazHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
  .then((f) => { document.fonts.add(f); }).catch((e) => console.error('[awaazkhel] could not load the Hindi letters', e)));

/** A Hindi word written by the browser, so every sign sits where it should; `tall` is the body of a letter. Its place is the line it stands on. */
function hindiWord(text, tall, color) {
  const SIZE = 128, PAD = 44, HIGH = 250, BASE = 160;
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  mesh.renderOrder = 4;
  mesh.geometry.translate(0, 0.5 - (HIGH - BASE) / HIGH, 0);
  loadHindi().then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "AwaazHindi", sans-serif`;
    c.font = font;
    canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = HIGH;
    c.font = font; c.textBaseline = 'alphabetic'; c.lineWidth = 6; c.lineJoin = 'round';
    c.fillStyle = c.strokeStyle = `#${new THREE.Color(color).multiplyScalar(0.72).getHexString()}`;
    c.fillText(text, PAD, BASE); c.strokeText(text, PAD, BASE);
    map.dispose(); map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, HIGH * metre, 1);
  });
  return mesh;
}

/* ---------------------------------------------------------- the stand -- */

function theStand() {
  const { z, rx, rz } = STAND;
  const mesh = new THREE.Mesh(mergeParts([
    { geometry: new THREE.CylinderGeometry(1, 1, F - 0.03, 72), matrix: place(0, F / 2 - 0.015, z, { sx: rx, sz: rz }), color: '#f0a55a', shade: [0.92, 1.02] },
    { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 72), matrix: place(0, F - 0.025, z, { sx: rx + 0.03, sz: rz + 0.03 }), color: '#fff0d8' },
  ]), flatMaterial());
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = true;
  return mesh;
}
/** The step the back row stands on at the end. It rises out of the stand. */
function theShelf() {
  const long = GRID.gap * 5 + 0.1;
  const mesh = new THREE.Mesh(mergeParts([
    { geometry: new THREE.BoxGeometry(long, GRID.shelf - 0.05, 0.5), matrix: place(0, (GRID.shelf - 0.05) / 2, 0), color: '#f6c98d', shade: [0.96, 1.02] },
    { geometry: new THREE.BoxGeometry(long + 0.05, 0.05, 0.55), matrix: place(0, GRID.shelf - 0.025, 0), color: '#fff0d8' },
  ]), flatMaterial());
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = true;
  mesh.position.set(GRID.x + GRID.gap * 2, F, GRID.far);
  return mesh;
}
/** The pale round of light behind everything. */
function disc() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d'), g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.9, 'rgba(255,255,255,1)'); g.addColorStop(0.95, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map, color: '#dcf2f0', transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.position.set(0, 1.6, -4.4); mesh.renderOrder = -5;
  mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return mesh;
}

/* ------------------------------------------------------------ the play -- */

/** How far the train goes along while its name is said and its horn blows. */
const ROLL = 0.32;
/** What a list of beats says about this moment: how loud, how long since the last began, and which it is. */
function sounding(beats, t) {
  let on = 0, hit = 99, n = 0;
  for (const [a, b] of beats) {
    if (t < a) break;
    n += 1; hit = t - a;
    on = Math.max(on, clamp01(Math.min((t - a) / 0.05, (b - t) / 0.12)));
  }
  return { on, hit, n };
}

AFRAME.registerComponent('awaazkhel', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan);
    const root = new THREE.Group();
    this.root = root;
    this.shelf = theShelf();
    root.add(disc(), theStand(), this.shelf);

    this.people = {}; this.inks = {};
    for (const [key, spec] of Object.entries(FOLK)) { this.inks[key] = makeInk({ rough: 0.9 }); const who = person(spec, this.inks[key]); this.people[key] = who; root.add(who.group); }

    this.things = this.plan.sounds.map(({ id }) => {
      if (id === 'clap') return { size: 1, id, inks: [this.inks.boy, this.inks.friend], high: 1.36, wide: 1.5, mouth: null, act() {} };
      const thing = MAKE[id]();
      thing.id = id; thing.size = Math.min(HERO.high / thing.high, HERO.wide / thing.wide, 1.12) * (id === 'train' ? 1.2 : 1); root.add(thing.group);
      return thing;
    });
    this.light = glow('#fff6c2'); this.light.renderOrder = -2;
    root.add(this.light);

    // Three short strokes that leap from where a sound comes out.
    const stroke = new THREE.CapsuleGeometry(0.02, 0.13, 3, 8), paint = new THREE.MeshBasicMaterial({ color: '#ff8427', toneMapped: false, fog: false });
    this.strokes = [-1, 0, 1].map(() => { const m = new THREE.Mesh(stroke, paint); m.userData.castShadow = false; m.userData.receiveShadow = false; m.visible = false; root.add(m); return m; });

    this.gone = false;
    this.words = new Map();
    loadOutlines().then((font) => {
      if (this.gone) return;
      const hang = (key, word, hindi, color) => {
        const g = new THREE.Group(), en = solidWord(font, word, color, WORD.cap), hi = hindiWord(hindi, WORD.hindi, color);
        hi.position.set(0, -WORD.drop, 0);
        g.add(en, hi); g.position.set(WORD.x, WORD.y, WORD.z); g.visible = false;
        root.add(g); this.words.set(key, g);
      };
      for (const { id, word, hindi, color } of [...this.plan.signs, ...this.plan.sounds]) hang(id, word, hindi, color);
      for (const { id, says, color } of this.plan.sounds) {
        if (!says) continue;
        const g = new THREE.Group(), rows = says.en.map((w) => solidWord(font, w, color, SAY.cap)), hi = hindiWord(says.hi, SAY.hindi, color);
        rows.forEach((r, i) => { r.position.set(SAY.x, SAY.y[i], SAY.z); g.add(r); });
        hi.position.set(SAY.x, SAY.y[1] - SAY.drop, SAY.z); g.add(hi);
        g.userData = { rows, hi }; g.visible = false;
        root.add(g); this.words.set(`say-${id}`, g);
      }
    });
    this.el.setObject3D('play', root);
  },

  remove() {
    this.gone = true;
    for (const who of Object.values(this.people)) unmake(who);
    const shared = flatMaterial();
    this.root.traverse((o) => {
      if (!o.isMesh && !o.isSprite) return;
      if (o.isMesh) o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m !== shared) { if (!o.isSprite) m.map?.dispose?.(); m.dispose(); }
    });
    Object.values(this.inks).forEach((m) => m.dispose());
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
    for (const who of Object.values(this.people)) { rest(who); who.group.visible = false; who.group.rotation.set(0, 0, 0); }
    for (const ink of Object.values(this.inks)) ink.fade(0, SHAPE);
    for (const thing of this.things) if (thing.group) thing.group.visible = false;
    for (const w of this.words.values()) w.visible = false;
    for (const s of this.strokes) s.visible = false;
    this.light.visible = false;
    this.shelf.visible = false;

    this[`${step.act}Step`](t, T, step.sound);
  },

  /* ---------------------------------------------------------- helpers -- */

  /** Hang a name over the stand from `from`. `to`: when it goes again. */
  sign(key, t, from, to = 999) {
    const w = this.words.get(key);
    if (!w || t < from || t >= to) return;
    w.visible = true;
    w.scale.setScalar(Math.max(0.001, pop(t, from, 0.35)));
  },

  /** What the thing "says", at the side: each half comes as the voice says it, and jumps at each beat of the sound. */
  saying(id, t, said, beats) {
    const w = this.words.get(`say-${id}`);
    if (!w || t < said[0] - 0.05) return;
    w.visible = true;
    const { rows, hi } = w.userData, now = sounding(beats, t);
    // A sound that is one long stretch lights the two halves by turns.
    const turn = beats.length < 3 && beats.some(([a, b]) => b - a > 3) && now.on > 0 ? Math.floor(now.hit / 0.55) : now.n - 1, u = beats.some(([a, b]) => b - a > 3) && now.on > 0 && now.hit > 0.5 ? now.hit % 0.55 : now.hit;
    rows.forEach((r, i) => {
      const k = pop(t, said[i] - 0.05, 0.25), up = now.on > 0 && turn % 2 === i ? Math.max(0, 1 - u / 0.4) : 0;
      r.visible = k > 0;
      r.scale.setScalar(Math.max(0.001, k * (1 + 0.2 * up)));
      r.position.z = SAY.z + 0.08 * up;
    });
    hi.visible = t > said[1] + 0.1;
  },

  /** Stand somebody somewhere, alive: they breathe and blink. */
  stand(key, x, z, turn = 0, size = 1, y = F) {
    const who = this.people[key];
    who.group.visible = size > 0.01;
    who.group.position.set(x, y, z); who.group.rotation.y = turn; who.group.scale.setScalar(Math.max(0.01, size));
    breathe(who, this.clock); blink(who, this.clock);
    return who;
  },

  /** Walk somebody from one place to another between two moments, then stand turned `idle`. */
  walk(key, t, t0, t1, a, b, idle = 0, size = 1) {
    const k = clamp01((t - t0) / (t1 - t0)), e = k * 0.7 + smooth(k) * 0.3, long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const going = long > 0.01 && t > t0 && t < t1 ? Math.min(1, (t - t0) / 0.15, (t1 - t) / 0.15) : 0;
    const who = this.stand(key, mix(a[0], b[0], e), mix(a[1], b[1], e), veer(idle, Math.atan2(b[0] - a[0], b[1] - a[1]), smooth(going) * 0.6), size);
    stride(who, (long * e) / size, going);
    return who;
  },

  /** A hand cupped behind the ear on the thing's side, the head tipped to it. */
  ear(who, much, i = 1) {
    if (much <= 0) return;
    const s = i ? 1 : -1, R = who.R;
    armTo(who, i, s * R * 1.24, who.torso + R * 0.62, R * 0.3, much);
    if (much > 0.4) fingers(who, i, 'open');
    who.head.rotation.z += -s * 0.13 * smooth(much);
  },

  /** Put a thing somewhere: `size` times itself, `pale` of its colour gone. */
  set(thing, x, y, z, size, pale, shade, how) {
    for (const ink of thing.inks) ink.fade(pale, shade === SHAPE && ink.guess ? tint(ink.guess) : shade);
    // Only a thing shown big throws a shadow: ten small ones would cost a headset more than they show.
    const casts = size > 0.6;
    if (thing.casts !== casts) { thing.casts = casts; for (const g of thing.id === 'clap' ? [this.people.boy.group, this.people.friend.group] : [thing.group]) g.traverse((o) => { if (o.isMesh && o.userData.castShadow) o.castShadow = casts; }); }
    if (thing.id === 'clap') { this.pair(x, y, z, size, how, size < 0.6 ? this.facing(x, z) : 0); return; }
    thing.group.visible = size > 0.004;
    thing.group.position.set(x, y, z); thing.group.rotation.set(0, size < 0.6 ? this.facing(x, z) * 0.6 : 0, 0);
    thing.group.scale.setScalar(Math.max(0.001, size));
    thing.act(how);
  },

  /** The turn that lets a small thing off to one side look at the child. */
  facing(x, z) { return -Math.atan2(x, -z) * 0.85; },

  /** How one thing moves at this moment, from the beats it is making. `slow`: the clock it runs on. */
  motion(id, t, beats, extra = {}) {
    const s = { ...sounding(beats, t), t: this.clock, ...extra };
    if (id === 'bell') { s.swing = Math.cos((s.hit - 0.22) * 5.17); s.on = this.fading(beats, t, 0.35, 1.0); }
    if (id === 'clock') { s.on = this.fading(beats.length ? [[beats[0][0], beats[beats.length - 1][1]]] : [], t, 0.2, 0.7); s.sway = Math.cos(((t - (beats.findLast(([a]) => a <= t)?.[0] ?? 0)) / 0.74 + s.n) * Math.PI); }
    if (id === 'train') s.on = this.fading(beats, t, 0.12, 0.3);
    if (id === 'rain') s.on = this.fading(beats, t, 0.25, 0.5);
    return s;
  },
  fading(beats, t, rise, fall) { let k = 0; for (const [a, b] of beats) k = Math.max(k, clamp01(Math.min((t - a) / rise, (b - t) / fall))); return k; },

  /** The two friends who clap, as one thing: its place is the ground between them. */
  pair(x, y, z, size, s, turn = 0) {
    const a = this.stand('boy', x - 0.38 * size, z, turn + 0.12, size * 1.2, y), b = this.stand('friend', x + 0.38 * size, z, turn - 0.12, size * 1.2, y);
    for (const who of [a, b]) this.clapping(who, s.on > 0 || s.hit < 0.5 ? s.hit : 0.25, s.ready ?? 0);
    if (s.ready > 0.5) { look(a, s.on || s.hit < 0.6 ? 'happy' : 'open', 'laugh'); look(b, s.on || s.hit < 0.6 ? 'happy' : 'open', 'laugh'); }
  },
  /** Two hands that meet at the moment of the beat (`hit` 0) and open again before the next. */
  clapping(who, hit, much = 1) {
    const apart = Math.sin(Math.PI * clamp01(hit / 0.5)) ** 0.7, y = who.torso * 0.66, z = who.front + who.reach * 0.36;
    for (const i of [0, 1]) { armTo(who, i, (i ? 1 : -1) * who.reach * (0.045 + 0.32 * apart), y, z, much); if (much > 0.5) fingers(who, i, null); }
  },

  /** Short strokes that leap out where the sound comes from, once for each beat (a long sound: again and again). */
  leap(thing, x, y, z, beats, t) {
    if (!thing.mouth) return;
    const now = sounding(beats, t);
    if (now.on <= 0 && now.hit > 0.34) return;
    const k = clamp01((now.hit % 0.5) / 0.34);
    if (k >= 1 || (now.on <= 0 && now.hit > 0.34)) return;
    const [mx, my, mz] = thing.mouth.map((v) => v * thing.size), r = 0.16 + 0.2 * k, s = Math.sin(Math.PI * (0.15 + 0.85 * k));
    this.strokes.forEach((m, i) => {
      const a = (i - 1) * 0.62 - (thing.lean ?? 0);
      m.visible = true;
      m.position.set(x + mx - Math.sin(a) * r, y + my + Math.cos(a) * r, z + mz + 0.05);
      m.rotation.z = a; m.scale.set(s, s, s);
    });
  },

  /** How big thing `i` is in a place `high` tall and `wide` across. */
  fit(thing, { high, wide }) { return Math.min(high / thing.high, wide / thing.wide); },
  /** Where thing `i` peeps up in the first step: five on each side of the girl. */
  archAt(i) { const [x, y] = ROUND.at[i < 5 ? i : 9 - i]; return [i < 5 ? -x : x, F + y]; },
  gridAt(i) { return [GRID.x + (i % 5) * GRID.gap, i < 5 ? F + GRID.shelf : F, i < 5 ? GRID.far : GRID.near]; },

  /** Thing `i` was found: it makes room for the next one, going small where it stood. */
  leave(i, t) {
    const th = this.things[i], k = 1 - after(t, 0, 0.4);
    if (k <= 0) return;
    this.set(th, this.spotX(th) + (th.id === 'train' ? ROLL * th.size : 0), F, SPOT.z, th.size * k, 0, FADED, this.motion(th.id, 0, [], { open: 1, roll: ROLL }));
    th.group.rotation.y = th.id === 'knock' ? this.doorTurn : 0;
  },
  /** Where a thing's own middle stands when it is shown big: a long thing is set by the middle of its length. */
  spotX(th) { return SPOT.x + (th.middle ? 0.72 : 0); },

  /* ------------------------------------------------------------ steps -- */

  /** "Hello kids! There are so many sounds around us. Let us listen and find them!" */
  helloStep(t, T) {
    const c = this.walk('girl', t, -0.4, 0.95, [-1.7, -2.1], [0, -2.1], 0, GIRL.size);
    wave(c, 0, t, during(t, 0.25, T.many + 0.1, 0.25));
    look(c, 'open', 'laugh');
    // The ten things come up one after another in an arch over her, and jump in turn.
    this.things.forEach((th, i) => {
      const from = T.many + 0.13 * i, [x, y] = this.archAt(i), s = this.fit(th, ROUND) * pop(t, from, 0.4);
      const beat = T.listen + 1.7 + i * 0.42;
      this.set(th, x + (th.middle ?? 0) * s, y + hop(t, beat, 0.09), -2.55, s, mix(0.42, 0, during(t, beat - 0.1, beat + 0.6, 0.12)), FADED, this.motion(th.id, t, [[beat, beat + 0.45]], { ready: 1 }));
    });
    this.sign('sounds', t, T.many + 0.6);
    const m = during(t, T.many + 0.1, T.listen - 0.1, 0.3);
    for (const i of [0, 1]) { armTo(c, i, (i ? 1 : -1) * 0.42, c.torso * 0.75, 0.16, m); if (m > 0.4) fingers(c, i, 'open'); }
    if (m > 0.3) look(c, 'happy', 'laugh');
    const e = after(t, T.listen - 0.1, 0.3);
    this.ear(c, e);
    if (e > 0.3) { const s = Math.sin((t - T.listen) * 0.9); look(c, 'open', 'smile'); faceTo(c, 1.6 * s, F + 1.6, -1.5, 0.45 * e, e); }
    c.group.position.y += hop(t, T.find, 0.1);
  },

  /** "Listen! What is that sound?" The thing is only a shape; then the sound comes, and the shape makes it. */
  askStep(t, T, id) {
    const n = this.plan.sounds.findIndex((s) => s.id === id), th = this.things[n], CALL = this.plan.calls.listen;
    const beats = BEATS[id].map(([a, b]) => [a + CALL, b + CALL]), end = beats[beats.length - 1][1];
    if (n === 0) {
      const k = 1 - after(t, 0, 0.4);
      if (k > 0) this.things.forEach((one, i) => { if (i === 0 && t > 0.35) return; const [x, y] = this.archAt(i), s = this.fit(one, ROUND) * k; this.set(one, x + (one.middle ?? 0) * s, y, -2.55, s, 0.42, FADED, this.motion(one.id, 0, [], { ready: 1 })); });
    } else this.leave(n - 1, t);

    // The shape.
    const come = id === 'clap' ? 1 : pop(t, 0.5, 0.55);
    const extra = { low: id === 'cooker' ? during(t, CALL, CALL + 1.5, 0.3) : 0, ready: after(t, CALL - 0.5, 0.4) };
    const s = this.motion(id, t, beats, extra);
    if (id !== 'clap' && come > 0) this.set(th, this.spotX(th), F, SPOT.z, come * th.size, GUESS, SHAPE, s);
    if (id === 'knock') { th.group.rotation.y = this.doorTurn; this.knocker(t, beats, clamp01((t - CALL + 2.1) / 1.5), GUESS); }
    if (id === 'clap') this.arrive(t, s, GUESS);
    if (t > CALL - 0.05) this.leap(th, this.spotX(th), F, SPOT.z, beats, t);
    shine(this.light, 0.8 * Math.max(s.on, 0), 2.6); this.light.position.set(SPOT.x + 0.1, F + 0.75, SPOT.z - 0.7);

    // The girl: her finger on her lips for "Shh!", her hand at her ear, a puzzled look; then she hears it and turns to it.
    const from = n === 0 ? [0, -2.1] : [this.girlEnd(this.plan.sounds[n - 1].id), GIRL.z];
    const goes = id === 'doorbell' && t > end;
    const c = goes ? this.walk('girl', t, this.long - 0.9, this.long - 0.15, [GIRL.x, GIRL.z], [NEAR, GIRL.z], GIRL.turn, GIRL.size) : this.walk('girl', t, 0, 0.75, from, [GIRL.x, GIRL.z], GIRL.turn, GIRL.size);
    const heard = after(t, beats[0][0] + 0.05, 0.25), what = during(t, T.what, T.what + 1.3, 0.3);
    if (T.shh !== undefined) { const shh = during(t, T.shh, T.listen, 0.22); armTo(c, 1, c.R * 0.42, c.torso + c.R * 0.1, c.R * 1.02, shh); if (shh > 0.4) { fingers(c, 1, 'one'); look(c, 'open', 'oh'); } }
    this.ear(c, during(t, n === 0 ? -1 : T.listen - 0.1, T.what + 0.1, 0.25) + during(t, T.what + 1.2, end + 0.5, 0.3));
    if (what > 0) { for (const i of [0, 1]) { armTo(c, i, (i ? 1 : -1) * 0.36, c.torso * 0.62, 0.2, what); if (what > 0.4) fingers(c, i, 'open'); } c.head.rotation.z += 0.12 * what; }
    const seek = during(t, T.what + 1.0, CALL + 0.15, 0.4);
    if (seek > 0) faceTo(c, GIRL.x + 2 * Math.sin((t - T.what) * 2.1), F + 1.5, -1.4, 0.5 * seek, seek);
    if (heard > 0) {
      faceTo(c, SPOT.x, F + 0.9, SPOT.z + 0.75, 0.55 * heard, heard);
      look(c, 'open', 'laugh');
      c.group.position.y += hop(t, beats[0][0] + 0.1, 0.1);
      if (t > end + 0.4 && !goes) this.point(c, after(t, end + 0.4, 0.3));
    }
    this.sign('listen', t, T.listen - 0.08);
  },

  /** The girl holds an open hand out to the thing. */
  point(c, much) { armTo(c, 1, 0.44, c.torso * 0.8, 0.2, much); if (much > 0.4) fingers(c, 1, 'open'); },
  girlEnd(id) { return id === 'doorbell' ? NEAR : GIRL.x; },

  doorTurn: 0.15,
  /** The friend at the door: he comes to it (`near` 0 to 1) and knocks at each beat. `calm` 1: turned to the child. */
  knocker(t, beats, near, pale, calm = 0) {
    if (near <= 0) return null;
    this.inks.boy.fade(pale, SHAPE);
    const x = SPOT.x + 0.68, z = SPOT.z + 0.33;
    const b = near < 1 ? this.walk('boy', near, 0, 1, [2.1, z], [x, z], -0.95, GIRL.size * pop(near, 0, 0.25)) : this.stand('boy', x, z, mix(-0.95, -0.1, calm), GIRL.size);
    if (near < 1) return b;
    const next = beats.find(([a]) => a > t)?.[0] ?? 99, last = beats.findLast(([a]) => a <= t)?.[0] ?? -9;
    const back = Math.min(1, (t - last) / 0.14, (next - t) / 0.14), k = (1 - calm) * during(t, Math.max(0, beats[0][0] - 0.45), beats[beats.length - 1][1] + 0.3, 0.25);
    reachFor(b, 0, SPOT.x + 0.16 + 0.05 * clamp01(back), F + 1.1, SPOT.z + 0.11 + 0.15 * clamp01(back), k);
    if (k > 0.4) fingers(b, 0, null);
    return b;
  },

  /** The two who clap come in: the boy from the door, the friend from the right. */
  arrive(t, s, pale) {
    const x = SPOT.x, a = clamp01(t / 0.9), size = 1.2;
    for (const key of ['boy', 'friend']) this.inks[key].fade(pale * (key === 'boy' ? after(t, 0, 0.6) : 1), SHAPE);
    if (a >= 1) { this.pair(x, F, SPOT.z, 1, s); return; }
    this.walk('boy', t, 0, 0.9, [x + 0.68, SPOT.z + 0.33], [x - 0.38, SPOT.z], 0.12, mix(GIRL.size, size, a));
    this.walk('friend', t, 0, 0.9, [2.1, SPOT.z], [x + 0.38, SPOT.z], -0.12, size * pop(t, 0, 0.3));
  },

  /** "Ding dong! It is the door bell." The colour comes, then the name, then the sound again. */
  nameStep(t, T, id) {
    const n = this.plan.sounds.findIndex((s) => s.id === id), th = this.things[n], CALL = this.plan.calls.name;
    const real = BEATS[id].map(([a, b]) => [a + CALL, b + CALL]), said = T.says.map((a) => [a, a + SAID[id]]), beats = [...said, ...real], end = real[real.length - 1][1];
    const colour = Math.min(T.says[0], T.name) - 0.15, pale = GUESS * (1 - after(t, colour, 0.4)), first = said[0]?.[0] ?? T.name;
    const extra = { low: id === 'cooker' ? during(t, CALL, CALL + 1.5, 0.3) : 0, ready: 1 };
    const s = this.motion(id, t, beats, extra);
    if (id === 'train') { s.roll = ROLL * 0.35 * after(t, T.name, 1.2) + ROLL * 0.65 * smooth((t - CALL) / 4.4); s.chug = Math.max(during(t, T.name - 0.1, T.name + 1.4), during(t, CALL, this.long + 1, 0.4) * 0.6); }

    // The girl beside it.
    const near = this.girlEnd(id), c = this.stand('girl', near, GIRL.z, GIRL.turn, GIRL.size);
    faceTo(c, SPOT.x, F + 0.9, SPOT.z + 0.75, 0.45, 1);
    look(c, 'open', 'laugh');
    c.group.position.y += hop(t, T.name + 0.05, 0.1) + hop(t, end + 0.35, 0.1) ;
    const again = during(t, CALL - 1.0, id === 'cooker' ? CALL + 1.45 : CALL + 0.05, 0.3), glad = during(t, end + 0.3, this.long - 0.05, 0.3);
    if (id === 'bell') this.point(c, 1 - after(t, 0, 0.3));
    else if (id !== 'doorbell') { this.point(c, Math.max(1 - after(t, 0, 0.3), during(t, T.name + 0.1, CALL - 1.0, 0.3))); this.ear(c, again); }
    s.press = this.mimic(id, c, t, beats, s, th, end) ?? 0;

    if (id === 'knock') {
      s.open = after(t, end + 0.1, 0.7);
      const calm = after(t, end + 0.25, 0.4);
      this.set(th, SPOT.x, F, SPOT.z, th.size, pale, SHAPE, s); th.group.rotation.y = this.doorTurn;
      const b = this.knocker(t, beats, 1, pale, calm);
      if (calm > 0) { wave(b, 1, t, Math.min(calm, 1 - after(t, this.long - 0.35, 0.3))); wave(c, 0, t, glad); look(b, 'happy', 'laugh'); look(c, 'happy', 'laugh'); }
      else if (t > T.who - 0.1 && t < T.who + 2.0) { look(b, 'open', 'laugh'); faceTo(b, 0, F + 1.1, 0, 0.8 * during(t, T.who - 0.1, T.who + 2.0), 1); b.group.position.y += hop(t, T.who, 0.1); }
    } else this.set(th, this.spotX(th), F + (id === 'clap' ? 0 : hop(t, T.name, 0.07)), SPOT.z, th.size, pale, SHAPE, s);

    if (glad > 0 && !['knock', 'clap'].includes(id)) { look(c, 'happy', 'laugh'); this.clapless(c, glad, t); }
    this.leap(th, this.spotX(th) + (id === 'train' ? s.roll * th.size : 0), F, SPOT.z, beats, t);
    shine(this.light, 0.85 * Math.max(during(t, T.name - 0.1, T.name + 1.4), s.on), 2.7); this.light.position.set(SPOT.x + 0.1, F + 0.75, SPOT.z - 0.7);
    this.sign(id, t, T.name - 0.08);
    this.saying(id, t, T.says, beats);
  },

  /** Both arms up: found it! No clap, so that no sound is seen that is not heard. */
  clapless(c, much, t) {
    for (const i of [0, 1]) { const s = i ? 1 : -1; armTo(c, i, s * (0.36 + 0.03 * Math.sin(t * 7)), c.torso + 0.34, 0.1, much); if (much > 0.4) fingers(c, i, 'open'); }
  },

  /** What the girl does with each sound. Gives back how far a button is pressed. */
  mimic(id, c, t, beats, s, th, end) {
    const real = beats.filter(([a]) => a > 4), start = real[0][0], sound = during(t, start - 0.1, end + 0.15, 0.25);
    if (id === 'doorbell') {
      // Her finger goes to the button, and presses it at every "ding" and "dong".
      const at = th.button.map((v) => v * th.size), p = beats.some(([a]) => t > a - 0.12 && t < a + 0.32) ? 1 : 0;
      const hold = during(t, -0.05, beats[1][0] + 0.8, 0.25) + during(t, start - 0.7, end + 0.1, 0.35);
      reachFor(c, 1, SPOT.x + at[0] - 0.02, F + at[1], SPOT.z + at[2] + 0.08 - 0.05 * p, clamp01(hold));
      return p * clamp01(hold);
    }
    if (id === 'cooker') {
      // So loud: both hands over her ears, laughing.
      const k = Math.max(sound, during(t, beats[0][0], beats[0][1] + 0.2, 0.2));
      for (const i of [0, 1]) { armTo(c, i, (i ? 1 : -1) * c.R * 1.16, c.torso + c.R * 0.84, c.R * 0.12, k); }
      if (k > 0.5) look(c, 'happy', 'laugh');
    } else if (id === 'phone') {
      for (const [a] of real) c.group.position.y += hop(t, a, 0.07, 0.42);
      { for (const i of [0, 1]) armTo(c, i, (i ? 1 : -1) * 0.3, c.torso * (0.9 + 0.12 * s.on * Math.sin(t * 40)), 0.22, sound); if (sound > 0.5) { fingers(c, 0, 'open'); fingers(c, 1, 'open'); } }
    } else if (id === 'rain') {
      // Her hands patter down like drops.
      for (const i of [0, 1]) { armTo(c, i, (i ? 1 : -1) * 0.24, c.torso * (0.86 + 0.2 * Math.sin(t * 9 + i * Math.PI)), 0.34, sound); if (sound > 0.4) fingers(c, i, 'open'); }
      faceTo(c, SPOT.x, F + 2.2, SPOT.z + 0.6, 0.3 * sound, sound);
    } else if (id === 'horn') {
      // She pushes a horn of her own.
      const k = during(t, start - 0.35, end + 0.15, 0.25);
      armTo(c, 1, 0.2, c.torso * 0.72, 0.24 + 0.2 * s.on, k); if (k > 0.4) fingers(c, 1, 'open');
      c.body.rotation.x += 0.08 * s.on;
    } else if (id === 'bell') {
      // She swings with it, one arm for the bell.
      const k = Math.max(sound, during(t, beats[0][0] - 0.1, beats[1][1] + 0.4, 0.2));
      armTo(c, 1, 0.3 + 0.13 * s.swing * s.on, c.torso * 1.18, 0.26, k); if (k > 0.4) fingers(c, 1, 'open');
      c.body.rotation.z += 0.09 * s.swing * s.on * k; c.head.rotation.z += 0.1 * s.swing * s.on * k;
    } else if (id === 'clock') {
      // Her head goes from side to side, tick, tock.
      const k = Math.max(sound, during(t, beats[0][0] - 0.1, beats[1][1] + 0.2, 0.2));
      c.head.rotation.z += 0.24 * s.sway * k; c.body.rotation.z += 0.05 * s.sway * k;
      armTo(c, 1, 0.34 + 0.1 * s.sway, c.torso * 1.05, 0.2, sound); if (sound > 0.4) fingers(c, 1, 'one');
    } else if (id === 'train') {
      // She pulls the cord of the horn, down and down again.
      armTo(c, 0, -0.26, c.torso * mix(1.75, 1.2, 0.5 + 0.5 * Math.sin((t - start) * 5 - 1.5)), 0.16, sound);
      if (sound > 0.5) look(c, 'open', 'oh');
    } else if (id === 'clap') {
      this.clapping(c, s.on > 0 || s.hit < 0.5 ? s.hit : 0.25, sound);
      const w = during(t, end + 0.4, this.long - 0.05, 0.3);
      wave(c, 0, t, w);
      if (sound > 0.4 || w > 0.4) look(c, 'happy', 'laugh');
    }
    return 0;
  },

  /** "Door bell, cooker, phone … knock and clap. Sounds are all around us!" */
  byeStep(t, T) {
    const c = this.walk('girl', t, 0, 0.6, [GIRL.x, GIRL.z], [-1.66, -2.25], 0.25, GIRL.size), names = T.names;
    const k = smooth(t / 0.7), up = after(t, -0.05, 0.5);
    this.shelf.visible = true;
    this.shelf.position.y = F - GRID.shelf * (1 - up);
    let now = -1;
    this.things.forEach((th, i) => {
      const size = this.fit(th, GRID), [gx, gy, gz] = this.gridAt(i), last = i === 9;
      const [rx, ry, rz] = last ? [SPOT.x, F, SPOT.z] : [gx, gy, gz];
      const said = names[i] - 0.08, wave2 = T.all + 2.2 + i * 0.42, size2 = last ? mix(1, size, k) : size * pop(t, 0.05 * i, 0.4);
      if (t >= said) now = i;
      const beats = [[said, said + 0.6], [T.all + 0.1, T.all + 1.3], [wave2, wave2 + 0.5]], extra = { ready: 1 };
      const m = this.motion(th.id, t, th.id === 'clap' ? [[said, said + 0.4], ...ticks(Math.floor((this.long - T.all) / 0.5), 0.5).map(([a, b]) => [a + T.all, b + T.all])] : th.id === 'clock' ? [[said, said + 0.35], [said + 0.4, said + 0.8], [T.all + 0.1, T.all + 0.5], [wave2, wave2 + 0.5]] : beats, extra);
      const jump = hop(t, said, 0.13, 0.45) + hop(t, T.all + 0.1 + i * 0.05, 0.09) + hop(t, wave2, 0.09);
      this.set(th, mix(rx, gx, k) + (th.middle ?? 0) * size2, mix(ry, gy, k) - (i < 5 ? GRID.shelf * (1 - up) : 0) + jump, mix(rz, gz, k), size2, mix(last ? REST * k : REST, 0, after(t, said, 0.15)), FADED, m);
    });
    this.ear(c, during(t, names[0] - 0.1, T.all, 0.28));
    if (now >= 0 && t < T.all) {
      const [x, y, z] = this.gridAt(now);
      shine(this.light, 0.95, 0.95); this.light.position.set(x, y + 0.25, z - 0.18);
      faceTo(c, x, y + 0.3, z + 0.6, 0.45, 1); look(c, 'open', 'laugh');
      this.sign(this.plan.sounds[now].id, t, names[now] - 0.08);
    }
    if (t >= T.all) {
      look(c, 'happy', 'laugh');
      const a = after(t, T.all, 0.3);
      this.clapless(c, a * (1 - after(t, T.all + 2.0, 0.35)), t); wave(c, 0, t, after(t, T.all + 2.35, 0.35));
      c.group.position.y += hop(t, T.all + 0.1, 0.11) + hop(t, T.all + 1.0, 0.09);
      this.sign('sounds', t, T.all - 0.05);
    }
  },
});
