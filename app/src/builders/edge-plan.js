/**
 * Where things stand in the yard at the edge of the village
 * (app/stages/villageedge.json), for the lesson taught there: whose
 * footprints (tools/build/footprints.js). "Who lives where" was taught there
 * too, and now has a land of its own (tools/build/animalhomes.js).
 *
 * The yard is beaten earth, pale and plain, with the village on the child's
 * left and the jungle beginning at the far end. It has no board and no
 * table: the animal stands on the earth in the middle, in the sun, and its
 * name hangs in the air just over it. The plan has the same shape as the
 * park lawn's (app/src/builders/size-plan.js), so the same kit
 * (tools/lib/lawn.js) lays both out.
 */

/**
 * The colour of each name: the colour a child would crayon the thing, dark
 * enough to read against a pale sky and against the trees. An animal and its
 * home are written in the same colour, so the two steps read as one pair.
 */
export const EDGE_COLOURS = {
  title: '#c2185b',
  sparrow: '#9c5a1c',
  dog: '#c9820a',
  bee: '#d98a00',
  lion: '#d9541a',
  cow: '#1565c0',
  horse: '#6b3f1d',
  hen: '#c62828',
  elephant: '#6a1b9a',
  prints: '#d84315',
};

export function edgePlan() {
  return {
    /** The middle of the yard, where an animal stands alone. */
    middle: { x: 0, z: -4.8 },
    /**
     * A name over a thing, in solid letters, with its Hindi on a card
     * between the thing and the letters. `letters` and `card` are how tall
     * each is, `gap` the air between the thing's top and the card's foot,
     * `lift` the air between the card and the letters, `widest` the most
     * room the word may take, and `back` how far behind the thing they hang.
     */
    word: {
      name: { letters: 0.66, card: 0.5, gap: 0.26, lift: 0.14, widest: 4.4, back: 0.3 },
      /** Over a big thing far off (a shed, a den, an elephant): written larger, to be read as easily. */
      far: { letters: 1.0, card: 0.7, gap: 0.3, lift: 0.18, widest: 5.2, back: 0.3 },
    },
    /**
     * The lesson's title, its words on one line over the middle of the
     * yard: the height of the letters' feet, how far off they hang, the air
     * between two words, how tall they are written, and the Hindi card
     * under them.
     */
    title: { y: 3.95, z: -6.4, gap: 0.5, widest: 6.4, letters: { name: 0.74, far: 0.74 }, card: { y: 3.15, height: 0.6 } },
  };
}
