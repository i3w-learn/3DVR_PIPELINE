/**
 * "First, second, third: the race": an afternoon at a village fair. Horse, camel, donkey, goat and duck run, and the child, on the grassy bank beside the track, sees them
 * straight from the side, from left to right: who is ahead is read in one look. Then each comes through the gate at its own word and gets its ribbon.
 *
 * Who is where: hod-daud.js (proved by tools/test/ordinal-race.test.js). What happens: hod-kahani.js. From where it is seen: hod-nazar.js. When each word is spoken is written by
 * tools/build/ordinal.js.
 *
 * FLOW. Everything is a sum of the second of the step. So nothing jumps, a pause holds all still, and Back, Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { Bachche } from './hod-bachche.js';
import { letBodiesGo } from './hod-body.js';
import { Flag, Gate, Phool } from './hod-cheez.js';
import { Touch, hold, swing } from './hod-chhu.js';
import { GATE, LANES, ORDER, STRIDES, noseInRun, roll, strides, thistleAt } from './hod-daud.js';
import { Dhool } from './hod-dhool.js';
import { Janwar } from './hod-janwar.js';
import { BADGE, Kahani, SIZE } from './hod-kahani.js';
import { HodKhel } from './hod-khel.js';
import { FIELD, Maidan, R } from './hod-maidan.js';
import { Gaanth, Manch, NEAR_STEPS } from './hod-manch.js';
import { Mela } from './hod-mela.js';
import { BLINK, FLOOR, Nazar, dark } from './hod-nazar.js';
import { Words } from './hod-shabd.js';
import { Heap, TAU, U, V, after, during, letPicturesGo, mix, mix3, quiet, rgb, smooth, soften, some } from './hod-stuff.js';
import { hop, leap } from './hod-chaal.js';

const EYE = [0, FLOOR, 0];
/** The voices of the racers are heard by these: nothing of them is seen. */
AFRAME.registerComponent('hodawaaz', { init() {} });

