/**
 * Shape land: the place the shape lessons happen in.
 *
 * Shapes were taught with seven flat pieces on a table in a grey room. This
 * is a toy town instead, and everything in it is a shape a child can name: a
 * house is a square with a triangle on it, a tree is a circle on a rectangle,
 * the kites overhead are diamonds, the flags on the string are triangles.
 * In the middle stands a board, and the lesson shows one shape on it at a
 * time, with three real things of that shape beside it.
 *
 * Everything here is drawn from numbers: no downloads, no licences. The real
 * things (a clock, a kite, a starfish) are models, and the lesson stands
 * them on the shelf.
 *
 *   shapesky      a pale sky with kites, clouds, shape balloons and a sun
 *   shapefloor    a play mat with shapes printed on it, a row of the ten
 *                 shapes as tiles, and round hills far off
 *   shapeboard    the board on its two posts, and the tray along its foot
 *   shapepiece    one shape as a thick solid piece, on the board or the tray
 *   shapeframe    a giant frame in the outline of a shape, standing up
 *   blocktown     a row of toy-block houses, towers and trees
 *   bunting       a string of triangle flags between two poles
 *
 * The board is the size of the painter's easel in colour land, so the two
 * share one plan (shape-plan.js hands on easel-plan.js) and the shelf
 * (`easelshelf`): the lessons are the same pattern, and one sum is better
 * than two.
 *
 * ## Why each shape keeps one colour
 *
 * Colour is not what is being taught here, so it is free to help: the circle
 * is red on the board, on the tray, on the floor tiles and in the check, and
 * a child who is not sure of "circle" yet has "the red one" to hold on to.
 *
 * ## Why a bead runs round the big shape
 *
 * A shape is its edge. A child learns a triangle by running a finger round
 * it: along, corner, along, corner, along. The bead is that finger.
 */

import { dice, paint, picture, rounded, sheet, skyDome, skyStickers, solid } from './drawn.js';
import { SHAPE_COLOURS, shapePlan } from './shape-plan.js';
import { shapeOutline } from './shapes.js';

/** The ten shapes taught, and the colour each one keeps (shape-plan.js). */

const TEN = Object.keys(SHAPE_COLOURS);
const BRIGHT = Object.values(SHAPE_COLOURS);

/** The red the check lesson marks a wrong answer with (RING.wrong in templates/scene.js). */
const WRONG = '#ff8a7a';

const tint = new THREE.Color();
const WHITE = new THREE.Color('#ffffff');
const BLACK = new THREE.Color('#000000');

/** A colour pulled towards white (`by` > 0) or black (`by` < 0), as a hex. */
function shade(color, by) {
  tint.set(color).lerp(by >= 0 ? WHITE : BLACK, Math.abs(by));
  return `#${tint.getHexString()}`;
}

/** A list of colours written in a stage file as "#a #b #c". Empty means all ten. */
function listed(text) {
  const list = String(text ?? '').split(/[\s,]+/).filter(Boolean);
  return list.length ? list : BRIGHT;
}

/** The outline of each shape as points, worked out once. */
const edges = new Map();
function edge(kind, count = 96) {
  const key = `${kind}:${count}`;
  if (!edges.has(key)) edges.set(key, shapeOutline(kind).getSpacedPoints(count));
  return edges.get(key);
}

