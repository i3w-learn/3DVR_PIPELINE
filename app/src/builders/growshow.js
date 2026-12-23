/**
 * "How a plant grows", played in one place in front of the child
 * (tools/build/germination.js; its things are made in growthings.js).
 *
 *   growshow   one seed in one bed of soil that is cut open towards the child,
 *              a girl who sows it and waters it, a watering can, a sun, and
 *              the seed's whole life: root, shoot, two leaves, a grown plant
 *
 * Every line is acted at its word. The voice speaks four languages and each
 * clip has its own pace, so `WHEN` holds, for each language, the second of
 * the step each word is said at (read off the clips with loudness.py).
 *
 *   1 hello    she waves with a big seed in her hand; at "seed" it shines, at
 *              "plant" a pale picture of the grown plant stands over the soil
 *   2 sow      the seed comes close with its name; she makes a hole, it drops
 *              in, she pats the soil over it; the can pours, the soil goes dark
 *   3 root     the seed drinks in two gulps, wakes and swells, its coat splits;
 *              a white root comes out and grows down
 *   4 shoot    a pale shoot, bent over, climbs through the soil, breaks out,
 *              pushes the crumbs aside and stands up straight
 *   5 leaves   two leaves open, one and then the other; the seedling bounces
 *   6 grow     the sun comes out, the can pours, and the stem climbs, leaves
 *              open pair by pair, roots spread, a flower opens
 *   7 all      four small pictures light one after another; she holds out a
 *              seed to the class
 *
 * Each step begins as the one before it ended. Everything is worked out from
 * the seconds into the step (lesson-seconds.js), so Pause holds it and every
 * headset shows the same moment.
 *
 * The solid words and their Hindi cards are the lesson's own objects; this
 * component only lets each come up when its word is spoken (`names`: which
 * word belongs to which step).
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import {
  LIFE, Plant, armPose, armTo, bell, clear, during, flatSkin, gaze, handAt, join, look, makeCan, makeChild, makeSeed, makeSun, mix, move, pop, quiet, ramp, sheet, skin, smooth, spotPicture,
} from './growthings.js';

/** For each step, the second each of its words is said at, in each language. */
const WHEN = {
  en: [
    { seed: 2.5, plant: 3.8 },
    { name: 0.75, sow: 1.8, water: 3.85 },
    { drink: 0.75, swell: 1.7, root: 3.1, down: 4.4 },
    { shoot: 1.15, up: 1.6, peep: 2.7 },
    { a: 0.95, b: 1.5, name: 3.4 },
    { sun: 0.6, water: 1.35, grow: 2.2, big: 3.3 },
    { story: [0.45, 0.9, 1.35, 1.8], word: 2.85, try: 4.1 },
  ],
  hi: [
    { seed: 2.65, plant: 3.15 },
    { name: 0.5, sow: 1.75, water: 3.7 },
    { drink: 0.65, swell: 1.65, root: 3.8, down: 4.5 },
    { shoot: 1.0, up: 1.6, peep: 3.8 },
    { a: 1.95, b: 2.45, name: 4.0 },
    { sun: 0.3, water: 0.85, grow: 1.8, big: 2.1 },
    { story: [0.3, 0.75, 1.1, 1.5], word: 2.2, try: 4.1 },
  ],
  mr: [
    { seed: 2.9, plant: 3.45 },
    { name: 0.45, sow: 1.75, water: 3.7 },
    { drink: 0.6, swell: 1.3, root: 3.5, down: 5.15 },
    { shoot: 1.0, up: 1.6, peep: 3.75 },
    { a: 1.95, b: 2.35, name: 3.8 },
    { sun: 0.2, water: 0.95, grow: 2.1, big: 2.5 },
    { story: [0.2, 0.6, 0.95, 1.35], word: 1.95, try: 4.2 },
  ],
  or: [
    { seed: 3.6, plant: 4.2 },
    { name: 0.95, sow: 2.2, water: 4.2 },
    { drink: 0.9, swell: 1.8, root: 4.45, down: 5.45 },
    { shoot: 1.35, up: 1.95, peep: 3.65 },
    { a: 1.85, b: 2.3, name: 3.9 },
    { sun: 0.3, water: 1.25, grow: 2.1, big: 2.7 },
    { story: [0.3, 0.75, 1.2, 1.6], word: 2.1, try: 4.45 },
  ],
};

/** The language the class is hearing: the folder of the clip that is playing, or the page's own. */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  const lang = /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang;
  return WHEN[lang] ? lang : 'en';
}

