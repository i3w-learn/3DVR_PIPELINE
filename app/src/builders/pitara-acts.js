/**
 * What happens in each step of "My toys" (pitara.js): for step `i` at second `t` one plain record of where everything is (`state`), so that any moment can be
 * shown by itself, forwards and backwards. The words' own seconds (tools/build/toys-times.json) lead: what a word says is done when it is said.
 *
 * WHERE. The boy kneels on the floor before the right end of the chest, all inside the round of the rails; the puppy has the left side; between them, before
 * the chest, is the place where a toy is played with (`SPOT`). To show a toy he holds it far out, over the rails, close to the child.
 * WHEN. What the next step is about he takes out of the chest at the end of a step, so that at its name it is there. True metres.
 */
import { makeBounce, makeRace, makeSpin, makeTrain } from './pitara-chaal.js';
import { BALL } from './pitara-hawa.js';
import { CHEST, line } from './pitara-lakdi.js';
import { TALL } from './pitara-munna.js';
import { PUP, gallop, leap, loaf, sit, trot } from './pitara-pilla.js';
import { TAU, after, blend, clamp01, during, mix, ramp, smooth, track, way } from './pitara-stuff.js';

/** Where the ball is held out to the child at its name. */
const BIG = [0.020, 0.172, 0.590];
/** The skin of his thigh, half way to the knee, as he sees it (`boyPlace`): there a hand lies that has nothing to do. */
const LAP = [0.066, 0.130, 0.116];
export const CHILD = [0, 0.247, 1.15], BOY = { at: [0.225, 0.235], turn: -0.34 }, SPOT = [-0.12, 0.29], THROW = [0.02, 0.26, 0.405];
/** Where he kneels in each step: a little further back for the ball and the top, that he holds out to the child; on the rug at the right for the balloon and the kite, so that the door is free; in the middle at the end. */
const BACK = { at: [0.225, 0.150], turn: -0.34 }, BUILD = { at: [0.268, 0.165], turn: -0.34 }, TRACK = { at: [0.205, 0.130], turn: -0.34 }, DRUMS = { at: [0.262, 0.165], turn: -0.44 }, RUG = { at: [0.535, 0.10], turn: -0.30 }, MID = { at: [0.12, 0.190], turn: -0.05 };
export const SEATS = [BOY, BACK, BACK, TRACK, BOY, BUILD, BACK, BACK, DRUMS, RUG, RUG, MID];
/** The puppy's place inside the rails and before them. */
export const HERE = [-0.585, 0.248];
/** In the first two steps, while no train runs: a little nearer to the child, out of the ball's way. */
const FIRST = [-0.62, 0.335];
/** Where the train waits: its wagons behind the chest, the engine looks out at the left. Where it stops to be named. */
export const WAITS = -1.62;
const STOPS = -0.10, C = Math.cos(CHEST.turn), S = Math.sin(CHEST.turn);
/** A place in the chest, seen from its middle. */
export const inChest = (x, y, z = 0) => [CHEST.at[0] + C * x + S * z, y, CHEST.at[1] - S * x + C * z];
/** The front edge of the lid, `x` from its middle, when it is open `k`. */
const lidEdge = (k, x) => { const a = 1.92 * k, r = CHEST.size[2]; return inChest(x, 0.284 + Math.sin(a) * r, -r / 2 + Math.cos(a) * r); };
const E = new THREE.Euler();
/** With a headset on the room stands further off, so that what plays is within the middle of the lens: [aside, 0, near] in metres of the room. */
const LENS = [[0.24, 0, -0.35], [0.30, 0, -0.35], [0.26, 0, -0.30], [0.34, 0, -0.65], [0.10, 0, -0.60], [0.22, 0, -0.45], [0.20, 0, -0.35], [0.15, 0, -0.35], [0, 0, -0.40], [-0.20, 0, -0.45], [-0.22, 0, -0.65], [0, 0, -1.10]];
export const quat = (x, y, z) => new THREE.Quaternion().setFromEuler(E.set(x, y, z));
export const NAMES = ['hello', 'ball', 'top', 'train', 'car', 'blocks', 'teddy', 'doll', 'drum', 'balloon', 'kite', 'all'];

export class Acts {
  constructor(plan, { boy, pup }) { this.plan = plan; this.boy = boy; this.pup = pup; this.made = new Map(); this.sum = 0; this.starts = plan.steps.map((s) => { const v = this.sum; this.sum += s.length; return v; }); }
  /** The seconds of a word, in the language that speaks. */
  at(i, name) { const v = this.plan.steps[i].at?.[name]; return v?.[this.lang] ?? v?.en ?? 0; }
  clock(i, t) { return this.starts[i] + t; }
  length(i) { return this.plan.steps[i].length; }
  /** The ways of the toys, worked out once for each language. */
  ways() {
    const key = `${this.lang}${this.lens ? 'L' : ''}`; if (this.made.has(key)) return this.made.get(key); const hits = this.at(1, 'hits'), w = {};
    w.ball = makeBounce({ hits, high: 0.262, falls: 0.240, road: [[-0.085, 0.405], [-0.25, 0.25], [-0.42, 0.13], [-0.57, 0.105], [-0.80, 0.0], [-1.24, -0.15]] });
    w.passes = 1; while (w.passes < 9 && w.ball(w.passes).at[0] > -0.74) w.passes += 0.02;
    w.top = makeSpin({ land: this.at(2, 'spins') - 0.06, long: 5.0, at: [SPOT[0], SPOT[1]], from: THROW });
    w.train = makeTrain({ from: STOPS, pulls: [this.at(3, 'choo'), this.at(3, 'choo2')], goes: this.at(3, 'round'), speed: 0.68, quick: 1.68 }); this.leapsAt(w);
    const X = this.lens ? -0.26 : -0.45; w.car = makeRace({ goes: this.at(4, 'fast') - 0.05, from: [0.20, 0.600], far: [X, 0.595], end: [0.06, 0.590] }); this.made.set(key, w); return w;
  }
  /** How far the room comes to the child, in metres of the world: near for what is held, far for what drives before it. */
  view(i) { return this.lens ? LENS[i] : [0, 0, [0.10, 0.42, 0.42, 0.02, -0.15, 0.18, 0.30, 0.30, 0.12, 0.20, 0.10, -0.25][i] ?? 0]; }
  /** What he holds before him rests here, a hand's breadth from his shirt. */
  get lap() { const { at } = this.seat; return [at[0] - 0.083, 0.245, at[1] + 0.213]; }

