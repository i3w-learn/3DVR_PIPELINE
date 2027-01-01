/**
 * The word of each step in the sky over the lake of "Day and night" (jheel.js): large and golden in English, its Hindi small
 * under it, always at the same place, up on the left, where neither sun nor moon nor cloud ever stands. Gold with a deep
 * blue edge is read on every sky from the first grey to the night. The browser's own shaper sets the Hindi. Plain colours
 * only, no soft gradient (Safari). Registers nothing.
 */
import { pop, smooth } from './jheel-stuff.js';

const GOLD = '#ffc933', LIGHT = '#fff3c4', DEEP = '#16265c', SIDE = '#0d1840';
let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[jheel] could not load the Hindi letters', e)));
const LATIN = '"Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif';
function plate(draw) {
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 9; mesh.visible = false; letters().then(() => { draw(canvas, mesh); map.dispose(); map.needsUpdate = true; mesh.userData.drawn = true; }); return mesh;
}
/** `rows`: one row or two; `tall`: how high a capital is, in metres. The picture hangs from its upper left corner. */
function great(rows, tall) {
  const S = 170, PAD = 34, ROW = S * 1.02; return plate((canvas, mesh) => {
    const c = canvas.getContext('2d'), font = `800 ${S}px ${LATIN}`; c.font = font; c.letterSpacing = '5px'; canvas.width = Math.ceil(Math.max(...rows.map((r) => c.measureText(r).width)) + PAD * 2 + 12); canvas.height = Math.ceil(ROW * (rows.length - 1) + S * 0.74 + PAD * 2 + 10); c.font = font; c.letterSpacing = '5px'; c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'alphabetic'; const each = (f) => rows.forEach((r, i) => f(r, PAD, PAD + S * 0.73 + i * ROW));
    for (let k = 9; k >= 0; k -= 3) each((r, x, y) => { c.strokeStyle = k ? SIDE : DEEP; c.lineWidth = 40; c.strokeText(r, x + k * 0.6, y + k); }); each((r, x, y) => { c.fillStyle = GOLD; c.fillText(r, x, y); c.strokeStyle = LIGHT; c.lineWidth = 5; c.strokeText(r, x, y); }); const m = tall / (S * 0.72); mesh.scale.set(canvas.width * m, canvas.height * m, 1);
  });
}
function little(text, tall) {
  const S = 120, PAD = 30; return plate((canvas, mesh) => { const c = canvas.getContext('2d'), font = `${S}px "JaduHindi", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(S * 1.62 + PAD); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const x = PAD, y = S * 1.12 + PAD * 0.4; c.strokeStyle = DEEP; c.lineWidth = 30; c.strokeText(text, x, y); c.strokeStyle = c.fillStyle = '#fffaf0'; c.lineWidth = 5; c.strokeText(text, x, y); c.fillText(text, x, y); const m = tall / (S * 0.64); mesh.scale.set(canvas.width * m, canvas.height * m, 1); });
}
export class Words {
  constructor(root, steps) { this.all = steps.map(({ word, small }) => { const rows = word.length > 9 ? [word.slice(0, word.lastIndexOf(' ')), word.slice(word.lastIndexOf(' ') + 1)] : [word], group = new THREE.Group(), a = great(rows, rows.length > 1 ? 0.35 : word.length > 6 ? 0.37 : 0.44), b = little(small, 0.235); group.add(a, b); group.visible = false; root.add(group); return { group, a, b, rows: rows.length }; }); }
  get ready() { return this.all.every((w) => w.a.userData.drawn && w.b.userData.drawn); }
  /** How wide and how high word `i` is with its Hindi under it. */
  size(i) { const { a, b } = this.all[i]; return [Math.max(a.scale.x, b.scale.x + 0.02), a.scale.y + b.scale.y * 0.83]; }
  begin() { for (const w of this.all) w.group.visible = false; }
  /** Word `i`, come at second `from`, gone by `gone` (0 to 1); `at`: its upper left corner in the room and how large. */
  say(i, from, t, gone, at, clock) {
    const w = this.all[i], k = 1 - gone; if (!w || t < from || k < 0.02) return; w.group.visible = true; const s = pop(t, from, 0.45), q = smooth((t - from - 0.3) / 0.35), W = w.a.scale.x, H = w.a.scale.y, big = Math.max(0.001, s * at[3]); w.a.position.set(W / 2, -H / 2, 0); w.b.position.set(w.b.scale.x / 2 + 0.02, -H - w.b.scale.y * 0.33, 0.01); w.group.position.set(at[0] + (W / 2) * (at[3] - big), at[1] - (H / 2) * (at[3] - big) + 0.01 * Math.sin(clock * 0.9) + 0.08 * gone, at[2]); w.group.rotation.y = at[4] ?? 0; w.group.scale.setScalar(big); w.a.visible = Boolean(w.a.userData.drawn) && s > 0.01; w.b.visible = Boolean(w.b.userData.drawn) && q > 0.01; w.a.material.opacity = k; w.b.material.opacity = q * k;
  }
  remove() { for (const w of this.all) { for (const m of [w.a, w.b]) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } w.group.removeFromParent(); } }
}
