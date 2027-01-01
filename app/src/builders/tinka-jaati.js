/**
 * THE KINDS OF BIRDS of "Birds and their nests" (tinka.js), as numbers for tinka-chidiya.js: form of head and beak, length of wing and tail, and the colour of every place of the
 * coat as it is in India. On the body `s` runs from the root of the tail (0) to the neck (7), on the head from the neck (0) to the beak (6); `a` goes round (a quarter turn is up).
 *
 *   gauraiya  house sparrow, him: grey crown, chestnut nape, black bib, streaked brown back; her: plain sand, a pale stripe over the eye
 *   kauwa     house crow: black with a sheen, neck and breast ash grey        baya   baya weaver, him: yellow crown and breast, dark mask, streaked back
 *
 * Registers nothing.
 */
import { smooth } from './tinka-stuff2.js';

const C = new THREE.Color(), D = new THREE.Color();
/** One colour laid over another, softly: `lay(hex, [hex, how much], …)`. */
const lay = (base, ...over) => { C.set(base); for (const [c, k] of over) if (k > 0) C.lerp(D.set(c), Math.min(1, k)); return C.getHex(); };
const st = (a, b, x) => smooth((x - a) / (b - a)), win = (a, b, soft, x) => st(a - soft, a + soft, x) * (1 - st(b - soft, b + soft, x));

/** A short thick beak for seeds. */
const SEEDS = { upper: [[1.055, 0.325, 0.056, 0.052, 0.012], [1.055, 0.362, 0.049, 0.046, 0.012], [1.050, 0.398, 0.036, 0.036, 0.011], [1.041, 0.432, 0.020, 0.022, 0.008], [1.032, 0.460, 0.0015, 0.0015, 0.0015]], lower: [[1.040, 0.325, 0.050, 0.010, 0.040], [1.041, 0.362, 0.042, 0.009, 0.034], [1.039, 0.396, 0.030, 0.008, 0.025], [1.035, 0.426, 0.016, 0.006, 0.014], [1.031, 0.450, 0.0015, 0.0015, 0.0015]], jaw: 1.045 };

