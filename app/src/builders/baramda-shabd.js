/**
 * The six words of "Top, middle, bottom; before, after, between" (baramda.js): solid letters with a broad cream edge (made as in all finished lessons, after
 * bhedbaada-words.js), the Hindi under each. TOP, MIDDLE and BOTTOM stand to the left of the shelf before the plain wall, each as high as the board that it
 * names; BEFORE, AFTER and BETWEEN stand over the boat that is the answer. Where: `PLACES`, in the numbers of the set. Registers nothing.
 */
import { loadOutlines } from './letter3d.js';
import { after, pop } from './baramda-stuff.js';
import { BOARDS } from './baramda-taak.js';
import { ROW } from './baramda-naav.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Madder red for the word itself, dark brown for what goes with it. */
export const RED = '#c5301c', INK = '#4a2211', CREAM = '#fff8e8';

export function solidWord(font, text, color, cap, curve = 3) {
  const shapes = []; let pen = 0;
  for (const char of [...text]) {
    const glyph = font.glyphs[char]; if (!glyph) { pen += 0.3; continue; }
    const path = new THREE.ShapePath(), s = 1 / font.unitsPerEm, at = pen, x = (v) => v * s + at;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s); else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s); else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s); else if (c[0] === 'Z') path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false)); pen += glyph.advance * s + 0.06;
  }
  const size = cap / 0.714, geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 1, curveSegments: curve });
  geometry.translate(-(pen - 0.06) / 2, 0, 0); geometry.scale(size, size, size);
  // Lighter at the top of a letter, deep at its foot, dark on its sides.
  const p = geometry.getAttribute('position'), tone = new Float32Array(p.count * 3), n = geometry.getAttribute('normal');
  for (let i = 0; i < p.count; i += 1) { const k = clamp01(p.getY(i) / cap), front = smooth((n.getZ(i) - 0.2) / 0.7), up = 0.5 + 0.5 * n.getY(i), v = mix(0.2 + 0.2 * up, 0.86 + 0.2 * k, front); tone.set([v, v * mix(0.8, 1.05, k), v * mix(0.8, 1.05, k)], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(tone, 3)); geometry.clearGroups();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false, wide: (pen - 0.06) * size };
  // A broad cream edge behind the letters, as the lines of the song have it.
  const edge = new THREE.ExtrudeGeometry(shapes, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.1, bevelSegments: 1, curveSegments: curve }); edge.translate(-(pen - 0.06) / 2, 0, 0.04); edge.scale(size, size, size); const cream = new THREE.Mesh(edge, new THREE.MeshBasicMaterial({ color: CREAM, fog: false, toneMapped: false })); cream.userData = { castShadow: false, receiveShadow: false }; mesh.add(cream);
  return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[baramda] could not load the Hindi letters', e)));
/** Flat letters, set by the browser's own shaper so every sign sits where it should: Hindi, or the small words of a line. */
export function flatWord(text, tall, hindi = true) {
  const SIZE = 128, PAD = 40, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 4;
  const draw = () => {
    const c = canvas.getContext('2d'), font = hindi ? `${SIZE}px "JaduHindi", sans-serif` : `800 ${SIZE}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; for (const [ink, w] of [[CREAM, 34], [INK, hindi ? 6 : 0.01]]) { c.fillStyle = c.strokeStyle = ink; c.lineWidth = w; c.strokeText(text, PAD, SIZE * 1.25); c.fillText(text, PAD, SIZE * 1.25); } map.dispose(); map.needsUpdate = true;
    const metre = tall / (SIZE * (hindi ? 0.62 : 0.72)); mesh.userData.size = [canvas.width * metre, canvas.height * metre]; mesh.scale.set(...mesh.userData.size, 1);
  };
  if (hindi) loadHindi().then(draw); else draw(); return mesh;
}

/** Only what is seen from the front: letters are never seen from behind. */
const front = (m) => { m.traverse((o) => { if (!o.isMesh) return; const g = o.geometry, p = g.getAttribute('position'), n = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)).sub(a); c.fromBufferAttribute(p, at(i + 2)).sub(a); b.cross(c); const l = b.length(); if (l > 1e-12 && b.z / l > -0.3 && !(o !== m && b.z / l < 0.3)) out.push(at(i), at(i + 1), at(i + 2)); } g.setIndex(out); }); return m; };


const LEFT = -0.47, OVER = 1.42;
/** For each word: its right edge or its middle [x], its foot [y], [z], how high its letters are, and the Hindi. */
export const PLACES = [
  ...BOARDS.map((b, i) => ({ word: ['TOP', 'MIDDLE', 'BOTTOM'][i], small: ['ऊपर', 'बीच', 'नीचे'][i], right: LEFT, y: b.word, z: -0.06, cap: 0.108, board: i })),
  ...[['BEFORE', 'पहले', 0], ['AFTER', 'बाद में', 2], ['BETWEEN', 'बीच में', 1]].map(([word, small, boat]) => ({ word, small, x: ROW.x + (boat - 1) * ROW.gap, y: OVER, z: ROW.z + 0.1, cap: 0.200, boat })),
];
export const INDEX = Object.fromEntries(PLACES.map((p, i) => [p.word.toLowerCase(), i]));

export class Words {
  constructor(set) {
    this.all = []; loadOutlines().then((font) => { if (this.gone) return; this.all = PLACES.map((p) => { const g = new THREE.Group(), big = front(solidWord(font, p.word, RED, 1)), far = front(solidWord(font, p.word, RED, 1, 2)), low = flatWord(p.small, 0.80); big.traverse((o) => { if (o.isMesh) { o.material.transparent = true; o.renderOrder = 20; } }); low.renderOrder = 21; low.position.set(0, -0.80, 0.05); g.add(big, low); const skins = [big, far].map((m) => [m.geometry, m.children[0].geometry]); far.material.dispose(); far.children[0].material.dispose(); g.userData = { skins, big, low, wide: big.userData.wide, p }; g.visible = false; set.add(g); return g; }); this.done = true; });
  }
  get ready() { return Boolean(this.done) && this.all.every((g) => g.userData.low.userData.size); }
  /** Word `i`: `from` when it came, `gone` 0 to 1, `beat` a soft swelling while it is spoken. */
  show(i, t, from, gone = 0, beat = 0, ahead = 0, big_ = 1) {
    const g = this.all[i]; if (!g) return; const { big, low, wide, p } = g.userData; g.visible = Boolean(low.userData.size) && t >= from && gone < 0.98; if (!g.visible) return; const cap = p.cap * big_, s = Math.max(0.001, pop(t, from, 0.45)) * (1 + 0.09 * beat), x = p.right === undefined ? p.x : p.right - (wide * cap) / 2; g.position.set(x, p.y + (big_ - 1) * p.cap * 1.1 - cap * 0.5 * (s - 1), p.z + ahead); g.scale.setScalar(cap * s * (1 - 0.3 * gone)); const seen = after(t, from + 0.18, 0.3) * (1 - gone); low.visible = seen > 0.01; low.material.opacity = seen; low.scale.set(low.userData.size[0], low.userData.size[1], 1); big.traverse((o) => { if (o.isMesh) o.material.opacity = 1 - gone; });
  }
  /** In the last step they are small: their curves have two parts there instead of three. */
  from(far) { for (const g of this.all) { const { big, skins } = g.userData; [big.geometry, big.children[0].geometry] = skins[far ? 1 : 0]; } }
  hide() { for (const g of this.all) g.visible = false; }
  remove() { this.gone = true; for (const g of this.all) { g.userData.skins.flat().forEach((q) => q.dispose()); g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); g.removeFromParent(); } }
}
