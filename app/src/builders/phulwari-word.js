/**
 * The word of each step over the garden of "तितली रानी": large and red in Hindi, on a
 * broad cream edge, with a dark side below so that it stands like a thing; the
 * English word small under it. The browser's own shaper sets the Hindi, so every
 * sign sits where it should. Plain colours only, no soft gradient (Safari).
 */
import { pop, smooth } from './phulwari-stuff.js';

const RED = '#c5281f', DEEP = '#7d1414', INK = '#4a2211', CREAM = '#fff8e6', GOLD = '#f2a100', AMBER = '#8a4a00';
let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[phulwari] could not load the Hindi letters', e)));

function plate(draw, order) {
  const canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = order; mesh.visible = false;
  mesh.userData.ready = letters().then(() => { draw(canvas, mesh); /* the canvas has a new size: a new texture */ map.dispose(); map.needsUpdate = true; mesh.userData.drawn = true; }); return mesh;
}
/** `tall`: how high a letter is from the line on top of it to its foot, in metres. */
function great(text, tall) {
  const S = 190, PAD = 60; return plate((canvas, mesh) => {
    const c = canvas.getContext('2d'), font = `${S}px "JaduHindi", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(S * 1.62 + PAD); const x = PAD, y = S * 1.16 + PAD * 0.4, write = (dx, dy, hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; c.strokeText(text, x + dx, y + dy); c.fillText(text, x + dx, y + dy); };
    c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; for (const k of [0, 5, 10]) write(k * 0.35, k, CREAM, 50); for (let k = 10; k > 0; k -= 1) write(k * 0.35, k, DEEP, 15); write(0, 0, RED, 13);
    const m = tall / (S * 0.64); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.full = mesh.scale.clone();
  }, 7);
}
function little(text, tall) {
  const S = 110, PAD = 36; return plate((canvas, mesh) => {
    const c = canvas.getContext('2d'), font = `800 ${S}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(S * 1.5 + PAD); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.strokeStyle = CREAM; c.lineWidth = 28; c.strokeText(text, PAD, S * 1.15); c.fillStyle = INK; c.fillText(text, PAD, S * 1.15);
    const m = tall / (S * 0.72); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.full = mesh.scale.clone();
  }, 7);
}

/** A line of the rhyme in two rows, each a list of [words, is it the key word?]: the key word is gold. The left edge of the rows is where the line stands. */
function verse(rows, tall) {
  const S = 128, PAD = 46, ROW = S * 1.56; return plate((canvas, mesh) => {
    const c = canvas.getContext('2d'), font = `${S}px "JaduHindi", sans-serif`; c.font = font; const wide = rows.map((r) => c.measureText(r.map(([w]) => w).join(' ')).width); canvas.width = Math.ceil(Math.max(...wide) + PAD * 2); canvas.height = Math.ceil(ROW * rows.length + PAD * 1.1 + S * 0.14); c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round';
    const each = (draw) => rows.forEach((r, n) => { let x = PAD; const y = S * 1.16 + PAD * 0.4 + n * ROW; r.forEach(([w, key]) => { draw(w, x, y, key); x += c.measureText(`${w} `).width; }); }), write = (w, x, y, hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; c.strokeText(w, x, y); c.fillText(w, x, y); };
    for (const k of [0, 6]) each((w, x, y) => write(w, x + k * 0.3, y + k, CREAM, 38)); for (let k = 7; k > 0; k -= 2) each((w, x, y, key) => write(w, x + k * 0.35, y + k, key ? AMBER : DEEP, key ? 15 : 10)); each((w, x, y, key) => { if (key) write(w, x, y, AMBER, 15); write(w, x, y, key ? GOLD : RED, key ? 7 : 8); });
    const m = tall / (S * 0.64); mesh.scale.set(canvas.width * m, canvas.height * m, 1); mesh.userData.full = mesh.scale.clone();
  }, 7);
}

export class Words {
  constructor(set, steps) { this.set = set; this.all = steps.map(({ word, small }) => { if (!word) return null; const group = new THREE.Group(), a = great(word, word.length > 6 ? 0.34 : 0.5), b = little(small, 0.15); b.position.set(0, /[ुूृ]/.test(word) ? -0.68 : -0.5, 0.01); group.add(a, b); group.visible = false; set.add(group); return { group, a, b }; }); this.lines = new Map(); }
  /** The six lines of the rhyme, for the step that sings them all: { act: { rows, small } }. */
  verses(lines) { for (const [act, { rows, small }] of Object.entries(lines)) { const group = new THREE.Group(), a = verse(rows, 0.3), b = little(small, 0.125); b.position.set(0, -0.8, 0.01); group.add(a, b); group.visible = false; this.set.add(group); const w = { group, a, b }; this.lines.set(act, w); this.all.push(w); } }
  line(act, from, t, gone, at, clock) { this.say(this.all.indexOf(this.lines.get(act)), from, t, gone, at, clock); }
  begin() { for (const w of this.all) if (w) w.group.visible = false; }
  /** Word `i`, come at second `from`, gone by `gone` (0 to 1), at a place in the room: [left edge, y, z, how large]. */
  say(i, from, t, gone, at, clock) { const w = this.all[i], k = 1 - gone; if (!w || t < from || k < 0.02) return; w.group.visible = true; w.group.position.set(at[0] + (w.a.scale.x * 0.5 * at[3] || 0), at[1] + 0.012 * Math.sin(clock * 0.9) + 0.12 * gone, at[2]); const s = pop(t, from, 0.45), q = smooth((t - from - 0.3) / 0.35); w.a.visible = Boolean(w.a.userData.drawn) && s > 0.01; w.b.visible = Boolean(w.b.userData.drawn) && q > 0.01; w.group.scale.setScalar(Math.max(0.001, s * at[3])); w.a.material.opacity = k; w.b.material.opacity = q * k; }
}
