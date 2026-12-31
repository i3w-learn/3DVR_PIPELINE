/**
 * From where the child sees each step of "Monuments of India" (dharohar.js), and at which hour. (nazar: look.) Registers nothing.
 *
 * 0 is the middle of the building on the ground; its face looks along +z. `flat`, `worn`: the child's eyes on a flat screen and in a headset (farther off there, so that the
 * head need not lean back); `aside`: how far to the right what lies near goes in a headset; `turn`: how far to the right the child looks past the building: the words and the two children have the right side to themselves.
 */
const WORD = [1.60, 2.52, -1.9, 1.9, 0.92], WORNW = [1.02, 2.34, -1.9, 1.15, 0.66], CARDS = [1.58, 1.965, -1.9, 2.32], WORNC = [0.92, 1.78, -1.9, 1.7], T = 0.36;
const view = (place, hour, flat, worn, more = {}) => ({ place, hour, flat, worn, turn: T, word: WORD, wornWord: WORNW, cards: CARDS, wornCards: WORNC, ...more });
export const VIEWS = [
  view('safar', 'dawn', [0, 0.80, 6.0], [0, 1.05, 6.0]),
  view('taj', 'taj', [2.2, 0.80, 156], [2.2, 1.05, 156], { turn: 0.27 }),
  view('minar', 'qutub', [0, 0.80, 95], [0, 1.05, 158]),
  view('dwar', 'gate', [12.9, 0.80, 80], [12.9, 1.05, 80], { aside: -0.45 }),
  view('minara', 'char', [42.3, 0.80, 88.4], [46, 1.05, 96], { turn: -0.06 }),
  view('tat', 'sea', [3.5, -0.70, 53], [3.5, -0.45, 53]),
  view('ghar', 'night', [-0.2, 0.80, 2.7], [-0.24, 1.05, 2.7], { turn: 0.31, wornWord: [1.10, 2.30, -1.9, 0.84, 0.66] }),
];
export const eyesAt = (V, worn) => (worn ? V.worn : V.flat);
/** A place on the ground of the view `V`: `deep` metres before the eyes, `side` metres to the right. */
export function seen(V, deep, side, worn = false) { const e = eyesAt(V, worn), w = V.turn ?? 0, s = Math.sin(w), c = Math.cos(w); return [e[0] + s * deep + c * side, e[2] - c * deep + s * side]; }
