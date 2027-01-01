/**
 * How the dog of "The Greedy Dog" (puliya.js) is moved: a leg reaches for a place and
 * bends at its joints the way those joints bend, a neck and a head turn, the eyes look
 * at something.
 *
 * All sums are done in the space of the dog himself (his feet at 0, looking along +z),
 * so a pose is the same wherever he stands. Registers nothing.
 */
import { clamp, clamp01, some } from './puliya-stuff.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Quaternion(), E = new THREE.Euler();
/** A turn that takes `along` to be the first direction and `pole` as near the second as can be. */
const frame = (along, pole, out) => { X.copy(along).normalize(); Z.crossVectors(X, pole).normalize(); if (Z.lengthSq() < 0.5) Z.set(1, 0, 0); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); return out.setFromRotationMatrix(M); };

/** One leg: two long bones and a paw. `pole`: which way its middle joint points at rest (an elbow back, a knee forward). */
export class Limb {
  constructor(body, upper, lower, end, pole) {
    const { at, joint } = body, a = at[upper], b = at[lower], c = at[end]; Object.assign(this, { body, up: joint[upper], low: joint[lower], end: joint[end], reached: 1 }); const rest = new THREE.Vector3(...pole), v1 = new THREE.Vector3(...b.map((v, i) => v - a[i])), v2 = new THREE.Vector3(...c.map((v, i) => v - b[i]));
    this.l1 = v1.length(); this.l2 = v2.length(); this.f1 = frame(v1, rest, new THREE.Quaternion()).invert(); this.f2 = frame(v2, rest, new THREE.Quaternion()).invert(); this.q1 = new THREE.Quaternion(); this.q2 = new THREE.Quaternion();
  }
  /** The paw's joint goes to `to`, the middle joint points to `pole`; `turn`: how the paw itself is turned in the dog's space. */
  reach(to, pole, turn) {
    const { body, up, low, end, l1, l2, q1, q2 } = this; up.parent.updateWorldMatrix(true, false); N.copy(body.group.matrixWorld).invert().multiply(up.parent.matrixWorld); N.decompose(A, Q, S); A.copy(up.position).applyMatrix4(N); R.copy(Q).invert();
    B.copy(to).sub(A); const far = B.length(), most = (l1 + l2) * 0.9985, d = clamp(far, Math.abs(l1 - l2) * 1.05, most); this.reached = far / most; B.normalize(); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); C.copy(pole).addScaledVector(B, -pole.dot(B)).normalize();
    D.copy(B).multiplyScalar(x).addScaledVector(C, h); frame(D, pole, q1).multiply(this.f1); A.copy(B).multiplyScalar(d).sub(D); frame(A, pole, q2).multiply(this.f2);
    up.quaternion.copy(R).multiply(q1); low.quaternion.copy(q1).invert().multiply(q2); end.quaternion.copy(q2).invert().multiply(turn);
  }
}
/** Turns a joint so that in the dog's own space it is turned by [yaw, pitch (down is +), roll] away from how it was made, whatever the bones before it do. */
export function turnTo(body, name, [yaw, pitch, roll = 0], share = 1) {
  const j = body.joint[name]; j.parent.updateWorldMatrix(true, false); N.copy(body.group.matrixWorld).invert().multiply(j.parent.matrixWorld); N.decompose(A, Q, S); R.copy(Q).invert(); T.setFromEuler(E.set(pitch, yaw, roll, 'YXZ')); j.quaternion.identity().slerp(R.multiply(T), share); j.updateWorldMatrix(false, false);
}
/** The eyes look at a place in the room. `eyes`: [{ eye }]; `most`: how far a ball can turn. */
export function gaze(eyes, spot, most = 0.36) {
  for (const { u, mesh } of eyes) { mesh.updateWorldMatrix(true, false); A.copy(spot); mesh.worldToLocal(A).normalize(); if (A.z < 0.05) { A.z = 0.05; A.normalize(); } const r = Math.hypot(A.x, A.y), k = r > most ? most / r : 1; u.look.value.set((A.x * k) / 0.36, (A.y * k) / 0.36); }
}
/** A blink now and then: 0 open to 1 shut, a tenth of a second long; `own` makes each animal blink at its own times. */
export function blinks(T0, own) { const n = Math.floor(T0 / 3.1), at = n * 3.1 + 0.4 + 2.1 * some(n, own), t = T0 - at; return t > 0 && t < 0.15 ? clamp01(Math.min(t, 0.15 - t) / 0.045) : 0; }