  state(i, t) { this.seat = SEATS[i]; this.i = i; const s = this.rest(i, t); (this[`do_${NAMES[i]}`] ?? this.do_wait).call(this, s, t, i); return s; }
  /** Everything as it is when nothing is done with it. */
  rest(i, t) {
    const c = this.clock(i, t), n = (name) => NAMES.indexOf(name), open = i > 0 ? 1 : 0; const ball = i < 1 ? { at: inChest(0.14, 0.16 + 0.075 * open), press: 0, turn: quat(0.5, 0.4, 0.3) } : i > 1 ? this.ways().ball(99) : null;
    return { i, t, clock: c, lid: open, glow: open * 0.35, peek: open, view: this.view(i), ball, top: i > 2 ? this.topLies(i === 3 ? smooth(t / 1.1) : 1) : null, train: i === 2 ? { s: this.trainComes(t), fast: 0.4 * during(t, this.length(2) - 1.6, this.length(2) - 0.2, 0.3), shake: 0 } : i === 4 ? this.trainLeft(t) : { s: WAITS, fast: 0, shake: 0 }, car: null, carIn: i < n('car') ? 'chest' : 'done', puffs: [], dust: [], cord: null,
      put: {}, boy: { ...this.seat, kneel: 1, lean: [0.10, 0, 0], clock: c, look: [CHILD, 0.55, 1], hands: [this.lapHand(0, c), this.lapHand(1, c)] },
      sticks: null, skin: null, dustHops: null, capOn: 0, line: null, named: null, pup: { ...this.pupSits(i < 2 ? FIRST : HERE, 0.80, c), spot: CHILD } };
  }
  /** The top when it has fallen: it rolls to the foot of the chest, out of the way of the next toy. `k` 0 to 1. */
  topLies(k) { const a = this.ways().top(99), b = [-0.37, 0, 0.055], d = Math.atan2(Math.sin(1.45 - a.ring), Math.cos(1.45 - a.ring)), far = Math.hypot(b[0] - a.at[0], b[2] - a.at[2]); return { ...a, at: mixPlace(a.at, b, k), ring: a.ring + d * k, turn: a.turn - (far / 0.094) * k }; }
  /** Towards the end of the top's step the engine looks round the chest. */
  trainComes(t) { return mix(WAITS, -1.0, smooth((t - (this.length(2) - 1.6)) / 1.5)); }
  /** The way of the train in its own step: when the puppy has leapt it runs on to its place behind the chest and stands there. */
  trainRuns(t) { const w = this.ways(), R = w.train; if (w.halt === undefined) { let q = w.leap + 1.6; const before = 0.80, off = (u) => { const d = WAITS - R(u).s; return d - Math.floor(d / line.long) * line.long; }; while (q < 30 && !(off(q) <= before && off(q) > before - 0.05)) q += 0.01; w.halt = { t: q, s: R(q).s, d: off(q), over: (2 * off(q)) / Math.max(0.3, R(q).fast) }; } const { t: T, s, d, over } = w.halt; if (t < T) return R(t); const k = clamp01((t - T) / over); return { s: s + d * (1 - (1 - k) ** 2), fast: ((2 * d) / over) * (1 - k), shake: 1 - k }; }
  /** When the next toy is played with the train is in its station behind the chest: from wherever its own step was left it runs there the shorter way, within half a second. */
  trainLeft(t) { const left = this.from?.i === 3 ? this.from.t : this.length(3), a = this.trainNow(left), long = line.long, d = WAITS - a.s - Math.round((WAITS - a.s) / long) * long, D = 0.12 + 0.30 * Math.min(1, Math.abs(d) / 0.6), k = clamp01(t / D); return { s: a.s + d * smooth(k), fast: ((6 * d) / D) * k * (1 - k), shake: Math.sin(Math.PI * k) * Math.min(1, Math.abs(d) * 4) }; }
  /** Where it is in its own step, from the first second on. */
  trainNow(t) { const come = this.trainComesIn(), k = clamp01(t / come); return t < come ? { s: mix(-1.0, STOPS, 1 - (1 - k) ** 2.2 * (1 + 1.2 * k)), fast: 0, shake: 0 } : this.trainRuns(t); }
  trainComesIn() { return Math.max(0.95, this.at(3, 'name') + 0.05); }
  /** A hand at rest on his thigh. */
  lapHand(i, c) { const s = i ? 1 : -1; void c; return { ...HAND, at: this.boyPlace(s * LAP[0], LAP[1], LAP[2]), f: [-s * 0.34, -0.36, 0.86], n: [-s * 0.10, -0.92, -0.37], off: 0.004, hold: 'soft' }; }
  /** A place as he sees it, in the set (without his lean). */
  boyPlace(x, y, z, b = this.seat) { const c = Math.cos(b.turn), s = Math.sin(b.turn); x *= 0.87; z *= 0.87; return [b.at[0] + c * x + s * z, y * 0.87, b.at[1] - s * x + c * z]; }
  pupSits([x, z], yaw, c, more = {}) { const { pup } = this; if (!pup.built) return null; return { ...sit(pup.stand({ smile: 0.7 }), pup.home, 1, 0.048, 0.60), x, z, yaw, wag: 0.9 + 0.3 * Math.sin(c * 1.3), head: [0, -0.05, 0.10 * Math.sin(c * 0.7)], ...more }; }
  /** It lies on its belly, fore legs ahead. */
  lies(p, home, k) { return loaf(p, home, k, 0.115, 0.38); }
  /** Between two hands: a round thing of radius `r`. `open` 0–1: the hands let go. */
  round(at, r, { apart = 0, open = 0, low = 0, turn = this.seat.turn, front = 0.33 } = {}) { const F = Math.sin(front), O = Math.cos(front), far = r / TALL /* he is smaller than his hands' own measure */; const c = Math.cos(turn), s = Math.sin(turn), side = (q) => [at[0] + c * q * apart, at[1] - low, at[2] - s * q * apart]; return [{ ...HAND, at: side(-1), f: [F + 0.08, 0.16, O], n: [O, 0.14, -F], off: far, hold: 'round', let: open }, { ...HAND, at: side(1), f: [-F - 0.08, 0.16, O], n: [-O, 0.14, -F], off: far, hold: 'round', let: open }]; }

