/**
 * The puppy of "My toys" (pitara.js): it wants every toy. It is the puppy of the farm yard (mamta-janwar.js) with its own bones and fur; here it gets the light of
 * this room, and what it does with toys: sit and wag, look from the ball to the child, trot after it, turn with the top, leap over the train, run with the car.
 */
import { Janwar } from './mamta-janwar.js';
import { as, gallop, leap, loaf, sit, standing, trot, walk } from './mamta-chaal.js';
import { U as YARD } from './mamta-stuff.js';
import { dimmer } from './pitara-halka.js';
import { SIZE, V, sunlit } from './pitara-stuff.js';

/** How large it is in the room. */
export const PUP = 1.15;
export class Pilla {
  constructor(set) {
    this.group = new THREE.Group(); set.add(this.group); this.group.scale.setScalar(PUP); this.dog = new Janwar(this.group, 'pilla'); this.stuff = []; this.dog.ready.then(() => { if (this.gone || !this.dog.built) return; { const b = this.dog.body, near = b.near.bind(b); b.near = (n = 1) => near(Math.min(n, 1)); b.near(); dimmer(b.mesh, 0.030, b.low, b.low); } const made = new Set(); this.group.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial && !made.has(m)) { made.add(m); const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); try { sunlit(s); } catch (e) { console.error('[pitara] puppy', e); } }; m.customProgramCacheKey = () => `pitara-${key}`; if (this.shine) m.envMap = this.shine; m.needsUpdate = true; this.stuff.push(m); } }); });
  }
  get built() { return this.dog.built; }
  mirror(map) { this.shine = map; for (const m of this.stuff) { m.envMap = map; m.needsUpdate = true; } }
  /** All its places are given in the set's metres and turned into its own. */
  show(p, clock, far = 0) { if (!this.built) return; const q = { ...p, x: p.x / PUP, z: p.z / PUP, y: (p.y ?? 0) / PUP, ...(p.spot ? { spot: p.spot.map((v) => v / PUP) } : {}) }; YARD.beat.value = clock; YARD.setAt.value.copy(this.group.getWorldPosition(this.at ??= V())); YARD.setSize && (YARD.setSize.value = SIZE * PUP); this.dog.show(q, { clock, far }); }
  stand(more = {}) { return as(this.dog.STAND, more); }
  get home() { return this.dog.home; }
  remove() { this.gone = true; this.dog.remove(); }
}
export { as, gallop, leap, loaf, sit, standing, trot, walk };
