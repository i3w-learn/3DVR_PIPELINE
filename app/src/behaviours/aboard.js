/**
 * Aboard: a thing that rides with the child.
 *
 * On the river the child sits in a boat, and the boat has to stay round them
 * while the river slides by (see travel.js: the land moves, the child does
 * not). The boat lives on the stage with everything else, so left alone it
 * would slide away with the bank. This keeps it, and the boatman standing in
 * it, where the child is.
 *
 * Its `position` is then measured from the child's seat, not from the middle
 * of the land: "0 0 -3" is three metres in front of the child for the whole
 * crossing.
 *
 * A stage prop or a lesson object says `"aboard": true`. This only tells
 * `travel` to carry it; `travel` does the carrying, in the same breath as it
 * moves the land, so the boat is never a frame behind the water.
 */
AFRAME.registerComponent('aboard', {
  init() {
    const stage = this.el.parentNode;
    if (!stage?.setAttribute) return;
    // The stage walks only once a lesson asks it to; a boat may be built first.
    if (!stage.hasAttribute('travel')) stage.setAttribute('travel', '');
    this.travel = stage.components?.travel ?? null;
    this.travel?.carry(this.el.object3D);
  },

  remove() {
    this.travel?.drop(this.el.object3D);
    this.travel = null;
  },
});
