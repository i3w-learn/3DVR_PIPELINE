/**
 * Where everything has its place in "Things in our kitchen" (rasoighar.js), where the view stands in each step, and what hands and faces do again and again:
 * hands on the stone, on a handle, under a roti, before the ears; faces glad, laughing, in wonder. (jagah: place.)
 *
 * On the counter from left to right: the matka; the girl's rolling board; the place where the thali is laid and the glass is filled; along its back edge bowls,
 * glass and jug; the stove, its front a hand's breadth from the edge; the cooker's own place, and behind it the tawa. Registers nothing.
 */
import { BOARD, COOKER, STOVE } from './rasoighar-bartan.js';
import { CHILD, HANDS, grip, tips } from './rasoighar-log.js';
import { TOP, WALL, WINDOW } from './rasoighar-ghar.js';
import { blend, during, mix } from './rasoighar-stuff.js';

const T = TOP, K = COOKER;
export const S = [0.265, T, -0.255], REST = T + STOVE.rest, LEFT_FIRE = [S[0] + STOVE.burners[0], REST, S[2] + STOVE.at], RIGHT_FIRE = [S[0] + STOVE.burners[1], REST, S[2] + STOVE.at];
/** Where the things stand when nobody uses them. A thing with a handle: [x, y, z, the handle's turn]. */
export const HOME = { stove: [...S, 0], cooker: [0.76, T, -0.19, 0.85], tawa: [0.87, T, -0.465, 1.7], pan: [...LEFT_FIRE, 1.2], rice: [0.275, T, -0.555], bowl: [-0.10, T, -0.57], dal: [0.655, T, -0.55], board: [-0.60, T, -0.40], matka: [-1.0, T, -0.40, 0.35], jug: [0.168, T, -0.486, 0.5], glass: [0.066, T, -0.486], fridge: [1.62, 0, -1.36, -0.42], thali: [-0.20, 0.54, -0.655, 1.5, 0], cat: [-0.22, T, WALL + 0.24], sparrow: [0.44, WINDOW.low + 0.012, WALL - 0.075], fresh: [1.384, 0.945, -1.323],
  /* what fills the thali: behind it, out of sight, before it is laid down */ daal: [-0.375, T, -0.57], sabzi: [-0.195, T, -0.57], curd: [-0.285, T, -0.57], bhaat: [-0.315, T, -0.285], roti: [-0.43, 0.735, -0.66], laddu: [-0.43, 0.735, -0.66] };
/** Where the thali is laid, where the glass is filled; and where each dish has its place on the thali. */
export const ON = { thali: [-0.275, T, -0.345, 0, 0], glass: [-0.43, T, -0.13] }, ALL = ['daal', 'sabzi', 'curd', 'bhaat', 'roti', 'laddu'], DISH = { daal: [0.045, -0.088], sabzi: [0.098, -0.008], curd: [0.062, 0.078], bhaat: [-0.040, 0.060], roti: [-0.058, -0.055], laddu: [0, 0] };
export const FIRES = [RIGHT_FIRE, LEFT_FIRE], BENCH = 0.3;
export const DADI = [0.50, 0, -0.77, -0.10], GIRL = [-0.60, BENCH, -0.75, 0.05];
export { CHILD };
/** Views on a screen: the child's eye in the kitchen, which is there as large as it is. */
export const SEEN = { hello: [0, 1.20, 0.50], stove: [0.20, 1.13, 0.52], cooker: [0.04, 1.12, 0.24], rolling: [-0.34, 1.08, 0.23], tawa: [0.06, 1.10, 0.24], thali: [-0.35, 1.10, 0.28], matka: [-0.74, 1.06, 0.30], glass: [-0.43, 0.925, 0.145], drinks: [-0.47, 0.98, 0.34], fridge: [1.22, 0.87, 0.39], bye: [0.29, 0.50, 1.32] };
/** Views with a headset on: [x, y, z, how large the kitchen is]. The counter's edge is a metre away, nothing is nearer. The child stands on its own floor only in the last one, where all sit on it. */
const LOW = 0.566, tall = (size) => LOW + 1.26 / size;
export const WORN = { hello: [0, tall(2.2), 0.46, 2.2], stove: [0.12, tall(2.6), 0.32, 2.6], cooker: [0.08, 1.09, 0.29, 3], rolling: [-0.46, tall(2.8), 0.30, 2.8], tawa: [0.08, 1.06, 0.29, 3], thali: [-0.34, tall(2.6), 0.36, 2.6], matka: [-0.80, tall(2.6), 0.32, 2.6], glass: [-0.43, 0.935, 0.20, 5], fridge: [1.16, 1.26 / 1.7, 0.62, 1.7], bye: [0.20, 0.525, 1.42, 2.4] };
/** The same while the cards are up: a step back, so that there is free air over the heads. */
export const ASKED = Object.fromEntries(['cooker', 'tawa', 'matka', 'glass', 'fridge'].map((n) => [n, n === 'fridge' ? /* far enough back that her face is under the cards */ [1.00, 1.26 / 1.5, 1.32, 1.5] : [mix(WORN[n][0], 0, 0.4), tall(2), 0.80, 2]]));
/** Steps with the same number are played at the same place: the view may glide between them. */
export const PLACE = { hello: 0, stove: 0, cooker: 0, rolling: 0, tawa: 0, thali: 0, matka: 0, glass: 1, fridge: 2, bye: 3 };
/** The elbow well out: her arm goes round the cooker, not through it. */
export const ROUND = [1.6, 0.7, 0];

