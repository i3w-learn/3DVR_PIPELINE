/**
 * What stands on, before and beside the houses of "How we send news and talk": columns, railings, pots with leaves, wires, lamps, benches, garlands, bells. (saaj: ornament.)
 *
 * Every piece is laid by the mason of khabar-imarat.js (`b`, a Chunai), so it belongs to the mesh of its house; leaves go to the cards of khabar-ped.js (`leaves`).
 * Registers nothing.
 */
import { BLOCKS, CONCRETE, IRON, LIT, METAL, PLAIN, PLASTER, SLAB, STONE, WOOD, of } from './khabar-imarat.js';
import { TAU, mix, some } from './khabar-stuff.js';

export const WHITE = of('#efe8da', PLASTER, 0.9), CEMENT = of('#a79f92', CONCRETE, 0.95), KERB = of('#b9b1a3', CONCRETE, 0.95), TEAK = of('#6f4529', WOOD, 0.7), DARK = of('#2a2521', PLAIN, 0.55), STEEL = of('#b9bcbd', METAL, 0.32), BRASS = of('#c8963c', METAL, 0.3), GOLD = of('#d9a63a', METAL, 0.22), TERRA = of('#a9593a', PLASTER, 0.9), CANE = of('#a8814a', WOOD, 0.8), BULB = of('#ffc679', LIT, 0.4), SOIL = of('#4a3423', PLAIN, 1), MARIGOLD = of('#e88a12', PLAIN, 0.9), YOLK = of('#f0b323', PLAIN, 0.9), LEAF = of('#4e6b2a', PLAIN, 0.9), TIN = of('#9aa19e', IRON, 0.6);
void SLAB; void STONE; void BLOCKS;

