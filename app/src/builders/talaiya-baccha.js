/**
 * What Bittu does in "Take away: frogs on the pond" (talaiya.js): he sits on the bench of the landing stage, feet flat on the boards, hands on his thighs, and watches the
 * frogs. He counts them with his finger, gets a few drops when one leaps in, laughs, and is glad about a right answer. He never reaches for a frog.
 *
 * `show()` is told what happens and gives him one pose for it; it remembers only how he looked when a step was left, to go over softly. Registers nothing.
 */
import { Bachche, calm } from './talaiya-bachche.js';
import { PEOPLE_LIGHT } from './talaiya-chehra.js';
import { HANDS } from './talaiya-tan.js';
import { HAATH } from './talaiya-haath.js';
import { mix, smooth } from './talaiya-jan.js';
import { twin } from './talaiya-paani.js';
import { STAGE } from './talaiya-kinara.js';

/** He sits on the edge of the boards, between the first two frogs as one sees them; his feet hang into the water. */
export const SCALE = 1.52, SEAT = [-1.27, STAGE.top, STAGE.front - 0.115], YAW = 0.26;
export class Baccha {
  constructor(set, water) { this.hold = new THREE.Group(); this.hold.position.set(...SEAT); this.hold.scale.setScalar(SCALE); set.add(this.hold); this.water = water; this.kids = new Bachche(this.hold); }
  get ready() { return this.kids.loaded; }
  /** From the numbers of the set to his own. */
  own([x, y, z]) { return [(x - SEAT[0]) / SCALE, (y - SEAT[1]) / SCALE, (z - SEAT[2]) / SCALE]; }
  /** Where his head is, in the set, to be touched. */
  head(out) { const p = this.kids.P.bittu; if (!p.info) return false; const h = p.toRoom(p.onHead(0, 0.1, 0.2)); out.set(h[0] * SCALE + SEAT[0], h[1] * SCALE + SEAT[1], h[2] * SCALE + SEAT[2]); return out; }
  /**
   * `look`: a place in the set he looks at; `point`: { at: a place he points to, k: how much }; `laugh`, `glad`, `oh`: 0 to 1; `duck`: drops hit him; `clap`: 0 to 1; `sway`: how he moves to the
   * frogs' song; `eye`: where the child's eyes are.
   */
  show(clock, { look, point = { k: 0 }, laugh = 0, glad = 0, oh = 0, duck = 0, clap = 0, sway = 0, wave = 0, eye }) {
    const { kids } = this, p = kids.P.bittu; if (!kids.done) return; if (!this.mirrored) { this.mirrored = p.glass((mesh, stuff, how) => twin(mesh, stuff, this.water, { ...how, strong: 0.7 })); }
    const h = p.info, s = calm(2.1, clock, { x: 0, y: 0, z: 0, yaw: YAW, air: 0, swing: 0, much: 0, feet: [0, 1].map((i) => ({ x: i ? -0.08 : 0.08, y: 0, z: 0.2, yaw: YAW, pitch: 0 })) }), thigh = h.hip - h.knee, beat = Math.sin(clock * 4.4), tap = Math.max(0, Math.sin(clock * 4.4)) * sway;
    /* the thighs lie on the boards, the lower legs hang down and swing a little; when he laughs they kick */ s.seat = 1; s.sits = [0, 0.062, 0]; s.legs = [0, 1].map((i) => { const e = i ? -1 : 1, w = Math.sin(clock * (1.7 + 0) + i * 2.6), kick = 0.018 * w * (1 + 0.8 * sway) + 0.050 * laugh * Math.max(0, Math.sin(clock * 9 + i * Math.PI)); return { at: [e * (h.hx + 0.042), 0.062 - (h.knee - h.ankle) + 0.012 + kick * 0.35, thigh + 0.018 + kick], toe: { yaw: e * 0.12, pitch: 0.16 + 0.10 * w }, knee: [e * 0.34, 0.50, 1] }; });
    s.gaze = look ? this.own(look) : 'child'; s.lean = 0.02 + 0.10 * point.k - 0.12 * duck; s.bow = 0.08 + 0.10 * point.k + 0.03 * sway + 0.10 * laugh * (0.7 + 0.3 * Math.sin(clock * 11)) * 0.5; s.tilt = 0.02 * beat * sway; s.roll += 0.05 * Math.sin(clock * 2.2) * sway + 0.05 * laugh; s.nod = -0.05 * laugh + 0.02 * Math.sin(clock * 11) * laugh; s.twist = 0.10 * point.k; s.follow = 0.62; s.stoop = 0.42;
    s.face = { ...s.face, smile: 0.92 + 0.1 * glad, laugh: Math.max(laugh * (0.74 + 0.12 * Math.sin(clock * 11)), 0.45 * smooth((glad - 0.45) / 0.4)), oh: oh * (1 - laugh), glad: Math.max(0.35 * laugh * Number(laugh > 0.8 && duck > 0.3), 0), wide: 0.5 * oh, browUp: 0.22 + 0.5 * oh + 0.2 * laugh, soft: 0 };
    const rest = (i) => () => { const L = p.legs[i], e = i ? -1 : 1, K = L.knee, H = L.H.clone().setY(0).set(L.s * h.hx, s.sits[1], s.sits[2]), at = H.lerp(K, 0.80); return { own: true, at: [at.x + e * 0.012, at.y + 0.082, at.z - 0.055], along: [-e * 0.22, -0.10, 1], palm: [0, -1, 0.06], elbow: [e, -0.25, -0.55], hand: HANDS.flat }; };
    s.arms = [[[1, rest(0)]], [[1, rest(1)]]]; if (point.k > 0) s.arms[0].push([point.k, () => { /* over the frog, not at it: so the arm is held out and does not hang */ const to = p.toOwn(this.own([point.at[0] + 0.10, point.at[1] + 0.42, point.at[2] + 0.1])), a = HAATH.show(p, 0, to, 0.97); return { ...a, palm: [-0.5, -0.8, 0.1], hand: HANDS.point }; }]);
    if (clap > 0) for (const i of [0, 1]) s.arms[i].push([clap, () => { const n = HAATH.namaste(p, i), w = 0.5 + 0.5 * Math.sin(clock * 15), e = i ? -1 : 1; return { ...n, at: [n.at[0] + e * 0.045 * w, n.at[1], n.at[2] + 0.02], along: [-e * 0.2, 0.75, 0.65] }; }]); if (duck > 0) for (const i of [0, 1]) s.arms[i].push([0.9 * duck, () => HAATH.near(p, i)]); if (wave > 0) s.arms[1].push([wave, () => HAATH.wave(p, 1, clock)]);
    kids.stage({ bittu: s }, clock, this.own(eye)); 
  }
  /** The warm light on him, with the hour: gold in the evening, softer and paler under the moon. */
  light(H) { const night = smooth((-2 - H.el) / 6); PEOPLE_LIGHT.value.set(1, mix(0.82, 0.86, night), mix(0.62, 0.80, night)).multiplyScalar(mix(0.50, 0.62, night)); }
  remove() { this.kids.remove(); this.hold.removeFromParent(); }
}
