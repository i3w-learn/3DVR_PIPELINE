/**
 * A studio of one colour: the same colour all round, overhead and underfoot,
 * with nothing in it but what the lesson stands there.
 *
 *   studio   a wall of one colour all the way round, and a floor that shows
 *            nothing but the shadows that fall on it
 *
 * Made for the body lesson (app/stages/bodystudio.json): the parts of a body
 * are small, and in a yard a child's eye goes to the house, the tree and the
 * washing. On a plain yellow page there is the child, the arrow and the name,
 * and nothing else to look at.
 *
 * The floor is the trick. A floor painted yellow is lit by the sun and so is
 * never quite the yellow of the wall: a line shows where they meet. This floor
 * is not painted at all. It is see-through everywhere except where a shadow
 * falls, so wall and floor are one colour with no line between them, and a
 * person standing on it still has a clear dark shadow at their feet, which is
 * what says they are standing and not hanging.
 */

import { skyDome } from './drawn.js';

AFRAME.registerComponent('studio', {
  schema: {
    /** The one colour of the wall and the floor. */
    color: { type: 'color', default: '#ffd21f' },
    /** How far off the wall is, in metres. */
    radius: { type: 'number', default: 60 },
    /** How wide the floor that takes shadows is, in metres. */
    floor: { type: 'number', default: 24 },
    /** The colour of a shadow on the floor, and how strong it is. */
    shade: { type: 'color', default: '#7a4a00' },
    strength: { type: 'number', default: 0.55 },
  },

  init() {
    const { color, radius, floor, shade, strength } = this.data;
    this.group = new THREE.Group();

    this.wall = skyDome({ top: color, low: color, radius });

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(floor, floor),
      new THREE.ShadowMaterial({ color: shade, opacity: strength, fog: false }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    // It takes shadows and throws none: `shadowed` reads this.
    ground.userData.castShadow = false;

    this.group.add(this.wall, ground);
    this.el.setObject3D('studio', this.group);
  },

  /** "Eyes on me" blacks the sky out; this wall has to go dark with it. */
  tick() {
    if (!this.wall) return;
    this.wall.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  remove() {
    this.el.removeObject3D('studio');
  },
});
