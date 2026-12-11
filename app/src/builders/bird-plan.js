/**
 * Where things go in the bird garden (app/stages/birdgarden.json), and the
 * colour each bird's name is written in.
 *
 * Worked out in one place, for the reason the vegetable farm's plan is: the
 * land's file that stands a tree stump on the lawn and the tool that stands a
 * crow on that stump (tools/build/birds.js) must agree, and two sums drift.
 * Numbers only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Deep colours, as the vegetable names are: the name hangs against a pale
 * sky, and a mid colour comes out washed. Each is the colour of the bird as
 * a child would crayon it. None is yellow or white, which the sky swallows:
 * the owl takes the brown of its back and the penguin the dark blue of its coat.
 */
export const BIRD_COLOURS = {
  hello: '#d9480f',
  crow: '#2b2b2b',
  sparrow: '#9c6426',
  pigeon: '#7b3fb5',
  parrot: '#1456b8',
  hen: '#b3261e',
  owl: '#8a5a1c',
  duck: '#0f7a4a',
  eagle: '#5b3a1e',
  flamingo: '#e0457b',
  penguin: '#1f2f55',
};

/** The garden has no board: the bird being named stands on a tree stump, and its name hangs in the air over it. */
export function gardenPlan() {
  return {
    /** The tree stump: where it stands and how high its cut top is. Must match the stump in the land's file. */
    stand: { x: 0, z: -4.3, top: 0.88 },
    /** The bird's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.62, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the bird and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.82, z: -4.7, height: 0.55 },
  };
}
