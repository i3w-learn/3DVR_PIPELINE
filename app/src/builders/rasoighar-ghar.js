/**
 * The kitchen of "Things in our kitchen" (rasoighar.js), in its true sizes, on a clear morning. (ghar: the house, the room.)
 *
 * In the metres of the set: x to the right, y up from the floor, z to the child; the front edge of the stone counter is z = 0. The counter stands free: the
 * girl works behind its left end, grandmother at its right end; behind them, across a narrow way, the wall with the window to the garden, a stone shelf
 * below it, a long shelf with steel tins above it, the fridge at the right, and in the right wall the door to the yard. In the left wall a tall window without glass, with a thin curtain: from
 * there comes the sun. Everything that never moves is one mesh of one material (rasoighar-dhatu.js).
 */
import { Lean, BLACK, BRASS, BRUSHED, CLAY, CLOTH, COPPER, GLOSS, GRANITE, MIRROR, PALE, PLASTER, STEEL, TEAK, TILE, WASH, WOOD, block, dhatu, dim, mesh, of, rod, set, sheet, spun, casts } from './rasoighar-dhatu.js';
import { DOOR, neem, rack, wallThings, yard as angan } from './rasoighar-deewar.js';
import { LEFT, SUN, SUNNY, inSun } from './rasoighar-dhoop.js';
import { TAU, U, clamp01, mix, patch, picture, quiet, shady, smooth, some } from './rasoighar-stuff.js';

export { LEFT, SUN, SUNNY };
export const TOP = 0.8, WALL = -1.75, RIGHT = 2.15, HIGH = 3.12;
/** The counter: from where to where, and how deep. */
export const SLAB = { from: -1.24, to: 1.06, deep: 0.62 };
/** The window to the garden. */
export const WINDOW = { from: -0.30, to: 0.66, low: 1.06, high: 1.94 };
/* the walls: lime with indigo in it, as in the kitchens of villages */ const WARM = of('#6b94c1', 0.92, 0, WASH), SOFT = of('#e9dcc6', 0.92, 0, PLASTER), FLOOR = of('#8a5340', 0.5, 0, PLASTER), GLAZE = of('#ffffff', 0.2, 0, TILE), LIME = of('#efe6d2', 0.95, 0, PLASTER), DARK = of('#64432c', 0.5, 0, WOOD), PAINT = of('#d9a63c', 0.5, 0, WOOD), INSET = of('#e6bb58', 0.5, 0, WOOD), GREEN = of('#5b7d6d', 0.45, 0, GLOSS), IRONBAR = of('#2c3a3a', 0.5, 0.4, GLOSS);
const NEAR = (a, b, d) => clamp01(Math.abs(a - b) / d);

/** The rail of the ladles, on the right wall. */
export const RAIL = [RIGHT - 0.045, 1.40, -0.82];
/** The slice of a frying ladle: broad below with round corners, three slots in it, its neck bent. */
function slice() {
  const H = 0.108, wide = (v) => mix(0.021, 0.043, smooth(v / 0.4)) * Math.sqrt(1 - 0.62 * clamp01((v - 0.84) / 0.16) ** 2), plate = (a, b, l, r, n) => [1, -1].map((s) => sheet(n, 2, (u, k) => { const v = mix(a, b, u), w = wide(v); return [mix(l, r, k) * w, -H * v, s * 0.0011 + 0.016 * v * v, 0.86 + 0.14 * v]; }, MIRROR, { flip: s < 0, comb: [0, 1, 0] }));
  return [plate(0, 0.34, -1, 0, 5), plate(0, 0.34, 0, 1, 5), plate(0.80, 1, -1, 0, 4), plate(0.80, 1, 0, 1, 4), ...[[-1, -0.64], [-0.38, -0.12], [0.12, 0.38], [0.64, 1]].map(([l, r]) => plate(0.34, 0.80, l, r, 3))];
}
/** A tin with its lid, as they stand in every Indian kitchen. */
export function tin(r, h, stuff = STEEL, round = 22) { const lid = h * 0.8; return spun([[r * 0.96, 0, 0.3], [r, 0.005, 0.5], [r, h * 0.3, 0.9], [r, lid - 0.002, 0.8], [r, lid - 0.002, 0.5], [r * 1.035, lid, 0.7], [r * 1.035, h * 0.97, 1], [r * 1.0, h, 1], [r * 0.9, h * 1.004, 1], [0.001, h * 0.992, 1]], stuff, { round }); }
const knob = (r, y, stuff) => spun([[r * 0.55, y, 0.6], [r * 0.6, y + r * 0.7, 0.8], [r, y + r * 1.2, 1], [r * 0.95, y + r * 1.9, 1], [r * 0.5, y + r * 2.2, 1], [0.001, y + r * 2.25, 1]], stuff, { round: 12 });