  /** He laughs from one second to another, with open bright eyes; they press shut for half a second when it begins, and again when it lasts. */
  laughs(b, t, from, to, much = 1, up = 0.3) { const k = much * during(t, from, to, up); if (k <= 0) return 0; b.glad = Math.max(b.glad ?? 0, k); for (let q = from + 0.42; q < to - 0.5; q += 2.6) b.shut = Math.max(b.shut ?? 0, during(t, q, q + 0.50, 0.13)); return k; }

  /* ------------------------------------------------- 1 the chest opens -- */
  do_hello(s, t) {
    const toys = this.at(0, 'toys'), play = this.at(0, 'play'), L = this.length(0), open = 0.10 * smooth(t / 0.30) + 0.90 * smooth((t - 0.30) / 0.95) + 0.030 * Math.exp(-(Math.max(0, t - 1.25)) * 4) * Math.sin(Math.max(0, t - 1.25) * 15), k = clamp01(open); s.lid = open; s.glow = smooth(k * 1.6) * (1 - 0.55 * after(t, play + 0.6, 1.8)); s.peek = track(t, [[0.75, 0], [toys - 0.05, 0.82], [toys + 0.35, 1]]);
    const b = s.boy, turn = track(t, [[0, -0.74], [toys - 0.35, -0.74], [toys + 0.35, -0.42], [L, -0.34]]), hold = 1 - after(t, 0.86, 0.35), edge = lidEdge(Math.min(k, 0.66), 0.185), g = this.laughs(b, t, play - 0.30, play + 1.7); b.turn = turn; b.lean = [mix(0.16, 0.04, after(t, 0.5, 0.6)) + 0.10 * after(t, toys - 0.2, 0.5), 0, 0];
    b.look = [t < 0.62 ? CHILD : mixPlace(CHILD, [-0.22, 0.30, 0.34], during(t, 0.55, toys - 0.1, 0.35)), 0.74, 1]; b.wake = during(t, 0, play + 2, 0.2);
    b.hands = [{ ...HAND, at: edge, f: [-0.1, 0.35, 0.9], n: [0, 0.9, 0.25], off: 0.008, along: 0.62, hold: 'sweet' }, this.lapHand(1, s.clock)]; if (hold < 1) b.hands[0] = blend(b.hands[0], this.shows(0, inChest(0.02, 0.52, 0.30)), 1 - hold);
    if (g > 0) { b.hands = [0, 1].map((h) => blend(b.hands[h], this.cheers(h, t), g)); b.hips = [0, 0.012 * g * Math.abs(Math.sin(t * 9)), 0]; }
    // At the end he has the ball in his lap already.
    const take = L - 1.95, up = after(t, take + 0.55, 0.80), IN = inChest(0.14, 0.235), /* over the edge of the chest and round before him, not through him */ at = way(up, [[0, ...IN], [0.30, -0.070, 0.432, -0.040], [0.60, -0.048, 0.368, 0.225], [0.84, 0.050, 0.290, 0.420], [1, ...this.lap]]), near = after(t, take, 0.55); s.ball = { at: [0, 1, 2].map((q) => (up > 0 ? at[q] : inChest(0.14, mix(0.150, 0.235, s.peek))[q])), press: 0, turn: quat(0.5 - 0.9 * up, 0.4, 0.3) };
    if (near > 0) { b.hands = b.hands.map((h, q) => blend(h, this.round(s.ball.at, BALL, { apart: 0.05 * (1 - near) })[q], near)); b.look = [mixPlace(CHILD, s.ball.at, during(t, take, L - 0.5, 0.35)), 0.7, 1]; b.turn = mix(b.turn, -0.62, during(t, take, take + 1.35, 0.45)); b.lean = [b.lean[0] + 0.17 * during(t, take, take + 1.2, 0.4), 0.10 * during(t, take + 0.2, take + 1.25, 0.35), 0]; }
    const p = s.pup; if (p) { p.spot = t < toys ? inChest(0, 0.30, 0.1) : mixPlace(inChest(0, 0.3, 0.1), CHILD, during(t, toys + 0.3, take, 0.4)); p.head = [mix(-0.10, 0.30, during(t, 0.4, toys + 0.4, 0.4)), -0.22 * during(t, 0.4, toys + 0.6, 0.4) - 0.02, 0.10 * Math.sin(t * 1.4)]; p.earL = p.earR = [0.5 * during(t, 0.5, toys + 0.6, 0.3), 0.1, 0]; p.wag = 1.3; const j = clamp01((t - play - 0.1) / 0.75); if (j > 0 && j < 1) s.pup = { ...leap({ ...p, ...unsit(this.pup, p, during(j, 0, 1, 0.2)) }, this.pup.home, j, { high: 0.09, kick: 0.15, stiff: 0.6 }), x: p.x, z: p.z, yaw: p.yaw, spot: p.spot }; }
  }
  /** An open hand that shows a place. */
  shows(i, to) { return { ...HAND, at: to, f: [i ? 0.5 : -0.5, 0.45, 0.75], n: [0, 0.75, 0.6], off: 0, hold: 'give' }; }
  /** Where he looks to see a thing on the floor: a little nearer to the child than it is, so that his face stays to be seen. */
  seen([x, y, z], more = 0.30) { return [x + 0.05, y, z + more]; }
  /** Both arms up for joy, open hands. */
  cheers(i, t) { const s = i ? 1 : -1; return { ...HAND, at: this.boyPlace(s * (0.255 + 0.012 * Math.sin(t * 11 + i)), 0.60 + 0.016 * Math.sin(t * 11 + i * 0.7), 0.13), f: [s * 0.42, 1, 0.05], n: [-s * 0.10, 0.05, 1], off: 0, hold: 'open' }; }
  /** A clap before the chest: `beat` seconds between two. */
  claps(i, t, beat = 0.36) { const s = i ? 1 : -1, gap = 0.010 + 0.070 * Math.abs(Math.sin((t / beat) * Math.PI)); return { ...HAND, at: this.boyPlace(s * gap, 0.335, 0.27), f: [-s * 0.10, 0.85, 0.55], n: [-s, 0, 0.05], off: 0, hold: 'flat' }; }

