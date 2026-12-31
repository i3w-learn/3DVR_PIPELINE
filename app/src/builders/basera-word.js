/**
 * The names in "Many kinds of houses" (basera.js), always at the same place on the calm wall: large and red in English, on a broad cream edge with a dark side
 * below so that it stands like a thing; the Hindi word small under it, set by the browser's own shaper. Plain colours only, no gradient (Safari).
 */
import { clamp01, smooth } from './basera-stuff.js';

const RED = '#c4261d', DEEP = '#7a1512', INK = '#4a2211', CREAM = '#fff8e6', LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif'; let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[basera] could not load the Hindi letters', e))), pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** `tall`: how high a letter is, in metres. The plate stands with its middle at 0. */
function plate(text, tall, { hindi = false } = {}) {
  const S = hindi ? 132 : 180, PAD = 48, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 7; mesh.visible = false;
  letters().then(() => { const c = canvas.getContext('2d'), font = (hindi ? HINDI : LATIN).replace('$', S); c.font = font; const wide = c.measureText(text).width; canvas.width = Math.ceil(wide + PAD * 2); canvas.height = Math.ceil(S * 1.02 + PAD * 1.5 + (hindi ? S * 0.5 : 0)); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const y = PAD * 0.7 + S * (hindi ? 1.06 : 0.8), put = (dx, dy, hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; if (line) c.strokeText(text, PAD + dx, y + dy); c.fillText(text, PAD + dx, y + dy); };
    if (hindi) { put(0, 0, CREAM, 30); put(0, 0, INK, 4); } else { for (const k of [0, 5, 10]) put(k * 0.3, k, CREAM, 40); for (let k = 8; k > 0; k -= 1) put(k * 0.3, k, DEEP, 7); put(0, 0, RED, 4); } map.dispose(); map.needsUpdate = true; const m = tall / (S * (hindi ? 0.64 : 0.72)); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.high = canvas.height * m; mesh.userData.drawn = true; }); return mesh;
}
export class Shabd {
  constructor(on, steps) { this.all = steps.map(({ word, hindi }) => { const group = new THREE.Group(), a = plate(word, 0.215), b = plate(hindi, 0.15, { hindi: true }); group.add(a, b); group.visible = false; on.add(group); return { group, a, b }; }); }
  get done() { return this.all.every((w) => w.a.userData.drawn && w.b.userData.drawn); }
  begin() { for (const w of this.all) w.group.visible = false; }
  /** Word `i` from second `from` on, its middle at `at` ([x, top, z, how wide it may be, how large]); `gone`: 0 to 1. */
  say(i, from, t, gone, at, clock) { const w = this.all[i], k = 1 - gone; if (!w || t < from || k < 0.02 || !w.a.userData.drawn) return; const s = pop(t, from, 0.45), q = smooth((t - from - 0.3) / 0.35), ha = w.a.userData.high, hb = w.b.userData.high; w.group.visible = true; w.group.position.set(at[0], at[1] + 0.004 * Math.sin(clock * 0.9) + 0.1 * gone, at[2]); /* no wider than its column; a short word no larger than the others */ w.group.scale.setScalar(Math.min(0.72 * (at[4] ?? 1), at[3] / w.a.scale.x) * (0.6 + 0.4 * s)); w.a.visible = s > 0.02; w.b.visible = q > 0.01; w.a.position.y = -ha / 2; { /* under a long word the small one stays as large as under the others */ const own = w.b.userData.own ??= w.b.scale.clone(), more = Math.min(1.45, 0.72 / Math.min(0.72, at[3] / w.a.scale.x)); w.b.scale.copy(own).multiplyScalar(more); w.b.position.y = -ha - (hb * more) / 2 + 0.1; } w.a.material.opacity = Math.min(1, s * 1.6) * k; w.b.material.opacity = q * k; }
  remove() { for (const w of this.all) for (const m of [w.a, w.b]) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
