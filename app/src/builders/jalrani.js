/**
 * "मछली जल की रानी है": a pond that is cut open before the child like a split
 * photograph, a goldfish who is its queen, and two children on the old steps. The
 * lines are sung; every act goes by the second its word is sung (the plan comes from
 * tools/build/kavitamachhli.js, the seconds from machhli-times.json and the clips).
 *
 * The place is in jalrani-place.js and its parts (-stuff what all share and the water
 * over things, -ghat earth and stone, -green what grows, -water the surface); the
 * queen in -fish and what she does in -queen; the small ones in -court; the children
 * in -kids; water that flies in -spray; the words in -word; turtle, snail and
 * dragonflies in -friends; ring of light and lamps in -light; the game in -khel; what
 * answers a touch in -touch.
 *
 * THE VIEW. The child stands still and the set comes a little nearer or goes back,
 * slowly, never up or down: the line of the water stays (`seat`).
 *
 * FLOW. Everything is a sum of the second of the step, and in the first second or so
 * of a step it is mixed out of the last step going on. So nothing jumps, a pause
 * holds all still, and Back, Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { DRAWN } from './manghar-probe.js';
import { letPeopleGo } from './manghar-skin.js';
import { Court, FROG_LEAVES } from './jalrani-court.js';
import { Friends } from './jalrani-friends.js';
import { Queen } from './jalrani-fish.js';
import { FLOWERS, FROG_LEAF, YOUNG } from './jalrani-green.js';
import { JalKhel } from './jalrani-khel.js';
import { PondKids, SEATS } from './jalrani-kids.js';
import { Light } from './jalrani-light.js';
import { Pond } from './jalrani-place.js';
import { RING, Royal } from './jalrani-queen.js';
import { PondSpray } from './jalrani-spray.js';
import { LEVEL, TAU, after, bed, blend, clamp01, during, mix, smooth, some } from './jalrani-stuff.js';
import { Words } from './jalrani-word.js';

const FLOW = 1.25;
/** Where the set stands: as it is, near to all, near to the queen, a step back for the leap. */
const SEATED = { wide: [0, 0, 0], near: [-0.1, 0, 0.2], queen: [-0.02, 0, 0.3], named: [-0.1, 0.06, 0.52], word: [-0.2, 0.06, 0.44], leap: [0.18, 0, 0.06], hides: [0.12, 0, 0.3], held: [-0.42, 0.03, 0.33], home: [-0.06, 0.03, 0.4], all: [0, 0, 0.12], song: [-0.1, 0.05, 0.36], dance: [0.08, 0.04, 0.24], dusk: [-0.16, 0, 0.26] };
/** Where it stands in a headset, one place for each step. */
const SOFT = { hello: [0, 0, -0.1], queen: [0.04, 0, 0.3], water: [0.12, 0, 0.2], fear: [0.12, 0, 0.12], out: [-0.2, 0, 0.22], home: [0.02, 0, 0.2], together: [0.14, 0, 0.06], bye: [0.03, 0, 0.14] };