export const KINDS = {
  gauraiya: {
    size: 0.44, head: 1.16, horny: '#4a4038', leg: '#a8785f', thigh: '#a3917a', pink: '#c77a68', bill: SEEDS,
    horn: (s, a, up) => lay('#3c3530', ['#6d6155', up < 0 ? 0.7 * st(2.6, 0.2, s) : 0.15]),
    eye: { r: 0.040, s: 4.15, a: 0.30, lid: '#6b4a33', ring: '#2c2118', ring2: '#3a2a1e', ringK: 0.55, iris: '#5a3418', dark: '#2a160a' },
    coat: (s, a) => { const up = Math.sin(a), back = st(-0.02, 0.42, up); return lay('#b3a48f', ['#cbbfac', st(-0.2, -0.7, up) * 0.8], ['#8c5c33', back * st(1.6, 3.0, s)], ['#8d7f6b', back * st(2.6, 1.2, s)], ['#7a3f1f', st(0.1, 0.6, up) * st(5.9, 6.6, s)], ['#17120f', st(-0.35, -0.72, up) * st(4.3, 5.3, s)], ['#3a3029', st(-0.3, -0.8, up) * st(3.7, 4.8, s) * 0.5]); },
    face: (s, a) => { const up = Math.sin(a); return lay('#cfc6b8', ['#6f3c20', win(0.10, 0.80, 0.12, up) * st(4.5, 3.6, s)], ['#6f3c20', st(1.6, 0.7, s) * st(-0.25, 0.1, up)], ['#7f7b75', st(0.62, 0.84, up)], ['#7f7b75', st(3.9, 4.5, s) * st(0.30, 0.44, up)], ['#120e0c', win(0.02, 0.42, 0.10, up) * st(3.9, 4.5, s)], ['#120e0c', st(-0.30, -0.56, up) * st(-0.6, 0.3, s)], ['#120e0c', st(5.0, 5.6, s) * st(0.55, 0.2, up)]); },
    hoodTip: (a, r) => { const up = Math.sin(a); return up < -0.30 ? '#17120f' : up < 0.12 ? '#cfc6b8' : r > 0.6 ? '#8c5230' : '#73391b'; },
    shine: (s, a) => -0.95 * st(0.1, 0.5, Math.sin(a)) * st(2.2, 3.4, s) * st(6.6, 5.6, s), streakHue: '#1f130a', edge: '#c99a62', edgeK: 1,
    wing: { hand: 0.43, point: 0.10, arm: 0.38, tipZ: -0.56, tipY: 0.262, soft: 0.12 }, sleeveShine: -0.45,
    sleeve: (r, c) => lay('#8a5a33', ['#7a4122', st(0.30, 0.62, r) * st(0.8, 0.5, c)], ['#d9b98c', 0.75 * st(0.35, 0.5, r) * win(0.74, 0.90, 0.05, c)], ['#a87a4e', st(0.9, 1, c) * 0.5]),
    quill: (w, k) => (w.hand ? lay('#3a2c20', ['#4a3828', k]) : lay('#4a3422', ['#36271a', k])), cover: (w, k) => (w.hand ? lay('#8c7354', ['#4b3621', k * 1.4]) : lay('#7d5c3b', ['#3b2816', k * 0.8])),
    tail: { long: 0.33, wide: 0.078, many: 11, round: 0.004 }, tailHue: () => '#3d3024', underwing: '#b9ad9b',
  },
  kauwa: {
    size: 0.60, head: 1.06, horny: '#17171a', leg: '#1d1c1f', claw: '#0d0c0e', thigh: '#1c1b1f', pink: '#7a3f42', bristle: 1.6, crest: 0.05,
    bill: { upper: [[1.060, 0.325, 0.052, 0.056, 0.014], [1.066, 0.385, 0.046, 0.054, 0.014], [1.066, 0.445, 0.037, 0.047, 0.013], [1.058, 0.505, 0.026, 0.036, 0.011], [1.040, 0.560, 0.013, 0.020, 0.008], [1.018, 0.595, 0.0015, 0.0015, 0.0015]], lower: [[1.040, 0.325, 0.048, 0.011, 0.040], [1.044, 0.385, 0.041, 0.010, 0.036], [1.045, 0.445, 0.031, 0.009, 0.029], [1.040, 0.505, 0.021, 0.008, 0.020], [1.030, 0.552, 0.010, 0.006, 0.010], [1.022, 0.578, 0.0015, 0.0015, 0.0015]], jaw: 1.048, tongue: 0.75 },
    skull: (l) => l.map(([y, z, w, a, b]) => [y - (z > 0.2 ? (z - 0.2) * 0.10 : 0), z, w * 0.96, a * 0.95, b]),
    eye: { r: 0.041, s: 4.2, a: 0.27, lid: '#19181d', ring: '#2f2c33', ring2: '#25232a', ringK: 0.5, iris: '#4a2a16', dark: '#241208' },
    coat: (s, a) => { const up = Math.sin(a); return lay('#25252f', ['#8d857c', st(4.1, 5.3, s + 0.55 * Math.max(0, up) - 0.1)], ['#746c64', st(4.4, 5.4, s) * st(0.2, 0.9, up) * 0.4], ['#5a544e', win(2.4, 4.4, 0.7, s) * st(-0.1, -0.7, up) * 0.75], ['#17161b', st(6.1, 6.9, s) * st(-0.2, -0.75, up)]); },
    face: (s, a) => { const up = Math.sin(a); return lay('#20202c', ['#8d857c', st(1.5, 0.3, s) * st(-0.55, -0.15, up)]); },
    hoodTip: (a, r) => { const up = Math.sin(a); return up < -0.4 ? '#17161b' : r > 0.6 ? '#9a9288' : '#837b72'; },
    shine: (s) => 0.85 * st(4.9, 3.9, s), headShine: 0.95, edge: '#3a3c55', edgeK: 0.55, sheen: ['#7f68bc', '#4f74cf', '#3f9aae'],
    wing: { hand: 0.55, point: 0.13, arm: 0.42, tipZ: -0.72, tipY: 0.235, shine: 0.8, soft: 0.10 }, sleeveShine: 0.85, sleeve: () => '#24252f', quill: (w, k) => (k ? '#1f2029' : '#262732'), cover: (w, k) => lay('#413d3f', ['#201f25', k * 1.6]),
    tail: { long: 0.42, wide: 0.105, many: 11, round: 0.012 }, tailHue: () => '#16151b', underwing: '#2a292e',
  },
  baya: {
    size: 0.42, head: 1.14, horny: '#2b2622', leg: '#b98a6c', thigh: '#bd9a55', pink: '#c77a68', bill: { ...SEEDS, upper: SEEDS.upper.map(([y, z, w, a, b]) => [y + 0.004 * (z > 0.34 ? 1 : 0), z + (z - 0.325) * 0.12, w * 1.02, a * 1.06, b]) },
    eye: { r: 0.038, s: 4.15, a: 0.24, lid: '#3a2415', ring: '#21140b', ring2: '#2b1a0e', ringK: 0.3, iris: '#5a3418', dark: '#2a160a' },
    coat: (s, a) => { const up = Math.sin(a), back = st(0.0, 0.42, up); return lay('#cfae6a', ['#d9bf82', st(-0.2, -0.8, up) * 0.6 * st(4.2, 2.4, s)], ['#e8b81e', st(3.6, 5.2, s) * st(0.35, 0.0, up)], ['#5d4326', back * st(1.4, 2.6, s)], ['#a58a57', back * st(2.4, 1.0, s)], ['#e8b412', st(0.0, 0.5, up) * st(5.8, 6.7, s)]); },
    face: (s, a) => { const up = Math.sin(a); return lay('#3a2413', ['#f2bd16', st(0.40 + 0.40 * st(3.2, 5.6, s), 0.58 + 0.36 * st(3.2, 5.6, s), up)], ['#f2bd16', st(1.8, 0.8, s) * st(-0.5, 0.0, up)], ['#eab51a', st(1.2, 0.3, s)]); },
    hoodTip: (a) => (Math.sin(a) < -0.3 ? '#e4b322' : '#efb914'),
    shine: (s, a) => -1 * st(0.12, 0.5, Math.sin(a)) * st(1.8, 3.0, s) * st(6.2, 5.4, s), streakHue: '#1d1208', edge: '#e2bd6a', edgeK: 1,
    wing: { hand: 0.42, point: 0.10, arm: 0.37, tipZ: -0.53, tipY: 0.262, soft: 0.15 }, sleeveShine: -0.6, sleeve: (r, c) => lay('#6b4e2d', ['#d8b468', st(0.45, 0.65, r) * win(0.78, 0.92, 0.05, c) * 0.8]),
    quill: (w, k) => lay('#3b2c1c', ['#4c3a24', k]), cover: (w, k) => lay('#8f764c', ['#3a2914', k]),
    tail: { long: 0.25, wide: 0.074, many: 11, round: 0.004 }, tailHue: () => '#43331f', underwing: '#c9b78e',
  },
};
/** The hen sparrow: his form, her plain coat. */
KINDS.gauraiyan = { ...KINDS.gauraiya, horny: '#7a6a55', horn: (s, a, up) => lay('#6e5d49', ['#a58f6e', up < 0 ? 0.8 : 0.1]),
  coat: (s, a) => { const up = Math.sin(a), back = st(-0.02, 0.42, up); return lay('#bfb09a', ['#d3c8b5', st(-0.2, -0.8, up) * 0.7], ['#92734d', back * st(1.6, 3.0, s)], ['#95846b', back * st(2.6, 1.2, s)]); },
  face: (s, a) => { const up = Math.sin(a); return lay('#b8a78d', ['#8a7354', st(0.5, 0.75, up)], ['#dccdaf', win(0.36, 0.58, 0.07, up) * st(4.6, 3.6, s) * st(0.4, 1.4, s)], ['#7d6547', win(0.05, 0.28, 0.08, up) * st(4.0, 3.2, s)], ['#c9bca6', st(-0.4, -0.7, up)]); },
  hoodTip: (a) => (Math.sin(a) < -0.2 ? '#c9bca6' : '#94805f'), sleeve: (r, c) => lay('#8d6c45', ['#e6dac2', st(0.40, 0.6, r) * win(0.74, 0.9, 0.05, c) * 0.8]) };
