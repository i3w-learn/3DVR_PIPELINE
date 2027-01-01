/**
 * WHO DOES WHAT in "Action words" (subah.js), second by second. Every scene is a pure sum of the step's own second, of the language (its word comes at another second), of the
 * card that was chosen and of what was touched. `scene()` gives for one moment: how brother and sister stand and move, where duck and bird are, what lies about, from where it is
 * seen, which hour it is, where dust rises. Here: the first six steps and what all steps share; the other six are in subah-natak2.js.
 *
 * Each step has a place of its own (`Frame`): there `u` goes to the right and `v` towards the child, whichever way the child looks. The movement goes on as long as its word
 * stands. Run, walk and jump are worked out in subah-chaal.js. Registers nothing.
 */
import { Gait, LONG, foot, jump, swing } from './subah-chaal.js';
import { LANE } from './subah-gaon.js';
import { HANDS } from './subah-tan.js';
import { TAU, after, blend, clamp01, during, mix, smooth, some, track } from './subah-stuff.js';

export const REST = { smile: 1.0, browUp: 0.24, wide: 0.35, glad: 0.05 }, GLAD = { smile: 1.2, browUp: 0.32, wide: 0.38, glad: 0.07 }, PUFF = { oh: 0.42, smile: 0.55, browUp: 0.35, wide: 0.3 }, EFFORT = { smile: 0.75, browIn: 0.25, browUp: 0.1, wide: 0.3 }, WHISTLE = { kiss: 0.92, browUp: 0.42, wide: 0.25, glad: 0.1 };
/** Two laughs: he laughs with an open mouth and round eyes, she with a broad smile and eyes that nearly shut. */
const LAUGHS = { raju: [{ laugh: 0.58, smile: 0.62, glad: 0.14, browUp: 0.38, wide: 0.2 }, { laugh: 0.50, smile: 0.7, glad: 0.45, browUp: 0.3 }], mini: [{ laugh: 0.36, smile: 0.95, glad: 0.42, browUp: 0.26 }, { laugh: 0.46, smile: 0.85, glad: 0.72, browUp: 0.2 }] };
export const laughs = (who, t, from) => blend(...LAUGHS[who], during(t, from + 0.05, from + 0.7, 0.12, 0.2) + 0.7 * during(t, from + 1.2, from + 1.7, 0.12, 0.2));
const AHEAD = Math.PI / 2, RUN = 2.0, WALK = 0.62;

/** A place where something is done: its middle (`x`, `z`) and which way the child looks there (`a`: 0 to the pond, more than 0 to the right). */
export class Frame { constructor(x, z, a = 0) { Object.assign(this, { x, z, a, c: Math.cos(a), s: Math.sin(a) }); } P(u, v) { return [this.x + u * this.c - v * this.s, this.z + u * this.s + v * this.c]; } at(u, y, v) { const [x, z] = this.P(u, v); return [x, y, z]; } yaw(l = 0) { return l - this.a; } way(u, y, v) { return [u * this.c - v * this.s, y, u * this.s + v * this.c]; } }
export const PLACE = { hello: new Frame(0.06, LANE), jump: new Frame(9.53, -2.42, 0.35), clap: new Frame(4.35, -4.75, 0.05), wave: new Frame(4.39, 9.40, 3.02) };

