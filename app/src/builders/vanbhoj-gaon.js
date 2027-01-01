/**
 * The plan of the park of "Describing words" (vanbhoj.js): a shady meadow at the edge of an open animal park. The woven mat lies before the child; a low
 * wooden fence runs along the meadow; behind it is wide gold-green land with a pond and umbrella trees, then hills. All in metres; the child of most steps
 * stands at (0, 0) and looks along -z. Used by the place (vanbhoj-jagah.js), the grass (vanbhoj-ghaas.js) and the play. Registers nothing, needs nothing.
 */
const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); }, soft = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };
export const grain = (x, z, own = 0) => { const X = Math.floor(x), Z = Math.floor(z), a = soft(x - X), b = soft(z - Z), g = (i, j) => some(i + j * 57, 3 + own), l = (p, q, k) => p + (q - p) * k; return l(l(g(X, Z), g(X + 1, Z), a), l(g(X, Z + 1), g(X + 1, Z + 1), a), b); };
export const cloud = (x, z, own = 0) => 0.5 * grain(x, z, own) + 0.27 * grain(x * 2.1 + 7, z * 2.1, own) + 0.15 * grain(x * 4.3, z * 4.3 + 3, own) + 0.08 * grain(x * 8.7, z * 8.7, own);

/** The middle of the pond, how far its bank is in a direction, and how high the water stands. */
export const POND = [0.1, -12.9], pondR = (a) => 6.3 + 0.7 * Math.sin(2 * a + 0.8) + 0.3 * Math.sin(5 * a + 2), WATER = -0.68;
const pondOff = (x, z) => { const X = x - POND[0], Z = (z - POND[1]) * 1.25; return Math.hypot(X, Z) - pondR(Math.atan2(X, -Z)); };
export { pondOff };
/** The fence: its line across the meadow, with a gateway where the big ones come near. */
export const fenceZ = (x) => -5.6 + 0.5 * Math.sin(x * 0.16 + 0.4) + 0.012 * x * x * 0.35, GATE = [5.2, 9.4];
/** The mat of the picnic: its middle, half its width and depth. */
export const MAT = [0.1, -2.55, 1.35, 0.8];
/** The height of the ground: level under the picnic, lower beyond the fence so that the pond is seen, soft waves farther off, rising to the hills. */
export const high = (x, z) => { const r = Math.hypot(x, z), dip = soft((0.75 - pondOff(x, z)) / 1.7); return -0.62 * dip - 0.5 * soft((-6.4 - z) / 4.5) + 0.09 * (cloud(x * 0.3, z * 0.3, 2) - 0.5) * soft((r - 4.5) / 4) * (1 - dip) + soft((r - 26) / 34) * (0.8 + 2.6 * (cloud(x * 0.05, z * 0.05, 5) - 0.3)); };
/** Where the child stands: by the picnic, at the gateway, before the tall one, under the apple tree. */
export const STANDS = { mat: { x: 0, z: 0, yaw: 0 }, gate: { x: 7.3, z: -2.7, yaw: -0.1 }, tall: { x: 2.4, z: -1.2, yaw: 0.02 }, seb: { x: -10.9, z: 1.2, yaw: 0 } };
/** The apple tree stands on this side of the fence; umbrella trees beyond it, one gives shade to the meadow. [x, z, turn, size] */
export const SEB = [-9.3, -3.0, 0.4, 1], CHHATA = [[9.2, -13.2, 0.3, 1.1], [-19.5, -21.5, 1.9, 1.2], [17.5, -21, 2.8, 1.05], [-13.5, 4.5, 4.2, 1.1], [10.5, 6.5, 1.1, 1.2]];
/** Trodden earth: 0 is grass, 1 is bare. Round the mat, along the fence, through the gate, and an old track of the animals to the pond. */
export const bare = (x, z) => { const n = 0.55 * (cloud(x * 0.8, z * 0.8, 9) - 0.5), gate = Math.exp(-(((x - 7.3) / 1.6) ** 2)) * soft((-1.8 - z) / 1.5), way = Math.exp(-((((x - 7.3) * 0.86 + (z + 5.6) * -0.95 + 1.5 * Math.sin(z * 0.2)) / 1.5) ** 2)) * soft((-6 - z) / 2), bank = Math.exp(-(((pondOff(x, z) - 0.35) / 0.7) ** 2)), fence = 0.78 * Math.exp(-(((z - fenceZ(x) - 0.12) / 0.5) ** 2)), k = Math.max(gate * 0.85, way * 0.7, bank * 0.9, fence); return Math.min(1, Math.max(0, k + n * (k > 0.05 ? 1 : 0.25))); };

/** Soft shade that trees out of the picture and behind the fence lay on the ground, away from the low sun on the left: [x, z, half wide, half deep]. */
const SHADES = [[-3.4, 0.3, 3.4, 1.9], [-1.6, -5.3, 2.5, 0.75], [3.6, -4.7, 1.6, 0.5], [8.6, 0.2, 3.6, 1.6], [15.5, -16, 5.5, 2], [-7, -26, 7, 3], [25, -24, 6, 3], [18, 4, 5, 3], [-9, 9, 5, 3]];
export const shaded = (x, z) => { let k = 0; for (const [a, b, w, d] of SHADES) k = Math.max(k, soft(1.5 * (1 - Math.hypot((x - a) / w, (z - b) / d)))); return k; };
/** The round prints of the elephant's feet in the dust, from the track through the gateway: [x, z, turn, how clear]. */
export const PRINTS = [[8.75, -7.6, 0.5, 1], [8.05, -7.0, 0.5, 0.8], [8.4, -6.2, 0.4, 0.9], [7.6, -5.9, 0.35, 1], [6.35, -5.0, 0.3, 1], [6.95, -4.75, 0.3, 1], [6.6, -3.95, 0.2, 1], [7.45, -4.0, 0.2, 1]];
/** Where the egret stands, in shallow water at the near edge: [x, y, z, turn]. */
export const BAGULA = [3.9, WATER + 0.05, -8.9, -1.2];