/** The bulbul, whose cup lies in the bush: black head with a pointed crest, brown scaly back, pale breast, a red patch under the tail. */
KINDS.bulbul = { ...KINDS.gauraiya, size: 0.36, head: 1.02, horny: '#1b1817', leg: '#2c2624', claw: '#15110f', thigh: '#8d8274', tuft: 1, pink: '#c77a68', crest: 0.05, bristle: 0.8, horn: undefined,
  bill: { upper: [[1.056, 0.325, 0.040, 0.040, 0.012], [1.058, 0.375, 0.031, 0.034, 0.011], [1.053, 0.425, 0.021, 0.025, 0.009], [1.043, 0.470, 0.011, 0.014, 0.006], [1.030, 0.500, 0.0015, 0.0015, 0.0015]], lower: [[1.042, 0.325, 0.036, 0.009, 0.028], [1.044, 0.375, 0.027, 0.008, 0.023], [1.042, 0.425, 0.018, 0.007, 0.016], [1.036, 0.466, 0.009, 0.005, 0.008], [1.031, 0.488, 0.0015, 0.0015, 0.0015]], jaw: 1.046 },
  eye: { r: 0.040, s: 4.15, a: 0.28, lid: '#1b1716', ring: '#26201d', ring2: '#211c1a', ringK: 0.4, iris: '#4a2814', dark: '#241208' },
  coat: (s, a) => { const up = Math.sin(a), back = st(-0.05, 0.4, up); return lay('#b5a996', ['#d2c8b8', st(-0.1, -0.8, up) * 0.7 * st(3.5, 1.8, s)], ['#6a5442', back], ['#5a483a', st(4.0, 5.4, s) * 0.85], ['#231d1b', st(5.4, 6.6, s)], ['#c1271c', st(2.05, 1.25, s) * st(0.42, -0.12, up)]); },
  face: () => '#1d1918', hoodTip: () => '#1f1a19', shine: (s, a) => 0.35 * st(0.1, 0.5, Math.sin(a)), headShine: 0.25, edge: '#a08b74', edgeK: 1, sheen: ['#4a4452', '#474a55', '#4a4a4a'], sleeveShine: -0.25, streakHue: '#3a2d23', sleeve: (r, c) => lay('#5f4b3b', ['#917c66', st(0.85, 1, c) * 0.6]), quill: (w, k) => lay('#4a3a2e', ['#3a2d24', k]), cover: (w, k) => lay('#7a6450', ['#46372b', k]),
  tail: { long: 0.40, wide: 0.085, many: 11, round: 0.006 }, tailHue: (c, k) => (k ? '#cfc6b8' : '#2b2421'), underwing: '#8f8474' };
