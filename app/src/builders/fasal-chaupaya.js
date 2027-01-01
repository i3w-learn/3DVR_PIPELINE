/**
 * The two on four legs: the marmalade tabby of the cot and the brown dog under the tree. Lazy, soft
 * and lovable. Their shapes are numbers (fasal-cat-shape.js, fasal-dog-shape.js, kneaded by
 * tools/build/fasal-shapes.js); fur, eyes and how a limb bends: fasal-dhancha.js.
 *
 * They are built standing; lying, turning on the back, sitting and running are poses (`REST` with
 * some numbers changed, fasal-karya.js). All places in a pose are the animal's own: its feet at 0,
 * looking along +z, its left side +x. A paw is where it is told to be (`paws`: the ball of each paw
 * as [across, up, ahead, tipped, outward pull of the middle joint, turned, rolled, leg stretched]),
 * and each leg finds its own bend, also when the body is upside down.
 *
 * Registers nothing.
 */
import { Body, Eye, Limb, furStuff } from './fasal-dhancha.js';
import { CAT } from './fasal-cat-shape.js';
import { DOG } from './fasal-dog-shape.js';
import { V, clamp, clamp01, mix, quiet } from './fasal-stuff.js';

/** `glad`: eyes laugh; `sleep`: eyes shut in a soft bow; `slack`: how far the belly spreads on what it lies on, `lean`: to which side it hangs over; `fold`: haunches folded, knees up beside the flank; `open`: how far the left and the right eye open again, for one that peeps. */
export const REST = { x: 0, y: 0, z: 0, yaw: 0, up: 0, fore: 0, pitch: 0, roll: 0, arch: 0, curve: 0, neck: 0, turn: 0, nod: 0, tilt: 0, jaw: 0, blink: 0, glad: 0, sleep: 0, sad: 0, sleepy: 0, wide: 0, eyeX: 0, eyeY: 0, ears: [0, 0], flop: [0, 0], tail: { up: 0.3, side: 0, curl: 0.2, wave: 0, bend: 0, beat: 0 }, paws: null, breath: 0, open: [0, 0], slack: 0, lean: 0, fold: 0, size: 1 };
/** The tabby: a dark line on her back and ribbons down the flanks, rings on legs and tail, the M on her brow, strokes on the cheeks. Drawn by the coat, so they stay sharp. */
const TABBY = `float strip(float d, float wide, float rough) { return smoothstep(wide, wide * 0.35, abs(d) + rough * wide * 0.5); }
vec3 marked(vec3 c, vec3 p, vec3 n, float leg, float rough) {
  float a = abs(p.x), k = 0.0;
  if (p.y > 0.53 && p.z > 0.27) { if (leg < 0.5) {
    float over = max(smoothstep(0.742, 0.756, p.y), smoothstep(0.42, 0.36, p.z)); k = over * max(strip(a, 0.0115, rough), max(strip(a - 0.041 - 0.12 * max(0.0, p.y - 0.74), 0.0135, rough), strip(a - 0.088 - 0.1 * max(0.0, p.y - 0.74), 0.0135, rough)));
    k = max(k, strip(p.y - 0.75 - 0.013 * cos(a * 74.0), 0.0105, rough) * smoothstep(0.105, 0.09, a) * smoothstep(0.5, 0.52, p.z));
    k = max(k, smoothstep(0.128, 0.148, a) * max(strip(p.y - 0.678 + 0.42 * (a - 0.13), 0.0125, rough), strip(p.y - 0.632 + 0.6 * (a - 0.13), 0.0125, rough))); } }
  else if (p.z < -0.43 && p.y > 0.38) k = max(smoothstep(0.1, 0.6, sin(p.z * 50.0 + 0.8) + rough * 0.5), smoothstep(-0.95, -0.98, p.z));
  else if (leg > 0.5) k = smoothstep(0.2, 0.7, sin(p.y * 58.0 + 1.0 + sin(p.z * 14.0)) + rough * 0.6) * smoothstep(0.1, 0.13, p.y) * smoothstep(0.34, 0.27, p.y) * 0.85;
  else { float v = p.z * 44.0 + 2.6 * sin(p.y * 13.0 + 0.6) + 0.5 * sin(p.y * 31.0) + (p.x > 0.0 ? 0.0 : 1.4); k = smoothstep(0.05, 0.6, sin(v) + 0.35 * sin(v * 0.5 + 1.0) + rough * 0.6) * smoothstep(0.25, 0.33, p.y); k = max(k, strip(a, 0.03, rough) * smoothstep(0.5, 0.53, p.y)); k *= smoothstep(0.3, 0.24, p.z); }
  return mix(c, vec3(0.235, 0.067, 0.012), 0.82 * k); }`;
