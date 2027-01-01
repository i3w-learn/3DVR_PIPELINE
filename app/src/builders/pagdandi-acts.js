/**
 * What the hare, the tortoise and the snail do in steps 1 to 5 of "The Hare and the Tortoise"
 * (pagdandi.js), each act on the second its word is spoken, in each of the four languages.
 *
 * Every act is a sum of the second of the step: `acts.hello(t, c)` gives what each of them is like then.
 * `c.at` holds the seconds of the spoken words, `c.child` where the child's eyes are in the
 * space of the set. A RUN (`Run`) says how far somebody has come at any second, and when a foot came down where, so that dust and prints lie where they should.
 */
import { SIZE, as, bound, landings } from './pagdandi-hare.js';
import { being, stroll, treads } from './pagdandi-tort.js';
import { small } from './pagdandi-snail.js';
import { towards } from './pagdandi-rig.js';
import { BED, BRIDGE, G, LANE, PERCH, land, rise, tread } from './pagdandi-land.js';
import { after, blend, clamp01, during, mix, smooth, track } from './pagdandi-stuff.js';

const PI = Math.PI, RIGHT = PI / 2, LEFT = -PI / 2;
/** The middle of what is seen in steps 1 to 3; where each stands there; where they wait for the race; where the hare stops far ahead. */
export const C = -5.1, HOME = { hare: C + 0.98, tort: C - 0.86 }, WAIT = { hare: -3.86, tort: -4.82 }, AHEAD = 0.6;
/** Where the hare stands across the path while they talk: a little nearer to us than he runs. */
const BY = -3.05, BACK = -3.46;
/** From rest to full pace within the first `a` of the time, and to rest again within the last `b`. */
const glide = (k, a = 0.2, b = 0.25) => { const x = clamp01(k), v = 1 / (1 - (a + b) / 2); return x < a ? (v * x * x) / (2 * a) : x > 1 - b ? 1 - (v * (1 - x) ** 2) / (2 * b) : v * (x - a / 2); };

/** Near the bridge each foot stands on what is under it, path or planks. `feet`: names of the feet in the pose; `way` 1 to the right; the feet of the tortoise are counted from their own places (FEET). */
const FEET = { armL: 0.335, armR: 0.335, legL: -0.275, legR: -0.275 };
export const level = (p, feet, way = 1, size = 1) => { if (Math.abs(p.x - BRIDGE.x) > 1.6) return p; for (const n of feet) { const [x, y, z, tip] = p[n]; p[n] = [x, y + (tread(p.x + way * ((FEET[n] ?? 0) + z) * size, p.z, 0.1) - p.y) / size, z, tip]; } return p; };
/** What the tortoise looks at on his way: on along the path, and a little to our side, so that we see his eye. */
const goal = (x) => [x + 1.7, 0.95, LANE.tort + 1.35];

export class Run {
  /** From `x0` to `x1` between two seconds. */
  constructor(x0, x1, from, to, { a = 0.18, b = 0.25, z = LANE.hare, z1 = z, s0 = 0, turn = 1, leap = null } = {}) { Object.assign(this, { x0, x1, from, to, a, b, z, z1, s0, turn, leap, long: Math.abs(x1 - x0), way: Math.sign(x1 - x0) }); }
  s(t) { return this.long * glide((t - this.from) / (this.to - this.from), this.a, this.b); }
  x(t) { return this.x0 + this.way * this.s(t); }
  /** How far over he is when he has come `s`: `turn` above 1, he is over early; below -1, late. */
  over(s) { const k = s / this.long, { turn } = this; return mix(this.z, this.z1, smooth(turn > 0 ? k * turn : 1 + (1 - k) * turn)); }
  at(t) { return this.over(this.s(t)); }
  /** When he has come `s` far. */
  when(s) { let lo = this.from, hi = this.to; for (let i = 0; i < 22; i += 1) { const m = (lo + hi) / 2; if (this.s(m) < s) lo = m; else hi = m; } return hi; }
  on(t) { return t > this.from && t < this.to; }
  hare(t, hard = 1) { const p = bound((this.s0 + this.s(t)) / SIZE, hard); p.x = this.x(t); p.z = this.at(t); p.y = tread(p.x, p.z, 0.5); if (this.leap) { const k = clamp01(Math.abs(p.x - this.leap[0]) / this.leap[1]); p.y += this.leap[2] * Math.cos((k * PI) / 2) ** 2; } p.yaw = this.way > 0 ? RIGHT : LEFT; p.run = 1; p.look = [p.x + this.way * 1.9, 1.1, p.z + 1.7]; return p; }
  tort(t, k = 1) { const p = stroll(this.s0 + this.s(t), k); p.x = this.x(t); p.z = this.at(t); p.y = tread(p.x, p.z, 0.7); p.yaw = this.way > 0 ? RIGHT : LEFT; p.look = goal(p.x); return level(p, ['armL', 'armR', 'legL', 'legR'], this.way); }
  /** Dust where he pushed off and landed: [x, z, when, how much]. */
  dust() { return landings(this.s0 / SIZE, (this.s0 + this.long) / SIZE).map(([s, w]) => { const g = s * SIZE - this.s0; return [this.x0 + this.way * g, this.over(g), this.when(g), w]; }); }
  prints() { return treads(this.s0, this.s0 + this.long).map(([s, side]) => { const g = s - this.s0; return [this.x0 + this.way * (g + 0.42), this.z - this.way * side * 0.277, this.when(g), side]; }); }
}

