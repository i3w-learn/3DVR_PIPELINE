/**
 * What brother and sister of "Birds and their nests" (kiwaad.js) can do with their bodies: stand from hip to hip, wave, clap, point, lay a finger to the lips; and the places (`Frame`)
 * where a step is played. After "Action words". The scenes themselves: kiwaad-natak.js. Registers nothing.
 */
import { foot, swing } from './kiwaad-chaal.js';
import { HANDS } from './kiwaad-tan.js';
import { TAU, blend, during, smooth } from './kiwaad-stuff.js';

export const REST = { smile: 1.0, browUp: 0.24, wide: 0.35, glad: 0.05 }, GLAD = { smile: 1.2, browUp: 0.32, wide: 0.38, glad: 0.07 }, PUFF = { oh: 0.42, smile: 0.55, browUp: 0.35, wide: 0.3 }, EFFORT = { smile: 0.75, browIn: 0.25, browUp: 0.1, wide: 0.3 }, WHISTLE = { kiss: 0.92, browUp: 0.42, wide: 0.25, glad: 0.1 };
/** Two laughs: he laughs with an open mouth and round eyes, she with a broad smile and eyes that nearly shut. */
const LAUGHS = { raju: [{ laugh: 0.58, smile: 0.62, glad: 0.14, browUp: 0.38, wide: 0.2 }, { laugh: 0.50, smile: 0.7, glad: 0.28, browUp: 0.34 }], mini: [{ laugh: 0.36, smile: 0.95, glad: 0.26, browUp: 0.30 }, { laugh: 0.46, smile: 0.88, glad: 0.38, browUp: 0.24 }] };
export const laughs = (who, t, from) => blend(...LAUGHS[who], during(t, from + 0.05, from + 0.7, 0.12, 0.2) + 0.7 * during(t, from + 1.2, from + 1.7, 0.12, 0.2));

/** A place where something is done: its middle (`x`, `z`) and which way the child looks there (`a`: 0 to the pond, more than 0 to the right). */
export class Frame { constructor(x, z, a = 0) { Object.assign(this, { x, z, a, c: Math.cos(a), s: Math.sin(a) }); } P(u, v) { return [this.x + u * this.c - v * this.s, this.z + u * this.s + v * this.c]; } at(u, y, v) { const [x, z] = this.P(u, v); return [x, y, z]; } yaw(l = 0) { return l - this.a; } way(u, y, v) { return [u * this.c - v * this.s, y, u * this.s + v * this.c]; } }


export class Kaam {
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
  /** The arm raised beside the face, the hand higher than the head: the whole forearm goes to and fro, the hand comes late and the fingers last. `much`: 1 as usual. */
  waves(p, i, t, much = 1, slow = 1) { const s = i ? -1 : 1, { up, fore } = p.info, S = p.info.arms[i].shoulder, w = TAU * 1.5 * t * slow, a = 0.10 + 0.50 * much * Math.sin(w), b = a + 0.36 * much * Math.sin(w - 1.25), late = Math.sin(w - 2.1), one = (v) => { const l = Math.hypot(...v); return v.map((e) => e / l); }, U = one([s * (0.92 + 0.06 * Math.sin(w)), 0.42, 0.30]), F = one([s * Math.sin(a), Math.cos(a), 0.12]), E = S.map((v, q) => v + U[q] * up + (q === 1 ? 0.02 : 0)), W = E.map((v, q) => v + F[q] * fore), dir = (v) => p.chestWay(...v); return { own: true, at: p.onChest(...W).toArray(), along: dir([s * Math.sin(b), Math.cos(b), 0.05]), palm: dir([0.10 * late, -0.05, 1]), elbow: dir(E.map((v, q) => v - (S[q] + W[q]) / 2)), hand: HANDS.open.map((f, k) => [f[0], ...f.slice(1).map((v) => v + (k ? 0.10 + 0.13 * late * much : 0))]), lift: 0.03 }; }
  /** Clapping: `f` how far between two claps (0 the hands meet). Elbows out, the hands wide apart between; they meet crosswise, not like hands that greet. */
  claps(p, f, big = 1) { const h = p.info, k = h.hand, gap = Math.sin(Math.PI * (((f % 1) + 1) % 1) ** 0.86) ** 0.8, y = h.chest + 0.03; return [0, 1].map((i) => { const s = i ? -1 : 1; return { own: true, at: p.onChest(s * (0.112 * k + (0.125 + 0.035 * big) * gap) - 0.004, y + (i ? 0.012 : -0.012) + 0.035 * big * gap, 0.175 - 0.03 * gap).toArray(), along: p.chestWay(s * 0.35 * gap + (i ? 0.16 : -0.05), i ? 0.55 : 0.92, i ? 0.85 : 0.42), palm: p.chestWay(-s, 0.10 * gap, 0.30 * gap), elbow: p.chestWay(s * 0.34, -1, -0.12), hand: blend(HANDS.flat, HANDS.open, 0.75 * gap), lift: 0.006 * gap }; }); }
  /** Clapping along: both arms from what they did to the clap, by `on`; `w` counts the claps. */
  clapping(s, w, on, big = 1) { if (on <= 0) return s; s.arms = this.mixArms(s.arms, [0, 1].map((i) => (p) => this.claps(p, w, big)[i]), on); const down = (0.5 + 0.5 * Math.cos(TAU * w)) * on; s.hips.at = [s.hips.at[0] * 1.4, s.hips.at[1] - 0.016 * down, s.hips.at[2]]; s.back = { ...s.back, pitch: (s.back.pitch ?? 0) + 0.04 * down }; s.nod = (s.nod ?? 0) + 0.05 * down; return s; }
  /** Small lights that fly out where two hands meet: `w` counts the claps, `beat` how long one lasts. */
  glints(out, who, w, beat, on, i = 0) { if (on < 0.6) return; const n = Math.floor(w), age = (w - n) * beat; if (age < 0.34) out.glints.push({ who, age, n: n + i * 50 }); }
  mixArms(a, b, k) { return [0, 1].map((i) => (p) => { const f = (x) => { let v = typeof x[i] === 'function' ? x[i](p) : x[i]; if (!v) v = { ...p.hang(i), own: true }; return { hand: HANDS.soft, lift: 0, elbow: p.wayToRoom([0, -1, 0]), ...v }; }; const q = typeof k === 'function' ? k(i) : k; /* some arms are told from the own body, some from the room: between two of them all is counted in the room */ const room = (v) => (v.own ? { ...v, own: false, at: p.toRoom(v.at), along: p.wayToRoom(v.along), palm: p.wayToRoom(v.palm), elbow: p.wayToRoom(v.elbow) } : v); return q <= 0 ? f(a) : q >= 1 ? f(b) : { ...blend(room(f(a)), room(f(b)), q), own: false }; }); }


