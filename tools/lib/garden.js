/**
 * Where things go in the garden of the plant lessons, worked out in one
 * place: the two land files (app/stages/gardenbed.json, gardenstand.json)
 * and the tools (tools/build/germination.js, flowers.js) must agree about
 * where the bank and the platform are, and two sums drift. (The parts of a
 * plant are no longer taught in the garden: tools/build/plantparts.js lays
 * them out on a plain page of its own, app/stages/plantstudio.json.)
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * The garden with the bank of earth cut open (gardenbed.json).
 *
 * `bank` is the bank: where the middle of its cut face meets the grass (`z`
 * is the cut itself, the bank lies behind it), how wide its flat top is, and
 * how high the ground line stands. It must match the `soilcut` in the land's
 * file. `stand` is the same place as tools/lib/clearing.js wants it, to hang
 * a name over the middle of the bank. `word` and `hindi` are where the name
 * hangs: the height of the letters' feet, the tallest they may be, the widest
 * the word may be; and the height of the Hindi card's foot and of the card.
 */
export function bedPlan() {
  return {
    bank: { x: 0, z: -3.2, wide: 4.4, high: 1.1 },
    stand: { x: 0, z: -3.2, top: 1.1 },
    // High and not big: what is taught is the plant, and the higher the name hangs the taller the plant under it may be.
    word: { y: 4.16, z: -4.4, most: 0.55, widest: 4.4 },
    hindi: { y: 3.6, z: -4.4, height: 0.45 },
    /** A thing in the earth lies this far in front of the cut, so its near half stands out of it. */
    proud: 0.04,
    /** A plant on the grass stands this far behind the edge of the cut. */
    behind: 0.05,
  };
}

/**
 * The garden with the low wooden platform (gardenstand.json): where the
 * platform lies, how high its top is and how wide and deep it is (it must
 * match the platform in the land's file), and where a flower's name hangs.
 */
export function standPlan() {
  return {
    stand: { x: 0, z: -3, top: 0.24, wide: 3.2, deep: 1.7 },
    // High and not big, as over the bank: the higher the name hangs, the taller the flower under it may be.
    word: { y: 4.3, z: -4.9, most: 0.58, widest: 4.6 },
    hindi: { y: 3.72, z: -4.9, height: 0.46 },
  };
}
