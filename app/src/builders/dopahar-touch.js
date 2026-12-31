/**
 * What answers a touch in "The Thirsty Crow". In every step the child can touch what it sees, and
 * it answers at once with a small act of its own; touched again it does something else. Nobody
 * has to: nothing waits for a touch, no voice stops for it, and it leaves nothing behind. Where
 * the pointer rests there is a soft breath of light, no ring and no arrow.
 *
 *   the crow       fluffs up his feathers and is glad  ·  hops and beats his wings
 *   the squirrel   stands up and claps                 ·  leaps once round itself
 *   the tap        one drop falls   ·  it coughs: only dust
 *   the tree       the wind goes through it            ·  leaves come down
 *   the ground     a puff of dust                      ·  a small whirl of dust runs along
 *   the trough     dust jumps up                       ·  the dust turns round in it
 *   the pebbles    jump and click; in steps 7 and 8 he takes one and drops it in: plop, and the water rises
 *   the pot        rocks, and rings run over the water ·  it hops, and the light in it flares up
 *
 * Here is only what is touched, where, and since when. The one thing that was touched rests a
 * third of a second; all others answer at once. Registers nothing.
 */
import { during } from './dopahar-stuff.js';

export const THINGS = ['crow', 'squirrel', 'pot', 'tap', 'trough', 'tree', 'ground', 'pebbles'];
export const LONG = 2.6, REST = 0.35;

export class Touches {
  /** `el`: where the unseen boxes hang that a pointer can meet. */
  constructor(el) {
    this.el = el; this.list = []; this.i = -1; this.t = 0; this.at = {}; this.warm = {};
    this.hits = THINGS.map((name) => { const over = new Set(); this.warm[name] = 0; return { name, over, box: this.target(name, over) }; });
  }
  /** One unseen box. A mouse that has not moved yet points along the floor from the middle of the room (its ray begins at nought): that means nothing. */
  target(name, over) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: 1, height: 1, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.touch = name;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (this.open(name) && ray.ray.origin.lengthSq() > 1e-4) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (this.open(name)) this.touch(name); }); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  open(name) { return Boolean(this.at[name]) && this.t > 0.2 && this.t - (this.list.findLast((p) => p.name === name)?.at ?? -9) > REST; }
  touch(name) { this.list.push({ name, at: this.t, n: this.list.filter((p) => p.name === name).length + 1 }); if (this.list.length > 40) this.list.shift(); }
  /** Called first in every frame: a new step, or a step begun again, knows of no touch. */
  see(i, t) { if (i !== this.i || t < this.t - 0.4) this.list = []; this.i = i; this.t = t; }
  /** How `name` was touched last: { s: seconds since then, n: the how manieth touch, odd: whether it gives the first answer }; or null. */
  felt(name, i = this.i, t = this.t) { if (i !== this.i) return null; const p = this.list.filter((q) => q.name === name && t >= q.at).at(-1); return p && t - p.at < LONG ? { s: t - p.at, n: p.n, odd: p.n % 2 === 1 } : null; }
  /** `at`: { name: [x, y, z, wide, high] } in the room: what is there to be touched now. */
  show(at, dt, clock, halo) {
    this.at = at; for (const { name, over, box } of this.hits) {
      const p = at[name]; if (p && box.object3D) { box.object3D.position.set(p[0], p[1], p[2]); box.object3D.rotation.y = Math.atan2(-p[0], 0.22 - p[2]); box.object3D.scale.set(p[3], p[4], 1); }
      this.warm[name] += ((p && over.size ? 1 : 0) - this.warm[name]) * Math.min(1, dt * 8); const w = this.warm[name]; if (p && w > 0.02) halo.add(p[0], p[1], p[2] - 0.15, p[3] * 2.2, p[4] * 1.9, '#ffe9c4', (0.3 + 0.07 * Math.sin(clock * 3.2)) * w);
    }
  }
  remove() { for (const h of this.hits) h.box.remove(); }
}
/** How far an answer is on: quickly there, softly gone. */
export const on = (f, long = 1.6, soft = 0.2) => (f ? during(f.s, 0, long, soft) : 0);
