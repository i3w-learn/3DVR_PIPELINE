/**
 * The name of each thing in "Our money" (dukaan.js), always at the same place, upper left: large in English, on a broad cream edge with a dark
 * side below so that it stands like a thing; the Hindi word small under it, set by the browser's own shaper. Plain colours only, no gradient (Safari).
 */
import { clamp01, smooth } from './dukaan-stuff.js';

const pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
const RED = '#c5281f', DEEP = '#7d1414', INK = '#4a2211', CREAM = '#fff8e6', LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif'; let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[dukaan] could not load the Hindi letters', e)));
/** `rows` one under the other, `tall`: how high a letter is, in metres. The left edge of the plate is where it stands. */
function plate(rows, tall, { hindi = false, size = hindi ? 128 : 180 } = {}) {
  const S = size, PAD = 48, ROW = S * 1.02, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 7; mesh.visible = false;
  mesh.userData.ready = letters().then(() => { const c = canvas.getContext('2d'), font = (hindi ? HINDI : LATIN).replace('$', S); c.font = font; const wide = Math.max(...rows.map((r) => c.measureText(r).width)); canvas.width = Math.ceil(wide + PAD * 2); canvas.height = Math.ceil(ROW * rows.length + PAD * 1.5 + (hindi ? S * 0.5 : 0)); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const each = (dx, dy, hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; rows.forEach((r, i) => { const y = PAD * 0.7 + S * (hindi ? 1.06 : 0.8) + i * ROW; if (line) c.strokeText(r, PAD + dx, y + dy); c.fillText(r, PAD + dx, y + dy); }); };
    if (hindi) { each(0, 0, CREAM, 44); each(0, 0, INK, 11); } else { for (const k of [0, 5, 10]) each(k * 0.3, k, CREAM, 46); for (let k = 9; k > 0; k -= 1) each(k * 0.3, k, DEEP, 8); each(0, 0, RED, 5); } map.dispose(); map.needsUpdate = true; const m = tall / (S * (hindi ? 0.64 : 0.72)); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.position.x = (canvas.width / 2 - PAD) * m; mesh.userData.high = canvas.height * m; mesh.userData.drawn = true; }); return mesh;
}
/** How high the letters are, in metres: a number is almost as large as its coin; the word stands at its right, so that the faces below stay free. */
const TALL = { word: 0.245, coin: 0.55, note: 0.47, small: 0.165, hindi: 0.21 };
export class Words {
  /** `list`: { word, hindi, number, act }. */
  constructor(on, list) {
    this.all = list.map(({ word, hindi, number, act }) => { const group = new THREE.Group(), side = !!number, n = number ? plate([String(number)], /^note/.test(act) ? TALL.note : TALL.coin, { size: 300 }) : null, a = plate(word.split('\n'), number ? TALL.small : TALL.word), b = plate([hindi], number ? TALL.hindi : 0.23, { hindi: true }); for (const m of [n, a, b]) if (m) group.add(m); group.visible = false; on.add(group); return { group, n, a, b, side, all: [n, a, b].filter(Boolean) }; });
  }
  get done() { return this.all.every((w) => w.all.every((m) => m.userData.drawn)); }
  begin() { for (const w of this.all) w.group.visible = false; }
  /** Word `i` from second `from` on, at [left edge, top, z, how large, how wide it may be]; `gone`: 0 to 1. */
  say(i, from, t, gone, at, clock) {
    const w = this.all[i], k = 1 - gone; if (!w || t < from || k < 0.02 || !w.all.every((m) => m.userData.drawn)) return; const s = pop(t, from, 0.45), q = smooth((t - from - 0.3) / 0.35), hn = w.n?.userData.high ?? 0, ha = w.a.userData.high, hb = w.b.userData.high; let wide = Math.max(w.n?.scale.x ?? 0, w.a.scale.x);
    if (w.n && !w.home) { w.home = [w.n, w.a, w.b].map((m) => m.position.x); } if (w.side) { const x = w.n.scale.x - 0.10; w.a.position.x = w.home[1] + x; w.b.position.x = w.home[2] + x; const mid = hn / 2; w.a.position.y = -mid + 0.5 * hb - 0.055; w.b.position.y = -mid - 0.5 * ha + 0.025; wide = x + w.a.scale.x; } else { w.a.position.y = -(w.n ? hn - 0.10 : 0) - ha / 2; w.b.position.y = -(w.n ? hn - 0.10 : 0) - ha - hb / 2 + 0.10; } if (w.n) { w.n.position.y = -hn / 2; w.n.visible = s > 0.02; w.n.material.opacity = Math.min(1, s * 1.6) * k; }
    w.group.visible = true; w.group.position.set(at[0], at[1] + 0.01 * Math.sin(clock * 0.9) + 0.1 * gone, at[2]); w.group.scale.setScalar(Math.min(at[3], (at[4] ?? 9) / wide) * (0.6 + 0.4 * s)); w.a.visible = s > 0.02; w.b.visible = q > 0.01; w.a.material.opacity = Math.min(1, s * 1.6) * k; w.b.material.opacity = q * k;
  }
  remove() { for (const w of this.all) for (const m of w.all) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
