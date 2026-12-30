/**
 * The words that are written in the sky over the fort: solid red letters on a
 * clean light edge, and the Hindi word small under them, dark on light.
 *
 * The letters are cut from the outlines of the lesson's own face (letter3d.js).
 * Hindi is set by the browser's own shaper, so that every sign sits where it
 * should; plain white on clear, no gradient.
 */
import { loadOutlines } from './letter3d.js';
import { clamp01, mix, smooth } from './sawan-stuff.js';

const RED = '#c4281c', EDGE = '#fff3d9', DARK = '#4a1d10';

export function solidWord(font, text, cap, color = RED) {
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
  const size = cap / 0.714, geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 1, curveSegments: 3 }); geometry.translate(-(pen - 0.06) / 2, 0, 0);
  // The light edge: the same letters, grown, flat, behind them.
  const under = new THREE.ExtrudeGeometry(shapes, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.058, bevelSegments: 1, curveSegments: 3 }); under.translate(-(pen - 0.06) / 2, 0, -0.035); under.scale(size, size, size); under.clearGroups(); geometry.scale(size, size, size);
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), tone = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) { const k = clamp01(p.getY(i) / cap), front = smooth((n.getZ(i) - 0.2) / 0.7), up = 0.5 + 0.5 * n.getY(i), v = mix(0.42 + 0.2 * up, 0.8 + 0.3 * k, front); tone.set([v, v * mix(0.8, 1.35, k * front), v * mix(0.8, 1.1, k * front)], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(tone, 3)); geometry.clearGroups(); const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.userData.wide = (pen - 0.06) * size;
  const edge = new THREE.Mesh(under, new THREE.MeshBasicMaterial({ color: EDGE, fog: false, toneMapped: false })); edge.userData = { castShadow: false, receiveShadow: false }; mesh.add(edge); return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[kila] could not load the Hindi letters', e)));
export function flatWord(text, tall) {
  const SIZE = 128, PAD = 44, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 6;
  loadHindi().then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "JaduHindi", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    // A light edge all round, so that it is read on sky, stone and leaves alike.
    c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.strokeStyle = EDGE; c.lineWidth = 30; c.strokeText(text, PAD, SIZE * 1.25); c.fillStyle = c.strokeStyle = DARK; c.lineWidth = 6; c.fillText(text, PAD, SIZE * 1.25); c.strokeText(text, PAD, SIZE * 1.25); /* the canvas has a new size: a new texture */ map.dispose(); map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62); mesh.scale.set(canvas.width * metre, canvas.height * metre, 1); mesh.userData.full?.copy(mesh.scale);
  }); return mesh;
}
/**
 * One line of the song in two rows, as bold as the other words: dark letters with a broad light edge, and in the lower row a place kept free for the
 * great red word, `big` (a solidWord), which comes when it is sung. All sizes in metres; the lower row stands on 0.
 */
function songLine(before, big, after, tall, step) {
  const SIZE = 150, PAD = 40, m = tall / (SIZE * 0.72), font = `800 ${SIZE}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`, canvas = document.createElement('canvas'), c = canvas.getContext('2d'); c.font = font;
  const words = before.split(' '), n = words[0] === 'Humpty' ? 2 : /king/.test(before) ? words.length - 1 : words.length, up = words.slice(0, n).join(' '), low = words.slice(n).join(' '), gap = c.measureText(' ').width * 1.15, wide = (s) => (s ? c.measureText(s).width : 0), key = big.userData.wide / m, /* measured now: a canvas forgets its font when its size is set */ [first, left, end] = [up, low, after].map(wide), row = left + (low ? gap : 0) + key + (after ? gap + end : 0), all = Math.max(first, row), deep = step / m;
  canvas.width = Math.ceil(all + PAD * 2); canvas.height = Math.ceil(deep + SIZE * 1.3 + PAD); const x0 = canvas.width / 2 - row / 2, base = canvas.height - SIZE * 0.36, list = [[up, canvas.width / 2 - first / 2, base - deep], [low, x0, base], [after ?? '', x0 + row - end, base]];
  c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; for (const pass of [0, 1]) for (const [s, x, y] of list) if (s) { if (pass) { c.fillStyle = DARK; c.fillText(s, x, y); } else { c.strokeStyle = EDGE; c.lineWidth = 32; c.strokeText(s, x, y); } }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(canvas.width * m, canvas.height * m), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 6;
  mesh.position.set(0, (canvas.height / 2 - (canvas.height - base)) * m, 0.03); big.position.set((x0 + left + (low ? gap : 0) + key / 2 - canvas.width / 2) * m, 0, 0.05); return { mesh, wide: all * m };
}
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);

