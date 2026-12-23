/**
 * The plan of the vegetable market: where everything is, and when.
 *
 * Two things read it. The lesson's tool (tools/build/vegetables.js) lays the
 * lesson out by it, and the market itself (sabzistall.js) draws the stall and
 * moves the vegetables by it. Kept in one place so that the name of a
 * vegetable is never put where the vegetable is going to be.
 *
 * Numbers only: nothing here draws, so the tool can read it without a
 * browser. Metres and degrees; the child sits at 0 0.2 and looks at -z.
 *
 * ## The picture, from the child's seat
 *
 * One small stall in the middle of a plain page. From the top down: the
 * striped awning; an open window under it, which is where a name goes; then
 * the two rows of crates. The seller stands to its left and the girl who has
 * come to buy stands to its right, her bag on an upturned crate beside her.
 * The vegetable that is being named comes forward out of its crate to the
 * middle of the picture, in front of the crates and under its name.
 */

/** The page: one pale sky all round, the same as the other lessons of this kind. */
export const PAGE = '#cde6f7';

/** The stall. `front` and `back` are the cart's bed; `bed` and `riser` are the heights the two rows of crates stand on. */
export const STALL = {
  wide: 2.14,
  front: -1.93,
  back: -2.72,
  bed: 0.72,
  riser: 1.04,
  riserFront: -2.33,
  /** The two posts, at the front corners. */
  post: { x: 1.16, z: -1.9, top: 2.34 },
  /** The awning: its front edge, its back edge, and how far the scalloped cloth hangs. */
  awning: { half: 1.28, front: -1.78, eave: 2.34, back: -2.72, ridge: 3.15, hang: 0.3, stripes: 9 },
};

/** A crate, and where the two rows of five stand. Each is tipped up at the back to face the child. */
export const CRATE = {
  wide: 0.37, deep: 0.28, high: 0.15, tilt: 22, pitch: 0.405,
  rows: [{ y: STALL.bed, z: -2.11 }, { y: STALL.riser, z: -2.52 }],
};

/** The foot of crate `i` (0 to 4, left to right) of row `row` (0 in front). */
export function crateAt(row, i) {
  return { x: (i - 2) * CRATE.pitch, y: CRATE.rows[row].y, z: CRATE.rows[row].z };
}

/** Where the vegetable of the moment hangs: the middle of the picture, close to the child. */
export const HERO = { x: 0, y: 0.92, z: -1.36 };

/** The sheet of the page that comes down between it and the stall, and how much of the stall it hides. */
export const VEIL = { z: -1.62, most: 0.7 };

/** The name: the feet of the English word, the foot of the Hindi card, and how far off both are. */
export const NAME = { z: -1.55, word: 1.7, hindi: 1.43, card: 0.2, most: 0.175, widest: 1.74 };

/** The girl's bag: on an upturned crate (`stool` high) beside the stall. `mouth` is the height of its rim. */
export const BAG = { x: 1.46, z: -1.88, stool: 0.4, high: 0.44, wide: 0.42, deep: 0.24, mouth: 0.84 };

/** The two people. `tall` is how tall each is drawn. */
export const SELLER = { model: 'didi2', x: -1.74, z: -2.12, yaw: 28, tall: 1.55 };
export const BUYER = { model: 'realgirl', x: 2.0, z: -2.04, yaw: -32, tall: 1.12 };

/** The balance that hangs from an arm on the right-hand post. */
export const BALANCE = { x: 1.55, y: 1.9, z: -1.9, arm: 2.02 };

/**
 * The ten vegetables, in the order the lesson says them.
 *
 * `slot` is its crate: [row, place]. They are set out for their colours, no
 * two alike side by side, not in the order they are said.
 * `rest` is how it lies in its crate and `hero` how it is held up: `size` is
 * metres along its longest side, `lean` tips it over (degrees, to the left),
 * and `y` holds it at a height of its own (one that grows needs room over it).
 * `act` is what the second sentence says of it, which is then seen:
 *   colour  a soft light of its own colour comes up behind it
 *   long    the same, and it grows longer
 *   round   it rolls, as only a round thing can
 *   big     it swells, then rolls
 *   leaves  green leaves open out all round it
 * `rock` is for one whose back is nothing to look at: it turns a little each
 * way and never right round.
 */
