/**
 * Where things stand in the jungle clearing (app/stages/jungle.json), for the
 * wild animals lesson (tools/build/wildanimals.js) and the lesson on what is
 * special about each of them (tools/build/animaltraits.js).
 *
 * The clearing has no board and no table: the animal being named stands on
 * the open ground in the middle, in the sun, and its name hangs in the air
 * over it, no higher than a child in a headset can read without tipping
 * their head back.
 */

/**
 * The colour of each name: the colour a child would crayon the animal, dark
 * enough to read against a pale sky. The grey ones (elephant, rhino) would be
 * lost against the clouds as grey, so they take a strong blue and a teal.
 */
export const ANIMAL_COLOURS = {
  hello: '#1f7a2e',
  lion: '#c9820a',
  tiger: '#e2600d',
  elephant: '#1565c0',
  giraffe: '#c08a12',
  zebra: '#2b2b2b',
  bear: '#6b3f1d',
  deer: '#a35a1c',
  monkey: '#8a5a2b',
  fox: '#d9541a',
  rhino: '#00838f',
};

export function clearingPlan() {
  return {
    /** The middle of the clearing, where the animal stands. Kept clear of grass and plants in the land's file. */
    stand: { x: 0, z: -4.8, top: 0 },
    /** No animal stands taller than this, or it would reach its own name card. */
    tallest: 2.55,
    /** The animal's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.72, z: -5.1, most: 0.75, widest: 5.4 },
    /** Its Hindi name on a card, between the animal and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.95, z: -5.1, height: 0.55 },
  };
}