  /* ------------------------------------------------------------ 2 ball -- */
  do_ball(s, t) {
    const w = this.ways(), name = this.at(1, 'name'), L = this.length(1), hits = this.at(1, 'hits'), b = s.boy, B = w.ball, lift = Math.min(Math.max(name + 0.10, B.start - 0.62), B.start - 0.52), up = after(t, lift, B.start - lift - 0.02), show = after(t, 0, Math.min(0.55, name)), top = B(0).at, state = B(t); let at = arc(this.lap, BIG, show, 0.02); at = [0, 1, 2].map((q) => mix(at[q], top[q], up)); at[1] += 0.035 * Math.sin(Math.PI * up); at[2] += 0.055 * Math.sin(Math.PI * up); if (t >= B.start) at = state.at;
    const turn = t < B.start ? quat(-0.4 + 0.35 * show, 0.4 - 0.5 * show, 0.3 + 0.12 * Math.sin(t * 2.2) * show) : quat(-0.05, -0.1, 0.3).premultiply(state.turn); s.ball = { at, press: t < B.start ? 0 : state.press, turn };
    // Over the two rails it is lifted a little.
    { const x = at[0], h = 0.019, over = (e) => Math.max(0, h * (1 - ((x - e) / 0.066) ** 2)); if (at[1] < BALL + 0.02) s.ball.at = [x, at[1] + Math.max(over(-0.828), over(-0.932)), at[2]]; }
    const gone = after(t, B.start - 0.02, 0.16), away = after(t, B.start + 0.14, 0.42), aim = up * (1 - after(t, B.start + 0.5, 0.7)), last = hits.at(-1), joy = this.laughs(b, t, hits[0] + 0.12, last + 0.75), held = this.round(at, BALL, { turn: mix(this.seat.turn, -0.80, aim), front: mix(0.33, 0.02, Math.max(show, up)) }); b.turn = mix(this.seat.turn, -0.80, aim); b.lean = [track(t, [[0, 0.12], [Math.min(0.55, name), 0.60], [lift, 0.60], [B.start - 0.12, 0.24], [last, 0.12]]), 0.10 * show * (1 - up), 0]; b.hips = [0, -0.030 * show * (1 - up), 0.050 * show * (1 - up)]; b.head = [0, 0, -0.10 * show * (1 - up)];
    // The hands stay a moment where they let go, open; then they clap with each bounce.
    b.hands = t < B.start ? held : this.round(top, BALL, { apart: 0.075 * gone, open: gone, turn: b.turn }).map((h, q) => blend(h, blend(this.cheers(q, t), this.lapHand(q, s.clock), after(t, last + 0.7, 0.6)), away)); b.look = [t < B.start - 0.3 ? mixPlace(CHILD, at, 0.12 * up) : mixPlace(mixPlace(CHILD, this.seen([at[0], at[1] + 0.06, at[2]], 0.26), 0.9), CHILD, during(t, last + 1.0, L - 2.2, 0.4)), 0.72, 1]; b.wake = during(t, 0, last + 1, 0.2); b.hips[1] += 0.012 * joy * Math.abs(Math.sin(t * 7));
    const p = s.pup; if (p) this.chases(s, t, s.ball.at, w.passes, w.passes + 1.5);
    this.takesTop(s, t, L - 1.70);
  }
  /** The puppy follows a thing that rolls by behind it: up, round, a few quick steps, and it sits down again before the rails. */
  chases(s, t, at, from, to) {
    const { pup } = this, a = FIRST, z = [-0.67, 0.255], sits = 1 - after(t, from, 0.30) * (1 - after(t, to, 0.45)), k = smooth((t - from - 0.15) / (to - from - 0.1)), yaw = mix(0.80, 0.02, smooth((t - from - 0.1) / 0.75)), back = smooth((t - to - 0.6) / 0.7), base = this.pupSits([mix(a[0], z[0], k), mix(a[1], z[1], k)], mix(yaw, 0.55, back), s.clock); let p = { ...base, ...(sits < 1 ? blend(pickFeet(pup.stand()), pickFeet(base), sits) : {}) }; if (sits < 1) p = trot({ ...p }, p.feet.map(([x, y, q]) => [x, y, q]), (Math.abs(yaw - 0.8) * 0.12 + k * 0.12) * 1.0 / PUP * (1 - sits) + 0.0001, { long: 0.16, high: 0.018 * (1 - sits), fold: 0.8 * (1 - sits), spring: 0.012 * (1 - sits) });
    const watch = during(t, 0, to + 0.4, 0.3); s.pup = { ...p, x: base.x, z: base.z, yaw: base.yaw, spot: mixPlace(CHILD, [at[0], at[1], at[2]], watch), head: [Math.max(-0.42, headTo(base, at, watch)), 0.10 - 0.65 * (at[1] - 0.12) * watch, 0.08 * Math.sin(t * 2.1)], wag: 1.2, earL: [0.35 * watch, 0, 0], earR: [0.35 * watch, 0, 0] };
  }
  /** Towards the end of a step he takes the top out of the chest. */
  takesTop(s, t, from) {
    const L = this.length(1), a = after(t, from, 0.46), up = after(t, from + 0.46, 0.88); if (a <= 0) return; const IN = inChest(0.17, 0.10, 0.02), to = [this.lap[0], this.lap[1] - 0.105, this.lap[2]], at = arc(IN, to, up, 0.16), b = s.boy; s.top = { ...REST_TOP, at }; s.topIn = 'hand'; b.hands = b.hands.map((h, q) => blend(h, this.top2(at, 0)[q], q ? after(t, from + 0.85, 0.45) : a)); b.look = [mixPlace(CHILD, [at[0] + 0.06, at[1], Math.max(at[2], 0.36)], during(t, from, L - 0.35, 0.35)), 0.62, 1]; b.turn = mix(this.seat.turn, -0.62, during(t, from, from + 1.30, 0.42)); b.lean = [b.lean[0] + 0.14 * during(t, from, from + 1.1, 0.4), 0, 0];
  }
  /** The top between his hands: the right one at its knob from above, the left one at its cone with the cord. `wind`: the round of the cord hand. */
  top2(at, wind) { const c = Math.cos(this.seat.turn), s = Math.sin(this.seat.turn), a = wind * TAU, r = 0.030; return [{ ...HAND, at: [at[0], at[1] + 0.232, at[2]], f: [0.45, -0.42, 0.80], n: [0.12, -1, -0.30], off: 0.018, along: 0.66, hold: 'knob' }, { ...HAND, at: [at[0] + c * (0.040 + r * 0.4 * Math.cos(a)), at[1] + 0.078 + 0.010 * Math.sin(a * 0.5), at[2] - s * 0.040 + r * 0.6 * Math.sin(a)], f: [-0.62, 0.15, 0.80], n: [-1, 0.10, -0.35], off: 0.012, along: 0.74, hold: 'tips' }]; }

