/**
 * The small writing of "Anusvar and Chandrabindu" (munder.js): what each word means, in English on the stone band under the niche; and the names of the two marks, in Hindi, set by
 * the browser's own shaper. Red on a broad cream edge, plain colours only, no gradient (Safari). Registers nothing.
 */
import { clamp01, smooth } from './munder-stuff.js';

const RED = '#a5211a', CREAM = '#fbeccb', LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif', ODIA = '$px "JaduOdia", sans-serif', faces = {};
/** The letters of a script, fetched once: { load, done }. */
export function letters(lang = 'hi') { const [name, file] = lang === 'or' ? ['JaduOdia', 'NotoSansOriya-Regular.ttf'] : ['JaduHindi', 'NotoSansDevanagari-Regular.ttf']; if (faces[name]) return faces[name]; const f = faces[name] = { done: false }; f.load = new FontFace(name, `url(lib/fonts/${file})`).load().then((q) => { document.fonts.add(q); }).catch((e) => console.error('[munder] could not load the letters', e)).then(() => { f.done = true; }); return f; }
const pop = (t) => { const k = clamp01(t / 0.45); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** `tall`: how high a letter is, in metres. The plate stands with its middle at 0. */
export function plate(text, tall, hindi) {
  const S = 120, PAD = 30, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 7; mesh.visible = false;
  letters(hindi === 'or' ? 'or' : 'hi').load.then(() => { const c = canvas.getContext('2d'), font = (hindi === 'or' ? ODIA : hindi ? HINDI : LATIN).replace('$', S); c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(S * (hindi ? 1.62 : 1.0) + PAD); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const y = PAD * 0.6 + S * (hindi ? 1.08 : 0.80), put = (hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; if (line) c.strokeText(text, PAD, y); c.fillText(text, PAD, y); }; put(CREAM, 26); put(RED, hindi ? 4 : 0); map.dispose(); map.needsUpdate = true; const m = tall / (S * (hindi ? 0.64 : 0.72)); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.drawn = true; mesh.userData.size = [canvas.width * m, canvas.height * m]; }); return mesh;
}
export class Naam {
  constructor(on, list) { this.on = on; this.all = new Map(list.map(([key, text, tall, hindi]) => { const m = plate(text, tall, hindi); on.add(m); return [key, m]; })); }
  get done() { return [...this.all.values()].every((m) => m.userData.drawn); }
  begin() { for (const m of this.all.values()) m.visible = false; }
  /** `at` its middle; `t` seconds since it came; `gone` 0 to 1; `big`. */
  say(key, at, t, gone = 0, big = 1) { const m = this.all.get(key); if (!m?.userData.drawn || t <= 0 || gone > 0.98) return; const s = pop(t), [w, h] = m.userData.size; m.visible = true; m.position.set(...at); m.scale.set(w * big * (0.7 + 0.3 * s), h * big * (0.7 + 0.3 * s), 1); m.material.opacity = Math.min(1, s * 1.5) * (1 - gone); }
  remove() { for (const m of this.all.values()) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
void smooth;
