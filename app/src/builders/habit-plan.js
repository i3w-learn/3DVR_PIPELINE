/**
 * Where things go in the wash yard (app/stages/washroom.json), and the colour
 * each good habit's name is written in.
 *
 * Worked out in one place, for the reason the vegetable farm's plan is: the
 * place's file that stands a platform in the yard and the tool that stands a bar
 * of soap on that platform (tools/build/goodhabits.js) must agree, and two sums
 * drift. Numbers only, so the browser and the tool can both read it.
 *
 * All in the place's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Strong, and all different, so that a new colour says "a new thing". None is
 * grey, white or blue: the names hang against the sky. The milk is white and
 * the towel is white, and a white name would be lost in the clouds, so each
 * takes a colour of its own instead.
 */
export const HABIT_COLOURS = {
  hello: '#6a2c91',
  toothbrush: '#0f8a32',
  soap: '#d6336c',
  towel: '#e8590c',
  comb: '#9c6426',
  fruits: '#d42a20',
  milk: '#1f8a70',
  namaste: '#d99a00',
  /** The two words stood on the platform in the last step. */
  please: '#d6336c',
  thanks: '#0f8a32',
};

/** The yard has no board: the thing being named stands on a low wooden platform, and its name hangs in the air over it. */
export function yardPlan() {
  return {
    /**
     * The platform: where it stands, how high its top is and how wide that top
     * is. Must match the platform in the place's file. It is low, far under
     * the child's eye, so the child looks down on its top and sees the thing's
     * shadow lying on the wood and running off it onto the floor.
     */
    stand: { x: 0, z: -4.3, top: 0.255, wide: 2.55 },
    /** The most room a thing may take front to back. */
    deep: 1.5,
    /** The thing's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.25, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the thing and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.45, z: -4.7, height: 0.55 },
  };
}
