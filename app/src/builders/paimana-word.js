/**
 * What is written in "Let us measure" (paimana.js), always at the same place, upper left: large in English, on a broad cream edge with a dark
 * side below so that it stands like a thing; the Hindi word small under it, set by the browser's own shaper. Plain colours only, no gradient (Safari).
 */
import { clamp01, smooth } from './paimana-stuff.js';

const pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
const RED = '#c5281f', DEEP = '#7d1414', INK = '#4a2211', CREAM = '#ece0c6', LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif'; let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[paimana] could not load the Hindi letters', e)));
/** `rows` one under the other, `tall`: how high a letter is, in metres. The left edge of the plate is where it stands. */
function plate(rows, tall, { hindi = false } = {}) {
  const S = hindi ? 128 : 180, PAD = 48, ROW = S * 1.02, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 7; mesh.visible = false;
  mesh.userData.ready = letters().then(() => { const c = canvas.getContext('2d'), font = (hindi ? HINDI : LATIN).replace('$', S); c.font = font; const wide = Math.max(...rows.map((r) => c.measureText(r).width)); canvas.width = Math.ceil(wide + PAD * 2); canvas.height = Math.ceil(ROW * rows.length + PAD * 1.5 + (hindi ? S * 0.5 : 0)); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const each = (dx, dy, hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; rows.forEach((r, i) => { const y = PAD * 0.7 + S * (hindi ? 1.06 : 0.8) + i * ROW; const x = PAD + dx + (wide - c.measureText(r).width) / 2; if (line) c.strokeText(r, x, y + dy); c.fillText(r, x, y + dy); }); };
    if (hindi) { each(0, 0, CREAM, 34); each(0, 0, INK, 5); } else { for (const k of [0, 5, 10]) each(k * 0.3, k, CREAM, 46); for (let k = 9; k > 0; k -= 1) each(k * 0.3, k, DEEP, 8); each(0, 0, RED, 5); } map.dispose(); map.needsUpdate = true; const m = tall / (S * (hindi ? 0.64 : 0.72)); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.position.x = (canvas.width / 2 - PAD) * m; mesh.userData.high = canvas.height * m; mesh.userData.drawn = true; }); return mesh;
}
/** Everything that is written: the figures of the three runs, and the words. `say(list)`: [{ n | word, at: [x, y, z] (left edge, middle), tall, k, gone, middle }], what is not in it is not seen. */
export class Likha {
  constructor(on, words) { this.on = on; this.all = new Map(); for (const [key, text, hindi, size] of words) { const m = plate(text.split('\n'), 1, { hindi }); m.userData.rows = text.split('\n').length; void size; on.add(m); this.all.set(key, m); } }
  get done() { return [...this.all.values()].every((m) => m.userData.drawn); }
  say(list) {
    for (const m of this.all.values()) m.visible = false; for (const { key, at, tall, k = 1, gone = 0, middle = false, most = 9 } of list) { const m = this.all.get(key); if (!m?.userData.drawn || k <= 0.02 || gone >= 0.98) continue; m.userData.size ??= m.scale.clone(); const w = m.userData.size.x, h = m.userData.size.y, s = Math.min(tall, most / w) * (0.55 + 0.45 * k); m.visible = true; m.scale.set(w * s, h * s, 1); const full = Math.min(tall, most / w); m.position.set(at[0] + (middle ? 0 : (w * full) / 2 - 0.26 * full), at[1], at[2]); m.material.opacity = Math.min(1, k * 1.6) * (1 - gone); }
  }
  remove() { for (const m of this.all.values()) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
