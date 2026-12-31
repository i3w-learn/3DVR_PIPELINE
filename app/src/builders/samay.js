/**
 * "What time is it? O'clock" as one day in the square of a small hill town, before its clock tower: every step of
 * math-ukg-time-oclock, written by tools/build/clocktime.js.
 *
 * Everything is a sum of the step's own second (lesson-seconds.js), so that Back, Next and Pause are always right. And all that
 * has to do with time is a sum of ONE number, the hour H (samay-hours.js): the hands, the wheels, the sun, the moon, the lamps.
 *
 *   samay-hours.js   the truth of the clock            samay-roshni.js  the light of every hour
 *   samay-dial.js    dial and hands (samay-ank.js)     samay-gagan.js   sky, clouds, hills
 *   samay-chakke.js  the wheels under the dial         samay-chowk.js   the square (samay-ghar.js houses, samay-ped.js trees)
 *   samay-minar.js   the tower (samay-mistri.js)       samay-ladki.js   the girl (-chehra, -aankh, -baal, -tan)
 *   samay-natak.js   what happens in each step         samay-maina.js   the myna
 *   samay-khel.js    the game with little clocks       samay-word.js    the big words
 *   samay-chhuo.js   what answers to a touch           samay-stuff.js   small sums
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { softDot, sprites } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { hourNow, stands } from './samay-hours.js';
import { Light, dayAt } from './samay-roshni.js';
import { Far } from './samay-gagan.js';
import { DIAL, Tower } from './samay-minar.js';
import { letKindsGo } from './samay-mistri.js';
import { Square } from './samay-chowk.js';
import { HOME, LANTERN, atHome } from './samay-ghar.js';
import { Saman } from './samay-saman.js';
import { Ladki } from './samay-ladki.js';
import { WARMTH } from './samay-chehra.js';
import { Maina } from './samay-maina.js';
import { stateAt } from './samay-natak.js';
import { Words } from './samay-word.js';
import { SamayKhel } from './samay-khel.js';
import { Chhuo } from './samay-chhuo.js';
import { U, V, allHere, blend, clamp01, during, mix, smooth, some, track } from './samay-stuff.js';

/** The child's eyes in the room. */
const EYE = [0, 1.25, 0];
/** Where they are in the square, [aside, up, before the dial]: before the dial; before the square (`day`); near the two at lunch; before her home in the morning, and at her window in the evening; and how the first step comes nearer. In a headset nearly the same place all the time: at most half a metre in any step, never up or down; from there the girl, the dial and the moon are all within 35 degrees. */
const SEAT = { near: [0.1, 1.48, 2.5], day: [0, 1.07, 3.55], lunch: [0.25, 0.905, 3.06], play: [0, 1.07, 3.55], home: [-0.5, 1.10, 3.45], bed: [-0.50, 1.10, 3.6], noon: [0, 1.085, 4.35], far: [0, 1.62, 6.2], come: [0, 1.5, 4.0] }, LENS = { near: [0, 1.4, 3.0], day: [-0.2, 1.4, 3.4], home: [-0.68, 1.4, 3.4], bed: [-0.68, 1.4, 3.4], lunch: [0.2, 1.4, 3.4], play: [0, 1.4, 3.4], noon: [-0.27, 1.4, 3.62], far: [0, 1.4, 3.75], come: [0, 1.4, 3.35] }, PLACES = ['far', 'near', 'near', 'near', 'near', 'home', 'day', 'lunch', 'play', 'bed', 'noon'];
/** Where the big word stands: its upper left corner, how deep, how large. */
const WORD = [-2.255, 2.775, -1.9, 0.94], WORD_LENS = [-1.44, 2.22, -1.9, 0.66];

