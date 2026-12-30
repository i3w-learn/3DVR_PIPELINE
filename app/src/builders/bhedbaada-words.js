/**
 * The words over the yard (Baa Baa Black Sheep): solid letters for the word of a
 * step, flat ones for its Hindi and for the small words of a line. The same way
 * of making them as in Twinkle Twinkle (chhatraat.js), in colours that stand clear of a day sky.
 */
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Madder red for the word itself, dark brown for what goes with it. */
export const RED = '#c5301c', INK = '#4a2211', CREAM = '#fff8e8';

export function solidWord(font, text, color, cap) {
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
  const size = cap / 0.714, geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 1, curveSegments: 3 });
  geometry.translate(-(pen - 0.06) / 2, 0, 0); geometry.scale(size, size, size);
  // Lighter at the top of a letter, deep at its foot, dark on its sides.
  const p = geometry.getAttribute('position'), tone = new Float32Array(p.count * 3), n = geometry.getAttribute('normal');
  for (let i = 0; i < p.count; i += 1) { const k = clamp01(p.getY(i) / cap), front = smooth((n.getZ(i) - 0.2) / 0.7), up = 0.5 + 0.5 * n.getY(i), v = mix(0.2 + 0.2 * up, 0.86 + 0.2 * k, front); tone.set([v, v * mix(0.8, 1.05, k), v * mix(0.8, 1.05, k)], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(tone, 3)); geometry.clearGroups();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false, wide: (pen - 0.06) * size };
  // A broad cream edge behind the letters, as the lines of the song have it.
  const edge = new THREE.ExtrudeGeometry(shapes, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.1, bevelSegments: 1, curveSegments: 3 }); edge.translate(-(pen - 0.06) / 2, 0, 0.04); edge.scale(size, size, size); const cream = new THREE.Mesh(edge, new THREE.MeshBasicMaterial({ color: CREAM, fog: false, toneMapped: false })); cream.userData = { castShadow: false, receiveShadow: false }; mesh.add(cream);
  return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[bhedbaada] could not load the Hindi letters', e)));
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

/** A whole line in rows, dark letters with a broad cream rim so that they stand clear of sky, tree and roof; the word it is about in red. */
export function lineWord(rows, key, tall) {
  const SIZE = 120, PAD = 46, STEP = 158, canvas = document.createElement('canvas'), c = canvas.getContext('2d'), font = `800 ${SIZE}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; c.font = font; const gap = c.measureText(' ').width, wide = rows.map((r) => c.measureText(r).width); canvas.width = Math.ceil(Math.max(...wide) + PAD * 2); canvas.height = STEP * rows.length + PAD;
  c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; for (const pass of [0, 1]) rows.forEach((r, n) => { let x = (canvas.width - wide[n]) / 2; for (const word of r.split(' ')) { const y = STEP * (n + 0.78) + PAD / 2; if (!pass) { c.strokeStyle = '#fff8e8'; c.lineWidth = 30; c.strokeText(word, x, y); } else { c.fillStyle = key.includes(word.replace(/[^a-z]/gi, '')) ? RED : INK; c.fillText(word, x, y); } x += c.measureText(word).width + gap; } });
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })), metre = tall / (SIZE * 0.72); mesh.userData = { castShadow: false, receiveShadow: false, size: [canvas.width * metre, canvas.height * metre] }; mesh.renderOrder = 4; return mesh;
}
