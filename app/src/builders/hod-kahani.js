/**
 * WHAT HAPPENS in "First, second, third: the race" (hod.js), step by step: for a second of a step it gives where each racer is, how it stands or runs, and what the
 * girl with the flag and the boy with the ribbons do. All of it is a sum of the second; who is where in the race itself is counted in hod-daud.js.
 *
 *   1  before the fair: all five in the evening sun, the children wave; each hops at "five animals"
 *   2  "ready": they crouch; "steady": quite still; "go": the flag falls, and they run
 *   3 to 7  the next one comes through the gate at its word, and gets its ribbon as it is named again; who is in already stands behind, in order
 *   8  the first and the last      9  all five in order
 */
import { FINISH, GATE, LANES, ORDER, THISTLE, noseAtGate, noseInRun, restsAt, roll, strides, thistleAt, tumbleAt } from './hod-daud.js';
import { RUN, as, hop, leap, turning } from './hod-chaal.js';
import { calm } from './hod-bachche.js';
import { HAATH } from './hod-haath.js';
import { HANDS } from './hod-tan.js';
import { Chaal } from './hod-pair.js';
import { NEAR_STEPS, STEPS } from './hod-manch.js';
import { high } from './hod-maidan.js';
import { ASKING, ASKING9, VIEWS, afar } from './hod-nazar.js';
import { TAU, after, blend, clamp01, during, mix, smooth, some } from './hod-stuff.js';

const E = Math.PI / 2;
/** Somebody who stands at height `y` and jumps `n` times from second 0 on, both feet together. */
const up = (way, y, s, n = 2) => { const k = s / 0.46, h = k > 0 && k < n ? 0.11 * Math.sin(Math.PI * (k % 1)) : 0; return { ...way, y: way.y + y + h, feet: way.feet.map((f) => ({ ...f, y: f.y + y + h, pitch: f.pitch + 2.2 * h })) }; };
/** How large each is; the duck a good big one. */
export const SIZE = { ghoda: 1, oont: 1, gadha: 1.04, bakri: 1.12, battakh: 1.28 };
/** Where the ribbon sits: on the breast, as the animal was made; and how large it is there. */
export const BADGE = { ghoda: { at: [0, 1.00, 0.700], size: 1.45 }, oont: { at: [0, 0.97, 0.885], size: 1.45 }, gadha: { at: [0, 0.645, 0.520], size: 1.15 }, bakri: { at: [0, 0.425, 0.350], size: 0.85 }, battakh: { at: [0, 0.215, 0.192], size: 0.72 } };
/** Step 1: across, ahead, turn. Nobody is ahead: the small ones stand in front. */
const PARADE = { oont: [-2.45, -5.7, 0.50], bakri: [-1.15, -4.2, 0.45], ghoda: [0.72, -5.6, 0.25], battakh: [-0.20, -3.75, 0.05], gadha: [2.25, -4.9, -0.55] };
/** Where each stands when it has got its ribbon, steps 3 to 7. */
const RESTS = { ghoda: { z: -4.25, yaw: 0.80 }, oont: { z: -4.95, yaw: 0.80 }, gadha: { z: -3.75, yaw: 0.80 }, bakri: { z: -3.45, yaw: 0.85 }, battakh: { z: -2.62, yaw: 0.20 } };
/** The row of those who are in, from left to right first, second, third, fourth, each on a spot of its own that never changes: how far to the right as a part of how far away it is, how far away, how it is turned. */
const ROW = { at: [0.405, 0.530, 0.655, 0.765], z: [-7.0, -7.7, -6.9, -6.5], yaw: [-0.50, -0.50, -0.55, -0.55] };
/** Step 7: the four who are in stand before the fair in their order, a gap between them, and all look at the duck. Across, away. */
const FRIENDS = [[-3.10, -7.00], [-1.42, -7.60], [2.24, -7.00], [2.98, -6.75]];
/** Step 8: the first and the last near, the others quiet between them, far back. Across, away, turn. */
const ENDS = [[-0.72, -6.45, 0.40], [0.80, -8.1, 0.10], [2.02, -8.0, -0.05], [3.15, -7.8, -0.15], [2.72, -3.05, -0.38]];
/** While something is asked: all who are in side by side, first to last from left to right. How far across the picture (px of 1280), how far away. */
const SIDE = { 1: [[760, -6.0]], 3: [[520, -6.1], [760, -6.3], [980, -5.6]], 5: [[425, -6.2], [630, -6.4], [830, -5.7], [985, -5.1], [1130, -4.75]] }, across = (px, z) => ((px - 640) / (429 * ASKING.zoom)) * -z + ASKING.at[0], turned = (x, z) => 0.75 * Math.atan2(ASKING.at[0] - x, -z);
/**
 * IN A HEADSET they stand closer, and closer together: [how far to the right as a part of how far away, how far away from the eye, turn]. The same people do the same at the same words.
 * `run`: what of its lead each keeps in the run, so that all five are seen at once; who is ahead stays ahead.
 */
