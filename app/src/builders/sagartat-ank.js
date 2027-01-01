/**
 * THE NUMBER THAT IS SAID, big in the calm sky of "Counting back to zero" (sagartat.js): solid, red with a broad cream edge as the words of all finished
 * lessons (bhedbaada-words.js), its Hindi name under it. It grows beside the rocket as it is said, and goes out behind it as the next one comes. And the
 * word READY of the first step. Registers nothing.
 */
import { loadOutlines } from './letter3d.js';
import { loadDigits, numberShapes } from './samay-ank.js';
import { CREAM, RED, flatWord, solidWord } from './bhedbaada-words.js';
import { after, mix, pop, smooth } from './sagartat-stuff.js';

const NAMES = ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस'], WORDS = [['ROCKET', 'रॉकेट']];
const FLAT = { ahead: 1.9, up: 0.40, right: -0.10, cap: 0.72, small: 0.155 }, LENS = { ahead: 3.0, up: 0.52, right: -0.18, cap: 0.86, small: 0.20 };
/** Only what is seen from the front. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > -0.3 && !(o !== m && b.z / l < 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };
/** A digit with a rim of cream that leaves its holes open. */
function solidNumber(all, n) {
  const B = 0.050, G = n > 9 ? 0.21 : 0.11, R = 0.100, L = 0.045, one = (d, fine = 8) => numberShapes(all, n, 1, { bold: B + d, fine, gap: G - 2 * d }), ink = one(0), rim = one(R), low = one(L).shapes; rim.shapes.forEach((s, i) => { s.holes = low[i].holes; });
  const g = new THREE.ExtrudeGeometry(ink.shapes, { depth: 0.085, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.016, bevelSegments: 2, curveSegments: 3 }), e = new THREE.ExtrudeGeometry(rim.shapes, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 }); g.translate(0, 0.5, 0.03); e.translate(0, 0.5, 0.0); const p = g.getAttribute('position'), q = g.getAttribute('normal'), tone = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 1) { const k = Math.min(1, Math.max(0, p.getY(i))), f = smooth((q.getZ(i) - 0.2) / 0.7), up = 0.5 + 0.5 * q.getY(i), v = mix(0.34 + 0.30 * up, 0.86 + 0.2 * k, f); tone.set([v, v * mix(0.8, 1.05, k), v * mix(0.8, 1.05, k)], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); g.clearGroups(); e.clearGroups();
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: RED, vertexColors: true, fog: false, toneMapped: false })), cream = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ color: CREAM, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false, wide: rim.wide }; cream.userData = { castShadow: false, receiveShadow: false }; mesh.add(cream); return mesh;
}
export class Ank {
  constructor(root) {
    this.root = root; this.all = []; Promise.all([loadOutlines(), loadDigits()]).then(([font, digits]) => { if (this.gone) return; const one = (text, small) => { const g = new THREE.Group(), big = front(/^\d/.test(text) ? solidNumber(digits, Number(text)) : solidWord(font, text, RED, 1)), low = flatWord(small, 1); big.traverse((o) => { if (o.isMesh) { o.material.transparent = true; o.renderOrder = 7; } }); low.renderOrder = 8; g.add(big, low); g.userData = { big, low, wide: big.userData.wide }; g.visible = false; root.add(g); return g; }; this.all = [...NAMES.map((name, n) => one(String(n), name)), ...WORDS.map(([w, s]) => one(w, s))]; this.done = true; });
  }
  get ready() { return Boolean(this.done) && this.all.every((g) => g.userData.low.userData.size); }
  begin() { for (const g of this.all) g.visible = false; }
  /** Number `n` (11: the word), come `since` seconds ago; `leaves`: 0 to 1, how far it has gone out towards `out` (in the room). `at`: another place, { right, up, cap }. */
  say(n, since, leaves, eye, lens, clock, out, at = null) {
    const g = this.all[n]; if (!g || !g.userData.low.userData.size || since < 0 || leaves > 0.98) return; const P = { ...(lens ? LENS : FLAT), ...(at?.[lens ? 'lens' : 'flat'] ?? {}) }, { big, low } = g.userData, k = smooth(leaves), s = P.cap * Math.max(0.001, 0.35 + 0.65 * pop(since, 0, 0.40)) * smooth(since / 0.08) * (1 - 0.80 * k); g.visible = true;
    const x = eye[0] + P.right, y = eye[1] + P.up - P.cap * 0.5, z = eye[2] - P.ahead; g.position.set(mix(x, out.x, k), mix(y, out.y, k) + 0.004 * Math.sin(clock * 0.9), mix(z, out.z, k)); g.rotation.set(0, lens ? -0.7 * Math.atan2(P.right, P.ahead) : 0, 0); g.scale.setScalar(s); const seen = after(since, 0, 0.10) * (1 - smooth(leaves * 2)), q = P.small / P.cap; low.visible = seen > 0.01; low.material.opacity = seen; low.position.set(0, -0.13 - q * 0.95, 0.05); low.scale.set(low.userData.size[0] * q, low.userData.size[1] * q, 1); big.traverse((o) => { if (o.isMesh) o.material.opacity = 1 - smooth((leaves - 0.35) / 0.6); });
  }
  remove() { this.gone = true; for (const g of this.all) { g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); g.removeFromParent(); } }
}
