/**
 * Where the counting garden stands: the terrace of four steps, the twenty
 * flowers on it, and the number beside it.
 *
 * Plain numbers and nothing else, so that the app (phoolkyari.js, which
 * draws the garden) and the lesson's tool (tools/build/ginti.js, which says
 * where the number and its name go) read the same plan.
 *
 * Metres, in the land's own frame: the child sits at 0, looks down -z, and
 * +x is the child's right.
 */

/**
 * The terrace: four steps, five flowers to a step, and a wall behind the top
 * step, so that every row stands against the same earth.
 */
export const BED = {
  /** The middle of the terrace, left of the child's middle: the number stands on its right. */
  x: -0.492,
  /** How far off the front of the lowest step is. */
  front: -1.95,
  /** Flowers to a step, steps, and the room one flower has from side to side. */
  per: 5,
  tiers: 4,
  pitch: 0.41,
  /** How high the lowest step is, and how much higher each next one is. */
  first: 0.42,
  rise: 0.54,
  /** How far back each next step is, and how far behind its step's edge a flower stands. */
  step: 0.12,
  inset: 0.06,
  /** The terrace beyond the outermost flowers, each side, and how thick the wall behind the top step is. */
  margin: 0.057,
  back: 0.12,
};

/** One flower: how high its stem is and how big round its head is (a radius). */
export const FLOWER = { stem: 0.3, head: 0.19 };

/**
 * The four kinds, one to a step, from the lowest step up. Five of a kind is
 * a row, so a full row is five and the child can see 5, 10, 15 and 20
 * without counting.
 *
 *   petal, deep, tip  the petal's colour, at its foot and at its tip
 *   centre            the middle of the flower
 *   number            the colour its numbers are written in: deep enough
 *                     to read on the pale page
 *   mist              the colour of its scent, where the lesson shows one
 */
export const KINDS = [
  { name: 'gulabi', shape: 'round', petals: 5, petal: '#f43a86', deep: '#c0125c', tip: '#ff86b6', centre: '#ffd21c', number: '#e2357a', mist: '#ffb3d6' },
  { name: 'genda', shape: 'pompom', petals: 12, petal: '#ffa800', deep: '#ee6c00', tip: '#ffcf3a', centre: '#b84708', number: '#ee7600', mist: '#ffe08a' },
  { name: 'baingani', shape: 'star', petals: 6, petal: '#8a52f0', deep: '#5a25c9', tip: '#b392ff', centre: '#ffd21c', number: '#7b4be6', mist: '#d9c6ff' },
  { name: 'neela', shape: 'daisy', petals: 8, petal: '#2585f5', deep: '#0e52c4', tip: '#6db6ff', centre: '#fff0a0', number: '#1f66d6', mist: '#bfe0ff' },
];

/** How wide the terrace is, and where its far side is. */
export const BED_WIDE = BED.per * BED.pitch + 2 * BED.margin;
export const BED_BACK = BED.front - BED.tiers * BED.step - BED.back;

/**
 * How high step `row` is (0 is the lowest), and where its front is. Row
 * `BED.tiers` is the wall behind the top step.
 */
export const tierTop = (row) => BED.first + row * BED.rise;
export const tierFront = (row) => BED.front - row * BED.step;

/** Flower `i` (0 to 19): its step, its place in the row, and where its stem comes out of the grass. */
export function flowerAt(i) {
  const row = Math.floor(i / BED.per);
  const col = i % BED.per;
  return {
    row,
    col,
    x: BED.x + (col - (BED.per - 1) / 2) * BED.pitch,
    y: tierTop(row),
    z: tierFront(row) - BED.inset,
  };
}

/** How many flowers there are. */
export const FLOWERS = BED.per * BED.tiers;

/**
 * The stand the number is on: a block of the same earth as the terrace,
 * joined to its right side, with grass along its top edge. The number stands
 * in that grass and its Hindi name is on a cream plate on the block's front.
 *
 *   x          the middle of the block (its left side is the terrace's right)
 *   wide deep  how wide it is, and how far back it goes from the terrace's front
 *   tall       how high its top is
 */
export const STAND = { x: BED.x + BED_WIDE / 2 + 0.492, wide: 0.984, deep: 0.5, tall: 1.24 };

/** The plate the name is written on: its middle, how wide and tall it is, and the size of its letters (an em). */
export const PLATE = { x: STAND.x, y: 0.86, z: BED.front + 0.014, wide: 0.93, tall: 0.47, em: 0.367 };
