/**
 * The white duck of the tub: a boat of down, a short curved neck, a round head with warm dark eyes
 * at its sides, a broad orange beak, two curls on the tail. She floats low. Her shape is numbers
 * (fasal-duck-shape.js, kneaded by tools/build/fasal-shapes.js); down and eyes: fasal-dhancha.js.
 *
 * She is built standing on her webbed feet. `L`, `R`: her wings (`out` 0 folded to 1 spread, `up`
 * how far raised). Her feet are places of her own; `loose`, 0 to 1: they go with her body, as in the water.
 *
 * Registers nothing.
 */
import { Body, Eye, furStuff } from './fasal-dhancha.js';
import { DUCK } from './fasal-duck-shape.js';
import { V, clamp, clamp01, mix } from './fasal-stuff.js';

export const REST = { x: 0, y: 0, z: 0, yaw: 0, up: 0, fore: 0, pitch: 0, roll: 0, neck: 0, long: 0, turn: 0, nod: 0, tilt: 0, beak: 0, blink: 0, glad: 0, sleep: 0, sad: 0, sleepy: 0, wide: 0, eyeX: 0, eyeY: 0, L: { out: 0, up: 0 }, R: { out: 0, up: 0 }, tail: { up: 0, side: 0 }, ruffle: 0, feet: null, loose: 0, size: 1 };
const D = V(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), DOWN = V(), E = new THREE.Euler();

export class Duck {
  constructor() {
    const b = this.body = new Body(DUCK, furStuff({ long: 0.012, fine: 7.5, calm: 0.75, dye: [0.8, 0.79, 0.78], key: 'duck' }), { layers: 2 }), { marks } = DUCK; this.group = b.group; this.o = b.joint; this.material = b.mesh.material; this.triangles = b.drawn / 3;
    this.eyes = marks.eyes.map((e, i) => { const side = i ? -1 : 1, eye = new Eye(marks.eye, { side, fine: 0.62, iris: '#4a2408', rim: '#160a04', skin: '#efe6d6', lash: '#5a3416', white: '#2a160c', big: 1.2, key: 'duck' }); b.fix('head', eye.mesh, e); eye.mesh.quaternion.setFromEuler(new THREE.Euler(-0.1, 1.13 * side, 0, 'YXZ')); return eye; });
  }
  pose(p) {
    const { o, body } = this, g = this.group; this.now = p; body.rest(); g.position.set(p.x, p.y, p.z); g.rotation.set(0, p.yaw, 0); g.scale.setScalar(p.size ?? 1); o.body.position.y += p.up; o.body.position.z += p.fore; o.body.rotation.set(p.pitch, 0, p.roll, 'YXZ');
    const level = p.level ?? 1; o.tail.rotation.set(p.tail.up, p.tail.side, 0, 'YXZ'); o.low.rotation.set(p.neck - p.pitch * level * 0.6, p.turn * 0.2, p.tilt * 0.2, 'YXZ'); o.neck.rotation.set(-p.neck * 0.6 - p.pitch * level * 0.4, p.turn * 0.35, p.tilt * 0.3, 'YXZ'); o.neck.position.y += 0.06 * p.long; o.head.position.y += 0.07 * p.long; o.head.rotation.set(p.nod - p.neck * 0.4, p.turn * 0.45, p.tilt * 0.5, 'YXZ'); o.jaw.rotation.x = p.beak * 0.4; this.material.userData.u.bristle.value = p.ruffle * 1.6;
    for (const [n, s, w] of [['L', 1, p.L], ['R', -1, p.R]]) {
      const out = clamp01(w.out); o[`wing${n}`].rotation.set(0.25 * out, -s * 1.15 * out, s * mix(0, w.up, out), 'ZYX'); o[`tip${n}`].rotation.set(0, s * 0.35 * out * (w.bend ?? 1), s * 0.25 * out * w.up, 'ZYX');
      // A short leg: it points to where the foot is, the foot lies flat or as it is told.
      const at = body.at[`leg${n}`], heel = body.at[`foot${n}`], q = p.feet?.[s > 0 ? 0 : 1] ?? [at[0], 0, heel[2], 0], leg = o[`leg${n}`], foot = o[`foot${n}`]; D.set(q[0], q[1] + heel[1], q[2]); DOWN.set(heel[0] - at[0], heel[1] - at[1], heel[2] - at[2]); const rest = DOWN.length(); Q.copy(o.body.quaternion); const loose = clamp01(p.loose), free = D.clone(); D.sub(o.body.position).applyQuaternion(R.copy(Q).invert()).add(V(...body.at.body)).lerp(free, loose); D.sub(V(...at)); const far = clamp(D.length() / rest, 0.4, 1.6); D.normalize(); leg.quaternion.setFromUnitVectors(DOWN.normalize(), D); foot.position.multiplyScalar(far); R.setFromEuler(E.set(q[3] ?? 0, s * 0.12, 0, 'YXZ')); if (loose < 1) { const floats = R.clone(); R.premultiply(Q.invert()).slerp(floats, loose); } foot.quaternion.copy(leg.quaternion).invert().multiply(R);
    }
    const shut = Math.max(p.blink, p.sleep, p.glad), joy = p.glad >= Math.max(p.blink, p.sleep) && p.glad > 0 ? 1 : 0; for (const { u } of this.eyes) { u.lid.value = clamp01(Math.max(shut, 0.62 * p.sleepy)); u.happy.value = joy; u.wide.value = 0.4 + 0.6 * p.wide; u.soft.value = 0.05; u.sad.value = p.sad; u.look.value.set(clamp(p.eyeX, -0.4, 0.4), clamp(p.eyeY + 0.05, -0.4, 0.4)); }
  }
  where(name, out = V()) { return this.o[name].getWorldPosition(out); }
  remove() { for (const e of this.eyes) e.remove(); this.material.dispose(); this.body.remove(); }
}
