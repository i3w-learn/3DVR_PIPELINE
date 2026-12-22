/**
 * Where things go on the farm with the cut bank (app/stages/vegbed.json), for
 * the under-the-ground lesson (tools/build/khet.js).
 *
 * Worked out in one place, for the reason the farm's own plan is: the land's
 * file that stands the bank in the lane and the tool that sets a carrot into
 * its cut must agree, and two sums drift. Numbers only, so the browser and
 * the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */
export function bedPlan() {
  return {
    /**
     * The bank: where the middle of its cut face meets the lane (`z` is the
     * cut itself, the bank lies behind it), how wide its flat top is, and how
     * high the ground line stands over the lane. Must match the `soilcut` in
     * the land's file.
     */
    bank: { x: 0, z: -3.6, wide: 4.4, high: 1.25 },
    /** The same place as tools/lib/clearing.js wants it, to hang a name over the middle of the bank. */
    stand: { x: 0, z: -3.6, top: 1.25 },
    /**
     * A vegetable's name in solid letters: the height of their feet, the
     * tallest they may be and the widest the word may be. A little higher and
     * nearer than on the farm: a plant on the bank stands taller than a
     * vegetable on the bale, and the name must clear it.
     */
    word: { y: 3.85, z: -4.4, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the plant and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 3.05, z: -4.4, height: 0.55 },
  };
}
