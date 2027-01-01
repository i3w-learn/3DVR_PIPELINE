/**
 * THE HARE of "The Hare and the Tortoise" (pagdandi.js): how he stands, runs and
 * speaks with his ears. His shape is in pagdandi-hare-shape.js, fur and eyes in
 * pagdandi-body.js; what he does in each step is in pagdandi-acts.js.
 *
 * A POSE is a record of numbers (see STAND), so two of them can be mixed. Places in it are
 * counted from the spot he stands on, in his own measure (SIZE), `yaw` away from +z. `hip` is how high his hips
 * are, `lay` 1 is lying on his side, `pitch` how far his back leans forward (1.5: on all fours), `bend` how round it is.
 * A hand is [x, y, z, own]: `own` 1 counts from his breast, 0 from the ground.
 *
 * RUNNING (`bound`) is a sum of the way gone, not of time: a foot that is on the ground stays on
 * its spot. Hind feet push, he flies stretched out, lands on his fore feet, gathers.
 */
import { Body, Eye, furStuff } from './pagdandi-body.js';
import { HARE } from './pagdandi-hare-shape.js';
import { Limb, gaze, headTo } from './pagdandi-rig.js';
import { TAU, blend, clamp01, crisp, mix, quiet, smooth } from './pagdandi-stuff.js';

/** At ease on his hind legs. `ear`: [back, out, curl of the tip], `turn`: each ear about its own length; `eyes`: { lid, happy, wide, soft }; `jaw` 0 to 1. */
export const STAND = {
  x: 0, y: 0, z: 0, yaw: 0, pitch: 0.02, roll: 0, hip: 0.5, hx: 0, hz: 0, bend: 0.06, twist: 0, side: 0, head: [0, 0.04, 0], earL: [0.02, 0.06, 0.1], earR: [0.05, 0.1, 0.16], footL: [0.115, 0, 0.12, 0], footR: [-0.115, 0, 0.12, 0], out: [0.16, 0.16], handL: [0.19, 0.43, 0.09, 0], handR: [-0.19, 0.43, 0.09, 0], elbow: [0.5, 0.5], palmL: [0, 0, 0], palmR: [0, 0, 0],
  jaw: 0, smile: 0.2, eyes: { lid: 0, happy: 1, wide: 0.1, soft: 0.1 }, tail: [0, 0], squash: 0, puff: 0, look: [0, 1.2, 3], nose: 1, lay: 0, sleep: 0, run: 0, turn: [0, 0],
};
/** A pose that is STAND but for what is given. */
export const as = (more) => { const p = { ...STAND, ...more }; if (more.eyes) p.eyes = { ...STAND.eyes, ...more.eyes }; return p; };

