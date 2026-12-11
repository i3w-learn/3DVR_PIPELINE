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
 */
AFRAME.registerComponent('turn', {
  schema: {
    period: { type: 'number', default: 14 },
    clockwise: { type: 'boolean', default: false },
  },

  tick(_, dt) {
    const o = this.el.object3D;
    if (!o.visible || this.data.period <= 0) return;
    // The arrival owns the thing until it has landed.
    if (this.el.components.arrive?.arriving()) return;
    // A long frame (a tab that was asleep) must not spin it half way round.
    const seconds = Math.min(dt, 100) / 1000;
    o.rotation.y += ((Math.PI * 2) / this.data.period) * seconds * (this.data.clockwise ? -1 : 1);
  },
});
