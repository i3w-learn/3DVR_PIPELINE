/**
 * The solid numbers and words of "Count and match" (ginomilao.js), the Hindi
 * under them, the soft light, and the blocks of the stand. The way of drawing
 * them is the odd-and-even lesson's. Registers nothing.
 */
import { quiet } from './ginomilao-things.js';

let dotMap = null;
/** A soft round dot, full in the middle and gone at the rim. */
export function softDot() {
  if (dotMap) return dotMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  dotMap = new THREE.CanvasTexture(canvas);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}

/** Text in solid letters, its middle at the middle, `tall` metres from the foot of its letters to their head. */
export function solidText(font, text, tall, depth, track = 0.03) {
  const { unitsPerEm, glyphs } = font;
  const shapes = [];
  let pen = 0;
  for (const char of text) {
    if (char === ' ') { pen += 0.3; continue; }
    const glyph = glyphs[char];
    if (!glyph) continue;
    const path = new THREE.ShapePath();
    const s = 1 / unitsPerEm, x = (v) => v * s + pen;
    for (const c of glyph.commands) {
      switch (c[0]) {
        case 'M': path.moveTo(x(c[1]), -c[2] * s); break;
        case 'L': path.lineTo(x(c[1]), -c[2] * s); break;
        case 'Q': path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s); break;
        case 'C': path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s); break;
        case 'Z': path.currentPath?.closePath(); break;
        default: break;
      }
    }
    shapes.push(...path.toShapes(false));
    pen += glyph.advance / unitsPerEm + track;
  }
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: depth / tall * 0.7, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 9 });
  geometry.computeBoundingBox();
  const b = geometry.boundingBox;
  geometry.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  const size = tall / (b.max.y - b.min.y);
  geometry.scale(size, size, size);
  geometry.userData.wide = (b.max.x - b.min.x) * size;
  return geometry;
}

export function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
function loadHindi() {
  hindiFace ??= new FontFace('GinoHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load()
    .then((f) => { document.fonts.add(f); })
    .catch(() => {});
  return hindiFace;
}

/**
 * A Hindi word, flat, facing the child: `tall` is the height of a letter's
 * body in metres. The browser's own shaper sets it, so every vowel sign sits
 * where it should; a thin line of its own colour round it makes it bolder.
 */
export function hindiWord(text, tall, color) {
  const SIZE = 150, PAD = 50;
  const canvas = document.createElement('canvas');
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false })));
  mesh.visible = false;
  loadHindi().then(() => {
    const ctx = canvas.getContext('2d');
    const font = `${SIZE}px "GinoHindi", sans-serif`;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width + PAD * 2);
    canvas.height = Math.ceil(SIZE * 1.8);
    ctx.font = font;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = SIZE * 0.045;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, PAD, SIZE * 1.22);
    ctx.fillText(text, PAD, SIZE * 1.22);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    mesh.material.map = texture;
    mesh.material.needsUpdate = true;
    // A letter's body (the part under the top line) is about 0.62 of the font size.
    const metre = tall / (SIZE * 0.62);
    mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
    mesh.visible = true;
  });
  return mesh;
}

/** A flat-topped block with round corners: a level of the stand. */
export function level({ half, front, back, round, high, top, side }) {
  const wide = half * 2, deep = front - back;
  const block = new THREE.ExtrudeGeometry(roundedRect(wide - 0.05, deep - 0.05, round), { depth: high - 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 14 });
  block.rotateX(-Math.PI / 2);
  block.translate(0, 0.025, (front + back) / 2);
  const lid = new THREE.ShapeGeometry(roundedRect(wide - 0.05, deep - 0.05, round), 14);
  lid.rotateX(-Math.PI / 2);
  lid.translate(0, high + 0.0015, (front + back) / 2);
  return [{ geometry: block, color: side, shade: [0.92, 1.02] }, { geometry: lid, color: top }];
}

