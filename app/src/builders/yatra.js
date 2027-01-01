/**
 * "Animals of the hot desert and the cold snow" as one journey: every step of gk-lkg-desert-snow-animals, written by tools/build/desertsnow.js. (yatra: a journey.)
 *
 * A girl and her grandfather go with a wooden sledge from the dunes of the Thar to a coast of ice and on into the high Himalaya. In the middle of the lesson the wind turns and the
 * sand becomes snow before the child's eyes. Everything is a sum of the step's own second (lesson-seconds.js), so that Back, Next and Pause are always right.
 *
 *   yatra-natak.js   what happens, word by word; the views; the weather     yatra-jagah.js   the three places and the change
 *   yatra-janwar.js  eight animals   yatra-shalk.js scales, the snake   yatra-dhabbe.js the leopard's rosettes   yatra-body.js yatra-rig.js yatra-chaal.js bodies, joints, gaits
 *   yatra-log.js     the two people and their sledge (yatra-tan.js and its helpers)   yatra-word.js   the words   yatra-stuff.js   small sums
 *
 * THE SET MOVES, the child stands still: the ground is always the floor under the child's feet. For the small ones the set grows; in a headset it changes its size only while the
 * glass is dark for a blink.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { letGo } from './finish-kit.js';
import { letBodiesGo } from './yatra-body.js';
import { letSpotsGo } from './yatra-dhabbe.js';
import { Touch } from './phulwari-touch.js';
import { Ease, answer, people } from './yatra-chhuo.js';
import { Khel } from './yatra-khel.js';
import { Cheez } from './yatra-cheez.js';
import { HEIGHT, Jagah, L } from './yatra-jagah.js';
import { Janwar } from './yatra-janwar.js';
import { Log } from './yatra-log.js';
import { Natak } from './yatra-natak.js';
import { Saanp, letScalesGo } from './yatra-shalk.js';
import { Udan } from './yatra-udan.js';
import { U, V, after, allHere, blend, clamp01, hold, letPicturesGo, mix, smooth, swing } from './yatra-stuff.js';
import { Words } from './yatra-word.js';

const EYE = [0, 1.26, 0.22], FLOW = 0.9, BLINK = 0.24, SWEEP = 0.80;
/** The file of each animal, and where its head is (up, ahead) for those who look at it. */
const WHO = { camel: ['oont', 1.9, 1.15], fox: ['lomdi', 0.24, 0.16], lizard: ['girgit', 0.05, 0.10], bear: ['bhalu', 0.95, 0.9], penguin: ['penguin', 0.9, 0.05], yak: ['yaak', 1.0, 0.95], leopard: ['tendua', 0.6, 0.5], goat: ['bakri', 0.9, 0.5] }, NAMES = [...Object.keys(WHO), 'snake'], HERO = [null, 'camel', 'fox', 'lizard', 'snake', null, 'bear', 'penguin', 'yak', 'leopard', 'goat', null];
/** Where the sledge stands in each step: [across, ahead, turn], or nowhere. */
const CART = [[-6.35, -6.6, 0.75], [-6.35, -6.6, 0.75], null, null, [5.7, -6.0, -0.7], [5.7, -6.0, -0.7], [5.7, -6.0, -0.7], [5.7, -6.0, -0.7], [-2.75, -4.75, 0.95], null, [-3.6, -5.9, 0.9], [-3.6, -5.9, 0.9]];

/** How far to the side those of the desert are in the last picture: when the sand has come so far, they are there. */
const SANDY = { snake: -1.0, camel: -0.45, fox: -0.75, lizard: -0.5 };
/** Things that answer a touch; where a hand finds an animal: up and ahead of where it stands, and how wide the ball is. */
const THINGS = ['cart', 'tree', 'rock', 'ice', 'crag', 'ground'], BALL = { camel: [1.30, 0.15, 0.95], fox: [0.20, 0.03, 0.20], lizard: [0.035, 0, 0.085], snake: [0.08, 0, 0.28], bear: [0.85, 0.1, 0.75], penguin: [0.55, 0, 0.50], yak: [0.85, 0.1, 0.80], leopard: [0.45, 0.05, 0.45], goat: [0.70, 0.05, 0.48] };
/** The game begins so many seconds after the last word of its step, and answers itself so long after. */
const WAIT = 8.6;