const LEN = 1.75, arc = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI)), wave = (a, b, c) => { const d = Math.abs(((a - b + 1.5) % 1) - 0.5); return Math.exp(-((d / c) ** 2)); };
/** One foot of a gallop at phase `f` (0 to 1): on the ground for `long` of it, from `from` before him to behind; then it trails, swings through under him, `high`, and reaches out ahead by `ahead`. */
function foot(f, start, long, from, high, trail, ahead) { const p = (((f - start) % 1) + 1) % 1, back = from - long * LEN; if (p < long) { const k = p / long; return { z: from - p * LEN, y: 0, tip: 0.95 * smooth((k - 0.5) / 0.5) }; } const k = (p - long) / (1 - long), e = smooth(k); return { z: mix(back, from, e) - trail * Math.sin(Math.PI * clamp01(k / 0.45)) + ahead * Math.sin(Math.PI * clamp01((k - 0.5) / 0.5)), y: high * Math.sin(Math.PI * k ** 0.8) + 0.5 * trail * Math.sin(Math.PI * clamp01(k / 0.45)) + 0.55 * ahead * Math.sin(Math.PI * clamp01((k - 0.55) / 0.45)), tip: mix(1.25, -0.25, smooth(k * 1.25)) }; }
/** On the run: `s` the way gone in metres, `k` how hard (1 a full gallop, 0.5 an easy lope). */
export function bound(s, k = 1) {
  const f = ((s / LEN) % 1 + 1) % 1, hl = foot(f, 0, 0.32, 0.24, 0.17 * k, 0.24 * k, 0.05), hr = foot(f, 0.035, 0.31, 0.28, 0.17 * k, 0.22 * k, 0.05), fl = foot(f, 0.52, 0.25, 0.34, 0.13 * k, 0.1 * k, 0.3 * k), fr = foot(f, 0.6, 0.25, 0.38, 0.13 * k, 0.1 * k, 0.3 * k), air = arc((f - 0.25) / 0.34), gather = wave(f, 0.92, 0.18), low = wave(f, 0.12, 0.13) + wave(f, 0.68, 0.13), up = wave(f, 0.26, 0.11), down = wave(f, 0.54, 0.13);
  return as({
    pitch: 1.3 - 0.22 * up * k + 0.16 * down * k + 0.04 * gather, hip: 0.4 + 0.17 * air * k + 0.07 * gather * k - 0.05 * low, hz: -0.25 - 0.05 * gather + 0.05 * air, bend: 0.06 + 0.6 * gather - 0.2 * air, head: [0, 0.02 + 0.1 * up - 0.06 * low - 0.1 * down, 0],
    earL: [1.3 + 0.2 * air - 0.25 * low, 0.04, 0.2 + 0.3 * low], earR: [1.38 + 0.2 * air - 0.2 * low, 0.05, 0.16 + 0.3 * low], footL: [0.1, hl.y, hl.z - 0.1, hl.tip], footR: [-0.1, hr.y, hr.z - 0.1, hr.tip], out: [0.12, 0.12], handL: [0.075, 0.045 + fl.y, fl.z + 0.02, 0], handR: [-0.075, 0.045 + fr.y, fr.z + 0.02, 0], elbow: [0.06, 0.06], palmL: [0.9 - 1.1 * fl.tip, 0, 0], palmR: [0.9 - 1.1 * fr.tip, 0, 0],
    jaw: 0.08, smile: 0.7, eyes: { wide: 0.3 }, tail: [0.5 * air, 0], squash: 0.35 * low - 0.35 * air,
  });
}
/** At a tortoise's pace: one foot after the other, each three quarters of the way on the ground. `s` the way gone in his own measure. */
export function amble(s) {
  const P = 0.34, f = s / P, step = (start) => { const p = (((f - start) % 1) + 1) % 1; if (p < 0.75) return [0, (0.375 - p) * P, 0.3 * smooth((p - 0.6) / 0.15)]; const k = (p - 0.75) / 0.25; return [0.085 * Math.sin(k * Math.PI), mix(-0.375, 0.375, smooth(k)) * P, 0.35 * (1 - smooth(k * 1.3))]; }, a = step(0), b = step(0.5), c = step(0.75), d = step(0.25), w = Math.sin((f + 0.12) * TAU);
  return as({ hip: 0.29 + 0.01 * Math.cos(f * TAU * 2), hz: -0.25, pitch: 1.36, bend: 0.32, roll: 0.06 * w, footL: [0.14, a[0], -0.1 + a[1], a[2]], footR: [-0.14, b[0], -0.1 + b[1], b[2]], out: [0.18, 0.18], handL: [0.09, 0.045 + c[0], 0.23 + c[1], 0], handR: [-0.09, 0.045 + d[0], 0.23 + d[1], 0], palmL: [-0.1 + 0.9 * c[2], 0, 0], palmR: [-0.1 + 0.9 * d[2], 0, 0], elbow: [0.25, 0.25], earL: [0.5, 0.2, 0.25], earR: [0.56, 0.24, 0.3], smile: 0.7, run: 1 });
}
/** Where hind feet leave the ground and where they land, metres of the way: dust flies there. */
export const landings = (s0, s1) => { const list = []; for (let n = Math.floor(s0 / LEN) - 1; n <= Math.ceil(s1 / LEN); n += 1) for (const [f, w] of [[0.27, 1], [0.02, 0.5], [0.52, 0.5]]) { const s = (n + f) * LEN; if (s > s0 && s <= s1) list.push([s, w]); } return list; };

/** How large he is beside the tortoise: poses are counted in his own measure, the way he goes in metres. */
export const SIZE = 1.3;
const P = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), O = new THREE.Vector3(), BALL = [-0.008, 0.045, -0.185];

