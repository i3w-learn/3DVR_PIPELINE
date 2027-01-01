/**
 * "Sounds around me": one long blue evening at a small house, and ten sounds. First one listens, then one sees.
 *
 *   goonj-kahani.js   who does what, and when; from where each step is seen      goonj-nazar.js   the view
 *   goonj-dhwani.js   the sounds of light, and when each is heard               goonj-cheez.js, -kuker.js, -dhatu.js   the things that sound
 *   goonj-jagah.js, -ghar.js, -imarat.js, -saaj.js, -aasman.js, -ped.js  the place        goonj-roshni.js  the lamp and the evening
 *   goonj-baithak.js  from where each step is seen      goonj-saman.js, -gaadi.js, -rail.js  clock and temple bell, car, train      goonj-baarish.js, -geela.js  rain, wet ground
 *   goonj-diye.js     ten little lamps
 *   goonj-khel.js     guess with the ears        goonj-shabd.js, -akshar.js  the words    goonj-sparsh.js  touch        goonj-srot.js  what carries a sound
 *   goonj-tan.js, -chehra.js, -aankh.js, -baal.js, -haath.js, -log.js, -chamak.js  people
 *   goonj-janwar.js, -body.js, -rig.js, -kadam.js   the dog                     goonj-stuff.js, -vstuff.js, -pstuff.js  small sums
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own.
 * The plan (words, times, questions) is written by tools/build/soundsaround.js: change the lesson there. (goonj: echo.)
 */
import { getReady } from './get-ready.js';
import './goonj-srot.js';
import { iris } from './goonj-aankh.js';
import { strands } from './goonj-baal.js';
import { Cheezen } from './goonj-cheez.js';
import { Dhwani, HEARD, LIGHTS, RING } from './goonj-dhwani.js';
import { Baarish } from './goonj-baarish.js';
import { Diye } from './goonj-diye.js';
import { Gaadi } from './goonj-gaadi.js';
import { BELL, CLOCK, FLOOR, TABLE } from './goonj-ghar.js';
import { HAATH } from './goonj-haath.js';
import { AIR } from './goonj-aasman.js';
import { GATE0, Jagah, RAIL_Y, atGate } from './goonj-jagah.js';
import { Rail } from './goonj-rail.js';
import { SOUNDS } from './sound-plan.js';
import { Janwar } from './goonj-janwar.js';
import { BELL_AT, COOK, DOG, Kahani, LAMP } from './goonj-kahani.js';
import { GoonjKhel, Tasveer } from './goonj-khel.js';
import { WHO } from './goonj-log.js';
import { EYE, Nazar, dark } from './goonj-nazar.js';
import { U as FUR } from './goonj-pstuff.js';
import { Roshni } from './goonj-roshni.js';
import { Shabd } from './goonj-shabd.js';
import { Touch, hold } from './goonj-sparsh.js';
import { Vyakti } from './goonj-tan.js';
import { U, blend, clamp, clamp01, drift, mix, smooth, some } from './goonj-stuff.js';
import { U as LAND } from './goonj-vstuff.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';

const HANDS_SOFT = [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]];
/** Where the word stands: on the screen in points of 1280 x 720; through the lenses in metres before the eye. */
/** So many materials at most are drawn for the first time in one frame of the dark. */
const NEW = 4;
const WORD = { flat: { px: [318, 112], cap: 56, most: 572, deep: 0.55 }, worn: { at: [-0.41, 1.59, -1.40], cap: 0.136, most: 0.80, rows: 2 } };

