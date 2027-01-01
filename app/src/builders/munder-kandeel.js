/**
 * The paper lamps that go up into the night at the end of "Anusvar and Chandrabindu" (munder.js): left and right of the wall only, far from the two marks and every word, so that no
 * point of light can be taken for one. One drawing. Registers nothing.
 */
import { clamp01, mix, quiet, smooth, some } from './munder-stuff.js';

const N = 16;
export class Kandeel {
  constructor(on) {
    const pts = [[0.0, -0.5], [0.30, -0.5], [0.36, -0.2], [0.40, 0.2], [0.34, 0.44], [0.16, 0.54], [0, 0.56]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(pts, 14), p = g.getAttribute('position'), c = new Float32Array(p.count * 3), low = new THREE.Color('#ffce6e'), high = new THREE.Color('#d8602a'), q = new THREE.Color(); for (let i = 0; i < p.count; i += 1) { q.copy(low).lerp(high, smooth((p.getY(i) + 0.5) / 1.0)); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.mesh = quiet(new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }), N)); this.mesh.frustumCulled = false; this.mesh.visible = false; on.add(this.mesh); this.at = []; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.V = new THREE.Vector3(); this.K = new THREE.Vector3();
  }
  /** `t`: the seconds of the last step; nothing in the others. */
  show(t) {
    this.at = []; this.mesh.visible = t !== undefined; if (!this.mesh.visible) return; for (let i = 0; i < N; i += 1) { const s = i % 2 ? 1 : -1, far = mix(7, 15, some(i, 2)), k = clamp01((t - 0.2 - some(i, 3) * 2.6) / 9), x = s * far * mix(0.86, 1.30, some(i, 4)) + 0.35 * Math.sin(t * 0.5 + i), y = mix(-0.6, 1.0 + far * mix(0.42, 0.80, some(i, 5)), 1 - (1 - k) ** 1.6), size = 0.52; this.at.push([x, y, -far, size, k]); this.M.compose(this.V.set(x, y, -far), this.Q.setFromAxisAngle(this.K.set(0, 0, 1), 0.08 * Math.sin(t * 0.8 + i * 2)), this.K.set(size, size, size)); this.mesh.setMatrixAt(i, this.M); } this.mesh.instanceMatrix.needsUpdate = true;
  }
  glow(put) { for (const [x, y, z, s, k] of this.at) if (k > 0) put([x, y, z - 0.1], s * 3.4, [1, 0.58, 0.24, 0.34]); }
}
