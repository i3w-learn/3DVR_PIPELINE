/**
 * What everybody does in steps 6 to 10 of "The Hare and the Tortoise" (pagdandi.js): on
 * tiptoe past the sleeper and over the bridge; the foot on the line and the garland round his neck; too late; the
 * winner, whom all cheer and to whom the hare himself brings a flower; and home together, at one pace.
 *
 * As in pagdandi-acts.js each act lies on the second its word is spoken. `c.push`: how far the child's cheering
 * has just carried the tortoise (never less than nothing: without it he is there on his word all the same), `c.cheer` how glad that makes the public.
 */
import { Run, acts, level, asleep, crouch, goal, over, rest, shuffle, snail, stand, talk, EASY, QUIET, LEFT, RIGHT } from './pagdandi-acts.js';
import { Friends, STILL } from './pagdandi-friends.js';
import { SIZE, amble, bound } from './pagdandi-hare.js';
import { PACE, stroll } from './pagdandi-tort.js';
import { BED, G, LANE, land, tread } from './pagdandi-land.js';
import { LOG, lineX, seat } from './pagdandi-party.js';
import { hang } from './pagdandi-things.js';
import { after, blend, clamp01, during, mix, smooth, track } from './pagdandi-stuff.js';

const PI = Math.PI;
/** A pebble lies in his way; he goes round it. */
export const PEBBLE = 2.25;
/** Where he comes off the bridge; where he is when his foot is on the line; where he stands as the winner; where the hare brakes; where he stands when he gives the flower. */
const OFF = 4.38, NEAR = LANE.tort + 0.277, TOUCHES = lineX(NEAR) + 0.02 - 0.42, STOP = [4.92, LANE.hare], GIVES = [5.12, -2.98];
/** On his way at a pace that changes. `speeds`: [second, metres a second] in turn. */
class Walk extends Run {
  constructor(x0, speeds, { z = LANE.tort, s0 = 0, way = 1, push = 0, round = false } = {}) { let long = 0; const sums = [0]; for (let i = 1; i < speeds.length; i += 1) { long += ((speeds[i][1] + speeds[i - 1][1]) / 2) * (speeds[i][0] - speeds[i - 1][0]); sums.push(long); } super(x0, x0 + way * long, speeds[0][0], speeds.at(-1)[0], { z, s0 }); Object.assign(this, { speeds, sums, push, round }); }
  base(t) { const { speeds: v, sums } = this; if (t <= v[0][0]) return 0; for (let i = 1; i < v.length; i += 1) if (t < v[i][0]) { const [a, p] = v[i - 1], [b, q] = v[i], d = t - a; return sums[i - 1] + p * d + ((q - p) * d * d) / (2 * (b - a)); } return sums.at(-1); }
  s(t) { return this.base(t) + this.push; }
  when(s) { let lo = this.from, hi = this.to; for (let i = 0; i < 22; i += 1) { const m = (lo + hi) / 2; if (this.base(m) < s) lo = m; else hi = m; } return hi; }
  at(t) { return this.z + this.aside(this.x(t)); }
  aside(x) { return this.round ? 0.17 * Math.exp(-(((x - PEBBLE) / 0.42) ** 2)) : 0; }
  tort(t, k = 1) { const p = super.tort(t, k); if (this.round) { const dz = (this.aside(p.x + 0.05) - this.aside(p.x - 0.05)) / 0.1; p.yaw = Math.atan2(1, dz); } return p; }
}
/** On tiptoe: up on his toes, each foot lifted high, his neck long and low. */
const tiptoe = (p, k) => { if (k <= 0) return p; const f = ([x, y, z, tip]) => [x, y * (1 + 1.2 * k), z, tip * (1 - 0.4 * k) + 0.55 * k * (1 - clamp01(y * 30))]; return { ...p, armL: f(p.armL), armR: f(p.armR), legL: f(p.legL), legR: f(p.legR), up: p.up + 0.05 * k, neck: [mix(p.neck[0], 0.9, k), mix(p.neck[1], 0.35, k)] }; };
const face = (p, to, k, most = 0.95) => { const at = [p.x + 0.6 * Math.sin(p.yaw), p.y + 0.56, p.z + 0.6 * Math.cos(p.yaw)], dx = to[0] - at[0], dz = to[2] - at[2], w = Math.atan2(dx, dz) - p.yaw, yaw = Math.max(-most, Math.min(most, Math.atan2(Math.sin(w), Math.cos(w)))), down = Math.max(-0.5, Math.min(0.5, -Math.atan2(to[1] - at[1], Math.hypot(dx, dz)))); return { ...p, head: [mix(p.head[0], yaw, k), mix(p.head[1], down, k), p.head[2]], look: blend(p.look, to, k) }; };
const GLAD = { lid: 1, happy: 1, soft: 0.4 }, sleeps = (t) => ({ gone: 60, raked: 1, stir: 0, petal: 1, hare: asleep(t, 1) });