/** Along a straight way to the right. */
const straight = (x0, z = LANE) => (s) => [x0 + s, z, AHEAD];
/** Round and round in a long ring, for a headset, where the view does not go along: near side to the right, far side back. */
/** Where on its round a runner must begin so that he passes in front of the child at the word: `far` metres run by then. */
const starts = (far, half, r) => { const L = 4 * half + 2 * Math.PI * r; return ((((half - far) % L) + L) % L) + L; };
const ring = (x, z, half, r) => { const L = 4 * half + 2 * Math.PI * r; return (s0) => { let s = ((s0 % L) + L) % L; if (s < 2 * half) return [x - half + s, z + r, AHEAD]; s -= 2 * half; if (s < Math.PI * r) { const a = s / r; return [x + half + Math.sin(a) * r, z + Math.cos(a) * r, AHEAD + a]; } s -= Math.PI * r; if (s < 2 * half) return [x + half - s, z - r, AHEAD + Math.PI]; s -= 2 * half; const a = s / r; return [x - half - Math.sin(a) * r, z - Math.cos(a) * r, AHEAD + Math.PI + a]; }; };
/** So many metres at speed `v` until second `end`, then slower and to a stand within `slow` seconds. */
const goes = (v, end, slow) => (t) => (t < end ? v * t : v * end + v * slow * (() => { const k = clamp01((t - end) / slow); return k - (k * k) / 2; })());

export class Natak {
  constructor(plan, log) { this.plan = plan; this.log = log; this.lang = 'en'; this.gaits = {}; this.mood = { ask: 0, glad: 0, no: 0, to: null }; this.touch = null; }
  act(i) { return this.plan.steps[i].act; }
  cue(i) { const c = this.plan.steps[i].cue; return c ? c[this.lang] ?? c.en : 0; }
  long(i) { return this.plan.steps[i].length; }
  /** The second at which the children's turn begins in step `i`; far away when the step has no question. */
  yours(i) { const y = this.plan.steps[i].yours; return y ? y[this.lang] ?? y.en : 1e6; }
  /** From where it is seen. `flat`, `lens`: { d: how far before the middle, y: how high the eye, u: how far to the right }; `zoom`, `sky`: the flat picture; `aside`: how far the picture makes room for the cards at the right. */
  sees(F, lens, { d = 3, y = 0.74, u = 0, zoom = 2.3, sky = 0.42 }, worn = {}, aside = 0) { const w = { d: 1.3, y: 1.12, u: 0, ...worn }; return lens ? { at: F.at(w.u, w.y, w.d), yaw: F.a, zoom, sky } : { at: F.at(u + aside * 0.262 * ((1.678 * d) / zoom) * 1.778, y, d), yaw: F.a, zoom, sky }; }
  /** How the standing person moves from hip to hip: nobody is a post. */
  stands(p, [x, z, yaw], t, more = {}) { const h = p.info, w = Math.sin(t * 0.9 + (p.who === 'raju' ? 1.4 : 0)), l = (i) => foot(h, [(i ? -1 : 1) * h.hx * 1.15, i ? 0.012 : -0.008], (i ? -1 : 1) * 0.2, 0); return { stand: [x, 0, z, yaw], hips: { at: [0.012 * w, -0.006, 0], roll: -0.03 * w }, back: { pitch: 0.02, roll: 0.035 * w }, legs: [l(0), l(1)], arms: [0, 1].map((i) => (q) => swing(q, i, 0.05 + 0.03 * w, 0.22, { out: 0.15, across: 0.05, hand: HANDS.soft })), feel: REST, tilt: 0.05 * w, ...more }; }
  gait(key, make) { return (this.gaits[key] ??= make()); }
  /** The arm raised beside the face, the hand higher than the head: the whole forearm goes to and fro, the hand comes late and the fingers last. `much`: 1 as usual. */
  waves(p, i, t, much = 1, slow = 1) { const s = i ? -1 : 1, { up, fore } = p.info, S = p.info.arms[i].shoulder, w = TAU * 1.5 * t * slow, a = 0.10 + 0.50 * much * Math.sin(w), b = a + 0.36 * much * Math.sin(w - 1.25), late = Math.sin(w - 2.1), one = (v) => { const l = Math.hypot(...v); return v.map((e) => e / l); }, U = one([s * (0.92 + 0.06 * Math.sin(w)), 0.42, 0.30]), F = one([s * Math.sin(a), Math.cos(a), 0.12]), E = S.map((v, q) => v + U[q] * up + (q === 1 ? 0.02 : 0)), W = E.map((v, q) => v + F[q] * fore), dir = (v) => p.chestWay(...v); return { own: true, at: p.onChest(...W).toArray(), along: dir([s * Math.sin(b), Math.cos(b), 0.05]), palm: dir([0.10 * late, -0.05, 1]), elbow: dir(E.map((v, q) => v - (S[q] + W[q]) / 2)), hand: HANDS.open.map((f, k) => [f[0], ...f.slice(1).map((v) => v + (k ? 0.10 + 0.13 * late * much : 0))]), lift: 0.03 }; }
  /** Clapping: `f` how far between two claps (0 the hands meet). Elbows out, the hands wide apart between; they meet crosswise, not like hands that greet. */
  claps(p, f, big = 1) { const h = p.info, k = h.hand, gap = Math.sin(Math.PI * (((f % 1) + 1) % 1) ** 0.86) ** 0.8, y = h.chest + 0.03; return [0, 1].map((i) => { const s = i ? -1 : 1; return { own: true, at: p.onChest(s * (0.112 * k + (0.125 + 0.035 * big) * gap) - 0.004, y + (i ? 0.012 : -0.012) + 0.035 * big * gap, 0.175 - 0.03 * gap).toArray(), along: p.chestWay(s * 0.35 * gap + (i ? 0.16 : -0.05), i ? 0.55 : 0.92, i ? 0.85 : 0.42), palm: p.chestWay(-s, 0.10 * gap, 0.30 * gap), elbow: p.chestWay(s, -0.12, -0.15), hand: blend(HANDS.flat, HANDS.open, 0.75 * gap), lift: 0.006 * gap }; }); }
  /** Clapping along: both arms from what they did to the clap, by `on`; `w` counts the claps. */
  clapping(s, w, on, big = 1) { if (on <= 0) return s; s.arms = this.mixArms(s.arms, [0, 1].map((i) => (p) => this.claps(p, w, big)[i]), on); const down = (0.5 + 0.5 * Math.cos(TAU * w)) * on; s.hips.at = [s.hips.at[0] * 1.4, s.hips.at[1] - 0.016 * down, s.hips.at[2]]; s.back = { ...s.back, pitch: (s.back.pitch ?? 0) + 0.04 * down }; s.nod = (s.nod ?? 0) + 0.05 * down; return s; }
  /** Small lights that fly out where two hands meet: `w` counts the claps, `beat` how long one lasts. */
  glints(out, who, w, beat, on, i = 0) { if (on < 0.6) return; const n = Math.floor(w), age = (w - n) * beat; if (age < 0.34) out.glints.push({ who, age, n: n + i * 50 }); }
  mixArms(a, b, k) { return [0, 1].map((i) => (p) => { const f = (x) => { let v = typeof x[i] === 'function' ? x[i](p) : x[i]; if (!v) v = { ...p.hang(i), own: true }; return { hand: HANDS.soft, lift: 0, elbow: p.wayToRoom([0, -1, 0]), ...v }; }; const q = typeof k === 'function' ? k(i) : k; return q <= 0 ? f(a) : q >= 1 ? f(b) : { ...blend(f(a), f(b), q), own: true }; }); }

