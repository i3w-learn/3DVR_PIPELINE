/**
 * THE PUBLIC of "The Hare and the Tortoise" (pagdandi.js): two palm squirrels, a mynah,
 * a hedgehog and three frogs. Few and near, and each cheers in its own way: the squirrels clap and
 * their tails fly, the mynah beats its wings, the hedgehog bobs and rolls up for joy, the frogs hop one after the other.
 *
 * Their shapes come from tools/build/pagdandi-friends.js. A POSE is a record of numbers: `glad` 0 to 1 how
 * much one cheers, `hush` 0 to 1 how much it holds its breath, `hop` how high it is off the ground, `poke` what a
 * touch adds. Where they are and when they cheer is in pagdandi-late.js. Registers nothing.
 */
import { Body, Eye, furStuff, hideStuff } from './pagdandi-body.js';
import { gaze, towards } from './pagdandi-rig.js';
import { SQUIRREL } from './pagdandi-squirrel-shape.js';
import { MYNAH } from './pagdandi-mynah-shape.js';
import { HEDGEHOG } from './pagdandi-hedgehog-shape.js';
import { FROG } from './pagdandi-frog-shape.js';
import { clamp01, crisp, mix, quiet, smooth } from './pagdandi-stuff.js';

export const STILL = { x: 0, y: 0, z: 0, yaw: 0, size: 1, glad: 0, hush: 0, hop: 0, fly: 0, squat: 0, turn: 0, poke: 0, beat: 0, jaw: 0, head: [0, 0, 0], look: [0, 1.2, 3], eyes: { lid: 0, happy: 1, wide: 0, soft: 0.1 } };
const KINDS = {
  squirrel: { shape: SQUIRREL, layers: 2, size: 1.85, eye: { iris: '#4a2814', skin: '#a98a60', white: '#e6d8bf', big: 1.02 }, look: 0.34, nose: ['#7a4038', 0.0085], fur: { long: 0.024, fine: 9, tick: 0.3 } },
  mynah: { shape: MYNAH, layers: 0, size: 1.8, eye: { iris: '#6b3a16', skin: '#e2a92c', white: '#efe2c8', big: 0.98 }, look: 0.7, hide: { size: 34, deep: 0.25, shine: 0.55, key: 'snail' } },
  hedgehog: { shape: HEDGEHOG, layers: 3, size: 1.95, eye: { iris: '#4f2c16', skin: '#c99e6c', white: '#ecdcc0', big: 1.0 }, look: 0.4, nose: ['#2a1a16', 0.0125], fur: { long: 0.04, fine: 3.4, tick: 0.1 } },
  frog: { shape: FROG, layers: 0, size: 1.85, eye: { iris: '#b0701c', skin: '#7fae35', white: '#ece4bc', big: 0.86 }, look: 0.2, hide: { size: 26, deep: 0.35, shine: 0.3, key: 'snail' } },
};
const PUT = {
  /** Sits up, paws at its breast; claps over its head; holds a paw to its lips. */
  squirrel(j, p, c) { const g = p.glad, b = Math.sin(p.beat * 9), clap = 0.5 + 0.5 * Math.sin(p.beat * 18); j.hips.rotation.x = 0.03 * Math.sin(c * 1.7) - 0.06 * g; j.chest.rotation.set(0.05 * Math.sin(c * 1.7 + 1) - 0.1 * g, 0, 0.09 * g * b); for (const [n, s] of [['L', 1], ['R', -1]]) { const h = n === 'L' ? p.hush : 0; j[`arm${n}`].rotation.set(-1.75 * g - 0.75 * h, s * (0.25 * g - 0.5 * h), s * (0.5 * g * clap - 0.12 * g)); j[`paw${n}`].rotation.set(-0.35 * g - 0.55 * h, -s * 0.25 * h, 0); } const w = 0.16 * Math.sin(c * 1.3) + 0.45 * g * b + 0.5 * p.poke * Math.sin(p.beat * 22); j.tail1.rotation.set(-0.08 * g, 0, 0.3 * w); j.tail2.rotation.set(0.12 * Math.sin(c * 1.1) - 0.25 * g + 0.1 * p.hush, 0, 0.4 * w); j.tail3.rotation.set(0.2 * Math.sin(c * 1.1 - 0.6) - 0.3 * g, 0, 0.5 * w); },
  /** Its wings beat; it nods as mynahs do. */
  mynah(j, p, c) { const g = Math.max(p.glad, p.fly, 0.9 * p.poke), b = Math.sin(p.beat * (p.fly > 0.5 ? 26 : 20)); j.body.rotation.x = 0.5 * p.fly - 0.12 * p.glad + 0.05 * Math.sin(c * 1.4); for (const [n, s] of [['L', 1], ['R', -1]]) { j[`wing${n}`].rotation.set(0.35 * g, s * -0.55 * g, s * g * (1.15 + 0.75 * b)); j[`tip${n}`].rotation.set(0, 0, s * g * 0.45 * Math.sin(p.beat * 20 - 1)); } j.tail.rotation.x = 0.12 * Math.sin(c * 2.1) + 0.25 * g * b; j.beak.rotation.x = 0.55 * p.jaw; },
  /** Bobs with both arms up; at `squat` it is rolled into a ball. */
  hedgehog(j, p, c) { const g = p.glad * (1 - p.squat), b = Math.sin(p.beat * 8); j.hips.rotation.set(1.1 * p.squat, 0, 0.12 * g * b); j.chest.rotation.x = 0.03 * Math.sin(c * 1.5) - 0.06 * g + 0.75 * p.squat; for (const [n, s] of [['L', 1], ['R', -1]]) j[`arm${n}`].rotation.set(-1.5 * g - 0.35 * g * Math.sin(p.beat * 16 + (s > 0 ? 0 : 1.6)) - 0.7 * p.hush, 0, s * 0.35 * g); },
  /** Stretches its legs in the leap, and its throat goes. */
  frog(j, p, c) { const h = clamp01(p.hop * 5), k = 1 + 0.12 * Math.sin(c * 5.2) + 0.55 * p.jaw + 0.2 * p.hush; j.throat.scale.set(k, k, k); for (const [n, s] of [['L', 1], ['R', -1]]) { j[`leg${n}`].rotation.set(1.0 * h, s * -0.25 * h, 0); j[`foot${n}`].rotation.x = 0.9 * h; j[`arm${n}`].rotation.set(-0.7 * h - 0.9 * p.glad * (1 - h) * (0.5 + 0.5 * Math.sin(p.beat * 9 + s)), 0, s * 0.3 * h); } j.body.rotation.x = -0.28 * h + 0.02 * Math.sin(c * 1.9); },
};

