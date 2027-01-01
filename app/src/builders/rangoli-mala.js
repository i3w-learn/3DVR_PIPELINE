/**
 * The string of the marigold garland in "Patterns" (rangoli.js): it goes from the girl's hand over the wall, along the six places,
 * to her brother's hand, and once the garland is done the two hold it up. The heads that slide on it are things of the row
 * (rangoli-katar.js). Registers nothing.
 */
import { string } from './rangoli-katar.js';
import { TAU, shady } from './rangoli-stuff.js';

const ROWS = 60, SIDES = 5, THICK = 0.0075;
export class Mala {
  constructor(set) {
    const g = this.g = new THREE.BufferGeometry(), n = (ROWS + 1) * (SIDES + 1), id = []; for (const k of ['position', 'normal']) { const a = new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } for (let i = 0; i < ROWS; i += 1) for (let j = 0; j < SIDES; j += 1) { const a = i * (SIDES + 1) + j, b = a + 1, c = a + SIDES + 1, d = c + 1; id.push(a, b, c, b, d, c); } g.setIndex(id); this.stuff = new THREE.MeshStandardMaterial({ color: '#f1e3c2', roughness: 0.9 }); this.mesh = shady(new THREE.Mesh(g, this.stuff), true, true); this.mesh.frustumCulled = false; this.mesh.visible = false; set.add(this.mesh); this.was = -1;
  }
  /** `k`: how much of it is there (it is drawn from her hand to his), `up`: how far it is held up. */
  show(k, up) {
    this.mesh.visible = k > 0.01; if (!this.mesh.visible) { this.was = -1; return; } this.g.setDrawRange(0, Math.round(k * ROWS) * SIDES * 6); if (this.was === up) return; this.was = up; const P = this.g.attributes.position, N = this.g.attributes.normal, at = Array.from({ length: ROWS + 1 }, (_, i) => string(i / ROWS, up)), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i <= ROWS; i += 1) { const p = at[i], q = at[Math.min(ROWS, i + 1)], o = at[Math.max(0, i - 1)]; t.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); a.set(0, 0, 1).cross(t).normalize(); b.crossVectors(t, a); for (let j = 0; j <= SIDES; j += 1) { const w = (j / SIDES) * TAU, c = Math.cos(w), s = Math.sin(w), n = i * (SIDES + 1) + j, d = [0, 1, 2].map((m) => a.getComponent(m) * c + b.getComponent(m) * s); N.setXYZ(n, ...d); P.setXYZ(n, p[0] + d[0] * THICK, p[1] + d[1] * THICK, p[2] + d[2] * THICK); } } P.needsUpdate = true; N.needsUpdate = true;
  }
  remove() { this.stuff.dispose(); }
}
