/**
 * The two children of "Rhyming words" (tukbandi.js), six years old: from a small record of what one does to bones, face and eyes, and the wind in hair and clothes.
 *
 * The body, the head and the hair: tukbandi-tan.js, -chehra.js, -baal.js, -aankh.js; what hands do: tukbandi-haath.js. `one()` gives a child at rest; the acts
 * (tukbandi-natak.js) change it. Everything is a sum of the lesson's clock. Registers nothing.
 */
import { iris } from './tukbandi-aankh.js';
import { strands } from './tukbandi-baal.js';
import { HAATH } from './tukbandi-haath.js';
import { HANDS, Vyakti } from './tukbandi-tan.js';
import { TAU, blend, clamp, clamp01, drift, mix, smooth, some } from './tukbandi-stuff.js';

const V = (...a) => new THREE.Vector3(...a);
/** Each blinks in their own time; the lids are down for a fifth of a second. */
const blink = (clock, OWN) => { const every = 3.7, n = Math.floor(clock / every), q = (clock % every) - 0.7 - 1.4 * some(n, OWN); return q < 0 || q > 0.2 ? 0 : Math.sin((Math.PI * q) / 0.2); };
/** At rest: stands with his feet apart, breathes, smiles. `gaze`: 'child' or a place in the set; `follow`: how far the head goes with the eyes. */
export const one = (clock, OWN = 3) => ({ yaw: 0, sink: 0.012, lean: 0, side: 0, swivel: 0, shift: 0, twist: 0, bow: 0, tilt: 0, turn: 0, nod: 0, hop: 0, step: 0, roll: 0.03 * drift(clock * 0.7, OWN), gaze: 'child', follow: 0.8, wide: 0.115, face: { smile: 1, laugh: 0, glad: 0, wide: 0, oh: 0, browUp: 0.2 + 0.06 * drift(clock * 0.6, OWN + 3), shut: 0, kiss: 0, puff: 0, soft: 0 }, arms: [[], []] });

