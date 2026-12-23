/**
 * The two nose marks of Hindi, ं and ँ, as two small friends on a plain page
 * (tools/build/anusvar.js). Nothing else is in the room.
 *
 *   anusvarnatak   one low stand before a pale round of light; the anusvar, a
 *                  little bouncing red ball; the chandrabindu, a little golden
 *                  moon on its back with a dot in it; solid Hindi words; the
 *                  ten things the words name; and a child at the side
 *
 * A word's step has three beats, and they follow the voice:
 *
 *   it is named, and what it means   the word stands there WITHOUT its mark,
 *                                    and its thing comes in and does its act
 *   "see the dot on top"             the mark hops in and settles on the word
 *                                    in its true place: now the word is right
 *   it is said again                 word and thing hop together, and the
 *                                    child says it
 *
 * The words are traced from the browser's own shaping of the whole string, so
 * the mark sits exactly where the font writes it (anusvar-letters.js). The
 * things are anusvar-things.js, the people anusvar-folk.js. Everything moves
 * on the step's own clock (lesson-seconds.js): every headset shows the same
 * moment and Pause holds it. `plan` (JSON) says the words, and the second each
 * beat is spoken in each language.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { place } from './terrain.js';
import { loadHindi, traceWord, solidOf } from './anusvar-letters.js';
import { THINGS, solid, ball, smiley, glow } from './anusvar-things.js';
import { person, rest, breathe, look, blink, gaze, armTo, wave, clap, GIRL } from './anusvar-folk.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.3) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** One hump: 0 at `at`, 1 half-way, 0 again `long` seconds later. */
const hump = (t, at, long) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
/** 0, a little over 1, then 1. */
const pop = (t, at, long = 0.4) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.18 * Math.sin(Math.PI * u)); };
const lerp = (a, b, k) => a + (b - a) * k;

/* The flat teacher view: 1280 x 720, focal length 437 px, the eye at 1.25 m. */
const FOCAL = 437, EYE = 1.25, FAR = 2.3;
const spot = (px, py, far = FAR) => ({ x: ((px - 640) / FOCAL) * far, y: EYE - ((py - 360) / FOCAL) * far, z: -far });
const metres = (px, far = FAR) => (px / FOCAL) * far;

/** Where the things on the stand have their feet, in pixels down the picture. */
const FLOOR = 535;
const RED = '#ee2b2f', GOLD = '#f79a00', DEEP = '#263a78', SIDE = '#16234f';
const PAGES = ['#d3efe2', '#d2dcfb'], ROUNDS = ['#effaf4', '#edf1ff'];

/** The child at the side, and large in the two steps about the nose. */
const KID = { px: 192, tall: 250 }, KID_BIG = { px: 418, tall: 372 };
/** A word: its middle, the line it stands on, the size of its type and the most it may be wide. */
const WORD = { px: 492, py: 420, em: 212, most: 366 };
/** Its thing: the middle and the height. */
const THING = { px: 838, along: { पतंग: 866, बाँसुरी: 860 }, foot: { बंदर: 506, ऊँट: 518, माँ: 510, साँप: 516, पंखा: 518 }, tall: { शंख: 350, बाँसुरी: 330, माँ: 372, अंगूर: 340, पतंग: 372 }, usual: 340 };
/** One letter alone, for the steps that show the mark for the first time. */
const LETTER = { px: 792, py: 492, em: 330 };