AFRAME.registerComponent('jalrani', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 9.4; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), far = new THREE.Group(), set = new THREE.Group(); root.add(far, set); Object.assign(this, { root, set });
    this.light = studioLight(root, { color: '#ffdfae', strong: 1.6, from: [4.2, 3.4, -5.4], to: [0, 0.6, -2.4] }); this.pond = new Pond(far, set); this.queen = new Queen(set); this.royal = new Royal(this.plan); this.kids = new PondKids(set); this.court = new Court(this.el, set, { frog: FROG_LEAF }); this.spray = new PondSpray(set); this.words = new Words(root); for (const s of this.plan.steps) if (s.word) this.words.of(s); this.song = this.plan.steps.find((s) => s.act === 'together').lines; this.words.song(this.song); this.friends = new Friends(set); this.glow = new Light(set); this.game = new JalKhel({ el: this.el, root, judge: (...a) => this.judge(...a) });
    this.royal.won = (i) => this.won(i); this.royal.touch = (what, t, step) => this.game.touch.of(what, t, step.number); this.royal.still = (what, t) => this.game.touch.still(what, t);
    this.world = { clock: (i, t) => this.starts[i] + t, origin: (i) => this.origin(i), lang: 'hi', marks: (i) => this.royal.marks(this.plan.steps[i]), she: (i, t) => this.she(i, t), touch: (what, t, step) => this.royal.touch(what, t, step) };
    this.el.setObject3D('play', root);
  },

  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  /** What comes later in the song is made here too, unseen, so that nothing has to be built while it plays. */
  getReady(how) { this.friends.make(); this.glow.make(); if (!this.game.cards.length) this.game.build(); this.dark = true; return getReady(this, how).finally(() => { this.dark = false; }); },

  remove() {
    this.gone = true;
    this.game.remove(); this.friends.remove(); this.glow.remove(); this.court.remove(); this.kids.remove(); this.queen.remove(); this.spray.remove(); this.pond.remove(); this.light.remove();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } }); this.queen.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'hi'; },
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** A set of numbers of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** Where the child's eyes are, as the set counts. */
  child() { const o = this.set.position; return [-o.x, 1.24 - o.y, 0.22 - o.z]; },
  /** When the game of step `i` was won: a step that is left keeps its own second; one that nobody played was won by itself. */
  won(i) { const s = this.plan.steps[i]; if (s?.game?.hi?.names === undefined) return Infinity; if (this.last?.i === i && this.now?.i !== i) return this.last.won ?? s.length - 4.5; return this.game.number === i + 1 ? this.game.right : s.length - 4.5; },
  /** The queen at a second: her place and how she stands. */
  she(i, t) { return this.royal.flow(i, t, this.starts[i] + t, this.child(), t < FLOW ? this.origin(i) : null); },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, { sceneEl } = this.el, scene = sceneEl.object3D, { set, kids, pond } = this, step = this.plan.steps[i];
    if (this.now && this.now.i !== i) this.last = this.now; this.world.lang = this.royal.lang = this.spoken(); this.game.see(number, step, t, this.world.lang); this.now = { i, t, won: this.game.right }; this.light.tick();
    const soft = !!sceneEl.renderer?.xr?.isPresenting || this.asIfWorn; this.game.asIfWorn = this.asIfWorn; set.position.set(...(this.look ?? (soft ? this.softly(i, t) : this.flow(i, t, (n, at) => this.seat(this.plan.steps[n], at))))); set.updateMatrixWorld();
    const p = this.fishPose ?? this.she(i, t); this.queen.pose(p); this.queen.group.updateMatrixWorld(true); this.queen.sort(sceneEl.camera.getWorldPosition(this.eye ??= new THREE.Vector3()), scene);
    // Where the children were a moment ago, so that hair and cloth follow late; then now.
    const spot = (who) => { const b = who.group.position, h = who.hips.position; return { x: b.x + h.x, y: b.y + h.y, z: b.z + h.z, turn: 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w) + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.act(this.plan, i, Math.max(0, t - 0.13), this.world); const was = kids.both.map(spot); kids.act(this.plan, i, t, this.world);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn }, clock); settle(who); feel(who, sec, clock); }); for (const who of kids.both) who.skinOf.sync();
    this.court.show(i, t, clock, this.royal, this.origin(i)); this.friends.show(i, t, clock, this.royal, this.origin(i)); const day = this.day ?? this.flow(i, t, (n, at) => this.hour(this.plan.steps[n], at)); this.lights(step, i, t, clock, day); this.things(step, i, t, clock, p);
    pond.show(clock, day, { sun: document.querySelector('#sun')?.getObject3D('light'), fill: document.querySelector('#sun-sky')?.getObject3D('light'), rim: this.light.rim, scene, renderer: sceneEl.renderer, seconds: sec, lit: () => scene.traverse((o) => { if (o.isLight) o.layers.enable(DRAWN); }) }, { open: [0, 1, 2, 3, 4].map((n) => this.game.blooms(n, number, t, this.won(i))), young: this.young(i, t), touch: (n) => this.game.touch.still(`flower${n}`, t), weight: [[this.court.sits?.x ?? FROG_LEAF[0], this.court.sits?.z ?? FROG_LEAF[1], 0.35 * (this.court.sits?.dip ?? 1)]] });
    this.words.begin(); const b = t < 0.6 ? this.origin(i) : null; if (b && this.plan.steps[b.i].word) this.words.show(this.plan.steps[b.i], this.sec(this.plan.steps[b.i].wordAt), b.t + t, after(t, 0, 0.5), clock); if (step.word) this.words.show(step, this.sec(step.wordAt) - 0.08, t, step.game && i ? after(t, this.sec(step.yours) - (step.act === 'bye' ? 0.1 : 0.35), 0.4) : 0, clock); if (step.act === 'together') this.words.sung(this.song, t, 0, clock);
    this.asks(i, t, sec, p); if (this.dark && t === 0) this.root.traverse((o) => { o.visible = true; }); // still behind the black: all is drawn once, so that nothing has its first time in the song
  },

  /** Who asks (the two children in turn), where the bubble is, and where everybody is who can be touched. */
  asks(i, t, sec, p) {
    const { kids, court, friends, game, set } = this, o = set.position, w = i % 2, at = { x: -0.8, y: 1.86, z: -1.5, size: 0.62 }, h = kids.eyesOf(w, this.head ??= new THREE.Vector3()), step = this.plan.steps[i]; if (step.act === 'bye') { at.y = 1.95; at.size = 0.58; } if (this.el.sceneEl.renderer?.xr?.isPresenting || this.asIfWorn) at.size = 0.92;
    const put = ([x, y, z], up = 0, front = 0) => [x + o.x, y + up + o.y, z + front + o.z], places = { water: [o.x, 0.05 + o.y, -3.6 + o.z] }, m = this.royal.marks(step), hello = step.act === 'hello'; if (!hello || t > m.name + 1.2) places.queen = put([p.x, p.y, p.z], 0, 0.22); if (!hello || t > 1.75) for (const [n, who] of ['boy', 'girl'].entries()) { const e = kids.eyesOf(n, this.at2 ??= new THREE.Vector3()); places[who] = [e.x, e.y - 0.32, e.z + 0.18]; }
    if (court.sits) places.frog = put([court.sits.x, LEVEL + court.sits.y, court.sits.z], 0.13, 0.1); if (friends.turtle?.visible && friends.where.turtle) places.turtle = put(friends.where.turtle, 0, 0.2); if (court.middle) places.fish = put(court.middle, 0, 0.1); [...FLOWERS, ...(this.young(i, t) > 2.6 ? YOUNG : [])].forEach((f, n) => { places[`flower${n}`] = put([f.x, LEVEL + f.up, f.z], 0.12, 0.14); }); if (step.act === 'bye' && t > 1.4) this.glow.at.forEach((q, n) => { places[`lamp${n}`] = put(q, 0.05); });
    const near = (h.x / Math.max(0.4, 0.22 - h.z)) * (0.22 - at.z); game.show(t, sec, { from: { x: at.x + (near - at.x) / at.size, y: at.y, z: at.z }, at, set: o, places });
  },
  /** Which answer a thing gives to its touch number `n` (0 is the first) at second `at` of this step. */
  judge(what, n, at) {
    const { i } = this.now, step = this.plan.steps[i], odd = n % 2, kind = what.replace(/\d+$/, ''), m = this.royal.marks(step); if (kind === 'queen') return this.royal.answer(step, at, n); if (kind === 'boy' || kind === 'girl') return this.kids.answer(step, kind === 'girl' ? 1 : 0, at, n);
    if (kind === 'frog') return odd || (step.act === 'fear' && at < m.comes) || (step.act === 'out' && at < m.well) ? 'croaks' : 'hops'; if (kind === 'flower') { const f = Number(what.slice(6)); return odd ? 'nods' : f < 5 && this.game.blooms(f, i + 1, at, this.won(i)) < 0.5 ? 'opens' : 'folds'; } return { fish: ['bursts', 'loops'], turtle: ['spins', 'hides'], lamp: ['flares', 'turns'], water: ['splash', 'bubbles'] }[kind][odd];
  },
  /** How far the small flowers of her home have come: up out of the water from 0 to 1, open after that; and they stay. */
  young(i, t) { if (i < 5) return 0; if (i > 5) return 9; const m = this.royal.marks(this.plan.steps[5]); return after(t, m.stay, 2.2) + (t > m.ring ? t - m.ring : 0); },
  /** The ring of light in the music, and the lamps of the evening. */
  lights(step, i, t, clock, day) {
    const D = step.act === 'together' ? step.at.music[1] : null, chord = D ? during(t, step.at.chord - 0.1, step.at.chord + 3.2, 0.5) : 0; this.glow.circle(D ? Math.max(during(t, D[0] - 0.15, D[1] + 0.15, 0.6), 0.8 * chord) * (0.86 + 0.14 * Math.cos(((t - step.at.first) / step.beat) * TAU)) : 0, clock);
    const come = step.act === 'together' ? 0.5 * smooth((t - step.at.ends + 1.6) / 3.6) : step.act === 'bye' ? 0.5 + 0.5 * smooth(t / 4.5) : 0; this.glow.lamps(come, clock, clamp01(day - 1), (n) => this.game.touch.still(`lamp${n}`, t));
  },

  /** Splash, drops, bubbles, rings, the crown of water, the sand. */
  things(step, i, t, clock, p) {
    const { spray, kids, royal } = this, m = royal.marks(step), rings = [], A = this.at ??= new THREE.Vector3(), mouth = (s) => Royal.mouth(this.she(i, clamp01(s / step.length) * step.length)); spray.begin();
    // Feet in the water: every beat of a foot makes a small ring, and when they kick it flies.
    for (const w of [0, 1]) { const every = w ? 1.9 : 1.6; for (let n = Math.floor(t / every); n >= Math.max(0, Math.floor(t / every) - 1); n -= 1) if (step.act !== 'hello' || n * every > 1.9) rings.push([n * every, SEATS[w].x - 0.1 + 0.14 * (n % 2), -1.72, 0.32]); }
    if (step.act === 'hello') {
      for (const w of [0, 1]) { const at = 1.5 + 0.17 * w, x = SEATS[w].x - 0.04; rings.push([at, x, -1.7, 1.2]); spray.burst(t - at, [x, LEVEL, -1.68], { many: 70, out: 0.6, up: 1.7, floor: LEVEL - 0.01, own: 3 + w, sheet: 0.14, slow: 0.8 }); for (let n = 0; n < 5; n += 1) { const k = 1.95 + 0.17 * w + n * 0.25; spray.burst(t - k, [x + (n % 2 ? 0.08 : -0.08), LEVEL, -1.64], { many: 34, out: 0.55, up: 1.75 - 0.12 * n, floor: LEVEL - 0.01, own: 11 + n + w * 7, sheet: 0, slow: 0.8 }); if (n % 2) rings.push([k, x, -1.6, 0.7]); } }
      spray.rise(t - m.greets - 0.9, (s) => mouth(m.greets + 0.9 + s), { away: 0.3, many: 14, long: 0.9, own: 4 }); spray.rise(t - m.back - 0.6, (s) => mouth(m.back + 0.6 + s), { away: 0.3, many: 12, long: 0.8, own: 9 });
    }
    if (step.act === 'queen') {
      const c = m.crown, e = after(t, c - 1.72, 0.5) * (1 - after(t, c - 0.06, 0.26)), g = this.queen.crown.group; if (e > 0) { // a ring of drops jumps out of the water over her, stands there, turns in the sun; then it sinks on her head and is gold
        const places = [], falls = smooth((t - c + 0.52) / 0.44), turn = after(t, c - 0.2, 0.2); this.queen.group.updateMatrixWorld(); const M = Royal.over(p), rise = smooth((t - c + 1.72) / 0.5), big = mix(1.45, 1, falls), high = mix(LEVEL - 0.06, LEVEL + 0.055, rise) + 0.005 * Math.sin(t * 5), low = (0.2 * (1 - p.crown)) / (g.scale.y || 1);
        for (let n = 0; n < 42; n += 1) { // twenty-four beads for the band, three for each of its six points
          const top = n >= 24, j = n - 24, a = (top ? Math.floor(j / 3) / 6 : n / 24) * TAU + (t - c + 0.5) * 1.5 * (1 - falls), tip = top ? [0.026, 0.056, 0.092][j % 3] : 0; A.set(Math.sin(a) * 0.056, tip - low, Math.cos(a) * 0.056); g.localToWorld(A).sub(this.set.position); const ring = [M[0] + Math.sin(a) * 0.083 * big, high + tip * 1.02 * big * smooth((t - c + 1.5) / 0.4), M[2] + Math.cos(a) * 0.083 * big]; places.push([mix(ring[0], A.x, falls), mix(ring[1], A.y, falls), mix(ring[2], A.z, falls)]); } spray.crown(places, e, turn, clock); if (t < c - 1.2) rings.push([c - 1.72, M[0], M[2], 1.2]); spray.burst(t - c + 1.72, [M[0], LEVEL, M[2]], { many: 46, out: 0.4, up: 1.5, floor: LEVEL - 0.01, own: 23, sheet: 0.12, slow: 0.8, size: 1.2 }); }
      A.set(0, 0.04, 0); g.localToWorld(A).sub(this.set.position); spray.shine(t - c + 0.04, [A.x, A.y, A.z], 0.85); const M = step.means?.[this.world.lang]; if (M) spray.shine(t - M[0] - 0.2, [A.x, A.y, A.z], 0.5); spray.glints(clock, [[A.x - 0.05, A.y + 0.05, A.z + 0.06], [A.x + 0.05, A.y + 0.03, A.z + 0.05]], after(t, c + 0.6, 0.6), 0.12); if (m.near < Infinity) spray.rise(t - m.near - 1.5, (s) => mouth(m.near + 1.5 + s), { away: 0.3, many: 7, long: 0.3, own: 21, size: 1.7 });
    } else if (i > 1) { A.set(0, 0.05, 0.05); /* the crown catches the sun */ this.queen.crown.group.localToWorld(A).sub(this.set.position); spray.glints(clock, [[A.x, A.y, A.z]], 0.8, 0.11); }
    if (step.act === 'water') {
      const w = m.word; const f = (s, k) => (s * k) % 1; spray.rise(t - w + 0.02, (s) => { const [x, y, z] = mouth(w + s); return [x + 0.1, y, z]; }, { many: 3, long: 0.9, own: 2, size: 0.9 }); spray.rise(t - w - 0.1, (s) => [p.x - 0.62 + 1.24 * f(s, 17.3), 0.5 + 0.3 * f(s, 9.1), p.z - 0.34 - 0.3 * f(s, 31.7)], { many: 110, long: 1.7, own: 15, size: 2.1 }); spray.rise(t - w + 0.05, (s) => [p.x + (f(s, 23.7) > 0.45 ? 0.36 + 0.36 * f(s, 13.1) : -0.4 - 0.34 * f(s, 13.1)), 0.5 + 0.34 * f(s, 31.7), p.z - 0.22 + 0.34 * f(s, 11.9)], { many: 62, long: 1.5, own: 25, size: 2.3 }); const q = kids.pours; if (q?.much > 0) { spray.pour(clock % 1000, [q.x, q.y - 0.02, q.z + 0.09], q.much, LEVEL); spray.glints(clock * 1.6, [[q.x - 0.05, q.y + 0.03, q.z + 0.06], [q.x + 0.06, q.y + 0.02, q.z + 0.06], [q.x, q.y - 0.12, q.z + 0.07]], q.much, 0.14); } if (q) rings.push([w - 0.15, q.x, q.z + 0.09, 1.1], [w + 0.4, q.x, q.z + 0.09, 1.1], [w + 1.0, q.x, q.z + 0.09, 1]); for (let n = 0; n < 4; n += 1) { const at = w + n * 0.42; if (n % 2 === 0) rings.push([at, 0.25, -1.46, 0.8]); spray.burst(t - at, [0.25, LEVEL, -1.44], { many: 46, out: 0.55, up: 1.5, floor: LEVEL - 0.01, own: 91 + n, sheet: 0.12, slow: 0.8, size: 1.3 }); }
      for (const [n, l] of royal.leaps(step).entries()) {
        const { u } = l, [x0, z0] = l.from, [x1, z1] = l.to, d = u + l.long - 0.08; if (t < u - 0.2 || t > u + 6) continue; rings.push([u - 0.05, x0, z0, 1.7], [u + 0.25, x0, z0, 1.1], [d, x1, z1, 2.4], [d + 0.3, x1, z1, 1.6], [d + 0.62, x1, z1, 1]);
        spray.burst(t - u + 0.04, [x0 + 0.05, LEVEL, z0], { many: 150, out: 0.75, up: 2.6, floor: LEVEL - 0.01, own: 31 + n, sheet: 0.5, slow: 0.76, drift: [0.35, 0, 0], size: 1.7 }); spray.burst(t - d, [x1, LEVEL, z1], { many: 330, out: 1.35, up: 3.5, floor: LEVEL - 0.01, own: 41 + n, sheet: 0.85, slow: 0.72, size: 2.1, drift: [0.25, 0, -0.1] }); spray.burst(t - d - 0.16, [x1, LEVEL, z1], { many: 130, out: 0.6, up: 4.3, floor: LEVEL - 0.01, own: 51 + n, sheet: 0.4, slow: 0.72, size: 2 }); spray.rise(t - d, (s) => [x1 + 0.1 - 0.12 * s, 0.98 - 0.25 * Math.min(1, s * 2), z1 + 0.05], { many: 60, long: 0.7, own: 61 + n, size: 1.4 });
        // Drops fall from her as she flies, and run from the children afterwards.
        const k = (t - u) / l.long; if (k > 0 && k < 1) for (let s = 0; s < 3; s += 1) spray.runs(clock % 1000 + s * 0.31, [p.x - 0.22 + 0.22 * s, p.y - 0.06, p.z + 0.05], 0.06, 0.85, LEVEL, 3 + s); const wet = during(t, d + 0.35, d + 3.2, 0.4); if (wet > 0) for (const w2 of [0, 1]) { const at = kids.eyesOf(w2, A); spray.runs(clock % 1000 + w2 * 0.4, [at.x - this.set.position.x, at.y - 0.18 - this.set.position.y, at.z - this.set.position.z + 0.12], 0.2, 0.42 * wet, LEVEL + 0.1, 5 + w2); spray.glints(clock + w2 * 3, [[-0.12, 0.16], [0.1, 0.2], [0.02, 0.27], [-0.02, -0.35], [0.12, -0.3]].map(([x, y]) => [at.x - this.set.position.x + x, at.y + y - this.set.position.y, at.z - this.set.position.z + 0.27]), wet, 0.11); }
      }
    }
    if (step.act === 'fear') {
      for (let n = 0; n < 4; n += 1) rings.push([m.W + 1.3 + n * 0.85, 0.34 + (n % 2 ? 0.08 : -0.08), -1.5, 0.6]);
      const f = m.fear; rings.push([m.near + 0.3, 0.3, -1.48, 0.9], [m.near + 0.8, 0.27, -1.48, 0.6], [f + 0.2, 0.3, -1.5, 1.2]); spray.rise(t - f, (s) => mouth(f + s), { away: 0.3, many: 22, long: 0.4, own: 71 }); spray.whirl(t - f - 0.02, [-0.62, bed(-0.62, -1.55), -1.55], 7); spray.whirl(t - f - 0.62, [-1.7, bed(-1.7, -2.0), -2.0], 17); const drips = during(t, f + 0.3, f + 2.4, 0.3); if (drips > 0) { kids.palmOf(0, 0, A); spray.runs(clock % 1000, [A.x - this.set.position.x, A.y - 0.06 - this.set.position.y, A.z - this.set.position.z], 0.03, 0.6 * drips, LEVEL); }
    }
    // Lifted out she drips; back in the water she draws one deep breath, and her shine comes back.
    if (step.act === 'out') {
      const x = p.x, z = p.z, d = m.back + 0.34; rings.push([m.word, 1.12, -1.5, 0.8], [m.lift + 0.22, 1.2, -1.46, 1.6], [m.lift + 0.6, 1.2, -1.46, 1.0], [d, 1.2, -1.44, 2.2], [d + 0.3, 1.2, -1.44, 1.5], [d + 0.65, 1.2, -1.44, 1]); spray.burst(t - m.lift - 0.24, [1.2, LEVEL, -1.46], { many: 90, out: 0.6, up: 1.5, floor: LEVEL - 0.01, own: 101, sheet: 0.22, slow: 0.8, size: 1.3, round: 0.2 }); spray.burst(t - d, [1.2, LEVEL, -1.42], { many: 170, out: 0.8, up: 2.2, floor: LEVEL - 0.01, own: 111, sheet: 0.4, slow: 0.78, size: 1.6, round: 0.16 });
      const wet = during(t, m.lift + 0.25, m.back + 0.3, 0.2); if (wet > 0) for (let s = 0; s < 4; s += 1) spray.runs(clock % 1000 + s * 0.31, [x - 0.2 + 0.13 * s, p.y - 0.13, z + 0.1 - 0.05 * s], 0.05, mix(0.85, 0.35, after(t, m.pale, 0.8)) * wet, LEVEL, 3 + s); spray.rise(t - m.back - 0.5, (s) => mouth(m.back + 0.5 + s), { away: 0.3, many: 44, long: 1.0, own: 121, size: 1.3 }); spray.rise(t - d, (s) => [1.05 + 0.3 * ((s * 5.3) % 1), 0.92, -1.42], { many: 40, long: 0.7, own: 131, size: 1.3 }); spray.shine(t - m.well + 0.35, [x, p.y, z + 0.2], 0.75); spray.glints(clock * 1.7, [[x - 0.12, p.y + 0.1, z + 0.22], [x, p.y - 0.02, z + 0.26], [x + 0.12, p.y + 0.06, z + 0.18]], during(t, m.well - 0.3, m.well + 1.6, 0.4), 0.12);
    }
    // The kiss: a ring runs out from it over the whole pond, and what it reaches opens.
    if (step.act === 'home') { rings.push([m.stay, 0.36, -1.5, 0.9], [m.stay + 0.15, 1.26, -1.52, 0.9], [m.ring - 0.1, 0.34, -1.43, 2.6], [m.ring + 0.22, 0.34, -1.43, 2.2], [m.ring + 0.55, 0.34, -1.43, 1.6], [m.ring + 0.95, 0.34, -1.43, 1.0]); spray.shine(t - m.kiss - 0.08, [0.3, LEVEL + 0.01, -1.38], 0.6); spray.rise(t - m.kiss - 0.55, (s) => mouth(m.kiss + 0.55 + s), { away: 0.3, many: 16, long: 0.6, own: 141 }); YOUNG.forEach((f, n) => { const at = m.ring + 0.75 + 0.12 * Math.hypot(f.x - 0.34, f.z + 1.43); spray.shine(t - at, [f.x, LEVEL + 0.14, f.z + 0.1], 0.42); spray.rise(t - m.stay - 0.3 * n, () => [f.x, LEVEL - 0.3, f.z], { many: 6, long: 0.6, own: 151 + n, size: 0.8 }); }); }
    if (step.act === 'together') {
      const L = step.lines, D = step.at.music[1], q = kids.pours; if (q?.much > 0) { spray.pour(clock % 1000, [q.x, q.y - 0.02, q.z + 0.09], q.much, LEVEL); rings.push([Math.floor(t / 0.5) * 0.5, q.x, q.z + 0.09, 0.9]); }
      for (const [n, l] of L.entries()) { if (l.act === 'queen') { A.set(0, 0.04, 0); this.queen.crown.group.localToWorld(A).sub(this.set.position); spray.shine(t - l.key, [A.x, A.y, A.z], 0.8); } if (l.act === 'fear') { rings.push([l.from + 0.6, n > 3 ? 1.2 : 0.3, -1.46, 1.0], [l.key + 0.05, n > 3 ? 1.2 : 0.3, -1.46, 1.3]); spray.rise(t - l.key, (s) => mouth(l.key + s), { away: 0.3, many: 18, long: 0.4, own: 161 + n }); spray.whirl(t - l.key - 0.02, [-0.62, bed(-0.62, -1.55), -1.55], 27 + n); } }
      // Feet beat the water on the beat, his and hers in turn; the frog lands; the last chord throws it high.
      const beats = (a, b) => { for (let n = Math.max(0, Math.floor((t - a) / step.beat) - 3); a + n * step.beat < b && a + n * step.beat <= t; n += 1) { const w = n % 2, k = a + n * step.beat, x = SEATS[w].x - 0.04 + (n % 4 < 2 ? 0.08 : -0.08); spray.burst(t - k, [x, LEVEL, -1.62], { many: 30, out: 0.55, up: 1.5, floor: LEVEL - 0.01, own: 171 + (n % 9), sheet: 0.08, slow: 0.8, size: 1.2 }); if (n % 2 === 0) rings.push([k, x, -1.6, 0.8]); } }; beats(D[0], D[1] - 0.2); for (const l of L) if (l.act === 'water') beats(l.key + 0.75, l.to + 0.3); for (const [u, , b] of this.court.hops(step)) { const f = FROG_LEAVES[b ?? 0]; rings.push([u + step.beat * 1.35, f[0], f[1], 0.8]); } for (const w of [0, 1]) spray.burst(t - step.at.chord, [SEATS[w].x - 0.04, LEVEL, -1.62], { many: 90, out: 0.8, up: 2.3, floor: LEVEL - 0.01, own: 181 + w, sheet: 0.25, slow: 0.78, size: 1.5 });
      spray.circling(clock % 1000, [RING[0], RING[1], RING[2] + 0.28], LEVEL - 0.44, during(t, D[0] - 0.1, D[1] + 0.1, 0.7) * (0.85 + 0.15 * Math.cos(((t - step.at.first) / step.beat) * TAU)));
    }
    if (step.act === 'bye') { const u = m.leap; A.set(p.x, p.y, p.z + 0.1); spray.shine(t - u - 0.42, [p.x, p.y, p.z + 0.1], 0.95); spray.glints(clock * 1.5, [[p.x - 0.2, p.y + 0.12, p.z + 0.2], [p.x, p.y - 0.05, p.z + 0.25], [p.x + 0.16, p.y + 0.1, p.z + 0.2]], 0.4 + 0.6 * during(t, u, u + 1.1, 0.2), 0.13); }
    this.answers(step, t, p, rings, mouth);
    // A bubble now and then, as she breathes.
    { const every = 2.7, n = Math.floor(clock / every), s = clock - n * every; if (t > every && (step.act !== 'hello' || t > m.greets)) spray.rise(s, () => mouth(t - s), { away: 0.3, many: 3, long: 0.35, own: 80 + (n % 7), size: 0.9 }); }
    spray.touch(t, rings); spray.end();
  },

  /** The water in the answers to a touch: splashes, bubbles, rings and dew. */
  answers(step, t, p, rings, mouth) {
    const { spray } = this, own = (q) => 300 + ((q.n * 7 + Math.floor(q.at * 13)) % 90); for (const q of this.game.touch.recent(t)) {
      const { s, what, kind } = q, from = t - s; if (what === 'water') { const [x, y, z] = q.spot; if (kind === 'splash') { rings.push([from, x, z, 1.6], [from + 0.22, x, z, 1.1]); spray.burst(s, [x, LEVEL, z], { many: 130, out: 0.7, up: 2.7, floor: LEVEL - 0.01, own: own(q), sheet: 0.4, slow: 0.76, size: 1.9 }); if (y < LEVEL - 0.03) spray.rise(s, () => [x, y, z], { many: 9, long: 0.25, own: own(q), size: 1.3 }); } else { spray.rise(s, (b) => [x + 0.07 * Math.sin(b * 23), Math.min(y, 0.74), z], { many: 40, long: 0.9, own: own(q), size: 1.7 }); for (const d of [0.12, 0.5, 0.85, 1.2]) rings.push([from + d, x + 0.06 * Math.sin(d * 9), z, 0.7]); } }
      if ((what === 'boy' || what === 'girl') && kind === 'hops') for (let n = 0; n < 4; n += 1) { const x = SEATS[what === 'girl' ? 1 : 0].x + (n % 2 ? 0.06 : -0.12); spray.burst(s - 0.15 - n * 0.3, [x, LEVEL, -1.62], { many: 30, out: 0.6, up: 1.8, floor: LEVEL - 0.01, own: 191 + n, sheet: 0.1, slow: 0.8, size: 1.2 }); if (n % 2 === 0) rings.push([from + 0.15 + n * 0.3, x, -1.6, 0.8]); }
      if (what === 'queen' && q.own) { if (kind === 'spins') { const e = Math.min(1, s / 1.25); if (s < 1.25) spray.glints(t * 1.7, [0, 1, 2, 3, 4].map((n) => [p.x + 0.3 * Math.sin(n * 1.26 + s * 5), p.y + 0.16 * Math.cos(n * 2.1 + s * 3), p.z + 0.2]), Math.sin(Math.PI * e), 0.15); spray.shine(s - 0.95, [p.x, p.y, p.z + 0.2], 0.55); spray.rise(s - 0.2, (b) => mouth(from + 0.2 + b), { away: 0.3, many: 10, long: 0.7, own: own(q), size: 1.2 }); } else if (kind === 'shines') spray.shine(s, [p.x, p.y + 0.06, p.z + 0.2], 0.6); else if (p.y > LEVEL - 0.04) { spray.burst(s, [p.x, p.y - 0.08, p.z + 0.12], { many: 26, out: 0.35, up: 0.9, floor: LEVEL, own: own(q), sheet: 0, slow: 0.8, size: 1.1 }); } else spray.rise(s - 0.1, (b) => mouth(from + 0.1 + b), kind === 'blows' ? { away: 0.3, many: 34, long: 1.25, own: own(q), size: 2.1 } : { away: 0.3, many: 12, long: 0.4, own: own(q), size: 1.6 }); }
      if (what.startsWith('flower') && kind === 'nods') { const f = [...FLOWERS, ...YOUNG][Number(what.slice(6))]; spray.burst(s - 0.05, [f.x, LEVEL + f.up + 0.13, f.z + 0.08], { many: 22, out: 0.42, up: 0.9, floor: LEVEL - 0.01, own: own(q), sheet: 0, slow: 0.8, size: 1.1 }); rings.push([from + 0.45, f.x + 0.08, f.z + 0.1, 0.8]); }
      if (what.startsWith('lamp') && kind === 'turns') { const l = this.glow.at[Number(what.slice(4))]; if (l) rings.push([from + 0.1, l[0], l[2], 1.2], [from + 0.7, l[0], l[2], 0.8]); } if (what === 'fish' && s < 1.6) { const c = this.court.middle; if (c) spray.rise(s, (b) => [c[0] + 0.2 * Math.sin(b * 31), c[1], c[2] + 0.1], { many: 10, long: 0.4, own: own(q), size: 0.9 }); }
    }
  },

  /** In a headset the pond comes nearer or goes back once in a step, less than half a metre, in three seconds, and never up or down. */
  softly(i, t) { const b = t < 3 ? this.origin(i) : null, to = SOFT[this.plan.steps[i].act] ?? SOFT.hello; return b ? blend(SOFT[this.plan.steps[b.i].act] ?? SOFT.hello, to, smooth(t / 3)) : to; },

  /** Where the set is: a little nearer, a little back. */
  seat(step, t) {
    const S = SEATED, m = this.royal.marks(step); if (step.act === 'hello') return blend(blend(S.wide, S.near, after(t, m.name - 0.2, 3.0)), S.near, 1);
    if (step.act === 'queen') return blend(blend(S.near, S.named, after(t, 0.05, 2.3)), S.queen, after(t, m.proud - 0.2, 2.8)); if (step.act === 'water') return blend(blend(blend(S.near, S.word, after(t, 0, 2.1)), S.leap, after(t, m.up - 2.1, 2.2)), S.near, after(t, this.sec(step.yours) - 0.8, 2.4)); if (step.act === 'out') return blend(blend(S.near, S.held, after(t, 0, 2.0)), S.near, after(t, m.round - 0.3, 2.6)); if (step.act === 'home') return blend(blend(S.near, S.home, after(t, 0.3, 2.8)), S.near, after(t, m.ring + 0.5, 2.6)); if (step.act === 'together') return this.sung7(step, t); if (step.act === 'bye') return blend(S.all, S.dusk, after(t, 0.2, 3.4));
    if (step.act === 'fear') return blend(S.near, S.hides, after(t, m.fear + 0.3, 1.8) * (1 - after(t, m.W + 1.4, 2.4))); return S.near;
  },
  /** Every line of the whole song has its own view; from one to the next it takes about two seconds. */
  sung7(step, t) {
    const S = SEATED, L = step.lines, D = step.at.music[1], stops = [[0.2, S.all], [L[0].from - 0.7, S.song], [L[1].from - 0.7, S.leap], [L[2].from - 0.5, S.hides], [L[3].from - 0.4, S.song], [D[0] - 0.4, S.dance], [L[4].from - 0.8, S.song], [L[5].from - 0.7, S.leap], [L[6].from - 0.5, S.hides], [L[7].from - 0.4, S.song], [step.at.chord - 1.3, S.all]]; let v = S.near; for (const [at, to] of stops) v = blend(v, to, after(t, at, 1.9)); return v;
  },
  /** How far the day has gone: 0 the first sun, 1 a clear day, 2 a golden evening. */
  hour(step, t) { const k = clamp01(t / step.length); return { hello: 0.1 * k, queen: mix(0.1, 0.2, k), water: mix(0.2, 0.35, k), fear: mix(0.35, 0.5, k), out: mix(0.5, 0.7, k), home: mix(0.7, 0.9, k), together: mix(0.9, 1.5, k), bye: mix(1.5, 2, after(t, 0, 4)) }[step.act] ?? 0.3; },
});
export { some };