AFRAME.registerComponent('goonj', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); const { steps, sounds } = this.plan; this.starts = steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); set.name = 'goonj-set'; root.add(set); this.view = new Nazar(root); this.light = new Roshni(root); this.place = new Jagah(set);
    this.things = new Cheezen(set, { doorbell: { at: BELL, size: 1.2 }, cooker: { at: COOK, yaw: 0 }, phone: { at: [TABLE[0], FLOOR + 0.695, TABLE[1] + 0.02], yaw: -0.18, size: 1.55 }, bell: { at: atGate(BELL_AT), yaw: GATE0.yaw, size: 1.12 }, clock: { at: CLOCK } }); this.car = new Gaadi(set, this.el); this.rail = new Rail(set, this.place.stuff, RAIL_Y - 0.02); this.rain = new Baarish(set); this.lamps = new Diye(set);
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(-0.6, 0.5, 0.6) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(set, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false); this.A = { moti: new Janwar(set, 'moti') }; this.A.moti.size = DOG;
    this.waves = new Dhwani(set); this.pictures = new Tasveer(sounds.map((s) => s.id)); this.game = new GoonjKhel({ el: this.el, root, pictures: this.pictures, place: () => this.cards() }); this.words = new Shabd(root, sounds); this.el.setObject3D('play', root); this.touch = new Touch(this.el); this.reach(); Promise.all([...Object.values(this.P), this.A.moti].map((p) => p.ready)).then(() => { if (!this.gone) { this.story = new Kahani(this.plan, this.P, this.A); this.story.bellOf = this.things.all.bell.angle; } });
  },
  here() { return Boolean(this.story) && this.place.done && this.car.ready && this.words.ready && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready); },
  /** First all that comes over the network, unseen and at rest (a shader asked for before its model is here would stop a picture later); then the shaders of the small pictures are asked for, then the rest as in every lesson. */
  async getReady(how) {
    this.early = 0; const stage = this.el.closest('#stage') ?? this.el, land = stage.object3D, { renderer } = this.el.sceneEl; let begun = false; const begin = () => { begun = true; }; stage.addEventListener('lesson-step', begin, { once: true }); land.visible = false; this.tick = () => {};
    try { for (let n = 0; n < 160 && !this.here() && !begun && !this.gone; n += 1) await new Promise((go) => { setTimeout(go, 12); }); } finally { delete this.tick; land.visible = true; stage.removeEventListener('lesson-step', begin); }
    if (begun || this.gone) { this.early = undefined; return; } const say = this.spoken; this.spoken = () => how.lang; try { if (this.here()) { this.hold = true; this.tick(this.el.sceneEl.time, 16); this.pictures.warm(renderer, this.things.all, this.el.sceneEl.object3D.environment, this.shots()); } } finally { this.spoken = say; this.hold = false; }
    try { await getReady(this, how, () => this.early > 1 && this.here()); } finally { this.lift(); this.early = undefined; }
  },
  lift() { for (const [o, v, f, m] of this.shown ?? []) { o.visible = v; o.frustumCulled = f; o.layers.mask = m; } this.shown = null; },
  /** While it is dark everything is drawn once, also what comes later, so no step has to stop for it: a slice in each frame, what step 1 shows first, never more than a few new shaders or 120,000 triangles together; then the small pictures, in slices too. */
  all() {
    if (this.hold || this.early > 1 || !this.here()) return;
    if (!this.slices) {
      const list = [], seen = (o) => { for (let q = o; q && q !== this.root; q = q.parent) if (!q.visible) return 1; return 0; }; this.root.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isLine)) return; const g = o.geometry; list.push([o, seen(o), ((g.index?.count ?? g.getAttribute('position')?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? Math.min(g.instanceCount || 1, 200) : 1) * (o.castShadow ? 3 : 2)]); });
      list.sort((a, b) => a[1] - b[1]); this.slices = [[]]; const known = new Set(); let sum = 0, fresh = 0;
      for (const [o, , n] of list) { const own = [o.material].flat().filter((m) => !known.has(m)); if (this.slices.at(-1).length && (sum + n > 120000 || fresh + own.length > NEW)) { this.slices.push([]); sum = fresh = 0; } for (const m of own) known.add(m); this.slices.at(-1).push(o); sum += n; fresh += own.length; }
    }
    if (!this.slices.length) { if (this.pictures.done) this.early = 2; else this.pictures.take(this.el.sceneEl.renderer, this.things.all, this.el.sceneEl.object3D.environment, this.shots(), NEW); }
    const now = new Set(this.slices.shift()); this.shown = []; this.root.traverse((o) => { this.shown.push([o, o.visible, o.frustumCulled, o.layers.mask]); }); for (const [o] of this.shown) { if (now.size) { o.visible = true; o.frustumCulled = false; } if ((o.isMesh || o.isPoints || o.isLine) && !now.has(o)) o.layers.mask = 0; }
  },
  /** The small pictures of what is not a thing by itself: the tin in the rain, the car, the train, a fist at the door, hands that clap. */
  shots() {
    const pose = (i, t) => { const s = this.story.at(i, t, 'en', false, { glad: 0, no: 0, right: Infinity, to: null }); this.stage(s, t, false); this.place.leaf.visible = true; return s; }, pool = (p) => { this.pooled = U.poolA.value.clone(); U.poolA.value.set(...p); }, back = () => { if (this.pooled) U.poolA.value.copy(this.pooled); this.pooled = null; }, P = this.P, call = this.plan.calls.name;
    return {
      rain: { free: true, of: () => [this.place.tin, this.rain.group], ready: () => { this.rain.show(1, 0.42, 3.3); pool([-5.7, 1.5, 0.5, 6]); }, after: () => { back(); this.rain.show(0); }, at: [-5.45, 1.62, 3.15], to: [-5.55, 1.70, 1.3], lens: 33 },
      horn: { of: () => this.car.group, ready: () => {}, at: [-4.6, 1.75, 3.1], to: [-0.35, 0.58, 0], lens: 31, key: [-1.5, 2.2, 2.4] },
      train: { of: () => this.rail.group, ready: () => pool([3, 1, 2, 12]), after: back, at: [10.4, 2.6, 5.6], to: [3.1, 1.95, 0.2], lens: 31, key: [2, 2, 3] },
      knock: { free: true, of: () => { pose(18, call + 2.0); return [this.place.leaf, P.bunty.group]; }, ready: () => pool([-2.1, 1.3, 0.2, 5]), after: back, at: [-2.75, 1.60, 0.75], to: [-2.0, 1.34, 0.02], lens: 36, key: [-0.8, 1.0, 1.6] },
      clap: { free: true, of: () => { pose(20, call + 0.5); return P.guddi.group; }, ready: () => P.guddi.shown(true), at: [-0.95, 1.02, 5.2], to: [-1.17, 0.88, 3.98], lens: 26, key: [-0.8, 1.0, 1.6] },
    };
  },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  /** A point of the flat picture (1280 x 720) as a place `deep` before the eye. */
  onScreen([x, y], deep) { const v = this.seat.view, m = deep / (429 * v.zoom); return [(x - 640) * m, EYE[1] + (v.sky * 720 - y) * m, -deep]; },
  cards() { const s = this.seat?.S.cards ?? 1; if (this.worn()) { const x = s * -0.36; return { at: [-1, 0, 1].map((k) => [x + k * 0.30, 1.56, -1.62]), size: 0.265, turn: s * 0.16 }; } const c = s > 0 ? 356 : 924; return { at: [-1, 0, 1].map((k) => this.onScreen([c + k * 188, 138], 1.0)), size: 162 / (429 * (this.seat?.view.zoom ?? 1)) }; },

  tick(time, delta) {
    if (this.shown) this.lift();
    const { steps } = this.plan, last = steps.length - 1, i = Math.min(Math.max(stepNumber(), 1), steps.length) - 1, S = steps[i], t = stepSeconds(), clock = this.clock = this.starts[i] + t, lang = this.spoken(), worn = this.worn(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), scene = this.el.sceneEl, k = this.peek; U.beat.value = FUR.beat.value = LAND.beat.value = clock; if (this.now && this.now.i !== i) this.touch.fresh();
    const seat = this.seat = Kahani.seat(this.plan, i, worn); if (k) seat.view = { ...seat.view, ...k.view }; const v = seat.view, see = this.view.at(v, worn, scene.camera, k ? 0 : dark(i, t, S.length - t, last)); this.set.position.set(...see.set); this.set.rotation.y = see.turn; this.root.updateMatrixWorld(true); U.setAt.value.set(0, 0, 0); FUR.setAt.value.set(0, 0, 0); this.now = { i, t, lang }; this.game.see(i + 1, S, t, lang); this.touch.tick(sec);
    const P = seat.pool, mid = this.mid ??= new THREE.Vector3(); mid.set(P[0], P[1], P[2]).applyMatrix4(this.set.matrixWorld); this.light.show({ ...LAMP, from: seat.kind === 'ask' && seat.S.cards < 0 ? [-LAMP.from[0], LAMP.from[1], LAMP.from[2]] : LAMP.from, sun: seat.S.sun ?? LAMP.sun, ...(k?.light ?? {}), at: mid.toArray(), pool: k?.pool ?? P }, scene.object3D); const eye = scene.camera.getWorldPosition(this.eyeAt ??= new THREE.Vector3()); U.front.value.set(eye.x - 0.5, eye.y + 0.55, eye.z + 0.6, k?.front ?? seat.S.front ?? 0.55);
    if (!this.story) { this.place.show({}); return; } const s = this.state = this.story.at(i, t, lang, worn, this.mood(t)); this.answers(s); if (k?.empty) { for (const n of WHO) s.all[n].here = false; s.beasts = {}; } AIR.late.value = s.late; /* no moon while it rains */ this.moon ??= AIR.moonTo.value.clone(); AIR.moonTo.value.copy(this.moon); if (s.rain) AIR.moonTo.value.y = -Math.abs(this.moon.y) - 1; this.place.show({ full: Boolean(seat.S.crowd), mist: 0.86 * clamp01(s.rain), sky: seat.kind === 'ask' ? [v, seat.S.cards] : s.rain ? [v, 1] : s.car ? [v, -1] : null, door: s.door, lamp: k?.lamp ?? s.lamp, kitchen: k?.kitchen ?? s.kitchen, stone: s.beasts.moti ? s.stone : null, gate: s.gate, platform: s.platform, water: { wet: s.wet, lamps: s.lamps, row: s.row, drum: s.drum ?? 0 } }); this.car.show(s.car, s.car?.x, s.car?.z, s.car?.yaw, s.car?.dip); this.rail.show(Boolean(s.rail), s.rail?.x); this.rain.show(s.rain, s.heard.rain ?? -9, clock); this.stage(s, clock, worn); this.things.show(s.heard, clock, seat.kind === 'name' ? seat.id : k ? 'cooker' : null, this.early === undefined && this.pictures.done, seat.kind === 'hello' || seat.kind === 'bye' || seat.id === 'clap'); this.things.rope.show(Boolean(s.rope), s.rope?.a, s.rope?.b, s.rope?.bow); this.sounds(s, t, sec);
    this.game.show(t, sec); this.writes(i, t, lang, seat, s); if (this.early !== undefined) this.all();
  },
  mood(t) { const G = this.game, m = G.mood(t), on = G.playing ? G.cards.findIndex((c) => c.warm > 0.4) : -1, c = G.playing ? this.cards().at[on >= 0 ? on : 1] : null; if (c) m.to = this.set.worldToLocal(new THREE.Vector3(c[0], c[1], c[2])).toArray(); return m; },
  /** What is heard, as light; and the breath of light at the source. */
  sounds(s, t, sec) {
    const W = this.waves, eye = this.child(); W.begin(); void sec; if (s.sound) W.sound(s.sound.id, s.sound.e, { ...s.sound, eye }); if (s.glow?.k > 0.01) W.add(s.glow.at, s.glow.r, [1, 0.62, 0.26], 0.35 * s.glow.k); for (const [x, y, z, k] of s.beams ?? []) { W.add([x, y, z], 0.16, [1, 0.93, 0.74], 0.85 * k); W.add([x, y, z], 0.62, [1, 0.78, 0.42], 0.24 * k); }
    if (s.hush) for (const [n, id] of ['doorbell', 'bell', 'horn', 'phone', 'clap'].entries()) { const e = s.hush.t - n * 0.28, x = -1.35 + n * 0.64; if (e > 0) W.sound(id, e, { from: [x, 1.40 + 0.08 * (n % 2), 3.5], to: [x * 1.02, 1.66, 3.8], lift: 0.06, eye, size: 0.26, k: 0.95 * s.hush.k, over: 1.5 }); }
    if (s.parade) { const { names, all, k } = s.parade; this.plan.sounds.forEach(({ id }, n) => { const p = this.story.ring(n), e = t - names[n]; if (e < -0.05) return; const H = HEARD[id], first = Array.isArray(H) ? H[0][0] : Array.isArray(H.tone[0]) ? 0 : H.tone[0], b = names[n + 1] ?? names[n] + 1.2, soon = Math.min(1.5, Math.max(0.9, b - names[n] + 0.4)); W.sound(id, e + first, { from: [p[0], p[1], p[2]], to: [p[0] * 0.90 + 0.02, p[1] + 0.16, p[2] + 0.45], lift: 0.05, eye, size: 0.42, k: k * (1 - smooth((e - soon) / 0.4)), over: 1.0 }); const c = LIGHTS[id], on = smooth(e / 0.15), glow = all > 0 ? 0.35 * (0.5 + 0.5 * Math.sin(all * 5 + n * 0.7)) : 0; W.add(p, 0.10 + 0.05 * glow + 0.10 * Math.max(0, 1 - e / 0.4) * on, c[0], (0.75 + glow) * on * k); if (all > 0) { const g = (all * 0.55 + n * 0.31) % 1; W.add(p, 0.10 + 0.24 * g, c[n % 2], 0.55 * smooth(g * 6) * (1 - g) * k, RING, [0, 0, 1]); } }); }
    this.lamps.show(s.string, this.lit(s, t), W, 1); for (const th of this.touch.things.values()) { const l = th.list.at(-1), k = Math.max(0.16 * th.warm, l ? 0.30 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5) : 0); if (k > 0.01 && th.here) W.add(this.set.worldToLocal(new THREE.Vector3().copy(th.at)).toArray(), th.r * 1.5, [1, 0.8, 0.45], k); } W.end();
  },
  /** Which of the ten little lamps burn: those that were answered; the one of this question from the moment its picture shines (more than 1: it flares up). */
  lit(s, t) { const { i } = this.now, G = this.game, last = this.plan.steps.length - 1; return this.plan.sounds.map((_, n) => { const ask = 1 + 2 * n, flick = 1 + 0.25 * (s.every ?? 0) * (1 + Math.sin(t * 4 + n)); if (i > ask || i === last) return flick; if (i < ask) return 0; const W = G.right; return W < Infinity ? smooth((t - W - 0.35) / 0.3) * (1 + 2.2 * Math.exp(-Math.max(0, t - W - 0.5) * 2.2)) : 0; }); },
  writes(i, t, lang, seat, s) { const S = this.plan.steps[i], worn = this.worn(); if (seat.kind !== 'name') { this.words.show(null, t, 0, {}); return; } const from = (s.W.name ?? 0.5) - 0.04, W = WORD.flat, v = seat.view, m = W.deep / (429 * v.zoom), n = seat.S.near ?? 1, A = seat.S.word ?? WORD.worn.at, q = worn ? { ...WORD.worn, at: [A[0] * n, EYE[1] + (A[1] - EYE[1]) * n, A[2] * n], cap: WORD.worn.cap * n, most: (seat.S.most ?? WORD.worn.most) * n } : { at: this.onScreen(seat.S.px ?? W.px, W.deep), cap: W.cap * m, most: W.most * m }; this.words.show(seat.id, t, from, { ...q, warm: 0 }); void S; },

  /* ---- touch ---- */
  reach() { const room = (out, p) => { out.set(...p); this.set.localToWorld(out); return true; }; for (const who of WHO) this.touch.add(who, 0.20, (out) => { const p = this.P[who], s = this.state?.all[who]; return p.done && s?.here && p.headTo ? room(out, p.toRoom(p.onHead(0, -0.4, 0.2))) : false; }); this.touch.add('moti', 0.24, (out) => { const a = this.A.moti; if (!a.built || !a.space.visible) return false; out.copy(a.spot('chest', [0, 0.38, 0.08])); this.set.localToWorld(out); return true; }); const spot = { doorbell: () => BELL, cooker: () => [COOK[0] - 0.22, COOK[1] + 0.28, COOK[2] + 0.1], phone: () => [TABLE[0], FLOOR + 0.82, TABLE[1] + 0.06], rain: () => [-5.75, 1.75, 1.45], horn: () => { const c = this.state?.car; return c ? [c.x - 1.35, 0.65, c.z - 0.25] : null; }, bell: () => atGate([0, 1.50, 0.1]), clock: () => [CLOCK[0], CLOCK[1], 0.16], train: () => { const r = this.state?.rail; return r ? [r.x - 4.3, RAIL_Y + 1.7, 31.9] : null; }, knock: () => [-2.25, 1.30, 0.02], clap: () => [-0.30, 1.60, 4.10] }; for (const [id, r] of Object.entries({ doorbell: 0.20, cooker: 0.26, phone: 0.20, rain: 0.34, horn: 0.42, bell: 0.28, clock: 0.30, train: 0.60, knock: 0.20, clap: 0.15 })) this.touch.add(id, r, (out) => { const p = this.seat?.kind === 'name' && this.seat.id === id ? spot[id]() : null; return p ? room(out, p) : false; }); },
  /** A thing that is touched sounds again, softly: its picture at once, its sound only while neither the voice nor its own loud sound is heard. */
  again(s) {
    const id = this.seat.kind === 'name' ? this.seat.id : null, one = SOUNDS.find((q) => q.id === id), l = id ? this.touch.things.get(id)?.list.at(-1) : null; if (!l || !one) { this.hushed(); return; } const own = s.heard[id] ?? -9, e = this.touch.now - l.at, busy = own > -0.3 && own < one.long + 0.1; if (this.rang !== l) { this.rang = l; this.dull = busy; this.hushed(); const talks = document.querySelector('#voice')?.components?.sound?.pool?.children?.some((a) => a.isPlaying); if (!busy && !talks) { const a = this.soft = new Audio(`assets/sfx/${one.file}`.replace(/(assets\/sfx\/)+/, 'assets/sfx/')); a.volume = clamp01(0.30 * Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1)); a.play().catch(() => {}); } } if (busy || this.dull) { this.hushed(); return; } if (e < 4.2) { s.heard[id] = e; if (s.sound) s.sound = { ...s.sound, e, k: s.sound.k * 0.7 }; if (s.rope) { const B = BELL_AT, [a, k] = this.story.swing(e); s.rope.a = atGate([B[0] + Math.sin(a + k * 0.55) * 0.67, B[1] - 0.67, B[2]]); } }
  },
  hushed() { this.soft?.pause(); this.soft = null; },
  answers(s) { this.again(s); const die = (t, f, d) => Math.sin(t * f) * Math.exp(-t * d); for (const who of WHO) { const a = s.all[who], p = this.P[who]; if (!a.here || !p.done) continue; this.touch.of(who, (n, t) => { const k = hold(t, 0.18, 1.8, 0.6); this.story.laughs(a, t, k); if (n) a.sink += 0.05 * Math.abs(die(t, 8, 1.4)); else a.arms[0].push([k, HAATH.wave(p, 0, t)]); }); } if (s.beasts.moti) this.touch.of('moti', (n, t) => { const k = hold(t, 0.14, 1.7, 0.5), p = s.beasts.moti; if (n) p.shake = Math.max(p.shake, 0.6 * k); else { p.head = [p.head[0], p.head[1], p.head[2] + 0.34 * k * Math.sin(t * 4)]; p.jaw = Math.max(p.jaw, 0.4 * k); } p.flick += k; }); },

  /* ---- everybody stands as they should ---- */
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.set.worldToLocal(v).toArray(); },
  spotOf(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spotOf(a, child), w = this.spotOf(b, child); return u.map((x, q) => mix(x, w[q], k)); } return Array.isArray(g) ? g : child; },
  toward(who, i, to, far) { const p = this.P[who]; return { ...HAATH.show(p, i, p.toOwn(to), far), own: true }; },
  stage({ all, beasts }, clock, worn) {
    const child = this.child(); { const a = this.A.moti, p = beasts.moti; a.space.visible = Boolean(p) && Boolean(a.built); if (a.space.visible) { p.spot ??= child; a.glow(0.4 * this.touch.warm('moti')); a.show(p, { clock, far: worn ? 1 : 0 }); a.body.group.updateMatrixWorld(true); } }
    const list = WHO.filter((n) => all[n].here && this.P[n].done); for (const n of WHO) this.P[n].shown(list.includes(n));
    for (const n of list) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, far = Math.hypot(w.x - child[0], w.z - child[2]); p.detail(far < (this.seat.S.crowd ? (worn ? 1.2 : 2.02) : worn ? 2.25 : 2.8) ? 'near' : 'far'); p.stands(w.x, w.y, w.z, w.yaw); p.sways = 0; const breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6), long = h.hip - h.ankle;
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - w.yaw; return { at: [x, h.ankle + y, z], toe: { yaw: turn, pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }); let hip = h.hip - s.sink; for (const f of feet) hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - (f.at[0] - Math.sign(f.at[0]) * h.hx) ** 2 - f.at[2] ** 2)));
      p.pose({ hips: { at: [0, hip, 0], yaw: s.swivel, pitch: s.lean, roll: s.side }, back: { yaw: s.twist, pitch: s.bow + 0.01 * breath, roll: s.tilt }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: feet, arms: false }); const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; { const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); } this.looks(p, s, child, clock, f);
    }
    for (const n of list) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(this) : how), clamp01(much)); p.reach(i, a); } }
  },
  rests(p, i, clock) { const a = p.hang(i); return { ...a, at: [a.at[0], a.at[1] + 0.003 * Math.sin(clock * 1.5), a.at[2]], lift: 0, hand: HANDS_SOFT }; },
  /** How a gesture lies in this person's own space. */
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; if (own || room) a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: a.elbow }; a.elbow ??= [i ? -0.8 : 0.8, -0.8, -0.2]; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spotOf(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), front = 1 - smooth((Math.abs(yaw) - 2.3) / 0.7), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, up2 = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(up2, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); },
  remove() { this.gone = true; if (this.moon) AIR.moonTo.value.copy(this.moon); this.hushed(); this.car.remove(); this.rail.remove(); this.rain.remove(); this.lamps.remove(); this.touch.remove(); this.game.remove(); this.pictures.remove(); this.words.remove(); this.waves.remove(); this.things.remove(); for (const p of Object.values(this.P)) p.remove(); this.A.moti.remove(); this.place.remove(); this.light.remove(); this.view.remove(); for (const m of [this.shared.iris, this.shared.hairs]) m.dispose(); this.el.removeObject3D('play'); },
});
