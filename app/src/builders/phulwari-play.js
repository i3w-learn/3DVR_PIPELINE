/**
 * What the bee and the snail of "तितली रानी" do in each step (phulwari.js); what they are
 * made of is in phulwari-friends.js.
 *
 * THE BEE means well and is always a little too late: it wakes when Titli Rani is already
 * there, bows to her, comes to every flower just when she has left it, and waits politely
 * until it is its turn to drink. THE SNAIL sits on its stone, looks round at us and up at
 * her, and does with two eyes what others do with their whole body.
 *
 * Both are sums of the second of the step, mixed out of the last step in the first second
 * of a new one, as everything here. Touched: the bee loops the loop, and again, and it is
 * dizzy; the snail draws in its eyes and puts them out one after the other, and again,
 * and it is gone in its house and one eye looks whether you are still there.
 */
import { TAU, after, blend, clamp, clamp01, during, mix, smooth, track, way } from './phulwari-stuff.js';
import { hold, swing } from './phulwari-touch.js';
import { HEART, WAIT, byeTimes, flowerTimes, lovelyTimes, nectarTimes } from './phulwari-acts.js';
import { Bee, Snail, coats } from './phulwari-friends.js';

const FLOW = 1.0;
/** Where the bee sits (on the pale cosmos), where it hovers, and where it waits while she drinks. Where the snail is. */
export const SITS = [0.8, 0.6, -1.95], HOME = [1.2, 0.95, -2.12], WAITS = [0.66, 1.1, -2.0], SNAIL = [-1.29, 0.352, -1.94];
const nearer = (from, to) => to + Math.atan2(Math.sin(from - to), Math.cos(from - to));
/** A round in the air, `k` from 0 to 1: up over its back and down again. */
function loop(s, k, R = 0.17) { if (k <= 0 || k >= 1) return; const a = TAU * smooth(k) * 0.6 + TAU * k * 0.4, y = s.turn[1]; s.at[0] += Math.sin(y) * R * Math.sin(a); s.at[2] += Math.cos(y) * R * Math.sin(a) * 0.6; s.at[1] += R * (1 - Math.cos(a)); s.turn[0] -= a; }

