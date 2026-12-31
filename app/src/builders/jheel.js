/**
 * "Day and night": one whole day by a small lake below a hill house in the mountains, and nothing but the light changes.
 * The hour only goes on (tools/build/daynight.js writes how far in each step, jheel-hours.js says what an hour looks like),
 * so there is no cut from the first grey to the next morning.
 *
 * What is far, sky, sun, moon, stars, clouds, the other shore: jheel-sky.js. The lake, which sees it all once more:
 * jheel-water.js. The meadow and the house: jheel-place.js. The light on everything near: jheel-light.js. Small sums:
 * jheel-stuff.js.
 *
 * FLOW. Everything is a sum of the second of the step, and in the first second of a step it is mixed out of the last step
 * going on. So nothing jumps, a pause holds all still, and Back, Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { hourOf } from './jheel-hours.js';
import { gliding } from './jheel-path.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, toyMaterial } from './finish-kit.js';
import { letPeopleGo } from './manghar-skin.js';
import { DIAL, Dial } from './jheel-dial.js';
import { letBodiesGo } from './jheel-body.js';
import { Herd } from './jheel-herd.js';
import { Home } from './jheel-home.js';
import { ASKS, JheelKhel } from './jheel-khel.js';
import { Kids, PERCH } from './jheel-kids.js';
import { Lamps } from './jheel-lamps.js';
import { Quilt } from './jheel-quilt.js';
import { Light } from './jheel-light.js';
import { FLOWERS, Lotus } from './jheel-lotus.js';
import { Place } from './jheel-place.js';
import { LAMP, ROCK } from './jheel-place.js';
import { Sky } from './jheel-sky.js';
import { Splash } from './jheel-splash.js';
import { Fingers } from './jheel-touch.js';
import { Ball, Kite } from './jheel-toys.js';
import { Water } from './jheel-water.js';
import { Words } from './jheel-word.js';
import { EYE as SEEN, WATER, after, blend, clamp01, during, ground, hold, mix, picture, smooth, swing, track } from './jheel-stuff.js';

const clampTo = (t, most) => Math.min(Math.max(t, 0), most);
const FLOW = 1.0, EYE = new THREE.Vector3(...SEEN), ASIDE = { day: 0, play: 0, stars: -0.38, sleep: -0.17, again: -0.2 }, NEARER = 0.6; // metres the whole set stands nearer in a headset, where the lens is narrower than the flat picture

/** At the edge of a triangle a colour can fall a little under nothing, and its root is then no number: a black or white speck in Safari. The kit makes its material anew for every lesson, so this holds for this one only. */
function noSpecks(kit) { if (kit.userData.noSpecks) return; kit.userData.noSpecks = true; const was = kit.onBeforeCompile; kit.onBeforeCompile = (s, r) => { was(s, r); s.fragmentShader = s.fragmentShader.replace('sqrt(diffuseColor.rgb)', 'sqrt(max(diffuseColor.rgb, vec3(0.0)))'); }; kit.customProgramCacheKey = () => 'jheel-kit'; }

