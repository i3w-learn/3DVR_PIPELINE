/**
 * An invisible box a child can actually hit.
 *
 * Clicking an animal did nothing, and the reason is the same blindness that
 * produced the giant hen: **three.js raycasts a skinned mesh against its bind
 * pose.** It tests the geometry's bounding volume and triangles as stored in
 * the file, not as the skeleton has placed them. For these models the two are
 * in different parts of the yard, so the ray sails past a cow that is plainly
 * on screen.
 *
 * Rather than raycast the skin, each animal carries a plain box the size of
 * its posed self. Boxes raycast correctly, cost nothing, and are exactly as
 * accurate as this needs to be — a three-year-old aiming at a cow is aiming at
 * a cow-sized region, not at its left ear.
 *
 * The box is transparent rather than `visible: false`, because A-Frame's
 * cursor passes over a box that is itself switched off — which would put us
 * back where we started. A box whose THING is hidden is another matter: it
 * must not be hit, and `seenOnly` below sees to that.
 */

import { posedBounds } from '../scene/posed-bounds.js';

/** Room around the model, so a near miss still counts as a tap. */
const PADDING = 1.15;

/** How many frames to wait for a built object's primitives to appear. */
const BUILD_ATTEMPTS = 12;

/**
 * The least a box may measure along any side, in metres of the land: a card
 * has no depth at all, and a box with none cannot be hit.
 */
const SMALLEST = 0.2;

/** Is this thing on show, with everything it hangs from? */
const shown = (object) => {
  for (let at = object; at; at = at.parent) if (!at.visible) return false;
  return true;
};

AFRAME.registerComponent('tap-target', {
  init() {
    this.build = this.build.bind(this);
    this.el.addEventListener('model-loaded', this.build);
    // A thing that arrives by falling or sliding into its place says when it
    // has got there. Measured before that, the box is left hanging where the
    // thing was on its way in: a word a child was asked to touch had its box
    // two metres over it, and looking at the word did nothing.
    this.again = () => this.build();
    this.el.addEventListener('settled', this.again);
    this.build();
  },

  build(attempt = 0) {
    // A frame late, so the mixer has posed the skeleton. Measuring before that
    // measures the bind pose — the very thing this exists to work around.
    cancelAnimationFrame(this.pending);
    this.pending = requestAnimationFrame(() => {
      const bounds = posedBounds(this.roots(), this.el.object3D);

      if (!bounds) {
        // A built object's primitives do not exist until A-Frame has attached
        // the child entities, which is not always within one frame. Silence
        // here was a counter that simply could not be tapped, with nothing in
        // the console to say so.
        if (attempt < BUILD_ATTEMPTS) this.build(attempt + 1);
        return;
      }

      this.box ??= this.makeBox();

      // The box is measured in the thing's own scale, so the least size is
      // divided by how much the thing has been grown: a life-size apple shown
      // nine times as big was getting a box nearly two metres deep, which
      // took the touches meant for the thing beside it. A thing shown smaller
      // than life keeps the old least size.
      const grown = this.el.object3D.getWorldScale(new THREE.Vector3());
      const least = (i) => SMALLEST / Math.max(1, Math.abs(grown.getComponent(i)));
      const size = [0, 1, 2].map((i) => Math.max(bounds.max[i] - bounds.min[i], least(i)) * PADDING);
      this.box.setAttribute('width', size[0]);
      this.box.setAttribute('height', size[1]);
      this.box.setAttribute('depth', size[2]);
      this.box.setAttribute('position', {
        x: (bounds.min[0] + bounds.max[0]) / 2,
        y: (bounds.min[1] + bounds.max[1]) / 2,
        z: (bounds.min[2] + bounds.max[2]) / 2,
      });
    });
  },

  /**
   * What to measure.
   *
   * A downloaded model is a single mesh on the entity itself. A built object —
   * a counter, a letter card — is a child entity holding a primitive, and the
   * entity has no mesh of its own, so asking for `getObject3D('mesh')` found
   * nothing and the object could not be tapped at all. The sort template is
   * entirely taps, so this was the difference between a lesson and a picture.
   *
   * The hit box is left out on purpose: measuring it would fold the last
   * box's padding into the next one, and it would grow on every rebuild.
   */
  roots() {
    const own = this.el.getObject3D('mesh');
    if (own) return [own];

    return [...this.el.children]
      .filter((child) => child !== this.box && child.object3D)
      .map((child) => child.object3D);
  },

  makeBox() {
    const box = document.createElement('a-box');

    // Invisible, but still raycastable: three.js skips `visible: false`.
    box.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false');
    box.classList.add('clickable');

    // The box is what the ray hits; the animal is what the lesson knows about.
    box.addEventListener('click', (event) => {
      event.stopPropagation();
      this.el.emit('click', null, false);
    });

    // A thing that is hidden cannot be touched. three.js tests a box whether
    // or not the thing it hangs from is on show, so the box of a thing waiting
    // for a later step took the touch meant for the thing in front of the
    // child: in a touch game a wrong answer rang on something unseen.
    const seenOnly = () => {
      const mesh = box.getObject3D('mesh');
      if (!mesh || mesh.userData.seenOnly) return;
      const raycast = mesh.raycast;
      mesh.raycast = (raycaster, hits) => {
        if (shown(mesh)) raycast.call(mesh, raycaster, hits);
      };
      mesh.userData.seenOnly = true;
    };
    box.addEventListener('object3dset', seenOnly);
    box.addEventListener('loaded', seenOnly);

    this.el.appendChild(box);
    return box;
  },

  remove() {
    cancelAnimationFrame(this.pending);
    this.el.removeEventListener('model-loaded', this.build);
    this.el.removeEventListener('settled', this.again);
    // A lesson is torn down by emptying the stage, so by the time this runs
    // the box may already be off the tree; removing it again throws.
    if (this.box?.parentNode) this.box.remove();
  },
});
