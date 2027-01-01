/**
 * The boy's friend in "Three-letter words" (nauka.js): a small kingfisher that sits on the end of the bamboo hoop, above the lanterns. It looks at each letter
 * as it comes, bobs, and at every finished word it hops up with its wings spread. White-throated kingfisher: brown head, white breast, blue back, red bill.
 * A sum of the lesson's clock. Registers nothing.
 */
import { Heap } from './nauka-naav.js';
import { TAU, clamp01, drift, mix, quiet, shady, smooth } from './nauka-stuff.js';

const C = (h) => new THREE.Color(h), V = (...a) => new THREE.Vector3(...a);
/** A round body: middle, half sizes, colour from the way a place looks; `lean` turns it about x. */
const egg = (h, [x, y, z], [a, b, c], paint, lean = 0, n = 9, m = 12) => { const M = new THREE.Matrix4().makeRotationX(lean), v = V(); return h.net(n, m, (u, w) => { const t = u * Math.PI, s = w * TAU, q = [Math.sin(t) * Math.sin(s), Math.cos(t), Math.sin(t) * Math.cos(s)]; v.set(q[0] * a, q[1] * b, q[2] * c).applyMatrix4(M); return { p: [x + v.x, y + v.y, z + v.z], c: paint(q), k: 0 }; }); };

export class Kilkila {
  constructor(on, size = 1) {
    const brown = C('#8a3f1c'), white = C('#fff6e6'), blue = C('#0d86c9'), deep = C('#0a5a9c'), bright = C('#19b4e0'), red = C('#e2381c'), dark = C('#1c1210'); this.stuff = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.7, side: THREE.DoubleSide }); this.group = new THREE.Group(); this.group.scale.setScalar(size); on.add(this.group); this.body = new THREE.Group(); this.group.add(this.body);
    const b = new Heap(); egg(b, [0, 0.115, 0], [0.066, 0.100, 0.070], (q) => (q[2] < -0.25 ? blue : q[2] > 0.15 && q[1] > -0.35 && Math.abs(q[0]) < 0.8 ? white : brown), -0.28, 8, 11); /* tail */ b.net(4, 4, (u, w) => { const s = w * 2 - 1; return { p: [s * mix(0.030, 0.026, u), mix(0.045, -0.085, u), mix(-0.050, -0.105, u) + 0.008 * (1 - s * s)], c: u > 0.7 ? deep : blue, k: 0 }; }); for (const s of [-1, 1]) b.bar([[s * 0.022, 0.035, 0.008], [s * 0.024, 0.004, 0.012], [s * 0.024, 0.002, 0.034]], 0.007, red, { round: 5, rows: 4, k: 0 });
    const head = new Heap(); egg(head, [0, 0.022, 0.008], [0.060, 0.056, 0.064], (q) => (q[1] < -0.30 && q[2] > 0.15 ? white : brown), 0, 8, 11); /* the great red bill, two halves */ for (const s of [1, -1]) head.net(3, 5, (u, w) => { const a = w * TAU, r = 0.021 * (1 - u) ** 0.8 + 0.001; return { p: [Math.cos(a) * r * 0.8, 0.012 + s * 0.006 * (1 - u) + Math.sin(a) * r * 0.75, 0.055 + u * 0.115], c: red, k: 0 }; }); for (const s of [-1, 1]) { egg(head, [s * 0.044, 0.032, 0.040], [0.0150, 0.0165, 0.0150], () => dark, 0, 5, 7); egg(head, [s * 0.052, 0.040, 0.052], [0.0044, 0.0044, 0.0044], () => C('#ffffff'), 0, 3, 5); }
    const wing = new Heap(); /* folded it lies along the side; it turns about the shoulder */ wing.net(6, 4, (u, w) => { const e = w * 2 - 1, broad = 0.040 * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.80)) ** 0.7; return { p: [0.012 * (1 - e * e) * (1 - u) + 0.004, -u * 0.150, e * broad - 0.030 * u], c: u < 0.22 ? brown : u > 0.72 ? dark.clone().lerp(deep, 0.4) : e > 0.2 ? bright : blue, k: 0 }; });
    const mesh = (heap) => { const m = shady(new THREE.Mesh(heap.made(), this.stuff), false, false); m.frustumCulled = false; return m; }; this.trunk = mesh(b); this.body.add(this.trunk); this.neck = new THREE.Group(); this.neck.position.set(0, 0.205, 0.022); this.head = mesh(head); this.neck.add(this.head); this.body.add(this.neck); const g = wing.made(); this.wings = [1, -1].map((s) => { const o = new THREE.Group(), m = shady(new THREE.Mesh(g, this.stuff), false, false); m.scale.set(s * 1.0, 1 + 0, 1); o.rotation.order = 'ZXY'; o.position.set(s * 0.058, 0.170, -0.012); o.add(m); this.body.add(o); return o; }); void quiet;
  }
  /** `turn` where it looks (0 to the child, 1 to the letters), `joy` 0 to 1 while a word is finished, `q` seconds of that joy; `nod` a small bow; `call` how far the bill is lifted. */
  show(clock, { turn = 0, joy = 0, q = 0, nod = 0 }) {
    const hop = joy * Math.abs(Math.sin(q * 6.2)), beat = joy * (0.75 + 0.55 * Math.sin(q * 38)), quick = smooth((Math.sin(clock * 0.9) - 0.2) * 2.4); this.body.position.y = 0.11 * hop + 0.004 * Math.sin(clock * 2.1); this.body.rotation.set(0.30 * nod - 0.10 * joy, 0.45 + 0.20 * turn, 0.05 * drift(clock * 0.8, 6)); this.neck.rotation.set(0.35 * nod - 0.15 * joy, 0.75 * turn + 0.35 * (1 - turn) * (quick - 0.5), 0.22 * (1 - quick) * (1 - joy)); this.wings.forEach((w, i) => { w.scale.set(1, 1 + 0.45 * joy, 1 + 0.9 * joy); const s = i ? -1 : 1; w.rotation.set(0.18 * (1 - joy), s * 1.15 * clamp01(joy * 1.2), s * (0.10 + clamp01(joy * 1.2) * 1.35 + 0.50 * beat)); });
  }
  remove() { for (const m of [this.trunk, this.head, this.wings[0].children[0]]) m.geometry.dispose(); this.stuff.dispose(); this.group.removeFromParent(); }
}
