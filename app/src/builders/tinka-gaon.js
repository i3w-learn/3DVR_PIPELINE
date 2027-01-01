/**
 * The plan of the place of "Birds and their nests" (tinka.js): a path before a village pond, a low wall, a brick house with a flat roof, trees that birds live in, huts. All in metres; the child stands at
 * (0, 0) and looks along -z; the path goes by from left to right, the pond lies behind it. Used by the place (tinka-jagah.js) and by the tool that paints the ground
 * (tools/build/tinka-land.js). Registers nothing, needs nothing.
 */
const soft = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); }, some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const grain = (x, z, own = 0) => { const X = Math.floor(x), Z = Math.floor(z), a = soft(x - X), b = soft(z - Z), g = (i, j) => some(i + j * 57, 3 + own), l = (p, q, k) => p + (q - p) * k; return l(l(g(X, Z), g(X + 1, Z), a), l(g(X, Z + 1), g(X + 1, Z + 1), a), b); };
export const cloud = (x, z, own = 0) => 0.5 * grain(x, z, own) + 0.27 * grain(x * 2.1 + 7, z * 2.1, own) + 0.15 * grain(x * 4.3, z * 4.3 + 3, own) + 0.08 * grain(x * 8.7, z * 8.7, own);

/** The middle of the path at `x`: level before the child, bent away far off on both sides. */
export const LANE = -3, HALF = 0.86;
export const laneZ = (x) => LANE + 0.09 * Math.sin(x * 0.55 + 0.4) - 3.4 * soft((-x - 9) / 15) + 5.5 * soft((x - 10) / 18);
/** A smaller way goes from the path to the house behind the child. */
export const offLane = (x, z) => { const a = Math.abs(z - laneZ(x)), k = soft((z + 2.6) / 1.4), h = Math.abs(x - (2.6 + 0.35 * Math.sin(z * 0.6) + 0.12 * z)) + (z < -2.6 ? 9 : 0) + (z > 7.5 ? 9 : 0); void k; return [a, h]; };
/** The pond. `inland`: how far a place is from the water's edge, more than 0 on land. */
export const POND = { x: -2.2, z: -11.6, rx: 8.6, rz: 6.7 }, WATER = -0.17;
export const inland = (x, z) => { const u = (x - POND.x) / POND.rx, v = (z - POND.z) / POND.rz, r = Math.hypot(u, v), a = Math.atan2(u, v); return (r - 1 - 0.035 * Math.sin(a * 3 + 1) - 0.022 * Math.sin(a * 7)) * (r < 1e-3 ? 1 : Math.hypot(u * POND.rx, v * POND.rz) / Math.max(r, 1e-3)); };
/** The height of the ground: level on the path, the bed of the pond, soft unrest elsewhere. */
export const high = (x, z) => { const d = inland(x, z), dip = soft((0.42 - d) / 1.5), [a] = offLane(x, z), r = Math.hypot(x, z + 3); return -0.56 * dip + 0.05 * (cloud(x * 0.45, z * 0.45, 2) - 0.5) * soft((a - 0.8) / 0.8) * soft((d - 0.4) / 0.8) + 2.2 * soft((r - 30) / 34) * (cloud(x * 0.05, z * 0.05, 5) - 0.32); };
/** Trees that have a name of their own: [kind, x, z, turn, size, near?]. */
export const TREES = [['mango', 8.9, -7.8, 0.4, 0.92], ['banana', -12.6, -5.9, 0.3, 1.0], ['coconut', 8.2, -21.5, 0.8, 0.95], ['neem', 12.5, -14, 1.2, 1.05], ['mango', -11, 13.8, 2.2, 0.9], ['neem', 12.4, 5.4, 0.3, 0.95]];
/** Huts: [x, z, turned to, length, depth]. */
export const HUTS = [[-24, -21, 0.75, 5.4, 3.4], [14.5, -25, -0.45, 5, 3.4], [-15, 3.5, 1.9, 4.8, 3.2]];
/** The low wall between path and pond, and stones: [x, z, how large]. */
export const WALL = { from: -5.5, to: -2.3, z: -4.42, tall: 0.34, deep: 0.3 };
export const STONES = [[1.5, -4.75, 0.17], [1.78, -4.62, 0.1], [-1.75, -4.9, 0.14], [3.1, -4.35, 0.12], [-6.2, -4.1, 0.15], [7.9, -4.2, 0.2], [8.25, -4.05, 0.12], [-9.2, -4.5, 0.2], [2.9, -1.7, 0.1], [-3.4, -1.75, 0.12], [0.6, -5.05, 0.09]];

/** The brick house: from x to x, from z to z, how high its flat roof lies, how high the wall round the roof is, how thick. A brick with its mortar is `U` long and `V` high. */
export const GHAR = { x0: 1.25, x1: 7.25, z0: 7.6, z1: 12.6, top: 2.89, rail: 0.51, thick: 0.25 }, U = 0.25, V = 0.085;
/** The hole in its front wall, where the sparrow lives: from x to x, from y to y (bricks that have fallen out), and how deep. */
export const CHHED = { x0: 3.875, x1: 4.25, y0: 1.02, y1: 1.36, deep: 0.30 };
/** Single trees made for a nest: the one whose bough lies over the roof, the babul that leans over the water, the bush. [x, z] of the foot. */
export const NEEM = [-0.6, 10.7], BABUL = [-0.35, -4.95], JHAADI = [7.0, -4.75];
/** A low pier of bricks before the wall: its middle and its top. */
export const PIER = { x: 3.74, y: 0.785, z: 7.36 };
/** The old trunk of the woodpecker, the bush of the tailorbird, the old haveli (its wall looks along +z), the last meeting: [x, z]. */
export const TANA = [11.4, -4.4], SILAI = [-6.3, -0.9], HAVELI = [0, 27], MELA = [-3.2, 1.6];
