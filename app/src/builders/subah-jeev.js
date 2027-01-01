/**
 * The two birds of "Action words" (subah.js): the white duck that swims and the kingfisher that flies. Where each is and how it moves comes from subah-natak.js as numbers;
 * this puts it on. `swims()`: the feet push in turn under the water, the body rocks, the head goes before. Registers nothing.
 */
import { Janwar, letDuckGo } from './subah-battakh.js';
import { U as DU } from './subah-battakh-stuff.js';
import { Kilkila, SIZE, stand } from './subah-kilkila.js';
import { U as KU, forgetNoise, freshNoise } from './subah-kilkila-stuff.js';
import { WATER } from './subah-gaon.js';
import { TAU, clamp01, mix, quiet, smooth } from './subah-stuff.js';

/** How large the duck is, and how deep she lies in the water (her own metres, times her size). */
export const DUCK = 1.32, DEEP = 0.150;
/** One foot at phase `f`: spread wide it pushes back under the water, then it folds and is drawn up and forward. */
const paddle = ([x, , z], f, k) => { const p = ((f % 1) + 1) % 1, D = 0.56; if (p < D) { const q = p / D, e = 0.5 - 0.5 * Math.cos(Math.PI * q); return [x * 1.12, mix(0.012, 0.0, Math.sin(Math.PI * q)) + 0.02 * k * q, z + k * mix(0.075, -0.085, e), 0.1 * k * q, k * mix(-0.35, 1.05, q)]; } const q = (p - D) / (1 - D), e = smooth(q); return [x, 0.02 * k + 0.045 * k * Math.sin(Math.PI * q), z + k * mix(-0.085, 0.075, e), 0.5 * k * Math.sin(Math.PI * q), k * mix(1.05, -0.35, e)]; };
export function swims(P, home, { beat, much = 1, clock = 0 }) { const a = beat * TAU, s = Math.sin(a + 0.5); return { ...P, feet: [paddle(home[0], beat, much), paddle(home[1], beat + 0.5, much)], roll: P.roll + 0.055 * much * s + 0.012 * Math.sin(clock * 1.3), side: P.side + 0.05 * much * s, pitch: P.pitch - 0.04 + 0.018 * Math.sin(2 * a), neck: [P.neck[0] - 0.05 * much * s, P.neck[1] + 0.07 * much * Math.sin(2 * a - 0.6)], head: [P.head[0], P.head[1] - 0.05 * much * Math.sin(2 * a - 0.6), P.head[2]], tail: [P.tail[0] + 0.12, 0.16 * much * Math.sin(a - 1)] }; }

export class Jeev {
  constructor(set) { this.set = set; this.duck = new Janwar(set, 'battakh'); this.duck.space.scale.setScalar(DUCK); freshNoise(); const b = this.bird = new Kilkila(), g = this.air = new THREE.Group(); g.add(b.group); set.add(g); for (const o of [this.duck.space, g]) o.visible = false; g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; } }); }
  get done() { return Boolean(this.duck.built); }
  /** `duck`: { at: [x, z], y, yaw, pose }; `bird`: { at: [x, y, z], yaw, pitch, roll, pose: what `stand()` takes }. */
  show({ duck, bird }, clock, lens) {
    DU.beat.value = KU.beat.value = clock; /* where the water stands, for what is under it */ DU.wet.value = duck && (duck.y ?? 0) < WATER + 0.02 ? new THREE.Vector3(0, WATER, 0).applyMatrix4(this.set.matrixWorld).y : -99; const D = this.duck, B = this.bird; D.space.visible = Boolean(duck && D.built); this.air.visible = Boolean(bird); if (D.space.visible) { D.space.position.set(duck.at[0], duck.y ?? 0, duck.at[1]); D.space.rotation.y = duck.yaw; D.space.updateMatrixWorld(true); D.show(duck.pose(D), { clock, far: duck.far ?? (lens ? 1 : 0) }); }
    if (bird) { this.air.position.set(...bird.at); this.air.rotation.set(0, bird.yaw, 0); B.pose(stand({ ...bird.pose, up: (bird.pose?.up ?? -0.105) })); this.air.updateMatrixWorld(true); }
  }
  remove() { this.duck.remove(); this.bird.remove(); this.air.removeFromParent(); letDuckGo(); forgetNoise(); }
}
void SIZE; void clamp01; void quiet;