export class Hare {
  constructor(set) {
    const b = this.body = new Body(HARE, furStuff(), { layers: 5 }), s = this.space = new THREE.Group(); s.add(b.group); set.add(s); this.u = b.mesh.material.userData.u; const { joint } = b;
    this.legs = ['L', 'R'].map((n) => new Limb(b, `thigh${n}`, `shank${n}`, `foot${n}`, null, [0, 0, 1])); this.arms = ['L', 'R'].map((n) => new Limb(b, `arm${n}`, `fore${n}`, `paw${n}`, null, [0, 0, -1]));
    this.eyes = HARE.marks.eyes.map((e, i) => { const eye = new Eye(HARE.marks.eye, { iris: '#8a4a18', skin: '#c98a48', round: '#ecd3ac', white: '#d8c3a2', big: 0.94 }), side = i ? -1 : 1; b.fix('head', eye.mesh, e); eye.mesh.quaternion.setFromEuler(new THREE.Euler(-0.06, 0.6 * side, 0, 'YXZ')); return { eye, at: eye.mesh.position.clone(), way: new THREE.Vector3(0, 0, 1).applyQuaternion(eye.mesh.quaternion), pale: eye.u.round.value.clone() }; }); this.u.eyeAt.value.fromArray(HARE.marks.eyes[0]).setX(Math.abs(HARE.marks.eyes[0][0]));
    // A small wet nose, and two teeth that show when he laughs.
    const nose = new THREE.SphereGeometry(1, 16, 10).scale(0.021, 0.0145, 0.014), p = nose.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const y = p.getY(i) / 0.0145; p.setX(i, p.getX(i) * (y > 0 ? 1.08 : 1 + 0.45 * y)); } nose.computeVertexNormals(); this.nose = b.fix('head', quiet(new THREE.Mesh(nose, new THREE.MeshStandardMaterial({ color: '#8d4a45', roughness: 0.3, envMapIntensity: 1 })), true), HARE.marks.nose);
    const teeth = new THREE.BufferGeometry(), at = [], idx = []; for (const x of [-0.0082, 0.0082]) { const n = at.length / 3; for (const [u, v, w] of [[-0.0072, 0.012, 0], [0.0072, 0.012, 0], [0.0066, -0.0115, 0.002], [-0.0066, -0.0115, 0.002], [0, 0.012, 0.004], [0, -0.012, 0.005]]) at.push(x + u, v, w); idx.push(n, n + 3, n + 4, n + 4, n + 3, n + 5, n + 4, n + 5, n + 1, n + 1, n + 5, n + 2); } teeth.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); teeth.setIndex(idx); teeth.computeVertexNormals(); this.teeth = b.fix('head', quiet(new THREE.Mesh(teeth, new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: 0.3, side: THREE.DoubleSide })), true), HARE.marks.teeth); void joint;
    const tongue = new THREE.SphereGeometry(1, 12, 8).scale(0.024, 0.008, 0.034); this.tongue = b.fix('head', quiet(new THREE.Mesh(tongue, new THREE.MeshStandardMaterial({ color: '#e08078', roughness: 0.4 })), true), [0, 0.9475, 0.186]);
  }

  /** Take the pose `p`. `lid`: a blink on top of it; `lag`: [back, up] how the ears are left behind by the way he moves. `spot`: what he looks at, in the room. */
  show(p, { lid = 0, lag = [0, 0], clock = 0, spot = null } = {}) {
    const b = this.body, j = b.joint; b.rest(); b.group.position.set(p.x, p.y, p.z); b.group.rotation.set(0, p.yaw, 1.47 * p.lay, 'YXZ'); const q = p.squash; b.group.scale.set(1 + 0.1 * q, 1 - 0.12 * q, 1 + 0.1 * q).multiplyScalar(SIZE);
    j.hips.position.set(p.hx, p.hip, p.hz); j.hips.rotation.set(p.pitch, 0, p.roll, 'YXZ'); j.waist.rotation.set(p.bend * 0.45, p.twist * 0.45, p.side * 0.5, 'YXZ'); j.chest.rotation.set(p.bend * 0.55, p.twist * 0.55, p.side * 0.5, 'YXZ'); j.chest.scale.setScalar(1 + 0.035 * p.puff); j.waist.scale.set(1 + 0.05 * p.puff, 1, 1 + 0.07 * p.puff);
    b.group.updateMatrixWorld(true); headTo(b, 'neck', 'head', p.head); j.head.scale.setScalar(1 / (1 + 0.035 * p.puff));
    [p.footL, p.footR].forEach(([x, y, z, tip], i) => { const s = i ? -1 : 1; E.set(tip, p.out[i] * s, 0, 'YXZ'); Q.setFromEuler(E); P.set(BALL[0] * s, BALL[1], BALL[2]).applyQuaternion(Q); P.x += x; P.y += y + 0.03; P.z += z; W.set(p.out[i] * s * 1.2, 0.35, 1).normalize(); this.legs[i].reach(P, W, Q); j[i ? 'toesR' : 'toesL'].rotation.x = -clamp01(tip / 1.3) * 0.9 * (y < 0.05 ? 1 : 0.3); j[i ? 'haunchR' : 'haunchL'].quaternion.identity().slerp(j[i ? 'thighR' : 'thighL'].quaternion, 0.15); });
    j.chest.updateWorldMatrix(true, false); [p.handL, p.handR].forEach(([x, y, z, own], i) => { const s = i ? -1 : 1; P.set(x, y, z); if (own > 0) { O.set(x, y - 0.72, z).applyMatrix4(j.chest.matrixWorld); b.group.worldToLocal(O); P.lerp(O, own); } W.set(s * p.elbow[i], -0.45, -1 + 0.6 * p.elbow[i]).normalize(); const [a, c, d] = i ? p.palmR : p.palmL; Q.setFromEuler(E.set(a, c * s, d * s, 'YXZ')); this.arms[i].reach(P, W, Q, true); });
    // The ears speak: back, out to the side, the tips curl after.
    [p.earL, p.earR].forEach(([back, out, curl], i) => { const s = i ? -1 : 1, n = i ? 'R' : 'L', quiver = 0.025 * Math.sin(clock * 1.7 + i * 2) + 0.05 * Math.max(0, Math.sin(clock * 0.9 + i * 1.3)) ** 24 * Math.sin(clock * 40), f = back + lag[0] * 0.5 + quiver, g = curl + lag[0] * 0.5 + lag[1]; j[`ear${n}1`].rotation.set(-f, p.turn[i] * s, -out * s, 'ZXY'); j[`ear${n}2`].rotation.x = -g * 0.8; j[`ear${n}3`].rotation.x = -g; });
    j.tail.rotation.set(-p.tail[0], p.tail[1], 0); j.jaw.rotation.x = p.jaw * 0.55; j.jaw.position.y -= 0.004 * p.jaw; this.teeth.scale.y = 1 - 0.7 * p.sleep; this.teeth.position.y = HARE.marks.teeth[1] - b.at.head[1] - 0.001 * p.sleep; const sm = p.smile + p.jaw * 0.35; j.lipL.position.x += 0.006 * sm; j.lipR.position.x -= 0.006 * sm; for (const n of ['lipL', 'lipR']) { j[n].position.y += 0.012 * sm; j[n].position.z -= 0.008 * sm; }
    // The nose is never still.
    const sniff = p.nose * (0.5 + 0.5 * Math.sin(clock * 13)) * (0.4 + 0.6 * smooth(Math.sin(clock * 0.83) * 2)); this.nose.position.y = HARE.marks.nose[1] - b.at.head[1] + 0.0028 * sniff; this.nose.scale.set(1 + 0.07 * sniff, 1, 1); this.tongue.position.y = 0.9475 - b.at.head[1] - 0.026 * p.jaw; this.tongue.visible = p.jaw > 0.25;
    b.group.updateMatrixWorld(true); if (spot) gaze(this.eyes, spot, 0.3); const { eyes: e } = p; const doze = crisp(e.lid); this.u.doze.value = doze; this.u.hush.value = p.sleep; for (const { eye, at, way, pale } of this.eyes) { const { u } = eye, own = doze, shut = Math.max(own, lid * (1 - own)); u.lid.value = shut; /* a shut lid lies in the face, nearly flat, in its colour: no ball in a pale ring */ eye.mesh.scale.set(1 + 0.12 * shut, 1 + 0.12 * shut, 1 - 0.62 * shut); eye.mesh.position.copy(at).addScaledVector(way, 0.0185 * shut); u.round.value.lerpColors(pale, u.skin.value, own); u.happy.value = e.happy * clamp01(e.lid * 4); u.wide.value = e.wide; u.soft.value = e.soft; } this.u.beat.value = clock;
  }
  /** Where a bone is, in the room of the set. */
  spot(name, out, x = 0, y = 0, z = 0) { out.set(x, y, z); this.body.joint[name].localToWorld(out); return this.space.worldToLocal(out); }
  remove() { for (const o of [this.nose, this.teeth, this.tongue]) { o.geometry.dispose(); o.material.dispose(); } this.body.remove(); for (const { eye } of this.eyes) { eye.mesh.geometry.dispose(); eye.mesh.material.dispose(); } }
}
export { TAU, blend };
