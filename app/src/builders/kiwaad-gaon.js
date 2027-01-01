/**
 * The plan of the carpenter's yard of "A or an" (kiwaad.js), in metres: the wall with the two gates stands along x at z = 0, the child stands before it and looks along -z. Used by all parts of the
 * place. Registers nothing, needs nothing.
 */
const soft = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); }, some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const grain = (x, z, own = 0) => { const X = Math.floor(x), Z = Math.floor(z), a = soft(x - X), b = soft(z - Z), g = (i, j) => some(i + j * 57, 3 + own), l = (p, q, k) => p + (q - p) * k; return l(l(g(X, Z), g(X + 1, Z), a), l(g(X, Z + 1), g(X + 1, Z + 1), a), b); };
export const cloud = (x, z, own = 0) => 0.5 * grain(x, z, own) + 0.27 * grain(x * 2.1 + 7, z * 2.1, own) + 0.15 * grain(x * 4.3, z * 4.3 + 3, own) + 0.08 * grain(x * 8.7, z * 8.7, own);
/** A gate: half the width of its opening, where its arch begins, how thick the stones round it, half the width of its house, how deep. */
export const GATE = { half: 0.46, spring: 1.0, stone: 0.12, wide: 0.71, deep: 0.66 };
/** How far to each side of the middle a gate stands: on a flat screen, in a headset. */
export const ASIDE = { flat: 1.95, lens: 1.42 };
/** The yard: the wall goes round it. */
export const YARD = { x: 6.2, front: 0, back: 10.4, tall: 1.06, thick: 0.26 };
export const inYard = (x, z) => Math.min(YARD.x - Math.abs(x), z, YARD.back - z);
/** Trees: [kind, x, z, turned, size]. The first is the old apple tree that shades the yard. */
export const TREES = [['seb', -3.9, 3.9, 0.6, 1.0], ['seb', -5.6, -5.6, 1.1, 0.98], ['seb', 6.0, -7.0, 4.1, 1.08], ['mango', 9.6, -12.5, 0.4, 0.9], ['seb', -10.4, -10.5, 1.2, 1.1], ['mango', -9.5, 12.5, 2, 0.9], ['seb', 8.6, 6.5, 3.0, 1.0]];
/** The ground: level in the yard, soft unrest outside it. */
export const high = (x, z) => { const d = -inYard(x, z), r = Math.hypot(x, z - 4); return d < 0 ? 0 : 0.10 * (cloud(x * 0.4, z * 0.4, 2) - 0.45) * soft((d - 0.6) / 2.5) + 2.4 * soft((r - 30) / 34) * (cloud(x * 0.05, z * 0.05, 5) - 0.32); };
