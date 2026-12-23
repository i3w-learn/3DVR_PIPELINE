/**
 * The poem "तितली रानी" as a little play on one low stand close to the
 * child (tools/build/kavitatitli.js). Nothing else is in the world.
 *
 *   titlinatak   the stand, a pale round of light behind it, three flowers
 *                with faces, the child, the Butterfly Queen, her three small
 *                friends, and the line of the poem written over them
 *
 * Each line of the poem is an act, told by the builder WHEN its words are
 * said in each language (`times`), so the same act is played the first time
 * and again, shorter, when the whole poem is said together:
 *
 *   titli    she flutters in and her crown twinkles; she curtsies in the air and the child bows back
 *   sayani   she flies a neat loop, lands on the child's finger and nods wisely
 *   pankh    she comes close and opens her wings; their colours light one after another
 *   pyare    the flowers turn to her and sway, the child claps, hearts rise
 *   phool    she lands on flower after flower, and each gives a hop
 *   ras      she uncurls her tongue into the cup of nectar and sips, and smacks her lips
 *
 * and round them: `hello` (the child waves, she peeps out from behind a
 * flower), `ready` and `cheer` (before and after the whole poem) and `bye`
 * (she flies round and round the child, her friends join in, she sits on the
 * child's nose, they dance, and they all flutter away).
 *
 * Places are in metres in the room, from the child's feet: the entity
 * stands at the origin. Everything moves on the step's own clock
 * (lesson-seconds.js), so every headset shows the same moment and Pause
 * holds it. The figures are in titli-cast.js.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { flatMaterial, mergeParts, place } from './terrain.js';
import { FEET, LIPS, armTo, blink, butterfly, child, clap, faceTo, flower, fold, gaze, look, reachFor, rest, shineWings, wave } from './titli-cast.js';

const TAU = Math.PI * 2;
const clamp = (k, a, b) => (k < a ? a : k > b ? b : k);
const clamp01 = (k) => clamp(k, 0, 1);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it, eased over `soft` seconds at each end. */
const during = (t, from, to, soft = 0.3) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));
/** Up and down again, once, between two moments. */
const bell = (t, from, to) => (t <= from || t >= to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)));

/** The language the class is hearing: from the clip the narrator plays, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; return o; };

/* ------------------------------------------------- where everything is -- */

/** The top of the stand. */
const H = 0.42;
const STAND = { z: -2.3, wide: 1.72, deep: 0.62 };
const KID = { x: -1.08, z: -2.2 };
/** Where the child comes to for the dance at the end. */
const KID_IN = -0.86;
const FLOWERS = [
  { x: -0.14, z: -2.3, r: 0.255, stem: 0.33, petal: '#f2407c', inner: '#ff8ab2', petals: 8, seed: 1 },
  { x: 0.5, z: -2.32, r: 0.32, stem: 0.4, petal: '#ff9a0a', inner: '#ffc928', disc: '#ffe9ad', petals: 10, seed: 2 },
  { x: 1.15, z: -2.3, r: 0.255, stem: 0.33, petal: '#5a62e6', inner: '#8f9bff', petals: 8, seed: 3 },
];
/**
 * The queen's places: x, y, z of her middle, `s` how tall she is, `f` how
 * much she flutters, `g` how much she slowly opens and shuts her wings when
 * she sits, `b` how far her wings are folded back all the time.
 */
const spot = (x, y, z, s, f = 1, g = 0, b = 0.06) => ({ x, y, z, s, f, g, b });
const HOME = spot(0.5, 1.61, -2.15, 1.12);
const HIDDEN = spot(0.5, -0.2, -3.05, 0.9, 0, 0, 0.5);
const PEEP = spot(0.5, 1.12, -3.0, 1.12, 0, 1, 0.12);
const BIG = spot(0.36, 1.31, -1.72, 1.34, 0, 0, 0);
/** Sitting on a flower: her feet on its top petals. */
const ON = FLOWERS.map((f) => { const s = 1.05; return spot(f.x, H + f.stem + f.r * 0.86 - FEET * s, f.z - 0.05, s, 0, 0.8, 0.12); });
const TEXT = { x: 0, y: 2.84, z: -2.9 };

/* ---------------------------------------------------------- small things -- */

function paint(draw, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
/** A golden four-pointed twinkle with a white middle: it shows on a pale page. */
const twinklePicture = () => paint((ctx, n) => {
  const star = (out, inn, fill) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU - Math.PI / 2, r = i % 2 ? inn : out; ctx[i ? 'lineTo' : 'moveTo'](n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  ctx.lineJoin = 'round';
  star(62, 15, '#ffb300'); star(42, 10, '#fff3b8');
});
const heartPicture = () => paint((ctx) => {
  ctx.fillStyle = '#ff4f7f';
  ctx.beginPath(); ctx.moveTo(64, 116);
  ctx.bezierCurveTo(-18, 62, 18, 2, 64, 38); ctx.bezierCurveTo(110, 2, 146, 62, 64, 116); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(38, 42, 9, 14, 0.6, 0, TAU); ctx.fill();
});
function pool(count, map) {
  return Array.from({ length: count }, () => { const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); s.visible = false; s.renderOrder = 5; return s; });
}

let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('TitliHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch(() => {}));

/**
 * One whole line of the poem, standing up and facing the child. The key word
 * (between stars) is in its own colour. The browser's own shaper sets the
 * Hindi, so every vowel sign sits where it should. `tall` is the height of a
 * letter's body in metres.
 */
function writing(text, key, tall) {
  const SIZE = 150, PAD = 46;
  const bits = text.split('*').map((part, i) => [part, i % 2 ? key : '#3d2a63']).filter(([part]) => part);
  const canvas = document.createElement('canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d'), font = `${SIZE}px "TitliHindi", sans-serif`;
    ctx.font = font;
    const widths = bits.map(([part]) => ctx.measureText(part).width);
    canvas.width = Math.ceil(widths.reduce((a, b) => a + b, 0) + PAD * 2);
    canvas.height = Math.ceil(SIZE * 2);
    ctx.font = font; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const base = SIZE * 1.32;
    const each = (go) => { let x = PAD; bits.forEach(([part, color], i) => { go(part, color, x); x += widths[i]; }); };
    each((part, color, x) => { ctx.lineWidth = SIZE * 0.2; ctx.strokeStyle = '#ffffff'; ctx.strokeText(part, x, base); });
    each((part, color, x) => { ctx.lineWidth = SIZE * 0.028; ctx.strokeStyle = color; ctx.strokeText(part, x, base); ctx.fillStyle = color; ctx.fillText(part, x, base); });
    texture.needsUpdate = true;
    const metre = tall / (SIZE * 0.62);
    mesh.userData.size = [canvas.width * metre, canvas.height * metre];
  });
  return mesh;
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);