  /* ------------------------------------------------------------- 3 top -- */
  do_top(s, t) {
    const w = this.ways(), T = w.top, name = this.at(2, 'name'), L = Math.min(this.length(2), 9.9), b = s.boy, show = after(t, 0, Math.min(0.5, name)), throwAt = T.land - 0.34, back = after(t, Math.max(name + 0.12, throwAt - 0.50), throwAt - Math.max(name + 0.12, throwAt - 0.50) - 0.04), a = [this.lap[0], this.lap[1] - 0.105, this.lap[2]], S2 = [0.080, 0.085, 0.555]; let at = arc(a, S2, show, 0.03); at = arc(at, THROW, back, 0.03);
    if (t < throwAt) s.top = { ...REST_TOP, at, turn: 0.22 * Math.sin(t * 5) * show, lean: 0.10 * back, ring: -1.2 }; else s.top = T(t); s.topIn = 'hand'; const thrown = after(t, throwAt, 0.20), snap = during(t, throwAt, throwAt + 0.55, 0.12, 0.35), held = this.top2(at, Math.max(0, Math.min(t, throwAt - 0.5)) * 1.9);
    const flick = this.top2(THROW, 0); flick[0] = { ...flick[0], at: [0.09, 0.28, 0.48], f: [0.1, 0.35, 0.95], n: [0, -0.9, 0.4] }; flick[1] = { ...flick[1], at: [0.26, 0.34, 0.37], f: [0.05, 0.75, 0.65], n: [-0.6, 0, 0.5], hold: 'tips' };
    const wow = during(t, T.falls - 0.15, T.falls + 1.7, 0.3); b.hands = held.map((h, q) => { const o = blend(blend(blend(h, flick[q], thrown), q ? flick[1] : this.shows(0, [0.055, 0.265, 0.36]), after(t, T.land + 0.05, 0.4)), this.lapHand(q, s.clock), q ? after(t, T.land + 1.9, 0.6) : after(t, T.land + 2.3, 0.6)); return wow > 0 ? blend(o, this.claps(q, t), wow) : o; });
    b.lean = [track(t, [[0, 0.12], [Math.min(0.5, name), 0.60], [Math.max(name + 0.12, throwAt - 0.5), 0.60], [throwAt, 0.14], [throwAt + 0.25, 0.34], [T.land + 0.9, 0.20], [T.falls, 0.12]]), 0.08 * show * (1 - back), 0]; b.hips = [0, -0.030 * show * (1 - back), 0.050 * show * (1 - back)]; const spot = [s.top.at[0], 0.14, s.top.at[2]], see = this.seen(spot); b.look = [t < throwAt - 0.3 ? CHILD : mixPlace(see, CHILD, during(t, T.land + 2.2, T.falls - 1.1, 0.4) + after(t, T.falls + 1.6, 0.5)), 0.74, 1]; this.laughs(b, t, T.land + 0.5, T.land + 2.1, 0.9); this.laughs(b, t, T.falls - 0.15, T.falls + 1.7); b.wake = during(t, 0, T.falls + 1.5, 0.2);
    // The cord: from his hand to the cone while it unwinds; then it hangs from his fingers.
    if (t >= throwAt - 0.02 && t < T.land + 2.1) s.cord = { hand: 1, to: s.top.wound > 0.02 ? [s.top.at[0], s.top.at[1] + 0.085, s.top.at[2]] : null, loose: after(t, T.land - 0.05, 0.4), snap };
    const p = s.pup; if (p) { // It must turn with the top: round after its own tail, once and a half, then it sits and is dizzy.
      const from = T.land + 0.55, k = clamp01((t - from) / 2.3), up = after(t, from - 0.25, 0.3) * (1 - after(t, from + 2.35, 0.4)), yaw = 0.80 + TAU * (smooth(k) * 1.0), base = this.pupSits([-0.585, 0.215], yaw, s.clock); let q = base; if (up > 0.001) { const st = pickFeet(this.pup.stand()); q = { ...base, ...blend(pickFeet(base), st, up) }; q = { ...trot(q, q.feet, (k * 0.62) / PUP + 1e-4, { long: 0.13, high: 0.024 * up, fold: 0.9 * up, spring: 0.012 * up }), side: 0.55 * Math.sin(Math.PI * k), head: [0.55 * Math.sin(Math.PI * k), 0.05, 0] }; }
      const dizzy = during(t, from + 2.5, from + 4.4, 0.4); const look2 = mixPlace(CHILD, spot, during(t, throwAt - 0.6, from - 0.1, 0.3) + during(t, from + 2.8, T.falls + 2.5, 0.4)); s.pup = { ...q, x: base.x, z: base.z, yaw, spot: look2, wag: 1.2, head: up > 0.01 ? q.head : [headTo(base, look2 === CHILD ? CHILD : spot, during(t, throwAt - 0.6, from - 0.2, 0.3) + during(t, from + 2.7, T.falls + 2.5, 0.4)), 0.05, 0.16 * Math.sin(t * 5.2) * dizzy] }; }
  }

