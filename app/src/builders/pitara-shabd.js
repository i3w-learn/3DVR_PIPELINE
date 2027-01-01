/**
 * The words of "My toys" (pitara.js): the English word large in a deep red with a broad light edge, the Hindi word small under it, always in the same place on
 * the calm wall up on the left. The browser's own shaper sets the Hindi, so every sign sits where it should. One plain colour a pass, no gradient (Safari
 * shows specks in those). Registers nothing.
 */
import { pop, smooth } from './pitara-stuff.js';

let face = null; const load = () => (face ??= new FontFace('PitaraHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[pitara] could not load the Hindi letters', e)));
const RED = '#b01f2b', EDGE = '#fff8ea', DARK = '#4a2118', LATIN = (n) => `800 ${n}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`, HINDI = (n) => `${n}px "PitaraHindi", sans-serif`;
/** One line of text on clear; `tall`: how high a letter is, in metres. */
function flat(text, tall, { color = RED, bold = 5, wide = 40, font = LATIN, done = null } = {}) {
  const N = 200, PAD = 50, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 20; mesh.frustumCulled = false;
  const ready = load().then(() => { const c = canvas.getContext('2d'); c.font = font(N); const w = c.measureText(text).width; canvas.width = Math.ceil(w + PAD * 2); canvas.height = Math.ceil(N * 1.55); c.font = font(N); c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const x = PAD, y = N * 1.08; c.strokeStyle = EDGE; c.lineWidth = wide; c.strokeText(text, x, y); c.fillStyle = c.strokeStyle = color; c.lineWidth = bold; c.strokeText(text, x, y); c.fillText(text, x, y); map.dispose(); map.needsUpdate = true; const m = tall / (N * 0.72); mesh.scale.set(canvas.width * m, canvas.height * m, 1); done?.(w * m); });
  mesh.userData.ready = ready; return mesh;
}
/** The left edge of the words, the top of the first letter, how far off they stand (metres in the room). */
export const PLACE = [-1.86, 3.02, -2.45];
export class Words {
  constructor(root, steps) {
    this.waits = []; this.all = steps.map(({ word, hindi }) => {
      const g = new THREE.Group(), hold = new THREE.Group(), lines = word.split('\n'), tall = lines.length > 1 ? 0.262 : word.length > 5 ? 0.268 : word.length > 4 ? 0.310 : 0.35, gap = tall * 1.30, big = lines.map((l, q) => { const m = flat(l, tall, { done: (w) => { m.position.x = w / 2; } }); m.position.y = -tall / 2 - q * gap; hold.add(m); this.waits.push(m.userData.ready); return m; });
      const small = flat(hindi, lines.length > 1 ? 0.165 : 0.178, { color: DARK, bold: 7, wide: 34, font: HINDI, done: (w) => { small.position.x = w / 2; } }); small.position.y = -lines.length * gap - 0.090; this.waits.push(small.userData.ready); g.add(hold, small); g.visible = false; g.userData = { hold, big, small }; root.add(g); return g;
    }); this.ready = Promise.all(this.waits);
  }
  begin() { for (const g of this.all) g.visible = false; }
  /** The word of step `i`, there from second `from`; `gone` 0–1: how far it has left; `hop`: a little joy when it is named. */
  say(i, from, t, { gone = 0, clock = 0 } = {}) {
    const g = this.all[i], k = 1 - gone; if (!g || k <= 0.01 || t < from) return; g.visible = true; const { hold, big, small } = g.userData, much = this.worn ? 0.84 : 1, size = pop(t, from, 0.45) * (1 + 0.045 * Math.max(0, Math.sin((t - from) * 2.6)) * Math.exp(-(t - from) * 0.6)); g.scale.setScalar(much); g.position.set(PLACE[0] + (this.worn ? 0.36 : 0), (this.top ?? PLACE[1]) + 0.006 * Math.sin(clock * 0.9 + i) + 0.05 * gone, PLACE[2]); hold.scale.setScalar(Math.max(0.001, size)); for (const m of big) m.material.opacity = k; small.material.opacity = smooth((t - from - 0.25) / 0.35) * k;
  }
  remove() { for (const g of this.all) g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); } }); }
}
