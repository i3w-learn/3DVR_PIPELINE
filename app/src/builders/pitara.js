/**
 * "My toys": a morning in a child's room (tools/build/mytoys.js tells the story and lays it out). This puts everything where the second of the step wants it.
 *
 *   pitara-acts.js   what happens in steps 1 to 5     pitara-aage.js   steps 6 to 12                pitara-jagah.js  each toy to its place
 *   pitara-chaal.js  how each toy moves               pitara-shabd.js  the words
 *   pitara-kamra.js  the room, the terrace, the town  pitara-munna.js  the boy                     pitara-pilla.js  the puppy
 *   pitara-lakdi.js  top, train, blocks, drum, chest  pitara-hawa.js   ball, balloon, kite, cords  pitara-motor.js  the car
 *   pitara-bhalu.js  the teddy                        pitara-gudiya.js the doll                    pitara-maal.js   what all is made of
 *   pitara-khel.js   the game with the cards          pitara-chhuo.js  what a touch does           pitara-dhwani.js what is heard then
 *   pitara-rang.js   the quiet life of the room    pitara-halka.js  light versions of the toys that rest
 *
 * Everything is a plain sum of the step's second (`acts.state`): a pause holds it, Back and Next find it. In the first moments of a step what moves is mixed
 * out of the last step going on (`FLOW`), so nothing jumps, whenever the teacher goes on.
 */
import { softDot, softRound, sprites, studioLight } from './finish-kit.js';
import { getReady } from './get-ready.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { Aage } from './pitara-aage.js';
import { inChest } from './pitara-acts.js';
import { Bhalu } from './pitara-bhalu.js';
import { Chhuo } from './pitara-chhuo.js';
import { setTop } from './pitara-chaal.js';
import { Gudiya } from './pitara-gudiya.js';
import { BALL, Dori, Gend, Gubbara, Patang, firki, slack } from './pitara-hawa.js';
import { allThreefold, level } from './pitara-halka.js';
import { Jagah, casts, flowAt, homeAt } from './pitara-jagah.js';
import { Kamra } from './pitara-kamra.js';
import { ToyKhel } from './pitara-khel.js';
import { Dhol, Gaadi, Lattu, Sandook, gutke, line, rails } from './pitara-lakdi.js';
import { dark, darkBegin, darkEnd, paint } from './pitara-maal.js';
import { Motor } from './pitara-motor.js';
import { Munna } from './pitara-munna.js';
import { Pilla } from './pitara-pilla.js';
import { Rang } from './pitara-rang.js';
import { Words } from './pitara-shabd.js';
import { HOME, SIZE, U, V, allHere, blend, clamp01, during, letPicturesGo, mirrored, mix, smooth, some } from './pitara-stuff.js';

