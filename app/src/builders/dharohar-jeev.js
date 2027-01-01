/**
 * What lives and stirs by itself in the places of "Monuments of India" (dharohar.js), cheap to draw: pigeons and parrots
 * that sit, peck, fly up and come back. (jeev: living thing.) Registers nothing.
 */
import { Chunai, PLAIN, of } from './dharohar-pathar.js';
import { TAU, clamp01, mix, shady, smooth, some } from './dharohar-stuff.js';

/** An egg between two ends: the soft shapes animals are made of. */
const egg = (b, [x, y, z], [w, h, d], s, turn = [0, 0, 0], [rows, cols] = [9, 14]) => b.at([x, y, z], turn, () => b.sheet(rows, cols, (u, v) => { const a = v * TAU, q = Math.PI * mix(0.02, 0.98, u); return [Math.sin(a) * Math.sin(q) * w, -Math.cos(q) * h, -Math.cos(a) * Math.sin(q) * d]; }, s, { ao: (u) => 0.62 + 0.38 * u }));
/** Pigeons: `n` of them on the ground, they peck and walk a little; `up` 0 on the ground, 1 high in the air on their round. */
export class Kabutar {
  constructor(on, stuff, n = 6, hues = ['#7f8c9a', '#a9b3bd', '#3f6a62', '#55606c', '#d8a060']) {
    const b = new Chunai(), GREY = of(hues[0], PLAIN, 0.8), PALE = of(hues[1], PLAIN, 0.8), NECK = of(hues[2], PLAIN, 0.5); egg(b, [0, 0.085, 0], [0.045, 0.048, 0.095], GREY, [-0.25, 0, 0], [6, 8]); egg(b, [0, 0.135, 0.07], [0.026, 0.042, 0.028], NECK, [0.35, 0, 0], [5, 7]); egg(b, [0, 0.175, 0.088], [0.022, 0.022, 0.027], GREY, [0, 0, 0], [5, 7]); b.box(0, 0.168, 0.12, 0.008, 0.008, 0.02, of(hues[4], PLAIN), {}); b.at([0, 0.075, -0.1], [-0.2, 0, 0], () => b.box(0, 0, hues[5] ? -0.08 : -0.03, hues[5] ? 0.028 : 0.045, 0.01, hues[5] ? 0.2 : 0.09, of(hues[3], PLAIN), {})); for (const s of [-1, 1]) b.box(s * 0.017, 0, 0.0, 0.006, 0.05, 0.006, of('#c0563a', PLAIN), {});
    const w = new Chunai(); w.sheet(2, 5, (u, v) => [0.15 * v, 0.012 * Math.sin(v * 3), (u - 0.5) * 0.09 * (1 - 0.55 * v) - 0.02 * v], PALE, { both: true }); const body = b.geometry(), wing = w.geometry(); this.n = n; const many = (g, k) => { const m = shady(new THREE.InstancedMesh(g, stuff, k), false, true); m.frustumCulled = false; on.add(m); return m; }; this.body = many(body, n); this.wing = many(wing, n * 2); this.M = new THREE.Matrix4(); this.R = new THREE.Matrix4(); this.S = new THREE.Matrix4().makeScale(-1, 1, 1); this.k = new THREE.Vector3(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
  }
  /** Round the place [x, z] of the ground; `t` the clock; `up` 0 to 1, `far` seconds in the air. */
  show(on, [x, z], t, up = 0, far = 0, y0 = 0, size = 1) {
    this.body.visible = this.wing.visible = on; if (!on) return; for (let i = 0; i < this.n; i += 1) { const a = some(i, 91) * TAU, r = 0.25 + 0.65 * some(i, 92), late = clamp01(up * 1.35 - 0.35 * some(i, 93)), k = smooth(late), turn = a + far * 1.15 + i * 0.1, R = mix(r, 2.6 + 0.9 * some(i, 94), k), peck = (1 - k) * Math.max(0, Math.sin(t * (1.3 + some(i, 95)) + i * 2)) ** 6, px = x + Math.cos(turn) * R + 0.06 * (1 - k) * Math.sin(t * 0.7 + i), pz = z + Math.sin(turn) * R * 0.75 - 1.6 * k, py = k * (2.3 + 1.1 * some(i, 96)) + 0.12 * k * Math.sin(t * 5 + i), yaw = k > 0.02 ? mix(a * 3, -turn, Math.min(1, k * 4)) : a * 3; this.e.set(0.75 * peck - 0.2 * k, yaw, 0.35 * k); this.R.makeRotationFromEuler(this.e).scale(this.k.setScalar(size)).setPosition(x + (px - x) * size, y0 + py * size, z + (pz - z) * size); this.body.setMatrixAt(i, this.R); const flap = k > 0.01 ? 0.15 + 0.95 * Math.sin(t * 21 + i * 1.7) : 0; for (const s of [0, 1]) { const f = k > 0.01 ? flap : -1.25; this.M.makeRotationZ(f).setPosition(0.035, 0.1, 0.02); if (k <= 0.01) this.M.scale(new THREE.Vector3(0.62, 1, 1)); if (s) this.M.premultiply(this.S); this.M.premultiply(this.R); this.wing.setMatrixAt(i * 2 + s, this.M); } } this.body.instanceMatrix.needsUpdate = this.wing.instanceMatrix.needsUpdate = true;
  }
  remove() { this.body.geometry.dispose(); this.wing.geometry.dispose(); this.body.dispose(); this.wing.dispose(); }
}