/** One of them. */
class Friend {
  constructor(set, kind) {
    const K = this.kind = KINDS[kind], b = this.body = new Body(K.shape, K.fur ? furStuff(K.fur) : hideStuff(K.hide), { layers: K.layers }), s = this.space = new THREE.Group(); this.put = PUT[kind]; s.add(b.group); set.add(s); b.group.traverse((o) => { o.userData.castShadow = false; }); // a soft spot under each is enough
     this.u = b.mesh.material.userData.u; s.visible = false; this.head = new THREE.Vector3();
    this.eyes = K.shape.marks.eyes.map((e, i) => { const eye = new Eye(K.shape.marks.eye, K.eye); b.fix('head', eye.mesh, e); eye.mesh.quaternion.setFromEuler(new THREE.Euler(-0.05, K.look * (i ? -1 : 1), 0, 'YXZ')); return { eye }; });
    if (K.nose) { const g = new THREE.SphereGeometry(K.nose[1], 10, 7).scale(1.15, 0.85, 0.9); this.nose = b.fix('head', quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: K.nose[0], roughness: 0.3 })), true), K.shape.marks.nose); }
  }
  show(p, { clock, lid, spot, warm, near }) {
    const b = this.body, j = b.joint; this.space.visible = Boolean(p); if (!p) return; b.rest(); const S = this.kind.size * p.size, q = p.squash ?? 0; b.group.position.set(p.x, p.y + p.hop, p.z); b.group.rotation.set(p.pitch ?? 0, p.yaw + p.turn, p.roll ?? 0, 'YXZ'); b.group.scale.set(S * (1 + 0.12 * q), S * (1 - 0.16 * q), S * (1 + 0.12 * q)); this.put(j, p, clock); if (j.jaw) j.jaw.rotation.x = 0.5 * p.jaw;
    b.group.updateMatrixWorld(true); j.head.rotation.set(p.head[1], p.head[0], p.head[2], 'YXZ'); b.group.updateMatrixWorld(true); this.head.set(0, 0.03, 0.03).applyMatrix4(j.head.matrixWorld); this.space.worldToLocal(this.head); if (spot) gaze(this.eyes, spot, 0.45);
    const { eyes: e } = p; for (const { eye } of this.eyes) { const { u } = eye, own = crisp(e.lid), shut = Math.max(own, lid * (1 - own)); u.lid.value = shut; eye.mesh.scale.z = 1 - 0.3 * shut; u.happy.value = e.happy * clamp01(e.lid * 4); u.wide.value = e.wide; u.soft.value = e.soft; } if (this.u.beat) this.u.beat.value = clock; this.u.warm.value = 0.6 * warm; if (this.body.layers) b.near(near);
  }
  remove() { this.nose?.geometry.dispose(); this.nose?.material.dispose(); this.body.remove(); for (const { eye } of this.eyes) { eye.mesh.geometry.dispose(); eye.mesh.material.dispose(); } }
}

