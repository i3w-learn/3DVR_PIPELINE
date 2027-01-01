/**
 * The word of each step in the sky of "Sunny day and rainy day" (barkha.js): solid letters with a broad cream edge as in all finished
 * lessons (bhedbaada-words.js), the Hindi under it in the same way. They stand in the clear sky on the right, one place for the whole
 * lesson: on a flat screen flat to the screen, in a headset nearer to the middle and turned a little to the child. Registers nothing.
 */
import { loadOutlines } from './letter3d.js';
import { RED, flatWord, solidWord } from './bhedbaada-words.js';
import { after, pop } from './barkha-stuff.js';

/** On a flat screen near before the eye, so that nothing of the place can stand before a letter; in a headset as far as the things it names. */
const FLAT = { ahead: 1.2, up: 0.78, right: 1.12, cap: 0.112, small: 0.086, edge: 0.125 }, LENS = { ahead: 2.6, up: 1.32, right: 0.80, cap: 0.185, small: 0.130, edge: 0 };
/** In a headset the word stands higher and further right while the rainbow is in the sky (steps 11 and 12), so that it does not lie across the bow. */
const BOW = { ...LENS, up: 1.62, right: 1.04 };
/** Only what is seen from the front: letters are never seen from behind. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > -0.3 && !(o !== m && b.z / l < 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };

export class Words {
  /** `list`: for each step its signs [{ word, small }]; two of them stand under each other. */
  constructor(root, list) {
    this.root = root; this.all = list.map(() => []); this.done = false; loadOutlines().then((font) => {
      if (this.gone) return; this.all = list.map((signs) => signs.map(({ word, small }) => { const g = new THREE.Group(), big = front(solidWord(font, word, RED, 1)), low = flatWord(small, 1); big.traverse((o) => { if (o.isMesh) { o.material.transparent = true; o.renderOrder = 20; } }); low.renderOrder = 21; low.position.set(0, -0.98, 0.05); g.add(big, low); g.userData = { big, low, wide: big.userData.wide }; g.visible = false; root.add(g); return g; }));
      this.widest = Math.max(...this.all.flat().map((g) => g.userData.wide)); this.done = true;
    });
  }
  get ready() { return this.done && this.all.flat().every((g) => g.userData.low.userData.size); }
  begin(camera, lens) { this.lens = lens; this.camera = camera; for (const g of this.all.flat()) g.visible = false; }
  /** Sign `n` of step `i`, come at second `from`; `gone`: 0 to 1, how far it has gone again. */
  say(i, n, from, t, gone, clock, eye) {
    const list = this.all[i], g = list?.[n]; if (!g || !g.userData.low.userData.size || t < from || gone > 0.98) return; const P = this.lens ? (i >= 10 ? BOW : LENS) : FLAT, { big, low, wide } = g.userData, two = list.length > 1, cap = P.cap * (two ? 0.74 : 1), half = Math.max(wide * cap, two ? 0 : 0) / 2;
    /* a narrow window: the word moves in, so that its last letter is still whole */ let x = P.right; if (!this.lens && this.camera) { const rim = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect * P.ahead - P.edge; if (x + half > rim) x = rim - half; }
    const y = P.up - (two && !this.lens ? 0.065 : 0) + (two ? (n ? -1.70 : 1.18) * cap : 0) + 0.006 * Math.sin(clock * 0.9 + n), s = Math.max(0.001, pop(t, from, 0.45)); g.visible = true; g.position.set(eye[0] + x, eye[1] + y + 0.10 * gone, eye[2] - P.ahead); g.rotation.set(0, this.lens ? -0.7 * Math.atan2(x, P.ahead) : 0, 0); g.scale.setScalar(cap * s * (1 - 0.4 * gone)); const seen = after(t, from + 0.18, 0.3) * (1 - gone), k = P.small / P.cap; low.visible = seen > 0.01; low.material.opacity = seen; low.scale.set(low.userData.size[0] * k, low.userData.size[1] * k, 1); big.traverse((o) => { if (o.isMesh) o.material.opacity = 1 - gone; });
  }
  remove() { this.gone = true; for (const g of this.all.flat()) { g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); g.removeFromParent(); } }
}
