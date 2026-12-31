/**
 * The animal doctor's room of "Pets and how we care for them" (dulaar.js, step VET): light and friendly, a table with a soft mat in its middle, a window with
 * the morning in it, a shelf with bottles and rolls, a height chart with animals' feet, a plant, a lamp. No needle, nothing sharp. It stands where the house
 * stands and is only there while the house is not. Registers nothing.
 */
import { Bau, bauStuff } from './dulaar-ghar.js';
import { TAU, mix, quiet, rgb, solid, some } from './dulaar-stuff.js';

const WOOD = 1, FLOOR = 2, CLOTH = 6;
export const ROOM = { back: -2.6, left: -2.6, right: 2.7, front: 2.4, high: 2.6, table: [0.10, 0.46, -1.45] };

export class Klinik {
  constructor(set) {
    const { back, left, right, front, high, table: [tx, ty, tz] } = ROOM, b = new Bau(), MINT = '#8fb8a4', CREAM = '#dcc79c', wall = (p, q, face) => { for (const [y0, y1, hue] of [[0, 0.86, MINT], [0.86, high, CREAM]]) b.sheet(2, 2, (u, v) => { const k = face ? u : 1 - u; return [mix(p[0], q[0], k), mix(y0, y1, v), mix(p[1], q[1], k)]; }, rgb(hue)); };
    b.as(CLOTH); const wx = 1.42, ww = 0.55, y0 = 1.02, y1 = 1.86; for (const [x0, x1] of [[left, wx - ww], [wx + ww, right]]) wall([x0, back], [x1, back], true); b.sheet(1, 1, (u, v) => [mix(wx - ww, wx + ww, u), mix(0, y0, v), back], (u, v) => rgb(v < 0.84 ? MINT : CREAM)).sheet(1, 1, (u, v) => [mix(wx - ww, wx + ww, u), mix(y1, high, v), back], rgb(CREAM)); wall([left, front], [left, back], true); wall([right, back], [right, front], true); wall([right, front], [left, front], true);
    b.sheet(1, 1, (u, v) => [mix(left, right, u), high, mix(back, front, v)], rgb('#e0d2b0')); b.as(FLOOR).sheet(1, 1, (u, v) => [mix(left, right, u), 0, mix(front, back, v)], rgb('#b98a5c')); b.as(WOOD); b.box([right - left, 0.045, 0.03], [(left + right) / 2, 0.875, back + 0.012], '#b9783c').box([right - left, 0.09, 0.03], [(left + right) / 2, 0.045, back + 0.012], '#b9783c');
    for (const x of [wx - ww, wx, wx + ww]) b.box([0.05, y1 - y0 + 0.05, 0.07], [x, (y0 + y1) / 2, back], '#c98a4e'); for (const y of [y0, y1]) b.box([ww * 2 + 0.14, 0.05, 0.12], [wx, y, back + 0.02], '#c98a4e');
    /* shelf, bottles with soft colours, rolls of bandage */
    for (const y of [1.18, 1.52]) b.box([0.95, 0.03, 0.20], [-1.42, y, back + 0.11], '#b9783c'); b.as(CLOTH); for (let i = 0; i < 9; i += 1) { const x = -1.80 + (i % 5) * 0.18 + 0.02 * some(i, 2), y = i < 5 ? 1.195 : 1.535, r = 0.034 + 0.012 * some(i, 3), h = 0.11 + 0.07 * some(i, 4), hue = ['#d98a4c', '#4f9fb0', '#c4664a', '#7fa650', '#d9b04a'][(i * 3) % 5]; if (i % 4 === 3) b.lathe([[0.001, 0], [r * 1.2, 0], [r * 1.2, 0.06], [0.012, 0.06]], [x, y, back + 0.11], '#efe6d2', 14); else b.lathe([[0.001, 0], [r, 0], [r, h * 0.72], [r * 0.5, h * 0.84], [r * 0.5, h], [0.001, h]], [x, y, back + 0.11], hue, 14).lathe([[r * 1.015, h * 0.18], [r * 1.015, h * 0.52]], [x, y, back + 0.11], '#efe0bc', 14); }
    /* a round sign with a paw and a heart; a chart with a dog's, a cat's and a rabbit's face */
    const disc = (x, y, z, r, hue, n = 26, sy = 1) => b.sheet(n, 1, (u, v) => { const a = u * TAU; return [x + Math.sin(a) * r * (1 - v), y + Math.cos(a) * r * sy * (1 - v), z]; }, rgb(hue)), Z = back + 0.014; disc(-0.42, 1.60, Z, 0.235, '#b9783c'); disc(-0.42, 1.60, Z + 0.004, 0.215, '#efe0bc'); for (const [x, y, k] of [[0, -0.055, 0.078], [-0.105, 0.035, 0.036], [-0.042, 0.092, 0.040], [0.042, 0.092, 0.040], [0.105, 0.035, 0.036]]) disc(-0.42 + x, 1.60 + y, Z + 0.008, k, '#c4452f', 20, 0.95);
    b.box([0.50, 0.66, 0.012], [2.32, 1.42, back + 0.02], '#efe0bc'); for (const [y, hue, ear] of [[1.62, '#b8723c', 0], [1.42, '#c99a5c', 1], [1.22, '#a8977e', 2]]) { disc(2.32, y, back + 0.030, 0.072, hue); for (const s of [-1, 1]) { disc(2.32 + s * (ear ? 0.040 : 0.070), y + (ear === 2 ? 0.085 : ear ? 0.060 : 0.012), back + 0.029, ear === 2 ? 0.020 : 0.027, hue, 12, ear === 2 ? 2.6 : ear ? 1.4 : 1.7); disc(2.32 + s * 0.026, y + 0.012, back + 0.033, 0.0085, '#2a1a12', 10); } disc(2.32, y - 0.018, back + 0.033, 0.011, '#5a3022', 10, 0.8); }
    /* the table: wood, a thick mat with a cream edge */
    b.as(WOOD).box([1.30, 0.05, 0.62], [tx, ty - 0.075, tz], '#c4844a', { edge: 0.012 }); for (const x of [-0.56, 0.56]) for (const z of [-0.24, 0.24]) b.box([0.06, ty - 0.10, 0.06], [tx + x, (ty - 0.10) / 2, tz + z], '#9a6534'); b.as(CLOTH).box([1.18, 0.05, 0.54], [tx, ty - 0.025, tz], '#5f9c9a', { edge: 0.018 }).box([1.19, 0.012, 0.55], [tx, ty - 0.030, tz], '#efe0bc', { edge: 0.004 });
    /* a stool with a basin, a plant */
    b.as(5); b.lathe([[0.001, 0], [0.15, 0], [0.19, 0.30], [0.20, 0.32], [0.17, 0.32], [0.001, 0.28]], [-1.95, 0, -2.1], '#c5743f', 16); this.house = solid(new THREE.Mesh(b.done(), bauStuff('bau', { both: true })), false); this.house.userData.castShadow = false; this.house.frustumCulled = false;
    { const l = new Bau().as(CLOTH); for (let i = 0; i < 22; i += 1) { const a = i * 2.4, L = 0.34 + 0.24 * some(i, 2), up = 0.55 + 0.42 * some(i, 3), c = Math.cos(a), s = Math.sin(a), hue = rgb(['#3f8a4a', '#5aa550', '#2f7440'][i % 3]); l.sheet(2, 6, (u, v) => { const w = (u - 0.5) * 0.085 * Math.sin(Math.PI * (0.06 + 0.9 * v)), q = L * Math.sin(v * 1.35) * (1 - up * 0.55); return [-1.95 + c * q - s * w, 0.29 + L * v * up * 1.25 - 0.16 * v ** 3, -2.1 + s * q + c * w]; }, (u) => hue.map((k) => k * (Math.abs(u - 0.5) < 0.1 ? 1.25 : 1))); } this.plant = solid(new THREE.Mesh(l.done(), this.house.material), false); }
    this.group = new THREE.Group(); this.group.add(this.house, this.plant); this.group.visible = false; set.add(this.group); void quiet;
  }
  seen(on) { this.group.visible = on; }
  remove() { for (const m of [this.house, this.plant]) m.geometry.dispose(); this.house.material.dispose(); this.group.removeFromParent(); }
}
