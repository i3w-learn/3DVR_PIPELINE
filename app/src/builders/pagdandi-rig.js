/**
 * How the animals of "The Hare and the Tortoise" (pagdandi.js) are moved: a leg or
 * an arm reaches for a place and bends at its joint the way that joint bends, a head
 * and its eyes turn to what they look at.
 *
 * All sums are done in the space of the animal itself (its feet at 0, looking along
 * +z), so a pose is the same wherever it stands. Registers nothing.
 */
import { clamp, clamp01, mix } from './pagdandi-stuff.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
/** A turn that takes `along` to be the first direction and `pole` as near the second as can be. */
const frame = (along, pole, out) => { X.copy(along).normalize(); Z.crossVectors(X, pole).normalize(); if (Z.lengthSq() < 0.5) Z.set(1, 0, 0); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); return out.setFromRotationMatrix(M); };

/** One limb of two bones and an end. `pole`: which way its joint bends when at rest. */
export class Limb {
  constructor(body, upper, lower, end, tip, pole) { const { at, joint } = body; Object.assign(this, { body, up: joint[upper], low: joint[lower], end: joint[end], a: at[upper], b: at[lower], c: at[end], rest: new THREE.Vector3(...pole) }); this.v1 = new THREE.Vector3(...this.b.map((v, i) => v - this.a[i])); this.v2 = new THREE.Vector3(...this.c.map((v, i) => v - this.b[i])); this.l1 = this.v1.length(); this.l2 = this.v2.length(); this.f1 = frame(this.v1, this.rest, new THREE.Quaternion()).invert(); this.f2 = frame(this.v2, this.rest, new THREE.Quaternion()).invert(); this.q1 = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.reached = 1; }
  /** The end's joint goes to `to`, the middle joint points to `pole`; `turn`: how the end itself is turned in the animal's space (or, `loose`, against the lower bone). */
  reach(to, pole, turn = null, loose = false) {
    const { body, up, low, end, l1, l2 } = this; up.parent.updateWorldMatrix(true, false); N.copy(body.group.matrixWorld).invert().multiply(up.parent.matrixWorld); N.decompose(A, Q, S); A.copy(up.position).applyMatrix4(N); R.copy(Q).invert();
    B.copy(to).sub(A); const far = B.length(), most = (l1 + l2) * 0.998 * S.x, d = clamp(far, Math.abs(l1 - l2) * 1.05 * S.x, most); this.reached = far > most ? most / far : 1; B.normalize(); const a = l1 * S.x, b = l2 * S.x, x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)); C.copy(pole).addScaledVector(B, -C.copy(pole).dot(B)); C.copy(pole).addScaledVector(B, -pole.dot(B)).normalize();
    D.copy(B).multiplyScalar(x).addScaledVector(C, h); /* D: from the first joint to the middle one */ const q1 = this.q1, q2 = this.q2; frame(D, pole, q1).multiply(this.f1); A.copy(B).multiplyScalar(d).sub(D); frame(A, pole, q2).multiply(this.f2);
    up.quaternion.copy(R).multiply(q1); low.quaternion.copy(q1).invert().multiply(q2); if (turn) { if (loose) end.quaternion.copy(turn); else end.quaternion.copy(q2).invert().multiply(turn); } else end.quaternion.identity();
  }
}
/** Turns a head: `yaw`, `pitch` (down is +), `roll` counted in the animal's own space, whatever its back does; the neck takes its share. */
export function headTo(body, neck, head, [yaw, pitch, roll], share = 0.45) {
  const n = body.joint[neck], h = body.joint[head]; n.parent.updateWorldMatrix(true, false); N.copy(body.group.matrixWorld).invert().multiply(n.parent.matrixWorld); N.decompose(A, Q, S); R.copy(Q).invert(); const want = new THREE.Quaternion().setFromEuler(E.set(pitch, yaw, roll, 'YXZ')); n.quaternion.identity().slerp(R.multiply(want), share); h.quaternion.copy(Q.multiply(n.quaternion)).invert().multiply(want);
}
/** The eyes look at a place in the room of the animal's set. `eyes`: [{ eye, out }] with `out` how each ball is turned in the head. */
export function gaze(eyes, spot, most = 0.62) {
  for (const { eye } of eyes) { eye.mesh.updateWorldMatrix(true, false); A.copy(spot); eye.mesh.worldToLocal(A).normalize(); if (A.z < 0.05) { A.z = 0.05; A.normalize(); } const r = Math.hypot(A.x, A.y), k = r > most ? most / r : 1; eye.u.look.value.set((A.x * k) / 0.36, (A.y * k) / 0.36); }
}
/** How far to turn a head at [x, y, z] of an animal that stands turned by `turn`, to face a place; not more than a neck can. */
export function towards([x, y, z], turn, [a, b, c], most = 0.62, down = 0.5) { const dx = a - x, dy = b - y, dz = c - z, yaw = Math.atan2(dx, dz) - turn, w = Math.atan2(Math.sin(yaw), Math.cos(yaw)); return [clamp(w, -most, most), clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -down, down), 0]; }
/** A blink now and then: 0 open to 1 shut, a tenth of a second long; `own` makes each animal blink at its own times. */
export function blinks(T, own) { const n = Math.floor(T / 3.1), at = n * 3.1 + 0.4 + 2.1 * Math.abs(Math.sin(n * 12.9898 + own * 78.2)), t = T - at; return t > 0 && t < 0.15 ? clamp01(Math.min(t, 0.15 - t) / 0.045) : 0; }
export { mix };
