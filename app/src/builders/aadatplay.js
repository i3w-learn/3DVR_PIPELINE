/**
 * The good habits lesson as one child's good day, played on a plain page
 * (tools/build/goodhabits.js).
 *
 *   aadatplay   the page (a wall of one soft colour all round, that turns to
 *               a soft evening when the voice says "night"), a low oval stand
 *               with a pale round of light behind it, one little girl, and
 *               for each step the one or two things that habit needs
 *
 * The acts, in step order:
 *
 *   hello   she stretches awake and waves; the things of the day peep up in a row
 *   brush   she brushes her teeth; the sun comes up at "morning"; at "night" it
 *           sets, the moon and three stars come, and she brushes in her night suit
 *   wash    a basin and a tap: soap, foam, rinse. "Before we eat" is a plate of
 *           food that waits while she shows her hands; "after the toilet" is a
 *           small door she comes out of, straight to the soap
 *   bath    a tub of foam and a mug of water; then a big towel, and she rubs her hair dry
 *   comb    her hair is a funny mess; stroke by stroke each part of it lies neat
 *   food    fruit hops, vegetables hop; she bites the apple and munches the carrot
 *   milk    a big glass goes down; a white lip, and a strong arm
 *   greet   namaste to her grandmother and grandfather; "please"; "thank you"
 *
 * WHEN: each act moves on the step's own clock (lesson-seconds.js), so every
 * headset shows the same and Pause holds it. A habit happens at its word,
 * and the four languages say their words at different moments and in a
 * different order (in Hindi "before eating, after the toilet" comes before
 * "soap"), so `times` holds the moments for each language, in seconds, and
 * the language is read from the clip that is playing.
 *
 * WORDS: `words` lists the solid words and their Hindi cards. They are drawn
 * by letter3d and glyph as everywhere else; this file only brings each in at
 * its moment.
 *
 * SIZE: everything is in the girl's own units (she is 1.38 tall) in a group
 * scaled by `size`; the entity's place is the top of the stand.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import {
  armTo, blink, breathe, child, faceTo, gaze, hairdo, look, mirrored, namaste, person, rest, show, stride, wave, wear, SKIN, TOWEL,
} from './aadat-folk.js';
import {
  SPOUT, apple, ball, banana, basin, bright, carrot, comb, curtain, dinner, door, duck, foam, folded, glass, joined, laddoo, mirror, moon, mug,
  palm, paste, peas, plate, put, rnd, soap, solid, sprites, star, sun, table, toothbrush, tub,
} from './aadat-things.js';
import { place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / Math.max(0.001, to - from));
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.3 * Math.sin(Math.PI * u)); };
const mix = (a, b, k) => a + (b - a) * k;
/** One hop that begins at `at`. */
const hop = (t, at, high, long = 0.5) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : high * 4 * u * (1 - u); };

const V = new THREE.Vector3(), P = new THREE.Vector3();
const tint = new THREE.Color();

const LANGS = ['en', 'hi', 'mr', 'or'];
/** The language being spoken: from the folder of the clip that plays, as space-labels.js does. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
  return LANGS.includes(lang) ? lang : 'en';
}

/* ------------------------------------------------------------ the page -- */

const DAY = ['#aee0de', '#b9e6e2'], NIGHT = ['#7b80cd', '#8d91d8'];
const HALO_DAY = '#dbf5f0', HALO_NIGHT = '#aeb1ea';
const RADIUS = 46;

function pageDome() {
  const geometry = new THREE.SphereGeometry(RADIUS, 32, 24);
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3), 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  mesh.renderOrder = -9;
  mesh.frustumCulled = false;
  mesh.userData.castShadow = false;
  return mesh;
}
/** Paint the page: `evening` is 0 by day and 1 at night; a little deeper overhead than at eye level. */
function paintPage(mesh, evening) {
  const p = mesh.geometry.getAttribute('position'), c = mesh.geometry.getAttribute('color');
  const top = new THREE.Color(DAY[0]).lerp(new THREE.Color(NIGHT[0]), evening), low = new THREE.Color(DAY[1]).lerp(new THREE.Color(NIGHT[1]), evening);
  for (let i = 0; i < p.count; i += 1) {
    const up = Math.asin(Math.max(-1, Math.min(1, p.getY(i) / RADIUS))) * 57.3;
    tint.copy(low).lerp(top, smooth((up + 4) / 40));
    c.setXYZ(i, tint.r, tint.g, tint.b);
  }
  c.needsUpdate = true;
}

/* --------------------------------------------------------- the old folk -- */

const DADI = {
  leg: 0.5, torso: 0.47, head: 0.262, wide: 0.19, arm: 0.66, dress: 'saree', hair: 'bun',
  skin: '#d6a077', locks: '#e4e6ec', top: '#8a4fc0', blouse: '#5d2f8a', trim: '#ffd23f', shoe: '#8a5230',
  bindi: '#c8102e', glasses: '#5a3a2a', earrings: '#ffd23f', seed: 4.6,
};
const DADA = {
  leg: 0.56, torso: 0.5, head: 0.262, wide: 0.175, arm: 0.64, dress: 'kurta', hair: 'thin',
  skin: '#cf9a70', locks: '#e4e6ec', top: '#fff6e0', bottom: '#f1e2c4', trim: '#e07b2c', shoe: '#6b4a32',
  moustache: { color: '#e4e6ec', big: true }, glasses: '#3a2414', seed: 2.1,
};

/** Where the girl stands on most steps: a little right of the middle, as the words are on the left. */
const CX = 0.2;
/** At the table she is a little further over: VEGETABLES is a long word. */
const FX = 0.34;
/** In the tub too: the big towel that comes down must not hide the word. */
const BATHX = 0.32;

