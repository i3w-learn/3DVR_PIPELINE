/**
 * THE WORDS of "Sounds around me" (goonj.js): solid letters of deep red with a broad warm edge, the Hindi word under them; always at the one same place of the picture, and in
 * front of nothing that matters. They are made before step 1 and only shown later. (shabd: word.) Registers nothing.
 */
import { flatWord, solidWord } from './goonj-akshar.js';
import { loadOutlines } from './letter3d.js';
import { after, clamp01, smooth } from './goonj-stuff.js';

/** Only what is seen from the front: letters are never seen from behind. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > -0.3 && !(o !== m && b.z / l < 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };
export class Shabd {
  /** `list`: { id, word, hindi }. */
  constructor(root, list) { this.group = new THREE.Group(); root.add(this.group); this.all = {}; loadOutlines().then((font) => { if (this.gone) return; for (const { id, word, hindi } of list) { for (const rows of word.includes(' ') ? [[word], word.split(' ')] : [[word]]) { const g = new THREE.Group(), w = new THREE.Group(), L = rows.map((r) => front(solidWord(font, r, '#b3261a', 1))), h = flatWord(hindi, 0.80); L.forEach((l, k) => { l.position.y -= 1.24 * k; w.add(l); }); w.traverse((o) => { if (!o.isMesh) return; o.renderOrder = 41; o.material.depthTest = true; }); h.renderOrder = 42; h.position.set(0, -0.98 - 1.24 * (rows.length - 1), 0.05); g.add(w, h); g.userData = { wide: Math.max(...L.map((l) => l.userData.wide)), w, h }; g.visible = false; this.group.add(g); this.all[rows.length > 1 ? `${id}2` : id] = g; } } this.ready = true; }); }
  /** `id` comes at second `from`; `at`: its middle, `cap`: how high its letters, `most`: how wide it may be; `rows` 2: a name of two words stands in two rows (through the lenses, so that it is large and whole). */
  show(id, t, from, { at, cap, most, warm = 0, rows = 1 }) { for (const g of Object.values(this.all)) g.visible = false; const g = (rows > 1 && this.all[`${id}2`]) || this.all[id]; if (!g || t < from) return; const k = clamp01((t - from) / 0.42), up = 1 + 1.9 * (k - 1) ** 3 + 0.9 * (k - 1) ** 2, s = Math.min(cap, most / (g.userData.wide + 0.2)) * Math.max(0.02, up) * (1 + 0.05 * warm); g.visible = true; g.position.set(at[0], at[1] - 0.10 * cap * (1 - smooth(k)), at[2]); g.scale.setScalar(s); g.userData.h.material.opacity = after(t, from + 0.15, 0.3); }
  remove() { this.gone = true; this.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); this.group.removeFromParent(); }
}