/** All the words of the lesson: `list` of { rows, hindi }. */
export class Words {
  constructor(set, list, { cap = 0.4, small = 0.3, row = 0.44, hindi = 0.17 } = {}) {
    this.set = set; this.all = new Map(); this.row = row;
    loadOutlines().then((font) => {
      if (this.gone) return; for (const { rows, hindi: other } of list) {
        const key = rows?.join(' '); if (!key || this.all.has(key)) continue; const g = new THREE.Group(), size = rows.length > 1 || key.length > 6 ? small : cap; g.visible = false;
        const parts = rows.map((r, i) => { const m = solidWord(font, r, size); m.position.y = (rows.length - 1 - i) * row; g.add(m); return m; }), more = flatWord(other, hindi); more.position.set(0, -0.23, 0.05); g.add(more); g.userData = { parts, more }; set.add(g); this.all.set(key, g);
      }
      // The lines of the song that is sung twice.
      const song = list.find((s) => s.lines?.length > 5); if (song) this.lines = song.lines.slice(0, 5).map(({ said: [a, key, b] }) => { const group = new THREE.Group(), big = solidWord(font, key, key.length > 6 ? 0.21 : 0.25), { mesh, wide } = songLine(a, big, b, 0.185, 0.37); group.add(mesh, big); group.visible = false; group.userData.fit = Math.min(1, 2.4 / wide); set.add(group); return { group, text: mesh, big }; });
    });
  }
  begin() { for (const w of this.all.values()) w.visible = false; for (const l of this.lines ?? []) l.group.visible = false; }
  /** Write `rows` since second `from`; `gone` 0 to 1: how far it has left again. */
  say(rows, from, t, gone, at, clock) {
    const w = rows && this.all.get(rows.join(' ')), k = 1 - gone; if (!w || k <= 0.01 || t < from) return; w.visible = true; w.position.set(at[0], at[1] + 0.012 * Math.sin(clock * 0.9) + 0.15 * gone, at[2]); w.scale.setScalar(k * (at[3] ?? 1));
    const { parts, more } = w.userData; parts.forEach((m, n) => { const s = pop(clamp01((t - from - n * 0.25) / 0.45)); m.visible = s > 0.01; m.scale.setScalar(Math.max(0.001, s)); }); const s = smooth((t - from - parts.length * 0.2 - 0.15) / 0.35); more.visible = s > 0.01; more.material.opacity = s * k;
  }
  /** A whole line of the song in two rows; its great word comes when it is sung. `j`: which of the five; `key`: that second. */
  line(j, from, key, t, gone, at, clock) {
    const l = this.lines?.[j]; if (!l || gone >= 0.99) return; const k = 1 - gone, { group, text, big } = l; group.visible = true; group.position.set(at[0], at[1] + 0.012 * Math.sin(clock * 0.9) + 0.15 * gone, at[2]); group.scale.setScalar(Math.max(0.001, k * group.userData.fit * pop(clamp01((t - from) / 0.35)))); text.material.opacity = k; big.scale.setScalar(Math.max(0.001, pop(clamp01((t - key + 0.06) / 0.4))));
  }
  remove() { this.gone = true; }
}
