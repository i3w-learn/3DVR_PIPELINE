/**
 * How the children of "Birds and their nests" (kiwaad.js) move: run, walk and jump, as true movement. Every foot comes down on a spot of the ground and stays there until
 * it is lifted: it rolls from the heel over the ball to the toes, and the toes bend. The body falls and rises over it, hips and shoulders turn against each
 * other, the arms swing against the legs.
 *
 * All is a pure sum of the second: nothing is added up from picture to picture. A gait knows its way (`way(s)`: place and turn after `s` metres), how far it has
 * come (`far(t)`) and how many double steps a second (`rate`). A foot's spot is where the body is when it passes over it, so steps grow short by themselves when
 * the body slows down. Registers nothing.
 */
import { TAU, clamp01, mix, smooth, track } from './kiwaad-stuff.js';

/** `down`: the part of a double step that a foot stands; `mid`: when in it the body passes over; `lift`: how high it is folded up; `bob`: how far the body goes up and down; `lean`. */
export const STYLE = {
  run: { down: 0.35, mid: 0.125, lift: 0.17, bob: 0.03, low: 0.031, lean: 0.17, hips: 0.2, chest: 0.34, arm: 0.95, bend: 1.62, wide: 0.42, strike: 0.05, off: 0.95, roll: 0.02 },
  walk: { down: 0.61, mid: 0.25, lift: 0.042, bob: 0.0145, low: 0.0175, lean: 0.0, hips: 0.21, chest: 0.30, arm: 0.60, bend: 0.36, wide: 0.66, strike: 0.42, off: 0.72, roll: 0.075 },
};
const BALL = 0.44, HEEL = -0.24, TOE = 0.016;
/** The ankle when the foot stands with its heel up by `a` on the ball of the foot (or, less than 0, its toes up on the heel): [ahead, up] from where the ankle is when the sole lies flat. */
const rolled = (a, foot, ankle) => { const z0 = a > 0 ? BALL * foot : HEEL * foot, y0 = a > 0 ? TOE : 0, c = Math.cos(a), s = Math.sin(a), y = ankle - y0; return [z0 - z0 * c + y * s, y0 + y * c + z0 * s]; };
/** A foot flat on its spot, heel up by `a`: what `legs` of a person wants. `[x, z]` where the ankle would be with the sole flat, `yaw` how it is turned, all in the person's own metres. */
export function foot(h, [x, z], yaw, a, up = 0, bend = Math.max(0, a)) { const [d, y] = rolled(a, h.foot, h.ankle); return { at: [x + Math.sin(yaw) * d, y + up, z + Math.cos(yaw) * d], toe: { yaw, pitch: a, roll: 0, bend: Math.min(0.9, bend) } }; }

/** An arm that swings from the shoulder: `a` forward from straight down, `b` how far the elbow is bent, `out` away from the body. In the chest's own directions, so it goes along when the body leans. */
export function swing(p, i, a, b, { out = 0.12, across = 0.16, hand, palm = [-1, 0, 0], lift = 0, wrist = 0 } = {}) {
  const s = i ? -1 : 1, { up, fore } = p.info, S = p.info.arms[i].shoulder, u = [s * out, -Math.cos(a), Math.sin(a)], f = [-s * across, -Math.cos(a + b), Math.sin(a + b)], one = (v) => { const l = Math.hypot(...v); return v.map((e) => e / l); }, U = one(u), F = one(f), E = S.map((v, q) => v + U[q] * up), W = E.map((v, q) => v + F[q] * fore), dir = (v) => p.chestWay(...v);
  const H = one([-s * across * 0.6, -Math.cos(a + b + wrist), Math.sin(a + b + wrist)]);
  return { own: true, at: p.onChest(...W).toArray(), along: dir(H), palm: dir([s * palm[0] * 1, palm[1], palm[2]]), elbow: dir(E.map((v, q) => v - (S[q] + W[q]) / 2)), hand, lift };
}

