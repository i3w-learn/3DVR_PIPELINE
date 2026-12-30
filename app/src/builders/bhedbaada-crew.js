/**
 * Those who get the wool (Baa Baa Black Sheep): the farmer with his handcart, his wife at her spinning wheel, and the
 * little boy who lives down the lane. Each comes when their line is near, on foot, by the gate, the veranda or the lane
 * (`Way`), and is not drawn while away. Poses, looks and the flow between two steps are those of the children (bhedbaada-kids.js).
 */
import { blink, breathe, kneel, namaste, onChest, palmAt, palmTo, person, rest, wave } from './jadu-folk.js';
import { Kids, carry, look } from './bhedbaada-kids.js';
import { Way, goAlong } from './bhedbaada-way.js';
import { HOME, laneX } from './bhedbaada-place.js';
import { turban, woolCap } from './bhedbaada-things.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));

const FOLK = [
  { pieces: 0.46, leg: 0.6, torso: 0.52, head: 0.21, wide: 0.185, arm: 0.52, dress: 'kurta', hair: 'capped', skin: '#9c6540', locks: '#1d100a', top: '#fbf4e4', bottom: '#f4ead6', trim: '#8c5a35', shoe: '#6e4125', shoes: 'slip', moustache: { color: '#1d120c', big: true }, brows: '#1d120c', seed: 3.1,
    face: { eye: 0.158, slant: -0.05, nose: 0.17, noseWide: 0.1, brow: 0.042, arch: 0.06, ear: 0.24, cheek: 0.07, jaw: 0.13, long: 1.05, lip: '#a35a45', softLips: true } },
  { pieces: 0.46, leg: 0.53, torso: 0.48, head: 0.207, wide: 0.17, arm: 0.45, dress: 'saree', hair: 'bun', bangles: true, skin: '#b57a50', locks: '#22120c', top: '#2f6f8f', blouse: '#b8353a', ribbon: '#ff9f43', shoe: '#8a5230', shoes: 'sandal', bindi: '#c8102e', earrings: '#f2c14a', seed: 5.2,
    face: { shades: 'faceGrown', lash: 1.1, eye: 0.178, slant: 0.1, brow: 0.024, arch: 0.075, nose: 0.13, noseWide: 0.074, jaw: 0.2, lips: 0.044, lip: '#b8434c', long: 1.05, wisps: 5, softLips: true } },
  { pieces: 0.46, leg: 0.262, torso: 0.33, head: 0.205, wide: 0.114, arm: 0.262, dress: 'tee', hair: 'swept', print: 'madras', printed: 0.1, collar: '#fff6e6', skin: '#9a623f', locks: '#1d100a', top: '#f0a028', bottom: '#8a3f32', trim: '#fff6e6', shoes: 'bare', seed: 6.1,
    face: { eye: 0.215, tall: 1.08, cheek: 0.09, jaw: 0.04, brow: 0.032, nose: 0.085, noseWide: 0.08, mouth: 0.2, lip: '#a9604c', softLips: true } },
];
/** Where the farmer stands to take his sack, where his cart waits, where his wife sits, where the little boy hugs his. */
export const MEET = { x: -0.12, z: -2.92, yaw: -0.4 }, CART = { x: 2.55, z: -5.55 }, WHEEL = { x: -1.24, z: -3.2, yaw: 0.1 }, DAME = { x: -1.72, z: -3.32, yaw: 0.42 }, HUG = { x: -0.09, z: -2.54, yaw: -0.7 }, OUTSIDE = { x: 8.7, z: -6.9, yaw: -1.4 };
const AT_CART = { x: 2.05, z: -4.35, yaw: 2.6 }, BACK = { x: 1.62, z: -4.0, yaw: -0.25 }, DOOR = { x: HOME.x + 0.12, z: HOME.z + 0.62, yaw: -0.55 };
const LANE = [-7.2, -8.8, -10.4, -11.8].map((z) => [laneX(z), z]);

