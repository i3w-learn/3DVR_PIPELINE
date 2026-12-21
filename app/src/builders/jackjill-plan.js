/**
 * Where everything is in the rhyme "Jack and Jill" (tools/build/rhymejackjill.js):
 * the hill, the stone steps up it, the well on top, and the ways Jack and Jill
 * go. Read by the lesson tool (to stand rocks and trees on the hill) and by
 * jackjill.js (to draw the hill and move the children), so the two agree.
 *
 * The child stands at the origin, facing −z. The hill rises ahead: a round
 * hump of dry earth with a flat top where the well is. The stone steps climb
 * its front-right face; Jack and Jill tumble down its front-left face, towards
 * the child.
 */

/**
 * The middle of the hill, how high its flat top is, how wide the flat top is, and where its foot meets the flat ground.
 *
 * A small steep knoll, close: its foot is a step and a half in front of the child and the well is under five metres
 * away. The first hill was higher (1.9 m), half as wide again and seven metres off, and the two children at the well
 * on top of it were too small to see what they did there.
 */
export const HILL = { x: 0.4, z: -5.1, top: 1.45, flat: 1.3, foot: 3.5 };

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);

/** How high the ground is at a place, in metres. Flat everywhere but the hill. */
export function heightAt(x, z) {
  const dx = (x - HILL.x) * 0.92, dz = z - HILL.z;
  const r = Math.hypot(dx, dz);
  const s = clamp01((r - HILL.flat) / (HILL.foot - HILL.flat));
  // Rounded at the top edge and spreading out at the foot, as a heap of earth settles.
  const fall = s * s * (3 - 2 * s);
  // A little unevenness on the slope, none on the top or the flat.
  const bearing = Math.atan2(dx, dz);
  const lumps = 0.09 * Math.sin(bearing * 3 + 1.3) * Math.sin(Math.PI * s);
  return HILL.top * (1 - fall) + lumps;
}

/** A place on the hill at `r` metres from its middle, `deg` degrees round from straight at the child (+ to the child's right). */
export function onHill(r, deg) {
  const a = (deg * Math.PI) / 180;
  return { x: HILL.x + (r * Math.sin(a)) / 0.92, z: HILL.z + r * Math.cos(a) };
}

/** The stone steps: from the foot of the hill to its top, up the front-right face. */
export const STEPS = { from: onHill(HILL.foot + 0.4, 12), to: onHill(HILL.flat - 0.15, 10), wide: 1.05, every: 0.36 };

/**
 * The well on the hilltop, towards its front edge: further back, the brow of
 * the hill would hide it from the child below. Its posts stand front and back
 * of it, the beam across; Jack works the rope from its right side, Jill
 * watches from its left, so the child sees both and the pail going down.
 */
export const WELL = { x: HILL.x - 0.1, z: HILL.z + 0.35, radius: 0.6, high: 0.72, posts: 0.78, beam: 1.85 };

/** Where the two children stand: at the foot of the steps, and at the well. */
export const SPOTS = {
  jackFoot: { x: STEPS.from.x - 0.1, z: STEPS.from.z + 0.05 },
  jillFoot: { x: STEPS.from.x - 0.85, z: STEPS.from.z - 0.15 },
  /** At the well's right side, facing it, to work the rope. */
  jackWell: { x: WELL.x + WELL.radius + 0.36, z: WELL.z + 0.1 },
  /** In front of it, on his way to the edge. */
  jackFront: { x: WELL.x + 0.5, z: WELL.z + 0.86 },
  /** In front of the well, on her way round it. */
  jillFront: { x: WELL.x, z: WELL.z + 0.82 },
  jillWell: { x: WELL.x - 0.9, z: WELL.z + 0.35 },
};

/**
 * The tumbles: from the top edge down the front-left face to its foot, where each ends up sitting. They roll a little
 * across the slope, to the child's left: straight down it they would stop at the child's toes.
 */
export const TUMBLE = {
  jack: { from: onHill(HILL.flat - 0.05, -14), to: onHill(HILL.foot, -25) },
  jill: { from: onHill(HILL.flat - 0.05, -36), to: onHill(HILL.foot - 0.05, -50) },
};

/** Where the pail lands when Jack falls: on its side at the top edge, the water spilt. */
export const SPILL = onHill(HILL.flat - 0.25, -6);
