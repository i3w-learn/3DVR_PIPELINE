/**
 * Things drawn by hand, shared by the lands that are drawn rather than
 * downloaded (number land, colour land, shape land).
 *
 *   paint     one material for everything solid, colour in the vertices
 *   solid     many boxes and shapes as one geometry, so one draw
 *   sheet     a canvas and its pen
 *   picture   that canvas as a picture on a surface
 *   write     digits and capitals traced from the letter outlines
 *   rounded   a box with round corners, as a path
 *   dice      the same "random" every time
 *   skyDome       a sky of one colour, deeper overhead
 *   skyStickers   flat pictures hung round that sky, all off one sheet
 *
 * Kept apart from any one land so the second land does not copy the first.
 */

/** Noto's cap height, in em: how tall a digit is against its font size. */
export const CAP = 0.714;

/** Paint for everything solid here: smooth and a little glossy, like a toy. */
let paintMaterial = null;
export function paint() {
  paintMaterial ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 });
  return paintMaterial;
}

const tint = new THREE.Color();
const place = new THREE.Matrix4();
const turn = new THREE.Quaternion();
const lean = new THREE.Euler();
const ONE = new THREE.Vector3(1, 1, 1);
const at = new THREE.Vector3();

/**
 * Many parts, one geometry.
 *
 * Each part is a box (`w h d`) or a geometry of its own, at `x y z`, turned by
 * `rx ry rz`, in one colour. Colours go into the vertices so the lot shares a
 * material and is drawn in one go: a board of forty boards is one instruction
 * to the graphics chip, not forty.
 */
export function solid(parts) {
  const position = [];
  const normal = [];
  const uv = [];
  const color = [];

  for (const part of parts) {
    const source = part.geometry ?? new THREE.BoxGeometry(part.w, part.h, part.d);
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    lean.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0);
    place.compose(at.set(part.x ?? 0, part.y ?? 0, part.z ?? 0), turn.setFromEuler(lean), ONE);
    geometry.applyMatrix4(place);
    tint.set(part.color ?? '#ffffff');

    const p = geometry.getAttribute('position');
    const n = geometry.getAttribute('normal');
    const t = geometry.getAttribute('uv');
    for (let i = 0; i < p.count; i += 1) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      normal.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
      color.push(tint.r, tint.g, tint.b);
    }
    geometry.dispose();
    if (source !== part.geometry) source.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  out.computeBoundingSphere();
  return out;
}

/** A canvas to draw on, and its pen. */
export function sheet(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

/** A drawn canvas as a picture for a surface. */
export function picture(canvas, { repeat } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat, repeat);
  }
  return texture;
}

/**
 * Write digits or capitals on a canvas, centred on `cx cy`, `cap` pixels tall.
 *
 * The outlines come y-down, as fonts keep them, and a canvas is y-down too,
 * so they go on as they are, hung from the baseline.
 */
export function write(ctx, font, text, cx, cy, cap) {
  const s = cap / CAP / font.unitsPerEm;
  const chars = [...String(text)];
  const width = chars.reduce((sum, c) => sum + (font.glyphs[c]?.advance ?? 0), 0) * s;
  const base = cy + cap / 2;
  let pen = cx - width / 2;

  ctx.beginPath();
  for (const char of chars) {
    const glyph = font.glyphs[char];
    if (!glyph) continue;
    for (const c of glyph.commands) {
      if (c[0] === 'M') ctx.moveTo(pen + c[1] * s, base + c[2] * s);
      else if (c[0] === 'L') ctx.lineTo(pen + c[1] * s, base + c[2] * s);
      else if (c[0] === 'Q') ctx.quadraticCurveTo(pen + c[1] * s, base + c[2] * s, pen + c[3] * s, base + c[4] * s);
      else if (c[0] === 'C') ctx.bezierCurveTo(pen + c[1] * s, base + c[2] * s, pen + c[3] * s, base + c[4] * s, pen + c[5] * s, base + c[6] * s);
      else if (c[0] === 'Z') ctx.closePath();
    }
    pen += glyph.advance * s;
  }
  ctx.fill();
}

/** A box with its corners rounded off, as a path. */
export function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The same "random" every time, so the land does not rearrange itself on reload. */
export function dice(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * A sky to stand inside: `low` at the horizon, `top` overhead.
 *
 * The colour is in the corners of the dome, not in a picture, so it costs no
 * memory. `reach` is how soon it gets to `top` on the way up: 1 is only at the
 * very top, 1.5 two thirds of the way.
 */
export function skyDome({ top, low, radius, reach = 1.5 }) {
  const dome = new THREE.SphereGeometry(radius, 32, 20);
  const position = dome.getAttribute('position');
  const colours = [];
  const a = new THREE.Color(low);
  const b = new THREE.Color(top);
  for (let i = 0; i < position.count; i += 1) {
    const up = Math.max(0, position.getY(i) / radius);
    tint.copy(a).lerp(b, Math.min(1, up * reach));
    colours.push(tint.r, tint.g, tint.b);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false,
  }));
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}

/**
 * Flat pictures hung round the sky, each square to whoever stands in the
 * middle.
 *
 * A picture stretched round a whole sky has to be enormous to stay sharp, and
 * a headset has no memory to spare for it. Sixty flat squares sharing one
 * small sheet are sharp for nothing, and are one draw.
 *
 * `canvas` is the sheet, cut into `grid` by `grid` cells. `each(i, random)`
 * says what sticker `i` is: `which` cell, how `high` in the sky (radians),
 * its `size` (as a part of `far`), and optionally its `roll` and where
 * `round` the sky it goes (radians from straight ahead). Left to itself a
 * sticker goes a little off an even spread.
 */
export function skyStickers({ canvas, grid = 4, far, count, seed, each, material = {} }) {
  const random = dice(seed);
  const cornersOf = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  const position = [];
  const uv = [];
  const centre = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const point = new THREE.Vector3();

  for (let i = 0; i < count; i += 1) {
    const spread = ((i + random() * 0.7) / count) * Math.PI * 2;
    const { which, high, size, roll = 0, round = spread } = each(i, random);
    const side = far * size;

    centre.set(Math.sin(round) * Math.cos(high), Math.sin(high), -Math.cos(round) * Math.cos(high)).multiplyScalar(far);
    right.set(Math.cos(round), 0, Math.sin(round));
    up.crossVectors(right, centre).normalize();
    const c = Math.cos(roll);
    const s = Math.sin(roll);

    for (const [x, y] of cornersOf) {
      point.copy(centre)
        .addScaledVector(right, ((x * c - y * s) * side) / 2)
        .addScaledVector(up, ((x * s + y * c) * side) / 2);
      position.push(point.x, point.y, point.z);
      uv.push(((which % grid) + (x + 1) / 2) / grid, 1 - (Math.floor(which / grid) + (1 - y) / 2) / grid);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    map: picture(canvas), transparent: true, depthWrite: false, fog: false, toneMapped: false,
    side: THREE.DoubleSide, ...material,
  }));
  mesh.renderOrder = -9;
  mesh.frustumCulled = false;
  return mesh;
}
