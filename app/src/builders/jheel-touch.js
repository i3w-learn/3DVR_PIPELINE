/**
 * What can be touched by the lake of "Day and night" (jheel.js): the plain balls nobody sees of the flower garden (phulwari-touch.js), and the
 * water, a wide flat thing that also remembers where it was touched. Registers nothing.
 */
import { Touch } from './phulwari-touch.js';

export class Fingers extends Touch {
  /** The water: a flat piece of it before the shore; `at` is where the finger met it. */
  lake(name, height, [x0, x1], [z0, z1]) {
    const thing = this.add(name, 1, () => { thing.at.set((x0 + x1) / 2, height, (z0 + z1) / 2); }); const { el } = thing; thing.spots = []; el.setAttribute('geometry', { primitive: 'plane', width: x1 - x0, height: z1 - z0 }); el.object3D.rotation.x = -Math.PI / 2; el.addEventListener('click', (e) => { const p = e.detail?.intersection?.point, last = thing.list.at(-1); if (p && last && last.at === this.now) last.spot = this.el.object3D.worldToLocal(p.clone()); }); return thing;
  }
  /** As `of`, with the place that was touched. */
  spots(name, each) { for (const { n, at, spot } of this.things.get(name)?.list ?? []) { const t = this.now - at; if (spot && t > 0 && t < 4.2) each(n, t, spot); } }
}
