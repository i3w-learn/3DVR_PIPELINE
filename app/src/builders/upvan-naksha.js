/**
 * The plan of the park in "Picture talk: the park" (upvan.js): where everything stands, in metres. The child sits at the front edge, looks along -z, and sees all
 * eight things in one arc, near and far, each with air round it; for every step the seat goes to one of them (SEATS). (naksha: plan.) Registers nothing, needs nothing.
 */
const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); }, soft = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };
export const grain = (x, z, own = 0) => { const X = Math.floor(x), Z = Math.floor(z), a = soft(x - X), b = soft(z - Z), g = (i, j) => some(i + j * 57, 3 + own), l = (p, q, k) => p + (q - p) * k; return l(l(g(X, Z), g(X + 1, Z), a), l(g(X, Z + 1), g(X + 1, Z + 1), a), b); };
export const cloud = (x, z, own = 0) => 0.5 * grain(x, z, own) + 0.27 * grain(x * 2.1 + 7, z * 2.1, own) + 0.15 * grain(x * 4.3, z * 4.3 + 3, own) + 0.08 * grain(x * 8.7, z * 8.7, own);

/** The swing under the old bough: the middle between its ropes at the bough, which way the girl looks, how long the ropes are. */
export const SWING = { at: [3.75, 2.34, -5.5], yaw: -0.95, long: 1.80, half: 0.20 };
/** The slide: the foot of its platform, which way it goes down. */
export const SLIDE = { at: [-3.0, 0, -8.4], yaw: -1.42, top: 0.95 };
export const SEESAW = { at: [3.6, 0, -8.0], yaw: -0.22, high: 0.50, half: 1.02 };
export const FOUNTAIN = { at: [0.55, 0, -10.3], R: 1.55, rim: 0.46, bowl: 1.18, r: 0.60 };
export const CART = { at: [-3.4, 0, -5.4], yaw: 0.22 };
export const BED = { at: [-1.75, 0, -6.9], wide: 0.66, deep: 0.36 };
export const KITES = [3.55, -12.4];
/** Where the child sits in each step [x, z], and how high the eyes are over the ground. Beside it: how much nearer than this plan it sits, from the first moment: the view never glides. */
export const SEATS = [[0, -2.0, 1.12, 0], [3.02, -3.50, 0.90, 0.30], [-3.90, -6.25, 0.74, 0.30], [3.05, -6.14, 0.61, 0.30], [0.92, -6.42, 0.95, 0.38], [-3.75, -3.22, 0.80, 0.28], [1.15, -2.80, 0.78, 0.30], [-0.84, -4.40, 0.85, 0.30], [3.02, -10.40, 0.72, 0.30], [0, -2.0, 1.12, 0]];
/** For the round after a step the child sits this far to the side and back (changed in a dark blink), so that the cards stand beside the thing: [x, z]. */
export const ASIDE = [[0, 0], [0.16, 0.20], [0, 0], [0.62, 0.35], [0, 0.05], [0, 0], [-0.55, 0.25], [0, 0], [0.30, 0.15], [0, 0]];
/** Where the child sits behind glasses: there is no edge to keep clear of, so the thing that is named stands straight ahead, one and a half to two metres away.
 *  [x, z, how high over the ground, and for the round with the cards so far to the side and back (changed in a dark blink)]. */