/** A pot of clay with a plant in it. `kind`: 'bush', 'tall', 'flowers'. */
export function pot(b, leaves, x, y, z, k = 1, kind = 'bush', own = 1, stuff = TERRA) {
  b.spun(x, y, z, [[0.1 * k, 0], [0.155 * k, 0.21 * k], [0.155 * k, 0.21 * k], [0.18 * k, 0.215 * k], [0.18 * k, 0.26 * k], [0.18 * k, 0.26 * k], [0.15 * k, 0.26 * k], [0.14 * k, 0.225 * k]], stuff, { n: 10 }); b.spun(x, y, z, [[0.145 * k, 0.225 * k], [0, 0.235 * k]], SOIL, { n: 8 });
  leaves?.plant(x, y + 0.24 * k, z, k, kind, own);
}
/** Iron railings between two places, `n` rods; `h` how high. */
export function rails(b, x0, x1, y, z, h, stuff = DARK, { n = Math.round(Math.abs(x1 - x0) / 0.14), tip = false } = {}) { const w = Math.abs(x1 - x0), x = (x0 + x1) / 2; b.box(x, y + h - 0.035, z, w, 0.035, 0.035, stuff, {}); b.box(x, y + 0.08, z, w, 0.025, 0.025, stuff, {}); for (let i = 0; i <= n; i += 1) { const q = mix(x0, x1, i / n); b.box(q, y + 0.0, z, 0.016, h + (tip ? 0.1 : -0.03), 0.016, stuff, { skip: tip ? 'd' : 'ud' }); } }
/** Turned balusters under a hand rail of stone. */
export function balustrade(b, x0, x1, y, z, h, stuff, { n = Math.max(2, Math.round((x1 - x0) / 0.24)), sides = 7 } = {}) { const x = (x0 + x1) / 2, w = x1 - x0; b.box(x, y, z, w, 0.07, 0.17, stuff, { ao: [0.7, 1] }); b.box(x, y + h - 0.08, z, w, 0.08, 0.2, stuff, { ao: [0.7, 1] }); for (let i = 0; i < n; i += 1) b.spun(mix(x0, x1, (i + 0.5) / n), y + 0.07, z, [[0.03, 0], [0.045, 0.03], [0.028, 0.08], [0.056, (h - 0.15) * 0.42], [0.03, (h - 0.15) * 0.85], [0.042, h - 0.15]], stuff, { n: sides, ao: (v) => mix(0.6, 1, Math.min(1, v / 0.2)) }); }
/** A lamp on a bracket at a wall. */
export function lantern(b, x, y, z, k = 1) { b.tube([[x, y, z], [x, y + 0.1 * k, z + 0.1 * k], [x, y + 0.08 * k, z + 0.24 * k], [x, y, z + 0.27 * k]], 0.013 * k, DARK, { n: 5 }); const q = z + 0.27 * k; b.spun(x, y - 0.27 * k, q, [[0.045 * k, 0], [0.085 * k, 0.2 * k]], BULB, { n: 6 }); b.spun(x, y - 0.27 * k, q, [[0.1 * k, 0.2 * k], [0.03 * k, 0.29 * k], [0, 0.3 * k]], DARK, { n: 6 }); b.spun(x, y - 0.29 * k, q, [[0, 0], [0.055 * k, 0.02 * k]], DARK, { n: 6 }); }
/** A street lamp on a post of iron. */
export function lampPost(b, x, y, z, h = 3.1) { b.spun(x, y, z, [[0.13, 0], [0.13, 0.12], [0.075, 0.18], [0.06, 0.5], [0.06, 0.5], [0.038, 0.56], [0.03, h - 0.3], [0.05, h - 0.24], [0.03, h - 0.18]], DARK, { n: 8 }); for (const s of [-1, 1]) { b.tube([[x, y + h - 0.35, z], [x + s * 0.16, y + h - 0.22, z], [x + s * 0.3, y + h - 0.1, z], [x + s * 0.36, y + h - 0.2, z]], 0.014, DARK, { n: 5 }); b.spun(x + s * 0.36, y + h - 0.48, z, [[0.05, 0], [0.095, 0.2]], BULB, { n: 7 }); b.spun(x + s * 0.36, y + h - 0.48, z, [[0.12, 0.2], [0.03, 0.3], [0, 0.31]], DARK, { n: 7 }); } b.shade(x, y, z, 0.09, h, 0.09); }
/** A pole with wires: gives back where the wires hang. */
export function pole(b, x, y, z, h = 5.6) { b.spun(x, y, z, [[0.09, 0], [0.06, h], [0, h]], CEMENT, { n: 7 }); const tops = []; for (const q of [h - 0.25, h - 0.6]) { b.box(x, y + q, z, 0.07, 0.06, 0.9, DARK, {}); for (const s of [-0.4, 0, 0.4]) { b.spun(x, y + q + 0.06, z + s, [[0.02, 0], [0.032, 0.05], [0, 0.08]], WHITE, { n: 5 }); tops.push([x, y + q + 0.12, z + s]); } } b.box(x + 0.02, y + 1.9, z + 0.12, 0.3, 0.42, 0.14, TIN, {}); b.shade(x, y, z, 0.14, h, 0.14); return tops; }
/** A wire that sags between two places. */
export function wire(b, p, q, sag = 0.3, r = 0.008) { b.tube(Array.from({ length: 7 }, (_, i) => { const k = i / 6; return [mix(p[0], q[0], k), mix(p[1], q[1], k) - sag * 4 * k * (1 - k), mix(p[2], q[2], k)]; }), r, DARK, { n: 3 }); }
/** A bench: planks on two feet of iron. */
export function bench(b, x, y, z, yaw = 0, w = 1.4, hue = null) { b.at([x, y, z], yaw, () => { const s = hue ?? TEAK; for (let i = 0; i < 4; i += 1) b.box(0, 0.42, -0.17 + i * 0.112, w, 0.028, 0.095, { ...s, turn: true }, {}); for (let i = 0; i < 3; i += 1) b.at([0, 0.53 + i * 0.12, -0.235 - i * 0.022], [-0.16, 0, 0], () => b.box(0, 0, 0, w, 0.09, 0.024, { ...s, turn: true }, {})); for (const e of [-1, 1]) { const q = e * (w / 2 - 0.13); b.tube([[q, 0, 0.17], [q, 0.2, 0.12], [q, 0.4, 0.17]], 0.018, DARK, { n: 5 }); b.tube([[q, 0, -0.25], [q, 0.2, -0.18], [q, 0.42, -0.2], [q, 0.84, -0.3]], 0.018, DARK, { n: 5 }); b.box(q, 0.4, 0, 0.03, 0.025, 0.4, DARK, {}); } b.shade(0, 0.4, 0, w, 0.04, 0.42); b.shade(0, 0.5, -0.26, w, 0.33, 0.04); }); }
/** A garland of marigolds along a hanging way between two places. */
export function garland(b, p, q, sag, { size = 0.045, n = 16, own = 1 } = {}) { for (let i = 0; i <= n; i += 1) { const k = i / n, r = size * (0.9 + 0.25 * some(i, own)), s = i % 4 === 3 ? YOLK : i % 7 === 5 ? LEAF : MARIGOLD; b.spun(mix(p[0], q[0], k), mix(p[1], q[1], k) - sag * 4 * k * (1 - k) - r * 0.7, mix(p[2], q[2], k) + 0.01, [[0, 0], [r, r * 0.55], [r * 0.8, r * 1.2], [0, r * 1.45]], s, { n: 6, ao: (h) => 0.65 + (0.35 * h) / (r * 1.45) }); } }
/** A bell of brass hanging from its top. */
export function bell(b, x, y, z, r, stuff = BRASS, n = 14) { b.spun(x, y - r * 1.9, z, [[r, 0], [r * 0.97, r * 0.08], [r * 0.78, r * 0.35], [r * 0.62, r * 0.95], [r * 0.5, r * 1.35], [r * 0.2, r * 1.55], [r * 0.08, r * 1.6], [r * 0.08, r * 1.9]], stuff, { n }); b.spun(x, y - r * 1.9, z, [[0, r * 0.4], [r * 0.95, 0.0]], of('#4a3216', METAL, 0.6), { n }); b.spun(x, y - r * 2.05, z, [[0, 0], [r * 0.16, r * 0.12], [r * 0.16, r * 0.2], [0.004, r * 0.3], [0.004, r]], DARK, { n: 6 }); }
/** Steps before a door, from `z` outwards; the top one `h` high. */
/** Windows in the side walls of a house, whose front lies at z = 0 and whose sides at x = -X and X; `at`: [how far behind the front, how high]. */
export function sideWindows(b, X, at, frame, { w = 0.9, h = 1.15, room = '#c9b48c', sill = WHITE } = {}) { for (const s of [-1, 1]) for (const [z, y] of at) b.at([s * (X + 0.012), 0, z], (s * Math.PI) / 2, () => b.window(0, y, w, h, 0, { deep: 0, frame, cols: 2, rows: 2, room, sill, shade: sill })); }
export function steps(b, x, z, w, h, n, stuff, tread = 0.28) { for (let i = 0; i < n; i += 1) b.box(x, 0, z + ((n - i) * tread) / 2, w + (n - 1 - i) * 0 , (h * (i + 1)) / n, (n - i) * tread, stuff, { skip: 'bd', ao: [0.62, 1] }); b.shade(x, 0, z + (n * tread) / 4, w, h * 0.6, (n * tread) / 2); }
/** A pair of shoes, toes to the wall. */
export function shoes(b, x, y, z, yaw, hue, k = 1) { const s = of(hue, PLAIN, 0.7); b.at([x, y, z], yaw, () => { for (const e of [-1, 1]) b.sheet(4, 6, (u, v) => { const a = v * TAU, q = Math.sin(u * Math.PI / 2), t = 1 - u; return [e * 0.055 * k + Math.sin(a) * 0.04 * k * (0.6 + 0.4 * t) * (t > 0.99 ? 1 : 1), 0.055 * k * q * (Math.cos(a) > 0.2 ? 1 : 0.55), -Math.cos(a) * 0.1 * k * (0.35 + 0.65 * t)]; }, s, {}); }); }
