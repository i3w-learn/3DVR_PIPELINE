/**
 * "Monuments of India": a girl of six and her little brother go through an album, and each picture becomes the place itself, at its true size and in its own hour.
 *
 *   dharohar-taj.js     the Taj Mahal, first sun         dharohar-minar.js   the Qutub Minar, morning      dharohar-dwar.js   India Gate, afternoon
 *   dharohar-minara.js  the Charminar, evening lamps     dharohar-tat.js     the Gateway, sunset           dharohar-sthal.js  the places round them
 *   dharohar-pathar.js  stone and mason                  dharohar-mistri.js  arches, domes, ornament       dharohar-naqsha.js where each ornament lies
 *   dharohar-chhaya.js  shadow of a building, once       dharohar-paani.js   water, its mirror once        dharohar-bheed.js  visitors
 *   dharohar-roshni.js  sky and hours                    dharohar-nazar.js   from where it is seen         dharohar-cheez.js  album, hat, kite, boats
 *   dharohar-acts.js    who does what, and when          dharohar-chhuo.js   what a touch does             dharohar-khel.js   the cards
 *   dharohar-tan.js, -chehra.js, -aankh.js, -baal.js, -haath.js              the children (as in "Places around us")
 *
 * Everything is a pure sum of the lesson's clock (lesson-seconds.js), so every headset sees the same; only the answers to a touch go by their own.
 * The plan (words, times, order) is written by tools/build/monuments.js: change the lesson there. (dharohar: heritage.)
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { iris } from './dharohar-aankh.js';
import { Kahani, MINARETS, WHO } from './dharohar-acts.js';
import { strands } from './dharohar-baal.js';
import { Cheez } from './dharohar-cheez.js';
import { Chhuo } from './dharohar-chhuo.js';
import { HAATH } from './dharohar-haath.js';
import { DharoharKhel, cell } from './dharohar-khel.js';
import { Kabutar } from './dharohar-jeev.js';
import { VIEWS, eyesAt, seen } from './dharohar-nazar.js';
import { Aakash, HOURS, Roshni, between } from './dharohar-roshni.js';
import { minaraMini } from './dharohar-minara.js';
import { minarMini } from './dharohar-minar.js';
import { Mistri } from './dharohar-mistri.js';
import { SILLTOP } from './dharohar-kamra.js';
import { Sthal } from './dharohar-sthal.js';
import { tajMini } from './dharohar-taj.js';
import { tatMini } from './dharohar-tat.js';
import { Vyakti } from './dharohar-tan.js';
import { Ank, Shabd } from './dharohar-word.js';
import { U, after, blend, clamp, clamp01, drift, mix, smooth, some, spots, during } from './dharohar-stuff.js';

const EYE = 1.15, HANDS_SOFT = [[0, 0.16, 0.14, 0.1], [0.02, 0.22, 0.3, 0.16], [0, 0.28, 0.34, 0.18], [0, 0.32, 0.36, 0.2], [-0.03, 0.34, 0.36, 0.2]];
/** Where birds sit: parrots on the old wall by the Qutub Minar, pigeons on the quay of the Gateway: [x, z, how high]. */
const FLOCK = { minar: [-2.4, 84, 0.03], tat: [...seen(VIEWS[5], 9, -2.6), -1.78], minara: [...seen(VIEWS[4], 7.2, 0.2), 0] }, SCALE = { minar: 1.5, tat: 1.9, minara: 1.35 };
/** The sill of the evening window: where each small building stands and how high it is. */
const SILL = [['taj', -1.17, 0.50], ['minar', -0.70, 0.74], ['dwar', -0.34, 0.50], ['minara', 0.13, 0.60], ['tat', 0.66, 0.46]];
AFRAME.registerComponent('dharohar', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); this.starts = this.plan.steps.reduce((l, s) => [...l, l.at(-1) + s.length], [0]); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(), here = this.here = set; root.add(set); this.sky = new Aakash(root); this.light = new Roshni(set); this.places = new Sthal(set); this.eyeOwn = [0, 1, 0];
    this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(0, 1, 0) }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(here, who, this.shared)])); for (const p of Object.values(this.P)) p.shown(false);
    this.words = new Shabd(root, this.plan.steps); this.numbers = new Ank(root); this.game = new DharoharKhel({ el: this.el, root, place: () => { const [x, y, z, wide] = this.worn() ? this.view?.wornCards ?? VIEWS[1].wornCards : this.view?.cards ?? VIEWS[1].cards; return { at: [x, y, z], wide }; } }); this.goods = new Cheez(here, this.places.stuff, this.game.map, cell); this.birds = { minar: new Kabutar(here, this.places.stuff, 7, ['#4f9a3a', '#6fb84a', '#3f8a34', '#2f7a5a', '#c8322c', 1]), tat: new Kabutar(here, this.places.stuff, 8, ['#f6f3ec', '#fbf9f4', '#f6f3ec', '#8f98a4', '#e8a02c']), minara: new Kabutar(here, this.places.stuff, 6) }; this.shine = spots(sprites(40, softDot(96), { order: 6, glow: 0.75 })); root.add(this.shine.mesh);
    /* with a headset on, one dark blink when the place changes */ this.lid = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: '#0b0a10', side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.lid.userData = { castShadow: false, receiveShadow: false }; this.lid.frustumCulled = false; this.lid.renderOrder = 99; this.lid.visible = false; root.add(this.lid);
    this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this); Promise.all(Object.values(this.P).map((p) => p.ready)).then(() => { if (!this.gone) this.story = new Kahani(this.plan, this.P); }); const lay = () => { if (this.gone) return; const from = performance.now(); while (performance.now() - from < 9) if (this.places.step()) { this.sill(); return; } setTimeout(lay, 0); }; setTimeout(lay, 0);
  },
  /** The five once more, small, on the evening sill: their own shapes, told by the same stuff. */
  sill() { const on = this.places.at.ghar.g; this.minis = SILL.map(([name, x, high]) => { const g = new THREE.Group(), few = { taj: tajMini, minar: minarMini, minara: minaraMini, tat: tatMini }[name]; let own = this.places.at[name].main.geometry; if (few) { const b = new Mistri(); b.thin = 0.45; for (const f of few()) f(b); own = b.geometry(); } const m = new THREE.Mesh(own, this.places.stuff); m.userData = { castShadow: false, receiveShadow: false }; const k = high / { taj: 73, minar: 72, dwar: 42, minara: 56, tat: 26 }[name]; g.scale.setScalar(k); g.position.set(x, SILLTOP.y + 0.001, SILLTOP.z - 0.02); g.rotation.y = 0.12; g.add(m); on.add(g); return g; }); this.laid = true; },
  sillAt(k) { const [, x, high] = SILL[k]; return [x, SILLTOP.y + high / 2, SILLTOP.z + 0.05]; },
  getReady(how) { return getReady(this, how, () => Boolean(this.story) && this.laid && this.places.done && this.places.warmed && !this.places.lay && this.words.done && Boolean(this.game.map.userData.ready) && this.sky.sheets.every((m) => m.userData.ready) && WHO.every((n) => this.P[n].map.userData.ready && this.P[n].face.map.userData.ready && this.P[n].face.relief.userData.ready)); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  worn() { return Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); },
  /** A window less wide than 16 to 9 shows as much from left to right, and more above and below. */
  narrow(worn) { const c = this.el.sceneEl.camera; if (!c) return; this.zoomWas ??= c.zoom; const z = worn ? this.zoomWas : this.zoomWas * Math.min(1, c.aspect / (16 / 9)); if (Math.abs(c.zoom - z) > 1e-4) { c.zoom = z; c.updateProjectionMatrix(); } this.zoomed = c; },

  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.spoken(), k = this.peek, V = this.view = VIEWS[i], worn = this.worn(), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000); U.beat.value = clock; if (!k) this.narrow(worn); if (this.now && this.now.i !== i) this.touch.fresh(); this.game.see(i + 1, this.plan.steps[i], t, lang); this.touch.tick(sec);
    const at = this.eyeOwn = k?.at ?? eyesAt(V, worn), turn = k?.turn ?? V.turn, c = Math.cos(turn), n = Math.sin(turn); { /* on a flat screen the view may rise a little; in a headset never */ const lift = this.lift = worn || k ? 0 : this.liftNow ?? 0, y = -at[1], z = at[0] * n - at[2] * c, C = Math.cos(lift), N = Math.sin(lift); this.set.rotation.set(lift, turn, 0, 'XYZ'); this.set.position.set(-(at[0] * c + at[2] * n), EYE + y * C - z * N, y * N + z * C); } this.root.updateMatrixWorld(true); this.set.getWorldPosition(U.setAt.value); if (this.story) { this.story.worn = worn; this.story.eye = [at[0], at[2]]; }
    const s = this.story ? (this.state = this.touch.answer(this.plays(this.story.at(i, t, lang), t))) : null, o = s?.props ?? {}; this.liftNow = o.lift ? -o.lift : 0; const h = this.hour = i === 1 ? between('tajpink', 'taj', k?.empty ? 1 : o.white ?? 1) : HOURS[V.hour], eye = this.el.sceneEl.camera.getWorldPosition(this.eyeAt ??= new THREE.Vector3());
    /* directions of the sky and of the light are those of the place, turned with it */ const spun = this.spun ??= new THREE.Vector3(), H = this.told = { ...h, to: spun.set(...h.to).applyAxisAngle(this.upright ??= new THREE.Vector3(0, 1, 0), turn).toArray() }; this.sky.show(H, eye, this.lift); this.shared.sun.set(...H.to);
    if (k?.empty) for (const w of WHO) this.P[w].shown(false); const own = this.places.show(V.place, h, { shift: this.shift(V, worn), gl: this.el.sceneEl.renderer, scene: this.el.sceneEl.object3D, set: this.set, eye: this.flatEye(eye, worn), hide: [this.shine.mesh, this.words.root ?? this.shine.mesh, ...Object.values(this.P).map((p) => p.group), this.goods.album, this.goods.hat, this.game.cards[0].group, this.game.cards[1].group, this.game.cards[2].group], turn, worn }); /* in the picture in which shadow and mirror are painted, the place itself is not: a headset is dark then anyway */ this.set.visible = !(worn && i > 0 && this.places.took); void own; if (i === 0 && this.places.done && this.laid) { this.places.warm(this.el.sceneEl.renderer, this.el.sceneEl.object3D, this.set); this.places.lay?.(); } this.places.water.u.sunTo.value.set(...H.to);
    const deep = 2.05, sx = at[0] + n * deep + c * 1.2, sz = at[2] - c * deep + n * 1.2; this.light.show(H, this.el.sceneEl.object3D, [sx, at[1] - 0.4, sz], 2.6); U.front.value.set(eye.x - 0.5 - U.setAt.value.x, eye.y + 0.75 - U.setAt.value.y, eye.z + 0.6 - U.setAt.value.z, h.front ?? 0.6); this.things(o, i, clock, V.place, h);
    { const dark = worn && i > 0 ? 1 - smooth((t - 0.05) / 0.14) : 0; this.lid.visible = dark > 0.01; this.lid.material.opacity = dark; this.root.worldToLocal(this.lid.position.copy(eye)); }
    if (!s) return; if (k?.empty) for (const w of WHO) s.all[w].here = false; this.stage(s, clock); this.holds(o); this.goods.show(k?.empty ? { boats: o.boats, album: k.album ? o.album : null } : o, this, clock); this.game.show(t, sec); this.lights(o, i, clock); this.writes(i, t, clock, lang, o); this.now = { i, t, lang };
  },
  /** How far the child stands farther back in a headset: what is near goes along. */
  shift(V, worn) { const a = V.aside ?? 0; return worn ? [V.worn[0] - V.flat[0] + Math.cos(V.turn) * a, V.worn[2] - V.flat[2] + Math.sin(V.turn) * a] : [0, 0]; },
  /** The child's eyes as the mirror takes them: those of the camera, which stand where the view begins. */
  flatEye(eye) { return eye; },
  /** Light that goes up a building, rings in the pool, birds, lamps. */
  things(o, i, clock, place, h) {
    const u = this.places.u, w = this.places.water.u; u.glowHue.value.set(1.0, 0.62, 0.28).multiplyScalar(place === 'minara' ? 2.3 : 1); const tall = { taj: 73, minar: 73, dwar: 42, minara: 56, tat: 26 }[place] ?? 10, C = o.climb; u.climbWide.value = place === 'minar' ? 10 : 46; if (C) u.climb.value.set(C.low ? mix(C.from, 0, 0) : 0, C.to, 1.6, 1.5 * C.k); else u.climb.value.w = 0; if (o.gleam > 0.01) u.climb.value.set(tall * (o.gleamAt ?? 0) - tall * 0.12, tall * (o.gleamAt ?? 0) + tall * 0.02, tall * 0.1, 0.55 * o.gleam);
    const D = o.drop; w.drop.value.set(D?.at[0] ?? 0, D?.at[1] ?? 0, D?.age ?? 0, D?.amp ?? 0); if (this.lastPlace !== place) this.lastPlace = place; for (const v of u.glows.value) v.w = 0; const lamps = h.dark ?? 0, L = u.lamps.value; L.fill(lamps * (0.9 + 0.05 * Math.sin(clock * 3.1)) + 0.7 * (o.lampUp ?? 0));
    if (place === 'minara') { MINARETS.forEach(([x, z], k) => { const c = o.count?.[k]?.k ?? 0, p = o.count?.[k]?.pop ?? 0; u.glows.value[k].set(x + 3, 38, z + 6, c > 0 ? 0.01 + (17 + 7 * p) * c : 0); }); /* the stall's lantern, lamps at the foot of the arches, the shops' light at our feet */ const [ax, az] = seen(VIEWS[4], 3.7, -3.9), [bx, bz] = seen(VIEWS[4], 3.4, 1.4), w = 1 + 0.04 * Math.sin(clock * 5.3); const worn = this.worn(), [sx, sz] = this.shift(VIEWS[4], worn); u.glows.value[4].set(ax, 1.25, az, worn ? 0 : (0.75 + 0.5 * (o.lampUp ?? 0)) * w); u.glows.value[5].set(5, 4, 21, 10.5); u.glows.value[6].set(21, 4, 4, 10.5); u.glows.value[7].set(bx + sx, 1.7, bz + sz, 1.5); }
    for (const [n, b] of Object.entries(this.birds)) { const f = this.flock(n); b.show(n === place && !this.peek?.empty, f, clock, o.birds ?? 0, o.flown ?? 0, f[2], SCALE[n]); }
    if (this.minis) this.minis.forEach((g, k) => { g.scale.setScalar((SILL[k][2] / { taj: 73, minar: 72, dwar: 42, minara: 56, tat: 26 }[SILL[k][0]]) * (1 + 0.10 * (o.glow?.[k] ?? 0))); }); if (place === 'ghar') { u.farOn.value = 0; SILL.forEach(([, x], k) => u.glows.value[k].set(x, SILLTOP.y + 0.1, SILLTOP.z + 0.36, 0.14 + 0.85 * (o.glow?.[k] ?? 0))); u.glows.value[5].set(3.63, 1.55, 0.95, 1.5 + 0.03 * Math.sin(clock * 3)); u.glows.value[6].set(-2.6, 2.4, 1.6, 1.0); }
  },
  flock(n = this.view?.place) { const f = FLOCK[n] ?? [0, 0, 0]; const [x, z] = this.shift(this.view ?? VIEWS[0], this.worn()); return [f[0] + x, f[1] + z, f[2]]; },
  /** What the question does to them: they look at the child and at the cards, and laugh after the right one. */
  plays(s, t) { const m = this.game.mood(t); if (!this.game.playing || t < this.game.yours) return s; for (const n of WHO) { const a = s.all[n]; if (!a.here || !a.near) continue; if (a.busy && !m.glad) { a.face.browUp = Math.max(a.face.browUp, 0.3 * m.ask); continue; } if (m.to) a.gaze = { mixed: ['child', this.here.worldToLocal(new THREE.Vector3(...m.to)).toArray(), m.ask] }; a.face.browUp = Math.max(a.face.browUp, 0.4 * m.ask); a.roll += 0.04 * m.ask * Math.sin(t * 1.1); if (m.no > 0.001) a.turn += 0.12 * m.no * Math.sin(t * 11); if (m.glad > 0.001) { const q = t - this.game.right; a.face.laugh = Math.max(a.face.laugh, 0.8 * m.glad); a.face.glad = Math.max(a.face.glad, q > 0.45 && q < 1.0 ? 1 : 0); a.roll += 0.06 * m.glad * Math.sin(q * 7); if (!a.busy) a.arms[1].push([m.glad, n === 'chinni' ? HAATH.wave(this.P[n], 1, t) : HAATH.thumb(this.P[n], 1)]); } } return s; },
  /** The breath of light where a pointer rests or a hand has touched; lanterns; the falling drop. */
  lights(o, i, clock) {
    const L = this.shine, v = this.lie ??= new THREE.Vector3(); L.begin(); const put = (at, wide, hue, near = 0.02) => { v.set(...at); this.here.localToWorld(v).lerp(this.eyeAt, near); L.add([v.x, v.y, v.z], [wide, wide], hue); }; if (o.steam) for (let q = 0; q < 6; q += 1) { const u = (clock * 0.28 + q / 6) % 1; put([12.95 + 0.25 * u + 0.08 * Math.sin(clock + q * 2), 1.55 + 1.5 * u, 0.25], 0.3 + 0.75 * u, [1, 0.95, 0.9, 0.30 * Math.sin(Math.PI * u)], 0.04); } if (o.glow) o.glow.forEach((g, k) => { const a = g > 0.02 ? this.sillAt(k) : null; if (a) put([a[0], a[1] + 0.02, a[2]], (k === 0 ? 1.0 : 0.72) * (0.7 + 0.3 * g), [1, 0.78, 0.36, 0.6 * Math.min(1, g)], -0.05); }); if (o.fall) put(o.fall.at, 0.07, [0.8, 0.92, 1, 0.95]); for (const b of o.boats ?? []) for (const x of [-2.7, 2.6]) put([b.x + Math.cos(b.yaw ?? 0) * x, -0.55, b.z - Math.sin(b.yaw ?? 0) * x], 1.5 + 0.8 * (b.shine ?? 0), [1, 0.66, 0.28, 0.75]);
    if (o.album) o.album.shine.forEach((s, k) => { if (s > 0.02) { this.goods.photoAt(k, v); v.lerp(this.eyeAt, 0.03); L.add([v.x + 0.26, v.y + 0.16, v.z], [0.11 * s, 0.11 * s], [1, 0.86, 0.5, 0.7 * Math.min(1, s)]); } }); if (o.petals > 0.01) { const f = this.touch.things.get('stone').at; for (let q = 0; q < 7; q += 1) L.add([f.x + 0.2 * Math.sin(q * 2.4 + clock), f.y + 0.1 + 0.28 * o.petals * some(q, 3) + (o.petalKind ? 0.1 : 0), f.z + 0.1 * Math.cos(q * 1.9)], [0.07, 0.07], [1, o.petalKind ? 0.85 : 0.6, 0.2, 0.8 * o.petals]); } if (o.jingle > 0.01) { const f = this.touch.things.get('bangles').at; for (let q = 0; q < 9; q += 1) L.add([f.x + 0.42 * (some(q, 5) - 0.5) * 2, f.y - 0.1 + 0.45 * some(q, 6), f.z + 0.1], [0.12, 0.12], [1, 0.95, 0.8, o.jingle * Math.max(0, Math.sin(clock * 12 + q * 2))]); }
    for (const th of this.touch.things.values()) { if (th.name === 'building') continue; let k = 0.2 * th.warm; const l = th.list.at(-1); if (l) k = Math.max(k, 0.36 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5)); if (k > 0.01 && th.here) { v.copy(th.at).lerp(this.eyeAt, 0.12); L.add([v.x, v.y, v.z], [th.r * 3, th.r * 3], [1, 0.9, 0.66, k]); } } L.end(); void i;
  },
  /** What lies in a hand goes with it. */
  holds(o) { const last = this.lastHands ??= {}; for (const n of ['flower', 'wrap', 'paper', 'chalk']) { const q = o[n]; if (!q) continue; if (q.hand) { const p = this.P[q.hand[0]]; if (!p.arms) continue; q.at = p.toRoom(p.grip(q.hand[1])); if (n === 'flower') { q.at[1] += 0.10; q.tilt = 0.2; } last[n] = q.at; } if (q.fly) { const a = last[n] ?? q.to, k = q.fly; q.at = [mix(a[0], q.to[0], k), mix(a[1], q.to[1], k * k) + 0.05 * Math.sin(Math.PI * k), mix(a[2], q.to[2], k)]; } } },
  /** Where the child's eyes are, in the metres of the place. */
  child() { const v = this.eyes ??= new THREE.Vector3(); this.el.sceneEl.camera.getWorldPosition(v); return this.here.worldToLocal(v).toArray(); },
  /** A place somebody looks at: 'child', a place, or somebody's face. */
  spot(g, child) { if (g === 'child' || !g) return child; if (Array.isArray(g)) return g; const p = this.P[g.who]; return p?.headTo && p.group.visible ? p.toRoom(p.onHead(0, 0, 0.4)) : child; },
  spotOf(g, child) { if (g && g.mixed) { const [a, b, k] = g.mixed, u = this.spotOf(a, child), w = this.spotOf(b, child); return u.map((v, q) => mix(v, w[q], k)); } return this.spot(g, child); },
  /** The arm of `who` held out to a place in the street. */
  toward(who, i, to, far) { const p = this.P[who]; return { ...HAATH.show(p, i, p.toOwn(to), far), own: true }; },

  /** Everybody stands or sits as they should: first bodies and heads, then the hands, then what the hands hold. */
  stage({ all }, clock) {
    const child = this.child(), worn = this.worn(), list = WHO.filter((n) => all[n].here && this.P[n].done); for (const n of WHO) this.P[n].shown(list.includes(n));
    for (const n of list) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, far = Math.hypot(w.x - child[0], w.z - child[2]), tip = s.tip ?? 0; p.detail(far < 4 ? 'near' : 'far'); p.stands(w.x, w.y, w.z, w.yaw, s.pitch ?? 0); p.lays(s.lap !== undefined && s.perch ? 1 : 0, s.lap ?? p.info.hip); p.barefoot(Boolean(s.bare)); p.sways = s.sways ?? 0.12 * (w.much ?? 0) * Math.sin(clock * 9); const breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6), long = h.hip - h.ankle;
      const feet = w.feet.map((f, j) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - w.yaw; return { at: [x, h.ankle + y + tip, z], toe: { yaw: turn, pitch: f.pitch + tip * 7 }, knee: [Math.sin(turn) * 0.5 + (j ? -0.08 : 0.08), 0, 1] }; }); let hip = h.hip - s.sink + tip; for (const f of feet) hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - (f.at[0] - Math.sign(f.at[0]) * h.hx) ** 2 - (f.at[2]) ** 2)));
      p.pose({ hips: { at: s.perch ? s.perch.at : [0, hip, 0], yaw: s.swivel, pitch: s.lean, roll: s.side }, back: { yaw: s.twist, pitch: s.bow + 0.01 * breath, roll: s.tilt }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: s.perch ? s.perch.legs : feet, arms: false }); const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; { const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); } this.looks(p, s, child, clock, f);
    }
    for (const n of list) { const s = all[n], p = this.P[n]; for (const i of [0, 1]) { let a = this.rests(p, i, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how(this) : how), clamp01(much)); p.reach(i, a); } }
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
  writes(i, t, clock, lang, o) { const W = this.words, Q = this.story.asks(i, lang), name = this.story.when(i, 'name', lang), V = this.view, worn = this.worn(); W.begin(); if (!this.peek?.empty && t < Q + 0.6) W.say(i, Math.max(0.3, name - 0.06), t, after(t, Q, 0.45), worn ? V.wornWord : V.word, clock); this.numbers.show(this.peek?.empty ? null : o.count, MINARETS, this.here, this.eyeAt, after(t, Q, 0.4)); void during; void drift; },
  remove() { if (this.zoomed) { this.zoomed.zoom = this.zoomWas; this.zoomed.updateProjectionMatrix(); } this.gone = true; this.lid.geometry.dispose(); this.lid.material.dispose(); this.touch.remove(); this.game.remove(); this.shine.mesh.geometry.dispose(); this.shine.mesh.material.uniforms.map.value.dispose(); this.shine.mesh.material.dispose(); this.goods.remove(); for (const b of Object.values(this.birds)) b.remove(); for (const p of Object.values(this.P)) p.remove(); this.places.remove(); this.light.remove(); this.sky.remove(); this.words.remove(); this.numbers.remove(); for (const m of [this.shared.iris, this.shared.hairs]) m.dispose(); this.el.removeObject3D('play'); },
});
