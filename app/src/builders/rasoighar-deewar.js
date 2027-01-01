/**
 * What hangs on the walls of "Things in our kitchen" (rasoighar.js), and the open door to the yard. (deewar: wall.)
 *
 * At the left of the window a rack of steel wire with thalis, plates, bowls and glasses standing in it to dry; at the right, on a
 * dark board under the tins, a second shelf with brass and pickle jars; a small lamp over the fridge. In the right
 * wall a door stands open to the yard. All of it never moves: ghar.js puts it into its one mesh. Quiet in colour: the word stands before the wall above the rack.
 *
 * Registers nothing.
 */
import { BRASS, CLAY, CLOTH, COPPER, GLOSS, MIRROR, PLAIN, PLASTER, STEEL, TEAK, WOOD, block, of, rod, set, sheet, spun } from './rasoighar-dhatu.js';
import { TAU, clamp01, mix, some } from './rasoighar-stuff.js';

/** The door in the right wall: from where to where along z, and how high. */
export const DOOR = { from: -0.40, to: 0.44, high: 2.04 };
/** The rack: from where to where, the two rows of it. */
export const RACK = { from: -1.38, to: -0.50, rows: [1.335, 1.615], deep: 0.21 };
const DARK = of('#64432c', 0.5, 0, WOOD), DEEP = of('#4d3423', 0.55, 0, WOOD), WIRE = STEEL;

/** A plate or thali, its face to +y. */
export const plate = (r, round = 20, stuff = MIRROR) => spun([[0.001, 0, 0.35], [r * 0.86, 0, 0.45], [r * 0.93, 0.010, 0.6], [r, 0.0135, 1], [r * 0.995, 0.0152, 1], [r * 0.925, 0.0122, 0.9], [r * 0.865, 0.0024, 0.8], [r * 0.5, 0.0024, 0.95], [0.001, 0.0024, 1]], stuff, { round });
const bowl = (r, h, round = 14) => spun([[0.001, 0.0008, 0.3], [r * 0.6, 0, 0.4], [r * 0.86, h * 0.2, 0.8], [r * 0.97, h * 0.7, 1], [r * 1.03, h, 1], [r * 0.98, h * 0.99, 0.9], [r * 0.9, h * 0.6, 0.5], [r * 0.7, h * 0.12, 0.35], [0.001, h * 0.08, 0.3]], STEEL, { round });

