/**
 * The stone steps of a ghat, climbing from the river landing to the town.
 *
 * A ghat is a wide flight of cut-stone steps running down to a river, with
 * temples and old houses standing on the top. The child stands on the landing
 * at the bottom, by the water; the steps rise behind and to both sides, so
 * wherever the child turns the ground ends in stone and buildings, and in
 * front lies the river.
 *
 * Boxes, coursed in the project's own cut stone (stone.js): one step a box,
 * the full width of the flight, then a terrace on top. One mesh, one draw call.
 *
 *   width    metres the flight runs across (x)
 *   steps    how many steps
 *   rise     metres each step climbs
 *   run      metres each step goes back (+z, away from the river)
 *   top      metres of terrace on the top step
 *   color    the stone (sandstone by default)
 *
 * The flight starts at the entity's position and climbs towards +z; turn the
 * entity to make it climb another way.
 */

import { layStone, stoneMaterial } from './stone.js';
import { mergeParts, place } from './terrain.js';

AFRAME.registerComponent('ghatsteps', {
  schema: {
    width: { type: 'number', default: 30 },
    steps: { type: 'number', default: 10 },
    rise: { type: 'number', default: 0.3 },
    run: { type: 'number', default: 0.55 },
    top: { type: 'number', default: 8 },
    color: { type: 'color', default: '#cfae84' },
  },

  init() {
    const { width, steps, rise, run, top, color } = this.data;
    const parts = [];
    for (let i = 0; i < steps; i += 1) {
      const high = (i + 1) * rise;
      // Each step is a solid block from the ground up, so no gap shows under it from the side.
      const deep = i === steps - 1 ? run + top : run;
      // A shade apart from its neighbours, as stones laid at different times are.
      const shade = i % 2 ? [0.9, 0.97] : [0.95, 1.02];
      parts.push({ geometry: new THREE.BoxGeometry(width, high, deep), matrix: place(0, high / 2, i * run + deep / 2), color, shade });
    }
    const mesh = new THREE.Mesh(layStone(mergeParts(parts)), stoneMaterial('ashlar'));
    mesh.receiveShadow = true;
    this.el.setObject3D('mesh', mesh);
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});
