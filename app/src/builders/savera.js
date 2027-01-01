/**
 * "Sight words": one fresh morning on the way to school; ten little words that come again and again.
 *
 *   savera-akshar.js   the letters                      savera-takhti.js   the notice board, the word that grows
 *   savera-gaon.js     the plan of the lane             savera-jagah.js    the place itself                       savera-baad.js   hedges
 *   savera-ped.js, -roop.js, -ghaas.js  trees, leaves, grass   savera-aasman.js, -dhoop.js  sky and sun           savera-paani.js  puddle
 *   savera-imarat.js, -saaj.js  the mason               savera-cheez.js    ball, mat, bag, kite, plane, chalk
 *   savera-kahani.js   who does what, and when          savera-chhuo.js, -sparsh.js  touch                        savera-khel.js   the questions
 *   savera-tan.js, -chehra.js, -aankh.js, -baal.js, -haath.js, -chaal.js, -log.js, -chamak.js  people
 *   savera-janwar.js, -body.js, -rig.js, -kadam.js      dog and cat                savera-stuff.js, -vstuff.js, -pstuff.js  small sums
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own.
 * The plan (words, times, questions) is written by tools/build/sightwords.js: change the lesson there. (savera: morning.)
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './savera-aankh.js';
import { strands } from './savera-baal.js';
import { boughLeaves } from './savera-baad.js';
import { Cheezen } from './savera-cheez.js';
import { Chhuo } from './savera-chhuo.js';
import { Dhoop } from './savera-dhoop.js';
import { HAATH } from './savera-haath.js';
import { letGo } from './savera-imarat.js';
import { Jagah } from './savera-jagah.js';
import { Janwar } from './savera-janwar.js';
import { CAT, DOG, Kahani, kneel, viewOf } from './savera-kahani.js';
import { SaveraKhel } from './savera-khel.js';
import { WHO } from './savera-log.js';
import { Kiran } from './savera-kiran.js';
import { Boonden, Pakshi } from './savera-pakshi.js';
import { Paani } from './savera-paani.js';
import { U as FUR } from './savera-pstuff.js';
import { PLACE, VIEW, bare, onLand } from './savera-gaon.js';
import { Bada, Chhapa, Takhti } from './savera-takhti.js';
import { Vyakti } from './savera-tan.js';
import { U, after, blend, clamp, clamp01, drift, during, mix, quiet, smooth, some, spots } from './savera-stuff.js';
import { U as LAND } from './savera-vstuff.js';

const EYE = 1.15, HIGH = [0.80, 0.66, 0.42, 0.62, 0.62, 0.66, 0.66, 0.66, 0.60, 0.66, 0.66, 0.80], WORN = 1.0, HANDS_SOFT = [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]];
/** Before the child, in the metres of the seat: the board [x, y, z] and its size; the large word: its middle, the box it may fill [wide, high], the largest em; the row of cards. */
const SEAT = { flat: { board: [[0, 2.13, -1.6], 0.92, 0.135], word: { at: [-1.26, 1.365, -1.9], box: [2.60, 1.15, 1.52] }, cards: { at: [-1.22, 1.17, -1.8], wide: 2.62 }, slate: 0 }, worn: { board: [[0, 1.90, -2.35], 0.80, 1.0], word: { at: [-0.80, 1.06, -2.3], box: [1.56, 1.02, 1.36] }, cards: { at: [-0.62, 1.10, -2.1], wide: 1.62 }, slate: 2.25 } };
/** The way of a word: it leaves so long before its name, stands still so long after it, is home so long after it. */
const OFF = 0.75, STILL = 2.85, HOME = 3.65;