/** Straight ahead of a handle that is turned by `a` about the upright. */
export const out = (a) => [Math.cos(a), 0, -Math.sin(a)], along = (p, a, far, up = 0) => { const d = out(a); return [p[0] + d[0] * far, p[1] + up, p[2] + d[2] * far]; }, less = (v) => v.map((q) => -q), arc = (a, b, k, high) => a.map((v, q) => mix(v, b[q], k) + (q === 1 ? high * Math.sin(Math.PI * k) : 0));
/** An arm told in a person's own space, in that of the room. */
export const own = (p, a) => ({ at: p.toRoom(a.at), along: p.wayToRoom(a.along), palm: p.wayToRoom(a.palm), ...(a.elbow ? { elbow: p.wayToRoom(a.elbow) } : {}), hand: a.hand, ...(a.lift ? { lift: a.lift } : {}) });
/** Hands that rest on the stone before one, close to its back edge. */
export const onStone = (who, stand, far = who === 'dadi' ? 0.118 : 0.185) => [1, -1].map((s) => { const wide = who === 'dadi' ? 0.082 : 0.11, c = Math.cos(stand[3] ?? 0), n = Math.sin(stand[3] ?? 0); return { at: [stand[0] + s * wide * c + far * n, T + (who === 'dadi' ? 0.034 : 0.027), stand[2] - s * wide * n + far * c], along: [-s * 0.42, -0.06, 1], palm: [0, -1, 0], hand: HANDS.flat }; });
/** The girl's hands on her own board. */
export const onBoard = (stand) => [1, -1].map((s) => ({ at: [stand[0] + s * 0.088, T + BOARD.top + 0.028, HOME.board[2] - 0.155], along: [-s * 0.34, -0.05, 1], palm: [0, -1, 0], hand: HANDS.flat }));
/** Hands that cover the ears, wherever the head is turned: told on the head itself. `k`: how close. */
export const ears = (k) => [1, -1].map((s) => (p) => { const w = (x, y, z) => p.wayToRoom(p.headWay(x, y, z)), palm = w(-s, 0.05, 0.12); return { at: p.toRoom(p.onHead(s * mix(1.42, 1.02, k), -0.62, -0.02).toArray()), along: w(-s * 0.10, 1, -0.22), palm, elbow: p.wayToRoom([s, -0.55, 0.15]), hand: HANDS.flat, lift: 0.02 }; });
/** One hand behind the ear, to hear better. */
export const listens = (who, s) => (p) => { const w = (x, y, z) => p.wayToRoom(p.headWay(x, y, z)); return { at: p.toRoom(p.onHead(s * 1.02, who === 'dadi' ? -0.95 : -0.72, -0.12).toArray()), along: w(-s * 0.02, 1, -0.12), palm: w(-s * 0.55, 0.05, 0.85), elbow: p.wayToRoom([s, -0.75, 0.1]), hand: HANDS.cup }; };
export const wave = (t, s, up = 0) => ({ own: true, at: [s * 0.235, 0.86 + up, 0.10], along: [s * (0.12 + 0.34 * Math.sin(t * 8.5)), 1, 0.05], palm: [0, 0.05, 1], elbow: [s * 0.8, -1, -0.1], hand: HANDS.open });
export const claps = (t, y = 0.74, z = 0.20) => { const o = 0.028 + 0.055 * (0.5 + 0.5 * Math.cos(t * 13)); return [1, -1].map((s) => ({ own: true, at: [s * o, y - 0.06, z - 0.05], along: [s * -0.06, 0.86, 0.5], palm: [-s, 0, 0.02], elbow: [s * 0.9, -0.7, -0.2], hand: HANDS.flat })); };
/** Hands folded before her, the right one over the left. */
export const folded = (p, i, y = 0.90) => own(p, { at: [i ? -0.088 : 0.092, y + (i ? 0.012 : 0), i ? 0.168 : 0.142], along: [i ? 1 : -1, -0.10, 0.22], palm: [0, -0.15, -1], elbow: [i ? -1 : 1, -0.8, -0.3], hand: HANDS.soft });
/** A hand that hangs by her side. */
export const hangs = (p, i) => { const h = p.hang(i); return { at: p.toRoom(h.at), along: p.wayToRoom(h.along), palm: p.wayToRoom(h.palm), hand: HANDS.soft }; };
/** Her left hand on the handle of the cooker that stands at `p`, turned by `a`; `up`: 0.081 the pot's own handle, 0.121 the lid's. */
export const holdsPot = (p, a, up = 0.081) => grip('dadi', 0, { at: along(p, a, 0.195 * K, up * K), axis: less(out(a)), palm: [0.15, -1, 0] });
/** Grandmother's hand (0 left, 1 right) round a small bowl that is tipped by `tip`. */
export const bowlHand = (i, at, tip = 0) => { const s = i ? 1 : -1; return grip('dadi', i, { at: [at[0], at[1] + 0.018, at[2]], axis: [-Math.sin(tip), Math.cos(tip), 0], palm: [s * Math.cos(tip), s * Math.sin(tip), 0], hand: HANDS.cup, y: 0.46, z: 0.30 }); };
/** A flat hand under something that lies on it at `at`; `s`: to which side it comes in. */
export const palmUp = (who, i, at, s) => ({ at: [at[0] + s * 0.02, at[1] - 0.030, at[2] - (who === 'dadi' ? 0.115 : 0.085)], along: [-s * 0.10, 0.03, 1], palm: [0, 1, 0.03], hand: HANDS.flat, elbow: [i ? -0.6 : 0.6, -1, -0.2] });
/** Her left finger tips on knob `n`, turned as far as `k`: she stands at that end of the stove. */
export const onKnob = (n, k) => { const a = -1.2 * k, [x, z] = STOVE.knobs[n]; return tips('dadi', 0, { at: [S[0] + x, T + STOVE.top + 0.026, S[2] + z], along: [-0.22 - 0.10 * Math.cos(a), -0.72, 0.58], palm: [-0.30 * Math.sin(a) + 0.05, -0.62, -0.72], elbow: [1.2, -0.3, -0.2] }); };

