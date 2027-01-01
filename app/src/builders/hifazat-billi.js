/**
 * The kitten of "Safe at home" (hifazat.js): silver grey and white, curious about everything it had better leave alone.
 *
 * Its shape is its own (tools/build/hifazat-billi.js); bones, fur and gaits are those of the farm yard's animals (mamta-janwar.js). Two ways to be: it goes
 * about on its own feet (`show`), or somebody holds it (`held`: where its breast is, how it is turned), its hind legs hanging, its fore paws over an arm.
 */
import { Janwar } from './mamta-janwar.js';
import { as, gallop, loaf, sit, standing, trot, walk } from './mamta-chaal.js';
import { U as YARD } from './mamta-stuff.js';
import { clamp01, mix, smooth } from './hifazat-stuff.js';

/** How much larger than a kitten of the yard: children must see its face. */
export const BIG = 1.7;
const KIND = { own: 8, layers: 2, fur: { long: 0.0074, fine: 30, gloss: 0.20, lift: 0.85 }, fold: 0.80, eye: { iris: '#8a9a62', rim: '#3a3b26', skin: '#bfb9b1', lash: '#4a4246', white: '#46504a', lashes: 0, big: 0.85, flat: 1.0, ring: 0.10, pupil: 0.66, clear: 1, spark: 0.9 }, breath: 3.4, whiskers: 0.036 };
const TYPES = { Uint16Array, Int8Array, Uint8Array };
let file = null; const shape = () => (file ??= fetch('assets/textures/hifazat_billi.bin').then((r) => { if (!r.ok) throw new Error(`hifazat_billi.bin: ${r.status}`); return r.arrayBuffer(); }).then((b) => { const long = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, long))), lists = {}; for (const [n, kind, from, count] of head.arrays) lists[n] = new TYPES[kind](b, 4 + long + from, count); return { ...head, ...lists }; }));

export class Billi {
  constructor(set) {
    this.group = new THREE.Group(); this.group.scale.setScalar(BIG); set.add(this.group); const cat = this.cat = Object.assign(Object.create(Janwar.prototype), { name: 'hifazat', kind: KIND, space: new THREE.Group(), extras: [] }); this.group.add(cat.space);
    this.ready = shape().then((s) => { if (this.gone) return; cat.build(s); const b = cat.body, near = b.near.bind(b); b.near = (n = 2) => near(Math.min(n, this.layers ?? 2)); }).catch((e) => console.error('[hifazat] no kitten', e));
  }
  get built() { return !!this.cat.built; }
  get home() { return this.cat.home; }
  shown(on) { this.group.visible = on; }
  /** Where the feet stand when it stands at rest, and a pose that is so but for what is given; all in the kitten's own metres. */
  stand(more = {}) { return as(this.cat.STAND, more); }
  /** On its own feet: `p` a pose (mamta-chaal.js) whose x, y, z are the set's metres; `spot`: what it looks at, in the room. */
  show(p, clock, far = 0) { if (!this.built) return; this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.updateMatrixWorld(true); this.pose({ ...p, x: p.x / BIG, y: (p.y ?? 0) / BIG, z: p.z / BIG }, clock, far); }
  /** In somebody's arms: `at` where its breast is, `turn` (a quaternion) which way it lies; `p`: what face, neck and paws do. */
  held(at, turn, p, clock, far = 0) { if (!this.built) return; const c = this.cat.body.at.chest; this.group.quaternion.copy(turn); this.group.position.set(-c[0] * BIG, -c[1] * BIG, -c[2] * BIG).applyQuaternion(turn).add(at); this.group.updateMatrixWorld(true); this.pose({ ...p, x: 0, y: 0, z: 0, yaw: 0 }, clock, far); }
  pose(p, clock, far) { const spot = p.spot ? this.cat.space.worldToLocal(new THREE.Vector3(...p.spot)).toArray() : null; YARD.beat.value = clock; YARD.setAt.value.copy(this.group.getWorldPosition(this.at ??= new THREE.Vector3())); YARD.setSize.value = this.group.getWorldScale(this.size ??= new THREE.Vector3()).x; this.cat.show({ ...p, spot }, { clock, far }); }
  /** The pose of one who is carried: upright, the hind legs hang, the fore paws lie ahead over the arm. `kick`: how much the hind paws play. */
  carried(clock, more = {}) { const h = this.home, k = Math.sin(clock * 2.1), q = Math.sin(clock * 2.1 - 1.1); return this.stand({ hip: [-0.004, 0.012], arch: -0.12, pitch: 0, feet: [[h[0][0] * 1.0, 0.040, h[0][2] + 0.040, 0.5, 0.9], [h[1][0] * 1.0, 0.040, h[1][2] + 0.040, 0.5, 0.9], [h[2][0] * 1.15, 0.006 + 0.004 * k, h[2][2] + 0.022, -0.5, 0.5], [h[3][0] * 1.15, 0.006 + 0.004 * q, h[3][2] + 0.022, -0.5, 0.5]], tail: [-0.9, 0.3], wag: 0.5, smile: 0.8, eyes: { lid: 0.20, happy: 0 }, ...more }); }
  /** A place of a bone, in the room of the set. */
  spot(name, at) { return this.group.parent.worldToLocal(this.cat.space.localToWorld(this.cat.spot(name, at))); }
  glow(k) { if (this.built) this.cat.glow(k); }
  remove() { this.gone = true; this.cat.remove(); this.group.removeFromParent(); }
}
/** It puts out one fore paw (`i` 0 left, 1 right) to a place ahead: `k` 0 to 1. */
export const pats = (p, i, k, [x, y, z]) => (k <= 0 ? p : as(p, { feet: p.feet.map((f, n) => (n === i ? [mix(f[0], x, k), mix(f[1], y, k), mix(f[2], z, k), 0.25 * Math.sin(Math.PI * clamp01(k)) + 0.1 * k, 0.9 * smooth(k)] : f)) }));
export { as, gallop, loaf, sit, standing, trot, walk };
