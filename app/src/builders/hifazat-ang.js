/**
 * How the people of "Safe at home" (hifazat.js) are told what to do: the small record of one person at rest, where eyes go, how a hand closes round a grip,
 * hands on hips or behind the back, how one sits. Used by hifazat-acts.js (steps 1 to 4) and hifazat-aage.js (5 to 9). Registers nothing.
 */
import { FRONT } from './hifazat-haath.js';
import { HANDS } from './hifazat-tan.js';
import { TAU, during, drift, smooth } from './hifazat-stuff.js';

export const C = 'child', to = (who) => ({ who });
/** Where somebody looks over time: [second, where] …; a where is 'child', a place, or { who }. */
export const eyesTo = (t, keys) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i += 1) if (t < keys[i + 1][0]) return { mixed: [keys[i][1], keys[i + 1][1], smooth((t - keys[i][0]) / Math.max(0.01, keys[i + 1][0] - keys[i][0]))] }; return keys.at(-1)[1]; };
/** One person at rest: stands at `at` [x, z, turn], breathes, smiles. */
export const one = (at, clock, own) => ({ at, net: 'near', sink: 0, lean: 0, side: 0, swivel: 0, shift: 0, twist: 0, bow: 0, tilt: 0, turn: 0, nod: 0, roll: 0.03 * drift(clock * 0.7, own), gaze: C, follow: 0.78, face: { smile: 0.95, laugh: 0.14, glad: 0, wide: 0, oh: 0, browUp: 0.22 + 0.06 * drift(clock * 0.6, own + 3), shut: 0 }, arms: [[], []], legs: null });
/** A soft "no, no" of the head from second `a`, twice to and fro. */
export const no = (t, a, long = 1.5, much = 0.20) => much * Math.sin(((t - a) / long) * TAU * 2) * during(t, a, a + long, 0.25, 0.35);

export const euler = (o, yaw, pitch, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')) , CLAW = [[0.02, 0.25, 0.3, 0.2], [0.02, 0.42, 0.95, 0.5], [0, 0.45, 1.0, 0.5], [0, 0.46, 1.0, 0.5], [-0.02, 0.5, 0.95, 0.5]];
/**
 * A hand closed round the grip of something: the middle of the grip is `at`, it goes on past the thumb towards `f`; `back` is where the back of the hand looks.
 * (Where the hollow of a closed hand is was measured: 0.33 of its length from the wrist, 0.10 of it out of the palm.)
 */
export function grips(p, i, at, f, back, { hand = HANDS.fist, in: deep = 0.10, elbow } = {}) { const k = p.info.hand, s = i ? -1 : 1, F = V(f).normalize(), b = V(back); b.addScaledVector(F, -b.dot(F)).normalize(); const along = new THREE.Vector3().crossVectors(b, F).multiplyScalar(s); return { room: true, at: [0, 1, 2].map((q) => at[q] - along.getComponent(q) * 0.33 * k + b.getComponent(q) * deep * k), along: along.toArray(), palm: b.clone().negate().toArray(), elbow, hand }; }
export const V = (a) => (Array.isArray(a) ? new THREE.Vector3(...a) : a.clone());
/** A fist on the hip, the elbow out: a hero stands so. */
export function hips(p, i) { const s = i ? -1 : 1; return { at: [s * 0.150, p.info.waist - 0.005, 0.028], along: [-s * 0.62, -0.35, 0.62], palm: [-s * 0.55, -0.1, -0.65], elbow: [s, 0.05, -0.35], hand: HANDS.fist }; }
/** Behind the back, one hand in the other. */
export function behind(p, i) { const s = i ? -1 : 1; return { at: [s * 0.055, p.info.waist - 0.02 - 0.02 * i, -FRONT[p.who] - 0.055], along: [-s * 0.95, -0.2, 0.05], palm: [s * 0.1, 0.2, 1], elbow: [s, -0.2, -0.55], hand: HANDS.soft }; }


/**
 * Somebody (`p`, a record `s` of `one()`) sits: the seat is `seat` metres high; `ahead` how far before the hips the feet are, `down` how high the feet hang over
 * the floor. The hips stand over the place the record gives.
 */
export function sits(p, s, { seat, ahead, down = 0, wide = 1, thick = 0.075 }) { const h = p.info; s.sink = h.hip - seat - thick; s.legs = [1, -1].map((q) => ({ at: [q * h.hx * wide, h.ankle + down, ahead], toe: { yaw: q * 0.14, pitch: down > 0.02 ? 0.35 : 0 }, knee: [q * 0.10, 0.6, 1] })); s.seat = seat; return s; }