  /** One moment. `lens`: seen in a headset. */
  scene(i, t, clock, lens) {
    const act = this.act(i), { raju: R, mini: M } = this.log.all, c = this.cue(i), L = this.long(i), out = { act, people: {}, dust: [], glints: [], rings: [], things: {}, hour: this.hour(i, t), view: null, steps: [] }; if (!R.done || !M.done) return out; const Y = this.yours(i), aside = after(t, Y - 0.35, 1.5); (this[act] ?? this.rest).call(this, out, { i, t, c, L, Y, aside, clock, lens, R, M }); this.answers(out, t, lens); return out;
  }
  /** The morning goes on from step to step: [hour, hour, how far between]. */
  hour(i, t) { const H = [['morning', 'morning'], ['morning', 'early'], ['early', 'early'], ['early', 'early'], ['early', 'early'], ['early', 'fresh'], ['fresh', 'fresh'], ['fresh', 'blue'], ['blue', 'blue'], ['shade', 'shade'], ['blue', 'blue'], ['blue', 'blue']][i]; return [H[0], H[1], smooth(t / this.long(i))]; }

  /** What a card or a touch adds to what they do: at a card that fits everybody is glad; a child that is touched does its own once more, slower and larger, at the next touch it laughs and hops. */
  answers(out, t) {
    const { glad, no, ask } = this.mood; for (const [w, s] of Object.entries(out.people)) { if (!s || s.asleep) continue; if (glad > 0) s.feel = blend(s.feel, laughs(w, t, t - 0.4), glad * (s.busy ?? 1)); if (no > 0) s.tilt = (s.tilt ?? 0) + 0.10 * no * (s.busy ?? 1); void ask;
      this.touch?.of(w, (n, q) => { const k = smooth(q / 0.2) * (1 - smooth((q - 1.5) / 0.6)); s.feel = blend(s.feel, laughs(w, q, 0.1), k); if (n) { /* a hop */ const u = q - 0.05, up = u > 0 && u < 0.42 ? 0.09 * 4 * (u / 0.42) * (1 - u / 0.42) : 0; if (s.seated) { s.hips = { ...s.hips, at: s.hips.at.map((v, e) => (e === 1 ? v + 0.12 * up : v)) }; s.tilt = (s.tilt ?? 0) + 0.16 * Math.sin(q * 9) * Math.exp(-q * 1.6); } else { s.stand = s.stand.map((v, e) => (e === 1 ? v + up : v)); s.tilt = (s.tilt ?? 0) + 0.12 * k; } } else { s.tilt = (s.tilt ?? 0) - 0.13 * k; s.big = k; } }); }
  }
  /** How strongly somebody was touched for the first time: then the own action is larger, 0 to 1. */
  bigger(w) { let k = 0; this.touch?.of(w, (n, q) => { if (!n) k = Math.max(k, smooth(q / 0.3) * (1 - smooth((q - 2.4) / 0.8))); }); return k; }

