/**
 * Where things stand on the playing ground (app/stages/sportsground.json),
 * for the lesson on the things each game is played with
 * (tools/build/sports.js).
 *
 * The ground has no board and no table. A strip of pale rolled earth, the
 * pitch, runs away from the child down the middle of the grass, and the
 * thing being named stands on it, in the sun, much larger than life (a
 * shuttlecock at its real size is a speck), with its name in the air just
 * over it. The plan has the same shape as the park lawn's
 * (app/src/builders/size-plan.js), so the same kit (tools/lib/lawn.js) hangs
 * the words.
 */

/**
 * One colour for each game, kept through its two steps (the thing, and then
 * the game): strong enough to read against a pale sky and against trees.
 */
export const SPORT_COLOURS = {
  title: '#c2185b',
  cricket: '#c62828',
  football: '#0d47a1',
  badminton: '#7b2fbe',
  hockey: '#00838f',
  basketball: '#e2600d',
  tennis: '#ad1457',
};

export function groundPlan() {
  return {
    /** One thing alone on the pitch, and where the second thing of its game comes up beside it. */
    alone: { x: 0, z: -3.3 },
    beside: { x: 1.05, z: -3 },
    /**
     * A name over a thing, in solid letters, with its Hindi on a card
     * between the thing and the letters. `letters` and `card` are how tall
     * each is, `gap` the air between the thing's top and the card's foot,
     * `lift` the air between the card and the letters, `widest` the most
     * room the word may take, and `back` how far behind the thing they hang.
     */
    word: {
      name: { letters: 0.6, card: 0.46, gap: 0.24, lift: 0.13, widest: 4.2, back: 0.3 },
      /** Over the goal and the hoop, which stand further off: written larger, to be read as easily. */
      far: { letters: 0.9, card: 0.64, gap: 0.28, lift: 0.16, widest: 5, back: 0.3 },
    },
    /** The lesson's title over the middle of the ground, and the Hindi card under it. */
    title: { y: 3.7, z: -6.4, gap: 0.5, widest: 6.2, letters: { name: 0.9, far: 0.9 }, card: { y: 2.9, height: 0.6 } },
  };
}
