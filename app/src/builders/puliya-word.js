/**
 * The words of "The Greedy Dog" (puliya.js): the English word large, a deep berry red with a broad light edge, and the Hindi word
 * small under it. They stand in the calm light air to the right, in every step at the same place.
 *
 * Hindi is set by the browser's own shaper, so that every sign sits where it should. One plain colour a pass and no gradient
 * (Safari shows specks in those); a canvas that changes its size gets a new texture. Registers nothing.
 */
import { pop, smooth } from './puliya-stuff.js';

let face = null; const load = () => (face ??= new FontFace('PuliyaHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[puliya] could not load the Hindi letters', e)));
const RED = '#b3202e', EDGE = '#fffaf0', DARK = '#54211c', LATIN = (n) => `800 ${n}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`, HINDI = (n) => `${n}px "PuliyaHindi", sans-serif`;
/** Lines of text on clear, one under the other: `tall` is how high a letter is, in metres. */
function flat(lines, tall, { color = RED, bold = 5, wide = 40, font = LATIN, step = 1.0 } = {}) {
  const N = 200, PAD = 50, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 20; mesh.frustumCulled = false;
  load().then(() => { const c = canvas.getContext('2d'); c.font = font(N); const w = lines.map((l) => c.measureText(l).width); canvas.width = Math.ceil(Math.max(...w) + PAD * 2); canvas.height = Math.ceil(N * (1.55 + step * (lines.length - 1))); c.font = font(N); c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const each = (f) => lines.forEach((l, i) => f(l, (canvas.width - w[i]) / 2, N * (1.08 + step * i))); c.strokeStyle = EDGE; c.lineWidth = wide; each((l, x, y) => c.strokeText(l, x, y)); c.fillStyle = c.strokeStyle = color; c.lineWidth = bold; each((l, x, y) => c.strokeText(l, x, y)); each((l, x, y) => c.fillText(l, x, y)); map.dispose(); map.needsUpdate = true; const m = tall / (N * 0.72); mesh.scale.set(canvas.width * m, canvas.height * m, 1); });
  return mesh;
}
/** Where the words stand in the room: to the right, up in the light; the second number is their upper edge. */
export const WORDS = [1.22, 2.86, -2.2];
const ROWS = { 'THE GREEDY DOG': ['THE', 'GREEDY', 'DOG'], 'HAPPY WITH WHAT I HAVE': ['HAPPY WITH', 'WHAT I HAVE'] };
export class Words {
  constructor(root, steps) { this.all = steps.map(({ word: [big, small] }) => { const g = new THREE.Group(), hold = new THREE.Group(), lines = ROWS[big] ?? [big], tall = lines.length === 3 ? 0.2 : lines.length === 2 ? 0.2 : big.length > 7 ? 0.2 : big.length > 6 ? 0.25 : big.length > 5 ? 0.28 : 0.31, high = lines.length * tall * 1.4, a = flat(lines, tall), b = flat([small], 0.175, { color: DARK, bold: 7, wide: 34, font: HINDI }); hold.add(a); b.position.set(0, -high / 2 - 0.15, 0.01); g.add(hold, b); g.visible = false; g.userData = { hold, a, b, high }; root.add(g); return g; }); }
  begin() { for (const g of this.all) g.visible = false; }
  /** The word of step `i`, written at second `from`; `gone` 0 to 1: how far it has left again. */
  say(i, from, t, gone, clock, [x, y, z] = WORDS) { const g = this.all[i], k = 1 - gone; if (!g || k <= 0.01 || t < from) return; g.visible = true; const { hold, a, b, high: tall } = g.userData, size = this.worn ? 0.86 : 1 /* in a headset a little smaller and nearer to the middle; the last one to the left, for there he sits on the right */, high = tall * size; g.scale.setScalar(size); g.position.set(this.worn ? [1.2, 1.12, 1.12, -0.86, 1.12, 1.12, 1.12, 1.08, 1.12, -0.98][i] : x - (i === 0 ? 0.13 : i === 4 ? 0.06 : 0), (this.worn ? 2.84 + (this.rise ?? 0) : y) + (i ? (i > 3 && i < 8 && !this.worn ? 0.05 : 0) : 0.07) - high / 2 + 0.01 * Math.sin(clock * 0.9) + 0.08 * gone, z); hold.scale.setScalar(Math.max(0.001, pop(t, from, 0.45) * (0.92 + 0.08 * k))); a.material.opacity = k; b.material.opacity = smooth((t - from - 0.3) / 0.35) * k; }
}