/* All places: metres from the ground line right over the seed; +x the child's right, +z towards them. */
const HOME = -0.87;                      // where the girl stands
const BY_HOLE = -0.6;                  // and where she kneels to sow
const GIRL_Z = -0.35;
const GIRL = 1.12;                       // her size: 1 is 1.05 m
const REST = { x: -1.15, y: 0.13, z: -0.2 };  // the can on the turf
const POUR = { x: -0.45, y: 0.46, z: -0.08 };   // the can in her hand
const CLOSE = { x: 0.43, y: 0.2, z: 0.71, size: 1.45 };  // the seed held up to the class
const LIE = LIFE.seed;
/** How big the seed is once it has drunk. */
const FAT = 1.26;
/** How much root there is as each step ends. */
const ROOT = { first: 0.36, three: 0.77, four: 0.82, five: 0.87 };
const CARD = { wide: 0.3, up: 0.33, under: 0.36, gap: 0.035, x: 0.43, y: -0.53, z: 0.12 };

const DROPS = 54;

AFRAME.registerComponent('growshow', {
  schema: {
    page: { type: 'color', default: '#cfe6f7' },
    earth: { type: 'color', default: '#96592e' },
    /** The words, by step: "2 Seed, 3 Root, …": the objects wordSeed and hindiSeed come up on step 2. */
    names: { type: 'string', default: '' },
    /** Where the sun stands, from the ground line over the seed. */
    sunAt: { type: 'vec2', default: { x: 1.1, y: 0.95 } },
  },

  init() {
    const { page, earth } = this.data;
    const all = new THREE.Group();
    this.names = this.data.names.split(',').map((one) => one.trim().split(/\s+/)).filter((one) => one.length === 2).map(([step, key]) => ({ step: Number(step), key }));

    this.plant = new Plant({ page, earth });
    all.add(this.plant.group);
    // The pale picture of what the seed will be.
    this.ghost = new Plant({ page, earth, roots: false });
    this.ghost.group.position.z = -0.55;
    all.add(this.ghost.group);
    this.ghost.set({ long: LIFE.grown, open: [1, 1], bloom: 1, pale: 0.6 });

    this.seed = makeSeed();
    all.add(this.seed.group);
    this.girl = makeChild(GIRL);
    this.girl.group.position.set(HOME, 0, GIRL_Z);
    all.add(this.girl.group);
    this.can = makeCan(0.24);
    all.add(this.can.group);
    const { x, y } = this.data.sunAt;
    this.sun = makeSun(0.15, [[0.3 - x, 0.3 - y], [0.27 - x, 0.52 - y], [0.2 - x, 0.74 - y]]);
    this.sun.group.position.set(x, y, -0.12);
    all.add(this.sun.group);

    const spot = spotPicture();
    const patch = (color, w, h, z, order = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: spot, color, transparent: true, opacity: 0, depthWrite: false }));
      m.position.z = z; m.renderOrder = order;
      all.add(m);
      return m;
    };
    // Wet soil: a dark patch that spreads down from the top of the cut. Its upper half would lie over the page, so it is cut at the ground line.
    this.wet = patch('#4a2410', 1.15, 1.5, -0.034);
    {
      const g = this.wet.geometry, p = g.getAttribute('position'), uv = g.getAttribute('uv');
      for (let i = 0; i < 4; i += 1) if (p.getY(i) > 0) { p.setY(i, 0); uv.setY(i, 0.5); }
    }
    this.shine = patch('#fff2a8', 0.75, 0.62, 0, -1);
    this.warm = patch('#fff0a0', 1.5, 1.5, -0.2, -2);

    // The hole she makes: a dark pocket in the cut, open at the ground line; and the loose soil that fills it.
    const pocket = (color, light) => new THREE.Mesh(sheet(16, 40,
      (u, v, p) => { const half = 0.215 * Math.pow(Math.max(0, 1 - Math.pow(v, 3.2)), 0.5) * (1 + 0.04 * Math.sin(v * 17)); p.set((u * 2 - 1) * half, -v * 0.5, 0); },
      (u, v, c) => c.set(color).multiplyScalar(light(u, v))), skin(1));
    this.hole = pocket('#4b2811', (u, v) => 0.8 + 0.35 * v);
    this.fill = pocket('#ffffff', () => 1);
    {
      // The loose soil is the colour of the cut round it at every depth, so that a filled hole is soil again.
      const c = this.fill.geometry.getAttribute('color'), p = this.fill.geometry.getAttribute('position');
      const full = new THREE.Color(earth), dark = full.clone().multiplyScalar(0.55), one = new THREE.Color();
      for (let i = 0; i < p.count; i += 1) { one.copy(dark).lerp(full, smooth(-p.getY(i) / 0.2)); c.setXYZ(i, one.r, one.g, one.b); }
    }
    this.hole.position.z = -0.03; this.fill.position.z = -0.026;
    all.add(this.hole, this.fill);
    // The little heap over the seed, in crumbs, which the shoot pushes aside.
    this.crumbs = [];
    const brown = ['#7d4522', '#8f5229', '#6e3c1c', '#86491f'];
    for (let i = 0; i < 13; i += 1) {
      const u = (i / 12) * 2 - 1, r = 0.028 + 0.018 * (1 - Math.abs(u)) + 0.006 * Math.sin(i * 5.1);
      const m = new THREE.Mesh(join([{ geometry: new THREE.DodecahedronGeometry(r, 1), color: brown[i % 4], shade: [0.8, 1.15] }]), skin(1));
      const row = i % 3 === 1 ? 1 : 0;
      all.add(m);
      this.crumbs.push({ m, x: u * 0.2, y: 0.004 + 0.034 * (1 - u * u) + row * 0.012, z: -0.022 + 0.012 * row, side: u === 0 ? 1 : Math.sign(u), near: 1 - Math.abs(u), turn: i });
    }

    // Every drop of water there is.
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.019, 10, 8), new THREE.MeshStandardMaterial({ color: '#3d9cf5', emissive: '#1b6fd0', emissiveIntensity: 0.5, roughness: 0.25 }), DROPS);
    this.drops.frustumCulled = false;
    all.add(this.drops);

    // A second seed, for the class to sow.
    this.gift = makeSeed();
    this.gift.face.look('asleep', 'smile'); this.gift.split(0);
    all.add(this.gift.group);

    this.cards = [0, 1, 2, 3].map((i) => this.makeCard(i, all));

    this.el.setObject3D('mesh', quiet(all));
    this.matrix = new THREE.Matrix4(); this.hand = new THREE.Vector3(); this.rose = new THREE.Vector3();
    this.tick();
  },

  /** One small picture of the story: a pale card with soil in it, and the plant as it was then. */
  makeCard(i, all) {
    const { page, earth } = this.data, { wide: w, up, under } = CARD;
    const card = new THREE.Group();
    const board = (grow, low, high, z, color, r = 0.035) => {
      const s = new THREE.Shape(), a = w / 2 + grow;
      s.moveTo(-a + r, low); s.lineTo(a - r, low); s.absarc(a - r, low + r, r, -Math.PI / 2, 0, false);
      s.lineTo(a, high - r); s.absarc(a - r, high - r, r, 0, Math.PI / 2, false);
      s.lineTo(-a + r, high); s.absarc(-a + r, high - r, r, Math.PI / 2, Math.PI, false);
      s.lineTo(-a, low + r); s.absarc(-a + r, low + r, r, Math.PI, Math.PI * 1.5, false);
      return { geometry: new THREE.ShapeGeometry(s, 6), matrix: move(0, 0, z), color };
    };
    const paper = flatSkin();
    card.add(new THREE.Mesh(join([board(0.012, -under - 0.012, up + 0.012, 0, '#ffffff', 0.045), board(0, -under, up, 0.003, page), board(0, -under, 0, 0.006, earth, 0.03)]), paper));
    const rim = new THREE.Mesh(join([board(0.026, -under - 0.026, up + 0.026, -0.003, '#ffd23a', 0.055)]), flatSkin({ transparent: true, opacity: 0 }));
    card.add(rim);
    const plant = new Plant({ page, earth });
    const size = [0.72, 0.52, 0.375, 0.29][i], lift = [0.06, 0.05, 0.0, -0.01][i];
    plant.group.scale.setScalar(size); plant.group.position.set(0, lift, 0.03);
    const state = [{ root: 0 }, { root: 0.62 }, { root: 0.74, long: LIFE.seedling, open: [1, 1] }, { root: 1, long: LIFE.grown, open: [1, 1], bloom: 1 }][i];
    plant.set(state);
    card.add(plant.group);
    let seed = null;
    if (i < 3) {
      seed = makeSeed();
      seed.group.scale.setScalar(size * (i ? FAT : 1.05)); seed.group.position.set(0, lift + LIE * size, 0.05);
      seed.face.look(i ? 'awake' : 'asleep', 'smile'); seed.split(i ? 1 : 0);
      card.add(seed.group);
    }
    card.position.set(CARD.x + w / 2 + i * (w + CARD.gap), CARD.y, CARD.z);
    all.add(card);
    return { card, rim, home: card.position.clone() };
  },

  /** The second each word of this step is said at. */
  when(step) { return WHEN[spoken()][Math.min(6, Math.max(0, step - 1))]; },

  tick() {
    const step = Math.min(7, Math.max(1, stepNumber())), t = stepSeconds(), k = this.when(step);
    const girl = this.girl, seed = this.seed;

    /** What everything is doing: each step writes over what it changes. */
    const s = {
      root: 0, long: 0, bend: 0, open: [0, 0], bloom: 0, lit: 0, flap: 0.02 * Math.sin(t * 2), hop: 1, sway: 0.012 * Math.sin(t * 1.4),
      wet: 0, hole: 0, fill: 0, heap: 0, part: 0, ghost: 0, sun: 0, beams: 0, glow: 0, split: 0,
      seed: { x: 0, y: LIE, z: 0.035, size: 1, tall: 1, turn: 0, eyes: 'asleep', mouth: 'smile', hand: false },
      can: { held: 0, tip: 0, pour: null }, gulp: null,
      x: HOME, hopUp: 0, down: 0, lean: 0, turn: 0, nod: 0, tilt: 0, eyes: 'open', mouth: 'smile', side: 0, up: 0,
    };
    // Her arms, unless a step says otherwise: down, moving a little as she breathes.
    let left = () => armPose(girl, 0, 0.3 + 0.03 * Math.sin(t * 1.7)), right = () => armPose(girl, 1, 0.3 + 0.03 * Math.sin(t * 1.7 + 1));
    const hold = 1.85;                                     // her arm, held out with a seed on it
    const wave = (from, to) => { const w = during(t, from, to, 0.3); return () => armPose(girl, 0, mix(0.3, 2.45 + 0.3 * Math.sin(t * 9), w), 0.15 * w); };
    const clap = (w, i) => () => { armPose(girl, i, 0.3); if (w > 0) armTo(girl, i, s.x + (i ? 1 : -1) * (0.035 + 0.05 * Math.abs(Math.sin(t * 8))), 0.58 + s.hopUp, GIRL_Z + 0.34, w); };
    const later = step > 2;
    if (later) Object.assign(s, { wet: 1, fill: 1, heap: 1 });

    if (step === 1) {
      const shine = during(t, k.seed - 0.1, k.seed + 1.5, 0.3);
      const show = during(t, k.plant - 0.15, k.plant + 2.9, 0.5);
      s.seed.hand = true; s.seed.size = 1 + 0.16 * shine * (1 + 0.25 * Math.sin(t * 6)); s.glow = shine;
      s.ghost = show;
      left = wave(0.25, 1.7);
      right = () => armPose(girl, 1, hold + 0.18 * shine);
      s.hopUp = 0.05 * Math.abs(Math.sin(t * 5)) * during(t, 0.3, 1.6, 0.2);
      s.mouth = t < 1.9 || show > 0.3 ? 'laugh' : 'smile';
      s.side = Math.max(shine, show) ; s.up = 0.25 * show; s.turn = 0.28 * Math.max(shine, show); s.tilt = -0.06 * show;
    }

    if (step === 2) {
      // The seed: out of her hand to the class; back over the hole; in.
      const out = ramp(t, 0.05, Math.max(0.6, k.name + 0.1)), back = ramp(t, k.sow - 0.25, k.sow + 0.42), fall = Math.min(1, Math.max(0, (t - k.sow - 0.45) / 0.32));
      const over = 0.2;
      s.seed.from = 1 - out;                               // how much it is still in her hand
      Object.assign(s.seed, { hand: out < 1, x: mix(CLOSE.x, 0, back), y: mix(CLOSE.y, over, back) + 0.16 * Math.sin(Math.PI * back), z: mix(CLOSE.z, 0.035, back), size: mix(1, CLOSE.size, out) + (1 - CLOSE.size) * back });
      s.seed.y = mix(s.seed.y, LIE, fall * fall);
      s.seed.turn = 0.05 * Math.sin(t * 2.2) * out * (1 - back);
      s.glow = 0.5 * during(t, k.name - 0.1, k.sow - 0.3, 0.3);
      // She goes to the place and kneels, makes the hole, lets it in, pats the soil over, and gets up.
      const go = ramp(t, k.sow - 1.15, k.sow - 0.5), kneel = ramp(t, k.sow - 0.75, k.sow - 0.35), rise = ramp(t, k.sow + 1.3, k.sow + 1.55);
      const home = ramp(t, k.sow + 1.35, k.sow + 1.8), dn = kneel * (1 - rise);
      s.x = mix(HOME, BY_HOLE, go) + (HOME - BY_HOLE) * home;
      s.hopUp = 0.05 * Math.abs(Math.sin(t * 9)) * (bell(t, k.sow - 1.15, k.sow - 0.5) + bell(t, k.sow + 1.35, k.sow + 1.8));
      s.down = 0.32 * dn; s.lean = -0.1 * dn; s.tilt = -0.08 * dn;
      s.hole = ramp(t, k.sow - 0.4, k.sow + 0.2); s.fill = ramp(t, k.sow + 0.75, k.sow + 1.25); s.heap = ramp(t, k.sow + 0.8, k.sow + 1.2);
      const dig = during(t, k.sow - 0.45, k.sow + 0.3, 0.12), pat = during(t, k.sow + 0.75, k.sow + 1.32, 0.12);
      right = () => {
        armPose(girl, 1, mix(hold, 0.4, out), 0);
        if (dn > 0) armTo(girl, 1, -0.17 + 0.05 * dig * Math.sin(t * 16), 0.03 + 0.05 * (dig + pat) * Math.abs(Math.sin(t * 12)), 0.06, dn);
      };
      left = () => { armPose(girl, 0, 0.35 + 0.25 * dn); };
      // Then the can: into her hand, over, and back to its place.
      const pour = [Math.max(k.water - 0.05, k.sow + 2.0), k.water + 2.5];
      this.useCan(s, t, k.sow + 1.42, pour, pour[1] + 0.9);
      const have = s.can.held, was = right;
      right = () => { was(); this.holdCan(s, have); };
      s.wet = ramp(t, k.water + 0.35, k.water + 2.3);
      s.eyes = dn > 0.4 && pat > 0 ? 'happy' : 'open'; s.side = 0.9 * smooth(t * 2); s.up = -0.4 * Math.max(dn, have);
      s.mouth = pat > 0 || t > k.water + 1.2 ? 'laugh' : 'smile';
      s.turn = 0.25 * Math.max(have, out * (1 - dn));
      if (t > k.sow + 0.77 && t < k.sow + 1.0) s.seed.tall = 1 - 0.14 * bell(t, k.sow + 0.77, k.sow + 1.0);
      s.nod = 0.1 * dn + 0.08 * have;
    }

    if (step === 3) {
      const one = k.drink + 0.3, two = k.swell + 0.1;
      const g1 = bell(t, one, one + 0.45), g2 = bell(t, two, two + 0.45);
      const size = 1 + (FAT - 1) * (0.42 * ramp(t, one + 0.1, one + 0.45) + 0.58 * ramp(t, two + 0.1, two + 0.5));
      s.gulp = [k.drink - 0.45, two + 0.35];
      s.split = ramp(t, k.swell + 0.45, k.swell + 0.95);
      Object.assign(s.seed, { size: size * (1 + 0.05 * (g1 + g2)), tall: 1 + 0.1 * (g1 + g2), eyes: t < one ? 'asleep' : 'awake', mouth: during(t, one - 0.35, two + 0.4, 0.05) > 0.5 ? 'sip' : 'smile' });
      if (t > k.root + 0.5 && t < k.down + 0.2) { s.seed.mouth = 'laugh'; s.seed.eyes = 'happy'; }
      s.seed.turn = 0.05 * Math.sin(t * 14) * during(t, k.swell + 0.5, k.root + 0.5, 0.3);
      s.root = ROOT.first * ramp(t, k.root - 0.2, k.root + 0.7) + (ROOT.three - ROOT.first) * ramp(t, k.down - 0.1, k.down + 2.6);
      const joy = during(t, k.swell + 0.3, k.swell + 1.3, 0.25);
      left = clap(joy, 0); right = clap(joy, 1);
      s.side = 0.9; s.up = -0.9; s.nod = 0.16; s.turn = 0.32; s.lean = -0.05;
      s.mouth = joy > 0.2 || during(t, k.root, k.root + 1.6) > 0.3 ? 'laugh' : 'smile';
    }

    if (step === 4) {
      const reach = k.peep - 0.05, straight = ramp(t, k.peep + 0.75, k.peep + 2.1);
      s.root = mix(ROOT.three, ROOT.four, ramp(t, 0.5, 6));
      s.split = 1;
      s.long = t < k.shoot - 0.15 ? 0 : mix(0.02, LIFE.under, Math.pow(Math.min(1, (t - k.shoot + 0.15) / (reach - k.shoot + 0.15)), 0.8)) + (LIFE.out - LIFE.under) * ramp(t, reach, k.peep + 0.95);
      s.bend = LIFE.bend * (1 - straight) + 0.16 * Math.sin((t - k.peep) * 3) * bell(t, k.peep + 0.75, k.peep + 3);
      s.part = ramp(t, k.peep - 0.05, k.peep + 0.6);
      s.warm = 0.55 * straight;
      Object.assign(s.seed, { size: FAT, eyes: 'awake', mouth: t > k.shoot - 0.1 && t < k.peep ? 'sip' : 'smile' });
      if (t > k.peep) Object.assign(s.seed, { eyes: 'happy', mouth: 'laugh' });
      const wow = during(t, k.peep + 0.05, k.peep + 2.4, 0.25);
      const cheer = (i) => () => armPose(girl, i, mix(0.3, 2.35 + 0.12 * Math.sin(t * 8), wow), 0.1);
      left = cheer(0); right = cheer(1);
      s.hopUp = 0.07 * Math.abs(Math.sin((t - k.peep) * 5)) * during(t, k.peep + 0.2, k.peep + 1.6, 0.2);
      s.side = 0.9; s.up = mix(-0.9, -0.3, ramp(t, k.up, k.peep)); s.nod = mix(0.16, 0.04, ramp(t, k.up, k.peep)); s.turn = 0.32;
      s.mouth = t > k.peep - 0.3 && t < k.peep + 0.5 ? 'oh' : t > k.peep ? 'laugh' : 'smile';
    }

    if (step === 5) {
      s.root = mix(ROOT.four, ROOT.five, ramp(t, 0.2, 5)); s.split = 1; s.part = 1; s.warm = 0.55;
      s.long = mix(LIFE.out, LIFE.seedling, ramp(t, 0.1, k.b + 0.9));
      s.open = [pop(t, k.a - 0.05, 0.7), pop(t, k.b - 0.05, 0.7)];
      const bounce = during(t, k.name - 0.05, k.name + 1.5, 0.15);
      s.hop = 1 + 0.085 * Math.sin((t - k.name) * 11) * bounce;
      s.flap += -0.22 * Math.sin((t - k.name) * 11) * bounce;
      Object.assign(s.seed, { size: FAT, eyes: bounce > 0.1 ? 'happy' : 'awake', mouth: bounce > 0.1 ? 'laugh' : 'smile' });
      const joy = during(t, k.name - 0.1, k.name + 2.2, 0.25);
      left = clap(joy, 0); right = clap(joy, 1);
      s.hopUp = 0.06 * Math.abs(Math.sin((t - k.name) * 5.5)) * bounce;
      s.side = 0.9; s.up = -0.15; s.nod = 0.03; s.turn = 0.32; s.tilt = -0.06;
      s.mouth = joy > 0.1 || t > k.a ? 'laugh' : 'smile';
    }

    if (step === 6) {
      const up = ramp(t, k.grow, k.grow + 3.7), lin = Math.min(1, Math.max(0, (t - k.grow) / 3.7));
      s.part = 1; s.split = 1; s.open = [1, 1];
      s.sun = pop(t, k.sun - 0.2, 0.7); s.beams = ramp(t, k.sun + 0.35, k.sun + 1.0);
      s.warm = mix(0.55, 1, s.beams); s.lit = 0.12 * s.beams;
      s.long = mix(LIFE.seedling, LIFE.grown, mix(up, lin, 0.6));
      s.root = mix(ROOT.five, 1, mix(up, lin, 0.5));
      s.bloom = pop(t, k.grow + 3.6, 0.9);
      const gone = ramp(t, k.grow + 0.4, k.grow + 2.3);
      Object.assign(s.seed, { size: FAT * (1 - gone), eyes: 'happy', mouth: 'smile' });
      s.gulp = [k.water + 0.5, k.grow + 1.4];
      const pour = [k.water - 0.05, k.grow + 0.65];
      this.useCan(s, t, 0.0, pour, pour[1] + 0.8);
      const have = s.can.held, joy = during(t, k.grow + 3.6, 8.6, 0.3), was = right;
      right = () => { was(); armPose(girl, 1, 0.3, 0.1); this.holdCan(s, have); };
      left = () => armPose(girl, 0, mix(0.3, 2.4 + 0.12 * Math.sin(t * 7 + 1), joy), 0.1);
      s.hopUp = 0.06 * Math.abs(Math.sin(t * 5)) * during(t, k.grow + 3.7, k.grow + 5.0, 0.2);
      s.side = 0.9; s.up = mix(0, 0.7, up); s.nod = mix(0.05, -0.14, up); s.turn = 0.3; s.tilt = -0.08 * up;
      s.mouth = t > k.grow + 0.6 ? 'laugh' : 'smile';
    }

    if (step === 7) {
      Object.assign(s, { root: 1, long: LIFE.grown, open: [1, 1], bloom: 1 + 0.06 * Math.sin(t * 2), sun: 1, beams: 1 - 0.6 * ramp(t, 0, 0.8), warm: 1, lit: 0.12, part: 1, split: 1 });
      s.seed.size = 0;
      const give = ramp(t, k.try - 0.2, k.try + 0.45), told = during(t, k.story[0], k.story[3] + 0.6, 0.3);
      left = wave(k.try + 1.5, k.try + 3.2);
      right = () => armPose(girl, 1, mix(mix(0.3, 1.2, told), 0.42, give), 0.85 * give);
      s.side = 0.9 * (1 - give) * told; s.up = -0.5 * told * (1 - give); s.turn = mix(0.3 * told, 0.0, give); s.nod = 0.06 * give; s.tilt = 0.08 * give * Math.sin(t * 1.6);
      s.hopUp = 0.05 * Math.abs(Math.sin((t - k.try) * 6)) * during(t, k.try - 0.1, k.try + 0.9, 0.15);
      s.mouth = give > 0.3 ? 'laugh' : 'smile';
      s.give = pop(t, k.try + 0.1, 0.5);
    }

    this.show(s, t, step, k, left, right);
  },

  /** The can in her hand from `take`, pouring from pour[0] to pour[1], back on the turf at `done`. */
  useCan(s, t, take, pour, done) {
    s.can.held = ramp(t, take, Math.max(take + 0.3, Math.min(take + 0.55, pour[0] - 0.1))) * (1 - ramp(t, done - 0.6, done));
    s.can.tip = ramp(t, pour[0] - 0.25, pour[0] + 0.1) * (1 - ramp(t, pour[1], pour[1] + 0.35));
    s.can.pour = pour;
  },
  /** Her right hand on the can's handle. */
  holdCan(s, have) { if (have > 0.35) armTo(this.girl, 1, POUR.x - 0.06 * s.can.tip, POUR.y + 0.23, POUR.z, smooth((have - 0.35) / 0.4)); },

  /** Put everything where `s` says it is. */
  show(s, t, step, k, left, right) {
    const { girl, seed, can, plant } = this;
    // The girl.
    girl.group.position.set(s.x, s.hopUp - s.down, GIRL_Z);
    girl.group.rotation.y = s.turn;
    girl.body.rotation.z = s.lean;
    girl.body.scale.setScalar(1); girl.body.scale.y = 1 + 0.008 * Math.sin(t * 2.2);
    girl.head.rotation.set(s.nod, 0.25 * s.side, s.tilt);
    const blink = t % 3.7 > 3.55 && s.eyes === 'open';
    look(girl, blink ? 'happy' : s.eyes, s.mouth);
    gaze(girl, s.side, s.up);
    left(); right();

    // The seed.
    {
      const one = s.seed, g = seed.group;
      let { x, y, z } = one;
      if (one.hand) {
        handAt(girl, 1, this.hand);
        const inHand = one.from ?? 1;
        x = mix(x, this.hand.x + 0.03, inHand); y = mix(y, this.hand.y + 0.1, inHand); z = mix(z, this.hand.z + 0.09, inHand);
      }
      g.visible = one.size > 0.02;
      g.position.set(x, y, z);
      g.rotation.z = one.turn + (one.hand ? 0.06 * Math.sin(t * 2) : 0);
      g.scale.set(Math.max(0.001, one.size), Math.max(0.001, one.size * one.tall), Math.max(0.001, one.size));
      seed.face.look(one.eyes, one.mouth);
      seed.split(s.split);
      this.shine.position.set(x, y, z - 0.09);
      this.shine.scale.setScalar(one.size * (0.9 + 0.1 * Math.sin(t * 6)));
      this.shine.material.opacity = 0.95 * s.glow;
      this.shine.visible = s.glow > 0.01;
    }

    // The soil.
    this.hole.visible = s.hole > 0.01 && s.fill < 1;
    this.hole.scale.set(0.4 + 0.6 * s.hole, Math.max(0.001, s.hole), 1);
    this.fill.visible = step === 2 && s.fill > 0.01 && s.fill < 1;
    // It fills from the foot up.
    { const rows = Math.round(40 * s.fill), row = 16 * 6; this.fill.geometry.setDrawRange((40 - rows) * row, rows * row); }
    this.wet.material.opacity = 0.78 * s.wet; this.wet.visible = s.wet > 0.01;
    this.wet.scale.set(0.55 + 0.45 * s.wet, 0.35 + 0.65 * s.wet, 1);
    for (const one of this.crumbs) {
      one.m.visible = s.heap > 0.02;
      one.m.scale.setScalar(Math.max(0.001, s.heap));
      const roll = s.part * one.near;
      one.m.position.set(one.x + (one.side > 0 ? 0.2 : -0.1) * roll, one.y + 0.09 * (1 - s.heap) - 0.022 * roll + 0.05 * Math.sin(Math.PI * s.part) * one.near, one.z);
      one.m.rotation.z = one.turn - one.side * 2.2 * roll;
      one.m.material.color.setScalar(1 - 0.35 * s.wet);
    }

    // The plant, and the pale picture of it.
    plant.set(s);
    plant.stem.scale.y = 1;
    plant.group.scale.y = 1;
    if (s.hop !== 1) this.stretch(s.hop);
    this.ghost.group.visible = s.ghost > 0.01;
    if (s.ghost > 0.01) {
      this.ghost.set({ long: LIFE.grown, open: [1, 1], bloom: 1, sway: s.sway, pale: 1 - 0.5 * s.ghost });
      // Only what will stand over the soil: its stem begins at the ground line.
      const p = this.ghost.stem.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 1) if (p.getY(i) < 0.005) p.setY(i, 0.005);
    }

    // The sun and its warmth.
    this.sun.group.visible = s.sun > 0.01;
    this.sun.group.scale.setScalar(Math.max(0.001, s.sun));
    this.sun.rays.rotation.z = t * 0.25;
    this.sun.rays.scale.setScalar(1 + 0.05 * Math.sin(t * 2.2));
    this.sun.beams.forEach((beam, i) => { beam.material.opacity = 0.7 * s.beams * (0.78 + 0.22 * Math.sin(t * 2.6 + i * 1.9)); });
    this.warm.material.opacity = 0.62 * (s.warm ?? 0);
    this.warm.visible = (s.warm ?? 0) > 0.01;
    this.warm.position.set(0, mix(0.24, 0.45, smooth((s.long - LIFE.seedling) / 0.4)), -0.2);

    // The can: from its place on the turf, over in front of her, to her hand.
    {
      const { held, tip, pour } = s.can, g = can.group;
      g.position.set(mix(REST.x, POUR.x, held) , mix(REST.y, POUR.y, held) - 0.07 * Math.sin(Math.PI * held), mix(REST.z, POUR.z, held) + 0.22 * Math.sin(Math.PI * held));
      g.rotation.z = -0.78 * tip + 0.03 * Math.sin(t * 2) * held;
      can.face.look('happy', tip > 0.5 ? 'laugh' : 'smile');
      this.rose.copy(can.rose).applyAxisAngle(new THREE.Vector3(0, 0, 1), g.rotation.z).add(g.position);
      for (let i = 0; i < DROPS; i += 1) {
        let size = 0, x = 0, y = 0, z = 0.05;
        const lag = (i * 0.6180339) % 1;
        if (i < 30 && pour) {
          // Falling: out of the rose in an arc onto the soil over the seed.
          const long = 0.62, turn = (t - pour[0] - 0.12) / long - lag, born = pour[0] + 0.12 + (Math.floor(turn) + lag) * long;
          if (turn > 0 && born < pour[1]) {
            const u = turn - Math.floor(turn), lane = (i % 5) - 2;
            x = mix(this.rose.x, 0.0 + lane * 0.045, u); y = mix(this.rose.y, 0.02, u * u); z = 0.05 + 0.012 * lane; size = 0.75 + 0.3 * Math.sin(Math.PI * u);
          }
        } else if (i >= 30) {
          // Sinking through the soil, and into the seed when it drinks.
          const wet = step === 2 && pour ? [pour[0] + 0.7, pour[1] + 1.2] : s.gulp;
          if (wet) {
            const long = 0.85, turn = (t - wet[0]) / long - lag, born = wet[0] + (Math.floor(turn) + lag) * long;
            if (turn > 0 && born < wet[1] - long * 0.4) {
              const u = turn - Math.floor(turn), lane = ((i * 7) % 24) / 11.5 - 1, drunk = step === 3 ? 1 : 0.55;
              x = lane * mix(0.26, step === 3 ? 0.03 : 0.2, u * u * drunk); y = mix(-0.03, LIE + (step === 3 ? 0.12 : 0.02 - 0.1 * Math.abs(lane)), u); z = step === 3 ? 0.13 : 0.02;
              size = 0.85 * Math.min(1, 5 * u, 6 * (1 - u));
            }
          }
        }
        this.matrix.makeScale(size || 1e-4, (size || 1e-4) * 1.35, size || 1e-4);
        this.matrix.setPosition(x, size ? y : -10, z);
        this.drops.setMatrixAt(i, this.matrix);
      }
      this.drops.instanceMatrix.needsUpdate = true;
    }

    // The seed she holds out.
    {
      const g = this.gift.group, give = s.give ?? 0;
      g.visible = give > 0.01;
      if (g.visible) {
        handAt(girl, 1, this.hand);
        g.position.set(this.hand.x + 0.01, this.hand.y + 0.115, this.hand.z + 0.0);
        g.scale.setScalar(Math.max(0.001, give * 0.95 * (1 + 0.05 * Math.sin(t * 5))));
        this.shine.visible = true; this.shine.position.set(g.position.x, g.position.y, g.position.z - 0.08);
        this.shine.scale.setScalar(0.8); this.shine.material.opacity = 0.8 * Math.min(1, give);
      }
    }

    // The four small pictures, lit one after another.
    this.cards.forEach(({ card, rim, home }, i) => {
      card.visible = step === 7;
      if (step !== 7) return;
      const at = k.story[i], on = ramp(t, at - 0.08, at + 0.15), now = during(t, at - 0.05, (k.story[i + 1] ?? at + 0.9) + 0.1, 0.15);
      card.scale.setScalar(Math.max(0.001, pop(t, at - 0.22, 0.42)) * (1 + 0.06 * now));
      card.position.set(home.x, home.y + 0.05 * bell(t, at, at + 0.4), home.z + 0.05 * now);
      rim.material.opacity = Math.max(now, 0.0) * on;
    });

    // The words, each as it is said.
    for (const { step: mine, key } of this.names) {
      if (mine !== step) continue;
      const said = { 2: k.name, 3: k.root, 4: k.shoot, 5: k.name, 6: k.big, 7: k.word }[mine] ?? 0.5;
      for (const [id, late] of [[`word${key}`, 0], [`hindi${key}`, 0.12]]) {
        const one = document.getElementById(id)?.object3D;
        one?.scale.setScalar(Math.max(0.001, pop(t, said - 0.1 + late, 0.4)));
      }
    }
  },

  /** The happy bounce: what is above the soil stretches and squashes, what is under it stays. */
  stretch(k) {
    const { plant } = this, p = plant.stem.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) if (p.getY(i) > 0) p.setY(i, p.getY(i) * k);
    for (const { hinge } of plant.leaves) if (hinge.position.y > 0) hinge.position.y *= k;
  },

  remove() { clear(this.el, ['mesh']); },
});
