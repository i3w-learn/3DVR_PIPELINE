/**
 * Where things go in the flower garden (app/stages/flowergarden.json), and
 * the colour each insect's name is written in.
 *
 * Worked out in one place, for the reason the vegetable farm's plan is: the
 * land's file that stands a tree stump in the grass and the tool that puts a
 * ladybird on that stump (tools/build/insects.js) must agree, and two sums
 * drift. Numbers only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Deeper than they look on a screen, as the vegetable names are: the picture
 * is toned on its way out, and a mid colour comes out pale. Each is the
 * colour of the insect as a child would crayon it.
 */
export const INSECT_COLOURS = {
  hello: '#2f8f1f',
  ant: '#4a2f1c',
  bee: '#d99a00',
  butterfly: '#e8590c',
  ladybird: '#d42a20',
  dragonfly: '#1b6fb5',
  grasshopper: '#4c9a1c',
  housefly: '#2c5f7c',
  mosquito: '#5b4a8a',
  cockroach: '#9c4a1a',
  beetle: '#a12a2a',
};

/** The garden has no board: the insect being named sits on a tree stump, and its name hangs in the air over it. */
export function gardenPlan() {
  return {
    /** The tree stump: where it stands and how high its cut top is. Must match the stump in the land's file. */
    stand: { x: 0, z: -4.3, top: 0.88 },
    /** The most room an insect may take front to back. More than the stump's top is wide: legs and wings may reach over its edge. */
    deep: 1.5,
    /** The insect's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.62, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the insect and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.82, z: -4.7, height: 0.55 },
  };
}
