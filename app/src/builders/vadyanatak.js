/**
 * "The names of musical instruments", played.
 *
 * One small boy on a low round stand, on one plain warm page, plays nine
 * instruments one after another, and a little blue bird on the edge of the
 * stand listens. On each step the instrument comes up big as its name is
 * said; then he plays it the way the voice says it is played: his hands tap
 * the tabla, light runs along the sitar's many strings, the harmonium's keys
 * go down under his finger while his other hand works the bellows, his
 * cheeks puff at the flute, he plucks the guitar, beats the drum with two
 * sticks, blows the trumpet so loud that the bird hops back, draws the bow
 * over the violin, and walks his fingers along the piano.
 *
 * The boy and the bird are vadya-baal.js, the instruments vadya-yantra.js,
 * and the places and the second each word is said (for each language)
 * vadya-plan.js. The names are the lesson's own objects, written by
 * tools/build/instruments.js; this file only lets each one come up at the
 * moment it is said.
 *
 * Nothing here remembers anything: every frame is worked out from the step
 * and the seconds into it, so a paused lesson holds still and every headset
 * shows the same.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { place } from './terrain.js';
import { ACTS, LEAVE, PLACE, TIMES, VADYA_COLOURS as INK } from './vadya-plan.js';
import { bend, bird, birdLooks, blink, gaze, lips, look, made, player, puff, rest, slab, smooth, touch, tube, walk, wave, welcome } from './vadya-baal.js';
import { BOW, PIANO, STICK, TRUMPET, buildAll, light, note, press } from './vadya-yantra.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const after = (t, from, over = 0.3) => smooth((t - from) / over);
/** Comes up from nothing, a little too big, and settles. */
const pop = (t, from, over = 0.5) => {
  const k = clamp01((t - from) / over);
  if (k <= 0) return 0.0001;
  const c = 1.5, q = k - 1;
  return 1 + (c + 1) * q * q * q + c * q * q;
};
/** A note struck at second 0: strong at once, then dying away. */
const ring = (since, fade = 0.45) => (since < 0 ? 0 : Math.exp(-since / fade) * Math.min(1, since / 0.03));

const { stand, glow } = PLACE, FLOOR = stand.top;
const NOTE_COLOURS = ['#e8395b', '#1c9e94', '#f59a1b', '#7a4fc9', '#2f7fd6', '#5fae2d'];
const A = new THREE.Vector3(), B = new THREE.Vector3(), W = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function theSet() {
  const group = new THREE.Group();
  const light = new THREE.Mesh(new THREE.CircleGeometry(glow.r, 80), new THREE.MeshBasicMaterial({ color: INK.glow, fog: false, toneMapped: false }));
  light.position.set(glow.x, glow.y, glow.z);
  light.userData.castShadow = false; light.userData.receiveShadow = false;
  const round = (r, h, y, color, shade) => ({ geometry: new THREE.CylinderGeometry(1, 1, h, 80), matrix: place(stand.x, y, stand.z, { sx: stand.rx + r, sz: stand.rz + r }), color, shade });
  group.add(light, made([
    round(0, 0.06, FLOOR - 0.03, INK.stand), round(-0.035, FLOOR - 0.06, (FLOOR - 0.06) / 2, INK.standSide, [0.85, 1]), round(0.05, 0.05, 0.025, INK.standFoot),
  ]));
  return group;
}

/** Where the nine stand in a row on the hello: x, size, and how each is turned. */
const ROW = {
  tabla: { x: -1.17, s: 0.3 },
  sitar: { x: -0.86, s: 0.245, up: 0.34 },
  harmonium: { x: -0.56, s: 0.225, rx: 0.35, up: 0.13 },
  flute: { x: -0.29, s: 0.2, rz: -1.2, up: 0.34, dx: 0.06 },
  guitar: { x: -0.02, s: 0.27, up: 0.35 },
  drum: { x: 0.28, s: 0.29, rx: 0.2 },
  trumpet: { x: 0.6, s: 0.25, rz: 0.72, up: 0.3, dx: -0.14 },
  violin: { x: 0.86, s: 0.37, up: 0.335 },
  piano: { x: 1.17, s: 0.175 },
};

