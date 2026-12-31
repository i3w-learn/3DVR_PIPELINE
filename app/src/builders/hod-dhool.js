/** THE DUST the feet throw up in "First, second, third: the race" (hod.js): small soft clouds, gold in the low sun, that rise, widen and melt. One call. Registers nothing. */
import { dots, quiet, smooth, some, V } from './hod-stuff.js';

const MOST = 160;
/** How long a small cloud hangs in the light, seconds. */
export const LAST = 1.7;
export class Dhool {
  constructor(set) {
    const N = 64, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1, r = Math.hypot(x, y), a = Math.atan2(y, x), k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = 255 * smooth((1 - r * (1 + 0.14 * Math.sin(a * 3 + 1) + 0.10 * Math.sin(a * 5))) / 0.85) ** 1.5; } this.map = dots(d, N, N);
    const g = new THREE.PlaneGeometry(1, 1); this.thin = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1); g.setAttribute('thin', this.thin); const m = new THREE.MeshBasicMaterial({ map: this.map, color: '#ffcf8c', transparent: true, depthWrite: false, fog: false }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float thin; varying float vThin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvThin = thin;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThin;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vThin;'); }; m.customProgramCacheKey = () => 'hod-dust';
    this.mesh = quiet(new THREE.InstancedMesh(g, m, MOST)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; set.add(this.mesh); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion();
  }
  begin() { this.n = 0; }
  /** One small cloud: where it rose, how old it is (seconds), how big, how thick. */
  puff(x, y, z, age, size, much, own) { if (age < 0 || age > LAST || this.n >= MOST) return; const k = age / LAST, r = size * 1.9 * (0.40 + 1.25 * Math.sqrt(k) + 0.25 * some(own, 7)); this.M.compose(V(x + 0.08 * (some(own, 8) - 0.5), y + r * 0.26 + 0.75 * size * k, z + 0.03), this.Q.setFromAxisAngle(V(0, 0, 1), own * 2.4), V(r * 1.25, r, 1)); this.mesh.setMatrixAt(this.n, this.M); this.thin.array[this.n] = 1.0 * much * smooth(k / 0.06) * (1 - smooth(k)) ** 1.2; this.n += 1; }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.thin.needsUpdate = true; }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.map.dispose(); this.mesh.dispose(); this.mesh.removeFromParent(); }
}