/** The hens of the yard: a round body, a short thick neck, a red comb; one red brown, one white. */
const HEN = (body, neck, tail, back) => ({ ...KINDS.gauraiya, size: 0.42, head: 0.80, comb: '#c2281e', horny: '#c79a4c', leg: '#d9a23e', claw: '#6e5a36', thigh: body, pink: '#c77a68', horn: undefined, shin: 0.17, crest: 0,
  body: (l) => l.map(([y, z, w, a, b], i) => [y - (i > 1 && i < 5 ? 0.02 : 0), z * 0.98, w * [1.5, 1.28, 1.12, 1.06, 1.04, 0.98, 0.84, 0.72][i], a * [1.5, 1.2, 1.05, 1, 1, 1, 0.9, 0.8][i], b * [1.4, 1.2, 1.08, 1.1, 1.12, 1.05, 0.9, 0.8][i]]), eye: { ...KINDS.gauraiya.eye, r: 0.034, iris: '#b5611c', ring: '#b8402e', ring2: '#b8402e', lid: '#b5705c' },
  coat: (s, a) => { const up = Math.sin(a); return lay(body, [neck, st(4.6, 6.2, s)], [back, st(0.0, 0.6, up) * st(5.4, 4.4, s) * 0.8]); }, face: (s, a) => lay(neck, ['#b8402e', st(2.2, 4.0, s) * st(0.75, 0.3, Math.abs(Math.sin(a)))]), hoodTip: () => neck, shine: () => 0, streakHue: back, edge: neck, sleeveShine: 0, sleeve: () => body,
  quill: () => back, cover: (w, k) => lay(body, [back, k * 0.7]), wing: { hand: 0.34, point: 0.05, arm: 0.34, tipZ: -0.44, tipY: 0.36 }, tail: { long: 0.30, wide: 0.10, many: 9, round: 0.022 }, tailHue: () => tail, underwing: body });
