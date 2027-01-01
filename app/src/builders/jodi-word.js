/**
 * The words of "Count and match" (jodi.js), always at the same place, upper left: large in English, on a broad cream edge with a dark
 * side below so that it stands like a thing; the Hindi word small under it, set by the browser's own shaper. Plain colours only, no gradient (Safari).
 */
import { clamp01, smooth } from './jodi-stuff.js';

const pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
const RED = '#c5281f', DEEP = '#7d1414', INK = '#4a2211', CREAM = '#fff8e6', LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif'; let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[jodi] could not load the Hindi letters', e)));
/** `rows` one under the other, `tall`: how high a letter is, in metres. The left edge of the plate is where it stands. */
function plate(rows, tall, { hindi = false } = {}) {
  const S = hindi ? 128 : 180, PAD = 48, ROW = S * 1.02, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 7; mesh.visible = false;
  mesh.userData.ready = letters().then(() => { const c = canvas.getContext('2d'), font = (hindi ? HINDI : LATIN).replace('$', S); c.font = font; const wide = Math.max(...rows.map((r) => c.measureText(r).width)); canvas.width = Math.ceil(wide + PAD * 2); canvas.height = Math.ceil(ROW * rows.length + PAD * 1.5 + (hindi ? S * 0.5 : 0)); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const each = (dx, dy, hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; rows.forEach((r, i) => { const y = PAD * 0.7 + S * (hindi ? 1.06 : 0.8) + i * ROW; if (line) c.strokeText(r, PAD + dx, y + dy); c.fillText(r, PAD + dx, y + dy); }); };
    if (hindi) { each(0, 0, CREAM, 34); each(0, 0, INK, 5); } else { for (const k of [0, 5, 10]) each(k * 0.3, k, CREAM, 46); for (let k = 9; k > 0; k -= 1) each(k * 0.3, k, DEEP, 8); each(0, 0, RED, 5); } map.dispose(); map.needsUpdate = true; const m = tall / (S * (hindi ? 0.64 : 0.72)); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.position.x = (canvas.width / 2 - PAD) * m; mesh.userData.high = canvas.height * m; mesh.userData.drawn = true; }); return mesh;
}
/** The figures 1 to 5 that stand over a pair as it is made: plates like the words, each may be there more than once. `show([{ n, at: [x, y, z], k, size }])`. */
export class Ank {
  constructor(on, most = 6) { this.kinds = [1, 2, 3, 4, 5].map((n) => plate([String(n)], 1)); this.on = on; this.all = Array.from({ length: most }, () => { const g = new THREE.Group(), m = new THREE.Mesh(this.kinds[0].geometry, this.kinds[0].material); m.userData = { castShadow: false, receiveShadow: false }; m.renderOrder = 6; g.add(m); g.visible = false; on.add(g); return { g, m }; }); this.kinds.forEach((m) => { m.visible = false; on.add(m); }); }
  get done() { return this.kinds.every((m) => m.userData.drawn); }
  show(list) { this.all.forEach(({ g, m }, i) => { const f = list[i], kind = f && this.kinds[f.n - 1]; g.visible = !!f && f.k > 0.02 && !!kind?.userData.drawn; if (!g.visible) return; m.material = kind.material; m.scale.copy(kind.scale); g.position.set(...f.at); g.scale.setScalar(f.size * Math.max(0.001, f.k)); }); }
  remove() { for (const m of this.kinds) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
export class Words {
  constructor(on, list) { this.all = list.map(({ word, hindi }) => { const rows = word.split('\n'), group = new THREE.Group(), a = plate(rows, 0.245), b = plate([hindi], 0.165, { hindi: true }); group.add(a, b); group.visible = false; on.add(group); return { group, a, b, most: 2.42 }; }); }
  get done() { return this.all.every((w) => w.a.userData.drawn && w.b.userData.drawn); }
  begin() { for (const w of this.all) w.group.visible = false; }
  /** Word `i` from second `from` on, at [left edge, top, z, how large]; `gone`: 0 to 1. */
  say(i, from, t, gone, at, clock) { const w = this.all[i], k = 1 - gone; if (!w || t < from || k < 0.02 || !w.a.userData.drawn) return; if (!w.fits) { w.fits = true; const f = Math.min(1, w.most / w.a.scale.x); w.a.scale.multiplyScalar(f); w.a.position.x *= f; w.a.userData.high *= f; } const s = pop(t, from, 0.45), q = smooth((t - from - 0.3) / 0.35), ha = w.a.userData.high, hb = w.b.userData.high; w.group.visible = true; w.group.position.set(at[0], at[1] + 0.01 * Math.sin(clock * 0.9) + 0.1 * gone, at[2]); w.group.scale.setScalar(Math.min(at[3], (at[4] ?? 9) / w.a.scale.x) * (0.6 + 0.4 * s)); /* at[4]: the most it may be wide there */ w.a.visible = s > 0.02; w.b.visible = q > 0.01; w.a.position.y = -ha / 2; w.b.position.y = -ha - hb / 2 + 0.06; w.a.material.opacity = Math.min(1, s * 1.6) * k; w.b.material.opacity = q * k; }
  remove() { for (const w of this.all) for (const m of [w.a, w.b]) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
