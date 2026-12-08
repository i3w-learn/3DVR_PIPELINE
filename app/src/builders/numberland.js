/**
 * Number land: the place the number lessons happen in.
 *
 * The letter lessons have a beach. Numbers were tried there, then in a room,
 * then on the school playground, and each time the place said nothing about
 * what was being taught: an apple on grass under a "3" is a fruit lesson with
 * a number in the sky. A counting book does it differently — a bright flat
 * colour, the number big with its word under it, and the things laid out in
 * neat rows beside it — and this is that page, stood up and walked into.
 *
 * Everything in it is drawn here, from numbers: no downloads, no licences.
 *
 *   numbersky     a blue all round, with pale digits and signs hung in it
 *   numberfloor   a page of squared paper to stand on, and a strip of ten
 *                 numbered tiles across it
 *   countboard    the board: room for the big number on the left, and on the
 *                 right ten boxes, two rows of five, for the things counted
 *   countlit      one of those boxes, lit, when its thing has arrived
 *   numberblocks  toy cubes with digits on, stacked
 *   abacus        a counting frame
 *   mathsign      + − × ÷ = , solid, bobbing in the air
 *
 * ## Why ten boxes
 *
 * Two rows of five is the ten-frame every maths book for small children uses.
 * A thing in its own box is counted once and only once, which is the whole of
 * counting; five full boxes are a full row, so six is seen as "five and one";
 * and the empty boxes say how far it is to ten. A row of apples on the grass
 * says none of that.
 *
 * ## Why the digits are drawn from the letter outlines
 *
 * A canvas can write "7" in whatever face the machine has, and that is one
 * face on a laptop and another on a headset. The outlines `letter3d` extrudes
 * are in the bundle already; traced flat they are the same 7 everywhere, and
 * the same 7 as the solid one hanging beside them.
 */

import { boardPlan } from './board-plan.js';
import { loadOutlines } from './letter3d.js';

/** Noto's cap height, in em: how tall a digit is against its font size. */
const CAP = 0.714;

