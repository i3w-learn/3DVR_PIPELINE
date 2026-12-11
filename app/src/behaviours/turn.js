/**
 * Turning slowly on the spot, like a thing on a shop's turntable.
 *
 * A fruit that stands still on a table is, to the eye, a photograph of a
 * fruit: nothing says it has a back. Turned slowly it shows all of itself,
 * and the light slides over it as it goes, which is what tells a child in a
 * headset (and a teacher at a flat screen even more) that it is a solid thing
 * and not a picture stood up.
 *
 * It turns about the upright through where the lesson stood it, so a thing
 * tipped up to face the child (a banana) stays tipped and is carried round.
 * It waits while the thing is still arriving, and every time the thing is
 * shown again it starts from facing the child, because `arrive` puts it back.
 *
 * Schema:
 *   period     seconds for one full turn (default 14)
 *   clockwise  seen from above (default false)
 *   swing      degrees each way; 0 (the default) for full turns
 *
 * Some things have a face and a back that says nothing. A cauliflower is a
 * white head on one side and a wall of leaves on the other; carried right
 * round, for half of every turn the child is looking at leaves. With `swing`
 * it rocks from side to side instead: still plainly a solid thing, and the
 * side that names it never leaves the child.
 */
AFRAME.registerComponent('turn', {
  schema: {
    period: { type: 'number', default: 14 },
    clockwise: { type: 'boolean', default: false },
    swing: { type: 'number', default: 0 },
  },

  tick(_, dt) {
    const o = this.el.object3D;
    // The arrival owns the thing until it has landed, and a thing that is
    // hidden and shown again starts its rocking again from facing the child.
    if (!o.visible || this.data.period <= 0 || this.el.components.arrive?.arriving()) {
      this.rocked = null;
      return;
    }
    // A long frame (a tab that was asleep) must not spin it half way round.
    const seconds = Math.min(dt, 100) / 1000;
    const step = ((Math.PI * 2) / this.data.period) * seconds;
    const way = this.data.clockwise ? -1 : 1;

    if (this.data.swing > 0) {
      this.rocked ??= { from: o.rotation.y, phase: 0 };
      this.rocked.phase += step;
      o.rotation.y = this.rocked.from + Math.sin(this.rocked.phase) * THREE.MathUtils.degToRad(this.data.swing) * way;
      return;
    }
    o.rotation.y += step * way;
  },
});