  /** What a card or a touch adds to what they do: at a card that fits everybody is glad; a child that is touched does its own once more, slower and larger, at the next touch it laughs and hops. */
  answers(out, t) {
    const { glad, no, ask } = this.mood; for (const [w, s] of Object.entries(out.people)) { if (!s || s.asleep) continue; if (glad > 0) s.feel = blend(s.feel, laughs(w, t, t - 0.4), glad * (s.busy ?? 1)); if (no > 0) s.tilt = (s.tilt ?? 0) + 0.10 * no * (s.busy ?? 1); void ask;
      this.touch?.of(w, (n, q) => { const k = smooth(q / 0.2) * (1 - smooth((q - 1.5) / 0.6)); s.feel = blend(s.feel, laughs(w, q, 0.1), k); if (n) { /* a hop */ const u = q - 0.05, up = u > 0 && u < 0.42 ? 0.09 * 4 * (u / 0.42) * (1 - u / 0.42) : 0; if (s.seated) { s.hips = { ...s.hips, at: s.hips.at.map((v, e) => (e === 1 ? v + 0.12 * up : v)) }; s.tilt = (s.tilt ?? 0) + 0.16 * Math.sin(q * 9) * Math.exp(-q * 1.6); } else { s.stand = s.stand.map((v, e) => (e === 1 ? v + up : v)); s.tilt = (s.tilt ?? 0) + 0.12 * k; } } else { s.tilt = (s.tilt ?? 0) - 0.13 * k; s.big = k; } }); }
  }
  /** How strongly somebody was touched for the first time: then the own action is larger, 0 to 1. */
  bigger(w) { let k = 0; this.touch?.of(w, (n, q) => { if (!n) k = Math.max(k, smooth(q / 0.3) * (1 - smooth((q - 2.4) / 0.8))); }); return k; }
  /** An arm that shows something: the pointing finger towards `to`, not quite stretched. `far`: how far from the shoulder the wrist goes, in parts of the arm. */
  points(p, i, to, far = 0.86) { const h = p.info, S = p.toRoom(p.arms[i].S.clone().applyMatrix4(p.chestTo)), d = to.map((v, q) => v - S[q]), l = Math.hypot(...d), u = d.map((v) => v / l), r = (h.up + h.fore) * far, e = p.wayToRoom([i ? 0.7 : -0.7, -0.9, -0.1]); return { at: S.map((v, q) => v + u[q] * r), along: u, palm: [0.1, -1, 0.1], elbow: e, hand: HANDS.point }; }
  /** "Which one?": the open hand turned up at the side. */
  which(p, i, t = 0) { const s = i ? -1 : 1, h = p.info; return { own: true, at: p.onChest(s * (0.185 + 0.012 * Math.sin(t * 2.2)), h.chest - 0.035 + 0.014 * Math.sin(t * 2.2 + i), 0.15).toArray(), along: p.chestWay(s * 0.80, 0.22, 0.55), palm: p.chestWay(-s * 0.10, 1, 0.30), elbow: p.chestWay(s * 0.5, -1, -0.25), hand: HANDS.open }; }
  /** Both hands folded before the breast in delight. */
  folded(p, i) { const s = i ? 1 : -1, h = p.info; return { own: true, at: p.onChest(s * 0.040, h.chest - 0.005, 0.135).toArray(), along: p.chestWay(-s * 0.35, 0.85, 0.35), palm: p.chestWay(-s, 0, -0.1), elbow: p.chestWay(s, -0.9, -0.1), hand: HANDS.flat }; }
  /** Hands on the knees: one bends to look. */
  bent(p, i) { const s = i ? 1 : -1, h = p.info; return { own: true, at: [s * (h.hx + 0.03), h.hip - 0.09, 0.10], along: [s * -0.2, -0.85, 0.45], palm: [s * -0.3, -0.4, -0.85], elbow: [s, 0.1, -0.4], hand: HANDS.flat }; }
}
