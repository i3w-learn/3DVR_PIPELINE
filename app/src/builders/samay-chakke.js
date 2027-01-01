/**
 * The wheels behind the opening under the dial of "What time is it? O'clock" (samay.js), and its pendulum. It is the real train
 * between the two hands: the small wheel with the blue eye turns with the LONG hand; it drives a great wheel of four times its
 * teeth; on that one's axle sits a small wheel that drives the wheel with the red eye, of three times its teeth. Four times
 * three is twelve: the red eye turns with the SHORT hand, and the same way round. Registers nothing.
 */
import { BLUE, BRASS, RED, merge, turned } from './samay-dial.js';
import { cut, front } from './samay-mistri.js';
import { TAU, shady } from './samay-stuff.js';

const TOOTH = 0.0172;
/** A wheel of `n` teeth with `spokes`; its size follows from its teeth, so any two of these fit into each other. */
function wheel(n, spokes, deep) {
  const r = (n * TOOTH) / 2, out = r + TOOTH * 0.46, low = r - TOOTH * 0.58, s = new THREE.Shape(), pitch = TAU / n; for (let i = 0; i < n; i += 1) for (const [k, q] of [[-0.29, low], [-0.15, out], [0.15, out], [0.29, low]]) { const a = (i + k) * pitch, x = Math.sin(a) * q, y = Math.cos(a) * q; if (i === 0 && k === -0.29) s.moveTo(x, y); else s.lineTo(x, y); }
  const inner = low - r * 0.13, hub = Math.max(0.026, r * 0.2); if (spokes) for (let i = 0; i < spokes; i += 1) { const h = new THREE.Path(), a0 = (i / spokes) * TAU, w = TAU / spokes, g = 0.016; const pt = (q, a) => [Math.sin(a) * q, Math.cos(a) * q], n2 = 7; for (let j = 0; j <= n2; j += 1) { const e = g / inner, a = a0 + e + ((w - 2 * e) * j) / n2, [x, y] = pt(inner, a); if (j) h.lineTo(x, y); else h.moveTo(x, y); } for (let j = n2; j >= 0; j -= 1) { const e = Math.min(g / hub, w * 0.4), a = a0 + e + ((w - 2 * e) * j) / n2, [x, y] = pt(hub, a); h.lineTo(x, y); } h.closePath(); s.holes.push(h); }
  return { r, geometry: front(cut(s, deep, 0.003, 4)) };
}
export class Wheels {
  /** `on`: the group of the tower; the middle of the opening is its 0. */
  constructor(on) {
    const g = this.group = new THREE.Group(); on.add(g); this.brass = new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.32, metalness: 0.88, envMapIntensity: 2.2, shadowSide: THREE.DoubleSide }); this.dark = new THREE.MeshStandardMaterial({ color: '#b8752f', roughness: 0.36, metalness: 0.85, envMapIntensity: 2.0, shadowSide: THREE.DoubleSide }); this.red = new THREE.MeshPhysicalMaterial({ color: RED, roughness: 0.3, clearcoat: 0.5 }); this.blue = new THREE.MeshPhysicalMaterial({ color: BLUE, roughness: 0.3, clearcoat: 0.5 });
    const one = (parts, x, y, z) => { const w = new THREE.Group(); w.position.set(x, y, z); for (const [geometry, m, dz = 0] of parts) { const mesh = shady(new THREE.Mesh(geometry, m), false, true); mesh.position.z = dz; w.add(mesh); } g.add(w); return w; }, eye = (r) => turned([[0.0001, 0.016], [r * 0.6, 0.014], [r * 0.95, 0.007], [r, 0]], 24);
    const a = wheel(12, 0, 0.034), b = wheel(48, 6, 0.02), c = wheel(12, 0, 0.034), d = wheel(36, 5, 0.022); this.count = { a: 12, b: 48, c: 12, d: 36 };
    /* where the axles are: each pair as far apart as its two sizes ask */ const A = [-0.47, 0.045], lean1 = 0.25, B = [A[0] + (a.r + b.r) * Math.cos(-lean1), A[1] + (a.r + b.r) * Math.sin(-lean1)], lean2 = 0.3, D = [B[0] + (c.r + d.r) * Math.cos(lean2), B[1] + (c.r + d.r) * Math.sin(lean2)];
    this.a = one([[a.geometry, this.brass], [eye(0.052), this.blue, 0.034]], A[0], A[1], 0.0); this.b = one([[b.geometry, this.dark], [c.geometry, this.brass, 0.022], [eye(0.028), this.dark, 0.056]], B[0], B[1], 0.004); this.d = one([[d.geometry, this.brass], [eye(0.060), this.red, 0.022]], D[0], D[1], 0.034);
    /* how each must be turned so that tooth meets gap */ const meet = (x, n1, y, n2) => { const a = Math.atan2(y[0] - x[0], y[1] - x[1]); return ((a + Math.PI) / (TAU / n2) + a / (TAU / n1) + 0.5) * (TAU / n2); }; this.off = { b: meet(A, 12, B, 48), d: meet(B, 12, D, 36) };
    /* the pendulum, at the left, before the wall behind */ const p = this.pendulum = new THREE.Group(); p.position.set(-0.655, 0.42, -0.02); const rod = new THREE.CylinderGeometry(0.0062, 0.0062, 0.46, 8); rod.translate(0, -0.23, 0); const bob = turned([[0.0001, 0.02], [0.035, 0.018], [0.058, 0.010], [0.064, 0], [0.058, -0.010], [0.0001, -0.02]], 32); bob.translate(0, -0.48, 0); const both = merge([rod.toNonIndexed(), bob.toNonIndexed()]); rod.dispose(); p.add(shady(new THREE.Mesh(both, this.brass), false, true)); g.add(p);
  }
  /** `H`: the hour with what a touch adds; `beat`: seconds, for the pendulum. */
  show(H, beat, kick = 0) { const turns = -H * TAU; /* counted through, so that nothing jumps at the full hour */ this.a.rotation.z = turns; this.b.rotation.z = -turns * (this.count.a / this.count.b) - this.off.b; this.d.rotation.z = -this.b.rotation.z * (this.count.c / this.count.d) - this.off.d; this.pendulum.rotation.z = (0.13 + 0.12 * kick) * Math.sin(beat * Math.PI); }
}