/** Resting faces have the corners of the mouth up and calm brows; a laugh has open eyes, and only for half a second they are pressed shut. */
export const KIND = { smile: 0.9, browUp: 0.10, glad: 0.06 }, JOY = { smile: 1.1, glad: 0.14, browUp: 0.22 }, WATCH = { smile: 0.8, browUp: 0.18 }, WOW = { smile: 0.55, oh: 0.45, browUp: 0.7 }, LAUGH = { laugh: 0.9, smile: 0.4, glad: 0.12, browUp: 0.3 };
/** Laughing from `from` on: once, soon, the eyes go shut for less than half a second. */
export const laughs = (t, from) => blend(LAUGH, { ...LAUGH, glad: 1 }, during(t, from + 0.05, from + 0.52, 0.10, 0.12));
/** What is named gleams: an egg of space round it. */
export const gleam = (q, at, half, k) => { if (k > q.glow[6]) q.glow = [...at.slice(0, 3), ...half, k]; };
/** What stands along the front of the counter behind them then: each is seen, and answers at its name. */
export const ROW = { matka: [-0.86, T, -0.21, 0.35], board: [-0.49, T, -0.175], stove: -0.285, cooker: [0.475, T, -0.17, 0.5], fridge: [1.60, 0, -0.86, -0.30] };
/** The fridge in its own step: a little nearer to the middle, so that its door opens wide; and where grandmother and the girl stand before it. */
export const COLD = { fridge: [1.34, 0, -1.36, -0.08], dadi: [0.80, 0, -0.95, 0.42], meena: [0.36, 0, -0.84, 0.55] };
/** Where all is when they sit on the floor before the counter: on a mat, round a low table. [x, z, turn] of the two; the cat with its dish at the right. */
export const FLOOR = { table: [0.20, 0, 0.66], top: 0.25, thali: [0.20, 0.25, 0.66], glass: [-0.035, 0.25, 0.72], jug: [0.445, 0.25, 0.62], dadi: [0.54, 0.28, -0.44], meena: [-0.12, 0.30, 0.42], cat: [1.14, 0, 0.20, -0.10], dish: [1.125, 0, 0.40] };