const NEAR = {
  parade: { oont: [-0.40, 4.2, 0.45], bakri: [-0.21, 2.75, 0.50], ghoda: [0.16, 3.9, 0.35], battakh: [0.01, 2.3, 0.05], gadha: [0.46, 3.4, -0.55] }, hosts: [[-0.66, 3.4, 0.50], [0.68, 3.4, -0.50]], run: 0.72,
  row: [[0.26, 5.0], [0.43, 5.2], [0.60, 4.7]], alone: [0.33, 5.0], friends: [[-0.50, 4.9], [-0.22, 5.3], [0.36, 4.7], [0.51, 4.2]], glad: [0.70, 3.9],
  ends: [[-0.30, 4.3, 0.40], [-0.01, 5.5, 0.05], [0.18, 5.1, -0.10], [0.36, 4.6, -0.25], [0.25, 1.85, -0.30]], beside: [[-0.60, 3.7, 0.50], [0.60, 3.3, -0.50]],
  side: { 1: [[0.06, 4.0]], 3: [[-0.28, 5.2], [0.04, 5.4], [0.34, 4.8]], 5: [[-0.38, 5.4], [-0.14, 5.6], [0.10, 5.0], [0.30, 4.2], [0.47, 3.5]] }, watch: [[-0.74, 4.5], [-0.60, 4.8]], stand: [[-0.74, 4.6, 0.60], [0.74, 4.3, -0.60]],
};
const NOSE = {};

export class Kahani {
  constructor(plan, racers, kids) { this.plan = plan; this.R = racers; this.kids = kids; }
  /** `lens`: the lesson is seen in a headset. */
  lens = false;
  get steps() { return this.lens ? NEAR_STEPS : STEPS; }
  #near(i, [side, far, yaw]) { return [...afar(VIEWS[i], [side, far]), yaw]; }
  /** Turned to the child from (x, z). `v`: the view, or its step. */
  #turned(v, x, z) { if (!this.lens) return turned(x, z); const [ex, ez] = (VIEWS[v] ?? v).lens; return 0.75 * Math.atan2(ex - x, ez - z); }
  at(i, lang) { return this.plan.steps[i].at[lang] ?? this.plan.steps[i].at.en; }
  /** One racer standing or running: pose and place. `nose`: where its nose is; the body is as far behind as it is long. */
  #put(who, noseX, y, z, yaw, p, more = {}) { const r = this.R[who], l = (NOSE[who] ??= r.marks.nose[2]) * SIZE[who]; return { at: [noseX - Math.sin(yaw) * l, y, z - (more.free ? Math.cos(yaw) * l : 0)], yaw, p, ...more }; }
  #calm(who, clock, more = {}) { const r = this.R[who]; return as(r.STAND, { smile: 0.75, spot: 'child', brow: 0.2, wag: 0.5, ...more }); void clock; }

