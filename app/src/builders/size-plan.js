/**
 * Where things stand on the park lawn (app/stages/sizepark.json), for the
 * lessons that set one thing against another: big and small first
 * (tools/build/bigsmall.js), and after it long and short, tall and short,
 * near and far and the rest.
 *
 * The lawn has no board and no table. The middle of it is mown flat and kept
 * clear, in the sun, so that two things can stand on it and be compared, and
 * each throws its own shadow on the grass: a long one for a big thing, a
 * little one for a small thing.
 */

/**
 * The colour of each of the two words, kept the same through a lesson so the
 * child learns "orange is BIG, purple is SMALL" without being told. Both are
 * strong enough to read against the sky, and the purple against grass too:
 * the word over a small thing hangs low, with the lawn behind it.
 */
export const SIZE_COLOURS = {
  first: '#e2470b',
  second: '#7b2fbe',
};

export function lawnPlan() {
  return {
    /**
     * One thing alone, in the middle. A big thing stands far back, where the
     * whole of it can be seen at once; a small thing stands near, or it would
     * be a speck.
     */
    alone: { far: { x: 0, z: -6.2 }, near: { x: 0, z: -3.3 } },
    /**
     * Two things of very different size together: the big one back and to
     * the left, the small one near and to the right, neither in front of the
     * other.
     */
    apart: { far: { x: -2.5, z: -6.4 }, near: { x: 1.75, z: -3.4 } },
    /**
     * Two things of one kind side by side, both the same way off, so that
     * the only difference between them is the one the lesson is about.
     */
    level: { left: { x: -1.15, z: -4.6 }, right: { x: 1.45, z: -4.6 } },
    /**
     * The word over a thing, in solid letters, with its Hindi on a card
     * between the thing and the word. `letters` and `card` are how tall each
     * is, `gap` the air between the thing's top and the card's foot, `lift`
     * the air between the card and the letters, `widest` the most room the
     * word may take, and `back` how far behind the thing they hang.
     *
     * In "big and small" the two words are themselves big and small.
     */
    word: {
      loud: { letters: 0.9, card: 0.55, gap: 0.3, lift: 0.16, widest: 3.6, back: 0.3 },
      quiet: { letters: 0.42, card: 0.4, gap: 0.2, lift: 0.1, widest: 2, back: 0.3 },
      /** For two words that are neither of them big or small (LONG and SHORT, NEAR and FAR): both written the same size. */
      even: { letters: 0.68, card: 0.5, gap: 0.28, lift: 0.14, widest: 3, back: 0.3 },
    },
    /**
     * The lesson's title, both words on one line over the middle of the
     * lawn: the height of the letters' feet, how far off they hang, the air
     * between the two words, how tall each kind of word is written there, and
     * the Hindi card under them.
     */
    title: { y: 4.05, z: -6.6, gap: 0.55, widest: 5.6, letters: { loud: 0.9, quiet: 0.5, even: 0.72 }, card: { y: 3.28, height: 0.55 } },
  };
}
