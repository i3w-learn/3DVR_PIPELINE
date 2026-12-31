/**
 * How the animals of the farm yard (basera-oont.js) are moved: a leg of four parts reaches for a place on the ground and bends the way
 * a hoofed leg bends, a neck and a head turn, the eyes look at something.
 *
 * All sums are done in the room of the animal itself (its feet at 0, looking along +z), so a pose is the same wherever it stands.
 * Registers nothing.
 */
import { clamp01, some } from './basera-oont-stuff.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Quaternion(), E = new THREE.Euler(), F = new THREE.Vector3(), K = new THREE.Vector3(), QS = new THREE.Quaternion(), QH = new THREE.Quaternion();
/** A turn that takes `along` to be the first direction and `hinge` (across the leg, so never along it) as near the third as can be: the skin of a thigh cannot flip. */
const frame = (along, hinge, out) => { X.copy(along).normalize(); Z.copy(hinge).addScaledVector(X, -hinge.dot(X)).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); return out.setFromRotationMatrix(M); };

/**
 * One leg: two long bones above, a cannon bone and a hoof below. The hoof goes where it is told; the cannon follows the lean of the
 * whole leg and folds back by itself; the two bones above find their bend (`pole`: an elbow points back, a stifle forward and out).
 */
export class Leg {
  constructor(body, front, n, sprawl = false) { // sprawl: a lizard's, out to the side, its knee up
    const { at, joint } = body, names = front ? ['arm', 'fore', 'shinF', 'hoofF'] : ['thigh', 'shank', 'shinH', 'hoofH'], [a, b, c, d] = names.map((q) => at[`${q}${n}`]), s = n === 'L' ? 1 : -1; Object.assign(this, { body, front, s, joints: names.map((q) => joint[`${q}${n}`]), home: [d[0], 0, d[2]], high: d[1] });
    this.pole = (sprawl ? new THREE.Vector3(0.25 * s, 1, front ? -0.35 : 0.35) : new THREE.Vector3(front ? 0.10 * s : 0.30 * s, 0, front ? -1 : 1)).normalize(); this.side0 = sprawl ? Math.atan2(a[0] - d[0], a[1] - d[1]) * 0.5 : 0; const v1 = new THREE.Vector3(...b.map((v, i) => v - a[i])), v2 = new THREE.Vector3(...c.map((v, i) => v - b[i])); this.l1 = v1.length(); this.l2 = v2.length(); const b0 = v1.clone().add(v2).normalize(), c0 = this.pole.clone().addScaledVector(b0, -this.pole.dot(b0)).normalize(), hinge = this.hinge = new THREE.Vector3().crossVectors(b0, c0); this.f1 = frame(v1, hinge, new THREE.Quaternion()).invert(); this.f2 = frame(v2, hinge, new THREE.Quaternion()).invert();
    this.shin = new THREE.Vector3(...c.map((v, i) => v - d[i])); this.lean0 = Math.atan2(a[2] - d[2], a[1] - d[1]); this.gain = front ? 0.92 : 0.72; this.q1 = new THREE.Quaternion(); this.q2 = new THREE.Quaternion();
  }
  /** `place`: [across, up, ahead, fold (how far the cannon folds back), toe (how far the heel comes up)]. */
  reach([x, y, z, fold = 0, toe = 0]) {
    const { body, joints: [up, low, shin, hoof], l1, l2, q1, q2, pole } = this; up.parent.updateWorldMatrix(true, false); N.copy(body.group.matrixWorld).invert().multiply(up.parent.matrixWorld); N.decompose(A, Q, S); A.copy(up.position).applyMatrix4(N); R.copy(Q).invert();
    F.set(x, y + this.high * Math.cos(toe), z + this.high * Math.sin(toe) - 0.4 * this.high * Math.sin(Math.max(0, toe))); const lean = Math.atan2(A.z - F.z, A.y - F.y) - this.lean0, tilt = lean * this.gain + fold, side = Math.atan2(A.x - F.x, A.y - F.y) * 0.5 - this.side0; QS.setFromEuler(E.set(tilt, 0, -side * 0.6, 'XYZ')); K.copy(this.shin).applyQuaternion(QS).add(F);
    B.copy(K).sub(A); const far = B.length(), most = (l1 + l2) * 0.9992, ease = most * 0.035, d = far > most - ease ? most - ease * Math.exp((most - ease - far) / ease) : Math.max(far, Math.abs(l1 - l2) * 1.05); /* nearly straight: it stretches more and more slowly, so no knee snaps */ this.over = far / most; B.normalize(); const h0 = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - h0 * h0)); C.copy(pole).addScaledVector(B, -pole.dot(B)).normalize();
    this.hinge.crossVectors(B, C); D.copy(B).multiplyScalar(h0).addScaledVector(C, h); frame(D, this.hinge, q1).multiply(this.f1); A.copy(B).multiplyScalar(d).sub(D); frame(A, this.hinge, q2).multiply(this.f2);
    up.quaternion.copy(R).multiply(q1); low.quaternion.copy(q1).invert().multiply(q2); shin.quaternion.copy(q2).invert().multiply(QS); QH.setFromEuler(E.set(toe, 0, 0)); hoof.quaternion.copy(QS).invert().multiply(QH);
  }
}
/** Turns a joint so that in the animal's own room it is turned by [yaw, pitch (down is +), roll] away from how it was made, whatever the bones before it do. */
export function turnTo(body, name, [yaw, pitch, roll = 0], share = 1) {
  const j = body.joint[name]; j.parent.updateWorldMatrix(true, false); N.copy(body.group.matrixWorld).invert().multiply(j.parent.matrixWorld); N.decompose(A, Q, S); R.copy(Q).invert(); T.setFromEuler(E.set(pitch, yaw, roll, 'YXZ')); j.quaternion.identity().slerp(R.multiply(T), share); j.updateWorldMatrix(false, false);
}
/** The eyes look at a place in the room. `most`: how far a ball can turn. */
export function gaze(eyes, spot, most = 0.62) { for (const { u, at } of eyes) { at.updateWorldMatrix(true, false); A.copy(spot); at.worldToLocal(A).normalize(); if (A.z < 0.05) { A.z = 0.05; A.normalize(); } const r = Math.hypot(A.x, A.y), k = r > most ? most / r : 1; u.look.value.set(A.x * k, A.y * k * 0.8); } }
/** A blink now and then: 0 open to 1 shut, a tenth of a second long; `own` makes each animal blink at its own times. */
export function blinks(T0, own) { const n = Math.floor(T0 / 3.3), at = n * 3.3 + 0.4 + 2.2 * some(n, own), t = T0 - at; return t > 0 && t < 0.17 ? clamp01(Math.min(t, 0.17 - t) / 0.05) : 0; }
