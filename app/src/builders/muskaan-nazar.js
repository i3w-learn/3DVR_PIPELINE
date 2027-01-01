/**
 * From where the child sees each step of "Our teeth" (muskaan.js). (nazar: look.) Registers nothing.
 *
 * `room`; `flat`, `worn`: the child's eyes on a flat screen and in a headset, [x, height, z] in the metres of that room; `turn`: how far the room is turned round the child; `then`: another
 * place shown at once when the voice of the step has ended (`from`: which measured moment, `late`: how long after it); in a headset that is one dark blink.
 */
const NEAR = { room: 'clinic', flat: [0.05, 1.0, -0.56], worn: [0.04, 1.06, -0.3] };
const HER = { room: 'clinic', flat: [-0.68, 0.95, -1.06], worn: NEAR.worn }, TABLE = { room: 'clinic', flat: [-0.02, 0.93, -0.78], worn: [-0.02, 1.0, -0.4] }, WIDE = { room: 'clinic', flat: [-0.12, 0.92, 0.12], worn: [-0.12, 1.05, 0.2] };
export const VIEWS = [
  { room: 'clinic', flat: [-0.05, 0.88, 0.2], worn: [-0.05, 1.05, 0.3] },
  { ...NEAR, then: { ...HER, from: 'end', late: 0.15 } }, NEAR, NEAR,
  { room: 'bath', flat: [0.30, 1.0, -0.06], worn: [0.30, 1.06, 0.06] }, { room: 'bath', flat: [-0.56, 0.92, -0.18], worn: [-0.56, 0.96, 0.1] }, { room: 'bath', flat: [0.20, 0.98, -0.42], worn: [0.20, 1.04, -0.06] },
  TABLE, { ...TABLE, flat: [-0.02, 1.0, -0.74] }, { room: 'clinic', flat: [1.80, 1.19, -1.80], worn: [1.46, 1.14, -1.52], turn: 0.86 }, WIDE,
];
/** What is seen in step `i` at second `t`; `when(name)`: the measured second of a moment of this step. */
export function viewOf(i, t, when) { const V = VIEWS[i]; return V.then && t >= when(V.then.from) + V.then.late ? V.then : V; }