export class Crew extends Kids {
  constructor(set, plan, T, E) {
    super(set, plan, T, E, FOLK); const [master, , little] = this.both; this.master = master; this.dame = this.both[1]; this.little = little; const t = turban(master.R); master.skull.add(t); this.cap = woolCap(little.R); little.skull.add(this.cap); this.cap.rotation.x = -0.12; this.present = [false, false, false];
  }
  plot(plan, T, E) {
    this.ways = [
      new Way([OUTSIDE, { from: E(3, 4.6), to: E(3, 1.15), by: [[6.2, -6.75], [3.95, -6.1]], at: { ...CART, yaw: -1.3 } }, { from: E(3, 1.0), to: T(4, 1.3), by: [[1.9, -4.35], [0.7, -3.5]], at: MEET },
        { from: E(4, 1.9), to: T(5, 1.9), by: [[0.6, -3.75], [1.5, -4.3]], at: AT_CART }, { from: T(5, 2.6), to: T(5, 3.3), at: { x: CART.x, z: CART.z, yaw: 1.2 } }, { from: T(5, 3.4), to: T(5, 7.3), by: [[3.95, -6.1], [6.2, -6.75]], at: { ...OUTSIDE, yaw: 1.7 } },
        { from: T(7, 3.0), to: T(7, 9.4), by: [[6.2, -6.75], [3.95, -5.9], [2.6, -4.75]], at: BACK }]),
      new Way([{ x: -3.5, z: -5.35, yaw: 0.6 }, { from: E(4, 2.6), to: E(4, 0.3), by: [[-2.6, -4.7]], at: DAME }]),
      new Way([DOOR, { from: E(5, 5.4), to: T(6, 1.75), by: [...[...LANE].reverse(), [3.95, -5.7], [2.1, -3.95], [0.75, -3.3]], at: HUG }, { from: T(6, 3.0), to: T(6, 9.4), by: [[0.75, -3.3], [2.1, -3.95], [3.95, -5.7], ...LANE], at: DOOR },
        { from: E(6, 4.3), to: T(7, 2.4), by: [...[...LANE].reverse(), [3.95, -5.7], [2.35, -4.0], [1.75, -3.3]], at: { x: 1.34, z: -2.2, yaw: -0.25 } }, { from: T(8, 1.0), to: T(8, 2.3), at: { x: 1.34, z: -2.32, yaw: -1.0 } }, { from: T(8, plan.steps[7].at.leave - 1), to: T(8, plan.steps[7].at.leave - 0.2), at: { x: 1.46, z: -2.2, yaw: -0.45 } }]),
    ]; this.stay = [[E(3, 4.6), T(5, 7.3), T(7, 3.0), Infinity], [E(4, 2.6), Infinity], [E(5, 5.4), Infinity]];
    this.T = T; this.E = E;
  }
  here(w, clock) { const s = this.stay[w]; for (let i = 0; i < s.length; i += 2) if (clock >= s[i] && clock < (s[i + 1] ?? Infinity)) return true; return false; }

  raw(plan, i, t) {
    const step = this.step = plan.steps[i]; this.t = t; this.i = i; this.end = step.length; const clock = this.clock = this.world.clock(i, t); this.star = this.world.head(i, t); this.off = this.set.position.z; this.open();
    this.both.forEach((who, w) => { rest(who); this.present[w] = who.group.visible = this.here(w, clock); if (!who.group.visible) return; this.moving[w] = goAlong(who, this.ways[w].at(clock)); this.alive(w, clock); breathe(who, clock); blink(who, clock * (0.9 + 0.09 * w) + w * 2.3, 'soft'); look(who, 'open', 'smile'); });
    if (this.present[0]) this.farmer(step, t, clock); if (this.present[1]) this.spinner(step, t, clock); if (this.present[2]) this.smallOne(step, t, clock); this.close();
  }