/** Who they are; so they are called where they are placed and touched. */
export const CROWD = { squirrel0: 'squirrel', squirrel1: 'squirrel', mynah: 'mynah', hedgehog: 'hedgehog', frog: 'frog' };
export class Friends {
  constructor(set) { this.all = Object.fromEntries(Object.entries(CROWD).map(([n, kind]) => [n, new Friend(set, kind)])); }
  /** A friend who looks at `to` turns its head there. */
  static facing(p, to, most = 0.7) { const h = towards([p.x, p.y + 0.35, p.z], p.yaw + p.turn, to, most, 0.45); return { ...p, look: to, head: [p.head[0] + h[0], p.head[1] + h[1], p.head[2]] }; }
  show(poses, how) { for (const [n, f] of Object.entries(this.all)) { const p = poses?.[n]; f.show(p, { ...how, lid: how.lid(n), warm: how.warm(n), spot: p ? how.spot(p.look) : null }); } }
  remove() { for (const f of Object.values(this.all)) f.remove(); }
}
/** An answer to a touch: `n` 0 a leap for joy, 1 something of its own (squirrel and mynah: tail and wings fly; hedgehog: rolls up and peeps out; frog: a great croak). */
export function answers(name, p, touch, { hold }) {
  if (!p) return; const kind = CROWD[name];
  touch.of(name, (n, t) => { p.beat += 0; if (!n) { const up = (a, d) => { const k = (t - a) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) ** 1.4 : 0; }, h = up(0.06, 0.42) + 0.5 * up(0.54, 0.34), k = hold(t, 0.14, 1.0, 0.4); p.hop += 0.17 * h; p.squash = (p.squash ?? 0) - 0.6 * h + 0.8 * up(0, 0.1); p.glad = Math.max(p.glad, k); p.beat += t; p.eyes = { ...p.eyes, lid: Math.max(p.eyes.lid, k), happy: 1 }; p.jaw = Math.max(p.jaw, 0.7 * k); return; }
    const k = hold(t, 0.14, 1.1, 0.5); if (kind === 'hedgehog') { p.squat = Math.max(p.squat, k); p.roll = (p.roll ?? 0) + 0.2 * k * Math.sin(t * 9); } else if (kind === 'frog') { p.jaw = Math.max(p.jaw, k * (0.7 + 0.3 * Math.sin(t * 15))); p.squash = (p.squash ?? 0) + 0.4 * k * Math.sin(t * 15); } else { p.poke = Math.max(p.poke, k); p.beat += t; p.turn += (kind === 'squirrel' ? 0.5 : 0.35) * k * Math.sin(t * 5); p.jaw = Math.max(p.jaw, 0.6 * k); } });
}
export { mix, smooth };
