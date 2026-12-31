/**
 * The mane of the young king (vanraj.js): some three hundred soft tufts in layers, long and short beside each other, each with a light tip. The first
 * ring frames the face and is golden; each ring behind it is a little browner. Every lock is bent, falls by its own weight, and its tip comes later than its root
 * (vanraj-fur.js), so that it swings after his head and flies when he shakes himself.
 *
 * In the head's measure (half a skull is 1).
 */
import { mix, ramp } from './vanraj-form.js';
import { Locks, hairMesh, hairSkin, shadowOnly, swingOf } from './vanraj-fur.js';
import { TAU, some } from './vanraj-stuff.js';

const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** The rings: how many locks, how far back their roots are, how wide the ring is, how long and how wide a lock is, how much it opens outward, its colours at root and tip. */
const RINGS = [
  { many: 60, z: 0.42, r: [0.97, 0.94], long: 0.6, wide: 0.29, open: 0.46, root: '#83501f', tip: '#e6b265' },
  { many: 62, z: 0.22, r: [1.0, 0.98], long: 0.92, wide: 0.36, open: 0.74, root: '#63371a', tip: '#cf9048' },
  { many: 74, z: -0.04, r: [1.02, 0.98], long: 1.14, wide: 0.42, open: 0.92, root: '#4c2812', tip: '#a9672f' },
  { many: 70, z: -0.34, r: [1.0, 0.96], long: 1.22, wide: 0.46, open: 0.96, root: '#40200e', tip: '#8f5226' },
  { many: 58, z: -0.62, r: [0.9, 0.86], long: 1.1, wide: 0.46, open: 0.8, root: '#3c1e0d', tip: '#84491f' },
];

export class Mane {
  constructor(on) {
    const locks = new Locks(); this.swing = swingOf(); let own = 0;
    // The hindmost first: what lies in front is drawn over it.
    for (const [n, ring] of [...RINGS.entries()].reverse()) for (let i = 0; i < ring.many; i += 1) {
      own += 1; const a = ((i + 0.5 * (n % 2) + 0.5 * (some(own, 41) - 0.5)) / ring.many) * TAU, s = Math.sin(a), c = Math.cos(a), top = ramp(0.35, 0.95, s), ear = Math.exp(-(((Math.abs(c) - 0.64) / 0.2) ** 2)) * (s > 0 ? 1 : 0), below = ramp(-0.2, -0.9, s), side = Math.sign(c) || 1;
      // The ring follows the face: narrower at the brow, and under the chin it goes down onto the throat.
      const x0 = c * ring.r[0] * mix(1, 0.9, top), y0 = 0.06 + s * ring.r[1] * mix(0.86, 0.96, below) , z0 = ring.z - (n < 2 ? 0.16 : 0.05) * ear + 0.12 * top - 0.12 * below + 0.05 * (some(own, 42) - 0.5);
      const l = ring.long * (1 - (n < 1 ? 0.45 : n < 2 ? 0.25 : 0) * ear) * /* long and short ones beside each other */ (n < 2 ? 0.8 + 0.4 * some(own, 43) : 0.62 + 0.55 * some(own, 43)) * mix(1, 0.86, top) * mix(1, 1.12, below), w = ring.wide * (0.85 + 0.3 * some(own, 44)), lean = 0.5 * (some(own, 45) - 0.5), path = [], outs = [];
      // Out of the skin toward us and outward, then over and down. On the crown it is swept back and to both sides.
      const ox = Math.cos(a + lean), oy = Math.sin(a + lean); let x = x0, y = y0, z = z0, back = n > 1 ? top : 0.35 * top, dx = ox * ring.open, dy = oy * ring.open * (1 - 0.3 * back) + 0.12 * top, dz = mix(0.55, 0.14, n / 4) - 0.25 * top - 0.6 * back; /* the crown is swept back: it never stands up like a comb */ for (let k = 0; k <= 6; k += 1) { if (k % 2 === 0) path.push([x, y, z]); const q = Math.hypot(dx, dy, dz) || 1, step = l / 6; x += (dx / q) * step; y += (dy / q) * step; z += (dz / q) * step; const f = 0.12 + 0.1 * k; dy -= f * mix(1, 0.62, top) * 0.5; dz -= 0.17 + 0.04 * k; dx += side * 0.1 * top - 0.05 * dx * k * 0.3; if (k % 2 === 0) outs.push([ox * 0.55, oy * 0.55 + 0.2, 0.75]); }
      const root = rgb(ring.root), tip = rgb(ring.tip), light = 0.88 + 0.26 * some(own, 46), warm = some(own, 47);
      locks.add({ path, out: outs, wide: (k) => w * mix(0.8, 1, ramp(0, 0.3, k)) * (1 - 0.12 * k), hue: (k) => mix3(root, mix3(tip, rgb('#a8682c'), 0.3 * warm), ramp(0.0, 0.62, k)).map((v) => v * light), tile: own % 4, own: some(own, 48), loose: mix(0.75, 1.1, some(own, 49)), bow: 0.3, across: n > 1 ? 1 : 2, puff: [ox * 0.6, oy * 0.6 + 0.15, 0.35] });
    }
    this.mesh = hairMesh(locks, hairSkin({ swing: this.swing, shine: 0.22, thin: 0.22, sway: 0.03 })); on.add(this.mesh); this.many = locks.many;
    // His shadow is thrown by a plain round body with the outline of the mane, and by the muzzle before it.
    const g = new THREE.SphereGeometry(1, 22, 10), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), r = (1.5 + 0.09 * Math.sin(a * 11) * Math.hypot(x, y)) * (y < 0 ? 1.08 : 1); if (z > 0.55) p.setXYZ(i, x * 0.75, y * 0.6 - 0.35, 0.3 + z * 1.05); else p.setXYZ(i, x * r, y * r * 0.98 + 0.06, z * 0.75 - 0.1); } this.shade = shadowOnly(g); on.add(this.shade);
  }
  dispose() { for (const m of [this.mesh, this.shade]) { m.geometry.dispose(); m.material.dispose(); } }
}
