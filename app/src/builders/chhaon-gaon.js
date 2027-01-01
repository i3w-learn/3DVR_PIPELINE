/**
 * The plan of the village of "Trees around us" (chhaon.js): where the six trees, the lane, the pond, the huts and the child of each step stand. All in metres;
 * the middle of the pond is (0, 0), the lane goes round it, the six trees stand outside the lane in half a ring. Used by the place (chhaon-jagah.js) and by
 * the tool that paints the ground (tools/build/chhaon-land.js). Registers nothing, needs nothing.
 */
const rad = (d) => (d / 180) * Math.PI, round = (deg, r) => [Math.sin(rad(deg)) * r, -Math.cos(rad(deg)) * r];
/** Each tree: how many degrees round the pond (0 is straight over it), how far from its middle, how it is turned. */
export const TREES = { mango: [-80, 15.6, 0], neem: [-46, 16.4, 0], banyan: [-10, 19.4, 0], coconut: [30, 20.2, 0.25], banana: [58, 14.8, -0.2], peepal: [90, 16.8, 0] };
export const KINDS = Object.keys(TREES), treeAt = (k) => round(TREES[k][0], TREES[k][1]), wayOf = (k) => -rad(TREES[k][0]);
/** Where the child stands: [degrees, metres from the middle, how far turned]. `yaw` 0 looks over the pond from the yard; every other place looks outward at its tree. */
const at = (deg, r, turn = 0) => { const [x, z] = round(deg, r); return { x, z, yaw: -rad(deg) + turn }; };
export const STANDS = { yard: { ...at(186, 10.9), yaw: Math.PI / 2 - 0.62 }, bagh: { ...at(186, 10.9), yaw: Math.PI / 2 - 0.62 }, mango: at(-80, 8, 0.14), neem: at(-46, 7.6, 0.34), banyan: at(-10, 7.6, 0.3), roof: at(-10, 15.1), coconut: at(30, 7.8, 0.0), banana: at(58, 8.9, 0.12), peepal: at(90, 7.9, 0.14) };
/** From the ring a smaller way goes out to the fields by every tree: [degrees where it begins, how it bends, how wide its half is]. `spoke` says how far a place is from the nearest one and how far out. */
const SPOKES = [[-64, 0.55, 0.62], [-29, 0.5, 0.62], [12, 0.6, 0.66], [47, -0.5, 0.6], [75, 0.5, 0.6], [109, 0.5, 0.62], [150, -0.5, 0.7]];
export const spoke = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, -z); let best = 99, half = 0.6; if (r > 9.4) for (const [d, bend, h] of SPOKES) { const out = r - 10, m = rad(d) + bend * (1 - Math.exp(-out / 22)) + 0.022 * Math.sin(out * 0.42 + d); let q = a - m; q = Math.atan2(Math.sin(q), Math.cos(q)); const e = Math.abs(q) * r; if (Math.abs(q) < 1 && e < best) { best = e; half = h; } } return [best, half]; };
/** How far a place is from the middle of the lane. */
export const laneR = (a) => 10.2 + 0.32 * Math.sin(3 * a + 0.6) + 0.12 * Math.sin(7 * a), HALF = 0.98;
export const pondR = (a) => 5.0 + 0.45 * Math.sin(2 * a + 0.8) + 0.22 * Math.sin(5 * a + 2);
const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); }, soft = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };
export const grain = (x, z, own = 0) => { const X = Math.floor(x), Z = Math.floor(z), a = soft(x - X), b = soft(z - Z), g = (i, j) => some(i + j * 57, 3 + own), l = (p, q, k) => p + (q - p) * k; return l(l(g(X, Z), g(X + 1, Z), a), l(g(X, Z + 1), g(X + 1, Z + 1), a), b); };
export const cloud = (x, z, own = 0) => 0.5 * grain(x, z, own) + 0.27 * grain(x * 2.1 + 7, z * 2.1, own) + 0.15 * grain(x * 4.3, z * 4.3 + 3, own) + 0.08 * grain(x * 8.7, z * 8.7, own);
/** The height of the ground. */
export const high = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, -z), p = pondR(a), dip = soft((p + 0.75 - r) / 1.7); return -0.62 * dip + 0.035 * (cloud(x * 0.5, z * 0.5, 2) - 0.5) * soft((r - p - 0.5) / 1) * soft(Math.abs(r - laneR(a)) - 0.6) + 0.5 * soft((r - 30) / 30) * (cloud(x * 0.05, z * 0.05, 5) - 0.3) * 4; };
/** Houses: [degrees, metres, turn to the middle +, length, depth]. */
export const HUTS = [[-17, 33, 0.3, 5.2, 3.4], [28, 37, -0.25, 4.6, 3.4], [-52, 32, 0.35, 4.8, 3.2], [122, 29, 0.2, 5, 3.4], [172, 24, -0.2, 5.2, 3.6]];
export const WATER = -0.16, spotOf = round;
