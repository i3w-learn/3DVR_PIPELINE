/**
 * THE WORDS of "First, second, third: the race" (hod.js): solid letters with a broad cream edge as in all finished lessons (bhedbaada-words.js), the figure
 * large beside the word, the Hindi under it in the same way. They stand in clear sky: on a flat screen at a place of the picture, in a headset at a place of the room. Registers nothing.
 */
import { loadOutlines } from './letter3d.js';
import { flatWord, solidWord } from './bhedbaada-words.js';
import { after, pop } from './hod-stuff.js';

/** Only what is seen from the front: letters are never seen from behind. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > -0.3 && !(o !== m && b.z / l < 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };
const AHEAD = 1.2;
export class Words {
  /** `list`: for each step its signs [{ word, small, figure, ink, flat: [across, up, how high a letter] (parts of the picture, from its upper left corner), lens: [degrees to the right, metres over the eye, metres away, letter] }]. */
  constructor(root, list) {
    const top = root; root = this.root = new THREE.Group(); root.matrixAutoUpdate = false; top.add(root); this.all = list.map(() => []); this.done = false; loadOutlines().then((font) => {
      if (this.gone) return; this.all = list.map((signs) => signs.map(({ word, small, figure, ink }) => {
        const g = new THREE.Group(), big = front(solidWord(font, word, ink, 1)), low = flatWord(small, 1); let wide = big.userData.wide; low.position.set(0, -0.98, 0.05); if (figure) { const f = this.figure = front(solidWord(font, figure, ink, 1)); f.scale.setScalar(1.95); const w = f.userData.wide * 1.95, all = w + 0.34 + wide; f.position.set(-all / 2 + w / 2, -0.98, 0); big.position.x = all / 2 - wide / 2; low.position.x = big.position.x; g.add(f); wide = all; }
        g.add(big, low); g.traverse((o) => { if (o.isMesh && o !== low) { o.material.transparent = true; o.renderOrder = 20; } }); low.renderOrder = 21; g.userData = { low, wide }; g.visible = false; root.add(g); return g;
      })); this.done = true;
    });
  }
  get ready() { return this.done && this.all.flat().every((g) => g.userData.low.userData.size); }
  begin(lens, eye, seen, turned) { Object.assign(this, { lens, eye, seen }); this.root.matrix.copy(turned); for (const g of this.all.flat()) g.visible = false; }
  /** Sign `n` of step `i`, come at second `from`; `gone`: 0 to 1, how far it has gone again; `beat` 0 to 1: it is said once more; `size`: it makes room for the next one. */
  say(i, n, sign, from, t, gone, clock, beat = 0, size = 1) {
    const g = this.all[i]?.[n]; if (!g || !g.userData.low.userData.size || t < from || gone > 0.98) return; const { eye, seen } = this, { low, wide } = g.userData, s = Math.max(0.001, pop(t, from, 0.45)) * (1 + 0.10 * beat) * size; let x, y, z, cap; if (this.lens) { const [deg, up, far, c] = sign.lens, a = deg * Math.PI / 180; x = Math.sin(a) * far; z = -Math.cos(a) * far; y = up; cap = c; g.rotation.set(0, -a, 0); } else { const { tall, aspect, sky, k: narrow } = seen, [u, v, c] = sign.flat; cap = c * narrow * tall * AHEAD; x = (u - 0.5) * tall * aspect * AHEAD; const half = wide * cap / 2 + 0.03 * tall * AHEAD, rim = 0.5 * tall * aspect * AHEAD; x = Math.max(-rim + half, Math.min(rim - half, x)); y = (sky - v) * tall * AHEAD; z = -AHEAD; g.rotation.set(0, 0, 0); }
    g.visible = true; g.position.set(eye[0] + x, eye[1] + y + 0.04 * cap * Math.sin(clock * 0.9 + n), eye[2] + z); g.scale.setScalar(cap * s * (1 - 0.4 * gone)); const seenK = after(t, from + 0.18, 0.3) * (1 - gone), k = 0.76; low.visible = seenK > 0.01; low.material.opacity = seenK; low.scale.set(low.userData.size[0] * k, low.userData.size[1] * k, 1); g.traverse((o) => { if (o.isMesh && o !== low) o.material.opacity = 1 - gone; });
  }
  remove() { this.gone = true; for (const g of this.all.flat()) { g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); g.removeFromParent(); } }
}