  racer(who, i, t, lang, clock) {
    const w = this.at(i, lang), n = ORDER.indexOf(who), r = this.R[who], { home } = r, small = who === 'battakh', g = this.play; if (g && t >= g.E && i < 8) return this.#side(who, n, i, t, clock);
    if (i === 0) { const [x, z, yaw] = this.lens ? this.#near(0, NEAR.parade[who]) : PARADE[who], y = 0, order = [3, 0, 4, 1, 2][n] /* from left to right */, from = w.five + order * 0.17, k = (t - from) / 0.75; let p = this.#calm(who, clock, { neck: [-yaw * 0.35, -0.04 + 0.05 * Math.sin(clock * 0.8 + n)], head: [-yaw * 0.35, 0.02 + 0.10 * during(t, w.run + 0.1 * order, w.run + 0.9 + 0.1 * order, 0.3) * Math.sin(t * 9), 0.05 * Math.sin(clock * 0.6 + n * 2)] }); p = small ? hop(p, home, k, 0.10, 0.9) : leap(p, home, k, { high: 0.15 * r.k + 0.05, kick: 0.25 }); return { at: [x, y, z], yaw, p, far: small ? 1 : 2 }; }
    if (i === 1) return this.#run(who, t, w, clock);
    if (i <= 6) { const step = i + 1, now = step - 3; if (n > now) return null; if (n < now) return i === 6 ? this.#friend(who, n, t, w, clock) : this.#row(who, n, now, t, w, clock); return this.#arrive(who, t, w, clock); }
    if (i === 7) { const first = n === 0, last = n === 4, [x, z, yaw] = this.lens ? this.#near(7, NEAR.ends[n]) : ENDS[n], lit = first ? Math.max(during(t, w.first, w.first + 0.9), during(t, w.first2, w.first2 + 0.6)) : last ? Math.max(during(t, w.last, w.last + 0.9), during(t, w.last2, w.last2 + 0.9)) : 0, at = first ? w.first : w.last; let p = this.#calm(who, clock, first || last ? { smile: 0.95 } : { neck: [n === 1 ? -0.1 : 0.1, 0] }); if (first) p = leap(p, home, (t - at) / 0.85, { high: 0.07, kick: 0.15 }); if (last) { const k = during(t, at - 0.1, at + 2.4, 0.3); p = hop(as(p, this.#proud(k, t)), home, (t - at) / 0.75, 0.10, 0.9); } return { at: [x, z < -6.6 ? high(z, 'end') : 0, z], yaw, p, lit, badge: 1, far: first ? 1 : last ? 0.5 : 3 }; }
    /* the stand of five steps */ const [x, z, y] = this.steps[n], at = w.each[n], g9 = this.play, asks = g9 && t >= g9.E, won = asks && g9.right === n, W = won ? g9.W : at, glad = i === 8 && !asks ? (t - w.well - 0.12 * n) / 0.8 : (t - (g9?.W ?? 1e9) - 0.5 - 0.1 * n) / 0.8; let p = this.#calm(who, clock); for (const k of [(t - W) / 0.7, asks && won ? -1 : glad]) p = small ? hop(p, home, k, 0.09, 1.0) : leap(p, home, k, { high: 0.09, kick: 0.1 }); if (small) p = as(p, this.#proud(during(t, at, at + 1.6, 0.25), t)); return { at: [x, y, z], yaw: this.#turned(8, x, z), p, badge: 1, lit: asks ? (won ? during(t, W, W + 1.6, 0.25) : 0) : during(t, at, at + 0.62), far: small ? 1 : 2, over: this.#over(n, t) };
  }
  /** How far a ribbon is turned over while something is asked: 1 its back is seen. The right one shows itself first. */
  #over(n, t) { const g = this.play; return !g || t < g.E ? 0 : 1 - smooth((t - g.W - (g.right === n ? 0.35 : 1.3)) / 0.5); }
  /** All who are in, side by side, while something is asked; the right one jumps when it is found, and the others are glad with it. */
  #side(who, n, i, t, clock) {
    const g = this.play, many = Math.min(5, i - 1); if (n >= many) return null; const r = this.R[who], [x, z] = this.lens ? afar(ASKING, NEAR.side[many][n]) : [across(...SIDE[many][n]), SIDE[many][n][1]], won = g.right === n, small = who === 'battakh', k = won ? (t - g.W) / 0.85 : (t - g.W - 0.7 - 0.12 * n) / 0.8; let p = this.#calm(who, clock, { smile: won && t > g.W ? 1 : 0.8, head: [0.05 * Math.sin(clock * 0.5 + n * 2), 0.02, 0.05 * Math.sin(clock * 0.6 + n)] }); p = small ? hop(p, r.home, k, 0.12, 1) : leap(p, r.home, k, { high: won ? 0.14 : 0.08, kick: 0.15 }); return { at: [x, 0, z], yaw: this.#turned(ASKING, x, z), p, badge: 1, over: this.#over(n, t), lit: won ? during(t, g.W, g.W + 1.7, 0.25) : 0, far: small ? 1 : 2 };
  }
  /** Step 7: a friend who is in already. It turns to the duck who comes alone, and is glad with all its might when she has made it. */
  #friend(who, n, t, w, clock) {
    const r = this.R[who], [x, z] = this.lens ? afar(VIEWS[6], NEAR.friends[n]) : FRIENDS[n], nose = noseAtGate('battakh', t, w.cross) - 0.3, yaw = Math.atan2(mix(nose, -0.6, 0.4) - x, -2.8 - z), T = 1.05 + 0.07 * n, from = Math.min(w.name + 0.55, w.cross + 2.2), s = t - from - 0.13 * n, joy = s > 0 && s < T * 4 ? (s % T) / 0.86 : -1, first = (t - w.cross - 0.1 - 0.1 * n) / 0.8; let p = this.#calm(who, clock, { smile: 1, spot: null, wag: 1, neck: [0, 0.10], head: [0, 0.06, 0.05 * Math.sin(clock * 0.8 + n)] }); p = leap(p, r.home, first < 1 ? first : joy, { high: 0.17 * r.k + 0.03, kick: 0.18 }); p.jaw = Math.max(p.jaw ?? 0, 0.55 * during(t, from + 0.2 * n, from + 0.8 + 0.2 * n, 0.2)); return { at: [x, high(z, 'end'), z], yaw, p, badge: 1, far: 2 };
  }
  /** The duck, proud: her breast out, her head high, her wings wide, her feathers ruffled. */
  #proud(k, t) { return { pitch: -0.26 * k, neck: [0, -0.16 * k], wings: [(1.0 + 0.10 * Math.sin(t * 5)) * k, (1.0 + 0.10 * Math.sin(t * 5)) * k], flap: 0.16 * k, tail: [0.35 * k, 0], smile: 1 }; }

  /** The run: on the line with all noses level, the crouch, the stillness, and then as fast as each can. */
  #run(who, t, w, clock) {
    const r = this.R[who], { home } = r, n = ORDER.indexOf(who), { z, y } = LANES[who], { go } = w, keep = this.lens ? NEAR.run : 1, way = (s) => roll(s - go) + keep * noseInRun(who, s, go), { turns, might } = strides(who, way, t, go), low = smooth((t - w.ready) / 0.32) * (1 - smooth((t - go) / 0.25)), still = after(t, w.steady - 0.05, 0.1) * (1 - after(t, go, 0.1)), big = r.marks.tall * 0.075, small = who === 'battakh';
    let p = this.#calm(who, clock, { spot: null, smile: 0.7, wag: 0.5 * (1 - still), breath: 1 - still, neck: [mix(-0.35, 0, smooth((t - w.ready) / 0.3)), 0.42 * low], head: [mix(-0.35, 0, smooth((t - w.ready) / 0.3)), -0.30 * low, 0], hip: [-big * low, -big * 0.7 * low], pitch: 0.10 * low, brow: 0.6 * low, earL: [0, 0.3 * low, 0], earR: [0, 0.3 * low, 0], wings: small ? [0.5 * low, 0.5 * low] : [0, 0], tail: [0.35 * low, 0] });
    const ran = RUN[who](as(r.STAND, { smile: 0.85, brow: 0.3 }), home, 0, { turns: turns + [0.10, 0.62, 0.30, 0.05, 0.4][n], might }), k = smooth(might / 0.3); p = k >= 1 ? ran : blend(p, ran, k); p.spot = null;
    /* they spring off the line */ const off = during(t, go - 0.02, go + 0.55, 0.22) * (small ? 0.4 : 1); p.pitch -= 0.20 * off; p.squash = 0;
    if (who === 'gadha') { const a = thistleAt(go), e = t - a, bite = smooth((e - 0.05) / 0.45) * (1 - smooth((e - THISTLE.hold - 0.02) / 0.40)); p = as(p, { neck: [p.neck[0] - 0.12 * bite, p.neck[1] + 0.98 * bite], head: [p.head[0] - 0.2 * bite, p.head[1] + 0.42 * bite, p.head[2]], pitch: p.pitch + 0.10 * bite, chew: 1.2 * after(t, a + 0.9, 0.2) * (1 - after(t, a + 4, 0.6)), jaw: 0.5 * during(e, 0.35, 0.75, 0.15), eyes: { happy: 1, soft: 0.3 * bite } }); }
    if (small) { const e = t - tumbleAt(go), fall = smooth(e / 0.22) * (1 - smooth((e - 0.95) / 0.35)), up = during(e, 1.05, 1.75, 0.15); p = as(p, { pitch: p.pitch + 0.50 * fall, hip: [p.hip[0] - 0.105 * fall, p.hip[1]], feet: p.feet.map(([x, yy, zz, fold, toe], q) => [x * (1 + 0.8 * fall), mix(yy, 0.035, fall), mix(zz, -0.115 - 0.03 * q, fall), mix(fold, 0, fall), mix(toe, 1.25, fall)]), neck: [p.neck[0], p.neck[1] - 0.55 * fall], head: [p.head[0], p.head[1] - 0.10 * fall, p.head[2]], wings: p.wings.map((v) => mix(v, 1.25, fall)), flap: p.flap * (1 - 0.8 * fall), shake: Math.max(p.shake, 0.8 * up), eyes: { wide: 0.7 * fall } }); }
    return this.#put(who, keep * noseInRun(who, t, go), y, z, E, p, { far: small ? 1 : 2, turns, might, dust: true });
  }