/* ------------------------------------------------------------ small acts -- */

/** The mouth of one who speaks between two seconds. */
export const talk = (t, from, to) => during(t, from, to, 0.09) * clamp01(0.42 + 0.34 * Math.sin(t * 19) + 0.3 * Math.sin(t * 11.3 + 1) + 0.12 * Math.sin(t * 31));
/** Standing on the spot at `x`, `z`, turned by `yaw`; he looks at `to` and turns his head there. */
const stand = (more, x, z, yaw, to = null, k = 1) => { const p = as({ ...more, x, z, y: land(x, z), yaw }); if (to) { const h = towards([x + 0.12 * Math.sin(yaw), p.y + SIZE * (0.5 + p.hip), z + 0.12 * Math.cos(yaw)], yaw, to, 0.75, 0.55), e = more.head ?? [0, 0, 0]; p.head = [h[0] * k + e[0], h[1] * k + e[1], e[2]]; p.look = to; } return p; };
const rest = (more, x, z, yaw, to = null, k = 1) => { const p = being({ ...more, x, z, y: rise(x, z), yaw }); if (to) { const h = towards([x + 0.6 * Math.sin(yaw), p.y + 0.56, z + 0.6 * Math.cos(yaw)], yaw, to, 0.85, 0.6), e = more.head ?? [0, 0, 0]; p.head = [h[0] * k + e[0], h[1] * k + e[1], e[2]]; p.look = to; } return p; };
/** A pose laid over another: only what `more` names, by `k`. */
const over = (p, more, k) => (k <= 0 ? p : { ...p, ...blend(Object.fromEntries(Object.keys(more).map((n) => [n, p[n]])), { ...more, ...(more.eyes ? { eyes: { ...p.eyes, ...more.eyes } } : {}) }, k) });
export { over };

