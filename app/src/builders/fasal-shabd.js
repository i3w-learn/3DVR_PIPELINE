/**
 * The words in the sky over the hen's house: the English one great, solid and red with a clean
 * light edge, the Hindi small and dark under it. The letters are made as those of kila-word.js.
 *
 * Registers nothing.
 */
import { flatWord, solidWord } from './kila-word.js';
import { loadOutlines } from './letter3d.js';
import { after, clamp01, pop } from './fasal-stuff.js';

export class Words {
  /** `list`: of each step { big: rows, small } */
  constructor(set, list) {
    this.all = []; loadOutlines().then((font) => {
      if (this.gone) return; this.all = list.map(({ big, small }) => { if (!big) return null; const g = new THREE.Group(), long = Math.max(...big.map((r) => r.length)), cap = big.length > 1 ? 0.3 : long > 8 ? 0.3 : long > 6 ? 0.36 : 0.44, row = cap * 1.42, parts = big.map((r, i) => { const m = solidWord(font, r, cap); m.position.y = (big.length - 1 - i) * row; g.add(m); return m; }), under = flatWord(small, 0.2); under.position.set(0, -0.27, 0.05); g.add(under); g.visible = false; g.userData = { parts, under, wide: Math.max(...parts.map((m) => m.userData.wide)) }; set.add(g); return g; }); this.ready = true;
    });
  }
  begin() { for (const g of this.all) if (g) g.visible = false; }
  /** The word of step `i` since second `from` of now `t`; `gone` 0 to 1: how far it has left again. `at`: [x, y, z, size]. */
  say(i, from, t, gone, at, clock) {
    const g = this.all[i], k = 1 - gone; if (!g || k < 0.01 || t < from) return; g.visible = true; g.position.set(at[0], at[1] + 0.01 * Math.sin(clock * 0.9) + 0.12 * gone, at[2]); g.scale.setScalar(k * at[3]);
    const { parts, under } = g.userData; parts.forEach((m, n) => { const s = pop(t, from + n * 0.22, 0.45); m.visible = s > 0.01; m.scale.setScalar(Math.max(0.001, s)); }); const s = after(t, from + parts.length * 0.2 + 0.1, 0.35); under.visible = s > 0.01; under.material.opacity = clamp01(s * k);
  }
  remove() { this.gone = true; }
}