AFRAME.registerComponent('hod', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); this.lang = 'en'; const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.land = new Maidan(set); this.mela = new Mela(set); this.gate = new Gate(set); this.racers = Object.fromEntries(ORDER.map((n) => { const r = new Janwar(set, n); r.space.scale.setScalar(SIZE[n]); return [n, r]; })); this.kids = new Bachche(set); this.flag = new Flag(set); this.pins = new Phool(set); this.dust = new Dhool(set); this.words = new Words(root, this.plan.steps.map((s) => s.signs)); this.stand = new Manch(set); this.nearStand = new Manch(set, NEAR_STEPS); this.knots = new Gaanth(set); this.game = new HodKhel({ el: this.el, root }); this.asked = this.plan.steps.map((s, i) => (s.game ? i : -1)).filter((i) => i >= 0); this.view = new Nazar(root); this.story = new Kahani(this.plan, this.racers, this.kids); this.thistle(); this.lights(root); this.fingers(); this.el.setObject3D('play', root);
  },
  getReady(how) { return getReady(this, how, () => this.whole()); },
  whole() { return ORDER.every((n) => this.racers[n].built) && this.kids.loaded && this.words.ready && this.pins.done && this.stand.done && this.nearStand.done; },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },
  /** A soft light from our side for the faces, a warm edge from where the sun goes down. */
  lights(root) { this.front = new THREE.DirectionalLight('#fff0dc', 0.42); this.front.position.set(1.5, 2.6, 5); this.front.target.position.set(0, 0.8, -4); this.rim = new THREE.DirectionalLight('#ffd9a0', 0.95); this.rim.position.set(6, 5.2, -11); this.rim.target.position.set(0, 0.8, -4.5); root.add(this.front, this.front.target, this.rim, this.rim.target); },
  /** The thistle for which the donkey stops: it stands at the edge of its lane and goes by with the ground. */
  thistle() { const h = new Heap(), leaf = [rgb('#54702f'), rgb('#93a552')]; for (let i = 0; i < 5; i += 1) { const a = i * 1.3, l = 0.20 + 0.05 * (i % 3), x = Math.cos(a) * 0.06, z = Math.sin(a) * 0.05; h.tube([[0, 0, 0, 0.008], [x * 0.6, l * 0.6, z * 0.6, 0.006], [x, l, z, 0.005]], 5, (u, v) => mix3(leaf[0], leaf[1], v)); h.tube([[x, l, z, 0.010], [x * 1.05, l + 0.022, z * 1.05, 0.020], [x * 1.08, l + 0.045, z, 0.012]], 7, leaf[1]); h.tube([[x * 1.08, l + 0.040, z, 0.012], [x * 1.12, l + 0.080, z, 0.026], [x * 1.12, l + 0.083, z, 0.001]], 9, (u, v) => mix3(rgb('#7d3c92'), rgb('#cf86d2'), v)); for (const s of [-1, 1]) h.flat([[0, 0.03 + 0.02 * i, 0], [s * 0.05, 0.08 + 0.02 * i, 0.03], [s * 0.12, 0.10 + 0.015 * i, 0.02], [s * 0.06, 0.05 + 0.02 * i, 0.03]], [0, 0.6, 0.8], leaf[i % 2]); } const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); m.onBeforeCompile = soften; m.customProgramCacheKey = () => 'hod-things'; this.weed = quiet(new THREE.Mesh(h.done(), m), true, true); this.weed.scale.setScalar(1.25); this.set.add(this.weed); },

  tick(time, delta) {
    if (!this.whole()) return; const { sceneEl } = this.el, { plan, story, racers, set } = this, i = Math.min(Math.max(stepNumber(), 1), plan.steps.length) - 1, t = stepSeconds(), clock = this.starts[i] + t, lang = this.lang = this.spoken(), step = plan.steps[i], w = story.at(i, lang), lens = story.lens = Boolean(sceneEl.renderer?.xr?.isPresenting), sec = Math.min(0.1, Math.max(0, delta ?? 16) / 1000);
    if (this.now?.i !== i) this.touch.fresh(); this.now = { i, t }; const play = this.play = story.play = this.game.see(i, step, t, lang), asks = Boolean(play && t >= play.E), look = this.view.at(i, lens, sceneEl.camera, this.bright ? 0 : Math.max(dark(i, t, step.length - t, plan.steps.length - 1), play ? smooth((BLINK - Math.abs(t - play.E)) / BLINK) : 0), { asks, turn: i === 1 ? 1 - smooth((t - w.go) / 1.5) : 0 }); this.asks = asks; set.position.set(...look.set); set.scale.setScalar(look.size); set.updateMatrixWorld(); U.setAt.value.copy(set.position); U.setSize.value = this.touch.size = look.size; U.beat.value = clock; U.wind.value = 0.45; this.touch.tick(sec);
    const gone = i === 1 ? roll(t - w.go) : 0; R.roll.value = gone; R.line.value = i === 1 ? 0 : i ? GATE.x : -40; this.land.show(look.place, look.bank); const spin = { wheel: 0, whirl: 0 }; this.touch.of('wheel', (n, a) => { spin.wheel += (n ? -0.5 : 1) * smooth(a / 3.4); }); this.touch.of('round', (n, a) => { spin.whirl += (n ? -1 : 1.5) * smooth(a / 3.4); }); const cheer = i === 1 ? during(t, w.go + 0.2, 99, 0.6) * 0.7 : i > 1 && i < 7 ? during(t, w.cross - 0.2, w.cross + 2.4, 0.4) * (i === 6 ? 1 : 0.7) : i === 8 ? after(t, w.well, 0.4) : i === 7 ? 0.7 * after(t, w.first2, 0.4) : 0, glad = asks ? during(t, play.W, play.W + 3, 0.4) : cheer; this.mela.show(clock, { drift: i > 1 ? 15.4 : i ? 24 + gone * 0.2 : 22, floor: FIELD[look.place], cheer: glad, spin: spin.wheel, whirl: spin.whirl });
    /* what stands behind the child is drawn only for who turns round */ { const e = sceneEl.camera.matrixWorld.elements; this.mela.back.visible = -e[10] > -0.72 * Math.hypot(e[8], e[10]); }
    this.gate.shown(i > 1); if (i > 1) { let ring = i < 7 ? during(t, w.cross, w.cross + 1.6, 0.4) : 0; this.touch.of('gate', (n, a) => { ring = Math.max(ring, hold(a, 0.1, 1.2, 1) * (n ? 2 : 1)); }); this.gate.show(clock, ring); }
    (lens ? this.stand : this.nearStand).show(false); (lens ? this.nearStand : this.stand).show(i === 8, (k) => (asks ? 1 - smooth((t - play.W - (play.right === k ? 0.35 : 1.3)) / 0.5) : 0), (k) => { let a = i === 8 && !asks ? 0.28 * swing(Math.max(0, t - w.each[k]), 1.2, 1.8) : 0; this.touch.of('stand', (n, s) => { a += n ? TAU * smooth((s - 0.08 * k) / 0.9) : 0.5 * swing(Math.max(0, s - 0.1 * k), 1.3, 1.6); }); return a; });
    this.weed.visible = i === 1; if (i === 1) { const { go } = w, at = thistleAt(go) + 0.7; this.weed.position.set(noseInRun('gadha', at, go) - 0.10 + roll(at - go) - gone, LANES.gadha.y - 0.01, LANES.gadha.z + 0.10); }
    // The racers first, then the children, whose hands ask where a breast is.
    const child = set.worldToLocal(V(...EYE)); this.dust.begin(); this.state = {}; story.badge = {}; for (const who of ORDER) { const r = racers[who], s = this.state[who] = story.racer(who, i, t, lang, clock); r.space.visible = Boolean(s); if (!s) continue; this.answer(who, s, r); r.space.position.set(...s.at); r.space.updateMatrixWorld(true); const p = { ...s.p, yaw: s.yaw }; if (p.spot === 'child') p.spot = r.space.worldToLocal(set.localToWorld(child.clone())).toArray(); r.show(p, { clock, far: s.far ?? 0 }); r.glow(Math.max(0.55 * (s.lit ?? 0), 0.5 * this.touch.warm(who))); const b = BADGE[who], on = r.spot('chest', b.at); story.badge[who] = set.worldToLocal(r.space.localToWorld(on)).toArray(); if (s.dust) this.dusty(who, s, t, w, i); }
    this.dust.end(); this.children(i, t, lang, clock, child); this.ribbons(i); this.tie(i, t, clock); this.write(i, t, clock, lens, look.seen); this.game.show(t, sec, { lens, eye: EYE, seen: look.seen }); this.call(i, t);
  },
  /** A racer that is touched: first it leaps for joy, the second time it shakes itself and calls. Its place in the race stays what it is. */
  answer(who, s, r) { this.touch.of(who, (n, a) => { if (n) { s.p.shake = Math.max(s.p.shake ?? 0, hold(a, 0.05, 0.6, 0.4)); s.p.jaw = Math.max(s.p.jaw ?? 0, 0.7 * hold(a, 0.1, 0.7, 0.3)); s.p.smile = 1; } else if (who === 'battakh') s.p = hop(s.p, s.p.feet.map(([x, , z]) => [x, 0, z]), a / 0.75, 0.13, 1); else { const k = a / 0.75; if (k < 1) s.p = (s.might ?? 0) > 0.3 ? { ...s.p, y: s.p.y + 0.16 * r.k * Math.sin(Math.PI * k) ** 2 } : leap(s.p, r.home, k, { high: 0.16 * r.k + 0.04, kick: 0.4 }); s.p.smile = 1; } }); },
  /** Dust where a foot has pushed off: it stays on its spot of the ground, and the ground goes by. */
  dusty(who, s, t, w, i) { if (!(s.turns > 0)) return; const size = { ghoda: 0.34, oont: 0.32, gadha: 0.24, bakri: 0.20, battakh: 0.13 }[who], beats = { ghoda: 2, oont: 2, gadha: 2, bakri: 1, battakh: 2 }[who], n = Math.floor(s.turns * beats), fast = s.might, stride = STRIDES[who][1] / beats, speed = i === 1 ? 2.3 : 1.8; for (let k = 0; k < 9; k += 1) { const back = (s.turns * beats - (n - k)) * stride; if (n - k < 0) break; const age = back / speed; this.dust.puff(s.at[0] - 0.35 * r_(who) - back + (some(n - k, 5) - 0.5) * 0.1, s.at[1] + 0.01, s.at[2] + 0.06, age, size, fast, (n - k) * 1.7 + ORDER.indexOf(who)); } void t; void w; void strides; },
  children(i, t, lang, clock, child) {
    const { kids, story, touch } = this, all = story.people(i, t, lang, clock); for (const [n, s] of [['gauri', all.gauri], ['veeru', all.veeru]]) touch.of(n, (q, a) => { const k = hold(a, 0.12, 1.8, 0.7); s.face.laugh = Math.max(s.face.laugh, 0.9 * k); s.gaze = { mixed: [s.gaze, 'child', k] }; if (q) s.roll += 0.14 * Math.sin(a * 8) * k; else s.nod -= 0.10 * Math.sin(a * 9) * k; }); this.people = all; kids.P.gauri.detail(all.nearG !== false); kids.P.veeru.detail(all.nearV !== false); for (const p of [kids.P.gauri, kids.P.veeru]) { p.body?.(false); if (p.hair.near !== false) p.hair.detail(false); } kids.stage(all, clock, child.toArray());
    if (!all.flag) { this.flag.show(null, clock); return; } const p = kids.P[all.flag], at = V(...p.toRoom(p.inHand(1, 0, 0.58, 0.16))), a = V(...p.toRoom(p.inHand(1, 1, 0.58, 0.16))), b = V(...p.toRoom(p.inHand(1, -1, 0.58, 0.16))), up = a.sub(b).normalize(); let away = 0; touch.of('flag', (n, s) => { away += hold(s, 0.1, 1.6, 0.8) * (n ? 2.2 : 1.2); }); const fly = V(-1, -0.1, 0.35), side = fly.addScaledVector(up, -fly.dot(up)).normalize(), M = new THREE.Matrix4().makeBasis(side, up, V().crossVectors(side, up)).setPosition(at); this.flagAt = M; this.flag.show(M, clock, 0.8 + away + (all.fall ?? 0));
  },
  /** The ribbons: in the boy's hand until he has pinned it on, then on the breast; turned to the child so that the figure is read. */
  ribbons(i) {
    const { pins, story, kids } = this; pins.begin(); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), F = new THREE.Euler(); ORDER.forEach((who, k) => { const s = this.state[who]; if (!s || s.badge === undefined) return; const size = BADGE[who].size * (s.far >= 2 ? 1.35 : 1), b = V(...story.badge[who]), yaw = mix(0, s.yaw, 0.45) + Math.PI * (s.over ?? 0); b.add(V(Math.sin(s.yaw), 0, Math.cos(s.yaw)).multiplyScalar(0.03 + 0.045 * size * Math.sin(Math.PI / 2 * (s.over ?? 0)))); let at = b; if (s.hero) { const p = kids.P.veeru, h = V(...p.toRoom(p.inHand(1, 0.05, 0.86, 0.20))); at = h.add(V(-0.045, -0.02, 0.03)).lerp(b, this.people.gives ?? 1); } pins.put(k, M.compose(at, Q.setFromEuler(F.set(-0.10, yaw, 0)), V(size, size, size))); }); void i;
  },
  write(i, t, clock, lens, seen) { const { words, plan, story } = this; words.begin(lens, EYE, seen, this.view.turned); if (this.none || this.asks) return; plan.steps[i].signs.forEach((s, n) => { const w = story.at(i, this.lang), at = s.nth === undefined ? w[s.at] : w[s.at][s.nth], beat = s.again && w[s.again] !== undefined ? during(t, w[s.again] - 0.05, w[s.again] + 0.6, 0.2) : 0; words.say(i, n, s, at - 0.04, t, s.till ? after(t, w[s.at] + s.till, 0.5) : s.until ? after(t, w[s.until] - 0.32, 0.22) : 0, clock, beat, lens && s.nth !== undefined ? 1 - 0.3 * after(t, w[s.at][s.nth + 1] ?? w.well, 0.3) : 1); }); },
  /** One ribbon on the gate for each right answer: those of the steps before hang there; this step's flies up from its card. */
  tie(i, t, clock) { const { game, play, set, asked } = this; let kick = 0; this.touch.of('gate', (n, a) => { kick += (n ? 0.5 : 0.25) * swing(a, 1.4, 1.2); }); this.knots.show(clock, (n) => { const own = asked[n]; if (i > own) return { k: 1 }; if (i < own || !play || t < play.W + 0.45) return null; return { k: Math.min(1, (t - play.W - 0.45) / 1.25), from: set.worldToLocal(game.from()).toArray() }; }, kick); },
  /** The racers' own voices, at the moments they always had. */
  call(i, t) { const c = this.plan.steps[i].call, late = c ? t - c.at : -1; if (this.calledIn !== i || late < 0) this.called = false; this.calledIn = i; if (late < 0 || this.called) return; this.called = true; if (late < 0.4) this.el.emit('performer-calls', { id: c.id }); },
  fingers() {
    const touch = this.touch = new Touch(this.el), { set } = this, at = (out, v) => out.copy(v).multiplyScalar(set.scale.x).add(set.position); for (const who of ORDER) { const r = this.racers[who]; touch.add(who, { ghoda: 0.62, oont: 0.72, gadha: 0.48, bakri: 0.36, battakh: 0.26 }[who], (out) => { const s = this.state?.[who]; if (!s) return false; at(out, V(s.at[0] + Math.sin(s.yaw) * 0.1, s.at[1] + r.marks.tall * SIZE[who] * 1.02, s.at[2])); return true; }); }
    for (const [n, r] of [['gauri', 0.20], ['veeru', 0.19]]) touch.add(n, r, (out) => { const p = this.kids.P[n]; if (!this.people?.[n].here || !p.headTo) return false; at(out, V().setFromMatrixPosition(p.headTo).applyMatrix4(p.group.matrix)); return true; }); touch.add('flag', 0.20, (out) => { if (!this.people?.flag || !this.flagAt) return false; at(out, V(0.17, 0.42, 0).applyMatrix4(this.flagAt)); return true; }); touch.add('gate', 0.42, (out) => { if (!(this.now?.i > 1)) return false; at(out, V(GATE.x, 2.35, -4.4)); return true; }); touch.add('stand', 0.34, (out) => { if (this.now?.i !== 8) return false; const [x, z, y, , d] = this.story.steps[2]; at(out, V(x, y * 0.5, z + d / 2)); return true; }); touch.add('wheel', 4.6, (out) => { const { wheelAt: a, group: g } = this.mela; at(out, V(a[0] + g.position.x, a[1] + g.position.y, a[2])); return true; }); touch.add('round', 3.6, (out) => { const { roundAt: a, group: g } = this.mela; at(out, V(a[0] + g.position.x, 2.4 + g.position.y, a[2])); return true; });
  },
  remove() { this.gone = true; this.view.remove(); this.touch.remove(); for (const p of [this.game, this.stand, this.nearStand, this.knots, ...Object.values(this.racers), this.words, this.pins, this.flag, this.gate, this.dust, this.kids, this.mela, this.land]) p.remove(); this.weed.geometry.dispose(); this.weed.material.dispose(); this.front.dispose(); this.rim.dispose(); letBodiesGo(); letPicturesGo(); this.el.removeObject3D('play'); },
});
const r_ = (who) => ({ ghoda: 1.1, oont: 1.1, gadha: 0.8, bakri: 0.6, battakh: 0.2 }[who]);
