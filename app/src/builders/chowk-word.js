/**
 * The names in "Who am I?" (chowk.js), always at the same place on the calm wall: large and coloured in English, on a broad cream edge with a dark side
 * below so that it stands like a thing; the Hindi word small under it, set by the browser's own shaper. Plain colours only, no gradient (Safari).
 */
import { fit, letters as inks, sheet, write } from './jadukhel.js';
import { clamp01, smooth } from './chowk-stuff.js';

const RED = '#c2261c', DEEP = '#6d120d', INK = '#3a1c12', CREAM = '#fff8e6', LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif'; let face = null;
export const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[chowk] could not load the Hindi letters', e))), pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** `tall`: how high a letter is, in metres. The plate stands with its middle at 0. */
function plate(text, tall, { hindi = false } = {}) {
  const S = hindi ? 132 : 180, PAD = 48, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 7; mesh.visible = false;
  letters().then(() => { const c = canvas.getContext('2d'), font = (hindi ? HINDI : LATIN).replace('$', S); c.font = font; const rows = text.split('/'), all = rows.map((r) => c.measureText(r).width), wide = Math.max(...all), step = S * 0.98; canvas.width = Math.ceil(wide + PAD * 2); canvas.height = Math.ceil(S * 1.02 + step * (rows.length - 1) + PAD * 1.5 + (hindi ? S * 0.5 : 0)); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const y = PAD * 0.7 + S * (hindi ? 1.06 : 0.8), put = (dx, dy, hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; rows.forEach((r, i) => { const x = PAD + dx + (wide - all[i]) / 2; if (line) c.strokeText(r, x, y + dy + i * step); c.fillText(r, x, y + dy + i * step); }); };
    if (hindi) { put(0, 0, CREAM, 30); put(0, 0, INK, 4); } else { for (const k of [0, 5, 10]) put(k * 0.3, k, CREAM, 40); for (let k = 8; k > 0; k -= 1) put(k * 0.3, k, DEEP, 7); put(0, 0, RED, 4); } map.dispose(); map.needsUpdate = true; const m = tall / (S * (hindi ? 0.64 : 0.72)); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.high = canvas.height * m; mesh.userData.drawn = true; }); return mesh;
}
export class Shabd {
  constructor(on, steps) { this.all = steps.map(({ word, hindi }) => { if (!word) return null; const group = new THREE.Group(), a = plate(word, 0.215), b = plate(hindi, 0.15, { hindi: true }); group.add(a, b); group.visible = false; on.add(group); return { group, a, b }; }); }
  get done() { return this.all.every((w) => !w || w.a.userData.drawn && w.b.userData.drawn); }
  begin() { for (const w of this.all) if (w) w.group.visible = false; }
  /** Word `i` from second `from` on, its middle at `at` ([x, top, z, how wide it may be, how large]); `gone`: 0 to 1. */
  say(i, from, t, gone, at, clock) { const w = this.all[i], k = 1 - gone; if (!w || t < from || k < 0.02 || !w.a.userData.drawn) return; const s = pop(t, from, 0.45), q = smooth((t - from - 0.3) / 0.35), ha = w.a.userData.high, hb = w.b.userData.high; w.group.visible = true; w.group.position.set(at[0], at[1] + 0.004 * Math.sin(clock * 0.9) + 0.1 * gone, at[2]); /* no wider than its column; a short word no larger than the others */ w.group.scale.setScalar(Math.min(0.72 * (at[4] ?? 1), at[3] / w.a.scale.x) * (0.6 + 0.4 * s)); w.a.visible = s > 0.02; w.b.visible = q > 0.01; w.a.position.y = -ha / 2; { /* under a long word the small one stays as large as under the others */ const own = w.b.userData.own ??= w.b.scale.clone(), more = Math.min(1.45, 0.72 / Math.min(0.72, at[3] / w.a.scale.x)); w.b.scale.copy(own).multiplyScalar(more); w.b.position.y = -ha - (hb * more) / 2 + 0.1; } w.a.material.opacity = Math.min(1, s * 1.6) * k; w.b.material.opacity = q * k; }
  remove() { for (const w of this.all) if (w) for (const m of [w.a, w.b]) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
/** The small names of the three things of a riddle: a cream tag hangs at the cloth under each, there when its cover is off. */
export class Naam {
  constructor(on, spots) { this.all = spots.map((at) => { const s = sheet(512, 128, 0.62, 0.155, 3); s.mesh.position.set(...at); s.mesh.visible = false; on.add(s.mesh); return { ...s, says: '' }; }); }
  /** `names`: { en, hi, mr, or } for each; `k`: how far each is there. */
  show(names, lang, k) { const f = inks(lang), ready = !f || f.ready; this.all.forEach((s, i) => { const text = names?.[i]?.[lang] ?? names?.[i]?.en, on = text && ready ? k[i] : 0; s.mesh.visible = on > 0.02; if (!s.mesh.visible) return; s.mesh.material.opacity = Math.min(1, on * 1.5); s.mesh.scale.setScalar(0.7 + 0.3 * on); if (s.says === `${lang}|${text}`) return; s.says = `${lang}|${text}`; const { c, canvas, map } = s, W = canvas.width, H = canvas.height, set = fit(c, text, lang, W - 60, H - 22, 78, 1); c.clearRect(0, 0, W, H); if (set) { const w = Math.min(W - 6, set.wide + 58); c.fillStyle = '#fff6df'; c.strokeStyle = '#e0a63a'; c.lineWidth = 7; c.beginPath(); c.roundRect((W - w) / 2, 8, w, H - 16, 34); c.fill(); c.stroke(); write(c, set, W / 2, H / 2, INK); } map.needsUpdate = true; }); }
  remove() { for (const s of this.all) { s.mesh.geometry.dispose(); s.map.dispose(); s.mesh.material.dispose(); } }
}
