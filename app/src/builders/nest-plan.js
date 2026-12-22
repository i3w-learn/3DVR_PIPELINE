/**
 * Where everything stands on the rocky path below the hill
 * (app/stages/chattanpath.json), the place the "birds and their nests"
 * lesson is a walk along.
 *
 * One file for the place and the names (written by tools/build/birdnests.js)
 * and the nests and things no model has (nestlife.js), so they cannot drift
 * apart. Numbers only, so the browser and the tool can both read it.
 *
 * All in the path's own space: the child starts at 0 0 0 looking along -z,
 * and the land slides under them from stop to stop (travel.js), never
 * turning. So every nest is AHEAD of the place the child stands to see it,
 * and the stops go left and right of the path by turns. No two stops are
 * more than 14 m apart.
 */

/** Strong and all different; none yellow (the Hindi card is) and none sky blue. */
export const NEST_COLOURS = {
  title: '#8a3b12',
  nest: '#a0522d',
  sparrow: '#7a4a1e',
  crow: '#26323d',
  weaver: '#c26a00',
  woodpecker: '#c62828',
  tailorbird: '#2e7d32',
  pigeon: '#5c4f9e',
  eagle: '#6d3b1c',
  chicks: '#d2691e',
};

/** What happens on each step, in step order: the name of a method in nestlife.js. The tool writes the same list into the lesson. */
export const ACTS = ['hello', 'nest', 'sparrow', 'crow', 'weaver', 'woodpecker', 'tailorbird', 'pigeon', 'eagle', 'chicks', 'bye'];

/**
 * The stops. `stand` is where the child stands (x, z); `nameAside` moves the
 * stop's name that far to the right of the child, off what it would hide.
 */
export const STOPS = {
  hello: { stand: [0, 0], nameAside: -0.9 },
  nest: { stand: [0, 0], nameAside: -0.9 },
  sparrow: { stand: [-2.4, -8.6], nameAside: 1.0 },
  crow: { stand: [3.0, -17.4], nameAside: -1.2 },
  weaver: { stand: [-2.6, -27.4], nameAside: 1.6 },
  woodpecker: { stand: [3.0, -36.6], nameAside: -1.4 },
  tailorbird: { stand: [-2.4, -45.0], nameAside: 1.3 },
  pigeon: { stand: [3.2, -53.4], nameAside: -1.6 },
  eagle: { stand: [-1.6, -64.6], nameAside: 1.8 },
  chicks: { stand: [4.0, -67.8], nameAside: -1.4 },
  bye: { stand: [4.0, -67.8], nameAside: -1.4 },
};

/** The stone post at the start with a nest on it, and the nest's eggs. */
export const POST = { x: 0.75, z: -2.2, high: 0.78, wide: 0.4 };

/** The mud house with the sparrow's hole in its front wall: the house's middle, its front face (z), and the hole (x, height) in it. */
export const SPARROW_WALL = { x: -4.2, z: -17.9, face: -15.6, hole: { x: -2.35, y: 1.95 } };

/** The neem the crows nest in, and the nest in its fork (x, y, z). */
export const CROW_TREE = { x: 4.9, z: -25.2, nest: [3.95, 3.55, -23.9] };

/** The weavers' branch over the pond: from where it leaves the tree to its tip, and the pond under it. */
export const WEAVER = {
  tree: { x: -7.2, z: -33.4 },
  from: [-5.4, 3.7, -33.0],
  to: [-0.6, 3.25, -32.2],
  /** Where along the branch each nest hangs (0 is the tree end), and how long its hanging neck is. */
  nests: [{ along: 0.45, drop: 0.42 }, { along: 0.62, drop: 0.3 }, { along: 0.78, drop: 0.5 }, { along: 0.93, drop: 0.36 }],
  pond: { x: -2.6, z: -33.0, radius: 3.0, stretch: 1.5 },
};

/** The dead tree the woodpecker pecks: where it stands, how thick and tall, and where on it the hole is (height, and the way round it faces, radians from +z). */
export const TRUNK = { x: 3.9, z: -40.3, radius: 0.26, tall: 5.2, hole: { y: 2.05, turn: -0.7 } };

/** The bush the tailorbird sews its nest in: its foot, and the sewn leaves (x, y, z). */
export const TAILOR = { x: -1.9, z: -48.2, nest: [-1.8, 1.4, -47.8] };

/** The old wall with the ledge the pigeons nest on: its middle, how high the ledge is and how far it stands out. */
export const LEDGE = { x: 4.4, z: -59.0, high: 2.38, out: 0.3, wide: 2.6, house: { x: 7.6, z: -62.6 } };

/** The cliff at the end of the path, and the eagle's great nest on its top (x, y, z). */
export const CLIFF = { x: -5.5, z: -78.0, scale: 2.25, nest: [-2.8, 5.55, -72.25] };

/** The boulder with the chicks' nest on it, and where the nest sits on top. */
export const BOULDER = { x: 4.5, z: -71.2, scale: 1.75, nest: [4.45, 1.02, -71.05] };

/**
 * When things happen, in seconds after the child has got to the stop: the
 * birds (the lesson's own, tools/build/birdnests.js) and what they do to
 * their nests (nestlife.js) keep to the same beat.
 *   peck    the woodpecker's bursts of pecking: [from, to] each
 *   stitch  the tailorbird sews from, to
 *   feed    the mother sparrow lands on the chicks' nest; they gape till `till`
 *   eagle   the eagle lands on its nest
 */
export const BEATS = {
  peck: [[1.2, 2.6], [3.4, 4.8], [5.6, 7.2]],
  stitch: [1.6, 7.0],
  feed: { lands: 3.4, till: 8.5 },
  eagle: { lands: 4.6 },
};

/** How fast the woodpecker's head goes in and out while pecking: knocks a second. */
export const PECKS = 7;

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

/** The point along the weavers' branch at `k` (0 at the tree, 1 at the tip), drooping a little in the middle. */
export function alongBranch(k) {
  const { from, to } = WEAVER;
  const sag = Math.sin(Math.PI * k) * 0.12;
  return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - sag, from[2] + (to[2] - from[2]) * k];
}

/** Where the hole in the dead tree is, on its skin (x, y, z), and the way out of it (unit x, z). */
export function holeAt() {
  const { x, z, radius, hole } = TRUNK;
  const ox = Math.sin(hole.turn), oz = Math.cos(hole.turn);
  return { at: [x + ox * radius, hole.y, z + oz * radius], out: [ox, oz] };
}