/* ------------------------------------------------------------- the public -- */

const own = (more) => { const p = { ...STILL, ...more }; p.eyes = { ...STILL.eyes, ...(more.eyes ?? {}) }; return p; };
/** Where each of them is at the finish: two frogs by the brook, the others on the old log, the mynah on the garland. */
export const BIRD = 0.6;
const PLACES = { hedgehog: [5.42, LOG.z + 0.03, 0.1], squirrel0: [6.62, LOG.z + 0.03, -0.35], squirrel1: [7.72, LOG.z + 0.03, -0.45], frog: [8.12, LOG.z + 0.05, -0.55] }, LATE = { frog: 0.6, hedgehog: 0.2, squirrel0: 0.08, squirrel1: 0.3, mynah: 0.15 };
/** All of them. `to`: what they look at; `cheer(n)`: 0 to 1 how much friend `n` cheers; `hush`: holding their breath. */
function crowd(t, { to, cheer = () => 0, hush = 0, bird = null }) {
  const all = {}; for (const [n, [x, z, yaw]] of Object.entries(PLACES)) { const k = cheer(LATE[n], n), hush1 = hush * (1 - k), on = x > LOG.x0 && z < -4.3; let hop = 0; if (n.startsWith('frog')) { const q = (t * 1.05 + LATE[n] * 1.4) % 1; hop = k * 0.3 * Math.max(0, Math.sin((Math.min(q, 0.55) / 0.55) * PI)); } else if (n === 'hedgehog') hop = 0.05 * k * Math.abs(Math.sin(t * 8)); else hop = 0.1 * k * Math.abs(Math.sin(t * 7 + LATE[n] * 9)); all[n] = Friends.facing(own({ x, z, y: on ? seat(x) : land(x, z), yaw, glad: k, hush: hush1, hop, beat: t + LATE[n] * 3, jaw: 0.5 * k * (0.6 + 0.4 * Math.sin(t * 9 + LATE[n] * 8)), eyes: { lid: k > 0.02 ? smooth(k * 1.6 - 0.4) * (0.5 + 0.5 * smooth(Math.sin(t * 1.3 + LATE[n] * 9) * 3 + 1.6)) : 0, happy: 1, wide: 0.6 * hush1 } }), to); if (k > 0) all[n].eyes.lid = Math.min(1, all[n].eyes.lid); }
  const p = hang(BIRD), k = cheer(LATE.mynah, 'mynah'); all.mynah = Friends.facing(own({ x: p.x, y: p.y + 0.035, z: p.z + 0.01, yaw: -0.5, glad: k, beat: t, hop: 0.05 * k * Math.abs(Math.sin(t * 6)), jaw: 0.7 * k * (0.5 + 0.5 * Math.sin(t * 12)), pitch: 0.08, ...(bird ?? {}) }), bird?.to ?? to); return all;
}
/** The mynah brings the garland: from her place she flies over him, lets it go at second `drop`, and flies back. */
const brings = (t, drop) => { const p = hang(BIRD), k = after(t, drop - 0.75, 0.65) * (1 - after(t, drop + 0.5, 0.9)), q = t < drop + 0.3 ? 0 : 1, up = Math.sin(PI * k); return { x: mix(p.x, WINS - 0.17, k), y: p.y + 0.035 + mix(0, -0.42, k) + 0.12 * up, z: mix(p.z + 0.01, LANE.tort - 0.12, k), fly: smooth(k * 5), yaw: mix(-0.5, 0.15 + 0.4 * q, smooth(k * 3)), beat: t }; };
const beak = (b) => [b.x + 0.08 * Math.sin(b.yaw), b.y - 0.1, b.z + 0.22];
/** The little judge has left the stone: slowly the snail is on its way to the finish too. */
export const GONE = snail({ x: -9, y: G, z: -3.9 });
/** And there it sits at the end of the log with the others. */
const LAST = { x: 8.52, y: seat(8.52) - 0.02, z: LOG.z + 0.02, yaw: -0.7, flag: 0 };
const wait = { dust: [], prints: [], gone: 60, raked: 1, stir: 0, petal: 0 };