/** The path of a shape on a canvas, `size` pixels to its unit, centred on `cx cy`, turned by `turn`. */
function trace(ctx, kind, cx, cy, size, turn = 0) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  ctx.beginPath();
  edge(kind).forEach((p, i) => {
    // A canvas counts down the page, so up is minus.
    const x = cx + (p.x * c - p.y * s) * size;
    const y = cy - (p.x * s + p.y * c) * size;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

/** Not something to point at: the ring is drawn too small and too faint to see. */
function noRing() {
  return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
}

/* ------------------------------------------------------------------ sky -- */

/**
 * The sky: pale blue, with kites, clouds and shape balloons hung in it as
 * flat stickers, and one big sun.
 */
AFRAME.registerComponent('shapesky', {
  schema: {
    top: { type: 'color', default: '#4aa3ee' },
    low: { type: 'color', default: '#eaf6ff' },
    radius: { type: 'number', default: 80 },
    count: { type: 'int', default: 50 },
    seed: { type: 'int', default: 7 },
  },

  init() {
    const { top, low, radius, count, seed } = this.data;
    const cell = 256;
    const { canvas, ctx } = sheet(cell * 4, cell * 4);
    const middle = (i) => [(i % 4) * cell + cell / 2, Math.floor(i / 4) * cell + cell / 2];

    // Eight kites: a diamond, its two sticks, and a tail with bows.
    BRIGHT.slice(0, 8).forEach((color, i) => {
      const [cx, cy] = middle(i);
      const top0 = cy - cell * 0.42;
      const waist = cy - cell * 0.14;
      const foot = cy + cell * 0.16;
      const half = cell * 0.24;
      ctx.strokeStyle = 'rgba(80, 80, 95, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, foot);
      ctx.bezierCurveTo(cx + cell * 0.1, foot + cell * 0.1, cx - cell * 0.1, foot + cell * 0.18, cx + cell * 0.03, foot + cell * 0.3);
      ctx.stroke();
      for (const [bx, by] of [[cx + cell * 0.035, foot + cell * 0.1], [cx - cell * 0.03, foot + cell * 0.2]]) {
        ctx.fillStyle = shade(color, 0.25);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - cell * 0.05, by - cell * 0.03);
        ctx.lineTo(bx - cell * 0.05, by + cell * 0.03);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + cell * 0.05, by - cell * 0.03);
        ctx.lineTo(bx + cell * 0.05, by + cell * 0.03);
        ctx.fill();
      }
      // The left half a little lighter than the right, as paper in the sun is.
      for (const side of [-1, 1]) {
        ctx.fillStyle = shade(color, side < 0 ? 0.22 : 0.04);
        ctx.beginPath();
        ctx.moveTo(cx, top0);
        ctx.lineTo(cx + side * half, waist);
        ctx.lineTo(cx, foot);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, top0); ctx.lineTo(cx, foot);
      ctx.moveTo(cx - half, waist); ctx.lineTo(cx + half, waist);
      ctx.stroke();
    });

    // Four clouds, each a row of circles on a round-ended bar.
    for (let i = 0; i < 4; i += 1) {
      const random = dice(40 + i);
      const [cx, cy] = middle(8 + i);
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 7; k += 1) {
        const r = cell * (0.11 + random() * 0.07) * (1 - Math.abs(k - 3) * 0.12);
        ctx.beginPath();
        ctx.arc(cx + (k - 3) * cell * 0.1, cy - r * 0.35, r, 0, Math.PI * 2);
        ctx.fill();
      }
      rounded(ctx, cx - cell * 0.38, cy - cell * 0.02, cell * 0.76, cell * 0.13, cell * 0.065);
      ctx.fill();
    }

    // The sun: a circle, and a ring of triangles for its rays.
    {
      const [cx, cy] = middle(12);
      ctx.fillStyle = '#ffb300';
      for (let k = 0; k < 12; k += 1) {
        const a = (k / 12) * Math.PI * 2;
        const b = Math.PI / 12 * 0.62;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * cell * 0.47, cy + Math.sin(a) * cell * 0.47);
        ctx.lineTo(cx + Math.cos(a - b) * cell * 0.3, cy + Math.sin(a - b) * cell * 0.3);
        ctx.lineTo(cx + Math.cos(a + b) * cell * 0.3, cy + Math.sin(a + b) * cell * 0.3);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd53d';
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.27, 0, Math.PI * 2);
      ctx.fill();
    }

    // Three balloons of the kind a fair sells: a star, a heart and a round one.
    [['star', '#e0a800'], ['heart', '#d6156f'], ['circle', '#1557d6']].forEach(([kind, color], k) => {
      const [cx, cy] = middle(13 + k);
      ctx.strokeStyle = 'rgba(90, 90, 100, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy + cell * 0.1);
      ctx.quadraticCurveTo(cx + cell * 0.06, cy + cell * 0.28, cx - cell * 0.02, cy + cell * 0.44);
      ctx.stroke();
      ctx.fillStyle = shade(color, 0.14);
      trace(ctx, kind, cx, cy - cell * 0.12, cell * 0.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.ellipse(cx - cell * 0.07, cy - cell * 0.2, cell * 0.035, cell * 0.06, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });

    const far = radius * 0.72;
    const stickers = skyStickers({
      canvas, far, count, seed,
      each: (i, random) => {
        // The sun, once, up and to the left of the board.
        if (i === 0) return { which: 12, round: -0.72, high: THREE.MathUtils.degToRad(34), size: 0.3 };
        if (i % 3 === 0) {
          return { which: 8 + Math.floor(random() * 4), high: THREE.MathUtils.degToRad(8 + random() * 15), size: 0.2 + random() * 0.12 };
        }
        const kite = random() < 0.72;
        return {
          which: kite ? Math.floor(random() * 8) : 13 + Math.floor(random() * 3),
          high: THREE.MathUtils.degToRad(15 + random() * 42),
          size: 0.085 + random() * 0.05,
          roll: kite ? (random() - 0.5) * 0.7 : 0,
        };
      },
    });

    this.group = new THREE.Group();
    this.group.add(skyDome({ top, low, radius }), stickers);
    this.el.setObject3D('shapesky', this.group);
  },

  /** "Eyes on me" blacks the sky out; this sky has to go dark with it. */
  tick() {
    if (!this.group) return;
    this.group.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  remove() {
    this.el.removeObject3D('shapesky');
  },
});

/* ---------------------------------------------------------------- floor -- */

/**
 * The floor: a pale green play mat with shapes printed on it, a row of the
 * ten shapes as tiles in front of the board, and round hills at the edge of
 * the world.
 */
AFRAME.registerComponent('shapefloor', {
  schema: {
    mat: { type: 'color', default: '#a4d896' },
    size: { type: 'number', default: 170 },
    /** How far across the printed part is, in metres. */
    spread: { type: 'number', default: 44 },
    /** Where the row of tiles is: x and z of its middle. */
    strip: { type: 'vec2', default: { x: 0, y: -3.9 } },
    tile: { type: 'number', default: 0.9 },
    hills: { type: 'int', default: 11 },
    seed: { type: 'int', default: 33 },
  },

  init() {
    const { mat, size, spread, strip, tile, hills, seed } = this.data;
    const group = new THREE.Group();

    const page = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ color: mat, roughness: 0.96, metalness: 0 }),
    );
    page.rotation.x = -Math.PI / 2;
    page.receiveShadow = true;
    group.add(page);

    // The prints: one sheet of shapes in soft colours, each turned its own way.
    const px = 2048;
    const { canvas, ctx } = sheet(px, px);
    const random = dice(seed);
    const perMetre = px / spread;
    for (let i = 0; i < 70; i += 1) {
      const a = random() * Math.PI * 2;
      // Not under the child's feet, and thinning out towards the edge.
      const far = 3.3 + random() * (spread / 2 - 5);
      const kind = TEN[i % TEN.length];
      ctx.fillStyle = shade(SHAPE_COLOURS[kind], 0.3);
      ctx.globalAlpha = 0.8;
      trace(ctx, kind, px / 2 + Math.cos(a) * far * perMetre, px / 2 + Math.sin(a) * far * perMetre, (0.9 + random() * 1.2) * perMetre, random() * Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const prints = new THREE.Mesh(
      new THREE.PlaneGeometry(spread, spread),
      new THREE.MeshStandardMaterial({
        map: picture(canvas), transparent: true, roughness: 0.9, metalness: 0,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      }),
    );
    prints.rotation.x = -Math.PI / 2;
    prints.position.y = 0.004;
    prints.receiveShadow = true;
    group.add(prints);

    // The row of tiles: the ten shapes side by side, each in its own colour.
    const cell = 256;
    const row = sheet(cell * TEN.length, cell);
    TEN.forEach((kind, i) => {
      row.ctx.fillStyle = '#ffffff';
      rounded(row.ctx, i * cell + 8, 8, cell - 16, cell - 16, 34);
      row.ctx.fill();
      row.ctx.fillStyle = shade(SHAPE_COLOURS[kind], 0.06);
      trace(row.ctx, kind, i * cell + cell / 2, cell / 2, cell * (kind === 'rectangle' || kind === 'oval' || kind === 'semicircle' ? 0.5 : 0.62));
      row.ctx.fill();
    });
    const tiles = new THREE.Mesh(
      new THREE.PlaneGeometry(tile * TEN.length, tile),
      new THREE.MeshStandardMaterial({
        map: picture(row.canvas), transparent: true, roughness: 0.8, metalness: 0,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }),
    );
    tiles.rotation.x = -Math.PI / 2;
    tiles.position.set(strip.x, 0.008, strip.y);
    tiles.receiveShadow = true;
    group.add(tiles);

    // Hills: half a ball each, a long way off, in a ring.
    if (hills > 0) {
      const lumps = dice(seed + 5);
      const parts = [];
      for (let i = 0; i < hills; i += 1) {
        const a = ((i + lumps() * 0.5) / hills) * Math.PI * 2;
        const r = 9 + lumps() * 9;
        const far = 58 + lumps() * 9;
        const dome = new THREE.SphereGeometry(r, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);
        dome.scale(1.5, 0.62, 1);
        parts.push({ geometry: dome, x: Math.sin(a) * far, y: -0.2, z: -Math.cos(a) * far, ry: -a, color: i % 2 ? '#8fcf86' : '#a9dc9c' });
      }
      const ring = new THREE.Mesh(solid(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
      group.add(ring);
    }

    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------------- board -- */

/** A triangle with thickness, point up: a roof, or a flag turned over. */
function wedge(width, height, depth) {
  const outline = new THREE.Shape();
  outline.moveTo(-width / 2, 0);
  outline.lineTo(width / 2, 0);
  outline.lineTo(0, height);
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/** A coin stood on its edge, facing the child. */
function disc(radius, thick) {
  const geometry = new THREE.CylinderGeometry(radius, radius, thick, 36);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/**
 * The board: a pale panel in a thick blue frame, on two red posts with a ball
 * on each, under a red triangle with a round window. A rectangle, a
 * triangle and three circles, so the board itself is the first thing in the
 * land a child can take to pieces.
 */
AFRAME.registerComponent('shapeboard', {
  schema: {
    face: { type: 'color', default: '#fff9ec' },
    frame: { type: 'color', default: '#1557d6' },
    post: { type: 'color', default: '#d42a20' },
    trim: { type: 'color', default: '#e0a800' },
  },

  init() {
    const { face, frame, post, trim } = this.data;
    const { width, bottom, top, height, tray } = shapePlan();
    const mid = (bottom + top) / 2;
    const rim = 0.2;
    const side = width / 2 + rim + 0.2;     // where the posts stand
    const tall = top + rim + 0.25;          // how tall they are
    const round = (r, h) => new THREE.CylinderGeometry(r, r, h, 24);

    const parts = [
      // The panel's back, and the frame round it.
      { w: width, h: height, d: 0.1, x: 0, y: mid, z: -0.07, color: shade(frame, -0.25) },
      { w: width + rim * 2, h: rim, d: 0.22, x: 0, y: top + rim / 2, z: -0.02, color: frame },
      { w: width + rim * 2, h: rim, d: 0.22, x: 0, y: bottom - rim / 2, z: -0.02, color: frame },
      { w: rim, h: height, d: 0.22, x: -width / 2 - rim / 2, y: mid, z: -0.02, color: frame },
      { w: rim, h: height, d: 0.22, x: width / 2 + rim / 2, y: mid, z: -0.02, color: frame },
      // The tray, and the lip that stops a piece sliding off.
      { w: width + 0.5, h: tray.thick, d: tray.depth, x: 0, y: tray.y - tray.thick / 2, z: tray.depth / 2 - 0.06, color: frame },
      { w: width + 0.5, h: 0.09, d: 0.07, x: 0, y: tray.y + 0.02, z: tray.depth - 0.09, color: trim },
      { w: width * 0.86, h: 0.14, d: 0.14, x: 0, y: tray.y - tray.thick - 0.07, z: -0.1, color: shade(frame, -0.25) },
      // The roof: a triangle, with a round window in it.
      { geometry: wedge(3.4, 1.15, 0.2), x: 0, y: top + rim, z: -0.02, color: post },
      { geometry: disc(0.3, 0.06), x: 0, y: top + rim + 0.42, z: 0.1, color: trim },
    ];
    for (const x of [-side, side]) {
      parts.push({ geometry: round(0.14, tall), x, y: tall / 2, z: -0.06, color: post });
      parts.push({ geometry: new THREE.SphereGeometry(0.25, 24, 16), x, y: tall + 0.2, z: -0.06, color: trim });
      parts.push({ geometry: round(0.36, 0.1), x, y: 0.05, z: -0.06, color: trim });
    }
    // A square block at each corner of the frame.
    for (const x of [-1, 1]) {
      for (const y of [bottom - rim / 2, top + rim / 2]) {
        parts.push({ w: rim + 0.06, h: rim + 0.06, d: 0.27, x: x * (width / 2 + rim / 2), y, z: -0.02, color: trim });
      }
    }

    const stand = new THREE.Mesh(solid(parts), paint());
    stand.castShadow = true;
    stand.receiveShadow = true;

    // The panel itself gives off a little light of its own, so it is pale and
    // not the grey a pale wall is in shade. It still takes the shadows of the
    // things stood in front of it.
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ color: face, emissive: face, emissiveIntensity: 0.42, roughness: 1, metalness: 0 }),
    );
    panel.position.set(0, mid, 0);
    panel.receiveShadow = true;

    const group = new THREE.Group();
    group.add(stand, panel);
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------------- piece -- */

/**
 * One shape, as a thick solid piece like a piece of a wooden puzzle.
 *
 * `size` is the metres to the shape's unit: a circle is `size` across, a
 * rectangle a little wider than that and a little less tall. Hung on the
 * board it is centred on where it is put, with its back on the panel. With
 * `stand` it stands on its lowest point, as a piece on the tray does.
 *
 * With `trace`, a bead runs round its edge, over and over.
 */
AFRAME.registerComponent('shapepiece', {
  schema: {
    kind: { type: 'string', default: 'circle' },
    size: { type: 'number', default: 1 },
    color: { type: 'color', default: '#d42a20' },
    stand: { type: 'boolean', default: false },
    trace: { type: 'boolean', default: false },
  },

  init() {
    const { kind, size, color, stand, trace: traced } = this.data;
    const thick = 0.13;
    const geometry = new THREE.ExtrudeGeometry(shapeOutline(kind), {
      depth: thick, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 40,
    });
    geometry.scale(size, size, size);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    // Its back on the panel; or, standing, its foot on the tray and its middle over where it is put.
    geometry.translate(0, stand ? -box.min.y : 0, stand ? -(box.min.z + box.max.z) / 2 : -box.min.z);

    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0 }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.mesh = mesh;
    this.time = 0;
    this.el.setObject3D('mesh', mesh);

    if (traced) {
      // The bead and the tail it leaves, each a little smaller than the one before.
      const front = (box.max.z - box.min.z) + 0.012 * size;
      this.path = edge(kind, 260).map((p) => new THREE.Vector3(p.x * size, p.y * size, front));
      this.beads = [];
      const ball = new THREE.SphereGeometry(0.042 * size, 16, 12);
      for (let i = 0; i < 7; i += 1) {
        const bead = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({
          color: '#ffffff', transparent: i > 0, opacity: 1 - i * 0.13, toneMapped: false,
        }));
        bead.scale.setScalar(1 - i * 0.1);
        mesh.add(bead);
        this.beads.push(bead);
      }
      this.round = 0;
    }
  },

  /** No ring: the piece answers for itself, below. */
  highlightAnchor: noRing,

  /**
   * Named: a piece on the tray hops, a piece on the board swells and settles.
   * Picked wrongly (the check lesson rings a wrong answer in red for a
   * moment): it shakes its head instead.
   */
  tick(time, delta) {
    if (!this.mesh) return;
    const dt = Math.min(delta, 100) / 1000;

    if (this.beads) {
      // Once round in about four seconds, whatever the shape.
      this.round = (this.round + dt / 4.2) % 1;
      this.beads.forEach((bead, i) => {
        const where = (this.round - i * 0.012 + 1) % 1;
        bead.position.copy(this.path[Math.floor(where * (this.path.length - 1))]);
      });
    }

    const mark = this.el.getAttribute('highlight');
    if (!mark) {
      if (this.time) {
        this.time = 0;
        this.mesh.position.set(0, 0, 0);
        this.mesh.scale.set(1, 1, 1);
      }
      return;
    }
    this.time += dt;
    const { size, stand } = this.data;
    if (String(mark.color).toLowerCase() === WRONG) {
      this.mesh.scale.set(1, 1, 1);
      this.mesh.position.set(Math.sin(this.time * 34) * 0.05 * size, 0, 0);
      return;
    }
    if (stand) {
      // Two hops and a rest, so it is a hop and not a tremble.
      const beat = (this.time % 1.5) / 1.5;
      const up = beat < 0.6 ? Math.abs(Math.sin((beat / 0.6) * Math.PI * 2)) : 0;
      this.mesh.position.set(0, up * 0.32 * size, 0);
      return;
    }
    this.mesh.position.set(0, 0, 0);
    this.mesh.scale.setScalar(1.05 + Math.sin(this.time * 5) * 0.05);
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    this.beads?.forEach((bead) => bead.material.dispose());
    this.beads?.[0]?.geometry.dispose();
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------- scenery -- */

/**
 * A giant frame in the outline of a shape, standing on the ground: the shape
 * with its middle taken out, big enough to walk through.
 */
AFRAME.registerComponent('shapeframe', {
  schema: {
    kind: { type: 'string', default: 'circle' },
    size: { type: 'number', default: 3 },
    color: { type: 'color', default: '#d42a20' },
    /** How thick the frame is, as a part of the shape's width. */
    thick: { type: 'number', default: 0.17 },
  },

  init() {
    const { kind, size, color, thick } = this.data;
    const outline = shapeOutline(kind);
    const points = edge(kind, 120);
    // The hole is the same shape, smaller, about the shape's own middle.
    const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
    const cy = points.reduce((sum, p) => sum + p.y, 0) / points.length;
    const keep = 1 - thick * 2;
    const hole = new THREE.Path();
    [...points].reverse().forEach((p, i) => {
      const x = cx + (p.x - cx) * keep;
      const y = cy + (p.y - cy) * keep;
      if (i === 0) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    });
    outline.holes.push(hole);

    const geometry = new THREE.ExtrudeGeometry(outline, {
      depth: 0.14, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 40,
    });
    geometry.scale(size, size, size);
    geometry.computeBoundingBox();
    geometry.translate(0, -geometry.boundingBox.min.y, -0.07 * size);

    const mesh = new THREE.Mesh(solid([{ geometry, color }]), paint());
    geometry.dispose();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

/** Wall, roof and door colours for the toy town. Walls pale, roofs strong. */
const WALLS = ['#f3e3b3', '#f6c9b0', '#cfe3f6', '#f1d2e4', '#dcebc0'];

/**
 * A row of toy-block buildings and trees: a house is a square, a triangle
 * and a rectangle; a tower is a rectangle with a triangle on top; a tree is
 * a circle on a stick, or three triangles.
 *
 * One mesh however many there are. `spread` is how long the row is.
 */
AFRAME.registerComponent('blocktown', {
  schema: {
    count: { type: 'int', default: 5 },
    spread: { type: 'number', default: 12 },
    size: { type: 'number', default: 1 },
    seed: { type: 'int', default: 1 },
  },

  init() {
    const { count, spread, size, seed } = this.data;
    const random = dice(seed);
    const pick = (list) => list[Math.floor(random() * list.length)];
    const parts = [];

    for (let i = 0; i < count; i += 1) {
      const x = (count === 1 ? 0 : (i / (count - 1) - 0.5) * spread) + (random() - 0.5) * 0.6;
      const z = (random() - 0.5) * 1.6;
      const what = (i + seed) % 4;

      if (what === 0 || what === 2) {
        // A house: square front, triangle roof, a door, a round window and a square one.
        const w = size * (2.6 + random() * 0.9);
        const h = w * (what === 2 ? 1.25 : 0.9);
        const d = w * 0.8;
        const roof = pick(BRIGHT);
        parts.push({ w, h, d, x, y: h / 2, z, color: pick(WALLS) });
        parts.push({ geometry: wedge(w * 1.22, w * 0.62, d * 1.12), x, y: h, z, color: roof });
        parts.push({ w: w * 0.24, h: h * 0.46, d: 0.08, x: x - w * 0.2, y: h * 0.23, z: z + d / 2 + 0.02, color: shade(roof, -0.25) });
        parts.push({ geometry: disc(w * 0.13, 0.08), x: x + w * 0.22, y: h * 0.62, z: z + d / 2 + 0.02, color: '#ffffff' });
        parts.push({ geometry: disc(w * 0.095, 0.1), x: x + w * 0.22, y: h * 0.62, z: z + d / 2 + 0.03, color: '#69b7ee' });
        if (what === 2) {
          parts.push({ w: w * 0.26, h: w * 0.26, d: 0.08, x: x - w * 0.2, y: h * 0.72, z: z + d / 2 + 0.02, color: '#ffffff' });
          parts.push({ w: w * 0.19, h: w * 0.19, d: 0.1, x: x - w * 0.2, y: h * 0.72, z: z + d / 2 + 0.03, color: '#69b7ee' });
        }
      } else if (what === 1) {
        // A tower: a tall round block, a pointed hat, a round window.
        const r = size * (0.85 + random() * 0.3);
        const h = r * (4.2 + random() * 1.4);
        const hat = pick(BRIGHT);
        parts.push({ geometry: new THREE.CylinderGeometry(r, r, h, 28), x, y: h / 2, z, color: pick(WALLS) });
        parts.push({ geometry: new THREE.ConeGeometry(r * 1.3, r * 2.1, 28), x, y: h + r * 1.05, z, color: hat });
        parts.push({ geometry: disc(r * 0.36, 0.1), x, y: h * 0.72, z: z + r - 0.02, color: '#69b7ee' });
        parts.push({ w: r * 0.6, h: r * 1.1, d: 0.1, x, y: r * 0.55, z: z + r - 0.02, color: shade(hat, -0.25) });
      } else {
        // Trees, two together: a ball on a stick, and a stack of cones.
        const h = size * (2.8 + random() * 1.0);
        parts.push({ w: h * 0.12, h: h * 0.5, d: h * 0.12, x: x - h * 0.3, y: h * 0.25, z, color: '#8f5a1e' });
        parts.push({ geometry: new THREE.SphereGeometry(h * 0.36, 24, 16), x: x - h * 0.3, y: h * 0.74, z, color: '#2f9e44' });
        parts.push({ w: h * 0.1, h: h * 0.3, d: h * 0.1, x: x + h * 0.36, y: h * 0.15, z: z + 0.5, color: '#8f5a1e' });
        for (let k = 0; k < 3; k += 1) {
          parts.push({ geometry: new THREE.ConeGeometry(h * (0.34 - k * 0.07), h * 0.42, 20), x: x + h * 0.36, y: h * (0.46 + k * 0.24), z: z + 0.5, color: k % 2 ? '#37b24d' : '#2f9e44' });
        }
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
 * A string of triangle flags between two poles, sagging in the middle as a
 * string does.
 */
AFRAME.registerComponent('bunting', {
  schema: {
    length: { type: 'number', default: 7 },
    height: { type: 'number', default: 4.2 },
    sag: { type: 'number', default: 0.7 },
    count: { type: 'int', default: 11 },
    flag: { type: 'number', default: 0.55 },
    colors: { type: 'string', default: '' },
  },

  init() {
    const { length, height, sag, count, flag } = this.data;
    const colours = listed(this.data.colors);
    const parts = [];
    const line = [];
    // Where the string is at `t` along it, from 0 to 1.
    const hang = (t) => [(t - 0.5) * length, height - sag * 4 * t * (1 - t)];

    for (const x of [-length / 2, length / 2]) {
      parts.push({ geometry: new THREE.CylinderGeometry(0.07, 0.09, height + 0.1, 12), x, y: (height + 0.1) / 2, z: 0, color: '#f2f2f2' });
      parts.push({ geometry: new THREE.SphereGeometry(0.14, 16, 12), x, y: height + 0.18, z: 0, color: '#e0a800' });
    }
    for (let i = 0; i < count; i += 1) {
      const [x, y] = hang((i + 0.5) / count);
      const cloth = wedge(flag * 0.8, flag, 0.02);
      // Point down: a flag hangs from its flat edge.
      cloth.rotateZ(Math.PI);
      parts.push({ geometry: cloth, x, y, z: 0, color: colours[i % colours.length] });
    }
    for (let i = 0; i < 24; i += 1) line.push(...hang(i / 24), 0, ...hang((i + 1) / 24), 0);

    const group = new THREE.Group();
    const mesh = new THREE.Mesh(solid(parts), paint());
    mesh.castShadow = true;
    const string = new THREE.BufferGeometry();
    string.setAttribute('position', new THREE.Float32BufferAttribute(line, 3));
    group.add(mesh, new THREE.LineSegments(string, new THREE.LineBasicMaterial({ color: '#8a8f99' })));
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