KINDS.murgi = HEN('#a3562a', '#c98238', '#2a2320', '#7c3d1f'); KINDS.safed = HEN('#d3c9b6', '#d8cfbd', '#b9ad98', '#c2b7a2');
/** The eagle of the cliffs: dark brown, crown and nape tawny gold, a strong hooked beak with a yellow root, feathered legs, broad wings. */
KINDS.cheel = { ...KINDS.kauwa, size: 0.95, head: 0.80, horny: '#2b2a2e', leg: '#d9a423', claw: '#141216', thigh: '#4a3322', pink: '#b9786a', crest: 0.04, bristle: 0,
  horn: (s) => lay('#33323a', ['#e0ac25', st(1.5, 0.5, s)]), bill: { upper: [[1.066, 0.325, 0.058, 0.064, 0.022], [1.074, 0.380, 0.052, 0.062, 0.022], [1.070, 0.430, 0.042, 0.056, 0.022], [1.048, 0.475, 0.030, 0.044, 0.018], [1.010, 0.498, 0.016, 0.022, 0.012], [0.976, 0.500, 0.0015, 0.0015, 0.0015]], lower: [[1.036, 0.325, 0.050, 0.010, 0.034], [1.036, 0.375, 0.042, 0.009, 0.028], [1.034, 0.420, 0.031, 0.008, 0.021], [1.028, 0.452, 0.016, 0.006, 0.012], [1.022, 0.472, 0.0015, 0.0015, 0.0015]], jaw: 1.044 },
  eye: { r: 0.042, s: 4.3, a: 0.26, lid: '#5a4128', ring: '#3a2919', ring2: '#4a3622', ringK: 0.4, iris: '#c98a22', dark: '#5a3208' },
  coat: (s, a) => { const up = Math.sin(a); return lay('#4a3222', ['#5e4029', st(0.0, 0.6, up) * 0.7], ['#a8763a', st(5.2, 6.7, s) * st(-0.4, 0.3, up)], ['#38261a', st(-0.2, -0.8, up) * 0.6]); },
  face: (s, a) => { const up = Math.sin(a); return lay('#6b4a2c', ['#b98746', st(0.0, 0.6, up)], ['#b98746', st(2.4, 0.8, s) * 0.8]); }, hoodTip: (a) => (Math.sin(a) < -0.2 ? '#6b4a2c' : '#b98746'), shine: () => 0, headShine: 0, edge: '#a07a4e', edgeK: 1,
  wing: { hand: 0.60, point: 0.12, arm: 0.48, tipZ: -0.70, tipY: 0.235, shine: 0, soft: 0.4 }, sleeveShine: 0, sleeve: (r, c) => lay('#4f3623', ['#8a6540', st(0.85, 1, c) * 0.7]), quill: (w, k) => lay('#3a281b', ['#241811', k]), cover: (w, k) => lay('#7d5b3a', ['#4a3322', k * 1.4]), tail: { long: 0.40, wide: 0.12, many: 11, round: 0.010 }, tailHue: () => '#3a2a1e', underwing: '#6a4e36' };