export function rack(wall) {
  const P = [], { from: a, to: b, rows, deep } = RACK, z0 = wall + 0.022, z1 = wall + deep, w = b - a, line = (p, q, r = 0.0034) => P.push(rod([p, q], r, WIRE, { round: 5, steps: 1, ends: false }));
  for (const x of [a, b]) { line([x, rows[0] - 0.02, z0], [x, rows[1] + 0.30, z0], 0.005); line([x, rows[0] - 0.02, z1], [x, rows[1] + 0.12, z1], 0.005); for (const y of [rows[0] - 0.016, rows[1] - 0.004]) line([x, y, z0], [x, y, z1], 0.004); P.push(rod([[x, rows[1] + 0.12, z1], [x, rows[1] + 0.22, mix(z0, z1, 0.6)], [x, rows[1] + 0.30, z0]], 0.005, WIRE, { round: 5, steps: 5, ends: false })); }
  for (const y of rows) { for (const z of [z0, mix(z0, z1, 0.5), z1]) line([a, y - 0.004, z], [b, y - 0.004, z], 0.004); line([a, y + 0.055, z1], [b, y + 0.055, z1], 0.0034); for (let i = 1; i < 12; i += 1) { const x = a + (w * i) / 12; line([x, y, z0], [x, y, z1], 0.0022); if (y > rows[0]) line([x, y, z1], [x, y + 0.055, z1], 0.0022); } } line([a, rows[1] + 0.30, z0], [b, rows[1] + 0.30, z0], 0.005);
  // Above: four large thalis side by side, each leaning on the next, and a row of small plates on edge.
  for (let i = 0; i < 4; i += 1) { const r = [0.135, 0.128, 0.135, 0.122][i]; P.push(set(plate(r, 26), { at: [a + 0.125 + i * 0.148, rows[1] + r * 0.985, z0 + 0.075], turn: [Math.PI / 2 - 0.13, 0.62, 0] })); }
  for (let i = 0; i < 5; i += 1) P.push(set(plate(0.088, 16), { at: [b - 0.20 + i * 0.036, rows[1] + 0.088, z0 + 0.10], turn: [Math.PI / 2 - 0.05, 1.12, 0] }));
  // Below: bowls upside down in two heaps, glasses upside down, a copper pot.
  for (const [x, n, r] of [[a + 0.09, 3, 0.062], [a + 0.23, 2, 0.056]]) for (let i = 0; i < n; i += 1) P.push(set(bowl(r, 0.05), { at: [x, rows[0] + 0.052 + i * 0.019, z0 + 0.10], turn: [Math.PI, i, 0] }));
  for (let i = 0; i < 4; i += 1) P.push(set(spun([[0.034, 0, 0.8], [0.0335, 0.004, 1], [0.028, 0.092, 1], [0.026, 0.098, 1], [0.001, 0.0985, 0.95]], i % 2 ? STEEL : MIRROR, { round: 14 }), { at: [a + 0.345 + i * 0.079, rows[0], z0 + 0.09 + 0.03 * (i % 2)] }));
  P.push(set(spun([[0.001, 0, 0.3], [0.045, 0, 0.4], [0.072, 0.024, 0.8], [0.08, 0.06, 1], [0.068, 0.098, 1], [0.05, 0.116, 0.8], [0.05, 0.128, 0.9], [0.069, 0.142, 1], [0.067, 0.144, 1], [0.046, 0.13, 0.5], [0.046, 0.112, 0.35], [0.001, 0.09, 0.2]], COPPER, { round: 20 }), { at: [b - 0.105, rows[0], z0 + 0.10] }));
  return P;
}
/** At the right of the window: a dark board, on it a shelf with brass and pickle jars. */
function spices(wall) {
  const P = [], a = 0.755, b = 1.315, y = 1.735, z = wall + 0.09, JAR = of('#e8dcc2', 0.22, 0, GLOSS), GLAZED = of('#7a4a28', 0.2, 0, GLOSS), RED = of('#a83a26', 0.4, 0, GLOSS), MANGO = of('#b9651d', 0.16, 0, GLOSS), LIME = of('#8b8a2c', 0.18, 0, GLOSS);
  P.push(set(block(b - a + 0.04, 0.80, 0.014, 0.004, DEEP, { grain: 0 }), { at: [(a + b) / 2, 1.70, wall + 0.012] }), set(block(b - a + 0.03, 0.024, 0.16, 0.006, DARK), { at: [(a + b) / 2, y, z] })); for (const x of [a + 0.06, b - 0.06]) P.push(rod([[x, y - 0.012, z + 0.05], [x, y - 0.045, z + 0.01], [x, y - 0.085, wall + 0.02]], 0.0055, DEEP, { round: 5, steps: 4 }));
  const top = y + 0.012, put = (parts, x, dz = 0) => P.push(set(parts, { at: [x, top, z + dz] })), glassJar = (r, h, inside) => [spun([[0.001, 0, 0.4], [r * 0.94, 0.001, 0.6], [r, 0.008, 0.9], [r, h * 0.74, 1], [r * 0.82, h * 0.82, 0.9], [r * 0.8, h * 0.84, 0.8]], inside, { round: 14 }), spun([[r * 0.8, h * 0.84, 0.8], [r * 0.9, h * 0.85, 1], [r * 0.9, h, 1], [0.001, h * 1.004, 1]], RED, { round: 14 })];
  /** The old jar for pickles: cream below, brown above, a lid with a knob. */
  const martaban = (r, h) => spun([[0.001, 0, 0.3], [r * 0.86, 0, 0.4], [r, h * 0.07, 0.8], [r, h * 0.50, 1], [r, h * 0.50, 1, GLAZED], [r * 0.985, h * 0.62, 1, GLAZED], [r * 0.72, h * 0.74, 0.9, GLAZED], [r * 0.7, h * 0.80, 0.8, GLAZED], [r * 0.84, h * 0.82, 1, GLAZED], [r * 0.8, h * 0.88, 1, GLAZED], [r * 0.26, h * 0.92, 0.9, GLAZED], [r * 0.3, h * 0.98, 1, GLAZED], [0.001, h, 1, GLAZED]], JAR, { round: 16 });
  put(martaban(0.05, 0.165), a + 0.065); put(glassJar(0.036, 0.115, MANGO), a + 0.165, 0.008); put(spun([[0.001, 0, 0.3], [0.03, 0, 0.4], [0.046, 0.014, 0.8], [0.052, 0.04, 1], [0.043, 0.068, 1], [0.03, 0.082, 0.8], [0.031, 0.092, 0.9], [0.044, 0.104, 1], [0.042, 0.105, 1], [0.028, 0.092, 0.4], [0.001, 0.07, 0.2]], BRASS, { round: 18 }), a + 0.262); put(glassJar(0.034, 0.10, LIME), a + 0.355, 0.006); put(martaban(0.042, 0.135), a + 0.442); put(spun([[0.001, 0, 0.3], [0.036, 0, 0.4], [0.037, 0.003, 0.7], [0.03, 0.01, 0.8], [0.034, 0.05, 1], [0.038, 0.07, 1], [0.036, 0.071, 0.9], [0.001, 0.05, 0.2]], BRASS, { round: 16 }), a + 0.525);
  return P;
}
/** A small lamp on a brass arm, over the fridge. */
function lamp(wall) { const at = [1.70, 2.02, wall]; return [set([spun([[0.001, 0, 0.6], [0.038, 0, 0.7], [0.04, 0.006, 1], [0.026, 0.013, 1], [0.001, 0.016, 1]], BRASS, { round: 16 })], { at: [at[0], at[1], at[2] + 0.004], turn: [Math.PI / 2, 0, 0] }), rod([[at[0], at[1], at[2] + 0.012], [at[0], at[1] + 0.02, at[2] + 0.07], [at[0], at[1] + 0.10, at[2] + 0.11], [at[0], at[1] + 0.12, at[2] + 0.145], [at[0], at[1] + 0.095, at[2] + 0.15]], 0.0055, BRASS, { round: 7, steps: 12 }), set(spun([[0.078, -0.075, 0.9], [0.072, -0.05, 1], [0.05, -0.018, 1], [0.022, 0, 1], [0.02, 0.012, 1, BRASS], [0.001, 0.016, 1, BRASS]], of('#f2dfb8', 0.25, 0, GLOSS), { round: 18 }), { at: [at[0], at[1] + 0.088, at[2] + 0.15] })]; }
/** Its frame, and its one leaf swung out into the yard. */
function door(right) {
  const P = [], { from: a, to: b, high } = DOOR, BLUE = of('#4b7f8c', 0.5, 0, WOOD), PANEL = of('#3d6b78', 0.5, 0, WOOD);
  for (const z of [a, b]) P.push(set(block(0.13, high, 0.07, 0.008, TEAK, { grain: 1 }), { at: [right, high / 2, z] })); P.push(set(block(0.13, 0.08, b - a + 0.13, 0.008, TEAK), { at: [right, high, (a + b) / 2] }), set(block(0.22, 0.02, b - a, 0.004, DARK), { at: [right + 0.05, 0.01, (a + b) / 2] }));
  P.push(set([block(0.80, high - 0.08, 0.035, 0.006, BLUE, { grain: 1 }), ...[[-0.60, 0.56], [0.05, 0.5], [0.62, 0.42]].map(([y, h]) => set(block(0.6, h, 0.045, 0.006, PANEL, { grain: 1 }), { at: [0, y, 0] }))], { at: [right + 0.42, high / 2, b + 0.10], turn: [0, 0.22, 0] }));
  return P;
}
/** A winnowing tray of cane with a red band on the wall between the fridge and the door. */
function tray(right) {
  const CANE = of('#c89a5a', 0.8, 0, CLOTH), RED = of('#a83a2a', 0.8, 0, CLOTH), x = right - 0.012, y = 1.68, z = -0.80, face = [0, 0, Math.PI / 2];
  return [set(spun([[0, 0, 0.92], [0.05, 0, 0.98], [0.09, 0.001, 0.9], [0.13, 0.002, 1], [0.150, 0.004, 0.8], [0.156, 0.022, 1, RED], [0.163, 0.024, 1, RED], [0.166, 0.004, 0.8, CANE]].reverse(), CANE, { round: 36 }), { at: [x, y, z], turn: face }), ...[0, 1, 2].map((n) => set(rod([[0, 0.002, -0.14], [0, 0.004, 0], [0, 0.002, 0.14]], 0.0022, RED, { round: 5, steps: 6 }), { at: [x - 0.001, y, z + (n - 1) * 0.0], turn: [(n * Math.PI) / 3, 0, Math.PI / 2] }))];
}
/**
 * The yard: swept earth, a low limewashed wall with a red foot and a coping of tiles all round, pots on it, and before the door the tulsi on its square
 * pedestal with a niche for the lamp. Far behind stand the trees of the picture (rasoighar_garden.webp).
 */
