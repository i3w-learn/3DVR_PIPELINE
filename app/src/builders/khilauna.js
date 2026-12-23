/**
 * "My toys" as a small play (tools/build/mytoys.js): one toy child with his
 * own toy box, on one round play mat close to the class, on one plain page.
 *
 *   khilauna   the page, the mat with a pale round of light behind it, the
 *              boy, his box, the ten toys (khilauna-toys.js) and the names
 *
 * Every toy hops out of the box, big, as it is named, and is then PLAYED with
 * at the very words that say so:
 *
 *   hello    he pulls his box in and waves; the lid opens, ten toys peep up; he claps
 *   ball     it hits the mat once at each "bounce", each time a little lower
 *   top      he pulls the string: it stands up and spins, its patches run into bands
 *   train    a puff of steam at each "choo", then twice round the boy
 *   car      he pushes it and it zooms across, and comes back
 *   blocks   one on another, to a tower of five
 *   teddy    a big hug: it squashes softly and springs back
 *   doll     he puts a pretty cap on her head; she turns her head, pleased
 *   drum     one beat at each "dum", then both sticks roll
 *   balloon  one step higher at each "up"
 *   kite     it climbs on its string to the top of the picture and sways
 *   all      two rows of five, each lights and hops at its name; a hug for the teddy
 *
 * The four languages say these words at different seconds, so `cues` holds the
 * seconds of each, read off the clips (tools/build/mytoys.js says how).
 *
 * Everything is a sum of the step's own clock (lesson-seconds.js), so every
 * headset shows the same moment and Pause holds it.
 */

import {
  PI, TAU, blink, child, clamp, clapPose, cloth, during, gaze, ground, group, hand, jumpPose, kneel, leg, look, mix,
  palm, plain, pop, puff, ramp, reach, rest, rope, runPose, showing, smooth, solid, starShape, swing, vec, walkPose, wavePose,
} from './khilauna-folk.js';
import {
  BOX, CUBE, DRUM, TRACK, balloonMade, ballMade, blocksMade, boxMade, carMade, dollMade, drumMade, kiteMade, runTrain, soft, teddyMade, topMade, trainMade,
} from './khilauna-toys.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { place } from './terrain.js';

/** The heap the blocks make when they come out of the box: how far to the side, how high. */
const PILE = [[-0.18, 0], [0.5, CUBE], [0.33, 0], [0.67, 0], [1.01, 0]];

const ORDER = ['ball', 'top', 'train', 'car', 'blocks', 'teddy', 'doll', 'drum', 'balloon', 'kite'];

/** Where the big toy plays, and where the boy stands beside it, from the middle of the mat. */
const TX = -0.2, TZ = 0.45, BX = -1.32, BZ = 0.55;
/** Where the box waits, open, at the back on the right. */
const BOX_AT = [1.62, 0, -0.6], BOX_K = 0.5;

/** The last step's two rows, in the order spoken: five on the shelf behind, five in front. How big each is there, and how it is turned. */
const ROW_BACK = { y: 0.6, z: -0.2, x: [-1.05, -0.4, 0.35, 1.1, 1.92] };
const ROW_NEAR = { y: 0, z: 0.5, x: [-0.72, -0.14, 0.44, 1.02, 1.6] };
const SMALL = {
  ball: { k: 0.46 }, top: { k: 0.47 }, train: { k: 0.42, yaw: -1.0 }, car: { k: 0.33, yaw: -0.75 }, blocks: { k: 0.66 },
  teddy: { k: 0.42 }, doll: { k: 0.39 }, drum: { k: 0.34 }, balloon: { k: 0.37, up: 0.06 }, kite: { k: 0.37 },
};

/**
 * The language the class is hearing: the folder of the clip the narrator is
 * playing (a headset is told the language only that way), or else the page's.
 */
function spoken() {
  const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
  return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en';
}
const P = vec(0, 0, 0), S = vec(0, 0, 0), V = vec(0, 0, 0), UP = vec(0, 1, 0);

