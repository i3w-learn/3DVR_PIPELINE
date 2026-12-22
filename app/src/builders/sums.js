/**
 * The signs of a written sum, for the counting board in number land (see
 * numberland.js): solid, and still.
 *
 *   sumsign   plus, minus, equals, the line drawn under a sum, and the cross
 *             that strikes out a thing that has been taken away
 *
 * Number land already has `mathsign`, the big signs that hang in the sky
 * round the board. Those bob and turn, which is right for something hanging
 * in the air and wrong for a sum: a plus that swings while the child reads
 * "2 + 3" is a plus they stop reading. These hang on the board beside the
 * solid numbers, made of the same stuff, and do not move.
 *
 * The solid numbers themselves are `letter3d`, whose font has the ten digits
 * and the letters and no signs; so the signs are drawn here, from bars.
 *
 * Used by the four sum lessons (tools/lib/sums.js): math-ukg-add-single,
 * math-ukg-sub-single, math-ukg-add-double, math-ukg-sub-double.
 */

import { paint, solid } from './drawn.js';

AFRAME.registerComponent('sumsign', {
  schema: {
    /** plus, minus, equals, line or cross. */
    sign: { type: 'string', default: 'plus' },
    /** How wide the sign is, in metres. A line is this long. */
    size: { type: 'number', default: 0.4 },
    /** How thick its bars are, as a share of its size. */
    weight: { type: 'number', default: 0.24 },
    /** How far it stands out from the board, in metres. */
    depth: { type: 'number', default: 0.1 },
    color: { type: 'color', default: '#1557d6' },
  },

  init() {
    const { sign: which, size, weight, depth, color } = this.data;
    const t = size * weight;
    const bar = (extra = {}) => ({ w: size, h: t, d: depth, color, ...extra });
    const parts = {
      plus: [bar(), bar({ rz: Math.PI / 2 })],
      minus: [bar()],
      equals: [bar({ y: t * 1.05 }), bar({ y: -t * 1.05 })],
      line: [bar()],
      // A cross is as wide as it is tall, so its bars are longer than its size.
      cross: [bar({ w: size * 1.3, rz: Math.PI / 4 }), bar({ w: size * 1.3, rz: -Math.PI / 4 })],
    }[which] ?? [bar()];

    const mesh = new THREE.Mesh(solid(parts), paint());
    mesh.castShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  /** Never ringed: it is a mark in a sum, not one of the things counted. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.001, thickness: 0.01, opacity: 0 };
  },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
