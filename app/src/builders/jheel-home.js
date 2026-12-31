/**
 * What makes a home of the house by the lake in "Day and night" (jheel.js): a lantern under the roof of the veranda that begins to
 * glow by itself when evening comes (nobody handles fire), a bed of a mattress and a round pillow (its quilt is jheel-quilt.js), a
 * clay jug, and flowers before the window. Quiet things, small and few. Registers nothing.
 */
import { finished, softBox, turned } from './finish-kit.js';
import { FLOOR, LAMP, WINDOW } from './jheel-place.js';
import { TAU, mix, numbers, quiet, smooth, some, swing } from './jheel-stuff.js';

/** The bed stands behind the steps, its pillow to the lake, its foot to us: the middle of it, its foot, its head, how wide; how thick the mattress is. */
export const BED = { x: 1.0, foot: -3.74, head: -4.82, wide: 1.1 }, MAT = 0.075;

export class Home {
  constructor(set) {
    const M = (x, y, z, turn = 0, tip = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, turn, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), parts = [], B = BED, long = B.foot - B.head;
    // The bed: a cotton mattress with a red hem, and a long round pillow with golden ends.
    parts.push({ geometry: softBox(B.wide, MAT, long, 0.034, 2), matrix: M(B.x, FLOOR + MAT / 2, (B.foot + B.head) / 2), color: '#cdb890', kind: 'cloth' }); for (const s of [-1, 1]) parts.push({ geometry: softBox(0.07, MAT * 1.04, long + 0.005, 0.03, 1), matrix: M(B.x + s * 0.42, FLOOR + MAT / 2, (B.foot + B.head) / 2), color: '#8e2f38', kind: 'cloth' });
    { const g = turned([[0.0, 0.5], [0.05, 0.505], [0.092, 0.47], [0.115, 0.4], [0.12, 0], [0.115, -0.4], [0.092, -0.47], [0.05, -0.505], [0, -0.5]].map(([r, y]) => [r, y, 0]), { across: 16, rows: 14 }).rotateZ(Math.PI / 2), m = M(B.x, FLOOR + MAT + 0.1, B.head + 0.12); parts.push({ geometry: g, matrix: m, color: '#e9dcc0', kind: 'cloth' }); for (const s of [-1, 1]) parts.push({ geometry: new THREE.TorusGeometry(0.112, 0.012, 5, 16).rotateY(Math.PI / 2), matrix: m.clone().multiply(new THREE.Matrix4().makeTranslation(s * 0.42, 0, 0)), color: '#c98f35', kind: 'cloth' }); }
    // A jug of clay with a white band, and a pot of flowers on the boards by the wall.
    const pot = (list, x, y, z, k, hue, more = {}) => parts.push({ geometry: turned(list.map(([r, h]) => [r * k, h * k, 0]), { across: 16, rows: list.length + 3 }), matrix: M(x, y, z), color: hue, kind: 'clay', ...more }); pot([[0.055, 0.27], [0.068, 0.262], [0.05, 0.235], [0.06, 0.2], [0.125, 0.12], [0.115, 0.05], [0.06, 0], [0, 0]], 2.62, FLOOR, -4.5, 1.05, '#a4532f'); parts.push({ geometry: new THREE.TorusGeometry(0.119, 0.006, 4, 20).rotateX(Math.PI / 2), matrix: M(2.62, FLOOR + 0.158, -4.5), color: '#efe4cf', kind: 'clay' });
    const bush = (x, y, z, r, many, hues, own) => { for (let i = 0; i < many; i += 1) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / many), up = Math.sqrt(1 - q * q * 0.8), leaf = i % 2, s = r * (leaf ? 0.36 : 0.27); parts.push({ geometry: (leaf ? new THREE.IcosahedronGeometry(1, 0) : new THREE.OctahedronGeometry(1, 1)).scale(s, s * 0.72, s), matrix: M(x + Math.cos(a) * r * q, y + r * 0.75 * up + (leaf ? -0.012 : 0.012), z + Math.sin(a) * r * q * 0.8, i), color: leaf ? ['#3e6b2c', '#527f34'][i % 4 > 1 ? 1 : 0] : hues[Math.floor(some(i, own) * hues.length)], kind: 'fine' }); } };
    pot([[0.12, 0.2], [0.13, 0.195], [0.128, 0.165], [0.108, 0.16], [0.08, 0], [0, 0]], 3.02, FLOOR, -4.56, 1.1, '#b5613a'); bush(3.02, FLOOR + 0.24, -4.56, 0.2, 19, ['#d8486a', '#e8708a', '#c93655'], 211);
    parts.push({ geometry: softBox(0.62, 0.1, 0.13, 0.015, 1), matrix: M(WINDOW[0], WINDOW[1] - 0.4, WINDOW[2] + 0.1), color: '#7a4a2a', kind: 'wood' }); for (let k = -1; k <= 1; k += 1) bush(WINDOW[0] + k * 0.2, WINDOW[1] - 0.36, WINDOW[2] + 0.1, 0.1, 7, k ? ['#f0a72e', '#e98a22'] : ['#d8486a', '#e8708a'], 215 + k);
    this.body = finished(parts, { casts: false }); set.add(this.body);
    // The lantern: dark iron and four panes; the light inside is one round spot that grows.
    const L = this.lantern = new THREE.Group(), iron = '#3a3230', bits = [{ geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.36, 5), matrix: M(0, 0.32, 0), color: iron, kind: 'steel' }, { geometry: new THREE.TorusGeometry(0.03, 0.005, 5, 14), matrix: M(0, 0.155, 0), color: iron, kind: 'steel' }, { geometry: new THREE.ConeGeometry(0.1, 0.07, 4, 1).rotateY(Math.PI / 4), matrix: M(0, 0.105, 0), color: iron, kind: 'steel' }, { geometry: softBox(0.15, 0.022, 0.15, 0.006, 1), matrix: M(0, -0.095, 0), color: iron, kind: 'steel' }]; for (const a of [-1, 1]) for (const b of [-1, 1]) bits.push({ geometry: new THREE.BoxGeometry(0.012, 0.165, 0.012), matrix: M(a * 0.062, -0.01, b * 0.062), color: iron, kind: 'steel' }); this.frame = finished(bits, { casts: false }); this.glass = quiet(new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.155, 0.116), new THREE.MeshBasicMaterial({ color: '#8fa0a8', fog: false }))); this.glass.position.y = -0.01; L.add(this.frame, this.glass);
    this.spot = numbers(64, 64, (u, v) => { const r = Math.hypot(u * 2 - 1, v * 2 - 1), k = smooth(1 - r) ** 2; return [k, k, k, 1]; }); this.halo = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.spot, color: '#ff9a3c', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }))); this.halo.scale.setScalar(0.62); this.halo.renderOrder = 6; L.add(this.halo); L.position.set(LAMP[0], LAMP[1] + 0.5, LAMP[2]); for (const m of [this.frame, this.glass]) m.position.y -= 0.5; this.halo.position.set(0, -0.51, 0.09); L.rotation.y = 0.5; set.add(L);
  }
  /** `lamp`: how far the lantern glows. */
  show(lamp, clock, touch) {
    let sway = 0.012 * Math.sin(clock * 0.9), more = 0.4 * touch.warm('lantern'), dim = 0; touch.of('lantern', (n, t) => { sway += swing(t, 1.1, 0.8) * (n ? 0.3 : 0.18); if (n) dim = Math.max(dim, smooth(t / 0.2) * (1 - smooth((t - 1.1) / 0.8))); else more += smooth(t / 0.2) * (1 - smooth((t - 1.4) / 1.2)); }); const k = Math.max(0, lamp * (1 - 0.65 * dim) + more * 0.7), flick = 1 + 0.03 * Math.sin(clock * 7) + 0.02 * Math.sin(clock * 12.7); this.lit = k * flick;
    this.lantern.rotation.z = sway; const c = this.glass.material.color, q = smooth(k); c.setRGB(mix(0.24, 1.9, q), mix(0.27, 1.12, q), mix(0.29, 0.42, q)).multiplyScalar(k > 0 ? flick : 1); this.halo.material.opacity = 1; this.halo.material.color.setRGB(0.62, 0.32, 0.1).multiplyScalar(Math.min(1.5, k) * flick); this.halo.visible = k > 0.02; void TAU;
  }
  remove() { this.spot.dispose(); for (const m of [this.body, this.frame, this.glass, this.halo]) { m.geometry.dispose(); if (m === this.glass || m === this.halo) m.material.dispose(); m.removeFromParent(); } this.lantern.removeFromParent(); }
}
