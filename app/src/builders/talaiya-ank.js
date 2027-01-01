/**
 * The figures of "Take away: frogs on the pond" (talaiya.js): the sum in the evening sky over the water, solid and warm with a cream edge as the words of all finished
 * lessons (bhedbaada-words.js), a small number over each frog as it is counted, and the title. The answer stands there only when it is true (talaiya-ginti.js says when).
 * Registers nothing.
 */
import { CREAM, flatWord, solidWord } from './bhedbaada-words.js';
import { loadOutlines } from './letter3d.js';
import { after, pop } from './talaiya-cheez.js';

const HUES = { a: '#2f7a22', b: '#1d66a8', c: '#c5301c', sign: '#5a3514', count: '#2f7a22' };
/** Where the middle of the sum stands from the child's eyes (right, up, ahead), how large a figure is; `ask`: smaller and higher, over the cards. */
export const PLACE = { flat: { x: 0.43, y: 0.655, z: -1.3, cap: 0.27, step: 0.265, ask: { y: 0.930, k: 0.62 } }, lens: { x: 0.34, y: 0.80, z: -2.1, cap: 0.36, step: 0.35, ask: { y: 1.24, k: 0.70 } } };
const still = (m, order = 12) => { m.traverse((o) => { if (o.isMesh) { o.userData.castShadow = o.userData.receiveShadow = false; o.material.transparent = true; o.renderOrder = order; o.frustumCulled = false; } }); return m; };
export class Ank {
  constructor(root) {
    this.root = new THREE.Group(); root.add(this.root); this.all = new Map(); this.made = false; loadOutlines().then((font) => { if (this.gone) return; this.font = font; for (const n of [1, 2, 3, 4, 5]) for (const k of ['a', 'b', 'c']) if (k === 'a' ? n > 3 : k === 'b' ? n < 4 : n !== 2 && n !== 5) this.put(`${k}${n}`, solidWord(font, String(n), HUES[k], 1)); this.put('minus', this.bars([0.5], 0.21)); this.put('equals', this.bars([0.32, 0.68], 0.17)); for (const n of [1, 2, 3, 4, 5]) { this.put(`n${n}`, solidWord(font, String(n), HUES.count, 1)); if (n < 5) this.put(`r${n}`, solidWord(font, String(n), HUES.c, 1)); if (n < 4) this.put(`g${n}`, solidWord(font, String(n), HUES.b, 1)); } this.put('ask', this.box()); this.title = this.put('title', solidWord(font, 'TAKE AWAY', HUES.c, 1)); this.low = still(flatWord('घटाना', 1), 13); this.low.visible = false; this.root.add(this.low); this.made = true; });
  }
  get ready() { return this.made && Boolean(this.low.userData.size); }
  put(name, mesh) { still(mesh); mesh.visible = false; this.root.add(mesh); this.all.set(name, mesh); return mesh; }
  /** The signs of the sum: broad bars with a cream edge. */
  bars(high, thick) { const g = new THREE.Group(); for (const [w, h, z, c] of [[0.92, thick + 0.20, 0, CREAM], [0.72, thick, 0.05, HUES.sign]]) for (const y of high) { const s = new THREE.Shape(), a = w / 2, b = h / 2, r = h * 0.35; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 5), new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false })); m.position.set(0, y, z); g.add(m); } return g; }
  /** An empty place with a cream rim: here the answer belongs. */
  box() { const g = new THREE.Group(), ring = (o, i, z, c) => { const s = new THREE.Shape(), r = (p, w, q) => { const h = w / 2; p.moveTo(-h + q, -h); p.lineTo(h - q, -h); p.quadraticCurveTo(h, -h, h, -h + q); p.lineTo(h, h - q); p.quadraticCurveTo(h, h, h - q, h); p.lineTo(-h + q, h); p.quadraticCurveTo(-h, h, -h, h - q); p.lineTo(-h, -h + q); p.quadraticCurveTo(-h, -h, -h + q, -h); }; r(s, o, 0.16); if (i) { const h = new THREE.Path(); r(h, i, 0.10); s.holes.push(h); } const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 6), new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false })); m.position.set(0, 0.5, z); return m; }; g.add(ring(1.04, 0, 0, CREAM), ring(0.94, 0.72, 0.05, HUES.c)); return g; }
  begin() { for (const m of this.all.values()) m.visible = false; if (this.low) this.low.visible = false; }
  one(name, x, y, z, s, clear = 1) { const m = this.all.get(name); if (!m || s < 0.002 || clear < 0.01) return; m.visible = true; m.position.set(x, y, z); m.scale.set(s, s, s * 0.7); m.rotation.y = 0; m.traverse((o) => { if (o.isMesh) o.material.opacity = clear; }); }
  /** The title of the first step. */
  say(t, from, eye, lens, gone = 0) { if (!this.made || t < from) return; const P = lens ? PLACE.lens : PLACE.flat, k = pop(t, from, 0.45), cap = P.cap * 0.52; this.one('title', eye[0] + P.x, eye[1] + P.y - 0.02, eye[2] + P.z, cap * k, 1 - gone); if (this.low.userData.size) { const [w, h] = this.low.userData.size, s = cap * 0.86; this.low.visible = true; this.low.position.set(eye[0] + P.x, eye[1] + P.y - 0.02 - cap * 1.0, eye[2] + P.z + 0.03); this.low.scale.set(w * s, h * s, 1); this.low.material.opacity = after(t, from + 0.2, 0.3) * (1 - gone); } }
  /**
   * `f`: which figures stand there now (talaiya-ginti.js); `came`: how many seconds ago each came; `high`: 0 in its own place, 1 over the cards; `beat`: { a, b, c } how much each swells as
   * it is said. A figure that is not there leaves its place free, and the rest does not move for it.
   */
  sum(f, came, eye, lens, high = 0, beat = {}) {
    if (!this.made || f.a === null) return; const P = lens ? PLACE.lens : PLACE.flat, k = 1 + (P.ask.k - 1) * high, cap = P.cap * k, d = P.step * k, y = eye[1] + P.y + (P.ask.y - P.y) * high - cap * 0.5, x = eye[0] + P.x, z = eye[2] + P.z, big = (n) => cap * pop(came[n] ?? 9, 0, 0.4) * (1 + 0.14 * (beat[n] ?? 0)), at = (i) => x + (i - 2) * d, whole = came.whole ?? 0, a0 = x + (at(0) - x) * whole, scaled = 1.35 - 0.35 * whole;
    this.one(`a${f.a}`, a0, y - 0.12 * cap * (1 - whole), z, big('a') * scaled); if (f.b !== null) { this.one('minus', at(1), y, z, big('b') * 0.9); this.one(`b${f.b}`, at(2), y, z, big('b')); } if (f.c !== null) { this.one('equals', at(3), y, z, big('c') * 0.9); this.one(`c${f.c}`, at(4), y, z, big('c') * 1.06); } else if (f.ask) { this.one('equals', at(3), y, z, cap * 0.9); this.one('ask', at(4), y, z, cap * (1 + 0.05 * Math.sin((came.now ?? 0) * 3.2))); }
  }
  /** A small number over a frog, a leaf or a splash; `kind`: n how many there are (green), g how many have gone (blue), r how many are left (red). */
  over(n, x, y, z, s, kind = 'n', clear = 1) { this.one(`${kind}${n}`, x, y, z, s, clear); }
  remove() { this.gone = true; this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); this.root.removeFromParent(); }
}