  /** The farmer: he pulls his cart in, takes the first sack, thanks for it, and takes it home. */
  farmer(step, t, clock) {
    const { T, E, master: m } = this, pull = Math.max(during(clock, E(3, 99), E(3, 1.1), 0.4), during(clock, T(5, 3.1), T(5, 99), 0.4)), has = during(clock, T(4, 2.0), T(4, 4.4), 0.5) + during(clock, E(4, 2.6), T(5, 2.3), 0.5), thank = during(clock, T(4, 4.3), T(4, 6.6), 0.5), n = step.act;
    if (pull > 0) for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(m, i, s * 0.2, m.torso * 0.16, -0.12, [0, -1, 0.1], [0, 0, -1], { much: pull, hold: 'stick' }); }
    // He opens his arms for it, takes the weight on both, and his knees give a little.
    const ask = during(clock, T(4, 0.9), T(4, 2.2), 0.4); if (ask > 0) for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(m, i, s * 0.24, m.torso * 0.42, m.front + 0.24, [s * 0.1, 0.1, 1], [-s * 0.5, 0.8, 0], { much: ask, hold: 'give' }); } carry(m, has); m.body.rotation.x += 0.1 * during(clock, T(4, 2.1), T(4, 2.8), 0.25);
    namaste(m, thank, thank); this.looks[0].push([[-0.72, 1.05, -2.7 + this.off], during(clock, T(4, 0.1), T(4, 4.6), 0.4)], ['child', Math.max(during(clock, T(4, 5.2), E(4, 2.4), 0.5) * 0.85, n === 'whole' || n === 'bye' ? 0.75 * during((clock * 0.12) % 1, 0.2, 0.7, 0.08) : 0)]); if (has > 0.4 || thank > 0.2) look(m, 'open', 'laugh');
    const hi = Math.max(during(clock, E(3, 0.7), T(4, 0.7), 0.35), during(clock, T(7, 5), T(7, 8.6), 0.5)); wave(m, 1, t, hi);
    if (n === 'whole') this.together(0, t); if (n === 'bye') wave(m, 1, t + 0.5, during(t, 9, this.end - 1, 0.6));
    if (n === 'master') { const w = this.world.won(this.i); if (w < Infinity) { this.hop(0, t, w + 0.3, 0.05); onChest(m, 0, during(t, w + 0.1, w + 1.9, 0.4)); } }
  }

  /** His wife sits down at the wheel: one hand turns it, the other lets the wool run out into a thread. */
  spinner(step, t, clock) {
    const { T, E, dame: d } = this, sit = after(clock, E(4, 0.45), 0.9), n = step.act; kneel(d, sit); if (d.skirt && sit > 0) { d.skirt.scale.set(1 + 0.24 * sit, 1 - 0.68 * sit, 1 + 0.42 * sit); }
    this.sitting = sit; const spin = this.spinning = during(clock, T(5, 2.3), E(5, 4.6), 0.6) + during(clock, T(6, 1), E(6, 0.5), 0.8) * 0.6 + (n === 'whole' ? 0.8 * during(t, 18, 21, 0.5) + 0.8 * during(t, 42.6, 44.6, 0.4) : 0), W = this.wheel; const glad = during(clock, T(5, 0.6), T(5, 2.4), 0.4);
    if (spin > 0 && W) { palmAt(d, 1, W.x, W.y, W.z, [0.2, -0.3, 1], [0, -1, 0.2], { much: spin, hold: 'stick' }); const o = 0.5 + 0.5 * Math.sin(clock * 1.7); palmTo(d, 0, -0.12 - 0.1 * o, d.torso * (0.62 + 0.2 * o), d.front + 0.2, [0.3, 0.2, 1], [0.6, -0.5, 0], { much: spin, hold: 'sweet' }); }
    if (glad > 0) for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(d, i, s * 0.2, d.torso * 0.72, d.front + 0.16, [s * 0.2, 0.6, 0.8], [-s * 0.6, 0.5, 0.2], { much: glad, hold: 'open' }); }
    this.looks[1].push([[-1.75, 1.0, -2.7 + this.off], during(clock, T(5, 0), T(5, 2.6), 0.4)], [W ? [W.x, W.y + 0.1, W.z] : 'child', 0.7 * spin * (0.6 + 0.4 * Math.sin(clock * 0.8))], ['child', Math.max(during(clock, T(5, 5.0), T(5, 7.2), 0.4), during((clock * 0.09) % 1, 0.3, 0.55, 0.06) * 0.8)]);
    if (glad > 0.3) look(d, 'open', 'laugh'); if (n === 'whole') this.together(1, t); if (n === 'bye') wave(d, 0, t, during(t, 9.4, this.end - 1, 0.6));
    const w = n === 'dame' ? this.world.won(this.i) : Infinity; this.gives = w < Infinity ? during(t, w + 0.5, this.end + 0.3, 0.4) : 0; if (this.gives > 0) { for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(d, i, s * 0.13, d.torso * 0.66, d.front + 0.26, [-s * 0.1, 0.5, 0.8], [-s, 0.1, 0], { much: this.gives, hold: 'soft' }); } look(d, 'open', 'laugh'); this.looks[1].push(['child', this.gives]); }
  }

  /** The little boy: he runs up the lane, hugs the sack that is nearly as big as he is, goes home with it, small and smaller, and waves at his blue door; and comes back in a new warm cap. */
  smallOne(step, t, clock) {
    const { T, E, little: b } = this, n = step.act; this.cap.visible = clock > E(6, 4.6); const hug = during(clock, T(6, 1.75), T(6, 2.7), 0.35), has = during(clock, T(6, 2.5), T(6, 9.6), 0.4), hi = during(clock, T(6, 9.7), E(6, 4.7), 0.4), came = during(clock, E(6, 4.0), E(6, 1.0), 0.4);
    if (this.moving[2]) { b.group.position.y += (has > 0.5 ? 0.012 : 0.035) * Math.abs(Math.sin(clock * 11)); if (has < 0.1 && came < 0.1) for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(b, i, s * (b.wide + 0.17), b.torso * 1.02, 0.1, [s * 0.6, 0.8, 0.2], [0, 0, 1], { much: during(clock, E(5, 3.4), T(6, 1.4), 0.4), hold: 'open' }); } }
    if (hug > 0) { for (const i of [0, 1]) { const s = i ? 1 : -1; palmTo(b, i, s * 0.2, b.torso * 0.6, b.front + 0.2, [-s * 0.5, 0.1, 1], [-s, 0, 0.1], { much: hug, hold: 'soft' }); } b.body.rotation.x += 0.2 * hug; b.head.rotation.z += 0.24 * hug; } carry(b, has * (1 - hug)); wave(b, 1, t, Math.max(hi, came)); if (n === 'boy' || n === 'dame') look(b, hug > 0.5 ? 'shut' : 'open', 'laugh');
    this.looks[2].push([[-0.44, 0.9, -2.3 + this.off], during(clock, T(6, -3), T(6, 2.7), 0.4)], ['child', Math.max(hi, came, after(clock, T(7, 1.6), 0.6) * during((clock * 0.14) % 1, 0.05, 0.62, 0.07))]);
    if (n === 'whole') { this.together(2, t); const cap = during(t, 2.6, 4.6, 0.4); for (const i of [0, 1]) { const s = i ? 1 : -1; this.byHead(2, i, s * b.R * 1.12, b.R * 1.5, 0.02, [-s * 0.3, 1, 0], [-s, 0, 0], { much: cap, hold: 'soft' }); } if (cap > 0.3) this.looks[2].push(['child', cap]); }
    if (n === 'bye') this.byeLittle(t);
  }
}