export class Ladka {
  static together() { return { iris: iris(), hairs: strands(), sun: V(-0.45, 0.62, 0.64) }; }
  /** `who`: 'ladka' the boy, 'ladki' the girl; `own`: a number of their own; `shared`: pictures both use. */
  constructor(on, who, shared, { size = 1.1, own = 3 } = {}) { this.shared = shared; this.own_ = own; this.size = size; this.holder = new THREE.Group(); this.holder.scale.setScalar(size); on.add(this.holder); this.p = new Vyakti(this.holder, who, shared); this.ready = this.p.ready; }
  get done() { return Boolean(this.p.done); }
  /** A place of the set in his own metres, and back. */
  own(at) { return this.p.toOwn(this.holder.worldToLocal(this.set.localToWorld(V(...at))).toArray()); }
  ownWay(way) { const v = V(...way).transformDirection(this.set.matrixWorld), m = this.inv ??= new THREE.Matrix4(); m.copy(this.holder.matrixWorld).invert(); return this.p.wayToOwn(v.transformDirection(m).toArray()); }
  room(at) { return this.set.worldToLocal(this.holder.localToWorld(V(...this.p.toRoom(at)))).toArray(); }
  /**
   * `s`: a record of `one()`; `deck`: { x, y, z, yaw } where he stands in the set, `rock` how far the deck leans. After `body` the hands may ask where things are; `rest` does arms, eyes, face.
   */
  body(s, deck, set, clock) {
    if (!this.done) return; const p = this.p, h = p.info; this.set = set; this.s = s; this.clock = clock; this.holder.position.set(deck.x, deck.y + (s.hop ?? 0), deck.z); this.most = 1.16 - deck.yaw - s.yaw; this.holder.updateMatrixWorld(true); p.stands(0, 0, 0, deck.yaw + s.yaw); p.group.updateMatrixWorld(true);
    if (s.low !== undefined || this.wasLow) { p.lays?.(s.low ?? 0, h.hip - s.sink); this.wasLow = (s.low ?? 0) > 0.001; } const feet = [1, -1].map((q) => ({ at: [q * s.wide * 0.86, h.ankle + /* one step with each foot when he turns */ 0.05 * Math.max(0, q * Math.sin(s.step * TAU)), q * 0.018], toe: { yaw: q * 0.26, pitch: 0 }, knee: [q * 0.28, 0, 1] })).map((f, n) => { /* he walks: a foot that stands stays where it is, the other swings past it */ const w = s.walk; if (!w || w.k < 0.002) return f; const c = (((w.beat + n * 0.5) % 1) + 1) % 1, stand = 1 - w.air, on = c < stand / 2 + 0.25 && c > 0.25 - stand / 2 ? 1 : 0, go = on ? mix(1, -1, (c - 0.25 + stand / 2) / stand) : (() => { const k = ((c - 0.25 - stand / 2 + 1) % 1) / (1 - stand); return -Math.cos(Math.PI * smooth(k)); })(), up = on ? 0 : Math.sin(Math.PI * (((c - 0.25 - stand / 2 + 1) % 1) / (1 - stand))), z = go * w.long * 0.5, x = z * Math.sin(w.off ?? 0), q = n ? -1 : 1; return { at: [mix(f.at[0], q * s.wide * 0.55 + x, w.k), f.at[1] + w.k * w.lift * up, mix(f.at[2], z * Math.cos(w.off ?? 0) - 0.01, w.k)], toe: { yaw: f.toe.yaw * (1 - 0.7 * w.k), pitch: w.k * (on ? 0 : 0.55 * up * (go < 0 ? 1 : -0.25)) }, knee: [q * 0.12, 0, 1] }; }), long = h.hip - h.ankle, breath = Math.sin(clock * 1.6); if (s.rub) { const f = feet[s.rub.foot]; f.at[2] += s.rub.z * s.rub.k; f.at[1] += 0.012 * s.rub.k; } let hip = h.hip - s.sink; for (const f of feet) { const d = Math.hypot(f.at[0] - Math.sign(f.at[0]) * h.hx - s.shift, f.at[2] - (s.fore ?? 0)); hip = Math.min(hip, f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - d * d))); }
    p.pose({ hips: { at: [s.shift, hip, s.fore ?? 0], yaw: s.swivel, pitch: s.lean, roll: s.side - (deck.rock ?? 0) * 0.5 }, back: { yaw: s.twist, pitch: s.bow + 0.012 * breath, roll: s.tilt }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs: feet, arms: false, puff: s.chest ?? 0 });
  }
  /** How strong the wind is on this child, and which way it goes in the room. */
  blown(much, way) { const { air } = this.p, k = Math.min(1.5, Math.max(0, much)), v = this.ownWay([way.x, way.y, way.z]); air.gust.value = Math.min(1, k); air.blow.value.set(...v).multiplyScalar(k); if (this.p.headTo) { const m = this.inHead ??= new THREE.Matrix4(); m.copy(this.p.headTo).invert(); air.toss.value.set(...v).transformDirection(m).multiplyScalar(k); } }
  #spot(g) { if (typeof g === 'function') return g(); if (Array.isArray(g)) return g; if (g?.mixed) { const a = this.#spot(g.mixed[0]), b = this.#spot(g.mixed[1]); return a.map((v, q) => mix(v, b[q], g.mixed[2])); } return this.child; }
  rest(child) {
    if (!this.done) return; const { p, s, clock } = this; this.child = child; const at = this.own(this.#spot(s.gaze)), M = this.M ??= new THREE.Matrix4(), v = this.v ??= V(), E = p.face.head.eye, soft = (x, m) => m * Math.tanh(x / m), see = () => { v.set(...at).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); };
    v.set(...at).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), turn = clamp((yaw - soft(yaw, 0.18)) * s.follow, -1.05, /* never so far that only his ear is seen */ this.most), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? 0.6 : 1), -0.45, 0.46); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, this.own_), pitch: s.nod + nod + 0.010 * drift(clock, this.own_ + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.075), x = soft(mid, 0.34) + 0.005 * drift(clock * 3.1, this.own_), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, this.own_ + 2), f = { ...s.face }; f.shut = Math.max(f.shut, blink(clock, this.own_)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; const open = f.laugh + f.oh; if (open > 1) { f.laugh /= open; f.oh /= open; } f.smile *= 1 - 0.62 * Math.min(1, open + f.kiss); f.shut = Math.max(f.shut, 0.26 * clamp01((-y - 0.10) / 0.22) * (1 - f.glad)); p.feel(f, [[x - apart, y], [x + apart, y]]);
    for (const i of [0, 1]) { const h = p.hang(i), e = i ? -1 : 1; let a = { ...h, at: [h.at[0] + e * 0.012, h.at[1] + 0.003 * Math.sin(clock * 1.6), h.at[2]], lift: 0, hand: HANDS.soft }; for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.#own(typeof how === 'function' ? how() : how, i), clamp01(much)); p.reach(i, a); }
  }
  /** How a gesture lies in his own space: `room` given in the set, `own` in his metres, else on the chest. */
  #own(how, i) { const { p } = this, { room, own, ...a } = how, elbow = () => p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); a.lift ??= 0; if (own) return { ...a, elbow: a.elbow ?? elbow() }; if (room) { const w = p.info.hand, along = this.ownWay(a.along), palm = this.ownWay(a.palm), at = this.own(a.at); return { hand: a.hand, lift: a.lift, at: at.map((v, q) => v - along[q] * w * (a.reach ?? 0.42) - palm[q] * w * (a.gap ?? 0.16)), along, palm, elbow: a.elbow ? p.chestWay(...a.elbow) : elbow() }; } return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...(a.elbow ?? [i ? -0.8 : 0.8, -0.8, -0.2])) }; }
  remove() { this.gone = true; this.p.remove(); this.holder.removeFromParent(); }
}
export { HAATH, HANDS };