export const VEGETABLES = [
  { id: 'carrot', model: 'realcarrot2', slot: [0, 0], rest: { size: 0.42, lean: 52 }, hero: { size: 0.8, lean: 14 }, act: 'long', light: '#ffb061' },
  { id: 'potato', model: 'realpotato', slot: [0, 1], rest: { size: 0.29, lean: 0 }, hero: { size: 0.66, lean: 0 }, act: 'colour', light: '#cfa06a' },
  { id: 'tomato', model: 'realtomato2', slot: [0, 2], rest: { size: 0.31, lean: 0 }, hero: { size: 0.7, lean: 0 }, act: 'colour', light: '#ff8d82' },
  { id: 'onion', model: 'realredonion', slot: [0, 4], rest: { size: 0.31, lean: 0 }, hero: { size: 0.62, lean: 0 }, act: 'round', light: '#f3a6c8' },
  { id: 'cabbage', model: 'realcabbage', slot: [1, 0], rest: { size: 0.34, lean: 0 }, hero: { size: 0.64, lean: 0, y: 0.88 }, act: 'leaves', light: '#bfe6a0' },
  { id: 'cauliflower', model: 'realcauliflower7', slot: [1, 2], rest: { size: 0.34, lean: 0 }, hero: { size: 0.7, lean: 0 }, act: 'colour', light: '#ffffff', rock: true },
  { id: 'brinjal', model: 'realbrinjal2', slot: [1, 1], rest: { size: 0.4, lean: -36 }, hero: { size: 0.76, lean: -12 }, act: 'colour', light: '#c9a3ea' },
  { id: 'pumpkin', model: 'realpumpkin', slot: [1, 3], rest: { size: 0.34, lean: 0 }, hero: { size: 0.58, lean: 0, y: 0.86 }, act: 'big', light: '#ffc078' },
  { id: 'capsicum', model: 'realcapsicumlight', slot: [0, 3], rest: { size: 0.3, lean: 0 }, hero: { size: 0.66, lean: 0 }, act: 'colour', light: '#9fe088' },
  { id: 'corn', model: 'realcorncob', slot: [1, 4], rest: { size: 0.42, lean: 40 }, hero: { size: 0.8, lean: 12 }, act: 'colour', light: '#ffe986' },
];

/**
 * Where the middle of a vegetable is as it lies in its crate. The crate is
 * tipped, so its bed is higher at the back; the vegetable lies in the straw
 * a little above the bed, by half its own height as it lies.
 */
export function restOf(veg, size) {
  const foot = crateAt(...veg.slot);
  const lean = (Math.abs(veg.rest.lean) * Math.PI) / 180;
  const k = veg.rest.size / Math.max(size.height, size.width, size.depth);
  const tall = (size.height * Math.cos(lean) + size.width * Math.sin(lean)) * k;
  return { x: foot.x, y: foot.y + 0.1 + tall * 0.42, z: foot.z + 0.015 };
}

/** Where its foot must be put for its middle to be at `middle`: it is turned about its middle, not its foot. */
export function footOf(middle, lean, half) {
  const a = (lean * Math.PI) / 180;
  return { x: middle.x + half * Math.sin(a), y: middle.y - half * Math.cos(a), z: middle.z };
}

/** The last picture: all ten in two rows of five, in the order they were said. */
export const ROWS = { z: -1.5, y: [1.6, 0.97], pitch: 0.455, size: 0.5 };
export function rowAt(n) {
  return { x: ((n % 5) - 2) * ROWS.pitch, y: ROWS.y[n < 5 ? 0 : 1], z: ROWS.z };
}

/**
 * When things happen, in seconds from the beginning of a step.
 *
 * A step that names a vegetable: it comes up out of its crate (`rise`), its
 * name comes (`name`), what is said of it is seen (`act`), then it goes into
 * the bag (`drop`) and is out of sight in it by `gone`. The longest recording
 * of such a step is 5.5 seconds, so nothing leaves before the voice is done.
 */
export const TIMES = {
  rise: [0.15, 1.15],
  name: [0.75, 1.1, 5.85, 6.2],
  act: [2.5, 5.7],
  veil: [0.15, 0.95, 5.95, 6.75],
  drop: [6.2, 7.15],
  gone: 7.4,
  /** The first step: each vegetable gives a little hop in its crate, one after another. */
  wave: { from: 2.9, gap: 0.17, long: 0.5 },
  /** The last step, after the corn is in the bag: they come out of it one by one into their rows, and cheer. */
  finale: { from: 7.9, gap: 0.2, fly: 0.8, cheer: [10.9, 11.7] },
};

/** How long each kind of step lasts, in milliseconds. */
export const LENGTH = { hello: 7000, vegetable: 9000, last: 13500 };