/* -------------------------------------------------------------- the steps -- */

/** How he goes in step 6: steadily; on tiptoe while he is beside the bed, but never standing still; and on to the bridge. */
export const steadily = (at, length, push = 0) => { const P = at.past, v = 0.235, tip = 0.17, a = P - 2.3, b = P + 1.5, d = 0.5; const before = v * a + ((v + tip) / 2) * d + tip * (P - a - d), x0 = 0.24 - before, to = 0.24 + tip * (b - P), left = OFF - to, w = (left - (tip * d) / 2) / (length - b - d / 2); return new Walk(x0, [[0, v], [a, v], [a + d, tip], [b, tip], [b + d, w], [length + 3, w]], { push, round: true, s0: 0.05 }); };
/** And in step 7: his near forefoot comes down on the line on the word. */
export const arriving = (at, push = 0) => { const T = at.reach, long = TOUCHES - OFF, v = long / T, s0 = (((0.25 * PACE - long) % PACE) + PACE) % PACE; return new Walk(OFF, [[0, v], [T, v], [T + 0.3, 0], [T + 2.5, 0], [T + 2.8, 0.27], [T + 4.6, 0.27], [T + 4.9, 0]], { s0, push: push * (1 - after(T, T, 1)) }); };
const WINS = TOUCHES + 0.65;
/** How he runs in step 8: first his legs go and the leaves fly, then he does. */
export const racing = (at) => { const spin = Math.max(0.22, at.late - at.ran - 1.75); return { spin, w: new Run(BED.x + 0.1, STOP[0], at.ran + spin, at.late + 0.25, { a: 0.12, b: 0.34, z: BED.z + 0.04, z1: STOP[1], turn: 3.4, s0: 0.5, leap: [1.75, 0.62, 0.3] }) }; };
const HOME10 = { tort: 4.66, hare: 3.0 }, AWAY = 4.34;