AFRAME.registerComponent('jheel', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); this.lang = 'en';
    noSpecks(toyMaterial()); const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.sky = new Sky(root, EYE); this.bed = picture('sand_color.jpg', { repeat: true }); this.water = new Water(set, this.sky, EYE, this.bed); this.place = new Place(set, this.sky, EYE); this.light = new Light(set); this.home = new Home(set); this.quilt = new Quilt(set); this.lamps = new Lamps(root, set, EYE); this.game = new JheelKhel({ el: this.el, root, eye: EYE }); this.RAD = Math.PI / 180; this.kids = new Kids(set); this.words = new Words(root, this.plan.steps); this.ball = new Ball(set); this.kite = new Kite(set); this.ball.plan = this.kite.plan = this.plan; this.ball.play = 1.3; this.herd = new Herd(set); this.lotus = new Lotus(set); this.dial = new Dial(set); this.splash = new Splash(set);
    this.world = { origin: (i) => this.origin(i), clock: (i, t) => this.starts[i] + t, lang: 'en', sun: (i, t) => this.shines(i, t), rooster: [ROCK[0], ROCK[1] + 0.75, ROCK[2]], kite: (i, t) => this.kite.at(i, t, this.starts[i] + t).p, ball: this.ball, touch: this.touching(), high: (a, e) => this.high(a, e), falls: (s) => this.sec(s.at.stars) + 5.2 }; this.el.setObject3D('play', root);
  },
  getReady(how) { return getReady(this, how, () => this.sky.ready && this.place.ready && this.words.ready && this.herd.ready && this.lotus.ready && this.game.ready); },
  /** Everything that answers a finger, the mouse or a long look. */
  touching() {
    const touch = this.touch = new Fingers(this.el), { set } = this, P = new THREE.Vector3(), of = (o, y) => (out) => { o.updateWorldMatrix(true, false); out.set(0, y, 0).applyMatrix4(o.matrixWorld); this.el.object3D.worldToLocal(out); }, at = (x, y, z) => (out) => { out.set(x, y, z).add(set.position); }; void P;
    touch.lake('lake', WATER - 0.02, [-12, 0.6], [-15, -1.6]); for (const [i, who] of this.kids.both.entries()) touch.add(i ? 'boy' : 'girl', 0.24, of(who.head, who.R)); touch.add('calf', 0.36, (out) => { if (!this.herd.ready) return false; const j = this.herd.calf.body.joint.neck2; j.updateWorldMatrix(true, false); out.setFromMatrixPosition(j.matrixWorld); this.el.object3D.worldToLocal(out); }); touch.add('cock', 0.42, at(ROCK[0], ROCK[1] + 0.6, ROCK[2])); FLOWERS.forEach(([x, z, big], i) => touch.add(`lotus${i}`, 0.27 * big + 0.05, at(x, WATER + 0.14, z))); touch.add('dial', 0.24, at(...DIAL)); touch.add('lantern', 0.22, at(...LAMP)); touch.add('sky', 6.5, (out) => { if ((this.H?.stars ?? 0) < 0.5) return false; this.far(-4, 25, 38, out); }); touch.add('moon', 3.4, (out) => { const H = this.H; if (!(H?.moonUp > 0.5)) return false; this.far(H.moonAt.az, H.moonAt.el, 34, out); }); touch.add('ball', 0.2, (out) => { out.copy(this.ball.mesh.position).add(set.position); }); touch.add('kite', 0.75, (out) => { if (!this.kite.kite.visible) return false; out.copy(this.kite.kite.position).add(set.position); });
    return touch;
  },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  flow(i, t, of, long = FLOW) { const b = t < long ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / long)) : of(i, t); },
  sec(v) { return typeof v === 'number' ? v : v?.[this.lang] ?? v?.en ?? 0; },
  /** A place in the sky: degrees to the side and up from the child's eyes; and as something to look or point at from the set. */
  far(a, e, r, out) { const c = Math.cos(e * this.RAD); return out.set(EYE.x + Math.sin(a * this.RAD) * c * r, EYE.y + Math.sin(e * this.RAD) * r, EYE.z - Math.cos(a * this.RAD) * c * r); },
  high(a, e) { const p = this.far(a, e, 24, this.sky3 ??= new THREE.Vector3()), o = this.set.position; return [p.x - o.x, p.y - o.y, p.z - o.z]; },
  /** The hour of a second. Each step takes it on from where the last one ended: straight on, or as its `hours` say (then the great moments, sunrise, sunset and moonrise, have time), or along a `line` that runs on into the next step. */
  hour(i, t) { const s = this.plan.steps[i], k = clamp01(t / s.length); if (s.hours) return track(t, s.hours); if (s.line) return (this.lines ??= new Map()).get(i)?.(clampTo(t, s.length)) ?? (this.lines.set(i, gliding(s.line)), this.hour(i, t)); if (s.sunrise) { const up = this.sec(s.at[s.sunrise]) - 0.25, a = mix(s.from, 0.004, smooth(t / Math.max(1.4, up + 1.7))), q = clamp01((t - up) / (s.length - up)), b = mix(1 - (1 - q) ** 2, smooth(q), 0.25) * smooth(q * 9); return a + (s.to - a) * b; } return mix(s.from, s.to, k); },
  /** Where the two look when they look at the light: to its side of the lake, not into the sun. */
  shines(i, t) { const { act } = this.plan.steps[i], H = this.H; void t; if (act === 'evening' && H) return this.high(Math.max(-14, H.at.az), Math.max(-1, Math.min(18, H.at.el))); if ((act === 'moon' || act === 'sleep') && H) return this.high(H.moonAt.az, Math.max(1, H.moonAt.el)); return i < 3 ? [-4.2, 1.42, -4.4] : i < 5 ? [2.8, 1.5, -7] : [-2.4, 2.2, -6]; },
  /** How near the set comes to the child: at night the bed is seen from near by. In a headset it glides less than half a metre. */
  near(i, t) { const { act, at } = this.plan.steps[i]; return act === 'stars' ? 0.45 * smooth((t - 1.0) / 4) : act === 'sleep' ? mix(0.45, 1, smooth((t - 0.5) / 3.2)) : act === 'again' ? 1 - 0.34 * smooth((t - at.crow - 2.6) / 3.8) : 0; },
  tick(time, delta) {
    const i = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, { sceneEl } = this.el;
    if (this.now && this.now.i !== i) { this.last = this.now; this.touch.fresh(); } this.lang = this.spoken(); this.now = { i, t }; const { world, kids } = this, sec = Math.max(0, delta ?? 16) / 1000; world.lang = this.lang; const step0 = this.plan.steps[i]; this.ball.play = this.sec(this.plan.steps[4].at.play);
    this.touch.tick(sec); let turned = 0; if (step0.act === 'again') this.touch.of('dial', (n, s) => { turned = Math.max(turned, smooth(s / 1.5) * (1 - smooth((s - 2.0) / 2.6))); }); /* on the last morning the dial turns the whole sky once: back into the night, and the morning comes again */ const hour = this.hourNow = this.held ?? this.flow(i, t, (n, at) => this.hour(n, at), step0.act === 'evening' ? Math.min(0.5, this.sec(step0.wordAt) - 0.05) : FLOW) /* who jumps into the evening sees it golden before its word is there */ - 0.46 * turned, H = hourOf(hour); this.H = H; const lamp = H.lamp; const { game } = this, step = this.plan.steps[i], lens = Boolean(sceneEl.renderer?.xr?.isPresenting); if (this.now && this.asked !== i) { this.asked = i; } game.see(i + 1, step, t, world.lang); this.now.won = game.right; world.sight = game.sight; world.playing = i; world.won = game.playing && game.right < Infinity ? { i, at: game.right } : null; const near = this.flow(i, t, (n, at) => this.near(n, at)); if (lens) this.set.position.set(this.flow(i, t, (n) => ASIDE[this.plan.steps[n].act] ?? -0.24), 0, NEARER + 0.78 * near - this.flow(i, t, (n) => (['day', 'play', 'evening'].includes(this.plan.steps[n].act) ? 0.07 : 0))); else { const k = clamp01((near - 0.45) / 0.55); this.set.position.set(0, 0.03 * k, 0.9 * k); }
    let swell = 0; if (world.won && ['sun', 'moon'].includes(step.act)) swell += 0.8 * hold(Math.max(0, t - game.right - 0.4), 0.6, 2.0, 1.2); this.touch.of('moon', (n, s) => { if (!n) swell += 0.9 * hold(s, 0.4, 1.6, 1.0); }); if (step.act !== 'again') this.touch.of('dial', (n, s) => { swell += n ? -0.75 * hold(s, 0.7, 1.3, 0.8) + 0.8 * hold(Math.max(0, s - 1.7), 0.7, 1.0, 1.1) : hold(s, 0.6, 1.8, 1.4); }); swell = Math.max(-0.75, Math.min(1, swell)); this.swell = swell;
    this.hush(i, t, lens); this.sky.show(H, clock, swell); const ray = this.flow(i, t, (n, at) => { const s = this.plan.steps[n]; return s.act === 'again' ? during(at, s.at.crow - 1.7, s.at.crow + 5, 1.0) : 0; }); this.light.show(H, this.sky, sceneEl.object3D, lamp, swell, ray); this.place.show(H, clock, lamp); this.water.begin(); this.things(i, t, clock, H); this.water.show(H, clock); if (sceneEl.renderer) this.sky.draw(sceneEl.renderer);
    this.set.updateMatrixWorld(); this.players(i, t, clock, sec); this.quilt.show(kids.bed.up, kids.under(), kids.bed.top, clock); this.write(i, t, clock); this.call(i, t); game.show(t, sec, { lens, off: this.set.position });
  },
  /** The rooster is heard once, at the second he throws up his head: his crow is the `sound` of this play. */
  call(i, t) { const at = this.plan.steps[i].at.crow, late = at === undefined ? -1 : t - at; if (this.calledIn !== i || late < 0) this.called = false; this.calledIn = i; if (late < 0 || this.called) return; this.called = true; if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id }); },
  /** The lotus, the dial, the splashes, and what is mirrored near us. */
  things(i, t, clock, H) {
    const { water, splash, touch } = this, play = this.plan.steps.findIndex((s) => s.act === 'play'); splash.begin(); touch.spots('lake', (n, s, p) => { const x = p.x - this.set.position.x, z = p.z - this.set.position.z; if (ground(x, z) > WATER - 0.02) return; water.ring(x, z, clock - s, n ? 1.3 : 0.9); if (n) { splash.add(x, z, s, 1.05, 5); if (s > 0.25) water.ring(x, z, clock - s + 0.25, 1.5); if (s > 0.7) water.ring(x, z, clock - s + 0.7, 1.0); } }); if (i === play) { const S = this.ball.times(this.plan.steps[i], this.ball.play).splash, s = t - S; if (s > 0) { const w = this.ball.wet; water.ring(w[0], w[1], clock - s, 2.2); if (s > 0.4) water.ring(w[0], w[1], clock - s + 0.4, 1.7); if (s > 0.9) water.ring(w[0], w[1], clock - s + 0.9, 1.0); splash.add(w[0], w[1], s, 2.5, 9); } } splash.end();
    const open = this.flow(i, t, (n, at) => this.opens(n, at)); this.lotus.show(open, clock, touch, water); void H; this.dial.show(this.hourNow, clock, touch); const lampNow = H.lamp * (1 - 0.6 * this.flow(i, t, (n, at) => (this.plan.steps[n].act === 'sleep' ? after(at, 3.6, 1.6) : 0))); this.home.show(lampNow, clock, touch); const { steps } = this.plan, act = steps[i].act, wonAt = (n) => (n === i ? this.game.right : this.last?.i === n ? this.last.won ?? Infinity : -9), lit = this.flow(i, t, (n, at) => ASKS.map((_, q) => this.game.alight(q, steps, n, at, wonAt(n)))), night = steps.findIndex((s) => s.act === 'night'), out = this.flow(i, t, (n, at) => (n < night ? 0 : n === night ? smooth((at - this.sec(steps[n].at.dark)) / 2.6) : steps[n].act === 'again' ? 1 - smooth(at / 2.5) : 1)), perch = this.flow(i, t, (n, at) => (n === night ? during(at, 2.9, 8.6, 1.2) : 0));
    let fell = act === 'stars' ? t - this.world.falls(steps[i]) : -1; if (!(fell > 0 && fell < 1.3)) touch.of('moon', (n, s) => { if (n) { fell = s + 0.05; } }); /* the moon touched: it shines out; touched again: a star falls */
    this.lamps.show({ lit, dark: 1 - smooth(H.gain / 0.16), clock, touch, water, fly: out, rest: { p: [PERCH[0], PERCH[1] + 0.045, PERCH[2]], k: perch }, fall: fell, quietAt: this.quietAt, off: this.set.position, home: act === 'evening' ? t - 1.6 : -1 }); this.world.fly = act === 'night' ? [mix(PERCH[0] - 0.7, PERCH[0], perch), mix(PERCH[1] + 0.35, PERCH[1] + 0.05, perch), mix(PERCH[2] - 0.5, PERCH[2], perch)] : null; const r = ROCK; water.stand(3, [r[0], WATER, r[2]], [0.37, 0.3, 0.3], [0.3, 0.29, 0.25], 1); water.stand(4, [r[0] + 0.02, r[1] + 0.62, r[2]], [0.2, 0.27, 0.14], [0.36, 0.13, 0.05], 0.9);
    this.kids.both.forEach((who, n) => { const g = who.group.position, up = this.kids.up?.[n] ?? 0; water.stand(5 + n, [g.x * 1.2, g.y * 1.2 + 0.62, g.z * 1.2], [0.17, 0.62, 0.17], n ? [0.5, 0.36, 0.16] : [0.42, 0.1, 0.1], 0.85 * up); });
  },
  /** How far the hour has opened the lotus. */
  opens(i, t) { const s = this.plan.steps[i], { act } = s; if (act === 'wait') return 0.04; if (act === 'morning') return 0.04 + 0.86 * smooth((t - this.sec(s.at.sun) - 0.6) / 3.4); if (act === 'evening') return 1 - 0.95 * smooth((t - 4) / 6.5); if (act === 'again') return 0.05 + 0.8 * smooth((t - s.at.crow) / 4); return ['sun', 'day', 'play'].includes(act) ? 1 : 0.05; },
  players(i, t, clock, sec) {
    const { kids, world, set } = this, spot = (who) => { const b = who.group.position, p = who.hips.position; return { x: b.x + p.x, y: b.y + p.y, z: b.z + p.z, turn: who.group.rotation.y + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.back = 0.13; kids.act(this.plan, i, Math.max(0, t - 0.13), world); kids.back = 0; const was = kids.both.map(spot); kids.act(this.plan, i, t, world);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = who.group.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z; trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn: Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)) }, clock); settle(who); feel(who, sec, clock); who.skinOf.sync(); }); kids.dress(); kids.cover(clock);
    let kick = 0, dip = 0, loop = 0; this.touch.of('ball', (n, s) => { kick += (n ? 0.5 : 0.26) * Math.abs(Math.sin(s * 5)) * Math.exp(-s * 1.9) * hold(s, 0.02, 2.5, 0.8); }); this.touch.of('kite', (n, s) => { if (n) loop = smooth(s / 1.7); else dip = Math.max(0, swing(s, 0.42, 0.9)); }); { const ball = this.ball.at(i, t); /* in their hands and between them it hops only a little, never against a head */ if (this.plan.steps[i].act === 'play' && !ball.wet) kick *= 0.3; this.ball.show(i, t, ball, kick); } this.herd.show(this.plan, i, t, world); const o = set.position, palm = this.hand ??= new THREE.Vector3(); kids.palm(1, 0, palm); this.kite.show(i, t, clock, i === 3 ? [palm.x, palm.y, palm.z] : null, [EYE.x - o.x, EYE.y - o.y, EYE.z - o.z], dip, loop);
  },
  /**
   * Where no star may shine: behind the word, and behind the cards with their bubble, each with some air round it. A star over
   * a letter is a dot, and makes another word of it. The places are given as seen from where the child is: right and up for
   * each metre forward.
   */
  hush(i, t, lens) {
    const { words, game, el } = this, { steps } = this.plan, camera = el.sceneEl.camera, E = this.seen ??= new THREE.Vector3(); if (camera) { E.setFromMatrixPosition(camera.matrixWorld); this.root.worldToLocal(E); } else E.copy(EYE);
    const box = (x0, y0, x1, y1, z, much) => { const d = Math.max(0.5, E.z - z); return [((x0 + x1) / 2 - E.x) / d, ((y0 + y1) / 2 - E.y) / d, (x1 - x0) / 2 / d, (y1 - y0) / 2 / d, much]; }, at = this.wordAt(lens), won = (n) => (n === i ? game.right : this.last?.i === n ? this.last.won ?? Infinity : -9);
    const word = this.flow(i, t, (n, s) => { const [w, h] = words.size(n); return box(at[0], at[1] - h * at[3], at[0] + w * at[3], at[1], at[2], steps[n].game ? 1 - after(s, this.sec(steps[n].yours) + 0.1, 0.6) : 1); }, 0.45), [x0, y0, x1, y1, z] = game.place(lens), cards = this.flow(i, t, (n, s) => box(x0, y0, x1, y1, z, steps[n].game ? after(s, this.sec(steps[n].yours) - 0.3, 0.6) * (1 - after(s, won(n) + 3.4, 0.9)) : 0));
    this.sky.hush(word, cards); this.quietAt = (x, y, z1) => { const d = E.z - z1; if (d < 0.1) return 1; let k = 1; for (const [cx, cy, w, h, much] of [word, cards]) k *= 1 - much * (1 - smooth((Math.hypot(Math.max(0, Math.abs((x - E.x) / d - cx) - w), Math.max(0, Math.abs((y - E.y) / d - cy) - h)) - 0.047) / 0.05)); return k; };
  },
  /** Where the word stands: its upper left corner in the room, how large, how far turned. */
  wordAt(lens) { return lens ? [EYE.x - 2.5, EYE.y + 2.2, EYE.z - 3.1, 0.9, 0] : [EYE.x - 3.72, EYE.y + 2.24, EYE.z - 3.92, 0.98, 0]; },
  /** The word, up on the left. Through a headset the far left is cut off by the lens: there it stands nearer to the middle and is a little smaller. */
  write(i, t, clock) { const { words } = this, lens = this.el.sceneEl.renderer?.xr?.isPresenting, at = this.wordAt(lens), one = (n, now, gone) => { const s = this.plan.steps[n]; words.say(n, this.sec(s.wordAt) - 0.05, now, Math.max(gone, s.game ? after(now, this.sec(s.yours) - 0.35, 0.35) : 0), at, clock); }; words.begin(); const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, 0); },
  remove() { this.gone = true; this.touch.remove(); this.herd.remove(); this.lotus.remove(); this.dial.remove(); this.splash.remove(); letBodiesGo(); this.words.remove(); this.kids.remove(); this.home.remove(); this.quilt.remove(); this.lamps.remove(); this.game.remove(); this.ball.remove(); this.kite.remove(); letPeopleGo(); letGo(); this.light.remove(); this.water.remove(); this.place.remove(); this.sky.remove(); this.bed.dispose(); this.el.removeObject3D('play'); },
});