/** A long straight beak: `long` how far it reaches, `r` how thick at the root. */
const DAGGER = (long, r, drop = 0) => { const at = [0, 0.22, 0.5, 0.78, 0.94, 1], up = [1, 0.84, 0.58, 0.32, 0.14, 0.03], z0 = 0.325, y = (k) => 1.052 - drop * k * k; return { upper: at.map((k, i) => [y(k), z0 + long * k, r * up[i], r * 0.95 * up[i], r * 0.26 * up[i] + 0.001]), lower: at.map((k, i) => [y(k) - 0.011 * (1 - k), z0 + long * 0.97 * k, r * 0.86 * up[i], r * 0.2 * up[i], r * 0.62 * up[i] + 0.001]), jaw: 1.046 }; };
/** The black-rumped flameback, him: a red pointed crown, golden back, black throat with fine white, white face with a black line through the eye, white breast with black scales. */
KINDS.kathphodwa = { ...KINDS.gauraiya, size: 0.50, head: 0.98, horny: '#34332f', leg: '#6d6a5c', claw: '#25231d', thigh: '#b9b2a2', pink: '#c77a68', crest: 0.04, bristle: 0.7, tuft: 0.95, tuftHue: '#c81d12', horn: undefined, bill: DAGGER(0.235, 0.040),
  body: (l) => l.map(([y, z, w, a, b]) => [y, z, w * 0.88, a * 0.92, b * 0.90]), eye: { r: 0.040, s: 4.2, a: 0.24, lid: '#1c1815', ring: '#17130f', ring2: '#1b1612', ringK: 0.8, iris: '#7a2a16', dark: '#30100a' },
  coat: (s, a) => { const up = Math.sin(a), back = st(0.02, 0.36, up), scale = 0.5 + 0.5 * Math.sin(s * 9.5 + 2.2 * Math.sin(a * 9)); return lay('#ddd5c4', ['#1c1815', st(0.62, 0.8, scale) * st(0.2, -0.1, up) * st(1.0, 2.0, s) * 0.85], ['#c98a12', back * st(1.7, 2.5, s) * st(6.4, 5.6, s)], ['#17130f', back * st(1.9, 1.1, s)], ['#17130f', back * st(5.5, 6.3, s)], ['#17130f', st(-0.30, -0.7, up) * st(4.6, 5.4, s)]); },
  face: (s, a) => { const up = Math.sin(a), side = Math.abs(up); void side; return lay('#e6dfd0', ['#c81d12', st(0.58, 0.72, up)], ['#17130f', win(0.10, 0.46, 0.07, up) * st(5.3, 4.6, s)], ['#17130f', st(0.9, 0.2, s) * st(-0.1, 0.2, up)], ['#17130f', win(-0.62, -0.42, 0.05, up) * st(0.8, 1.6, s)], ['#17130f', st(-0.66, -0.78, up)]); },
  hoodTip: (a) => { const up = Math.sin(a); return up > 0.35 ? '#17130f' : up < -0.4 ? '#1c1815' : '#d9d1c0'; }, shine: () => 0, headShine: 0.05, edge: '#e2ab2c', edgeK: 0.7, sheen: ['#8a5a20', '#9a6a20', '#9a7a30'], sleeveShine: 0, sleeve: (r, c) => lay('#c98a12', ['#dba42c', st(0.8, 1, c) * 0.6], ['#2a2118', st(0.72, 0.95, r) * 0.9]), streakHue: '#6b4a10',
  quill: (w, k) => (w.hand ? lay('#1f1a15', ['#15110e', k]) : lay('#b87c12', ['#8c6414', k])), cover: (w, k) => (w.hand ? lay('#2b231a', ['#1b1610', k]) : lay('#d0941c', ['#a87414', k])), wing: { hand: 0.44, point: 0.10, arm: 0.40, tipZ: -0.56, tipY: 0.262, soft: 0.1 }, tail: { long: 0.44, wide: 0.070, many: 9, round: 0.018 }, tailHue: () => '#17130f', underwing: '#8d8474' };
/** The common tailorbird: rust crown, olive green back, whitish below, a long thin beak, a tail that stands up. */
KINDS.darzin = { ...KINDS.gauraiya, size: 0.33, head: 1.10, horny: '#5a4a3c', leg: '#c08a6c', claw: '#6b4c3a', thigh: '#cfc4a8', pink: '#d08a74', crest: 0, bristle: 0.5, horn: (s, a, up) => lay('#4d4037', ['#c79a78', up < 0 ? 0.9 : 0.1]), bill: DAGGER(0.185, 0.026, 0.012), shin: 0.16,
  eye: { r: 0.042, s: 4.2, a: 0.26, lid: '#8a6a4c', ring: '#a98a66', ring2: '#b08f68', ringK: 0.35, iris: '#a5641e', dark: '#3a1c0a' },
  coat: (s, a) => { const up = Math.sin(a), back = st(0.0, 0.40, up); return lay('#d8cfb6', ['#e2dac6', st(-0.1, -0.8, up) * 0.6], ['#6f8230', back * st(1.0, 2.2, s)], ['#7d9038', back * st(2.2, 1.0, s)], ['#7a6e4e', st(4.9, 6.3, s) * st(0.1, 0.55, up) * 0.7], ['#3a332a', win(5.4, 6.3, 0.3, s) * st(-0.35, -0.65, up) * 0.5]); },
  face: (s, a) => { const up = Math.sin(a); return lay('#d6c9ad', ['#b4552a', st(0.48, 0.66, up) * st(0.6, 2.2, s)], ['#8d7450', st(1.8, 0.4, s) * st(0.2, 0.6, up) * 0.8], ['#b08a62', win(0.10, 0.44, 0.10, up) * 0.55], ['#ded5c1', st(-0.3, -0.6, up)]); }, hoodTip: (a) => (Math.sin(a) > 0.2 ? '#8a7a4c' : '#d6ccb4'),
  shine: () => 0, streakHue: '#55641f', edge: '#a9ba58', edgeK: 0.8, sleeveShine: 0, sleeve: () => '#70822f', quill: (w, k) => lay('#5d5a2c', ['#4a4824', k]), cover: (w, k) => lay('#7b8d38', ['#5c6b28', k]), wing: { hand: 0.34, point: 0.06, arm: 0.33, tipZ: -0.46, tipY: 0.29, soft: 0.1 }, tail: { long: 0.42, wide: 0.050, many: 7, round: 0.028 }, tailHue: () => '#6f7434', underwing: '#cfc6ac' };
