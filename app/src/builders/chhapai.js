/**
 * "Number names 1 to 20": Munna and his aunt print a sheet for every number in her old workshop. Each letter of the name hops onto the ledge at the moment it is said; at the last
 * word the press comes down, and the sheet shows the name, the figure and as many leaves.
 *
 *   chhapai-ghar.js    the workshop, and where things stand       chhapai-press.js   the iron press          chhapai-akshar.js  letters and figures of wood
 *   chhapai-cheez.js   what is counted                            chhapai-kaagaz.js  the printed sheets      chhapai-acts.js    who does what, and when
 *   chhapai-tan.js, -chehra.js, -aankh.js, -baal.js, -haath.js    people                                     chhapai-janwar.js, -body.js, -chaal.js, -rig.js  the cat
 *   chhapai-chhuo.js   what a touch does                          chhapai-khel.js    the four rounds: which letter is missing?
 *   chhapai-udan.js    petals, a butterfly, a letter in the hands chhapai-dhwani.js  small sounds
 *   chhapai-log.js, -stuff.js, -dher.js        small sums, light and shapes
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own. The plan (words, times) is written by
 * tools/build/numbernames.js: change the lesson there. Shapes and pictures: tools/build/chhapai-*.js.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './chhapai-aankh.js';
import { Kahani } from './chhapai-acts.js';
import { Akshar } from './chhapai-akshar.js';
import { strands } from './chhapai-baal.js';
import { Cheez } from './chhapai-cheez.js';
import { Dher, SUN } from './chhapai-dher.js';
import { AT, Ghar } from './chhapai-ghar.js';
import { HANDS, Vyakti } from './chhapai-tan.js';
import { Janwar } from './chhapai-janwar.js';
import { Chhuo } from './chhapai-chhuo.js';
import { Dhwani } from './chhapai-dhwani.js';
import { Khel } from './chhapai-khel.js';
import { Udan } from './chhapai-udan.js';
import { Kaagaz } from './chhapai-kaagaz.js';
import { Press } from './chhapai-press.js';
import { U, blend, clamp, clamp01, drift, mix, smooth, some } from './chhapai-log.js';

const WHO = ['munna', 'bua'], SOFT = HANDS.soft;

AFRAME.registerComponent('chhapai', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.long.reduce((l, s) => [...l, l.at(-1) + s], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.light = studioLight(root, { color: '#ffe6c4', strong: 0.9, from: [3.6, 3.2, -4.2], to: [0, 1, -1.8] }); this.room = new Ghar(set); const { stuffs, maps } = this.room; this.press = new Press(set, stuffs); this.akshar = new Akshar(set, maps.letter, this.room.shelves); this.cheez = new Cheez(set, stuffs); this.sheets = new Kaagaz(set, this.plan.numbers.map((n) => n.name), this.plan.numbers.map((n) => n.hindi)); this.inks(set, stuffs);
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(...SUN) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(set, who, this.shared)])); this.cat = new Janwar(set, 'billi'); this.cat.size = 1.14; this.sound = new Dhwani(this.el); this.game = new Khel({ el: this.el, root: set, akshar: this.akshar, stuffs, map: maps.letter, rounds: this.plan.rounds, says: this.plan.says, sound: this.sound }); this.story = new Kahani(this.plan, this.akshar, this.game); this.udan = new Udan(set, maps.letter); this.touch = new Chhuo(this.el, this); this.was = {}; this.el.setObject3D('play', root);
    const wait = () => { if (this.gone) return; if (this.akshar.font) this.sheets.print(this.akshar.font); else setTimeout(wait, 20); }; wait();
  },
  /** The slab with fresh ink and the roller, on the bench before the press. */
  inks(on, stuffs) { const g = this.slab = new THREE.Group(), a = new Dher(), r = new Dher(), h = new Dher(); g.position.set(1.33, AT.bench.y, -1.88); g.scale.setScalar(0.8); on.add(g); a.box([0.34, 0.022, 0.3], [0, 0.011, 0], '#8d8a80', { edge: 0.006 }).box([0.25, 0.004, 0.2], [0, 0.0235, 0], '#a3202a', { edge: 0.002 }); r.lathe([[0.001, -0.09], [0.032, -0.09], [0.034, -0.086], [0.034, 0.086], [0.032, 0.09], [0.001, 0.09]], [0, 0, 0], ['#7a141c', '#7a141c', '#a3202a', '#a3202a', '#7a141c', '#7a141c'], { across: 18, tilt: [0, 0, Math.PI / 2] }); h.tube([[-0.1, 0, 0], [-0.1, 0.05, -0.03], [0, 0.075, -0.045], [0.1, 0.05, -0.03], [0.1, 0, 0]], 0.006, '#dfa94a', 6).lathe([[0.001, 0.0], [0.014, 0.004], [0.019, 0.04], [0.017, 0.085], [0.02, 0.105], [0.001, 0.118]], [0, 0.07, -0.045], '#8a5a34', { across: 12, tilt: [-0.75, 0, 0] }); this.roller = new THREE.Group(); this.barrel = r.mesh(stuffs.plain, true); this.roller.add(this.barrel, h.mesh(stuffs.plain, false)); g.add(a.mesh(stuffs.plain, false), this.roller); },
  getReady(how) { return getReady(this, how, () => this.room.done && this.akshar.done && this.sheets.done && this.cat.built && WHO.every((n) => this.P[n].done && this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.long.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); this.light.tick(); U.beat.value = clock; this.set.position.set(0, 0, this.worn() ? 0.02 : 0.30); this.set.updateMatrixWorld(true); const P = this.P; if (!WHO.every((n) => P[n].done) || !this.akshar.done) { this.room.show(clock, i / 21, this.set.position); return; }
    if (this.now && this.now.i !== i) this.touch.fresh(); const was = this.now; this.now = { i, t, lang }; this.game.see(i + 1, t, this.story.turn(i, lang), this.plan.long[i]); const s = this.state = this.story.at(i, t, lang, clock, P); this.touch.tick(sec); this.touch.answer(s, P); this.hear(s, was, i, t); this.room.show(clock, clamp01((i + t / this.plan.long[i]) / 21), this.set.position, { swing: s.lampSwing, glow: s.lampGlow, gust: s.gust, shine: s.shine }); this.press.show(s.press.k, s.press.turn, s.press.heavy); this.akshar.numbers(s.figures); this.cheez.show(s.things.n, (n) => { const o = s.things.each(n); return s.things.lit ? { ...o, lit: Math.max(o.lit ?? 0, s.things.lit(n)) } : o; }, undefined, s.rack ?? 1);
    const w = s.word; if (w) this.akshar.word(w.word, w.n, w.at, t, w); else this.akshar.hideWord(); this.sheets.show(s.sheet); this.akshar.waiting.visible = !(s.sheet.cloth > 0.6); this.nose(s.dot ?? 0); { const k = s.roll ?? 0, q = s.rolled ?? 0; this.roller.position.set(0.02, 0.06 + (s.rollHop ?? 0), mix(0.07, -0.07, k > 0 ? q : 0)); this.barrel.rotation.x = -q * 4; } this.stage(s, t, clock); { const f = s.fly ?? {}, h = f.held; this.udan.show({ ...f, held: h ? { ...h, at: h.at() } : null }, clock, this.akshar); } this.game.show(t, sec, { word: w?.word, n: w?.n, head: P.bua.headTo ? P.bua.toRoom(P.bua.onHead(0, 0.9, 0)) : [1.86, 1.7, -1.7], lang });
    if (this.cat.built) { const c = s.cat, p = this.story.cat(c, t, clock, this.cat); p.spot = this.spotOf(c.look ?? 'child', this.child()); this.cat.show(p, { clock, far: c.up > 0.02 || c.meow || c.yawn ? 1 : this.worn() ? 3 : 1 }); } this.day(clamp01((i + t / this.plan.long[i]) / 21));
  },
  /** Wood on wood when a letter lands, the thud of the press, the bells: only while the lesson runs, a moment after the picture. */
  hear(s, was, i, t) { if (!was || was.i !== i || t <= was.t || t - was.t > 0.3) return; const past = (q) => was.t < q && t >= q; if (s.word?.at && i > 0 && i < 21) for (const q of s.word.at) if (past(q + 0.02)) this.sound.play('tok'); const L = s.T?.last; if (L && i > 0 && (past(L + 0.02) || past(this.game.right + 1.35))) this.sound.play('thud'); if (i === 7 && L) for (let q = 0; q < 7; q += 1) if (past(L + 1.4 + q * 0.27)) this.sound.play('bell', q); },
  /** The sun of the stage grows whiter towards noon. */
  day(noon) { if (!this.sunLamp) { this.el.sceneEl.object3D.traverse((o) => { if (o.isDirectionalLight && o.castShadow) this.sunLamp = o; }); if (!this.sunLamp) return; this.wasSun = [this.sunLamp.color.clone(), this.sunLamp.intensity]; } this.sunLamp.color.setRGB(1, mix(0.74, 0.91, noon), mix(0.45, 0.76, noon)); void this.wasSun; },
  /** The dot of ink on Munna's nose. */
  nose(k) { if (!this.inkDot) { const g = new THREE.SphereGeometry(1, 14, 10); this.inkDot = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#1c4f96', roughness: 0.2 })); this.inkDot.castShadow = this.inkDot.userData.castShadow = false; this.set.add(this.inkDot); } const p = this.P.munna, d = this.inkDot; d.visible = k > 0.01 && Boolean(p.headTo); if (!d.visible) return; const E = p.face.head, at = p.toRoom(p.onHead(0.03, -0.215, 0.858)); d.position.set(...at); d.scale.set(0.0085 * k, 0.0072 * k, 0.0085 * k); void E; },
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.set.worldToLocal(v).toArray(); },
  spotOf(g, child) { if (g?.mixed) { const [a, b, k] = g.mixed, u = this.spotOf(a, child), w = this.spotOf(b, child); return u.map((v, q) => mix(v, w[q], k)); } if (g === 'child' || !g) return child; if (Array.isArray(g)) return g; const p = this.P[g.who]; return p?.headTo ? p.toRoom(p.onHead(0, 0, 0.4)) : [0, 1.2, -2]; },

  /** Both stand as they should: first bodies and heads, then the hands. */
  stage(s, t, clock) {
    const child = this.child(); for (const n of WHO) {
      const a = s[n], p = this.P[n], h = p.info; p.detail('near'); p.stands(a.x, a.y + (a.hopY ?? 0), a.z, a.yaw); const breath = Math.sin(clock * 1.5 + n.length), shift = 0.012 * Math.sin(clock * 0.55 + n.length * 2), air = clamp01((a.hopY ?? 0) / 0.05), legs = [1, -1].map((q) => ({ at: [q * (h.hx + 0.012), h.ankle + 0.02 * air, q > 0 ? 0.015 : -0.01], toe: { yaw: q * 0.2, pitch: 0.55 * air }, knee: [q * 0.12, 0, 1] }));
      const how = { hips: { at: [shift, h.hip - a.sink - 0.004, 0], yaw: a.swivel, pitch: a.lean, roll: a.side + shift * 0.6 }, back: { yaw: a.twist, pitch: a.bow + 0.012 * breath, roll: a.tilt - shift * 0.9 }, head: { yaw: a.turn, pitch: a.nod, roll: a.roll }, legs, arms: false }; p.pose(how); const f = { ...a.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - 0.8 * Math.min(1, open); this.looks(p, a, child, clock, f);
    }
    for (const n of WHO) { const a = s[n], p = this.P[n]; for (const i of [0, 1]) { let arm = this.rests(p, i, clock); for (const [k, how] of a.arms[i]) if (k > 0.002) arm = blend(arm, this.own(p, i, typeof how === 'function' ? how() : how), clamp01(k)); if (n === 'bua' && i === 1 && a.roller > 0) { const g = this.slab.position, r = this.roller.position; arm = blend(arm, this.own(p, i, { room: true, at: [g.x + r.x + 0.03, g.y + r.y + 0.19, g.z + r.z - 0.19], along: [-0.15, -0.62, 0.72], palm: [-0.9, -0.3, -0.2], elbow: [-0.5, -0.8, -0.3], hand: HANDS.fist }), clamp01(a.roller)); } p.reach(i, arm); } }
  },
  rests(p, i, clock) { const a = p.hang(i); return { ...a, at: [a.at[0] + (i ? -1 : 1) * 0.035, a.at[1] + 0.02 + 0.003 * Math.sin(clock * 1.5), a.at[2] + 0.02], lift: 0, hand: SOFT }; },
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: p.wayToOwn(a.elbow) }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spotOf(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), turn = clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.1, 1.1), nod = clamp(-(up - soft(up, 0.14)) * s.follow, -0.5, 0.42); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.udan.remove(); this.inkDot?.geometry.dispose(); this.inkDot?.material.dispose(); if (this.sunLamp) this.sunLamp.color.copy(this.wasSun[0]); for (const p of Object.values(this.P)) p.remove(); this.cat.remove(); for (const x of [this.sheets, this.cheez, this.akshar, this.press, this.room, this.light]) x.remove(); this.slab.traverse((m) => m.geometry?.dispose()); this.shared.iris.dispose(); this.shared.hairs.dispose(); this.el.removeObject3D('play'); },
});
