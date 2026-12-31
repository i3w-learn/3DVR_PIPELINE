/**
 * The words in the sky: the English word large, in marigold with a deep edge, and the Hindi
 * word small under it. Hindi is set by the browser's own shaper, so that every sign sits where
 * it should. One plain colour a pass and no gradient (Safari shows specks in those); a canvas
 * that changes its size gets a new texture. Registers nothing.
 */
import { clamp01, smooth } from './dopahar-stuff.js';

let face = null; const load = () => (face ??= new FontFace('DopaharHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[dopahar] could not load the Hindi letters', e)));
const GOLD = '#ffc531', EDGE = '#5b1a10', PALE = '#fff4da', LATIN = (n) => `800 ${n}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`, HINDI = (n) => `${n}px "DopaharHindi", sans-serif`;
/** Lines of text on clear, one under the other: `tall` is how high a letter is, in metres. */
function flat(lines, tall, { color = GOLD, bold = 0, wide = 34, font = LATIN, step = 1.02 } = {}) {
  const N = 200, PAD = 50, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 20; mesh.frustumCulled = false; mesh.visible = false;
  load().then(() => { mesh.visible = true; const c = canvas.getContext('2d'); c.font = font(N); const w = lines.map((l) => c.measureText(l).width); canvas.width = Math.ceil(Math.max(...w) + PAD * 2); canvas.height = Math.ceil(N * (1.55 + step * (lines.length - 1))); c.font = font(N); c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const each = (f) => lines.forEach((l, i) => f(l, (canvas.width - w[i]) / 2, N * (1.08 + step * i))); c.strokeStyle = EDGE; c.lineWidth = wide; each((l, x, y) => c.strokeText(l, x, y)); c.fillStyle = c.strokeStyle = color; if (bold) { c.lineWidth = bold; each((l, x, y) => c.strokeText(l, x, y)); } each((l, x, y) => c.fillText(l, x, y)); map.dispose(); map.needsUpdate = true; const m = tall / (N * 0.72); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.size = [canvas.width * m, canvas.height * m]; });
  return mesh;
}
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
export class Words {
  constructor(root, steps) {
    this.all = steps.map(({ word: [big, small] }) => { const g = new THREE.Group(), hold = new THREE.Group(), lines = big === 'THE THIRSTY CROW' ? ['THE THIRSTY', 'CROW'] : big === 'NEVER GIVE UP' ? ['NEVER', 'GIVE UP'] : [big], tall = lines.length > 1 ? 0.255 : big.length > 5 ? 0.33 : 0.4, a = flat(lines, tall), b = flat([small], 0.27, { color: PALE, bold: 5, wide: 30, font: HINDI }); hold.add(a); b.position.set(0, lines.length > 1 ? -0.62 : -0.54, 0.01); g.add(hold, b); g.visible = false; g.userData = { hold, a, b }; root.add(g); return g; }); this.late = steps.map(({ word: [big] }) => (big === 'PLOP!' ? 0.04 : 0.35));
  }
  /** How long after the big word the small one comes: on "Plop!" it is there at once, for that is over soon. */
  begin() { for (const g of this.all) g.visible = false; }
  /** The word of step `i`, written at second `from`; `gone` 0 to 1: how far it has left again. */
  say(i, from, t, gone, [x, y, z], clock) { const g = this.all[i], k = 1 - gone; if (k <= 0.01 || t < from - 0.05) return; g.visible = true; g.position.set(x, y + 0.012 * Math.sin(clock * 0.9) + 0.12 * gone, z); const { hold, a, b } = g.userData, s = pop(clamp01((t - from + 0.05) / 0.45)); hold.scale.setScalar((0.5 + 0.5 * s) * (0.9 + 0.1 * k)); a.material.opacity = k * smooth((t - from + 0.05) / 0.22); b.material.opacity = smooth((t - from - this.late[i]) / 0.3) * k; }
}