/** Paint for everything solid here: smooth and a little glossy, like a toy. */
let paintMaterial = null;
function paint() {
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
function solid(parts) {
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
function sheet(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

/** A drawn canvas as a picture for a surface. */
function picture(canvas, { repeat } = {}) {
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
function write(ctx, font, text, cx, cy, cap) {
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

/** The five signs, drawn as fat round strokes: they are not in the outlines. */
function sign(ctx, which, cx, cy, size) {
  const r = size / 2;
  ctx.lineWidth = size * 0.2;
  ctx.lineCap = 'round';
  const line = (x1, y1, x2, y2) => {
    ctx.beginPath();
    ctx.moveTo(cx + x1 * r, cy + y1 * r);
    ctx.lineTo(cx + x2 * r, cy + y2 * r);
    ctx.stroke();
  };
  const dot = (y) => {
    ctx.beginPath();
    ctx.arc(cx, cy + y * r, size * 0.11, 0, Math.PI * 2);
    ctx.fill();
  };
  if (which === 'plus') { line(-0.8, 0, 0.8, 0); line(0, -0.8, 0, 0.8); }
  if (which === 'minus') line(-0.8, 0, 0.8, 0);
  if (which === 'times') { line(-0.6, -0.6, 0.6, 0.6); line(-0.6, 0.6, 0.6, -0.6); }
  if (which === 'equals') { line(-0.8, -0.33, 0.8, -0.33); line(-0.8, 0.33, 0.8, 0.33); }
  if (which === 'divide') { line(-0.8, 0, 0.8, 0); dot(-0.62); dot(0.62); }
}

/** A box with its corners rounded off, as a path. */
function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The same "random" every time, so the land does not rearrange itself on reload. */
function dice(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ------------------------------------------------------------------ sky -- */

const DOODLES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'plus', 'minus', 'times', 'equals', 'divide', 'ring'];

/**
 * The sky: one colour, deeper overhead, with pale numbers hung in it.
 *
 * The land's real sky — the photograph that lights everything — is still
 * there behind this, doing the lighting. This only covers it: clouds over a
 * counting board are a view, and a view is something else to look at.
 *
 * The numbers are not painted on the dome. A picture stretched round a whole
 * sky has to be enormous to stay sharp, and a headset has no memory to spare
 * for it; sixty flat stickers sharing one small sheet are sharp for nothing.
 */
AFRAME.registerComponent('numbersky', {
  schema: {
    top: { type: 'color', default: '#1b46c4' },
    low: { type: 'color', default: '#7fb2ff' },
    ink: { type: 'color', default: '#ffffff' },
    radius: { type: 'number', default: 80 },
    count: { type: 'int', default: 64 },
    seed: { type: 'int', default: 11 },
  },

  async init() {
    const { top, low, radius } = this.data;

    // The dome: colour by height, in the vertices, so it costs no picture.
    const dome = new THREE.SphereGeometry(radius, 32, 20);
    const position = dome.getAttribute('position');
    const colours = [];
    const a = new THREE.Color(low);
    const b = new THREE.Color(top);
    for (let i = 0; i < position.count; i += 1) {
      const up = Math.max(0, position.getY(i) / radius);
      tint.copy(a).lerp(b, Math.min(1, up * 1.6));
      colours.push(tint.r, tint.g, tint.b);
    }
    dome.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    this.dome = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({
      vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false,
    }));
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;

    this.group = new THREE.Group();
    this.group.add(this.dome);
    this.el.setObject3D('numbersky', this.group);

    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    this.group.add(this.stickers(font));
  },

  /** The digits and signs, all on one sheet, each on its own flat square. */
  stickers(font) {
    const cell = 256;
    const { canvas, ctx } = sheet(cell * 4, cell * 4);
    ctx.fillStyle = ctx.strokeStyle = '#ffffff';
    DOODLES.forEach((what, i) => {
      const cx = (i % 4) * cell + cell / 2;
      const cy = Math.floor(i / 4) * cell + cell / 2;
      if (what.length === 1) write(ctx, font, what, cx, cy, cell * 0.6);
      else if (what === 'ring') {
        ctx.lineWidth = cell * 0.1;
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      } else sign(ctx, what, cx, cy, cell * 0.62);
    });

    const random = dice(this.data.seed);
    const far = this.data.radius * 0.72;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    const position = [];
    const uv = [];
    const centre = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    const point = new THREE.Vector3();

    for (let i = 0; i < this.data.count; i += 1) {
      // Spread evenly round, a little off each time, in three loose rings
      // from just over the horizon to well up.
      const round = ((i + random() * 0.7) / this.data.count) * Math.PI * 2;
      const high = THREE.MathUtils.degToRad(5 + (i % 3) * 13 + random() * 9);
      const size = far * (0.07 + random() * 0.06);
      const roll = (random() - 0.5) * 0.7;
      const which = Math.floor(random() * DOODLES.length);

      centre.set(Math.sin(round) * Math.cos(high), Math.sin(high), -Math.cos(round) * Math.cos(high)).multiplyScalar(far);
      // Square to whoever stands in the middle, then tipped a little.
      right.set(Math.cos(round), 0, Math.sin(round));
      up.crossVectors(right, centre).normalize();
      const c = Math.cos(roll);
      const s = Math.sin(roll);

      for (const [x, y] of corners) {
        point.copy(centre)
          .addScaledVector(right, (x * c - y * s) * size / 2)
          .addScaledVector(up, (x * s + y * c) * size / 2);
        position.push(point.x, point.y, point.z);
        uv.push(((which % 4) + (x + 1) / 2) / 4, 1 - (Math.floor(which / 4) + (1 - y) / 2) / 4);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map: picture(canvas), color: this.data.ink, transparent: true, opacity: 0.3,
      depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    }));
    mesh.renderOrder = -9;
    mesh.frustumCulled = false;
    return mesh;
  },

  /** "Eyes on me" blacks the sky out; this sky has to go dark with it. */
  tick() {
    if (!this.group) return;
    this.group.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  remove() {
    this.el.removeObject3D('numbersky');
  },
});

/* ---------------------------------------------------------------- floor -- */

/**
 * Ten colours, one for each of one to ten. Deeper than they look written
 * down: the renderer's film curve washes a mid-bright colour out to a pastel,
 * and a toy in pastel is a faded toy.
 */
const RAINBOW = ['#cf1414', '#e25a00', '#c98a00', '#0f8a32', '#00838a', '#1557d6', '#7b2fbe', '#d6156f', '#cf1414', '#e25a00'];

/**
 * The floor: a page from a squared maths copy, big enough to stand on.
 *
 * And across it, between the child and the board, a strip of ten numbered
 * tiles — the number line, which is where one to ten live when nothing is
 * being counted.
 */
AFRAME.registerComponent('numberfloor', {
  schema: {
    paper: { type: 'color', default: '#e3d3a2' },
    line: { type: 'color', default: '#5f9bd4' },
    size: { type: 'number', default: 170 },
    /** Where the strip of tiles lies: its middle, as "x z". Empty for none. */
    strip: { type: 'string', default: '0 -4.2' },
    tile: { type: 'number', default: 0.8 },
  },

  async init() {
    const { paper, line, size } = this.data;
    const group = new THREE.Group();
    this.el.setObject3D('mesh', group);

    // Five squares by five to a picture, the fifth line heavier, as in a copy.
    const px = 640;
    const { canvas, ctx } = sheet(px, px);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, px, px);
    ctx.strokeStyle = line;
    for (let i = 0; i <= 5; i += 1) {
      ctx.lineWidth = i % 5 === 0 ? 9 : 4;
      const v = (i / 5) * px;
      ctx.beginPath(); ctx.moveTo(v, 0); ctx.lineTo(v, px); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, v); ctx.lineTo(px, v); ctx.stroke();
    }
    const page = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ map: picture(canvas, { repeat: size / 5 }), roughness: 0.95, metalness: 0 }),
    );
    page.rotation.x = -Math.PI / 2;
    page.receiveShadow = true;
    group.add(page);

    if (!this.data.strip) return;
    const font = await loadOutlines();
    if (!this.el.parentNode) return;

    const [x, z] = this.data.strip.split(' ').map(Number);
    const side = 200;
    const tiles = sheet(side * 10, side);
    for (let i = 0; i < 10; i += 1) {
      tiles.ctx.fillStyle = '#ffffff';
      rounded(tiles.ctx, i * side + 6, 6, side - 12, side - 12, 26);
      tiles.ctx.fill();
      tiles.ctx.fillStyle = RAINBOW[i];
      rounded(tiles.ctx, i * side + 16, 16, side - 32, side - 32, 20);
      tiles.ctx.fill();
      tiles.ctx.fillStyle = '#ffffff';
      write(tiles.ctx, font, String(i + 1), i * side + side / 2, side / 2, side * 0.5);
    }
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(this.data.tile * 10, this.data.tile),
      new THREE.MeshStandardMaterial({
        map: picture(tiles.canvas), roughness: 0.8, metalness: 0, transparent: true,
        // Lying on the page: pushed towards the eye so the two do not flicker.
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }),
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, 0.006, z);
    strip.receiveShadow = true;
    group.add(strip);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------------- board -- */

/**
 * The counting board.
 *
 * A big board on two feet, with a thick bright frame. The left of it is kept
 * clear: the lesson hangs the number there, with its word under it. The right
 * is ten open boxes on two ledges. Things counted are stood in the boxes by
 * the lesson, one each; the board draws the boxes and nothing in them.
 *
 * Every box carries its own number, small and grey, so the empty board is
 * already a chart of one to ten before anything has been counted.
 */
AFRAME.registerComponent('countboard', {
  schema: {
    cols: { type: 'int', default: 5 },
    rows: { type: 'int', default: 2 },
    cell: { type: 'number', default: 0.95 },
    rise: { type: 'number', default: 1.3 },
    left: { type: 'number', default: 2.5 },
    sill: { type: 'number', default: 0.4 },

    frame: { type: 'color', default: '#d6156f' },
    face: { type: 'color', default: '#7fbdf0' },
    ledge: { type: 'color', default: '#e39a00' },
    feet: { type: 'color', default: '#6a2fc0' },
    box: { type: 'color', default: '#fffbea' },
    mark: { type: 'color', default: '#aab6c4' },
  },

  async init() {
    const d = this.data;
    const plan = boardPlan(d);
    const { width, height, sill, shelf } = plan;
    const mid = sill + height / 2;
    const border = 0.18;
    const deep = 0.66;                    // how far a ledge stands out
    const parts = [];
    const box = (w, h, dp, x, y, z, color) => parts.push({ w, h, d: dp, x, y, z, color });

    // The face, and the frame round it standing a little proud.
    box(width, height, 0.12, 0, mid, -0.06, d.face);
    box(width + border * 2, border, 0.3, 0, sill + height + border / 2, -0.03, d.frame);
    box(width + border * 2, border, 0.3, 0, sill - border / 2, -0.03, d.frame);
    box(border, height, 0.3, -width / 2 - border / 2, mid, -0.03, d.frame);
    box(border, height, 0.3, width / 2 + border / 2, mid, -0.03, d.frame);

    // Two feet, long front to back so it could really stand.
    for (const x of [-width / 2 + 0.7, width / 2 - 0.7]) {
      box(0.26, sill - border, 0.26, x, (sill - border) / 2, -0.02, d.feet);
      box(0.4, 0.1, 1.5, x, 0.05, 0.1, d.feet);
    }

    // The ledges the things stand on, a lid over the top row, and the
    // uprights between one box and the next.
    const across = plan.boxesWidth + 0.08;
    const centre = plan.boxesLeft + plan.boxesWidth / 2;
    for (let row = 0; row <= d.rows; row += 1) {
      const y = plan.floor + row * d.rise - shelf / 2;
      box(across, shelf, row === d.rows ? deep * 0.6 : deep, centre, y, (row === d.rows ? deep * 0.6 : deep) / 2, d.ledge);
    }
    for (let col = 0; col <= d.cols; col += 1) {
      const x = plan.boxesLeft + col * d.cell;
      box(0.05, d.rows * d.rise, deep * 0.6, x, plan.floor + (d.rows * d.rise) / 2 - shelf / 2, deep * 0.3, d.ledge);
    }

    const body = new THREE.Mesh(solid(parts), paint());
    body.castShadow = body.receiveShadow = true;
    const group = new THREE.Group();
    group.add(body);
    this.el.setObject3D('mesh', group);

    // The backs of the boxes: one picture, every box pale with its number.
    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    const px = 400;
    const tall = Math.round(px * (d.rise / d.cell));
    const { canvas, ctx } = sheet(px * d.cols, tall * d.rows);
    ctx.fillStyle = d.ledge;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // A box's picture runs from its ledge up to the next ledge's top, so its
    // top strip is behind that ledge. The box's own number sits 0.95 m up,
    // where `countlit` puts the bright one over it.
    const under = Math.round(px * (shelf / d.cell));
    const badge = Math.round(px * ((d.rise - 0.95) / d.cell));
    for (let n = 1; n <= d.cols * d.rows; n += 1) {
      const x = ((n - 1) % d.cols) * px;
      const y = Math.floor((n - 1) / d.cols) * tall;
      ctx.fillStyle = d.box;
      rounded(ctx, x + 18, y + under + 10, px - 36, tall - under - 20, 30);
      ctx.fill();
      ctx.fillStyle = d.mark;
      ctx.beginPath();
      ctx.arc(x + px / 2, y + badge, px * 0.147, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = d.box;
      write(ctx, font, String(n), x + px / 2, y + badge, px * 0.15);
    }
    const backsMap = picture(canvas);
    const backs = new THREE.Mesh(
      new THREE.PlaneGeometry(plan.boxesWidth, d.rows * d.rise),
      // Lit a little from inside as well: at the back of a box, under a
      // ledge, the sun alone leaves cream looking like grey card.
      new THREE.MeshStandardMaterial({ map: backsMap, emissiveMap: backsMap, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.9, metalness: 0 }),
    );
    backs.position.set(centre, plan.floor + (d.rows * d.rise) / 2, 0.006);
    backs.receiveShadow = true;
    group.add(backs);
    this.el.emit('object3dset', { type: 'mesh' });
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/**
 * One box of the board, lit: the box's own number, bright, and the box washed
 * in a colour. The lesson shows one behind each thing as it is counted, so
 * the count is seen as well as heard — three boxes lit, three things.
 *
 * Ten pictures serve every colour. Each is drawn in white and tinted by the
 * material, so "box 3 in green" and "box 3 in red" are the same sheet.
 */
const lights = new Map();

async function lightFor(n) {
  if (!lights.has(n)) {
    lights.set(n, loadOutlines().then((font) => {
      const w = 256;
      const h = 330;
      const { canvas, ctx } = sheet(w, h);
      // The wash: thin, so the pale box shows through it as a tint.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      rounded(ctx, 5, 5, w - 10, h - 10, 22);
      ctx.fill();
      // The edge: solid.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 12;
      rounded(ctx, 8, 8, w - 16, h - 16, 20);
      ctx.stroke();
      // The number, on a solid disc cut out to show it.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w / 2, 64, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      write(ctx, font, String(n), w / 2, 64, 44);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      return picture(canvas);
    }));
  }
  return lights.get(n);
}

AFRAME.registerComponent('countlit', {
  schema: {
    n: { type: 'int', default: 1 },
    color: { type: 'color', default: '#e8b800' },
    width: { type: 'number', default: 0.88 },
    height: { type: 'number', default: 1.14 },
  },

  async init() {
    const map = await lightFor(this.data.n);
    if (!this.el.parentNode) return;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(this.data.width, this.data.height),
      new THREE.MeshBasicMaterial({ map, color: this.data.color, transparent: true, depthWrite: false }),
    );
    this.el.setObject3D('mesh', mesh);
  },

  /** Never ringed: it is the mark, not the thing marked. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------------------- blocks -- */

/**
 * Toy cubes with a digit on every face, stacked.
 *
 * `stack` is rows from the floor up, digits in each row: "1 2 3|4 5|6" is
 * three on the floor, two on them, one on top. All the cubes are one mesh and
 * all the faces one sheet, so a pile of nine costs what one cube would.
 */
AFRAME.registerComponent('numberblocks', {
  schema: {
    stack: { type: 'string', default: '1 2 3|4 5|6' },
    size: { type: 'number', default: 1 },
    seed: { type: 'int', default: 3 },
  },

  async init() {
    const font = await loadOutlines();
    if (!this.el.parentNode) return;

    // One face for each digit: its colour, a paler edge, the digit in white.
    const cell = 256;
    const { canvas, ctx } = sheet(cell * 5, cell * 2);
    for (let n = 0; n < 10; n += 1) {
      const x = (n % 5) * cell;
      const y = Math.floor(n / 5) * cell;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, cell, cell);
      ctx.fillStyle = RAINBOW[(n + 9) % 10];
      rounded(ctx, x + 14, y + 14, cell - 28, cell - 28, 30);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      write(ctx, font, String(n), x + cell / 2, y + cell / 2, cell * 0.5);
    }

    const random = dice(this.data.seed);
    const size = this.data.size;
    const position = [];
    const normal = [];
    const uv = [];
    const rows = this.data.stack.split('|').map((row) => row.trim().split(/\s+/).filter(Boolean));

    rows.forEach((row, level) => {
      row.forEach((digit, i) => {
        const n = Number(digit) % 10;
        const cube = new THREE.BoxGeometry(size, size, size).toNonIndexed();
        // Not quite square to each other: a child stacked these.
        lean.set(0, (random() - 0.5) * 0.5, 0);
        place.compose(
          at.set((i - (row.length - 1) / 2) * size * 1.04, size / 2 + level * size, (random() - 0.5) * size * 0.12),
          turn.setFromEuler(lean), ONE,
        );
        cube.applyMatrix4(place);
        const p = cube.getAttribute('position');
        const nn = cube.getAttribute('normal');
        const t = cube.getAttribute('uv');
        for (let k = 0; k < p.count; k += 1) {
          position.push(p.getX(k), p.getY(k), p.getZ(k));
          normal.push(nn.getX(k), nn.getY(k), nn.getZ(k));
          uv.push(((n % 5) + t.getX(k)) / 5, (1 - Math.floor(n / 5) + t.getY(k)) / 2);
        }
        cube.dispose();
      });
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: picture(canvas), roughness: 0.5, metalness: 0 }));
    mesh.castShadow = mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* --------------------------------------------------------------- abacus -- */

/**
 * A counting frame: rods across, ten beads on each.
 *
 * Row one has one bead pushed to the left, row two has two, and so on, so the
 * frame itself counts one to five down its left side. The beads are one
 * shape drawn many times, each with its own colour.
 */
AFRAME.registerComponent('abacus', {
  schema: {
    width: { type: 'number', default: 2.6 },
    height: { type: 'number', default: 2.4 },
    rods: { type: 'int', default: 5 },
    wood: { type: 'color', default: '#c9792b' },
  },

  init() {
    const { width, height, rods, wood } = this.data;
    const post = 0.14;
    const parts = [];
    const box = (w, h, d, x, y, z, color) => parts.push({ w, h, d, x, y, z, color });

    box(post, height, post, -width / 2, height / 2, 0, wood);
    box(post, height, post, width / 2, height / 2, 0, wood);
    box(width + post, post, post, 0, height - post / 2, 0, wood);
    box(width + post, post, post, 0, post * 1.5, 0, wood);
    for (const x of [-width / 2, width / 2]) box(post * 1.6, post, 0.9, x, post / 2, 0, wood);

    const gap = (height - post * 3) / rods;
    const bead = Math.min(gap * 0.42, (width - post) / 10 / 2 * 1.5);
    const beads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(bead, 18, 14),
      new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0 }),
      rods * 10,
    );
    const squash = new THREE.Vector3(0.62, 1, 1);
    const inner = width - post - bead * 1.4;

    for (let r = 0; r < rods; r += 1) {
      const y = height - post - gap * (r + 0.5);
      box(width, 0.035, 0.035, 0, y, 0, '#6b7280');
      const pushed = r + 1;
      for (let b = 0; b < 10; b += 1) {
        // Pushed beads hard against the left post, the rest against the right.
        const x = b < pushed
          ? -inner / 2 + b * bead * 1.26
          : inner / 2 - (9 - b) * bead * 1.26;
        place.compose(at.set(x, y, 0), turn.identity(), squash);
        beads.setMatrixAt(r * 10 + b, place);
        beads.setColorAt(r * 10 + b, tint.set(RAINBOW[(r * 2 + 1) % 8]));
      }
    }
    beads.instanceMatrix.needsUpdate = true;
    beads.instanceColor.needsUpdate = true;
    beads.castShadow = true;

    const frame = new THREE.Mesh(solid(parts), paint());
    frame.castShadow = frame.receiveShadow = true;
    const group = new THREE.Group();
    group.add(frame, beads);
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- sign -- */

/**
 * A sign of arithmetic as a solid thing, hanging in the air and bobbing.
 *
 * `sign` is plus, minus, times, divide or equals. It turns a little from side
 * to side as it bobs, so its thickness shows and it is plainly an object.
 */
AFRAME.registerComponent('mathsign', {
  schema: {
    sign: { type: 'string', default: 'plus' },
    size: { type: 'number', default: 1.2 },
    color: { type: 'color', default: '#f08a1c' },
    bob: { type: 'number', default: 0.18 },
  },

  init() {
    const { sign: which, size, color } = this.data;
    const t = size * 0.24;
    const bar = (extra = {}) => ({ w: size, h: t, d: t, color, ...extra });
    const dot = (y) => ({ geometry: new THREE.SphereGeometry(t * 0.62, 16, 12), y, color });
    const parts = {
      plus: [bar(), bar({ rz: Math.PI / 2 })],
      minus: [bar()],
      times: [bar({ rz: Math.PI / 4 }), bar({ rz: -Math.PI / 4 })],
      equals: [bar({ y: t * 0.95 }), bar({ y: -t * 0.95 })],
      divide: [bar(), dot(t * 1.55), dot(-t * 1.55)],
    }[which] ?? [bar()];

    const mesh = new THREE.Mesh(solid(parts), paint());
    mesh.castShadow = true;
    this.el.setObject3D('mesh', mesh);
    this.mesh = mesh;
    this.time = (this.el.object3D.position.x * 1.7 + this.el.object3D.position.z) % 6;
  },

  tick(_, dt) {
    if (!this.mesh) return;
    this.time += dt / 1000;
    this.mesh.position.y = Math.sin(this.time * 0.9) * this.data.bob;
    this.mesh.rotation.y = Math.sin(this.time * 0.5) * 0.6;
    this.mesh.rotation.z = Math.sin(this.time * 0.7 + 1) * 0.08;
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