export const WORN = [[0, -2.0, 1.12], [3.58, -3.78, 0.90, -0.13, 0.65], [-4.04, -6.62, 0.74], [3.63, -5.86, 0.93, 0, 0.36], [0.62, -7.30, 0.95, 0, 0.80], [-3.14, -3.49, 0.80], [1.25, -3.10, 0.78, -0.62, 0.30], [-1.14, -5.06, 0.85], [3.70, -10.90, 0.88, -0.12, 0.80], [0, -2.0, 1.12]];
/** Where each of the eight things shines when it is named or found: [x, y, z, how wide]. */
export const SHINE = [[SWING.at[0], 0.95, SWING.at[2], 0.85], [SLIDE.at[0] - 0.7, 0.75, SLIDE.at[2], 0.95], [SEESAW.at[0], 0.75, SEESAW.at[2], 1.0], [FOUNTAIN.at[0], 1.15, FOUNTAIN.at[2], 1.3], [CART.at[0] + 0.1, 1.05, CART.at[2], 0.95], [0.5, 0.65, -5.1, 0.7], [BED.at[0] + 0.5, 0.75, BED.at[2], 0.75], [KITES[0] - 1.3, 4.2, KITES[1] - 1.4, 1.2]];
/** Ways of red gravel. */
export const pathZ = (x) => -5.1 + 0.22 * Math.sin(x * 0.42 + 0.5);
const seg = (x, z, [a, b], [c, d]) => { const X = c - a, Z = d - b, k = Math.max(0, Math.min(1, ((x - a) * X + (z - b) * Z) / (X * X + Z * Z))); return Math.hypot(x - a - X * k, z - b - Z * k); };
/** How far a place lies inside the gravel (more than 0) or outside it, in metres. */
export const gravel = (x, z) => Math.max(0.86 - Math.abs(z - pathZ(x)), 2.45 - Math.hypot(x - FOUNTAIN.at[0], z - FOUNTAIN.at[2]), 0.62 - seg(x, z, [0.5, -8.2], [0.35, -5.2]), 0.74 - seg(x, z, [0.25, -4.8], [0.05, 7]), 0.6 - seg(x, z, [0.3, -12.3], [-0.6, -21]));
/** The sand where the slide ends; the ground worn bare under the swing and under both ends of the seesaw. */
const ahead = (o, d, s = 0) => [o.at[0] + Math.sin(o.yaw) * d + Math.cos(o.yaw) * s, o.at[2] + Math.cos(o.yaw) * d - Math.sin(o.yaw) * s];
/** The foot of the tree that holds the swing. */
export const STEM = ahead(SWING, 0, 2.25);
export const SAND = [...ahead(SLIDE, 2.25), 1.02, 0.72];
export const sand = (x, z) => 1 - Math.hypot((x - SAND[0]) / SAND[2], (z - SAND[1]) / SAND[3]);
export const worn = (x, z) => { let k = 0; const spot = (a, b, r, s) => { k = Math.max(k, s * soft(1.4 * (1 - Math.hypot(x - a, (z - b) * 1.25) / r))); }; for (const d of [-0.6, 0, 0.6]) spot(...ahead(SWING, d), 0.52, 0.9); for (const s of [-1, 1]) spot(SEESAW.at[0] + s * Math.cos(SEESAW.yaw) * 0.92, SEESAW.at[2] - s * Math.sin(SEESAW.yaw) * 0.92, 0.42, 0.85); spot(...ahead(SLIDE, -0.55), 0.5, 0.9); spot(...STEM, 0.8, 0.7); return k; };
/** No grass where it is not 0. */
export const bare = (x, z) => Math.max(soft(gravel(x, z) / 0.10 + 0.5), soft(sand(x, z) * 6), worn(x, z), soft((1.0 - Math.hypot((x - BED.at[0]) / BED.wide, (z - BED.at[2]) / BED.deep)) * 5));
/** Puddles after the rain: [x, z, half wide, half deep]. */
export const PUDDLES = [[1.75, -4.80, 0.62, 0.26], [-1.15, -5.00, 0.74, 0.27], [0.20, -3.1, 0.46, 0.34], [-2.35, -4.72, 0.42, 0.18], [3.45, -4.62, 0.50, 0.20], [0.42, -7.2, 0.34, 0.32], [1.85, -8.35, 0.40, 0.22]];
/** The height of the ground: flat where feet go, soft far off. */
export const high = (x, z) => { const far = Math.max(0, Math.hypot(x, z + 7) - 15); return soft(far / 30) * 1.3 * (cloud(x * 0.06, z * 0.06, 5) - 0.1); };
/** Hedges round the park: `x` from and to, `z`, how `tall`, how `deep`; `side`: which way their face looks; `along`: they run along z at this x. */
export const HEDGES = [{ x: [-13, -2.3], z: -19.4, tall: 1.5, deep: 0.8, hue: 'dark' }, { x: [0.7, 13], z: -19.4, tall: 1.5, deep: 0.8, hue: 'dark' }, { x: [-12, -1.9], z: 7.4, tall: 1.4, deep: 0.8, side: -1, hue: 'dark' }, { x: [1.9, 12], z: 7.4, tall: 1.4, deep: 0.8, side: -1, hue: 'dark' }, { x: [-19, 7], along: 12.6, tall: 1.4, deep: 0.8, side: 1, hue: 'dark' }, { x: [-19, 7], along: -12.6, tall: 1.4, deep: 0.8, side: -1, hue: 'dark' }];
/** From the swing along its bough: `d` metres towards the stem (less than 0: beyond the ropes), at height `y`. */
export const onBough = (d, y, side = 0) => { const [x, z] = ahead(SWING, side, d); return [x, y, z]; };
/** Leaves at the ends of the bough. */
const TWIGS3 = [[onBough(-1.55, 2.98), 0.46, 0.26, 0.34, 46], [onBough(-0.75, 3.16, -0.55), 0.40, 0.24, 0.3, 34], [onBough(0.1, 3.50, 0.7), 0.5, 0.3, 0.34, 40]].map(([[x, y, z], W, H, D, n]) => [x, y, z, W, H, D, n, 'fresh']);
/** Cushions of blossoms: the middle, how wide, high and deep, how many twigs, which colour. */
export const BLOOMS = [[-9.2, 0.42, -12.6, 1.1, 0.42, 0.5, 90, 'rani'], [6.9, 0.40, -11.8, 1.0, 0.40, 0.5, 80, 'kesar'], [3.9, 0.36, -17.8, 1.2, 0.36, 0.4, 80, 'rani'], [-5.4, 0.36, -18.2, 1.2, 0.36, 0.4, 80, 'kesar'], [9.0, 0.44, -7.9, 0.9, 0.44, 0.6, 70, 'rani'], ...TWIGS3];
/** [kind, x, z, turn, size, blossom?]: real trees; the gulmohar has red flowers on its crown. */
export const TREES = [['banyan', 10.0, -14.8, 0.8, 1.15], ['seb', -3.1, -18.0, 1.2, 1.35, 'gul'], ['neem', 11.0, -6.0, 2.1, 1.0], ['neem', 5.9, -18.2, 0.6, 1.02], ['neem', 9.8, 3.6, 0.5, 1.0], ['neem', STEM[0] + 0.40, STEM[1] - 0.10, 1.4, 0.95, '', 2.5] /* the crown of the tree that holds the swing: it grows out of the great stem */, ['seb', -8.6, 4.4, 2.8, 1.3, 'gul'], ['neem', -4.6, 9.3, 1.1, 0.72], ['neem', 5.4, 9.3, 2.6, 0.78] /* the street */];
/** Long soft shade that trees out of the picture lay over lawn and ways, away from the low sun on the left: [x, z, half wide, half deep]. */
const SHADES = [[-9.6, -7.2, 4.2, 0.5], [-7.4, -11.4, 4.6, 0.7], [-0.6, -3.5, 3.4, 0.36], [6.3, -9.6, 4.4, 0.55], [2.4, -14.6, 5.2, 0.7], [-4.2, -13.4, 4.2, 0.55], [7.4, -2.4, 4.0, 0.8], [-6.2, -3.6, 3.6, 0.5], [5.8, -6.6, 3.2, 0.4], [-3.2, -10.3, 3.4, 0.4], [4.4, 1.4, 4, 1.4], [-5, 3.8, 4, 1.5]];
export const shaded = (x, z) => { let k = 0; for (const [a, b, w, d] of SHADES) k = Math.max(k, soft(1.5 * (1 - Math.hypot((x - a) / w, (z - b) / d)))); return k; };