function shell() {
  const P = [], rect = (a, b, c, d, z, stuff, lay = 1, fn = null, n = 3) => sheet(n, n, (u, v) => { const x = mix(a, b, v), y = mix(c, d, u); return [x, y, z, fn ? fn(x, y) : 1]; }, stuff, { flip: true, lay: (u, v, p) => [p[0] * lay, p[1] * lay] });
  const { from: wa, to: wb, low: wl, high: wh } = WINDOW, corner = (x, y) => (0.62 + 0.38 * smooth((x - LEFT) / 0.5)) * (0.62 + 0.38 * smooth((RIGHT - x) / 0.5)) * (0.6 + 0.4 * smooth((HIGH - y) / 0.6)), band = 1.3;
  // The back wall round its window; tiles between the stone shelf and the plaster.
  P.push(rect(LEFT, wa, band, HIGH, WALL, WARM, 1, corner, 6), rect(wb, RIGHT, band, HIGH, WALL, WARM, 1, corner, 6), rect(wa, wb, wh, HIGH, WALL, WARM, 1, corner, 4), rect(LEFT, wa, 0, 0.62, WALL, WARM, 1, (x, y) => 0.5 * corner(x, y)), rect(wa, wb, 0, 0.62, WALL, WARM, 1, () => 0.4), rect(wb, RIGHT, 0, 0.62, WALL, WARM, 1, () => 0.4));
  for (const [a, b, c, d] of [[LEFT, wa, 0.62, band], [wb, RIGHT, 0.62, band], [wa, wb, 0.62, wl]]) P.push(sheet(3, 5, (u, v) => { const x = mix(a, b, v), y = mix(c, d, u); return [x, y, WALL + 0.012, corner(x, 1) * (0.75 + 0.25 * NEAR(y, TOP, 0.16))]; }, GLAZE, { flip: true, lay: (u, v, p) => [(p[0] + 0.3) / 0.96, (p[1] - 0.82) / 0.48] }));
  P.push(set(block(RIGHT - LEFT, 0.03, 0.03, 0.006, of('#8a4f2c', 0.4, 0, WOOD)), { at: [(LEFT + RIGHT) / 2, band + 0.008, WALL + 0.012] }));
  // Side walls, ceiling, floor.
  const side = (x, a, b, c, d, stuff, flip, fn) => sheet(3, 4, (u, v) => { const z = mix(a, b, v), y = mix(c, d, u); return [x, y, z, fn ? fn(z, y) : 1]; }, stuff, { flip, comb: [0, 0, 1], lay: (u, v, p) => [p[2], p[1]] }), edge = (z, y) => (0.62 + 0.38 * smooth((z - WALL) / 0.5)) * (0.6 + 0.4 * smooth((HIGH - y) / 0.6)), S = SUNNY;
  P.push(side(LEFT, WALL, S.from, 0, HIGH, WARM, false, edge), side(LEFT, S.to, 3.2, 0, HIGH, WARM, false, edge), side(LEFT, S.from, S.to, 0, S.low, WARM, false, edge), side(LEFT, S.from, S.to, S.high, HIGH, WARM, false, edge), side(RIGHT, WALL, DOOR.from, 0, HIGH, WARM, true, edge), side(RIGHT, DOOR.to, 3.2, 0, HIGH, WARM, true, edge), side(RIGHT, DOOR.from, DOOR.to, DOOR.high, HIGH, WARM, true, edge));
  P.push(sheet(4, 4, (u, v) => [mix(LEFT, RIGHT, v), HIGH, mix(WALL, 3.2, u), 0.8], LIME, { flip: true, lay: (u, v, p) => [p[0], p[2]] }), sheet(6, 6, (u, v) => [mix(LEFT, RIGHT, v), 0, mix(WALL, 3.2, u), 0.75], FLOOR, { flip: false, lay: (u, v, p) => [p[0], p[2]] }));
  for (const x of [-1.35, -0.45, 0.45, 1.35]) P.push(set(block(0.1, 0.14, 5, 0.012, DARK, { grain: 2 }), { at: [x, HIGH - 0.07, 0.7] }));
  // The far wall behind the child, only seen in steel.
  P.push(sheet(2, 2, (u, v) => [mix(LEFT, RIGHT, v), mix(0, HIGH, u), 3.2, 0.7], SOFT, { flip: false, lay: (u, v, p) => [p[0], p[1]] }));
  return P;
}
function windows() {
  const P = [], { from: a, to: b, low: l, high: h } = WINDOW, m = (a + b) / 2, z = WALL - 0.02;
  // The garden window: a deep reveal, a wooden frame, a stone sill, iron bars painted green.
  for (const [x, w] of [[a + 0.03, 0.06], [b - 0.03, 0.06]]) P.push(set(block(w, h - l, 0.09, 0.01, TEAK, { grain: 1 }), { at: [x, (l + h) / 2, z] })); P.push(set(block(b - a + 0.1, 0.07, 0.11, 0.012, TEAK), { at: [m, h, z + 0.01] }), set(block(b - a - 0.08, 0.035, 0.05, 0.008, TEAK), { at: [m, l + 0.62, z - 0.01] }), set(block(b - a + 0.14, 0.035, 0.2, 0.01, GRANITE), { at: [m, l - 0.01, z + 0.04] }));
  for (let i = 1; i < 7; i += 1) P.push(rod([[mix(a + 0.05, b - 0.05, i / 7), l, z - 0.02], [mix(a + 0.05, b - 0.05, i / 7), h - 0.02, z - 0.02]], 0.0065, IRONBAR, { round: 6, steps: 1, ends: false }));
  P.push(rod([[a - 0.12, h + 0.055, WALL + 0.075], [b + 0.12, h + 0.055, WALL + 0.075]], 0.0075, BRASS, { round: 8, steps: 1 }));
  // The window of the sun: posts, a rail, slim bars.
  const S = SUNNY, x = LEFT; for (const q of [S.from + 0.03, ...S.posts, S.to - 0.03]) P.push(set(block(0.09, S.high - S.low, 0.044, 0.01, TEAK, { grain: 1 }), { at: [x, (S.low + S.high) / 2, q] })); for (const y of [S.low, S.high]) P.push(set(block(0.12, 0.07, S.to - S.from + 0.1, 0.012, TEAK), { at: [x, y, (S.from + S.to) / 2] })); 
  P.push(rod([[x + 0.1, S.high + 0.1, S.from - 0.16], [x + 0.1, S.high + 0.1, S.to + 0.16]], 0.011, BRASS, { round: 8, steps: 1 }));
  return P;
}
/** What stands in the way of the sun, plainly: posts and rail of its window, the counter, the shelf with its tins, the stone shelf. */
function windowShade() { const S = SUNNY, x = LEFT, P = []; for (const q of [S.from + 0.03, ...S.posts, S.to - 0.03]) P.push(set(block(0.09, S.high - S.low, 0.044, 0, TEAK), { at: [x, (S.low + S.high) / 2, q] })); for (const y of [S.low, S.high]) P.push(set(block(0.12, 0.07, S.to - S.from + 0.1, 0, TEAK), { at: [x, y, (S.from + S.to) / 2] })); P.push(set(block(1.41, TOP - 0.004, 0.43, 0, GRANITE), { at: [0.295, TOP / 2 - 0.004, WALL + 0.2] }), set(block(1.22, 0.03, 0.2, 0, DARK), { at: [1.03, 2.1, WALL + 0.1] }), set(block(1.12, 0.13, 0.11, 0, STEEL), { at: [1.03, 2.18, WALL + 0.1] }), set(block(0.58, 0.12, 0.13, 0, STEEL), { at: [1.03, 1.79, WALL + 0.09] }), set(block(0.56, 0.24, 0.05, 0, STEEL), { at: [-1.09, 1.74, WALL + 0.10] }), set(block(0.90, 0.09, 0.12, 0, STEEL), { at: [-0.94, 1.385, WALL + 0.12] })); return P; }
const counterShade = () => { const { from: a, to: b, deep: d } = SLAB; return set(block(b - a + 0.05, TOP - 0.004, d + 0.03, 0, GRANITE), { at: [(a + b) / 2, TOP / 2 - 0.004, -d / 2 + 0.01] }); };
function counter() {
  const P = [], { from: a, to: b, deep: d } = SLAB, m = (a + b) / 2, w = b - a;
  // A slab of dark polished stone; below it a row of tiles, and painted doors with frames, panels and brass knobs on a dark plinth.
  P.push(set(block(w + 0.06, 0.036, d + 0.04, 0.014, GRANITE), { at: [m, TOP - 0.018, -d / 2 + 0.01] })); P.push(set(dim(block(w, TOP - 0.036, d - 0.04, 0.012, SOFT), (x, y) => 0.35 + 0.65 * clamp01((TOP / 2 - 0.02 - y) / 0.12 + 0.1)), { at: [m, TOP / 2 - 0.018, -d / 2] }));
  const n = 6, each = w / n; P.push(set(block(w - 0.04, 0.07, 0.02, 0, DARK), { at: [m, 0.035, -0.018] })); for (let i = 0; i < n; i += 1) { const x = a + (i + 0.5) * each, y = 0.40, high = 0.63, wide = each - 0.016, lip = (yy) => 0.62 + 0.38 * clamp01((TOP - 0.05 - (y + yy)) / 0.16); P.push(set(dim(block(wide, high, 0.022, 0.005, PAINT, { grain: 1 }), (px, py) => lip(py)), { at: [x, y, -0.012] }), set(dim(block(wide - 0.11, high - 0.13, 0.010, 0.0045, INSET, { grain: 1 }), (px, py) => lip(py)), { at: [x, y, 0.001] })); const s = i % 2 ? -1 : 1; P.push(set(spun([[0.006, 0, 0.6], [0.006, 0.010, 0.8], [0.013, 0.016, 1], [0.011, 0.024, 1], [0.0004, 0.027, 1]], BRASS, { round: 12 }), { at: [x + s * (wide / 2 - 0.028), 0.52, 0.0], turn: [Math.PI / 2, 0, 0] })); }
  return P;
}
/** The stone shelf along the wall. */
function ledge() {
  const P = [];
  // The stone shelf along the wall, on wooden doors.
  P.push(set(block(1.41, 0.034, 0.44, 0.012, GRANITE), { at: [0.295, TOP - 0.017, WALL + 0.21] })); for (let i = 0; i < 4; i += 1) P.push(set(block(0.336, 0.66, 0.02, 0.008, TEAK, { grain: 1 }), { at: [-0.222 + i * 0.345, 0.42, WALL + 0.4] }), set(block(0.012, 0.09, 0.02, 0.005, BRASS, { grain: 1 }), { at: [-0.085 + i * 0.345 - (i % 2 ? 0.274 : 0), 0.56, WALL + 0.418] }));
  return P;
}
function shelves() {
  const P = [], y = 2.1, z = WALL + 0.1; P.push(set(block(1.22, 0.032, 0.2, 0.008, DARK), { at: [1.03, y, z] })); for (const x of [0.54, 1.03, 1.52]) P.push(rod([[x, y - 0.015, z + 0.07], [x, y - 0.06, z + 0.03], [x, y - 0.13, WALL + 0.012]], 0.008, IRONBAR, { round: 6, steps: 6 }));
  // Tins in a row, large ones and small ones, one of brass.
  const row = [[0.062, 0.17], [0.054, 0.145], [0.047, 0.12], [0.066, 0.13, 1], [0.047, 0.12], [0.054, 0.15], [0.054, 0.15], [0.062, 0.175], [0.062, 0.175]]; let x = 0.47; row.forEach(([r, h, brass], i) => { x += r; P.push(set([tin(r, h, brass ? BRASS : i % 3 === 1 ? MIRROR : STEEL, 12), brass ? knob(0.014, h * 0.99, BRASS) : []], { at: [x, y + 0.016, z + 0.012 * (some(i, 3) - 0.5)], turn: [0, some(i, 5) * 6, 0] })); x += r + 0.021; });
  // A rail with ladles on the right wall, between the fridge and the door: nobody's head comes before it.
  P.push(rod([[RAIL[0], RAIL[1], RAIL[2] - 0.24], [RAIL[0], RAIL[1], RAIL[2] + 0.24]], 0.007, STEEL, { round: 8, steps: 1 })); for (const s of [-1, 1]) P.push(rod([[RAIL[0], RAIL[1], RAIL[2] + s * 0.22], [RIGHT, RAIL[1], RAIL[2] + s * 0.22]], 0.006, STEEL, { round: 6, steps: 1 }));
  return P;
}
function ladles() {
  const P = [];
  for (const [i, kind] of [[0, 'ladle'], [1, 'turner'], [2, 'spoon']]) { const X = (i - 1) * 0.155, L = [0.27, 0.29, 0.25][i], hang = [rod([[0, 0.012, 0.006], [0, 0.02, -0.002], [0, 0.008, -0.008], [0, -0.02, 0.0], [0, -L, 0]], 0.0038, STEEL, { round: 4, steps: 9, flat: 1.7 })]; if (kind === 'ladle') hang.push(set(spun([[0.001, -0.03, 0.8], [0.02, -0.027, 0.9], [0.036, -0.012, 1], [0.04, 0.004, 1], [0.038, 0.004, 0.8], [0.033, -0.01, 0.6], [0.018, -0.024, 0.5], [0.001, -0.027, 0.5]], MIRROR, { round: 12 }), { at: [0, -L - 0.03, 0.03], turn: [0.35, 0, 0] })); if (kind === 'turner') hang.push(rod([[0, -L + 0.004, 0], [0, -L - 0.012, 0.004], [0, -L - 0.028, 0.016]], 0.0042, STEEL, { round: 6, steps: 5, flat: 1.7 }), set(slice(), { at: [0, -L - 0.022, 0.014], turn: [-0.22, 0, 0] })); if (kind === 'spoon') hang.push(set(spun([[0.001, -0.012, 1], [0.02, -0.01, 1], [0.032, 0.002, 1], [0.03, 0.002, 0.8], [0.018, -0.007, 0.6], [0.001, -0.009, 0.6]], MIRROR, { round: 10 }), { at: [0, -L - 0.04, 0.012], turn: [1.35, 0, 0], size: [0.85, 1, 1.35] })); /* handles of wood */ hang.push(rod([[0, -0.045, 0], [0, -0.075, 0], [0, -0.125, 0], [0, -0.135, 0]], (k) => 0.0075 + 0.0025 * Math.sin(Math.PI * clamp01(k)), TEAK, { round: 8, steps: 5, flat: 1.4 })); P.push(set(hang, { at: [X, 0, 0], turn: [0, 0, 0.03 * (i - 1)] })); }
  return P;
}
/** On the stone shelf: the round box of spices, an oil bottle's brass can, a mortar; at the left the low cupboard where the cat sits. */
function small() {
  const P = [], y = TOP, z = WALL + 0.2; const SPICE = ['#c8871c', '#8f2c1c', '#6e4a26', '#a8873c', '#4c3a22', '#b5441f', '#d9c79a'].map((c) => of(c, 0.95, 0, CLOTH));
  P.push(set([spun([[0.001, 0, 0.3], [0.094, 0, 0.3], [0.1, 0.006, 0.6], [0.1, 0.055, 1], [0.102, 0.058, 1], [0.096, 0.058, 0.9], [0.095, 0.02, 0.4], [0.001, 0.016, 0.35]], STEEL, { round: 20 }), ...SPICE.map((c, i) => { const a = (i / 6) * TAU, r = i === 6 ? 0 : 0.062; return set([spun([[0.027, 0.018, 0.4], [0.028, 0.05, 1], [0.0265, 0.05, 0.9], [0.026, 0.04, 0.7]], MIRROR, { round: 9 }), spun([[0.0262, 0.038, 0.7], [0.018, 0.044, 1], [0.001, 0.048, 1]], c, { round: 9 })], { at: [Math.cos(a) * r, 0, Math.sin(a) * r] }); })], { at: [0.875, y, z + 0.03] }));
  P.push(set([spun([[0.001, 0, 0.3], [0.04, 0, 0.35], [0.052, 0.012, 0.7], [0.055, 0.06, 1], [0.045, 0.1, 1], [0.026, 0.12, 0.8], [0.024, 0.135, 0.8], [0.034, 0.15, 1], [0.031, 0.151, 0.9], [0.02, 0.14, 0.5], [0.001, 0.13, 0.3]], BRASS, { round: 14 })], { at: [0.695, y, z] }));
  // A brass vase on the sill: it takes the jasmine of the right answers.
  P.push(set(spun([[0.001, 0, 0.4], [0.026, 0, 0.5], [0.028, 0.006, 0.8], [0.016, 0.018, 0.7], [0.03, 0.04, 1], [0.038, 0.062, 1], [0.032, 0.085, 0.9], [0.017, 0.105, 0.8], [0.016, 0.118, 0.9], [0.025, 0.133, 1], [0.023, 0.134, 0.9], [0.013, 0.12, 0.4], [0.001, 0.1, 0.2]], BRASS, { round: 14 }), { at: [WINDOW.to - 0.15, WINDOW.low + 0.008, WALL + 0.05] }));
  // The cat's place.
  P.push(set(block(0.6, 0.62, 0.5, 0.014, TEAK, { grain: 0 }), { at: [-1.5, 0.31, -1.2] }), set(block(0.64, 0.03, 0.54, 0.01, DARK), { at: [-1.5, 0.635, -1.2] }), set(block(0.26, 0.5, 0.012, 0.005, DARK, { grain: 1 }), { at: [-1.64, 0.31, -0.945] }), set(block(0.26, 0.5, 0.012, 0.005, DARK, { grain: 1 }), { at: [-1.36, 0.31, -0.945] }));
  void CLAY; void COPPER; void GREEN; void BLACK; void PALE; void BRUSHED; return P;
}