const KINDS = {
  cat: { shape: CAT, hair: { long: 0.034, fine: 6.2, dye: [0.78, 0.68, 0.6] }, layers: 2, iris: '#9a6a12', rim: '#33200a', lid: '#c2873f', marks: TABBY, tilt: 0.3, wrist: [0, 0.095, -0.025], heel: [0, 0.115, -0.045], open: 0.12 },
  dog: { shape: DOG, hair: { long: 0.036, fine: 5.6, dye: [0.74, 0.68, 0.62] }, layers: 2, iris: '#8a4c1c', rim: '#2a1407', lid: '#7d5030', tilt: 0.34, wrist: [0, 0.115, -0.03], heel: [0, 0.14, -0.055], open: 0.1 },
};
const P = V(), T = V(), Q = new THREE.Quaternion(), E = new THREE.Euler(), G = new THREE.Quaternion(), M = new THREE.Matrix4(), N = new THREE.Matrix4();

export class Beast {
  constructor(name) {
    const K = this.K = KINDS[name], b = this.body = new Body(K.shape, furStuff({ ...K.hair, marks: K.marks, key: name }), { layers: K.layers }), { marks } = K.shape; this.dog = name === 'dog'; this.group = b.group; this.o = b.joint; this.material = b.mesh.material; this.triangles = b.drawn / 3; this.extras = [];
    this.legs = [['arm', 'fore', 'paw', 'toe', -1], ['thigh', 'shank', 'foot', 'step', 1]].flatMap(([a, c, d, e, way]) => ['L', 'R'].map((n, i) => ({ limb: new Limb(b, `${a}${n}`, `${c}${n}`, `${d}${n}`, [0, 0, way]), toe: b.joint[`${e}${n}`], way, s: i ? -1 : 1 })));
    this.eyes = marks.eyes.map((e, i) => { const side = i ? -1 : 1, eye = new Eye(marks.eye, { side, fine: 0.72, iris: K.iris, rim: K.rim, skin: K.lid, big: 1.06, key: name }); b.fix('head', eye.mesh, e); eye.mesh.quaternion.setFromEuler(new THREE.Euler(-0.05, K.tilt * side, 0, 'YXZ')); this.extras.push(eye); return eye; });
    if (!this.dog) this.whiskers(marks.pad);
  }
  /** Four fine white whiskers on each side, curved, thick at the root. */
  whiskers([x, y, z]) {
    const at = [], normal = [], index = [], q = V(), d = V(), side = V(); for (const s of [1, -1]) for (let i = 0; i < 4; i += 1) { const up = 0.3 - 0.2 * i, long = 0.2 - 0.012 * Math.abs(i - 1), N0 = 5, first = at.length / 3; for (let k = 0; k <= N0; k += 1) { const v = k / N0; d.set(s, up, -0.32).normalize(); q.set(s * x, y + 0.006 - 0.008 * i, z - 0.012 * (i % 2)).addScaledVector(d, long * v); q.y -= 0.07 * long * v * v * 5 * (0.4 + 0.2 * i); q.z -= 0.05 * v * v; side.set(0, 1, 0).multiplyScalar(0.0019 * (1 - 0.8 * v)); at.push(q.x + side.x, q.y + side.y, q.z + side.z, q.x - side.x, q.y - side.y, q.z - side.z); normal.push(0, 0.5, 0.86, 0, 0.5, 0.86); if (k) { const a = first + k * 2; index.push(a - 2, a - 1, a, a, a - 1, a + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index); const m = quiet(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#fff8ea', side: THREE.DoubleSide }))); m.frustumCulled = false; this.body.fix('head', m, [0, 0, 0]);
  }

  pose(p) {
    const { K, body, o } = this, g = this.group; this.now = p; body.rest(); g.position.set(p.x, p.y, p.z); g.rotation.set(0, p.yaw, 0); g.scale.setScalar(p.size ?? 1);
    // `roll` turns it about its own length, `arch` bends its back up, `curve` to the side.
    o.hips.position.y += p.up; o.hips.position.z += p.fore; o.hips.rotation.set(p.pitch + p.arch * 0.5, -p.curve * 0.4, p.roll, 'YXZ'); o.waist.rotation.set(-p.arch * 0.5, p.curve * 0.4, 0); o.chest.rotation.set(-p.arch * 0.5, p.curve * 0.4, 0); const b = p.breath, sl = p.slack; o.chest.scale.setScalar(1 + 0.012 * b); o.belly.scale.set(1 + 0.03 * b + 0.2 * sl, 1 + 0.035 * b - 0.12 * sl, 1 + 0.015 * b); o.belly.position.x += p.lean * 0.06; o.belly.position.y -= 0.05 * Math.abs(p.lean);
    const level = p.level ?? 1; o.neck.rotation.set(p.neck - p.pitch * level * 0.5, p.turn * 0.45, p.tilt * 0.3, 'YXZ'); o.head.rotation.set(p.nod - p.neck * 0.8 - p.pitch * level * 0.5, p.turn * 0.55, p.tilt * 0.7, 'YXZ'); { /* his loose lips tear when it opens wide */ const jaw = p.jaw * (this.dog ? 0.62 : 1); o.jaw.rotation.x = jaw * 0.5; o.jaw.position.y -= 0.006 * jaw; }
    ['L', 'R'].forEach((n, i) => { const v = p.ears[i] ?? 0, s = i ? -1 : 1, f = p.flop?.[i] ?? 0; if (this.dog) { o[`ear${n}`].rotation.set(-0.25 * v, 0, -s * 0.35 * v); o[`tip${n}`].rotation.set(0.15 * v, 0, s * 0.0 + f); } else o[`ear${n}`].rotation.set(-0.35 * v, s * 0.35 * v, -s * 0.6 * v); });
    const { tail } = p; for (let i = 0; i < 6; i += 1) { const j = o[`tail${i + 1}`], k = i / 5; j.rotation.set((i ? 0 : tail.up) + tail.curl * (0.4 + 0.6 * k), (tail.bend || 0) * (i ? 1 : 0.3) + (i ? 0 : tail.side) + (tail.wave ? 0.2 * tail.wave * Math.sin((tail.beat ?? 0) - i * 0.7) : 0), 0); }
    // The legs. All in the space of the figure, so that a paw stays where it stands.
    g.updateMatrixWorld(true); N.copy(g.matrixWorld).invert(); this.legs.forEach(({ limb, toe, way, s }, i) => { const off = way < 0 ? K.wrist : K.heel, base = way < 0 ? o.chest : o.hips, q = p.paws?.[i] ?? [limb.from[0], 0, limb.from[2] + (way < 0 ? 0.01 : -0.01), 0]; Q.setFromEuler(E.set(q[3] ?? 0, q[5] ?? 0, q[6] ?? 0, 'YXZ')); P.set(...off).applyQuaternion(Q); P.x += q[0]; P.y += q[1]; P.z += q[2]; M.copy(N).multiply(base.matrixWorld); G.setFromRotationMatrix(M.extractRotation(M)); /* elbows and knees never turn over: they would only where no leg ever goes, a quarter turn over the level */ T.set(q[4] ?? 0, way < 0 ? -0.5 : mix(-0.4, 0.8, clamp01(p.fold ?? 0)), way).applyQuaternion(G); limb.reach(P, T, Q, q[7] ?? 1); toe.rotation.x = -clamp(q[3] ?? 0, 0, 0.9) * 0.8; void s; });
    const shut = Math.max(p.blink, p.sleep, p.glad), joy = p.glad >= Math.max(p.blink, p.sleep) && p.glad > 0 ? 1 : 0; this.eyes.forEach(({ u }, i) => { u.lid.value = clamp01(Math.max(shut, 0.62 * p.sleepy) - (p.open?.[i] ?? 0)); u.happy.value = joy; u.wide.value = 0.25 + 0.75 * p.wide; u.soft.value = K.open + 0.5 * p.glad * (1 - joy); u.sad.value = p.sad; u.look.value.set(clamp(p.eyeX * 1.6, -0.75, 0.75), clamp(p.eyeY * 1.6 + 0.05, -0.6, 0.6)); });
    this.material.userData.u.beat.value = p.x * 3 + (p.tail.beat ?? 0) * 0.3;
  }
  where(name, out = V()) { return this.o[name].getWorldPosition(out); }
  remove() { for (const e of this.extras) e.remove(); this.material.dispose(); this.body.remove(); }
}
