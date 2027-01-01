/**
 * The sparrow on the sill of the garden window in "Things in our kitchen" (rasoighar.js): a small round bird that hops, looks about and opens its wings.
 * Plain round shapes with painted feather bands, seen from two metres. Registers nothing.
 */
import { TAU, clamp01, mix, shady, smooth } from './rasoighar-stuff.js';

const C = (h) => new THREE.Color(h), BACK = C('#8a5a34'), DARK = C('#3a2618'), BELLY = C('#e6d8c0'), CAP = C('#7a6a5c'), CHEEK = C('#efe6d4'), BILL = C('#2c2420');
/** A round body: `hue(x, y, z)` in a ball of radius 1. */
function ball(size, at, hue, turn = 0, n = 12) { const g = new THREE.SphereGeometry(1, n, Math.round(n * 0.7)), p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 1) { const h = hue(p.getX(i), p.getY(i), p.getZ(i)); c.set([h.r, h.g, h.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.scale(...size); g.rotateX(turn); g.translate(...at); return g; }
const blendOf = (a, b, k) => a.clone().lerp(b, smooth(k));
function joined(list) { const P = [], N = [], K = [], I = []; for (const g of list) { const off = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); K.push(...g.attributes.color.array); for (const i of g.index.array) I.push(i + off); g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; }

export class Chidiya {
  constructor(on) {
    this.stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }); this.group = new THREE.Group(); this.body = new THREE.Group(); this.head = new THREE.Group(); this.group.add(this.body); this.body.add(this.head); this.head.position.set(0, 0.076, 0.024); on.add(this.group); const add = (to, ...g) => { const m = shady(new THREE.Mesh(joined(g), this.stuff), false, true); to.add(m); return m; };
    add(this.body, ball([0.030, 0.029, 0.044], [0, 0.043, 0], (x, y, z) => blendOf(BELLY, BACK, (y + 0.15) / 0.5).multiplyScalar(0.9 + 0.1 * Math.sin(z * 14)), -0.32), ball([0.011, 0.0045, 0.034], [0, 0.036, -0.062], (x, y) => (y > 0 ? BACK : DARK).clone(), 0.2, 10), ...[-1, 1].map((s) => ball([0.0022, 0.012, 0.0022], [s * 0.010, 0.012, 0.004], () => C('#a0755a'), 0, 6)), ...[-1, 1].map((s) => ball([0.0055, 0.0018, 0.010], [s * 0.010, 0.0018, 0.008], () => C('#a0755a'), 0, 6)));
    add(this.head, ball([0.0205, 0.0195, 0.0205], [0, 0, 0], (x, y, z) => { let c = blendOf(CHEEK, CAP, (y - 0.12) / 0.25); if (Math.abs(x) > 0.3 && y > -0.1 && z < 0.55) c = blendOf(c, BACK, (0.55 - z) / 0.5); if (y < -0.05 && z > 0.5) c = blendOf(c, DARK, (-y - 0.05) / 0.3); return c; }), ball([0.0048, 0.0042, 0.0085], [0, -0.0025, 0.0225], () => BILL, 0.1, 8), ...[-1, 1].map((s) => ball([0.0036, 0.0036, 0.0036], [s * 0.0158, 0.0035, 0.0112], () => C('#120c08'), 0, 8)), ...[-1, 1].map((s) => ball([0.0011, 0.0011, 0.0011], [s * 0.0178, 0.0052, 0.0135], () => C('#ffffff'), 0, 6)));
    this.wings = [1, -1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.024, 0.055, 0.012); add(w, ball([0.006, 0.0185, 0.036], [s * 0.004, -0.010, -0.018], (x, y, z) => blendOf(BACK, DARK, 0.5 + 0.5 * Math.sin(z * 9 + y * 5)), -0.2, 12)); this.body.add(w); return w; });
  }
  /** [x, y, z, turn, bow, flap, head's turn] */
  show([x, y, z, yaw, bow = 0, flap = 0, look = 0], clock) { this.group.position.set(x, y, z); this.group.rotation.y = yaw; this.body.rotation.x = bow; this.head.rotation.set(-bow * 0.4, look, 0); const k = clamp01(flap), beat = Math.sin(clock * 38); this.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * k * (1.0 + 0.75 * beat); w.scale.set(1, mix(1, 1.5, k), mix(1, 1.15, k)); }); }
  remove() { this.group.traverse((o) => o.geometry?.dispose()); this.stuff.dispose(); }
}
/** What it does by itself: every few seconds a hop, the head turned here and there, a peck. */
export function idles(home, t) { const beat = t / 2.3, n = Math.floor(beat), k = clamp01((beat - n) * 2.3 / 0.28), at = (m) => Math.sin(m * 2.4 + 0.7), hop = n % 3 === 1 ? Math.sin(Math.PI * k) : 0, side = (m) => 0.035 * (m % 6 < 3 ? 0 : 1), hx = mix(side(n - 1), side(n), n % 3 === 0 ? k : 1), q = t * 1.6, m = Math.floor(q), f = smooth((q - m) / 0.2); return [home[0] + hx, home[1] + 0.012 * hop, home[2], 0.35 + 0.5 * at(Math.floor(n / 3)), 0.9 * Math.max(0, Math.sin(t * 0.9 + 2)) ** 16, 0.25 * hop, 0.7 * mix(at(m - 1), at(m), f)]; }
void TAU;
