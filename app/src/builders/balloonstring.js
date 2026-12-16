/**
 * The strings a balloon seller holds his balloons by.
 *
 * The balloons themselves are real models (one party balloon, painted ten
 * ways). What no model has is the string, and a balloon with no string is a
 * ball stuck in the air: it is the string, going down to where it is tied,
 * that says the balloon is pulling upwards and something is holding it.
 *
 * One of these draws all the strings of one bunch as a single mesh. The
 * entity stands where the strings are tied (a nail in the seller's bench,
 * the carrier of his bicycle); `ends` says where each string stops, which is
 * the knot at the foot of its balloon. A string is not a ruler: each hangs
 * in a slight bow, as a thread does with a balloon pulling on it sideways.
 *
 * Params:
 *   ends    where each string ends, from where they are tied, in metres:
 *           "x y z, x y z, …"
 *   color   the thread (default off-white cotton)
 *   radius  half its thickness (default 0.009: far thicker than a thread,
 *           or it could not be seen from four metres)
 *   bow     how far a string bows out of the straight, as a share of its
 *           length (default 0.05)
 */

import { direct, rod } from './terrain.js';

/** Straight pieces a string is drawn with. */
const PIECES = 6;

AFRAME.registerComponent('balloonstrings', {
  schema: {
    ends: { type: 'string', default: '0 1 0' },
    color: { type: 'color', default: '#efe9da' },
    radius: { type: 'number', default: 0.009 },
    bow: { type: 'number', default: 0.05 },
  },

  ...direct,

  parts() {
    const { ends, color, radius, bow } = this.data;
    const parts = [];

    const tops = ends
      .split(',')
      .map((end) => end.trim().split(/\s+/).map(Number))
      .filter((end) => end.length === 3 && end.every(Number.isFinite));

    tops.forEach(([x, y, z], n) => {
      const length = Math.hypot(x, y, z);
      if (length < 1e-3) return;
      // Which way this string bows: sideways, each a little differently, and
      // always the same for the same string so the bunch does not change
      // shape between one visit and the next.
      const angle = n * 2.4 + 0.7;
      const out = bow * length;
      const point = (t) => {
        const swell = Math.sin(Math.PI * t) * out;
        return [x * t + Math.cos(angle) * swell, y * t, z * t + Math.sin(angle) * swell];
      };
      for (let i = 0; i < PIECES; i += 1) {
        parts.push(rod(point(i / PIECES), point((i + 1) / PIECES), radius, color, 5));
      }
    });

    // The knot they are all tied in.
    if (tops.length > 1) {
      parts.push({ geometry: new THREE.SphereGeometry(radius * 2.6, 8, 6), color });
    }

    return parts;
  },

  /** The ring is for picking a thing out, and nobody picks a string: draw none. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.01, opacity: 0 };
  },
});