AFRAME.registerComponent('savera', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); const { steps, ten, title } = this.plan; this.starts = steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(); this.place = new Jagah(root); const here = this.here = new THREE.Group(); here.name = 'savera-here'; root.add(here); this.rays = new Kiran(root); this.light = new Dhoop(root); this.big = steps.filter((s) => s.text).map((s) => s.text.split(' ')[s.n]); const cards = [...new Set(steps.flatMap((s) => s.game?.cards ?? []))];
    this.print = new Chhapa([...new Set([...title.split(' '), ...ten, ...steps.flatMap((s) => s.text?.split(' ') ?? []), ...cards])]); this.board = new Takhti(root, this.place.stuff, this.print, { title, lines: steps.map((s) => s.text), ten, leaves: (line, n, where) => boughLeaves(this.place.hedges.leaves.fresh, line, n, where) }); this.word = new Bada(root, this.big);
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(-0.8, 0.45, 0.4) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(here, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false); this.A = { moti: new Janwar(here, 'moti'), billi: new Janwar(here, 'billi') }; this.A.moti.size = DOG; this.A.billi.size = CAT; this.things = new Cheezen(here, this.place.stuff, this.print, ten); this.water = new Paani(here); this.birds = new Pakshi(here); this.drops = new Boonden(here); this.dust = spots(sprites(30, softDot(64), { order: 2 })); here.add(this.dust.mesh);
    this.game = new SaveraKhel({ el: this.el, root, chhapa: this.print, words: cards, place: () => this.seat().cards, gap: () => { const i = this.now?.i ?? 0, s = steps[i]; return s.text ? this.board.of(this.board.lines[i], s.n) : { at: [0, 0, 0], em: 1 }; } }); this.shine = spots(sprites(24, softDot(96), { order: 3, glow: 0.75 })); root.add(this.shine.mesh);
    this.veil = quiet(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.055, 0.075, 0.05, k); }' }))); this.veil.renderOrder = 60; this.veil.frustumCulled = false; root.add(this.veil);
    this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this); Promise.all([...Object.values(this.P), ...Object.values(this.A)].map((p) => p.ready)).then(() => { if (!this.gone) this.story = new Kahani(this.plan, this.P, this.A); });
  },
  /** While it is dark everything is drawn once, also what comes later: so no step has to stop for it. */
  getReady(how) { this.early = 0; return getReady(this, how, () => this.early > 1 && Boolean(this.story) && this.place.done && this.print.ready && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)).finally(() => { this.lift(); this.early = undefined; }); },
  lift() { for (const [o, v, f] of this.shown ?? []) { o.visible = v; o.frustumCulled = f; } this.shown = null; },
  all() { if (!this.story || !this.place.done || !this.print.ready || this.early > 2) return; this.early += 1; this.shown = []; this.root.traverse((o) => { this.shown.push([o, o.visible, o.frustumCulled]); }); for (const [o] of this.shown) { o.visible = true; o.frustumCulled = false; } this.water.show(true, 0, [0, 0, 0, 0]); this.reflect(['guddi']); },
  reflect(who) { this.water.paint(this.el.sceneEl, who.filter((n) => this.P[n].group.visible).map((n) => this.P[n].group), [document.querySelector('#sun')?.getObject3D('light'), document.querySelector('#sun-sky')?.getObject3D('light'), this.light.front, this.light.rim], this.el.sceneEl.camera.getWorldPosition(new THREE.Vector3())); },
  /** Dust under quick paws: each breath of it stays where it rose, grows and fades. */
  puffs(l) { const D = this.dust; D.begin(); for (const [x, y, z, age] of l ?? []) { const k = clamp01(age / 0.75); D.add([x, y + 0.05 + 0.10 * k, z], [0.14 + 0.34 * k, 0.10 + 0.24 * k], [0.80, 0.66, 0.48, 0.42 * (1 - k) * Math.min(1, age * 14)]); } D.end(); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  /** How wide the picture is against 16:9: in a narrower window word, cards and players come nearer to the middle, so that nothing is cut. */
  narrow() { return this.worn() ? 1 : Math.round(100 * clamp((this.el.sceneEl.camera?.aspect ?? 1.7778) / 1.7778, 0.7, 1)) / 100; },
  seat() { if (this.worn()) return SEAT.worn; const q = this.narrow(), S = SEAT.flat; if (q === 1) return S; if (this.seatOf?.q !== q) this.seatOf = { ...S, q, word: { at: [S.word.at[0] * q, ...S.word.at.slice(1)], box: [S.word.box[0] * q, ...S.word.box.slice(1)] }, cards: { at: [S.cards.at[0] * q, ...S.cards.at.slice(1)], wide: S.cards.wide * q } }; return this.seatOf; },

  tick(time, delta) {
    if (this.shown) this.lift();
    const { steps } = this.plan, i = Math.min(Math.max(stepNumber(), 1), steps.length) - 1, S = steps[i], t = stepSeconds(), clock = this.clock = this.starts[i] + t, lang = this.spoken(), k = this.peek, worn = this.worn(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); U.beat.value = FUR.beat.value = LAND.beat.value = clock; if (this.now && this.now.i !== i) this.touch.fresh(); this.game.see(i + 1, S, t, lang); this.touch.tick(sec);
    const [vx, vz] = viewOf(i, worn), [bx, bz] = viewOf(i, false), name = PLACE[i], [lx, lz] = k?.at ?? onLand(name, vx - bx, vz - bz), turn = VIEW[name][2] + (k?.turn ?? 0), high = k?.high ?? (worn ? WORN : HIGH[i]), sun = this.sunNow = this.light.mixed('subah', 'din', i / (steps.length - 1)); this.place.stand(name, lx, EYE - high, lz, turn); this.here.position.set(-vx, EYE - high, -vz); this.high = high; this.rays.stand(name, EYE - high, (x, z) => 1 - bare(...onLand(name, x, z)), clock); this.root.updateMatrixWorld(true); this.here.getWorldPosition(U.setAt.value); FUR.setAt.value.copy(U.setAt.value); this.place.hour(sun, turn - VIEW[name][2]); this.light.show(sun, this.el.sceneEl.object3D, { face: i === steps.length - 1 ? 1.1 : 0.75 }); U.sunTo.value.copy(sun.from); this.shared.sun.copy(sun.from);
    const eye = this.el.sceneEl.camera.getWorldPosition(this.eyeAt ??= new THREE.Vector3()); U.front.value.set(eye.x + 0.5 - U.setAt.value.x, eye.y + 0.6 - U.setAt.value.y, eye.z + 0.7 - U.setAt.value.z, 0.62); this.dark(i, t, k);
    const seat = this.seat(); this.writes(i, t, lang, seat, clock); this.now = { i, t, lang }; if (!this.story) return; const w = this.here.worldToLocal(this.root.localToWorld(new THREE.Vector3(...seat.word.at))).toArray(), far = seat.slate || (high * 429) / 188, c = { deep: far, side: -(worn ? 0.36 : 0.67 * this.narrow()) * far, k: worn ? 1.0 : far * 0.51 }; this.story.hangs = [vx, seat.board[0][1] - EYE + high, vz + seat.board[0][2], seat.board[1]]; this.story.board = i === 0 || i === steps.length - 1 ? this.here.worldToLocal(this.root.localToWorld(new THREE.Vector3(0, seat.board[0][1], seat.board[0][2]))).toArray() : w; this.story.lane = [vx + c.side, 0.15, vz - c.deep];
    const s = this.state = this.touch.answer(this.plays(this.story.at(i, t, lang, worn, this.narrow()), t)), o = s.props; o.chalk = this.chalk(i, t, lang, c, [vx, vz]); if (k?.empty) { for (const n of WHO) s.all[n].here = false; s.beasts = {}; } this.stage(s, clock, worn); this.birds.show(o.birds, clock); this.drops.show(o.drops); this.puffs(o.dust); this.game.show(t, sec); this.lights(); const wet = Boolean(o.puddle); this.water.show(wet, clock, o.wave ?? [0, 0, 0, 0]); if (wet) this.reflect(['guddi']); if (this.early !== undefined) this.all();
  },
  /** One dark blink of less than half a second while everybody goes to the next place. */
  dark(i, t, peek) { const L = this.plan.steps[i].length, k = peek ? 0 : Math.max(i ? 1 - smooth((t - 0.01) / 0.14) : 0, i < this.plan.steps.length - 1 ? smooth((t - L + 0.2) / 0.17) : 0); this.veil.visible = k > 0.004; this.veil.material.uniforms.k.value = k; },

  /** All print: what stands on the board, what is lit, what has left it, and the large word. */
  writes(i, t, lang, seat, clock) {
    const B = this.board, S = this.plan.steps[i], last = this.plan.steps.length - 1, at = S.at[lang] ?? S.at.en, [pos, size] = seat.board; B.stand(pos, size, 0, seat.board[2]); B.hush(); this.bigK = 0; this.root.updateMatrixWorld(true); const both = i === 0 || i === last; B.second(both ? (i === 0 ? after(t, at.little - 0.65, 0.6) : 1) : 0, 0.004 * Math.sin(clock)); const { ten } = this.plan;
    if (i === 0) { const go = after(t, at.little - 0.35, 0.2), n0 = at.little - 0.22; B.title.set({ clear: 1 - go, lit: () => 0.9 * during(t, 0.1, at.little - 0.15, 0.2) }); const wave = (j) => { const a = at.again - 0.1, one = (at.learn - at.again) / 2; let k = 0; for (const r of [0, 1]) k = Math.max(k, during(t, a + r * one + j * 0.045, a + r * one + j * 0.045 + 0.55, 0.12, 0.25)); return Math.max(k, during(t, at.learn + 0.12 * j, at.learn + 0.12 * j + 0.8, 0.12, 0.3)); }; B.rows.forEach((l, r) => l.set({ clear: go > 0 ? 1 : 0, born: (j) => smooth((t - n0 - 0.06 * (j + r * 5)) / 0.3), lit: (j) => wave(j + r * 5) })); this.word.show(-1); return; }
    if (i === last) { const e = at.each, on = (j) => Math.max(during(t, e[j] - 0.07, (e[j + 1] ?? at.end) + 0.12, 0.09, 0.16), 0.9 * during(t, at.end, at.end + 2.6, 0.2, 0.5)); B.rows.forEach((l, r) => l.set({ lit: (j) => on(j + r * 5) })); this.word.show(-1); void ten; return; }
    const l = B.lines[i], q = at.said, k = t < q ? clamp01((t - q + OFF) / (OFF - 0.02)) : 1 - clamp01((t - q - STILL) / (HOME - STILL)), G = this.game.gone(t), name = during(t, at.read - 0.05, q + HOME + 0.8, 0.25, 0.4), done = (n) => at.line[n + 1] ?? at.line[n] + 0.45, gone = Math.max(k > 0.0005 ? smooth(k * 12) : 0, G); l.set({ lit: (n) => Math.max(during(t, at.line[n] - 0.06, done(n) + 0.10, 0.08, 0.14), n === S.n ? name : 0, this.game.playing && this.game.right < Infinity ? during(t, this.game.right + 0.95, this.game.right + 2.6, 0.2, 0.5) * (n === S.n ? 1 : 0.5) : 0), out: (n) => (n === S.n ? gone : 0) });
    this.bigK = k; this.word.show(k > 0.0005 ? i - 1 : -1, k, k > 0.0005 ? B.of(l, S.n) : null, i === 1 && !this.worn() ? { at: [-1.33 * this.narrow(), 1.365, -1.9], box: [2.42 * this.narrow(), 1.15, 1.52] } : seat.word, (n) => { const h = this.touch.letter(n), a = Math.sin(Math.PI * clamp01((t - q - 0.02 - n * 0.05) / 0.36)); return { up: h.up + 0.03 * a, turn: h.turn }; }); this.bigAt = this.word.mid;
  },
  /** The same word once more, in chalk on the slate below: white from the beginning; when the large one is home again it is found and glows. While the question is open the slate is wiped. */
  chalk(i, t, lang, c, [vx, vz]) { const S = this.plan.steps[i]; if (!S.text) return null; const G = this.game, q = (S.at[lang] ?? S.at.en).said + HOME - 0.25, wiped = G.playing ? after(t, G.yours - 0.25, 0.3) * (1 - after(t, G.right + 1.2, 0.4)) : 0; return { i: i - 1, at: [vx + c.side, 0, vz - c.deep], yaw: 0.10, pitch: -0.20, k: c.k, lit: after(t, q, 0.35), clear: 1 - wiped }; },
  /** What the question does to those who are there: they look at the child and at the cards, and laugh after the right one. */
  plays(s, t) { const G = this.game, m = G.mood(t); if (!G.playing || t < G.yours) return s; for (const n of WHO) { const a = s.all[n]; if (!a.here) continue; if (m.to) a.gaze = { mixed: ['child', this.here.worldToLocal(this.root.localToWorld(new THREE.Vector3(...m.to))).toArray(), m.ask] }; a.face.browUp = Math.max(a.face.browUp, 0.4 * m.ask); a.roll += 0.04 * m.ask * Math.sin(t * 1.1); if (m.no > 0.001) a.turn += 0.12 * m.no * Math.sin(t * 11); if (m.glad > 0.001) { a.face.laugh = Math.max(a.face.laugh, 0.8 * m.glad); a.nod += 0.10 * m.glad * Math.max(0, Math.sin((t - G.right) * 6)); if (!a.kneel) for (const i of [0, 1]) a.arms[i].push([m.glad, HAATH.clap(this.P[n], i, t)]); } } return s; },
  /** The breath of light where a pointer rests or a hand has touched. */
  lights() { const L = this.shine, v = this.lie ??= new THREE.Vector3(); L.begin(); for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.36 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(this.eyeAt, 0.12); L.add([v.x, v.y, v.z], [th.r * 3, th.r * 3], [1, 0.9, 0.66, k]); } } L.end(); },

  /** Where the child's eyes are, in the metres of the place. */
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.here.worldToLocal(v).toArray(); },
  spot(g, child) { if (g === 'child' || !g) return child; if (Array.isArray(g)) return g; if (g === 'cat') return this.A.billi.built ? this.A.billi.spot('head', this.A.billi.body.at.head).toArray() : child; if (g === 'dog') return this.A.moti.built ? this.A.moti.spot('head', this.A.moti.body.at.head).toArray() : child; const b = this.state?.props[g]; if (b) return [b.at[0], b.at[1] + (g === 'bag' ? 0.35 : 0), b.at[2]]; const p = this.P[g.who]; return p?.headTo && p.group.visible ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },
  spotOf(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spotOf(a, child), w = this.spotOf(b, child); return u.map((v, q) => mix(v, w[q], k)); } return this.spot(g, child); },
  /** The arm of `who` held out to a place of the lane. */
  toward(who, i, to, far) { const p = this.P[who]; return { ...HAATH.show(p, i, p.toOwn(to), far), own: true }; },

  /** Everybody stands as they should: first the animals, then bodies and heads, then the hands, then what the hands hold. */
  stage({ all, props, beasts }, clock, worn) {
    const child = this.child(); for (const n of ['moti', 'billi']) { const a = this.A[n], p = beasts[n]; a.space.visible = Boolean(p) && Boolean(a.built); if (!a.space.visible) continue; p.spot ??= child; a.glow(0.5 * this.touch.warm(n)); if (a.u.cut) a.u.cut.value = p.cut ? this.here.getWorldPosition(this.lay ??= new THREE.Vector3()).y + p.cut : -99; a.show(p, { clock, far: worn ? (p.quiet ? 2 : 1) : 0 }); a.body.group.updateMatrixWorld(true); }
    const list = WHO.filter((n) => all[n].here && this.P[n].done); for (const n of WHO) this.P[n].shown(list.includes(n));
    for (const n of list) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, far = Math.hypot(w.x - child[0], w.z - child[2]); if (s.kneel && s.kneel.k > 0.001) s.perch = kneel(h, s.kneel.k, s.kneel); p.detail(far < 3.2 ? 'near' : 'far'); p.lays(s.lay ?? 0, 0.16); p.stands(w.x, w.y, w.z, w.yaw, s.pitch ?? 0); p.sways = s.sways ?? 0.12 * (w.much ?? 0) * Math.sin(clock * 9); const breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6), long = h.hip - h.ankle;
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - w.yaw; return { at: [x, h.ankle + y, z], toe: { yaw: turn, pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }); let hip = h.hip - s.sink; for (const f of feet) hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - (f.at[0] - Math.sign(f.at[0]) * h.hx) ** 2 - (f.at[2]) ** 2)));
      p.pose({ hips: { at: s.perch ? s.perch.at : [0, hip, 0], yaw: s.swivel, pitch: s.lean, roll: s.side }, back: { yaw: s.twist, pitch: s.bow + 0.01 * breath, roll: s.tilt }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.perch ? s.perch.legs : feet, arms: false }); const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; { const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); } this.looks(p, s, child, clock, f);
    }
    for (const n of list) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(this) : how), clamp01(much)); p.reach(i, a); } } for (const n of WHO) { const s = all[n], p = this.P[n], on = Boolean(s.sack) && list.includes(n), b = this.things.sacks[n]; p.sack(on); if (!b) continue; b.visible = on; if (on) { b.matrix.multiplyMatrices(p.group.matrix, p.chestTo); b.matrixWorldNeedsUpdate = true; } }
    if (props.kite && this.P[props.kite.who].done) props.kite.hand = this.P[props.kite.who].toRoom(this.P[props.kite.who].grip(0)); this.things.show(props);
  },
  /** An arm that has nothing to do hangs, a little bent. */
  rests(p, i, clock) { const a = p.hang(i); return { ...a, at: [a.at[0], a.at[1] + 0.003 * Math.sin(clock * 1.5), a.at[2]], lift: 0, hand: HANDS_SOFT }; },
  /** How a gesture lies in this person's own space. */
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; if (own || room) a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: a.elbow }; a.elbow ??= [i ? -0.8 : 0.8, -0.8, -0.2]; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spotOf(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), front = 1 - smooth((Math.abs(yaw) - 2.3) / 0.7), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.shine.mesh.geometry.dispose(); this.shine.mesh.material.uniforms.map.value.dispose(); this.shine.mesh.material.dispose(); this.veil.geometry.dispose(); this.veil.material.dispose(); this.things.remove(); this.water.remove(); this.birds.remove(); this.drops.remove(); this.rays.remove(); this.dust.mesh.geometry.dispose(); this.dust.mesh.material.uniforms.map.value.dispose(); this.dust.mesh.material.dispose(); this.board.remove(); this.word.remove(); this.print.map?.dispose(); for (const p of Object.values(this.P)) p.remove(); for (const a of Object.values(this.A)) a.remove(); letGo(this.here); this.place.remove(); this.light.remove(); for (const m of [this.shared.iris, this.shared.hairs]) m.dispose(); this.el.removeObject3D('play'); },
});
