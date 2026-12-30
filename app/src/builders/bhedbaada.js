/**
 * "Baa, baa, black sheep": the girl of the magic words and of the feelings and
 * her friend in the sheep yard of a village farm, and a black sheep that gives its
 * wool. The lines are sung; every act goes by the second its word is sung (the plan
 * comes from tools/build/rhymebaabaa.js, the seconds from tools/build/baabaa-times.json
 * and the clips themselves).
 *
 * The yard is in bhedbaada-place.js, one sheep in -sheep.js, what the flock does in
 * -flock.js, the children in -kids.js, the farmer, his wife and the little boy in -crew.js, how they walk in -way.js,
 * wool, sacks, cart, spinning wheel and garland in -things.js, the letters in -words.js, the game in -khel.js.
 *
 * LIGHT. A day goes by: morning mist, clear day, golden evening. The stage's own sun turns its colour with it.
 *
 * FLOW. It is one piece, like a small film: everything is a sum of the second of the step, and in the first
 * second of a step it is mixed out of the last step going on (`flow`). So nothing jumps, a pause holds
 * all still, and Back, Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { loadOutlines } from './letter3d.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, studioLight } from './finish-kit.js';
import { letPeopleGo } from './manghar-skin.js';
import { F, GATE, HOME as HOUSE, Yard } from './bhedbaada-place.js';
import { footing } from './bhedbaada-way.js';
import { Flock } from './bhedbaada-flock.js';
import { Kids, PILE, SACKS, carried } from './bhedbaada-kids.js';
import { CART, Crew, HUG, WHEEL } from './bhedbaada-crew.js';
import { Charkha, Garland, Sack, Wool, handcart, woolCap } from './bhedbaada-things.js';
import { WoolKhel } from './bhedbaada-khel.js';
import { RED, flatWord, lineWord, solidWord } from './bhedbaada-words.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

/** The set stands so much further off than its numbers say; a close moment brings it nearer. */
const BACK = 0.25, FLOW = 1.2;
const WORD = { x: 0.05, y: 2.66, z: -3.4, cap: 0.3, row: 0.4, hindi: 0.16 };

