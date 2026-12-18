/**
 * Where everything stands in the home kitchen of the "things in the kitchen"
 * lesson (रसोई की चीज़ें). Read by the builder (homekitchen.js) and by the
 * lesson's tool (tools/build/kitchenthings.js), so the two cannot disagree.
 *
 * The land's own metres: the child starts at the middle of the floor and
 * looks along −z at the kitchen platform (the counter) that runs along the
 * back wall. Left to right along it: the steel sink under the window, the
 * two-burner gas stove with the red gas cylinder in the open bay under it,
 * the place where rotis are rolled, then the matka on its brass ring at the
 * end of the counter, and the fridge on the floor beside it.
 *
 * Registers nothing.
 */

/** The room: inner faces of its walls, its floor and its ceiling. */
export const ROOM = { left: -3.4, right: 3.4, back: -1.55, front: 2.8, floor: 0, ceiling: 2.85 };

/** The platform along the back wall: its two ends, its front edge and the height of its granite top. */
export const COUNTER = { from: -3.4, to: 2.25, front: -0.92, top: 0.88, slab: 0.03 };

/** The steel sink, set in the top under the window. */
export const SINK = { x: -2.35, z: -1.22, wide: 0.62, deep: 0.44 };

/** The window over the sink: a hole in the back wall. */
export const WINDOW = { x: -2.35, wide: 1.1, low: 1.22, high: 2.12 };

/**
 * The two-burner gas stove on the counter. `burners` are metres right of its
 * middle; the cooker goes on the left one and the tawa on the right one.
 */
export const STOVE = { x: -0.85, z: -1.2, wide: 0.74, deep: 0.44, tall: 0.1, burners: [-0.18, 0.18], grate: 0.045 };
/** Where a pot sits on a burner: the top of the pan support. */
export const ON_BURNER = COUNTER.top + STOVE.tall + STOVE.grate;

/** The round board (chakla) a roti is rolled on, and the roti's size, rolled out. */
export const CHAKLA = { x: 0.3, z: -1.18, radius: 0.15, tall: 0.045 };
export const ROTI = { small: 0.05, big: 0.115 };

/** The steel plate (thali) for food. */
export const THALI = { x: 0.95, z: -1.2 };

/** The matka on its brass ring at the end of the counter, and the glass under its tap. */
export const MATKA = { x: 1.72, z: -1.26, ring: 0.08, tall: 0.42 };
export const GLASS = { x: 1.72, z: -0.985, tall: 0.14, radius: 0.04 };
/** The matka's tap: where its spout ends, over the glass. */
export const SPOUT = { x: 1.72, y: COUNTER.top + 0.155, z: -1.005 };

/** The fridge, on the floor against the back wall, right of the counter. */
export const FRIDGE = { x: 2.78, z: -1.2, wide: 0.7, deep: 0.68, tall: 1.7, split: 1.22, shelves: [0.5, 0.86], front: -0.86 };

/** How far in front of the counter the child stands for a close look. */
const NEAR = 0.05;

/**
 * Where the child stands for each step (`stand`), by what the step names.
 * Close enough to the counter for a thing of its real size to be seen.
 */
export const SEATS = {
  hello: { x: -0.3, z: 1.6 },
  stove: { x: STOVE.x, z: NEAR },
  rolling: { x: CHAKLA.x, z: NEAR },
  thali: { x: THALI.x, z: NEAR },
  matka: { x: MATKA.x, z: NEAR },
  fridge: { x: FRIDGE.x - 0.1, z: 0.55 },
};

/**
 * A name in the air, over a thing: the word in solid letters, and its Hindi
 * on a card under it, in front of the tiles and above everything on the
 * counter. The fridge is taller than the counter, so its name is higher.
 */
const word = { y: 1.74, z: -1.32, most: 0.18, widest: 0.95 };
const hindi = { y: 1.5, z: -1.32, height: 0.14 };
export const SIGNS = {
  hello: { stand: { x: -0.3 }, word: { ...word, y: 1.88, most: 0.3, widest: 2.6 }, hindi: { ...hindi, y: 1.55, height: 0.22 } },
  stove: { stand: { x: STOVE.x }, word, hindi },
  rolling: { stand: { x: CHAKLA.x }, word, hindi },
  thali: { stand: { x: THALI.x }, word, hindi },
  matka: { stand: { x: MATKA.x - 0.05 }, word, hindi },
  fridge: { stand: { x: FRIDGE.x - 0.55 }, word: { ...word, y: 1.95, z: -1.0, widest: 0.8 }, hindi: { ...hindi, y: 1.72, z: -1.0 } },
};

/**
 * What happens in the kitchen on each step, in step order (the lesson's
 * tool writes the list into the stage; the builder reads it by step number):
 *
 *   hello    nothing lit; the room as it is
 *   stove    both burners light, blue
 *   cooker   the left burner burns under the cooker
 *   rolling  the roti on the chakla grows round as the rolling pin rolls it
 *   tawa     the right burner burns under the tawa; the roti on it puffs up
 *   thali    the room as it is
 *   matka    the room as it is (beads of water on the cold pot)
 *   glass    the matka's tap runs and the glass fills
 *   fridge   the room as it is (the fridge's own door opens)
 *   bye      everything set out, the burners off
 */
export const ACTS = ['hello', 'stove', 'cooker', 'rolling', 'tawa', 'thali', 'matka', 'glass', 'fridge', 'bye'];
