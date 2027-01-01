/**
 * THE WORDS of "Birds and their nests" (tinka.js): solid letters with a broad cream edge as in all finished lessons (tinka-akshar.js), the figure
 * large beside the word, the Hindi under it in the same way. As it comes, the word does what it says: RUN leans and dashes, JUMP hops, SLEEP lies down; then it stands still and is read (`acts`). They stand in clear sky: on a flat screen at a place of the picture, in a headset at a place of the room. Registers nothing.
 */
import { loadOutlines } from './letter3d.js';
import { flatWord, solidWord } from './tinka-akshar.js';
import { after, pop } from './tinka-stuff.js';

/** Only what is seen from the front: letters are never seen from behind. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > -0.3 && !(o !== m && b.z / l < 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };
const AHEAD = 1.2;
/** What a word does, `w` seconds after it came: { x, y (in letters), turn, lean (its top goes ahead), wide, high }. After about 1.6 seconds all are at rest. */
const wave = (w, n, from, to) => (w < from || w > to ? 0 : Math.sin(((w - from) / (to - from)) * Math.PI * 2 * n) * Math.sin(((w - from) / (to - from)) * Math.PI));
const hop = (w, from, to) => (w < from || w > to ? 0 : 4 * ((w - from) / (to - from)) * (1 - (w - from) / (to - from)));
export const ACTS = {
  run: (w) => ({ x: -1.5 * (1 - after(w, 0, 0.45)) + 0.1 * wave(w, 1, 0.45, 1), lean: 0.34 * (1 - 0.55 * after(w, 0.7, 0.8)), y: 0.07 * Math.abs(wave(w, 2.5, 0.1, 1.1)) }),
  jump: (w) => { const s = hop(w, 0.1, 0.32), l = hop(w, 0.82, 1.1); return { y: 0.62 * hop(w, 0.3, 0.84), high: 1 - 0.24 * s - 0.17 * l, wide: 1 + 0.1 * s + 0.08 * l }; },
  walk: (w) => ({ x: -0.55 * (1 - after(w, 0.1, 1.3)), turn: 0.075 * wave(w, 2, 0.1, 1.5), y: 0.05 * Math.abs(wave(w, 2, 0.1, 1.5)) }),
  clap: (w) => { const c = hop(w, 0, 0.2) + hop(w, 0.42, 0.66) + hop(w, 0.86, 1.1); return { wide: 1 - 0.14 * c, high: 1 + 0.09 * c }; },
  wave: (w) => ({ turn: 0.13 * wave(w, 2.5, 0.1, 1.6) }),
  swim: (w) => ({ y: 0.09 * wave(w, 2, 0, 1.8), x: 0.1 * wave(w, 1, 0, 1.8), turn: 0.04 * wave(w, 2, 0.2, 1.9) }),
  fly: (w) => ({ y: 0.45 * hop(w, 0.05, 1.5) + 0.08 * wave(w, 3, 0.1, 1.5), turn: 0.07 * wave(w, 1, 0.1, 1.5) }),
  eat: (w) => { const c = hop(w, 0.15, 0.4) + hop(w, 0.55, 0.8) + hop(w, 0.95, 1.2); return { high: 1 - 0.13 * c, wide: 1 + 0.05 * c }; },
  sleep: (w) => { const k = after(w, 0.25, 0.7) * (1 - after(w, 1.7, 0.7)); return { turn: 0.24 * k, y: -0.12 * k }; },
  read: (w) => ({ wide: 1 - 0.55 * hop(w, 0.05, 0.6) }),
};
export class Words {
  /** `list`: for each step its signs [{ word, small, figure, ink, flat: [across, up, how high a letter] (parts of the picture, from its upper left corner), lens: [degrees to the right, metres over the eye, metres away, letter] }]. */
  constructor(root, list) {
    const top = root; root = this.root = new THREE.Group(); root.matrixAutoUpdate = false; top.add(root); this.all = list.map(() => []); this.done = false; this.M = new THREE.Matrix4(); loadOutlines().then((font) => {
      if (this.gone) return; this.all = list.map((signs) => signs.map(({ word, small, figure, ink }) => {
        const g = new THREE.Group(), big = front(solidWord(font, word, ink, 1)), low = flatWord(small, 1); let wide = big.userData.wide; low.position.set(0, -0.98, 0.05); if (figure) { const f = this.figure = front(solidWord(font, figure, ink, 1)); f.scale.setScalar(1.95); const w = f.userData.wide * 1.95, all = w + 0.34 + wide; f.position.set(-all / 2 + w / 2, -0.98, 0); big.position.x = all / 2 - wide / 2; low.position.x = big.position.x; g.add(f); wide = all; }
        g.add(big, low); g.traverse((o) => { if (o.isMesh && o !== low) { o.material.transparent = true; o.renderOrder = 20; } }); low.renderOrder = 21; g.userData = { low, wide }; g.visible = false; root.add(g); return g;
      })); this.done = true;
    });
  }
  get ready() { return this.done && this.all.flat().every((g) => g.userData.low.userData.size); }
  begin(lens, eye, seen, turned) { Object.assign(this, { lens, eye, seen }); this.root.matrix.copy(turned); for (const g of this.all.flat()) g.visible = false; }
  /** Sign `n` of step `i`, come at second `from`; `gone`: 0 to 1, how far it has gone again; `beat` 0 to 1: it is said once more. */
  say(i, n, sign, from, t, gone, clock, act = null, beat = 0) {
    const g = this.all[i]?.[n]; if (!g || !g.userData.low.userData.size || t < from || gone > 0.98) return; const { eye, seen } = this, { low, wide } = g.userData, s = Math.max(0.001, pop(t, from, 0.32)) * (1 + 0.10 * beat), A = { x: 0, y: 0, turn: 0, lean: 0, wide: 1, high: 1, ...(ACTS[act]?.(t - from) ?? {}) }; let x, y, z, cap; if (this.lens) { const [deg, up, far, c] = sign.lens, a = deg * Math.PI / 180; x = Math.sin(a) * far; z = -Math.cos(a) * far; y = up; cap = c; g.rotation.set(0, -a, 0); } else { const { tall, aspect, sky, k: narrow } = seen, [u, v, c] = sign.flat; cap = c * narrow * tall * AHEAD; x = (u - 0.5) * tall * aspect * AHEAD; const half = wide * cap / 2 + 0.03 * tall * AHEAD, rim = 0.5 * tall * aspect * AHEAD; x = Math.max(-rim + half, Math.min(rim - half, x)); y = (sky - v) * tall * AHEAD; z = -AHEAD; g.rotation.set(0, 0, 0); }
    g.visible = true; const S = cap * s * (1 - 0.4 * gone), ry = g.rotation.y; g.matrixAutoUpdate = false; g.matrix.makeRotationY(ry).setPosition(eye[0] + x + Math.cos(ry) * A.x * cap, eye[1] + y + A.y * cap + 0.02 * cap * Math.sin(clock * 0.9 + n), eye[2] + z - Math.sin(ry) * A.x * cap).multiply(this.M.makeRotationZ(A.turn)).multiply(this.M.set(S * A.wide, S * A.lean, 0, 0, 0, S * A.high, 0, 0, 0, 0, S, 0, 0, 0, 0, 1)); const seenK = after(t, from + 0.18, 0.3) * (1 - gone), k = 0.76; low.visible = seenK > 0.01; low.material.opacity = seenK; low.scale.set(low.userData.size[0] * k, low.userData.size[1] * k, 1); g.traverse((o) => { if (o.isMesh && o !== low) o.material.opacity = 1 - gone; });
  }
  remove() { this.gone = true; for (const g of this.all.flat()) { g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); g.removeFromParent(); } }
}
