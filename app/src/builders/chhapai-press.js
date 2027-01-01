/**
 * The iron hand press of "Number names 1 to 20" (chhapai.js): two columns, a crown with a brass finial, the bed with the inked type, the heavy plate that comes
 * down on a brass screw, and the big brass wheel that drives it. `show(k, turn)`: how far the plate is down (0 to 1), how far the wheel has turned.
 * Registers nothing.
 */
import { Dher } from './chhapai-dher.js';
import { TAU } from './chhapai-log.js';
import { AT } from './chhapai-ghar.js';

const IRON = '#2d443c', DEEP = '#22332d', BRASS = '#e2ab4b', RED = '#a8352a';
/** The wheel: where its middle is, how large, and where the hand holds it, for a turn. */
export const WHEEL = { x: 1.50, y: 1.44, z: -1.95, r: 0.215 };
export const holdAt = (turn) => [WHEEL.x + Math.sin(turn) * WHEEL.r, WHEEL.y + Math.cos(turn) * WHEEL.r, WHEEL.z + 0.06];
export const REST = 0.27;

export class Press {
  constructor(on, stuffs) {
    this.group = new THREE.Group(); this.group.position.set(AT.press.x, 0, AT.press.z); on.add(this.group); this.meshes = []; const put = (h, s, to = this.group, casts = true) => { const m = h.mesh(s, casts); to.add(m); this.meshes.push(m); return m; }, bed = AT.press.y, iron = new Dher(), brass = new Dher(), wood = new Dher();
    wood.box([1.06, 0.12, 0.74], [0, 0.06, 0], '#ffffff', { edge: 0.014 }); for (const s of [1, -1]) { iron.lathe([[0.075, 0.12], [0.08, 0.16], [0.05, 0.24], [0.045, 0.5], [0.06, 0.84], [0.075, 0.9], [0.075, 0.94]], [s * 0.34, 0, 0.18], IRON, { across: 14 }).lathe([[0.075, 0.12], [0.08, 0.16], [0.05, 0.24], [0.045, 0.5], [0.06, 0.84], [0.075, 0.9], [0.075, 0.94]], [s * 0.34, 0, -0.2], IRON, { across: 14 });
      /* columns */ iron.lathe([[0.075, 0.94], [0.078, 1.0], [0.055, 1.05], [0.046, 1.12], [0.043, 1.42], [0.05, 1.68], [0.066, 1.73], [0.062, 1.78]], [s * 0.45, 0, -0.04], IRON, { across: 18 }); brass.lathe([[0.056, 0], [0.062, 0.012], [0.056, 0.024]], [s * 0.45, 1.06, -0.04], BRASS, { across: 18 }).lathe([[0.054, 0], [0.062, 0.012], [0.056, 0.024]], [s * 0.45, 1.665, -0.04], BRASS, { across: 18 }); }
    iron.box([1.02, 0.07, 0.7], [0, 0.97, 0], DEEP, { edge: 0.014 }).box([0.86, 0.075, 0.62], [0, 1.045, 0.02], IRON, { edge: 0.01 }).box([0.8, 0.05, 0.56], [0, bed - 0.055, 0.02], DEEP, { edge: 0.008 });
    /* the crown: a beam that swells in the middle, with a red band and a sunflower of brass */
    iron.net(24, 8, (u, v) => { const x = (u - 0.5) * 1.06, a = v * TAU, tall = 0.085 + 0.085 * Math.exp(-((x / 0.24) ** 2)), y = 1.84 + 0.03 * Math.exp(-((x / 0.3) ** 2)), sq = (c) => Math.sign(c) * Math.abs(c) ** 0.55; return { p: [x, y + sq(Math.sin(a)) * tall, -0.04 + sq(Math.cos(a)) * 0.085], c: IRON }; }, false); for (const s of [1, -1]) iron.lathe([[0.001, 0], [0.085, 0.002], [0.09, 0.02], [0.05, 0.05], [0.001, 0.055]], [s * 0.53, 1.84, -0.04], IRON, { across: 14, tilt: [0, 0, -s * Math.PI / 2] });
    brass.lathe([[0.03, 0], [0.05, 0.02], [0.025, 0.05], [0.045, 0.09], [0.045, 0.10], [0.012, 0.125], [0.016, 0.14], [0.001, 0.16]], [0, 2.02, -0.04], BRASS, { across: 18 }); for (const s of [1, -1]) brass.lathe([[0.03, 0], [0.036, 0.015], [0.018, 0.035], [0.03, 0.065], [0.001, 0.1]], [s * 0.45, 1.92, -0.04], BRASS, { across: 14 });
    brass.lathe([[0.001, 0.022], [0.03, 0.02], [0.04, 0.008], [0.042, 0]], [0, 1.87, 0.05], BRASS, { across: 16, tilt: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 12; i += 1) { const a = (i / 12) * TAU; brass.net(2, 3, (u, v) => { const l = 0.045 + 0.06 * v, w = 0.013 * Math.sin(Math.PI * (0.15 + 0.85 * v)) * (u - 0.5) * 2; return { p: [Math.cos(a) * l - Math.sin(a) * w, 1.87 + Math.sin(a) * l + Math.cos(a) * w, 0.054 + 0.012 * Math.sin(Math.PI * v) * (1 - Math.abs(u - 0.5))], c: BRASS }; }); }
    /* type on the bed, its face red with ink */
    wood.box([0.66, 0.03, 0.44], [0, bed - 0.015, 0.02], '#ffe9c8', { edge: 0.004 }); this.type = new Dher(); for (let i = 0; i < 6; i += 1) this.type.box([0.075, 0.016, 0.13], [(i - 2.5) * 0.095, bed + 0.006, 0.09], RED, { edge: 0.004 }); for (let i = 0; i < 5; i += 1) this.type.box([0.06, 0.016, 0.06], [(i - 2) * 0.09, bed + 0.006, -0.08], RED, { edge: 0.012 });
    /* the axle of the wheel */ brass.lathe([[0.02, -0.56], [0.02, 0.02], [0.032, 0.025], [0.036, 0.05], [0.02, 0.07], [0.001, 0.075]], [WHEEL.x - AT.press.x, WHEEL.y, WHEEL.z - AT.press.z], BRASS, { across: 14, tilt: [Math.PI / 2, 0, 0] }); iron.box([0.12, 0.1, 0.1], [0.46, WHEEL.y, -0.04], IRON, { edge: 0.012 });
    put(iron, stuffs.iron); put(brass, stuffs.brass, this.group, false); put(wood, stuffs.pale); put(this.type, stuffs.plain, this.group, false);
    /* what moves */
    this.plate = new THREE.Group(); this.group.add(this.plate); { const p = new Dher(), b = new Dher(); p.box([0.74, 0.085, 0.52], [0, 0.045, 0.0], IRON, { edge: 0.014 }).box([0.5, 0.05, 0.34], [0, 0.11, -0.01], DEEP, { edge: 0.012 }).lathe([[0.13, 0.13], [0.1, 0.16], [0.055, 0.21], [0.05, 0.25]], [0, 0, -0.02], IRON, { across: 18 }); const rows = [[0.034, 0.24]]; for (let i = 0; i < 16; i += 1) rows.push([i % 2 ? 0.032 : 0.024, 0.26 + i * 0.019]); b.lathe(rows, [0, 0, -0.03], BRASS, { across: 12 }).box([0.7, 0.012, 0.008], [0, 0.05, 0.262], BRASS, { edge: 0.002 }); put(p, stuffs.iron, this.plate); put(b, stuffs.brass, this.plate, false); }
    this.wheel = new THREE.Group(); this.wheel.position.set(WHEEL.x - AT.press.x, WHEEL.y, WHEEL.z - AT.press.z); this.group.add(this.wheel); { const h = new Dher(), r = WHEEL.r, n = 28, m = 6; h.net(n, m, (u, v) => { const a = u * TAU, b = v * TAU, q = r + 0.02 * Math.cos(b); return { p: [Math.sin(a) * q, Math.cos(a) * q, 0.017 * Math.sin(b)], c: BRASS }; }, true); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; h.tube([[Math.sin(a) * 0.03, Math.cos(a) * 0.03, 0], [Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5, 0.006], [Math.sin(a) * (r - 0.012), Math.cos(a) * (r - 0.012), 0]], [0.016, 0.01, 0.013], BRASS, 7); } h.lathe([[0.001, 0], [0.012, 0], [0.012, 0.03], [0.02, 0.04], [0.022, 0.08], [0.014, 0.1], [0.001, 0.103]], [0, r, 0], [BRASS, BRASS, BRASS, RED, RED, RED, RED], { across: 12, tilt: [Math.PI / 2, 0, 0] }); put(h, stuffs.brass, this.wheel); }
  }
  show(k, turn, heavy = 0) { this.plate.position.y = AT.press.y + 0.012 + REST * (1 - k) - 0.004 * heavy; this.wheel.rotation.z = -turn; }
  remove() { for (const m of this.meshes) m.geometry.dispose(); this.group.removeFromParent(); }
}
