/**
 * The boy of "Top, middle, bottom; before, after, between" (baramda.js), Chiku, on the stage: what the story says of him (baramda-kahani.js: where he is, how he
 * leans, what his face does, where he looks, what his hands do) becomes one pose of the body.
 *
 * WHAT HE HOLDS. A shoe and the hand on it are one thing: `GRIP` says how a hand lies on a shoe. The story says where the shoe is, and the hand
 * goes to where it must be for that (`holding`). Registers nothing.
 */
import { iris } from './baramda-aankh.js';
import { strands } from './baramda-baal.js';
import { blend, clamp, clamp01, drift, mix, smooth, some } from './baramda-jan.js';
import { HANDS, Vyakti } from './baramda-tan.js';

export const WHO = ['chiku'], TALL = 1.22;
/** What the story starts from for each: nothing special is done. */
export const calm = (own, t, way) => ({ way, here: true, seat: 0, sink: 0, lean: 0, side: 0, twist: 0, bow: 0, tilt: 0, turn: 0, nod: 0, roll: 0.03 * drift(t * 0.7, own), gaze: 'child', follow: 0.78, stoop: 0.62, face: { smile: 0.62, laugh: 0, glad: 0, wide: 0, oh: 0, soft: 0, kiss: 0, browUp: 0.1 + 0.08 * drift(t * 0.6, own + 3), browIn: 0, puff: 0, shut: 0 }, arms: [[], []], legs: null, sway: [0, 0] });

export class Bachche {
  constructor(set) {
    this.set = set; this.shared = { iris: iris(), hairs: strands(), sun: new THREE.Vector3(-0.42, 0.66, 0.62).normalize() }; this.P = Object.fromEntries(WHO.map((who) => [who, new Vyakti(set, who, this.shared)])); this.was = {}; this.ready = false;
    for (const p of Object.values(this.P)) p.group.scale.setScalar(TALL); Promise.all(WHO.map((n) => this.P[n].ready)).then(() => { this.done = true; });
  }
  get loaded() { return Boolean(this.done) && WHO.every((n) => [this.P[n].map, this.P[n].face.map, this.P[n].face.relief].every((m) => m.userData.ready)); }
  /** A place somebody looks at: 'child', a place, somebody's face, or on the way from one to another. */
  spot(g, child) { if (g?.mixed) { const [a, b, k] = g.mixed, u = this.spot(a, child), w = this.spot(b, child); return u.map((v, q) => mix(v, w[q], k)); } if (g === 'child' || !g) return child; if (Array.isArray(g)) return g; const w = this.at[g.who]; return [w[0], w[1] + g.up, w[2]]; }

