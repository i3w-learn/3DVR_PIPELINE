/**
 * The paper wings of the boy who wants to fly ("Things that fly", tekri.js): three rows of cut paper feathers along each arm, from the shoulder to the wrist, so
 * that his hands are free. They hang from the arm, stream behind it when he beats his arms, and rustle in the wind. A strip worked out anew from where the arm is. Registers nothing.
 */
import { TAU, V, hex, mix, numbers, shady, smooth, some } from './tekri-stuff.js';

const N = 13, ROWS = 3, COL = 6, S = V(), D = V(), Q = V(), F = V(), T = V();
/** Cut paper: cream with a warm edge; marigold and teal tips. */
function sheet() { const C = ['#f8ecd0', '#f3d08a', '#e58a1c', '#b8331f'].map(hex); return numbers(128, 256, (u, v) => { const a = Math.abs(u - 0.5) * 2, w = v < 0.62 ? 0.94 : 0.94 * Math.sqrt(Math.max(0, 1 - ((v - 0.62) / 0.37) ** 2)), e = w - a, rib = Math.exp(-((a / 0.05) ** 2)); let c = C[0].map((q, i) => mix(q, C[1][i], v * 0.5)); if (v > 0.66) c = c.map((q, i) => mix(q, C[2][i], smooth((v - 0.66) / 0.03))); if (v > 0.84) c = c.map((q, i) => mix(q, C[3][i], smooth((v - 0.84) / 0.03))); const k = 0.95 + 0.06 * some(Math.floor(u * 90) + Math.floor(v * 180) * 97, 5) - 0.16 * rib - 0.12 * smooth(1 - e / 0.12); return [...c.map((q) => q * k), e > 0 ? 1 : 0]; }, { srgb: true }); }
export class Pankh {
  constructor(on) {
    this.map = sheet(); const n = 2 * ROWS * N, p = new Float32Array(n * COL * 3), uv = [], ix = []; for (let f = 0; f < n; f += 1) { for (let j = 0; j < COL / 2; j += 1) uv.push(0, j / (COL / 2 - 1), 1, j / (COL / 2 - 1)); for (let j = 0; j < COL / 2 - 1; j += 1) { const a = f * COL + j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * COL * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    this.mesh = shady(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: this.map, alphaTest: 0.5, roughness: 0.85, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, envMapIntensity: 0.3 })), true, false); this.mesh.frustumCulled = false; on.add(this.mesh); this.triangles = ix.length / 3;
  }
  /** `boy`: a Ladka whose arms are set; `fall`: how fast the hands go down (metres a second, left and right); `clock`, `wind`; `out` 0 to 1: how far the wings are spread. */
  show(boy, { fall = [0, 0], clock = 0, wind = 1 } = {}) {
    const P = this.mesh.geometry.getAttribute('position'), n3 = this.mesh.geometry.getAttribute('normal'), arms = boy.p.arms; let at = 0;
    for (const i of [0, 1]) {
      const A = arms[i], s = i ? -1 : 1; if (!A.wrist) return; const g = boy.p.grip(i), pts = [A.at, A.elbow, A.wrist, g].map((q) => q.clone()), L = pts.map((q, k) => (k ? q.distanceTo(pts[k - 1]) : 0)), all = L[1] + L[2] + L[3]; /* how far out the arm is held: then the feathers stand fanned, else they lie down along it */ const spread = smooth((Math.abs(g.x - A.at.x) / all - 0.25) / 0.5);
      for (let row = 0; row < ROWS; row += 1) for (let k = 0; k < N; k += 1) {
        const f = (k + 0.5 * (row % 2)) / (N - 1); let d = Math.min(0.86, 0.04 + f * 0.82) * all; if (d <= L[1]) S.lerpVectors(pts[0], pts[1], d / L[1]); else if (d <= L[1] + L[2]) S.lerpVectors(pts[1], pts[2], (d - L[1]) / L[2]); else S.lerpVectors(pts[2], pts[3], Math.min(1, (d - L[1] - L[2]) / L[3]));
        T.copy(pts[3]).sub(pts[0]).normalize(); /* down and a little back; the outer ones point outward */ const o = f * f * spread; D.set(s * mix(0.30, 0, spread) + s * (1 - spread) * 0.62 * (1 - f), -1, mix(-0.16, -0.30, spread)).addScaledVector(T, 0.95 * o); D.y += 0.55 * fall[i] * f; D.z -= 0.25 * Math.abs(fall[i]) * f; const flick = 0.05 * wind * Math.sin(clock * 5.1 + k * 0.9 + i * 2 + row); D.x += flick; D.z += flick * 0.7; D.normalize(); Q.copy(T).multiplyScalar(spread).addScaledVector(V(s, 0, 0.35), 1 - spread); Q.addScaledVector(D, -Q.dot(D)).normalize(); F.crossVectors(Q, D).multiplyScalar(s).normalize(); if (F.z < 0) F.negate();
        const long = [0.30, 0.20, 0.11][row] * mix(0.86, 1.28, smooth(f)) * mix(0.92, 1, spread), wide = mix(0.043, 0.030, spread) * mix(0.95, 1.1, f), lift = 0.004 + 0.007 * row + 0.010 * (1 - spread) * (1 - f); for (let j = 0; j < COL / 2; j += 1) { const v = j / (COL / 2 - 1), bend = 0.22 * v * v * long * (0.4 + fall[i] * 0.5); for (const q of [-1, 1]) { P.setXYZ(at, S.x + D.x * v * long + Q.x * q * wide + F.x * (lift - 0.02 * v) - 0 * bend, S.y + D.y * v * long + Q.y * q * wide + F.y * lift + bend * 0.6, S.z + D.z * v * long + Q.z * q * wide + F.z * (lift + 0.012 * (1 - v) + (q > 0 ? 0.004 : 0))); n3.setXYZ(at, F.x, F.y + 0.25, F.z); at += 1; } }
      }
    } P.needsUpdate = n3.needsUpdate = true;
  }
  remove() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.map.dispose(); this.mesh.removeFromParent(); }
}
export { TAU };
