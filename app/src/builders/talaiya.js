/**
 * "Take away: frogs on the pond": the frogs' evening concert. Five green frogs sit on five lotus leaves in one row; some leap into the water and are gone, and those who are
 * left are counted. Bittu sits on the landing stage and counts with his finger. The evening goes on from step to step, from gold to the moon.
 *
 * How many sit there, who goes and which figure may stand there: talaiya-ginti.js, which knows nothing of pictures and is proved by a test. Here it is only shown. The frogs:
 * talaiya-mendhak.js; the boy: talaiya-baccha.js; leaves and lotus: talaiya-kamal.js; water: talaiya-paani.js; sky and far land: talaiya-aasman.js; bank, reeds and landing
 * stage: talaiya-kinara.js; figures: talaiya-ank.js; cards and lanterns: talaiya-khel.js; dragonfly and fireflies: talaiya-udte.js. Times and texts: tools/build/takeaway.js.
 *
 * Everything is a sum of the second of the step, of who sat there as the step began, and of what was touched. So a pause holds all still, and Back, Next and a photograph are right.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { Sky } from './talaiya-aasman.js';
import { Ank } from './talaiya-ank.js';
import { Baccha } from './talaiya-baccha.js';
import { TAU, EYE as SEEN, LEAF_TOP, LEAF_Z, LEAVES, WATER, after as risen, blend, clamp01, during, ground, hold, mix, picture, smooth, some, swing } from './talaiya-cheez.js';
import { Splash } from './talaiya-chheente.js';
import { hourOf } from './talaiya-ghadi.js';
import { CROUCH, FLIGHT, SUMS, UP, WAIT, figures, found, freeFigures, freeMoves, mayGo, moves, sitting, state } from './talaiya-ginti.js';
import { Lotus, FLOWERS } from './talaiya-kamal.js';
import { TalaiyaKhel } from './talaiya-khel.js';
import { BANK, LANTERNS, Place, STAGE } from './talaiya-kinara.js';
import { Frogs, tall } from './talaiya-mendhak.js';
import { Water } from './talaiya-paani.js';
import { Dragonfly, Fireflies } from './talaiya-udte.js';
import { Light } from './talaiya-roshni.js';
import { Fingers } from './jheel-touch.js';

const EYE = new THREE.Vector3(...SEEN), ALL = [0, 1, 2, 3, 4], LENS = [0, 0, -0.42], FLOW = 0.7, LANG = 'en';
/** How each frog sits: a little to the middle, where the child is. */
const REST = LEAVES.map((x, i) => Math.atan2(-x * 0.80, 1.32) + [0.10, -0.12, 0.08, 0.14, -0.10][i]);
/** Where each one goes into the water, and where it comes out again. */
const INTO = LEAVES.map((x) => [x + 0.45, LEAF_Z - 0.46]), OUT = LEAVES.map((x) => [x + 0.30, LEAF_Z - 0.56]);

