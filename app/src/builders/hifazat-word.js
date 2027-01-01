/**
 * The big word of each step of "Safe at home" (hifazat.js): solid letters on a broad cream edge with a dark side below, so that they stand like a thing on the
 * calm frieze under the ceiling; the Hindi word small beside or under them. Red names what is hot, sharp or live, green what is safe, blue a place. Plain colours only,
 * no gradient (Safari). Registers nothing.
 */
import { after, clamp01, quiet } from './hifazat-stuff.js';

const INKS = { r: ['#c4261d', '#7a1512'], g: ['#1f7a4a', '#0e4427'], b: ['#1f62a8', '#123a68'] }, LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif', CREAM = '#fff8e6', DARK = '#4a2211', S = 180, SMALL = 118, PAD = 46; let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[hifazat] could not load the Hindi letters', e)));
const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** How high a capital letter is, in metres, at size 1. */
const TALL = 0.23, PER = TALL / (S * 0.72);
function draw(b, { word, hindi, ink, under }) {
  b.under = under;
  const { canvas, map } = b, c = canvas.getContext('2d'), [hue, deep] = INKS[ink], line = S * 0.93, big = LATIN.replace('$', S), small = HINDI.replace('$', SMALL); c.font = big; const wide = word.map((w) => c.measureText(w).width); c.font = small; const own = c.measureText(hindi).width, beside = word.length < 2 && !b.under, W = (beside ? wide[0] + own + SMALL * 0.36 : Math.max(...wide, own)) + PAD * 2, H = beside ? PAD * 0.75 + S * 0.78 + SMALL * 0.42 + 18 : PAD * 0.75 + line * word.length + SMALL * 1.26; canvas.width = Math.ceil(W); canvas.height = Math.ceil(H); c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'alphabetic';
  const put = (text, x, y, h, width) => { c.strokeStyle = c.fillStyle = h; c.lineWidth = width; c.strokeText(text, x, y); c.fillText(text, x, y); }; c.font = big; const rows = word.map((text, i) => [text, PAD, PAD * 0.75 + line * i + S * 0.75]); for (const k of [0, 5, 10]) for (const [text, x, y] of rows) put(text, x + k * 0.3, y + k, CREAM, 38); for (let k = 8; k > 0; k -= 1) for (const [text, x, y] of rows) put(text, x + k * 0.3, y + k, deep, 7); for (const [text, x, y] of rows) put(text, x, y, hue, 4);
  c.font = small; const x = beside ? PAD + wide[0] + SMALL * 0.36 : PAD, y = beside ? PAD * 0.75 + S * 0.75 : H - SMALL * 0.36; put(hindi, x, y, CREAM, 28); put(hindi, x, y, DARK, 3.5); map.dispose(); map.needsUpdate = true; b.wide = canvas.width * PER; b.high = canvas.height * PER;
}
export class Shabd {
  /** `list`: of each step { word: rows, hindi, ink, under: the Hindi word below, not beside }. */
  constructor(on, list) { this.all = list.map(() => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 2; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))); mesh.renderOrder = 20; mesh.visible = false; on.add(mesh); return { canvas, map, mesh, wide: 1, high: 1 }; }); letters().finally(() => { if (this.gone) return; list.forEach((s, i) => draw(this.all[i], s)); this.done = true; }); }
  /** How large the word of step `i` is, in metres, at size 1: [wide, high]. */
  size(i) { return [this.all[i].wide, this.all[i].high]; }
  /** The word of step `i`, up from second `from`: `at` its left end, its middle, how deep, how large; `room`: 0 when it makes room for a question. */
  show(i, from, t, at, clock, room = 1) { this.all.forEach((b, n) => { const k = n === i && this.done ? pop(t, from) * room : 0; b.mesh.visible = k > 0.01; if (!b.mesh.visible) return; const s = at[3] * (0.6 + 0.4 * k); b.mesh.material.opacity = after(t, from, 0.2) * room; b.mesh.scale.set(b.wide * s, b.high * s, 1); b.mesh.position.set(at[0] + (b.wide * at[3]) / 2, at[1] + 0.003 * Math.sin(clock * 0.9), at[2]); }); }
  remove() { this.gone = true; for (const b of this.all) { b.mesh.geometry.dispose(); b.map.dispose(); b.mesh.material.dispose(); } }
}