Object.assign(acts, {
  /** He does not stop: past the bed on tiptoe, a look at the sleeper, a look at us; and on, round a pebble, to the bridge. The squirrels hold their breath. */
  steady(t, c) {
    const { at, child, cheer = 0 } = c, P = at.past, w = steadily(at, c.length, c.push), quietly = during(t, P - 2.4, P + 2.0, 0.6); let tort = tiptoe(w.tort(t), quietly); const bed = [BED.x - 0.4, 1.12, BED.z];
    tort = face(tort, bed, during(t, P - 1.9, P + 0.75, 0.55), 0.5); tort = face(tort, child, during(t, P + 0.55, P + 1.95, 0.45), 0.85); tort = face(tort, child, during(t, P + 5.2, P + 6.6, 0.5), 0.85); tort.smile = 0.45 + 0.5 * during(t, P + 0.6, P + 2, 0.3); tort.eyes = { ...tort.eyes, wide: 0.55 * during(t, P - 1.9, P + 0.5, 0.3), lid: during(t, P + 1.15, P + 1.8, 0.14), happy: 1 };
    // Just as he is beside him the sleeper snorts and his foot kicks. Then he sleeps on.
    const s = sleeps(t + 16), k = during(t, P - 0.75, P + 0.1, 0.16), q = Math.sin((t - P) * 24) * k; s.hare = { ...s.hare, puff: s.hare.puff + 2 * k, jaw: s.hare.jaw + 0.4 * k, earR: [s.hare.earR[0] - 0.35 * k + 0.14 * q, s.hare.earR[1] + 0.2 * k, s.hare.earR[2]], footL: [s.hare.footL[0], s.hare.footL[1] + 0.03 * Math.abs(q), s.hare.footL[2] + 0.05 * q, 0] };
    const see = [tort.x + 0.45, tort.y + 0.55, tort.z], hush = during(t, P - 3.1, P + 1.5, 0.35), jump = during(t, P - 0.65, P - 0.25, 0.12), glad = Math.max(cheer, 0.9 * during(t, P + 2.0, P + 3.6, 0.3), 0.45 * after(t, P + 5, 0.8)); const come = clamp01((t - 0.5) / 1.1), x1 = mix(3.0, 1.98, smooth(come)), friend = (x, z, yaw, d, more = {}) => Friends.facing(own({ x, z, y: land(x, z), yaw, hush: hush * (1 - glad), glad, hop: 0.1 * glad * Math.abs(Math.sin(t * 7 + d)) + 0.07 * jump, beat: t + d, jaw: 0.25 * glad, eyes: { wide: 0.7 * hush, lid: glad > 0.4 ? smooth(glad * 2 - 0.8) : 0, happy: 1 }, ...more }), t < P + 4.5 ? see : see);
    const walking = Math.sin(come * PI) > 0.02 ? 0.16 * Math.abs(Math.sin(come * PI * 3)) : 0, s1 = friend(x1, -4.2, mix(LEFT, -0.45, after(t, 1.3, 0.5)), 1.1); s1.hop += walking;
    return { ...s, tort, snail: GONE, dust: [], prints: [w], crowd: { squirrel0: friend(ASKS[0], ASKS[1], 0.45, 0), squirrel1: s1 }, brow: [t, P + 4] };
  },

  /** On and on, off the bridge; on the word his foot is on the line; the mynah lets the garland fall round his neck. */
  finish(t, c) {
    const { at, child, cheer = 0 } = c, T = at.reach, w = arriving(at, c.push * (1 - after(t, T - 1.1, 0.7))), stop = w.to, drop = T + 1.0; let tort = w.tort(t); tort.smile = 0.6; tort = face(tort, child, during(t, 0.5, 1.6, 0.4), 0.8);
    if (t > T) { const still = rest({ smile: 0.8 }, w.x(t), LANE.tort, RIGHT, goal(w.x(t))); tort = blend(tort, { ...still, armR: tort.armR }, after(t, T + 0.05, 0.4) * (1 - after(t, T + 2.5, 0.45))); }
    // He looks at his foot, up to the garland; it comes; he is so glad that he shuts his eyes.
    const up = during(t, T + 0.5, drop + 0.42, 0.35), foot = during(t, T - 0.5, T + 0.6, 0.35); tort = over(tort, { neck: [0.1, 1.5], head: [tort.head[0] + 0.25, -0.42, 0], look: [w.x(t) + 0.55, 1.9, LANE.tort + 0.1], eyes: { wide: 0.5 } }, up); tort = over(tort, { head: [0.3, 0.3, 0], neck: [0.5, -0.2] }, foot * (1 - up)); const hit = during(t, drop + 0.4, drop + 0.75, 0.12); tort.neck = [tort.neck[0], tort.neck[1] - 0.8 * hit]; tort.up -= 0.012 * hit; const joy = during(t, drop + 0.65, T + 2.7, 0.25); tort = over(face(tort, child, joy, 0.9), { eyes: GLAD, smile: 1, jaw: 0.4 }, joy);
    if (t > stop - 0.1) { const turn = after(t, stop, 1.0), there = rest({ smile: 0.85 }, w.x1, LANE.tort, mix(RIGHT, 0.6, turn), child); tort = blend(tort, { ...there, ...shuffle(t, stop, stop + 1.0) }, after(t, stop - 0.1, 0.4)); tort.x = w.x(t); }
    const bird = brings(t, drop), see = [tort.x + 0.45, tort.y + 0.6, tort.z], glad = (d) => Math.max(cheer, during(t, T + 0.15 + d, T + 3.6 + d, 0.3), 0.25 * after(t, T + 3.6, 1));
    return { ...sleeps(t + 27), tort, snail: GONE, dust: [], prints: [w], crowd: crowd(t, { to: see, cheer: glad, hush: during(t, 0.2, T + 0.3, 0.4), bird: { ...bird, jaw: during(t, drop - 0.06, drop + 0.5, 0.08), to: t < drop + 0.6 ? [WINS, 1.0, LANE.tort + 1.4] : child, glad: t < drop + 1.4 ? 0 : glad(0.15) } }), ring: (t - drop) / 0.36, beak: beak(bird), shower: [t - T - 0.3, 3.4], brow: [t, 0, T] };
  },

  /** He starts up, a petal flies off his nose; the sun is low! His legs go before he does; and he brakes in a cloud of dust before the line. Too late. */
  late(t, c) {
    const { at, child } = c, { woke, ran, late } = at, { w, spin } = racing(at), tortAt = [WINS + 0.3, 1.0, LANE.tort + 0.45]; const bed = asleep(t, 1 - after(t, woke - 0.05, 0.2)), y0 = bed.y;
    const up = stand({ ...EASY, hip: 0.27, pitch: 0.24, bend: 0.04, earL: [-0.1, 0.05, 0], earR: [-0.1, 0.07, 0], eyes: { wide: 1 }, jaw: 0.6, smile: -0.4 }, BED.x + 0.08, BED.z, -0.8, child), there = stand({ ...EASY, hip: 0.29, pitch: 0.26, bend: 0.02, earL: [-0.12, 0.04, 0], earR: [-0.08, 0.04, 0], eyes: { wide: 1 }, jaw: 0.75, smile: -0.4, handL: [0.1, 0.8, 0.2, 1], handR: [-0.1, 0.78, 0.2, 1], palmL: [-0.2, 0, 0], palmR: [-0.2, 0, 0] }, BED.x + 0.08, BED.z, 0.95, [5.2, 1.1, -1.6]); up.y = there.y = y0;
    let hare = blend(bed, up, after(t, woke - 0.05, 0.26)); hare.y = y0 + 0.16 * Math.sin(PI * clamp01((t - woke + 0.05) / 0.3)); hare = blend(hare, there, after(t, Math.min(woke + 0.42, ran - 0.75), 0.3)); if (t > woke - 0.05 && t < ran) hare.eyes = { lid: 1 - after(t, woke - 0.05, 0.1), happy: 0, wide: after(t, woke, 0.12), soft: 0 }; const coil = crouch(t, 1); Object.assign(coil, { x: w.x0, z: w.z, y: y0 }); hare = blend(hare, coil, after(t, ran - 0.26, 0.24));
    if (t > ran) { const s = 3.6 * Math.min(t - ran, spin), p = bound((w.s0 + w.s(t) + s) / SIZE); Object.assign(p, { x: w.x(t), z: w.at(t), yaw: RIGHT, run: 1 }); p.y = mix(y0, land(p.x, p.z), after(t, w.from, 0.2)) + 0.3 * Math.cos((clamp01(Math.abs(p.x - 1.75) / 0.62) * PI) / 2) ** 2; if (Math.abs(p.x - 3.95) < 1.1) p.y = tread(p.x, p.z, 0.5); p.look = [p.x + 1.9, 1.1, p.z + 1.7]; p.eyes = { ...p.eyes, wide: 0.7 }; hare = blend(hare, p, after(t, ran, 0.2)); hare.x = p.x; hare.z = p.z; }
    // The brake: he sits back on his tail, both fore paws far before him, his ears fly forward.
    const halt = after(t, w.to - 0.42, 0.2), x = w.x(t), ground = land(x, w.at(t)); if (halt > 0) { const skid = stand({ hip: 0.19, hz: -0.2, pitch: 0.42, bend: -0.05, footL: [0.16, 0, 0.12, -0.35], footR: [-0.16, 0, 0.08, -0.35], out: [0.25, 0.25], handL: [0.12, 0.05, 0.42, 0], handR: [-0.12, 0.05, 0.46, 0], palmL: [-0.7, 0, 0], palmR: [-0.7, 0, 0], elbow: [0.3, 0.3], earL: [-0.55, 0.1, -0.3], earR: [-0.6, 0.12, -0.3], eyes: { wide: 1 }, jaw: 0.7, smile: -0.3 }, x, w.at(t), RIGHT - 0.1, tortAt, 0.8); skid.y = ground; hare = blend(hare, skid, halt); hare.x = x; }
    // He sees the winner; his ears sink; he sits down, out of breath, and looks at us. Then he nods: well done.
    const L = w.to, pant = Math.sin((t - L) * 11) * (1 - after(t, L + 3.6, 1.6)), low = { earL: [0.45, 1.25, 0.35], earR: [0.5, 1.35, 0.4] }, oh = stand({ ...EASY, earL: [0, 0.1, 0.1], earR: [0.05, 0.14, 0.1], eyes: { wide: 0.7 }, jaw: 0.45 + 0.15 * pant, puff: 0.8 * pant, smile: -0.1 }, ...STOP, 0.7, tortAt), sad = stand({ ...QUIET, ...low, puff: 0.7 * pant, jaw: 0.22 + 0.12 * pant, smile: -0.25, head: [0, 0.12, 0.08], eyes: { wide: 0.25 } }, ...STOP, 0.35, child), nods = stand({ ...QUIET, earL: [0.3, 0.6, 0.5], earR: [0.32, 0.66, 0.5], smile: 0.6, head: [0, 0.05 + 0.16 * Math.max(0, Math.sin((t - L - 6.2) * 6)) * during(t, L + 6.2, L + 7.6, 0.2), 0] }, ...STOP, 0.6, tortAt);
    if (t > L) { hare = blend(hare, oh, after(t, L + 0.12, 0.45)); hare = blend(hare, sad, after(t, L + 1.7, 0.8)); hare = blend(hare, nods, after(t, L + 5.7, 0.7)); }
    const him = [hare.x, hare.y + 0.9, hare.z]; let tort = rest({ smile: 0.6, neck: [0.2, 0.6] }, WINS, LANE.tort, 0.6, t < ran + 0.5 ? child : him, 1); tort.eyes = { ...tort.eyes, wide: 0.45, soft: 0 }; tort = face(tort, child, during(t, L + 2.2, L + 5.4, 0.6), 0.6); tort = over(tort, { eyes: GLAD, smile: 1 }, during(t, L + 6.3, L + 7.4, 0.25));
    const slide = { way: 1, dust: () => [0, 0.09, 0.18, 0.27, 0.36].map((d) => { const q = L - 0.42 + d; return [w.x(q) + 0.2, w.at(q) + 0.05, q, 1]; }) }, leaves = { way: 1, dust: () => [0, 0.16, 0.34].filter((d) => d < spin + 0.1).map((d) => [w.x0 - 0.2, w.z, ran + d, 0.7]) };
    return { ...wait, hare, tort, snail: GONE, dust: [w, slide, leaves], stir: 3.4 * during(t, ran - 0.02, ran + spin + 0.75, 0.2), petal: 1 - after(t, woke - 0.05, 0.5), crowd: crowd(t, { to: him, hush: during(t, ran - 0.3, L + 1.4, 0.4), cheer: () => 0 }), ring: 2 };
  },

  /** All cheer, each in its own way; petals come down. And the hare picks a flower and brings it to him, and claps. */
  winner(t, c) {
    const { at, child, cheer = 0 } = c, { won, cheer: C } = at, pick = C + 1.25, come = C + 2.15, give = C + 3.15, clap = C + 4.0; const turn = after(t, C + 1.7, 0.9), yaw = mix(0.6, -0.35, turn), hareAt = [GIVES[0] + 0.1, 1.15, GIVES[1] + 0.15]; let tort = rest({ smile: 0.9, neck: [0.1, 0.9] }, WINS, LANE.tort, yaw, t < C + 1.6 ? child : hareAt); tort = { ...tort, ...shuffle(t, C + 1.7, C + 2.6) };
    // The winner stands as tall as a tortoise can, and waves.
    const tall = during(t, won - 0.1, C + 1.7, 0.35), wave = during(t, won + 0.35, C + 1.5, 0.3), q = Math.sin(t * 9); tort = over(tort, { up: 0.05, pitch: -0.05, neck: [0.1, 1.5], jaw: 0.35, smile: 1, eyes: { ...GLAD, lid: during(t, won + 0.1, won + 1.3, 0.2) + during(t, C + 0.4, C + 1.5, 0.2) } }, tall); tort.armL = [tort.armL[0] + 0.1 * wave, tort.armL[1] + (0.15 + 0.05 * q) * wave, tort.armL[2] + 0.12 * wave, tort.armL[3] - 0.9 * wave]; tort.roll += -0.05 * wave; const thanks = during(t, give + 0.2, give + 1.5, 0.25); tort = over(tort, { head: [tort.head[0], tort.head[1] + 0.2, 0], eyes: GLAD, smile: 1 }, thanks); tort = face(tort, child, after(t, clap + 0.3, 0.6), 0.8);
    // Ears low he looks on; then he picks it, brings it, and claps for him.
    const him = [WINS - 0.2, 1.0, LANE.tort + 0.5], quiet = stand({ ...QUIET, earL: [0.3, 0.6, 0.5], earR: [0.32, 0.66, 0.5], smile: 0.4 }, ...STOP, 0.6, him), down = stand({ ...QUIET, hip: 0.24, pitch: 1.05, bend: 0.5, handR: [-0.16, 0.06, 0.36, 0], earL: [0.4, 0.4, 0.4], earR: [0.45, 0.45, 0.4], head: [-0.1, 0.4, 0], smile: 0.4 }, ...STOP, 0.6, null), yawG = 0.66; let hare = blend(quiet, down, during(t, pick - 0.35, pick + 0.45, 0.3));
    const hold = { handR: [-0.03, 0.78, 0.36, 1], handL: [0.07, 0.68, 0.2, 1], palmR: [-0.4, 0, 0], palmL: [0.8, 0, 0], elbow: [0.4, 0.5] }, offer = stand({ ...EASY, ...hold, handR: [-0.01, 0.76, 0.36 + 0.09 * during(t, give - 0.4, give + 0.45, 0.3), 1], earL: [0.12, 0.3, 0.3], earR: [0.16, 0.36, 0.35], smile: 0.85 }, ...GIVES, yawG, him), h = clamp01((t - come + 0.4) / 0.75); hare = blend(hare, offer, after(t, come - 0.4, 0.7)); hare.x = mix(STOP[0], GIVES[0], smooth(h)); hare.z = mix(STOP[1], GIVES[1], smooth(h)); hare.y = land(hare.x, hare.z) + 0.16 * Math.sin(PI * h);
    const b = Math.abs(Math.sin((t - clap) * 8.5)), claps = stand({ ...EASY, hip: 0.2 + 0.012 * b, handL: [0.022 + 0.1 * b, 0.76, 0.27, 1], handR: [-0.022 - 0.1 * b, 0.76, 0.27, 1], palmL: [0.1, -1.1, 0], palmR: [0.1, -1.1, 0], elbow: [0.9, 0.9], smile: 1, jaw: 0.45, earL: [0.04, 0.14 + 0.05 * b, 0.12], earR: [0.08, 0.2 + 0.05 * b, 0.2], eyes: { lid: during(t, clap + 0.35, clap + 1.6, 0.2), happy: 1 } }, ...GIVES, yawG * 0.8, child, 1); hare = blend(hare, claps, after(t, clap - 0.1, 0.4)); hare = over(hare, { earL: [0.6, 0.3, 0.3], earR: [0.66, 0.34, 0.32] }, after(t, c.length - 1.0, 0.7)); // his ears sink before the word of the next step stands there
    const glad = (d) => Math.max(cheer, during(t, C - 0.1 + d, C + 3.4 + d, 0.28), 0.45 * during(t, clap + d, c.length + 2, 0.4), 0.4 * during(t, won + d, C + d, 0.25));
    return { ...wait, hare, tort, snail: snail({ ...LAST, wave: 0.6 * during(t, C, c.length + 2, 0.4) * Math.sin(t * 8), look: him }), crowd: crowd(t, { to: t < give - 0.5 ? him : t < clap ? hareAt : child, cheer: glad }), ring: 2, shower: [t - won, 5], gift: { fall: t - won - 0.4, k: after(t, pick - 0.05, 0.22), to: after(t, give + 0.1, 0.4) } };
  },

  /** Evening: home together, at one pace, and the hare learns the slow step. */
  moral(t, c) {
    const { at, child, won = Infinity, cheer = 0 } = c, stop = 8.3, v = (WINS - HOME10.tort) / (stop - 1.35), w = new Walk(WINS, [[0.55, 0], [1.05, v], [stop - 0.35, v], [stop, 0]], { way: -1, s0: 0.1 }), x = (q) => w.x(q); void x;
    let tort = w.tort(t); tort.yaw = mix(-0.35, LEFT, after(t, 0.1, 0.9)); tort.look = [tort.x - 1.7, 0.95, LANE.tort + 1.35]; tort.smile = 0.7; if (t < 1.2) tort = blend({ ...tort, ...shuffle(t, 0.05, 1.0) }, tort, after(t, 0.7, 0.45)); const still = rest({ smile: 0.7 }, HOME10.tort, LANE.tort, LEFT + 0.35 * after(t, stop, 0.8), child); if (t > stop - 0.1) tort = blend(tort, { ...still, ...shuffle(t, stop, stop + 0.8) }, after(t, stop - 0.1, 0.5));
    // The hare a little ahead, his eyes on those feet: one, and two, and three.
    const vh = (AWAY - HOME10.hare) / (stop - 1.35), go = new Walk(AWAY, [[0.75, 0], [1.25, vh], [stop - 0.35, vh], [stop, 0]], { way: -1, z: GIVES[1] }), hops = smooth((t - 0.1) / 0.7); let hare = amble(go.s(t) / SIZE + 0.1); Object.assign(hare, { x: go.x(t) + (GIVES[0] - AWAY) * (1 - hops), z: mix(GIVES[1], -3.22, after(t, 0.1, 0.8)), yaw: mix(0.52, LEFT, after(t, 0.15, 0.95)) }); hare.y = tread(hare.x, hare.z, 0.7); level(hare, ['footL', 'footR', 'handL', 'handR'], -1, SIZE); hare.y += 0.05 * Math.sin(PI * clamp01((t - 0.1) / 0.7)); const no = during(t, at.show - 0.1, at.show + 1.25, 0.2), feet = [tort.x - 0.5, 0.5, tort.z], yes = during(t, at.never - 0.1, at.never + 1.6, 0.25); hare.look = child; hare.smile = 0.8;
    const see = (to, most) => { const dx = to[0] - hare.x + 0.4, dz = to[2] - hare.z, a = Math.atan2(dx, dz) - hare.yaw; return Math.max(-most, Math.min(most, Math.atan2(Math.sin(a), Math.cos(a)))); }; hare.head = [mix(see(feet, 1.15), see(child, 0.95), Math.max(after(t, at.show - 0.4, 0.5), 0)) + 0.34 * Math.sin((t - at.show) * 9) * no, 0.02 + 0.12 * (1 - after(t, at.show - 0.4, 0.5)) - 0.1 * yes, 0.05]; hare.eyes = { ...hare.eyes, lid: during(t, at.show, at.show + 1.0, 0.18), happy: 1, wide: 0.2 };
    const sits = stand({ ...QUIET, smile: 0.8 }, HOME10.hare, -3.22, -0.75, child); if (t > stop - 0.1) { const y = hare.y; const low = { earL: hare.earL, earR: hare.earR }; hare = over(blend(hare, sits, after(t, stop - 0.05, 0.6)), low, 1 - after(t, stop + 0.75, 0.5)); hare.y = mix(y, tread(hare.x, hare.z, 0.7), after(t, stop - 0.05, 0.6)); }
    tort = over(tort, { eyes: GLAD, smile: 1 }, during(t, at.never + 0.1, at.never + 1.3, 0.2)); const joy = during(t, won + 0.2, c.length + 3, 0.3); if (joy > 0) { hare = over(hare, { smile: 1, jaw: 0.4, eyes: { lid: during(t, won + 0.4, won + 1.9, 0.2), happy: 1 } }, joy); tort = over(tort, { neck: [0.1, 1.2], smile: 1, jaw: 0.3, eyes: { lid: during(t, won + 0.3, won + 1.8, 0.2), happy: 1 } }, joy); }
    // And last of all, the leaf held high, the snail is there as well.
    const last = snail({ ...LAST, wave: 0.7 * joy * Math.sin(t * 9), jaw: 0.5 * joy, eyes: { lid: joy * during(t, won + 0.3, won + 2.2, 0.2), happy: 1 }, look: child });
    const glad = (d) => Math.max(cheer, during(t, won + d, c.length + 3, 0.3), 0.3 * during(t, 0.6 + d, 3 + d, 0.5), 0.3 * during(t, at.never + d, at.never + 2 + d, 0.4));
    return { ...wait, hare, tort, snail: last, prints: [w], crowd: crowd(t, { to: t < at.show ? [tort.x, 1, tort.z] : child, cheer: glad }), ring: 2, shower: [t - won - 0.6, 4], gift: { k: 1, to: 1 } };
  },
});
/** Where the squirrel sits that asks about the sleeper, and how it gets there. */
export const ASKS = [-0.42, -4.3];
export const asker = (t, from, more = {}) => { const k = clamp01((t - from) / 1.2), x = mix(-2.3, ASKS[0], k), z = mix(-4.05, ASKS[1], k); return Friends.facing(own({ x, z, y: land(x, z), yaw: mix(RIGHT, 0.45, after(t, from + 1.05, 0.45)), hop: k < 1 ? 0.2 * Math.abs(Math.sin(k * PI * 3)) : 0, beat: t, hush: after(t, from + 1.5, 0.4) * (1 - after(t, from + 3.4, 0.5)), eyes: { wide: 0.2 }, ...more }), t < from + 1.3 ? [BED.x - 0.3, 1.1, BED.z] : t < from + 2.4 ? [BED.x - 0.3, 1.1, BED.z] : [0, 1.2, 4]); };
export { WINS, STOP, GIVES, HOME10, acts, stroll, talk, track, G };
