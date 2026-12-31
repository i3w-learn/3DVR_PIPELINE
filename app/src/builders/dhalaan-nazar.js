/**
 * From where the child sees each step of "Naming words" (dhalaan.js). (nazar: look.) Registers nothing.
 *
 * The seat is in the middle of the square; from step to step the child turns to the place that is named (`turn`: how far to the right). Before the school the seat
 * stands a little nearer, and into the park the child goes through the gate itself (`at`: [x, z] of the square; `gate`: from where the way through it begins). On a flat
 * screen all that is one slow glide. In a headset, and where the way would be long (`far`), the seat changes behind a breath of morning mist (`veil`), never on a word.
 * `album`: where it stands while somebody acts; `word`, `cards`: where the name and the row of cards stand in this view (flat, worn), in free sky; `air`: where the
 * picture hangs before it flies into the album. All of these are metres before the child's eyes.
 */
import { mix, smooth } from './dhalaan-stuff.js';
import { SPOT, inside } from './dhalaan-jagah.js';

/** How high the child's eyes are over the ground, on a screen and in a headset. */
export const HIGH = { flat: 0.66, worn: 1.0 };
const flat2 = (n, x, z) => { const [a, , b] = inside(n, [x, 0, z]); return [a, b]; };
const SIDE = { at: [-1.56, 0.86, -2.0], size: 0.70 }, NEAR = { at: [-1.52, 0.98, -1.9], size: 0.94 }, BIG = { at: [-0.72, 1.17, -1.95], size: 1.36 };
export const VIEWS = [
  { turn: 0.10, album: BIG },
  { turn: -0.36, album: SIDE, word: [0.72, 0.62], air: [-1.16, 2.08] },
  { turn: 0.14, album: SIDE, air: [-0.68, 1.98] },
  { turn: 0.02, album: SIDE, air: [-0.42, 1.82] },
  { turn: 0.30, step: 0.13, album: SIDE, air: [-0.46, 1.96], cards: { flat: [-0.34, 2.12, -1.7, 1.98], worn: [-0.24, 2.06, -1.7, 1.75] } },
  { turn: -SPOT.school[2], at: flat2('school', 0.40, 5.95), album: SIDE, near: { at: [-1.62, 0.92, -1.9], size: 0.80 }, word: [1.36, 1.24], air: [-1.12, 2.02] },
  { turn: -SPOT.park[2], at: flat2('park', 0.0, -0.75), gate: flat2('park', 0.0, 3.0), far: true, album: SIDE, near: { at: [-1.62, 0.90, -1.9], size: 0.78 }, word: [0.70, 0.44], air: [-0.44, 2.05], cards: { flat: [0.62, 2.12, -1.7, 1.98], worn: [0.40, 2.06, -1.7, 1.75] } },
  { turn: 0.42, far: true, album: SIDE, air: [-0.60, 1.98] },
  { turn: 1.06, album: SIDE, air: [-0.84, 2.04], cards: { flat: [1.03, 2.12, -1.7, 1.98], worn: [0.62, 2.02, -1.7, 1.75] } },
  { turn: 0.10, album: BIG },
];
export const NEARER = NEAR, GLIDE = 1.5, SWAP = 0.24;
/** The last step names its first one at once, so its picture is already there this long before it begins: the mist passes in the pause at the end of the step before. */
export const EARLY = 0.5;
const at = (i) => VIEWS[i].at ?? [0, 0];
/** In a headset the seat stands a small step nearer where the one named is small. */
const sits = (i, worn) => { const [x, z] = at(i), k = worn ? VIEWS[i].step ?? 0 : 0, w = VIEWS[i].turn; return [x + k * Math.sin(w), z - k * Math.cos(w)]; };
/** How the child sits at second `t` of step `i`: { turn, x, z, veil }. */
export function viewAt(i, t, worn, first) {
  const V = VIEWS[i], W = VIEWS[Math.max(0, i - 1)], [x, z] = sits(i, worn), [x0, z0] = sits(Math.max(0, i - 1), worn), jump = !first && (worn || V.far), veil = jump ? smooth(t / 0.18) * (1 - smooth((t - 0.30) / 0.26)) : 0;
  if (i === VIEWS.length - 1) return { turn: V.turn, x, z, veil: 1 - smooth((t + EARLY - 0.06) / 0.30) }; if (first) return { turn: V.turn, x, z, veil: 0 }; if (jump && t < SWAP) return { turn: W.turn, x: x0, z: z0, veil };
  if (jump) { const k = V.gate && !worn ? smooth((t - 0.35) / 1.75) : 1; return { turn: V.turn, x: k < 1 ? mix(V.gate[0], x, k) : x, z: k < 1 ? mix(V.gate[1], z, k) : z, veil }; }
  const k = smooth(t / GLIDE); return { turn: mix(W.turn, V.turn, k), x: mix(x0, x, k), z: mix(z0, z, k), veil: 0 };
}
/** A place on the ground of the view `i`: `deep` metres before the eyes, `side` metres to the right. */
export function seen(i, deep, side) { const w = VIEWS[i].turn, s = Math.sin(w), c = Math.cos(w), [x, z] = at(i); return [x + s * deep + c * side, z - c * deep + s * side]; }
/** How somebody is turned who shows the child of view `i` the side `yaw` (0: looks straight at the child's seat side, more: to the right). */
export const faces = (i, yaw) => yaw - VIEWS[i].turn;
