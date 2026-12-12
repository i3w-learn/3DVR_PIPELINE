/**
 * Pairs, for the counting board in number land (see numberland.js).
 *
 * The board's ten boxes are numbered along the rows, one to five over six to
 * ten, because counting fills them that way. Two lessons fill them another
 * way, down the columns:
 *
 *   odd and even         things go in two by two, a column a pair, so an odd
 *                        number leaves one thing alone at the top of a column
 *                        (tools/build/oddeven.js)
 *   more, less, the same a row of red things over a row of blue ones, one
 *                        against one, so the longer row shows
 *                        (tools/build/moreless.js)
 *
 *   boxcover   the ten boxes again, pale and with no numbers in them, laid
 *              over the board's own: the grey 6 under the second thing of the
 *              first pair would be a wrong number
 *   pairlit    one column lit as ONE thing: both its boxes washed in a colour
 *              inside a single edge, with a number on each. `countlit` lights
 *              a box; this lights a pair
 *
 * Both are drawn here, from the board's own plan, like the rest of number land.
 */

import { boardPlan } from './board-plan.js';
import { picture, rounded, sheet, write } from './drawn.js';
import { loadOutlines } from './letter3d.js';

/* ---------------------------------------------------------------- cover -- */

AFRAME.registerComponent('boxcover', {
  schema: {
    ledge: { type: 'color', default: '#e39a00' },
    box: { type: 'color', default: '#fffbea' },
  },

  init() {
    const d = this.data;
    const plan = boardPlan();
    // The board's own picture of its boxes (countboard), without the numbers.
    const px = 160;
    const tall = Math.round(px * (plan.rise / plan.cell));
    const under = Math.round(px * (plan.shelf / plan.cell));
    const { canvas, ctx } = sheet(px * plan.cols, tall * plan.rows);
    ctx.fillStyle = d.ledge;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = d.box;
    for (let n = 0; n < plan.cols * plan.rows; n += 1) {
      const x = (n % plan.cols) * px;
      const y = Math.floor(n / plan.cols) * tall;
      rounded(ctx, x + 7, y + under + 4, px - 14, tall - under - 8, 12);
      ctx.fill();
    }
    const map = picture(canvas);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(plan.boxesWidth, plan.rows * plan.rise),
      // Lit a little from inside, as the board's own boxes are.
      new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.9, metalness: 0 }),
    );
    // Just proud of the board's boxes (0.006) and behind a lit box (0.012).
    mesh.position.set(plan.boxesLeft + plan.boxesWidth / 2, plan.floor + (plan.rows * plan.rise) / 2, 0.009);
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  /** Never ringed: it is the board. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.material.map?.dispose();
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- pair -- */

/** How a lit box is drawn (countlit): dots to the metre, and where its number sits. */
const DOTS = 289.5;
const PLATE = { width: 0.88, box: 1.14, disc: 0.221 };

/** One picture for each pair of numbers, drawn in white and tinted by the material. */
const lights = new Map();

function lightFor(top, bottom, height, second) {
  const key = `${top}:${bottom}`;
  if (!lights.has(key)) {
    lights.set(key, loadOutlines().then((font) => {
      const w = Math.round(PLATE.width * DOTS);
      const h = Math.round(height * DOTS);
      const { canvas, ctx } = sheet(w, h);
      // The wash, thin, and one solid edge round the two boxes together.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      rounded(ctx, 5, 5, w - 10, h - 10, 22);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 14;
      rounded(ctx, 9, 9, w - 18, h - 18, 20);
      ctx.stroke();
      // A number for each box, on a solid disc cut out to show it.
      for (const [n, down] of [[top, PLATE.disc], [bottom, second]]) {
        const y = Math.round(down * DOTS);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(w / 2, y, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        write(ctx, font, String(n), w / 2, y, 44);
        ctx.globalCompositeOperation = 'source-over';
      }
      return picture(canvas);
    }));
  }
  return lights.get(key);
}

AFRAME.registerComponent('pairlit', {
  schema: {
    /** The number in the top box, and in the bottom one (the next number, unless the lesson says). */
    top: { type: 'int', default: 1 },
    bottom: { type: 'int', default: 0 },
    color: { type: 'color', default: '#1557d6' },
  },

  async init() {
    const d = this.data;
    const plan = boardPlan();
    // From the foot of the lower lit box to the head of the upper one. Placed by its middle.
    const height = plan.rise + PLATE.box;
    const map = await lightFor(d.top, d.bottom || d.top + 1, height, PLATE.disc + plan.rise);
    if (!this.el.parentNode) return;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PLATE.width, height),
      new THREE.MeshBasicMaterial({ map, color: d.color, transparent: true, depthWrite: false }),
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