export class Friends {
  constructor(set, world) { this.world = world; this.skins = coats(); this.bee = new Bee(set, this.skins); this.snail = new Snail(set); }
  remove() { this.bee.remove(); this.snail.remove(); this.skins.bare.dispose(); this.skins.fur.dispose(); }
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; }
  /** `plan`: the steps; `her(i, t)`: where Titli Rani is. */
  show(plan, i, t, clock, touch) {
    this.plan = plan; const last = t < FLOW ? this.world.origin(i) : null, k = smooth(t / FLOW), of = (make) => { const to = make(i, t); if (!last) return to; const from = make(last.i, last.t + t); if (Array.isArray(to.turn)) from.turn = from.turn.map((v, n) => nearer(v, to.turn[n])); return blend(from, to, k); };
    const b = this.b = of((n, at) => this.beeAt(n, at)), s = this.s = of((n, at) => this.snailAt(n, at)); this.touched(b, s, touch, clock); this.bee.show(b, clock); this.snail.show(s, clock);
  }

  /* ---- the bee ---- */

  beeAt(i, t) {
    const step = this.plan.steps[i], c = this.world.clock(i, t), a = { path: [[0, ...HOME]], fly: [[0, 1]], lid: [[0, 0.08]], yaw: [[0, -0.72]], pitch: [[0, 0.06]], loops: [], size: 1.06, wag: [[0, 0]], ...(this[`bee_${step.act}`]?.(step, t) ?? {}) };
    const at = way(t, a.path), was = way(t - 0.12, a.path), v = [0, 1, 2].map((n) => (at[n] - was[n]) / 0.12), fly = track(t, a.fly), wag = track(t, a.wag), s = { at, turn: [track(t, a.pitch) + clamp(v[1] * -0.12, -0.3, 0.3) * fly, track(t, a.yaw) + clamp(v[0] * 0.5, -0.8, 0.8) * fly, -clamp(v[0] * 0.3, -0.45, 0.45) * fly + 0.24 * wag * Math.sin(c * 15)], size: a.size, fly, lid: track(t, a.lid), gaze: [0, 0] };
    // It hangs in the air and is a little too heavy for it.
    at[0] += fly * (0.03 * Math.sin(c * 1.9) + 0.012 * Math.sin(c * 5.1)); at[1] += fly * (0.036 * Math.sin(c * 2.6 + 1) + 0.01 * Math.sin(c * 7.3)); at[2] += fly * 0.02 * Math.sin(c * 1.3 + 2);
    for (const [from, long] of a.loops) loop(s, (t - from) / long); const h = a.look ? a.look(t) : this.world.titli(i, t), yaw = Math.atan2(h[0] - at[0], Math.abs(h[2] - at[2]) + 0.5); s.gaze = [clamp((yaw - s.turn[1]) * 1.1, -1, 1), clamp((h[1] - at[1]) * 0.9, -0.8, 0.8)]; const blink = (c + 0.7) % 3.1; if (blink < 0.16) s.lid = Math.max(s.lid, Math.sin((Math.PI * blink) / 0.16)); return s;
  }
  bee_hello(step) { const N = this.sec(step.at.name); return { path: [[0, ...SITS], [N + 0.1, ...SITS], [N + 0.45, SITS[0] + 0.12, SITS[1] + 0.5, SITS[2]], [N + 1.3, ...HOME], [99, ...HOME]], fly: [[0, 0], [N + 0.02, 0], [N + 0.14, 1]], lid: [[0, 1], [N - 0.05, 1], [N + 0.06, 0], [N + 2.4, 0], [N + 2.8, 0.18]], pitch: [[0, 0.16], [N, 0.16], [N + 0.2, -0.3], [N + 1, 0.06], [N + 1.7, 0.06], [N + 2.1, 0.6], [N + 2.4, 0.6], [N + 2.8, 0.06]] }; }
  bee_queen(step) { const w = step.lines[0].words, on = w[3][0], all = w[3][1] + 0.3 + WAIT; return { path: [[0, ...HOME], [w[0][0], ...HOME], [w[2][0], HOME[0] - 0.06, HOME[1] + 0.22, HOME[2]], [on + 0.5, HOME[0] - 0.05, HOME[1] + 0.1, HOME[2]], [all + 2.5, ...HOME]], pitch: [[on + 0.25, 0.06], [on + 0.6, 0.72], [on + 1.1, 0.72], [on + 1.5, 0.06]], lid: [[on - 0.3, 0.1], [on, 0], [on + 0.3, 0.7], [on + 1.1, 0.7], [on + 1.4, 0.1]], loops: [[all + 0.1, 0.9]] }; }
  /** Quiet: it too sits down and holds still. */
  bee_clever() { return { path: [[0, ...HOME], [0.3, ...HOME], [1.5, ...SITS], [99, ...SITS]], fly: [[1.45, 1], [1.62, 0]], lid: [[0, 0.1], [1.6, 0.1], [2.2, 0.35]], pitch: [[0, 0.06], [1.5, 0.16]] }; }
  bee_wings(step) { const w = step.lines[0].words, open = w[0][0]; return { path: [[0, ...SITS], [open - 0.1, ...SITS], [open + 0.4, SITS[0] + 0.3, SITS[1] + 0.35, SITS[2] - 0.05], [w[1][0] + 0.3, HOME[0] + 0.16, HOME[1] + 0.06, HOME[2] - 0.1], [w[2][1] + 0.6, HOME[0] + 0.14, HOME[1] + 0.05, HOME[2] - 0.1], [w[2][1] + 1.8, ...HOME]], fly: [[0, 0], [open - 0.16, 0], [open - 0.04, 1]], lid: [[0, 0.35], [open, 0], [w[2][1] + 1, 0], [w[2][1] + 1.4, 0.18]] }; }
  /** She comes to it: it turns once on the spot for joy; and with all the others it loops the loop. */
  bee_lovely(step) { const T = lovelyTimes(step); return { yaw: [[T.bee - 0.2, -0.72], [T.bee + 0.1, -0.6], [T.bee + 0.5, -0.6], [T.bee + 1.2, -0.72 - TAU]], lid: [[T.bee - 0.1, 0.1], [T.bee + 0.15, 0.62], [T.bee + 0.6, 0.62], [T.bee + 0.9, 0.12]], pitch: [[T.bee, 0.06], [T.bee + 0.2, -0.14], [T.bee + 0.8, 0.06]], loops: [[T.all + 0.15, 0.95], [T.all + 1.3, 0.95]] }; }
  /** Always a little too late: to each flower it comes just when she has left it. */
  bee_flower(step) {
    const T = flowerTimes(step, this.plan.beat), [m, p, h] = T.lands.map((l) => l[1]), on = (x, y, z) => [x, y + 0.26, z + 0.05]; return { path: [[0, ...HOME], [m - 0.1, 0.0, 1.2, -1.9], [m + 0.55, ...on(-0.62, 0.55, -1.94)], [p + 0.05, ...on(-0.62, 0.55, -1.94)], [p + 0.45, 0.05, 1.1, -2.5], [p + 0.95, ...on(0.8, 0.5, -2.02)], [p + 1.1, ...on(0.8, 0.5, -2.02)], [h + 0.6, 0.9, 0.98, -2.2], [T.all, 0.92, 1.0, -2.2], [T.all + 0.8, SITS[0], SITS[1] + 0.12, SITS[2]], [T.all + 1.1, ...SITS], [99, ...SITS]], fly: [[T.all + 1.05, 1], [T.all + 1.2, 0]], yaw: [[0, -0.72], [m, -0.7], [m + 0.7, 0.1], [p, 0.6], [p + 0.6, -0.2], [h + 0.4, -0.7], [T.all, -0.6], [T.all + 1, -0.72]], lid: [[h, 0.1], [h + 0.4, 0], [T.all, 0.1], [T.all + 1.2, 0.1], [T.all + 1.7, 0.6], [T.all + 3.4, 0.6], [T.all + 3.8, 0.25]], wag: [[T.all + 1.2, 0], [T.all + 1.5, 0.3], [T.all + 2.6, 0.3], [T.all + 2.9, 0]] };
  }
  /** It waits, looks up, looks at the flower; and when she makes room, in it goes, head first. */
  bee_nectar(step) {
    const T = nectarTimes(step), [x, y, z] = HEART.hibiscus, IN = [x + 0.1, y + 0.17, z + 0.06]; return { path: [[0, ...SITS], [0.2, ...SITS], [1.1, ...WAITS], [T.turn + 0.25, ...WAITS], [T.turn + 0.8, 0.34, 1.12, -1.98], [T.second + 0.35, ...IN], [T.back - 0.7, ...IN], [T.back - 0.1, 0.5, 1.12, -1.98], [T.back + 0.8, ...HOME], [99, ...HOME]], fly: [[0, 0], [0.15, 0], [0.3, 1], [T.second + 0.3, 1], [T.second + 0.45, 0.12], [T.back - 0.8, 0.12], [T.back - 0.65, 1]], pitch: [[0, 0.06], [T.turn + 0.8, 0.1], [T.second + 0.3, 1.1], [T.back - 0.75, 1.1], [T.back - 0.4, 0]], yaw: [[0, -0.72], [1, -0.55], [T.turn, -0.55], [T.second + 0.3, -0.3], [T.back - 0.6, -0.3], [T.back, -0.72]], wag: [[T.second + 0.4, 0], [T.second + 0.7, 1], [T.back - 0.9, 1], [T.back - 0.7, 0]], look: (t) => (t < T.turn && t % 1.5 < 0.7 ? HEART.hibiscus : [0.1, 1.05, -2.2]), lid: [[0, 0.25], [1, 0.05], [T.turn - 0.6, 0.1], [T.back - 0.5, 0.1], [T.back - 0.2, 0.6], [T.back + 1.2, 0.6], [T.back + 1.6, 0.18]], loops: [[T.back + 1.0, 0.95]] };
  }
  /** In the whole rhyme it dances behind her, three quarters of a second late. */
  bee_all(step, t) {
    const [a, b] = step.at.music[1], { chord } = step.at, i = this.plan.steps.indexOf(step); if (t > a + 0.4 && t < b + 0.4) { const p = this.world.titli(i, t - 1.15), k = during(t, a + 0.4, b + 0.4, 0.7); return { path: [[0, ...[0, 1, 2].map((n) => mix(HOME[n], p[n] + [0, -0.06, -0.12][n], k))]], loops: [[a + 3.2, 0.9]] }; }
    const lines = step.lines.filter((l) => l.act === 'queen').map((l) => l.words[3][0]), love = step.lines.filter((l) => l.act === 'lovely').map((l) => l.words[2][0]); return { pitch: [[0, 0.06], ...lines.flatMap((q) => [[q, 0.06], [q + 0.3, 0.66], [q + 0.6, 0.66], [q + 0.9, 0.06]])], loops: [...love.map((q) => [q + 0.1, 0.95]), [chord + 2.2, 0.95]], lid: [[0, 0.15], [chord - 0.1, 0.15], [chord, 0], [chord + 2, 0], [chord + 2.4, 0.18]] };
  }
  bee_bye(step) { const T = byeTimes(step, this.sec(step.at.bye)); return { path: [[0, ...HOME], [T.at - 0.2, ...HOME], [T.at + 0.5, 0.74, 1.2, -1.95], [T.boy, 0.8, 1.16, -1.98], [T.boy + 1.4, ...HOME], [T.ring, HOME[0], HOME[1], HOME[2]], [T.ring + 1.4, 1.0, 1.35, -2.2], [T.leaves + 1, 1.0, 1.4, -2.2], [T.gone, ...HOME], [T.lies, SITS[0], SITS[1] + 0.1, SITS[2]], [T.lies + 0.4, ...SITS], [99, ...SITS]], fly: [[T.lies + 0.36, 1], [T.lies + 0.5, 0]], loops: [[T.at + 0.5, 0.9], [T.at + 1.6, 0.9], [T.ring + 2, 0.95], [T.looks + 0.6, 0.9]], lid: [[0, 0.15], [T.lies + 0.5, 0.15], [T.lies + 1.2, 0.8]] }; }

  /* ---- the snail ---- */

  snailAt(i, t) {
    const step = this.plan.steps[i], c = this.world.clock(i, t), o = (c / this.plan.beat) * Math.PI / 2, h = this.world.titli(i, t), a = { out: [[0, 1]], left: [[0, 1]], right: [[0, 1]], lids: [[0, 0.2]], side: [[0, 0]], fore: [[0, 0]], dance: 0.25, roll: [[0, 0]], ...(this[`snail_${step.act}`]?.(step, t) ?? {}) }, turn = 1.3, d = [h[0] - SNAIL[0], h[1] - SNAIL[1] - 0.2, h[2] - SNAIL[2]], yaw = Math.atan2(d[0], Math.max(0.12, d[2] + 0.7)), out = track(t, a.out), /* its house shows us its side, its face looks round at us and goes a little with her */ neck = -0.78 + 0.22 * clamp(yaw - 0.5, -1, 1);
    const s = { at: [...SNAIL], turn, size: 1.18, out, up: [track(t, a.left), track(t, a.right)], /* wide awake unless it blinks or dreams */ lid: [0, 0].map(() => clamp01((track(t, a.lids) - 0.22) / 0.72)), neck, gaze: [clamp((yaw - turn - neck) * 0.75, -0.8, 0.8), clamp(Math.atan2(d[1], Math.hypot(d[0], d[2])) * 0.9, -0.5, 0.9)], lean: [track(t, a.side) + 0.02 * a.dance * Math.sin(o), track(t, a.fore) + 0.008 * Math.sin(c * 0.8)], roll: track(t, a.roll) + 0.05 * a.dance * Math.sin(o - 0.5), wave: c * 0.35 };
    // One eye blinks, and a good while later the other.
    for (const n of [0, 1]) { const b = (c + n * 0.42) % 4.7; if (b < 0.5) s.lid[n] = Math.max(s.lid[n], Math.sin((Math.PI * b) / 0.5)); } return s;
  }
  /** It comes out when all is over: first one eye, then the other, then the rest. */
  snail_hello(step) { const N = this.sec(step.at.name); return { out: [[N + 0.6, 0], [N + 1.5, 0.55], [N + 2.3, 0.55], [N + 3.4, 1]], left: [[N + 0.9, 0], [N + 1.6, 1]], right: [[N + 1.7, 0], [N + 2.4, 1]], lids: [[N + 2.4, 0.1], [N + 3.6, 0.2]], dance: 0 }; }
  snail_queen(step) { const on = step.lines[0].words[3][0]; return { lids: [[on - 0.2, 0.18], [on + 0.2, 0], [on + 1.6, 0], [on + 2.2, 0.2]], fore: [[on + 0.4, 0], [on + 0.9, 0.05], [on + 1.4, 0.05], [on + 2, 0]] }; }
  snail_wings(step) { const w = step.lines[0].words[1][0]; return { lids: [[w - 0.4, 0.2], [w, 0], [w + 1.8, 0], [w + 2.4, 0.2]], left: [[w, 1], [w + 0.2, 1.25], [w + 1.6, 1.25], [w + 2, 1]], right: [[w + 0.1, 1], [w + 0.3, 1.25], [w + 1.6, 1.25], [w + 2, 1]] }; }
  /** She comes to it. It is shy: in go both eyes; and then it stretches after her as far as it can. */
  snail_lovely(step, t) { const q = lovelyTimes(step).snail, T = lovelyTimes(step); return { left: [[q - 0.15, 1], [q + 0.02, 0.1], [q + 0.4, 0.1], [q + 0.8, 1]], right: [[q - 0.1, 1], [q + 0.06, 0.1], [q + 0.75, 0.1], [q + 1.2, 1]], side: [[q + 0.8, 0], [q + 1.5, 0.05], [T.all, 0.05], [T.all + 0.5, 0]], fore: [[q + 0.8, 0], [q + 1.5, 0.05], [T.all, 0.04], [T.all + 0.5, 0]], lids: [[q + 0.8, 0.1], [T.all, 0.1], [T.all + 0.3, 0.5], [T.all + 2, 0.5], [T.all + 2.5, 0.2]], dance: 0.25 + 0.7 * after(t, T.all, 0.4) }; }
  /** Too fast for it: its head goes one way, and it is dizzy. */
  snail_flower(step, t) { const T = flowerTimes(step, this.plan.beat), h = T.lands[2][1]; return { side: [[0, 0], [T.lands[0][1], 0.05], [T.lands[1][1] + 0.3, -0.05], [h + 0.3, 0.05], [h + 0.9, -0.03], [h + 1.4, 0]], lids: [[h + 0.3, 0.1], [h + 0.6, 0.75], [h + 1.5, 0.75], [h + 2, 0.2]], roll: [[h, 0], [h + 0.4, 0.09], [h + 0.9, -0.06], [h + 1.3, 0]], left: [[0, 1]], dance: t > h ? 0.3 : 0 }; }
  /** It dreams of it too: shuts its eyes and smacks its lips. */
  snail_nectar(step) { const T = nectarTimes(step), q = T.drops[1][0]; return { lids: [[q, 0.18], [q + 0.6, 0.95], [T.ask - 0.2, 0.95], [T.ask + 0.2, 0.2], [T.back, 0.2]], fore: [[q, 0], [q + 0.6, 0.04], [T.ask, 0]] }; }
  snail_all(step, t) { const [a, b] = step.at.music[1], { chord } = step.at, k = during(t, a, b, 0.5), wide = during(t, chord - 0.1, chord + 2, 0.2); return { dance: (0.5 + 2.1 * k) * (1 - wide), lids: [[a, 0.2], [a + 0.5, 0.08], [b, 0.08], [b + 1, 0.2], [chord - 0.2, 0.18], [chord, 0], [chord + 2, 0], [chord + 2.6, 0.2]], left: [[chord - 0.1, 1], [chord + 0.1, 1.3], [chord + 1.8, 1.3], [chord + 2.4, 1]], right: [[chord - 0.1, 1], [chord + 0.1, 1.3], [chord + 1.8, 1.3], [chord + 2.4, 1]] }; }
  /** It waves with its eyes, first one, then the other; and at the end it goes home. */
  snail_bye(step, t) { const T = byeTimes(step, this.sec(step.at.bye)), wave = during(t, T.at, T.at + 2.6, 0.3) + during(t, T.leaves, T.gone + 1, 0.4), o = Math.sin(t * 5.2), v = (s) => 1 - 0.6 * wave * (0.5 + 0.5 * o * s); return { left: [[0, v(1)]], right: [[0, v(-1)]], out: [[T.lies - 0.4, 1], [T.lies + 1.4, 0.2]], lids: [[T.lies - 1.4, 0.18], [T.lies - 0.6, 0.85]] }; }

  /* ---- touched ---- */

  touched(b, s, touch, clock) {
    if (!touch) return; touch.of('bee', (n, t) => { if (!n) { const a = smooth(clamp01(t / 0.12)); b.fly = Math.max(b.fly, a * (1 - after(t, 1.5, 0.4))); b.lid *= 1 - during(t, 0, 1.3, 0.12); b.at[1] += 0.12 * during(t, 0, 1.5, 0.25); loop(b, (t - 0.05) / 0.95, 0.2); return; }
      const k = hold(t, 0.12, 1.5, 0.9); b.fly = Math.max(b.fly, k); b.at[1] += 0.1 * k; b.turn[1] += TAU * 2 * smooth(clamp01(t / 1.3)); b.turn[2] += 0.5 * during(t, 1.1, 2.6, 0.3) * Math.sin(t * 6); b.gaze = [mix(b.gaze[0], Math.cos(t * 9) * 0.9, during(t, 0.9, 2.6, 0.2)), mix(b.gaze[1], Math.sin(t * 9) * 0.7, during(t, 0.9, 2.6, 0.2))]; });
    touch.of('snail', (n, t) => {
      if (!n) { s.up[0] *= 1 - hold(t, 0.12, 1.2, 0.5); s.up[1] *= 1 - hold(t, 0.1, 2.1, 0.6); s.lid[1] = Math.max(s.lid[1], 0.6 * during(t, 2.2, 3.4, 0.3)); return; }
      const inn = hold(t, 0.18, 2.6, 0.9), peek = during(t, 1.3, 2.9, 0.3); s.out *= 1 - inn * (1 - 0.5 * peek); s.up[0] *= 1 - inn * (1 - 1.5 * peek); s.up[1] *= 1 - inn; s.roll += 0.3 * swing(t, 1.9, 1.7); s.lid[0] = mix(s.lid[0], 0, peek); s.gaze = [mix(s.gaze[0], -0.4, peek), mix(s.gaze[1], 0.2, peek)]; });
    void clock;
  }
}
