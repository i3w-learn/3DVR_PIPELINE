/**
 * "Places around us": a girl and her grandfather walk through one little old town with a letter for mother.
 *
 *   nukkad-nagar.js   which places are drawn when   nukkad-gali.js    lane, shops, houses        nukkad-likha.js   all that is written
 *   nukkad-seva.js    hospital, police              nukkad-daak.js    post office, bank          nukkad-shaala.js  school, temple, park
 *   nukkad-station.js the station                   nukkad-gaadi.js   ambulance and train        nukkad-saaj.js    lamps, pots, bells
 *   nukkad-imarat.js  the walls' stuff, the mason   nukkad-ped.js     trees and flowers          nukkad-roshni.js  sky and hours
 *   nukkad-tijori.js  inside the bank, the safe     nukkad-jeev.js    dog, pigeons, washing         nukkad-saamaan.js pig, coins, ball, book, bags
 *   nukkad-nazar.js   from where it is seen       nukkad-naksha.js  the girl's map                nukkad-acts2.js   the steps 5 to 10
 *   nukkad-acts.js    who does what, and when       nukkad-chhuo.js   what a touch does          nukkad-khel.js    the cards
 *   nukkad-tan.js, -chehra.js, -aankh.js, -baal.js, -haath.js, -chaal.js  people               nukkad-chitthi.js letter, bandage, bag
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own.
 * The plan (words, times, order) is written by tools/build/places.js: change the lesson there. (nukkad: the corner of a street where people meet.)
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './nukkad-aankh.js';
import { BOX, Kahani, SEAT, SLOT, WHO } from './nukkad-acts.js';
import { strands } from './nukkad-baal.js';
import { Chhuo } from './nukkad-chhuo.js';
import { Chitthi } from './nukkad-chitthi.js';
import { letterBox } from './nukkad-daak.js';
import { Ambulance } from './nukkad-gaadi.js';
import { SPOT, STATION_X } from './nukkad-gali.js';
import { HAATH } from './nukkad-haath.js';
import { Chunai, PLAIN, letGo, of } from './nukkad-imarat.js';
import { NukkadKhel } from './nukkad-khel.js';
import { HALL_X, NAMES, Nagar } from './nukkad-nagar.js';
import { Kabutar } from './nukkad-jeev.js';
import { Naksha } from './nukkad-naksha.js';
import { VIEWS, eyesAt, seen, viewOf } from './nukkad-nazar.js';
import { Saamaan } from './nukkad-saamaan.js';
import { Aakash, HOURS, Roshni, between } from './nukkad-roshni.js';
import { bench } from './nukkad-saaj.js';
import { Vyakti } from './nukkad-tan.js';
import { Shabd } from './nukkad-word.js';
import { U, after, blend, clamp, clamp01, drift, mix, quiet, smooth, some, spots, during } from './nukkad-stuff.js';

const EYE = 1.15, WORD = [-1.44, 2.56, -1.9, 1.16, 0.95], WORN = [-1.18, 2.4, -1.9, 1.0, 0.7], CARDS = [-1.02, 2.01, -1.9, 1.98], WORNC = [-0.5, 2.08, -1.9, 1.86];
const HANDS_SOFT = [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4();

/** Where the pigeons sit in each place. */
const FLOCK = { hospital: [-0.4, 0.9 - 1.2], post: [-4.4, -0.3], school: [3.6, 0.4], temple: [-3.9, 0.9], park: [0.2, 0.9] };
AFRAME.registerComponent('nukkad', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); this.sky = new Aakash(root); this.light = new Roshni(set); this.town = new Nagar(set); const here = this.here = new THREE.Group(); here.name = 'nukkad-here'; set.add(here); this.lamps = new Float32Array(9);
    this.van = this.town.van; here.add(this.van.group); this.car = new Ambulance(here, this.town.stuff, this.town.L, { paint: '#2e7c86', band: '#f0dfb0', plain: true }); { const b = new Chunai(); letterBox(b, this.town.L, 0, 0, 0, 0, BOX.k); this.box = b.mesh(this.town.stuff, 'letterbox'); this.box.position.set(...BOX.at); this.box.rotation.y = BOX.yaw; const s = new Chunai(); bench(s, 0, 0, 0, 0, 1.15, of('#2f7a55', PLAIN, 0.6)); s.shade(0, 0.36, 0, 1.15, 0.05, 0.4); this.seat = s.mesh(this.town.stuff, 'seat'); this.seat.position.set(SEAT.at[0] - 0.02, -0.02, SEAT.at[1] - 0.02); this.seat.rotation.y = SEAT.yaw; here.add(this.box, this.seat); }
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(...HOURS.morning.to) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(here, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false); this.small = new Chitthi(here, this.town.stuff); this.goods = new Saamaan(here, this.town.stuff, this.town.L); this.birds = new Kabutar(here, this.town.stuff); this.map = new Naksha(root);
    this.words = new Shabd(root, this.plan.steps); this.game = new NukkadKhel({ el: this.el, root, place: () => { const [x, y, z, wide] = this.worn() ? this.view?.wornCards ?? WORNC : this.view?.cards ?? CARDS; return { at: [x, y, z], wide }; } }); this.shine = spots(sprites(24, softDot(96), { order: 6, glow: 0.75 })); root.add(this.shine.mesh);
    this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this); Promise.all(Object.values(this.P).map((p) => p.ready)).then(() => { if (!this.gone) this.story = new Kahani(this.plan, this.P); });
  },
  getReady(how) { return getReady(this, how, () => Boolean(this.story) && this.town.done && this.words.done && Boolean(this.game.map.userData.ready) && this.map.map.userData.ready && this.sky.sheets.every((m) => m.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(), k = this.peek, V = this.view = k?.place ? VIEWS[i] : viewOf(i, t, this.story?.when(i, 'do', lang) || 2.5), worn = this.worn(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), L = this.plan.steps[i].length; U.beat.value = clock; if (this.now && this.now.i !== i) this.touch.fresh(); this.game.see(i + 1, this.plan.steps[i], t, lang); this.touch.tick(sec, worn ? this.el.object3D.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.touchEye ??= new THREE.Vector3())) : null);
    const place = k?.place ?? V.place, rail = place === 'station', x0 = rail ? STATION_X : place === 'hall' ? HALL_X : SPOT[place][0], y0 = rail ? 1 : 0, at = k?.at ?? eyesAt(V, worn, t), turn = k?.turn ?? V.turn ?? 0, c = Math.cos(turn), n = Math.sin(turn), px = x0 + at[0], pz = at[2]; this.here.position.set(x0, y0, 0); this.set.rotation.y = turn; this.set.position.set(-(px * c + pz * n), EYE - y0 - at[1], px * n - pz * c); this.root.updateMatrixWorld(true); this.set.getWorldPosition(U.setAt.value);
    const h = this.hour = k?.hour ? HOURS[k.hour] : Array.isArray(V.hour) ? between(...V.hour) : HOURS[V.hour], s = this.story ? (this.state = this.touch.answer(this.plays(this.story.at(i, t, lang), t))) : null, o = s?.props ?? {}, own = NAMES.indexOf(place === 'hall' ? 'bank' : place) + 1; this.lamps.fill(0.32 * (h.dark ?? 0) * 2.2); this.lamps[0] = h.dark ?? 0; if (i === 9 && this.story) { const each = this.plan.steps[9].at[lang]?.each ?? this.plan.steps[9].at.en.each; each.forEach((e, j) => { this.lamps[j + 1] = 0.3 + 0.9 * after(t, e, 0.2) + 0.5 * during(t, e, e + 0.7, 0.12, 0.3) + 0.6 * (o.houses?.[j] ?? 0); }); } else this.lamps[own] = 0.34 + 0.75 * (o.pulse ?? 0) + 0.8 * (o.glow ?? 0) + (h.dark ?? 0) + (place === 'hall' ? 0.5 : 0);
    const eye = this.el.sceneEl.camera.getWorldPosition(this.eyeAt ??= new THREE.Vector3()); this.sky.show(h, eye); this.shared.sun.set(...h.to); this.town.show(place, h, this.lamps, i === 9 && place === 'temple' ? 'evening' : place); this.light.show(h, this.el.sceneEl.object3D, V.round ? [x0 + V.round[0], y0 + V.round[1], V.round[2]] : [x0 - 0.6, y0 + 1.6, 0.6], k?.wide ?? V.wide ?? 7.5); U.front.value.set(eye.x - 0.9 - U.setAt.value.x, eye.y + 0.75 - U.setAt.value.y, eye.z + 0.6 - U.setAt.value.z, h.front ?? 0.75); this.things(o, i, clock, place, x0);
    if (!s) return; if (k?.empty) for (const w of WHO) s.all[w].here = false; this.stage(s, clock); this.game.show(t, sec); this.maps(i, t, o, lang); this.lights(); this.writes(i, t, clock, lang); this.now = { i, t, lang };
  },
  /** What drives, swings and stands about. */
  things(o, i, clock, place, x0) {
    const T = this.town, v = o.van, c = o.car, bare = this.peek?.empty; this.van.show(Boolean(v) && !bare, v?.x ?? 0, v?.z ?? 0, -0.1 + (v?.hop ?? 0), 1, clock, Math.max(v?.lit ?? 0, v?.flash ?? 0), v?.door ?? 0); this.car.show(Boolean(c) && !bare, c?.x ?? 0, c?.z ?? 0, -0.1 + (c?.hop ?? 0), 1, clock, c?.flash ?? 0); T.train.show(Boolean(o.train) || this.peek?.train !== undefined, this.peek?.train ?? o.train?.x ?? 0, 0.2, 0); this.car.group.scale.setScalar(0.75); this.box.visible = i === 3; this.box.rotation.z = o.shake ?? 0; this.box.position.y = o.jump ?? 0; this.seat.visible = i === 1 && !bare;
    const b = o.bells ?? 0; T.schoolBell.rotation.x = 0.5 * b * Math.sin(clock * 7) + 0.02 * Math.sin(clock); T.templeBell.rotation.x = 0.35 * b * Math.sin(clock * 5) + 0.02 * Math.sin(clock * 1.1); T.swing.rotation.x = o.swing ?? 0.1 * Math.sin(clock * 1.9); T.toran.rotation.x = o.toran ?? 0.03 * Math.sin(clock * 1.2); T.toran.rotation.z = o.leans ?? 0; T.rope.rotation.set(o.rope ?? 0, 0, 0.6 * (o.rope ?? 0)); T.wash.sways(clock, o.gust ?? 0); T.dog.scale.y = 1 + 0.03 * Math.sin(clock * 1.6) + 0.1 * (o.dog ?? 0); if (place === 'hall') T.hall.show(o.safe?.open ?? 1, o.safe?.turn ?? 0); T.station.arm.rotation.z = -0.75 * (o.signal ?? (o.train ? 1 : 0));
    const f = FLOCK[place]; this.birds.show(Boolean(f) && !bare, f ?? [0, 0], clock, o.birds ?? 0, o.flown ?? 0);
  },
  /** Where the birds sit now. */
  flock() { return FLOCK[this.view?.place]; },
  /** What the question does to them: they look at the child and at the cards, and laugh after the right one. */
  plays(s, t) { const m = this.game.mood(t); if (!this.game.playing || t < this.game.yours) return s; for (const n of WHO) { const a = s.all[n]; if (!a.here || !a.near) continue; if (a.busy && !m.glad) { a.face.browUp = Math.max(a.face.browUp, 0.3 * m.ask); continue; } if (m.to) a.gaze = { mixed: ['child', this.here.worldToLocal(new THREE.Vector3(...m.to)).toArray(), m.ask] }; a.face.browUp = Math.max(a.face.browUp, 0.4 * m.ask); a.roll += 0.04 * m.ask * Math.sin(t * 1.1); if (m.no > 0.001) a.turn += 0.12 * m.no * Math.sin(t * 11); if (m.glad > 0.001) { const q = t - this.game.right; a.face.laugh = Math.max(a.face.laugh, 0.8 * m.glad); a.face.glad = Math.max(a.face.glad, q > 0.45 && q < 1.0 ? 1 : 0); a.roll += 0.06 * m.glad * Math.sin(q * 7); if (!a.busy && !a.perch) a.arms[1].push([m.glad, n === 'chinni' ? HAATH.wave(this.P[n], 1, t) : HAATH.thumb(this.P[n], 1)]); } } return s; },
  /** The breath of light where a pointer rests or a hand has touched. */
  lights() { const L = this.shine, v = this.lie ??= new THREE.Vector3(); L.begin(); for (const [at, k, wide = 0.62] of this.state?.props.shine ?? []) if (k > 0.01) { v.set(...at); this.here.localToWorld(v).lerp(this.eyeAt, 0.05); L.add([v.x, v.y, v.z], [wide, wide], [1, 0.86, 0.5, k]); } { const q = this.state?.props.train; if (q && this.view.place === 'station') for (const s of [-0.78, 0.78]) { v.set(q.x + 8.95 + 4.9, 0.52, s); this.here.localToWorld(v); const far = v.distanceTo(this.eyeAt), k = 0.9 * q.lamp * smooth((far - 3) / 6); if (v.x < this.eyeAt.x + 8 && k > 0.01) L.add([v.x, v.y, v.z], [0.9 + far * 0.035, 0.9 + far * 0.035], [1, 0.9, 0.66, k]); } } for (const th of this.touch.things.values()) { let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.36 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(this.eyeAt, 0.12); L.add([v.x, v.y, v.z], [th.r * 3, th.r * 3], [1, 0.9, 0.66, k]); } } L.end(); },

  /** The girl's map: small beside the cards, with one more house after each right answer; large and full in the evening. */
  maps(i, t, o, lang) {
    const worn = this.worn(), G = this.game, A = this.touch; let on = false, how = {}; if (i === 9) { const each = this.plan.steps[9].at[lang]?.each ?? this.plan.steps[9].at.en.each; on = !this.peek?.empty; how = { at: worn ? [-0.66, 1.42, -1.9] : [-1.06, 1.27, -1.9], size: worn ? 0.72 : 0.9, open: o.map ?? 0, house: (j) => { const e = each[j], hop = t > e ? Math.abs(Math.sin(Math.min(1, (t - e) / 0.62) * Math.PI)) : 0, own = o.houses?.[j] ?? 0; return { full: 1, hop: Math.max(hop, own), glow: Math.max(during(t, e, e + 0.75, 0.1, 0.4), own) }; } }; }
    else if (G.playing && t > G.yours && t < this.plan.steps[i].length - 0.05) { const Q = after(t, G.yours + 0.2, 0.4), R = G.right + 0.55, pop = t > R ? Math.sin(Math.min(1, (t - R) / 0.7) * Math.PI) : 0; on = true; how = { at: worn ? [0.98, 2.14, -1.9] : this.view.map ?? [0.7, 2.02, -1.9], size: 0.4, open: Q, house: (j) => (j < i - 1 ? { full: 1, hop: 0, glow: 0 } : j === i - 1 ? { full: after(t, R, 0.25), hop: 1.6 * pop, glow: pop } : { full: 0, hop: 0, glow: 0 }) }; } void A; how.turn = worn; this.map.show(on, how);
  },
  /** Where the child's eyes are, in the metres of the place. */
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.here.worldToLocal(v).toArray(); },
  /** A place somebody looks at: 'child', the bandage, what drives, a place, or somebody's face. */
  spot(g, child) { if (g === 'child') return child; if (Array.isArray(g)) return g; if (g === 'arm') return this.wrapAt ?? child; if (g === 'map') return this.here.worldToLocal(this.map.group.getWorldPosition(new THREE.Vector3())).toArray(); if (g === 'van') { const v = this.state?.props.van; return v ? [Math.max(v.x, -7) + 1.4, 1.3, v.z] : child; } const p = this.P[g.who]; return p?.headTo && p.group.visible ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },
  spotOf(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spotOf(a, child), w = this.spotOf(b, child); return u.map((v, q) => mix(v, w[q], k)); } return this.spot(g, child); },
  /** The arm of `who` held out to a place in the street. */
  toward(who, i, to, far) { const p = this.P[who]; return { ...HAATH.show(p, i, p.toOwn(to), far), own: true }; },

  /** Everybody stands or sits as they should: first bodies and heads, then the hands, then what the hands hold. */
  stage({ all, props }, clock) {
    const child = this.child(), worn = this.worn(), list = WHO.filter((n) => all[n].here && !(worn && all[n].flat) && this.P[n].done); for (const n of WHO) this.P[n].shown(list.includes(n));
    for (const n of list) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, far = Math.hypot(w.x - child[0], w.z - child[2]), tip = s.tip ?? 0; p.detail(s.near && (!worn || (far < 2.35 && s.near !== 'flat')) ? 'near' : far > 5.5 ? 'small' : 'far'); p.stands(w.x, w.y, w.z, w.yaw, s.pitch ?? 0); p.lays(s.lap !== undefined && s.perch ? 1 : 0, s.lap ?? p.info.hip); p.barefoot(Boolean(s.bare)); p.sways = s.sways ?? 0.12 * (w.much ?? 0) * Math.sin(clock * 9); const breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6), long = h.hip - h.ankle;
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - w.yaw; return { at: [x, h.ankle + y + tip, z], toe: { yaw: turn, pitch: f.pitch + tip * 7 }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }); let hip = h.hip - s.sink + tip; for (const f of feet) hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - (f.at[0] - Math.sign(f.at[0]) * h.hx) ** 2 - (f.at[2]) ** 2)));
      p.pose({ hips: { at: s.perch ? s.perch.at : [0, hip, 0], yaw: s.swivel, pitch: s.lean, roll: s.side }, back: { yaw: s.twist, pitch: s.bow + 0.01 * breath, roll: s.tilt }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.perch ? s.perch.legs : feet, arms: false }); const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; { const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); } this.looks(p, s, child, clock, f);
    }
    for (const n of list) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(this) : how), clamp01(much)); p.reach(i, a); } if (n === 'bunty') { const A = p.arms[0], v = A.elbow.clone().lerp(A.wrist, 0.6); this.wrapAt = p.toRoom(v); } }
    this.holds(list, props); this.goods.show(props, this, list);
  },
  /** Letter, bandage and bag go with the hands. */
  holds(list, o) {
    const { letter, band, bag, straps } = this.small, l = o.letter, p = l && this.P[l.who]; letter.visible = Boolean(l) && list.includes(l.who); if (letter.visible) { const g = p.toRoom(p.grip(l.hand)), child = this.child(), k = l.slot ?? 0; const q = this.q1 ??= new THREE.Quaternion(), r = this.q2 ??= new THREE.Quaternion(); q.setFromEuler(new THREE.Euler(-0.12, Math.atan2(child[0] - g[0], child[2] - g[2]) * 0.85, 0.1, 'YXZ')); letter.position.set(g[0], g[1], g[2]).add(X.set(0.055, 0.052, 0.012).applyQuaternion(q)); letter.quaternion.copy(q); if (k > 0.001) { const s = Math.sin(BOX.yaw), c = Math.cos(BOX.yaw); X.set(-s, 0, -c); Z.set(0, 1, 0); Y.crossVectors(Z, X); r.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); const d = mix(0.125, -0.12, l.fall ?? 0); r.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.95 * (1 - smooth((l.fall ?? 0) * 3)))); Y.set(SLOT[0] + s * d, SLOT[1] - 0.012 - 0.03 * (l.fall ?? 0), SLOT[2] + c * d); letter.position.lerp(Y, k); letter.quaternion.slerp(r, k); } }
    const b = this.P.bunty; band.visible = o.band > 0.01 && list.includes('bunty'); if (band.visible) { const A = b.arms[0], u = b.wayToRoom(A.wrist.clone().sub(A.elbow).normalize().toArray()); band.position.set(...this.wrapAt); band.quaternion.setFromUnitVectors(Y.set(0, 1, 0), X.set(...u)); band.scale.set(mix(0.86, 1, o.band), Math.max(0.05, o.band), mix(0.86, 1, o.band)); }
    const d = this.P.dakiya, on = Boolean(o.bag) && list.includes('dakiya'); bag.visible = on; straps.forEach((m) => { m.visible = on; }); if (on) { const place = (m, a, c, face) => { const A = X.set(...d.toRoom(d.onChest(...a))).clone(), B = X.set(...d.toRoom(c)).clone(), up = A.clone().sub(B), long = up.length(); up.normalize(); const zz = new THREE.Vector3(...d.wayToRoom(face)); zz.addScaledVector(up, -zz.dot(up)).normalize(); m.quaternion.setFromRotationMatrix(M4.makeBasis(new THREE.Vector3().crossVectors(up, zz), up, zz)); m.position.copy(B); m.scale.y = long; }; bag.position.set(...d.toRoom([0.245, 0.87, 0.0])); bag.rotation.y = all0(d); place(straps[0], [-0.115, 1.36, 0.03], [-0.02, 1.225, 0.128], [0, 0.3, 1]); place(straps[1], [-0.02, 1.225, 0.128], d.toOwn(d.toRoom([0.195, 0.955, 0.108])), [0.35, 0, 1]); }
  },
  /** An arm that has nothing to do hangs, a little bent. */
  rests(p, i, clock) { const a = p.hang(i); return { ...a, at: [a.at[0], a.at[1] + 0.003 * Math.sin(clock * 1.5), a.at[2]], lift: 0, hand: HANDS_SOFT }; },
  /** How a gesture lies in this person's own space. */
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: a.elbow }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; },
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, face) {
    const to = p.toOwn(this.spotOf(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), front = 1 - smooth((Math.abs(yaw) - 2.3) / 0.7), turn = front * clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.5, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = front * soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(face, [[x - apart, y], [x + apart, y]], 0);
  },
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); },
  writes(i, t, clock, lang) { const W = this.words, Q = this.story.asks(i, lang), name = this.story.when(i, 'name', lang); W.begin(); if (!this.peek?.empty && t < Q + 0.6) W.say(i, Math.max(0.4, name - 0.06), t, after(t, Q, 0.45), this.worn() ? this.view.wornWord ?? WORN : this.view.word ?? WORD, clock); },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.shine.mesh.geometry.dispose(); this.shine.mesh.material.uniforms.map.value.dispose(); this.shine.mesh.material.dispose(); this.goods.remove(); this.birds.remove(); this.map.remove(); for (const p of Object.values(this.P)) p.remove(); this.small.remove(); this.van.remove(); this.car.remove(); letGo(this.here); this.town.remove(); this.light.remove(); this.sky.remove(); this.words.remove(); for (const m of [this.shared.iris, this.shared.hairs]) m.dispose(); this.el.removeObject3D('play'); },
});
/** How somebody is turned in the street. */
const all0 = (p) => p.group.rotation.y;
