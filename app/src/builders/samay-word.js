/**
 * The big word of each step in "What time is it? O'clock" (samay.js), always at the same place: large in English, the Hindi word
 * small under it, on a calm cream board with a wooden edge. What belongs to the SHORT hand is written red, what belongs to the
 * LONG hand blue: the two colours of the dial. A number that is touched is shown there too. Plain colours only (Safari).
 * Registers nothing.
 */
import { after, clamp01, pop, quiet, smooth } from './samay-stuff.js';

const INKS = { r: '#b3101a', b: '#143fa6', k: '#3a2413' }, LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif', CREAM = '#fff8e8', RIM = '#8a5a34', LINE = '#e3b45a'; let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[samay] could not load the Hindi letters', e)));
/** Every board is as wide: `WIDE` metres for its picture of W dots. */
const W = 760, WIDE = 0.98;
function draw(board, { rows, hindi }) {
  const { canvas, map, mesh } = board, c = canvas.getContext('2d'), list = rows.map((r) => ({ ink: INKS[r[0]], text: r.slice(2) })), most = W - 116, size = (text) => { let s = text.length < 3 ? 300 : 190; for (; s > 60; s -= 2) { c.font = LATIN.replace('$', Math.round(s)); if (c.measureText(text).width <= most) break; } return s; }; for (const l of list) l.size = size(l.text); const high = list.reduce((s, l) => s + l.size * 0.92, 0), H = Math.round(high + 148 + 96);
  canvas.width = W; canvas.height = H; c.lineJoin = 'round'; c.textAlign = 'center'; const round = (x, y, w, h, r, hue) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = hue; c.fill(); }; round(4, 4, W - 8, H - 8, 58, RIM); round(20, 20, W - 40, H - 40, 46, LINE); round(27, 27, W - 54, H - 54, 41, CREAM);
  let y = 50; for (const l of list) { y += l.size * 0.92; c.font = LATIN.replace('$', Math.round(l.size)); c.fillStyle = c.strokeStyle = l.ink; c.lineWidth = l.size * 0.022; c.strokeText(l.text, W / 2, y - l.size * 0.12); c.fillText(l.text, W / 2, y - l.size * 0.12); } c.font = HINDI.replace('$', 118); c.fillStyle = c.strokeStyle = INKS.k; c.lineWidth = 6; c.strokeText(hindi, W / 2, H - 62); c.fillText(hindi, W / 2, H - 62); map.dispose(); map.needsUpdate = true; board.high = (H / W) * WIDE; mesh.scale.set(WIDE, board.high, 1); board.drawn = true;
}
const board = () => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 2; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))); mesh.renderOrder = 20; mesh.visible = false; return { canvas, map, mesh, high: 1, drawn: false }; };
/** What a touched number is called. */
const NAMES = [['ONE', 'एक'], ['TWO', 'दो'], ['THREE', 'तीन'], ['FOUR', 'चार'], ['FIVE', 'पाँच'], ['SIX', 'छह'], ['SEVEN', 'सात'], ['EIGHT', 'आठ'], ['NINE', 'नौ'], ['TEN', 'दस'], ['ELEVEN', 'ग्यारह'], ['TWELVE', 'बारह']];

export class Words {
  /** `list`: of each step { word: rows, each with its colour first; hindi }. */
  constructor(on, list) { this.all = list.map(() => board()); this.own = board(); this.told = 0; for (const b of [...this.all, this.own]) on.add(b.mesh); letters().finally(() => { if (this.gone) return; list.forEach((s, i) => draw(this.all[i], { rows: s.word, hindi: s.hindi })); draw(this.own, { rows: ['k:1', 'k:ONE'], hindi: 'एक' }); this.told = 1; }); }
  get done() { return this.told > 0; }
  /** Its upper left corner at `at` [x, y, z, how large]. `gone`: 0 to 1. `number`: a touched one, 1 to 12, and the seconds since. */
  show(i, from, t, gone, at, clock, before = null, number = null) {
    for (const b of [...this.all, this.own]) b.mesh.visible = false; if (!this.told) return; const put = (b, k, clear) => { if (k <= 0.01 || clear <= 0.01) return; const s = at[3] * (0.75 + 0.25 * k); b.mesh.visible = true; b.mesh.material.opacity = Math.min(1, k * 1.7) * clear; b.mesh.scale.set(WIDE * s, b.high * s, 1); b.mesh.position.set(at[0] + (WIDE * at[3]) / 2, at[1] - (b.high * at[3]) / 2 + 0.004 * Math.sin(clock * 0.9), at[2]); };
    let hush = 0; if (number && number.t < 2.2) { if (this.told !== number.n) { const [en, hi] = NAMES[number.n - 1]; draw(this.own, { rows: [`${number.n === 12 ? 'b' : 'r'}:${number.n}`, `k:${en}`], hindi: hi }); this.told = number.n; } const k = pop(number.t, 0, 0.32), out = 1 - after(number.t, 1.85, 0.3); hush = smooth(clamp01(number.t / 0.12)) * out; put(this.own, k, out); }
    if (before) put(this.all[before.i], 1, (1 - smooth(before.k)) * (1 - hush)); if (t >= from) put(this.all[i], pop(t, from, 0.45), (1 - gone) * (1 - hush));
  }
  remove() { this.gone = true; for (const b of [...this.all, this.own]) { b.mesh.geometry.dispose(); b.map.dispose(); b.mesh.material.dispose(); } }
}
