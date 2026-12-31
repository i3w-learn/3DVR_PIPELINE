/** The measures of the lion's body (vanraj-lion.js) and the shape of his paws, in metres. */
import { egg, melt, mix, smooth } from './vanraj-form.js';

/** Half the width of his skull. */
export const HEAD_SIZE = 0.34;
/** The trunk: rings from the head (0) to the rump (1); half its width, how far it goes up, how far down. */
export const TRUNK = {
  rows: 26, cols: 24, along: (t) => mix(t, 1 - (1 - t) ** 1.7, 0.45),
  wide: [[0, 0.2, 0.2, 0.2], [0.17, 0.26, 0.26, 0.28], [0.33, 0.34, 0.3, 0.42], [0.5, 0.315, 0.27, 0.36], [0.66, 0.28, 0.25, 0.29], [0.83, 0.29, 0.27, 0.28], [0.93, 0.22, 0.2, 0.22], [0.985, 0.1, 0.09, 0.1], [1, 0.004, 0.004, 0.004]],
};
const TOES = [[0.042, -0.006, 0.142, 0.047, 0.05, 0.078], [0.118, -0.012, 0.1, 0.043, 0.046, 0.074]];
/** A paw, his left one: its joint is the origin, z to the toes, y up; it stands on y = -0.056. In `sculpt` its top looks along the third axis. */
export const PAW = {
  fore: 1.16, hind: 1.0, under: 0.056,
  shape: ([X, Y, Z]) => { const x = X, y = Z, z = -Y, p = [Math.abs(x), y, z]; let d = egg(p, [0, 0, 0.02], [0.118, 0.066, 0.115]); d = melt(d, egg(p, [0, 0.03, -0.05], [0.09, 0.085, 0.095]), 0.08); let toes = 9; for (const t of TOES) toes = melt(toes, egg(p, t.slice(0, 3), t.slice(3)), 0.012); d = melt(d, toes, 0.035); return Math.max(d, -(y + 0.056)); },
  net: { rows: 11, cols: 24, from: (t) => [0, mix(-0.03, -0.05, t), mix(0.02, -0.005, smooth(t * 1.4))], wide: (t) => 0.02 + (Math.PI - 0.06) * t, turn: (u) => u - 0.1 * Math.sin(u * Math.PI * 2), far: 0.5 },
  /** The hind paws are never near: a coarser net does. */
  plain: { rows: 8, cols: 18 },
};
