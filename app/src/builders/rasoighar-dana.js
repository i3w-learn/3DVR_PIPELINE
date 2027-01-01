/**
 * Grains that fall in "Things in our kitchen" (rasoighar.js): dry rice and dry lentils out of a small bowl into the cooker. Where each grain is comes from the
 * second alone. Registers nothing.
 */
import { TAU, clamp01, mix, shady, some } from './rasoighar-stuff.js';

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export class Dana {
  /** `long`: how much longer than wide a grain is; `size` half its width in metres. */
  constructor(on, { hue, many = 90, size = 0.0017, long = 2.2 }) { this.many = many; this.size = size; this.long = long; const g = new THREE.SphereGeometry(1, 5, 3); this.mesh = shady(new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: hue, roughness: 0.55 }), many), false, false); this.mesh.frustumCulled = false; this.o = new THREE.Object3D(); on.add(this.mesh); this.mesh.visible = false; }
  /** `s`: seconds since the first grain left the lip `from`; they end at `to`; `span`: how long it pours. */
  show(s, from, to, span = 0.72, wide = 0.012) {
    const drop = Math.sqrt((2 * Math.max(0.02, from[1] - to[1])) / 9.8), on = s > 0 && s < span + drop + 0.05; this.mesh.visible = on; if (!on) return; const { o } = this;
    for (let i = 0; i < this.many; i += 1) { const t = s - (i / this.many) * span - 0.02 * some(i, 3), k = t / drop; if (k <= 0 || k >= 1) { this.mesh.setMatrixAt(i, ZERO); continue; } const a = some(i, 1) * TAU, r = wide * Math.sqrt(some(i, 2)) * (0.5 + 0.6 * k), go = clamp01(k); o.position.set(mix(from[0], to[0], go) + Math.sin(a) * r, from[1] - 4.9 * t * t, mix(from[2], to[2], go) + Math.cos(a) * r); o.rotation.set(a + t * 14, a * 3, t * 9 + i); o.scale.set(this.size, this.size, this.size * this.long); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); } this.mesh.instanceMatrix.needsUpdate = true;
  }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
