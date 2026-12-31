/**
 * What hands do in "Animals of the hot desert and the cold snow" (yatra.js): each gesture gives where one hand is and how it is held, for a person of any size.
 *
 * `HAATH.wave(p, i, t)`: `p` one of the people (yatra-tan.js), `i` 0 for the left hand and 1 for the right. All places are in that person's own metres as
 * they stand upright; the arm goes along when the chest bends. What reaches for somebody or something else in the room (`room: true`) stands where that is.
 * Registers nothing.
 */
import { HANDS } from './yatra-tan.js';
import { blend, mix } from './yatra-tanstuff.js';

/** How far the front of the chest stands before the middle of the body, in metres. */
export const FRONT = { meena: 0.088, rani: 0.092, raju: 0.09, baby: 0.08, mother: 0.118, father: 0.132, dadi: 0.122, dada: 0.122 };
const facts = (p, i) => { const { arms, up, fore, hand } = p.info, S = arms[i].shoulder, s = i ? -1 : 1; return { S, s, L: up + fore, hand, front: FRONT[p.who], x: Math.abs(S[0]) }; };

export const HAATH = {
  /** Beside the face, the open palm to the child, to and fro. */
  wave(p, i, t, { wide = 0.3, high = 0.42, fast = 1.7 } = {}) { const { S, s, L } = facts(p, i), w = Math.sin(t * Math.PI * 2 * fast); return { at: [S[0] + s * (wide * L + 0.03 * L * w), S[1] + high * L, S[2] + 0.42 * L], along: [s * (0.1 + 0.34 * w), 1, 0.1], palm: [0.06 * w, -0.08, 1], elbow: [s * 0.8, -1, -0.15], hand: HANDS.open, lift: 0.02 * L }; },
  /** The flat hand on the heart. */
  heart(p, i) { const { S, s, L, front, x, hand } = facts(p, i); return { at: [s * x * 0.8, S[1] - 0.3 * L, front + 0.045 + 0.02 * hand], along: [-s * 0.86, 0.42, 0.02], palm: [-s * 0.05, 0, -1], elbow: [s * 0.65, -1, 0.1], hand: HANDS.flat }; },
  /** Both palms together before the chest. */
  namaste(p, i) { const { S, s, L, front, hand } = facts(p, i); return { at: [s * 0.13 * hand, S[1] - 0.42 * L, front + 0.36 * hand], along: [-s * 0.035, 1, 0.24], palm: [-s, 0, 0], elbow: [s, -0.6, -0.12], hand: HANDS.flat }; },
  /** "Come!": the palm up, the fingers draw the child in. */
  come(p, i, t) { const { S, s, L } = facts(p, i), w = 0.5 - 0.5 * Math.cos(t * Math.PI * 2 * 1.15); return { at: [S[0] + s * 0.12 * L, S[1] - 0.2 * L + 0.08 * L * w, S[2] + mix(0.72, 0.56, w) * L], along: [-s * 0.12, mix(0.12, 0.95, w), mix(1, 0.3, w)], palm: [0, mix(1, 0.3, w), mix(0.1, -1, w)], elbow: [s * 0.5, -1, 0], hand: blend(HANDS.flat, HANDS.cup, w) }; },
  /** The arm held out to a place in the room (given in this person's own metres), the palm half up. */
  show(p, i, to, far = 0.93) { const { S, s, L } = facts(p, i), d = [to[0] - S[0], to[1] - S[1], to[2] - S[2]], l = Math.hypot(...d) || 1, n = d.map((v) => v / l); return { at: [S[0] + n[0] * far * L, S[1] + n[1] * far * L, S[2] + n[2] * far * L], along: [n[0], n[1] + 0.12, n[2]], palm: [-s * 0.45, 0.6, 0.65], elbow: [s * 0.4, -1, -0.2], hand: HANDS.flat, lift: 0.05 * L * Math.max(0, n[1]) }; },
  /** At rest before the chest, the elbow bent: on its way to or from somebody. */
  near(p, i) { const { S, s, L, front, x } = facts(p, i); return { at: [s * (x + 0.1 * L), S[1] - 0.28 * L, front + 0.24 * L], along: [-s * 0.35, 0.75, 0.5], palm: [-s * 0.4, -0.1, 0.9], elbow: [s * 0.8, -1, -0.2], hand: HANDS.soft }; },
  /** Something light held in the bend of the arm before the body; `far`: more to the side, out of the way of the other hand. */
  carry(p, i, far = 0) { const { S, s, L, front, hand } = facts(p, i); return { at: [s * (0.075 + 0.12 * far) + s * 0.12 * hand, S[1] - (0.6 + 0.1 * far) * L, front + 0.075], along: [-s * 0.86, 0.34, 0.3], palm: [-s * 0.25, 0.25, -0.9], elbow: [s * 0.4, -1, -0.5], hand: HANDS.hold }; },
  /** Two thumbs up, or one. */
  thumb(p, i) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.06 * L, S[1] - 0.2 * L, S[2] + 0.62 * L], along: [-s * 0.55, 0.05, 0.8], palm: [-s * 0.8, 0, -0.55], elbow: [s * 0.8, -1, 0], hand: HANDS.thumb }; },
  /** Both arms wide open. */
  wide(p, i) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.66 * L, S[1] - 0.12 * L, S[2] + 0.6 * L], along: [s * 0.62, 0.12, 0.8], palm: [-s * 0.35, 0.35, 0.8], elbow: [s * 0.5, -1, -0.2], hand: HANDS.open }; },
  /** Up to be lifted. */
  up(p, i) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.12 * L, S[1] + 0.72 * L, S[2] + 0.5 * L], along: [s * 0.05, 0.9, 0.5], palm: [-s * 0.4, 0, 1], elbow: [s, -0.6, -0.1], hand: HANDS.open, lift: 0.04 * L }; },
  /** Blows a kiss: the hand goes from the mouth to the child; `k` 0 to 1. To be asked when the head stands (as a function). */
  kiss(p, i, k) { const { S, s, L, hand } = facts(p, i), m = p.onHead(s * 0.1, p.face.head.mouth.y - 0.1, 0.98), up = p.headWay(-s * 0.4, 0.9, 0.05), o = p.onChest(S[0] + s * 0.05 * L, S[1] + 0.05 * L, S[2] + 0.84 * L), a = p.chestWay(0, 0.35, 0.9); return { own: true, at: [0, 1, 2].map((q) => mix(m.getComponent(q) - up[q] * hand * 0.72, o.getComponent(q), k)), along: up.map((v, q) => mix(v, a[q], k)), palm: p.headWay(0, 0, -1).map((v, q) => mix(v, p.chestWay(0, 0.95, -0.2)[q], k)), elbow: p.chestWay(s, -0.8, 0), hand: HANDS.flat }; },
  /** The fingertips at a place of the head: (x, y, z) in units of the head, `up` where the fingers point, `palm` where the palm looks. */
  touch(p, i, place, up, palm, hand = HANDS.pinch, reach = 0.86) { const c = p.onHead(...place), a = p.headWay(...up), { s } = facts(p, i); return { own: true, at: [0, 1, 2].map((q) => c.getComponent(q) - a[q] * p.info.hand * reach), along: a, palm: p.headWay(...palm), elbow: p.chestWay(s * 0.28, -1, 0.35), hand }; },
  /** Strokes the moustache, `q` the second of it. */
  chin(p, i, q) { return () => { const s = i ? -1 : 1, k = 0.5 - 0.5 * Math.cos(q * 4.2); return HAATH.touch(p, i, [s * mix(0.14, 0.46, k), -0.6 + 0.05 * k, mix(1.02, 0.86, k)], [-s * 0.55, 0.8, -0.05], [-s * 0.25, 0.1, -1]); }; },
  /** A finger at the rim of the glasses. */
  brim(p, i) { return () => { const s = i ? -1 : 1; return HAATH.touch(p, i, [s * 0.6, -0.06, 0.84], [-s * 0.35, 0.92, -0.1], [-s * 0.6, 0.1, -0.8]); }; },
  /** The flat hand over the eyes as a roof against the sun; `k` -1 to 1: it wipes the brow, from one side to the other. */
  roof(p, i, k = 0, wipe = 0) { return () => { const s = i ? -1 : 1; return HAATH.touch(p, i, [s * mix(0.10, 0.26 + 0.30 * k, wipe), mix(0.50, 0.46, wipe), mix(1.04, 1.02, wipe)], [-s * 0.94, 0.16, 0.24], wipe > 0.5 ? [0, -0.25, -1] : [0, -1, -0.12], HANDS.flat, 0.55); }; },
  /** Both hands rubbed against each other before the chest, to warm them. */
  rub(p, i, t) { const { S, s, L, front, hand } = facts(p, i), w = Math.sin(t * Math.PI * 2 * 2.6) * (i ? -1 : 1); return { at: [s * 0.16 * hand, S[1] - 0.36 * L + 0.030 * L * w, front + 0.40 * L + 0.05 * L * w], along: [-s * 0.10, 0.62, 0.8], palm: [-s, 0, 0], elbow: [s, -0.7, -0.05], hand: HANDS.flat }; },
  /** Arms round oneself: brr! */
  hug(p, i, t = 0) { const { S, s, L, front, x } = facts(p, i); return { at: [-s * x * 0.42, S[1] - (i ? 0.30 : 0.38) * L + 0.004 * Math.sin(t * 40), front + (i ? 0.085 : 0.05)], along: [-s * 0.93, 0.30, -0.10], palm: [0, 0.05, -1], elbow: [s * 0.75, -1, 0.25], hand: HANDS.flat }; },
  /** Drinks from a round pot held in the hand; `k` 0 before the chest, 1 at the mouth. */
  drink(p, i, k) { return () => { const s = i ? -1 : 1, a = HAATH.touch(p, i, [s * 0.46, p.face.head.mouth.y - 0.34, 1.34], [-s * 0.45, 0.45, 0.55], [-s * 0.55, 0.75, -0.25], HANDS.cup, 0.6), { S, L, front } = facts(p, i), o = p.onChest(s * 0.10, S[1] - 0.34 * L, front + 0.52 * L); return { ...a, at: a.at.map((v, q) => mix(o.getComponent(q), v, k)) }; }; },
  /** Points with one finger at a place given in this person's own metres. */
  point(p, i, to, far = 0.9) { return { ...HAATH.show(p, i, to, far), palm: [0, -1, 0.1], hand: HANDS.point }; },
  /** To the mouth, with something small. */
  mouth(p, i) { const s = i ? -1 : 1; return HAATH.touch(p, i, [s * 0.06, p.face.head.mouth.y - 0.02, 0.98], [-s * 0.55, 0.62, -0.35], [-s * 0.3, 0.2, -1], HANDS.pinch, 0.78); },
  /** Hands folded before the body. */
  fold(p, i) { const { s, front, hand } = facts(p, i), y = p.info.waist; return { at: [s * (0.03 + 0.3 * hand), y + 0.02, front + 0.055], along: [-s * 0.9, -0.42, 0.12], palm: [-s * 0.1, 0.1, -1], elbow: [s * 0.3, -1, -0.7], hand: HANDS.soft }; },
  /** Laid on the lap of one who sits: the wrist's place in this person's own metres. */
  lap(p, i, { y, z, wide = 0.08 }) { const s = i ? -1 : 1; return { own: true, at: [s * wide, y, z], along: [-s * 0.42, -0.06, 0.9], palm: [0, -1, 0.05], elbow: [s * 0.35, -0.5, -0.8], hand: HANDS.soft }; },
  /** Claps, `q` seconds in, `fast` times a second (0: the hands stay together). */
  clap(p, i, q, fast = 1.9) { const { S, s, L, front, hand } = facts(p, i), o = fast ? 0.5 - 0.5 * Math.cos(q * Math.PI * 2 * fast) : 0; return { at: [s * (0.1 * hand + 0.34 * L * o), S[1] - 0.36 * L, front + 0.4 * L], along: [-s * mix(0.03, 0.12, o), 0.85, 0.5], palm: [-s, 0.05, 0.1 * o], elbow: [s, -0.7, -0.05], hand: HANDS.flat }; },
  /** Holds the paper plane beside the head, away from the face, and lets it swoop; `run`: higher, as he runs. */
  fly(p, i, t, run = 0) { const { S, s, L } = facts(p, i), a = Math.sin(t * 2.6), b = Math.sin(t * 5.2 + 0.6); return { at: [S[0] + s * (0.78 + 0.06 * a) * L, S[1] + mix(0.34, 0.5, run) * L + 0.08 * L * b, S[2] + mix(0.4, 0.26, run) * L], along: [s * 0.2, 0.75, 0.6], palm: [-s * 0.7, 0.05, 0.7], elbow: [s * 0.9, -0.8, 0], hand: HANDS.pinch, lift: 0.03 * L * run }; },
  /** Throws it: from behind the shoulder to before the body. */
  /** The paper plane stands beside the head, nose up, no higher than the hair. */
  beside(p, i, t = 0) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * (0.5 + 0.03 * Math.sin(t * 1.9)) * L, S[1] + (0.32 + 0.04 * Math.sin(t * 2.6)) * L, S[2] + 0.34 * L], along: [-s * 0.05, 0.95, 0.3], palm: [-s * 0.8, 0, 0.6], elbow: [s, -0.8, 0], hand: HANDS.pinch, lift: 0.02 * L }; },
  throwing(p, i, k) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * mix(0.78, 0.35, k) * L, S[1] + mix(0.5, 0.3, k) * L, S[2] + mix(0.0, 0.86, k) * L], along: [s * 0.1, mix(0.95, 0.3, k), mix(-0.1, 0.95, k)], palm: [-s * 0.3, mix(0.1, -0.9, k), mix(0.9, 0.4, k)], elbow: [s, -0.4, -0.2], hand: blend(HANDS.pinch, HANDS.open, k), lift: 0.03 * L }; },
  /** Holds it high over the head. */
  high(p, i, more = 0) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.42 * L, S[1] + 0.86 * L + more, S[2] + 0.26 * L], along: [-s * 0.1, 0.95, 0.35], palm: [-s * 0.5, 0, 0.9], elbow: [s, -0.5, 0], hand: HANDS.pinch, lift: 0.04 * L }; },
  /** Both arms out to the sides, like the wings of a bird. */
  wings(p, i, t) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.86 * L, S[1] + (0.2 + 0.12 * Math.sin(t * 6)) * L, S[2] + 0.3 * L], along: [s, 0.12 + 0.2 * Math.sin(t * 6 - 0.6), 0.25], palm: [0, -1, 0.15], elbow: [s * 0.2, -1, -0.4], hand: HANDS.flat, lift: 0.02 * L }; },
  /** Holds a paper open before the chest and reads; `low`: it has sunk. */
  read(p, i, low) { const { S, s, L, front } = facts(p, i); return { at: [s * mix(0.2, 0.18, low), S[1] - mix(0.66, 1.0, low) * L, front + mix(0.24, 0.17, low)], along: [-s * 0.18, mix(0.7, 0.35, low), mix(0.7, 0.93, low)], palm: [-s * 0.55, 0.45, -0.6], elbow: [s, -0.8, -0.3], hand: HANDS.pinch }; },
  /** The arm hangs, the hand holds something at the side. */
  side(p, i) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.05 * L, S[1] - 0.94 * L, S[2] + 0.12 * L], along: [0, -1, 0.2], palm: [-s, 0, 0.1], elbow: [s * 0.5, 0, -1], hand: HANDS.hold }; },
  /** Into the pocket at the side. */
  pocket(p, i) { const { s } = facts(p, i); return { at: [s * 0.205, p.info.hip + 0.1, 0.045], along: [-s * 0.12, -1, 0.12], palm: [-s, 0, 0.1], elbow: [s * 0.9, 0.1, -0.8], hand: HANDS.pinch }; },
  /** Holds something small up to be seen (`k` 0), or the open hand out to the child, "and you?" (`k` 1). */
  offer(p, i, k) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * mix(0.16, 0.14, k) * L, S[1] - mix(0.3, 0.34, k) * L, S[2] + mix(0.6, 0.68, k) * L], along: [-s * mix(0.3, 0.04, k), mix(0.92, 0.22, k), mix(0.3, 1, k)], palm: [-s * mix(0.3, 0, k), mix(0, 1, k), mix(1, 0.15, k)], elbow: [s * 0.8, -1, 0], hand: blend(HANDS.pinch, HANDS.flat, k) }; },
};

/** A hand laid on something: `point` on it, `normal` out of it, `along` where the fingers go (all in the room); the wrist follows from that. */
export function lay(p, point, normal, along, { hand = HANDS.flat, gap = 0.012, reach = 0.42, elbow, lift = 0 } = {}) { const n = new THREE.Vector3(...normal).normalize(), a = new THREE.Vector3(...along); a.addScaledVector(n, -a.dot(n)).normalize(); const k = p.info.hand; return { room: true, at: [0, 1, 2].map((q) => point[q] + n.getComponent(q) * (gap + 0.045 * k) - a.getComponent(q) * reach * k), along: a.toArray(), palm: n.clone().negate().toArray(), elbow, hand, lift }; }
