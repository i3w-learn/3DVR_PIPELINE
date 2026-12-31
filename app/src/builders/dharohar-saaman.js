/**
 * What stands on, before and beside the houses of "Places around us": columns, railings, pots with leaves, wires, lamps, benches, garlands, bells. (saaman: things.)
 *
 * Every piece is laid by the mason of dharohar-pathar.js (`b`, a Chunai), so it belongs to the mesh of its house; leaves go to the cards of dharohar-ped.js (`leaves`).
 * Registers nothing.
 */
import { BLOCKS, CONCRETE, IRON, LIT, METAL, PLAIN, PLASTER, SLAB, STONE, WOOD, of } from './dharohar-pathar.js';
import { TAU, mix, some } from './dharohar-stuff.js';

export const WHITE = of('#efe8da', PLASTER, 0.9), CEMENT = of('#a79f92', CONCRETE, 0.95), KERB = of('#b9b1a3', CONCRETE, 0.95), TEAK = of('#6f4529', WOOD, 0.7), DARK = of('#2a2521', PLAIN, 0.55), STEEL = of('#b9bcbd', METAL, 0.32), BRASS = of('#c8963c', METAL, 0.3), GOLD = of('#d9a63a', METAL, 0.22), TERRA = of('#a9593a', PLASTER, 0.9), CANE = of('#a8814a', WOOD, 0.8), BULB = of('#ffc679', LIT, 0.4), SOIL = of('#4a3423', PLAIN, 1), MARIGOLD = of('#e88a12', PLAIN, 0.9), YOLK = of('#f0b323', PLAIN, 0.9), LEAF = of('#4e6b2a', PLAIN, 0.9), TIN = of('#9aa19e', IRON, 0.6);
void SLAB; void STONE; void BLOCKS;

/** A pot of clay with a plant in it. `kind`: 'bush', 'tall', 'flowers'. */
export function pot(b, leaves, x, y, z, k = 1, kind = 'bush', own = 1, stuff = TERRA) {
  b.spun(x, y, z, [[0.1 * k, 0], [0.155 * k, 0.21 * k], [0.155 * k, 0.21 * k], [0.18 * k, 0.215 * k], [0.18 * k, 0.26 * k], [0.18 * k, 0.26 * k], [0.15 * k, 0.26 * k], [0.14 * k, 0.225 * k]], stuff, { n: 10 }); b.spun(x, y, z, [[0.145 * k, 0.225 * k], [0, 0.235 * k]], SOIL, { n: 8 });
  leaves?.plant(x, y + 0.24 * k, z, k, kind, own);
}
/** A street lamp on a post of iron. */
export function lampPost(b, x, y, z, h = 3.1) { b.spun(x, y, z, [[0.13, 0], [0.13, 0.12], [0.075, 0.18], [0.06, 0.5], [0.06, 0.5], [0.038, 0.56], [0.03, h - 0.3], [0.05, h - 0.24], [0.03, h - 0.18]], DARK, { n: 8 }); for (const s of [-1, 1]) { b.tube([[x, y + h - 0.35, z], [x + s * 0.16, y + h - 0.22, z], [x + s * 0.3, y + h - 0.1, z], [x + s * 0.36, y + h - 0.2, z]], 0.014, DARK, { n: 5 }); b.spun(x + s * 0.36, y + h - 0.48, z, [[0.05, 0], [0.095, 0.2]], BULB, { n: 7 }); b.spun(x + s * 0.36, y + h - 0.48, z, [[0.12, 0.2], [0.03, 0.3], [0, 0.31]], DARK, { n: 7 }); } b.shade(x, y, z, 0.09, h, 0.09); }
/** A bench: planks on two feet of iron. */
export function bench(b, x, y, z, yaw = 0, w = 1.4, hue = null) { b.at([x, y, z], yaw, () => { const s = hue ?? TEAK; for (let i = 0; i < 4; i += 1) b.box(0, 0.42, -0.17 + i * 0.112, w, 0.028, 0.095, { ...s, turn: true }, {}); for (let i = 0; i < 3; i += 1) b.at([0, 0.53 + i * 0.12, -0.235 - i * 0.022], [-0.16, 0, 0], () => b.box(0, 0, 0, w, 0.09, 0.024, { ...s, turn: true }, {})); for (const e of [-1, 1]) { const q = e * (w / 2 - 0.13); b.tube([[q, 0, 0.17], [q, 0.2, 0.12], [q, 0.4, 0.17]], 0.018, DARK, { n: 5 }); b.tube([[q, 0, -0.25], [q, 0.2, -0.18], [q, 0.42, -0.2], [q, 0.84, -0.3]], 0.018, DARK, { n: 5 }); b.box(q, 0.4, 0, 0.03, 0.025, 0.4, DARK, {}); } b.shade(0, 0.4, 0, w, 0.04, 0.42); b.shade(0, 0.5, -0.26, w, 0.33, 0.04); }); }
/** A garland of marigolds along a hanging way between two places. */
export function garland(b, p, q, sag, { size = 0.045, n = 16, own = 1 } = {}) { for (let i = 0; i <= n; i += 1) { const k = i / n, r = size * (0.9 + 0.25 * some(i, own)), s = i % 4 === 3 ? YOLK : i % 7 === 5 ? LEAF : MARIGOLD; b.spun(mix(p[0], q[0], k), mix(p[1], q[1], k) - sag * 4 * k * (1 - k) - r * 0.7, mix(p[2], q[2], k) + 0.01, [[0, 0], [r, r * 0.55], [r * 0.8, r * 1.2], [0, r * 1.45]], s, { n: 6, ao: (h) => 0.65 + (0.35 * h) / (r * 1.45) }); } }
