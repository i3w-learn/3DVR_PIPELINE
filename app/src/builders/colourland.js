/**
 * Colour land: the place the colour lessons happen in.
 *
 * Colours were taught with eight plain blocks on a table in a grey room. A
 * block says "red" as well as anything, but it says nothing else, and a grey
 * room is the one place colour does not live. This is a painter's corner the
 * size of a playground: a white canvas on an easel, paint pots under it, and
 * crayons, pencils and balloons standing about in every colour.
 *
 * Everything in it is drawn here, from numbers: no downloads, no licences.
 * The real things of each colour (an apple, a bucket, a brinjal) are models,
 * and the lesson stands them on the shelf.
 *
 *   paintsky      a pale sky with balloons and clouds hung in it
 *   paintfloor    drawing paper underfoot, splashed, with a row of eight
 *                 puddles, one of each colour
 *   easel         the canvas on its stand, and the tray for the pots
 *   easelshelf    the shelf the things of one colour stand on
 *   paintsplash   a splash of one colour on the canvas
 *   paper         a sheet of dark paper on the canvas, for white to show on
 *   paintpot      a pot of one colour, with its brush
 *   crayons       a row of giant crayons, or pencils
 *   balloons      a bunch of balloons on strings, swaying
 *   palette       a painter's palette with eight blobs
 *
 * ## Why the canvas is white and the place is pale
 *
 * A colour is seen against what is round it. Red on a pink board is a dull
 * red; red on white is as red as the screen can make it. So the canvas, the
 * floor and the sky are kept pale, and the only strong colours are the ones
 * being taught and the toys that carry all eight at once.
 *
 * ## Why the splash is not lit
 *
 * Everything solid here takes the sun, and the film curve the renderer puts
 * over a lit picture pulls a bright colour towards pastel. The splash is the
 * one thing that must be exactly the colour it is named, so it is drawn
 * unlit and left off the film curve: its colour on the screen is the colour
 * written in the lesson.
 */

import { dice, paint, picture, rounded, sheet, solid } from './drawn.js';
import { easelPlan } from './easel-plan.js';

/** The eight colours taught, in rainbow order, then pink and brown. Deep, for lit things. */
const EIGHT = ['#cf1414', '#e25a00', '#e0a800', '#0f8a32', '#1557d6', '#7b2fbe', '#e0367f', '#6e3f1a'];

/** The red the check lesson marks a wrong answer with (RING.wrong in templates/scene.js). */
const WRONG = '#ff8a7a';

const WOOD = '#d9a55a';
const WOOD_DARK = '#b98545';

const tint = new THREE.Color();
const WHITE = new THREE.Color('#ffffff');
const BLACK = new THREE.Color('#000000');

/** A colour pulled towards white (`by` > 0) or black (`by` < 0), as a hex. */
function shade(color, by) {
  tint.set(color).lerp(by >= 0 ? WHITE : BLACK, Math.abs(by));
  return `#${tint.getHexString()}`;
}

/** A list of colours written in a stage file as "#a #b #c". Empty means all eight. */
function listed(text) {
  const list = String(text ?? '').split(/[\s,]+/).filter(Boolean);
  return list.length ? list : EIGHT;
}

/* ------------------------------------------------------------------ sky -- */

/**
 * The sky: pale blue overhead, almost white at the edge, with balloons and
 * clouds hung in it as flat stickers that face the middle.
 *
 * Stickers, for the reason number land's digits are: a picture stretched
 * round a whole sky has to be enormous to stay sharp, and sixty flat squares
 * sharing one small sheet are sharp for nothing.
 */
