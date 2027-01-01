/**
 * The myna who keeps the clock in "What time is it? O'clock" (samay.js): brown, with a black head, a yellow beak and yellow round
 * the eye, and white in the wing. She sits on the ledge of the dial, and rides on the long hand once all the way round.
 * Registers nothing.
 */
import { merge } from './samay-dial.js';
import { TAU, clamp01, mix, shady, smooth } from './samay-stuff.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BROWN = '#7a4f35', DARK = '#2b2320', PALE = '#b98a66', WHITE = '#f4ead8', GOLD = '#f2a516', at = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
/** One feather: long, thin, round at its end, a little hollow. */
function feather(long, wide, color, matrix) { const g = new THREE.PlaneGeometry(1, 1, 2, 2), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const k = 0.5 - p.getY(i), w = wide * Math.sin(Math.PI * Math.min(1, 0.22 + 0.72 * k)) ** 0.7; p.setXYZ(i, p.getX(i) * w, -0.12 * wide * (4 * p.getX(i) ** 2), k * long); } g.computeVertexNormals(); return [{ geometry: g, matrix, color }, { geometry: g.clone().applyMatrix4(new THREE.Matrix4().makeTranslation(0, -0.0006, 0)), matrix, color }]; }
/** A body turned round its length: [along, how high, how wide, how far up its middle]. */
export function sleeve(rows, n = 14) { const p = [], uv = [], list = []; rows.forEach(([z, h, w, y], j) => { for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU; p.push(Math.sin(a) * w, y + Math.cos(a) * h, z); uv.push(i / n, j / rows.length); } }); for (let j = 0; j < rows.length - 1; j += 1) for (let i = 0; i < n; i += 1) { const a = j * (n + 1) + i, b = a + n + 1; list.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(list); g.computeVertexNormals(); return g; }

