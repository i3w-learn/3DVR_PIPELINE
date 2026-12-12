/**
 * Rows, groups and sums, for a counting board of any shape in number land
 * (see numberland.js; the board's own plan is board-plan.js).
 *
 * The counting board of the first number lessons has ten boxes, five over
 * five, and `countlit` and `pairlit` light a box and a column of it. Three
 * later lessons need boards of other shapes: three rows of four for "3 × 4",
 * three rows of six for sharing twelve, two rows of eight for "2 is less than
 * 8". `countboard` already builds a board of any shape; what was missing is
 * here:
 *
 *   gridlit   a block of boxes lit as ONE thing: washed in a colour inside a
 *             single edge, with a number on each box if the lesson gives
 *             one. One box is a counted thing, a row of four is "one row of
 *             4", a column of two is a matched pair. It measures itself from
 *             the size of the board's boxes, which the lesson passes in
 *   gridsign  a sign of a sum in solid bars, standing still: times, divide,
 *             equals, greater than, less than. The solid letters
 *             (letter3d.js) have digits and no signs, and the land's own
 *             signs (`mathsign`) swing in the air. (`sumsign`, in sums.js, is
 *             the adding and taking-away lessons' own: plus, minus and the
 *             line under a sum. These are the signs those lessons do not have.)
 *
 * Both are drawn here, like the rest of number land.
 */

import { paint, picture, rounded, sheet, solid, write } from './drawn.js';
import { loadOutlines } from './letter3d.js';

/* ------------------------------------------------------------------ lit -- */

/** Dots to the metre: what a lit box of the first board is drawn at. */
const DOTS = 289.5;

/** How much smaller than its boxes a lit block is, each way, in metres. */
const INSET = { across: 0.07, up: 0.06 };

/**
 * Where a box's number sits, in metres from the top of the lit block's own
 * box, and how big its disc is. Always in the middle, over the thing, as on
 * the first board. `top` is that board's own size; `small` is for a lower
 * box, where a thing standing in it reaches nearer the top; `narrow` is for a
 * box little more than half as wide.
 *
 * A number can be moved sideways (`nudge`). The uprights between the boxes
 * stand out from the face, and the child sits in front of the middle of the
 * board: in a narrow box far out to one side, the upright nearer the middle
 * hides that side of the box's back, and a number in the middle of the box
 * with it. Moved away from that upright it is seen whole.
 */
const BADGE = {
  top: { down: 0.221, radius: 0.152 },
  small: { down: 0.15, radius: 0.108 },
  narrow: { down: 0.19, radius: 0.125 },
};

/** One picture for each shape of block and set of numbers, drawn in white and tinted by the material. */
const lights = new Map();

function lightFor(d) {
  const key = [d.cols, d.rows, d.cell, d.rise, d.shelf, d.badge, d.numbers, d.nudge].join('|');
  if (!lights.has(key)) {
    lights.set(key, loadOutlines().then((font) => {
      const width = d.cols * d.cell - INSET.across;
      const box = d.rise - d.shelf - INSET.up;            // one box's own lit part
      const height = (d.rows - 1) * d.rise + box;
      const w = Math.round(width * DOTS);
      const h = Math.round(height * DOTS);
      const { canvas, ctx } = sheet(w, h);

      // The wash, thin, and one solid edge round the whole block.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      rounded(ctx, 5, 5, w - 10, h - 10, 22);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 13;
      rounded(ctx, 9, 9, w - 18, h - 18, 20);
      ctx.stroke();

      // A number for each box that has one, on a solid disc cut out to show it.
      const numbers = String(d.numbers).split(/\s+/).filter(Boolean);
      const badge = BADGE[d.badge] ?? BADGE.top;
      const r = Math.round(badge.radius * DOTS);
      const nudge = String(d.nudge).split(/\s+/).filter(Boolean).map(Number);
      numbers.forEach((n, i) => {
        if (n === '-' || i >= d.cols * d.rows) return;
        const col = i % d.cols;
        const row = Math.floor(i / d.cols);
        const left = col * d.cell;                         // the box's left side, from the block's
        const x = Math.round((left + (d.cell - INSET.across) / 2 + (nudge[i] || 0)) * DOTS);
        const y = Math.round((row * d.rise + badge.down) * DOTS);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        // Two digits are as wide as the disc: written a little smaller, they sit inside it.
        write(ctx, font, n, x, y, n.length > 1 ? r * 0.82 : r);
        ctx.globalCompositeOperation = 'source-over';
      });
      return { map: picture(canvas), width, height };
    }));
  }
  return lights.get(key);
}