AFRAME.registerComponent('paintsky', {
  schema: {
    top: { type: 'color', default: '#58a8f2' },
    low: { type: 'color', default: '#e6f3ff' },
    radius: { type: 'number', default: 80 },
    count: { type: 'int', default: 54 },
    seed: { type: 'int', default: 5 },
  },

  init() {
    const { top, low, radius } = this.data;

    const dome = new THREE.SphereGeometry(radius, 32, 20);
    const position = dome.getAttribute('position');
    const colours = [];
    const a = new THREE.Color(low);
    const b = new THREE.Color(top);
    for (let i = 0; i < position.count; i += 1) {
      const up = Math.max(0, position.getY(i) / radius);
      tint.copy(a).lerp(b, Math.min(1, up * 1.5));
      colours.push(tint.r, tint.g, tint.b);
    }
    dome.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({
      vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false,
    }));
    sky.renderOrder = -10;
    sky.frustumCulled = false;

    this.group = new THREE.Group();
    this.group.add(sky, this.stickers());
    this.el.setObject3D('paintsky', this.group);
  },

  /** Eight balloons and four clouds on one sheet; each sticker is one of them. */
  stickers() {
    const cell = 256;
    const { canvas, ctx } = sheet(cell * 4, cell * 4);

    EIGHT.forEach((color, i) => {
      const cx = (i % 4) * cell + cell / 2;
      const cy = Math.floor(i / 4) * cell + cell * 0.4;
      // The string first, so the balloon sits over its top end.
      ctx.strokeStyle = 'rgba(90, 90, 100, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy + cell * 0.3);
      ctx.quadraticCurveTo(cx + cell * 0.06, cy + cell * 0.44, cx - cell * 0.02, cy + cell * 0.57);
      ctx.stroke();
      ctx.fillStyle = shade(color, 0.12);
      ctx.beginPath();
      ctx.ellipse(cx, cy, cell * 0.25, cell * 0.31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - cell * 0.035, cy + cell * 0.33);
      ctx.lineTo(cx + cell * 0.035, cy + cell * 0.33);
      ctx.lineTo(cx, cy + cell * 0.29);
      ctx.fill();
      // The shine, up and to the left, as a balloon in the sun has.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(cx - cell * 0.09, cy - cell * 0.12, cell * 0.05, cell * 0.09, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });

    for (let i = 0; i < 4; i += 1) {
      const random = dice(40 + i);
      const cx = i * cell + cell / 2;
      const cy = 2 * cell + cell / 2;
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 7; k += 1) {
        const x = cx + (k - 3) * cell * 0.1;
        const r = cell * (0.11 + random() * 0.07) * (1 - Math.abs(k - 3) * 0.12);
        ctx.beginPath();
        ctx.arc(x, cy - r * 0.35, r, 0, Math.PI * 2);
        ctx.fill();
      }
      rounded(ctx, cx - cell * 0.38, cy - cell * 0.02, cell * 0.76, cell * 0.13, cell * 0.065);
      ctx.fill();
    }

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
      const cloud = i % 3 === 0;
      const round = ((i + random() * 0.7) / this.data.count) * Math.PI * 2;
      // Clouds low and wide, balloons anywhere above them.
      const high = THREE.MathUtils.degToRad(cloud ? 9 + random() * 16 : 14 + random() * 44);
      const size = far * (cloud ? 0.2 + random() * 0.12 : 0.075 + random() * 0.05);
      const which = cloud ? 8 + Math.floor(random() * 4) : Math.floor(random() * 8);

      centre.set(Math.sin(round) * Math.cos(high), Math.sin(high), -Math.cos(round) * Math.cos(high)).multiplyScalar(far);
      right.set(Math.cos(round), 0, Math.sin(round));
      up.crossVectors(right, centre).normalize();

      for (const [x, y] of corners) {
        point.copy(centre).addScaledVector(right, (x * size) / 2).addScaledVector(up, (y * size) / 2);
        position.push(point.x, point.y, point.z);
        uv.push(((which % 4) + (x + 1) / 2) / 4, 1 - (Math.floor(which / 4) + (1 - y) / 2) / 4);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map: picture(canvas), transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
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
    this.el.removeObject3D('paintsky');
  },
});

/* ---------------------------------------------------------------- floor -- */

/** One splash on a canvas: a blob, a few arms with a drop at the end, and stray drops. */
function splash(ctx, random, cx, cy, rx, ry, { arms = 9 } = {}) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lumps round the edge, so it is not an oval.
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + random() * 0.4;
    const out = 0.5 + random() * 0.16;
    const r = 0.17 + random() * 0.12;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * rx * out, cy + Math.sin(a) * ry * out, rx * r, ry * r, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms thrown out, each a thinning neck and a round drop.
  for (let i = 0; i < arms; i += 1) {
    const a = ((i + random() * 0.6) / arms) * Math.PI * 2;
    const reach = 0.8 + random() * 0.17;
    const drop = 0.05 + random() * 0.045;
    const ex = cx + Math.cos(a) * rx * reach;
    const ey = cy + Math.sin(a) * ry * reach;
    ctx.lineWidth = Math.min(rx, ry) * (0.07 + random() * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rx * 0.5, cy + Math.sin(a) * ry * 0.5);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex, ey, Math.min(rx, ry) * drop * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * The floor: drawing paper as far as the eye goes, splashed with paint near
 * the middle, and a row of eight puddles across it, one of each colour.
 */
AFRAME.registerComponent('paintfloor', {
  schema: {
    paper: { type: 'color', default: '#ece6d8' },
    size: { type: 'number', default: 170 },
    /** How far across the splashed part is, in metres. */
    spread: { type: 'number', default: 44 },
    /** Where the row of puddles is: x and z of its middle. */
    strip: { type: 'vec2', default: { x: 0, y: -3.9 } },
    seed: { type: 'int', default: 21 },
  },

  init() {
    const { paper, size, spread, strip, seed } = this.data;
    const group = new THREE.Group();

    const page = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ color: paper, roughness: 0.96, metalness: 0 }),
    );
    page.rotation.x = -Math.PI / 2;
    page.receiveShadow = true;
    group.add(page);

    // The splashes: one sheet, soft at this size, which is how spilt paint
    // looks from a metre up anyway.
    const px = 2048;
    const { canvas, ctx } = sheet(px, px);
    const random = dice(seed);
    const perMetre = px / spread;
    for (let i = 0; i < 46; i += 1) {
      const a = random() * Math.PI * 2;
      // Not under the child's feet, and thinning out towards the edge.
      const far = 3.4 + random() * (spread / 2 - 5.5);
      const r = (0.5 + random() * 1.1) * perMetre;
      const color = EIGHT[i % EIGHT.length];
      ctx.fillStyle = ctx.strokeStyle = shade(color, 0.14);
      ctx.globalAlpha = 0.9;
      splash(ctx, random, px / 2 + Math.cos(a) * far * perMetre, px / 2 + Math.sin(a) * far * perMetre, r, r * (0.8 + random() * 0.3));
    }
    ctx.globalAlpha = 1;
    const spilt = new THREE.Mesh(
      new THREE.PlaneGeometry(spread, spread),
      new THREE.MeshStandardMaterial({
        map: picture(canvas), transparent: true, roughness: 0.7, metalness: 0,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      }),
    );
    spilt.rotation.x = -Math.PI / 2;
    spilt.position.y = 0.004;
    spilt.receiveShadow = true;
    group.add(spilt);

    // The row of puddles: the eight colours side by side, to stand in front of.
    const cell = 256;
    const row = sheet(cell * EIGHT.length, cell);
    EIGHT.forEach((color, i) => {
      const blob = dice(70 + i);
      row.ctx.fillStyle = row.ctx.strokeStyle = shade(color, 0.08);
      splash(row.ctx, blob, i * cell + cell / 2, cell / 2, cell * 0.44, cell * 0.44, { arms: 0 });
      row.ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      row.ctx.beginPath();
      row.ctx.ellipse(i * cell + cell * 0.38, cell * 0.36, cell * 0.1, cell * 0.05, -0.5, 0, Math.PI * 2);
      row.ctx.fill();
    });
    const width = EIGHT.length * 0.95;
    const puddles = new THREE.Mesh(
      new THREE.PlaneGeometry(width, 0.95),
      new THREE.MeshStandardMaterial({
        map: picture(row.canvas), transparent: true, roughness: 0.45, metalness: 0,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }),
    );
    puddles.rotation.x = -Math.PI / 2;
    puddles.position.set(strip.x, 0.008, strip.y);
    puddles.receiveShadow = true;
    group.add(puddles);

    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------------- easel -- */

/**
 * The easel: a white canvas in a wooden frame on three legs, and a tray along
 * its foot for the pots.
 */
AFRAME.registerComponent('easel', {
  schema: {
    canvas: { type: 'color', default: '#ffffff' },
    wood: { type: 'color', default: WOOD },
    dark: { type: 'color', default: WOOD_DARK },
  },

  init() {
    const { canvas, wood, dark } = this.data;
    const plan = easelPlan();
    const { width, bottom, top, height, tray } = plan;
    const mid = (bottom + top) / 2;
    const rim = 0.16;      // the frame round the canvas
    const back = -0.12;    // the canvas has thickness; its face is at z = 0

    const parts = [
      // The board the canvas is stretched on.
      { w: width, h: height, d: 0.1, x: 0, y: mid, z: back / 2 - 0.012, color: dark },
      // Its frame, a little proud of it.
      { w: width + rim * 2, h: rim, d: 0.2, x: 0, y: top + rim / 2, z: -0.02, color: wood },
      { w: width + rim * 2, h: rim, d: 0.2, x: 0, y: bottom - rim / 2, z: -0.02, color: wood },
      { w: rim, h: height, d: 0.2, x: -width / 2 - rim / 2, y: mid, z: -0.02, color: wood },
      { w: rim, h: height, d: 0.2, x: width / 2 + rim / 2, y: mid, z: -0.02, color: wood },
      // The tray, and the lip that stops a pot sliding off.
      { w: width + 0.5, h: tray.thick, d: tray.depth, x: 0, y: tray.y - tray.thick / 2, z: tray.depth / 2 - 0.06, color: wood },
      { w: width + 0.5, h: 0.09, d: 0.07, x: 0, y: tray.y + 0.02, z: tray.depth - 0.09, color: dark },
      // Two front legs, splayed, and the one behind that it leans on.
      { w: 0.2, h: top + 0.55, d: 0.16, x: -width * 0.36, y: (top + 0.5) / 2, z: -0.16, rz: 0.06, color: dark },
      { w: 0.2, h: top + 0.55, d: 0.16, x: width * 0.36, y: (top + 0.5) / 2, z: -0.16, rz: -0.06, color: dark },
      { w: 0.2, h: top + 0.9, d: 0.16, x: 0, y: (top + 0.5) / 2, z: -1.0, rx: -0.42, color: dark },
      // The bar the tray rests on.
      { w: width * 0.8, h: 0.14, d: 0.14, x: 0, y: tray.y - tray.thick - 0.07, z: -0.1, color: dark },
    ];

    const stand = new THREE.Mesh(solid(parts), paint());
    stand.castShadow = true;
    stand.receiveShadow = true;

    // The canvas itself, on its own: it gives off a little light of its own,
    // so it is white and not the grey a white wall is in shade. It still
    // takes the shadows of the things stood in front of it.
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ color: canvas, emissive: canvas, emissiveIntensity: 0.34, roughness: 1, metalness: 0 }),
    );
    face.position.set(0, mid, 0);
    face.receiveShadow = true;

    const group = new THREE.Group();
    group.add(stand, face);
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/** The shelf on the canvas that the things of one colour stand on. */
AFRAME.registerComponent('easelshelf', {
  schema: {
    /** Metres across. 0 for the lesson's own shelf, on the right of the canvas. */
    width: { type: 'number', default: 0 },
    wood: { type: 'color', default: WOOD },
    dark: { type: 'color', default: WOOD_DARK },
  },

  init() {
    const { wood, dark } = this.data;
    const shelf = { ...easelPlan().shelf };
    if (this.data.width > 0) shelf.width = this.data.width;
    const parts = [
      { w: shelf.width, h: shelf.thick, d: shelf.depth, x: 0, y: -shelf.thick / 2, z: shelf.depth / 2, color: wood },
      { w: shelf.width, h: 0.05, d: 0.05, x: 0, y: 0.015, z: shelf.depth - 0.03, color: dark },
    ];
    // Brackets under it, so it does not look glued on.
    for (const x of [-shelf.width * 0.38, 0, shelf.width * 0.38]) {
      parts.push({ w: 0.09, h: 0.34, d: shelf.depth * 0.7, x, y: -shelf.thick - 0.1, z: shelf.depth * 0.3, rx: 0.5, color: dark });
    }
    const mesh = new THREE.Mesh(solid(parts), paint());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  /** A shelf is not something to point at. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/**
 * A sheet of dark paper pinned on the canvas.
 *
 * White paint on a white canvas is nothing at all, and a white snowman in
 * front of it is not much more. So white is shown the way a child paints it:
 * on dark paper.
 */
AFRAME.registerComponent('paper', {
  schema: {
    color: { type: 'color', default: '#2b2e36' },
    width: { type: 'number', default: 2 },
    height: { type: 'number', default: 1.4 },
  },

  init() {
    const { color, width, height } = this.data;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 }),
    );
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  /** Not something to point at. */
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

/* --------------------------------------------------------------- splash -- */

/** Four splash shapes, shared by every splash of every colour. */
const splashPictures = new Map();
function splashPicture(shape) {
  if (splashPictures.has(shape)) return splashPictures.get(shape);
  const w = 768;
  const h = 512;
  const { canvas, ctx } = sheet(w, h);
  const random = dice(300 + shape * 17);
  // Drawn in white: the colour comes from the material, so one picture does
  // for all eight, and white times the colour is exactly the colour.
  ctx.fillStyle = ctx.strokeStyle = '#ffffff';
  splash(ctx, random, w / 2, h / 2, w * 0.42, h * 0.42, { arms: 10 });
  const made = picture(canvas);
  splashPictures.set(shape, made);
  return made;
}

/** The wet shine on a splash: the same for every one, laid over it. */
let shinePicture = null;
function shine() {
  if (shinePicture) return shinePicture;
  const w = 256;
  const h = 170;
  const { canvas, ctx } = sheet(w, h);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(w * 0.36, h * 0.3, w * 0.11, h * 0.055, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.27, h * 0.42, w * 0.03, h * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  shinePicture = picture(canvas);
  return shinePicture;
}

/**
 * A splash of paint on the canvas, in exactly the colour named.
 *
 * Flat, unlit and off the film curve (see the top of the file). Touchable in
 * the check lesson: the plane is the target.
 */
AFRAME.registerComponent('paintsplash', {
  schema: {
    color: { type: 'color', default: '#e02020' },
    width: { type: 'number', default: 2.4 },
    height: { type: 'number', default: 1.6 },
    shape: { type: 'int', default: 0 },
  },

  init() {
    const { color, width, height, shape } = this.data;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        map: splashPicture(((shape % 4) + 4) % 4), color, transparent: true, alphaTest: 0.04,
        toneMapped: false, depthWrite: false,
      }),
    );
    mesh.renderOrder = 2;
    const wet = new THREE.Mesh(
      mesh.geometry,
      new THREE.MeshBasicMaterial({ map: shine(), transparent: true, opacity: 0.38, toneMapped: false, depthWrite: false }),
    );
    wet.position.z = 0.002;
    wet.renderOrder = 3;
    mesh.add(wet);
    this.mesh = mesh;
    this.time = 0;
    this.el.setObject3D('mesh', mesh);
  },

  /**
   * No ring: a hoop lying on the floor under a splash on a canvas marks
   * nothing. The splash answers for itself, below.
   */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  /**
   * Picked: it swells and settles, over and over, like something breathing.
   * Picked wrongly (the check lesson rings a wrong answer in red for a
   * moment): it shakes its head instead.
   */
  tick(time, delta) {
    if (!this.mesh) return;
    const mark = this.el.getAttribute('highlight');
    if (!mark) {
      this.time = 0;
      this.mesh.scale.setScalar(1);
      this.mesh.position.x = 0;
      return;
    }
    this.time += Math.min(delta, 100) / 1000;
    const wrong = String(mark.color).toLowerCase() === WRONG;
    this.mesh.scale.setScalar(wrong ? 1 : 1 + Math.sin(this.time * 5) * 0.05 + 0.05);
    this.mesh.position.x = wrong ? Math.sin(this.time * 34) * 0.045 * this.data.width : 0;
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------ pot -- */

/** The parts of one pot of paint with its brush, `size` metres tall, standing at `x 0 z`. */
function potParts(color, size, x = 0, z = 0) {
  const s = size / 0.5;
  const light = shade(color, 0.16);
  const tin = (rTop, rBottom, h) => new THREE.CylinderGeometry(rTop * s, rBottom * s, h * s, 28);
  return [
    { geometry: tin(0.25, 0.225, 0.46), x, y: 0.23 * s, z, color },
    { geometry: tin(0.27, 0.27, 0.045), x, y: 0.46 * s, z, color: '#dfe3e8' },
    { geometry: tin(0.235, 0.235, 0.03), x, y: 0.475 * s, z, color: light },
    // Paint run over the rim, on the side the child sees.
    { geometry: new THREE.CylinderGeometry(0.04 * s, 0.032 * s, 0.2 * s, 10), x: x + 0.1 * s, y: 0.37 * s, z: z + 0.236 * s, color: light },
    { geometry: new THREE.CylinderGeometry(0.034 * s, 0.028 * s, 0.12 * s, 10), x: x - 0.07 * s, y: 0.41 * s, z: z + 0.243 * s, color: light },
    // The brush, standing in it and leaning out.
    { geometry: new THREE.CylinderGeometry(0.026 * s, 0.032 * s, 0.4 * s, 10), x: x + 0.13 * s, y: 0.62 * s, z: z - 0.04 * s, rz: -0.3, color: WOOD },
    { geometry: new THREE.CylinderGeometry(0.034 * s, 0.034 * s, 0.06 * s, 10), x: x + 0.196 * s, y: 0.835 * s, z: z - 0.04 * s, rz: -0.3, color },
  ];
}

/**
 * A pot of paint.
 *
 * The whole tin is the colour, not a grey tin with a coloured lid: from six
 * metres the tin is most of what is seen.
 */
AFRAME.registerComponent('paintpot', {
  schema: {
    color: { type: 'color', default: '#cf1414' },
    size: { type: 'number', default: 0.5 },
  },

  init() {
    const mesh = new THREE.Mesh(solid(potParts(this.data.color, this.data.size)), paint());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.mesh = mesh;
    this.time = 0;
    this.el.setObject3D('mesh', mesh);
  },

  /**
   * No ring. The ring is yellow, and a yellow hoop round the red pot is a
   * second colour in a lesson that is naming one.
   */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  /** Named: it hops on the spot. Picked wrongly in the check: it shakes its head. */
  tick(time, delta) {
    if (!this.mesh) return;
    const mark = this.el.getAttribute('highlight');
    if (!mark) {
      if (this.time) {
        this.time = 0;
        this.mesh.position.set(0, 0, 0);
        this.mesh.scale.set(1, 1, 1);
      }
      return;
    }
    this.time += Math.min(delta, 100) / 1000;
    const wrong = String(mark.color).toLowerCase() === WRONG;
    if (wrong) {
      this.mesh.position.set(Math.sin(this.time * 34) * 0.05 * this.data.size, 0, 0);
      return;
    }
    // Two hops and a rest, so it is a hop and not a tremble.
    const beat = (this.time % 1.5) / 1.5;
    const up = beat < 0.6 ? Math.abs(Math.sin(beat / 0.6 * Math.PI * 2)) : 0;
    this.mesh.position.set(0, up * 0.3 * this.data.size, 0);
    this.mesh.scale.set(1 - up * 0.05, 1 + up * 0.08, 1 - up * 0.05);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------- scenery -- */

/**
 * A row of giant crayons or pencils, standing like a fence.
 *
 * One mesh however many there are, each a little taller or shorter than its
 * neighbour and leaning its own way, as a handful stood on end does.
 */
AFRAME.registerComponent('crayons', {
  schema: {
    kind: { type: 'string', default: 'crayon' },   // or 'pencil'
    count: { type: 'int', default: 8 },
    height: { type: 'number', default: 3 },
    gap: { type: 'number', default: 0.95 },
    colors: { type: 'string', default: '' },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { kind, count, height, gap, seed } = this.data;
    const colours = listed(this.data.colors);
    const random = dice(seed);
    const parts = [];

    for (let i = 0; i < count; i += 1) {
      const color = colours[i % colours.length];
      const h = height * (0.82 + random() * 0.3);
      const x = (i - (count - 1) / 2) * gap;
      const lean = (random() - 0.5) * 0.16;
      // Leaning about its foot: the middle of each part moves sideways by its height.
      const at = (y) => ({ x: x - Math.sin(lean) * y, y: Math.cos(lean) * y, rz: lean });

      if (kind === 'pencil') {
        const r = h * 0.062;
        parts.push({ geometry: new THREE.CylinderGeometry(r, r, h * 0.78, 6), ...at(h * 0.39), color });
        parts.push({ geometry: new THREE.CylinderGeometry(r * 0.32, r, h * 0.15, 6), ...at(h * 0.855), color: '#ecc995' });
        parts.push({ geometry: new THREE.ConeGeometry(r * 0.32, h * 0.07, 6), ...at(h * 0.965), color });
      } else {
        const r = h * 0.085;
        parts.push({ geometry: new THREE.CylinderGeometry(r, r, h * 0.74, 20), ...at(h * 0.37), color });
        // The paper sleeve, with a band top and bottom.
        parts.push({ geometry: new THREE.CylinderGeometry(r * 1.03, r * 1.03, h * 0.4, 20), ...at(h * 0.36), color: shade(color, 0.3) });
        parts.push({ geometry: new THREE.CylinderGeometry(r * 1.045, r * 1.045, h * 0.035, 20), ...at(h * 0.53), color: shade(color, -0.3) });
        parts.push({ geometry: new THREE.CylinderGeometry(r * 1.045, r * 1.045, h * 0.035, 20), ...at(h * 0.19), color: shade(color, -0.3) });
        parts.push({ geometry: new THREE.CylinderGeometry(r * 0.6, r, h * 0.06, 20), ...at(h * 0.77), color });
        parts.push({ geometry: new THREE.ConeGeometry(r * 0.6, h * 0.2, 20), ...at(h * 0.9), color });
      }
    }

    const mesh = new THREE.Mesh(solid(parts), paint());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/**
 * A bunch of balloons on strings, tied to a weight on the floor, swaying.
 *
 * The sway turns the whole bunch about the weight, a few degrees, slowly: the
 * one thing in the land that moves when nothing is being taught, and far
 * enough to the side that it does not pull the eye off the canvas.
 */
AFRAME.registerComponent('balloons', {
  schema: {
    count: { type: 'int', default: 7 },
    size: { type: 'number', default: 0.5 },
    height: { type: 'number', default: 4.2 },
    colors: { type: 'string', default: '' },
    seed: { type: 'int', default: 9 },
  },

  init() {
    const { count, size, height, seed } = this.data;
    const colours = listed(this.data.colors);
    const random = dice(seed);
    const parts = [];
    const strings = [];
    const tie = [0, 0.3, 0];

    for (let i = 0; i < count; i += 1) {
      const color = colours[(i + seed) % colours.length];
      const a = (i / count) * Math.PI * 2 + random();
      const out = size * (0.5 + random() * 1.25);
      const x = Math.cos(a) * out;
      const z = Math.sin(a) * out;
      const y = height + (random() - 0.5) * size * 2.6;
      const ball = new THREE.SphereGeometry(size, 18, 14);
      ball.scale(1, 1.22, 1);
      parts.push({ geometry: ball, x, y, z, color });
      parts.push({ geometry: new THREE.ConeGeometry(size * 0.13, size * 0.18, 8), x, y: y - size * 1.26, z, color: shade(color, -0.2) });
      strings.push(x, y - size * 1.3, z, ...tie);
    }
    // The weight they are tied to.
    parts.push({ w: 0.36, h: 0.3, d: 0.36, x: 0, y: 0.15, z: 0, color: '#e0367f' });
    parts.push({ w: 0.38, h: 0.07, d: 0.1, x: 0, y: 0.3, z: 0, color: '#ffffff' });

    this.bunch = new THREE.Group();
    const mesh = new THREE.Mesh(solid(parts), paint());
    mesh.castShadow = true;
    const lines = new THREE.BufferGeometry();
    lines.setAttribute('position', new THREE.Float32BufferAttribute(strings, 3));
    this.bunch.add(mesh, new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: '#8a8f99' })));
    this.el.setObject3D('mesh', this.bunch);
    this.time = random() * 10;
  },

  tick(time, delta) {
    if (!this.bunch) return;
    this.time += Math.min(delta, 100) / 1000;
    this.bunch.rotation.z = Math.sin(this.time * 0.7) * 0.045;
    this.bunch.rotation.x = Math.sin(this.time * 0.47 + 1) * 0.03;
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/** A painter's palette stood on its edge: a board with eight blobs of paint and a thumb hole. */
AFRAME.registerComponent('palette', {
  schema: {
    size: { type: 'number', default: 3 },
    wood: { type: 'color', default: WOOD },
  },

  init() {
    const { size, wood } = this.data;
    const r = size / 2;
    // A disc facing the child, wider than tall, leaning back on its edge.
    const board = new THREE.CylinderGeometry(r, r, r * 0.09, 48);
    board.rotateX(Math.PI / 2);
    board.scale(1.3, 1, 1);
    const hole = new THREE.CylinderGeometry(r * 0.17, r * 0.17, r * 0.1, 24);
    hole.rotateX(Math.PI / 2);
    hole.scale(1.25, 1, 1);

    const parts = [
      { geometry: board, x: 0, y: r, z: 0, color: wood },
      { geometry: hole, x: r * 0.62, y: r * 0.62, z: 0.004, color: shade(wood, -0.38) },
    ];
    EIGHT.forEach((color, i) => {
      const a = Math.PI * (1.08 - (i / (EIGHT.length - 1)) * 1.16);
      const blob = new THREE.SphereGeometry(r * 0.17, 18, 12);
      blob.scale(1, 1, 0.4);
      parts.push({ geometry: blob, x: Math.cos(a) * r * 0.9, y: r + Math.sin(a) * r * 0.62, z: r * 0.05, color });
    });

    const mesh = new THREE.Mesh(solid(parts), paint());
    mesh.rotation.x = -0.2;
    mesh.castShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
