/**
 * Where things stand in the snake house (app/stages/vivarium.json).
 *
 * Read by the builder that draws the gallery (reptilehouse.js) and by the tool
 * that writes the place and the lesson (tools/build/snakehouse.js), so that a
 * cobra stands on the floor of the cobra's own window.
 *
 * All in the place's own metres: the gallery runs from left to right, its
 * windows in the wall ahead (-z), and the child is walked along it from one
 * window to the next.
 */

export const REPTILE_COLOURS = { hello: '#e8b23a', glass: '#7fd0e0', cobra: '#e0b070', greensnake: '#8fd14f', lizard: '#f0954a', turtle: '#5fc7b0', outside: '#ff8a5c' };

export function reptilePlan() {
  /** How wide a window is, how far apart their middles are, and the heights of its sill and its top. */
  const window = { wide: 2.2, pitch: 2.5, sill: 0.62, top: 2.02, deep: 1.7 };
  return {
    window,
    /** The gallery: the wall the windows are in, its two ends, the wall behind the child, and the ceiling. */
    hall: { wall: -2.95, left: -6, right: 6, behind: 3.4, high: 3.05 },
    /** The middle of each window, left to right. */
    middles: [0, 1, 2, 3].map((i) => (i - 1.5) * window.pitch),
    /** Where the child stands: back from the windows to see all four, and before each of them. */
    stands: { all: [0, 0, 0.9], at: -0.55, last: [0, 0, 0.35] },
    /**
     * How bright each window is on each step, 0 to 1: all of them when the
     * house is being looked at, and the one that is being spoken of on its own.
     */
    lights: [null, [0.85, 0.85, 0.85, 0.85], [0.7, 0.7, 0.7, 0.7], [1, 0.18, 0.12, 0.12], [0.18, 1, 0.18, 0.12], [0.12, 0.18, 1, 0.18], [0.12, 0.12, 0.18, 1], [0.35, 0.35, 0.35, 0.35]],
    /** The boards that hang down: [x, the second it lights up]. */
    boards: { 2: [[-0.6, 2.2], [0.6, 3.9]], 7: [[-1.02, 4.4], [0, 7.2], [1.02, 8.7]] },
  };
}