AFRAME.registerComponent('gridlit', {
  schema: {
    /** How many boxes the block is across, and how many down. */
    cols: { type: 'int', default: 1 },
    rows: { type: 'int', default: 1 },
    /** The board's boxes: how wide one is, how far one ledge is above the next, and how thick a ledge is. */
    cell: { type: 'number', default: 0.95 },
    rise: { type: 'number', default: 1.3 },
    shelf: { type: 'number', default: 0.1 },
    /** A number for each box, as a page is read ("1 2 3"); "-" leaves a box without one, and nothing at all leaves them all without. */
    numbers: { type: 'string', default: '' },
    /** How big a box's number is: `top` (the first board's), `small` (for a lower box) or `narrow` (for a narrow one). */
    badge: { type: 'string', default: 'top' },
    /** How far each box's number is moved to the right of the middle of its box, in metres ("0 0.05 0.1"); nothing leaves them all in the middle. */
    nudge: { type: 'string', default: '' },
    color: { type: 'color', default: '#7b2fbe' },
  },

  async init() {
    const { map, width, height } = await lightFor(this.data);
    if (!this.el.parentNode) return;
    // Placed by its middle, as `countlit` and `pairlit` are.
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map, color: this.data.color, transparent: true, depthWrite: false }),
    );
    this.el.setObject3D('mesh', mesh);
  },

  /** Never ringed: it is the mark, not the things marked. */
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

/* ----------------------------------------------------------------- sign -- */

AFRAME.registerComponent('gridsign', {
  schema: {
    /** times, divide, equals, greater or less. */
    sign: { type: 'string', default: 'equals' },
    /** How tall the sign is, in metres. Placed by its middle. */
    size: { type: 'number', default: 0.5 },
    depth: { type: 'number', default: 0.16 },
    color: { type: 'color', default: '#22303c' },
  },

  init() {
    const { sign, size: s, depth, color } = this.data;
    const t = s * 0.2;                                    // how thick a bar is
    const bar = (w, more = {}) => ({ w, h: t, d: depth, color, ...more });
    // A dot of the divide sign: a short round peg, end on to the child.
    const dot = (y) => {
      const geometry = new THREE.CylinderGeometry(t * 0.62, t * 0.62, depth, 20);
      geometry.rotateX(Math.PI / 2);
      return { geometry, y, color };
    };
    // The two arms of "greater than": they meet at a point on the right.
    const wide = s * 0.86;
    const lean = Math.atan2(s / 2 - t / 2, wide);
    const arm = Math.hypot(wide, s / 2 - t / 2) + t * 0.5;
    const arms = (side) => [
      bar(arm, { y: (s / 2 - t / 2) / 2, rz: -side * lean }),
      bar(arm, { y: -(s / 2 - t / 2) / 2, rz: side * lean }),
    ];

    const parts = {
      times: [bar(s * 1.2, { rz: Math.PI / 4 }), bar(s * 1.2, { rz: -Math.PI / 4 })],
      divide: [bar(s * 0.95), dot(s * 0.36), dot(-s * 0.36)],
      equals: [bar(s * 0.9, { y: s * 0.21 }), bar(s * 0.9, { y: -s * 0.21 })],
      greater: arms(1),
      less: arms(-1),
    }[sign];
    if (!parts) {
      console.warn(`[gridsign] no sign called "${sign}"`);
      return;
    }

    const mesh = new THREE.Mesh(solid(parts), paint());
    mesh.castShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  /** Never ringed: the lesson shows it by bringing it in. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
