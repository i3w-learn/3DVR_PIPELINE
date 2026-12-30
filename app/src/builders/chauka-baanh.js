/**
 * Arms that go ROUND somebody. In the hug her arms lie along a soft line over her own
 * front and round him, which an arm of two straight pieces cannot do. Each arm is laid
 * out of the pose it is in (`k` 0) into that line (`k` 1), so nothing jumps; the plain
 * arm rests inside her body meanwhile, and hand and bangles go with the line's end.
 */
import { mix, smooth } from './sawan-stuff.js';
import { owned } from './chauka-spud.js';

const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), D = V(), N = V(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), M = new THREE.Matrix4(), DOWN = new THREE.Vector3(0, -1, 0);
const ALONG = 26, ROUND = 9;

export class Arms {
  /** `who`: a Spud; it wears one tube for each arm, of its own skin. */
  constructor(who) {
    this.who = who; const index = []; for (let i = 0; i < ALONG; i += 1) for (let j = 0; j < ROUND; j += 1) { const a = i * (ROUND + 1) + j, b = a + ROUND + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
    this.tubes = who.arms.map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ALONG + 1) * (ROUND + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((ALONG + 1) * (ROUND + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(index); const m = new THREE.Mesh(owned(g), who.limbStuff); m.frustumCulled = false; m.visible = false; m.userData = { castShadow: true, receiveShadow: true }; who.body.add(m); return m; });
    this.line = new THREE.CatmullRomCurve3(Array.from({ length: 5 }, V)); this.hide();
  }
  hide() { for (const m of this.tubes) m.visible = false; }
  /**
   * Arm `i` along `way`: four places after the shoulder, in the body's own metres; the last is the wrist. `f`, `n`: where the fingers point and the palm looks.
   * `k`: how far it has left its plain pose.
   */
  lay(i, way, f, n, k) {
    const { who, line } = this, arm = who.arms[i], a = who.upper, tube = this.tubes[i], P = line.points; if (k < 0.004) { tube.visible = false; return; }
    // The plain pose, as five places.
    P[0].copy(arm.shoulder.position); A.set(0, -a, 0).applyQuaternion(arm.shoulder.quaternion).add(P[0]); Q.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion); B.set(0, -a, 0).applyQuaternion(Q).add(A); R.copy(Q).multiply(arm.hand.quaternion); const plain = [P[0], C.lerpVectors(P[0], A, 0.6), A, D.lerpVectors(A, B, 0.45), B]; const e = smooth(k); for (let p = 1; p < 5; p += 1) P[p].copy(plain[p]).lerp(way[p - 1], e);
    // The hand at its end.
    N.set(...n).normalize(); A.set(...f).normalize(); N.addScaledVector(A, -N.dot(A)).normalize(); A.negate(); M.makeBasis(C.crossVectors(A, N), A, N); R.slerp(Q.setFromRotationMatrix(M), e);
    // The plain arm folds up inside her.
    arm.shoulder.quaternion.setFromUnitVectors(DOWN, C.set(-arm.s, -0.25, -0.1).normalize()); arm.elbow.quaternion.setFromAxisAngle(C.set(1, 0, 0), -2.5); Q.copy(arm.shoulder.quaternion).multiply(arm.elbow.quaternion); A.set(0, -a, 0).applyQuaternion(arm.shoulder.quaternion).add(P[0]); Q.invert(); arm.hand.position.copy(P[4]).sub(A).applyQuaternion(Q); arm.hand.quaternion.copy(Q).multiply(R);
    const at = tube.geometry.getAttribute('position'), nor = tube.geometry.getAttribute('normal'), r0 = who.thick; let v = 0; D.set(0, 1, 0); for (let s = 0; s <= ALONG; s += 1) { const u = s / ALONG; line.getPoint(u, A); line.getTangent(u, B); if (!s) D.set(0.3, 1, 0.2); D.addScaledVector(B, -D.dot(B)).normalize(); C.crossVectors(B, D); const r = r0 * mix(1.16, 0.84, smooth(u)) * (1 - 0.1 * smooth((u - 0.86) / 0.14)); for (let j = 0; j <= ROUND; j += 1) { const g = (j / ROUND) * Math.PI * 2, x = Math.cos(g), y = Math.sin(g); N.set(D.x * x + C.x * y, D.y * x + C.y * y, D.z * x + C.z * y); at.setXYZ(v, A.x + N.x * r, A.y + N.y * r, A.z + N.z * r); nor.setXYZ(v, N.x, N.y, N.z); v += 1; } }
    at.needsUpdate = nor.needsUpdate = true; tube.visible = true;
    // Her bangles, a little before the wrist.
    const g = who.bangles?.[i]; if (g) { line.getPointAt(0.86, A); line.getTangentAt(0.86, B); const inv = Q; C.set(0, -a, 0).applyQuaternion(arm.shoulder.quaternion).add(P[0]); g.position.copy(A).sub(C).applyQuaternion(inv); g.quaternion.copy(inv).multiply(R.setFromUnitVectors(DOWN, B)); g.userData.laid = true; }
  }
  dispose() { for (const m of this.tubes) { m.removeFromParent(); m.geometry.dispose(); } }
}