/**
 * Thin cotton with the morning behind it: it glows where the light comes through, and falls in folds that swing a little. `at`: its upper corner where it is
 * bunched when it is pushed aside; `along`: the way (and how wide it is) when it is drawn; `out`: which way its folds stand; `tall`; `folds`. `open`: 0 drawn, 1 pushed aside.
 */
class Curtain {
  constructor(on, map, { at, along, out, tall, folds = 9, small = 0.24, glow = 1 }) {
    const g = new THREE.PlaneGeometry(1, 1, folds * 5, 12), v = (a) => ({ value: new THREE.Vector3(...a) }); this.u = { open: { value: 0 }, beat: U.beat, stir: { value: 0 }, sunUp: { value: glow }, cornerAt: v(at), way: v(along), outTo: v(out) }; const m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide }); this.stuff = m; this.tile = [Math.hypot(...along) * 2.1, tall * 1.45];
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.u); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\nuniform float open, beat, stir; uniform vec3 cornerAt, way, outTo; varying float vFold;
vec3 hang(vec2 q) { float k = q.x, y = q.y, wide = mix(1.0, ${small.toFixed(3)}, open), n = ${folds.toFixed(1)}, a = k * n * 6.2832, deep = mix(0.018, 0.042, open) * (0.45 + 0.55 * (1.0 - y)), sway = (0.006 + 0.03 * stir) * (1.0 - y) * sin(beat * 1.1 + k * 5.0); return cornerAt + way * (k * wide + 0.25 * deep * sin(a * 2.0) * open + sway * 0.5) + outTo * (deep * sin(a) + sway) - vec3(0.0, (1.0 - y) * ${tall.toFixed(3)}, 0.0); }`],
        ['#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uv * vec2(' + this.tile.map((n) => n.toFixed(3)).join(', ') + ');'],
        ['#include <beginnormal_vertex>', `vec2 q0 = uv; vec3 h0 = hang(q0), hx = hang(q0 + vec2(0.004, 0.0)) - h0, hy = hang(q0 + vec2(0.0, 0.02)) - h0; vec3 objectNormal = normalize(cross(hx, hy)); vFold = 0.5 + 0.5 * sin(q0.x * ${(folds * 6.2832).toFixed(3)});`], ['#include <begin_vertex>', 'vec3 transformed = h0;']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying float vFold; uniform float sunUp;'], ['#include <opaque_fragment>', 'outgoingLight = outgoingLight * mix(0.42, 0.62, vFold) + diffuseColor.rgb * vec3(0.80, 0.60, 0.36) * mix(0.30, 0.66, vFold) * sunUp;\n#include <opaque_fragment>']]); }; inSun(m); const key = `rasoighar-curtain-${folds}-${tall}-${small}-${this.tile}`; m.customProgramCacheKey = () => key;
    this.mesh = shady(new THREE.Mesh(g, m), false, false); this.mesh.frustumCulled = false; on.add(this.mesh);
  }
  show(open, stir) { this.u.open.value = open; this.u.stir.value = stir; }
  remove() { this.mesh.geometry.dispose(); this.stuff.dispose(); }
}

/** A climbing money plant in a glass on the sill: heart leaves on a thin vine. */
function vine() {
  const P = [], L = [of('#5d8a35', 0.42, 0, GLOSS), of('#76a047', 0.42, 0, GLOSS), of('#8fb45a', 0.42, 0, GLOSS)], x0 = WINDOW.from + 0.15, y0 = WINDOW.low + 0.09, z0 = WALL + 0.06, way = [[x0, y0 - 0.05, z0], [x0 - 0.01, y0 + 0.08, z0 + 0.02], [x0 - 0.07, y0 + 0.2, z0 + 0.02], [x0 - 0.13, y0 + 0.38, z0 + 0.015], [x0 - 0.11, y0 + 0.56, z0 + 0.02], [x0 - 0.05, y0 + 0.74, z0 + 0.02], [x0 + 0.1, y0 + 0.84, z0 + 0.03]], c = new THREE.CatmullRomCurve3(way.map((p) => new THREE.Vector3(...p)));
  P.push(rod(way, 0.0032, L[0], { round: 5, steps: 22 })); const leaf = (size) => sheet(4, 4, (u, v) => { const w = v * 2 - 1, k = u, wide = Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * k) ** 0.8) * (1 - 0.25 * k) * 0.52; return [w * wide * size, (k - 0.08 * (1 - k) * w * w * 2.2) * size, (0.12 * w * w * wide - 0.22 * k * k) * size, 0.75 + 0.25 * Math.abs(w)]; }, L[0], { flip: false });
  const add = (p, a, tip, size, i) => P.push(set(leaf(size).map((g) => { const own = L[i % 3]; const hue = g.hue.slice(); for (let q = 0; q < hue.length; q += 3) hue.set(own.hue, q); return { ...g, hue }; }), { at: p, turn: [tip, a, 0.3 * (some(i, 8) - 0.5)], order: 'YXZ' }));
  for (let i = 0; i < 15; i += 1) { const p = c.getPointAt(Math.min(1, 0.12 + i * 0.062)); add([p.x + 0.012 * (i % 2 ? 1 : -1), p.y, p.z + 0.008], (i % 2 ? -0.9 : 0.9) + 0.5 * (some(i, 6) - 0.5), 1.9 + 0.5 * some(i, 7), 0.062 + 0.022 * some(i, 9), i); }
  for (let i = 0; i < 5; i += 1) add([x0 + 0.02 * Math.cos(i * 1.3), y0 + 0.01, z0 + 0.02], -1.2 + i * 0.6, 1.0 + 0.3 * some(i, 5), 0.07, i + 1); return P;
}
/** Onions in a net that hangs from the end of the shelf. */
/** Behind the child: a painted door with a string of marigolds and mango leaves over it; and a clock on the wall at the right. */
function behind() {
  const P = [], z = 3.2, BLUE = of('#4b7f8c', 0.5, 0, WOOD), DEEP = of('#3d6b78', 0.5, 0, WOOD), GOLD = of('#f0a024', 0.7, 0, CLOTH), RUST = of('#e2701c', 0.7, 0, CLOTH), MANGO = of('#4f8a34', 0.45, 0, GLOSS); for (const s of [-1, 1]) { P.push(set(block(0.09, 2.14, 0.09, 0, DARK), { at: [s * 0.56, 1.07, z - 0.03] }), set(block(0.51, 2.08, 0.04, 0, BLUE), { at: [s * 0.258, 1.04, z - 0.02] })); for (const [y, h] of [[0.45, 0.66], [1.14, 0.5], [1.72, 0.5]]) P.push(set(block(0.36, h, 0.02, 0, DEEP), { at: [s * 0.258, y, z - 0.045] })); P.push(set(spun([[0.02, 0, 0.6], [0.026, 0.012, 1], [0.012, 0.026, 1], [0, 0.03, 1]], BRASS, { round: 10 }), { at: [s * 0.05, 1.06, z - 0.045], turn: [-Math.PI / 2, 0, 0] })); } P.push(set(block(1.21, 0.1, 0.09, 0, DARK), { at: [0, 2.16, z - 0.03] }));
  for (let i = 0; i <= 14; i += 1) { const k = i / 14, x = mix(-0.58, 0.58, k), y = 2.12 - 0.05 * Math.sin(Math.PI * ((k * 4) % 1)); P.push(set(spun([[0, -0.024, 0.7], [0.028, -0.008, 0.9], [0.026, 0.012, 1], [0, 0.022, 1]], i % 2 ? GOLD : RUST, { round: 8 }), { at: [x, y, z - 0.1] })); if (i % 2) P.push(sheet(3, 2, (u, v) => { const w = (v * 2 - 1) * 0.026 * Math.sin(Math.PI * clamp01(0.12 + 0.88 * u)); return [x + w, y - 0.02 - 0.15 * u, z - 0.095 - 0.012 * Math.sin(u * 3), 1]; }, MANGO)); }
  const c = [RIGHT - 0.012, 1.95, 0.35], FACE = of('#fbf6e9', 0.5, 0, GLOSS), INK = of('#33302c', 0.6), at = (a, r, x = 0) => [c[0] - x, c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r]; P.push(set(spun([[0.158, 0, 0.6], [0.166, 0.02, 1], [0.15, 0.034, 1], [0.142, 0.022, 0.7], [0, 0.022, 1, FACE]], TEAK, { round: 30 }), { at: c, turn: [0, 0, Math.PI / 2] })); for (let i = 0; i < 12; i += 1) P.push(set(block(0.003, i % 3 ? 0.014 : 0.026, 0.006, 0, INK), { at: at((i / 12) * TAU, 0.122, 0.0235), turn: [(i / 12) * TAU, 0, 0] })); for (const [a, l, w] of [[-1.05, 0.066, 0.011], [2.1, 0.1, 0.007]]) P.push(set(block(0.003, l, w, 0, INK), { at: at(a, l / 2 - 0.01, 0.026), turn: [a, 0, 0] })); return P;
}
function onions() {
  const P = [], SKIN = [of('#a24a4e', 0.42, 0, GLOSS), of('#8c3a46', 0.42, 0, GLOSS), of('#b8655a', 0.42, 0, GLOSS)], x = 1.445, y = 1.86, z = WALL + 0.15; const at = [[0, -0.03, 0], [-0.04, 0.02, 0.02], [0.042, 0.018, 0.01], [0.0, 0.052, 0.024], [-0.026, 0.09, 0], [0.03, 0.095, 0.012], [0.002, 0.135, 0.005]];
  at.forEach(([a, b, c], i) => P.push(set(spun([[0.001, -0.031, 0.5], [0.014, -0.03, 0.6], [0.031, -0.014, 0.75], [0.0345, 0.002, 0.95], [0.026, 0.02, 1], [0.01, 0.03, 1], [0.004, 0.042, 0.9], [0.001, 0.046, 0.9]], SKIN[i % 3], { round: 10 }), { at: [x + a, y + b, z + c], turn: [some(i, 3) - 0.5, i, 0.9 * (some(i, 4) - 0.5)] })));
  const NET = of('#d8712a', 0.8, 0, CLOTH), prof = (k) => (k < 0.72 ? 0.082 * Math.sin(Math.PI * (0.06 + 0.84 * (k / 0.72))) ** 0.7 : mix(0.028, 0.006, (k - 0.72) / 0.28)), pt = (k, a) => { const r = prof(k); return [x + Math.cos(a) * r, y - 0.075 + 0.34 * k, z + Math.sin(a) * r * 0.85]; };
  for (let i = 0; i < 9; i += 1) for (const s of [1, -1]) P.push(rod(Array.from({ length: 7 }, (_, q) => pt(q / 6, (i / 9) * TAU + s * q * 0.33)), 0.0014, NET, { round: 3, steps: 7, ends: false })); P.push(rod([[x, y + 0.255, z], [x, y + 0.3, z - 0.02], [x, 2.09, z - 0.03]], 0.003, NET, { round: 5, steps: 4 })); return P;
}

export class Ghar {
  constructor(on, stuff) {
    this.stuff = stuff; this.tiles = picture('rasoighar_tiles.webp', { repeat: true }); this.tiles.colorSpace = THREE.SRGBColorSpace; U.tiles.value = this.tiles; this.garden = picture('rasoighar_garden.webp'); this.cloth = picture('rasoighar_curtain.webp', { repeat: true });
    // Only what stands in the way of the sun throws a shadow from here: bars and posts, shelf, counter.
    const all = () => shady(mesh(stuff, windows(), ledge(), shelves(), small(), onions(), behind(), wallThings(WALL, RIGHT), angan(WALL, RIGHT)), false, true); this.wall = shady(mesh(stuff, shell()), false, true); this.rest = all(); this.lean = new Lean(this.rest, all, 0.5); { const all = () => shady(mesh(stuff, ladles()), false, true); this.ladles = all(); this.leanLadles = new Lean(this.ladles, all, 0.5); } const rail = new THREE.Group(); rail.position.set(...RAIL); rail.rotation.y = -Math.PI / 2; rail.add(this.ladles); on.add(this.wall, this.rest, rail); casts(this.shade = new THREE.Group(), windowShade()); on.add(this.shade);
    /* apart from the rest, for they are not there in every step: the counter, and the rack of plates */ this.counter = new THREE.Group(); { const all = () => shady(mesh(stuff, counter()), false, true), top = all(); this.counter.add(top); this.leanCounter = new Lean(top, all, 0.5); } casts(this.counter, counterShade()); on.add(this.counter); const plates = () => shady(mesh(stuff, rack(WALL)), false, true); this.rack = plates(); on.add(this.rack); this.leanRack = new Lean(this.rack, plates, 0.45); this.leafStuff = dhatu({ side: THREE.DoubleSide }); this.leaves = shady(mesh(this.leafStuff, vine(), neem(WALL, RIGHT), angan(WALL, RIGHT, true)), false, true); on.add(this.leaves); const S = SUNNY, W = WINDOW, half = (W.to - W.from) / 2 + 0.05; this.curtain = new Curtain(on, this.cloth, { at: [LEFT + 0.1, S.high + 0.1, S.to + 0.14], along: [0, 0, -(S.to - S.from + 0.28)], out: [1, 0, 0], tall: 2.0, folds: 11 });
    // Two short ones before the garden window, on a brass rod: grandmother draws them apart.
    this.pair = [-1, 1].map((s) => new Curtain(on, this.cloth, { at: [(W.from + W.to) / 2 + s * half, W.high + 0.05, WALL + 0.075], along: [-s * half, 0, 0], out: [0, 0, 1], tall: W.high - W.low + 0.0, folds: 4, small: 0.23, glow: 0.8 }));
    // Sky and trees far behind the yard, a little out of focus.
    const far = this.far = quiet(new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5.2), new THREE.ShaderMaterial({ uniforms: { map: { value: this.garden }, day: U.sun, probe: U.probe }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D map; uniform float day, probe; varying vec2 at; void main() { vec3 c = texture2D(map, at).rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, c * vec3(1.06, 1.0, 0.90), probe); c *= mix(1.0, 1.0 + 2.4 * smoothstep(0.35, 0.8, l), probe) * mix(0.55, 1.12, day); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }))); far.position.set(0.35, 1.9, -5.2); on.add(far);
    // The bright morning outside the other window: seen past the curtain and in steel.
    const day = this.day = quiet(new THREE.Mesh(new THREE.PlaneGeometry(6, 4), far.material)); day.position.set(-3.6, 1.8, 0.4); day.rotation.y = Math.PI / 2; on.add(day); const yard = this.yard = quiet(new THREE.Mesh(day.geometry, far.material)); yard.position.set(RIGHT + 3.2, 2.0, -0.9); yard.scale.set(1.9, 1.6, 1); yard.rotation.y = -Math.PI / 2; on.add(yard);
    // The light that lies on the floor inside the open door.
    const patchOf = this.lit = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { day: U.sun, probe: U.probe }, vertexShader: 'varying vec2 at; void main() { at = uv; vec3 p = position; p.y += 0.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'varying vec2 at; uniform float day, probe; void main() { vec2 q = vec2(at.x, at.y - 0.10 * at.x); float a = smoothstep(0.02, 0.10, q.y) * smoothstep(0.90, 0.80, q.y) * smoothstep(0.0, 0.55, at.x); gl_FragColor = vec4(vec3(0.42, 0.25, 0.13) * a * day * (1.0 - probe), 1.0); }' }))); patchOf.rotation.x = -Math.PI / 2; patchOf.scale.set(1.15, DOOR.to - DOOR.from, 1); patchOf.position.set(RIGHT - 0.575, 0.004, (DOOR.from + DOOR.to) / 2); on.add(patchOf);
  }
  /** `open`: the window of the sun; `apart`: the two before the garden; `stir`: a breath of wind in them. */
  show({ open = 1, apart = 1, stir = 0 }) { const wide = clamp01((open - 0.5) / 0.5); U.curtain.value = wide; this.curtain.show(wide, stir); for (const c of this.pair) c.show(apart, stir); }
  /** The counter and all on it is not there while one stands where it is; the rack is not there while a word stands before it. */
  only(act) { this.counter.visible = act !== 'fridge'; this.rack.visible = act !== 'fridge'; }
  remove() { for (const l of [this.lean, this.leanRack, this.leanLadles, this.leanCounter]) l.remove(); for (const o of this.counter.children) o.geometry.dispose(); this.rack.geometry.dispose(); for (const m of [this.wall, this.rest, this.ladles, this.shade.children[0], this.leaves, this.far, this.day, this.lit]) m.geometry.dispose(); this.far.material.dispose(); this.lit.material.dispose(); this.leafStuff.dispose(); this.curtain.remove(); this.pair.forEach((c) => c.remove()); for (const t of [this.tiles, this.garden, this.cloth]) t.dispose(); U.tiles.value = null; }
}

/** The soft dark where a thing stands on stone: no shadow of the sun gives it, and without it everything floats. One flat patch for each thing. */
export class Saaya {
  constructor(on, many) { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); g.setAttribute('deep', this.deep = new THREE.InstancedBufferAttribute(new Float32Array(many), 1)); this.o = new THREE.Object3D(); this.mesh = quiet(new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { probe: U.probe }, vertexShader: 'attribute float deep; varying vec2 at; varying float k; void main() { at = position.xz; k = deep; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 at; varying float k; uniform float probe; void main() { float r = length(at); float a = k * (1.0 - smoothstep(0.35, 1.0, r)); if (a < 0.004 || probe > 0.5) discard; gl_FragColor = vec4(0.022, 0.014, 0.008, a); }' }), many)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; on.add(this.mesh); for (let i = 0; i < many; i += 1) this.put(i, 0, 0, 0, 0); }
  /** Patch `i` at a place: half its width and depth, how dark (0 to 1), turned by. */
  put(i, x, y, z, wide, deep = wide, dark = 0.6, turn = 0) { const o = this.o; o.position.set(x, y + 0.0006, z); o.rotation.y = turn; o.scale.set(Math.max(1e-5, wide), 1, Math.max(1e-5, deep)); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); this.deep.setX(i, dark); this.mesh.instanceMatrix.needsUpdate = true; this.deep.needsUpdate = true; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
