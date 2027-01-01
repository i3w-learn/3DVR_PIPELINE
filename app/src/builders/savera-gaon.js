/**
 * The plan of the way to school in "Sight words" (savera.js): one lane that runs from left to right before the child, with walls and hedges on both sides; first the gate of
 * the home, then the open field, then the gate of the school. All in metres; the child sits at the near edge of the lane and looks over it (along -z); from place
 * to place it only goes along the lane. (gaon: village.) Registers nothing, needs nothing.
 */
const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); }, soft = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };
export const grain = (x, z, own = 0) => { const X = Math.floor(x), Z = Math.floor(z), a = soft(x - X), b = soft(z - Z), g = (i, j) => some(i + j * 57, 3 + own), l = (p, q, k) => p + (q - p) * k; return l(l(g(X, Z), g(X + 1, Z), a), l(g(X, Z + 1), g(X + 1, Z + 1), a), b); };
export const cloud = (x, z, own = 0) => 0.5 * grain(x, z, own) + 0.27 * grain(x * 2.1 + 7, z * 2.1, own) + 0.15 * grain(x * 4.3, z * 4.3 + 3, own) + 0.08 * grain(x * 8.7, z * 8.7, own);

/** Where the story of each stretch is told (savera-kahani.js); how the land lies behind it is said by VIEW. */
export const SPOT = { ghar: 0, maidan: 13, school: 28 };
/** Which view each step has. */
export const PLACE = ['ghar', 'ghar', 'ghar', 'gali', 'paani', 'maidan', 'maidan', 'school', 'chabutra', 'aangan', 'aangan', 'aangan'];
/** Seven views on one way: where the child sits [along the lane, before or behind it, which way it looks: 0 over the lane, a quarter turn along it to the school, half a turn back out of the yard]. */
export const VIEW = { ghar: [0, 0, 0], gali: [5.2, -1.15, Math.PI / 2 - 0.10], paani: [14.1, 0, 0], maidan: [17.6, -7.4, -0.36], school: [28.55, -0.9, 0], chabutra: [29.3, -7.7, -Math.PI / 2 + 0.06], aangan: [31.6, -9.0, Math.PI] };
/** From the child's own metres (to the right, ahead is less than 0) to the land's. */
export const onLand = (name, lx, lz) => { const [x, z, t] = VIEW[name], c = Math.cos(t), s = Math.sin(t); return [x + lx * c - lz * s, z + lx * s + lz * c]; };
/** Hedges: `x` from and to, `z`, how `tall`, how `deep`; `base`: they stand behind a wall so high; `side`: which way their face looks; `hue`: dark and quiet behind the word, fresh elsewhere; `along`: they run along z at this x; `round`: in single bushes. */
export const HEDGES = [
  { x: [-9.5, 0.36], z: -5.0, tall: 2.95, deep: 0.8, base: 0.9, hue: 'dark', both: true }, { x: [2.66, 5.6], z: -5.05, tall: 1.25, deep: 0.6, base: 0.7, hue: 'fresh' }, { x: [5.6, 13.3], z: -5.0, tall: 2.6, deep: 0.8, base: 0.6, hue: 'dark', round: 0.24, both: true },
  { x: [21.6, 28.42], z: -4.75, tall: 2.75, deep: 0.95, hue: 'dark', both: true }, { x: [-10, 10.2], z: 3.9, tall: 1.0, deep: 0.7, side: -1, hue: 'fresh' }, { x: [12.4, 38], z: 3.9, tall: 1.05, deep: 0.7, side: -1, hue: 'fresh' },
  { x: [12.4, 18.6], z: -14.4, tall: 2.3, deep: 1.0, hue: 'dark', round: 0.5 }, { x: [-10.6, -4.95], along: 25.6, tall: 2.5, deep: 0.8, side: -1, hue: 'dark', both: true }, { x: [31.3, 39.4], z: -5.15, tall: 2.0, deep: 0.7, side: -1, hue: 'dark', round: 0.3 },
];
export const HEDGE_Z = -4.75;
/** Blossoms that hang over walls: the middle, how wide, high and deep, how many twigs, which colour. */
export const BLOOMS = [[3.1, 1.40, -4.62, 0.85, 0.50, 0.35, 90, 'rani'], [-4.9, 2.25, -4.55, 1.3, 0.62, 0.35, 110, 'rani'], [8.2, 1.9, -4.55, 1.2, 0.5, 0.3, 90, 'kesar'], [11.6, 2.2, -4.55, 0.9, 0.42, 0.3, 60, 'kesar'], [28.3, 2.35, -4.55, 0.75, 0.52, 0.55, 90, 'rani'], [36.4, 1.75, -5.45, 1.2, 0.5, 0.35, 90, 'rani'], [25.95, 2.1, -9.3, 0.4, 0.5, 0.9, 80, 'kesar']];
/** The old wall of field stones: from x to x, how high. */
export const WALLS = [[-9.6, 0.52, 1.12], [2.52, 13.3, 0.86]], WALL_Z = -4.52;
/** The gates: their middle and how wide the way between the posts is. */
export const GATES = { ghar: [1.52, 1.6], school: [29.72, 1.9] };
/** [kind, x, z, turn, size]: trees behind the hedges, in the field, and at the child's back. */
export const TREES = [['neem', -4.6, -8.8, 0.4, 0.95], ['seb', 5.4, -7.6, 1.2, 1.0], ['neem', 9.4, -8.4, 0.2, 1.0], ['neem', 23.2, -19.5, 2.0, 1.05], ['mango', 14.9, -13.0, 2.2, 0.92], ['neem', 22.6, -8.6, 2.4, 1.0], ['mango', 38.2, -7.6, 1.4, 0.95], ['neem', 3.6, 8.6, 0.5, 1.0], ['mango', 17.2, 9.4, 2.8, 1.0], ['neem', 31.5, 8.8, 1.1, 1.0]];
/** The puddle: its middle, half its width and depth. */
export const PUDDLE = [SPOT.maidan + 1.16, -2.05, 0.92, 0.88];
/** The middle of the lane, half as wide as it is. */
export const laneZ = (x) => -2.05 + 0.10 * Math.sin(x * 0.31 + 0.7), LANE = 1.18;
/** The height of the ground: flat where feet go, soft unrest in the field. */
export const wild = (x, z) => Math.max(soft((-5.6 - z) / 1.2) * soft((x - 13.2) / 0.8) * soft((25 - x) / 0.8), soft((z - 4.6) / 1.2));
export const high = (x, z) => { const off = Math.abs(z - laneZ(x)) - LANE, far = Math.hypot(x - 13, z); const yard = soft((6.5 - Math.abs(x - 31)) / 1.5) * soft((-4.9 - z) / 0.4); return (1 - yard) * (1 - soft((-4.6 - z) / 0.8) * soft((x - 11) / 2) * soft((26 - x) / 1)) * 0.055 * soft(off / 0.6) * soft((Math.abs(z + 1.2) - 3.0) / 1.0) * (0.35 + cloud(x * 0.7, z * 0.7, 2)) + (1 - wild(x, z)) * 0.12 * (cloud(x * 0.18, z * 0.18, 4) - 0.5) * soft((Math.abs(z) - 6) / 6) + soft((far - 34) / 40) * 1.4 * (cloud(x * 0.05, z * 0.05, 5) - 0.2); };
/** Trodden earth: 0 is grass, 1 is bare. The lane, and the ways in through the gates. */
export const bare = (x, z) => { const n = 0.5 * (cloud(x * 0.9, z * 0.9, 9) - 0.5), lane = soft((LANE + 0.22 - Math.abs(z - laneZ(x))) / 0.45), way = (g, to) => soft((g[1] * 0.42 + 0.22 - Math.abs(x - g[0] - 0.12 * Math.sin(z * 0.8))) / 0.4) * soft((-2.4 - z) / 0.5) * soft((z - to) / 0.8), yard = soft((5.6 - Math.abs(x - 31.2)) / 1.2) * soft((-5.4 - z) / 0.6) * soft((z + 9.6) / 0.7), k = Math.max(lane, way(GATES.ghar, -9.2), way(GATES.school, -9), yard * 0.92); return Math.min(1, Math.max(0, k + n * (k > 0.04 ? 1 : 0.2))); };
/** Long soft shade that trees out of the picture lay over the lane, away from the low sun on the left: [x, z, half wide, half deep]. */
const SHADES = [[-3.6, -2.0, 2.6, 0.75], [-1.2, -4.05, 2.4, 0.45], [4.6, -2.6, 2.4, 0.7], [9.4, -1.7, 2.7, 0.8], [11.6, -4.0, 2.3, 0.45], [16.8, -2.7, 2.2, 0.6], [24.4, -1.9, 2.7, 0.8], [26.6, -4.0, 2.4, 0.45], [32.8, -2.6, 2.2, 0.7], [33, -7.4, 2.8, 0.9], [19, -19, 6, 2.4], [3, 6, 5, 2], [17, 6.5, 5, 2]];
export const shaded = (x, z) => { let k = 0; for (const [a, b, w, d] of SHADES) k = Math.max(k, soft(1.5 * (1 - Math.hypot((x - a) / w, (z - b) / d)))); return k; };
/** What is not mown: the field behind the lane. */
