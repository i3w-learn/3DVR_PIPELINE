/**
 * The words in the sky: the Hindi word large, in marigold with a deep edge and a
 * soft dark ground of its own colour behind, so that it is read at once on the
 * night; the English word small under it.
 *
 * Hindi is set by the browser's own shaper, so that every sign sits where it
 * should; one plain colour a pass, no gradient (Safari). A canvas that changes its
 * size gets a new texture.
 */
import { clamp01, smooth } from './angna-stuff.js';

let face = null; const load = () => (face ??= new FontFace('AngnaHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[angna] could not load the Hindi letters', e)));
const GOLD = '#ffc83a', EDGE = '#5a1220', PALE = '#fff6e0';
/** Text on clear: `tall` is how high a letter is, in metres. */
function flat(text, tall, { color = GOLD, edge = EDGE, bold = 9, wide = 34, rich = null, font = (n) => `${n}px "AngnaHindi", sans-serif` } = {}) {
  const N = 220, PAD = 60, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 20; mesh.frustumCulled = false;
  if (rich) text = rich[0].join(' '); mesh.visible = false; load().then(() => { if (!rich) mesh.visible = true; const c = canvas.getContext('2d'); c.font = font(N); canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(N * 1.95); c.font = font(N); c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = wide; c.strokeText(text, PAD, N * 1.28); c.fillStyle = c.strokeStyle = color; c.lineWidth = bold; if (bold) c.strokeText(text, PAD, N * 1.28); c.fillText(text, PAD, N * 1.28); if (rich) { let x = PAD; rich[0].forEach((w, n) => { const one = n < rich[0].length - 1 ? `${w} ` : w; if (n !== rich[1]) { c.fillStyle = c.strokeStyle = PALE; c.lineWidth = bold; c.strokeText(w, x, N * 1.28); c.fillText(w, x, N * 1.28); } x += c.measureText(one).width; }); } map.dispose(); map.needsUpdate = true; const m = tall / (N * 0.62); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.full = mesh.scale.clone(); mesh.userData.ready = true; });
  return mesh;
}
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
export class Words {
  constructor(set, steps) { this.set = set; this.all = new Map(); for (const { big, small } of steps) { if (!big || this.all.has(big)) continue; const g = new THREE.Group(), hold = new THREE.Group(), a = flat(big, [...big].length > 7 ? 0.27 : 0.36), b = flat(small, 0.115, { color: PALE, bold: 0, wide: 26, font: (n) => `800 ${n * 0.9}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif` }); hold.add(a); b.position.set(0, -0.475, 0.01); g.add(hold, b); g.visible = false; g.userData = { hold, a, b }; set.add(g); this.all.set(big, g); } }
  begin() { for (const g of [...this.all.values(), ...(this.lines ?? []), ...(this.numbers ?? [])]) if (g) g.visible = false; }
  /** A line of the whole poem: all of it pale, the great word in gold. `j`: which; `said`: its words; `great`: which of them. */
  line(j, said, great, from, t, gone, [x, y, z], clock) {
    const m = (this.lines ??= [])[j] ??= (() => { const l = flat('', 0.235, { rich: [said, great] }); this.set.add(l); return l; })(), k = 1 - gone; m.visible = k > 0.01 && t > from - 0.05 && Boolean(m.userData.ready); if (!m.visible) return; const s = pop(clamp01((t - from + 0.05) / 0.4)); m.position.set(x, y + 0.012 * Math.sin(clock * 0.9) + 0.1 * gone, z); m.scale.copy(m.userData.full).multiplyScalar(Math.max(0.001, 0.8 + 0.2 * s)); m.material.opacity = Math.min(1, s) * k;
  }
  /** One, two, three over the new cups. */
  count(n, k, [x, y, z]) { const m = (this.numbers ??= [])[n] ??= (() => { const l = flat(String(n + 1), 0.13, { font: (v) => `800 ${v}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`, bold: 0 }); this.set.add(l); return l; })(); m.visible = k > 0.01 && Boolean(m.userData.ready); if (m.visible) { m.position.set(x, y, z); m.scale.copy(m.userData.full).multiplyScalar(k); } }
  /** Write `big` since second `from`; `gone` 0 to 1: how far it has left again. */
  say(big, from, t, gone, [x, y, z], clock) { const g = big && this.all.get(big), k = 1 - gone; if (!g || k <= 0.01 || t < from - 0.05) return; g.visible = true; g.position.set(x, y + 0.012 * Math.sin(clock * 0.9) + 0.12 * gone, z); const { hold, a, b } = g.userData, s = pop(clamp01((t - from + 0.05) / 0.45)); hold.scale.setScalar(Math.max(0.001, s * (0.9 + 0.1 * k))); a.material.opacity = k; b.material.opacity = smooth((t - from - 0.35) / 0.35) * k; }
}