AFRAME.registerComponent('talaiya', {
  schema: { plan: { type: 'string', default: '' } },
  init() {
    this.plan = JSON.parse(this.data.plan); let from = 5; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; }); this.lang = LANG; const root = this.root = new THREE.Group(), set = this.set = new THREE.Group(); root.add(set);
    this.sky = new Sky(root, EYE); this.bed = picture('sand_color.jpg', { repeat: true }); this.water = new Water(set, this.sky, EYE, this.bed); this.place = new Place(set, this.sky, this.water); this.light = new Light(set); this.lotus = new Lotus(set); this.frogs = new Frogs(set, this.water); this.boy = new Baccha(set, this.water); this.splash = new Splash(set); this.ank = new Ank(root); this.dragon = new Dragonfly(set); this.flies = new Fireflies(set); this.game = new TalaiyaKhel({ el: this.el, root, eye: SEEN });
    this.touched = [[], [], []]; this.spot = ALL.map((i) => [LEAVES[i], WATER, LEAF_Z]); this.touching(); this.el.setObject3D('play', root);
  },
  getReady(how) { return getReady(this, how, () => this.sky.ready && this.place.ready && this.ank.ready && this.frogs.ready && this.boy.ready && this.lotus.ready); },
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? LANG; },
  sec(v) { return typeof v === 'number' ? v : v?.[this.lang] ?? v?.en ?? 0; },
  /** Everything that answers a finger, the mouse or a long look. */
  touching() {
    const touch = this.touch = new Fingers(this.el), at = (x, y, z) => (out) => { out.set(x, y, z).add(this.set.position); }; touch.lake('pond', WATER - 0.02, [-3.4, 4.2], [-7, -0.9]);
    ALL.forEach((i) => { const thing = touch.add(`frog${i}`, 0.185, (out) => { if (!this.spot[i]) return false; out.set(this.spot[i][0], this.spot[i][1] + 0.17, this.spot[i][2]).add(this.set.position); }); thing.el.addEventListener('click', () => { if (thing.here) this.tapped(i); }); }); touch.add('dragonfly', 0.17, (out) => { if (!this.dragon.group.visible || Math.abs(this.dragon.at.x) > 1.9) return false; out.copy(this.dragon.at).add(this.set.position); }); touch.add('sleeper', 0.17, (out) => { if (this.asleep === undefined || this.asleep === null) return false; out.set(BANK.x, BANK.top + 0.14, BANK.z).add(this.set.position); }); touch.add('boy', 0.26, (out) => { if (this.boy.head(out) === false) return false; out.add(this.set.position); }); LANTERNS.forEach(([x, z], n) => touch.add(`lantern${n}`, 0.068, at(x, STAGE.top + 0.10, z))); FLOWERS.forEach(([x, z, big], n) => touch.add(`lotus${n}`, 0.27 * big, at(x, WATER + 0.14, z)));
  },
  /** A touch on a frog: in the step of taking away it goes, if one more is to go; else it only answers. */
  tapped(i) { const { n, t } = this.now ?? {}, s = this.plan.steps[n]; if (!s || s.act !== 'take') return; if (mayGo(s.sum, this.touched, i, t, this.goes(s))) this.touched[s.sum].push({ i, t }); },
  goes(s) { return this.sec(s.at.go) + WAIT; },
  /** A step begins: who sits there now? After the step before or behind it: whoever sat there last. After a jump: as if all before had been seen. */
  enter(n) {
    const { act, sum } = this.plan.steps[n], was = this.now; if (act === 'count' || act === 'take') for (let q = Math.max(0, sum); q < 3; q += 1) this.touched[q] = []; this.present = was && Math.abs(was.n - n) === 1 ? [...was.on] : found(n, this.touched); this.last = was && Math.abs(was.n - n) === 1 ? { ...was } : null; this.first = null; this.touch.fresh();
  },
  flow(n, t, of) { const l = t < FLOW ? this.last : null; return l ? blend(of(l.n, l.t + t, true), of(n, t, false), smooth(t / FLOW)) : of(n, t, false); },

  tick(time, delta) {
    const n = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length) - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, s = this.plan.steps[n], clock = this.starts[n] + t, { sceneEl } = this.el, lens = Boolean(sceneEl.renderer?.xr?.isPresenting); this.lang = this.spoken(); if (!this.now || this.now.n !== n || t < this.now.t - 0.4) this.enter(n);
    this.set.position.set(...(lens ? LENS : [0, 0, 0])); this.touch.tick(sec); const { game, water, splash } = this; /* after the last sum there is one more round, begun some seconds after the answer */ if (s.free && this.first === null) { game.see(n + 1, { ...s, length: s.first }, t, this.lang); if (t > game.right + 3.4) this.first = game.right; } const free = this.free = s.free && this.first !== null ? this.first + 3.4 : Infinity; if (free < Infinity) game.see(n + 2, { ...s, game: s.free, yours: { en: free + 2.3 } }, t, this.lang); else if (!s.free) game.see(n + 1, s, t, this.lang); const at = Object.fromEntries(Object.entries(s.at ?? {}).map(([k, v]) => [k, this.sec(v)])), list = t >= free ? freeMoves(this.present, free, game.right) : moves(n, this.touched, this.present, at.go ?? 0, t), on = sitting(t, list, this.present); this.list = list; this.lens = lens; this.dt = sec; this.now = { n, i: n, t, on, right: game.right };
    const H = this.H = hourOf(this.held ?? mix(s.from, s.to, clamp01(t / s.length))); this.sky.show(H, clock, 0); this.light.show(H, this.sky, sceneEl.object3D, 0); this.boy.light(H); water.begin(); splash.begin();
    const seen = this.leap(n, t, clock, list, H, on, at); this.sit(n, t, clock, seen, on, at); this.dragonfly(n, t, clock, at, list, sec); this.flies.show(H, clock, game.joy(t)); this.lotus.show(0.62 * (1 - smooth((H.s - 0.94) / 0.1)), clock, this.touch, water); this.touch.spots('pond', (k, q, p) => { const x = p.x - this.set.position.x, z = p.z - this.set.position.z; if (ground(x, z) > WATER - 0.02) return; water.ring(x, z, clock - q, k ? 1.2 : 0.8); if (k) splash.add(x, z, q, 0.9, 5); });
    splash.end(); const lit = [0, 1, 2].map((q) => { let k = game.alight(q, n, t, 3 + q * 3, this.first ?? game.right); this.touch.of(`lantern${q}`, (a, w) => { k = Math.max(0, k + (k > 0.5 ? -0.5 : 0.8) * hold(w, 0.15, 1.2, 0.8)); }); return k; }); this.place.show(H, clock, lit, sceneEl.camera); water.show(H, clock, this.set.position); if (sceneEl.renderer) this.sky.draw(sceneEl.renderer); this.set.updateMatrixWorld(true);
    this.write(n, t, on, at, lens); this.child(n, t, clock, at, seen); game.show(t, sec, { lens, off: this.set.position, lit, clock, sum: t >= free ? -1 : Math.max(0, s.sum), late: t >= free ? 2.4 : 0 }); this.call(n, t, s);
  },
  /** The frogs' call of the lesson: heard at its old second. */
  call(n, t, s) { const late = s.croak === undefined ? -1 : t - s.croak; if (this.calledIn !== n || late < 0) this.called = false; this.calledIn = n; if (late < 0 || this.called) return; this.called = true; if (late < 0.4) this.el.emit('performer-calls', { id: this.el.id }); },

  /** Where each frog is: on its leaf, crouching, in the air, or gone (null). And what the water does. */
  leap(n, t, clock, list, H, on, at) {
    const { water, splash } = this; this.wet = []; void H; void on; void at; return ALL.map((i) => {
      const { move, s } = state(i, t, list, this.present), x0 = LEAVES[i], y0 = WATER + LEAF_TOP + 0.004, home = { at: [x0, y0, LEAF_Z, REST[i]], s: 9, squat: 0.10, air: 0, k: 0 }; if (!move) return this.present.includes(i) ? home : this.bank(n) ? this.dozes(9, clock) : null;
      if (move.how === 'up' && t >= this.free) { /* the sleeper wakes and comes back over the water in one leap */ const w = s / 0.62; if (w < 1) { const y = mix(BANK.top, y0, w) + 0.34 * 4 * w * (1 - w); return { at: [mix(BANK.x, x0, w), y, mix(BANK.z, LEAF_Z, w), Math.atan2(x0 - BANK.x, LEAF_Z - BANK.z)], squat: 0, air: Math.min(1, Math.min(w, 1 - w) * 5), k: w, flying: true }; } return { ...home, s: s - UP, landed: s - UP, squat: 0.10 + 0.8 * Math.exp(-(s - UP) * 5) * Math.cos((s - UP) * 9) * Number(s - UP < 1.2) }; }
      if (move.how === 'up') {
        if (s >= UP) { const q = s - UP; return { ...home, s: q, landed: q, squat: 0.10 + 0.8 * Math.exp(-q * 5) * Math.cos(q * 9) * Number(q < 1.2) }; } const u = s / UP, [ox, oz] = OUT[i], e = smooth(u) * 0.4 + u * 0.6, y = mix(WATER - 0.30, y0, e) + 0.42 * 4 * u * (1 - u) * 0.8; splash.add(ox, oz, s - 0.10, 0.9, i + 3); if (s > 0.1) water.ring(ox, oz, clock - s + 0.1, 1.2); return y < WATER - 0.34 ? null : { at: [mix(ox, x0, e), y, mix(oz, LEAF_Z, e), REST[i]], air: Math.min(1, (1 - u) * 2.4), k: u, squat: 0, flying: true };
      }
      const [ix, iz] = INTO[i], to = Math.atan2(ix - x0, iz - LEAF_Z), turn = Math.atan2(Math.sin(to - REST[i]), Math.cos(to - REST[i])); if (s < CROUCH) { const u = s / CROUCH, a = smooth(u * 1.35); return { at: [x0, y0 + 0.028 * Math.sin(Math.PI * clamp01(u * 1.35)), LEAF_Z, REST[i] + turn * a], squat: 0.10 + 0.95 * smooth((u - 0.35) / 0.55), air: 0, k: 0, going: s }; }
      const f = (s - CROUCH) / FLIGHT, end = WATER - 0.22, high = 0.46, y = mix(y0, end, f * f * 0.6 + f * 0.4) + high * 4 * f * (1 - f), hit = CROUCH + FLIGHT * 0.90, q = s - hit; if (q > 0) { splash.add(ix, iz, q, 2.0, i + 11); water.ring(ix, iz, clock - q, 2.2); if (q > 0.35) water.ring(ix, iz, clock - q + 0.35, 1.6); if (q > 0.8) water.ring(ix, iz, clock - q + 0.8, 1.0); this.wet.push({ i, q }); } if (s > CROUCH) water.ring(x0, LEAF_Z, clock - (s - CROUCH), 0.7); if (f >= 1) { const q2 = s - CROUCH - FLIGHT - 0.75; if (this.bank(n) && move.at < this.free && q2 > 0) { const d = this.dozes(q2, clock); return d && { ...d, gone: s - CROUCH }; } return { gone: s - CROUCH }; } return { at: [mix(x0, ix, f), y, mix(LEAF_Z, iz, f), to], squat: 0, air: Math.min(1, 0.25 + f * 5), k: f, flying: true, gone: s - CROUCH };
    });
  },
  /** In the last sum the one that goes climbs on to the little bank and sleeps there. */
  bank(n) { return this.plan.steps[n].sum === 2 && this.plan.steps[n].act !== 'count'; },
  /** `s` seconds after it came out of the water beside the bank: up, once round, and asleep. */
  dozes(s, clock) {
    const { x, z, top } = BANK, u = s / 0.55; if (u < 1) { const e = smooth(u) * 0.4 + u * 0.6, from = [x - 0.50, z + 0.22]; this.splash.add(from[0], from[1], s, 0.7, 41); this.water.ring(from[0], from[1], clock - s, 1.0); return { at: [mix(from[0], x, e), mix(WATER - 0.26, top, e) + 0.24 * 4 * u * (1 - u), mix(from[1], z, e), 0.9], squat: 0, air: Math.min(1, (1 - u) * 2.4), k: u, flying: true, away: true }; }
    const q = s - 0.55, turn = smooth(q / 0.7), sleep = smooth((q - 0.7) / 0.9); return { at: [x, top, z, mix(0.9, -0.50, turn)], squat: 0.10 + 0.55 * sleep, air: 0, k: 0, doze: sleep, away: true };
  },
  /** The dragonfly of the second sum: it dances over the row, and each one that goes leaps after it. Then it is gone over the reeds. */
  dragonfly(n, t, clock, at, list, sec) {
    const s = this.plan.steps[n], { dragon } = this; if (s.sum !== 1 || s.act !== 'take') { dragon.show(null, clock, sec); return; } const goes = list.filter((m) => m.how === 'away' && m.at > 0).sort((a, b) => a.at - b.at), fresh = !this.flew || this.flew.n !== n || t < this.flew.t || t - this.flew.t > 0.5; this.flew = { n, t }; let to = [mix(2.3, 0.35, smooth(t / 1.1)) + 0.45 * Math.sin(t * 1.5) * smooth((t - 0.8) / 0.5), 1.17 + 0.05 * Math.sin(t * 2.1), mix(-2.6, -1.62, smooth(t / 1.1))];
    const go = (p, k) => { to = to.map((v, q) => mix(v, p[q], smooth(k))); }; for (const m of goes) { go([LEAVES[m.i] + 0.22, 1.13, LEAF_Z - 0.16], (t - m.at + 0.50) / 0.40); go([INTO[m.i][0] + 0.12, 1.22, INTO[m.i][1] - 0.05], (t - m.at - CROUCH + 0.10) / 0.42); } const end = goes.length ? goes.at(-1).at + CROUCH + FLIGHT : Infinity; go([2.9, 1.62, -3.6], (t - end - 0.2) / 1.3);
    this.touch.of('dragonfly', (k, q) => { const h = hold(q, 0.12, 0.8, 0.5); if (k) to[1] += 0.10 * h * Math.sin(q * 9); else { to[0] += 0.16 * h * Math.sin(q * 8); to[1] += 0.12 * h * (1 - Math.cos(q * 8)); } }); dragon.show(t > end + 1.6 ? null : to, clock, sec, { fast: 9, fresh, face: 0.5 * Math.sin(t * 0.9), light: mix(0.35, 1, clamp01(this.H.gain / 0.12)) });
  },
  /** What those who sit do: they breathe, look at the child, hop as they are counted, and sing. */
  sit(n, t, clock, seen, on, at) {
    const s = this.plan.steps[n], sing = this.flow(n, t, (m, w) => this.sings(m, w)), leaves = ALL.map(() => ({ rock: [0, 0], warm: 0, dip: 0 })); this.counted = []; const row = (from, each, kind, off = Infinity) => on.forEach((i, k) => { const q = t - from - k * each; if (q > 0 && t < off + 0.35) this.counted.push({ i, n: k + 1, q, kind, clear: 1 - risen(t, off, 0.3) }); }); if (s.act === 'count') row(this.sec(s.count), s.each, 'n'); if (s.act === 'sum') row(this.sec(s.red), s.redEach, 'r', this.sec(s.yours) - 0.15);
    /* while they wait to be chosen their leaves glow softly, one after the other */ let choose = 0; if (s.act === 'take') { const gone = this.list.filter((m) => m.how === 'away' && m.at > 0 && m.at <= t).length, all = SUMS[s.sum].b; choose = gone < all ? smooth((t - at.go - 0.15) / 0.5) : 0; }
    this.asleep = null; ALL.forEach((i) => {
      const f = seen[i], leaf = leaves[i], tip = (a, much) => { const w = Math.exp(-a * 1.7) * much; leaf.rock[0] += 0.10 * w * Math.sin(a * 7.5); leaf.rock[1] += 0.06 * w * Math.cos(a * 7.5); leaf.dip -= 0.016 * w * Math.cos(a * 7.5) * smooth(a / 0.1); }; if (f?.gone > 0) tip(f.gone, 1.3); if (!f || !f.at) { this.frogs.show(i, clock, null); this.spot[i] = null; return; } if (f.away) { this.sleeps(i, clock, f); return; }
      const how = { ...f, at: [...f.at], puff: sing[i], look: [0, 0], glow: 0, glad: 0, shake: 0 }; if (f.landed !== undefined) tip(f.landed, 0.9);
      if (!f.flying && f.going === undefined) {
        if (choose > 0) { const w = 0.5 + 0.5 * Math.sin(t * 3.4 - i * 1.1); leaf.warm += choose * (0.22 + 0.34 * w); how.glow += choose * 0.10 * w; const turn = Math.floor(t / 0.9) % 5, u = (t % 0.9) / 0.6; if (turn === (i * 2 + n) % 5 && u < 1) { how.squat += 0.45 * Math.sin(Math.PI * u); how.shake += 0.10 * Math.sin(u * TAU); } }
        const c = this.counted.find((q) => q.i === i); if (c) { const u = c.q / 0.38; if (u < 1) { how.at[1] += 0.085 * Math.sin(Math.PI * u); how.air = 0.16 * Math.sin(Math.PI * u); how.k = u; } else { how.squat += 0.5 * Math.exp(-(c.q - 0.38) * 7); tip(c.q - 0.38, 0.45); } how.glow = 0.42 * hold(c.q, 0.10, 0.42, 0.7); leaf.warm = 1.0 * hold(c.q, 0.10, 0.42, 0.7) + 0.16 * smooth(c.q / 0.6); how.glad = hold(c.q, 0.15, 0.6, 0.4); this.water.ring(LEAVES[i], LEAF_Z, clock - c.q, 0.30); }
        /* a touch: the first makes it call, the second makes it hop; when nobody else may go it shakes its head */ this.touch.of(`frog${i}`, (k, q) => { const no = s.act === 'take'; how.puff = Math.max(how.puff, (no || !k ? 1 : 0.4) * hold(q, 0.10, 0.75, 0.35)); if (no) how.shake += 0.26 * Math.sin(q * 11) * hold(q, 0.05, 0.6, 0.35); else if (k && q < 0.44) { const u = q / 0.44; how.at[1] += 0.12 * Math.sin(Math.PI * u); how.air = Math.max(how.air, 0.2 * Math.sin(Math.PI * u)); how.k = u; } how.glad = Math.max(how.glad, hold(q, 0.1, 0.9, 0.5)); }); how.glow += 0.10 * this.touch.warm(`frog${i}`);
        /* now and then one looks at its neighbour */ const w = Math.sin(clock * 0.31 + i * 2.3), side = smooth((w - 0.62) / 0.2) - smooth((-w - 0.62) / 0.2); how.look = choose > 0.5 ? [-REST[i] * 0.35 - 0.02, 0.10] : [0.22 * side - REST[i] * 0.4, 0.06]; how.shake += 0.05 * side + 0.014 * Math.sin(clock * 0.9 + i * 1.9); how.lean = -leaf.rock[1] * 0.5;
      }
      how.at[1] += leaf.dip * Number(!f.flying); this.spot[i] = [how.at[0], how.at[1], how.at[2]]; this.frogs.show(i, clock, how);
    }); this.frogs.light(this.H, this.sky); this.lotus.lie(clock, leaves); void at; void some; void swing;
  },
  /** The one on the bank: it lies low, its eyes are shut, its throat goes slowly. A touch: it opens its eyes a little; once more: it sighs. */
  sleeps(i, clock, f) {
    let wake = 0, sigh = 0; this.touch.of('sleeper', (k, q) => { if (k) sigh = Math.max(sigh, hold(q, 0.3, 0.9, 0.7)); else wake = Math.max(wake, hold(q, 0.15, 1.0, 0.8)); }); const d = f.doze ?? 0, slow = 0.5 + 0.5 * Math.sin(clock * 1.25); this.asleep = d > 0.6 ? i : null; this.spot[i] = null; this.frogs.show(i, clock, { ...f, at: [...f.at], puff: Math.max(0.42 * d * slow * slow, 0.85 * sigh), look: [0, 0], glow: 0, glad: 0, shake: 0.03 * d * Math.sin(clock * 0.6), sleep: d * (1 - 0.62 * wake), breathe: true });
  },
  /** How full each throat is: at the call of the lesson one after the other, and when the answer has been said those who are left sing together. */
  sings(n, t) {
    const s = this.plan.steps[n], out = [0, 0, 0, 0, 0], one = (w, long) => hold(Math.max(0, t - w), 0.12, long, 0.22) * Number(t > w); if (s.croak !== undefined) { out[2] = Math.max(one(s.croak, 0.55), one(s.croak + 1.1, 0.4)); out[0] = one(s.croak + 0.35, 0.5); out[4] = one(s.croak + 0.8, 0.45); out[1] = one(s.croak + 1.3, 0.45); out[3] = one(s.croak + 1.7, 0.4); }
    if (s.act === 'sum') { const from = this.sec(s.at.show) + 0.3; /* the one that is left in the second sum sings alone, as loud as it can */ if (t > from && t < this.free) ALL.forEach((i) => { const q = (t - from + (i % 2) * 0.55) % 2.2; if (t - from < 1.6 || t > (n === this.now.n ? this.game.right : 0) + 0.4) out[i] = Math.max(out[i], hold(q, 0.14, 0.62, 0.25)); }); if (t > this.free && n === this.now.n && t > this.game.right + 2.6) ALL.forEach((i) => { out[i] = Math.max(out[i], hold((t - this.game.right + (i % 2) * 0.5) % 2.0, 0.14, 0.6, 0.25)); }); } return out;
  },

  /** The figures. */
  write(n, t, on, at, lens) {
    const { ank, game } = this, s = this.plan.steps[n]; ank.begin(); const off = this.set.position; if (s.act === 'come') { ank.say(t, at.away - 0.05, SEEN, lens, risen(t, s.length - 0.35, 0.3)); return; } if (this.last && this.plan.steps[this.last.n].act === 'come' && t < 0.3) ank.say(9, 0, SEEN, lens, risen(t, 0, 0.3));
    const free = t >= this.free, ask = s.game ? (free ? game.yours : this.sec(s.yours)) : Infinity, right1 = this.first ?? game.right, beat = (w) => during(t, w - 0.04, w + 0.55, 0.14), sum = s.act === 'sum'; let fig, came, high, beats = {};
    if (free) { /* one more: the old sum has gone before the new one comes */ const T = this.free, gone = this.list.filter((m) => m.how === 'away').at(-1), done = gone ? gone.at + CROUCH : Infinity; fig = freeFigures(t, T, on.length, game.right); came = { a: t - T - 1.3, b: t - T - 1.5, c: t - done, whole: 1, now: t }; high = smooth((t - T - 1.0) / 0.1); }
    else { fig = figures(n, t, at, on.length, { ask, right: right1 }); came = { a: s.act === 'count' ? t - at.all : 9, b: s.act === 'take' ? t - at.go : 9, c: t >= ask ? t - right1 : t - at.show, whole: s.act === 'count' ? 0 : s.act === 'take' ? smooth((t - at.go + 0.42) / 0.4) : 1, now: t }; high = sum ? smooth((t - ask + 0.62) / 0.55) * (1 - smooth((t - right1 - 3.7) / 0.6)) : 0; beats = sum ? { a: beat(at.all), b: beat(at.go), c: beat(at.show) } : {}; }
    ank.sum(fig, came, SEEN, lens, high, beats);
    const line = WATER + LEAF_TOP + Math.max(...ALL.map(tall)) + 0.030, base = (i) => WATER + LEAF_TOP + 0.004; for (const { i, n: k, q, kind, clear } of this.counted ?? []) { const out = 1 - risen(t, s.length - 0.35, 0.3), up = smooth(q / 0.25), hop = Math.max(0, (this.spot[i]?.[1] ?? base(i)) - base(i)); ank.over(k, LEAVES[i] + off.x, line + hop + off.y, LEAF_Z + 0.02 + off.z, 0.137 * up * (1 + 0.30 * Math.exp(-q * 5)) * out, kind, clear); }
    /* how many have gone, in the blue of the second number: up out of each splash, and then over the leaf that is empty now */ if (s.act === 'take' || free) { const goes = this.list.filter((m) => m.how === 'away' && m.at > 0).sort((a, b) => a.at - b.at); goes.forEach((m, k) => { const q = t - m.at - CROUCH - FLIGHT * 0.90; if (q <= 0) return; const e = smooth((q - 0.75) / 0.6), out = 1 - risen(t, s.length - 0.35, 0.3); ank.over(k + 1, mix(INTO[m.i][0], LEAVES[m.i], e) + off.x, mix(WATER + 0.10 + 0.26 * smooth(q / 0.35), line - 0.10, e) + off.y, mix(INTO[m.i][1] + 0.12, LEAF_Z + 0.02, e) + off.z, mix(0.17, 0.137, e) * smooth(q / 0.2) * (1 + 0.3 * Math.exp(-q * 5)) * out, 'g'); }); }
  },
  /** What the boy does, for each step. */
  child(n, t, clock, at, seen) {
    const of = (m, w) => {
      const s = this.plan.steps[m], own = m === n, head = (i) => [LEAVES[i], WATER + 0.26, LEAF_Z], row = [0.1, WATER + 0.26, LEAF_Z], eye = [EYE.x - this.set.position.x, EYE.y, EYE.z - this.set.position.z], look = (a, b, k) => a.map((v, q) => mix(v, b[q], clamp01(k))), out = { look: row, at: head(0), k: 0, laugh: 0, glad: 0, oh: 0, duck: 0, clap: 0, sway: 0, wave: 0 }, A = own ? at : Object.fromEntries(Object.entries(s.at ?? {}).map(([q, v]) => [q, this.sec(v)]));
      if (s.act === 'come') { out.wave = during(w, 0.15, 1.7, 0.35); out.look = look(row, eye, out.wave + during(w, A.away - 0.2, A.away + 1.1, 0.35) + during(w, 4.6, 5.5, 0.35)); out.glad = 0.4; out.oh = 0.55 * during(w, 1.9, 3.1, 0.4); out.sway = risen(w, 5.6, 0.5); }
      if (s.act === 'count') { const c = this.sec(s.count), many = SUMS[s.sum].a, k = Math.max(0, Math.min(many - 1, (w - c) / s.each)), j = Math.floor(k), f = smooth((k - j - 0.55) / 0.45), sits = own ? this.now.on : ALL.slice(0, many), p = look(head(sits[j] ?? 0), head(sits[Math.min(j + 1, many - 1)] ?? 0), f); out.k = during(w, c - 0.5, c + many * s.each + 0.15, 0.42); out.at = p; out.look = look(row, p, out.k); out.look = look(out.look, eye, during(w, A.all - 0.1, A.all + 0.7, 0.3)); out.glad = 0.4 * risen(w, c + many * s.each, 0.3); }
      if (s.act === 'take') out.look = look(row, eye, during(w, A.go + 0.1, A.go + 1.3, 0.3)); if (s.act === 'take' && own) { let first = Infinity; for (const { i, q } of this.wet) { first = Math.min(first, 9); void i; out.laugh = Math.max(out.laugh, hold(q, 0.25, 1.7, 0.7)); out.duck = Math.max(out.duck, hold(q, 0.10, 0.45, 0.4)); } const air = seen.findIndex((f) => f?.flying || f?.going !== undefined); if (air >= 0) { out.look = seen[air].at.slice(0, 3); out.oh = 0.8; } else if (this.wet.length) { const { i } = this.wet.at(-1); out.look = look([INTO[i][0], WATER, INTO[i][1]], row, (this.wet.at(-1).q - 1.4) / 0.6); } this.air ??= {}; }
      if (s.act === 'sum') { const c = this.sec(s.red), stay = own ? this.now.on : ALL.slice(0, SUMS[s.sum].left), many = Math.max(1, SUMS[s.sum].left), k = clamp01((w - c) / s.redEach / Math.max(1, many - 1)) * (many - 1), j = Math.min(many - 1, Math.floor(k)); if (!(own && w > this.free)) { out.k = during(w, c - 0.35, c + many * s.redEach, 0.35); out.at = look(head(stay[j] ?? 0), head(stay[Math.min(j + 1, many - 1)] ?? 0), smooth((k - j - 0.4) / 0.6)); } out.look = look(row, out.at, out.k); out.look = look(out.look, eye, during(w, A.show - 0.1, A.show + 1.0, 0.3) + (w > this.sec(s.yours) + 0.4 ? smooth(Math.sin(w * 0.9) * 2 - 0.4) : 0)); out.sway = during(w, A.show + 0.3, this.sec(s.yours) + 0.2, 0.4) * 0.8; const glee = own ? Math.max(this.game.joy(w - (w > this.free ? 2.4 : 0)), this.first !== null && w < this.free ? during(w, this.first + 0.1, this.first + 3.2, 0.4) : 0) : 0; if (own && w > this.free) for (const { q } of this.wet) { out.laugh = Math.max(out.laugh, hold(q, 0.25, 1.2, 0.5)); } out.clap = glee; out.glad = Math.max(0.3, glee); out.look = look(out.look, eye, glee * 0.6); out.sway = Math.max(out.sway, glee * 0.5); } return out;
    }, p = this.flow(n, t, of); let { laugh, look } = p; this.touch.of('boy', (k, q) => { if (k) p.wave = Math.max(p.wave, hold(q, 0.2, 1.4, 0.5)); else laugh = Math.max(laugh, hold(q, 0.15, 1.2, 0.6)); const h = hold(q, 0.15, 1.5, 0.6); look = look.map((v, c) => mix(v, [EYE.x, EYE.y, EYE.z][c] - [this.set.position.x, 0, this.set.position.z][c], h)); });
    /* the eyes follow, and do not jump */ const e = this.gaze ??= [...look], f = this.lastT !== undefined && this.lastN === n && t >= this.lastT && t - this.lastT < 0.5 ? 1 - Math.exp(-(t - this.lastT) * 9) : 1; look.forEach((v, c) => { e[c] = mix(e[c], v, f); }); this.lastT = t; this.lastN = n; this.boy.show(clock, { look: e, point: { at: p.at, k: p.k }, laugh, glad: p.glad, oh: p.oh, duck: p.duck, clap: p.clap, sway: p.sway, wave: p.wave, eye: [EYE.x - this.set.position.x, EYE.y, EYE.z - this.set.position.z] });
  },
  remove() { this.gone = true; this.touch.remove(); this.game.remove(); this.ank.remove(); this.splash.remove(); this.boy.remove(); this.frogs.remove(); this.dragon.remove(); this.flies.remove(); this.lotus.remove(); this.place.remove(); this.light.remove(); this.water.remove(); this.sky.remove(); this.bed.dispose(); this.el.removeObject3D('play'); },
});
