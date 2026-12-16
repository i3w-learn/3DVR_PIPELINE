/**
 * Strings of little flags, as they are hung over a village fair.
 *
 * A fair is known from a long way off by two things: the giant wheel and the
 * flags. The wheel is a model. The flags are these: a cord from the top of
 * one bamboo pole to the top of the next, sagging a little, with small
 * three-cornered flags hanging from it in every colour there is.
 *
 * One of these draws all its poles, cords and flags as a single mesh, so a
 * fair hung with a hundred and fifty flags costs the headset one stroke. The
 * flags do not move: at this size a flutter is not seen, and a mesh that
 * moves has to be measured again every frame for the sun's shadow.
 *
 * Params:
 *   lines   the poles of each string, in order, from the entity, in metres:
 *           "x z, x z, x z; x z, x z" (`,` between the poles of one string,
 *           `;` between strings). A cord runs from each pole to the next.
 *   height  how tall the poles are (default 4.2)
 *   colors  the flags' colours, used in turn
 *   every   metres from one flag to the next (default 0.62)
 *   size    how wide a flag is; it hangs a quarter longer than that (default 0.36)
 *   sag     how far a cord dips in the middle, as a share of its length (default 0.07)
 *   pole    the bamboo
 *   poles   false for strings hung indoors, from wall to wall: only the cords
 *           and the flags are drawn, at `height` (default true)
 */

import { direct, rod } from './terrain.js';

/** Straight pieces one sagging cord is drawn with. */
const PIECES = 8;

AFRAME.registerComponent('flagline', {
  schema: {
    lines: { type: 'string', default: '-3 0, 3 0' },
    height: { type: 'number', default: 4.2 },
    colors: { type: 'array', default: ['#d62828', '#f4b400', '#1f6fd0', '#1f9d4d', '#f26a1b', '#d6337f', '#7b3fc4', '#f4f1e6'] },
    every: { type: 'number', default: 0.62 },
    size: { type: 'number', default: 0.36 },
    sag: { type: 'number', default: 0.07 },
    pole: { type: 'color', default: '#b9965a' },
    poles: { type: 'boolean', default: true },
  },

  ...direct,

  parts() {
    const { lines, height, colors, every, size, sag, pole, poles: standPoles } = this.data;
    const parts = [];
    const stood = new Set();
    let flag = 0;

    const strings = lines
      .split(';')
      .map((line) => line.split(',').map((spot) => spot.trim().split(/\s+/).map(Number)).filter((spot) => spot.length === 2 && spot.every(Number.isFinite)))
      .filter((line) => line.length > 1);

    for (const poles of strings) {
      for (const [x, z] of poles) {
        // Two strings may share a pole: stand it once.
        const key = `${x} ${z}`;
        if (!standPoles || stood.has(key)) continue;
        stood.add(key);
        parts.push(rod([x, 0, z], [x, height + 0.12, z], 0.045, pole, 6));
      }

      for (let i = 0; i + 1 < poles.length; i += 1) {
        const [ax, az] = poles[i];
        const [bx, bz] = poles[i + 1];
        const span = Math.hypot(bx - ax, bz - az);
        if (span < 0.5) continue;
        // Where the cord is, a share `t` of the way along: straight across, less the dip.
        const point = (t) => [ax + (bx - ax) * t, height - sag * span * 4 * t * (1 - t), az + (bz - az) * t];

        for (let k = 0; k < PIECES; k += 1) {
          parts.push(rod(point(k / PIECES), point((k + 1) / PIECES), 0.012, '#e9e2cf', 4));
        }

        // The flags: three-cornered, point down, their top edge along the cord.
        const count = Math.max(1, Math.floor(span / every));
        const along = Math.atan2(-(bz - az), bx - ax);
        for (let k = 0; k < count; k += 1) {
          const [x, y, z] = point((k + 0.5) / count);
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
            -size / 2, 0, 0,
            size / 2, 0, 0,
            0, -size * 1.25, 0,
          ]), 3));
          geometry.computeVertexNormals();
          // Each hangs turned a little out of the line of the cord, as the wind leaves them.
          const turned = along + Math.sin(flag * 2.3) * 0.5;
          const lean = Math.sin(flag * 1.7 + 1) * 0.22;
          const matrix = new THREE.Matrix4().compose(
            new THREE.Vector3(x, y - 0.012, z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, turned, 0, 'YXZ')),
            new THREE.Vector3(1, 1, 1),
          );
          parts.push({ geometry, matrix, color: colors[flag % colors.length] });
          flag += 1;
        }
      }
    }

    return parts;
  },

  /** Nothing here is ever picked out. */
  highlightAnchor() {
    return { object3D: this.el.object3D, radius: 0.01, opacity: 0 };
  },
});