  /** `all`: what the story says; `from`: { how, k } the pose that is left, and how far it is gone. */
  stage(all, clock, child, from = null) {
    if (!this.done) return; const now = {}, k = from?.k ?? 1; this.at = Object.fromEntries(WHO.map((n) => [n, [all[n].way.x, (all[n].way.y ?? 0) + (all[n].way.air ?? 0) - all[n].sink, all[n].way.z]]));
    for (const n of WHO) {
      const s = all[n], p = this.P[n], h = p.info, w = s.way, old = k < 1 ? from.how[n] : null, at = [w.x, (w.y ?? 0) + (w.air ?? 0), w.z, w.yaw]; p.shown(s.here); if (old) { const turn = Math.atan2(Math.sin(at[3] - old.at[3]), Math.cos(at[3] - old.at[3])); for (let j = 0; j < 3; j += 1) at[j] = mix(old.at[j], at[j], k); at[3] = old.at[3] + turn * k; } p.stands(...at);
      // Feet stay where they were put down; the hips go as low as the legs ask.
      const feet = w.feet.map((f, i) => { const [x, y, z] = p.toOwn([f.x, f.y, f.z]), turn = f.yaw - at[3]; return { at: [x, h.ankle + y + Math.max(0, Math.sin(f.pitch)) * h.foot * 0.62 + Math.max(0, Math.sin(-f.pitch)) * h.foot * 0.2, z], toe: { yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: f.pitch }, knee: [Math.sin(turn) * 0.5 + (i ? -0.08 : 0.08), 0, 1] }; }), long = h.hip - h.ankle, breath = Math.sin(clock * 1.5 + some(n.length, 2) * 6); let hip = h.hip - s.sink; const legs = s.legs ? feet.map((f, i) => blend(f, s.legs[i], clamp01(s.seat))) : feet;
      if (s.seat < 0.02) for (const f of legs) { const d = Math.hypot(f.at[0] - Math.sign(f.at[0]) * h.hx - s.sway[0], f.at[2] - s.sway[1]), most = f.at[1] + Math.sqrt(Math.max(0.01, (long * 0.996) ** 2 - d * d)); hip = Math.min(hip, most); }
      const how = { hips: { at: [0.012 * w.swing + s.sway[0], mix(hip, s.sits?.[1] ?? hip, s.seat), mix(s.sway[1], s.sits?.[2] ?? 0, s.seat)], yaw: -0.12 * w.swing, pitch: s.lean + 0.03 * w.much, roll: s.side + 0.02 * w.swing }, back: { yaw: s.twist + 0.2 * w.swing, pitch: s.bow + 0.01 * breath, roll: s.tilt - 0.02 * w.swing }, head: { yaw: s.turn, pitch: s.nod, roll: s.roll }, legs, arms: false };
      const f = { ...s.face }; f.shut = Math.max(f.shut, this.blink(clock, n)); for (const e of ['glad', 'shut']) f[e] = smooth((clamp01(f[e]) - 0.28) / 0.44); f.shut *= 1 - f.glad; { const open = f.laugh + f.oh + f.kiss; if (open > 1) for (const e of ['laugh', 'oh', 'kiss']) f[e] /= open; f.smile *= 1 - Math.min(1, open); }
      now[n] = { at, how, face: f, seat: s.seat }; if (old) { Object.assign(how, blend({ hips: old.how.hips, back: old.how.back, head: old.how.head, legs: old.how.legs }, { hips: how.hips, back: how.back, head: how.head, legs: how.legs }, k)); f.glad = k < 0.5 ? 0 : f.glad; } p.cloth.userData.sit.set(0, 0, 0, 0); p.pose(how); p.sat(old ? Math.min(s.seat, old.seat ?? 0) : s.seat); this.looks(p, s, child, clock, now[n]);
    }
    for (const n of WHO) { const s = all[n], p = this.P[n], w = s.way, old = k < 1 ? from.how[n] : null; now[n].arms = [0, 1].map((i) => { let a = this.rests(p, i, w, clock); for (const [much, how] of s.arms[i]) if (much > 0.002) a = blend(a, this.own(p, i, typeof how === 'function' ? how() : how), clamp01(much)); if (old?.arms) a = blend(old.arms[i], a, k); p.reach(i, a); return a; }); }
    this.was = now;
  }
  /** An arm that has nothing to do hangs, a little bent, and swings with the steps. */
  rests(p, i, w, clock) { const a = p.hang(i, 0.014, 0.035), s = i ? -1 : 1, sw = -s * w.swing * 0.5 * (p.info.up + p.info.fore); return { ...a, at: [a.at[0], a.at[1] + 0.25 * Math.abs(sw) + 0.003 * Math.sin(clock * 1.5), a.at[2] + sw], along: [a.along[0], a.along[1], a.along[2] + sw * 1.6], lift: 0, hand: HANDS.soft }; }
  /** How a gesture lies in this child's own space: `room`: told in the numbers of the set; `own`: in its own already; else on the upright chest. */
  own(p, i, how) { const { room, own, ...a } = how; a.lift ??= 0; a.elbow ??= p.chestWay(i ? -0.8 : 0.8, -0.8, -0.2); if (own) return a; if (room) return { ...a, at: p.toOwn(a.at), along: p.wayToOwn(a.along), palm: p.wayToOwn(a.palm), elbow: a.elbow }; return { ...a, at: p.onChest(...a.at).toArray(), along: p.chestWay(...a.along), palm: p.chestWay(...a.palm), elbow: p.chestWay(...a.elbow) }; }
  /** Both eyes on one point; what lies farther to the side the head turns to. */
  looks(p, s, child, clock, now) {
    const to = p.toOwn(this.spot(s.gaze, child)), own = p.who.charCodeAt(1), M = this.M ??= new THREE.Matrix4(), v = this.v ??= new THREE.Vector3(), E = p.face.head.eye, see = () => { v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); return [E.at[0], -E.at[0]].map((x) => { const c = Math.max(0.6, v.z - E.at[2]); return [Math.atan2(v.x - x, c), Math.atan2(v.y - E.at[1], Math.hypot(v.x - x, c))]; }); }, soft = (x, m) => m * Math.tanh(x / m); v.set(...to).applyMatrix4(M.copy(p.headTo).invert()); const yaw = Math.atan2(v.x, v.z), up = Math.atan2(v.y, Math.hypot(v.x, v.z)), turn = clamp((yaw - soft(yaw, 0.2)) * s.follow, -1.15, 1.15), nod = clamp(-(up - soft(up, 0.14)) * s.follow * (up < 0 ? s.stoop : 1), -0.62, 0.55); p.nod({ yaw: s.turn + turn + 0.012 * drift(clock * 0.8, own), pitch: s.nod + nod + 0.01 * drift(clock, own + 1), roll: s.roll });
    const [l, r] = see(), mid = (l[0] + r[0]) / 2, high = (l[1] + r[1]) / 2, apart = clamp((r[0] - l[0]) / 2, -0.02, 0.13), x = soft(mid, 0.34) + 0.005 * drift(clock * 3.1, own), y = soft(high, 0.24) + 0.003 * drift(clock * 2.7, own + 2); p.feel(now.face, [[x - apart, y], [x + apart, y]]);
  }
  blink(clock, who) { const own = who.length * 1.3 + who.charCodeAt(0) * 0.37, beat = 3.1 + 0.9 * some(who.charCodeAt(1), 5), n = Math.floor((clock + own) / beat), at = (clock + own) - n * beat - 0.8 * some(n, 9); return at < 0 || at > 0.24 ? 0 : at < 0.08 ? smooth(at / 0.08) : 1 - smooth((at - 0.1) / 0.14); }
  remove() { for (const p of Object.values(this.P)) p.remove(); this.shared.iris.dispose(); this.shared.hairs.dispose(); }
}

