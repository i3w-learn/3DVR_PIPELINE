/**
 * What hands do in "Counting back to zero" (sagartat.js; after "My family", kutumb-haath.js): each gesture gives where one hand is and how it is held, for a person of any size.
 *
 * `HAATH.wave(p, i, t)`: `p` one of the people (sagartat-tan.js), `i` 0 for the left hand and 1 for the right. All places are in that person's own metres as
 * they stand upright; the arm goes along when the chest bends. What reaches for somebody or something else in the room (`room: true`) stands where that is.
 * Registers nothing.
 */
import { HANDS } from './sagartat-tan.js';
import { blend, mix } from './sagartat-jan.js';

/** How far the front of the chest stands before the middle of the body, in metres. */
export const FRONT = { tara: 0.088, chintu: 0.09 };
const facts = (p, i) => { const { arms, up, fore, hand } = p.info, S = arms[i].shoulder, s = i ? -1 : 1; return { S, s, L: up + fore, hand, front: FRONT[p.who], x: Math.abs(S[0]) }; };

export const HAATH = {
  /** Beside the face, the open palm to the child, to and fro. */
  wave(p, i, t, { wide = 0.3, high = 0.42, fast = 1.7 } = {}) { const { S, s, L } = facts(p, i), w = Math.sin(t * Math.PI * 2 * fast); return { at: [S[0] + s * (wide * L + 0.03 * L * w), S[1] + high * L, S[2] + 0.42 * L], along: [s * (0.1 + 0.34 * w), 1, 0.1], palm: [0.06 * w, -0.08, 1], elbow: [s * 0.8, -1, -0.15], hand: HANDS.open, lift: 0.02 * L }; },
  /** The flat hand on the heart. */
  heart(p, i) { const { S, s, L, front, x, hand } = facts(p, i); return { at: [s * x * 0.8, S[1] - 0.3 * L, front + 0.045 + 0.02 * hand], along: [-s * 0.86, 0.42, 0.02], palm: [-s * 0.05, 0, -1], elbow: [s, -0.75, 0.05], hand: HANDS.flat }; },
  /** Both palms together before the chest. */
  namaste(p, i) { const { S, s, L, front, hand } = facts(p, i); return { at: [s * 0.13 * hand, S[1] - 0.42 * L, front + 0.36 * hand], along: [-s * 0.035, 1, 0.24], palm: [-s, 0, 0], elbow: [s, -0.6, -0.12], hand: HANDS.flat }; },
  /** "Come!": the palm up, the fingers draw the child in. */
  come(p, i, t) { const { S, s, L } = facts(p, i), w = 0.5 - 0.5 * Math.cos(t * Math.PI * 2 * 1.15); return { at: [S[0] + s * 0.12 * L, S[1] - 0.2 * L + 0.08 * L * w, S[2] + mix(0.72, 0.56, w) * L], along: [-s * 0.12, mix(0.12, 0.95, w), mix(1, 0.3, w)], palm: [0, mix(1, 0.3, w), mix(0.1, -1, w)], elbow: [s * 0.5, -1, 0], hand: blend(HANDS.flat, HANDS.cup, w) }; },
  /** The arm held out to a place in the room (given in this person's own metres), the palm half up. */
  show(p, i, to, far = 0.93) { const { S, s, L } = facts(p, i), d = [to[0] - S[0], to[1] - S[1], to[2] - S[2]], l = Math.hypot(...d) || 1, n = d.map((v) => v / l); return { at: [S[0] + n[0] * far * L, S[1] + n[1] * far * L, S[2] + n[2] * far * L], along: [n[0], n[1] + 0.12, n[2]], palm: [-s * 0.45, 0.6, 0.65], elbow: [s * 0.4, -1, -0.2], hand: HANDS.flat, lift: 0.05 * L * Math.max(0, n[1]) }; },
  /** At rest before the chest, the elbow bent: on its way to or from somebody. */
  near(p, i) { const { S, s, L, front, x } = facts(p, i); return { at: [s * (x + 0.1 * L), S[1] - 0.28 * L, front + 0.24 * L], along: [-s * 0.35, 0.75, 0.5], palm: [-s * 0.4, -0.1, 0.9], elbow: [s * 0.8, -1, -0.2], hand: HANDS.soft }; },
  /** Something light held in the bend of the arm before the body. */
  carry(p, i) { const { S, s, L, front, hand } = facts(p, i); return { at: [s * 0.075 + s * 0.12 * hand, S[1] - 0.6 * L, front + 0.075], along: [-s * 0.86, 0.34, 0.3], palm: [-s * 0.25, 0.25, -0.9], elbow: [s, -0.9, -0.3], hand: HANDS.hold }; },
  /** The lower arm level before the body, so that cloth can lie over it. */
  carry2(p, i) { const { S, s, L, front } = facts(p, i); return { at: [S[0] - s * 0.02, S[1] - 0.52 * L, front + 0.50 * L], along: [-s * 0.25, 0.05, 1], palm: [-s * 0.6, 0.75, 0], elbow: [s * 0.55, -1, -0.2], hand: HANDS.cup }; },
  /** Two thumbs up, or one. */
  thumb(p, i) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.06 * L, S[1] - 0.2 * L, S[2] + 0.62 * L], along: [-s * 0.55, 0.05, 0.8], palm: [-s * 0.8, 0, -0.55], elbow: [s * 0.8, -1, 0], hand: HANDS.thumb }; },
  /** Both arms wide open. */
  wide(p, i) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.66 * L, S[1] - 0.12 * L, S[2] + 0.6 * L], along: [s * 0.62, 0.12, 0.8], palm: [-s * 0.35, 0.35, 0.8], elbow: [s * 0.5, -1, -0.2], hand: HANDS.open }; },
  /** The flat hand over the ear, wherever the head is. */
  ears(p, i) { const s = i ? -1 : 1; return { own: true, at: p.onHead(s * 1.16, -0.74, 0.16).toArray(), along: p.headWay(-s * 0.10, 1, -0.10), palm: p.headWay(-s, 0, 0.05), elbow: p.chestWay(s, -0.15, 0.35), hand: HANDS.flat, lift: 0.02 }; },
  /** Up to be lifted. */
  up(p, i) { const { S, s, L } = facts(p, i); return { at: [S[0] + s * 0.12 * L, S[1] + 0.72 * L, S[2] + 0.5 * L], along: [s * 0.05, 0.9, 0.5], palm: [-s * 0.4, 0, 1], elbow: [s, -0.6, -0.1], hand: HANDS.open, lift: 0.04 * L }; },
  /** Blows a kiss: the hand goes from the mouth to the child; `k` 0 to 1. */
  kiss(p, i, k) { const { S, s, L } = facts(p, i), m = p.onRest(0, p.face.head.mouth.y, 1.02); return { at: [mix(m[0] + s * 0.05, S[0] + s * 0.05 * L, k), mix(m[1] - 0.075, S[1] + 0.08 * L, k), mix(m[2] + 0.012, S[2] + 0.86 * L, k)], along: [mix(-s * 0.4, 0, k), mix(0.9, 0.35, k), mix(0.1, 0.9, k)], palm: [0, mix(0, 0.95, k), mix(-1, -0.2, k)], elbow: [s, -0.8, 0], hand: HANDS.flat }; },
};

/** A hand laid on something: `point` on it, `normal` out of it, `along` where the fingers go (all in the room); the wrist follows from that. */
export function lay(p, point, normal, along, { hand = HANDS.flat, gap = 0.012, reach = 0.42, elbow, lift = 0 } = {}) { const n = new THREE.Vector3(...normal).normalize(), a = new THREE.Vector3(...along); a.addScaledVector(n, -a.dot(n)).normalize(); const k = p.info.hand; return { room: true, at: [0, 1, 2].map((q) => point[q] + n.getComponent(q) * (gap + 0.045 * k) - a.getComponent(q) * reach * k), along: a.toArray(), palm: n.clone().negate().toArray(), elbow, hand, lift }; }
