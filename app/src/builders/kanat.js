/**
 * The cloth walls round a fairground.
 *
 * A village fair is held on an open ground, and the ground is closed off the
 * way a wedding is: with a kanat, a wall of striped cloth laced to bamboo
 * poles, taller than a man. It is what makes the place a fair and not a
 * field with stalls in it, and it is also what the child sees at the far
 * side of the ground in every direction, instead of an empty horizon.
 *
 * One of these draws every pole and every stripe of every wall as a single
 * mesh. The cloth changes colour every few bays, as it does when a wall is
 * made up of whatever lengths the tent house had: red and cream, then blue
 * and cream, then yellow.
 *
 * Params:
 *   runs    the corners of each wall, in order, from the entity, in metres:
 *           "x z, x z, x z; x z, x z" (`,` between the corners of one wall,
 *           `;` between walls). Leave a gap between two walls for a way in.
 *   height  how tall the cloth is (default 2.8)
 *   bay     metres from one pole to the next (default 3)
 *   stripe  how wide a stripe is (default 0.5)
 *   colors  the coloured stripes, one colour for each stretch of wall
 *   ground  the other stripe, the same all the way round
 *   every   how many bays a stretch of one colour runs for (default 3)
 *   pole    the bamboo
 */

import { direct, place, rod } from './terrain.js';

AFRAME.registerComponent('kanat', {
  schema: {
    runs: { type: 'string', default: '-6 0, 6 0' },
    height: { type: 'number', default: 2.8 },
    bay: { type: 'number', default: 3 },
    stripe: { type: 'number', default: 0.5 },
    colors: { type: 'array', default: ['#c8322b', '#1f5fb0', '#e2a012', '#c2337a', '#2c8a52'] },
    ground: { type: 'color', default: '#f1e8d2' },
    every: { type: 'number', default: 3 },
    pole: { type: 'color', default: '#b9965a' },
  },

  ...direct,

  parts() {
    const { runs, height, bay, stripe, colors, ground, every, pole } = this.data;
    const parts = [];
    let bays = 0;

    const walls = runs
      .split(';')
      .map((run) => run.split(',').map((spot) => spot.trim().split(/\s+/).map(Number)).filter((spot) => spot.length === 2 && spot.every(Number.isFinite)))
      .filter((run) => run.length > 1);

    for (const corners of walls) {
      for (let i = 0; i + 1 < corners.length; i += 1) {
        const [ax, az] = corners[i];
        const [bx, bz] = corners[i + 1];
        const span = Math.hypot(bx - ax, bz - az);
        if (span < 0.5) continue;
        const ux = (bx - ax) / span;
        const uz = (bz - az) / span;
        const turn = Math.atan2(-uz, ux);
        const count = Math.max(1, Math.round(span / bay));
        const wide = span / count;

        for (let b = 0; b < count; b += 1) {
          const from = b * wide;
          const colour = colors[Math.floor(bays / every) % colors.length];
          bays += 1;

          // The pole this bay starts at, a hand taller than the cloth.
          parts.push(rod([ax + ux * from, 0, az + uz * from], [ax + ux * from, height + 0.22, az + uz * from], 0.05, pole, 6));

          // The cloth of one bay: stripes side by side, a coloured one first, and a band of the colour along the top.
          const stripes = Math.max(2, Math.round(wide / stripe));
          const each = wide / stripes;
          for (let s = 0; s < stripes; s += 1) {
            const mid = from + (s + 0.5) * each;
            parts.push({
              geometry: new THREE.PlaneGeometry(each, height - 0.34),
              matrix: place(ax + ux * mid, (height - 0.34) / 2 + 0.04, az + uz * mid, { ry: turn }),
              color: s % 2 ? ground : colour,
            });
          }
          const mid = from + wide / 2;
          parts.push({
            geometry: new THREE.PlaneGeometry(wide, 0.3),
            matrix: place(ax + ux * mid, height - 0.15, az + uz * mid, { ry: turn }),
            color: colour,
          });
        }
      }
      // And the pole the wall ends at.
      const [ex, ez] = corners[corners.length - 1];
      parts.push(rod([ex, 0, ez], [ex, height + 0.22, ez], 0.05, pole, 6));
    }

    return parts;
  },

  /** Nothing here is ever picked out. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.01, opacity: 0 };
  },
});