  /* ----------------------------------------------------------- 4 train -- */
  do_train(s, t) {
    const w = this.ways(), R = w.train, name = this.at(3, 'name'), choo = this.at(3, 'choo'), choo2 = this.at(3, 'choo2'), go = this.at(3, 'round'), b = s.boy, S0 = this.from?.i === 2 ? this.trainComes(this.from.t) : this.from?.i === 3 || !this.from ? -1.0 : WAITS, come = Math.max(0.95, name + 0.05) + 0.55 * clamp01((-1.0 - S0) / 0.62), k = clamp01(t / come), roll = 1 - (1 - k) ** 2.2 * (1 + 1.2 * k), now = this.trainRuns(t), v = k < 1 ? ((STOPS - S0) * (2.2 * (1 - k) ** 1.2)) / come : 0; s.train = t < come ? { s: mix(S0, STOPS, roll), fast: v * 0.6, shake: clamp01(v) } : { s: now.s, fast: now.fast, shake: now.shake };
    for (const p of R.puffs) { const q = t - p.t; if (p.t < w.halt.t + 0.3 && q > 0 && q < 1.5) s.puffs.push({ from: p.t, age: q, big: p.big }); } s.trainAt = (u) => (u < come ? mix(S0, STOPS, 1 - (1 - clamp01(u / come)) ** 2.2 * (1 + 1.2 * clamp01(u / come))) : this.trainRuns(u).s);
    const e = line.at(s.train.s), eng = [e[0], 0.16, e[1]], hoot = Math.max(during(t, choo - 0.12, choo + 0.22, 0.10), during(t, choo2 - 0.08, choo2 + 0.30, 0.10)), ready = during(t, name + 0.05, choo2 + 0.55, 0.3), wheels = during(t, go - 0.2, go + 3.2, 0.35);
    // "Choo, choo": he pulls the cord of a whistle that only he can see; then his arms go like the rods of an engine.
    const pull = { ...HAND, at: this.boyPlace(-0.225, 0.600 - 0.115 * hoot, 0.17), f: [0.1, 0.95, 0.25], n: [0.1, -0.1, 1], off: 0, hold: 'fist' }, rod = (q) => { const a = t * 7.4 + (q ? Math.PI : 0), x = q ? 1 : -1; return { ...HAND, at: this.boyPlace(x * 0.165, 0.365 + 0.026 * Math.sin(a), 0.17 + 0.055 * Math.cos(a)), f: [-x * 0.15, 0.15, 1], n: [-x, 0.1, 0], off: 0, hold: 'fist' }; };
    b.hands = [blend(this.lapHand(0, s.clock), pull, ready), this.lapHand(1, s.clock)].map((h, q) => blend(h, rod(q), wheels)); const behind = eng[2] < -0.1; b.look = [mixPlace(behind ? CHILD : mixPlace(CHILD, eng, ramp(-0.10, 0.05, eng[2])), CHILD, during(t, choo - 0.1, choo2 + 0.4, 0.25)), 0.68, 1]; this.laughs(b, t, go + 0.2, go + 2.6, 0.9); b.mouth = hoot > 0.3 ? 'oh' : 'soft'; b.wake = during(t, 0, go + 1.5, 0.2); b.lean = [0.10 + 0.05 * hoot, 0, 0.05 * Math.sin(t * 7.4) * wheels]; b.hips = [0, 0.008 * wheels * Math.abs(Math.sin(t * 7.4)), 0];
    this.runsAlong(s, t, eng, go);
    this.takesCar(s, t, this.length(3) - 1.65);
  }
  /** When the puppy leaps over the train: at the left end of its rails, over the blue wagon, as this comes round for the first time. */
  leapsAt(w) { let t = this.at(3, 'round') + 1.5; const blue = (q) => line.at(w.train(q).s - 0.345); while (t < 12 && !(blue(t)[0] < -0.82 && blue(t)[1] > -0.03 && blue(t)[1] < 0.2)) t += 0.02; w.leap = t; }
  /** The puppy by the train: it runs beside it inside the rails until the boy is in its way, runs back to meet it, leaps over the blue wagon in one long bow, seen from the side, and comes home over the empty rails. */
  runsAlong(s, t, eng, go) {
    if (!s.pup) return; const T = this.ways().leap, LEAP = 0.80, off = T - LEAP * 0.52, land = off + LEAP, p = this.roams(t, [{ out: go + 0.12, at: HERE, yaw: 0.80, sit: 1 }, ...(off - 1.55 > go + 1.10 ? [{ in: go + 1.05, out: Math.min(go + 1.45, off - 1.55), at: [-0.17, 0.225], yaw: 1.35 }] : []) /* no time for it where the words are quick */, { in: off - 0.30, out: off, at: [-0.605, 0.035], yaw: -1.62 }, { in: land, out: land + 0.95, at: [-1.080, 0.040], yaw: -1.50, leap: LEAP, high: 0.255 }, { in: land + 2.05, at: HERE, yaw: 0.80, sit: 1 }]);
    const air = during(t, off + 0.1, land - 0.05, 0.12), sees = during(t, 0.2, this.length(3) - 1.2, 0.4) * (1 - air), at = eng[2] > -0.25 || eng[0] < -0.5 ? eng : onRail(this.ways().train(t).s - 0.6); s.pup = { ...p, spot: mixPlace(CHILD, at, sees), head: [mix(headTo(p, at, 0.8 * sees), 0, air), (p.head?.[1] ?? 0) + 0.02 - 0.12 * air, 0.06 * Math.sin(t * 3) * (1 - air)], wag: 1.5, earL: p.earL && [p.earL[0] - 0.9 * air, p.earL[1], p.earL[2]], earR: p.earR && [p.earR[0] - 0.9 * air, p.earR[1], p.earR[2]], smile: 0.9 };
  }
  /**
   * The puppy goes from place to place: `stops` are { in, out, at: [x, z], yaw, sit } (when it comes there and when it leaves), `leap`: it comes there in one bow of
   * that many seconds, `high`; `turns`: it steps there while it turns on the spot from one yaw to the other, as written. It turns while it sets off and while it arrives, its feet take as many steps as the way needs, and where it stays it sits if it may.
   */
  roams(t, stops) {
    const { pup } = this, stand = pickFeet(pup.stand()), c = this.clock(this.i, t); let i = 0; while (i < stops.length - 1 && t >= stops[i + 1].in) i += 1; const a = stops[i], b = stops[i + 1], moves = b && t > a.out;
    if (!moves) { const sit = a.sit ? (i ? after(t, a.in, 0.40) : 1) * (b ? 1 - after(t, a.out - 0.28, 0.28) : 1) : 0, base = this.pupSits(a.at, a.yaw, c); return sit >= 1 ? base : { ...base, ...blend(stand, pickFeet(base), sit) }; }
    const T = b.in - a.out, k = (t - a.out) / T, dx = b.at[0] - a.at[0], dz = b.at[1] - a.at[1], far = Math.hypot(dx, dz), way = Math.atan2(dx, dz), base = this.pupSits(a.at, a.yaw, c), p = { ...base, ...stand }, turn = (u, v, e) => u + Math.atan2(Math.sin(v - u), Math.cos(v - u)) * smooth(e);
    if (b.leap) { const fly = smooth((k - 0.20) / 0.62), at = [mix(a.at[0], b.at[0], fly), mix(a.at[1], b.at[1], fly)]; return { ...leap(p, pup.home, k, { high: b.high ?? 0.16, kick: 0.85 }), x: at[0], z: at[1], yaw: turn(turn(a.yaw, way, k / 0.2), b.yaw, (k - 0.8) / 0.2) }; }
    const e = (() => { const r = 0.24, v = 1 / (1 - r); return k < r ? (v * k * k) / (2 * r) : k > 1 - r ? 1 - (v * (1 - k) ** 2) / (2 * r) : v * (k - r / 2); })(), W = 0.30, yaw = b.turns ? mix(a.yaw, b.yaw, smooth(k)) : k < 0.5 ? turn(a.yaw, way, k / W) : turn(way, b.yaw, (k - 1 + W) / W), spin = b.turns ? Math.abs(b.yaw - a.yaw) * smooth(k) : Math.abs(Math.atan2(Math.sin(way - a.yaw), Math.cos(way - a.yaw))) * Math.min(1, k / W) + Math.abs(Math.atan2(Math.sin(b.yaw - way), Math.cos(b.yaw - way))) * clamp01((k - 1 + W) / W), s = (far * e + 0.075 * spin) / PUP + 1e-4, up = Math.min(1, k * 7, (1 - k) * 7), fast = far / T > 0.52;
    const q = fast ? gallop(p, p.feet, s, { long: 0.30, high: 0.034 * up, fold: 1.0 * up, wild: 0.75 * up, lift: 0.026 * up }) : trot(p, p.feet, s, { long: 0.17, high: 0.024 * up, fold: 0.9 * up, spring: 0.013 * up }); return { ...q, x: mix(a.at[0], b.at[0], e), z: mix(a.at[1], b.at[1], e), yaw };
  }
  /** The car out of the chest, at the end of the train's step. */
  takesCar(s, t, from) { const a = after(t, from, 0.44), up = after(t, from + 0.44, 0.86); if (a <= 0) return; const IN = inChest(0.12, 0.10, 0.0), at = arc(IN, [this.lap[0], this.lap[1] - 0.05, this.lap[2]], up, 0.17), b = s.boy; s.car = { at, way: mix(-1.4, -1.1, up), roll: 0, steer: 0, lean: [0, 0], spin: 0, tip: 0 }; s.carIn = 'hand'; b.hands = b.hands.map((h, q) => blend(h, this.car2(at, s.car.way)[q], q ? after(t, from + 0.8, 0.42) : a)); b.look = [mixPlace(CHILD, [at[0] + 0.06, at[1], Math.max(at[2], 0.36)], during(t, from, from + 1.2, 0.3)), 0.62, 1]; b.turn = mix(this.seat.turn, -0.62, during(t, from, from + 1.2, 0.4)); b.lean = [b.lean[0] + 0.14 * during(t, from, from + 1.0, 0.36), 0, 0]; b.glad = (b.glad ?? 0) * (1 - a); b.shut = (b.shut ?? 0) * (1 - a); }
  /** The car between his hands: fingers on its roof edges and sides, so its wheels are free. `key`: the right hand turns the key instead. */
  car2(at, w, key = 0) { const f = [Math.sin(w), Math.cos(w)], c = Math.cos(this.seat.turn), s = Math.sin(this.seat.turn), p = (l, y, o) => [at[0] + f[0] * l + s * o, at[1] + y, at[2] + f[1] * l + c * o]; void p; const nose = [at[0] + f[0] * 0.105, at[1] + 0.085, at[2] + f[1] * 0.105], tail = [at[0] - f[0] * 0.115, at[1] + 0.085, at[2] - f[1] * 0.115]; void key; return [{ ...HAND, at: nose, f: [0.35, 0.1, 0.95], n: [0.75, -0.65, -0.1], off: 0.038, along: 0.55, hold: 'round' }, { ...HAND, at: tail, f: [-0.35, 0.1, 0.95], n: [-0.75, -0.65, -0.1], off: 0.038, along: 0.55, hold: 'round' }]; }