export class Maina {
  constructor(set) {
    const dull = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMapIntensity: 0.4, side: THREE.DoubleSide }), wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, envMapIntensity: 1.1 }); this.stuff = [dull, wet];
    const g = this.group = new THREE.Group(), body = this.body = new THREE.Group(), head = this.head = new THREE.Group(), tail = this.tail = new THREE.Group(); g.add(body); body.add(head, tail); body.position.y = 0.072; head.position.set(0, 0.040, 0.055); tail.position.set(0, -0.006, -0.066); set.add(g); g.scale.setScalar(2.3);
    const add = (on, kind, ...parts) => { const list = parts.flat().map(({ geometry: q, matrix, color }) => { const g = q.index ? q.toNonIndexed() : q.clone(), n = g.getAttribute('position').count, c = new THREE.Color(color), all = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) all.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(all, 3)); g.deleteAttribute('uv'); if (matrix) g.applyMatrix4(matrix); q.dispose(); return g; }), m = shady(new THREE.Mesh(merge(list), kind === 'eye' || kind === 'painted' ? wet : dull), on === body || kind === 'plain' && on !== head, true); on.add(m); return m; };
    add(body, 'cloth', { geometry: sleeve([[-0.078, 0.006, 0.006, -0.008], [-0.066, 0.020, 0.020, -0.006], [-0.040, 0.034, 0.034, -0.002], [-0.005, 0.044, 0.042, 0.0], [0.028, 0.043, 0.039, 0.008], [0.050, 0.034, 0.031, 0.022], [0.064, 0.024, 0.023, 0.034], [0.074, 0.010, 0.010, 0.044]]), color: BROWN, shade: [0.72, 1.16] });
    add(body, 'cloth', { geometry: new THREE.SphereGeometry(1, 9, 6), matrix: at(0, -0.012, 0.012, -0.25, 0, 0, [0.0345, 0.0345, 0.046]), color: PALE });
    add(head, 'cloth', { geometry: new THREE.SphereGeometry(1, 13, 9), matrix: at(0, 0.012, 0.010, 0, 0, 0, [0.0285, 0.0285, 0.0320]), color: DARK }, { geometry: new THREE.SphereGeometry(1, 9, 6), matrix: at(0, -0.010, 0.002, 0.5, 0, 0, [0.0265, 0.030, 0.0265]), color: DARK }, ...[0, 1, 2, 3].map((i) => ({ geometry: new THREE.ConeGeometry(0.0055, 0.022, 5), matrix: at(0, 0.037 - 0.002 * i, 0.012 - 0.010 * i, -0.7 - 0.12 * i), color: DARK })));
    add(head, 'painted', { geometry: new THREE.ConeGeometry(0.0092, 0.036, 9), matrix: at(0, 0.010, 0.055, Math.PI / 2 + 0.06, 0, 0, [0.8, 1, 1]), color: GOLD }, { geometry: new THREE.ConeGeometry(0.0068, 0.026, 8), matrix: at(0, 0.0045, 0.050, Math.PI / 2 + 0.10, 0, 0, [0.8, 1, 0.8]), color: '#d98a10' }, ...[-1, 1].flatMap((s) => [{ geometry: new THREE.SphereGeometry(1, 9, 6), matrix: at(s * 0.0232, 0.0150, 0.0215, 0, s * 0.95, 0, [0.0125, 0.0100, 0.0055]), color: GOLD }]));
    add(head, 'eye', ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.0068, 9, 7), matrix: at(s * 0.0262, 0.0165, 0.0245), color: '#1c0d08' }))); add(head, 'plain', ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.0019, 6, 5), matrix: at(s * 0.0312, 0.0200, 0.0278), color: '#ffffff' })));
    add(tail, 'plain', ...[-2, -1, 0, 1, 2].flatMap((i) => feather(0.080 - 0.006 * Math.abs(i), 0.021, Math.abs(i) === 2 ? WHITE : '#2b1c15', at(i * 0.0035, 0.002 * (2 - Math.abs(i)), 0, 0.20, Math.PI + i * 0.10, 0)))); 
    this.wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.030, 0.026, 0.026); body.add(w); const list = []; for (let i = 0; i < 8; i += 1) { const long = 0.120 - 0.007 * i, a = s * (0.02 + i * 0.13); list.push(...feather(long, 0.024, i < 4 && i > 0 ? (i % 2 ? '#3a271c' : '#2c1d15') : '#4a3022', at(0, -0.0012 * i, 0.004 * -i, 0, Math.PI - a, 0))); } for (let i = 0; i < 4; i += 1) list.push(...feather(0.038, 0.020, WHITE, at(s * 0.004, 0.0022, -0.050 - 0.004 * i, 0, Math.PI - s * (0.10 + i * 0.16), 0))); for (let i = 0; i < 6; i += 1) list.push(...feather(0.055 - 0.003 * i, 0.024, '#6a4531', at(s * 0.002, 0.0042, -0.002 * i, 0, Math.PI - s * (0.05 + i * 0.17), 0))); add(w, 'plain', ...list); return w; });
    this.legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.015, 0, 0.004); g.add(l); add(l, 'painted', { geometry: new THREE.CylinderGeometry(0.0030, 0.0026, 0.046, 6), matrix: at(0, 0.023, 0), color: GOLD }, ...[-0.5, 0, 0.5].map((a) => ({ geometry: new THREE.CylinderGeometry(0.0016, 0.0024, 0.026, 5), matrix: at(Math.sin(a) * 0.011, 0.002, Math.cos(a) * 0.011, Math.PI / 2, 0, -a), color: GOLD })), { geometry: new THREE.CylinderGeometry(0.0016, 0.0024, 0.018, 5), matrix: at(0, 0.002, -0.008, Math.PI / 2), color: GOLD }); return l; });
  }
  /**
   * `at`: her feet, in the set; `turn`; `up`: how high the beak; `look`: [aside, up, tilt]; `fly` 0 to 1 how open the wings
   * are, `beat` where they are in their stroke; `hop` how high off the ground; `lean` forward.
   */
  pose({ at: p, turn = 0, look = [0, 0, 0], fly = 0, beat = 0, hop = 0, lean = 0, bob = 0, size = 1 }) {
    this.group.scale.setScalar(2.3 * size);
    this.group.position.set(p[0], p[1] + hop, p[2]); this.group.rotation.set(0, turn, 0); this.body.rotation.x = -0.34 + 0.30 * fly + lean; this.body.position.y = 0.066 - 0.012 * bob; this.head.rotation.set(0.34 - look[1] - lean * 0.8 - 0.25 * fly, look[0], look[2]); this.tail.rotation.x = 0.16 + 0.25 * bob - 0.2 * fly;
    const flap = Math.sin(beat * TAU); this.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(mix(0.10, 0, fly), s * mix(-0.04, 1.28, smooth(fly)), s * mix(-1.18, 0.10 + 0.85 * flap, smooth(fly)), 'ZYX'); w.scale.setScalar(1 + 0.35 * fly); }); this.legs.forEach((l) => { l.rotation.x = 1.2 * clamp01(fly * 1.4 - 0.2); l.scale.y = 1 - 0.35 * fly; });
  }
  remove() { for (const m of this.stuff) m.dispose(); }
}
