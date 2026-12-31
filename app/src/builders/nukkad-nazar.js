/**
 * From where the child sees each step of "Places around us" (nukkad.js), and at which hour. (nazar: look.) Registers nothing.
 *
 * `place`; `hour`: one of HOURS or two of them blended; `flat`, `worn`: where the child's eyes are on a flat screen and in a headset, [x, height, z] in metres from the
 * middle of the place; `turn`: how far to the right the child looks; `glide`: a slow way of less than half a metre, { from, to, by: how far back }; `then`: another
 * place that is shown at once from `cut` before the second said word on; `word`, `cards`, `map`: where they stand before the child.
 */
import { smooth } from './nukkad-stuff.js';

export const VIEWS = [
  { place: 'hospital', hour: 'morning', flat: [-5.6, 0.88, 5.35], worn: [-5.6, 1.05, 5.35], turn: 0.92, word: [0.78, 2.5, -1.9, 1.3, 0.95], wornWord: [0.5, 2.3, -1.9, 1.1, 0.85], round: [-2, 1, 1.5], wide: 8 },
  { place: 'hospital', hour: 'morning', flat: [-1.45, 0.88, 5.6], worn: [-2.0, 1.05, 5.9], wornWord: [-1.27, 2.42, -1.9, 0.9, 0.68] },
  { place: 'police', hour: ['morning', 'day', 0.4], flat: [0.6, 0.88, 4.72], worn: [0.6, 1.05, 4.35], turn: -0.36, word: [-1.5, 2.66, -1.9, 1.1, 0.82], cards: [0.16, 2.01, -1.9, 1.98], map: [-1.45, 2.3, -1.9], glide: { from: 1.0, to: 4.6, by: 0.12 }, round: [-0.6, 1, 1.4] },
  { place: 'post', hour: ['morning', 'day', 0.7], flat: [-0.92, 0.87, 5.25], worn: [-0.92, 1.0, 5.5], wornWord: [-1.27, 2.44, -1.9, 0.9, 0.62], word: [-1.5, 2.64, -1.9, 1.1, 0.84], cards: [-1.2, 2.01, -1.9, 1.98], map: [0.6, 2.25, -1.9] },
  { place: 'bank', hour: 'day', flat: [-1.4, 0.87, 5.5], worn: [-1.95, 1.05, 5.6], then: { cut: 0.25, place: 'hall', hour: 'day', cards: [0.92, 2.01, -1.9, 1.98], map: [-1.1, 2.28, -1.9], flat: [0, 1.05, 1.72], worn: [0, 1.1, 1.8], round: [0, 1, -0.4], wide: 4 } },
  { place: 'school', hour: ['day', 'gold', 0.25], flat: [-1.4, 0.87, 5.5], worn: [-1.4, 1.05, 5.5], cards: [0.92, 2.01, -1.9, 1.98], map: [-1.1, 2.3, -1.9] },
  { place: 'temple', hour: ['day', 'gold', 0.55], flat: [-1.8, 0.87, 5.5], worn: [-1.8, 1.05, 5.5] },
  { place: 'park', hour: 'gold', flat: [-1.4, 0.87, 5.12], worn: [-1.4, 1.05, 5.3], word: [-1.56, 2.6, -1.9, 1.16, 0.92] },
  { place: 'station', hour: 'pink', flat: [1.0, 0.87, 5.4], worn: [1.0, 1.05, 5.4], turn: -0.45, word: [-1.5, 2.64, -1.9, 1.1, 0.84], cards: [-1.2, 2.01, -1.9, 1.98], map: [1.6, 2.33, -1.9], glide: { from: 7.4, to: 10.2, by: -0.42 }, round: [0, 1, 2] },
  { place: 'temple', hour: 'lamps', flat: [1.65, 0.87, 5.5], worn: [1.45, 1.05, 5.75], word: [-1.4, 2.64, -1.9, 1.05, 0.8] },
];
/** What is seen in step `i` at its second `t`; `second`: when the second word of the step is said. */
export function viewOf(i, t, second) { const V = VIEWS[i]; return V.then && t >= second - V.then.cut ? V.then : V; }
/** The child's eyes at second `t`. */
export function eyesAt(V, worn, t) { const a = worn ? V.worn : V.flat, g = V.glide; if (!g) return a; const k = smooth((t - g.from) / (g.to - g.from)) * g.by, w = V.turn ?? 0; return [a[0] - Math.sin(w) * k, a[1], a[2] + Math.cos(w) * k]; }
/** A place on the ground of the view `V`: `deep` metres before the eyes, `side` metres to the right. */
export function seen(V, deep, side, t = 0) { const e = eyesAt(V, false, t), w = V.turn ?? 0, s = Math.sin(w), c = Math.cos(w); return [e[0] + s * deep + c * side, e[2] - c * deep + s * side]; }