/** The rock pigeon: slate blue, two dark bars over the wing, a neck that shines green and violet, a white knob over the beak, red feet, an orange eye. */
KINDS.kabootar = { ...KINDS.kauwa, size: 0.56, head: 0.84, horny: '#4a4850', leg: '#b8463c', claw: '#3a2f30', thigh: '#7f8a9c', pink: '#c77a72', crest: 0, bristle: 0, horn: (s, a, up) => lay('#4b4950', ['#e6e0da', up > 0 ? st(1.5, 0.7, s) : 0]), bill: { upper: [[1.058, 0.325, 0.036, 0.042, 0.010], [1.060, 0.362, 0.034, 0.044, 0.010], [1.050, 0.398, 0.024, 0.026, 0.009], [1.043, 0.436, 0.018, 0.018, 0.008], [1.034, 0.466, 0.012, 0.013, 0.007], [1.024, 0.486, 0.0015, 0.0015, 0.0015]], lower: [[1.040, 0.325, 0.032, 0.009, 0.026], [1.040, 0.362, 0.026, 0.008, 0.020], [1.038, 0.402, 0.019, 0.007, 0.014], [1.034, 0.440, 0.012, 0.006, 0.009], [1.028, 0.470, 0.0015, 0.0015, 0.0015]], jaw: 1.044 },
  body: (l) => l.map(([y, z, w, a, b], i) => [y, z, w * [1, 1, 1.02, 1.04, 1.06, 1.05, 0.90, 0.80][i], a * [1, 1, 1, 1.02, 1.04, 1.02, 0.92, 0.84][i], b * [1, 1.02, 1.05, 1.08, 1.14, 1.16, 1.0, 0.84][i]]),
  skull: (l) => l.map(([y, z, w, a, b]) => [y, z, w * 0.94, a * 0.96, b * 0.94]), eye: { r: 0.034, s: 4.0, a: 0.30, lid: '#6f7683', ring: '#a9a4a0', ring2: '#8d8c90', ringK: 0.45, iris: '#d8621c', dark: '#7a2408' },
  coat: (s, a) => { const up = Math.sin(a), nk = st(4.3, 5.2, s) * st(7.0, 6.5, s), g = 0.5 + 0.5 * Math.sin(s * 3.1 + 1.4 * Math.cos(a)); return lay('#8590a2', ['#949eae', st(0.1, 0.7, up) * st(4.2, 3.0, s) * 0.6], ['#e2e4e6', st(0.3, 0.8, up) * win(0.6, 1.7, 0.3, s)], ['#6b6478', st(3.6, 4.6, s) * 0.7], ['#1f7a5c', nk * g * 0.92], ['#7d3f8e', nk * (1 - g) * 0.88]); },
  face: (s, a) => lay('#5f6a7e', ['#3f6a6a', st(1.4, 0.2, s) * 0.7], ['#566076', st(0.4, 0.9, Math.sin(a)) * 0.5]), hoodTip: () => '#3f7468', shine: (s) => 0.95 * st(4.0, 5.0, s), headShine: 0.25, sheen: ['#b04fc4', '#2fae6c', '#38b6a0'], edge: '#aab3c0', edgeK: 0.5, sleeveShine: 0.05, sleeve: (r, c) => lay('#97a1b0', ['#a4adba', st(0.8, 1, c) * 0.5]),
  quill: (w, k) => (w.hand ? lay('#5a616e', ['#3e434d', k]) : lay('#9aa3b0', ['#22242a', st(0.45, 0.7, k)])), cover: (w, k) => (w.hand ? lay('#8a93a2', ['#5d6470', k]) : lay('#9ca5b2', ['#23252b', st(0.55, 0.85, k)])), wing: { hand: 0.50, point: 0.10, arm: 0.42, tipZ: -0.62, tipY: 0.250, shine: 0.03, soft: 0.1 }, tail: { long: 0.36, wide: 0.100, many: 11, round: 0.004 }, tailHue: (c, k) => (k ? '#2c2f37' : '#77818f'), underwing: '#c9ced4' };