AFRAME.registerComponent('yatra', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.place = new Jagah(root, set); this.cheez = new Cheez(set); this.log = new Log(set); this.air = new Udan(set); this.words = new Words(root, this.plan.steps); this.acts = new Natak(this.plan, this.place); this.herd = Object.fromEntries(NAMES.map((n) => [n, n === 'snake' ? new Saanp(set) : new Janwar(set, WHO[n][0])])); this.hues = ['#c9985a', '#c6d6e2', '#c2cfe2'].map((h) => new THREE.Color(h)); this.hue = new THREE.Color(); this.el.setObject3D('play', root);
    this.game = new Khel({ el: this.el, root, game: this.plan.game }); this.ease = new Ease(); this.touch = new Touch(this.el); this.spots = {}; for (const name of [...NAMES, 'rani', 'dada', ...THINGS]) this.touch.add(name, 0.3, (out) => { const p = this.spots[name]; return p ? out.copy(p) : false; });
  },
  getReady(how) { this.dark = true; Promise.all([this.log.ready, ...Object.values(this.herd).map((a) => a.ready)]).then(() => { this.here = true; }, (e) => { console.error('[yatra]', e); this.here = true; }); return getReady(this, how, () => this.here && this.game.ready && allHere()).finally(() => { this.dark = false; }); },
  remove() {
    this.gone = true; for (const o of [this.touch, this.game, this.log, this.air, ...Object.values(this.herd)]) o.remove?.(); this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); this.place.remove(); letBodiesGo(); letSpotsGo(); letScalesGo(); letPicturesGo(); letGo(); this.el.removeObject3D('play');
  },
  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  origin(i) { const l = this.last; return l && this.now?.i === i ? (this.sharp(l, i) ? null : l) : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** Pressed early, or back, or far on: the way there would lead right through an animal, so the picture changes at once (in a headset behind a blink). */
  sharp(l, i) { if (l.i === i || this.asIfWorn || this.el.sceneEl.renderer?.xr?.isPresenting) return false; const { acts } = this, n = l.i; return i !== n + 1 || ([4, 7, 8, 10].includes(n) && l.t < acts.long(n) - 1.2); },
  flow(i, t, of, over = FLOW) { const b = t < over ? this.origin(i) : null, z = of(i, t); if (!b || b.i === i) return z; const a = of(b.i, b.t + t); return a && z ? blend(a, z, smooth(t / over)) : z; },
  /** In a headset the view never glides far: what is more than a small step is jumped behind a blink. */
  jumps(i, t, from) { if (!from || from.i === i) return false; const a = this.acts.view(from.i, from.t, true), b = this.acts.view(i, t, true); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 0.3 || Math.abs(a[3] - b[3]) > 0.01; },
  glass(i, t, from) { const { acts } = this; return !this.jumps(i, 0, from) ? this.flow(i, t, (n, at) => acts.view(n, at, true)) : t < BLINK ? acts.view(from.i, from.t, true) : acts.view(i, t, true); },
  dimmed(k) { if (k < 0.01) { if (this.night) this.night.visible = false; return; } if (!this.night) { this.night = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#1a120c', side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.night.renderOrder = 999; this.night.frustumCulled = false; this.root.add(this.night); } this.night.visible = true; this.night.material.opacity = k; this.root.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.night.position)); },
  runs(i, t, dt) { const own = this.starts[i] + t; if (this.ran && this.ran.i !== i) this.carry = this.ran.at + dt - own; const at = own + (this.carry ?? 0); this.ran = { i, at }; return at; },

  /** The weather and the land. If a step was left early (or gone back to), what is still missing of the change runs over the ground at once, and is over before the first word. */
  world(i, t, from) {
    const { acts } = this, w = acts.world(i, t); if (!from || from.i === i || t > 1.1) return w; const o = acts.world(from.i, from.t), k = smooth(t / 0.7), c = (a, b) => a.map((v, q) => mix(v, b[q], k)); w.night = mix(o.night, w.night, k); w.storm = mix(o.storm, w.storm, k); w.clouds = c(o.clouds, w.clouds); w.halves = c(o.halves, w.halves); w.hue = mix(o.hue, w.hue, k); if (o.sun > 0 && o.sun < 1 && !w.sun) w.sun = t < 0.7 ? mix(o.sun, 1, k) : 0;
    const now = o.turn >= 0.5 && !o.split ? o.to : o.from, whole = !w.split && (w.from === w.to || w.turn >= 1 || w.turn <= 0), there = w.turn >= 1 ? w.to : w.from; if (t >= SWEEP) return w; const e = clamp01((t + 0.02) / SWEEP), gust = 0.95 * Math.sin(Math.PI * e) ** 0.6;
    if (whole && o.split) { w.split = 1; w.from = 2; w.to = 0; w.turn = there === 0 ? mix(o.turn, 1.05, smooth(e)) : mix(o.turn, -0.05, smooth(e)); if (there === 1) { w.split = 0; w.from = 2; w.to = 1; w.turn = e; } w.storm = Math.max(w.storm, gust); }
    else if (whole && o.turn > 0 && o.turn < 1 && o.from !== o.to && there === o.to) { w.from = o.from; w.to = o.to; w.turn = mix(o.turn, 1, e); w.storm = Math.max(w.storm, gust); }
    else if (whole && now !== there) { w.from = now; w.to = there; w.turn = e; w.storm = Math.max(w.storm, gust); }
    else if (w.split && !o.split) { if (now === 2) w.turn = 0.5 * smooth(e); w.storm = Math.max(w.storm, gust); }
    return w;
  },

  /** What can be touched now, and where it is in the room: only what is seen. */
  touchable(i, t, eye, poses, folk) {
    const { set, spots, touch } = this, cam = this.el.sceneEl.camera, worn = this.el.sceneEl.renderer?.xr?.isPresenting, size = set.scale.x, D = eye[3] ?? eye[1], under = eye[1] < 0.05, put = (name, at, r) => { spots[name] = null; if (!at) return; const q = set.localToWorld(V(...at)); if (cam) { const s = q.clone().project(cam); if (s.z > 1 || (!worn && (Math.abs(s.x) > 1.0 || s.y > 1.0 || s.y < -0.62))) return; } spots[name] = q; touch.things.get(name).r = r * size; };
    for (const n of NAMES) { const p = poses[n], [up, ahead, r] = n === 'yak' && i === 11 ? [0.45, 0.62, 0.36] : BALL[n]; /* in the last picture the penguin stands before its side: its head is what is touched */ put(n, !p || (n === 'camel' && i > 1 && i < 5) ? null : n === 'snake' ? [...p.way(p.at - 0.35).map((v, q) => v + [0, up, p.z][q])] : [p.x + Math.sin(p.yaw) * ahead, p.y + up + p.hip[0] * 0.7, p.z + Math.cos(p.yaw) * ahead], r); }
    for (const [n, h] of [['rani', 0.62], ['dada', 0.85]]) put(n, folk[n] && !under ? [folk[n].at[0], (folk[n].y ?? 0) + h, folk[n].at[1]] : null, n === 'rani' ? 0.34 : 0.40);
    const { cart } = this.log; put('cart', cart.visible && !under ? [cart.position.x, cart.position.y + 0.42, cart.position.z] : null, 0.42); const sand = i < 5 && acts_(this, i, t) < 0.05, snow = i === 5 || i === 6 || (i === 7 && acts_(this, i, t) < 0.05), high = i > 7;
    put('tree', !sand && i !== 11 ? null : i < 2 || i === 11 ? [-9.6, 2.6, -11.5] : [8.0, 2.4, -9.2], 1.5); put('rock', i === 11 ? [-1.12, 0.10, -3.25] : sand && i > 1 ? (i === 4 ? [4.5, 0.55, -5.2] : [6.0, 0.55, -6.2]) : null, i === 11 ? 0.16 : 0.55); put('ice', snow ? (i === 7 ? [-5.6, 0.9, -8.6] : [7.6, 0.55, -6.6]) : null, i === 7 ? 1.4 : 0.8); put('crag', high ? (i === 9 ? [-0.75, 0.55, -7.35] : i === 11 ? [5.5, 2.4, -6.2] : [3.3, 1.0, -5.0]) : null, i === 9 ? 0.40 : 0.7);
    put('ground', under ? null : [eye[0] + (i === 11 ? 0.30 : i === 4 ? -2.2 : 0.95) * D, i < 5 ? 0.01 : 0.01, eye[2] - D * (i === 4 ? 4.2 : 2.35)], 0.34 * D);
  },
  /** What a touched thing gives: sand, leaves, snow, sparks. */
  answers(i, clock, D) {
    const { touch, air, set, spots } = this, own = (n) => { const q = spots[n]; return q ? set.worldToLocal(V().copy(q)).toArray() : null; }, warm = i < 5, SAND = [0.90, 0.64, 0.34], SNOW = [0.92, 0.95, 1.0], cart = this.log.cart; cart.rotation.z = cart.rotation.x = 0;
    touch.of('cart', (n, s) => { cart.rotation[n ? 'x' : 'z'] = (n ? 0.07 : 0.05) * swing(s, 2.2, 1.7); air.burst(s, [cart.position.x, cart.position.y + 0.6, cart.position.z + 0.1], { many: n ? 18 : 10, wide: 0.5, high: 0.45, size: 0.030, long: 1.1, hue: n ? [1.0, 0.82, 0.40] : warm ? SAND : SNOW, strong: 0.8, seed: 3 }); });
    for (const [name, hue, wide, high, size] of [['tree', [0.36, 0.48, 0.16], 1.6, 0.5, 0.070], ['rock', SAND, 0.6, 0.35, 0.022], ['ice', SNOW, 0.9, 0.7, 0.040], ['crag', SNOW, 0.8, 0.6, 0.036], ['ground', warm || (i === 11 && spots.ground && own('ground')[0] < 0) ? SAND : SNOW, 0.34 * D, 0.30 * D, 0.020 * D]]) touch.of(name, (n, s) => { const at = own(name); if (at) air.burst(s, [at[0], at[1] + (name === 'tree' ? 0.2 : 0), at[2] + (name === 'ground' ? 0 : 0.35)], { many: n ? 34 : 18, wide: wide * (n ? 1.5 : 1), high: high * (n ? 1.8 : 1), size, long: n ? 1.5 : 1.0, hue: n && name !== 'tree' && name !== 'ground' ? [1.0, 0.84, 0.50] : hue, strong: 0.85, seed: 17, fall: name === 'tree' ? 0.4 : 1.6 }); });
    for (const name of ['rani', 'dada', ...THINGS]) { const k = touch.warm(name), at = own(name); if (k > 0.01 && at) air.add(at[0], at[1], at[2] + 0.1, touch.things.get(name).r / set.scale.x * 1.4, [1.0, 0.80, 0.42], 0.26 * k); } void clock;
  },

  /** Where feet have come down in this step until now: each act is walked through once, and every foot that lands leaves its print. */
  tracks(i, t, child) {
    const key = `${i}|${this.acts.lang}|${NAMES.map((n) => (this.herd[n].built ? 1 : 0)).join('')}`; if (this.trod?.key !== key) { const list = []; for (const [n, w, l] of [['camel', 0.105, 0.12], ['fox', 0.017, 0.021], ['lizard', 0.008, 0.011], ['bear', 0.10, 0.13], ['penguin', 0.05, 0.075], ['yak', 0.06, 0.07]]) { const a = this.herd[n]; if (!a.built || HERO[i] !== n) continue; const up = [], end = Math.min(this.plan.steps[i].length, 12); for (let s = -0.6; s < end; s += 0.035) { const p = this.acts[n](i, s, { S: a.STAND, H: a.home, child }); if (!p || p.under) continue; const c = Math.cos(p.yaw), q = Math.sin(p.yaw); p.feet.forEach(([x, y, z], f) => { const high = y + p.y > (n === 'camel' || n === 'bear' ? 0.02 : 0.006); if (up[f] !== false && !high) list.push([s, p.x + x * c + z * q, p.z - x * q + z * c, w, l, p.yaw, n === 'lizard' ? 0.5 : 0.9]); up[f] = high; }); } } this.trod = { key, list: list.sort((a, b) => a[0] - b[0]) }; }
    return this.trod.list.filter((p) => p[0] <= t).slice(-70);
  },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), dt = Math.min(0.1, Math.max(0, delta ?? 16) / 1000), clock = this.runs(i, t, dt), { set, acts, herd, place } = this; if (this.now && this.now.i !== i) { this.last = this.now; this.touch.fresh(); } this.now = { i, t }; acts.lang = this.spoken(); const from = this.origin(i), worn = !!this.el.sceneEl.renderer?.xr?.isPresenting || !!this.asIfWorn, first = this.dark && t === 0;
    { const cam = this.el.sceneEl.camera; acts.narrow = worn || !cam?.isPerspectiveCamera ? 0 : clamp01((1.49 - cam.aspect * Math.tan((cam.fov * Math.PI) / 360)) / 0.27); }
    const eye = this.look ?? (worn ? this.glass(i, t, from) : this.flow(i, t, (n, at) => acts.view(n, at, false))), size = EYE[1] / (eye[3] ?? eye[1]); let dim = worn && this.jumps(i, 0, from) ? hold(t, BLINK, BLINK, 0.22) : 0; if (worn) for (const c of acts.cuts(i)) dim = Math.max(dim, hold(t - c, BLINK, BLINK, 0.22)); this.dimmed(dim);
    set.scale.setScalar(size); set.position.set(EYE[0] - eye[0] * size, EYE[1] - eye[1] * size, EYE[2] - eye[2] * size); set.updateMatrixWorld(true); U.setAt.value.copy(set.position); U.setSize.value = size; U.beat.value = clock;

    /* the game */
    const { game, touch } = this; game.worn = worn; game.aside = i === 1 ? 0.10 : i === 6 ? 0.21 : i === 11 ? 0.06 : 0; const ask = acts.asks(i); game.see(i, this.plan.steps[i], t, acts.lang, ask, ask + (i === 11 ? 7.4 : WAIT)); { const l = HERO[i] && touch.things.get(HERO[i]).list.at(-1)?.at; if (l && l !== this.heard) { this.heard = l; if (game.playing && !game.rounds) game.choose(game.step.game.right); } } acts.won = game.whole < Infinity ? { [i]: game.whole } : {};

    /* the place and its weather */
    const w = this.world(i, t, from); { const h = Math.min(2, w.hue), lo = Math.floor(h), hi = Math.min(2, lo + 1); this.hue.copy(this.hues[lo]).lerp(this.hues[hi], h - lo); } place.show({ ...w, stormHue: this.hue, prints: w.from === w.to || w.turn <= 0 ? this.tracks(i, t, eye).map((p) => p.slice(1)) : [] }, clock, eye);
    this.cheez.show({ under: first || (eye[1] < 0.10 && L.sky.value.y > 0.5), ponds: i === 11 || (i === 10 && acts.change(10, t) > 0.36) ? [[2.44, 0.004, -4.20], [1.32, 0.0, -3.84]] : null, slab: i === 11 || (i === 10 && w.split && (w.turn - 0.5) * 3.8 > -0.5) ? [-1.12, 0, -3.42] : null, falls: i === 10 ? acts.jumps().slice(0, 3).map((at, n) => { const [x, y, z] = acts.ledges()[n + 1]; return [t - at - 0.55, x - 0.25, y, z + 0.25]; }) : [] }); if (first) for (const g of this.cheez.ponds) g.visible = true;

    { const h = place.hides, k = 1; place.gone.value = k; if (h) { if (k >= 1 && !first) h.visible = false; h.position.set(-0.52, acts.top(-0.74, -7.75) + 0.13, -7.94); h.rotation.y = 0.55; h.scale.set(1.30, 1.25, 1.22); } }

    { const cam = this.el.sceneEl.camera, d = cam.getWorldDirection(this.way ??= V()); place.behind.visible = first || d.z > (worn ? -0.72 : -0.80); }

    place.plain(i === 11 || (i === 10 && acts.change(10, t) > 0));

    /* the animals */
    const poses = this.poses = {}, soon = i === 10 ? acts.change(10, t) : 0, border = (w.turn - 0.5) * 3.8; /* while the sand blows in, those of the last picture come with their land */ for (const n of NAMES) {
      const a = herd[n]; if (!a.built) continue; const W = { S: a.STAND, H: a.home, child: eye }; let p = this.pose?.[n] ?? (soon && n !== 'goat' ? (n === 'camel' || n === 'fox' || n === 'lizard' || n === 'snake' ? SANDY[n] < border : soon > 0.36) ? acts[n](11, 0, W) : null : acts[n](i, t, W)); const was = t < 0.6 && from && from.i !== i ? acts[n](from.i, from.t + t, W) : null; if (p && was && n !== 'snake' && Math.hypot(was.x - p.x, was.z - p.z) < 0.6) p = blend(was, p, smooth(t / 0.6)); else if (!p && was && t < 0.45) p = was; /* it goes out of the picture with the old view */ a.space.visible = first || !!p; if (n === 'lizard' && a.bare !== (i === 11)) { a.bare = i === 11; /* so small in the last picture that nobody misses its shadow */ a.space.traverse((o) => { if (o.isMesh) { o.userData.cast_ ??= o.castShadow; o.castShadow = !a.bare && o.userData.cast_; } }); } if (p) { const list = []; touch.of(n, (q, s) => list.push([q, s])); const r = answer(n, p, list, a.home); p = n === 'snake' ? r : this.ease.follow(n, p, r, dt); a.glow?.(0.6 * touch.warm(n)); } poses[n] = p; if (!p) { if (first) a.show(a.STAND, { clock, far: 0 }); continue; } const far = (eye[2] - p.z) * size; a.show(p, { clock, far: first ? 0 : was === p || (i === 2 && n === 'camel') ? 2 : i === 2 && n === 'fox' && t < 0.42 ? 1 : n === HERO[i] && !soon && !(i === 8 && t > acts.cuts(8)[0] - 0.4) ? (i > 3 && i !== 4 && i !== 9 && i !== 10 && game.here > 0.5 ? 1 : i === 1 && game.here > 0.5 ? 1 : 0) : far > 9 ? 3 : n === 'bear' && i === 11 ? 1 : i === 11 || soon || far > 4.4 ? 2 : 1 });
    }

    /* the two people and their sledge */
    const n = HERO[i], p = n && poses[n], [, up, ahead] = WHO[n] ?? [], hero = n === 'snake' ? null : p ? [p.x + Math.sin(p.yaw) * ahead, p.y + p.hip[0] + up, p.z + Math.cos(p.yaw) * ahead] : i === 0 && poses.camel ? [poses.camel.x + 1.2, 1.4, poses.camel.z + 0.5] : null, of = acts.people(i, t, { child: eye, hero }), old = from && from.i !== i && t < 1.7 ? acts.people(from.i, from.t, { child: eye, hero }) : {}; const folk = {}; for (const who of ['rani', 'dada']) { let s = of[who]; const o = old[who]; if (s && o?.at) { const far = Math.hypot(o.at[0] - s.at[0], o.at[1] - s.at[1]); if (far > 0.02 && far < 2.6) { const k = smooth(t / Math.max(0.6, far)); s = { ...s, at: s.at.map((v, q) => mix(o.at[q], v, k)), go: Math.max(s.go ?? 0, far > 0.15 ? hold(t, 0.15, far * 0.7, 0.3) : 0) }; s.way = Math.hypot(s.at[0], s.at[1]) + 0.5 * s.at[0]; } } else if (!s && o && t < 0.4) s = o; { const list = []; touch.of(who, (q, sec) => list.push([q, sec])); s = people(who, s, list, eye); } folk[who] = s; this.log.show(who, s, clock, s?.cold ?? 0); }
    { const c = (i === 7 && acts.change(7, t) > 0.44 ? CART[8] : CART[i]) ?? (t < 0.4 && from ? CART[from.i] : null), { cart } = this.log; cart.visible = first || (!!c && i !== 11 && !(i === 10 && w.split && border > -1.1) && (i !== 4 || acts.change(4, t) > 0.5) && (i !== 7 || t < acts.cuts(7)[0] + 1 || t > acts.cuts(7)[1])); if (c) { cart.position.set(c[0], i < 4 || (w.split && w.turn > 0.2) ? HEIGHT.desert(c[0], c[1]) : 0, c[1]); cart.rotation.y = c[2]; } }

    this.air.show(i, t, clock, w, eye, poses, this.hue, acts); this.answers(i, clock, eye[3] ?? eye[1]); this.air.done(); this.touchable(i, t, eye, poses, folk); touch.tick(dt, this.el.sceneEl.renderer?.xr?.isPresenting ? this.el.object3D.worldToLocal(this.el.sceneEl.camera.getWorldPosition(this.touchEye ??= new THREE.Vector3())) : null); game.show(t, dt);
    const { words } = this; words.begin(); words.worn = worn; words.top = worn ? (i === 11 ? 2.62 : 2.55) : undefined; const word = (k) => { const at = this.plan.steps[k].at; return (at[acts.lang] ?? at.en).name - 0.12; }; if (t < 0.45 && from && from.i !== i && from.t < acts.leaves(from.i)) words.say(from.i, word(from.i), from.t + t, { gone: after(t, 0, 0.4), clock }); words.say(i, word(i), t, { gone: Math.max(after(t, acts.leaves(i), 0.4), game.here), clock });
    if (first) { this.root.traverse((o) => { if (o !== this.root) o.visible = true; }); for (const q of Object.values(this.log.P)) q.net = null; } // drawn once behind the black, all of it; the next picture chooses its nets anew
  },
});
const acts_ = (c, i, t) => c.acts.change(i, t);