export class Gait {
  constructor({ way, far, rate, t0 = 0, style = 'walk', half = 0.05, out = 0.1 }) { Object.assign(this, { way, far, rate, t0, half, out, S: STYLE[style] }); }
  #spot(i, n) { const { S, rate, t0 } = this, t = t0 + (n + S.mid - i / 2) / rate, [x, z, yaw] = this.way(this.far(t)), s = i ? -1 : 1, w = this.half * S.wide; return { x: x + Math.cos(yaw) * s * w, z: z - Math.sin(yaw) * s * w, yaw: yaw + s * this.out, s: this.far(t) }; }
  /** Everything about second `t` for a person whose sizes are `h`: { stand, hips, back, legs, beat, much, land: [[x, z, how long ago]] }. */
  at(t, h) {
    const { S, rate, t0 } = this, beat = rate * (t - t0), s = this.far(t), [x, z, yaw] = this.way(s), v = (this.far(t + 0.05) - this.far(t - 0.05)) / 0.1, c = Math.cos(yaw), q = Math.sin(yaw), own = (X, Z) => [(X - x) * c - (Z - z) * q, (X - x) * q + (Z - z) * c], ahead = [], air = []; let much = 0;
    const legs = [0, 1].map((i) => {
      const w = beat + i / 2, n = Math.floor(w), f = w - n, a = this.#spot(i, n), stride = (o, p) => clamp01(Math.abs(p.s - o.s) / (S.lift > 0.1 ? 0.9 : 0.5));
      const after0 = this.#spot(i, n + 1), before = this.#spot(i, n - 1), k1 = stride(before, a), k2 = stride(a, after0); much = Math.max(much, Math.min(k1, k2));
      /* on the ground: heel, sole, ball, toes */ const strike = -S.strike * k1, off = S.off * k2, pitch = (k) => (k < 0.16 ? strike * (1 - smooth(k / 0.16)) : off * smooth((k - 0.46) / 0.54) ** 1.25);
      if (f < S.down) { const [X, Z] = own(a.x, a.z), l = foot(h, [X, Z], a.yaw - yaw, pitch(f / S.down)); ahead[i] = l.at[2]; air[i] = 0; return l; }
      /* in the air: folded up behind, drawn through, stretched out ahead */ const u = (f - S.down) / (1 - S.down), g = u * u * (3 - 2 * u), A = own(a.x, a.z), B = own(after0.x, after0.z), y0 = a.yaw - yaw, y1 = after0.yaw - yaw, from = foot(h, A, y0, off), to = foot(h, B, y1, -S.strike * k2), lift = S.lift * k2 + 0.018 * Math.min(1, k2 * 8), high = S.lift > 0.1 ? Math.sin(Math.PI * u ** 0.78) ** 1.15 : Math.sin(Math.PI * u ** 0.85), turn = track(u, S.lift > 0.1 ? [[0, off], [0.3, off * 1.45], [0.72, 0.12 * k2], [1, -S.strike * k2]] : [[0, off], [0.22, off * 1.1], [0.68, -0.1 * k2], [1, -S.strike * k2]]);
      ahead[i] = mix(from.at[2], to.at[2], g); air[i] = 1; return { at: [mix(from.at[0], to.at[0], g), mix(from.at[1], to.at[1], g) + lift * high, ahead[i]], toe: { yaw: mix(y0, y1, g), pitch: turn, roll: 0, bend: off * 0.9 * (1 - smooth(u / 0.35)) } };
    });
    const m = this.much = smooth(clamp01(Math.abs(v) * 2.2)), swings = Math.sin(TAU * (beat - S.mid) + Math.PI / 2), /* 1 when the left foot is ahead */ lead = Math.max(-1, Math.min(1, (ahead[0] - ahead[1]) / (S.lift > 0.1 ? 0.42 : 0.3))); void swings;
    const y = m * (-S.low - S.bob * Math.cos(2 * TAU * (beat - (S.lift > 0.1 ? 0.155 : 0.055)))), side = Math.sin(TAU * (beat - S.down / 2) + Math.PI / 2);
    return { stand: [x, 0, z, yaw], hips: { at: [0.012 * m * side * (S.lift > 0.1 ? 0.5 : 1), y, 0], yaw: -S.hips * lead * m, pitch: S.lean * 0.45 * m, roll: S.roll * side * m }, back: { yaw: (S.hips + S.chest) * lead * m, pitch: S.lean * 0.6 * m, roll: -S.roll * 1.2 * side * m }, legs, lead: lead * m, beat, much: m, y };
  }
  /** Arms that go against the legs. */
  arms(g, hand) { const { S } = this, m = g.much, run = S.lift > 0.1; return [0, 1].map((i) => (p) => { const w = (i ? 1 : -1) * g.lead, a = (run ? 0.02 : 0.05) + S.arm * w * (w > 0 ? 0.95 : 1.05), b = run ? S.bend + 0.38 * w : S.bend * (0.75 + 0.55 * Math.max(0, w)) + 0.05; return swing(p, i, mix(0.06, a, m), mix(0.2, b, m), { out: run ? 0.24 : 0.17, across: run ? 0.2 + 0.18 * Math.max(0, w) : 0.02, hand }); }); }
  /** Where and when a foot came down in the last `back` seconds: [x, z, seconds ago, which]. */
  lands(t, back = 1.7) { const out = []; for (const i of [0, 1]) { const w = this.rate * (t - this.t0) + i / 2; for (let n = Math.floor(w); n > w - back * this.rate; n -= 1) { const a = this.#spot(i, n), b = this.#spot(i, n - 1), age = (w - n) / this.rate; if (Math.abs(a.s - b.s) > 0.25) out.push([a.x, a.z, age, i, n]); } } return out; }
}

/** The parts of one jump, in seconds: down into the knees, the push, the flight, the landing, up again. */
export const JUMP = { down: 0.44, push: 0.15, fly: 0.5, land: 0.17, rise: 0.4, high: 0.26 };
export const LONG = JUMP.down + JUMP.push + JUMP.fly + JUMP.land + JUMP.rise;
/** One jump, `u` seconds after it began, `far` metres ahead; `big` 1 as usual. Gives hips, back, legs, arms and how far it has come. */
export function jump(u, h, far = 0.34, big = 1, slow = 1) {
  const J = JUMP, t = u / slow, a = J.down, b = a + J.push, c = b + J.fly, d = c + J.land, e = d + J.rise, H = J.high * big, deep = -0.16 * big, top = 0.036, low = -0.03; let y = 0, go = 0, heel = 0, up = 0, arm = 0.06, bend = 0.25, lean = 0, tuck = 0, k;
  if (t <= 0 || t >= e) return { hips: { at: [0, 0, 0] }, back: {}, go: t >= e ? far : 0, y: 0, air: 0, arm, bend, legs: (z0) => [0, 1].map((i) => foot(h, [(i ? -1 : 1) * h.hx * 1.08, z0], (i ? -1 : 1) * 0.12, 0)) };
  if (t < a) { k = smooth(t / (a * 0.92)); y = deep * k; lean = 0.62 * k; arm = mix(0.06, -1.05, k); bend = mix(0.25, 0.3, k); heel = 0.16 * k; go = -0.03 * k; }
  else if (t < b) { k = (t - a) / J.push; y = mix(deep, top, k ** 1.45); lean = mix(0.62, -0.02, smooth(k)); arm = mix(-1.05, 2.05, k ** 1.2); bend = mix(0.3, 0.5, k); heel = mix(0.16, 0.95, smooth(k)); go = mix(-0.03, 0.1 * far, k * k); }
  else if (t < c) { k = (t - b) / J.fly; up = 4 * H * k * (1 - k); y = mix(top, low, smooth(k)); lean = mix(-0.02, 0.24, smooth((k - 0.35) / 0.65)); arm = track(k, [[0, 2.05], [0.35, 2.75], [0.7, 2.2], [1, 1.25]]); bend = mix(0.5, 0.35, k); heel = track(k, [[0, 0.95], [0.4, 0.75], [1, 0.12]]); go = mix(0.1, 0.95, k) * far; tuck = Math.sin(Math.PI * k) ** 1.2; }
  else if (t < d) { k = (t - c) / J.land; const s = 1 - (1 - k) ** 2; y = mix(low, deep * 0.95, s); lean = mix(0.24, 0.6, s); arm = mix(1.25, 0.35, s); bend = mix(0.35, 0.6, s); heel = 0.12 * (1 - smooth(k * 2.2)); go = mix(0.95, 1, s) * far; }
  else { k = smooth((t - d) / J.rise); y = deep * 0.95 * (1 - k) + 0.012 * Math.sin(Math.PI * k) ** 2; lean = 0.6 * (1 - k); arm = mix(0.35, 0.06, k); bend = mix(0.6, 0.25, k); go = far; }
  const legs = (z0 = 0) => [0, 1].map((i) => { const s = i ? -1 : 1, X = s * h.hx * 1.08, yaw = s * 0.12; if (t < b) return foot(h, [X, z0 - go], yaw, heel); if (t >= c) return foot(h, [X, z0 + far - go], yaw, heel); /* in the air the feet hang behind, then reach ahead for the ground */ const f = foot(h, [X, z0 + mix(-0.1 * far, 0.05 * far, smooth(k)) - 0.075 * tuck + 0.02 * s * tuck], yaw, heel, 0, 0.2); return { ...f, at: [f.at[0], f.at[1] + up + (0.06 + 0.012 * s) * tuck * big, f.at[2]] }; });
  return { hips: { at: [0, y + up, 0.055 * (y / deep) * -1], pitch: lean * 0.62 }, back: { pitch: lean * 0.55 }, go, y, up, air: t > b && t < c ? 1 : 0, arm, bend, legs, lean };
}
