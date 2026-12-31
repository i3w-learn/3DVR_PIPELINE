/**
 * The words of "Animals and their babies" (mamta.js): the English word large, in a deep berry red with a broad light edge, the Hindi word small
 * under it, always up on the left in the calm morning air. A mother's word stands alone; when her baby comes, it
 * stays, goes quiet, and the baby's word lights up beside it.
 *
 * Hindi is set by the browser's own shaper, so every sign sits where it should. One plain colour a pass, no gradient (Safari shows
 * specks in those); a canvas whose size changes gets a new texture. Registers nothing.
 */
import { pop, smooth } from './mamta-stuff.js';

let face = null; const load = () => (face ??= new FontFace('MamtaHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[mamta] could not load the Hindi letters', e)));
const RED = '#b3202e', EDGE = '#fffaf0', DARK = '#54211c', LATIN = (n) => `800 ${n}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`, HINDI = (n) => `${n}px "MamtaHindi", sans-serif`;
/** One line of text on clear: `tall` is how high a letter is, in metres; `wideAt` gives its width when it is known. */
function flat(text, tall, { color = RED, bold = 5, wide = 40, font = LATIN, done = null } = {}) {
  const N = 200, PAD = 50, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 20; mesh.frustumCulled = false;
  load().then(() => { const c = canvas.getContext('2d'); c.font = font(N); const w = c.measureText(text).width; canvas.width = Math.ceil(w + PAD * 2); canvas.height = Math.ceil(N * 1.55); c.font = font(N); c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const x = PAD, y = N * 1.08; c.strokeStyle = EDGE; c.lineWidth = wide; c.strokeText(text, x, y); c.fillStyle = c.strokeStyle = color; c.lineWidth = bold; c.strokeText(text, x, y); c.fillText(text, x, y); map.dispose(); map.needsUpdate = true; const m = tall / (N * 0.72); mesh.scale.set(canvas.width * m, canvas.height * m, 1); done?.(w * m); });
  return mesh;
}
/** The left edge of the words, their upper edge, how far off they stand (metres in the room). */
export const WORDS = [-2.70, 2.965, -2.2];
/** Between two words there is room for a letter and a half, so that nobody reads them as one. */
const GAP = 0.34;
export class Words {
  constructor(root, steps) { this.all = steps.map(({ word: [big, small] }) => { const g = new THREE.Group(), hold = new THREE.Group(), tall = big.length > 8 ? 0.215 : big.length > 5 ? 0.225 : big.length > 4 ? 0.25 : 0.28, a = flat(big, tall, { done: (w) => { g.userData.wide = Math.max(w, 0.4); } }), cut = small.length > 10 ? small.lastIndexOf(' ') : small.length, rows = [small.slice(0, cut), small.slice(cut + 1)].filter(Boolean).map((line, q) => { const m = flat(line, 0.192, { color: DARK, bold: 7, wide: 34, font: HINDI, done: (w) => { g.userData.under = Math.max(g.userData.under, w); } }); m.position.set(0, -0.358 - 0.262 * q, 0.01); return m; }); hold.add(a); g.add(hold, ...rows); g.visible = false; g.userData = { hold, a, rows, tall, wide: big.length * tall * 0.86, under: 0 }; root.add(g); return g; }); }
  begin() { for (const g of this.all) g.visible = false; }
  /** The word of step `i`, written at second `from`. `by`: the step whose word stands to its left. `lit` 1: the word of the moment, 0: a quiet one. `gone`: how far it has left. */
  say(i, from, t, { gone = 0, lit = 1, by = null, clock = 0 } = {}) { const g = this.all[i], k = 1 - gone; if (!g || k <= 0.01 || t < from) return; g.visible = true; const { hold, a, rows, under } = g.userData, wide = by === null ? g.userData.wide : Math.max(g.userData.wide, under + 0.06), /* of two words the wider line keeps the room between them */ much = this.worn ? 0.82 : 1, /* in the glasses the round rim would cut what stands far to the left */ x = (this.worn ? WORDS[0] + 0.54 : WORDS[0]) + ((by === null ? 0 : this.all[by].userData.wide + GAP) + wide / 2) * much, seen = k * (0.74 + 0.26 * lit), size = pop(t, from, 0.45) * (0.86 + 0.14 * lit) * (1 + 0.05 * lit * Math.max(0, Math.sin((t - from) * 2.6)) * Math.exp(-(t - from) * 0.5)); g.scale.setScalar(much); g.position.set(x, (this.top ?? WORDS[1]) - 0.14 + 0.008 * Math.sin(clock * 0.9 + i) + 0.06 * gone, WORDS[2]); hold.scale.setScalar(Math.max(0.001, size)); a.material.opacity = seen; for (const b of rows) b.material.opacity = smooth((t - from - 0.25) / 0.35) * seen; }
}
