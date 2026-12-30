/**
 * The little tree at the foot of the hill ("Jack and Jill"): a sapling as tall as a
 * child's chest, with five big buds. With every right answer of the game one opens; in
 * the golden evening they water it, and all five are open.
 *
 * `bloom(open, s)`: how far each is open, 0 to 1; `shake`: how much it nods (water falls
 * on it, a hand has touched it).
 */
import { finished } from './finish-kit.js';
import { net } from './jadu-face.js';
import { TAU, V, YOUNG, land, mix, quiet, smooth } from './panghat-stuff.js';

/** Where the five sit on it, from its foot, and what colour each has. */
export const BUDS = [[-0.17, 0.66, 0.14, '#ff8fb4'], [0.15, 0.74, 0.14, '#ffd23c'], [-0.02, 0.88, 0.12, '#ffffff'], [0.2, 0.52, 0.17, '#ff7a5c'], [-0.04, 0.6, 0.21, '#b78cf0']];

/** One flower with two rounds of petals, 1 across, looking to +z. */
function flower(color) {
  const parts = []; for (const [ring, many, size, up] of [[0, 7, 0.5, 0.0], [1, 6, 0.34, 0.05]]) for (let i = 0; i < many; i += 1) {
    const q = ((i + ring * 0.5) / many) * TAU; parts.push({ geometry: net(3, 2, (p, w) => { const k = p / 3, v = w - 1, r = size * (0.12 + 0.88 * k), h = size * 0.38 * Math.sin(Math.PI * Math.min(0.95, 0.16 + 0.76 * k)) ** 0.75 * v, z = up + size * (0.3 * k * k - 0.16 * k ** 4) + 0.05 * size * Math.abs(v) * k; return [Math.cos(q) * r - Math.sin(q) * h, Math.sin(q) * r + Math.cos(q) * h, z]; }, { spread: [0.1, 0.1] }), color: ring ? new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35) : color, shade: [0.78, 1.06], kind: 'satin' });
  }
  parts.push({ geometry: new THREE.SphereGeometry(0.1, 8, 5), matrix: new THREE.Matrix4().makeTranslation(0, 0, 0.09), color: '#f0a01c', kind: 'sugar' }); const m = finished(parts, { casts: false }); m.material.side = THREE.DoubleSide; return m;
}

export class Young {
  /** `wood`: what makes a trunk (Wood of panghat-green.js), `leaves`: what makes leaves; `stuff`: the bark and the leaf of the big tree. */
  constructor(set, { Wood, foliage, stuff }) {
    const s = new Wood(), heaps = []; s.limb([V(0.01, -0.06, 0), V(-0.012, 0.22, 0.004), V(0.012, 0.46, 0), V(0, 0.76, 0)], 0.021, 0.008, 6, 6, 0.012, 0.3);
    for (const [x, y, z, r] of [[-0.17, 0.62, 0.05, 0.14], [0.16, 0.68, 0.04, 0.14], [0.0, 0.84, 0.0, 0.17], [0.17, 0.48, 0.09, 0.1], [-0.06, 0.54, 0.11, 0.11], [-0.12, 0.74, -0.06, 0.13], [0.1, 0.8, -0.06, 0.13]]) { heaps.push([V(x, y, z), r]); if (Math.abs(x) > 0.1) s.limb([V(0, y - 0.16, 0), V(x * 0.55, y - 0.07, z * 0.6), V(x, y, z)], 0.01, 0.004, 4, 3, 0, 0.3); }
    const wood = quiet(new THREE.Mesh(s.done(), stuff.wood), true), leaves = quiet(new THREE.Mesh(foliage(heaps, { thick: 420, card: 0.075, seed: 61, middle: V(0, 0.62, -0.1) }), stuff.leaf), false, true); this.group = new THREE.Group(); this.group.add(wood, leaves); this.group.position.set(YOUNG.x, land(YOUNG.x, YOUNG.z), YOUNG.z); this.leaves = leaves;
    this.flowers = BUDS.map(([x, y, z, color], i) => { const m = flower(color); m.position.set(x, y, z); m.rotation.set(-0.12 + 0.1 * (i % 3), x * 1.5, i); this.group.add(m); return m; }); set.add(this.group); for (const o of this.group.children) o.frustumCulled = false;
  }
  /** Where flower `i` is, as the set counts. */
  at(i) { const [x, y, z] = BUDS[i], p = this.group.position; return [p.x + x, p.y + y, p.z + z + 0.06]; }
  bloom(open, clock, shake = 0) {
    this.group.rotation.z = 0.018 * Math.sin(clock * 0.9) + 0.05 * Math.sin(clock * 9) * shake; this.group.rotation.x = 0.03 * Math.sin(clock * 7.3) * shake;
    this.flowers.forEach((m, i) => { const k = open[i], e = smooth(k), s = mix(0.075, 0.24, e) * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, k * 1.15))) * (1 + 0.02 * Math.sin(clock * 1.6 + i)); m.scale.set(s * mix(0.62, 1, e), s * mix(0.62, 1, e), s * mix(1.7, 1, e)); m.rotation.z = i + 0.5 * e; });
  }
}