AFRAME.registerComponent('vadyanatak', {
  init() {
    const root = new THREE.Group();
    this.root = root;
    root.add(theSet());
    this.boy = player();
    this.bird = bird();
    this.things = buildAll();
    this.cushion = made([tube(1, 1, 0.8, 0, 0.5, 0, '#ef8354', {}, 34, [0.88, 1.04]), tube(0.97, 1.0, 0.1, 0, 0.95, 0, '#f79b6c', {}, 34), tube(1.03, 1.03, 0.1, 0, 0.06, 0, '#ffc845', {}, 34)]);
    this.rack = made([slab(1.2, 0.2, 0.5, 0, 0.1, 0, '#8a421b'), slab(1.3, 0.04, 0.56, 0, 0.02, 0, '#6f2c12')]);
    this.notes = Array.from({ length: 12 }, (_, i) => note(NOTE_COLOURS[i % NOTE_COLOURS.length], i % 3 === 1));
    this.nine = ACTS.slice(1);
    root.add(this.boy.group, this.bird.group, this.cushion, this.rack, ...this.notes, this.things.bow, ...this.things.sticks);
    for (const name of this.nine) { this.things[name].group.rotation.order = 'YXZ'; root.add(this.things[name].group); }
    this.el.setObject3D('life', root);
  },

  remove() {
    this.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    this.el.removeObject3D('life');
  },

  tick() {
    const act = ACTS[Math.min(stepNumber(), ACTS.length) - 1];
    const t = stepSeconds(), clock = ACTS.indexOf(act) * 5.3 + t;
    const said = TIMES[this.tongue()][act];
    const { boy, things } = this;

    for (const name of this.nine) things[name].group.visible = false;
    for (const thing of [this.cushion, this.rack, things.bow, ...things.sticks, ...this.notes]) thing.visible = false;
    this.used = 0;
    this.quiet(act);
    boy.group.scale.setScalar(1);
    boy.group.rotation.set(0, 0, 0);

    /** How far the step has come in (0 to 1), and gone out again for the next. The last step stays. */
    this.stay = act === 'piano' ? 1 : 1 - after(t, LEAVE, 0.36);
    this.come = after(t, 0.08, 0.6) * this.stay;
    this.play = after(t, Math.max(said.name + 0.1, said.fact - 0.75), 0.5) * this.stay;
    this.names(act, act === 'hello' ? said.fact : said.name, t);
    this.listen(clock, t, said, act);
    this[act](t, said, clock);
  },

  /** The language the voice is speaking: the folder its clip is in, or the page's own. */
  tongue() {
    const src = document.querySelector('#voice')?.components?.sound?.data?.src ?? '';
    const heard = String(src).match(/audio\/(\w\w)\//)?.[1] ?? document.body.dataset.lang;
    return TIMES[heard] ? heard : 'en';
  },

  /** The name comes up as it is said, the letters first and the Hindi just after. */
  names(act, at, t) {
    const key = act[0].toUpperCase() + act.slice(1);
    for (const [id, wait] of [[`word${key}`, -0.06], [`word${key}Two`, 0.06], [`hindi${key}`, 0.2]]) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.object3D.scale.setScalar(pop(t, at + wait, 0.36));
      const halo = el.components?.letter3d?.glow;
      if (halo) halo.visible = false;
    }
  },

  /** Every moving part of the instrument on this step back at rest. */
  quiet(act) {
    const it = this.things[act];
    if (!it) return;
    it.strings?.forEach((string) => { string.position.x = 0; light(string, 0); });
    it.keys?.whites.forEach((key) => { press(key, 0); light(key, 0); });
    it.keys?.blacks.forEach((key) => { press(key, 0); light(key, 0); });
  },

  /** Stand an instrument somewhere. `s` is its size as built times this. */
  hold(name, x, y, z, { rx = 0, ry = 0, rz = 0 } = {}, s = 1) {
    const g = this.things[name].group;
    g.visible = s > 0.001;
    g.position.set(x, y, z);
    g.rotation.set(rx, ry, rz);
    g.scale.setScalar(Math.max(0.0001, s));
    g.updateWorldMatrix(true, true);
    return g;
  },
  /** How big an instrument is now: it comes up just as its name is said. */
  grown(t, said) { return pop(t, Math.max(0.05, said.name - 0.42), 0.5) * this.stay; },

  /** A cushion under the boy, `high` metres. */
  seat(x, z, high, r = 0.36) {
    this.cushion.visible = high > 0.01;
    this.cushion.position.set(x, FLOOR, z);
    this.cushion.scale.set(r, Math.max(0.001, high), r);
  },

  /** A music note born at `at` that floats `drift` metres and fades. */
  float(t, born, at, drift, size = 1, life = 1.7) {
    const age = t - born;
    if (age <= 0 || age >= life || this.used >= this.notes.length) return;
    const mesh = this.notes[this.used];
    this.used += 1;
    const k = age / life, ease = 1 - (1 - k) ** 1.7;
    mesh.visible = true;
    mesh.position.set(at.x + drift[0] * ease + 0.035 * Math.sin(age * 5 + born * 3), at.y + drift[1] * ease, at.z + (drift[2] ?? 0) * ease);
    mesh.rotation.z = 0.22 * Math.sin(age * 4 + born * 2);
    mesh.scale.setScalar(size * Math.min(1, age / 0.18) * (1 - smooth((k - 0.72) / 0.28)) + 0.0001);
    // Which colour goes by when it was born, so a note keeps its own to the end.
    const color = NOTE_COLOURS[Math.abs(Math.round(born * 10)) % NOTE_COLOURS.length];
    mesh.material.color.set(color); mesh.material.emissive.set(color);
  },
  /** Notes one after another, `gap` seconds apart, from `from` on; `where(i)` gives [place, drift, size]. */
  stream(t, from, gap, where, life = 1.7) {
    const last = Math.floor((Math.min(t, LEAVE - 0.5) - from) / gap);
    for (let i = Math.max(0, last - 5); i <= last; i += 1) { const [at, drift, size] = where(i); this.float(t, from + i * gap, at, drift, size, life); }
  },

  /** The bird: on the right edge of the stand, nodding along once the music starts. */
  listen(clock, t, said, act) {
    const b = this.bird, on = act === 'hello' ? 0 : after(t, said.fact, 0.4) * this.stay;
    // He is on the right edge of the stand; for the trumpet he flies over to the left edge, where its bell will be, and
    // stays there for the violin. On the hello and at the piano he goes up on to the piano's lid.
    const right = [1.36, FLOOR, -2.2], left = [-1.36, FLOOR, -2.2], lid = [0.98, FLOOR + 1.255, -2.48];
    const flight = {
      hello: [right, [1.17, FLOOR + 0.225, -1.96], said.fact + 0.75, 0.4, 0.2],
      trumpet: [right, left, 0.02, 0.8, 0.75],
      violin: [left, left, 0, 1, 0],
      piano: [left, lid, said.name - 0.1, 0.75, 0.55],
    }[act] ?? [right, right, 0, 1, 0];
    const [from, to, off, over, high] = flight, up = after(t, off, over) * (act === 'hello' ? this.stay : 1), air = Math.sin(Math.PI * up);
    // Over the middle he passes behind the boy.
    b.group.position.set(mix(from[0], to[0], up), mix(from[1], to[1], up) + high * air, mix(from[2], to[2], up) - (high > 0.3 ? 0.9 : 0) * air);
    b.group.rotation.set(0, b.group.position.x < 0 ? 0.5 : -0.5, 0);
    b.group.scale.setScalar(act === 'hello' ? mix(1.12, 0.8, up) : 1.12);
    b.body.position.y = 0.022 * Math.abs(Math.sin(t * 5.2)) * on;
    b.body.rotation.set(0, 0, 0.12 * Math.sin(t * 5.2) * on);
    birdLooks(b, on > 0.5 && t % 3.1 > 1.2 ? 'happy' : (clock % 3.3 < 0.12 ? 'happy' : 'open'), 0, high > 0.3 && air > 0.02 ? 0.6 + 0.4 * Math.sin(t * 40) : 0.12 * on * Math.abs(Math.sin(t * 5.2)));
  },

  /* ------------------------------------------------------------ the acts */

  /** "Hello kids!": he walks in and waves; at "musical instruments" the nine peep up in a row. */
  hello(t, said, clock) {
    const { boy, things } = this;
    const k = clamp01(t / 1.15), gone = 1.2 * (1 - (1 - k) ** 1.6), going = 1 - after(t, 0.85, 0.3);
    const seen = said.fact - 0.15, lift = 0.21 * after(t, seen - 0.5, 0.5) * this.stay;
    rest(boy, clock);
    boy.group.position.set(-1.2 + gone, FLOOR + lift, mix(-2.25, -2.66, after(t, seen - 0.6, 0.6)));
    boy.group.rotation.y = 0.9 * going;
    walk(boy, gone * 1.3, going);
    this.seat(boy.group.position.x, -2.66, lift, 0.4);
    const out = after(t, seen, 0.5) * this.stay;
    wave(boy, 0, t, after(t, said.name - 0.1, 0.35) * (1 - after(t, seen - 0.35, 0.35)));
    welcome(boy, out);
    blink(boy, clock, 'laugh');
    if (t > seen + 1 && (t % 2.4) < 1.3) look(boy, 'happy', 'laugh');
    gaze(boy, 0, -0.5 * out);
    this.nine.forEach((name, i) => {
      const r = ROW[name], born = seen + i * 0.09;
      const hop = 0.05 * Math.abs(Math.sin((t - born) * 3.4 + i * 0.5)) * after(t, born + 0.6, 0.4);
      this.hold(name, r.x + (r.dx ?? 0), FLOOR + (r.up ?? 0) * r.s * (name === 'flute' ? 5 * 0.6 : 1) + hop * this.stay, -1.93, { rx: r.rx ?? 0, rz: r.rz ?? 0 }, r.s * pop(t, born, 0.42) * this.stay);
    });
    things.harmonium.pump(0.35);
    this.stream(t, seen + 0.4, 0.42, (i) => [A.set((i % 2 ? 1 : -1) * (0.62 + 0.27 * (i % 3)), 1.12, -2.45).clone(), [0.05 * (i % 2 ? 1 : -1), 0.62], 0.9], 1.9);
  },

  /** "It is played with the hands." He sits behind the pair and taps one skin and then the other. */
  tabla(t, said, clock) {
    const { boy, things } = this, { drums } = things.tabla;
    rest(boy, clock, this.come, 0.7);
    boy.group.position.set(0.02, FLOOR, -2.7);
    this.seat(0.02, -2.7, 0.63 * this.come);
    boy.body.rotation.x = 0.28 * this.come;
    boy.head.rotation.x = -0.2 * this.come;
    this.hold('tabla', 0, FLOOR + 0.13, -2.18, {}, 1.15 * this.grown(t, said));
    drums.forEach((d, i) => { d.group.rotation.set(0.42, 0, i ? -0.06 : 0.06); });
    things.tabla.group.updateWorldMatrix(true, true);
    blink(boy, clock, 'smile');
    welcome(boy, this.come);
    const beat = 0.36, since = t - said.fact, n = Math.floor(since / beat);
    drums.forEach((d, i) => {
      // This hand's own taps: every second beat; `ago` since its last, `soon` until its next.
      const last = Math.floor((n - i) / 2) * 2 + i, ago = since - last * beat, phase = clamp01(ago / (2 * beat));
      const struck = since >= i * beat && t < LEAVE;
      const lift = struck ? 0.2 * Math.sin(Math.PI * phase) : 0.2 * (1 - after(since - i * beat, -0.18, 0.18));
      d.skin.scale.y = 0.012 + (struck ? 0.12 * ring(ago, 0.12) : 0);
      A.set((i ? -0.03 : 0.03), 0.02 - (d.skin.scale.y - 0.012) * 0.7, -d.r * 0.42);
      d.group.localToWorld(A.setY(d.high + A.y));
      A.y += lift; A.z -= lift * 0.35;
      touch(boy, i, A, [i ? -0.12 : 0.12, -0.5, 0.85], [0, -0.8, -0.55], { much: this.play, out: [1, -0.25, -0.3] });
      bend(boy, i, 0.15);
    });
    if (since > 0) { look(boy, (t % 2.6) < 1.5 ? 'happy' : 'open', 'laugh'); gaze(boy, Math.sin(since * 4) * 0.4, -0.8); boy.head.rotation.z += 0.07 * Math.sin((since / beat) * Math.PI / 2); }
    this.stream(t, said.fact, beat * 2, (i) => [W.set(i % 2 ? 0.86 : -0.82, 1.42, -2.2).clone(), [i % 2 ? 0.2 : -0.2, 0.5], 1.05]);
  },

  /** "It has many strings." A light runs over the strings one by one as his finger strums them. */
  sitar(t, said, clock) {
    const { boy, things } = this, it = things.sitar;
    const x = -0.16;
    rest(boy, clock, this.come, 0.42);
    boy.group.position.set(x, FLOOR, -2.5);
    this.seat(x, -2.5, 0.35 * this.come, 0.42);
    this.hold('sitar', x - 0.2, FLOOR + 0.47, -2.12, { rx: -0.05, rz: -0.76 }, 1.13 * this.grown(t, said));
    blink(boy, clock, t > said.fact ? 'laugh' : 'smile');
    welcome(boy, this.come);
    this.strum(t, said, it, { slow: 0.2, quick: 0.075, y: 0.02, reach: 0.105 });
    // The other hand holds the neck, and slides along the frets.
    const slide = 0.74 + 0.05 * Math.sin((t - said.fact) * 2.1);
    it.group.localToWorld(A.set(-0.02, slide, 0.045));
    touch(boy, 1, A, [-0.75, 0.55, 0.35], [-0.25, 0.1, 0.9].map((v) => -v), { much: this.play, out: [0.9, -0.6, 0.1] });
    bend(boy, 1, 0.5 * this.play);
    boy.head.rotation.z += 0.07 * Math.sin((t - said.fact) * 2.4) * this.play;
    gaze(boy, -0.3 * this.play, -0.7 * this.play);
    this.stream(t, said.fact + 0.3, 0.75, (i) => [W.set(-0.86 - 0.08 * (i % 2), 0.95, -2.1).clone(), [-0.16 + 0.14 * (i % 3), 0.72], 1.05]);
  },

  /**
   * A hand going over the strings of a sitar or a guitar: first slowly, each
   * string lit and shaking as the finger crosses it, then in quicker sweeps.
   */
  strum(t, said, it, { slow, quick, y, reach }) {
    const { boy } = this, since = t - said.fact, count = it.strings.length;
    // Sweeps, one after another: when each starts, and how long it takes over a string.
    const sweeps = [[0, slow]];
    for (let s = count * slow + 0.35; s < 6; s += count * quick + 0.4) sweeps.push([s, quick]);
    let across = -reach, off = 0;
    for (let k = 0; k < sweeps.length; k += 1) {
      const [from, each] = sweeps[k], next = sweeps[k + 1]?.[0] ?? 99, end = from + count * each;
      if (since >= from && since < end) { across = mix(-reach, reach, (since - from) / (end - from)); off = 0; }
      else if (since >= end && since < next) { const b = clamp01((since - end) / (next - end)); across = mix(reach, -reach, smooth(b)); off = Math.sin(Math.PI * b); }
      it.strings.forEach((string, i) => {
        const hit = since - from - (((string.userData.at + reach) / (2 * reach)) * count * each);
        const loud = t < LEAVE ? ring(hit, each === slow ? 0.6 : 0.35) : 0;
        if (hit < 0 || since > next + 0.4) return;
        // The light is on one string, or two, at a time; the string goes on shaking after it.
        light(string, t < LEAVE ? ring(hit, each === slow ? 0.13 : 0.08) * 1.15 : 0);
        string.position.x = 0.011 * loud * Math.sin(hit * 62 + i);
      });
    }
    it.group.localToWorld(A.set(across, y, it.face + 0.012));
    B.set(0, 0, 1).transformDirection(it.group.matrixWorld);
    A.addScaledVector(B, 0.09 * off);
    // Fingers lie along the strings' face, pointing across them.
    touch(boy, 0, A, [0.8, -0.5, -0.3], [0.2, -0.2, -0.95], { much: this.play, out: [1, 0.25, 1.1] });
    bend(boy, 0, [0.0, 0.35, 0.6, 0.7]);
  },

  /** "We press its keys to play." One hand works the bellows; a finger of the other walks over the keys. */
  harmonium(t, said, clock) {
    const { boy, things } = this, it = things.harmonium, since = t - said.fact;
    rest(boy, clock, this.come, 0.72);
    boy.group.position.set(-0.1, FLOOR, -2.66);
    this.seat(-0.1, -2.66, 0.65 * this.come);
    boy.body.rotation.x = 0.4 * this.come;
    boy.head.rotation.x = -0.3 * this.come;
    const size = 1.12 * this.grown(t, said);
    this.hold('harmonium', 0, FLOOR + 0.15, -2.14, { rx: 0.4 }, size);
    this.rack.visible = size > 0.01; this.rack.position.set(0, FLOOR, -2.24); this.rack.scale.setScalar(size);
    const open = 0.5 - 0.5 * Math.cos(Math.max(0, since + 0.6) * 3.3);
    it.pump(0.12 + 0.88 * open * this.play);
    it.group.updateWorldMatrix(true, true);
    blink(boy, clock, since > 0 ? 'laugh' : 'smile');
    welcome(boy, this.come);
    // The tune: which white key on each beat.
    this.tune(t, since, it.keys, [2, 3, 4, 3, 2, 4, 5, 4, 3, 2, 1, 2, 3], 0.4, 0);
    it.back.localToWorld(A.copy(it.grip));
    touch(boy, 1, A, [-0.1, -0.35, 0.95], [0, -0.95, -0.3], { much: this.play, grip: true, out: [1, -0.1, -0.2] });
    bend(boy, 1, 0.75 * this.play);
    gaze(boy, -0.45 * this.play, -0.9 * this.play);
    boy.head.rotation.z += 0.06 * Math.sin(since * 3.9) * this.play;
    this.stream(t, said.fact, 0.8, (i) => [W.set(i % 2 ? 0.95 : -0.98, 1.2, -2.2).clone(), [i % 2 ? 0.1 : -0.1, 0.62], 1.05]);
  },

  /** One finger of hand `i` along a list of white keys, a key a beat; the key goes down and lights. */
  tune(t, since, keys, list, beat, i, f = [0.05, -0.62, 0.78], n = [0, -0.78, -0.62], out = [1, -0.2, -0.3], near = 0.7) {
    const n0 = Math.min(list.length - 1, Math.max(0, Math.floor(since / beat))), part = since - n0 * beat, done = since > list.length * beat || t > LEAVE;
    const key = keys.whites[list[n0]], next = keys.whites[list[Math.min(list.length - 1, n0 + 1)]];
    list.forEach((k, j) => {
      const ago = since - j * beat;
      if (ago < 0 || ago > beat * 2.2 || done) return;
      light(keys.whites[k], ago < beat * 0.7 ? 1 : 1 - (ago - beat * 0.7) / (beat * 0.8), '#ffb61f');
    });
    const down = since < 0 || done ? 0 : part < beat * 0.62 ? smooth(part / 0.07) : 1 - smooth((part - beat * 0.62) / 0.09);
    press(key, down);
    const go = smooth((part - beat * 0.68) / (beat * 0.32)), here = A, there = B;
    key.updateWorldMatrix(true, false); next.updateWorldMatrix(true, false);
    key.localToWorld(here.set(0, keys.tall / 2 + 0.014, keys.long * near));
    next.localToWorld(there.set(0, keys.tall / 2 + 0.014, keys.long * near));
    here.lerp(there, since < 0 ? 0 : go);
    here.y += since < 0 ? 0.07 * (1 - after(since, -0.12, 0.12)) : 0.05 * Math.sin(Math.PI * go);
    // The finger that presses is the second; the hand is moved over so that it is that one on the key.
    touch(this.boy, i, here, f, n, { much: this.play, out });
    bend(this.boy, i, [0.55, 0, 0, 0.55]);
  },

  /** "We blow into it to play." Held level at the lips; his cheeks puff, his fingers lift, notes float out of the far end. */
  flute(t, said, clock) {
    const { boy, things } = this, since = t - said.fact, x = 0.62;
    rest(boy, clock);
    boy.group.position.set(mix(0, x, this.come), FLOOR, mix(-2.5, -2.3, this.come));
    boy.head.rotation.y = -0.12 * this.come;
    blink(boy, clock, 'smile');
    welcome(boy, this.come * (1 - this.play));
    lips(boy, A);
    boy.body.rotation.y = -0.3 * this.play;
    lips(boy, A);
    const up = this.play, dip = 0.018 * Math.sin(since * 2.2) * this.play;
    // It comes level in front of him as it is named, and rises to his lips.
    this.hold('flute', A.x - 0.02, A.y - 0.072 - 0.3 * (1 - up), A.z + 0.03 + 0.1 * (1 - up), { rz: dip }, 1.0 * this.grown(t, said));
    const blows = since > 0 && t < LEAVE;
    if (up > 0.9) look(boy, blows && (since % 2.4) > 0.5 ? 'happy' : 'open', 'blow');
    puff(boy, blows ? 0.75 + 0.25 * Math.sin(since * 6) : 0);
    const g = things.flute.group;
    [[0, -0.68], [1, -0.38]].forEach(([i, at]) => {
      g.localToWorld(A.set(at, 0.032, 0.066));
      touch(boy, i, A, i ? [-0.3, 0.9, -0.12] : [-0.1, 0.97, -0.12], [0, -0.1, -1], { much: Math.max(this.play, after(t, said.name + 0.05, 0.4) * this.stay), out: [0.7, -0.8, 0.1] });
      // Fingers lift from the holes in turn.
      bend(boy, i, [0, 1, 2, 3].map((k) => (blows && Math.sin(since * 5.2 + k * 1.7 + i * 2.4) > 0.45 ? -0.65 : 0.12)));
    });
    this.stream(t, said.fact + 0.1, 0.5, (i) => [W.set(-1.2, 1.62, -2.0).clone(), [-0.24 + 0.17 * (i % 3), 0.42 - 0.08 * (i % 2)], 1.15]);
  },

  /** "We pluck its strings." One string after another. */
  guitar(t, said, clock) {
    const { boy, things } = this, it = things.guitar, x = -0.12;
    rest(boy, clock);
    boy.group.position.set(mix(0, x, this.come), FLOOR + 0.12 * this.come, mix(-2.5, -2.45, this.come));
    this.seat(boy.group.position.x, -2.45, 0.12 * this.come, 0.42);
    this.hold('guitar', x - 0.17, FLOOR + 0.54, -2.1, { rx: -0.03, rz: -0.88 }, 1.13 * this.grown(t, said));
    blink(boy, clock, t > said.fact ? 'laugh' : 'smile');
    welcome(boy, this.come);
    this.strum(t, said, it, { slow: 0.26, quick: 0.11, y: 0.02, reach: 0.095 });
    it.group.localToWorld(A.set(-0.03, 0.72 + 0.06 * Math.sign(Math.sin((t - said.fact) * 2.6)) * this.play * after(t, said.fact, 0.2), 0.045));
    touch(boy, 1, A, [-0.72, 0.55, 0.35], [0.25, -0.1, -0.9], { much: this.play, out: [0.9, -0.6, 0.1] });
    bend(boy, 1, 0.5 * this.play);
    boy.body.rotation.z += 0.04 * Math.sin((t - said.fact) * 3.4) * this.play;
    gaze(boy, -0.3 * this.play, -0.8 * this.play);
    this.stream(t, said.fact, 0.72, (i) => [W.set(-0.88 - 0.07 * (i % 2), 1.0, -2.1).clone(), [-0.12 + 0.14 * (i % 3), 0.7], 1.05]);
  },

  /** "It is played with sticks." Left, right, left, right. */
  drum(t, said, clock) {
    const { boy, things } = this, it = things.drum, since = t - said.fact, beat = 0.34;
    rest(boy, clock);
    const raise = 0.31 * this.come;
    boy.group.position.set(0, FLOOR + raise, mix(-2.5, -2.72, this.come));
    this.seat(0, boy.group.position.z, raise);
    boy.body.rotation.x = 0.16 * this.come;
    boy.head.rotation.x = -0.12 * this.come;
    this.hold('drum', 0, FLOOR + 0.27, -2.26, { rx: 0.42 }, 1.04 * this.grown(t, said));
    blink(boy, clock, 'laugh');
    const n = Math.floor(since / beat);
    let dent = 0;
    [0, 1].forEach((i) => {
      const last = Math.floor((n - i) / 2) * 2 + i, ago = since - last * beat, phase = clamp01(ago / (2 * beat));
      const struck = since >= i * beat && t < LEAVE;
      const high = struck ? Math.sin(Math.PI * phase) ** 0.8 : 1 - after(since - i * beat, -0.15, 0.15);
      if (struck) dent = Math.max(dent, 0.11 * ring(ago, 0.13));
      const s = i ? 1 : -1;
      // Where the head of the stick is, and where the hand that holds it is.
      it.group.localToWorld(A.set(s * 0.25, it.high + 0.04, -0.04));
      A.y += 0.3 * high; A.x += s * 0.2 * high;
      const hand = B.set(boy.group.position.x + s * (0.56 + 0.06 * high), 1.42 + 0.16 * high, -2.42);
      touch(boy, i, hand, [-s * 0.55, -0.1, 0.8], [0, -1, 0], { much: this.play, grip: true, out: [1, -0.5, -0.3] });
      bend(boy, i, 1.5 * this.play);
      const stick = things.sticks[i];
      stick.visible = this.play > 0.55;
      boy.arms[i].hand.getWorldPosition(B);
      W.copy(A).sub(B).normalize();
      // Its head at A (or as near as it is long), its handle through the hand.
      const long = STICK + 0.04;
      if (A.distanceTo(B) > long) A.copy(B).addScaledVector(W, long);
      stick.position.copy(A);
      stick.quaternion.setFromUnitVectors(UP, W);
    });
    it.skin.scale.y = 0.012 + dent;
    if (this.play < 0.55) welcome(boy, this.come * (1 - this.play));
    if (since > 0) { look(boy, (t % 2.8) < 1.6 ? 'happy' : 'open', 'laugh'); gaze(boy, 0, -0.7); boy.head.rotation.z += 0.08 * Math.sin((since / beat) * Math.PI / 2); }
    this.stream(t, said.fact, beat * 2, (i) => [W.set(i % 2 ? 0.86 : -0.86, 1.3, -2.15).clone(), [i % 2 ? 0.18 : -0.18, 0.55], 1.1]);
  },

  /**
   * "It makes a loud sound." He stands at the right and blows to the left, so
   * his right hand is on the buttons and no arm crosses his face. Three big
   * notes burst from the bell; the bird hops back, and then laughs.
   */
  trumpet(t, said, clock) {
    const { boy, things, bird: b } = this, since = t - said.fact, x = 0.74, yaw = -1.02;
    rest(boy, clock);
    boy.group.position.set(mix(0, x, this.come), FLOOR + 0.1 * this.come, mix(-2.5, -2.52, this.come));
    this.seat(boy.group.position.x, -2.52, 0.1 * this.come, 0.4);
    boy.group.rotation.y = yaw * this.come;
    boy.body.rotation.x = -0.08 * this.play;
    boy.head.rotation.y = 0.16 * this.come;
    blink(boy, clock, 'smile');
    welcome(boy, this.come * (1 - this.play));
    lips(boy, A);
    const gust = 1.75, turn = since % gust, blows = since > 0 && turn < 1.15 && t < LEAVE - 0.3;
    const shake = blows ? 0.012 * Math.sin(since * 48) : 0;
    this.hold('trumpet', A.x - 0.015, A.y - 0.03 - 0.12 * (1 - this.play), A.z + 0.01, { ry: Math.PI + 0.42, rz: 0.13 + shake }, 1.12 * this.grown(t, said) * (blows ? 1 + 0.03 * Math.sin(Math.min(1, turn / 0.3) * Math.PI) : 1));
    if (this.play > 0.9) look(boy, blows ? 'happy' : 'open', 'blow');
    puff(boy, blows ? 1 : this.play > 0.9 && since > -0.35 ? 0.6 : 0);
    const g = things.trumpet.group;
    things.trumpet.buttons.forEach((button, k) => { button.position.y = TRUMPET.top - (since > -0.2 && Math.sin(since * 7 + k * 2.1) > 0.2 ? 0.055 : 0); });
    const early = Math.max(this.play, after(t, said.name + 0.05, 0.4) * this.stay);
    g.localToWorld(A.set(TRUMPET.valves[0] + 0.02, TRUMPET.top + 0.005, 0.012));
    touch(boy, 0, A, [-0.35, -0.7, 0.6], [-0.2, -0.7, -0.7], { much: early, out: [0.8, -0.3, 0] });
    g.localToWorld(A.set(TRUMPET.valves[0] + 0.03, -0.14, -0.055));
    touch(boy, 1, A, [-0.45, 0.8, -0.1], [-0.1, 0, -1], { much: early, grip: true, out: [0.4, -1, 0.2] });
    bend(boy, 1, 0.55 * early);
    // Three big notes out of the bell on each blast.
    g.localToWorld(A.set(1.6, 0, 0)); A.z += 0.12;
    for (let j = 0; j < 4; j += 1) {
      if (since < j * gust || said.fact + j * gust > LEAVE - 0.9) continue;
      [[0.02, 0.38], [-0.4, -0.16], [-0.38, 0.26]].forEach(([dx, dy], k) => this.float(t, said.fact + j * gust + k * 0.24, W.copy(A).clone(), [dx, dy, 0], 1.45, 1.65));
    }
    // The bird: surprised by the first, laughing after.
    const hop = clamp01((since - 0.06) / 0.42);
    if (hop > 0) {
      const scared = since < 1.25, gone = smooth(hop) * (1 - after(t, LEAVE, 0.3));
      b.group.position.set(mix(-1.36, -1.48, gone), FLOOR, mix(-2.2, -2.52, gone));
      b.body.position.y = 0.26 * Math.sin(Math.PI * hop) + (scared ? 0 : 0.035 * Math.abs(Math.sin(since * 9)));
      b.body.rotation.set(scared ? -0.2 : 0, 0, scared ? 0 : 0.1 * Math.sin(since * 9));
      birdLooks(b, scared ? 'wide' : 'happy', scared ? 1 : 0.55 + 0.45 * Math.sin(since * 14), scared ? 0.85 : 0.15);
    } else if (t > 1) { b.body.position.y = 0; b.body.rotation.z = 0; birdLooks(b, 'open'); }
  },

  /** "It is played with a bow." Under the chin; the bow goes to and fro over the strings. */
  violin(t, said, clock) {
    const { boy, things } = this, it = things.violin, since = t - said.fact, x = -0.3;
    rest(boy, clock);
    boy.group.position.set(mix(0, x, this.come), FLOOR + 0.06 * this.come, mix(-2.5, -2.2, this.come));
    this.seat(boy.group.position.x, boy.group.position.z, 0.06 * this.come, 0.4);
    boy.head.rotation.z = -0.13 * this.play;
    boy.head.rotation.y = 0.14 * this.play;
    blink(boy, clock, 'smile');
    welcome(boy, this.come * (1 - this.play));
    // Shown standing up, big, beside him; then it goes under his chin.
    const k = this.play, neck = FLOOR + 0.06 + boy.L + boy.T;
    this.hold('violin', mix(x + 0.7, x + 0.45, k), mix(neck - 0.36, neck - 0.13, k), mix(-1.95, -1.88, k), { rx: -0.12 * k, ry: 0.1 * k, rz: mix(-0.1, -1.76, k) }, mix(1.06, 1.15, k) * this.grown(t, said));
    // The bow, square to the strings; its place along its own length goes to and fro.
    const to = since > 0 && t < LEAVE ? Math.sin(since * 3.3) : 0, slide = -0.1 + 0.16 * to;
    const loud = since > 0 && t < LEAVE ? 0.35 + 0.65 * Math.abs(Math.cos(since * 3.3)) : 0;
    it.strings.forEach((string, i) => { light(string, 0.28 * loud); string.position.x = 0.009 * loud * Math.sin(since * 60 + i * 2); });
    it.group.localToWorld(A.set(0, 0.055, it.face + 0.008));
    const lean = -0.86, way = W.set(-Math.sin(lean), Math.cos(lean), 0.03).normalize();
    const b = things.bow;
    b.visible = this.play > 0.5;
    b.position.copy(A).addScaledVector(way, -slide);
    b.quaternion.setFromUnitVectors(UP, way);
    B.copy(b.position).addScaledVector(way, -BOW * 0.92).add(A.set(0, 0, 0.02));
    touch(boy, 0, B.clone(), [0.85, 0.3, 0.1], [0.2, 0.1, -0.95], { much: k, grip: true, out: [1, -0.5, 1.0] });
    bend(boy, 0, 1.0 * k);
    it.group.localToWorld(A.set(0.055, 0.44, 0.0));
    touch(boy, 1, A, [-0.1, 0.9, 0.3], [-0.2, 0.2, 1], { much: k, grip: true, out: [0.3, -1, 0] });
    bend(boy, 1, [0, 1, 2, 3].map((q) => 0.8 + (since > 0 ? 0.35 * Math.sin(since * 6 + q * 1.6) : 0)));
    if (since > 0) look(boy, (since % 3) < 1.7 ? 'happy' : 'open', 'smile');
    gaze(boy, 0.7 * k, -0.5 * k);
    boy.body.rotation.z += 0.05 * Math.sin(since * 3.3) * k;
    this.stream(t, said.fact, 0.7, (i) => [W.set(0.98 + 0.08 * (i % 3), 1.35, -2.1).clone(), [0.1, 0.42], 1.05]);
  },

  /** "It has black and white keys." The black ones light in a run, then the white; then his fingers walk along them. */
  piano(t, said, clock) {
    const { boy, things } = this, it = things.piano, since = t - said.fact;
    const X0 = 0.22, S = 1.02;
    // He is out of the way before the piano comes up beside him.
    this.come = after(t, 0, 0.42);
    this.hold('piano', X0, FLOOR, -2.32, {}, S * pop(t, Math.max(0.28, said.name - 0.42), 0.5));
    rest(boy, clock);
    // He walks a little along the keyboard with his fingers.
    const list = [1, 2, 3, 4, 5, 4, 3, 2, 3], beat = 0.42;
    const along = clamp01(since / (4 * beat)) * (1 - 0.6 * clamp01((since - 5 * beat) / (3 * beat)));
    const x = X0 - (PIANO.wide / 2) * S - 0.21 + 0.17 * smooth(along);
    boy.group.position.set(mix(0, x, this.come), FLOOR + 0.1 * this.come, mix(-2.5, -2.1, this.come));
    this.seat(x, -2.1, 0.1 * this.come, 0.33);
    boy.group.rotation.y = 0.95 * this.come;
    boy.body.rotation.x = 0.14 * this.play;
    boy.head.rotation.y = -0.35 * this.come;
    blink(boy, clock, t > said.black ? 'laugh' : 'smile');
    welcome(boy, this.come * 0.7, [boy.arms[0]]);
    // The hand by the piano waits up over the keys, clear of the case.
    touch(boy, 1, A.set(X0 - 0.62, FLOOR + 0.94, -1.94), [0.8, -0.5, -0.1], [-0.4, -0.9, 0], { much: this.come, out: [0.4, 0.2, -0.6] });
    const run = (keys, from, until, color) => keys.forEach((key, i) => {
      const at = from + i * 0.04;
      light(key, after(t, at, 0.06) * (1 - after(t, until + i * 0.03, 0.12)), color);
      if (t > at && t < at + 0.25) press(key, 0.6 * Math.sin(Math.PI * (t - at) / 0.25));
    });
    run(it.keys.blacks, said.black, said.white - 0.02, '#ff7a1a');
    run(it.keys.whites, said.white, said.fact - 0.1, '#ffc02a');
    this.tune(t, since, it.keys, [...list, ...list], beat, 0, [0.6, -0.75, -0.2], [-0.6, -0.7, 0.1], [0.8, -0.2, 0.2], 0.84);
    // The other hand answers, two keys on, a half beat later.
    this.tune(t, since - beat / 2, it.keys, [...list, ...list].map((k) => k + 2), beat, 1, [0.75, -0.6, -0.1], [-0.55, -0.8, 0.1], [0.4, 0.2, -0.6], 0.72);
    gaze(boy, 0.5 * this.play, -0.8 * this.play);
    if (since > 0.8 && (t % 2.7) < 1.4) look(boy, 'happy', 'laugh');
    this.stream(t, said.fact, 0.75, (i) => [W.set(i % 2 ? 0.7 : 0.46, 1.74, -2.3).clone(), [0.02, 0.2], 0.95]);
  },
});
