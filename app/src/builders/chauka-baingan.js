/**
 * The three brinjals: real aubergines, deep violet and glossy, with thorny green
 * caps and small sleepy, grumpy faces. They are the same kind of thing as Aloo (a
 * `Shape` and a `Face`), in another skin.
 */
import { finished, prints, turned } from './finish-kit.js';
import { net } from './jadu-face.js';
import { place } from './terrain.js';
import { clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';
import { bodyNumbers, Shape } from './chauka-spud.js';
import { Face } from './chauka-face.js';
import { violetStuff } from './chauka-gloss.js';

prints({ chaukaCap: (u, v) => { const k = 0.5 + 0.5 * Math.sin(u * TAU * 23 + 2 * Math.sin(v * 9)), d = 0.5 + 0.5 * Math.sin(u * 91) * Math.sin(v * 77); return [mix(0.33, 0.47, k) + 0.05 * d, mix(0.44, 0.55, k) + 0.04 * d, mix(0.22, 0.3, k), 0.75]; } });
const face = (x, y, w, m) => ({ eye: { x, y, w, up: w * 0.94, low: w * 0.72, ball: [w * 1.24, w * 1.3, w * 1.12], turn: 0.36 }, nose: { y: y - w * 1.15, w: w * 0.46, out: w * 0.3 }, mouth: { y: y - w * 2.15, w: m }, cheek: { x: x * 1.4, y: y - w * 1.35, out: w * 0.24 }, chin: y - w * 3.1 });
const KINDS = [
  { a: 0.31, b: 0.172, k: -0.3, full: 2.15, bend: 0.03, lumps: [[1.2, -0.3, 0.6, 0.05], [-1.5, 0.3, 0.5, -0.04]], face: face(0.071, 0.024, 0.052, 0.045) },
  { a: 0.335, b: 0.165, k: -0.26, full: 2.1, bend: -0.03, lumps: [[-1.1, -0.4, 0.6, 0.05], [1.6, 0.2, 0.5, -0.05]], face: face(0.069, 0.054, 0.05, 0.043) },
  { a: 0.285, b: 0.182, k: -0.32, full: 2.2, bend: 0.02, lumps: [[0.9, -0.5, 0.6, 0.05], [-2.0, 0.1, 0.5, 0.04]], face: face(0.075, 0.01, 0.054, 0.047) },
];

function cap(shape, seed) {
  const parts = [], points = 6, a = shape.a, green = (geometry, shade = [0.75, 1.08]) => ({ geometry, color: '#6f8a43', kind: 'cloth', shade, print: { of: 'chaukaCap', w: 0.4, h: 0 } });
  // A star of thick pointed leaves that lies close on the shoulders of the fruit, its tips a little lifted.
  parts.push(green(net(5, points * 8, (i, j) => { const f = (j / (points * 8)) * TAU + seed, k = i / 5, wave = 0.5 + 0.5 * Math.cos(f * points - seed * points), long = mix(0.2, 0.78, wave ** 1.7) * (1 + 0.16 * Math.sin(f * 2 + seed * 3)), q = k * long, y = a * Math.cos(q * 1.05), lift = 0.005 + 0.009 * Math.sin(Math.PI * Math.min(1, k * 1.1)) + 0.016 * k ** 6 * wave, p = shape.on(f, Math.min(a * 0.9995, y), lift); return [p.x, p.y, p.z]; }, { ring: true, spread: [0.6, 0.2] })));
  const top = shape.on(0, a * 0.999, 0.002), bow = 0.035 + 0.02 * some(seed, 2); const g = turned([[0.0005, 0.118], [0.016, 0.117], [0.0185, 0.108], [0.0155, 0.09], [0.015, 0.05], [0.02, 0.024], [0.034, 0.004], [0.05, -0.012]], { across: 9, rows: 8, folds: 5 }), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const k = clamp01(p.getY(i) / 0.12); p.setXYZ(i, p.getX(i) + bow * k * k * (seed > 2 ? -1 : 1), p.getY(i), p.getZ(i) - 0.012 * k); } g.computeVertexNormals(); parts.push({ ...green(g, [0.8, 1.05]), matrix: place(top.x, top.y, top.z) });
  // Thorns, few and small.
  for (let i = 0; i < 9; i += 1) { const f = seed + (i / 9) * TAU + some(i, 8), y = a * mix(0.86, 0.96, some(i, 9)), at = shape.on(f, y, 0.012), to = shape.on(f, y, 0.05).sub(at).normalize(); parts.push({ geometry: new THREE.ConeGeometry(0.0028, 0.015, 3, 1, true), matrix: new THREE.Matrix4().compose(at.addScaledVector(to, 0.005), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to), new THREE.Vector3(1, 1, 1)), color: '#b9b26a', kind: 'satin' }); }
  return parts;
}

export class Brinjal {
  constructor(set, n) {
    const shape = this.shape = new Shape(KINDS[n]); this.n = n; this.turn = new THREE.Group(); this.body = new THREE.Group(); set.add(this.turn); this.turn.add(this.body); this.u = bodyNumbers(shape, {}); this.stuff = violetStuff(this.u);
    this.skin = new THREE.Mesh(shape.body({ cols: 36, rows: 28 }), this.stuff); this.skin.userData = { castShadow: false, receiveShadow: true }; const core = shape.core(0.95); if (!n) core.userData.castShadow = false; /* the first one's shadow fell across its neighbour's eye like a bruise */ this.body.add(this.skin, core, finished(cap(shape, n * 1.3 + 0.4), { casts: true })); this.face = new Face(this.body, shape, this.u, this.stuff, { lash: 0.0085, brow: 1.7, brown: '#12060f', dye: [0.12, 0.075, 0.02], iris: 0.74, fine: 0.7, lip: [0.33, 0.085, 0.15], pink: [0.088, 0.027, 0.096], teeth: 0.8 }); this.rest();
  }
  /** Asleep, each in its own comic way: a crooked mouth, a small round one that whistles, an open one. */
  rest() { this.turn.rotation.set(0, 0, 0, 'YXZ'); this.body.scale.set(1, 1, 1); this.body.rotation.set(0, 0, 0); this.mood = { look: [0, -0.2], lids: [1, 1], wide: 0, joy: 0.1, brow: [[0.1, 0.34], [0.3, 0.3], [0.42, 0.12]][this.n], knit: -0.12, damp: 0, happy: 0, mouth: [{ open: 0.1, wide: 0.3, up: 0.42, round: 0, pout: 0, quiver: 0, skew: 0.55 }, { open: 0.16, wide: 0, up: 0.3, round: 1, pout: 0.2, quiver: 0, skew: 0 }, { open: 0.3, wide: 0.1, up: 0.5, round: 0.35, pout: 0, quiver: 0, skew: -0.4 }][this.n] }; }
  /** Breathing: a full breath in `k` 0 to 1. */
  breathe(k) { const y = 1 + 0.022 * k, w = 1 + 0.03 * k; this.body.scale.set(w, y, w); }
  finish() { this.face.show(this.mood); }
  lit(color) { this.face.eyeU.lit.value.copy(color); }
  dispose() { this.face.dispose(); this.stuff.dispose(); this.turn.removeFromParent(); }
}
