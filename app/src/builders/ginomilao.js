/**
 * Count and match, as a little play on a plain page (tools/build/countmatch.js).
 * "Gino, milao" is Hindi for "count, match".
 *
 *   ginomilao   one low wide stand, a pale round of light, and only the things
 *               that the line is about
 *
 * What a child must see is ONE FOR ONE, so nothing is ever joined by a line or
 * an arrow: the partner itself goes to its partner. The cup lands on its
 * saucer, the child sits on the chair, the bird settles in the nest, the dog
 * takes the bone. The two of a pair wear one colour. Once, one is left over:
 * four cups and three saucers, and the bare place under the fourth is plain.
 * Then a counted group finds its number: three apples, five samosas.
 *
 * One way to count through the lesson: a small solid number stands over each
 * as it is made or counted. When the voice has finished, the row hops once
 * more, one after another, so there is always something to count.
 *
 * The seconds of each word, per language, are in ginomilao-plan.js. Everything
 * moves on the step's own clock (lesson-seconds.js), so every headset shows the
 * same moment and the teacher's Pause holds it.
 */
import { loadOutlines } from './letter3d.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { ACTS, SAID } from './ginomilao-plan.js';
import { hindiWord, level, roundedRect, softDot, solidText } from './ginomilao-signs.js';
import { NEST_SEAT, SEAT, gaze, look, makeApple, makeBone, makeCard, makeChair, makeCup, makeNest, makeSamosa, makeSaucer, mix, quiet, highShoeParts, solid } from './ginomilao-things.js';
import { BOTTOM, HIP, LEG, LIFT, armPose, makeBird, makeChild, makeDog, poseBird, poseDog, reach, restChild, stride } from './ginomilao-folk.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, eased between. */
const ramp = (t, from, to) => smooth((t - from) / (to - from));
/** 1 inside a stretch of time, 0 outside it. */
const during = (t, from, to, soft = 0.25) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** One hump: 0 at `at`, 1 half-way, 0 again `long` seconds later. */
const hump = (t, at, long) => { const u = (t - at) / long; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
/** Something that pops: 0, a little over 1, then 1. */
const pop = (t, at, long = 0.35) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
/** The row hops once more, one after another, from `from`, as often as fits before `to`. */
const ripple = (t, from, to, i, n) => {
  const turn = n * 0.5 + 1.1, r = Math.floor((t - from) / turn);
  if (r < 0 || from + r * turn + n * 0.5 + 0.1 > to) return 0;
  return hump(t, from + r * turn + i * 0.5, 0.46);
};

/** The top of the stand, and its edges. */
const TOP = 0.5;
/**
 * The shoes of the last step: how big beside the feet and how big on them (about 1
 * fits the foot), how far apart the feet then stand, how much more
 * of the legs is seen, and how much nearer the whole stand comes, so that shoes
 * going onto feet are what a child sees.
 */
const SHOE = { beside: 1.18, on: 1.07, hip: 0.118, splay: 0.05, away: 0.52, legs: 0.066, near: 0.62 };
const STAND = { half: 2.15, front: -1.2, back: -3.2, round: 0.7 };
const RISER = { top: 1.2, half: 1.3, front: -2.5, back: -3.0, round: 0.2 };
/** The long low step the four cups stand on, so that the number of the saucers has room in front of them. */
const STEP = { top: 0.8, half: 1.66, front: -1.8, back: -2.7, round: 0.2 };
const ROUND = { r: 2.6, y: 1.45, z: -3.7 };
/** The one place for words. */
const WORD = { x: 0, y: 2.55, z: -2.9, tall: 0.29, hindi: 0.2, drop: 0.36 };
const NUMBER = '#2b3a9c', WORDS = '#d12f63';

const RED = '#f0483e', YELLOW = '#ffbe1a', BLUE = '#2f86e8', GREEN = '#35b25e';
const PAIR = [RED, YELLOW, BLUE, GREEN];
/** The chairs: each its child's colour, but deeper, so lap and seat stay two things. */
const SEATS = ['#b01c22', '#d98200', '#1554a8'];
const HERO = { cloth: '#8a4fd3', frock: true, kind: 'bunches', skin: '#d99a6c', hair: '#24140f', bare: true, shoe: '#f0483e' };
const KIDS = [
  { cloth: RED, frock: false, kind: 'short', skin: '#e2a97e', hair: '#4a2a18' },
  { cloth: YELLOW, frock: true, kind: 'plaits', skin: '#c98a5c', hair: '#24140f' },
  { cloth: BLUE, frock: false, kind: 'curls', skin: '#a96f47', hair: '#1e120d' },
];
const DOGS = [
  { coat: '#d9954f', ear: '#a8642c', collar: RED },
  { coat: '#9aa6bd', ear: '#66718c', collar: YELLOW },
  { coat: '#a8704a', ear: '#7a4a2c', collar: BLUE },
];

/** The language the class is hearing: the folder of the clip that is playing, or else the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const facing = (x, z) => -Math.atan2(x, -z) * 0.6;
const V = new THREE.Vector3();

AFRAME.registerComponent('ginomilao', {
  /** `lengths`: how many seconds each step stays up. */
  schema: { lengths: { type: 'string', default: '' } },

  init() {
    const root = new THREE.Group();
    this.root = root;
    const here = this.el.object3D.position;
    root.position.set(-here.x, -here.y, -here.z);
    this.far = -here.z;
    this.el.setObject3D('mesh', root);

    const base = solid(level({ ...STAND, high: TOP, top: '#fff1d8', side: '#f3d3ac' }), false);
    this.riser = solid(level({ ...RISER, high: RISER.top, top: '#fff8ea', side: '#fbe6c8' }), false);
    this.step = solid(level({ ...STEP, high: STEP.top, top: '#fff8ea', side: '#fbe6c8' }), false);
    this.block = solid([
      { geometry: new THREE.CylinderGeometry(0.56, 0.58, 0.2, 48), matrix: new THREE.Matrix4().makeTranslation(0, 0.1, 0), color: '#fbdcae', shade: [0.93, 1.02] },
      { geometry: new THREE.CircleGeometry(0.55, 48).rotateX(-Math.PI / 2), matrix: new THREE.Matrix4().makeTranslation(0, 0.202, 0), color: '#fff3dc', shade: [1, 1] },
    ], false);
    for (const m of [base, this.riser, this.step, this.block]) { quiet(m, false, true); root.add(m); }
    this.round = quiet(new THREE.Mesh(new THREE.CircleGeometry(ROUND.r, 72), new THREE.MeshBasicMaterial({ color: '#f1fbf5', fog: false, toneMapped: false })));
    this.round.position.set(0, ROUND.y, ROUND.z);
    root.add(this.round);

    this.things = [];
    const keep = (o) => { root.add(o.group); this.things.push(o); return o; };
    const each = (n, make) => Array.from({ length: n }, (_, i) => keep(make(i)));
    this.saucers = each(3, (i) => makeSaucer(PAIR[i]));
    this.cups = each(4, (i) => makeCup(PAIR[i]));
    this.chairs = each(3, (i) => makeChair(SEATS[i]));
    this.kids = each(3, (i) => makeChild(KIDS[i]));
    this.hero = keep(makeChild(HERO));
    this.nests = each(3, () => makeNest());
    this.birds = each(3, (i) => makeBird([RED, YELLOW, BLUE][i]));
    this.dogs = each(3, (i) => makeDog(DOGS[i]));
    this.bones = each(3, () => makeBone());
    this.apples = each(3, () => makeApple());
    this.samosas = each(5, () => makeSamosa());
    this.shoes = each(2, () => { const group = new THREE.Group(); group.add(solid(highShoeParts(HERO.shoe))); return { group }; });

    this.lights = Array.from({ length: 6 }, () => {
      const l = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: '#ffe15a', transparent: true, depthWrite: false, fog: false, toneMapped: false })));
      root.add(l);
      return l;
    });
    // Light that lies on the stand, under a saucer.
    this.pools = Array.from({ length: 3 }, () => {
      const p = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(), color: '#ffc800', transparent: true, depthWrite: false, fog: false, toneMapped: false })));
      root.add(p);
      return p;
    });
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.028 : 0.06; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const gold = new THREE.MeshBasicMaterial({ color: '#ffc21e', fog: false, toneMapped: false, side: THREE.DoubleSide });
    this.stars = Array.from({ length: 9 }, () => { const s = quiet(new THREE.Mesh(new THREE.ShapeGeometry(star), gold)); root.add(s); return s; });

    this.ready = false;
    loadOutlines().then((font) => { this.write(font); this.ready = true; }).catch((e) => console.warn('[ginomilao]', e));
  },

  /** The numbers, the number cards and the two words. */
  write(font) {
    const { root } = this;
    const ink = (color) => [new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false }), new THREE.MeshStandardMaterial({ color: mix(color, '#000000', 0.3), roughness: 0.6, metalness: 0 })];
    const blue = ink(NUMBER), pink = ink(WORDS);
    const digit = (n, tall, deep) => quiet(new THREE.Mesh(solidText(font, String(n), tall, deep, 0), blue));
    this.digits = {};
    for (const n of [1, 2, 3, 4, 5]) { this.digits[n] = digit(n, 1, 0.2); root.add(this.digits[n]); }
    this.cards = {};
    for (const n of [2, 3, 4, 5, 6]) { this.cards[n] = makeCard(roundedRect, digit(n, 0.62, 0.03), NUMBER); root.add(this.cards[n].group); this.things.push(this.cards[n]); }
    this.words = {};
    for (const [key, en, hi] of [['title', 'COUNT AND MATCH', 'गिनो और मिलाओ'], ['more', 'ONE MORE', 'एक ज़्यादा']]) {
      const group = new THREE.Group();
      const hindi = hindiWord(hi, WORD.hindi, WORDS);
      hindi.position.y = -WORD.drop;
      group.add(quiet(new THREE.Mesh(solidText(font, en, WORD.tall, 0.04, 0.05), pink)), hindi);
      group.position.set(WORD.x, WORD.y, WORD.z);
      root.add(group);
      this.words[key] = group;
    }
  },

  /* ------------------------------------------------------ small helpers -- */

  put(o, x, y, z, size = 1, yaw = facing(x, z)) {
    const s = size * this.stay;
    o.group.visible = s > 0.01;
    o.group.position.set(x, y, z);
    o.group.scale.setScalar(Math.max(0.001, s));
    o.group.rotation.y = yaw;
    return o;
  },
  digit(n, x, y, z, tall, size) {
    const d = this.digits[n], s = tall * size * this.stay;
    d.visible = s > 0.01;
    d.position.set(x, y, z);
    d.scale.setScalar(Math.max(0.001, s));
  },
  word(key, size, y = WORD.y) {
    const s = size * this.stay;
    this.words[key].position.y = y;
    this.words[key].visible = s > 0.01;
    this.words[key].scale.setScalar(Math.max(0.001, s));
  },
  light(i, x, y, z, wide, much, high = wide) {
    const l = this.lights[i];
    l.visible = much > 0.02;
    l.position.set(x, y, z);
    l.scale.set(wide, high, 1);
    l.material.opacity = 0.95 * much * this.stay;
  },
  /** A small ring of stars flies out from a place at `at`. */
  chime(t, at, x, y, z, far = 0.6) {
    const u = (t - at) / 0.9;
    if (u <= 0 || u >= 1) return;
    this.stars.forEach((s, i) => {
      const a = Math.PI * (0.06 + (0.88 * i) / (this.stars.length - 1)), d = far * (0.45 + 0.55 * (1 - (1 - u) ** 2)) * (i % 2 ? 1 : 0.82);
      s.visible = true;
      s.position.set(x + Math.cos(a) * d * 1.1, y + Math.sin(a) * d, z);
      s.rotation.z = u * 2 + i;
      s.scale.setScalar(1.25 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.1)));
    });
  },
  /** Land softly: `u` seconds since the touch. */
  squash(o, u) {
    const k = u > 0 && u < 0.35 ? 0.13 * Math.sin((Math.PI * u) / 0.35) * (1 - u / 0.5) : 0;
    o.body.scale.set(1 + k, 1 - k, 1 + k);
  },

  tick() {
    const dark = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    this.round.visible = !dark;
    if (!this.ready || !showing(this.el)) return;
    const k = Math.max(0, Math.min(ACTS.length - 1, stepNumber() - 1));
    const act = ACTS[k], t = stepSeconds(), T = lessonSeconds();
    const at = SAID[act][spoken()] ?? SAID[act].en;
    const long = Number(this.data.lengths.split(',')[k]) || 12;

    for (const o of this.things) {
      o.group.visible = false;
      o.group.rotation.set(0, 0, 0);
      if (o.body) { o.body.position.set(0, 0, 0); o.body.rotation.set(0, 0, 0); o.body.scale.set(1, 1, 1); }
      if (o.face) { gaze(o.face); look(o.face, (T + this.things.indexOf(o) * 0.77) % 4.6 < 0.12 ? 'shut' : 'open', 'smile'); }
    }
    this.kids.forEach((w, i) => restChild(w, T, i)); restChild(this.hero, T, 3);
    for (const s of this.hero.shoes) s.visible = false;
    for (const list of [this.lights, this.pools, this.stars, Object.values(this.digits), Object.values(this.words)]) for (const o of list) o.visible = false;
    this.riser.visible = this.step.visible = this.block.visible = false;
    // The things of one step slip away just before the next brings its own. (The three pairs of cups stay: the next step needs them.)
    this.hero.legs.forEach((leg, i) => { leg.position.x = (i ? 1 : -1) * HIP.x; });
    this.hero.trunk.position.y = LIFT;
    this.root.position.z = this.far;
    this.stay = act === 'cups' || act === 'bye' ? 1 : 1 - during(t, long - 0.38, long + 1, 0.3);

    if (act === 'apples') this.actCount(t, T, at, long, this.apples, [2, 3, 4]);
    else if (act === 'samosas') this.actCount(t, T, at, long, this.samosas, [4, 5, 6]);
    else this[`act${act[0].toUpperCase()}${act.slice(1)}`](t, T, at, long);
  },

  /* ------------------------------------------------------------ the acts -- */

  /** Someone comes in from the side to (x, z): `from` to `to` seconds. True when it has come. */
  come(who, x, z, side, t, from, to, size, y = TOP) {
    const u = clamp01((t - from) / (to - from));
    if (u <= 0) return false;
    const x0 = side * (1.48 * -z + 0.35), e = 1 - (1 - u) ** 1.5;
    const run = clamp01((1 - u) * 5), px = lerp(x0, x, e);
    this.put(who, px, y, z, size, lerp(facing(x, z), -side * 1.25, run));
    stride(who, Math.abs(px - x0), run);
    if (u < 1) look(who.face, 'open', 'laugh');
    return u >= 1;
  },
  wave(who, i, much, T) { if (much > 0.02) armPose(who, i, 0.42 + much * (1.75 + 0.27 * Math.sin(T * 9)), 0.15 * much); },
  clap(who, much, T) {
    if (much <= 0.02) return;
    const gap = 0.03 + 0.09 * Math.abs(Math.sin(T * 8));
    reach(who, 0, -gap, 0.44, 0.24, much); reach(who, 1, gap, 0.44, 0.24, much);
  },

  actHello(t, T, [said, finds, partner]) {
    const { hero } = this, cup = this.cups[1], saucer = this.saucers[1];
    const z = -1.85, S = 1.15, sx = 0.22, cx = 1.25;
    const here = this.come(hero, -0.98, z, -1, t, 0, 1.0, 1.0);
    const land = partner + 0.2, jump = land - 0.55;
    const joy = ramp(t, land, land + 0.25);
    if (here) {
      const hi = during(t, 0.95, said, 0.25);
      this.wave(hero, 0, hi, T);
      if (hi > 0.3) look(hero.face, 'open', 'laugh');
      const see = during(t, said, land + 0.2, 0.3);
      gaze(hero.face, see, -0.3 * see); hero.head.rotation.y = 0.45 * see;
      if (joy > 0) { this.clap(hero, joy, T); look(hero.face, 'happy', 'laugh'); hero.body.position.y = 0.05 * joy * Math.abs(Math.sin((t - land) * 5)); }
    }
    this.word('title', pop(t, said - 0.12));

    const a = clamp01((t - said + 0.1) / 0.6), b = clamp01((t - said - 0.2) / 0.6);
    const lie = ramp(t, jump, land - 0.05), tip = 1.02 * (1 - lie);
    if (a > 0) {
      const lean = during(t, finds, jump + 0.1, 0.2);
      const y = TOP + 0.37 * S * Math.sin(tip) + 0.35 * Math.sin(Math.PI * a) * (1 - lie) + 0.05 * lean * Math.abs(Math.sin((t - finds) * 6));
      this.put(saucer, lerp(3.4, sx, smooth(a)), y, z, S);
      saucer.body.rotation.x = tip;
      gaze(saucer.face, lean, 0);
      if (lie > 0.02) look(saucer.face, 'happy', 'laugh');
      if (lie > 0.97) saucer.face.group.visible = false; else saucer.face.group.visible = true;
      saucer.group.position.y += 0.1 * hump(t, land + 0.35, 0.45) ;
    }
    if (b > 0) {
      const j = clamp01((t - jump) / (land - jump)), lean = during(t, finds, jump, 0.2);
      const x = lerp(lerp(3.6, cx, smooth(b)), sx, smooth(j));
      const y = TOP + 0.4 * Math.sin(Math.PI * b) * (b < 1 ? 1 : 0) + 0.4 * Math.sin(Math.PI * j) + 0.034 * S * j + 0.1 * hump(t, land + 0.35, 0.45);
      this.put(cup, x, y, z, S);
      this.squash(cup, j >= 1 ? t - land : t - said - 0.8);
      gaze(cup.face, -lean, -0.4 * lean);
      cup.body.rotation.z = 0.1 * lean * Math.sin((t - finds) * 8) + 0.16 * Math.sin(Math.PI * j);
      if (j > 0) look(cup.face, 'happy', 'laugh');
      if (joy > 0) { const s = 0.5 + 0.5 * Math.sin((t - land) * 4); cup.body.rotation.z = 0.05 * Math.sin((t - land) * 4); cup.body.position.y = 0.02 * s; }
      if (j >= 1) this.light(0, sx, TOP + 0.42, z - 0.35, 2.0, joy * 0.7);
    }
    this.chime(t, land, sx, TOP + 0.55, z + 0.1, 0.72);
  },

  /** Where the row of cups stands: `k` 0 as three pairs, 1 moved up on the long step with room for a fourth. */
  cupPlace(i, k) {
    const three = [(i - 1) * 1.02, -1.92, 1.17], four = [[-1.21, -0.41, 0.39, 1.22][i], -2.2, 0.95];
    return three.map((v, n) => lerp(v, four[n], k));
  },

  actCups(t, T, at, long) {
    const every = at[6];
    for (let i = 0; i < 3; i += 1) {
      const [x, z, S] = this.cupPlace(i, 0), say = at[i * 2], land = Math.max(at[i * 2 + 1] + 0.08, say + 0.55);
      const again = ripple(t, every + 2.4, long - 1, i, 3);
      const hop = 0.1 * hump(t, land + 0.22, 0.4) + 0.14 * (hump(t, every, 0.45) + hump(t, every + 0.55, 0.45) + hump(t, every + 1.1, 0.45)) + 0.13 * again;
      this.put(this.saucers[i], x, TOP + hop, z, S * pop(t, i * 0.07 - 0.05, 0.3));
      this.saucers[i].face.group.visible = false;
      const cup = this.cups[i];
      const down = clamp01((t - land + 0.24) / 0.24), size = pop(t, say - 0.12, 0.28);
      const y = TOP + 0.034 * S + (0.42 + 0.35 * (1 - ramp(t, say - 0.12, say + 0.25)) + 0.02 * Math.sin(T * 5)) * (1 - down * down) + hop;
      this.put(cup, x, y, z, S * size);
      this.squash(cup, t - land);
      if (t < land) gaze(cup.face, 0, -1);
      else if (t < land + 0.9 || t > every - 0.05) look(cup.face, 'happy', 'laugh');
      this.digit(i + 1, x, TOP + 0.98 + hop * 0.6, z, 0.38, pop(t, land + 0.02, 0.28) * (1 + 0.3 * again));
    }
  },

  actOneMore(t, T, [four, three, oh, none, more], long) {
    const k = ramp(t, 0, 0.65), rise = k * smooth(this.stay), floor = lerp(TOP, STEP.top, rise);
    this.step.visible = rise > 0.01;
    this.step.position.y = (rise - 1) * (STEP.top - TOP + 0.01);
    const lift = during(t, three - 0.15, oh - 0.05, 0.25);
    const sad = during(t, oh, more - 0.1, 0.2), glad = ramp(t, more - 0.1, more + 0.3);
    const come = clamp01((t - Math.max(0.05, four - 0.5)) / 0.6);
    for (let i = 0; i < 4; i += 1) {
      const [x, z, S] = this.cupPlace(i, i < 3 ? k : 1), cup = this.cups[i];
      const mine = hump(t, Math.max(four + 0.12, 0.7) + i * 0.13, 0.36) * 0.1;
      if (i < 3) {
        const hop = 0.09 * hump(t, three + 0.12 + i * 0.16, 0.36), wide = S * lerp(1, 1.08, k), tip = 0.3 * lift;
        // At their own word the saucers tip up, so that a child sees three whole plates.
        this.put(this.saucers[i], x, floor + hop + 0.37 * wide * Math.sin(tip), z, wide);
        this.saucers[i].body.rotation.x = tip;
        this.saucers[i].face.group.visible = false;
        this.put(cup, x, floor + 0.034 * S + mine + 0.25 * lift, z, S);
        // The saucers are in the light; then the three cups look at the one that has none.
        const pool = this.pools[i];
        pool.visible = lift > 0.02;
        pool.position.set(x, floor + 0.006, z);
        pool.scale.set(1.3, 1, 1.3);
        pool.material.opacity = lift;
        if (lift > 0.3) gaze(cup.face, 0, -1);
        if (sad > 0.3) gaze(cup.face, 1, 0);
        if (glad > 0.5) { gaze(cup.face, 1, 0.5); }
        this.digit(i + 1, lerp((i - 1) * 1.02, x, k), floor + 0.98, z, 0.38, 1 - ramp(t, 0.05, 0.3));
      } else if (come > 0) {
        const up = 0.16 * ramp(t, oh, oh + 0.35) + 0.04 * glad + 0.02 * Math.sin(T * 3) * ramp(t, oh, oh + 0.35);
        const hop = 0.1 * glad * Math.abs(Math.sin((t - more) * 3.4)) * during(t, more, long - 1, 0.4);
        this.put(cup, lerp(3.4, x, smooth(come)), floor + 0.4 * Math.sin(Math.PI * come) * (come < 1 ? 1 : 0) + mine + up + hop, z, S * (1 + 0.1 * glad));
        const side = t < none + 0.15 ? 0 : t < none + 0.75 ? -1 : t < none + 1.35 ? 1 : 0;
        if (sad > 0.3) {
          look(cup.face, 'open', 'oh');
          gaze(cup.face, side, side ? 0 : -1);
        }
        const turn = 0.45 * (during(t, none + 0.7, none + 1.35, 0.2) - during(t, none + 0.1, none + 0.8, 0.2));
        cup.body.rotation.set((side ? 0.05 : 0.3) * sad, turn, 0.05 * sad * Math.sin(T * 2.5));
        if (glad > 0.5) look(cup.face, (T % 3.4) < 0.12 ? 'shut' : 'open', 'laugh');
        this.light(4, x, floor + 0.34 + up + hop, z - 0.3, 1.7, glad);
      }
    }
    // 4 over the middle of the four cups, higher than any of them; 3 close under the middle one of the three saucers.
    this.digit(4, 0, floor + 1.09, -2.2, 0.4, pop(t, four, 0.3) * (1 + 0.12 * hump(t, four + 0.35, 0.4)));
    this.digit(3, -0.41 * (1.6 / 2.2), TOP + 0.2, -1.6, 0.3, pop(t, three, 0.3) * (1 + 0.12 * hump(t, three + 0.4, 0.4)));
    this.word('more', pop(t, more - 0.1) * (1 + 0.06 * hump(t, more + 0.4, 0.5)), WORD.y + 0.45);
  },

  actChairs(t, T, at, long) {
    const every = at[6], z = -2.12, S = 0.92;
    for (let i = 0; i < 3; i += 1) {
      const x = (i - 1) * 1.04, say = at[i * 2], kid = this.kids[i], side = i ? 1 : -1;
      this.put(this.chairs[i], x, TOP, z, 1.05 * pop(t, i * 0.07 - 0.05, 0.3));
      const there = Math.max(0.72, say + 0.22), land = Math.max(there + 0.4, at[i * 2 + 1] + 0.15), from = Math.max(0, say - 0.6);
      if (!this.come(kid, x, z + 0.42, side, t, from, there, S)) continue;
      const s = clamp01((t - land + 0.32) / 0.32), up = SEAT * 1.05 - BOTTOM * S;
      const again = ripple(t, every + 2.5, long - 1, i, 3);
      this.put(kid, x, TOP + smooth(s) * up + 0.12 * Math.sin(Math.PI * s) + 0.05 * again, lerp(z + 0.42, z + 0.03, smooth(s)), S);
      const swing = s >= 1 ? 0.3 * Math.sin((t - land) * 5.5) : 0;
      kid.legs[0].rotation.x = -0.25 * s + swing; kid.legs[1].rotation.x = -0.25 * s - swing;
      kid.lap.visible = s > 0.5;
      kid.legs[0].position.z = kid.legs[1].position.z = 0.19 * s;
      if (t > land - 0.1 && t < land + 0.8) look(kid.face, 'happy', 'laugh');
      const all = during(t, every, every + 2.3, 0.25);
      this.wave(kid, i === 0 ? 0 : 1, all, T + i * 0.2);
      if (all > 0.3) look(kid.face, 'open', 'laugh');
      if (again > 0.1) { armPose(kid, 0, 0.42 + 1.9 * again, 0.1); armPose(kid, 1, 0.42 + 1.9 * again, 0.1); look(kid.face, 'happy', 'laugh'); }
      this.digit(i + 1, x, TOP + 1.5 + 0.05 * again, z, 0.36, pop(t, land + 0.02, 0.28) * (1 + 0.3 * again));
    }
  },

  actNests(t, T, at, long) {
    const every = at[6], z = -2.08, S = 1.18;
    for (let i = 0; i < 3; i += 1) {
      const x = (i - 1) * 1.04, say = at[i * 2], bird = this.birds[i], side = i ? 1 : -1;
      const nest = this.put(this.nests[i], x, TOP, z, S * pop(t, i * 0.07 - 0.05, 0.3));
      const there = Math.max(0.65, say + 0.25), land = Math.max(there + 0.4, at[i * 2 + 1] + 0.18), from = Math.max(0, say - 0.55);
      const u = clamp01((t - from) / (there - from));
      if (u <= 0) continue;
      const down = smooth((t - land + 0.4) / 0.4), e = 1 - (1 - u) ** 1.6;
      const seat = TOP + NEST_SEAT * S, all = during(t, every, every + 2.2, 0.2), again = ripple(t, every + 2.4, long - 1, i, 3);
      const fly = 1 - ramp(t, land - 0.05, land + 0.15);
      const bob = 0.05 * all * Math.abs(Math.sin((t - every) * 6)) + 0.13 * again;
      const px = lerp(side * 3.3, x, e);
      const y = seat + 0.42 * (1 - down) + 0.35 * (1 - e) * Math.cos(u * 5) + 0.03 * fly * Math.sin(T * 9) + bob;
      this.put(bird, px, y, z + 0.01, S * 1.02, lerp(facing(x, z), -side * 1.1, clamp01((1 - u) * 4)));
      this.squash(nest, t - land); this.squash(bird, t - land);
      poseBird(bird, T, Math.max(fly, again * 0.7), all * Math.max(0, Math.sin((t - every) * 11 + i * 1.3)) + again);
      bird.body.rotation.z = 0.06 * all * Math.sin((t - every) * 6 + i);
      if (t > land && t < land + 0.9) look(bird.face, 'happy');
      if (fly > 0.5 && u >= 1) gaze(bird.face, 0, -1);
      if (again > 0.1) look(bird.face, 'happy');
      this.digit(i + 1, x, TOP + 1.42 + bob * 0.5, z, 0.36, pop(t, land + 0.02, 0.28) * (1 + 0.3 * again));
    }
  },

  actBones(t, T, at, long) {
    const every = at[6], z = -2.1, S = 1.08;
    for (let i = 0; i < 3; i += 1) {
      const x = (i - 1) * 1.04, say = at[i * 2], dog = this.dogs[i], side = i ? 1 : -1;
      const there = Math.max(0.7, say + 0.25), from = Math.max(0, say - 0.65);
      const u = clamp01((t - from) / (there - from));
      if (u <= 0) continue;
      const land = Math.max(there + 0.35, at[i * 2 + 1] + 0.1), dip = land + 0.18, got = dip + 0.32;
      const e = 1 - (1 - u) ** 1.45, x0 = side * 3.35, px = lerp(x0, x, e), run = clamp01((1 - u) * 4);
      const all = during(t, every, every + 2.4, 0.2), again = ripple(t, every + 2.6, long - 1, i, 3);
      const turn = [0.3, 0.16, -0.3][i];
      const hop = 0.11 * hump(t, got + 0.12, 0.36) + 0.07 * all * Math.abs(Math.sin((t - every) * 5.5)) + 0.13 * again;
      this.put(dog, px, TOP + hop, z, S, lerp(facing(x, z) + turn, -side * 1.35, run));
      const nod = hump(t, dip, 0.62);
      const wag = Math.max(during(t, got, got + 1.3, 0.2), all, again, t > got ? 0.25 : 0);
      poseDog(dog, T, { sit: ramp(t, there - 0.12, there + 0.2), gait: Math.abs(px - x0) * 9, much: run, wag, nod });
      if (t > there && t < dip) gaze(dog.face, 0, t < land ? 0.8 : -1);
      if (t > got - 0.1 && (t < got + 1.1 || all > 0.3 || again > 0.1)) look(dog.face, 'happy', 'smile');
      if (u < 1) look(dog.face, 'open', 'laugh');

      /* The bone: down in front of the dog at its word, then up into its mouth. */
      const fall = clamp01((t - land + 0.34) / 0.34);
      if (fall > 0) {
        const bone = this.bones[i], a = dog.group.rotation.y;
        const bx = x + 0.38 * Math.sin(a), bz = z + 0.38 * Math.cos(a), by = TOP + 0.115 + 1.25 * (1 - fall * fall) + 0.07 * hump(t, land, 0.18);
        dog.group.updateMatrixWorld(true);
        V.copy(dog.mouth); dog.head.localToWorld(V); this.root.worldToLocal(V);
        const m = smooth((t - got + 0.12) / 0.14);
        // The bone fills the mouth: no smile line above it.
        if (m > 0.5) dog.face.smile.visible = false;
        this.put(bone, lerp(bx, V.x, m), lerp(by, V.y, m), lerp(bz, V.z, m), S * 1.02 * Math.min(1, fall * 6), a);
        bone.body.rotation.z = 0.05 * m * wag * Math.sin(T * 7.5);
      }
      this.digit(i + 1, x, TOP + 1.37 + hop * 0.5, z, 0.36, pop(t, got, 0.28) * (1 + 0.3 * again));
    }
  },

  /** Count a row, then find its number among three cards. */
  actCount(t, T, at, long, row, cards) {
    const n = row.length, [all, which, here, number] = at.slice(n), five = n === 5;
    const z0 = -1.85, z1 = -2.12, S0 = five ? 1.07 : 1.18, S1 = five ? 1.13 : 1.1;
    const wide0 = five ? 0.65 : 0.95, wide1 = five ? 0.665 : 0.8, left = five ? -1.75 : -1.3, spot = five ? 1.69 : 1.2;
    const k = ramp(t, which - 0.35, which + 0.25), z = lerp(z0, z1, k), S = lerp(S0, S1, k);
    const home = here + 0.62, glad = ramp(t, home, home + 0.25);
    row.forEach((o, i) => {
      const x = lerp((i - (n - 1) / 2) * wide0, left + i * wide1, k);
      const mine = hump(t, at[i] - 0.06, 0.42), together = during(t, all, which - 0.2, 0.2);
      const again = ripple(t, number + 1.5, long - 1, i, n);
      const cheer = during(t, home, number + 1.2, 0.2) * Math.abs(Math.sin((t - home) * 4.6));
      const y = TOP + 0.17 * mine + 0.08 * together * Math.abs(Math.sin((t - all) * 5.5)) + 0.07 * cheer + 0.14 * again;
      this.put(o, x, y, z, S * pop(t, i * 0.06 - 0.03, 0.3));
      o.body.rotation.z = 0.06 * during(t, 0.4, at[0] - 0.2, 0.2) * Math.sin(T * 7 + i);
      if (mine > 0.05 || together > 0.3 || again > 0.1) look(o.face, 'happy', 'laugh');
      else if (t > which && t < here) gaze(o.face, 0.2, 1);
      else if (glad > 0.3) { look(o.face, 'open', 'laugh'); gaze(o.face, 0.8, 0.2); }
      this.light(i, x, TOP + 0.3 * S, z - 0.32, five ? 1.05 : 1.35, together);
      const gone = 1 - ramp(t, which - 0.4, which - 0.15), back = again;
      const size = Math.max(pop(t, at[i] - 0.04, 0.26) * gone * (1 + 0.15 * mine), back > 0 ? Math.min(1, back * 1.6) : 0);
      this.digit(i + 1, x, TOP + (five ? 0.98 : 0.98) * (S / S0) + 0.06 * mine + 0.08 * again, z, five ? 0.32 : 0.38, size);
    });

    /* The three cards stand on the high step behind; the right one comes forward. */
    const rise = ramp(t, which - 0.45, which - 0.05) * (1 - ramp(t, home + 0.1, home + 0.6));
    this.riser.visible = rise > 0.01;
    this.riser.position.y = (rise - 1) * (RISER.top - TOP + 0.01);
    cards.forEach((c, i) => {
      const card = this.cards[c], bx = (i - 1) * 0.86, ask = during(t, which + 0.15, here - 0.1, 0.2);
      const size = pop(t, which - 0.12 + i * 0.1, 0.3) * 0.66, tilt = 0.09 * ask * Math.sin((t - which) * 9 + i * 1.6);
      if (c === n) {
        const j = clamp01((t - here + 0.02) / 0.62), s = smooth(j);
        const again = ripple(t, number + 1.5, long - 1, n - 1, n);
        const hop = 0.12 * hump(t, number + 0.02, 0.45) + 0.05 * again;
        this.put(card, lerp(bx, spot, s), lerp(TOP + rise * (RISER.top - TOP), TOP, s) + (five ? 0.62 : 0.32) * Math.sin(Math.PI * j) + hop, lerp(-2.7, z1 + 0.06, s), lerp(size, five ? 0.8 : 0.98, s));
        this.light(5, spot, TOP + 0.5, z1 - 0.15, 1.7, 0.85 * glad);
      } else this.put(card, bx, TOP + rise * (RISER.top - TOP), -2.7, size * (1 - ramp(t, here + 0.1, here + 0.45)));
      card.group.rotation.z = tilt * (t < here ? 1 : 0);
    });
    if (glad > 0) this.chime(t, home, spot, TOP + 0.75, z1 + 0.2, 0.75);
  },

  actBye(t, T, [well, count, match, shoes, foot]) {
    const { hero } = this, z = -2.12, clear = shoes - 0.65;
    /* First the child claps, and the three cups find their saucers again. */
    const here = this.come(hero, -1.12, z, -1, t, 0, 0.85, 1.25);
    for (let i = 0; i < 3; i += 1) {
      const x = -0.08 + i * 0.8, S = 0.95, out = 1 - ramp(t, clear, clear + 0.35);
      const say = count + 0.05 + i * 0.27, land = Math.max(match + 0.45 + i * 0.5, say + 0.6);
      if (out <= 0) break;
      const hop = 0.1 * hump(t, land + 0.12, 0.36) + 0.1 * hump(t, land + (2 - i) * 0.5 + 0.45, 0.4);
      this.put(this.saucers[i], x, TOP + hop, z, S * out * pop(t, well + 0.35 + i * 0.08, 0.3));
      this.saucers[i].face.group.visible = false;
      const down = clamp01((t - land + 0.24) / 0.24), cup = this.cups[i];
      this.put(cup, x, TOP + 0.034 * S + (0.4 + 0.12 * hump(t, say, 0.35)) * (1 - down * down) + hop, z, S * out * pop(t, say - 0.05, 0.26));
      this.squash(cup, t - land);
      if (t > land) look(cup.face, 'happy', 'laugh'); else gaze(cup.face, 0, -1);
      this.digit(i + 1, x, TOP + 0.83 + hop * 0.6, z, 0.32, pop(t, land + 0.02, 0.26) * out);
    }
    if (!here) return;
    const claps = during(t, 0.85, count + 0.1, 0.2);
    this.clap(hero, claps, T);
    if (claps > 0.3) look(hero.face, 'happy', 'laugh');
    const see = during(t, count, clear, 0.25);
    gaze(hero.face, see, -0.2 * see); hero.head.rotation.y = 0.4 * see;

    /* Then the block comes up in the middle, the whole stand comes nearer, and the two bare feet get their shoes. */
    const go = clamp01((t - clear) / 0.75), S = lerp(1.25, 1.38, smooth(go)), zb = z;
    const BLOCK = 0.25, high = BLOCK * ramp(t, clear, clear + 0.4);
    if (go <= 0) return;
    this.block.visible = true;
    this.block.position.set(0, TOP - 0.01 - BLOCK + high, zb);
    // It grows wide enough for two big shoes only when the cups have gone.
    const broad = ramp(go, 0.45, 1);
    this.block.scale.set(lerp(1, 1.8, broad), BLOCK / 0.2, lerp(1, 1.12, broad));
    this.root.position.z = this.far + SHOE.near * ramp(t, clear, clear + 0.95);
    const apart = ramp(go, 0.7, 1);
    hero.trunk.position.y = LIFT + SHOE.legs * apart;
    const x = lerp(-1.12, 0, smooth(go)), walk = go < 1 ? 4 * go * (1 - go) : 0;
    const base = TOP + high * ramp(go, 0.35, 0.65) + (go < 1 ? 0.06 * Math.sin(Math.PI * clamp01((go - 0.3) / 0.45)) : 0);
    const on = [foot + 1.0, foot + 0.35];
    const stamp = on[0] + 0.45, stamps = during(t, stamp, stamp + 1.9, 0.15), hi = ramp(t, stamp + 1.9, stamp + 2.2);
    this.put(hero, x, base, zb, S, lerp(0, 1.1, walk));
    if (walk > 0.05) stride(hero, x + 1.12, walk);

    const down = during(t, clear + 0.8, stamp - 0.05, 0.3);
    hero.head.rotation.x = 0.42 * down;
    if (down > 0.4) { gaze(hero.face, 0, -1); armPose(hero, 0, 0.42 + 0.4 * down, 0.2 * down); armPose(hero, 1, 0.42 + 0.4 * down, 0.2 * down); }
    // Wiggling its toes while it looks at them.
    const toes = during(t, clear + 0.85, foot, 0.2);
    [0, 1].forEach((i) => {
      const leg = hero.legs[i], s = i ? 1 : -1;
      const lift = during(t, on[i] - 0.42, on[i] + 0.12, 0.2), beat = Math.max(0, Math.sin((t - stamp) * 8.4 + (i ? 0 : Math.PI))) * stamps;
      leg.rotation.x = -0.4 * lift - 0.5 * beat;
      leg.position.x = s * lerp(HIP.x, SHOE.hip, apart);
      leg.rotation.z = s * (SHOE.splay * apart + 0.09 * toes * Math.max(0, Math.sin(T * 6 + i * 1.5)));
      hero.shoes[i].visible = t >= on[i];
      hero.shoes[i].scale.setScalar(SHOE.on);
      hero.shoes[i].rotation.z = -leg.rotation.z;
      if (t >= on[i]) return;
      const come = clamp01((t - shoes - 0.05 - (1 - i) * 0.2) / 0.6);
      if (come <= 0) return;
      // Beside its own foot, then onto it.
      const j = smooth((t - on[i] + 0.4) / 0.4), away = s * SHOE.away;
      const a = leg.rotation.x, fx = x + (leg.position.x + LEG * Math.sin(leg.rotation.z)) * S, fy = base + (HIP.y - LEG * Math.cos(a)) * S, fz = zb - LEG * Math.sin(a) * S;
      const wx = lerp(s * 2.6, away, smooth(come)), wy = TOP + BLOCK + (come < 1 ? 0.22 * Math.abs(Math.sin(come * Math.PI * 2)) : 0);
      this.put(this.shoes[i], lerp(wx, fx, j), lerp(wy, fy, j) + 0.06 * Math.sin(Math.PI * j), lerp(zb + 0.02, fz, j), S * lerp(SHOE.beside, SHOE.on, j), s * 0.3 * (1 - j));
      this.shoes[i].group.rotation.x = a * j;
    });
    if (stamps > 0.2) { look(hero.face, 'happy', 'laugh'); hero.body.position.y = 0.02 * Math.abs(Math.sin((t - stamp) * 8.4)); armPose(hero, 0, 0.9 * stamps + 0.42, 0.1); armPose(hero, 1, 0.9 * stamps + 0.42, 0.1); }
    if (hi > 0) { this.wave(hero, 0, hi, T); look(hero.face, (T % 3.1) < 0.12 ? 'shut' : 'open', 'laugh'); hero.body.position.y = 0.03 * hi * Math.abs(Math.sin(T * 4)); }
    this.chime(t, on[0] + 0.1, 0, TOP + 0.75, zb - 0.45, 1.25);
  },

  remove() { this.el.removeObject3D('mesh'); },
});
