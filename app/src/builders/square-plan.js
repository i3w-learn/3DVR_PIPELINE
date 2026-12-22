/**
 * Where things stand in the town square (app/stages/townsquare.json), for the
 * lessons on the people who help us (tools/build/helpers.js) and on their
 * jobs and tools (tools/build/jobs.js).
 *
 * The square has no board and no table: the person being named stands on the
 * open paving in the middle, in the sun, and their name hangs in the air over
 * them, no higher than a child in a headset can read without tipping their
 * head back.
 */

/**
 * The colour of each name: a colour that belongs to the person (the blue of
 * the doctor's clothes, the red of the fire engine), dark enough to read
 * against a pale sky. None is yellow, which is lost against the clouds.
 */
export const SQUARE_COLOURS = {
  hello: '#1f7a2e',
  doctor: '#1565c0',
  teacher: '#8e24aa',
  police: '#6d4c1d',
  farmer: '#2e7d32',
  firefighter: '#c62828',
  postman: '#d9541a',
  thanks: '#c2185b',
};

export function squarePlan() {
  return {
    /** The middle of the square, where the person stands. Kept clear in the land's file. */
    stand: { x: 0, z: -3, top: 0 },
    /**
     * How much bigger than life a person stands. A little: the child is sitting,
     * and looks at a grown-up from three metres away.
     */
    grown: 1.15,
    /** No one stands taller than this, or they would reach their own name card. */
    tallest: 2.05,
    /** The name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 2.8, z: -3.55, most: 0.52, widest: 3.9 },
    /** The Hindi name on a card, between the person and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.22, z: -3.55, height: 0.42 },
    /**
     * Where the people stand when they are all in the square together: on a
     * curve round the child, this far away, each turned to face the child.
     */
    row: { away: 5.4, spread: 15, grown: 1.05 },
    /** The low stand a small tool is shown on, beside the person whose tool it is. */
    stool: { x: 1.1, z: -3, scale: 1.45 },
    /** Where the person stands when their tool is beside them. */
    beside: { x: -1.05, z: -3, face: 14 },
  };
}
