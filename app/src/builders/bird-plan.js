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
 * the penguin takes the dark blue of its coat. Only the owl's is pale, the gold
 * of its eyes, because the owl's step is at night (nightfall.js) and a brown
 * name is lost in the dark.
 */
export const BIRD_COLOURS = {
  hello: '#d9480f',
  crow: '#2b2b2b',
  sparrow: '#9c6426',
  pigeon: '#7b3fb5',
  parrot: '#1456b8',
  hen: '#b3261e',
  owl: '#ffc94d',
  duck: '#0f7a4a',
  eagle: '#5b3a1e',
  flamingo: '#e0457b',
  penguin: '#1f2f55',
};

/**
 * The bird lake (app/stages/birdlake.json, written by tools/build/birds.js):
 * each bird is in the place where one would see it, and those places are all
 * within a small turn of the head from the child's seat.
 *
 * The near shore of the lake is four and a half metres ahead. A dead tree
 * leans out on the left, and its long bare limb comes across in front of the
 * water at the height of the child's eyes: that is where a crow, a parrot and
 * an owl come down. Under it on the bank stands a stone bird bath. On the
 * right, on the bank, is the hen's nest. Pigeons feed on the ground in the
 * middle. The duck and the flamingos are in the lake, and the eagle over it.
 */
export function lakePlan() {
  /** The water: its middle, its half size towards the child, how much longer it is across, and the height of its top. */
  const lake = { x: 2.5, z: -21.5, radius: 17, stretch: 1.7, level: 0.078 };

  /**
   * The old tree: each limb a line of `x y z thickness`. The third point from
   * the end of the long limb is where a bird sits (`bough`).
   */
  const limbs = [
    [[-2.95, -0.15, -4.35, 0.24], [-2.8, 0.45, -4.3, 0.17], [-2.6, 1.05, -4.2, 0.15], [-2.5, 1.75, -4.25, 0.11], [-2.75, 2.35, -4.4, 0.075], [-2.7, 2.75, -4.5, 0.05]],
    [[-2.62, 0.95, -4.2, 0.12], [-2.0, 1.2, -3.85, 0.095], [-1.3, 1.31, -3.5, 0.08], [-0.6, 1.27, -3.3, 0.07], [0, 1.26, -3.2, 0.062], [0.5, 1.33, -3.2, 0.045], [0.85, 1.5, -3.3, 0.018]],
    [[-1.3, 1.31, -3.5, 0.05], [-1.16, 1.55, -3.62, 0.033], [-1.22, 1.82, -3.72, 0.012]],
    [[-2.5, 1.7, -4.25, 0.07], [-2.05, 2.05, -4.5, 0.045], [-1.85, 2.5, -4.6, 0.018]],
    [[-2.6, 1.0, -4.2, 0.08], [-3.3, 1.5, -4.0, 0.055], [-3.75, 2.2, -4.1, 0.02]],
    [[-0.6, 1.27, -3.3, 0.035], [-0.5, 1.1, -3.42, 0.022], [-0.28, 0.98, -3.5, 0.009]],
  ];

  return {
    lake,
    limbs,
    /** Where a bird sits on the long limb: the top of the bark there. */
    bough: { x: 0, y: 1.315, z: -3.2 },
    /** The bird bath on the bank: where it stands, how wide and how tall it is grown, and the height of its rim and of the water in it. */
    bath: { x: -0.95, z: -2.8, wide: 1.85, tall: 0.95, rim: 0.852, water: 0.815 },
    /** The hen's nest: where it lies, how many times life size, and the height of the straw the eggs lie on. */
    nest: { x: 1.45, z: -2.95, grow: 2.7, floor: 0.25 },
    /** The middle of the bare ground where the pigeons feed. */
    feed: { x: 0.55, z: -2.95 },
    /** Where the child is for the penguin: a shore of ice and snow, far off to one side of the lake. */
    ice: { x: 420, z: 0 },
    /** A bird's name in solid letters: the height of their feet, how far off, the tallest they may be and the widest. */
    word: { x: 0, y: 3.5, z: -4.9, most: 0.72, widest: 4.6 },
    /** Its Hindi name on a card under the letters: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.82, z: -4.9, height: 0.5 },
  };
}