  /** Through the gate at its word, then round to the child, and its ribbon as it is named again. */
  #arrive(who, t, w, clock) {
    const r = this.R[who], { home } = r, { z: z0 } = FINISH[who], to = RESTS[who], rest = restsAt(who, w.cross), a = smooth((t - w.cross - 0.35) / (rest - w.cross - 0.25)), z = mix(z0, to.z, a), yaw = mix(E, to.yaw, smooth((t - w.cross - 0.5) / (rest - w.cross - 0.4))), nose = noseAtGate(who, t, w.cross), way = (s) => noseAtGate(who, s, w.cross) + 0.7 * Math.abs(mix(z0, to.z, smooth((s - w.cross - 0.35) / (rest - w.cross - 0.25))) - z0), { turns, might } = strides(who, way, Math.min(t, rest + 0.1), -1.5), small = who === 'battakh';
    const calmer = this.#calm(who, clock, { smile: 0.95, neck: [-yaw * 0.30 * a, -0.05], head: [-yaw * 0.38 * a, 0.03 + 0.03 * Math.sin(clock), 0.05 * Math.sin(clock * 0.7)] }), ran = RUN[who](as(r.STAND, { smile: 0.95, brow: 0.3, neck: [-yaw * 0.30 * a, 0], head: [-yaw * 0.35 * a, 0, 0] }), home, 0, { turns: turns + 0.2, might: Math.max(might, small ? 0.5 * smooth(might * 4) : 0) }), k = smooth(might / 0.28); let p = k >= 1 ? ran : blend(calmer, ran, k); p.spot = a > 0.4 ? 'child' : null;
    if (small) { /* wings wide over the line; then she shakes her feathers, and stands there as proud as can be */ const line = during(t, w.cross - 0.35, w.cross + 0.75, 0.25), s = w.name + 0.55, shakes = during(t, s, s + 0.9, 0.18), k = Math.max(0.45 * after(t, rest, 0.4), during(t, s + 0.8, 99, 0.35)); p = as(p, { ...this.#proud(k, t), neck: [p.neck[0] * (1 - 0.5 * k), p.neck[1] - 0.16 * k] }); p.wings = p.wings.map((v) => Math.max(v, 1.15 * line, 0.35 * shakes)); p.flap = Math.max(p.flap, 0.45 * line); p.shake = Math.max(p.shake ?? 0, shakes); }
    const joy = (t - Math.max(rest, w.name + (small ? 2.2 : 0.80))) / 0.85; p = small ? hop(p, home, joy, 0.12, 1.1) : leap(p, home, joy, { high: 0.13 * r.k + 0.04, kick: 0.2 }); return this.#put(who, nose, 0, z, yaw, p, { far: 0.5, turns, might, dust: true, badge: after(t, w.name - 0.12, 0.05), hero: true, fresh: t - w.cross });
  }
  /** Who is in already stands on the grass behind the track, in order, and looks on. */
  #row(who, n, now, t, w, clock) { const r = this.R[who], small = who === 'battakh', glad = (t - w.cross - 0.25 - 0.12 * n) / 0.8; let p = this.#calm(who, clock, { smile: 0.8, neck: [-0.10, 0], head: [-0.12, 0.02, 0.04 * Math.sin(clock * 0.7 + n)] }); p = small ? p : leap(p, r.home, glad, { high: 0.10, kick: 0.1 }); const [x, z] = this.lens ? afar(VIEWS[now + 2], now > 1 ? NEAR.row[n] : NEAR.alone) : [ROW.at[n] * -ROW.z[n], ROW.z[n]]; return { at: [x, high(z, 'end'), z], yaw: ROW.yaw[n], p, badge: 1, far: 2 }; }

  /** The two children. */
  people(i, t, lang, clock) {
    const w = this.at(i, lang), P = this.kids.P, half = { half: 0.062, foot: 0.15 }, still = (x, z, yaw) => new Chaal([x, z, yaw], [], half).at(0), g = calm(1, clock, still(0, 0, 0)), v = calm(2, clock, still(0, 0, 0)), out = { gauri: g, veeru: v, flag: null, near: true }, grip = (p, at, along, palm) => ({ at, along, palm, elbow: [-0.8, -1, -0.1], hand: HANDS.grasp }); void grip;
    if (this.play && t >= this.play.E) return this.#watch(i, t, out, still); if (i === 0) {
      g.way = still(-2.45, -3.55, 0.42); v.way = still(2.50, -3.55, -0.42); if (this.lens) { g.way = still(...this.#near(0, NEAR.hosts[0])); v.way = still(...this.#near(0, NEAR.hosts[1])); } g.face.smile = v.face.smile = 1; const hi = 1 - after(t, 2.1, 0.5); g.arms[0] = [[after(t, 0.0, 0.25) * hi, () => HAATH.wave(P.gauri, 0, t)]]; v.arms[0] = [[after(t, 0.15, 0.3) * hi, () => HAATH.wave(P.veeru, 0, t + 0.2)]]; v.face.laugh = 0.22 + 0.5 * hi;
      /* she lifts the flag as the race is named; he shows the five */ g.arms[1] = [[1, () => this.#flagArm(P.gauri, mix(0.15, 1, during(t, w.race - 0.1, w.race + 1.7, 0.4)), 0)]]; out.flag = 'gauri'; v.arms[1] = [[during(t, w.five - 0.2, w.five + 2.2, 0.35), () => HAATH.show(P.veeru, 1, P.veeru.toOwn([0.2, 0.9, -4.6]))]]; v.gaze = { mixed: ['child', [0.4, 1.0, -4.8], during(t, w.five - 0.3, w.five + 2.0, 0.3)] }; g.gaze = { mixed: ['child', [-0.2, 1.0, -4.8], during(t, w.five, w.five + 1.8, 0.3)] }; g.face.laugh = 0.22 + 0.45 * during(t, w.race, w.race + 1.2);
    } else if (i === 1) {
      const e = Math.max(0, t - w.go), x = (this.lens ? -2.05 : -2.25) - roll(e); g.way = still(x, -3.50, 0.80); v.here = false; g.here = x > -6.2; const up = smooth((t - w.ready + 0.15) / 0.35), down = smooth((t - w.go + 0.10) / 0.24); g.arms[1] = [[1, () => this.#flagArm(P.gauri, mix(0.2, 1, up), down)]]; out.flag = g.here ? 'gauri' : null; out.fall = down; g.gaze = { mixed: [[1.2, 0.9, -5], 'child', 1 - up] }; g.face.smile = 0.95; g.face.oh = 0.55 * during(t, w.go - 0.05, w.go + 0.6, 0.12); g.lean = 0.16 * down; g.twist = 0.12 * down; g.face.laugh = 0.7 * after(t, w.go + 0.6, 0.2);
    } else if (i <= 6) {
      const who = ORDER[i - 2], b = this.R[who], spot = this.badge?.[who] ?? [0.6, 0.9, -4], rest = restsAt(who, w.cross), size = BADGE[who].size; /* he waits a step aside, and comes up to the one who is in */ const end = this.#beside(who), wait = who === 'battakh' ? [0.0, -3.7] : i < 4 ? [end[0] + 0.24, end[1] - 0.02] : [GATE.x + FINISH[who].room + 0.95, RESTS[who].z + 0.10], from = who === 'battakh' ? w.cross + 0.2 : Math.min(w.name - 0.75, Math.max(w.cross + 0.6, rest - 0.9)); v.way = new Chaal([wait[0], wait[1], -0.55], [{ from, to: Math.max(from + 0.45, w.name - 0.22), at: [end[0], end[1], -1.02], n: 2, high: 0.05 }, { from: w.name + 0.75, to: w.name + 1.35, at: [end[0] + (who === 'battakh' ? 0.02 : 0.34), end[1] + (who === 'battakh' ? -0.05 : 0.05), -0.62], n: 2, high: 0.04 }], half).at(t); void b; void size;
      const give = smooth((t - w.name + 0.55) / 0.42) * (1 - smooth((t - w.name - 0.22) / 0.4)), clap = after(t, w.name + 0.55, 0.3); v.gaze = { mixed: [{ mixed: [[GATE.x, 0.9, -4.6], [spot[0], spot[1] + 0.35, spot[2]], smooth((t - w.cross) / 0.9)] }, 'child', clap] }; v.face.smile = 1; v.face.laugh = 0.26 + 0.55 * Math.max(during(t, w.cross - 0.1, w.cross + 0.8, 0.2), clap * (1 - after(t, w.name + 2.4, 0.5))); v.bow = 0.16 * give + (who === 'battakh' ? 0.75 : who === 'bakri' ? 0.18 : 0) * give; v.lean = 0.08 * give; if (who === 'battakh') v.sink = 0.13 * give;
      const hold = () => { const { S, s, L, front } = this.#facts(P.veeru, 1); return { at: [S[0] + s * 0.22 * L, S[1] - (who === 'battakh' ? 0.95 : 0.52) * L, front + 0.44 * L], along: [-s * 0.25, 0.75, 0.62], palm: [-s * 0.25, -0.35, 0.9], elbow: [s * 0.7, -1, -0.1], hand: HANDS.pinch }; }; v.arms[1] = [[1 - after(t, w.name + 0.05, 0.35), hold], [give, () => ({ room: true, at: [spot[0] + 0.090, spot[1] - 0.02, spot[2] + 0.035], along: [-0.86, 0.22, -0.30], palm: [-0.35, 0, -1], elbow: [-0.6, -1, 0], hand: HANDS.pinch })], [clap, () => this.#joy(P.veeru, 1, t)]]; v.arms[0] = [[clap, () => this.#joy(P.veeru, 0, t)]]; out.gives = after(t, w.name - 0.12, 0.10); v.sway = [0, 0];
      const cheer = during(t, w.cross - 0.35, w.cross + 2.2, 0.25); g.arms[1] = [[1, () => this.#flagArm(P.gauri, mix(0.35, 1, cheer), 0.35 * cheer * (0.5 + 0.5 * Math.sin(t * 9)))]]; out.flag = 'gauri'; g.gaze = { mixed: ['child', [GATE.x + 1.2, 1, -4.6], 0.9] }; g.face.smile = 1; g.face.laugh = 0.26 + 0.55 * cheer; /* both jump for joy as it comes in: she beside him, as long as there is room */ g.here = i < 4 || i === 6; g.way = up(i === 6 ? still(...(this.lens ? afar(VIEWS[6], NEAR.glad) : [2.10, -4.2]), -0.75) : still(end[0] + 1.12, end[1] + 0.02, -0.55), 0, t - w.cross - 0.02, i === 6 ? 6 : 3); if (!g.here || i === 6) out.flag = null; if (i === 6) { out.nearG = false; const all = Math.max(cheer, after(t, w.name + 0.5, 0.4)); for (const h of [0, 1]) g.arms[h] = [[all, () => this.#joy(P.gauri, h, t)]]; g.face.laugh = 0.26 + 0.5 * all; g.gaze = { mixed: [[spot[0], 0.5, spot[2]], 'child', after(t, w.name + 2.2, 0.5)] }; } v.way = up(v.way, 0, t - w.name - 0.95, 2);
    } else { const nine = i === 8; out.nearG = out.nearV = false; const glad = nine ? after(t, w.well, 0.3) : Math.max(during(t, w.first, w.first + 1.1, 0.25), during(t, w.last, w.last + 1.1, 0.25), after(t, w.first2, 0.3)); g.way = nine ? still(-2.38, -4.45, 0.55) : still(-0.95, -4.3, 0.40); v.way = nine ? still(-1.85, -4.95, 0.52) : still(4.0, -4.15, -0.42); if (this.lens) { const two = nine ? NEAR.stand : NEAR.beside; g.way = still(...this.#near(i, two[0])); v.way = still(...this.#near(i, two[1])); } if (nine) { g.way = up(g.way, 0, t - w.well, 3); v.way = up(v.way, 0, t - w.well - 0.1, 3); } out.flag = 'gauri'; g.arms[1] = [[1, () => this.#flagArm(P.gauri, 0.5 + 0.5 * glad, 0.3 * glad * (0.5 + 0.5 * Math.sin(t * 9)))]]; v.arms[0] = [[glad, () => this.#joy(P.veeru, 0, t)]]; v.arms[1] = [[glad, () => this.#joy(P.veeru, 1, t)]]; v.face.smile = g.face.smile = 1; v.face.laugh = g.face.laugh = 0.26 + 0.5 * glad; const k = nine ? Math.max(0, w.each.filter((q) => q < t).length - 1) : t < w.last ? 0 : 4, end = this.lens ? this.#near(7, NEAR.ends[k]) : ENDS[k], S = this.steps[k], to = nine ? [S[0], S[2] + 0.6, S[1]] : [end[0], k ? 0.4 : 1.2, end[1]]; v.gaze = g.gaze = { mixed: [to, 'child', nine ? after(t, w.well - 0.2, 0.3) : after(t, w.first2, 0.3)] }; }
    return out;
  }
  /** While something is asked they stand under the gate and wonder; when it is found they jump for joy. */
  #watch(i, t, out, still) { const g = this.play, P = this.kids.P, joy = after(t, g.W + 0.1, 0.3), at = (px, z) => ((px - 640) / (429 * (i === 8 ? ASKING9.zoom : ASKING.zoom))) * -z + ASKING.at[0], { gauri: a, veeru: b } = out; const view = i === 8 ? ASKING9 : ASKING, [A, B] = this.lens ? NEAR.watch.map((q) => afar(view, q)) : [[at(105, -4.9), -4.9], [at(215, -5.2), -5.2]]; a.way = up(still(...A, 0.55), 0, t - g.W - 0.2, 4); b.way = up(still(...B, 0.45), 0, t - g.W - 0.35, 4); out.nearG = out.nearV = false; out.flag = 'gauri'; a.arms[1] = [[1, () => this.#flagArm(P.gauri, 0.15 + 0.85 * joy, 0.3 * joy * (0.5 + 0.5 * Math.sin(t * 9)))]]; for (const h of [0, 1]) b.arms[h] = [[joy, () => this.#joy(P.veeru, h, t)]]; const look = [ASKING.at[0] + 0.6 + 1.6 * Math.sin(t * 0.7), 1.0, -5.5]; a.gaze = b.gaze = { mixed: [look, 'child', Math.max(joy, 0.5 + 0.5 * Math.sin(t * 0.9) > 0.6 ? 1 : 0)] }; for (const f of [a.face, b.face]) { f.smile = 1; f.laugh = 0.24 + 0.55 * joy; } return out; }
  #facts(p, i) { const { arms, up, fore } = p.info, S = arms[i].shoulder; return { S, s: i ? -1 : 1, L: up + fore, front: 0.09 }; }
  /** Both arms up beside the head, never before the face; they wave a little. */
  #joy(p, i, t) { const { S, s, L } = this.#facts(p, i), w = Math.sin(t * 7 + i * 1.2); return { at: [S[0] + s * (0.46 + 0.05 * w) * L, S[1] + 0.72 * L, S[2] + 0.12 * L], along: [s * (0.30 + 0.16 * w), 1, 0.12], palm: [-s * 0.2, 0, 1], elbow: [s, -0.5, -0.1], hand: HANDS.open, lift: 0.04 * L }; }
  /** Where the boy stands to pin the ribbon on: beside the breast, on the child's right. */
  #beside(who) { const l = NOSE[who] ??= this.R[who].marks.nose[2], b = BADGE[who].at, s = SIZE[who], { z, yaw } = RESTS[who], x = GATE.x + FINISH[who].room - Math.sin(yaw) * (l - b[2]) * s, zz = z + Math.cos(yaw) * b[2] * s; return [x + (who === 'battakh' ? 0.46 : who === 'oont' ? 0.37 : 0.44), zz + (who === 'battakh' ? -0.02 : 0.06)]; }
  /** Her arm with the flag: `up` 0 at her side to 1 high in the air; `down` 1: swept down before her. */
  #flagArm(p, up, down) {
    const { S, s, L, front } = this.#facts(p, 1), low = { at: [S[0] + s * 0.22 * L, S[1] - 0.62 * L, 0.34 * L], along: [s * 0.15, 0.10, 1], palm: [-s, 0.05, 0.1] }, high = { at: [S[0] + s * 0.20 * L, S[1] + 0.80 * L, 0.20 * L], along: [s * 0.25, 0.55, 0.85], palm: [-s, 0.2, 0.15] }, swept = { at: [S[0] + s * 0.30 * L, S[1] - 0.42 * L, front + 0.62 * L], along: [s * 0.2, -0.75, 0.75], palm: [-s, -0.1, 0.1] }, a = blend(blend(low, high, up), swept, down); return { ...a, elbow: [s * 0.9, -0.6, -0.2], hand: HANDS.grasp, lift: 0.05 * L * up * (1 - down) };
  }
}
void TAU; void clamp01; void turning; void some;