// A hare stays a hare: he rears up on bent haunches with his paws hanging, he sits, he
// crouches, and it is his HEAD that turns to the child. Nothing here stands on two straight legs.
const GROUND = { palmL: [-0.1, 0, 0], palmR: [-0.1, 0, 0], elbow: [0.1, 0.1] }, HANG = { handL: [0.055, 0.66, 0.2, 1], handR: [-0.055, 0.63, 0.21, 1], palmL: [1.25, 0, 0], palmR: [1.25, 0, 0], elbow: [0.15, 0.15] };
const REAR = { hip: 0.19, hz: -0.13, pitch: 0.4, bend: 0.2, footL: [0.14, 0, 0, 0], footR: [-0.14, 0, -0.04, 0], out: [0.18, 0.18], ...HANG };
const SIT = { hip: 0.175, hz: -0.18, pitch: 0.74, bend: 0.25, footL: [0.15, 0, -0.07, 0], footR: [-0.15, 0, -0.1, 0], out: [0.2, 0.2], handL: [0.075, 0.045, 0.26, 0], handR: [-0.075, 0.045, 0.3, 0], ...GROUND };
/** Chest out, chin up, one ear tipped over: nobody is like him. */
export const PROUD = { ...REAR, hip: 0.2, pitch: 0.27, bend: 0.06, puff: 0.6, head: [0, -0.1, 0.06], smile: 0.9, earL: [0, 0.1, 0.12], earR: [0.02, 0.28, -1.25] };
const EASY = { ...REAR, smile: 0.55, earL: [0.04, 0.12, 0.12], earR: [0.1, 0.2, 0.25] }, QUIET = { ...SIT, smile: 0.5, earL: [0.06, 0.12, 0.12], earR: [0.12, 0.2, 0.25] };
/** One paw up beside his ear, clear of his face. `q` the beat of it. */
const WAVE = (q) => ({ pitch: 0.28, bend: 0.12, handR: [-0.33, 0.95 + 0.03 * Math.sin(q), 0.13, 1], palmR: [-1.2, 0, 0.2 + 0.45 * Math.sin(q)], elbow: [0.3, 1.2], smile: 1, jaw: 0.35 });
/** He laughs: sits back on his tail, eyes shut to two arcs, ears back, paws on his belly. `b` shakes. */
const laughing = (t) => { const b = Math.sin(t * 15); return { ...REAR, hip: 0.165 + 0.008 * b, hz: -0.17, pitch: 0.3 + 0.035 * b, bend: 0.03 + 0.04 * b, footL: [0.15, 0, -0.03, 0], footR: [-0.15, 0, -0.07, 0], head: [0, -0.18 + 0.05 * b, 0.1], handL: [0.07, 0.6 + 0.012 * b, 0.19, 1], handR: [-0.06, 0.56 + 0.012 * b, 0.2, 1], palmL: [0.2, 0.5, 0], palmR: [0.2, 0.5, 0], elbow: [0.6, 0.6], jaw: 0.72 + 0.28 * b, smile: 1, eyes: { lid: 1, happy: 1, soft: 0.6 }, earL: [0.5 + 0.06 * b, 0.42, 0.45], earR: [0.55 - 0.06 * b, 0.5, 0.5], puff: 0.3 * b }; };
/** Down on his fore paws, his tail up: a bow, far too deep. */
const PEEK = { hip: 0.35, hz: -0.22, pitch: 1.6, bend: 0.05, footL: [0.12, 0, -0.1, 0], footR: [-0.12, 0, -0.14, 0], out: [0.1, 0.1], handL: [0.09, 0.045, 0.26, 0], handR: [-0.09, 0.045, 0.3, 0], ...GROUND, earL: [0.75, 0.25, 0.3], earR: [0.85, 0.3, 0.35], smile: 1, tail: [0.6, 0] };
/** Behind the ribbon, coiled: haunches under him, fore paws on the line, ears back. `ready` 0 to 1: how tense he is. */
const crouch = (t, ready) => as({ x: WAIT.hare, z: LANE.hare, y: land(WAIT.hare, LANE.hare), yaw: RIGHT, hip: 0.25 - 0.04 * ready, hz: -0.24, pitch: 0.95 + 0.15 * ready, bend: 0.5 + 0.12 * ready, footL: [0.14, 0, -0.1, 0.05], footR: [-0.14, 0, -0.15, 0.1 + 0.15 * ready], out: [0.12, 0.12], handL: [0.075, 0.045, 0.25, 0], handR: [-0.075, 0.045, 0.31, 0], ...GROUND, head: [0, -0.02, 0], earL: [0.2 + 0.75 * ready, 0.1, 0.2], earR: [0.3 + 0.7 * ready, 0.12, 0.2], roll: 0.03 * ready * Math.sin(t * 17), hx: 0.012 * ready * Math.sin(t * 17), tail: [0.3 * ready, 0.35 * ready * Math.sin(t * 21)], smile: 0.8, eyes: { wide: 0.5 * ready }, look: [WAIT.hare + 2, 1.2, LANE.hare + 1.7] });
/** Asleep like a cat: haunches under him, his chin on his two paws, his face to us. `ear` 1: the near ear has sunk down along his back; the other twitches now and then. */
export function asleep(t, ear = 1) {
  const b = 0.5 + 0.5 * Math.sin(t * 1.75), q = (t + 1.2) % 4.6, flick = q < 0.7 ? Math.sin(q * 26) * Math.sin((q / 0.7) * PI) : 0;
  return as({ x: BED.x + 0.08, z: BED.z + 0.0, y: G + BED.high - 0.035, yaw: -0.98, hip: 0.17 + 0.006 * b, hz: -0.22, pitch: 1.2, bend: 0.75 - 0.03 * b, footL: [0.15, 0, -0.12, 0], footR: [-0.15, 0, -0.14, 0], out: [0.2, 0.2], handL: [0.06, 0.045, 0.34, 0], handR: [-0.06, 0.045, 0.36, 0], ...GROUND, head: [0.6, 0.1 - 0.02 * b, 0.12], earL: [mix(0.5, 0.92, ear), mix(0.3, 1.82, ear), mix(0.3, 0.05, ear)], earR: [1.0 - 0.2 * flick, -0.62 + 0.24 * flick, 0.1], turn: [2.8 * ear, 2.9], eyes: { lid: 1, happy: 0 }, smile: 0.3, jaw: 0, puff: -0.3 + 2.2 * b, nose: 1, sleep: 1, look: [0, 1, 3] });
}
const snail = (more = {}) => small({ x: PERCH.x, y: G + PERCH.high - 0.012, z: PERCH.z + 0.02, yaw: -0.35, ...more });

/* -------------------------------------------------------------- the steps -- */