AFRAME.registerComponent('khilauna', {
  schema: {
    /** What each step plays. */
    acts: { type: 'string', default: '' },
    /** The names and how wide each is for every metre it is tall: "BALL 2.3|…"; a slash is a space. The title comes first. */
    words: { type: 'string', default: '' },
    /** What goes on the card under each. */
    hindi: { type: 'string', default: '' },
    inks: { type: 'string', default: '' },
    /** The seconds of each step's words, step by step, by language: "en:0.4 1.7 2.5|0.9 …;hi:…". */
    cues: { type: 'string', default: '' },
    /** How tall the mat's stand is: its top is the entity's place. */
    stand: { type: 'number', default: 0.36 },
    wide: { type: 'number', default: 2.35 },
    deep: { type: 'number', default: 0.95 },
  },

  init() {
    const d = this.data;
    this.acts = d.acts.split(/\s+/).filter(Boolean);
    this.cues = Object.fromEntries(d.cues.split(';').filter(Boolean).map((one) => {
      const [lang, steps] = one.split(':');
      return [lang.trim(), steps.split('|').map((s) => s.trim().split(/\s+/).map(Number))];
    }));
    const root = this.root = group();
    this.el.setObject3D('mesh', root);

    /* the page, the light behind, the mat */
    this.page = plain(new THREE.SphereGeometry(46, 32, 20), '#d3ecfb', { side: THREE.BackSide, depthWrite: false });
    this.page.renderOrder = -9;
    this.page.frustumCulled = false;
    this.round = plain(new THREE.CircleGeometry(2.25, 90), '#eef9ff');
    this.round.position.set(0, 0.95, -1.9);
    root.add(this.page, this.round);
    const { stand: H, wide: W, deep: D } = d;
    root.add(solid([
      { geometry: new THREE.CylinderGeometry(1, 1, 0.05, 88), matrix: place(0, -0.026, 0, { sx: W, sz: D }), color: '#f7e2b8' },
      { geometry: new THREE.TorusGeometry(1, 0.035, 10, 88), matrix: place(0, -0.03, 0, { rx: PI / 2, sx: W, sy: D, sz: 1 }), color: '#ffb84d' },
      { geometry: new THREE.CylinderGeometry(0.985, 0.97, H - 0.05, 88, 1, true), matrix: place(0, -0.05 - (H - 0.05) / 2, 0, { sx: W, sz: D }), color: '#ffa23a', shade: [0.85, 1.02] },
    ], { cast: false, take: true }));

    this.boy = child({ skin: '#cf9566', hair: '#22130c', top: '#ff8a1f', trim: '#fff6df', bottom: '#2c5fd0', shoe: '#e8382f', size: 1.09, seed: 1.9 });
    root.add(this.boy.g);
    this.step = solid([{ geometry: soft(0.5, 0.34, 0.42, 0.05), matrix: place(0, 0.17, 0), color: '#ffb84d', shade: [0.88, 1.05] }], { take: true });
    root.add(this.step);
    this.shelf = solid([{ geometry: soft(4.0, ROW_BACK.y, 0.62, 0.05), matrix: place(0.32, ROW_BACK.y / 2, ROW_BACK.z - 0.02), color: '#8fd9d2', shade: [0.9, 1.03] }], { take: true });
    root.add(this.shelf);

    this.box = boxMade();
    root.add(this.box.g, this.box.rope);
    this.toys = {
      ball: ballMade(), top: topMade(), train: trainMade(), car: carMade(), blocks: blocksMade(),
      teddy: teddyMade(), doll: dollMade(), drum: drumMade(), balloon: balloonMade(), kite: kiteMade(),
    };
    for (const k of ORDER) root.add(this.toys[k].g);
    this.extras = [this.toys.top.string, ...this.toys.drum.sticks, this.toys.balloon.string, this.toys.kite.string, this.toys.kite.tail, ...this.toys.kite.bows, this.toys.kite.reel];
    root.add(...this.extras);

    this.sparks = Array.from({ length: 12 }, (_, i) => { const m = plain(starShape(0.05), ['#ffb800', '#ff5a8a', '#2f9ff0'][i % 3]); root.add(m); return m; });
    this.dust = Array.from({ length: 8 }, () => { const s = puff('#e2b27a'); root.add(s); return s; });
    this.streaks = Array.from({ length: 4 }, () => { const m = plain(new THREE.PlaneGeometry(1, 1), '#ffffff', { transparent: true, opacity: 0.9, depthWrite: false }); m.renderOrder = 2; root.add(m); return m; });
    this.glow = puff('#ffe66b');
    this.glow.material.depthWrite = false;
    root.add(this.glow);

    this.makeWords();
    this.tick();
  },

  /** The names: solid letters (letter3d) with their Hindi on a card (glyph), hung here so that each comes at its own second. */
  makeWords() {
    const d = this.data, inks = d.inks.split(/\s+/), hindi = d.hindi.split('|');
    const HIGH = this.HIGH = 0.26;
    this.words = d.words.split('|').map((text, n) => {
      const [letters, widths] = text.split(' ');
      const wides = widths.split('/').map(Number), gap = 0.5;
      const all = wides.reduce((a, b) => a + b, 0) + gap * (wides.length - 1);
      let left = -all / 2;
      const parts = letters.split('/').map((char, i) => {
        const el = document.createElement('a-entity');
        el.setAttribute('letter3d', { char, height: HIGH, depth: 0.04, drop: 0, color: inks[n], float: false, shadow: false, spacing: 0.07 });
        this.el.appendChild(el);
        const x = (left + wides[i] / 2) * HIGH;
        left += wides[i] + gap;
        return { el, x };
      });
      const el = document.createElement('a-entity'), high = 0.34;
      el.setAttribute('glyph', { char: ` ${hindi[n]} `, height: high, bare: true, ink: '#3a2414' });
      this.el.appendChild(el);
      // The card fits its letters to its own height: a word with no mark above or below comes out bigger, and is brought back.
      return { parts, card: el, fit: hindi[n] === 'पतंग' ? 0.84 : 1 };
    });
  },
  /** One name is up, `k` of its size; the others are away. */
  putWord(which, at) {
    const X = 1.33, Y = 1.9, Z = 0.1;
    this.words.forEach((word, i) => {
      const k = i === which ? pop(this.t, at, 0.3) : 0, c = i === which ? pop(this.t, at + 0.18, 0.3) : 0;
      for (const { el, x } of word.parts) {
        const o = el.object3D;
        o.visible = k > 0.01;
        o.position.set(X + x * k, Y, Z);
        o.scale.setScalar(Math.max(0.01, k));
        if (o.visible) o.traverse((s) => { if (s.isSprite) s.visible = false; });   // its glow is a smudge on a pale page
      }
      const o = word.card.object3D;
      o.visible = c > 0.01;
      o.position.set(X, Y - 0.5 + (1 - word.fit) * 0.24, Z);
      o.scale.setScalar(Math.max(0.01, c * word.fit));
    });
  },

  /** A burst of little stars from a place, `u` seconds after it began. */
  burst(x, y, z, u, from = 0, n = 6, wide = 0.25) {
    for (let j = 0; j < n; j += 1) {
      const m = this.sparks[(from + j) % this.sparks.length], k = u / 0.45;
      if (k <= 0 || k >= 1) continue;
      m.visible = true;
      const a = (j / n) * TAU + 0.4, far = wide * (0.6 + 0.6 * (1 - (1 - k) * (1 - k)));
      m.position.set(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.75, z);
      m.scale.setScalar(1.5 * (1 - smooth((k - 0.5) / 0.5)));
      m.rotation.z = k * 1.5 + j;
    }
  },
  /** Soft puffs of dust to both sides of a place on the mat, `u` seconds after something landed there. */
  thump(x, z, u, wide = 0.5, n = 6) {
    if (u < 0 || u > 0.5) return;
    for (let i = 0; i < n; i += 1) {
      const s = this.dust[i], side = i % 2 ? 1 : -1, k = u / 0.5;
      s.visible = true;
      s.position.set(x + side * (wide * (0.55 + 0.12 * Math.floor(i / 2)) + 0.3 * k), 0.05 + 0.05 * k, z + 0.1);
      s.scale.setScalar(0.14 + 0.16 * k);
      s.material.opacity = 0.55 * (1 - k);
    }
  },

  /** The box at its place, open. */
  boxAt(x, y, z, k, open, yaw = 0) {
    const b = this.box;
    b.g.visible = true;
    b.g.position.set(x, y, z);
    b.g.scale.setScalar(k);
    b.g.rotation.y = yaw;
    b.lid.rotation.x = -1.9 * open;
    b.wheels.forEach((w) => { w.rotation.z = -x / (0.12 * k); });
  },

  /**
   * A toy hops out of the box, growing as it flies, and lands on the mat as it
   * is named. Gives back how many seconds ago it landed (less than 0: still coming).
   */
  arrive(name, at, x, y, z, k = 1, high = 0.55) {
    const { g } = this.toys[name], t = this.t;
    const land = Math.max(0.55, at + 0.12), start = Math.max(0.05, land - 0.7);
    const u = clamp((t - start) / (land - start));
    g.visible = t > start;
    const e = mix(u, smooth(u), 0.5);
    g.position.set(mix(BOX_AT[0], x, e), mix(0.32, y, e) + high * 4 * u * (1 - u), mix(BOX_AT[2], z, e));
    // A soft landing: down on its knees, and up again.
    const v = t - land, s = v > 0 && v < 0.45 ? 0.1 * Math.sin((v / 0.45) * TAU) * (1 - v / 0.45) : 0;
    const size = k * mix(0.1, 1, smooth(u * 1.05));
    g.scale.set(size * (1 + s * 0.6), size * (1 - s), size * (1 + s * 0.6));
    g.rotation.set(0, 0, 0);
    if (y < 0.05) this.thump(x, z, v, 0.75 * k);
    return v;
  },
  /** He sees it come: first his eyes are on the box, then on the toy, and a hand shows it to the class. */
  watch(at, side = 0.8, up = 0.3) {
    const { boy, t, T } = this;
    const k = ramp(t, at - 0.2, at + 0.15) * (1 - ramp(t, at + 0.75, at + 1.05));
    boy.head.rotation.y = 0.3;
    gaze(boy, side, up);
    blink(boy, T, 'laugh');
    if (k > 0) hand(boy, 1, 0.32, 0.27, 0.12, k);
  },

  tick() {
    if (!this.root || !showing(this.el)) return;
    const n = clamp(stepNumber(), 1, this.acts.length), act = this.acts[n - 1];
    const t = this.t = stepSeconds(), T = this.T = lessonSeconds();
    const cue = (this.cues[spoken()] ?? this.cues.en)[n - 1];
    const { boy } = this;

    const black = Boolean(this.el.sceneEl.getAttribute('sky-environment')?.blackout);
    this.page.visible = this.round.visible = !black;
    for (const o of [this.box.rope, this.step, this.shelf, this.glow, ...this.extras, ...this.sparks, ...this.dust, ...this.streaks]) o.visible = false;
    for (const k of ORDER) this.toys[k].g.visible = false;
    this.settle();

    const which = act === 'hello' || act === 'all' ? 0 : ORDER.indexOf(act) + 1;
    this.putWord(which, act === 'hello' ? cue[1] : act === 'all' ? 0.1 : cue[0]);

    rest(boy, BX, BZ, T);
    if (act !== 'hello' && act !== 'all') this.boxAt(...BOX_AT, BOX_K, 1, -0.2);
    else this.box.g.visible = false;
    this[`act_${act}`](t, T, cue);
  },

  /** Every toy back to how it looks when nobody plays with it. */
  settle() {
    this.step.scale.y = 1;
    const { ball, top, train, car, blocks, teddy, doll, drum, kite } = this.toys;
    ball.squash.scale.set(1, 1, 1); ball.squash.position.set(0, 0, 0); ball.roll.rotation.set(0.75, 0.5, -0.5);
    top.lean.rotation.set(0, 0, -0.16); top.spin.rotation.y = 0.2; top.still.visible = true; top.fast.visible = false; top.wound.visible = true;
    train.track.visible = true; train.puffs.forEach((p) => { p.visible = false; });
    car.body.rotation.set(0, 0, 0); car.body.position.set(0, 0, 0); car.wheels.forEach((w) => { w.rotation.z = 0.3; });
    blocks.cubes.forEach((c, i) => { c.position.set([-0.17, 0.17, -0.35, 0, 0.35][i], i < 2 ? CUBE : 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1); });
    teddy.squash.scale.set(1, 1, 1); teddy.squash.rotation.set(0, 0, 0); teddy.head.rotation.set(0, 0, 0);
    teddy.arms.forEach(({ a, s }) => a.rotation.set(-0.35, 0, s * 0.5));
    doll.body.rotation.set(0, 0, 0); doll.head.rotation.set(0, 0, 0); doll.cap.visible = true; doll.cap.position.copy(doll.worn); doll.cap.rotation.set(-0.16, 0, 0); doll.cap.scale.setScalar(1);
    doll.arms.forEach(({ a, s }) => a.rotation.set(-0.15, 0, s * 0.5));
    drum.skin.scale.y = 0.012; drum.o.position.y = 0;
    kite.tilt.rotation.set(0, 0, 0);
  },

  /** The kite's tail: it hangs from the kite's foot and waves; `lies`: how far it lies along the mat instead. */
  tailOf(wave, long = 1, lies = 0) {
    const { kite } = this.toys, k = kite.g.scale.x, T = this.T;
    kite.tilt.updateWorldMatrix(true, false);
    P.set(kite.foot[0], kite.foot[1], 0);
    this.root.worldToLocal(kite.tilt.localToWorld(P));
    const x = P.x, y = P.y, z = P.z, L = 0.95 * long * k;
    const at = (u, out) => out.set(
      x + (0.2 * Math.sin(u * 7.5 - T * 4.2) * u * wave + 0.12 * u * Math.sin(T * 1.3)) * k * (1 - lies) + 0.8 * L * u * lies,
      mix(y - L * u * (1 - 0.1 * wave * u), Math.max(0.09, y - 0.25 * u) + 0.05 * Math.sin(u * 9), lies), z + 0.02 + 0.2 * u * lies,
    );
    kite.tail.visible = true;
    kite.tail.scale.setScalar(1);
    kite.tail.userData.bend(at);
    kite.bows.forEach((b, i) => {
      const u = 0.2 + i * 0.19;
      at(u, S); at(Math.min(1, u + 0.03), V);
      b.visible = true;
      b.position.set(S.x, S.y, S.z + 0.01);
      b.rotation.z = Math.atan2(V.y - S.y, V.x - S.x) + PI / 2;
      b.scale.setScalar(k * 1.05);
    });
  },
  /** A thread between two places, hanging `sag` in the middle. */
  thread(string, ax, ay, az, bx, by, bz, sag = 0) {
    string.visible = true;
    string.userData.bend((u, out) => out.set(mix(ax, bx, u), mix(ay, by, u) - sag * 4 * u * (1 - u), mix(az, bz, u)));
  },

  /* ---------------------------------------------------------- the steps -- */

  act_hello(t, T, [hi, mine, play]) {
    const { boy, box } = this;
    // In he walks from the right, the box rolling behind him on its string.
    const go = 1 - smooth((t + 0.25) / 1.3);
    const x = -1.25 + 1.0 * go, bx = 0.28 + 1.25 * go;
    boy.g.position.x = x;
    boy.g.rotation.y = -0.6 * clamp(go * 5);
    boy.head.rotation.y = 0.5 * clamp(go * 5);
    if (go > 0.01) walkPose(boy, t * 1.5, clamp(go * 5));
    blink(boy, T, 'laugh');
    const open = pop(t, mine, 0.45);
    this.boxAt(bx, 0, 0.12, 1, Math.min(1.08, open));
    // One arm waves hello, the other one holds the string.
    const wave = during(t, Math.max(0.05, hi - 0.1), mine - 0.15, 0.25);
    if (t < mine) {
      hand(boy, 1, 0.24, 0.08, 0.02, 1);
      palm(this.root, boy, 1, P);
      this.box.rope.visible = true;
      const hx = P.x, hy = P.y, hz = P.z, ex = bx - BOX.W / 2;
      box.rope.userData.bend((u, out) => out.set(mix(hx, ex, u), mix(hy, 0.3, u) - 0.05 * Math.sin(u * PI), mix(hz, 0.5, u)));
    }
    if (wave > 0) wavePose(boy, 0, t, wave);
    // "My toys": up they come, one after another.
    const small = { ball: 0.42, top: 0.4, train: 0.36, car: 0.26, blocks: 0.55, teddy: 0.36, doll: 0.35, drum: 0.27, balloon: 0.36, kite: 0.33 };
    const back = ['top', 'kite', 'teddy', 'doll', 'balloon'], front = ['ball', 'car', 'blocks', 'train', 'drum'];
    [...back, ...front].forEach((name, i) => {
      const far = i < 5, k = pop(t, mine + 0.2 + ((i * 3) % 10) * 0.07, 0.4);
      if (k <= 0.01) return;
      const { g } = this.toys[name], s = small[name];
      g.visible = true;
      const bob = 0.02 * Math.sin(T * 3 + i * 1.7) + 0.05 * Math.max(0, Math.sin((t - play) * 7 + i)) * during(t, play, 6.5, 0.3);
      const y = (name === 'kite' ? 0.9 : far ? 0.74 : name === 'car' || name === 'train' ? 0.53 : name === 'drum' ? 0.48 : 0.4) + bob;
      g.position.set(bx + (i % 5 - 2) * 0.325, y - 0.28 * (1 - Math.min(1.1, k)), 0.12 + (far ? -0.2 : 0.06));
      g.scale.setScalar(s);
      g.rotation.set(0, name === 'car' ? -0.75 : name === 'train' ? -1.0 : 0, name === 'ball' || name === 'top' ? 0 : 0.05 * Math.sin(T * 2.4 + i));
      this.smallTrain(name);
      if (name === 'kite') this.toys.kite.tilt.rotation.z = 0;
    });
    if (t > mine && t < play) {
      hand(boy, 1, 0.33, 0.2, 0.12, ramp(t, mine, mine + 0.25));
      boy.head.rotation.y = 0.35 * ramp(t, mine, mine + 0.25);
      gaze(boy, 0.8, 0.1);
    }
    const c = ramp(t, play - 0.1, play + 0.15);
    if (c > 0) {
      clapPose(boy, t - play, 0.42, c);
      boy.head.rotation.z = 0.08 * Math.sin((t - play) * 7);
      look(boy, (t - play) % 1.7 > 0.85 ? 'happy' : 'open', 'laugh');
    }
  },

  act_ball(t, T, [name, ...hits]) {
    const { boy, toys: { ball } } = this;
    const z = 0.25;
    this.arrive('ball', name, TX, 0, z, 1.12);
    boy.g.position.x = -1.2;
    this.watch(name);
    // Up off the mat, and down on it exactly at each "bounce"; every one a little lower.
    const first = hits[0], last = hits[hits.length - 1];
    const highs = [0.42, 0.36, 0.28, 0.2, 0.13];
    const hops = [[Math.max(name + 0.3, first - 0.62), first], ...hits.slice(0, -1).map((h, i) => [h, hits[i + 1]]), [last, last + 0.42], [last + 0.42, last + 0.72]];
    let air = 0, hit = 9;
    hops.forEach(([a, b], i) => {
      if (t >= a && t < b) { const u = (t - a) / (b - a); air = (i < hits.length ? highs[i] * Math.min(1, ((b - a) / 0.5) ** 2) : i === hits.length ? 0.1 : 0.04) * 4 * u * (1 - u); }
    });
    for (const h of hits) if (t >= h - 0.05) hit = t - h;
    const flat = hit < 0.16 ? 0.13 * Math.sin(clamp((hit + 0.05) / 0.21) * PI) : 0;
    ball.squash.position.y = air;
    ball.squash.scale.set(1 + flat * 0.45, 1 - flat, 1 + flat * 0.45);
    ball.roll.rotation.y = 0.5 + 0.9 * smooth((t - first) / (last - first + 0.6));
    if (hit < 0.5) this.thump(TX, z, hit, 0.75);
    // Both his hands stay on its shoulder: up on his toes with it, and down.
    const k = ramp(t, hops[0][0] - 0.25, hops[0][0]) * (1 - ramp(t, last + 0.8, last + 1.1));
    if (k > 0) {
      const lift = air * 0.75;
      const bend = 0.35 * k * (1 - clamp(air / 0.2));
      leg(boy, 0, bend * 0.8, bend * 1.5); leg(boy, 1, bend * 0.8, bend * 1.5);
      ground(boy, lift * k);
      boy.g.rotation.y = 0.55 * k;
      const y = 0.88 + air * 0.95, x = TX - 0.7;
      reach(this.root, boy, 0, x + 0.04, y - 0.34, z + 0.6, k);
      reach(this.root, boy, 1, x + 0.2, y + 0.14, z + 0.52, k);
      boy.head.rotation.y = -0.1 * k;
      gaze(boy, 0.8, air > 0.15 ? 0.7 : 0);
      look(boy, 'open', 'laugh');
    }
    if (t > last + 1.1) this.cheer(last + 1.1);
  },

  /** Pleased with himself: hands up, small bounces on his toes; then a clap or two. */
  cheer(from) {
    const { boy, t, T } = this, u = t - from, k = ramp(u, 0, 0.3);
    const b = Math.abs(Math.sin(u * 5));
    leg(boy, 0, 0.16 * (1 - b) * k, 0.3 * (1 - b) * k); leg(boy, 1, 0.16 * (1 - b) * k, 0.3 * (1 - b) * k);
    ground(boy, 0.05 * b * k);
    if (u < 1.5) boy.arms.forEach((_, i) => hand(boy, i, (i ? 1 : -1) * 0.25, 0.33 + 0.03 * b, 0.1, k));
    else clapPose(boy, u - 1.5, 0.45, 1);
    boy.head.rotation.y = 0.12;
    gaze(boy, 0, 0);
    look(boy, (T % 2.2) > 1.4 ? 'happy' : 'open', 'laugh');
  },

  act_top(t, T, [name, spin]) {
    const { boy, toys: { top } } = this;
    const z = 0.4, x = TX + 0.05;
    const v = this.arrive('top', name, x, 0, z, 1);
    boy.g.position.x = -1.3;
    this.watch(name);
    // It cannot stand by itself: it leans on his hand. The string pulled, up it stands.
    const go = t - spin, up = smooth(go / 0.35);
    const slow = ramp(t, spin + 3.2, spin + 5);      // it tires a little, and sways
    const sway = go > 0 ? 0.035 + 0.1 * slow : 0;
    top.lean.rotation.set(sway * Math.cos(go * 5.2), 0, mix(0.2 * smooth((v + 0.2) / 0.5), 0, up) + sway * Math.sin(go * 5.2));
    const turns = go > 0 ? 3.4 * (go - 0.3 * (1 - Math.exp(-go / 0.3))) - 0.9 * slow * (go - 3.2) * 0.4 : 0;
    top.spin.rotation.y = 0.2 - turns * TAU;
    top.still.visible = go < 0.28;
    top.fast.visible = !top.still.visible;
    top.wound.visible = go < 0.12;
    if (top.fast.visible) top.spin.rotation.y = -go * 2.4;
    this.thump(x, z, go > 0 ? go : -1, 0.2, 6);
    if (go > 0.5) for (let i = 0; i < 4; i += 1) {
      // The dust its iron foot stirs up.
      const s = this.dust[i], c = go * 1.3 + i / 4, k = c - Math.floor(c), a = i * 1.7 + go * 6;
      s.visible = true;
      s.position.set(x + Math.cos(a) * (0.1 + 0.28 * k), 0.03 + 0.05 * k, z + 0.08 + Math.sin(a) * 0.1);
      s.scale.setScalar(0.08 + 0.14 * k);
      s.material.opacity = 0.5 * (1 - k);
    }
    // The string: from the top's neck to his hand; he pulls it away with a big swing.
    const hold = ramp(t, name + 0.15, name + 0.45);
    const pull = smooth((t - spin + 0.12) / 0.32), after = ramp(t, spin + 0.7, spin + 1.2);
    if (hold > 0) {
      boy.g.rotation.y = 0.5 * hold * (1 - after);
      if (pull < 1) reach(this.root, boy, 1, x - 0.62, 0.86, z + 0.22, hold * (1 - pull));
      reach(this.root, boy, 0, mix(-1.0, -1.75, pull), mix(0.56, 0.98, pull) - 0.2 * after, z + 0.4, hold * (1 - 0.35 * after));
      boy.torso.rotation.z = 0.2 * pull * (1 - after) * hold;
      boy.head.rotation.y = 0.25;
      gaze(boy, 0.8, 0.5);
      palm(this.root, boy, 0, P);
      const hx = P.x, hy = P.y, hz = P.z;
      const s = top.string;
      s.visible = true;
      top.lean.updateWorldMatrix(true, false);
      S.set(0, 1.3, 0.1);
      this.root.worldToLocal(top.lean.localToWorld(S));
      const nx = S.x, ny = S.y, nz = S.z, loose = smooth((t - spin - 0.02) / 0.3);
      // Tied, it runs straight from hand to neck; let go, it hangs from his hand and swings.
      s.userData.bend((u, out) => out.set(
        mix(mix(hx, nx, u), hx + 0.12 * Math.sin(u * 4 + T * 5) * u * (1.2 - 0.5 * after), loose),
        mix(mix(hy, ny, u) - 0.05 * Math.sin(u * PI), hy - 0.55 * u, loose),
        mix(mix(hz, nz, u), hz + 0.03, loose),
      ));
    }
    if (go > 0.6) { look(boy, (T % 2.6) > 1.7 ? 'happy' : 'open', 'laugh'); hand(boy, 1, 0.24, 0.3 + 0.03 * Math.sin(t * 9), 0.1, after); }
  },

  /** The train away from its track, small: the engine with its two coaches behind it. */
  smallTrain(name) {
    if (name !== 'train') return;
    const { train } = this.toys;
    train.track.visible = false;
    train.cars.forEach((w, i) => { w.g.visible = true; w.g.position.set(0.35 - train.behind[i], 0, 0); w.g.rotation.y = 0; });
  },
  act_train(t, T, [name, one, two, round]) {
    const { boy, toys: { train } } = this;
    const x = TX, z = -0.07;
    train.cars.forEach((w) => { w.g.visible = true; });
    this.arrive('train', name, x, 0, z, 1, 0.4);
    // Twice round, and home again to where it began.
    const LAPS = 2, end = 9.0 - 0.35, u = clamp((t - round + 0.1) / (end - round));
    const far = u < 0.12 ? (u * u) / (0.24 * 0.88) : u > 0.88 ? 1 - ((1 - u) ** 2) / (0.24 * 0.88) : (u - 0.06) / 0.88;
    const s = 0.62 + far * LAPS * TRACK.long;
    runTrain(train, s);
    // He kneels up on his step in the middle, seen over the coaches: the train goes round him.
    this.step.visible = true;
    this.step.position.set(x - 0.05, 0, z - 0.05);
    boy.g.position.set(x - 0.05, 0.34, z);
    kneel(boy, 1);
    blink(boy, T, 'laugh');
    const engine = train.cars[0].g.position, a = Math.atan2(engine.x, engine.z);
    const running = ramp(t, round - 0.1, round + 0.3) * (1 - ramp(t, end - 0.2, end + 0.2));
    boy.head.rotation.y = clamp(a, -1.1, 1.1) * 0.6;
    gaze(boy, clamp(a, -1, 1) * 0.9, -0.4);
    boy.torso.rotation.y = clamp(a, -1, 1) * 0.2 * running;
    // At each "choo" a puff of steam leaves the funnel, and he pulls a whistle cord in the air.
    [one, two].forEach((at, i) => {
      const v = t - at, p = train.puffs[i];
      p.visible = v > 0 && v < 1.7;
      const k = v / 1.7;
      p.position.set(engine.x + 0.24 - 0.08 * i - 0.7 * k, 0.98 + 0.42 * smooth(k) * (1 - 0.1 * i) + 0.05, engine.z);
      p.scale.setScalar(Math.max(0.01, pop(v, 0, 0.35) * (0.75 + 0.6 * k) * (1 - smooth((k - 0.7) / 0.3))));
      p.rotation.z = 0.5 * k * (i ? -1 : 1);
      const tug = during(t, at - 0.15, at + 0.25, 0.12);
      if (tug > 0) { hand(boy, 0, -0.2, 0.36 - 0.1 * tug, 0.08, 1); look(boy, 'open', 'oh'); }
    });
    const hop = during(t, one, one + 0.2, 0.1) + during(t, two, two + 0.2, 0.1);
    train.cars[0].g.position.y += 0.03 * hop;
    if (running > 0) {
      // A hand on each knee side, then clapping the train along.
      clapPose(boy, t - round, 0.5, running);
      kneel(boy, 1);
    }
    if (t > end) { kneel(boy, 1); boy.arms.forEach((_, i) => hand(boy, i, (i ? 1 : -1) * 0.25, 0.32 + 0.02 * Math.sin(t * 8), 0.1, ramp(t, end, end + 0.3))); look(boy, 'happy', 'laugh'); }
  },

  act_car(t, T, [name, run]) {
    const { boy, toys: { car } } = this;
    const z = 0.1, X0 = 0, X1 = 1.02;
    const second = Math.max(run + 2.45, 4.9);
    this.arrive('car', name, X0, 0, z, 1, 0.45);
    /** Where the car is `u` seconds after a push: away in a flash, a stop, and rolling home. */
    const trip = (u) => (u < 0 ? -0.07 * ramp(u, -0.4, -0.1) * (1 - ramp(u, -0.1, 0)) : u < 0.42 ? 1 - (1 - u / 0.42) ** 2 : u < 0.8 ? 1 : 1 - smooth((u - 0.8) / 0.95));
    const u = t >= second - 0.4 ? t - second : t - run;
    const k = trip(u), x = X0 + (X1 - X0) * k;
    if (t > name + 0.12) car.g.position.x = x;
    car.wheels.forEach((w) => { w.rotation.z = 0.3 - x / car.r; });
    const dash = u > 0 && u < 0.42 ? 1 - u / 0.42 : 0, stop = during(u, 0.36, 0.62, 0.12), bump = during(u, 1.7, 1.95, 0.1);
    car.body.rotation.z = 0.05 * dash - 0.045 * stop + 0.03 * bump;
    car.body.position.y = 0.012 * Math.sin(t * 40) * dash;
    // White streaks and dust behind it as it flies.
    const trail = u > 0.02 && u < 0.75 ? 1 - smooth((u - 0.3) / 0.45) : 0;
    if (trail > 0) {
      const tail = x - 1.3;
      this.streaks.forEach((m, i) => {
        m.visible = true;
        const long = (0.75 - 0.14 * (i % 2)) * Math.min(1, k * 1.4 + 0.1);
        m.position.set(tail - long / 2 - 0.04, 0.3 + i * 0.2, z + 0.35 - i * 0.05);
        m.scale.set(long, 0.035, 1);
        m.material.opacity = 0.95 * trail;
      });
      this.dust.forEach((s, i) => {
        const c = i / this.dust.length;
        s.visible = true;
        s.position.set(tail - 0.05 - c * 0.85 * k, 0.09 + 0.1 * c + 0.12 * (1 - trail), z + 0.5 - (i % 2) * 0.12);
        s.scale.setScalar(0.2 + 0.22 * c + 0.1 * (1 - trail));
        s.material.opacity = 0.75 * trail * (1 - c * 0.5);
      });
    }
    // He pushes it from behind, with both hands and one big step; then he cheers it on, and catches it.
    boy.g.position.x = -1.6;
    this.watch(name);
    const push = during(u, -0.55, 0.5, 0.2);
    if (push > 0 && t > name + 0.4) {
      const lean = smooth((u + 0.12) / 0.2);
      boy.g.rotation.y = 1.05 * push;
      boy.head.rotation.y = -0.45 * push;
      boy.torso.rotation.x = (0.12 + 0.28 * lean) * push;
      leg(boy, 0, -0.35 * lean * push, 0.15 * push); leg(boy, 1, 0.55 * lean * push, 0.5 * lean * push);
      ground(boy);
      const hx = mix(-1.27 + Math.min(k, 0.1), -1.22, lean);
      reach(this.root, boy, 0, hx, 0.7, z + 0.42, push); reach(this.root, boy, 1, hx, 0.7, z + 0.2, push);
      look(boy, 'open', 'laugh');
      gaze(boy, 0.6, 0);
    } else if (u > 0.4) {
      const c = ramp(u, 0.5, 0.75);
      const b = Math.abs(Math.sin(u * 6));
      ground(boy, 0.06 * b * c);
      boy.arms.forEach((_, i) => hand(boy, i, (i ? 1 : -1) * 0.25, 0.33 + 0.03 * b, 0.1, c));
      boy.head.rotation.y = 0.3;
      gaze(boy, 0.9, 0);
      look(boy, 'open', 'laugh');
    }
  },

  act_blocks(t, T, [name, ...beats]) {
    const { boy, toys: { blocks } } = this;
    const z = 0.3, x = -0.18;
    this.arrive('blocks', name, 0, 0, z);
    const { g, cubes } = blocks;
    // They come out in a heap: one by itself, the foot of the tower, and four beside it.
    const turn = [0, 0.2, -0.15, 0.1, -0.2];
    let holding = -1, held = 0;
    cubes.forEach((c, i) => {
      const at = beats[i], from = Math.max(name + 0.5, (beats[i - 1] ?? at - 0.5) + 0.03), u = clamp((t - from) / (at - from));
      const top = i * CUBE;
      let px = PILE[i][0], py = PILE[i][1], pz = 0, ry = turn[i];
      if (i === 0) py = 0.1 * Math.sin(clamp((t - at + 0.3) / 0.3) * PI);
      else if (u > 0) {
        const e = smooth(u), low = PILE[i][1];
        // Up first, then over, then down on the one below.
        px = mix(PILE[i][0], x, smooth((u - 0.15) / 0.6)); py = mix(low, top, smooth(u / 0.62)) + 0.14 * Math.sin(clamp(u) * PI); pz = 0.2 * Math.sin(e * PI); ry = turn[i] * (1 - e);
        if (u < 1) { holding = i; held = u; }
      }
      // The whole tower gives a little as each one lands.
      const hit = Math.max(0, ...beats.map((b, j) => (j >= i && t > b ? 0.05 * Math.exp(-(t - b) * 12) : 0)));
      c.position.set(px, py, pz);
      c.rotation.set(0, ry, i ? 0.05 * Math.sin(u * PI) : 0);
      c.scale.set(1 + hit * 0.5, 1 - hit, 1 + hit * 0.5);
    });
    const last = beats[beats.length - 1];
    // Up on his step, he takes each block out of the air in both hands and sets it down on the tower.
    this.step.visible = true;
    this.step.position.set(-0.76, 0, z - 0.02);
    boy.g.position.set(-0.76, 0.34, z - 0.02);
    this.watch(name);
    const work = ramp(t, beats[0] - 0.55, beats[0] - 0.25) * (1 - ramp(t, last + 0.25, last + 0.6));
    if (work > 0) {
      boy.g.rotation.y = 0.5 * work;
      const i = holding >= 0 ? holding : 0, c = cubes[i].position, cy = c.y + CUBE * 0.5;
      const lift = Math.max(0, cy - 1.22) * work;
      const crouch = clamp((0.95 - cy) / 0.6) * 0.42 * work;
      leg(boy, 0, crouch, crouch * 1.9); leg(boy, 1, crouch, crouch * 1.9);
      ground(boy, lift);
      const gx = g.position.x + c.x, gz = g.position.z + c.z;
      const grip = holding >= 0 ? work * smooth((held - 0.25) / 0.25) : work * 0.5 * during(t, beats[0] - 0.4, last + 0.3, 0.2);
      reach(this.root, boy, 0, gx - 0.17, Math.min(cy - 0.05, 0.94 + lift), gz + 0.14, grip); reach(this.root, boy, 1, gx - 0.02, cy + (holding >= 0 ? 0 : 0.18), gz - 0.12, grip);
      boy.head.rotation.y = -0.15 * work;
      gaze(boy, 0.8, cy > 0.8 ? 0.7 : -0.5);
      look(boy, 'open', 'laugh');
    }
    if (t > last) this.burst(x, 5 * CUBE + 0.08, z + 0.2, t - last, 0, 8, 0.4);
    if (t > last + 0.6) {
      const c = ramp(t, last + 0.6, last + 0.8);
      clapPose(boy, t - last, 0.42, c);
      boy.head.rotation.y = 0.15; gaze(boy, 0.6, 0.5);
      look(boy, (T % 2) > 1.2 ? 'happy' : 'open', 'laugh');
    }
  },

  act_teddy(t, T, [name, softly, cuddly]) {
    const { boy, toys: { teddy } } = this;
    const x = TX + 0.08, z = 0.18;
    this.arrive('teddy', name, x, 0, z);
    this.watch(name);
    // He comes close, opens his arms, and squeezes: once at "soft", once more at "cuddly".
    const come = ramp(t, softly - 0.7, softly - 0.1);
    const near = come;
    const press = (at, long) => { const u = t - at; return u < 0 ? smooth((u + 0.22) / 0.22) : u < long ? 1 : Math.exp(-(u - long) * 5) * Math.cos((u - long) * 13); };
    const k = clamp(near) * Math.max(-0.5, t < cuddly - 0.22 ? press(softly, Math.max(0.2, cuddly - softly - 0.55)) : press(cuddly, 1.35));
    const pat = t > cuddly + 2.2 ? 0.25 * Math.max(0, Math.sin((t - cuddly - 2.2) * 5)) : 0;
    const q = k + pat;
    teddy.squash.scale.set(1 - 0.1 * q, 1 + 0.045 * q, 1 + 0.12 * q);
    teddy.squash.rotation.z = -0.05 * q;
    teddy.head.rotation.set(0, -0.12 * near, 0.13 * near + 0.05 * Math.sin(T * 2) * near);
    teddy.arms.forEach(({ a, s }) => { if (s < 0) a.rotation.set(-1.15 * near - 0.35 * (1 - near), 0, mix(-0.5, 0.1, near)); });
    boy.g.position.set(mix(BX, x - 0.5, near), 0, mix(BZ, z + 0.34, near));
    if (near > 0 && near < 1) walkPose(boy, t * 2, Math.sin(near * PI));
    boy.g.rotation.y = 0.95 * near;
    boy.torso.rotation.z = -0.12 * near;
    if (near > 0) {
      reach(this.root, boy, 1, x + 0.02, 0.54, z + 0.2, near);
      reach(this.root, boy, 0, x - 0.02 + 0.04 * Math.sin(t * 5) * pat, 0.44, z + 0.52, near);
      // His cheek on its soft side; his face to the class, his eyes shut with joy.
      const rub = near * (t > cuddly - 0.1 ? 1 : 0.4);
      boy.head.rotation.set(0, -0.72 * near, (-0.3 - 0.07 * Math.sin((t - cuddly) * 5.5) * rub) * near);
      if (near > 0.6) look(boy, 'happy', t > cuddly + 1.5 ? 'laugh' : 'smile');
    }
  },

  act_doll(t, T, [name, wears, capped]) {
    const { boy, toys: { doll } } = this;
    const x = TX + 0.05, z = 0.1;
    this.arrive('doll', name, x, 0, z);
    this.step.visible = true;
    this.step.position.set(-0.98, 0, z + 0.12);
    boy.g.position.set(-0.98, 0.34, z + 0.12);
    // The cap: he has it behind him, holds it up, and sets it on her head as it is named.
    const show = ramp(t, name + 0.35, Math.max(name + 0.75, wears - 0.2)), over = ramp(t, wears, capped), done = ramp(t, capped + 0.1, capped + 0.5);
    this.watch(name);
    // She bends her head to him for it.
    const bow = during(t, wears - 0.2, capped + 0.15, 0.3);
    doll.body.rotation.z = 0.07 * bow;
    doll.head.rotation.z = 0.13 * bow;
    const please = t > capped + 0.3 ? Math.sin((t - capped - 0.3) * 1.9) * ramp(t, capped + 0.3, capped + 0.7) * (1 - 0.6 * ramp(t, 6.6, 7.4)) : 0;
    doll.head.rotation.y = 0.5 * please;
    doll.head.rotation.z += 0.09 * please;
    doll.arms.forEach(({ a, s }) => { a.rotation.z = s * (0.5 + 0.5 * done * (0.6 + 0.4 * Math.sin(t * 4))); });
    doll.cap.visible = show > 0.02;
    doll.head.updateWorldMatrix(true, false);
    S.copy(doll.worn);
    this.root.worldToLocal(doll.head.localToWorld(S));
    const headX = S.x, headY = S.y, headZ = S.z;
    if (done < 1) {
      boy.g.rotation.y = 0.35 * show;
      const sx = -0.8, sy = 0.6, sz = z + 0.55, side = smooth(over / 0.55), rise = smooth((over - 0.1) / 0.6), set = smooth((over - 0.55) / 0.45);
      // Out to the side of his own face, up, and down on her hair.
      P.set(mix(sx, headX, side), mix(sy, headY + 0.24, rise) - 0.24 * set, mix(sz, headZ, smooth((over - 0.4) / 0.5)));
      if (over < 1) {
        doll.cap.position.copy(doll.head.worldToLocal(this.root.localToWorld(V.copy(P))));
        doll.cap.rotation.x = -0.16 + 0.35 * (1 - over);
        doll.cap.scale.setScalar(Math.max(0.05, 0.9 * pop(show, 0, 0.9) * (1 - over) + over));
      }
      const g = show * (1 - done);
      boy.torso.rotation.z = -0.22 * over * (1 - done);
      reach(this.root, boy, 0, P.x - 0.16, Math.min(P.y - 0.04, 0.86), P.z + 0.2 * over + 0.12, g);
      reach(this.root, boy, 1, P.x - 0.1 * over + 0.3 * (1 - over) - 0.18 * over, P.y + 0.05, P.z - 0.12 * over + 0.12 * (1 - over), g);
      boy.head.rotation.y = 0.2 * show;
      gaze(boy, 0.8 * show, over > 0.1 ? 0.5 : -0.2);
      look(boy, 'open', 'laugh');
    }
    if (t > capped) this.burst(headX, headY + 0.12, headZ - 0.3, t - capped, 0, 8, 0.56);
    if (done > 0) {
      clapPose(boy, t - capped, 0.45, done);
      boy.head.rotation.y = 0.2; gaze(boy, 0.7, 0.1);
      look(boy, (T % 2.3) > 1.5 ? 'happy' : 'open', 'laugh');
    }
  },

  act_drum(t, T, [name, ...rest1]) {
    const { boy, toys: { drum } } = this;
    const beat = rest1[rest1.length - 1], dums = rest1.slice(0, -1);
    const x = TX + 0.2, z = -0.2;
    this.arrive('drum', name, x, 0, z, 1.16);
    this.step.visible = true;
    this.step.position.set(-1.18, 0, z + 0.42);
    this.step.scale.y = 0.42 / 0.34;
    boy.g.position.set(-1.18, 0.42, z + 0.42);
    this.watch(name);
    const ready = ramp(t, name + 0.25, Math.max(name + 0.5, dums[0] - 0.25));
    // Which stick comes down when: one stick for each "dum", then both in turn, fast, as "we beat the drum".
    const rollEnd = Math.min(beat + 2.3, 7.2), hits = dums.map((at, i) => [at, i % 2]);
    for (let at = beat, i = 0; at < rollEnd; at += 0.16, i += 1) hits.push([at, i % 2]);
    const rolling = t > beat - 0.02 && t < rollEnd;
    const down = [0, 1].map((i) => (rolling ? 0.5 + 0.5 * Math.cos(((t - beat) / 0.16 + i) * PI) : 0));
    let dip = 0;
    for (const [at, i] of hits) {
      const quick = at >= beat, u = t - at;
      const d = u < 0 ? smooth(1 + u / (quick ? 0.12 : 0.22)) : 1 - smooth(u / (quick ? 0.13 : 0.24));
      if (!rolling) down[i] = Math.max(down[i], d);
      if (u >= 0) dip = Math.max(dip, (quick ? 0.55 : 1) * Math.exp(-u * 9) * Math.cos(u * 26));
      if (!quick && u >= 0 && u < 0.45) this.burst(x - 0.1, 1.54, z, u, 0, 7, 0.4);
    }
    drum.skin.scale.y = 0.012 + 0.13 * Math.max(0, dip);
    drum.o.position.y = -0.02 * Math.max(0, dip);
    if (ready > 0) {
      boy.g.rotation.y = 0.75 * ready;
      drum.o.updateWorldMatrix(true, false);
      drum.sticks.forEach((stick, i) => {
        const d = down[i];
        // Where the knob strikes: on the near left of the skin.
        S.set(-0.36 + i * 0.12, DRUM.H + 0.05, 0.28 - i * 0.42);
        this.root.worldToLocal(drum.o.localToWorld(S));
        const away = 0.62 * (1 - d);
        const kx = S.x - 0.1 * (1 - d), ky = S.y + away, kz = S.z;
        const hx = -0.84 - 0.02 * i, hy = (i ? mix(1.32, 1.2, d) : mix(1.1, 1.0, d)), hz = z + 0.62 - i * 0.36;
        reach(this.root, boy, i, hx, hy, hz, ready);
        palm(this.root, boy, i, P);
        V.set(kx, ky, kz).sub(P).normalize();
        stick.visible = true;
        stick.position.copy(P);
        stick.quaternion.setFromUnitVectors(UP, V);
        stick.scale.setScalar(ready);
      });
      boy.head.rotation.y = -0.35 * ready;
      boy.head.rotation.x = 0.1 * Math.max(...down);
      gaze(boy, 0.7, -0.2);
      look(boy, t > beat && (T % 1.6) > 0.8 ? 'happy' : 'open', 'laugh');
    }
  },

  act_balloon(t, T, [name, ...ups]) {
    const { boy, toys: { balloon } } = this;
    const z = 0.35, LOW = 0.2, TOP = 1.04;
    this.watch(name);
    this.arrive('balloon', name, TX - 0.15, LOW, z, 1.12, 0.35);
    // One step higher at each "up".
    let k = 0;
    ups.forEach((at, i) => { const long = Math.min(0.4, ((ups[i + 1] ?? 9) - at) * 0.95); k += pop(t, at, long) / ups.length; });
    if (t > name + 0.12) balloon.g.position.y = mix(LOW, TOP, k) + 0.025 * Math.sin(T * 2.2);
    balloon.g.rotation.z = 0.05 * Math.sin(T * 1.6);
    boy.g.position.x = -1.26;
    const hold = ramp(t, name, name + 0.3);
    boy.g.rotation.y = 0.35 * hold;
    // The string runs out of his hands; his face follows it up.
    reach(this.root, boy, 1, -0.98, 0.64 + 0.03 * k, z + 0.4, hold); reach(this.root, boy, 0, -1.04, 0.5, z + 0.46, hold);
    palm(this.root, boy, 1, P);
    if (hold > 0.1) this.thread(balloon.string, P.x, P.y, P.z + 0.04, balloon.g.position.x, balloon.g.position.y + 0.01, balloon.g.position.z, 0.1 * (1 - k) + 0.02);
    boy.head.rotation.x = -0.3 * k * hold;
    boy.head.rotation.y = 0.15;
    gaze(boy, 0.7, mix(0.2, 1, k));
    const up = ups.some((at) => t > at - 0.05 && t < at + 0.28);
    if (up) look(boy, 'open', 'oh'); else blink(boy, T, 'laugh');
    const b = ups.reduce((a, at) => Math.max(a, during(t, at, at + 0.3, 0.12)), 0);
    ground(boy, 0.05 * b);
  },

  act_kite(t, T, [name, flies, high]) {
    const { boy, toys: { kite } } = this;
    const LOW = 0.16;
    this.watch(name);
    const v = this.arrive('kite', name, TX, LOW, 0.3, 1.08, 0.35);
    // It climbs in one long swing, and at the top it sways.
    const up = ramp(t, flies, Math.max(high + 0.5, flies + 1.3)), sway = ramp(t, flies + 0.6, flies + 1.8);
    if (v > 0) kite.g.position.set(TX - 0.18 * Math.sin(up * PI) + (0.22 * Math.sin((t - flies) * 1.7) - 0.12) * sway, mix(LOW, 1.3, up) + 0.03 * Math.sin(T * 2.6) * sway, mix(0.3, 0.02, up));
    kite.tilt.rotation.set(-0.12 * up, 0.22 * Math.sin(T * 1.9) * sway, 0.06 - 0.32 * Math.sin(up * PI) + 0.14 * Math.sin((t - flies) * 1.7 + 0.9) * sway);
    if (v > -0.4) this.tailOf(0.35 + 0.75 * up, 1.05, 1 - up);
    boy.g.position.x = -1.2;
    const hold = ramp(t, name - 0.1, name + 0.3), tug = Math.sin(t * 3.4) * sway;
    boy.g.rotation.y = 0.5 * hold;
    const rx = -0.86, ry = 0.54 + 0.05 * tug, rz = BZ + 0.3;
    reach(this.root, boy, 0, rx - 0.13, ry, rz + 0.02, hold); reach(this.root, boy, 1, rx + 0.15, ry + 0.03, rz - 0.06, hold);
    kite.reel.visible = hold > 0.05;
    kite.reel.position.set(rx + 0.01, ry + 0.015, rz + 0.02);
    kite.reel.rotation.set(-t * 9 * (up > 0 && up < 1 ? 1 : 0.15), 0.3, 0);
    kite.reel.scale.setScalar(Math.max(0.05, hold));
    kite.tilt.updateWorldMatrix(true, false);
    P.set(kite.tie[0], kite.tie[1], 0.02);
    this.root.worldToLocal(kite.tilt.localToWorld(P));
    if (v > 0) this.thread(kite.string, rx, ry + 0.06, rz, P.x, P.y, P.z, mix(0.12, 0.06, up));
    boy.head.rotation.x = -0.32 * up * hold;
    gaze(boy, 0.7, mix(0.2, 1, up));
    boy.torso.rotation.x = -0.08 * up;
    if (up > 0 && up < 0.6) look(boy, 'open', 'oh'); else blink(boy, T, 'laugh');
  },

  act_all(t, T, cue) {
    const { boy, toys } = this;
    this.shelf.visible = true;
    const love = cue[10];
    let lit = -1;
    ORDER.forEach((name, i) => { if (t >= cue[i] - 0.03 && t < love) lit = i; });
    const X = -1.52;
    boy.g.position.set(X, 0, 0.55);
    blink(boy, T, 'laugh');

    ORDER.forEach((name, i) => {
      const row = i < 5 ? ROW_BACK : ROW_NEAR, toy = toys[name], { k, yaw = 0, up = 0 } = SMALL[name];
      const u = t - cue[i], end = Math.min(0.75, (cue[i + 1] ?? cue[i] + 0.75) - cue[i] + 0.15);
      const hop = u > 0 && u < end ? Math.sin((u / end) * PI) : 0;
      const cheer = t > love ? 0.05 * Math.max(0, Math.sin((t - love) * 5 - i * 0.6)) * (1 - ramp(t, love + 2.6, love + 3)) : 0;
      const size = k * (1 + 0.2 * hop);
      toy.g.visible = true;
      toy.g.position.set(row.x[i % 5], row.y + up + 0.13 * hop + cheer, row.z + 0.08 * hop);
      toy.g.scale.setScalar(size);
      toy.g.rotation.set(0, yaw, 0);
      this.smallTrain(name);
      if (name === 'ball') toy.roll.rotation.y = 0.5 + 2 * smooth(u / 0.7);
      if (name === 'top') { toy.lean.rotation.z = -0.1 + 0.1 * Math.sin(T * 2); if (hop) { toy.still.visible = false; toy.fast.visible = true; toy.lean.rotation.z = 0; } }
      if (name === 'doll') toy.head.rotation.y = 0.5 * Math.sin(clamp(u / 0.8) * PI);
      if (name === 'drum') toy.skin.scale.y = 0.012 + 0.12 * hop;
      if (name === 'teddy') toy.squash.scale.set(1 + 0.07 * hop, 1 - 0.07 * hop, 1 + 0.07 * hop);
      if (name === 'balloon') {
        toy.g.position.y += 0.02 * Math.sin(T * 2.2);
        this.thread(toy.string, row.x[3] + 0.02, 0.01, row.z, row.x[3], toy.g.position.y + 0.02, row.z, 0);
        toy.string.visible = false;
      }
      if (name === 'kite') { toy.g.position.y += 0.02; toy.tilt.rotation.z = 0.12 * Math.sin(T * 1.8); this.tailOf(0.3, 0.01); toys.kite.tail.visible = false; toys.kite.bows.forEach((b) => { b.visible = false; }); }
      if (i === lit) {
        const y = toy.g.position.y + 0.33;
        this.glow.visible = true;
        this.glow.position.set(toy.g.position.x, y, row.z - 0.28);
        this.glow.scale.setScalar(1.15 * smooth(u / 0.15));
        this.glow.material.opacity = 0.95;
        this.burst(toy.g.position.x, y, row.z - 0.2, u, 0, 8, 0.42);
      }
    });
    // He points along, with his whole arm; his eyes go from toy to toy.
    if (lit >= 0) {
      const tx = lit < 5 ? ROW_BACK.x[lit] : ROW_NEAR.x[lit - 5], far = clamp((tx + 1.2) / 3);
      hand(boy, 1, 0.33, lit < 5 ? 0.25 : 0.14, 0.12, ramp(t, 0.1, 0.4));
      boy.head.rotation.y = 0.2 + 0.35 * far;
      gaze(boy, 0.5 + 0.5 * far, lit < 5 ? 0.6 : -0.1);
    }
    // "I love my toys!": the teddy jumps into his arms.
    const come = clamp((t - love + 0.35) / 0.5), v = t - love;
    if (come > 0) {
      const e = smooth(come), { teddy } = toys, k = mix(SMALL.teddy.k, 0.28, e);
      const hug = ramp(t, love, love + 0.3), squeeze = hug * (0.6 + 0.4 * Math.sin(v * 5)), rock = 0.09 * Math.sin(v * 3.2) * hug;
      const wave = ramp(t, love + 1.35, love + 1.65);
      teddy.g.position.set(mix(ROW_NEAR.x[0], X + 0.06, e), mix(0, 0.23, e) + 0.35 * Math.sin(come * PI), mix(ROW_NEAR.z, 0.55 + 0.22, e));
      teddy.g.scale.setScalar(k);
      teddy.g.rotation.set(0, 0, rock);
      teddy.squash.scale.set(1 - 0.06 * squeeze, 1 + 0.03 * squeeze, 1);
      boy.torso.rotation.z = rock;
      boy.head.rotation.set(0.05, 0.05, -0.14 * hug + rock);
      reach(this.root, boy, 0, X - 0.02, 0.44, 0.55 + 0.42, hug);
      reach(this.root, boy, 1, X + 0.14, 0.36, 0.55 + 0.42, hug);
      if (wave > 0) wavePose(boy, 0, t, wave);
      look(boy, v < 1.35 || (v % 2) > 1.5 ? 'happy' : 'open', 'laugh');
      gaze(boy, 0, 0);
    }
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.words?.forEach((w) => { w.parts.forEach(({ el }) => el.remove()); w.card.remove(); });
  },
});