/** The language the class is hearing: the folder of the clip that plays, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

const mesh = (geometry, material, cast = true) => { const m = new THREE.Mesh(geometry, material); m.userData.castShadow = cast; m.userData.receiveShadow = false; return m; };
const V = new THREE.Vector3(), N = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

AFRAME.registerComponent('anusvarnatak', {
  schema: { plan: { type: 'string', default: '{}' } },

  init() {
    this.plan = JSON.parse(this.data.plan || '{}');
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    // The page, all round, and the pale round of light on it.
    const flat = (color, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color, side, fog: false, toneMapped: false, depthWrite: false });
    this.page = mesh(new THREE.SphereGeometry(40, 32, 20), flat(PAGES[0], THREE.BackSide), false);
    this.page.renderOrder = -9; this.page.frustumCulled = false;
    this.round = mesh(new THREE.CircleGeometry(1, 72), flat(ROUNDS[0]), false);
    this.round.renderOrder = -8;
    const c = spot(600, 352, 4.4);
    this.round.position.set(c.x, c.y, c.z); this.round.scale.setScalar(metres(322, 4.4));
    root.add(this.page, this.round);
    this.pages = PAGES.map((p) => new THREE.Color(p)); this.rounds = ROUNDS.map((p) => new THREE.Color(p));

    // One low, long stand.
    const s = spot(590, FLOOR);
    const stand = solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 72), matrix: place(0, -0.025, 0), color: '#ffe9c4' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, 0.5, 72, 1, true), matrix: place(0, -0.3, 0), color: '#f2b98a', shade: [0.85, 1.02] },
    ], undefined, false);
    stand.userData.receiveShadow = true;
    stand.scale.set(metres(478), 1, 0.52);
    stand.position.set(s.x, s.y, s.z + 0.02);
    root.add(stand);

    // The child, with a finger to point with and a nose that can glow.
    const girl = this.girl = person(GIRL);
    root.add(girl.group);
    this.finger = mesh(new THREE.CapsuleGeometry(0.017, 0.062, 4, 10), new THREE.MeshStandardMaterial({ color: GIRL.skin, roughness: 0.9 }));
    girl.body.add(this.finger);
    this.nose = mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshStandardMaterial({ color: '#e59a72', roughness: 0.7, emissive: '#ff8a3c', emissiveIntensity: 0 }), false);
    this.nose.position.set(0, -girl.R * 0.19, girl.R * 0.95);
    this.noseGlow = glow('#ffcf4a', 7); this.noseGlow.position.set(0, -girl.R * 0.19, girl.R * 1.12);
    girl.skull.add(this.nose, this.noseGlow);

    this.ready = false;
    loadHindi().then(() => { this.make(); this.ready = true; }).catch((e) => console.warn('[anusvarnatak]', e));
  },

  /** The words, the marks and the things: they wait for the letters. */
  make() {
    const face = new THREE.MeshStandardMaterial({ color: DEEP, roughness: 0.55 }), side = new THREE.MeshStandardMaterial({ color: SIDE, roughness: 0.7 });
    const red = new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: RED, emissiveIntensity: 0.16 });
    const gold = new THREE.MeshPhysicalMaterial({ color: GOLD, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: GOLD, emissiveIntensity: 0.22 });
    const goldSide = new THREE.MeshStandardMaterial({ color: '#c96f00', roughness: 0.6 });

    /** A mark as a little friend. Its sizes are the font's own, in em, and its middle is (0, 0). */
    let cradle = null;
    const friend = (m) => {
      const g = new THREE.Group(), body = new THREE.Group(), dot = new THREE.Group();
      const halo = glow(m.moon ? '#ffe680' : '#ffe07a', 2); halo.position.z = -0.07;
      const b = mesh(new THREE.SphereGeometry(m.dot.r, 26, 18), m.moon ? gold : red);
      dot.position.set(m.dot.x, m.dot.y, 0); dot.add(b);
      if (m.moon) {
        cradle ??= solidOf([m.moon], 0.09, false).translate(-m.x, -m.y, 0.045);
        const f = smiley(0.078, { wide: 0.46, up: 0, z: 0.05, smile: 0.27, cheeks: null });
        f.position.y = m.low + 0.056;
        body.add(mesh(cradle, [gold, goldSide]), f);
        g.userData.face = f;
      } else {
        const f = smiley(m.dot.r, { wide: 0.36, up: 0.16, z: m.dot.r * 0.93, smile: 0.32, cheeks: null });
        dot.add(f); g.userData.face = f;
      }
      body.add(dot); g.add(halo, body);
      g.userData.body = body; g.userData.dot = dot; g.userData.halo = halo; g.userData.at = m; g.visible = false;
      this.root.add(g);
      return g;
    };

    this.words = {};
    for (const text of this.plan.words) {
      const w = traceWord(text, { whole: this.plan.names.includes(text) });
      const group = new THREE.Group();
      group.add(mesh(solidOf(w.base, 0.075), [face, side]));
      group.visible = false; this.root.add(group);
      if (w.mark?.moon) w.mark.low = Math.min(...w.mark.moon.userData.p.map((q) => q[1])) - w.mark.y;
      this.words[text] = { group, wide: w.wide, at: w.mark, mark: w.mark ? friend(w.mark) : null };
    }
    this.dot = friend(this.words['अं'].at); this.moon = friend(this.words['अँ'].at);
    this.second = new THREE.Group(); this.second.add(this.words['अं'].group.children[0].clone()); this.second.visible = false; this.root.add(this.second);

    this.things = {};
    for (const [text, build] of Object.entries(THINGS)) { const th = build(); th.group.visible = false; this.root.add(th.group); this.things[text] = th; }

    // Step 14: three little shelves under each mark, for the things; the words hang free beside them, so nothing cuts a mark.
    this.boards = [452, 812].map((px) => {
      const g = new THREE.Group(), p = spot(px + 100, 0);
      const parts = [0, 1, 2].map((i) => ({ geometry: new THREE.BoxGeometry(metres(112), 0.035, 0.2), matrix: place(p.x, spot(0, SHELF[i] + 4).y - 0.017, p.z - 0.02), color: '#ffffff', shade: [0.9, 1.02] }));
      g.add(solid(parts)); g.visible = false; this.root.add(g); return g;
    });
  },

  /* -------------------------------------------------- putting things down -- */

  /** Stand the word at a place: its middle, the line it stands on and the size of its type, all in pixels. */
  word(text, px, py, em, k = 1, group = this.words[text].group) {
    if (k < 0.01) return;
    const p = spot(px, py);
    group.visible = true; group.position.set(p.x, p.y, p.z); group.scale.setScalar(metres(em) * k); group.rotation.set(0, 0, 0);
  },

  /** Put a mark's middle at a place. `size` is the size of type it is as large as; `squash` flattens it a little. */
  mark(g, px, py, size, { near = 0, roll = 0, squash = 0, light = 0, T = 0, glad = false } = {}) {
    if (size < 1) return;
    const far = FAR - near, p = spot(px, py, far), s = metres(size, far), u = g.userData;
    g.visible = true; g.position.set(p.x, p.y, p.z); g.scale.setScalar(s);
    u.body.rotation.z = roll; u.body.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
    u.dot.visible = true; u.dot.position.set(u.at.dot.x, u.at.dot.y, 0);
    // A ball's face looks at the child wherever the ball is.
    if (!u.at.moon) u.dot.rotation.set(Math.atan2(p.y - EYE, far), -Math.atan2(p.x, far), 0);
    u.halo.material.opacity = 0.95 * light; u.halo.scale.setScalar((u.at.moon ? 0.62 : 0.42) * (0.8 + 0.25 * light));
    u.face.userData.wink(T + (u.at.moon ? 1.1 : 0)); if (glad) u.face.userData.laugh(true);
  },

  /** Where a word's mark is written, in pixels. */
  seat(text, px, py, em) { const a = this.words[text].at; return [px + a.x * em, py - a.y * em]; },

  /** Put a thing with its foot at a place, `tall` pixels high. */
  thing(text, px, foot, tall, a, T, k = 1) {
    if (k < 0.01) return;
    const g = this.things[text].group, p = spot(px, foot);
    g.visible = true; g.position.set(p.x, p.y, p.z); g.scale.setScalar(metres(tall) * k);
    // Turned a little to the child, who looks at it from the middle.
    g.rotation.y = -Math.atan2(p.x, FAR) * 0.6;
    this.things[text].act(a, T);
  },

  /** The child at the side, at rest; `big` is 0 at the side, 1 large. */
  kid(T, big = 0, jump = 0) {
    const g = this.girl, tall = lerp(KID.tall, KID_BIG.tall, big), p = spot(lerp(KID.px, KID_BIG.px, big), FLOOR - 4 - jump);
    rest(g); breathe(g, T);
    g.group.position.set(p.x, p.y, p.z); g.group.scale.setScalar(metres(tall) / g.tall);
    g.group.rotation.y = -Math.atan2(p.x, FAR) * 0.85 + 0.1;
  },

  /** She points up to the word with the hand nearer to it. */
  point(k) { armTo(this.girl, 1, 0.27, this.girl.torso * 1.12, 0.2, k); this.girl.head.rotation.x -= 0.1 * k; gaze(this.girl, 0.9 * k, 0.5 * k); },

  /** Hurray: the hand away from the word goes high, the other makes a fist at her chest. */
  cheer(t, k) {
    if (k < 0.01) return;
    const g = this.girl, w = g.wide;
    armTo(g, 0, -(w * 1.3 + 0.13 * k + 0.02 * Math.sin(t * 9)), lerp(-0.02, g.torso + 0.2, k), 0.12);
    armTo(g, 1, w * 1.1, lerp(-0.02, g.torso * 0.72, k), 0.2);
  },

  /** One finger on the tip of her nose; the nose glows by `hum`, 0 to 1. */
  touch(k, hum) {
    const g = this.girl;
    if (k > 0) {
      g.head.rotation.set(0, 0, 0); g.body.rotation.z = 0;
      N.set(0, g.torso + 0.02 + g.R * 0.93 - g.R * 0.19, g.R * 1.0);
      const hx = 0.085, hy = N.y - 0.072, hz = N.z + 0.075;
      armTo(g, 1, hx, hy, hz, k);
      if (k > 0.85) {
        V.set(hx - 0.004, hy + 0.012, hz); const d = N.clone().sub(V);
        this.finger.visible = true;
        this.finger.position.copy(V).addScaledVector(d, 0.62); this.finger.quaternion.setFromUnitVectors(UP, d.normalize());
      }
    }
    this.nose.material.emissiveIntensity = 0.9 * hum; this.nose.scale.setScalar(1 + 0.22 * hum);
    this.noseGlow.material.opacity = 0.9 * hum; this.noseGlow.scale.setScalar(0.12 + 0.16 * hum);
  },

  tick() {
    if (!this.root) return;
    this.page.visible = this.round.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    if (!this.ready || !showing(this.el)) return;
    const step = stepNumber(), t = stepSeconds(), T = lessonSeconds();
    const one = this.plan.steps[Math.min(step, this.plan.steps.length) - 1];
    const at = one.at[spoken()] ?? one.at.en;

    const second = step < 8 ? 0 : step === 8 ? ramp(t, 0, 0.8) : 1;
    this.page.material.color.copy(this.pages[0]).lerp(this.pages[1], second);
    this.round.material.color.copy(this.rounds[0]).lerp(this.rounds[1], second);

    for (const w of Object.values(this.words)) { w.group.visible = false; if (w.mark) w.mark.visible = false; }
    for (const th of Object.values(this.things)) th.group.visible = false;
    for (const x of [this.dot, this.moon, this.second, this.finger, ...this.boards]) x.visible = false;
    this.nose.material.emissiveIntensity = 0; this.nose.scale.setScalar(1); this.noseGlow.material.opacity = 0;

    if (step === 1) this.hello(t, T, at, one.long);
    else if (step === 2) this.meetDot(t, T, at, one.long);
    else if (step === 8) this.meetMoon(t, T, at, one.long);
    else if (step === 14) this.shelves(t, T, at, one.long);
    else if (step === 15) this.bye(t, T, at, one.long);
    else this.spell(one.word, t, T, at, one.long);
  },

  /* ------------------------------------------------------------ the steps -- */

  /** Hello: she waves; the two marks pop up on the stand; each jumps up over its own name as it is said. */
  hello(t, T, [dot, moon], long) {
    this.kid(T);
    const up = during(t, 0.2, dot - 0.1, 0.3), glad = hump(t, moon + 0.9, 0.6);
    wave(this.girl, 0, t, up);
    this.point(during(t, dot, long - 1.2, 0.35));
    if (up > 0.4 || glad > 0.1) look(this.girl, 'open', 'laugh'); else blink(this.girl, T);

    const X = [470, 806], EM = 104, LINE = 474, two = Math.max(1.2, dot - 1.7);
    const again = (from) => (t > from && t < long - 1.2 ? hump((t - from) % 2.6, 0, 0.6) : 0);
    // "Two marks": both pop up small on the stand and hop. Each jumps up over its name when it is named.
    const waiting = (i) => 26 * hump(t, two + 0.35 + 0.2 * i, 0.4) + 14 * hump(t, two + 0.85 + 0.2 * i, 0.3);
    {
      const u = clamp01((t - dot + 0.3) / 0.6), land = dot + 0.3;
      const flat = 0.2 * hump(t, land - 0.03, 0.16) + 0.12 * hump(t, land + 0.4, 0.14);
      const y = lerp(FLOOR - 32 - waiting(0), 290, smooth(u)) - 70 * Math.sin(Math.PI * u) - 40 * hump(t, land + 0.05, 0.38) - 20 * hump(t, land + 0.45, 0.28) - 30 * again(moon + 1.6);
      this.mark(this.dot, X[0], y, lerp(400, 780, smooth(u)) * pop(t, two, 0.35), { squash: flat, T, light: 0.6 * during(t, land, long + 9) });
      this.word('अनुस्वार', X[0], LINE, EM, pop(t, dot + 0.1, 0.4));
    }
    {
      const u = ramp(t, moon - 0.35, moon + 0.55), m = 1 - u;
      this.mark(this.moon, X[1] + 40 * Math.sin(u * Math.PI * 2) * m, lerp(FLOOR - 34 - waiting(1), 288, u) - 60 * Math.sin(Math.PI * u) - 26 * again(moon + 2.6), lerp(250, 520, u) * pop(t, two + 0.15, 0.35), { roll: 0.3 * Math.sin(u * 6) * m + 0.05 * Math.sin(T * 1.8), T, light: 0.6 * during(t, moon + 0.5, long + 9) });
      this.word('चंद्रबिंदु', X[1], LINE, EM, pop(t, moon + 0.1, 0.4));
    }
  },

  /** "Through the nose": she touches her nose and hums, and nose and mark glow together. Returns the glow. */
  hum(t, nose, long) {
    const k = during(t, nose - 0.35, long - 1.1, 0.35);
    const beat = t > nose && t < long - 1.5 ? 0.35 + 0.65 * (0.5 - 0.5 * Math.cos((t - nose) * 4.2)) : 0;
    this.touch(k, beat * during(t, nose, long - 1.4, 0.2));
    if (k > 0.5) look(this.girl, 'happy', 'smile');
    return beat * during(t, nose, long - 1.4, 0.2);
  },

  /** अं: the letter stands alone; the dot bounces in, hops once on the stand, and jumps up onto it. */
  meetDot(t, T, [name, dot, top, nose], long) {
    this.kid(T, ramp(t, 0, 0.7));
    const { px, py, em } = LETTER, [sx, sy] = this.seat('अं', px, py, em);
    this.word('अं', px, py, em, pop(t, 0.12));
    const low = FLOOR - 32, near = [px + 170, low];
    this.point(during(t, name, nose - 0.4, 0.3)); blink(this.girl, T, t > dot && t < top + 0.8 ? 'laugh' : 'smile');
    const hum = this.hum(t, nose, long);
    const land = top + 0.55;
    let x, y, size, squash = 0, roll = 0;
    if (t < top) {
      // In from the right in two low bounces; a hop on the spot when it is called a dot.
      const u = clamp01((t - name + 0.3) / 0.8);
      x = lerp(px + 330, near[0], u); y = near[1] - 80 * Math.abs(Math.sin(u * Math.PI * 2)) - 105 * hump(t, dot, 0.55);
      size = 560 * pop(t, name - 0.3, 0.25); roll = -6.28 * (1 - u); y += 0;
      squash = 0.22 * hump(t, dot + 0.5, 0.2) + 0.18 * hump(t, name + 0.45, 0.2);
    } else {
      const u = clamp01((t - top) / 0.55);
      x = lerp(near[0], sx, smooth(u)); y = lerp(near[1], sy, u) - 130 * Math.sin(Math.PI * u) * (1 - 0.3 * u);
      size = lerp(560, em, smooth(u));
      squash = 0.25 * hump(t, land, 0.18);
      y -= 16 * hump(t, land + 0.15, 0.3) + 9 * hump(t, land + 0.45, 0.25);
    }
    if (t > name - 0.3) this.mark(this.dot, x, y, size * (1 + 0.16 * hum), { near: 0.2 * (1 - ramp(t, land - 0.15, land)), roll, squash, T, light: Math.max(during(t, land, nose + 0.2, 0.25), hum), glad: hum > 0 });
  },

  /** अँ: the moon floats down like a cradle onto the letter, and the dot drops into it. */
  meetMoon(t, T, [name, moon, dot, nose], long) {
    this.kid(T, ramp(t, 0, 0.7));
    const { px, py, em } = LETTER, [sx, sy] = this.seat('अँ', px, py, em);
    this.word('अँ', px, py, em, pop(t, 0.3));
    this.point(during(t, name, nose - 0.4, 0.3)); blink(this.girl, T, t > moon && t < dot + 0.9 ? 'laugh' : 'smile');
    const hum = this.hum(t, nose, long);
    const u = ramp(t, moon - 0.1, moon + 0.75), wait = 1 - u, land = dot + 0.4;
    const x = lerp(px + 205, sx, u) + 26 * Math.sin(u * Math.PI * 2) * wait, y = lerp(300, sy, u) - 60 * Math.sin(Math.PI * u) + 7 * Math.sin(T * 2.2) * wait;
    const size = lerp(430, em, u) * pop(t, name - 0.35, 0.4);
    if (t < name - 0.35) return;
    const rock = 0.16 * Math.sin((t - land) * 9) * Math.exp(-(t - land) * 2.6) * (t > land ? 1 : 0);
    this.mark(this.moon, x, y - 8 * hump(t, land + 0.35, 0.3), size * (1 + 0.12 * hum), { roll: 0.2 * Math.sin(T * 2) * wait + rock, T, light: Math.max(during(t, land, nose + 0.2, 0.25), hum), glad: hum > 0 });
    // Its dot comes after it, from above.
    const d = this.moon.userData.dot, f = clamp01((t - dot + 0.05) / 0.45);
    d.visible = t > dot - 0.05;
    d.position.y += (metres(150) / metres(em)) * (1 - f * f) + 0.05 * hump(t, land, 0.28);
  },

  /** One word: named without its mark; the mark hops on; said again. */
  spell(text, t, T, [mean, see, land, last], long) {
    const w = this.words[text], em = Math.min(WORD.em, WORD.most / w.wide), isMoon = Boolean(w.at.moon);
    const again = Math.min(last + 2.1, long - 1.7);
    const hop = hump(t, last - 0.04, 0.5) + hump(t, again, 0.5);
    this.kid(T, 0, 26 * hop);
    this.point(during(t, see - 0.1, last - 0.15, 0.3));
    this.cheer(t, during(t, last - 0.1, last + 1.3, 0.25) + during(t, again - 0.1, again + 0.8, 0.25));
    // She says the word when the voice does, at the start and at the end.
    if (during(t, last - 0.05, last + 0.65, 0.05) > 0.5 || during(t, again, again + 0.55, 0.05) > 0.5 || during(t, 0.4, 0.85, 0.05) > 0.5) look(this.girl, t > last - 0.1 ? 'happy' : 'open', 'laugh');
    else blink(this.girl, T);

    const lift = 30 * hop, py = WORD.py;
    this.word(text, WORD.px, py - lift, em * (1 + 0.04 * hop), pop(t, 0.1));
    this.thing(text, THING.along[text] ?? THING.px, (THING.foot[text] ?? FLOOR) - lift * 1.1, THING.tall[text] ?? THING.usual, t - mean + 0.15, T, pop(t, mean - 0.2, 0.5));

    const [sx, sy] = this.seat(text, WORD.px, py - lift, em * (1 + 0.04 * hop));
    const from = see - 0.2;
    if (t < from) return;
    let x, y, size, roll = 0, squash = 0;
    const near = 0.22 * (1 - ramp(t, land - 0.16, land));
    if (isMoon) {
      // The moon floats down from above, rocking like a cradle.
      const u = smooth((t - from) / (land - from));
      x = sx + lerp(-120, 0, u) + 40 * Math.sin(u * Math.PI * 2) * (1 - u); y = lerp(150, sy, u) - 25 * Math.sin(Math.PI * u); size = lerp(em * 1.9, em, u); roll = 0.35 * Math.sin(u * 7) * (1 - u);
    } else {
      // The dot hops along the stand and jumps up.
      const mid = from + (land - from) * 0.42, low = FLOOR - 26, x1 = Math.min(sx - 30, 440);
      if (t < mid) { const u = (t - from) / (mid - from); x = lerp(310, x1, u); y = low - 60 * Math.sin(Math.PI * u); size = em * 2.1; squash = 0.2 * hump(t, mid - 0.06, 0.12); } else {
        const u = clamp01((t - mid) / (land - mid));
        x = lerp(x1, sx, smooth(u)); y = lerp(low, sy, u) - 95 * Math.sin(Math.PI * u) * (1 - 0.35 * u); size = lerp(em * 2.1, em, smooth(u));
      }
    }
    // Two bounces on the spot, and it glows.
    y -= 17 * hump(t, land + 0.08, 0.32) + 10 * hump(t, land + 0.42, 0.26);
    squash += 0.22 * hump(t, land - 0.02, 0.14);
    const light = during(t, land, last - 0.05, 0.2) + 0.9 * during(t, last, long + 9, 0.3) * (0.6 + 0.4 * hop);
    this.mark(w.mark, x, y, size * pop(t, from, 0.18), { near, roll, squash, T, light: Math.min(1, light), glad: hop > 0.05 });
  },

  /** All together: three words under each mark; each lights and hops with its thing as it is named. */
  shelves(t, T, at, long) {
    const [dots, a, b, c, moons, d, e, f] = at, X = [452, 812];
    this.kid(T);
    this.point(during(t, dots, long - 1.2, 0.3));
    const said = [a, b, c, d, e, f];
    if (said.some((s) => t > s && t < s + 0.4)) look(this.girl, 'open', 'laugh'); else blink(this.girl, T);
    this.plan.shelf.forEach((text, i) => {
      const side = i < 3 ? 0 : 1, foot = SHELF[i % 3], since = said[i], k = pop(t, (side ? moons - 0.1 : 0.1) + 0.1 * (i % 3), 0.35);
      const hop = hump(t, since - 0.04, 0.5), on = during(t, since - 0.05, since + 0.75, 0.15), em = 84 * (1 + 0.1 * on), w = this.words[text], px = X[side] - 48, py = foot - 25 - 8 * hop;
      this.boards[side].visible = side === 0 || t > moons - 0.15;
      this.word(text, px, py, em, k);
      const [sx, sy] = this.seat(text, px, py, em);
      this.mark(w.mark, sx, sy, em * k, { T: T + i, light: on });
      this.thing(text, X[side] + 100, foot, 82 * (1 + 0.12 * on), t > since - 0.1 ? t - since + 2 : 2, T, k);
      this.things[text].group.position.y += metres(12 * hop);
    });
    const beat = (from) => 18 * hump(t, from, 0.5);
    this.mark(this.dot, X[0], 166 - beat(dots) - beat(dots + 0.6), 400 * pop(t, 0.1), { T, light: during(t, dots, moons - 0.3, 0.3) });
    if (t > moons - 0.3) this.mark(this.moon, X[1], 166 - beat(moons) - beat(moons + 0.6), 230 * pop(t, moons - 0.25), { T, light: during(t, moons, long + 9, 0.3), roll: 0.08 * Math.sin(T * 2) });
  },

  /** Well done: she claps; the dot jumps onto one letter, the moon onto the other, and they hop side by side. */
  bye(t, T, [dot, moon], long) {
    const joy = during(t, moon + 1, long - 1.1, 0.2), hop = (at) => joy * Math.max(0, Math.sin((t - moon - 1) * 6.2 - at));
    this.kid(T, 0, 14 * joy * Math.abs(Math.sin((t - moon - 1) * 3.1)));
    clap(this.girl, t, during(t, 0.2, long + 9, 0.3));
    if ((t > 0.3 && t < 1.5) || t > moon + 0.6) look(this.girl, 'happy', 'laugh'); else blink(this.girl, T);
    const EM = 236, LINE = 470, X = [478, 812];
    this.word('अं', X[0], LINE - 10 * hop(0), EM, pop(t, 0.1));
    this.word('अँ', X[1], LINE - 10 * hop(0.5), EM, pop(t, 0.25));
    [[this.dot, 'अं', dot, 0], [this.moon, 'अँ', moon, 1]].forEach(([g, text, when, i]) => {
      const [sx, sy] = this.seat(text, X[i], LINE, EM), u = clamp01((t - when + 0.1) / 0.6), low = FLOOR - (i ? 40 : 30), sit = when + 0.5;
      // Until it is named it waits on the stand beside its letter, breathing.
      const wait = X[i] + 146;
      const x = lerp(wait, sx, smooth(u)), y = lerp(low - 8 * Math.abs(Math.sin(T * 3 + i)), sy, u) - 120 * Math.sin(Math.PI * u) - 14 * hump(t, sit + 0.1, 0.3) - 34 * hop(i * 0.5);
      this.mark(g, x, y, lerp(i ? 260 : 420, EM, smooth(u)) * (1 + 0.3 * ramp(t, sit + 0.2, sit + 0.6) * joy) * pop(t, 0.3 + 0.12 * i), { T, light: during(t, sit, long + 9, 0.3), squash: 0.2 * hump(t, sit, 0.16), glad: joy > 0.3 });
    });
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.root?.traverse((o) => { o.geometry?.dispose?.(); });
    this.root = null;
  },
});

/** The tops of the three little shelves of step 14, in pixels. */
const SHELF = [312, 420, 528];