AFRAME.registerComponent('samay', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); this.asks = this.plan.steps.map((s, i) => (s.ask ? i : -1)).filter((i) => i >= 0);
    const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); this.far = new Far(root); this.light = new Light(set); this.tower = new Tower(set); this.square = new Square(set); this.girl = new Ladki(set); this.boy = new Ladki(set, { boy: true }); this.bird = new Maina(set); this.saman = new Saman(set); this.words = new Words(root, this.plan.steps); this.game = new SamayKhel({ el: this.el, root }); this.shine = sprites(70, softDot(96), { order: 5, glow: 0.7 }); root.add(this.shine.mesh); this.haze = sprites(26, softDot(96), { order: 4 }); root.add(this.haze.mesh);
    /* the lantern on the veranda; its light stands a little before it, so that it falls on her face */ this.hearth = new THREE.PointLight('#ffb35e', 0, 4.2, 1.3); this.hearth.position.set(...atHome(LANTERN[0] + 0.35, LANTERN[1] - 0.02, LANTERN[2] + 0.18)); this.flame = atHome(...LANTERN); set.add(this.hearth); this.eye = V(); /* what lies under the quilt is not drawn: so nothing of her can ever come through it */ this.cut = new THREE.Plane(V(1, 0, 0), 1e3); const pen = this.pen = this.el.sceneEl.renderer; this.cutWas = pen?.localClippingEnabled; if (pen) pen.localClippingEnabled = true; this.el.setObject3D('play', root); this.touch = new Chhuo(this.el, this);
  },
  /** All that is heavy happens in the dark before step 1 (get-ready.js). */
  getReady(how) { return getReady(this, how, () => allHere() && this.tuck() && !!this.tower.dial.numbers && this.girl.done && this.boy.done && this.words.done && this.game.ready); },
  /** Every cloth and all skin of the girl knows the plane at the edge of the quilt. */
  tuck() { if (!this.girl.done) return false; if (!this.tucked) { this.tucked = true; this.girl.group.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) { m.clippingPlanes = [this.cut]; m.needsUpdate = true; } }); } return true; },
  remove() {
    this.gone = true; if (this.pen) this.pen.localClippingEnabled = this.cutWas; this.hush(); this.touch.remove(); this.game.remove(); for (const o of [this.light, this.tower, this.girl, this.boy, this.bird, this.saman, this.words]) o.remove(); this.hearth.dispose(); this.shine.dispose(); this.haze.dispose(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'emissiveMap']) m[k]?.dispose?.(); for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose(); m.dispose(); } }); letKindsGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** The seconds of the words of step `i` in the language that is heard. */
  said(i) { const l = this.lang ?? 'en', w = this.plan.steps[i].words, out = {}; for (const n in w) out[n] = w[n][l] ?? w[n].en; return out; },
  /** The second from which it is the child's turn: a moment after the last word (`wait`: longer where there is something to see first). */
  turn(i, w) { return this.plan.steps[i].ask ? Math.max(...Object.values(w)) + (this.plan.steps[i].ask.wait ?? 1.5) : Infinity; },
  view(i, t, w, long, yours) {
    const lens = this.el.sceneEl.renderer?.xr?.isPresenting, S = lens ? LENS : SEAT; if (i === 0) return track(t, [[0, S.far], [w.clock + 1.4, S.come]]); if (i === 1) return track(t, [[0, S.come], [1.3, S.near]]); if (i < 4) return S.near; if (i === 4) return track(t, [[yours - 0.6, S.near], [yours + 0.8, S.day], [long - 2.4, S.day], [long - 0.3, lens ? S.day : S.home]]); const was = i === 5 ? (lens ? 'day' : 'home') : i === 9 ? 'day' : PLACES[i - 1], keys = [[0, S[was]], [lens ? 2.2 : 1.7, S[PLACES[i]]]]; if (i === 8) keys.push([long - 2.3, S.play], [long, S.day]); return track(t, keys);
  },
  tick(time, delta) {
    const { plan, set, tower, touch, girl, bird, game } = this, i = Math.min(Math.max(stepNumber(), 1), plan.steps.length) - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.starts[i] + t, step = plan.steps[i], long = step.length;
    if (this.now && this.now.i !== i) { this.last = { ...this.now, H: this.H, eye: [...this.eyeAt] }; touch.fresh(); } this.now = { i, t }; const lang = this.lang = this.spoken(), l = this.last;
    // The one hour, and all that follows from it.
    const w = this.said(i), yours = this.turn(i, w), from = l ? l.H : null, H = this.H = this.hour ?? hourNow(i, t, w, long, from), was = hourNow(i, Math.max(0, t - 1 / 30), w, long, from), fast = this.hour !== undefined ? 0 : (H - was) * 30, day = this.day = dayAt(H);
    const own = this.view(i, t, w, long, yours), eye = this.eyeAt = this.look ?? (l && t < 1.2 ? blend(l.eye, own, smooth(t / 1.2)) : own); set.position.set(EYE[0] - eye[0], EYE[1] - eye[1], EYE[2] - eye[2]); set.updateMatrixWorld(true); U.beat.value = clock; U.night.value = day.lamp; WARMTH.value = 0.44 * day.lamp + 0.05 * Math.max(touch.warm('head'), touch.warm('body'));
    touch.tick(dt); game.see(i + 1, step, t, yours, lang); const s = this.state = stateAt(i, t, { w, long, eye, clock, H, yours, right: game.right, lens: Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) }), a = touch.answer(s, clock), mood = game.mood(t); this.plays(s, mood, t, i); if (this.girlPlay) Object.assign(s.girl, this.girlPlay);
    this.light.show(day, this.el.sceneEl.object3D); const lamp = this.lamp = Math.max(day.lamp * s.things.lamp, a.lamp); this.hearth.intensity = 2.3 * lamp; this.far.show(day, this.eye.set(...EYE), clock, s.mist, H, this.el.sceneEl.renderer?.xr?.isPresenting ? 0 : 1); const turns = touch.turns, runs = (turns - (this.turned ?? turns)) / Math.max(dt, 1e-3); this.turned = turns; U.wind.value = 1 + a.wind;
    tower.dial.show(H, { extra: turns, fast: fast + runs, lamp: day.lamp, ...s.dial, ...this.shown }); tower.wheels.show(H + turns, clock, a.kick); tower.glow.value = day.lamp; this.windows(i, t, a.top); const { houses } = this.square; houses.bell.rotation.z = 0.015 * Math.sin(clock * 1.1) + a.bell + s.things.bell; houses.tongue.rotation.z = -1.5 * (a.bell + s.things.bell); /* early in the morning the shade of the great tree would lie on the dial: then it throws none, a little later only its trunk does */ const { crown, trunk } = this.square.green; crown.castShadow = day.byMoon || day.az < 60 || day.az > 172; if (trunk) trunk.castShadow = crown.castShadow || day.az > 156;
    girl.pose(s.girl, clock, dt); this.boy.pose(this.boyPlay ? { ...s.boy, ...this.boyPlay } : s.boy, clock + 1.7, dt); this.saman.show(s.things, girl, this.boy, clock); { const q = s.things.quilt; if (q && q.body > 0.02 && i !== 10) { const p = V(...atHome(this.saman.edge - 0.05, 0, 0)); this.cut.normal.set(Math.cos(HOME.turn), 0, -Math.sin(HOME.turn)); this.set.localToWorld(p); this.cut.constant = -this.cut.normal.dot(p); } else this.cut.constant = 1e3; } bird.pose(s.bird); this.lights(s, day, t, clock); const home = i === 5 || i === 9; game.show(t, dt, set.localToWorld(home ? V(s.bird.at[0], s.bird.at[1] + 0.2, s.bird.at[2]) : girl.headIn()), this.pane(this.asks.indexOf(i)), home ? 1 : i === 7 ? 2 : 0);
    const lens = this.el.sceneEl.renderer?.xr?.isPresenting, at = lens ? WORD_LENS : WORD, when = (n, q) => (n === 0 ? q.time : n === 1 ? q.numbers : n === 2 || n === 3 ? q.hand : q.told) - 0.08, still = stands(i, w, long), before = i < 5 && l && l.i !== i && l.i < 4 && t < 0.4 && l.t >= when(l.i, this.said(l.i)) ? { i: l.i, k: t / 0.35 } : null; /* a time is only on the board while both hands stand at it */ this.words.show(i, still ? Math.max(when(i, w), still[0]) : when(i, w), t, still ? Math.max(t > still[1] - 0.3 ? smooth((t - still[1] + 0.3) / 0.26) : 0, smooth(touch.away)) : 0, at, clock, before, touch.number);
  },
  /** What the question does to her: she asks, she looks at the clock a pointer is on, she is glad. */
  plays(s, m, t, i) {
    const G = s.girl, F = G.face; if (m.ask > 0.001) { const to = m.to ? this.set.worldToLocal(V(...m.to)).toArray() : [0, 0.9, 2.1], look = m.to ? 1 : 0.5 + 0.5 * Math.sin(t * 1.3 - 1); if (i !== 9) { G.gaze = blend(G.gaze, to, m.ask * smooth(look * 1.6 - 0.3)); F.browUp = Math.max(F.browUp ?? 0, 0.5 * m.ask); G.roll += 0.06 * m.ask * Math.sin(t * 0.9); } if (i !== 9 && !s.things.brush?.startsWith('h') && !F.chew) F.smile = mix(F.smile, 0.8, m.ask); }
    if (m.no > 0.001) { s.dial.heat[0] = Math.max(s.dial.heat[0], m.no * (0.75 + 0.25 * Math.cos(t * 7))); if (i !== 9) G.tilt = (G.tilt ?? 0) + 0.12 * m.no * Math.sin(t * 9); } if (m.glad > 0.001) { const q = t - this.game.right; if (i === 4) { F.laugh = Math.max(F.laugh ?? 0, 0.85 * m.glad); F.glad = Math.max(F.glad ?? 0, clamp01(m.glad * 1.5 - 0.3)); G.hop = Math.max(G.hop ?? 0, 0.55 * m.glad * Math.abs(Math.sin(q * 7.4))); } else if (i === 7) { F.glad = Math.max(F.glad ?? 0, during(q, 0.05, 0.9, 0.16)); s.boy.face.glad = Math.max(s.boy.face.glad ?? 0, during(q, 0.2, 1.1, 0.16)); } s.dial.heat[0] = Math.max(s.dial.heat[0], m.glad); s.dial.heat[1] = Math.max(s.dial.heat[1], m.glad); }
  },
  /** Where window `n` of the tower is, in the room. */
  pane(n) { const p = this.tower.windows[Math.max(0, n)]; return this.set.localToWorld(V(p.x, p.y, p.z + 0.12)); },
  /** One window is lit for each right answer; those of the steps before are lit. */
  windows(i, t, top) { const v = this.tower.lit.value, own = this.asks.indexOf(i); for (let n = 0; n < 5; n += 1) { const at = this.asks[n]; let k = at === undefined ? 0 : at < i ? 1 : n === own ? smooth((this.game.come(t) - 0.92) / 0.08) : 0; const w = this.touch.wave; if (top > 0 && w) k = Math.max(k, top * (w.q ? 0.5 + 0.5 * Math.cos(w.t * 8 - n * 1.3) : smooth((w.t - n * 0.12) / 0.2))); v[n] = k; } },
  /** Soft light where a pointer rests, round the lamp and the lit windows; the morning mist. */
  lights(s, day, t, clock) {
    const steam = [], L = this.shine, v = V(), H = this.haze, eye = V(...EYE), put = (x, y, z, wide, hue, k) => { if (k < 0.01) return; v.set(x, y, z); this.set.localToWorld(v).lerp(eye, 0.05); L.add(v.x, v.y, v.z, wide, wide, hue, k); }; L.begin(); for (const th of this.touch.things.values()) { if (/^n\d|long|short|dial|red|blue/.test(th.name)) continue; const l = th.list.at(-1), k = Math.max(0.2 * th.warm, l ? 0.3 * Math.max(0, 1 - (this.touch.now - l.at) / 0.5) : 0); if (k > 0.01 && th.here) { v.copy(th.at).lerp(eye, 0.08); L.add(v.x, v.y, v.z, th.r * 2.6, th.r * 2.6, '#ffe2a0', k); } }
    this.tower.windows.forEach((p, n) => put(p.x, p.y, p.z + 0.15, 0.95, '#ffb04a', 0.45 * this.tower.lit.value[n])); if (this.lamp > 0.02) { put(...this.flame, 0.34, '#ffe9b0', 0.95 * this.lamp); put(...this.flame, 1.5, '#ff9d3c', 0.34 * this.lamp); } { const k = day.lamp * s.things.pane, { window: p, pane } = this.square.houses; if (pane) { pane.visible = k > 0.02; pane.material.color.set('#2c333a').lerp(this.amber ??= new THREE.Color('#ffca78'), k); } if (p && k > 0.02) put(p.x, p.y, p.z + 0.1, 1.5, '#ffb04a', 0.42 * k); } { const e = s.things.lunch; if (e?.steam > 0.01) for (let n = 0; n < 7; n += 1) { const k = (clock * 0.42 + n / 7) % 1; v.set(e.at[0] + 0.03 * Math.sin(n * 2.4 + clock * 1.3) + 0.03 * k * Math.sin(clock * 2 + n), e.at[1] + 0.07 + 0.30 * k, e.at[2] + 0.02 * Math.cos(n * 1.7)); this.set.localToWorld(v); steam.push([v.x, v.y, v.z, 0.09 + 0.12 * k, 0.55 * e.steam * Math.sin(Math.PI * k)]); } } if (day.lamp > 0.02) put(0, DIAL, 0.1, 4.2, '#ffd9a0', 0.16 * day.lamp); L.end();
    H.begin(); for (const [x, y, z, wide, k] of steam) H.add(x, y, z, wide, wide * 1.3, '#ffffff', k); if (s.mist > 0.01) for (let n = 0; n < 24; n += 1) { const side = n % 2 ? 1 : -1, off = (1 - s.mist) * 3.4, x = side * (0.2 + 2.6 * some(n, 91) + off), z = -1.6 - 3.4 * some(n, 92) - (this.eyeAt[2] - 4) * 0.7, y = 0.35 + 1.9 * some(n, 93) + 0.05 * Math.sin(clock * 0.6 + n), wd = 2.6 + 1.6 * some(n, 94); H.add(x, y, z, wd, wd * 0.55, n % 3 ? '#f2cfae' : '#dcc0c0', 0.5 * s.mist); } H.end(); void t;
  },
  sound(name, loud) { this.hush(); const s = this.sings = new Audio(`assets/sfx/${name}.mp3`); s.volume = clamp01(loud * Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1)); s.play().catch(() => {}); clearTimeout(this.stop); this.stop = setTimeout(() => this.hush(), 2600); },
  hush() { clearTimeout(this.stop); this.sings?.pause(); this.sings = null; },
});
