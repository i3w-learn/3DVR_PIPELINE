/**
 * Where things go in the market of two shops (app/stages/bazaar.json), for
 * the market lesson (tools/build/market.js).
 *
 * Worked out in one place, for the reason the fruit market's plan is: the
 * land's file that stands a table in front of each shop and the tool that
 * stands three apples on that table must agree, and two sums drift. Numbers
 * only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 * The fruit shop is to their left and the vegetable shop to their right, each
 * a little under thirty degrees off straight ahead: both are in view at once,
 * and a child turns their head a little to the one being talked about, as
 * they would between two shops.
 */

/** One shop's side of the market: `side` is -1 for the left (fruit) and 1 for the right (vegetables). */
function shop(side) {
  return {
    /** The shop's table: where it stands, how high its top is and how wide. Must match the table in the land's file. */
    stand: { x: side * 2.1, z: -4.2, top: 0.88, wide: 2.48 },
    /** The most room a thing may take front to back, so it stays on the table. */
    deep: 1.2,
    /** A name in solid letters over the table: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.5, z: -4.6, most: 0.62, widest: 4 },
    /** Its Hindi on a card, between the thing and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.78, z: -4.6, height: 0.5 },
  };
}

export function bazaarPlan() {
  return {
    fruit: shop(-1),
    veg: shop(1),
    /**
     * The two small shops either side of the child, each a table under a
     * sunshade: where the table stands, how high its top is, and which way
     * its long side runs (`along`, as x and z). Must match the land's file.
     */
    sides: {
      left: { x: -5.6, z: 1.3, top: 0.88, along: [0.26, -0.97] },
      right: { x: 5.6, z: 1.3, top: 0.88, along: [0.26, 0.97] },
    },
    /** The lesson's title, over the lane between the two shops and a little further off than their names. */
    title: {
      stand: { x: 0, z: -5.4, top: 0 },
      word: { y: 3.75, z: -5.4, most: 0.8, widest: 5.2 },
      hindi: { y: 2.95, z: -5.4, height: 0.58 },
    },
  };
}