const P3 = new THREE.Vector3(), Zz = new THREE.Vector3();
/** How a hand lies on a shoe that looks along +z: `at` the wrist, `along` where the fingers point, `palm`: all in the shoe's own space, metres; told for the left hand. */
export const GRIP = { chappals: { at: [-0.004, 0.112, 0.050], along: [0.08, -0.88, -0.34], palm: [0.10, -0.42, 0.80], hand: 'grasp' }, shoes: { at: [-0.004, 0.176, -0.020], along: [0.06, -0.95, -0.22], palm: [0.06, -0.18, 0.95], hand: 'grasp' } };
const UP = new THREE.Vector3(0, 1, 0), QY = new THREE.Quaternion(), PIVOT = { chappals: 0.045, shoes: -0.052 };
/** Where hand `i` must be for a shoe that lies at `at`, turned by `turn` (a quaternion), `size` times its own size; the hand itself is turned by `phi` about the upright of the shoe. */
export function holding(kind, i, at, turn, size, phi = 0) { const g = GRIP[kind], s = i ? -1 : 1, z0 = PIVOT[kind]; QY.setFromAxisAngle(UP, phi); const put = (v, z = 0) => P3.set(v[0] * s, v[1], v[2] - z).applyQuaternion(QY).add(Zz.set(0, 0, z)).applyQuaternion(turn).toArray(), a = put(g.at, z0).map((v, q) => v * size + at[q]); return { room: true, at: a, along: put(g.along), palm: put(g.palm), hand: HANDS[g.hand] }; }