const FLOW = 0.7, P = V(), Q = new THREE.Quaternion(), AWAY = [0, -9, 0];
AFRAME.registerComponent('pitara', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set); set.position.set(...HOME); set.scale.setScalar(SIZE);
    const stuff = this.stuff = paint(), soft = this.soft = paint({ both: true }); this.light = studioLight(root, { color: '#ffeeda', strong: 0.80, from: [-3.4, 4.6, 4.2], to: [0.3, 0.9, -3.4] });
    this.room = new Kamra(root, set, stuff, soft); this.life = new Rang(set, stuff, soft); this.rails = rails(set, stuff); this.chest = new Sandook(set, stuff); this.ball = new Gend(set); this.top = new Lattu(set, stuff); this.train = new Gaadi(set, stuff); this.car = new Motor(set, stuff); this.blocks = gutke(set, stuff); this.teddy = new Bhalu(set, stuff); this.doll = new Gudiya(set, stuff); this.drum = new Dhol(set, stuff); this.balloon = new Gubbara(set, stuff); this.kite = new Patang(set, stuff); this.spool = firki(set, stuff); this.string = new Dori(set, stuff, { long: 30, wide: 0.0019, color: '#2c4f93' }); this.cord = new Dori(set, stuff, { long: 26, wide: 0.0032, color: '#e4d3ab', pitch: 0.008 });
    for (const [o, far, shade] of [/* its wheels are one wheel of radius 1 */ [this.train.wheels, 0.34, 0.62], [this.train.group, 0.013, 0.034], [this.top.group, 0.0105, 0.026], [this.doll.group, 0.0125, 0.030], [this.doll.cap, 0.015, 0.030], [this.drum.group, 0.014, 0.045], [this.drum.sticks[0], 0, 0.014], [this.drum.sticks[1], 0, 0.014], [this.chest.group, 0.010, 0.050], [this.teddy.trim, 0.013, 0], [this.kite.group, 0, 0.040], [this.balloon.group, 0.012, 0], [this.spool, 0.010, 0.020], [this.ball.group, 0, 0.055], ...this.blocks.map((b) => [b, 0.007, 0.060])]) allThreefold(o, far, shade); level(this.chest.group, true);
    this.boy = new Munna(set); this.pup = new Pilla(set); this.words = new Words(root, this.plan.steps); this.acts = new Aage(this.plan, this); this.jagah = new Jagah(this);
    // Steam and dust, and the light that comes out of the chest: soft pictures, drawn in two calls.
    this.puff = sprites(64, softRound(0.30, 128), { order: 4 }); this.shining = sprites(52, softDot(), { order: 3, glow: 0.9 }); set.add(this.puff.mesh, this.shining.mesh); this.dt = 0; this.game = new ToyKhel(this); this.touch = new Chhuo(this); this.mirror(); this.el.setObject3D('play', root);
  },
  /** Every polished thing mirrors this room. */
  mirror() { const go = () => { if (this.gone) return; this.shine = mirrored(this.el.sceneEl.renderer); this.root.traverse((o) => { for (const m of [o.material].flat()) if (m && 'envMap' in m && m.isMeshStandardMaterial) { m.envMap = this.shine.texture; m.needsUpdate = true; } }); this.pup.mirror(this.shine.texture); }; if (this.el.sceneEl.renderer) go(); else this.el.sceneEl.addEventListener('render-target-loaded', go, { once: true }); },
  getReady(how) { return getReady(this, how, () => allHere() && this.car.done && this.pup.built); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** What a touch does to a toy where it is. */
  bumped(name, w) { return this.touch.bump(name, w); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },

  tick(time, dt) {
    const n = this.plan.steps.length, i = Math.max(0, Math.min(n - 1, stepNumber() - 1)), t = Math.max(0, stepSeconds()); if (this.now && this.now.i !== i) { this.last = this.now; this.touch.fresh(); } this.now = { i, t }; this.light.tick(); this.acts.lang = this.spoken(); this.acts.lens = this.words.worn = !!this.el.sceneEl.renderer?.xr?.isPresenting; const sec = Math.min(0.1, (dt ?? 16) / 1000); this.touch.tick(sec); this.show(i, t, sec);
  },
  /** A toy he holds in both steps stays in his hands on its way from the one place to the other. */
  keepsHold(was, now, i, k) {
    const of = (s) => s[HELD[i]] ?? s.put?.[HELD[i]], a = of(was), b = of(now); if (!a?.at || !b?.at || !was.boy.hands || !now.boy.hands) return; const at = flowAt(a.at, b.at, k), near = (h, p) => h && Math.hypot(...h.at.map((v, q) => v - p[q])) < 0.27;
    now.boy.hands.forEach((h, q) => { if (near(h, b.at) && near(was.boy.hands[q], a.at)) this.boy.hand(q, { ...h, at: h.at.map((v, c) => v + at[c] - b.at[c]), much: (h.much ?? 1) * smooth(k / 0.22) }); });
  },
  /** Everything as it is at second `t` of step `i`. */
  show(i, t, dt = 0) {
    const { acts, boy, pup, set } = this; acts.from = this.origin(i); const from = t < FLOW ? this.origin(i) : null, was = from && from.i !== i ? acts.state(from.i, from.t + t) : null, now = acts.state(i, t), game = this.game, k = was ? smooth(t / FLOW) : 1, flow = (a, b) => (was && a !== undefined && b !== undefined ? blend(a, b, k) : b);
    { const from2 = t < 1.6 ? this.origin(i) : null, v = from2 && from2.i !== i ? blend(acts.view(from2.i), acts.view(i), smooth(t / 1.6)) : acts.view(i); set.position.set(HOME[0] + v[0], HOME[1] + v[1], HOME[2] + v[2]); set.updateMatrixWorld(true); } U.beat.value = now.clock; U.roomAt.value.set(set.position.x, set.position.y, set.position.z, 1 / SIZE);

    game.see(i, this.plan.steps[i], t, acts.lang); const mood = game.mood(t); if (game.playing && t > game.right && t - game.right < 0.4 && this.played !== i) { this.played = i; this.touch.plays(TOYS[this.plan.steps[i].game.cards[this.plan.steps[i].game.right]], !!game.won?.alone); } else if (game.playing && t < game.right) this.played = null; this.touch.people(now, mood);
    if (was) { boy.take(was.boy); boy.keep(); boy.take({ ...now.boy, look: undefined }); boy.flow(k); boy.look(mixLook(was.boy.look, now.boy.look, k), now.boy); this.keepsHold(was, now, i, k); } else boy.take(now.boy); this.top.group.visible = !!(now.top || was?.top); this.car.group.visible = !!(now.car || was?.car); this.ball.group && (this.ball.group.visible = true); boy.done(dt, now.clock);
    const leaving = i === 4 && from?.i === 3 && from.t < this.plan.steps[3].length - 1, kp = leaving ? smooth((t - 0.26) / (FLOW - 0.26)) : k /* it ends its leap first; the train is home by then */, pose = was?.pup && now.pup ? { ...blend(was.pup, now.pup, kp), yaw: was.pup.yaw + nearest(now.pup.yaw - was.pup.yaw) * kp } : now.pup; if (pose) pup.show(pose, now.clock, i === 11 && t > FLOW ? 1 : 0); /* with all ten toys round him every one is a little lighter */
    { const plays = (n) => i !== n && !(was && k < 1 && was.i === n); level(this.top.group, plays(2)); level(this.train.group, plays(3)); level(this.car.group, plays(4)); for (const b of this.blocks) level(b, plays(5)); level(this.teddy.trim, plays(6)); level(this.doll.group, plays(7)); level(this.doll.cap, plays(7)); level(this.drum.group, plays(8)); level(this.balloon.group, plays(9)); level(this.spool, plays(10)); casts(this.doll.cap, i !== 11 || (!!was && k < 1)); }
    darkBegin(); const put = (o, at) => o.position.set(...at), D = (at, r, much = 0.8, low = 0) => dark(at[0], at[2], r, much, Math.max(0, at[1] - low));
    // The ball.
    { const a = was?.ball, b = now.ball, at = a ? flowAt(a.at, b.at, k) : b.at; const w = this.bumped('ball', { at, press: mix(a?.press ?? b.press, b.press, k), q: a ? Q.copy(a.turn).slerp(b.turn, k) : b.turn }); this.ball.show(w.at, w.press, w.q); D(w.at, BALL * 0.95, 0.85, BALL); }
    // The top: in the chest until it is taken; afterwards it lies in the chest again.
    { const hid = inChest(-0.03, 0.05, 0.02), b = now.top ?? { ...HIDDEN, at: hid }, a = was ? was.top ?? { ...HIDDEN, at: hid } : null, s0 = a && !(a.lies && b.lies) ? { ...b, at: (now.top ? flowAt : homeAt)(a.at, b.at, k), lean: mix(a.lean, b.lean, k), ring: mix(a.ring, b.ring, k), turn: mix(a.turn, b.turn, k), blur: mix(a.blur, b.blur, k), wound: mix(a.wound, b.wound, k) } : b, there = !!(now.top || (was?.top && k < 1)), s = this.bumped('top', there ? s0 : null) ?? s0; setTop(this.top, s); this.top.group.visible = there; casts(this.top.group, !(s.lies && i > 2)); if (this.top.group.visible && s.at[1] < 0.2) D([s.at[0] + Math.sin(s.ring) * 0.12 * Math.sin(s.lean), s.at[1], s.at[2] + Math.cos(s.ring) * 0.12 * Math.sin(s.lean)], mix(0.045, 0.085, smooth(s.lean)), 0.7); this.cordTo(now, s); }
    { const L = line.long, near = (d) => d - Math.round(d / L) * L, s = was && !(i === 4 && from.i === 3) ? was.train.s + near(now.train.s - was.train.s) * k : now.train.s, a = now.train; this.train.run(s, { fast: a.fast, shake: a.shake }); casts(this.train.group, i === 3 || a.fast > 0.02); for (const [q, c] of this.train.cars.entries()) { const p = c.group.position; if (p.z > -0.36) dark(p.x, p.z, q ? 0.095 : 0.12, 0.72, 0); } }
    { const hid = inChest(0.17, 0.06, 0.02), b = now.car ?? { at: hid, way: -1.4, roll: 0, steer: 0, lean: [0, 0], spin: 0, tip: 0 }, a = was ? was.car ?? { ...b, at: hid } : null, s0 = a ? { ...b, at: (now.car ? flowAt : homeAt)(a.at, b.at, k), way: a.way + nearest(b.way - a.way) * k, tip: mix(a.tip ?? 0, b.tip ?? 0, k) } : b, s = this.bumped('car', now.car || was?.car ? s0 : null) ?? s0; this.car.show(s.at, s.way, s); if (now.car || was?.car) { const c = Math.sin(s.way) * 0.085, z = Math.cos(s.way) * 0.085; for (const e of [1, -1]) dark(s.at[0] + c * e, s.at[2] + z * e, 0.092, 0.85, s.at[1]); } }
    // Who looks over the edge of the chest.
    const lid = flow(was?.lid, now.lid), glow = flow(was?.glow, now.glow); this.chest.open(lid);
    { const c = this.chest.group.position; for (const x of [-0.17, 0, 0.17]) dark(c.x + x, c.z, 0.17, 0.62, 0); const b = boy.who.group.position; dark(b.x, b.z, 0.17, 0.72, 0); dark(b.x + Math.sin(boy.who.group.rotation.y) * 0.13, b.z + Math.cos(boy.who.group.rotation.y) * 0.13, 0.13, 0.6, 0); if (pose) for (const e of [0.07, -0.07]) dark(pose.x + Math.sin(pose.yaw) * e, pose.z + Math.cos(pose.yaw) * e, 0.095, 0.72, Math.max(0, pose.y ?? 0)); } this.jagah.show(was, now, k); darkEnd();
    this.air(now, was, k, glow); game.show(i, t, dt); this.say(i, t, now.clock, mood.up);
  },
  /** The cord of the top: wound off through the air, then hanging from his fingers. */
  cordTo(now, top) {
    const c = now.cord; if (!c) { this.cord.hide(); return; } const h = this.boy.palm(c.hand, 0.012, 0.86), free = [h[0] - 0.05, Math.max(0.006, h[1] - 0.30), h[2] + 0.05], end = c.to ? [mix(top.at[0], free[0], c.loose), mix(top.at[1] + 0.085, free[1], c.loose), mix(top.at[2] + 0.06, free[2], c.loose)] : free; this.cord.lay(slack(h, end, 0.05 * c.loose + 0.02, [0.02 * Math.sin(now.t * 9) * c.snap, 0.012 * Math.sin(now.t * 6)]));
  },
  /** Steam of the engine, dust behind the wheels, light and gold motes over the open chest. */
  air(now, was, k, glow) {
    const { puff, shining } = this, face = this.set.worldToLocal(this.boy.who.head.getWorldPosition(P)), dog = this.pup.built ? this.set.worldToLocal(this.pup.dog.body.joint.head.getWorldPosition(new THREE.Vector3())) : null, off = (x, y) => (dog && this.now.i === 11 ? smooth((Math.hypot(x - dog.x, y - dog.y) - 0.10) / 0.08) : 1), clear = (x, y) => off(x, y) * Math.max(smooth((Math.abs(x - face.x) - 0.15) / 0.09), smooth((face.y - 0.02 - y) / 0.07)); /* no steam before his face or the puppy's */ puff.begin(); for (const p of now.puffs) { const s = now.trainAt(p.from), e = line.at(s + 0.114), q = p.age, w = (0.040 + 0.165 * smooth(q / 0.9)) * p.big, a = 0.95 * Math.min(1, q / 0.06) * (1 - smooth((q - 0.15) / 1.30)); for (let j = 0; j < 5; j += 1) { const r = [[0, 0.10], [-0.42, -0.06], [0.40, -0.02], [-0.16, 0.38], [0.20, 0.34]][j], b = w * [1, 0.72, 0.78, 0.66, 0.60][j]; const x = e[0] + r[0] * w - 0.05 * q, y = 0.262 + 0.125 * q ** 0.7 * p.big + (r[1] + 0.35) * w; puff.add(x, y, e[1] + 0.002 * j, b, b, j < 3 ? '#e3dce0' : '#ffffff', a * (e[1] > face.z - 0.1 ? clear(x, y + b * 0.3) : 1), 0); } }
    if (now.race) { const { K, t } = now.race; for (let j = 0; j < 22; j += 1) { const born = K.goes + 0.04 + j * 0.105, q = t - born; if (q < 0 || q > 0.95) continue; const s = K(born); if (s.dust < 0.08) continue; const back = [s.at[0] - Math.sin(s.way) * 0.12, s.at[2] - Math.cos(s.way) * 0.12], w = 0.06 + 0.20 * smooth(q / 0.8); const x = back[0] + 0.05 * (some(j, 3) - 0.5) - Math.sin(s.way) * 0.10 * q, y = 0.030 + 0.085 * q + 0.014 * some(j, 5), z = back[1] + 0.05 * (some(j, 4) - 0.5) + 0.075, a = s.dust * Math.min(1, q / 0.06) * (1 - smooth(q / 0.95)); /* pale above, in its own shade below: so it is seen on the sunny boards */ puff.add(x + 0.012, y - 0.22 * w, z - 0.004, w * 1.35, w * 0.55, '#a9804e', 0.42 * a); puff.add(x, y, z, w * 1.15, w * 0.85, '#fff7e6', 0.80 * a); } } this.jagah.grains(puff, now); puff.end();
    shining.begin(); { let lamp = 0, turn = 0; const T = this.touch; T.of('lamp', (n, s) => { lamp = Math.max(lamp, n ? Math.max(...[0.0, 0.55, 1.1].map((q) => during(s, q, q + 0.42, 0.08))) : during(s, 0, 3.4, 0.10, 0.9)); }); T.of('birds', (n, s) => { turn += (n ? -1 : 1) * (s < 4.1 ? 2.6 * (1 - Math.exp(-s * 0.9)) * (1 - smooth((s - 2.6) / 1.5)) : 0); }); this.life.show(now.clock, this.dt, { lamp, turn, sprites: shining }); } this.touch.breath(shining, now.clock); if (now.named?.k > 0) { const { at, k: q } = now.named; shining.add(at[0], at[1] + 0.02, at[2] - 0.12, 0.62, 0.62, '#ffcf6a', 0.42 * q); } if (glow > 0.01) { for (const [x, y, w, h, a] of [[0, 0.30, 0.66, 0.30, 0.50], [0, 0.42, 0.62, 0.52, 0.30], [-0.12, 0.36, 0.30, 0.42, 0.18], [0.12, 0.36, 0.30, 0.42, 0.18]]) { const p = inChest(x, y, -0.04); shining.add(p[0], p[1], p[2], w, h, '#ffc65a', a * glow); } for (let j = 0; j < 14; j += 1) { const life = 2.6, q = ((now.clock * 0.9 + some(j, 9) * life) % life) / life, p = inChest((some(j, 7) - 0.5) * 0.46, 0.27 + 0.34 * q, (some(j, 8) - 0.5) * 0.16), e = Math.sin(Math.PI * q) * smooth(glow * 1.4 - 0.45); shining.add(p[0] + 0.014 * Math.sin(now.clock * 1.6 + j), p[1], p[2], 0.011, 0.011, '#ffe2a0', 0.9 * e); } } shining.end(); void was; void k;
  },
  say(i, t, clock, away = 0) {
    const { words, acts } = this, name = (n) => Math.max(0.05, (n === 11 ? acts.at(n, 'names')[0] : acts.at(n, n === 0 ? 'toys' : 'name')) - 0.12); words.begin(); const old = t < 0.55 ? this.origin(i) : null; if (old && old.i !== i) words.say(old.i, name(old.i), old.t + t, { gone: smooth(t / 0.35), clock }); words.say(i, name(i), t, { clock, gone: away });
  },
  remove() { this.gone = true; this.game.remove(); this.touch.remove(); this.shine?.dispose(); this.light.remove(); this.boy.remove(); this.pup.remove(); this.jagah.remove(); this.words.remove(); this.room.remove(); this.life.remove(); for (const o of [this.ball, this.car, this.teddy, this.balloon, this.kite, this.string, this.cord]) o.remove?.(); for (const o of [this.puff, this.shining]) o.dispose(); this.root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) o.geometry?.dispose(); }); this.stuff.dispose(); this.soft.dispose(); letPicturesGo(); this.el.removeObject3D('play'); },
});
const TOYS = ['ball', 'top', 'train', 'car', 'blocks', 'teddy', 'doll', 'drum', 'balloon', 'kite'];
/** What he has in his hands when a step begins. */
const HELD = [null, 'ball', 'top', null, 'car', null, 'teddy', 'doll', 'drum', null, 'kite', null];
const HIDDEN = { ring: 0.4, lean: 0.5, turn: 0, blur: 0, wound: 1 };
const nearest = (d) => Math.atan2(Math.sin(d), Math.cos(d));
const mixLook = (a, b, k) => (a && b ? [blend(a[0], b[0], k), mix(a[1] ?? 0.7, b[1] ?? 0.7, k), mix(a[2] ?? 1, b[2] ?? 1, k)] : b);