/** Chicks of the bulbul: a big head on a thin neck, a wide beak with yellow corners, first naked and wet, then in grey-brown fluff. */
const CHICK = (skin, down, wet) => ({ ...KINDS.gauraiya, size: 0.15, head: 1.42, horny: '#d9a63a', leg: '#d79a7c', claw: '#8c6a50', thigh: down, pink: '#e2563a', crest: wet ? 0.02 : 0.16, bristle: 0, horn: (s) => lay('#c99a3c', ['#f2c93c', st(2.4, 0.6, s)]), bill: { upper: [[1.050, 0.325, 0.082, 0.044, 0.010], [1.050, 0.365, 0.076, 0.038, 0.010], [1.046, 0.405, 0.056, 0.028, 0.009], [1.040, 0.440, 0.030, 0.015, 0.007], [1.034, 0.462, 0.0015, 0.0015, 0.0015]], lower: [[1.040, 0.325, 0.082, 0.010, 0.036], [1.040, 0.365, 0.075, 0.010, 0.030], [1.038, 0.402, 0.054, 0.009, 0.022], [1.035, 0.434, 0.028, 0.007, 0.012], [1.031, 0.454, 0.0015, 0.0015, 0.0015]], jaw: 1.045, gape: 1.044 },
  eye: { r: 0.044, s: 4.1, a: 0.26, lid: wet ? '#8d6a72' : '#8a7a68', ring: skin, ring2: down, ringK: 0.4, iris: '#3a2416', dark: '#1a0e08' }, coat: (s, a) => lay(skin, [down, (wet ? 0.35 : 0.95) * st(-0.5, 0.2, Math.sin(a))], [down, wet ? 0.1 : 0.7]), face: (s, a) => lay(skin, [down, (wet ? 0.3 : 0.9) * st(-0.1, 0.5, Math.sin(a))], ['#f2c93c', st(4.6, 5.5, s) * st(0.4, 0.0, Math.abs(Math.sin(a))) * 0.6]), hoodTip: () => down,
  shine: () => 0, streakHue: down, edge: down, sleeveShine: 0, sleeve: () => down, quill: () => down, cover: () => down, wing: { hand: 0.20, point: 0.02, arm: 0.20, tipZ: -0.40, tipY: 0.3, soft: 0.6 }, tail: { long: 0.08, wide: 0.05, many: 5, round: 0.01 }, tailHue: () => down, underwing: skin });
KINDS.geela = CHICK('#cf8f7c', '#8d7668', true); KINDS.chooza = CHICK('#c99a80', '#a08a72', false);
/** The eagle once more: larger eye under a brow, a paler golden nape, feather edges that catch the light. */
Object.assign(KINDS.cheel, { head: 0.84, coat: (s, a) => { const up = Math.sin(a); return lay('#5a3c26', ['#76512f', st(0.0, 0.6, up) * 0.7], ['#c08a42', st(4.8, 6.4, s) * st(-0.5, 0.2, up)], ['#4a3020', st(-0.2, -0.8, up) * 0.5], ['#8a6236', win(3.2, 5.0, 0.6, s) * st(0.1, -0.5, up) * 0.45]); }, sleeve: (r, c) => lay('#694828', ['#a57c48', st(0.6, 1, c) * 0.8]), cover: (w, k) => lay('#94703f', ['#5a3e26', k * 1.2]), quill: (w, k) => lay('#4a3422', ['#2c1f15', k]) });