export function yard(wall, right, foliage = false) {
  const P = [], /* the leaves apart, for the material seen from both sides */ L = [], LIMED = of('#dccba6', 0.95, 0, PLASTER), FOOT = of('#a8553a', 0.95, 0, PLASTER), TILES = of('#a2583a', 0.85, 0, CLAY), EARTH = of('#b98f62', 0.95, 0, PLASTER), GREEN = [of('#5f8f3e', 0.6), of('#7fa94e', 0.6), of('#4a7a36', 0.6)], STEM = of('#6d5a3a', 0.8), FLOWER = [of('#eaa12a', 0.7), of('#d9622b', 0.7), of('#e27aa0', 0.7)], X = right + 1.75, Z = wall - 2.45, x0 = -3.6, z1 = 1.5;
  P.push(sheet(3, 6, (u, v) => [mix(right + 0.05, X, u), -0.012, mix(Z, z1, v), 1], EARTH, { flip: true, lay: (u, v, p) => [p[0], p[2]] }));
  for (const [w, d, x, z] of [[0.13, z1 - Z, X, (Z + z1) / 2], [X - x0, 0.13, (X + x0) / 2, Z]]) P.push(set(block(w, 0.92, d, 0, LIMED), { at: [x, 0.46, z] }), set(block(w + 0.012, 0.24, d + 0.012, 0, FOOT), { at: [x, 0.12, z] }), set(block(w + 0.08, 0.045, d + 0.08, 0.014, TILES), { at: [x, 0.945, z] }), set(block(w + 0.02, 0.03, d + 0.02, 0.008, TILES), { at: [x, 0.985, z] }));
  /** A bush of small leaves round a few stems: `n` leaves within `wide` and `tall`. */
  const bush = (n, wide, tall, size, own, bloom = null) => [...[0, 1, 2, 3].map((i) => rod([[0, 0, 0], [0.3 * wide * Math.cos(i * 1.6), tall * 0.5, 0.3 * wide * Math.sin(i * 1.6)], [0.55 * wide * Math.cos(i * 1.6 + 0.3), tall * 0.92, 0.55 * wide * Math.sin(i * 1.6 + 0.3)]], 0.0055, STEM, { round: 4, steps: 3, ends: false })), ...(bloom ? Array.from({ length: 7 }, (_, i) => set(spun([[0.001, -0.016, 0.7], [0.026, -0.004, 0.9], [0.022, 0.012, 1], [0.001, 0.018, 1]], bloom, { round: 7 }), { at: [Math.cos(i * 2.4) * wide * 0.75, tall * (0.62 + 0.36 * some(i, own)), Math.sin(i * 2.4) * wide * 0.75] })) : [])];
  const leaves = (n, wide, tall, size, own, bloom = null) => Array.from({ length: n }, (_, i) => { const q = some(i, own), w = some(i, own + 1) * TAU, y = tall * (0.16 + 0.84 * q), r = wide * Math.sqrt(some(i, own + 2)) * Math.sin(Math.PI * clamp01(0.22 + 0.70 * q)); return set(sheet(2, 1, (u, v) => { const k = v * 2 - 1; return [k * 0.44 * size * Math.sin(Math.PI * clamp01(0.10 + 0.86 * u)), 0.10 * size * k * k - 0.22 * size * u * u, u * size, 0.62 + 0.38 * q]; }, GREEN[i % 3], {}), { at: [Math.cos(w) * r, y, Math.sin(w) * r], turn: [-1.15 + 0.8 * some(i, own + 3), Math.PI / 2 - w + 0.8 * (some(i, own + 4) - 0.5), 0] }); });
  const pot = (r) => spun([[r * 0.66, 0, 0.5], [r * 0.95, r * 1.4, 1], [r * 1.08, r * 1.42, 1], [r * 1.08, r * 1.7, 1], [r * 0.9, r * 1.7, 0.5], [0.001, r * 1.6, 0.4]], TILES, { round: 14 });
  [[X, -2.55, 0.12, 0], [X, -1.75, 0.10, 1], [X, -0.20, 0.11, 2], [X, 0.7, 0.10, 0], [-0.55, Z, 0.13, 1], [0.38, Z, 0.11, 0], [1.05, Z, 0.13, 2]].forEach(([x, z, r, c], i) => P.push(set([pot(r), set(bush(16, r * 1.5, r * 2.3, r * 0.75, 20 + i, FLOWER[c]), { at: [0, r * 1.6, 0] })], { at: [x, 1.0, z] }), ...(L.push(set(leaves(16, r * 1.5, r * 2.3, r * 0.75, 20 + i), { at: [x, 1.0 + r * 1.6, z] })), [])));
  // The tulsi.
  const t = [right + 1.02, 0, -1.10], top = 0.80; P.push(set([set(block(0.52, 0.10, 0.52, 0.012, FOOT), { at: [0, 0.05, 0] }), set(block(0.40, 0.56, 0.40, 0.012, LIMED), { at: [0, 0.38, 0] }), set(block(0.415, 0.05, 0.415, 0.008, FOOT), { at: [0, 0.60, 0] }), set(block(0.50, 0.06, 0.50, 0.014, FOOT), { at: [0, 0.69, 0] }), set(block(0.42, 0.10, 0.42, 0.014, LIMED), { at: [0, 0.76, 0] }), set(block(0.33, 0.012, 0.33, 0, of('#4e3a28', 0.95)), { at: [0, top + 0.012, 0] }), ...[0, 1].map((n) => set([set(block(0.15, 0.20, 0.008, 0, of('#6f3a28', 0.95)), { at: [0, 0, 0.202] }), set(spun([[0.001, 0, 1], [0.075, 0, 1]], of('#6f3a28', 0.95), { round: 16 }), { at: [0, 0.10, 0.206], turn: [Math.PI / 2, 0, 0] })], { at: [0, 0.34, 0], turn: [0, -Math.PI / 2 * n, 0] })), set(bush(110, 0.23, 0.52, 0.11, 40), { at: [0, top, 0] })], { at: t, turn: [0, 0.12, 0] })); L.push(set(leaves(110, 0.23, 0.52, 0.11, 40), { at: [t[0], top, t[2]], turn: [0, 0.12, 0] }));
  return foliage ? L : P;
}
/** Leaves of the neem that hang near the frames of window and door: each a stalk with two rows of slim leaflets. For a material seen from both sides. */
export function neem(wall, right) {
  const P = [], G = [of('#5d9434', 1), of('#7bb045', 1), of('#97c052', 1)], frond = (long, own) => { const way = (k) => [0.10 * long * Math.sin(k * 2.2 + own), -long * (0.92 * k - 0.10 * k * k), 0.10 * long * k * k], L = [rod([way(0), way(0.33), way(0.66), way(1)], 0.0021, G[0], { round: 3, steps: 5, ends: false })]; for (let i = 0; i < 9; i += 1) for (const s of i === 8 ? [0] : [-1, 1]) { const k = 0.20 + 0.10 * i, p = way(k), size = long * 0.36 * (1 - 0.35 * Math.abs(k - 0.5)); L.push(set(sheet(3, 1, (u, v) => [((v - 0.5) * 0.27 * Math.sin(Math.PI * clamp01(0.08 + 0.86 * Math.max(0, u) ** 0.8)) + 0.09 * u * u) * size, -u * size, 0.10 * size * u * u, 0.50 + 0.22 * u], G[(i + (s > 0 ? 1 : 0) + Math.floor(own)) % 3]), { at: p, turn: [0.15 * s, 0, s * (0.95 - 0.35 * k)] })); } return L; };
  /* the window: from the right and above */ [[0.60, 2.02, -0.30, 0.42, 0.3], [0.46, 2.06, -0.36, 0.36, -0.2], [0.33, 2.04, -0.42, 0.30, 0.15], [0.68, 1.86, -0.44, 0.36, 0.5]].forEach(([x, y, z, l, r], i) => P.push(set(frond(l, i), { at: [x, y, wall + z], turn: [0, 0.4 * i - 0.5, r] })));
  /* the door */ [[right + 0.42, 2.12, -0.62, 0.52, 0.2], [right + 0.55, 2.10, -0.80, 0.46, -0.15], [right + 0.36, 2.10, -0.42, 0.40, 0.25], [right + 0.62, 2.14, -0.98, 0.48, 0.1], [right + 0.5, 2.12, -0.2, 0.44, -0.1]].forEach(([x, y, z, l, r], i) => P.push(set(frond(l, i + 5), { at: [x, y, z], turn: [0, -Math.PI / 2 + 0.7 + 0.3 * i, r] })));
  return P;
}
export const wallThings = (wall, right) => [spices(wall), lamp(wall), door(right), tray(right)];