  /* ------------------------------------------------------------- 5 car -- */
  do_car(s, t) {
    const w = this.ways(), K = w.car, name = this.at(4, 'name'), go = K.goes, b = s.boy, show = after(t, 0, 0.55), down = after(t, Math.min(name + 0.18, go - 0.62), Math.min(0.55, go - Math.min(name + 0.18, go - 0.62) - 0.06)), a = [this.lap[0], this.lap[1] - 0.05, this.lap[2]], up = [0.09, 0.155, 0.58], start = [0.20, 0, 0.600]; let at = arc(a, up, show, 0.03), dir = mix(-1.1, -0.95, show); at = arc(at, start, down, 0.02); dir = mix(dir, -Math.PI / 2, down); const drive = K(t);
    s.car = t < go ? { at, way: dir, roll: 0, steer: 0.25 * Math.sin(t * 6) * show * (1 - down), lean: [0, 0], spin: 9 * smooth((t - 0.1) / Math.max(0.6, go - 0.5)), tip: 0.10 * show * (1 - down) } : { ...drive, spin: 9 - 14 * clamp01((t - go) / 2.6) }; s.carIn = 'hand'; if (t >= go && drive.dust > 0.05) s.dusts = [[K, t]]; s.race = { K, t };
    const gone = after(t, go - 0.05, 0.22), hold = this.car2(at, dir), joy = this.laughs(b, t, go + 0.35, go + 2.7); b.hands = hold.map((h, q) => blend(blend({ ...h, let: gone }, { ...h, at: [h.at[0] + (q ? 0.04 : 0.02), h.at[1] + 0.09, h.at[2] - 0.07], let: 1 }, gone), joy > 0 ? blend(this.lapHand(q, s.clock), this.cheers(q, t), joy) : this.lapHand(q, s.clock), after(t, go + 0.15, 0.45)));
    b.lean = [track(t, [[0, 0.12], [0.55, 0.42], [Math.min(name + 0.18, go - 0.62), 0.42], [go - 0.1, 0.86], [go + 0.1, 0.80], [go + 0.7, 0.12]]), 0, 0]; b.hips = [0, 0, 0.055 * show * (1 - after(t, go, 0.5))]; const seen = [s.car.at[0], 0.08 + s.car.at[1], s.car.at[2]], face = this.seen(seen, 0.16); b.look = [t < name + 0.2 ? CHILD : mixPlace(face, CHILD, during(t, K.stops + 0.2, 7.6, 0.4)), 0.7, 1]; b.wake = during(t, 0, go + 2.4, 0.2);
    // The puppy runs beside it, inside the rails: from the boy's knees to the left; it turns with it and is back a little later.
    if (s.pup) {
      const S0 = [-0.06, 0.265], F = [-0.43, 0.215], q = t - go, late = q < 0 ? q : Math.max(0, q - 0.66) /* the car goes by first; then they pass each other: side by side it would seem to ride on the roof */, lineUp = after(t, 0.25, Math.max(0.7, go - 0.9)), run = smooth(late / 0.60), home = smooth((q - 1.70) / 0.8) * 0.10, x = q < 0 ? mix(HERE[0], S0[0], lineUp) : mix(S0[0], F[0], run) - home * 0.5, z = q < 0 ? mix(HERE[1], S0[1], lineUp) - 0.05 * Math.sin(Math.PI * lineUp) : mix(S0[1], F[1], run), yaw = q < 0 ? mix(0.80, 1.45, smooth(lineUp * 2.4)) + (-1.30 - 1.45) * smooth((lineUp - 0.62) / 0.38) * 1 : mix(-1.30, 0.80, smooth((q - 1.22) / 0.60)), sat = Math.max(1 - after(t, 0.1, 0.25), after(t, go + 2.55, 0.4)), base = this.pupSits([x, z], yaw, s.clock), far = q < 0 ? lineUp * 0.56 : 0.56 + run * 0.42 + home * 0.5 + 0.14 * smooth((q - 1.22) / 0.60); let p = { ...base, ...blend(pickFeet(this.pup.stand({ smile: 0.9 })), pickFeet(base), sat) };
      if (sat < 0.999) { const still = Math.max(sat, q < 0 ? after(t, go - 0.45, 0.2) * (1 - after(t, go + 0.24, 0.1)) : after(q, 2.3, 0.2)); p = q > 0.2 && q < 1.2 ? gallop(p, p.feet, far / PUP, { long: 0.26, high: 0.030 * (1 - still), fold: 1.0, wild: 0.7 * (1 - still), lift: 0.022 * (1 - still) }) : trot(p, p.feet, far / PUP, { long: 0.17, high: 0.022 * (1 - still), fold: 0.9 * (1 - still), spring: 0.012 * (1 - still) }); }
      s.pup = { ...p, x, z, yaw, spot: mixPlace(CHILD, seen, during(t, 0.8, K.stops + 0.5, 0.3)), wag: 1.4, tongue: 0.5 * during(t, go + 1.2, 8.2, 0.5), jaw: 0.28 * during(t, go + 1.0, 8.4, 0.5), earL: [0.6 * during(q, 0, 1.2, 0.2), 0, 0], earR: [0.6 * during(q, 0, 1.2, 0.2), 0, 0], head: [headTo(base, seen, 0.5 * during(t, go + 1.0, K.stops + 0.6, 0.3)), 0, 0] };
    }
  }
}
/** A hand whole: what is not said of it. */
export const HAND = { off: 0, along: 0.42, much: 1, let: 0 };
const REST_TOP = { ring: -1.2, lean: 0, turn: 0, blur: 0, wound: 1, spin: 0, held: true, hum: 0 };
/** A way through the air from `a` to `b`, `up` higher in its middle. */
export const arc = (a, b, k, up = 0) => { const e = smooth(k); return [mix(a[0], b[0], e), mix(a[1], b[1], e) + up * Math.sin(Math.PI * e), mix(a[2], b[2], e)]; };
export const mixPlace = (a, b, k) => { const e = clamp01(k); return [mix(a[0], b[0], e), mix(a[1], b[1], e), mix(a[2], b[2], e)]; };
/** A place over the rails, `s` metres along them. */
const onRail = (s, y = 0.12) => { const [x, z] = line.at(s); return [x, y, z]; };
/** Only what says how a dog stands or sits. */
export const pickFeet = (p) => ({ hip: p.hip, pitch: p.pitch, arch: p.arch, neck: p.neck, feet: p.feet, tail: p.tail });
const unsit = (pup, p, k) => blend(pickFeet(p), pickFeet(pup.stand()), k);
/** How far a dog at `p` turns its head to look at a place. */
export const headTo = (p, at, much) => { const a = Math.atan2(at[0] - p.x, at[2] - p.z) - p.yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); return Math.max(-0.75, Math.min(0.75, d)) * clamp01(much); };

