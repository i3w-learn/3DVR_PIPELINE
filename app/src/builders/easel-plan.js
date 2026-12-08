/**
 * Where on the painter's easel things go.
 *
 * Worked out in one place, for the reason the counting board's plan is: the
 * easel that draws a shelf and the lesson that stands an apple on it must
 * agree, and two sums drift. `easel` (app/src/builders/colourland.js) draws
 * from this; the tool that lays out the colour lessons (tools/build/colours.js)
 * places from it. Numbers only, so the browser and the tool can both read it.
 *
 * All in the easel's own space: x across, y up from the floor, z out of the
 * canvas towards the child. The face of the canvas is at z = 0.
 */
export function easelPlan() {
  const width = 7.6;
  const bottom = 1.0;          // lower edge of the canvas
  const height = 2.8;

  return {
    width,
    bottom,
    height,
    top: bottom + height,

    /** The tray the paint pots stand on, along the foot of the canvas. */
    tray: { y: 0.42, depth: 0.9, thick: 0.1 },
    /** Four pots, evenly across. */
    potX: [-2.85, -0.95, 0.95, 2.85],
    potZ: 0.46,

    /** Left of the canvas: the colour itself, splashed big, and its name under it. */
    splash: { x: -1.95, y: 3.0, width: 2.4, height: 1.5 },
    word: { x: -1.95, y: 1.76 },
    hindi: { x: -1.95, y: 1.36 },

    /** Right of the canvas: a shelf, and three things of that colour on it. */
    shelf: { x: 1.62, y: 1.42, width: 4.1, depth: 0.82, thick: 0.1 },
    thingX: [0.34, 1.62, 2.9],
    thingZ: 0.43,
    /** How big a thing on the shelf may be, in metres. */
    fit: { width: 1.05, height: 1.3, depth: 0.74 },

    /** The opening step and the check: four smaller splashes, one over each pot. */
    dab: { y: 2.45, width: 1.84, height: 1.22 },
    /** The check's last round: a shelf right across, and four things on it, one over each pot's place. */
    wide: { x: 0, y: 1.42, width: 7.1 },
    wideFit: { width: 1.35, height: 1.5, depth: 0.74 },
  };
}
