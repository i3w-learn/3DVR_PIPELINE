/**
 * Where things go in the festival courtyard (app/stages/festivalyard.json),
 * and the colour each festival thing's name is written in.
 *
 * Worked out in one place, for the reason the farm's plan is: the tool that
 * stands a diya on the chowki (tools/build/festivals.js) and anything else
 * that needs to know where the chowki is must agree, and two sums drift.
 * Numbers only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Strong, and no two alike: a name is read against the sky, where a pale or a
 * grey colour is lost. Each is a colour the thing itself has (the flame of a
 * diya, the pink of gulal, the green of the tree, the gold of the moon).
 */
export const FESTIVAL_COLOURS = {
  hello: '#c2185b',
  diya: '#e8590c',
  rangoli: '#7b2fb5',
  kite: '#d42a20',
  colours: '#ff3d9a',
  tree: '#12a03c',
  gifts: '#00857a',
  moon: '#c98200',
};

/**
 * The courtyard has no board. Small things are put on a chowki, the low
 * wooden seat every house brings out on a festival day; the rangoli lies on
 * the floor, the tree stands on it, and the kite is in the air. The name
 * hangs over whichever it is.
 */
export function yardPlan() {
  return {
    /** The chowki: where it stands, how high its top is, and how wide and deep that top is. */
    stand: { x: 0, z: -4.3, top: 0.5, wide: 1.8, deep: 1.18 },
    /** Where the middle of a thing drawn on the floor is, and how far above the ground it lies: the courtyard's earth floor is a sheet a little above the ground, and the drawing must lie on top of it. */
    floor: { x: 0, y: 0.03, z: -4.0 },
    /** The thing's name in solid letters: the height of their feet, the tallest they may be, and the widest a name of one word and of two words may be. */
    word: { y: 3.62, z: -4.7, most: 0.75, widest: 5.2, widestTwo: 6.1 },
    /** Its Hindi name on a card, between the thing and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.82, z: -4.7, height: 0.55 },
  };
}
