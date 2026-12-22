/**
 * Where things go in the fruit market (app/stages/fruitmarket.json), and the
 * colour each fruit's name is written in.
 *
 * Worked out in one place, for the reason the easel's plan is: the land's
 * file that stands a table in the market and the tool that stands a
 * watermelon on that table (tools/build/fruits.js) must agree, and two sums
 * drift. Numbers only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Deeper than they look on a screen, for the same reason colour land's are:
 * the picture is toned on its way out, and a mid colour comes out pale.
 * Each is the colour of the fruit as a child would crayon it.
 */
export const FRUIT_COLOURS = {
  apple: '#d42a20',
  banana: '#d99a00',
  mango: '#e07b00',
  orange: '#e25a00',
  grapes: '#7b2fbe',
  watermelon: '#0f8a32',
  pineapple: '#a8761a',
  papaya: '#d9682b',
  pomegranate: '#b5173f',
  strawberry: '#d6156f',
};

/** The market has no board: the fruit being named stands on the seller's table, and its name hangs in the air over it. */
export function marketPlan() {
  return {
    /** The seller's table: where it stands and how high its top is. Must match the table in the land's file. */
    table: { x: 0, z: -4.3, top: 0.88 },
    /** The most room a fruit may take front to back, so it stays on the table. */
    deep: 1.5,
    /** The fruit's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.62, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the fruit and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.82, z: -4.7, height: 0.55 },
  };
}