AFRAME.registerComponent('aadatplay', {
  schema: {
    /** The acts, in step order, with a space between. */
    acts: { type: 'string', default: '' },
    /** How high the stand is (the entity's place is its top), and how many metres one unit is. */
    stand: { type: 'number', default: 0.46 },
    size: { type: 'number', default: 1.25 },
    /** JSON: { act: { en: { name: second, … }, hi: …, mr: …, or: … } }. */
    times: { type: 'string', default: '{}' },
    /** JSON: [{ act, char, hindi, x, y, z, height, at: name of a time, until: name of a time }]; places in metres from the entity. */
    words: { type: 'string', default: '[]' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.times = JSON.parse(this.data.times);
    const top = new THREE.Group();
    this.el.setObject3D('mesh', top);
    this.page = pageDome();
    this.evening = -1;
    top.add(this.page);
    const root = this.root = new THREE.Group();
    root.scale.setScalar(this.data.size);
    top.add(root);

    // The stand, and the pale round of light behind it.
    const high = this.data.stand / this.data.size;
    const stand = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 72), matrix: place(0, -0.025, -0.05, { sx: 1.45, sz: 0.76 }), color: '#cfc0a2' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, high - 0.05, 72, 1, true), matrix: place(0, -0.05 - (high - 0.05) / 2, -0.05, { sx: 1.45, sz: 0.76 }), color: '#ffb67a', shade: [0.86, 1.02] },
    ], false);
    stand.userData.receiveShadow = true;
    root.add(stand);
    this.halo = bright(new THREE.CircleGeometry(1.02, 80), HALO_DAY);
    this.halo.position.set(CX, 0.72, -0.95);
    this.halo.renderOrder = -5;
    root.add(this.halo);

    const girl = this.girl = child();
    root.add(girl.group);

    // Everything else, each hidden until its own step.
    this.all = [];
    const thing = (o, x = 0, y = 0, z = 0, to = root) => { o.position.set(x, y, z); o.userData.home = [x, y, z]; o.visible = false; to.add(o); this.all.push(o); return o; };
    this.bubbles = sprites(16, 'bubble'); this.twinkles = sprites(6, 'twinkle', '#ffffff', 8);
    this.drops = sprites(18, 'drop', '#8fd4ff'); this.puff = sprites(5, 'soft', '#ffffff', 7);
    root.add(this.bubbles, this.twinkles, this.drops, this.puff);

    // The row of the day's things, for hello.
    const small = [
      [(() => { const g = new THREE.Group(); const b = toothbrush(), p = paste(); b.rotation.set(0, -H, H); p.rotation.set(0, -H, H); b.position.y = p.position.y = 0.1; g.add(b, p); return g; })(), -1.03, 1],
      [(() => { const g = new THREE.Group(); const s = soap(); s.scale.setScalar(1.9); s.position.y = 0.09; g.add(s, solid([ball(0.05, -0.1, 0.03, 0.08, '#ffffff'), ball(0.035, 0.0, 0.025, 0.1, '#ffffff'), ball(0.045, 0.11, 0.03, 0.07, '#ffffff')])); return g; })(), -0.68, 1],
      [folded(TOWEL), -0.3, 1],
      [(() => { const g = new THREE.Group(); const c = comb(); c.rotation.z = H; c.position.set(0.08, 0.16, 0); g.add(c); return g; })(), 0.66, 0.9],
      [apple(), 0.95, 1.15],
      [glass(), 1.24, 0.85],
    ];
    small[4][0].userData.bites.forEach((b) => { b.visible = false; });
    small[5][0].userData.fill(0.9);
    this.row = small.map(([o, x, s]) => { thing(o, x, 0, 0.3); o.userData.size = s; return o; });

    // Her hands when they are open, and when they are folded.
    this.palms = [-1, 1].map((s) => thing(palm(s, SKIN), 0, 0, 0, girl.body));
    this.folded = thing(joined(SKIN), 0, 0, 0, girl.body);

    // Teeth.
    this.brush = thing(toothbrush(), 0, 0, 0, girl.body);
    this.paste = thing(paste(), 0, 0, 0, girl.body);
    this.lather = thing(solid([
      ball(0.034, -0.085, -0.03, 0, '#ffffff'), ball(0.028, -0.055, -0.066, 0.008, '#ffffff'), ball(0.036, 0.082, -0.036, 0, '#ffffff'),
      ball(0.03, 0.05, -0.07, 0.008, '#ffffff'), ball(0.024, 0, -0.082, 0.01, '#ffffff'), ball(0.022, -0.1, 0.006, -0.01, '#ffffff'), ball(0.022, 0.102, 0.004, -0.01, '#ffffff'),
    ], false), girl.mouth[0], girl.mouth[1], girl.mouth[2] + 0.015, girl.body);
    this.sun = thing(sun(0.24));
    this.moon = thing(moon(0.25));
    this.stars = [[1.0, 1.42, 0.06], [1.62, 1.3, 0.055], [1.12, 0.92, 0.05]].map(([x, y, r]) => thing(star(r), x, y, -0.62));

    // Hands.
    this.basin = thing(basin());
    this.stream = bright(new THREE.CylinderGeometry(0.021, 0.026, 1, 14), '#7fd0ff', 0.85);
    thing(this.stream);
    this.soap = thing(soap());
    this.suds = [0, 1].map((i) => thing(foam(0.055, 0.05, 0.055, 14, 0.036, i * 7)));
    this.sudsMore = thing(foam(0.11, 0.07, 0.07, 22, 0.04, 21));
    this.inBowl = thing(foam(0.24, 0.05, 0.15, 26, 0.05, 9));
    this.door = thing(door(), 1.08, 0, -0.4);
    this.dinner = thing(dinner(), -0.82, 0, 0.16);

    // Bath.
    this.tub = thing(tub(), CX, 0, 0.1);
    this.duck = thing(duck());
    this.cap = thing(foam(0.12, 0.09, 0.12, 16, 0.055, 5), 0, girl.R * 1.0, 0.02, girl.skull);
    this.mug = thing(mug(), 0, 0, 0, girl.body);
    this.pour = bright(new THREE.CylinderGeometry(0.03, 0.05, 1, 14), '#7fd0ff', 0.8);
    thing(this.pour);
    this.curtain = thing(curtain(TOWEL));

    // Hair.
    this.comb = thing(comb(), 0, 0, 0, girl.body);
    this.mirror = thing(mirror(), 0, 0, 0, girl.body);
    this.twin = mirrored(0.165);
    this.twin.skull.scale.z = 0.12;
    this.twin.skull.position.set(0, 0.345, 0.012);
    look({ face: this.twin.face }, 'happy', 'laugh');
    this.mirror.add(this.twin.skull);

    // Food and milk.
    this.table = thing(table(), CX, 0, 0.42);
    this.plate = thing(plate(), CX, 0.34, 0.42);
    this.apple = thing(apple()); this.banana = thing(banana()); this.carrot = thing(carrot()); this.peas = thing(peas());
    this.crumbs = sprites(8, 'drop', '#fff3cf', 8); root.add(this.crumbs);
    this.thumbs = [-1, 1].map(() => thing(solid([{ geometry: new THREE.CapsuleGeometry(0.03, 0.07, 5, 12), matrix: place(0, 0.075, 0.01), color: SKIN }]), 0, 0, 0, girl.body));
    this.glass = thing(glass(), 0, 0, 0, girl.body);
    this.lip = thing(solid([ball(0.045, -0.042, 0.004, 0, '#ffffff', { sx: 1.25, sy: 0.5, sz: 0.5, rz: 0.22 }), ball(0.045, 0.042, 0.004, 0, '#ffffff', { sx: 1.25, sy: 0.5, sz: 0.5, rz: -0.22 })], false),
      0, girl.mouth[1] + girl.R * 0.175, girl.mouth[2] + 0.018, girl.body);

    // The grandparents, and the sweet.
    this.dadi = person(DADI); this.dada = person(DADA);
    this.elders = [this.dadi, this.dada];
    this.elders.forEach((who) => { who.group.visible = false; root.add(who.group); });
    this.sweet = thing(laddoo());

    // The words.
    this.words = JSON.parse(this.data.words).map((w) => {
      const make = (kind, params, x, y) => {
        const el = document.createElement('a-entity');
        el.setAttribute(kind, params);
        el.object3D.position.set(x, y, w.z);
        el.object3D.visible = false;
        this.el.appendChild(el);
        return el;
      };
      const els = w.rows.map((r) => make('letter3d', { char: r.char, height: w.height, depth: w.height * 0.16, drop: 0, float: false, shadow: false, color: w.color, spacing: w.spacing }, r.x, r.y));
      els.push(make('glyph', { char: w.hindi, height: w.card, card: '#fffdf3' }, w.x, w.foot));
      return { ...w, els };
    });
  },

  /** The words of this act, each at its own moment. */
  say(act, t, c) {
    for (const w of this.words) {
      // On the evening page the letters are cream, so that they still read.
      for (const el of w.els) {
        const l = el.components.letter3d;
        if (l?.face) { l.face.color.set(w.color).lerp(tint.set('#fff6d8'), this.dusk); l.sideMat.color.set(w.color).multiplyScalar(0.62).lerp(tint.set('#5257a8'), this.dusk); }
      }
      const from = c[w.at], to = w.until ? c[w.until] : Infinity;
      const k = w.act === act && t < to ? pop(t, from - 0.05, 0.35) : 0;
      for (const el of w.els) {
        el.object3D.visible = k > 0.12;
        el.object3D.scale.setScalar(Math.max(0.001, k));
      }
      // The solid letters' own halo is a white smudge on a pale page.
      for (const el of w.els) { const g = el.components.letter3d?.glow; if (g) g.visible = false; }
    }
  },

  tick() {
    if (!this.girl) return;
    this.page.visible = this.halo.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    const act = this.acts[stepNumber() - 1] ?? this.acts[0];
    const t = stepSeconds(), T = lessonSeconds();
    const c = this.times[act]?.[spoken()] ?? this.times[act]?.en ?? {};

    for (const o of this.all) { o.visible = false; o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.position.set(...o.userData.home); }
    for (const s of [this.bubbles, this.twinkles, this.drops, this.puff, this.crumbs]) for (const one of s.userData.all) one.visible = false;
    for (const who of this.elders) who.group.visible = false;
    const girl = this.girl;
    rest(girl);
    girl.group.position.set(CX, 0, 0);
    girl.group.rotation.set(0, 0, 0);
    girl.head.scale.setScalar(1);
    girl.hood.visible = false;
    girl.hood.position.set(0, 0, 0); girl.hood.rotation.set(0, 0, 0);
    girl.face.puff.forEach((p) => { p.visible = false; });
    girl.face.oh.scale.setScalar(1);
    girl.arms.forEach((a) => { a.muscle.visible = false; });
    wear(girl, 'day');
    hairdo(girl, LOOSE, 0);
    breathe(girl, T);

    this.dusk = 0;
    this.middle = CX;
    this[`act${act[0].toUpperCase()}${act.slice(1)}`]?.(t, T, c);
    if (Math.abs(this.dusk - this.evening) > 0.004) {
      this.evening = this.dusk;
      paintPage(this.page, this.evening);
      this.halo.material.color.set(HALO_DAY).lerp(tint.set(HALO_NIGHT), this.evening);
    }
    this.halo.position.x = this.middle;
    this.say(act, t, c);
  },

  /** A clean twinkle: white stars that open and close one after another round a place. */
  sparkle(t, from, x, y, z, wide, size = 0.16) {
    this.twinkles.userData.all.forEach((s, i) => {
      const k = clamp01((t - from - i * 0.22) / 0.7);
      const a = i * 2.2 + 0.6;
      put(s, x + Math.cos(a) * wide * (0.6 + 0.4 * rnd(i, 3)), y + Math.sin(a) * wide * 0.7, z, size * Math.sin(Math.PI * k) * (0.7 + 0.5 * rnd(i, 4)), 1, k * 0.6);
    });
  },
  /** Bubbles that rise from a place, more of them as `much` goes from 0 to 1. */
  rise(t, T, x, y, z, wide, much, high = 0.55) {
    this.bubbles.userData.all.forEach((s, i) => {
      const u = (T * (0.22 + 0.14 * rnd(i, 1)) + rnd(i, 2)) % 1;
      const on = clamp01(much * 16 - i);
      const way = i % 2 ? 1 : -1;
      // They fan out to both sides as they rise, so that none crosses her face.
      put(s, x + way * (wide * (0.3 + 0.7 * rnd(i, 5)) + 0.36 * Math.sqrt(u)) + 0.03 * Math.sin(T * 1.7 + i * 2), y + u * high, z + 0.05 + 0.1 * rnd(i, 6), (0.045 + 0.06 * rnd(i, 7)) * Math.min(1, u * 5), on * Math.min(1, (1 - u) * 4) * (way < 0 ? clamp01((0.42 - u) * 6) : 1)); // those on the left are gone before they reach the word
    });
  },
  /** Splashes: drops that jump out from a place and fall. */
  splash(T, x, y, z, much, wide = 0.22) {
    this.drops.userData.all.forEach((s, i) => {
      const u = (T * 1.6 + rnd(i, 8)) % 1, a = rnd(i, 9) * 6.28;
      put(s, x + Math.cos(a) * wide * u, y + 0.22 * u - 0.42 * u * u, z + 0.05 + Math.abs(Math.sin(a)) * wide * 0.5 * u, 0.028 * (0.7 + 0.6 * rnd(i, 10)), clamp01(much * 18 - i) * (1 - u * u));
    });
  },
  /** Both hands at places given from the middle of her hips. */
  hands(a, b, much = 1, elbow = null) {
    armTo(this.girl, 0, a[0], a[1], a[2], much, elbow);
    armTo(this.girl, 1, b[0], b[1], b[2], much, elbow);
  },
  /** Show one of her hands open, at the end of its arm as the arm now is: `rx` tips the fingers forward (+) and `rz` turns them. */
  open(i, much, rx = 0, rz = 0) {
    const m = this.palms[i];
    m.visible = much > 0.15;
    if (!m.visible) return;
    this.girl.group.updateWorldMatrix(true, true);
    this.girl.arms[i].hand.getWorldPosition(m.position);
    this.girl.body.worldToLocal(m.position);
    m.rotation.set(rx, 0, rz);
    m.scale.setScalar(0.5 + 0.5 * smooth(much));
  },
  /** Her two hands folded in front of her, `y` up from her hips and `z` in front. */
  fold(much, y = 0.3, z = 0.34) {
    this.hands([-0.03, y, z], [0.03, y, z], much, [0.9, -0.6, -0.1]);
    this.folded.visible = much > 0.5;
    this.folded.position.set(0, y + 0.03, z + 0.02);
    this.folded.rotation.x = 0.25;
    this.folded.scale.setScalar(1.15);
  },
  /** Put a hand of somebody at a place on the stand. */
  reach(who, i, x, y, z, much = 1) {
    if (much <= 0) return;
    this.root.updateWorldMatrix(true, false);
    who.group.updateWorldMatrix(true, true);
    who.body.worldToLocal(this.root.localToWorld(P.set(x, y, z)));
    armTo(who, i, P.x, P.y, P.z, much);
  },
  /** Turn a head and eyes to a place on the stand. */
  regard(who, x, y, z, much, eyes = much) {
    this.root.updateWorldMatrix(true, false);
    this.root.localToWorld(P.set(x, y, z));
    faceTo(who, P.x, P.y, P.z, much, eyes);
  },

  /* ---------------------------------------------------------- the acts -- */

  actHello(t, T, c) {
    const girl = this.girl;
    // Stretching awake, as the step opens.
    const asleep = 1 - ramp(t, 0.35, 0.8);
    const hi = during(t, c.hello, c.good - 0.1, 0.35);
    const given = ramp(t, c.good, c.good + 0.5);
    if (asleep > 0) {
      this.hands([-0.36, 0.86, 0.02], [0.36, 0.86, 0.02], asleep);
      girl.body.rotation.z += 0.05 * Math.sin(T * 3) * asleep;
      girl.head.rotation.x -= 0.12 * asleep;
    }
    if (asleep > 0.5) { look(girl, 'shut', 'oh'); girl.face.oh.scale.set(1.3, 1.25, 1); girl.face.oh.position.y = 0; } else blink(girl, T, 'laugh');
    if (hi > 0) { wave(girl, 1, t, hi); girl.head.rotation.z -= 0.08 * hi; girl.group.position.y = 0.035 * Math.abs(Math.sin(t * 5)) * hi; this.open(1, hi, 0, 0.25 * Math.sin(t * 8.5)); }
    // "…good habits": the day's things peep up, one after another, and she shows them.
    const next = (t - c.good) / 0.22;
    let at = -1;
    this.row.forEach((o, i) => {
      const k = pop(t, c.good + i * 0.2, 0.45);
      o.visible = k > 0.01;
      const again = hop(t, c.good + 1.7 + i * 0.22, 0.09, 0.45);
      o.position.y = -0.3 * (1 - Math.min(1, k)) + again;
      o.scale.setScalar(Math.max(0.01, k) * o.userData.size);
      if (next > i) at = i;
      if (again > 0.02) at = i;
    });
    if (given > 0) {
      this.hands([-0.52, 0.14, 0.3], [0.52, 0.2, 0.3], given);
      this.open(0, given, 0, 1.1); this.open(1, given, 0, -1.1);
      const x = this.row[Math.max(0, at)].position.x;
      this.regard(girl, x, 0.2, 0.9, given * 0.5 * (1 - ramp(t, c.good + 3.0, c.good + 3.4)), given * (1 - ramp(t, c.good + 3.0, c.good + 3.4)));
    }
  },

  actBrush(t, T, c) {
    const girl = this.girl;
    const swap = c.night + 0.55, dusk = ramp(t, c.night, c.night + 0.9);
    this.dusk = dusk;
    const night = t > swap;
    wear(girl, night ? 'night' : 'day');
    // The sun comes up at "morning" and goes down at "night"; the moon and three stars take its place.
    const up = pop(t, c.morning - 0.1, 0.7), down = ramp(t, c.night - 0.15, c.night + 0.55);
    this.sun.visible = up > 0 && down < 1;
    this.sun.position.set(1.32, mix(-0.3, 1.2, Math.min(1.04, up)) - 1.5 * down, -0.62);
    this.sun.userData.rays.rotation.z = T * 0.35;
    const moonUp = ramp(t, c.night + 0.25, c.night + 1.0);
    this.moon.visible = moonUp > 0;
    this.moon.position.set(1.32, mix(0.1, 1.2, moonUp), -0.62);
    this.moon.rotation.z = -0.25;
    this.moon.scale.setScalar(Math.max(0.01, 0.4 + 0.6 * moonUp));
    this.stars.forEach((s, i) => { const k = pop(t, c.night + 0.7 + i * 0.18); s.visible = k > 0; s.scale.setScalar(Math.max(0.01, k * (1 + 0.1 * Math.sin(T * 3 + i * 2)))); s.rotation.z = 0.2 * Math.sin(T + i); });
    // A soft puff while she changes.
    const change = during(t, swap - 0.28, swap + 0.3, 0.26);
    this.puff.userData.all.forEach((s, i) => put(s, CX + [0, -0.18, 0.18, -0.1, 0.12][i], [0.5, 0.56, 0.56, 0.32, 0.32][i], 0.42, 0.62 * change, 0.85 * change));

    const done = c.done;
    const on = during(t, 0.15, done, 0.3);
    const brushing = on * (1 - 0.0 * change);
    const [mx, my, mz] = girl.mouth;
    const dy = 0.028 * Math.sin(t * 13) * brushing, dx = 0.05 * Math.sin(t * 1.9) * brushing;
    const away = 1 - on;
    this.brush.visible = this.paste.visible = true;
    const bx = mx + dx + 0.2 * away, by = my - 0.005 + dy - 0.2 * away, bz = mz + 0.02 + 0.12 * away;
    for (const o of [this.brush, this.paste]) { o.position.set(bx, by, bz); o.rotation.set(0, 0, -0.18 + 0.5 * away); }
    // Mostly paste before the brush goes in.
    this.paste.visible = t < 0.6 || away > 0.6;
    armTo(girl, 1, bx + 0.29, by - 0.065 + 0.14 * away, bz + 0.03, 1, [0.7, -0.6, -0.1]);
    armTo(girl, 0, -0.2, 0.1, 0.24, 1);
    const froth = ramp(t, 0.6, 1.6) * (1 - ramp(t, done - 0.2, done + 0.2));
    this.lather.visible = froth > 0.02;
    this.lather.scale.setScalar(Math.max(0.01, froth * (1 + 0.06 * Math.sin(t * 9))));
    if (on > 0.4) {
      look(girl, (T % 3.4) < 0.14 ? 'shut' : 'open', 'wide');
      gaze(girl, 0.2 * Math.sin(T * 0.9), 0);
      girl.head.rotation.z += 0.05 * Math.sin(t * 1.9);
    } else if (t > 1) look(girl, 'happy', 'grin'); else look(girl, 'open', 'grin');
    // Clean teeth.
    if (t > done) this.sparkle(t, done + 0.15, CX + 0.02, girl.leg + my, mz + 0.12, 0.2, 0.2);
  },

  /**
   * One washing of hands, from `from` to `to`: hands to the basin, soap, foam, rinse.
   * Gives back how foamy the hands are, 0 to 1.
   */
  lathering(t, T, from, to, bx) {
    const girl = this.girl;
    const at = during(t, from - 0.12, to + 0.2, 0.35);
    if (at <= 0) return;
    const rinse = to - Math.min(0.9, (to - from) * 0.3);
    const rub = t * 11;
    const y = 0.25, z = 0.33;
    this.hands([-0.05 + 0.035 * Math.sin(rub), y + 0.02 * Math.cos(rub), z], [0.05 - 0.035 * Math.sin(rub), y - 0.02 * Math.cos(rub), z + 0.02], at, [0.9, -0.6, -0.2]);
    girl.body.rotation.x += 0.1 * at;
    girl.head.rotation.x += 0.12 * at;
    gaze(girl, 0, -0.7 * at);
    const wet = ramp(t, from + 0.35, from + 0.9 + 0.2 * (to - from)) * (1 - ramp(t, rinse + 0.1, to - 0.1));
    const hx = girl.group.position.x, hy = girl.leg + y - 0.025, hz = girl.group.position.z + z + 0.065;
    // The bar of soap: seen going into the hands, then on the rim.
    const bar = during(t, from - 0.05, to - from < 2 ? rinse : mix(from, rinse, 0.55), 0.25);
    this.soap.visible = bar > 0.01;
    this.soap.position.set(hx + 0.02 * Math.sin(rub), hy + 0.055 + 0.012 * Math.sin(rub), hz + 0.05);
    this.soap.scale.setScalar(Math.max(0.01, 1.15 * bar));
    this.soap.rotation.z = 0.15 * Math.sin(rub * 0.7);
    this.suds.forEach((s, i) => {
      s.visible = wet > 0.03;
      s.position.set(hx + (i ? 1 : -1) * (0.075 - 0.03 * Math.sin(rub)), hy, hz + 0.01);
      s.scale.setScalar(Math.max(0.01, wet * (1.5 + 0.06 * Math.sin(t * 8 + i * 2))));
    });
    this.sudsMore.visible = wet > 0.3;
    this.sudsMore.position.set(hx, hy - 0.035, hz);
    this.sudsMore.scale.setScalar(Math.max(0.01, 1.4 * wet));
    this.inBowl.visible = wet > 0.2;
    this.inBowl.position.set(bx, 0.39, 0.36);
    this.inBowl.scale.setScalar(Math.max(0.01, 0.6 + 0.4 * wet));
    this.rise(t, T, hx, hy + 0.05, hz, 0.24, wet, 0.6);
    // Under the running tap.
    const run = during(t, rinse, to, 0.15);
    this.stream.visible = run > 0.05;
    const foot = 0.4;
    this.stream.position.set(bx + SPOUT[0], (SPOUT[1] + foot) / 2, 0.36);
    this.stream.scale.set(1.3 * run, SPOUT[1] - foot, 1.3 * run);
    if (run > 0.05) this.splash(T, bx + SPOUT[0], hy + 0.04, hz + 0.02, run, 0.17);
    this.basin.userData.knob.rotation.y = 2 * ramp(t, rinse - 0.1, rinse + 0.2) - 2 * ramp(t, to - 0.1, to + 0.1);
  },

  actWash(t, T, c) {
    const girl = this.girl;
    const BX = this.middle = 0.02;
    this.basin.visible = true;
    this.basin.position.set(BX, 0, 0.36);
    this.basin.userData.knob.rotation.y = 0;
    // The door stands at the side from the start, plain and shut.
    this.door.visible = true;
    // The plate comes when the voice says "before we eat".
    const served = pop(t, c.eat - 0.05, 0.4);
    this.dinner.visible = served > 0.01;
    this.dinner.scale.setScalar(Math.max(0.01, served));
    const DX = 1.08, INX = 1.2, INZ = -0.9;
    // In at the door, and out of it again.
    const near = ramp(t, c.goes, c.goes + 0.35), through = ramp(t, c.goes + 0.3, c.goes + 0.65);
    const outOf = ramp(t, c.out, c.out + 0.4), back = ramp(t, c.out + 0.35, c.out + 0.85);
    const inside = through * (1 - outOf), beside = near * (1 - back);
    girl.group.position.x = BX + (DX - BX) * beside + (INX - DX) * inside;
    girl.group.position.z = -0.03 - 0.1 * beside + (INZ + 0.13) * inside;
    const going = during(t, c.goes, c.goes + 0.65, 0.12), coming = during(t, c.out, c.out + 0.85, 0.12);
    girl.group.rotation.y = 1.5 * during(t, c.goes, c.goes + 0.45, 0.15) + 2.7 * during(t, c.goes + 0.35, c.goes + 0.75, 0.15) - 0.75 * during(t, c.out + 0.3, c.out + 0.85, 0.15);
    stride(girl, t * 2.6, Math.max(going, coming), 0.4);
    const opened = Math.max(during(t, c.goes + 0.1, c.goes + 0.8, 0.22), during(t, c.out - 0.22, c.out + 0.9, 0.22));
    this.door.userData.leaf.rotation.y = -1.75 * opened;
    this.door.userData.inside.visible = opened > 0.02;
    if (t > c.goes + 0.8 && t < c.out - 0.15) girl.group.visible = false;

    blink(girl, T, 'laugh');
    for (const [from, to] of c.wash) this.lathering(t, T, from, to, BX);

    // Clean open hands, held up to be seen, before she eats.
    for (const [from, to, clean = 1] of c.shows) {
      const k = during(t, from, to, 0.25);
      if (k <= 0) continue;
      this.hands([-0.3, 0.5, 0.26], [0.3, 0.5, 0.26], k, [0.7, -0.7, 0]);
      this.open(0, k, 0, 0.12); this.open(1, k, 0, -0.12);
      this.regard(girl, -0.72, 0.5, 0.5, 0.35 * k, k);
      // Not washed yet (where the voice says "before eating" first): she looks at the food and wonders.
      look(girl, 'open', clean ? 'laugh' : 'oh');
      if (clean) this.sparkle(t, from + 0.15, girl.group.position.x, 0.86, 0.42, 0.42, 0.15);
    }
    // The last thing: she reaches for the plate.
    const takes = ramp(t, c.takes, c.takes + 0.4);
    if (takes > 0) {
      girl.group.position.x += 0.03 * takes;
      this.reach(girl, 0, -0.5, 0.5, 0.2, takes);
      armTo(girl, 1, 0.3, 0.5, 0.26, takes, [0.7, -0.7, 0]);
      this.open(0, takes, 0.5, 0.9); this.open(1, takes, 0, -0.12);
      this.regard(girl, -0.72, 0.5, 0.5, 0.5 * takes, takes);
      look(girl, 'happy', 'laugh');
    }
  },

  actBath(t, T, c) {
    const girl = this.girl;
    girl.group.position.x = this.tub.position.x = this.middle = BATHX;
    const covered = c.towel + 0.35, wrap = covered + 0.35;
    hairdo(girl, WET, 0);
    if (t < covered) {
      wear(girl, 'bath');
      girl.legs.forEach((l) => { l.visible = false; });
      girl.group.position.set(BATHX, -0.12 + 0.012 * Math.sin(T * 2.4), 0.03);
      this.tub.visible = true;
      this.duck.visible = true;
      this.duck.position.set(BATHX - 0.36 + 0.03 * Math.sin(T * 0.9), 0.515 + 0.012 * Math.sin(T * 2.4 + 1), 0.24);
      this.duck.rotation.set(0, 0.35 + 0.2 * Math.sin(T * 0.8), 0.06 * Math.sin(T * 2.1));
      this.cap.visible = true;
      this.cap.scale.setScalar(1 - 0.45 * ramp(t, c.bath + 0.2, c.towel - 0.3));
      this.rise(t, T, BATHX, 0.55, 0.32, 0.5, 0.9, 0.6);
      // A mug of water, up and over her head.
      const pours = ramp(t, c.bath - 0.15, c.bath + 0.2) * (1 - ramp(t, c.towel - 0.35, c.towel - 0.05));
      const lifts = ramp(t, c.bath - 0.75, c.bath - 0.2);
      const hx = mix(0.42, 0.44, lifts), hy = mix(0.36, 0.86, lifts), hz = mix(0.32, 0.12, lifts);
      armTo(girl, 1, hx, hy, hz, 1, [1, -0.3, 0]);
      this.mug.visible = true;
      this.mug.position.set(hx - 0.02, hy + 0.1 * lifts, hz + 0.03);
      this.mug.rotation.z = mix(-0.5, -0.95, lifts) + 1.95 * pours + 0.0;
      if (lifts > 0.5) this.mug.position.y += 0.1 * pours;
      const flow = during(t, c.bath + 0.02, c.towel - 0.3, 0.12);
      if (flow > 0.02) {
        this.pour.visible = true;
        const fy = girl.group.position.y + girl.leg + girl.torso + 0.02 + girl.R * 1.86;
        this.pour.position.set(BATHX + 0.08, fy + 0.03, 0.12);
        this.pour.scale.set(flow, 0.17, flow);
        this.splash(T, BATHX + 0.06, fy, 0.16, flow, 0.36);
      }
      armTo(girl, 0, -0.3 + 0.05 * Math.sin(T * 5), 0.3 + 0.07 * Math.abs(Math.sin(T * 5)), 0.26, 1, [1, -0.3, 0]);
      look(girl, flow > 0.05 || t < 0.2 ? 'happy' : 'open', 'laugh');
      girl.head.rotation.z += 0.06 * Math.sin(T * 3);
    } else {
      wear(girl, 'towel');
      girl.legs.forEach((l) => { l.visible = true; });
      // She rubs her hair dry with the end of the towel over her head.
      const off = ramp(t, c.dry, c.dry + 0.5);
      const rubbing = 1 - off;
      const r = Math.sin(t * 10) * rubbing;
      girl.hood.visible = off < 1;
      girl.hood.rotation.set(-0.7 * off, 0.12 * r, 0.06 * r);
      girl.hood.position.set(0, -0.25 * off, -0.2 * off);
      girl.hood.scale.setScalar(1 - 0.55 * off);
      this.hands([-0.37, 0.86 + 0.06 * r, 0.14], [0.37, 0.86 - 0.06 * r, 0.14], rubbing * ramp(t, wrap - 0.1, wrap + 0.3), [1, -0.45, 0.1]);
      girl.head.rotation.z += 0.07 * r;
      girl.body.rotation.z += 0.03 * Math.sin(t * 5) * rubbing;
      look(girl, off > 0.6 ? 'open' : 'happy', 'laugh');
      if (off > 0) { hairdo(girl, MESS.map((m) => m * (0.4 + 0.6 * pop(t, c.dry + 0.25, 0.4))), 0); this.hands([-0.12, 0.27, 0.27], [0.12, 0.27, 0.27], off); }
    }
    // The big towel comes down in front of her and folds itself round her.
    if (t > c.towel - 0.2 && t < wrap + 0.1) {
      const falls = ramp(t, c.towel - 0.2, covered - 0.05), folds = ramp(t, covered + 0.05, wrap + 0.08);
      this.curtain.visible = true;
      this.curtain.position.set(BATHX, mix(2.35, 1.34, falls) - 0.46 * folds, 0.62 - 0.3 * folds);
      this.curtain.scale.set(1 - 0.72 * folds, mix(1, 0.48, folds), 1);
      const p = this.curtain.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 1) p.setZ(i, 0.028 * Math.sin(p.getX(i) * 9 + t * 5) * (0.3 - p.getY(i)));
      p.needsUpdate = true;
      this.curtain.geometry.computeVertexNormals();
    }
  },

  actComb(t, T, c) {
    const girl = this.girl;
    // Five strokes: two down her left side and one over the top with one hand, two down the other side with the other.
    const LONG = 0.66, starts = [0, 1, 2, 3.5, 4.5].map((n) => c.comb + n * LONG);
    const order = [4, 3, 2, 0, 1];
    const mess = MESS.slice();
    starts.forEach((s, k) => { mess[order[k]] = MESS[order[k]] * (1 - ramp(t, s + 0.12, s + LONG - 0.06)); });
    const tied = c.comb + 5.5 * LONG + 0.05;
    hairdo(girl, mess, pop(t, tied, 0.4));
    const showed = tied + 0.35;
    // Before the word she pats the mess, puzzled and smiling.
    const pats = 1 - ramp(t, c.comb - 0.35, c.comb);
    if (pats > 0) {
      armTo(girl, 0, -0.35, 0.82 + 0.035 * Math.sin(t * 9), 0.12, pats, [1, -0.4, 0]);
      gaze(girl, -0.4, 0.8);
    }
    const combing = during(t, c.comb - 0.35, tied + 0.1, 0.3);
    // The strokes, each an arc from the crown outward. Angles from straight up, to her left (+).
    const paths = [[42, 104], [12, 66], [-22, 34], [-42, -104], [-12, -66]];
    let k = starts.length - 1;
    while (k > 0 && t < starts[k] - (k === 3 ? 0.6 : 0.12)) k -= 1;
    const pull = ramp(t, starts[k], starts[k] + LONG - 0.1);
    let deg = mix(paths[k][0], paths[k][1], pull);
    if (k > 0 && k !== 3) deg = mix(paths[k - 1][1], deg, ramp(t, starts[k] - 0.12, starts[k] + 0.08));
    const side = k < 3 ? 1 : -1;
    const a = (deg * Math.PI) / 180, sy = girl.torso + 0.02 + girl.R * 0.93, r = girl.R * 0.95;
    let x = Math.sin(a) * r, y = sy + Math.cos(a) * r, z = 0.15, turn = -a;
    // Between the third stroke and the fourth the comb goes down to the other hand.
    const down = k === 3 ? 1 - ramp(t, starts[3] - 0.3, starts[3]) : k === 2 ? 0 : 0;
    const after = ramp(t, starts[2] + LONG - 0.05, starts[2] + LONG + 0.14);
    const low = k === 2 ? after : down;
    // On its way it swings out past her cheek, never over her face.
    if (low > 0) { x = mix(x, 0, low) + side * 0.36 * Math.sin(Math.PI * low); y = mix(y, 0.16, low); z = mix(z, 0.34, low); turn = mix(turn, 0, low); }
    this.comb.visible = combing > 0.02;
    this.comb.position.set(x, y, z);
    this.comb.rotation.set(0, side > 0 ? 0 : 0, turn);
    if (side < 0) { this.comb.rotation.y = Math.PI; this.comb.rotation.z = -turn; }
    this.comb.scale.setScalar(Math.max(0.01, combing));
    // The hand holds the end of the handle, which hangs down on her outer side.
    const ax = x + side * Math.cos(turn) * 0.3 + Math.sin(-turn) * 0.11, ay = y + side * Math.sin(turn) * 0.3 + Math.cos(turn) * 0.11;
    if (combing > 0) armTo(girl, side > 0 ? 1 : 0, ax, ay, z, combing, [1, -0.5, -0.1]);
    if (low > 0.4) armTo(girl, side > 0 ? 0 : 1, 0, 0.27, 0.34, (low - 0.4) / 0.6);
    // The mirror, and a neat, smiling face in it.
    const sees = ramp(t, showed - 0.1, showed + 0.4);
    if (sees > 0) {
      const mx = 0.52, my = mix(-0.05, 0.3, sees), mz = 0.26;
      this.mirror.visible = true;
      this.mirror.position.set(mx, my, mz);
      this.mirror.rotation.set(0, -0.12, -0.12);
      this.mirror.scale.setScalar(Math.max(0.01, sees));
      armTo(girl, 1, mx, my + 0.02, mz - 0.02, sees);
      armTo(girl, 0, -0.38, 0.72, 0.16, sees * ramp(t, showed + 0.5, showed + 0.9), [1, -0.5, 0]);
      this.regard(girl, CX + mx, 0.9, 0.7, 0.55 * sees, sees);
      this.sparkle(t, showed + 0.4, CX, 1.12, 0.36, 0.5, 0.16);
    }
    if (sees > 0.5) look(girl, 'open', 'laugh'); else if (pats > 0.5) look(girl, 'open', 'oh'); else blink(girl, T, combing > 0.5 ? 'laugh' : 'smile');
  },

  actFood(t, T, c) {
    const girl = this.girl;
    girl.group.position.x = this.middle = FX;
    hairdo(girl, NEAT, 1);
    this.table.position.x = this.plate.position.x = FX;
    this.table.visible = this.plate.visible = true;
    const y0 = 0.37;
    const eatA = c.veg + 0.9, eatC = eatA + 1.75, thumbs = eatC + 1.75;
    const set = (o, x, at, n) => {
      const hopped = hop(t, at, 0.12, 0.5) + hop(t, at + 0.5, 0.05, 0.3);
      const k = during(t, at - 0.02, at + 0.8, 0.15);
      o.visible = true;
      o.position.set(FX + x, y0 + hopped, 0.44 + 0.02 * n);
      o.scale.setScalar(1.2 + 0.22 * k);
      o.rotation.z = 0.12 * Math.sin(t * 14) * k;
    };
    set(this.apple, -0.36, c.fruit, 0);
    set(this.banana, -0.12, c.fruit + 0.12, 1);
    set(this.carrot, 0.13, c.veg, 0);
    set(this.peas, 0.36, c.veg + 0.12, 1);
    girl.group.position.z = -0.04;
    blink(girl, T, 'laugh');
    this.hands([-0.33, 0.12, 0.26], [0.33, 0.12, 0.26]);
    const looks = during(t, c.fruit - 0.1, eatA, 0.2);
    const [mx, my, mz] = girl.mouth;
    const munch = (from, to) => {
      const on = during(t, from, to, 0.12);
      if (on <= 0) return;
      const chew = 0.5 + 0.5 * Math.sin(t * 15);
      girl.face.puff.forEach((p, i) => { p.visible = true; p.scale.setScalar(Math.max(0.01, on * (0.85 + 0.25 * (i ? chew : 1 - chew)))); });
      look(girl, 'happy', 'smile');
      girl.head.rotation.x += 0.05 * chew * on;
      this.crumbs.userData.all.forEach((s, i) => { const u = clamp01((t - from) / 0.6); const a = rnd(i, 11) * 6.28; put(s, FX + Math.cos(a) * (0.2 + 0.24 * rnd(i, 12)) * u, girl.leg + my - 0.02 + 0.1 * u - 0.3 * u * u + 0.03 * Math.sin(a), mz + 0.14, 0.02 + 0.016 * rnd(i, 13), u >= 1 || u < 0.3 ? 0 : 1); });
    };
    /** Bring a thing to her mouth and bite it at each of `bites`. */
    const eats = (o, i, from, to, bites, lay) => {
      const held = during(t, from, to, 0.35);
      if (held <= 0) return 0;
      let near = 0;
      for (const b of bites) near = Math.max(near, during(t, b - 0.28, b + 0.14, 0.2));
      const s = i ? 1 : -1;
      const hx = mix(s * 0.27, s * (i ? 0.13 : 0.2), near), hy = mix(0.36, my - (i ? 0.09 : 0.25), near), hz = mix(0.34, mz + 0.11, near);
      armTo(girl, i, hx, hy, hz, Math.min(1, held * 1.4), [1, -0.6, 0]);
      const home = [o.position.x, o.position.y, o.position.z];
      lay(o, held, near, FX + hx, girl.leg + hy, hz - 0.04, home);
      if (near > 0.45) look(girl, 'open', 'laugh');
      for (const b of bites) if (t > b + 0.12) munch(b + 0.12, b + 0.68);
      return held;
    };
    const biteA = [eatA + 0.55, eatA + 1.2];
    eats(this.apple, 0, eatA, eatA + 1.95, biteA, (o, held, near, x, y, z, home) => {
      o.position.set(mix(home[0], x + 0.035, held), mix(home[1], y + 0.01, held), mix(home[2], z + 0.06, held));
      o.scale.setScalar(1.2);
      o.rotation.set(0, 0.35 * held * (1 - near), -0.15 * held);
    });
    this.apple.userData.bites.forEach((b, i) => { b.visible = t > biteA[i]; });
    const biteC = [eatC + 0.55, eatC + 1.2];
    eats(this.carrot, 1, eatC, eatC + 1.95, biteC, (o, held, near, x, y, z, home) => {
      o.position.set(mix(home[0], x - 0.12, held), mix(home[1], y + 0.075, held), mix(home[2], z + 0.02, held));
      o.rotation.set(0, 0, -1.15 * held);
    });
    const gone = 0.2 * (ramp(t, biteC[0], biteC[0] + 0.08) + ramp(t, biteC[1], biteC[1] + 0.08));
    this.carrot.scale.y *= 1 - gone;
    if (looks > 0) { this.regard(girl, t < c.veg ? FX - 0.3 : FX + 0.3, 0.55, 0.9, 0.35 * looks, looks); this.hands([-0.3, 0.3, 0.24], [0.3, 0.3, 0.24], looks); }
    // Thumbs up.
    const up = ramp(t, thumbs, thumbs + 0.35);
    if (up > 0) {
      const at = [[-0.3, 0.46, 0.3], [0.3, 0.46, 0.3]];
      this.hands(at[0], at[1], up, [0.8, -0.7, 0]);
      this.thumbs.forEach((m, i) => { m.visible = up > 0.3; m.position.set(at[i][0], mix(0.2, at[i][1], up), at[i][2]); m.scale.setScalar(Math.max(0.01, up)); m.rotation.z = (i ? -1 : 1) * 0.1; });
      look(girl, 'happy', 'laugh');
      girl.group.position.y = 0.04 * Math.abs(Math.sin((t - thumbs) * 6)) * during(t, thumbs, thumbs + 1.3, 0.2);
    }
  },

  actMilk(t, T, c) {
    const girl = this.girl;
    girl.group.position.x = this.middle = FX;
    hairdo(girl, NEAT, 1);
    this.table.position.x = this.plate.position.x = FX;
    this.table.visible = true;
    const to = ramp(t, c.drink - 0.3, c.drink + 0.4), drained = c.drink + 3.0, back = ramp(t, drained, drained + 0.6);
    const up = to * (1 - back);
    const turn = 0.6 * up;
    girl.group.position.z = -0.04;
    girl.group.rotation.y = turn;
    // The glass: from the table to her mouth, tipping more as it empties, and back.
    const level = 1 - ramp(t, c.drink + 0.45, drained - 0.1);
    const tip = up * mix(0.5, 1.25, 1 - level);
    const [mx, my, mz] = girl.mouth;
    const gx0 = 0, gy0 = 0.34 - girl.leg, gz0 = 0.44;
    // The lip of the glass at her mouth; its foot is down and away from there.
    const lx = mx, ly = my - 0.005, lz = mz + 0.015;
    const fx = lx, fy = ly - 0.36 * Math.cos(tip) - 0.1 * Math.sin(tip) * 0.4, fz = lz + 0.36 * Math.sin(tip) + 0.1 * Math.cos(tip);
    const g = this.glass;
    g.visible = true;
    // It stands on the table in the stand's own space, whichever way she is turned.
    V.set(gx0, 0, gz0 + 0.04).applyAxisAngle(UP, -turn);
    g.position.set(mix(V.x, fx, up), mix(gy0, fy, up), mix(V.z, fz, up));
    g.rotation.set(-tip, 0, 0);
    g.scale.setScalar(1.1);
    g.userData.fill(level);
    const hold = Math.max(during(t, c.drink - 0.55, drained + 0.65, 0.3), 0);
    if (hold > 0) {
      const h = 0.17;
      const cx = g.position.x, cy = g.position.y + h * Math.cos(g.rotation.x), cz = g.position.z - h * Math.sin(-g.rotation.x) * 1;
      this.hands([cx - 0.12, cy, cz], [cx + 0.12, cy, cz], hold, [0.9, -0.6, 0]);
    }
    girl.head.rotation.x -= 0.22 * up * (1 - level);
    if (up > 0.85) look(girl, 'happy', 'none'); else blink(girl, T, t > drained ? 'laugh' : 'smile');
    if (t < c.drink) gaze(girl, 0, -0.6);
    this.lip.visible = t > drained - 0.05;
    // A strong arm.
    const strong = ramp(t, drained + 0.75, drained + 1.15);
    if (strong > 0) {
      const beat = 0.5 + 0.5 * Math.sin((t - drained) * 5);
      armTo(girl, 1, 0.47, 0.7 - 0.03 * beat, 0.14, strong, [1, -0.55, 0.15]);
      armTo(girl, 0, -0.2, 0.08, 0.2, strong, [1, 0, -0.2]);
      const m = girl.arms[1].muscle;
      m.visible = strong > 0.5;
      m.position.set(-0.03, -girl.upper * 0.6, 0.02);
      m.scale.setScalar((0.95 + 0.35 * beat) * strong);
      this.regard(girl, FX + 0.5, 0.9, 0.6, 0.3 * strong, 0);
      look(girl, 'happy', 'laugh');
      this.sparkle(t, drained + 1.1, FX + 0.42, 0.98, 0.3, 0.2, 0.15);
    }
  },

  actGreet(t, T, c) {
    const girl = this.girl, { dadi, dada } = this;
    hairdo(girl, NEAT, 1);
    this.middle = 0.5;
    const GX = 0.1, comes = ramp(t, 0, 0.95), walk = during(t, 0, 0.95, 0.15);
    girl.group.position.set(GX, 0, 0.02);
    girl.group.rotation.y = 0.5;
    [[dadi, 0.87, -0.06, -0.42], [dada, 1.42, -0.26, -0.5]].forEach(([who, x, z, turn], i) => {
      rest(who);
      who.group.position.set(x + 0.12 * (1 - comes), 0, mix(-0.68, z, comes));
      who.group.rotation.y = turn * comes;
      breathe(who, T);
      stride(who, comes * 0.7 * (1 + 0.1 * i), walk);
      blink(who, T, 'laugh');
      if (walk < 0.05) armTo(who, 1, 0.07, who.torso * 0.36, who.front + 0.1, ramp(t, 0.9, 1.3));
      this.regard(who, GX, 1.0, 0.2, 0.4 * comes, comes);
    });
    blink(girl, T, 'laugh');
    this.regard(girl, 0.87, 1.2, 0.0, 0.3, 0.9);
    const { greet: G, please: S, thank: K } = c;
    // Namaste, with a bow; they bless her.
    const bow = during(t, G - 0.25, S - 0.3, 0.35);
    if (bow > 0) { this.fold(bow); girl.body.rotation.x += 0.12 * bow; girl.head.rotation.x += 0.16 * bow; if (bow > 0.6) look(girl, 'happy', 'smile'); }
    const bless = during(t, G + 0.35, S - 0.2, 0.35);
    this.reach(dada, 0, 1.05, 1.12, 0.16, bless);
    namaste(dadi, during(t, G - 0.1, S - 0.45, 0.35));

    // "Please": open hands, and the sweet that grandmother holds.
    const gives = K + 0.15, got = K + 0.75, again = K + 1.35;
    const has = ramp(t, S - 0.5, S - 0.1);
    const asks = ramp(t, S - 0.15, S + 0.15);
    if (asks > 0) {
      this.hands([-0.09, 0.3, 0.42], [0.09, 0.3, 0.42], asks);
      if (t < again + 0.2) { this.open(0, asks, 1.15, 0.1); this.open(1, asks, 1.15, -0.1); }
      if (t < got) { look(girl, 'open', 'smile'); girl.head.rotation.z += 0.1 * asks; }
    }
    const from = [0.57, 0.86, 0.26], into = [GX + 0.21, 0.71, 0.4];
    const passes = ramp(t, gives, got);
    const sx = mix(from[0], into[0], passes), sy = mix(from[1], into[1], passes), sz = mix(from[2], into[2], passes);
    if (has > 0) {
      const leaves = 1 - ramp(t, got, got + 0.35);
      this.reach(dadi, 0, sx + 0.04, sy - 0.07, sz - 0.02, has * leaves);
      this.sweet.visible = true;
      this.sweet.position.set(sx, sy, sz);
      this.sweet.scale.setScalar(Math.max(0.01, 1.15 * has));
    }
    // "Thank you": the sweet is hers; hands together again, and a pat on the head.
    const thanks = ramp(t, again, again + 0.4);
    if (thanks > 0) {
      this.fold(thanks, 0.22, 0.34);
      girl.group.updateWorldMatrix(true, true);
      girl.arms[1].hand.getWorldPosition(V);
      this.root.worldToLocal(V);
      this.sweet.position.lerp(V.add(P.set(0.03, 0.215, 0.02)), thanks);
      look(girl, 'happy', 'laugh');
    } else if (t > got) look(girl, 'open', 'laugh');
    const pats = during(t, again + 0.25, 8.6, 0.4);
    if (pats > 0) {
      this.reach(dadi, 0, GX + 0.15, 1.44 + 0.035 * Math.sin(t * 7), 0.2, pats);
      dadi.body.rotation.z += 0.06 * pats;
      look(dadi, 'happy', 'laugh');
    }
    if (t > again) look(dada, 'happy', 'laugh');
  },

  remove() {
    this.words?.forEach((w) => w.els.forEach((el) => el.remove()));
    this.el.object3D.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    this.el.removeObject3D('mesh');
  },
});

const H = Math.PI / 2;
const UP = new THREE.Vector3(0, 1, 0);
/** Her hair, from her right side to her left: just out of bed, wet, a real mess, neat. */
const LOOSE = [0, 0.35, 0.45, 0, 0], WET = [0, 0.3, 0.3, 0.3, 0], MESS = [1, 1, 1, 1, 1], NEAT = [0, 0, 0, 0, 0];