  hello(out, { t, lens, R, M }) {
    const F = PLACE.hello, view = out.view = this.sees(F, lens, { d: 3, zoom: 2.22, sky: 0.425 }), eye = view.at, look = [eye[0], 0.95, eye[2]], stretch = during(t, 2.4, 5.2, 0.7), hi = during(t, 0.15, 2.6, 0.35), k = t - 5.5, J = jump(k, M.info, 0, 0.62), one = during(t, 5.7, 8.7, 0.35);
    const r = this.stands(R, [...F.P(-0.36, 0.1), 0.14], t, { look: blend(look, [0.5, 0.95, LANE + 0.2], during(t, 5.5, 7.2, 0.3)), feel: blend(GLAD, laughs('raju', t, 6.2), during(t, 5.9, 8.8, 0.3)) }), m = this.stands(M, [...F.P(0.36, 0.14), -0.16], t, { look, feel: blend(GLAD, laughs('mini', t, 6.0), during(t, 5.6, 8.8, 0.3)) });
    m.arms = this.mixArms(m.arms, [m.arms[0], (p) => this.waves(p, 1, t)], hi); /* he stretches: up on his toes, both arms to the sky */ r.arms = this.mixArms(r.arms, [0, 1].map((n) => (p) => swing(p, n, 2.95, 0.12, { out: 0.26, across: 0.1 * Math.sin(t * 1.2), hand: HANDS.open })), stretch); r.legs = [0, 1].map((n) => foot(R.info, [(n ? -1 : 1) * R.info.hx * 1.15, 0], (n ? -1 : 1) * 0.2, 0.7 * stretch)); r.hips.at = [0, -0.006 + 0.036 * stretch, 0]; r.back = { pitch: 0.02 - 0.1 * stretch, roll: 0.12 * stretch * Math.sin(t * 1.5) };
    this.clapping(r, (t - 6.0) / 0.5, one * (1 - stretch), 0.7); if (k > 0 && k < LONG) { m.hips = J.hips; m.back = J.back; m.legs = J.legs(0); m.arms = [0, 1].map((n) => (p) => swing(p, n, Math.min(J.arm, 2.2), J.bend, { out: 0.55 })); } else if (k >= LONG) this.clapping(m, (t - 6.08) / 0.5, during(t, 5.5 + LONG, 8.8, 0.35), 0.7);
    out.people = { raju: r, mini: m }; out.spot = [0, LANE];
  }
  run(out, { t, c, L, lens, R }) {
    const end = L - 1.7, x0 = 1.0 - RUN * (end + 0.45), g = lens ? this.gait(`runLens${this.lang}`, () => new Gait({ way: ring(0.05, LANE - 0.24, 0.66, 0.36), far: ((go, own) => (s) => go(s) + own)(goes(RUN, end + 0.1, 0.9), starts(goes(RUN, end + 0.1, 0.9)(c + 0.3), 0.66, 0.36)), rate: 1.56, style: 'run' })) : this.gait(`run${L}`, () => new Gait({ way: straight(x0), far: goes(RUN, end, 0.9), rate: 1.56, style: 'run' }));
    const s = g.at(t, R.info), [x, , z, yaw] = s.stand, eye = lens ? [0.05, 1.12, LANE + 1.38] : [x + 0.42 * s.much, 0.74, 0], fw = [Math.sin(yaw), Math.cos(yaw)], m = s.much, tired = after(t, end + 0.75, 0.5), toUs = [eye[0], 1.0, eye[2]];
    s.look = blend(blend([x + fw[0] * 2.2, 0.95, z + fw[1] * 2.2], toUs, 0.4), toUs, 1 - m); s.feel = blend(blend({ ...GLAD, laugh: 0.36 }, PUFF, 0.35), { ...PUFF, laugh: 0.3, oh: 0.3 + 0.2 * Math.sin(t * 9) }, 1 - m); s.arms = g.arms(s, HANDS.fist); s.nod = -0.1 * m;
    /* he stands and is out of breath: hands on the thighs, the back goes up and down */ if (tired > 0) { const b = Math.sin(t * 7.5), h = R.info; s.stand[3] = yaw - 0.75 * tired; s.legs = [0, 1].map((n) => blend(s.legs[n], foot(h, [(n ? -1 : 1) * h.hx * 1.3, 0], (n ? -1 : 1) * 0.2, 0), tired)); s.back = blend(s.back, { pitch: 0.34 + 0.035 * b, yaw: 0, roll: 0 }, tired); s.hips = blend(s.hips, { at: [0, -0.035, -0.04], yaw: 0, pitch: 0.24, roll: 0 }, tired); s.nod = -0.24 * tired; s.arms = this.mixArms(s.arms, [0, 1].map((n) => (p) => { const e = n ? -1 : 1; return { own: true, at: [e * (h.hx + 0.035), h.hip - 0.075, 0.075], along: [e * -0.25, -0.8, 0.5], palm: [e * -0.3, -0.5, -0.8], elbow: [e, 0.1, -0.4], hand: HANDS.flat }; }), tired); }
    out.people = { raju: s }; for (const [X, Z, age, n, k] of g.lands(t)) out.dust.push([X - fw[0] * 0.06, Z, age, 0.095, 0.62, k * 2 + n]); out.steps = g.lands(t, 0.2); out.view = { at: eye, zoom: 2.36, sky: 0.418 }; out.spot = [x, z];
  }
  /** Three puddles lie in a row: she jumps over one after the other, and every one trembles when she lands. */
  jump(out, { t, c, L, lens, R, M }) {
    const F = PLACE.jump, far = 0.56, own = 1.02, dir = [Math.sin(own), Math.cos(own)], gap = LONG + 0.12, first = c - 0.5, many = 3, n = Math.floor((t - first) / gap), u = t - first - Math.max(0, n) * gap, on = n >= 0 && n < many, warm = during(t, 0.35, first, 0.25, 0.2), h = M.info, J = jump(on ? u : -1, h, far), s0 = Math.min(Math.max(n, 0), many) * far + (on ? J.go : 0), U = -0.80 + s0 * dir[0], W = -0.42 + s0 * dir[1], [X, Z] = F.P(U, W), view = out.view = this.sees(F, lens, { d: 3, zoom: 2.12, sky: 0.435 }, { d: 1.30, u: -0.10 }), eye = view.at, toUs = [eye[0], 1, eye[2]];
    const m = this.stands(M, [X, Z, F.yaw(own)], t); /* before the first she swings her arms and bobs */ const bob = warm * Math.abs(Math.sin((t - 0.35) * 4.4)); m.hips = { at: [0, -0.045 * bob, 0], pitch: 0.12 * bob }; m.back = { pitch: 0.1 * bob }; m.arms = [0, 1].map((i) => (p) => swing(p, i, 0.06 - 0.75 * bob, 0.3, { out: 0.2 }));
    m.legs = J.legs(0); const sway = 0.012 * Math.sin(t * 0.9); m.hips.at[0] = sway; if (on) { /* in the air the arms go up beside the head, never before the face */ const air = during(u, 0.5, 1.25, 0.2, 0.25); m.hips = { ...J.hips, at: [sway, J.hips.at[1], J.hips.at[2]] }; m.back = J.back; m.arms = [0, 1].map((i) => (p) => swing(p, i, J.arm * (1 - 0.12 * air) - (i ? 0.35 : 0) * air, J.bend * (1 - 0.6 * air), { out: 0.24 + (i ? 1.25 : 0.7) * air, across: (i ? -1.1 : -0.6) * air, hand: air > 0.3 ? HANDS.open : HANDS.soft })); /* what hangs from her head comes late */ m.fling = [0, -0.9 * ((jump(u + 0.04, h, far).up ?? 0) + jump(u + 0.04, h, far).y - (jump(u - 0.06, h, far).up ?? 0) - jump(u - 0.06, h, far).y) / 0.1 * 0.16, 0]; }
    const done = after(t, first + many * gap, 0.4), w3 = F.way(dir[0], 0, dir[1]), ahead = [X + w3[0] * 0.9, 0.2, Z + w3[2] * 0.9]; m.look = blend(toUs, ahead, on ? during(u, 0.0, 0.62, 0.2) * 0.62 : 0); m.stand[3] -= 0.85 * done; m.feel = on ? track(u, [[0, GLAD], [0.4, EFFORT], [0.62, laughs('mini', 0, 1)], [1.15, laughs('mini', 0.4, 0)], [1.6, GLAD]]) : blend(GLAD, laughs('mini', t, first + many * gap), Math.max(0.3, done)); m.nod = on ? -0.3 * (J.lean ?? 0) : 0;
    /* her brother follows her with his head, claps at every landing and laughs */ const r = this.stands(R, [...F.P(1.02, -0.62), F.yaw(-0.55)], t, { look: [X, 0.75 + 0.8 * (J.up ?? 0), Z], feel: blend(REST, laughs('raju', t, c + 0.4), during(t, c, L, 0.4)) }); this.clapping(r, (t - first - 1.05) / (gap / 4), during(t, first + 0.75, L - 0.3, 0.3), 0.8); r.hips.at[1] -= 0.02 * (J.air ? 0 : on ? 0.5 : 0); out.people = { mini: m, raju: r };
    const lands = [0, 1, 2].map((q) => t - (first + q * gap + LONG - 0.57)), pool = [0, 1, 2].map((q) => F.P(-0.80 + (q + 0.5) * far * dir[0] + 0.02, -0.42 + (q + 0.5) * far * dir[1])); out.things.pools = { list: pool, yaw: F.yaw(own), a: 0.23, b: 0.165, ages: lands.map((v) => (v > 0 ? v : 9)) }; out.splash = lands.map((v, q) => { const a = (q + 1) * far, [fx, fz] = F.P(-0.80 + a * dir[0], -0.42 + a * dir[1]); return [mix(pool[q][0], fx, 0.38), mix(pool[q][1], fz, 0.38), v, q]; }); lands.forEach((age, q) => { const a = (q + 1) * far; for (const e of [-1, 1]) { const [px, pz] = F.P(-0.80 + a * dir[0] + e * 0.06, -0.42 + a * dir[1]); out.dust.push([px, pz, age, 0.06, 0.4, q * 4 + e]); } }); out.spot = [X, Z];
  }
  /** He walks along the low wall, upright and at his ease, a leafy twig swinging in his hand, and whistles. */
  walk(out, { t, c, L, Y, aside, lens, R }) {
    const w1 = Math.min(Y - 0.6, L - 1.7), game = Y < L, v2 = 0.5, from2 = Y + 0.4, end2 = L - 1.9, x0 = -5.55, far = (s) => goes(WALK, w1, 0.7)(s) + (game && s > from2 ? (() => { const q = s - from2, k = 0.6; return v2 * (q < k ? (q * q) / (2 * k) : q - k / 2) - (s > end2 ? (() => { const e = s - end2, b = 0.7; return v2 * (e < b ? (e * e) / (2 * b) : e - b / 2); })() : 0); })() : 0);
    const key = `${lens}${L}${w1.toFixed(2)}${this.lang}`, g = this.gait(`walk${key}`, () => new Gait({ way: lens ? ring(-3.95, LANE - 0.16, 0.50, 0.30) : straight(x0, LANE - 0.1), far: lens ? ((own) => (s) => far(s) + own)(starts(far(c + 0.7), 0.50, 0.30)) : far, rate: 0.86, style: 'walk' })), s = g.at(t, R.info), [x, , z, yaw] = s.stand, m = s.much, wide = ((1.678 * 3) / 2.36) * 1.778, eye = lens ? [-3.95, 1.12, LANE + 1.42] : [x + 0.26 * m * (1 - aside) + aside * 0.262 * wide, 0.74, 0], toUs = [eye[0], 1.0, eye[2]], fw = [Math.sin(yaw), Math.cos(yaw)], big = this.bigger('raju');
    const glance = Math.max(1 - m, during(t, c - 0.1, c + 1.7, 0.4)), pipe = 1 - glance * 0.9; s.look = blend(blend([x + fw[0] * 2.2, 0.95, z + fw[1] * 2.2], toUs, 0.42), toUs, glance); s.feel = blend(GLAD, { ...WHISTLE, kiss: 0.86 + 0.1 * Math.sin(t * 7) }, pipe * m); s.tilt = 0.05 * Math.sin(TAU * s.beat) * m; s.nod = -0.02 + 0.045 * m * Math.cos(2 * TAU * s.beat); s.back.pitch = (s.back.pitch ?? 0) - 0.03; s.back.yaw *= 1 + 0.4 * big; const base = g.arms(s, HANDS.soft), st = Math.sin(TAU * s.beat + 0.5); s.arms = [base[0], (p) => swing(p, 1, 0.22 + (0.50 + 0.2 * big) * st * m, 0.42 + 0.16 * st * m, { out: 0.26, across: -0.08, hand: HANDS.rod, wrist: 0.12 + 0.45 * Math.sin(TAU * s.beat - 0.35) * m, palm: [-1, 0, 0.2] })];
    s.stand[3] = yaw - 0.45 * (1 - m) * (lens ? 0 : 1); out.things.stick = { who: 'raju', i: 1 }; out.people = { raju: s }; out.view = { at: eye, zoom: 2.36, sky: 0.418 }; out.spot = [x, z];
  }
  /** Under the mango tree both clap, she a little after him; small lights fly where the hands meet. */
  clap(out, { t, c, L, lens, R, M }) {
    const F = PLACE.clap, beat = 0.52, on = during(t, 0.4, L - 0.3, 0.3, 0.3), view = out.view = this.sees(F, lens, { d: 3, zoom: 2.24, sky: 0.425 }), eye = view.at, look = [eye[0], 0.98, eye[2]], all = {};
    for (const [n, P, u, yaw, own] of [['raju', R, -0.32, 0.12, 0], ['mini', M, 0.34, -0.14, 0.17]]) { const w = (t - c) / beat - own, at = F.P(u, 0.1), other = F.at(n === 'raju' ? 0.34 : -0.32, 0.92, 0.1), s = this.stands(P, [...at, F.yaw(yaw)], t, { look: blend(look, other, during(t, 3.4 + own, 4.7 + own, 0.35) * 0.8), feel: blend(GLAD, laughs(n, t, c + 0.7 + own * 3), during(t, c - 0.1, L, 0.3)) }); this.clapping(s, w, on, 1 + 0.6 * this.bigger(n)); s.tilt = (n === 'raju' ? 0.07 : -0.08) * on * Math.sin(Math.PI * w * 0.5 + own); this.glints(out, n, w, beat, on, n === 'raju' ? 0 : 1); all[n] = s; }
    out.people = all; out.spot = F.P(0, 0.1); out.leafy = 0.75;
  }
  /** From the step before the house she waves, on her toes when she greets loudest. */
  wave(out, { t, c, L, Y, aside, lens, M }) {
    const F = PLACE.wave, view = out.view = this.sees(F, lens, { d: 3, y: 0.96, u: 0.42 * (1 - aside), zoom: 2.3, sky: 0.415 }, { d: 1.3, y: 1.30, u: 0.05 }, aside), eye = view.at, game = Y < L, on = Math.max(during(t, 0.3, (game ? Y : L) - 0.5, 0.4, 0.35), game ? during(t, Y + 0.5, L - 0.3, 0.4, 0.35) : 0), w = Math.sin(TAU * 1.5 * t - 0.4), big = this.bigger('mini'), tip = during(t, c - 0.1, c + 1.7, 0.25) * 0.6 + big * 0.7;
    const m = this.stands(M, [...F.P(0, 0), F.yaw(0.02)], t, { look: [eye[0], eye[1] - 0.1, eye[2]], feel: blend(GLAD, laughs('mini', t, c + 0.7), during(t, c + 0.1, c + 2.8, 0.35)) }); m.stand[1] = 0.242; m.arms = this.mixArms(m.arms, [(p) => swing(p, 0, 0.10 - 0.05 * w * on, 0.5, { out: 0.32, across: 0.1, hand: HANDS.soft }), (p) => this.waves(p, 1, t, 1 + 0.35 * big, 1)], on); m.back.roll += 0.05 * on + 0.035 * w * on; m.hips.at = [-0.016 * w * on, -0.006 + 0.03 * tip, 0]; m.legs = [0, 1].map((n) => foot(M.info, [(n ? -1 : 1) * M.info.hx * 1.15, 0], (n ? -1 : 1) * 0.2, 0.55 * tip)); m.tilt = 0.08 * on - 0.04 * w * on;
    out.people = { mini: m }; out.spot = F.P(0, 0);
  }
  rest(out, { t, lens, R, M }) { const F = PLACE.hello, view = out.view = this.sees(F, lens, {}), eye = view.at, look = [eye[0], 0.95, eye[2]]; out.people = { raju: this.stands(R, [...F.P(-0.36, 0.1), 0.12], t, { look, feel: GLAD }), mini: this.stands(M, [...F.P(0.36, 0.14), -0.14], t, { look, feel: GLAD }) }; out.spot = [0, LANE]; }
}
void clamp01; void mix; void some;
