/**
 * Where everything stands in the village tree lane (app/stages/treelane.json),
 * the place the "trees around us" lesson is a walk through.
 *
 * One file for the place and the names (written by tools/build/trees.js) and
 * the boy who walks the lane with the child (treelife.js), so they cannot
 * drift apart. Numbers only, so the browser and the tool can both read it.
 *
 * All in the lane's own space: the child starts at 0 0 0 looking along -z,
 * and the land slides under them from stop to stop (travel.js), never
 * turning. So every tree is AHEAD of the place the child stands to see it,
 * and the stops go left and right of the lane by turns, so that the walk to
 * the next one passes beside the tree just seen and not through it. No two
 * stops are more than 14 m apart: further than that is not walked.
 */

/** Strong and all different; none green (they hang against leaves) and none sky blue. */
export const TREE_COLOURS = {
  title: '#8a3b12',
  mango: '#e07b00',
  neem: '#6a2c91',
  banyan: '#9c2a1a',
  coconut: '#7a4a1e',
  banana: '#c99a00',
  peepal: '#c2185b',
  plant: '#1c64c4',
};

/**
 * What the boy does on each step, in step order: the name of a method in
 * treelife.js. The tool writes the same list into the lesson.
 */
export const ACTS = ['hello', 'mango', 'neem', 'banyan', 'coconut', 'banana', 'peepal', 'plant', 'bye'];

/**
 * The stops, in step order. `stand` is where the child stands (x, z);
 * `tree` where that stop's tree stands; `boy` where the boy is for it and
 * which way he faces (radians, 0 is +z, towards where the child starts);
 * `nameAside` moves the stop's name that far to the right of the child, off
 * something it would hide.
 */
export const STOPS = {
  hello: { stand: [0, 0], boy: { x: 1.1, z: -3.1, facing: -0.25 } },
  mango: { stand: [-3.4, -5], tree: [-4.2, -12.6], boy: { x: -2.6, z: -8.6, facing: 0.3 } },
  neem: { stand: [3.4, -16.0], tree: [4.6, -23.2], boy: { x: 3.1, z: -19.0, facing: -0.05 } },
  banyan: { stand: [-2.4, -28.0], tree: [-6.8, -32.4], boy: { x: -1.3, z: -32.6, facing: 0.15 } },
  coconut: { stand: [3.6, -34.2], tree: [4.8, -41.4], boy: { x: 2.4, z: -38.0, facing: -0.2 } },
  banana: { stand: [-1.6, -42.6], tree: [-3.6, -47.4], boy: { x: -2.2, z: -46.0, facing: -1.0 }, nameAside: 0.9 },
  peepal: { stand: [3.0, -50.6], tree: [4.2, -58.8], boy: { x: 2.1, z: -55.4, facing: 0.2 }, nameAside: -1.7 },
  plant: { stand: [-1.6, -57.4], hole: [-1.9, -60.8], boy: { x: -1.05, z: -60.9, facing: -1.35 } },
  bye: { stand: [-1.6, -57.4], boy: { x: -0.7, z: -60.2, facing: -0.1 } },
};

/** The rope cot the boy sits on in the banyan's shade (its middle, and its turn in degrees), and the buffalo resting there. */
export const COT = { x: -2.5, z: -32.9, turn: 8, top: 0.5 };
export const BUFFALO = { x: -3.9, z: -36.2, turn: 105 };

/** The peepal's round platform (a chabutra): how wide and how high. */
export const PLATFORM = { radius: 2.3, high: 0.45 };

/** An easy walk, in metres a second, and the seconds it takes to get up to it (travel.js `PACE`, `EASE`). */
export const WALK = { pace: 1.7, ease: 0.7 };

/** Seconds the walk to a stop takes from the one before (0 for the first). */
export function walkSeconds(act) {
  const i = ACTS.indexOf(act);
  if (i <= 0) return 0;
  const [x0, z0] = STOPS[ACTS[i - 1]].stand, [x1, z1] = STOPS[act].stand;
  const long = Math.hypot(x1 - x0, z1 - z0);
  return long < 0.01 ? 0 : long / WALK.pace + Math.min(WALK.ease, long / WALK.pace);
}
