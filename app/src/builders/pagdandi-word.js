/**
 * The word of each step of "The Hare and the Tortoise" (pagdandi.js): large and red in
 * English, with a dark side below so that it stands like a thing, on a broad cream edge; its Hindi
 * small under it. The English letters are the outlines that all solid letters of the app
 * have (letter3d.js), drawn flat; the browser's own shaper sets the Hindi. Plain colours only (Safari).
 */
import { loadOutlines } from './letter3d.js';
import { numbers, pop, quiet, smooth } from './pagdandi-stuff.js';

const RED = '#c5281f', DEEP = '#7d1414', INK = '#4a2211', CREAM = '#fff8e6';
let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[pagdandi] could not load the Hindi letters', e)));
function plate(ready, draw) {
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 7; mesh.visible = false;
  ready.then((font) => { draw(canvas, mesh, font); map.dispose(); map.needsUpdate = true; mesh.userData.drawn = true; }); return mesh;
}
/** Rows of capitals, `cap` high in metres; shorter rows stand in the middle. */
function great(rows, cap) {
  const S = 210, PAD = 46, CAP = S * 0.714, ROW = CAP * 1.42; return plate(loadOutlines(), (canvas, mesh, font) => {
    const s = S / font.unitsPerEm, wide = (r) => [...r].reduce((w, ch) => w + (font.glyphs[ch] ? font.glyphs[ch].advance * s + S * 0.05 : S * 0.33), 0); canvas.width = Math.ceil(Math.max(...rows.map(wide)) + PAD * 2); canvas.height = Math.ceil(CAP + ROW * (rows.length - 1) + PAD * 2.3);
    const path = new Path2D(); rows.forEach((r, n) => { let pen = (canvas.width - wide(r)) / 2; const y = PAD + CAP + n * ROW; for (const ch of r) { const g = font.glyphs[ch]; if (!g) { if (ch === '!') { path.moveTo(pen + S * 0.05, y - CAP); path.lineTo(pen + S * 0.23, y - CAP); path.lineTo(pen + S * 0.195, y - CAP * 0.34); path.lineTo(pen + S * 0.085, y - CAP * 0.34); path.closePath(); path.moveTo(pen + S * 0.235, y - S * 0.095); path.arc(pen + S * 0.14, y - S * 0.095, S * 0.095, 0, Math.PI * 2); path.closePath(); } pen += S * 0.33; continue; } const X = (v) => v * s + pen, Y = (v) => y + v * s; for (const c of g.commands) { if (c[0] === 'M') path.moveTo(X(c[1]), Y(c[2])); else if (c[0] === 'L') path.lineTo(X(c[1]), Y(c[2])); else if (c[0] === 'Q') path.quadraticCurveTo(X(c[1]), Y(c[2]), X(c[3]), Y(c[4])); else if (c[0] === 'C') path.bezierCurveTo(X(c[1]), Y(c[2]), X(c[3]), Y(c[4]), X(c[5]), Y(c[6])); else path.closePath(); } pen += g.advance * s + S * 0.05; } });
    const c = canvas.getContext('2d'), write = (dx, dy, hue, line) => { c.setTransform(1, 0, 0, 1, dx, dy); c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; c.stroke(path); c.fill(path); }; c.lineJoin = c.lineCap = 'round'; for (const k of [0, 6, 12]) write(k * 0.35, k, CREAM, 50); for (let k = 12; k > 0; k -= 1) write(k * 0.35, k, DEEP, 12); write(0, 0, RED, 9);
    const m = cap / CAP; mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.foot = -canvas.height * m / 2;
  });
}
function little(text, tall) {
  const S = 128, PAD = 40; return plate(letters(), (canvas, mesh) => {
    const c = canvas.getContext('2d'), font = `${S}px "JaduHindi", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(S * 1.9); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; for (const [ink, w] of [[CREAM, 34], [INK, 6]]) { c.fillStyle = c.strokeStyle = ink; c.lineWidth = w; c.strokeText(text, PAD, S * 1.25); c.fillText(text, PAD, S * 1.25); }
    const m = tall / (S * 0.62); mesh.scale.set(canvas.width * m, canvas.height * m, 1);
  });
}
export class Words {
  constructor(root, steps) { this.all = steps.map(({ rows, hindi }) => { const group = new THREE.Group(), long = Math.max(...rows.map((r) => r.length)), cap = long > 12 ? 0.2 : long > 7 ? 0.27 : long > 5 ? 0.36 : 0.44, a = great(rows, cap), b = little(hindi, 0.24); group.add(a, b); group.visible = false; root.add(group); return { group, a, b }; });
    // Sunlit mist behind it, so that it never stands on leaves: soft to all sides.
    const m = this.mist = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: numbers(64, 48, (u, v) => { const r = Math.hypot((u - 0.5) / 0.5, (v - 0.5) / 0.5); return [1, 1, 1, (1 - smooth((r - 0.3) / 0.7)) ** 1.2]; }), color: '#fbf0cf', transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))); m.renderOrder = 6; m.visible = false; root.add(m); this.much = 0; }
  /** `much`: how much mist is wanted just now. */
  begin(clock, much = 0) { for (const w of this.all) w.group.visible = false; this.much = much; this.mist.visible = false; this.mist.material.opacity = 0; void clock; }
  /** Word `i`, come at second `from`, gone by `gone` (0 to 1); `at`: its upper left corner in the room. */
  say(i, from, t, gone, at, clock) { const w = this.all[i], k = 1 - gone; if (!w || t < from || k < 0.02) return; const s = pop(t, from, 0.45), q = smooth((t - from - 0.3) / 0.35), h = w.a.scale.y; w.group.visible = true; w.group.position.set(at[0], at[1] + 0.012 * Math.sin(clock * 0.9) + 0.1 * gone, at[2]); const mid = Math.max(w.a.scale.x, w.b.scale.x) / 2; w.a.position.set(mid, -h / 2, 0); w.b.position.set(mid, -h - w.b.scale.y * 0.36, 0.01); w.a.visible = Boolean(w.a.userData.drawn) && s > 0.01; w.b.visible = Boolean(w.b.userData.drawn) && q > 0.01; w.group.scale.setScalar(Math.max(0.001, 0.5 + 0.5 * s)); w.a.material.opacity = k * smooth(s * 1.6); w.b.material.opacity = q * k; const fog = this.much * k * smooth((t - from) / 0.6), { mist } = this; if (fog > mist.material.opacity) { const wide = Math.max(w.a.scale.x, w.b.scale.x); mist.visible = true; mist.material.opacity = 0.92 * fog; mist.scale.set(wide * 1.45 + 0.9, (h + w.b.scale.y) * 1.5 + 0.7, 1); mist.position.set(at[0] + wide / 2 - 0.05, at[1] - (h + w.b.scale.y * 0.8) / 2, at[2] - 0.02); } }
}
