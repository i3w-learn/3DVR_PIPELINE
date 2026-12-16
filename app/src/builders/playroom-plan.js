/**
 * Where things go in the playroom (app/stages/playroom.json), the place of
 * the shapes lessons.
 *
 * Worked out in one place, for the reason the fair's plan is: the tool that
 * lays the room out (tools/build/playroom.js) stands a play table on the
 * carpet, and the tool that lays the lessons out (tools/build/shapes.js)
 * stands a clock on that table. The two must agree, and two sums drift.
 * Numbers only, so the browser and the tools can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z,
 * at the blackboard.
 */
export function playroomPlan() {
  /** The room's own floor, a little over the land's ground. */
  const floor = 0.02;
  /** The play table: where it stands, how high its top is and how big that top is. */
  const table = { x: 0, z: -3.0, top: 0.515, wide: 2.9, deep: 1.14 };
  return {
    floor,
    table,
    /**
     * The most room one thing may take on the table: across, up and front to
     * back. No taller, or from where the child sits it stands in front of the
     * words over the table.
     */
    fit: { width: 1.6, height: 0.9, depth: 0.9 },
    /**
     * A shape's name in solid letters, in the air over the back of the table:
     * the height of their feet, the tallest they may be and the widest the
     * word may be. In the air and not on the blackboard, because the
     * blackboard is five metres off and a word that fits on it is small.
     */
    word: { y: 2.04, z: table.z - 0.7, most: 0.5, widest: 3.4 },
    /** Its Hindi name on a card, between the thing and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 1.6, z: table.z - 0.7, height: 0.32 },
    /** The shape itself, as a solid piece stood on the table: metres to the shape's unit (a circle is this far across). */
    piece: 0.72,
    /**
     * The name of the thing on the table: two cards on the carpet against
     * the front of the table, English over Hindi, like the label on a shelf
     * in a toy shop. `y` is the foot of the lower card, `gap` the room
     * between the two.
     */
    label: { y: 0.07, z: table.z + table.deep / 2 + 0.1, height: 0.2, gap: 0.035 },
    /** Four in a row along the table, for the touch game: how far apart, how big a piece is, and the room a real thing gets. */
    row: { apart: 0.72, piece: 0.54, fit: { width: 0.6, height: 0.7, depth: 0.8 } },
    /** The ten small pieces that say hello: two rows of five on the table, the back row bigger so it is seen over the front. How big each row's are, how far apart, and how far the back row is behind the front. */
    hello: { front: 0.32, behind: 0.48, apart: 0.56, back: 0.4 },
  };
}