/* ------------------------------------------------------------- the play -- */

AFRAME.registerComponent('titlinatak', {
  schema: {
    /** What is written: { title, titli, sayani, …, bye }: [text with its *key word* between stars, the key word's colour]. */
    lines: { type: 'string', default: '{}' },
    /** When the words are said: { en: { 1: [seconds, …], … }, hi: … }, by step (see kavitatitli.js). */
    times: { type: 'string', default: '{}' },
    top: { type: 'color', default: '#ffeccb' },
    side: { type: 'color', default: '#ffb27f' },
    glow: { type: 'color', default: '#f6fdf4' },
  },

  init() {
    this.times = JSON.parse(this.data.times);
    const root = this.root = new THREE.Group();
    this.el.setObject3D('mesh', root);

    const stand = new THREE.Mesh(mergeParts([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.07, 64), matrix: place(0, H - 0.035, STAND.z, { sx: STAND.wide, sz: STAND.deep }), color: this.data.top },
      { geometry: new THREE.CylinderGeometry(0.985, 0.965, H - 0.07, 64, 1, true), matrix: place(0, (H - 0.07) / 2, STAND.z, { sx: STAND.wide, sz: STAND.deep }), color: this.data.side, shade: [0.84, 1.02] },
    ]), flatMaterial());
    stand.userData.castShadow = false; stand.userData.receiveShadow = true;
    root.add(stand);
    const round = quiet(new THREE.Mesh(new THREE.CircleGeometry(3.3, 96), new THREE.MeshBasicMaterial({ color: this.data.glow, fog: false, toneMapped: false })));
    round.position.set(0, 1.2, -3.95);
    root.add(round);

    this.flowers = FLOWERS.map((f) => { const it = flower(f); it.at = f; it.group.position.set(f.x, H, f.z); root.add(it.group); return it; });
    this.kid = child(1);
    root.add(this.kid.group);
    this.queen = butterfly({ queen: true, seed: 0.4 });
    root.add(this.queen.group);
    this.friends = [
      { edge: '#a34a16', body: '#c9702c', glass: ['#ff9d2e', '#ffd23f', '#ff7a3c', '#ffb13d', '#ffe07a'], seed: 1.3 },
      { edge: '#1f4f9c', body: '#3d78d0', glass: ['#58b7ff', '#a8e2ff', '#3f94f0', '#7fd0ff', '#c8f0ff'], seed: 2.2 },
      { edge: '#96306f', body: '#c04f94', glass: ['#ff7fb8', '#ffc0dc', '#e0609f', '#ff9ccb', '#ffd7e8'], seed: 3.1 },
    ].map((look3) => { const b = butterfly(look3); root.add(b.group); return b; });

    // Her tongue: a thin tube, laid along its curve piece by piece; and the drops that go up it.
    this.tongue = quiet(new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.MeshStandardMaterial({ color: '#b3174f', roughness: 0.6 }), 26));
    this.tongue.frustumCulled = false;
    root.add(this.tongue);
    const gold = new THREE.MeshStandardMaterial({ color: '#ffb400', emissive: '#ff9d00', emissiveIntensity: 0.6, roughness: 0.2 });
    this.beads = [0, 1, 2].map(() => { const b = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 8), gold)); root.add(b); return b; });

    this.sparks = pool(26, twinklePicture());
    this.hearts = pool(9, heartPicture());
    root.add(...this.sparks, ...this.hearts);

    this.words = {};
    for (const [key, [text, color]] of Object.entries(JSON.parse(this.data.lines))) {
      const w = writing(text, color, key === 'title' ? 0.27 : 0.225);
      w.position.set(TEXT.x, TEXT.y, TEXT.z);
      root.add(w);
      this.words[key] = w;
    }
    this.tip = new THREE.Vector3(-0.5, 1.2, -2.3);
    this.nose = new THREE.Vector3(-0.7, 1.3, -2);
  },

  spark(x, y, z, size, much) {
    if (much < 0.03 || size < 0.005) return;
    const s = this.sparks[this.used]; if (!s) return;
    this.used += 1;
    s.visible = true; s.position.set(x, y, z); s.scale.set(size, size, 1); s.material.opacity = clamp01(much);
  },
  heart(x, y, z, size, much) {
    const s = this.hearts[this.loved]; if (!s || much < 0.03) return;
    this.loved += 1;
    s.visible = true; s.position.set(x, y, z); s.scale.set(size, size, 1); s.material.opacity = clamp01(much);
  },
  write(key, t, from, to = Infinity) {
    const w = this.words[key];
    if (!w?.userData.size || t < from || t > to) return;
    const u = clamp01((t - from) / 0.35), k = (1 + 0.1 * Math.sin(Math.PI * u)) * (0.7 + 0.3 * smooth(u));
    w.visible = true;
    w.scale.set(w.userData.size[0] * k, w.userData.size[1] * k, 1);
    w.material.opacity = Math.min(u * 1.6, clamp01((to - t) / 0.2), 1);
  },

  /** Which acts this step plays, each with its words and the stretch of time it has. */
  acts(step) {
    const w = (this.times[spoken()] ?? this.times.en ?? {})[step] ?? [0.4, 1.4, 3, 4];
    const END = 99;
    switch (step) {
      case 1: return [{ act: 'hello', from: 0, to: END, w }];
      case 2: return [{ act: 'titli', from: 0, to: END, w }];
      case 3: return [{ act: 'sayani', from: 0, to: END, w }];
      case 4: return [{ act: 'pankh', from: 0, to: END, w }];
      case 5: return [{ act: 'pyare', from: 0, to: END, w }];
      case 6: return [{ act: 'phool', from: 0, to: END, w, lands: [[0, w[0] + 0.55], [1, w[0] + 1.95], [2, w[0] + 3.35], [1, w[0] + 5.2]], flight: 1.0 }];
      case 7: {
        const more = w[2];
        return [{ act: 'ras', from: 0, to: END, w, visits: [
          { f: 1, land: -9, sip: w[1] - 0.45, till: more - 0.35, smack: more },
          { f: 2, land: 6.6, sip: 7.2, till: 9.6, smack: 10 },
          { f: 0, land: 12, sip: 12.5, till: 14.6, smack: 15 },
        ] }];
      }
      case 8: {
        const [a, a2, b, b2, c, c2, d, d2, e, f, f2, end] = w, P = 0.12;
        const three = (f - e) / 3;
        return [
          { act: 'ready', from: 0, to: a - P, w: [0.3] },
          { act: 'titli', from: a - P, to: b - P, w: [a, a2] },
          { act: 'sayani', from: b - P, to: c - P, w: [b, b2] },
          { act: 'pankh', from: c - P, to: d - P, w: [c, c2], fast: true },
          { act: 'pyare', from: d - P, to: e - P, w: [d, d2] },
          { act: 'phool', from: e - P, to: f - P, w: [e], lands: [[0, e + 0.3], [1, e + 0.3 + three], [2, e + 0.3 + 2 * three]], flight: Math.min(0.75, three * 0.75) },
          { act: 'ras', from: f - P, to: end + 1.3, w: [f, f2], visits: [{ f: 1, land: f + 0.45, sip: f + 0.6, till: end + 0.5, smack: end + 0.75 }] },
          { act: 'cheer', from: end + 1.3, to: END, w: [end + 1.3] },
        ];
      }
      default: return [{ act: 'bye', from: 0, to: END, w }];
    }
  },

  tick() {
    if (!showing(this.el)) return;
    const step = stepNumber(), t = stepSeconds(), T = lessonSeconds();
    const { kid, queen, flowers } = this;
    this.used = 0; this.loved = 0;
    for (const s of [...this.sparks, ...this.hearts]) s.visible = false;
    for (const w of Object.values(this.words)) w.visible = false;

    /* How everyone is, before the acts of this step say otherwise. */
    const q = { nod: 0, curtsy: 0, wave: 0, eyes: 'open', mouth: 'smile', glow: [0, 0, 0, 0, 0], crown: [], tilt: 0, hold: 0, still: 0, sip: null, look: 0, down: 0 };
    const k = { x: KID.x, yaw: 0.22, bow: 0, wave: 0, clap: 0, point: 0, cheeks: 0, eyes: 'open', mouth: 'smile', hop: 0, sway: 0, follow: 0.7, roll: 0, both: 0, nose: 0 };
    const fl = flowers.map(() => ({ hop: 0, squash: 0, turn: 0.25, sway: 0.5, mouth: 'smile', eyes: 'open', wave: 0, drop: 0, shine: 0, duck: 0 }));
    const was = [null, HIDDEN, PEEP, HOME, 'finger', BIG, HOME, ON[1], ON[0], HOME][step] ?? HOME;
    const finger = () => spot(this.tip.x + 0.02, this.tip.y - FEET * 0.95, this.tip.z - 0.02, 0.95, 0, 0.6, 0.34);
    const stops = [];
    const go = (at, long, to, arc = 0) => stops.push([at, long, to, arc]);
    let friends = null;

    for (const a of this.acts(step)) {
      const inside = t >= a.from && t < a.to, { w } = a;
      switch (a.act) {
        case 'hello': {
          const at = w[0];
          go(at - 0.15, 0.9, PEEP);
          this.write('title', t, at - 0.1);
          k.wave = during(t, 0.25, at + 0.2); k.mouth = 'laugh';
          k.follow = ramp(t, at + 0.1, at + 0.7) * 0.7;
          k.point = 0; k.clap = during(t, at + 1.6, 99);
          if (during(t, at + 0.4, at + 1.7, 0.01)) k.eyes = 'wide';
          q.wave = during(t, at + 1.3, 99); q.mouth = t > at + 1 ? 'laugh' : 'smile';
          q.tilt = 0.16 * Math.sin((t - at) * 1.7) * ramp(t, at + 0.8, at + 1.4);
          q.crown.push(at + 0.9, at + 3);
          fl.forEach((f, i) => { f.turn = i === 1 ? 0.1 : mix(0.2, 0.8, ramp(t, at + 0.2, at + 0.9)); });
          fl[1].mouth = t > at + 0.7 ? 'laugh' : 'smile';
          break;
        }
        // words: titli rani, titli rani (and again in the meaning).
        case 'titli': {
          go(w[0] - 0.12, 0.85, HOME, 0.02);
          q.crown.push(w[0] + 0.35);
          if (w[2]) q.crown.push(w[2]);
          const dips = [w[1], w[3]].filter(Boolean);
          for (const d of dips) { q.curtsy += bell(t, d - 0.05, d + 1.15); k.bow += bell(t, d + 0.25, d + 1.45); }
          if (inside) {
            this.write('titli', t, a.from + 0.05, a.to);
            q.eyes = q.curtsy > 0.5 ? 'happy' : 'open'; q.mouth = 'smile';
            k.eyes = k.bow > 0.35 ? 'happy' : 'open'; k.mouth = 'smile';
          }
          break;
        }
        // words: badi sayaani, badi sayaani (and "so clever").
        case 'sayani': {
          const start = w[0] - 0.05, turn = w[1] - 0.1, land = w[1] + 0.5;
          const mid = [0.24, 1.72], R = 0.3;
          const loop = (time) => { const u = smooth((time - start) / (turn - start)) * TAU; return spot(mid[0] + R * Math.cos(u), mid[1] + R * Math.sin(u) * 0.95, -2.1, 0.95, 0.7); };
          go(start - 0.1, Math.min(0.4, turn - start), loop);
          go(turn, land - turn, finger, 0.06);
          // The loop is left behind her for a moment, in little twinkles.
          if (t > start && t < land + 0.9) for (let i = 0; i < 14; i += 1) {
            const when = start + ((i + 0.5) / 14) * (turn - start), age = t - when;
            if (age > 0) { const p = loop(when); this.spark(p.x, p.y, p.z - 0.1, 0.11, Math.min(1, age * 8) * clamp01((land + 0.9 - t) / 0.6)); }
          }
          const nods = [land + 0.02, w[2] && w[2] > land + 1.2 ? w[2] : 0].filter(Boolean);
          for (const n of nods) q.nod += bell(t, n, n + 0.45) + bell(t, n + 0.5, n + 0.95);
          if (inside) {
            this.write('sayani', t, a.from + 0.05, a.to);
            k.point = ramp(t, a.from, a.from + 0.5);
            k.eyes = t > land - 0.2 && t < land + 2.6 ? 'wide' : 'open';
            k.mouth = t > land - 0.2 ? 'laugh' : 'smile';
            q.eyes = q.nod > 0.4 ? 'happy' : 'open';
            q.look = -0.5 * ramp(t, land, land + 0.3);
            fl.forEach((f) => { f.turn = 0.6; });
          } else if (t >= a.to) k.point = Math.max(k.point, 1 - ramp(t, a.to, a.to + 0.4));
          break;
        }
        // words: rang-birange, pankh.
        case 'pankh': {
          const open = a.fast ? w[0] + 0.7 : Math.max(w[1], w[0] + 0.75);
          go(w[0] - 0.25, open - w[0] + 0.25, BIG, 0.05);
          const gap = a.fast ? 0.2 : 0.5;
          const pale = during(t, w[0] - 0.1, a.to === 99 ? 999 : a.to + 0.5, 0.35);
          q.glow = q.glow.map((g, c) => {
            const on = open + 0.12 + c * gap, all = open + 0.12 + 5 * gap + 0.15;
            const lit = ramp(t, on, on + 0.18);
            const flash = bell(t, on, on + gap * 1.5) + (a.fast ? 0 : 0.45 * bell(t, all, all + 1.2) + 0.45 * bell(t, all + 1.5, all + 2.7));
            return pale > 0 && t < a.to ? mix(-pale, 0, lit) + 0.9 * flash : g;
          });
          if (inside) {
            this.write('pankh', t, a.from + 0.05, a.to);
            const c = Math.floor((t - open - 0.12) / gap);
            if (c >= 0 && c < 5) {
              const u = clamp01((t - open - 0.12 - c * gap) / gap), at = [[0.36, 0.36], [0.5, 0.26], [0.47, 0.09], [0.24, 0.06], [0.2, 0.2]][c];
              for (const s of [-1, 1]) this.spark(BIG.x + s * at[0] * BIG.s, BIG.y + at[1] * BIG.s, BIG.z + 0.08, 0.2 * Math.sin(Math.PI * u), 1);
            }
            q.hold = 1; q.mouth = t > open ? 'laugh' : 'smile';
            k.cheeks = during(t, open + 0.2, 99, 0.5); k.eyes = t > open ? 'wide' : 'open'; k.mouth = t > open + 0.3 ? 'laugh' : 'smile';
          }
          const low = during(t, w[0] - 0.25, a.to === 99 ? 999 : a.to + 0.6, 0.5);
          fl.forEach((f) => { f.duck = Math.max(f.duck, low); if (inside) f.turn = 0.9; });
          break;
        }
        // words: sabko, pyare.
        case 'pyare': {
          go(w[0] - 0.25, 0.95, HOME, 0.05);
          if (inside) {
            this.write('pyare', t, a.from + 0.05, a.to);
            const on = ramp(t, w[0] + 0.1, w[0] + 0.7);
            fl.forEach((f, i) => { if (step === 5) { f.duck = 1 - ramp(t, 0.05 + 0.12 * i, 0.5 + 0.12 * i); f.hop = bell(t, 0.3 + 0.12 * i, 0.8 + 0.12 * i); } f.turn = mix(0.25, 1.15, on); f.sway = 0.5 + 1.6 * on; f.mouth = on > 0.5 ? 'laugh' : 'smile'; });
            k.clap = ramp(t, w[1] - 0.4, w[1]); k.mouth = 'laugh'; k.eyes = t > w[1] + 0.8 && (t - w[1]) % 2.6 < 1.5 ? 'happy' : 'open';
            q.eyes = t > w[1] + 0.5 && (t - w[1]) % 3 < 1.6 ? 'happy' : 'open'; q.tilt = 0.08 * Math.sin(t * 2);
            q.shy = ramp(t, w[1] + 0.2, w[1] + 0.7);
            const from = [[-0.6, 1.25], [1.42, 1.1], [-0.42, 1.1], [1.6, 1.2], [-1.5, 1.35], [-0.52, 1.0], [1.5, 1.0]];
            from.forEach(([x, y], i) => {
              const since = t - w[1] + 0.15 - i * 0.32; if (since < 0) return;
              const u = (since / 2.6) % 1;
              this.heart(x + 0.05 * Math.sin(since * 2 + i), y + 0.95 * u, -2.0, 0.17 + 0.07 * u, 3 * Math.sin(Math.PI * u));
            });
          } else if (t >= a.to && t < a.to + 0.4) k.clap = 1 - ramp(t, a.to, a.to + 0.4);
          break;
        }
        // words: phool-phool. lands: [flower, when], …
        case 'phool': {
          for (const [n, at] of a.lands) {
            go(at - a.flight, a.flight, ON[n], a.flight > 0.8 ? 0.22 : 0.1);
            fl[n].hop += bell(t, at + 0.16, at + 0.6); fl[n].squash += bell(t, at - 0.03, at + 0.2);
            if (t > at - 0.1 && t < at + 1.2) { fl[n].mouth = 'laugh'; fl[n].eyes = t > at + 0.1 ? 'happy' : 'open'; }
          }
          if (inside) { this.write('phool', t, a.from + 0.05, a.to); k.sway = 1; k.mouth = 'laugh'; q.mouth = 'laugh'; k.eyes = 'open'; fl.forEach((f) => { f.turn = 0.75; }); }
          break;
        }
        // words: meetha-meetha, ras.
        case 'ras': {
          for (const v of a.visits) {
            if (v.land > 0) {
              go(v.land - (a.to === 99 ? 1.1 : 0.5), a.to === 99 ? 1.1 : 0.5, ON[v.f], 0.22);
              fl[v.f].hop += 0.7 * bell(t, v.land + 0.16, v.land + 0.6); fl[v.f].squash += bell(t, v.land - 0.03, v.land + 0.2);
            }
            if (!inside) continue;
            const s = during(t, v.sip, v.till + 0.45, 0.5);
            if (s > 0) q.sip = { f: v.f, k: s, drink: t > v.sip + 0.5 && t < v.till, since: t - v.sip };
            const here = t > v.land - 0.2 && t < v.smack + 1.3;
            const full = v.land < 0 ? ramp(t, w[0] - 0.1, w[0] + 0.5) : ramp(t, v.land + 0.1, v.land + 0.5);
            fl[v.f].drop = Math.max(fl[v.f].drop, here ? full * (1 - 0.75 * ramp(t, v.sip + 0.5, v.till)) : 0);
            fl[v.f].shine = Math.max(fl[v.f].shine, here && t < v.till ? full : 0);
            if (here) { fl[v.f].mouth = 'laugh'; fl[v.f].eyes = t > v.sip && t < v.smack && (t - v.sip) % 2.4 < 1.4 ? 'happy' : 'open'; }
            // She smacks her lips: small round mouth, smile, small round mouth.
            for (const at of [v.smack, v.land < 0 ? w[0] : -9]) {
              if (t > at && t < at + 0.95) { q.mouth = ((t - at) / 0.3) % 1 < 0.5 ? 'oh' : 'smile'; q.eyes = 'happy'; q.tilt = 0.1 * Math.sin((t - at) * 7); }
              else if (t >= at + 0.95 && t < at + 1.5 && at > 0) q.mouth = 'laugh';
            }
          }
          if (q.sip && q.sip.k > 0.6) { q.eyes = q.sip.drink && q.sip.since % 2.2 > 0.9 ? 'happy' : 'open'; q.mouth = 'oh'; q.down = 0.25 * q.sip.k; }
          if (inside) {
            this.write('ras', t, a.from + 0.05, a.to);
            k.cheeks = during(t, w[1], a.visits.length > 1 ? 5.4 : 99, 0.6); k.sway = 0.6; k.mouth = 'laugh';
            k.eyes = q.eyes === 'happy' && !q.sip ? 'happy' : 'open';
            if (a.visits.length > 1) k.clap = during(t, 9.8, 11.4) + during(t, 14.8, 99);
            fl.forEach((f) => { f.turn = Math.max(f.turn, 0.35); });
          }
          break;
        }
        case 'ready':
          go(0, 1.1, HOME, 0.15);
          if (inside) { this.write('title', t, 0, a.to); k.clap = 1; k.mouth = 'laugh'; k.hop = 0.6; q.mouth = 'laugh'; fl.forEach((f) => { f.sway = 1.6; f.mouth = 'laugh'; }); }
          break;
        case 'cheer': {
          const since = w[0];
          go(since - 0.1, 0.9, (time) => { const u = (time - since) * 1.25; return spot(0.54 + 0.24 * Math.sin(u), 1.6 + 0.06 * Math.sin(u * 2), -2.1, 1.1); });
          if (inside) {
            this.write('title', t, since + 0.1);
            k.both = 1; k.hop = 1; k.mouth = 'laugh'; k.eyes = (t - since) % 2.4 > 1 ? 'happy' : 'open'; q.mouth = 'laugh'; q.wave = 1; q.crown.push(since + 0.5, since + 2);
            fl.forEach((f, i) => { f.sway = 2; f.mouth = 'laugh'; f.wave = 1; f.hop = 0.5 * Math.abs(Math.sin(t * 3.6 + i)); });
            for (let i = 0; i < 5; i += 1) { const u = ((t - since) / 2.4 + i / 5) % 1; this.heart([-0.55, -0.42, 1.5, -1.56, 1.6][i], 1.0 + 0.9 * u, -2.0, 0.17 + 0.06 * u, t - since > i * 0.3 ? 3 * Math.sin(Math.PI * u) : 0); }
          }
          break;
        }
        // words: ta-ta.
        case 'bye': default: friends = this.goodbye(t, w[0], { k, q, fl, go, T }); break;
      }
    }

    /* The child: the body and the arms first, since she may be sat upon. */
    rest(kid);
    const swing = Math.sin(T * 2.4);
    kid.group.position.set(k.x, H + 0.05 * k.hop * Math.abs(Math.sin(T * 5)), KID.z);
    kid.group.rotation.y = k.yaw;
    kid.body.rotation.set(0.5 * k.bow, 0, 0.05 * k.sway * swing);
    kid.head.rotation.x = 0.22 * k.bow;
    kid.head.rotation.z = k.roll + 0.05 * k.sway * swing;
    kid.body.scale.y = 1 + 0.008 * Math.sin(T * 1.8);
    if (k.walk) kid.legs.forEach((leg, i) => { leg.rotation.x = (i ? 1 : -1) * 0.45 * k.walk * Math.sin(T * 9); });
    if (k.bow > 0) { armTo(kid, 0, -0.2, 0.08, 0.12, k.bow); armTo(kid, 1, 0.2, 0.08, 0.12, k.bow); }
    if (k.clap > 0) clap(kid, T, k.clap);
    if (k.wave > 0) wave(kid, 1, T, k.wave);
    if (k.both > 0) { wave(kid, 0, T, k.both); wave(kid, 1, T, k.both); }
    if (k.cheeks > 0) { armTo(kid, 0, -0.235, kid.torso + 0.13, 0.2, k.cheeks); armTo(kid, 1, 0.235, kid.torso + 0.13, 0.2, k.cheeks); }
    kid.arms[1].finger.visible = k.point > 0.3;
    if (k.point > 0) reachFor(kid, 1, k.x + 0.56, H + 0.79, KID.z - 0.06, k.point);
    kid.group.updateWorldMatrix(true, true);
    kid.arms[1].hand.localToWorld(this.tip.set(0, -0.115, 0));
    kid.skull.localToWorld(this.nose.set(0, -kid.R * 0.2, kid.R * 1.0));

    /* The queen: from the place of one act to the place of the next. */
    const placeOf = (p, time) => (p === 'finger' ? finger() : typeof p === 'function' ? p(time) : p);
    const where = (time) => {
      const now = { ...placeOf(was, time) };
      for (const [at, long, to, arc] of stops) {
        if (time <= at) continue;
        const u = ramp(time, at, at + long), p = placeOf(to, time);
        for (const key of ['x', 'y', 'z', 's', 'f', 'g', 'b', 'yaw']) now[key] = mix(now[key] ?? 0, p[key] ?? 0, u);
        // On the wing between two places she flutters, wherever she started from.
        const raw = clamp01((time - at) / long), air = Math.sin(Math.PI * raw);
        now.y += arc * air; now.f = Math.max(now.f, 0.9 * air);
      }
      return now;
    };
    const me = where(t), next = where(t + 0.06);
    const vx = (next.x - me.x) / 0.06;
    this.flyer(queen, me, vx, T, q.hold);
    const { tilt, head, arms } = queen;
    queen.group.position.y -= 0.17 * q.curtsy * me.s;
    tilt.rotation.x = 0.28 * q.curtsy + q.down * 0.25;
    tilt.rotation.z += q.tilt;
    head.rotation.set(0.08 * q.curtsy + 0.42 * q.nod + q.down, q.look, 0);
    // Her arms: out and down, held at her skirts for the curtsy, up to wave.
    arms.forEach((arm, i) => {
      const s = i ? 1 : -1;
      arm.rotation.set(-0.25 - 0.3 * q.curtsy - 1.6 * (q.shy ?? 0), 0, s * (0.75 + 0.45 * q.curtsy + 0.12 * Math.sin(T * 3 + i) - 0.75 * (q.shy ?? 0)));
      if (i && q.wave) arm.rotation.z = mix(arm.rotation.z, 2.3 + 0.4 * Math.sin(T * 9), smooth(q.wave));
    });
    shineWings(queen, q.glow);
    if (q.eyes === 'open' && q.mouth !== 'oh') blink(queen, T, q.mouth); else look(queen, q.eyes, q.mouth);
    gaze(queen, (k.x - me.x) * 0.35, q.sip ? -1 : -0.15);
    queen.group.updateWorldMatrix(true, true);
    const crown = queen.crown.getWorldPosition(A).clone();
    for (const at of q.crown) for (let i = 0; i < 6; i += 1) {
      const u = (t - at - i * 0.07) / 1.0; if (u <= 0 || u >= 1) continue;
      const a = (i / 5) * Math.PI, r = me.s * (0.1 + 0.05 * u);
      this.spark(crown.x + Math.cos(a) * r, crown.y - 0.03 + Math.sin(a) * r * 0.7, crown.z + 0.05, 0.17 * me.s * Math.sin(Math.PI * u), 1);
    }

    /* The child's face, now that it is known where she is. */
    const px = k.lookAt ?? me.x, py = k.lookUp ?? me.y + 0.15 * me.s;
    faceTo(kid, px, py, Math.max(me.z, -1.75), k.follow * 0.75, k.follow > 0 ? 1 : 0);
    if (k.eyes === 'open') blink(kid, T, k.mouth); else look(kid, k.eyes, k.mouth);

    /* The flowers. */
    flowers.forEach((f, i) => {
      const s = fl[i], swayed = Math.sin(T * 1.9 + i * 1.3) * 0.055 * s.sway, sitting = Math.hypot(me.x - ON[i].x, me.y - ON[i].y) < 0.06 ? 0.2 : 1;
      f.group.position.y = H + 0.075 * s.hop;
      f.stalk.scale.set(1 + 0.05 * s.squash, 1 - 0.13 * s.squash + 0.03 * s.hop, 1);
      // Out of her way while she shows her wings, then up again with a bounce.
      f.group.visible = s.duck < 0.98;
      f.group.scale.setScalar(Math.max(0.01, 1 - s.duck));
      f.stalk.rotation.z = swayed * sitting;
      const tx = s.lookX ?? me.x, ty = s.lookY ?? me.y;
      const side = clamp(Math.atan2(tx - f.at.x, 0.9), -0.8, 0.8) * s.turn, up = clamp(Math.atan2(ty - (H + f.stem), 1.3), -0.3, 0.7) * s.turn;
      f.head.rotation.set(-0.12 - 0.5 * up * sitting, 0.7 * side, -0.32 * side * sitting + swayed * 1.4 * sitting);
      gaze(f, side * 1.6, clamp(up * 2.2, -0.4, 1));
      if (s.eyes === 'open') blink(f, T, s.mouth); else look(f, s.eyes, s.mouth);
      f.leaves.forEach((leaf, n) => { const side2 = n ? 1 : -1; leaf.rotation.z = side2 * (0.35 + 0.08 * Math.sin(T * 1.7 + i + n) + s.wave * (0.45 + 0.4 * Math.sin(T * 6 + i))); });
      f.drop.visible = s.drop > 0.02;
      f.drop.scale.setScalar(Math.max(0.01, s.drop * (1 + 0.08 * Math.sin(T * 5))));
      if (s.shine > 0.1) {
        f.head.localToWorld(B.copy(f.drop.position));
        const beat = Math.sin(T * 3.4 + i) * 0.5 + 0.5;
        this.spark(B.x + 0.055, B.y + 0.045, B.z + 0.06, (0.07 + 0.09 * beat) * s.shine, 1);
        this.spark(B.x - 0.06, B.y + 0.02, B.z + 0.06, (0.05 + 0.08 * (1 - beat)) * s.shine, 1);
      }
    });

    this.drink(q.sip, T);
    this.friends.forEach((b, i) => {
      const at = friends?.[i];
      b.group.visible = Boolean(at);
      if (!at) return;
      const [p, v, bits] = at;
      this.flyer(b, p, v, T + i * 0.13, 0);
      b.arms.forEach((arm, n) => { const s = n ? 1 : -1; arm.rotation.set(-0.2, 0, s * 0.8); if (n && bits.wave) arm.rotation.z = 2.3 + 0.4 * Math.sin(T * 9 + i); });
      blink(b, T, bits.laugh ? 'laugh' : 'smile');
    });
  },

  /** Put a butterfly at a place, leaning into the way she goes, her wings going. */
  flyer(who, p, vx, T, hold) {
    const beat = 0.5 - 0.5 * Math.cos(T * TAU * 2.6), slow = 0.5 - 0.5 * Math.cos(T * 2.2 + who.seed);
    who.group.position.set(p.x, p.y + (0.03 * (0.5 - beat) + 0.025 * Math.sin(T * 2.1 + who.seed)) * p.f * p.s, p.z);
    who.group.scale.setScalar(Math.max(0.001, p.s));
    who.group.rotation.set(0, clamp(vx * 0.2, -0.38, 0.38) - 0.35 * Math.atan2(p.x, -p.z) * (1 - hold) + (p.yaw ?? 0), 0);
    who.tilt.rotation.set(0, 0, clamp(-vx * 0.12, -0.24, 0.24));
    fold(who, clamp((p.b + 0.42 * p.f * beat + 0.3 * p.g * slow) * (1 - hold * (1 - p.f)), 0, 0.9));
  },

  /** Her tongue: it uncurls from her lips into the cup of nectar, and golden drops go up it. */
  drink(sip, T) {
    const { tongue, beads, queen, flowers } = this;
    tongue.visible = Boolean(sip) && sip.k > 0.02;
    for (const b of beads) b.visible = false;
    if (!tongue.visible) return;
    const f = flowers[sip.f], s = queen.group.scale.x;
    queen.head.localToWorld(A.set(LIPS[0], LIPS[1] - 0.075, LIPS[2] - 0.02));
    f.head.localToWorld(B.copy(f.drop.position)); B.z += 0.02;
    const out = ramp(sip.k, 0.35, 1), grow = ramp(sip.k, 0, 0.4), n = tongue.count;
    const along = (u, to) => {
      // Uncurled: out in front of her, and down in a soft bow into the cup.
      const bow = Math.sin(Math.PI * u);
      to.set(mix(A.x, B.x, u) + 0.07 * s * bow, mix(A.y, B.y, u) + 0.05 * bow, mix(A.z, B.z, u) + 0.13 * s * bow);
      // Curled: a little spring under her lips.
      const a = u * 9, r = 0.05 * s * (1 - 0.75 * u);
      C.set(A.x + r * Math.sin(a), A.y - 0.05 * s + r * Math.cos(a), A.z + 0.05 * s);
      return to.lerpVectors(C, to, clamp01(out * 1.5 - u * 0.5 * (1 - out)));
    };
    const one = new THREE.Vector3(), two = new THREE.Vector3(), dir = new THREE.Vector3(), size = new THREE.Vector3();
    along(0, one);
    for (let i = 0; i < n; i += 1) {
      along(((i + 1) / n) * grow, two);
      dir.subVectors(two, one); const long = dir.length();
      QQ.setFromUnitVectors(UP, dir.normalize());
      size.set(0.0115, long * 1.15 + 0.001, 0.0115);
      M4.compose(one.clone().add(two).multiplyScalar(0.5), QQ, size);
      tongue.setMatrixAt(i, M4);
      one.copy(two);
    }
    tongue.instanceMatrix.needsUpdate = true;
    if (sip.drink) beads.forEach((b, i) => { const u = (T * 0.55 + i / 3) % 1; b.visible = true; along(1 - u, b.position); b.position.z += 0.012; b.scale.setScalar(0.5 + 0.6 * Math.sin(Math.PI * u)); });
  },

  /**
   * The last step, 32 seconds. "Well done" and "ta-ta" are said in its first
   * five; then she flies round the child twice, her friends come, she sits on
   * the child's nose, they all dance in one slow ring, and they go.
   */
  goodbye(t, said, { k, q, fl, go, T }) {
    const ROUND = 6.4, LAP = 4.7, NOSE = ROUND + LAP * 2 + 0.1, RING = 20.8, LEAVE = 25.3;
    const orbit = (time) => {
      const u = ((time - ROUND) / LAP) * TAU, c = Math.cos(u), s = Math.sin(u);
      // Low in front of the child, high behind her: a tilted ring, so her face is never crossed.
      return spot(KID_IN + 0.84 * c, 1.22 - (s > 0 ? 0.46 : 0.76) * Math.tanh(2 * s), KID.z + 0.02 + 0.45 * s, 0.66, 1);
    };
    const ring = (n) => (time) => {
      const u = ((time - RING) / 7.5) * TAU + (n * TAU) / 4 + 0.2;
      return spot(0.32 + 1.05 * Math.cos(u), 2.1 + 0.38 * Math.sin(u), -2.25, n ? 0.44 : 0.64, 1);
    };
    const nose = () => ({ ...spot(this.nose.x + 0.05, this.nose.y - FEET * 0.6 - 0.02, this.nose.z - 0.02, 0.6, 0, 0.3, 0.72), yaw: -0.5 });
    const aside = [spot(2.0, 1.75, -2.3, 0.8), spot(1.9, 2.0, -2.5, 0.44), spot(2.3, 1.5, -2.4, 0.44), spot(2.3, 2.2, -2.5, 0.44)];
    const away = [spot(2.7, 3.7, -2.6, 0.62), spot(2.4, 3.8, -2.9, 0.4), spot(3.2, 3.6, -2.8, 0.4), spot(2.9, 3.9, -3.0, 0.4)];
    const wait = [spot(0.32, 1.58, -2.1, 0.94), spot(1.3, 1.26, -2.2, 0.44), spot(1.68, 1.62, -2.2, 0.44), spot(1.3, 1.98, -2.2, 0.44)];

    // The words, when they are said, and once more as she really goes.
    this.write('bye', t, said - 0.1, 6.2);
    this.write('bye', t, LEAVE + 0.2);

    // The queen.
    go(ROUND - 1.1, 1.7, orbit, 0.1);
    go(NOSE - 0.2, 1.3, nose, 0.08);
    go(RING - 0.7, 1.6, ring(0), 0.05);
    go(LEAVE - 0.4, 1.5, wait[0]);
    go(LEAVE + 3.4, 1.5, aside[0]); go(LEAVE + 4.7, 1.9, away[0]);
    q.wave = during(t, said - 0.1, ROUND - 0.8) + during(t, LEAVE + 0.7, 99);
    q.mouth = 'laugh';
    q.crown.push(0.5, NOSE + 1.5, LEAVE + 1);
    if (t > NOSE + 1 && t < RING - 0.8) q.eyes = (t - NOSE) % 2.2 > 1.1 ? 'happy' : 'open';

    // The child: claps, waves; follows her round, laughing; holds very still for the landing; dances; waves again.
    const inward = ramp(t, ROUND - 1.4, ROUND + 0.2);
    k.x = mix(KID.x, KID_IN, inward); k.walk = during(t, ROUND - 1.4, ROUND + 0.2);
    k.clap = during(t, -1, said - 0.1); k.mouth = 'laugh';
    k.wave = during(t, said - 0.15, ROUND - 1.2) ;
    const turning = during(t, ROUND, NOSE + 0.2, 0.8), her = orbit(t);
    const sat = during(t, NOSE - 0.1, RING - 0.4, 0.7);
    k.yaw = 0.22 * (1 - turning) * (1 - sat) + turning * 0.42 * ((her.x - KID_IN) / 0.8) + 1.12 * sat;
    k.follow = 0.7 * (1 - sat);
    if (turning > 0.4) { k.eyes = (t - ROUND) % 3.1 > 2 ? 'happy' : 'open'; k.sway = 0.6; }
    k.both = 0.9 * during(t, RING + 0.4, LEAVE - 0.6, 0.6);
    if (sat > 0.5) { k.eyes = t > NOSE + 2.2 ? 'happy' : 'wide'; k.mouth = t > NOSE + 1 ? 'laugh' : 'smile'; k.roll = t > NOSE + 1.4 ? 0.035 * Math.sin(t * 9) : 0; }
    if (t > RING && t < LEAVE) { k.sway = 1.4; k.hop = 0.5; k.eyes = (t - RING) % 2.6 > 1.3 ? 'happy' : 'open'; }
    if (t > LEAVE - 0.6) { k.wave = ramp(t, LEAVE - 0.6, LEAVE); k.sway = 0.5; }

    // Her three friends: each comes in from the right, visits the flowers, dances, and goes.
    const flit = (i) => (time) => {
      const n = [2, 1, 0][i], on = ON[n], f = FLOWERS[n], beat = (time + i * 2.3) % 7;
      const s = 0.46;
      // The one nearest the child sits quite still on her flower while the queen is on the child's nose.
      const down = Math.max(during(beat, 3.4, 6.2, 0.9), i === 2 ? during(time, NOSE - 0.8, RING, 0.9) : 0);
      const x = f.x + 0.09 * Math.sin(time * 0.9 + i * 2), y = H + f.stem + f.r + 0.42 + 0.12 * Math.sin(time * 1.4 + i);
      const sit = H + f.stem + f.r * 0.86 - FEET * s;
      return { ...spot(mix(x, on.x, down), mix(y, sit, down), -2.2, s, 1 - down, down, 0.05), down };
    };
    const place3 = (i, time) => {
      const come = 9.2 + i * 1.3;
      let p = spot(2.5, 2.7, -2.6, 0.4);
      const steps = [[come, 2.2, flit(i)], [RING - 0.8 + i * 0.15, 1.8, ring(i + 1)], [LEAVE - 0.2, 1.5, wait[i + 1]], [LEAVE + 1.7 + [0.8, 0.4, 0][i], 1.5, aside[i + 1]], [LEAVE + 2.8 + [0.8, 0.4, 0][i], 2.0, away[i + 1]]];
      for (const [at, long, to] of steps) { if (time <= at) continue; const u = ramp(time, at, at + long), n = typeof to === 'function' ? to(time) : to, was = p; p = { ...n }; for (const key of ['x', 'y', 'z', 's', 'f', 'g', 'b']) p[key] = mix(was[key], n[key], u); p.sat = (n.down ?? 0) * u; }
      return p;
    };
    const out = [0, 1, 2].map((i) => {
      if (t < 9.2 + i * 1.3) return null;
      const p = place3(i, t), v = (place3(i, t + 0.06).x - p.x) / 0.06;
      const n = [2, 1, 0][i];
      if (t < RING - 0.8) { fl[n].lookX = p.x; fl[n].lookY = p.y; fl[n].turn = 0.8 * during(t, 9.6 + i * 1.3, RING); if (p.sat > 0.6) { fl[n].mouth = 'laugh'; fl[n].eyes = 'happy'; } }
      return [p, v, { wave: t > LEAVE + 0.6, laugh: t > RING - 1 }];
    });
    fl.forEach((f, i) => {
      if (t < 9 + (2 - i) * 1.3 || t > RING - 0.8) f.turn = 0.7;
      f.sway = 1 + during(t, RING, LEAVE);
      f.wave = Math.max(during(t, said, ROUND - 1), ramp(t, LEAVE, LEAVE + 0.5));
      if (f.wave > 0.5 || t > RING) f.mouth = 'laugh';
    });
    return out;
  },

  remove() { this.el.removeObject3D('mesh'); },
});
