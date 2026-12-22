/**
 * Where things go at the balloon seller's spot in the village fair
 * (app/stages/melaground.json), the place of the colours lesson.
 *
 * Worked out in one place, for the reason the fruit market's plan is: the
 * land's file that stands a bench in the fair and the tool that stands a red
 * apple on that bench (tools/build/colours.js) must agree, and two sums
 * drift. Numbers only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/** The fair has no board: the thing being named stands on the seller's low bench, and the colour's name hangs in the air over it. */
export function colourPlan() {
  /** The seller's bench: where it stands, how high its top is and how big that top is. Must match the bench in the land's file. */
  const stand = { x: 0, z: -4.3, top: 0.495, wide: 3.0, deep: 1.4 };
  return {
    stand,
    /** The most room one thing may take on the bench: across, up and front to back. */
    fit: { width: 1.7, height: 1.3, depth: 1.15 },
    /** The colour's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.1, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the thing and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.38, z: -4.7, height: 0.5 },
    /** The one balloon of a colour, on its string over the middle of the bench: how tall it is, and how high over the bench its knot floats. */
    balloon: { tall: 1.05, rise: 0.74 },
    /**
     * The bunch of ten under the title: three rows (three balloons, four,
     * three), all tied at the middle of the bench. How tall each balloon is,
     * how far apart they float, how high over the bench the lowest row's
     * knots are and how much higher each next row is.
     */
    bunch: { tall: 0.6, apart: 0.5, rise: 0.5, row: 0.32 },
    /** Four in a row along the bench, for the touch game: how far apart, how tall a balloon is and how high its knot floats, and the room a real thing gets. */
    row: { apart: 0.72, tall: 0.8, rise: 0.62, fit: { width: 0.6, height: 0.8, depth: 0.9 } },
    /**
     * The name of the thing on the bench, in English and in Hindi: two cards
     * side by side on the grass against the front of the bench, like the
     * labels in a shop window. `y` is the cards' foot, `gap` the room
     * between the two.
     */
    label: { y: 0.05, z: stand.z + stand.deep / 2 + 0.14, height: 0.32, gap: 0.12 },
  };
}