export const acts = {
  /** Both come, one from each side, and bow as their names are said: he too deep, and he looks who has seen it. */
  hello(t, c) {
    const { at, child } = c, h = at.hare, k = at.tort, come = new Run(C + 3.65, HOME.hare, 0.25, 1.75, { b: 0.35, z1: BY }), walk = new Run(HOME.tort - 0.78, HOME.tort, 0, 3.4, { a: 0.02, b: 0.1, z: LANE.tort });
    let hare = stand(EASY, HOME.hare, BY, -1.0, child); const wave = during(t, 2.1, Math.min(3.5, h - 0.25), 0.25), proud = stand(PROUD, HOME.hare, BY, -1.0, child); hare = over(hare, WAVE(t * 9), wave);
    const bow = during(t, h - 0.12, h + 1.35, 0.32), up = during(t, h + 0.55, h + 1.2, 0.2); hare = over(hare, { ...PEEK, head: [hare.head[0], mix(0.7, 0.02, up), mix(0, 0.16, up)], eyes: { lid: 1 - after(t, h + 0.45, 0.12), happy: 1, wide: up } }, bow); hare = over(hare, { ...PROUD, head: proud.head }, after(t, h + 1.4, 0.45)); if (t < come.to + 0.45) hare = blend(come.hare(t), hare, after(t, come.to - 0.1, 0.5));
    const turn = after(t, walk.to, 0.8); let tort = rest({ smile: 0.4 }, HOME.tort, LANE.tort, mix(RIGHT, 0.72, turn), child); tort = { ...tort, ...shuffle(t, 3.45, 4.25) }; const nod = during(t, k - 0.1, k + 1.2, 0.35); tort = over(tort, { neck: [0.6, -1.1], head: [tort.head[0], tort.head[1] + 0.5, 0], eyes: { lid: 1, happy: 1 }, smile: 1, pitch: 0.05 }, nod);
    if (t < walk.to + 0.5) { const w = walk.tort(t); w.look = child; w.head = [w.head[0] - 0.35 * after(t, 0.8, 0.8), w.head[1], w.head[2]]; tort = t < walk.to ? w : { ...blend(w, tort, after(t, walk.to, 0.5)), yaw: tort.yaw }; }
    return { hare, tort, snail: snail({ look: child }), dust: [come], prints: [walk] };
  },

  /** Three bounds across and back round the tortoise; then he laughs, and shows how slow a tortoise is. */
  fast(t, c) {
    const { at, child } = c, end = at.laugh - 0.22, turn = 0.24, go = at.run - 0.38, half = (end - go - turn) / 2, out = new Run(HOME.hare, C - 1.86, go, go + half, { a: 0.14, b: 0.2, z: BY, z1: BACK, turn: 2.8, s0: 0.84, leap: [HOME.tort + 0.05, 0.85, 0.5] }), back = new Run(C - 1.86, HOME.hare, out.to + turn, end, { a: 0.18, b: 0.3, z: BACK, z1: BY, turn: -2.8, s0: 1.33, leap: [HOME.tort - 0.22, 1.12, 0.61] });
    const him = [HOME.tort + 0.35, 0.95, LANE.tort], ask = at.slow - 0.2, face = -1.15; let hare = stand(PROUD, HOME.hare, BY, mix(-1.0, face, after(t, end, 0.4)), child);
    hare = over(hare, { hip: 0.25, pitch: 0.2, bend: 0.02, handL: [0.05, 0.74, 0.17, 1], palmL: [0.1, -0.9, 0], earR: [0, 0.12, 0.05], eyes: { wide: 0.6 } }, during(t, at.hare - 0.05, go - 0.1, 0.2)); // He, and nobody else!
    hare = over(hare, { yaw: LEFT * 0.92, pitch: 1.12, bend: 0.6, hip: 0.21, hz: -0.24, footL: [0.14, 0, -0.1, 0.05], footR: [-0.14, 0, -0.15, 0.15], handL: [0.075, 0.045, 0.25, 0], handR: [-0.075, 0.045, 0.31, 0], ...GROUND, earL: [0.9, 0.1, 0.3], earR: [0.95, 0.12, 0.3], squash: 0.7, head: [0, 0, 0] }, after(t, out.from - 0.3, 0.26) * (1 - after(t, at.slowEnd + 1.35, 0.5))); // Down like a spring; and at the end he sits up, very proud, and waits for the question.
    const l = during(t, at.laugh - 0.08, ask + 0.1, 0.18), l2 = during(t, at.slowEnd + 0.55, at.slowEnd + 1.7, 0.2), look = stand({}, HOME.hare, BY, face, him); hare = over(hare, { ...laughing(t), head: [look.head[0] * 0.6 + 0.25, -0.16 + 0.05 * Math.sin(t * 15), 0.12] }, Math.max(l, l2));
    // "You are so slow!": down on all fours he plods on the spot, foot after foot, just like a tortoise, his neck long.
    const s = during(t, ask, at.slowEnd + 0.45, 0.24), q = (t - ask) * 4.4, a = Math.max(0, Math.sin(q)), b = Math.max(0, -Math.sin(q)); hare = over(hare, { hip: 0.29 + 0.012 * Math.cos(q * 2), hz: -0.25, pitch: 1.36, bend: 0.32, footL: [0.14, 0.07 * b, -0.08 + 0.03 * b, 0.3 * b], footR: [-0.14, 0.07 * a, -0.12 + 0.03 * a, 0.3 * a], out: [0.18, 0.18], handL: [0.1, 0.045 + 0.1 * a, 0.2 + 0.05 * a, 0], handR: [-0.1, 0.045 + 0.1 * b, 0.22 + 0.05 * b, 0], palmL: [-0.1 + 0.8 * a, 0, 0], palmR: [-0.1 + 0.8 * b, 0, 0], elbow: [0.4, 0.4], roll: 0.09 * Math.sin(q), head: [look.head[0] + 0.3, look.head[1] * 0.6 - 0.04, 0.1 * Math.sin(q)], jaw: talk(t, at.slow, at.slowEnd), smile: 0.8, look: him, earL: [1.0, 0.25, 0.3], earR: [1.05, 0.28, 0.3], eyes: { wide: 0.3, lid: 0 } }, s);
    if (t > out.from && t < end + 0.4) { const mid = blend(out.hare(out.to), { ...back.hare(back.from), yaw: RIGHT }, after(t, out.to, turn)); mid.squash = 0.6 * Math.sin(PI * clamp01((t - out.to) / turn)); mid.run = 1; const running = t < out.to ? out.hare(t) : t < back.from ? mid : back.hare(t); if (t < out.from + 0.2) hare = blend(hare, running, smooth((t - out.from) / 0.2)); else hare = t < end - 0.05 ? running : blend(running, hare, after(t, end - 0.05, 0.42)); }
    // The tortoise only turns his head, a little late, and is not cross.
    const x = (u) => (u < out.from ? HOME.hare : u < out.to ? out.x(u) : u < back.from ? C - 1.86 : back.x(Math.min(u, back.to))), eye = [x(t - 0.12), mix(1.3, 0.95, during(t, out.from, end, 0.2)), LANE.hare], see = blend(child, eye, during(t, at.hare, at.slowEnd + 1.1, 0.3)); let tort = rest({ smile: 0.35 }, HOME.tort, LANE.tort, 0.72, see); if (t > out.from - 0.3 && t < end + 0.7) { let turn = 0; for (let n = 0; n < 9; n += 1) turn += towards([HOME.tort + 0.4, 1, LANE.tort + 0.45], 0.72, [x(t - 0.06 * n), 1, LANE.hare], 0.85, 0.5)[0] / 9; const k = during(t, out.from - 0.3, end + 0.7, 0.3); tort.head = [mix(tort.head[0], turn, k), mix(tort.head[1], -0.06, k), 0]; tort.look = blend(see, [HOME.tort + 0.4 + 2 * Math.sin(0.72 + turn * 1.15), 1.05, LANE.tort + 0.45 + 2 * Math.cos(0.72 + turn * 1.15)], k); } tort = over(tort, { neck: [0.3, 0.7], head: [tort.head[0], tort.head[1] - 0.05, 0.1] }, during(t, at.laugh, at.slowEnd + 1, 0.4)); tort = over(tort, { eyes: { lid: 1, happy: 1 }, smile: 0.8 }, during(t, at.slowEnd + 0.75, at.slowEnd + 1.7, 0.2));
    return { hare, tort, snail: snail({ look: eye }), dust: [out, back], prints: [] };
  },

  /** Step, step, step: each foot comes down on its word. Then he looks up and asks; the hare laughs, and nods; and both go to the ribbon. */
  slow(t, c) {
    const { at, child } = c, [b0, b1, b2] = at.beats, x0 = HOME.tort, s = track(t, [[b0 - 0.55, 0], [b0, 0.085], [b0 + 0.18, 0.1], [b1 - 0.05, 0.225], [b1 + 0.15, 0.25], [b2, 0.375], [b2 + 0.3, 0.4]]), say = during(t, at.race - 0.45, at.raceEnd + 0.35, 0.35), ja = at.raceEnd + 0.15, off = at.raceEnd + 1.6, home = x0 + 0.4, go = new Run(home, WAIT.tort, off, 13.6, { a: 0.03, b: 0.05, z: LANE.tort, s0: 0.55 }), there = [C + 1.12, -2.98];
    // The hare: he sits down before him and watches those feet, comes to hear, laughs, nods.
    const aside = [-3.74, -3.68], gone = new Run(HOME.hare, aside[0], 0.12, 0.62, { a: 0.3, b: 0.35, z: BY, z1: aside[1] }), hop = new Run(aside[0], there[0], at.race - 0.72, at.race - 0.02, { a: 0.3, b: 0.35, z: aside[1], z1: there[1] }), him = [home + 0.62, 1.02, LANE.tort], bored = stand({ ...QUIET, earL: [0.12, 0.05, 0.1], earR: [0.2, 0.1, 0.2] }, ...aside, -0.9, [x0 + 0.6 + s, 0.8, LANE.tort]); let hare = blend(stand(PROUD, HOME.hare, BY, -1.0, child), bored, after(t, gone.from, 0.5)); hare.x = gone.x(t); hare.z = gone.at(t); hare.y = land(hare.x, hare.z) + 0.1 * Math.sin(PI * clamp01((t - gone.from) / 0.5));
    if (t > hop.from) { const near = stand({ ...QUIET, earR: [-0.3, 0.45, 0.1], earL: [0, 0.1, 0.1], eyes: { wide: 0.4 } }, ...there, -1.02, him), jump = blend(bored, near, after(t, hop.from, 0.6)); jump.x = hop.x(t); jump.z = hop.at(t); jump.y = land(jump.x, jump.z) + 0.2 * Math.sin(PI * clamp01((t - hop.from) / 0.7)); hare = jump; }
    const up = stand(EASY, ...there, -1.0, child); if (t > ja - 0.1) { hare = blend(hare, up, after(t, ja - 0.1, 0.3)); hare = over(hare, { ...laughing(t), head: [up.head[0], -0.16 + 0.05 * Math.sin(t * 15), 0.1] }, during(t, ja, ja + 1.0, 0.18)); const n = during(t, ja + 1.05, ja + 1.8, 0.15); hare = over(hare, { ...HANG, head: [-0.1, 0.12 + 0.3 * Math.sin((t - ja - 1.05) * 13), 0], smile: 1, look: him }, n); }
    // While the tortoise comes, the hare is long there: he stretches, his paws far out before him and his tail high, then sits and thumps his foot.
    const lope = new Run(there[0], WAIT.hare, off + 0.15, off + 0.65, { z: there[1], z1: LANE.hare }); if (t > lope.from) { const q = t - lope.to, tap = after(q, 2.5, 0.4), long = during(q, 0.35, 2.3, 0.5), warm = over(stand(QUIET, WAIT.hare, LANE.hare, 0.55, child), { hip: 0.36, hz: -0.22, pitch: 1.8, bend: -0.2, footL: [0.12, 0, -0.12, 0], footR: [-0.12, 0, -0.15, 0], out: [0.1, 0.1], handL: [0.09, 0.045, 0.24, 0], handR: [-0.09, 0.045, 0.3, 0], earL: [0.55, 0.28, 0.2], earR: [0.6, 0.3, 0.25], tail: [0.8, 0.2 * Math.sin(q * 9)], eyes: { lid: 1, happy: 1, soft: 0.4 }, jaw: 0.3 }, long), wait = stand({ ...QUIET, footR: [-0.15, 0.05 * Math.max(0, Math.sin(t * 11)), -0.1, -0.3 * Math.max(0, Math.sin(t * 11))] }, WAIT.hare, LANE.hare, 0.55, [go.x(t) + 0.5, 0.9, LANE.tort]), then = blend(warm, wait, tap); hare = blend(hare, then, after(t, lope.from, 0.6)); hare.x = lope.x(t); hare.z = lope.at(t); hare.y = land(hare.x, hare.z) + 0.07 * Math.sin(PI * clamp01((t - lope.from) / 0.5)); }
    hare = blend(hare, crouch(t, 0), after(t, 13.0, 0.8));
    const walk = { ...stroll(s + 0.15), x: x0 + s, z: LANE.tort, y: rise(x0 + s, LANE.tort), yaw: RIGHT, look: goal(x0 + s) }, still = rest({ smile: 0.4 }, x0, LANE.tort, mix(0.72, RIGHT, after(t, 0, b0 - 0.6)), blend(child, goal(x0), after(t, 0.1, 0.6))); let tort = t < b0 - 0.55 ? { ...still, ...shuffle(t, 0, b0 - 0.55) } : blend({ ...still, x: x0 + s }, walk, after(t, b0 - 0.55, 0.25)); tort.neck = [tort.neck[0], 0.35]; tort.eyes = { ...tort.eyes, wide: 0.1 };
    const ask = towards([home + 0.55, 1.02, LANE.tort], RIGHT, [there[0], 1.42, there[1] + 0.12], 0.6, 0.6); tort = over(tort, { neck: [0.35, 1.5], head: [ask[0] - 0.1, ask[1] + 0.05 * Math.sin(t * 7) * say, 0.04], jaw: talk(t, at.race - 0.05, at.raceEnd), smile: 0.8, look: [there[0], 1.4, there[1]], eyes: { wide: 0.25 } }, Math.max(say, during(t, at.race, off - 0.1, 0.4) * 0.9)); if (t > off - 0.05) { const w = go.tort(t); tort = blend(tort, w, after(t, off - 0.05, 0.4)); tort.x = w.x; } if (t > go.to) tort = blend(tort, rest({}, WAIT.tort, LANE.tort, RIGHT, goal(WAIT.tort), 0), after(t, go.to, 0.4));
    const print = treads(0.15, 0.55).map(([q, side], n) => [x0 + q - 0.15 + 0.42, LANE.tort - side * 0.277, [b0, b1, b2][n] ?? 99, side]); return { hare, tort, snail: snail({ look: tort.look && [tort.x + 0.5, 0.9, LANE.tort] }), dust: [], prints: [{ prints: () => print }, go], steps: print, drawn: after(t, off - 0.35, 1.1) };
  },

  /** Ready, steady: the leaf goes down and up; go: it swings out, the ribbon falls, the hare is a streak, and the tortoise sets one foot. */
  go(t, c) {
    const { at, child } = c, { flaps, go, far } = at, st = flaps.at(-1), run = new Run(WAIT.hare, AHEAD, go + 0.02, far + 0.45, { a: 0.1, b: 0.16, s0: 0.35 }), ready = mix(0.35, 1, after(t, st - 0.05, 0.25)); let hare = crouch(t, ready * after(t, flaps[0] - 0.1, 0.3)); hare = over(hare, { head: [-0.85, 0, 0.06], look: child, smile: 1 }, 1 - after(t, flaps[0] - 0.05, 0.25)); if (t > run.from) hare = t < run.from + 0.14 ? blend(hare, run.hare(t), (t - run.from) / 0.14) : run.hare(t);
    if (t > run.to - 0.1) { const q = t - run.to, back = stand(PROUD, AHEAD, LANE.hare, -1.05, child), hey = stand({ ...EASY, ...WAVE(t * 8) }, AHEAD, LANE.hare, -1.05, [-3, 0.8, LANE.tort]); hare = blend(run.hare(run.to - 0.1), blend(hey, back, after(q, 2.2, 0.5)), after(t, run.to - 0.1, 0.5)); }
    const w = new Run(WAIT.tort, WAIT.tort + 0.84, go + 0.25, c.length, { a: 0.04, b: 0.01, z: LANE.tort }), eager = after(t, st, 0.3); let tort = rest({ neck: [0.5 * eager, 0.25], up: 0.012 * eager, eyes: { wide: 0.3 * eager } }, WAIT.tort, LANE.tort, RIGHT, goal(WAIT.tort), 0); if (t > w.from) { const p = w.tort(t); p.smile = 0.5; tort = blend(tort, p, after(t, w.from, 0.35)); tort.x = p.x; }
    // Down on every word before; on the last it comes slowly up, and on GO it flies out.
    let flag = 0; for (const f of flaps) flag -= during(t, f - 0.12, f + 0.34, 0.16); flag = Math.max(-1, flag); flag = mix(flag, 1, after(t, go - 0.08, 0.14)); const sn = snail({ flag: mix(flag, 0.2, after(t, go + 2.4, 0.6)), wave: 1.3 * during(t, go + 0.08, go + 2.4, 0.15) * Math.sin((t - go) * 11), jaw: Math.max(...flaps.map((f) => during(t, f, f + 0.3, 0.08)), 1.3 * during(t, go, go + 0.5, 0.08)), eyes: { wide: 0.6 * during(t, st, go + 1, 0.2), lid: during(t, go + 1.2, go + 2.4, 0.15), happy: 1 }, lean: -0.12 * during(t, go - 0.05, go + 1.2, 0.15), look: t < go + 0.3 ? child : [tort.x + 0.5, 0.8, LANE.tort] });
    return { hare, tort, snail: sn, dust: [run], prints: [w], gone: t - go };
  },

  /** He rears up and looks back: nobody. He yawns, rakes leaves together between the roots, lies down, and an ear sinks. */
  nap(t, c) {
    const { at, child } = c, { far, nap, lay } = at, there = [BED.x + 0.42, BED.z + 0.2], sit = lay - 0.2, back = [-3, 0.85, LANE.tort]; let hare = stand(PROUD, AHEAD, LANE.hare, -1.05, child); const shade = during(t, far - 0.55, nap - 0.75, 0.3); hare = over(hare, { ...stand({ ...EASY, hip: 0.3, hz: -0.1, pitch: 0.24, bend: 0.06, footL: [0.13, 0, 0.0, 0.1], footR: [-0.13, 0, -0.04, 0.1], earL: [-0.05, 0.04, 0], earR: [-0.05, 0.06, 0], eyes: { wide: 0.7 }, smile: 0.4 }, AHEAD, LANE.hare, -1.3, back) }, shade);
    // Nobody there! Then a great yawn.
    const y = during(t, nap - 0.72, nap + 0.42, 0.3); hare = over(hare, { pitch: 0.2, bend: -0.05, head: [0.3, -0.3, 0.1], handL: [0.12, 0.68, 0.25, 1], handR: [-0.12, 0.66, 0.26, 1], elbow: [0.6, 0.6], palmL: [-0.5, 0, 0], palmR: [-0.5, 0, 0], jaw: 1, smile: -0.4, eyes: { lid: 1, happy: 0 }, earL: [0.3, 0.6, 0.3], earR: [0.35, 0.7, 0.4], puff: 1 }, y);
    const hop = new Run(AHEAD, there[0], nap + 0.4, nap + 1.0, { z: LANE.hare, z1: there[1] }); if (t > hop.from) { const q = t * 13, rake = stand({ ...QUIET, hip: 0.22, pitch: 0.95, bend: 0.45, handL: [0.12, 0.08 + 0.07 * Math.max(0, Math.sin(q)), 0.32 + 0.1 * Math.cos(q), 0], handR: [-0.12, 0.08 + 0.07 * Math.max(0, -Math.sin(q)), 0.32 - 0.1 * Math.cos(q), 0], elbow: [0.4, 0.4], head: [0.3, 0.22, 0], earL: [0.2, 0.2, 0.3], earR: [0.3, 0.2, 0.4], tail: [0.2, 0.3 * Math.sin(q)] }, ...there, -1.15); hare = blend(hare, rake, after(t, hop.from, 0.5)); hare.x = hop.x(t); hare.z = hop.at(t); hare.y = land(hare.x, hare.z) + 0.22 * Math.sin(PI * clamp01((t - hop.from) / 0.6)); }
    // Down on his haunches, his paws slide out before him, his chin sinks on them; an ear goes last.
    if (t > sit) { const down = stand({ ...QUIET, eyes: { lid: 1, happy: 0 }, smile: 0.6, head: [0.4, 0.12, 0.1], earL: [0.4, 0.3, 0.3], earR: [0.6, 0.45, 0.3] }, BED.x + 0.08, BED.z, -0.98), ear = after(t, at.asleep - 0.15, 0.7), bed = asleep(t, ear); down.y = bed.y; hare = blend(hare, down, after(t, sit, 0.42)); hare = blend(hare, bed, after(t, lay + 0.12, 0.95)); }
    const x = WAIT.tort + 0.84, w = new Run(x, x + 1.24 * (c.length / 16.628), 0, c.length, { a: 0, b: 0.0001, z: LANE.tort, s0: 0.5 }), tort = w.tort(t);
    return { hare, tort, snail: snail({ look: [tort.x + 0.5, 0.9, LANE.tort], ...(t > lay + 0.6 ? { x: -9, y: G } : {}) }), dust: [], prints: [w], gone: 60, raked: after(t, nap + 0.75, Math.max(0.7, lay - nap - 0.55)), stir: during(t, nap + 0.8, lay + 0.25, 0.15) + during(t, lay + 0.3, lay + 1.1, 0.25), petal: after(t, at.asleep + 0.5, 1.2) };
  },
};
/** He turns on the spot, foot after foot. */
function shuffle(t, from, to) { const k = (t - from) / (to - from); if (k <= 0 || k >= 1) return {}; const lift = (n) => { const q = (k * 2 + n * 0.25) % 1; return [0, q < 0.3 ? 0.045 * Math.sin((q / 0.3) * PI) : 0, 0, q < 0.3 ? 0.2 * Math.sin((q / 0.3) * PI) : 0]; }; return { armL: lift(0), legR: lift(1), armR: lift(2), legL: lift(3), sway: 0.012 * Math.sin(k * PI * 4), roll: -0.02 * Math.sin(k * PI * 4) }; }
export { goal, rest, stand, crouch, snail, PEEK, EASY, QUIET, REAR, WAVE, laughing, shuffle, RIGHT, LEFT };
