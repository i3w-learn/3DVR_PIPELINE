/**
 * Child and pet together (dulaar.js): how a child kneels, and how a hand strokes a coat.
 *
 * A STROKE IS MEASURED, not guessed. Once, on the animal as it stands at rest, a ray goes down on its coat for each of some places along its back; what it
 * meets (place, direction) is kept with the bone it lies by. In every frame these places are looked up on the animal as it is THEN, the palm is laid on them,
 * and the coat is told where it is pressed: the hair gives under the hand and lies down after it. So the hand is on the fur, never in it. Registers nothing.
 */
import { HANDS } from './dulaar-tan.js';
import { lay } from './dulaar-haath.js';
import { V, clamp01, mix, smooth } from './dulaar-stuff.js';

/** On both knees, sitting on the heels. `k`: 0 stands, 1 kneels; `up`: 1 the hips are high over the knees, for reaching; `lean`: the back bends ahead. */
export function kneel(p, k = 1, { up = 0, lean = 0.1, turn = 0, bow = 0 } = {}) {
  const h = p.info, l1 = h.hip - h.knee, l2 = h.knee - h.ankle, low = mix(0.062 + 0.52 * l2 * 0.62, h.knee * 0.30 + l1 * 0.97, up), back = mix(-l1 * 0.62, -l1 * 0.12, up), e = smooth(k), y = mix(h.hip, low, e), z = back * e;
  const legs = [1, -1].map((s) => ({ at: [s * mix(h.hx, h.hx * 1.25, e), mix(h.ankle, 0.030, e) + 0.05 * Math.sin(Math.PI * k), mix(0, back - mix(0.03, l2 * 0.80, up), e)], toe: { pitch: 2.75 * e, yaw: s * 0.10 }, knee: [s * mix(0.06, 0.22, e), mix(0, 0.12, e), 1] }));
  return { hips: { at: [0, y, z], pitch: 0.06 * e }, back: { pitch: lean, yaw: turn }, head: { pitch: bow }, legs };
}

const RAY = new THREE.Raycaster(), Q = new THREE.Quaternion();
/** The coat of an animal at rest, asked by rays. */
export class Coat {
  constructor(animal) { this.a = animal; const g = animal.body.geometry, near = new THREE.BufferGeometry(), all = g.index.array, from = animal.body.low * 2 + animal.body.mid; near.setAttribute('position', g.getAttribute('position')); near.setIndex(new THREE.BufferAttribute(all.slice(from, from + animal.body.one), 1)); this.mesh = new THREE.Mesh(near, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); this.mesh.updateMatrixWorld(true); }
  /** Where a ray from `from` in direction `dir` meets the coat: { at, n, bone }. */
  ask(from, dir, bones = ['head', 'neck2', 'neck1', 'chest', 'waist', 'hips']) { RAY.set(V(...from), V(...dir).normalize()); const hit = RAY.intersectObject(this.mesh, false)[0]; if (!hit) return null; const n = hit.face.normal.clone(); if (n.dot(RAY.ray.direction) > 0) n.negate(); const at = hit.point.toArray(), own = this.a.body.at, bone = bones.filter((b) => own[b]).sort((p, q) => V(...own[p]).distanceTo(hit.point) - V(...own[q]).distanceTo(hit.point))[0]; return { at, n: n.toArray(), bone }; }
  /** A line of `n` places over the coat, from head to tail: `line(k)` gives [from, dir]. Normals are evened out, as a flat hand evens them. */
  line(n, of, bones) { const l = []; for (let i = 0; i <= n; i += 1) { const h = this.ask(...of(i / n), bones); if (h) l.push(h); } return l.map((h, i) => { const m = V(); for (let q = -2; q <= 2; q += 1) { const o = l[Math.min(l.length - 1, Math.max(0, i + q))]; m.add(V(...o.n)); } return { ...h, n: m.normalize().toArray() }; }); }
  remove() { this.mesh.material.dispose(); }
}
/** A place `h` of the coat on the animal as it is now: { at, n } in the set. */
export function now(a, h) { const at = a.spot(h.bone, h.at), n = V(...h.n); a.body.joint[h.bone].getWorldQuaternion(Q); n.applyQuaternion(Q); const p = a.space.parent; if (p) { p.getWorldQuaternion(Q); n.applyQuaternion(Q.invert()); } return { at: at.toArray(), n: n.toArray() }; }
/** The place at `k` (0 to 1) of a line, between its points. */
const between = (a, l, k) => { const f = clamp01(k) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(f)), u = f - i, A = now(a, l[i]), B = now(a, l[i + 1]), m = (p, q) => p.map((v, c) => mix(v, q[c], u)); return { at: m(A.at, B.at), n: V(...m(A.n, B.n)).normalize().toArray(), rest: m(l[i].at, l[i + 1].at) }; };

/**
 * One stroke after another along `line`: the palm comes down at the front, goes with the hair, is lifted at the end and carried back through the air.
 * `s`: seconds since the first touch; `long`: seconds of one stroke. Gives what the arm does (for `reach`, in the set) and tells the coat.
 */
export function stroke(p, a, line, s, { long = 1.7, hand = 0, on = 1, from = 0.08, to = 0.86, wide = 0.055, fur = 0.006, elbow = null } = {}) {
  const f = s / long, k = f - Math.floor(f), down = 0.70, q = k < down ? smooth(k / down) * 0.6 + 0.4 * (k / down) : 1 - smooth((k - down) / (1 - down)), lift = k < down ? 0 : Math.sin(Math.PI * clamp01((k - down) / (1 - down))), at = mix(from, to, clamp01(q)), here = between(a, line, at), next = between(a, line, Math.min(1, at + 0.06)), last = between(a, line, Math.max(0, at - 0.06)), way = [0, 1, 2].map((c) => next.at[c] - last.at[c]), soft = on * (k < down ? smooth(k / 0.10) * (1 - smooth((k - down + 0.09) / 0.09)) : 0);
  const rest = [0, 1, 2].map((c) => here.rest[c]), r2 = V(...next.rest).sub(V(...last.rest)).normalize(); a.u.press.value.set(rest[0], rest[1], rest[2], wide); a.u.pressTo.value.set(r2.x, r2.y, r2.z, soft);
  // The fingers lie across the back, half along it: as a child's hand does that comes from the side.
  const me = p.toRoom([0, 0.4, 0]), away = V(here.at[0] - me[0], 0, here.at[2] - me[2]).normalize(), w = V(...way).normalize(), along = away.multiplyScalar(0.92).addScaledVector(w, 0.38);
  return { arm: lay(p, here.at, here.n, along.toArray(), { hand: HANDS.flat, gap: fur + 0.075 * lift + 0.12 * (1 - on), reach: 0.40, elbow }), touch: soft, k, at };
}