AFRAME.registerComponent('bhedbaada', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 7.3; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), set = new THREE.Group(); root.add(set); Object.assign(this, { root, set }); this.gone = false;
    this.light = studioLight(root, { color: '#ffe0b8', strong: 1.5, from: [3.6, 3.2, -6.2] });
    this.yard = new Yard(this.el, root, set); const T = (n, t) => this.starts[n - 1] + t, E = (n, back) => this.starts[n - 1] + this.plan.steps[n - 1].length - back; this.T = T; this.E = E; this.kids = new Kids(set, this.plan, T, E); this.crew = new Crew(set, this.plan, T, E); this.game = new WoolKhel({ el: this.el, root });
    this.sacks = [new Sack()]; this.sacks.push(new Sack(this.sacks[0]), new Sack(this.sacks[0])); this.sacks.forEach((s) => set.add(s.group)); this.cart = handcart(); this.charkha = new Charkha(); this.gift = woolCap(0.13); set.add(this.cart.group, this.charkha.group, this.gift); this.charkha.group.position.set(WHEEL.x, F, WHEEL.z); this.charkha.group.rotation.y = WHEEL.yaw; this.gift.visible = false; this.sackTimes(T, E);
    this.world = { clock: (i, t) => this.starts[i] + t, lang: () => this.game.lang ?? 'en', won: (i) => (this.last && this.last.i === i && this.now?.i !== i ? this.last.won : this.now?.i === i ? this.game.right : Infinity), touched: (what) => this.game.touched(what), who: (w) => (this.crew.present[w] ? this.crew.both[w].group.position : null), little: () => this.crew.little.group.position, origin: (i) => this.origin(i), head: () => this.headAt, wool: () => this.woolAt }; this.headAt = { x: 0.4, y: 1.35, z: -1.9 }; this.woolAt = null;
    const loader = new THREE.GLTFLoader(), draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realsheep.glb', ({ scene }) => { if (this.gone) return; this.flock = new Flock(set, scene); this.wool = new Wool(this.flock.herd.map); set.add(this.wool.mesh); this.garland = new Garland(this.flock.black, set); }, undefined, (e) => console.error('[bhedbaada] could not load the sheep', e));
    this.words = new Map(); loadOutlines().then((font) => {
      if (this.gone) return;
      for (const { rows, hindi } of this.plan.steps) { const key = rows?.join(' '); if (!key || this.words.has(key)) continue; const g = new THREE.Group(), parts = rows.map((r, i) => { const m = solidWord(font, r, RED, WORD.cap); m.position.y = (rows.length - 1 - i) * WORD.row; g.add(m); return m; }), hi = flatWord(hindi, WORD.hindi); hi.position.set(0, -0.21, 0.03); g.add(hi); g.userData = { parts, more: [hi] }; g.visible = false; set.add(g); this.words.set(key, g); }
      this.sacks.forEach((s, n) => s.number(font, String(n + 1)));
    });
    this.el.setObject3D('play', root);
  },

  /** Prints, shaders and the game's small pictures are made in the dark, before the first word (get-ready.js). */
  getReady(how) { return getReady(this, how, () => this.game.done); },

  remove() {
    this.gone = true; this.game.remove(); this.wool?.remove(); this.flock?.remove(); this.kids.remove(); this.crew.remove(); this.light.remove(); this.yard.remove();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } });
    letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const number = clamp(stepNumber(), 1, this.plan.steps.length), i = number - 1, step = this.plan.steps[i], t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, scene = this.el.sceneEl.object3D, kids = this.kids;
    if (this.now && this.now.i !== i) this.last = this.now; this.game.see(number, step, t, this.spoken()); this.now = { i, t, won: this.game.right }; this.light.tick(); this.call(step, t);
    this.set.position.z = this.flow(i, t, (n, at) => this.near(this.plan.steps[n], at)) - BACK;
    this.suns ??= { sun: null, fill: null }; this.suns.sun ??= document.querySelector('#sun')?.getObject3D('light'); this.suns.fill ??= document.querySelector('#sun-sky')?.getObject3D('light');
    this.yard.show(clock, this.flow(i, t, (n, at) => { const [a, b] = this.plan.steps[n].day; return mix(a, b, clamp01(at / this.plan.steps[n].length)); }), { ...this.suns, rim: this.light.rim, scene }, { open: step.act === 'hello' ? after(t, step.at.door, 1.0) : 1, crowd: i > 6 || (i === 6 && t > 2.4) });

    if (this.flock) {
      this.flock.act(this.plan, i, t, this.world); const b = this.flock.black, A = this.A ??= new THREE.Vector3(), B = this.B ??= new THREE.Vector3(), z = this.set.position.z;
      b.bones.head.getWorldPosition(A); this.headAt = { x: A.x, y: A.y, z: A.z - z }; const w = this.breast ??= b.breast(); b.bones.chest.localToWorld(A.copy(w.at)); b.bones.chest.localToWorld(B.copy(w.at).add(w.out)).sub(A).normalize(); this.woolAt = [A.x, A.y, A.z - z, B.x, B.z];
    }
    this.charkha.crank(this.crankAt ??= new THREE.Vector3()); this.crew.wheel = this.crankAt; const spot = (w) => { const b = w.group.position, h = w.hips.position; return { x: b.x + h.x, y: b.y + h.y, z: b.z + h.z, turn: 2 * Math.atan2(w.group.quaternion.y, w.group.quaternion.w) + w.body.rotation.y + w.head.rotation.y * 0.7 }; };
    for (const crew of [kids, this.crew]) {
      crew.act(this.plan, i, Math.max(0, t - 0.13), this.world); const was = crew.both.map(spot); crew.act(this.plan, i, t, this.world);
      crew.both.forEach((w, n) => { if (!w.group.visible) return; const now = spot(w), a = was[n], yaw = 2 * Math.atan2(w.group.quaternion.y, w.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)), far = Math.hypot(dx, dz) > 0.6 ? 0 : 1; trail(w, { x: (c * dx - s * dz) * far, y: (a.y - now.y) * far, z: (s * dx + c * dz) * far, turn: turn * far }, clock); settle(w); feel(w, sec, clock); w.skinOf.sync(); });
    }
    this.goods(step, i, t, clock); this.shades(clock); this.write(i, t, clock); this.asks(t, sec);
  },

  /** The sheep's own voice, at its own second; not for somebody who joins late. */
  call(step, t) { const late = step.call === undefined ? -1 : t - step.call; if (late < 0) { this.called = false; return; } if (this.called) return; this.called = true; if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id }); },

  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? mix(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** How much nearer the whole set comes. */
  near(step, t) { if (step.act === 'hello') return 0.55 * after(t, step.at.home - 1.6, 2.2); const Y = step.yours?.en ?? 99, back = after(t, Y - 0.8, 1.6); if (step.act === 'ask') return mix(0.55 + 0.37 * after(t, step.words[2][1], 1.6), 0.3, back); if (step.act === 'bags') return mix(0.3 + 0.42 * after(t, 0, 1.4), 0.3, back); if (step.act === 'dame') return mix(0.3 + 0.35 * after(t, 0.2, 2), 0.3, back); if (step.act === 'boy') return 0.3 - 0.1 * after(t, 2.6, 2); if (step.act === 'whole') return 0.12; if (step.act === 'bye') return 0.12 + 0.42 * during(t, step.at.hug - 0.6, step.at.leave + 0.4, 1.6); return 0.3; },

  /** Where each sack is, and who has it, on the film's clock: [from when, a place on the ground, or who carries it]. */
  sackTimes(T, E) {
    const w = this.plan.steps[2].words, at = ([x, z]) => ({ x, z }), fly = [0, 1, 2].map((n) => T(3, 1.4 + n * 0.32)), boy = this.kids.both[1], { master, little } = this.crew;
    this.filled = [w[4][1], w[5][1], w[6][1]].map((s) => T(3, s)); this.fly = fly;
    this.trips = [
      [[-99, at(PILE)], [fly[0], at(SACKS[0])], [T(4, 0.05), { who: boy }], [T(4, 2.05), { who: master }], [T(4, 4.0), { x: 0.3, z: -2.72 }], [E(4, 2.5), { who: master }], [T(5, 2.2), { cart: true }]],
      [[-99, at(PILE)], [fly[1], at(SACKS[1])], [T(5, 0.0), { who: boy }], [T(5, 1.8), { x: -2.1, z: -3.05 }]],
      [[-99, at(PILE)], [fly[2], at(SACKS[2])], [T(6, 2.35), { who: little }], [T(6, 9.5), { x: HOUSE.x + 0.62, z: HOUSE.z + 0.55, step: 0.14 }]],
    ];
  },
  spotOf(p, n) {
    if (p.who) return carried(p.who); if (p.cart) { const g = this.cart.group; return { x: g.position.x - Math.sin(g.rotation.y) * 0.12, y: g.position.y + 0.42, z: g.position.z - Math.cos(g.rotation.y) * 0.12, yaw: g.rotation.y }; }
    return { x: p.x, y: footing(p.x, p.z) + (p.step ?? 0), z: p.z, yaw: [0.12, -0.05, -0.12][n] };
  },

  /** Wool, sacks, cart, wheel and thread, cap: where they are now. */
  goods(step, i, t, clock) {
    const { T, E } = this, W = this.wool, w3 = this.plan.steps[2].words, black = this.flock?.black, m = this.crew.master, mw = this.crew.ways[0]; W?.begin(); if (black) black.own.grown.value = mix(1.2, 0.28, smooth((clock - T(3, 1.0)) / 4.0));
    // The cart follows whoever pulls it, one step behind; between, it waits by the gate.
    const cart = this.cart.group, pulls = (clock > E(3, 4.6) && clock < E(3, 1.05)) || clock > T(5, 3.3); cart.visible = clock > E(3, 4.6) && clock < T(5, 7.3); if (cart.visible) { const stood = { x: CART.x, z: CART.z, yaw: -1.3 }, now = mw.at(clock), roll = pulls ? now.walk?.gone ?? 0 : 0; if (clock < E(3, 1.05)) { const a = now.yaw; cart.position.set(now.x - Math.sin(a) * 0.95, footing(now.x - Math.sin(a) * 0.95, now.z - Math.cos(a) * 0.95), now.z - Math.cos(a) * 0.95); cart.rotation.y = a; } else { const s0 = { x: stood.x - Math.sin(stood.yaw) * 0.95, z: stood.z - Math.cos(stood.yaw) * 0.95 }, turn = after(clock, T(5, 2.65), 0.7), a = stood.yaw + Math.atan2(Math.sin(1.2 - stood.yaw), Math.cos(1.2 - stood.yaw)) * turn, k = after(clock, T(5, 3.3), 0.6); cart.position.set(mix(s0.x, now.x - Math.sin(now.yaw) * 0.95, k), F, mix(s0.z, now.z - Math.cos(now.yaw) * 0.95, k)); cart.position.y = footing(cart.position.x, cart.position.z); cart.rotation.y = mix(a, now.yaw, k); } for (const q of this.cart.wheels) q.rotation.z = -roll / this.cart.R; }
    this.sacks.forEach((s, n) => {
      const trips = this.trips[n]; let k = 0; while (k + 1 < trips.length && clock >= trips[k + 1][0]) k += 1; const [from, to] = trips[k], thrown = k === 1, over = thrown ? 0.55 : 0.5, e = k ? smooth((clock - from) / over) : 1, b = this.spotOf(to, n), a = e < 1 ? this.spotOf(trips[k - 1][1], n) : b, high = e < 1 ? (thrown ? 0.75 : 0.1) * Math.sin(Math.PI * e) : 0, full = pop(clock, this.filled[n], 0.36), lies = clock < this.fly[n];
      const land = Math.max(thrown ? during(clock, from + 0.5, from + 0.85, 0.16) * 0.6 : 0, during(clock, this.filled[n] + 0.12, this.filled[n] + 0.6, 0.2), k > 1 && !to.who ? during(clock, from + 0.42, from + 0.85, 0.2) : 0);
      s.show({ x: mix(a.x, b.x, e), y: mix(a.y, b.y, e) + high + (lies ? n * 0.075 : 0), z: mix(a.z, b.z, e), yaw: a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * e + (thrown ? (1 - e) * 2 : 0) }, clamp(full, 0, 1.06), land); s.sign.visible = clock > this.filled[n] && clock < T(4, 0) ; s.sign.scale.setScalar(Math.max(0.01, pop(clock, this.filled[n] + 0.1, 0.35))); s.group.visible = !(to.cart && clock > T(5, 7.3)); if (W && s.group.visible) s.top(W, Math.min(1, full), i > 5 || (i === 4 && n < 2));
    });
    if (W && this.woolAt) {
      const [x, y, z] = this.woolAt;
      // Step 2: one soft cloud comes off in her hand and rises beside the head to its word.
      const two = clock - T(2, this.plan.steps[1].words[7][1] + 0.5), k = clamp01(two / 2.9); if (i === 1 && two > 0) { const e = k * k * (3 - 2 * k), u = 1 - e, bx = [x - 0.08, x - 0.12, 1.05, 1.0], by = [y + 0.1, y + 0.8, 2.1, 2.9], bz = [z + 0.12, z + 0.1, -2.7, -3.35], c = (l) => l[0] * u ** 3 + 3 * l[1] * u * u * e + 3 * l[2] * u * e * e + l[3] * e ** 3, gone = after(t, (step.yours?.[this.game.lang] ?? 99) - 0.3, 0.6), s = after(two, 0, 0.4) * (1 - gone), q = mix(0.17, 0.44, e), a = clock * 0.35; [[0, 0, 0, 1], [0.34, 0.06, 0.1, 0.72], [-0.33, 0.03, 0.08, 0.76], [0.1, 0.3, 0, 0.7], [-0.12, -0.24, 0.1, 0.7]].forEach(([p, r, o, m2], n) => W.add(c(bx) + p * q, c(by) + r * q + 0.02 * Math.sin(clock * 1.2), c(bz) + o * q, q * m2 * s, a + n)); }
      // Step 3: cloud after cloud rolls off under the comb and flies into the sacks.
      if (i === 2 || (i === 3 && t < 1)) for (let n = 0; n < 12; n += 1) { const to = n % 3, land = this.filled[to] - 0.02 - (3 - Math.floor(n / 3)) * 0.24, over = 1.05, q = (clock - land + over) / over; if (q <= 0 || q >= 1) continue; const e = smooth(q), [sx, sz] = SACKS[to]; W.add(mix(x - 0.04, sx, e), mix(y - 0.12, F + 0.42, e) + 0.06 * Math.sin(Math.PI * e), mix(z + 0.1, sz, e) + 0.24 * Math.sin(Math.PI * e), (0.15 + 0.09 * some(n, 1)) * after(q, 0, 0.18) * (1 - 0.35 * after(q, 0.85, 0.15)), n + clock * 2.2); }
    }
    W?.end();
    // The spinning wheel.
    const turned = Math.max(0, clock - T(5, 2.5)), stop = E(5, 4.6), much = turned * 3.4; const spin = this.crew.spinning ?? 0, d = this.crew.dame; this.spun = (clock < T(5, 2.3) ? 0 : much * (step.act === 'dame' && t > step.length - 4.6 ? 1 : 1)); let hand = null; if (this.crew.present[1] && clock > T(5, 2.4)) { hand = this.B; d.arms[0].hand.updateWorldMatrix(true, false); d.arms[0].hand.localToWorld(hand.set(0, -d.palm * 0.62, d.palm * 0.12)); } this.charkha.show(spin > 0.02 ? this.spun : this.spun * 0 + (this.held ?? 0), after(clock, T(5, 2.5), 7), spin > 0.4 ? hand : null); if (spin > 0.02) this.held = this.spun;
    // The cap she has made of it, held up.
    const g = this.crew.gives ?? 0; this.gift.visible = g > 0.4 && this.crew.present[1]; if (this.gift.visible) { const v = this.A; this.crew.dame.body.updateWorldMatrix(true, false); this.crew.dame.body.localToWorld(v.set(0, d.torso * 0.62, d.front + 0.27)); this.gift.position.set(v.x, v.y + 0.02, v.z - this.set.position.z); this.gift.rotation.set(0.1, 0.3 + 0.2 * Math.sin(clock * 2), 0); this.gift.scale.setScalar(pop(g, 0.4, 0.5)); }
  },

  /** The game: its cards, its bubble, the flower that flies, and what can be touched. */
  asks(t, sec) {
    const z = this.set.position.z, h = this.headAt, beasts = {}; this.flock?.all.forEach((s, n) => { const g = s.group.position; beasts[n ? (s.young ? 'lamb' : `w${n - 1}`) : 'black'] = [g.x, g.y + 0.62 * s.size, g.z + z + 0.2, 1.0 * s.size]; }); this.game.show(t, sec, { head: { x: h.x, y: h.y + 0.15, z: h.z + z }, beasts }); const g = this.game.garland(t); g.from[2] -= z; this.garland?.show(g.won, g.k, g.from, t);
    if (this.flock && this.el.sceneEl.renderer) this.game.portraits(this.el.sceneEl.object3D, this.el.sceneEl.renderer, { herd: this.flock.herd, yard: this.yard });
  },

  /** What stands on the ground darkens it. */
  shades(clock) {
    const u = this.yard.under, c = '#23150a', A = this.foot ??= new THREE.Vector3(), z = this.set.position.z; u.begin();
    for (const [x, y, w, d] of [[-2.5, -4.5, 0.5, 0.46], [-2.42, -3.2, 0.3, 1.7], [WHEEL.x + 0.05, WHEEL.z, 1.0, 0.42], [GATE.x - GATE.half, GATE.z, 0.34, 0.32], [GATE.x + GATE.half, GATE.z, 0.34, 0.32], [2.35, -4.9, 1.6, 1.15], [-2.0, -5.75, 1.9, 1.5]]) u.add(x, F + 0.005, y, w, d, c, 0.6);
    for (const s of this.sacks) { const p = s.group.position, up = Math.max(0, p.y - footing(p.x, p.z)); if (s.group.visible && up < 0.5) u.add(p.x, F + 0.006, p.z + 0.02, 0.56 * (1 + up), 0.46 * (1 + up), c, 0.72 * (1 - up * 2)); } if (this.cart.group.visible) { const p = this.cart.group.position; u.add(p.x, F + 0.005, p.z, 0.95, 1.2, c, p.z > -6.4 ? 0.5 : 0, this.cart.group.rotation.y); } if (this.crew.sitting > 0.3 && this.crew.present[1]) { const p = this.crew.dame.group.position; u.add(p.x, F + 0.006, p.z + 0.05, 0.95, 0.9, c, 0.7 * this.crew.sitting); }
    [...this.kids.both, ...this.crew.both].forEach((who) => { if (!who.group.visible || who.group.position.z < -6.4) return; who.group.updateWorldMatrix(true, true); for (const leg of who.legs) { leg.userData.foot.getWorldPosition(A); const high = Math.max(0, A.y - F - who.ankle); u.add(A.x, F + 0.007, A.z - z + 0.03, 0.17 * (1 + high * 2), 0.24 * (1 + high * 2), c, 0.75 * Math.max(0, 1 - high / 0.24), who.group.rotation.y); } });
    for (const s of this.flock?.all ?? []) { const g = s.group, q = s.size, a = g.rotation.y, C = Math.cos(a), S = Math.sin(a), up = Math.max(0, s.inner.position.y), at = (x, y) => [g.position.x + (C * x + S * y) * q, g.position.z + (-S * x + C * y) * q]; if (!g.visible || g.position.z < -6.6) continue; const [x, y] = at(0, -0.12); u.add(x, F + 0.004, y, 0.62 * q, 1.25 * q, c, 0.5 * (1 - up), a); for (const f of s.feet) { const [fx, fz] = at(f.x, f.z); u.add(fx, F + 0.006, fz, 0.13 * q, 0.17 * q, c, 0.75 * Math.max(0, 1 - (f.y + up) / 0.2), a); } }
    u.end();
  },

  /** The word of the step in the sky over the yard. */
  write(i, t, clock) {
    for (const w of this.words.values()) w.visible = false; const lang = this.spoken(), at = (s) => s.wordAt?.[lang] ?? s.wordAt?.en ?? s.wordAt ?? 0.3;
    const own = (s) => (s.yours?.[lang] ?? s.yours?.en ?? 99) - 0.7;
    const say = (s, t, gone0) => { const gone = s.game?.cards ? Math.max(gone0, after(t, own(s), 0.5)) : gone0; const w = this.words.get(s.rows?.join(' ')), k = 1 - gone, from = at(s); if (!w || t < from || k <= 0.01) return; w.visible = true; w.position.set(WORD.x, WORD.y + 0.012 * Math.sin(clock * 0.9) + 0.12 * gone, WORD.z); w.scale.setScalar(k); w.userData.parts.forEach((m, n) => m.scale.setScalar(Math.max(0.001, pop(t, from + n * 0.45, 0.45)))); w.userData.more.forEach((m) => { m.material.opacity = after(t, from + 0.55 * w.userData.parts.length, 0.35) * k; }); };
    const b = this.origin(i); if (b && t < 0.4) say(this.plan.steps[b.i], b.t + t, after(t, 0, 0.35)); say(this.plan.steps[i], t, 0); this.singing(i, t, clock);
  },

  /** The whole song, line by line, written over the yard: what the line is about shines red. */
  singing(i, t, clock) {
    const step = this.plan.steps[i]; for (const l of this.lines ?? []) l.visible = false; if (step.act !== 'whole') return; this.lines ??= step.written.map(({ rows, key }) => { const m = lineWord(rows, key, 0.205); this.set.add(m); return m; });
    for (const l of this.kids.song(step)) { const last = l.line === 4, k = during(t, l.from - 0.12, l.to + (last ? 0.9 : 0.12), 0.2); if (k <= 0.01) continue; const m = this.lines[l.line]; m.visible = true; m.material.opacity = k; m.position.set(WORD.x, 2.86 + 0.01 * Math.sin(clock), WORD.z); if (m.userData.size) m.scale.set(m.userData.size[0] * (0.92 + 0.08 * k), m.userData.size[1] * (0.92 + 0.08 * k), 1); }
  },
});
