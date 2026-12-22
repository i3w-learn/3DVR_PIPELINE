/**
 * Ice-cream sticks, for "Tens and ones" on the counting board in number land
 * (tools/build/tensones.js).
 *
 * A loose stick is a ONE: it stands in a box of the board, as a tennis ball
 * does in the counting lessons. Ten loose sticks, tied with a rubber band,
 * are a TEN: a bundle, and it goes up to its place on the rack over the
 * board, where the counting lessons put a tray of ten balls.
 *
 *   icestick     one flat wooden stick with round ends, standing up
 *   stickbundle  ten of those sticks tied with a rubber band, standing up;
 *                with `card` (1 to 10) it stands on a card the size of a
 *                rack place, in the blue of the tens, with the count so far
 *                written over it (10, 20, 30 …), as a tray of ten has
 *
 * Both are placed by their middle. A stick in a bundle is the same stick as a
 * loose one, so the ten the child saw tied are the ten in the rack.
 */

import { boardPlan, rackPlan } from './board-plan.js';
import { paint, picture, rounded, sheet, solid, write } from './drawn.js';
import { loadOutlines } from './letter3d.js';

/** One stick: as long as a box of the board is well filled by, and broad enough to read from the child's seat. */
export const STICK = { length: 0.72, width: 0.11, thick: 0.028 };
const WOOD = ['#d6a45e', '#cf9a52', '#dbab68', '#c99350', '#d3a15a'];

/** A flat stick with round ends, upright, its middle at x y z. */
function stickGeometry() {
  const { length, width, thick } = STICK;
  const g = new THREE.CapsuleGeometry(width / 2, length - width, 4, 10);
  g.scale(1, 1, thick / width);
  return g;
}

/** Where the ten sticks of a bundle stand: two rows of five, the back row half a stick across, all leaning a little in to the band. */
function bundleParts() {
  const { width, thick } = STICK;
  const parts = [];
  for (let i = 0; i < 10; i += 1) {
    const back = i >= 5;
    const k = i % 5;
    const x = (k - 2) * width * 0.98 + (back ? width * 0.49 : 0) - (back ? width * 0.25 : 0);
    parts.push({
      geometry: stickGeometry(),
      x, y: (i * 37 % 7 - 3) * 0.004, z: back ? -thick * 1.3 : thick * 0.2,
      rz: -x * 0.18, color: WOOD[i % WOOD.length],
    });
  }
  return parts;
}

AFRAME.registerComponent('icestick', {
  schema: { color: { type: 'color', default: '#e6c48f' } },

  init() {
    const mesh = new THREE.Mesh(solid([{ geometry: stickGeometry(), color: this.data.color }]), paint());
    mesh.castShadow = mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.getObject3D('mesh')?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('stickbundle', {
  schema: {
    card: { type: 'int', default: 0 },
    color: { type: 'color', default: '#1557d6' },
    band: { type: 'color', default: '#1f9a3f' },
  },

  async init() {
    const d = this.data;
    const group = new THREE.Group();
    this.el.setObject3D('mesh', group);

    // The sticks and the band round their middle: an oval ring, a little wider than the bundle.
    const across = STICK.width * 5.6;
    const ring = new THREE.TorusGeometry(0.5, 0.06, 6, 28);
    ring.rotateX(Math.PI / 2);
    ring.scale(across, 0.25, STICK.thick * 7);
    const sticks = new THREE.Mesh(solid([...bundleParts(), { geometry: ring, z: -STICK.thick * 0.5, color: d.band }]), paint());
    sticks.castShadow = sticks.receiveShadow = true;
    const bundle = new THREE.Group();
    bundle.add(sticks);
    group.add(bundle);
    this.mesh = sticks;
    if (!d.card) return;

    // On its card: smaller, low on it, under the count so far.
    const { width, height } = rackPlan(boardPlan()).tray;
    const fit = (height * 0.66) / STICK.length;
    bundle.scale.setScalar(fit);
    bundle.position.set(0, -height * 0.13, STICK.thick * 2 * fit + 0.01);

    const font = await loadOutlines();
    if (!this.el.parentNode) return;
    const w = 256;
    const h = Math.round(w * (height / width));
    const { canvas, ctx } = sheet(w, h);
    ctx.fillStyle = d.color;
    rounded(ctx, 2, 2, w - 4, h - 4, 22);
    ctx.fill();
    ctx.fillStyle = '#fffbea';
    rounded(ctx, 14, h * 0.3, w - 28, h * 0.64, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    write(ctx, font, String(d.card * 10), w / 2, h * 0.15, h * 0.17);
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map: picture(canvas), transparent: true }),
    );
    card.position.z = 0.004;
    group.add(card);
    this.card = card;
    this.el.emit('object3dset', { type: 'mesh' });
  },

  /** Ringed upright, facing the child, as a tray of ten is. */
  highlightAnchor() {
    if (!this.anchor) {
      this.anchor = new THREE.Object3D();
      this.anchor.position.set(0, 0, 0.16);
      this.el.object3D.add(this.anchor);
    }
    return { object3D: this.anchor, radius: rackPlan(boardPlan()).tray.width * 0.7, thickness: 0.04, billboard: true };
  },

  remove() {
    this.mesh?.geometry.dispose();
    this.card?.geometry.dispose();
    this.card?.material.map?.dispose();
    this.card?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
