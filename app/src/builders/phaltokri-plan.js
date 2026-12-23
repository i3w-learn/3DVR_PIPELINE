/**
 * Where everything stands in the "fruits and their colours" lesson, and when
 * each thing happens: the plan of the fruit basket (phaltokri.js).
 *
 * Plain numbers and nothing else, so the tool that lays the lesson out
 * (tools/build/fruits.js) and the page that draws it read the same ones.
 *
 * The child sits at `0 1.25 0.2` and looks down the -z axis. Everything is
 * within a few metres of that seat: a low table across the picture, a girl
 * at its left end, a flat basket of ten fruits at its right end, and in the
 * middle the one fruit that is being named, with a round of colour behind it.
 *
 * In the teacher's flat picture (1280 by 720, with the caption over the
 * bottom of it) a thing H metres high at d metres from the seat is about
 * 437 * H / d dots high. The fruit that is named stands 1.7 m off and is
 * about a metre high: some 250 dots, more than a third of the picture.
 */

/** The page: one soft warm cream all round, overhead and underfoot. */
export const PAGE = '#fdf0d3';

/** The low table: its top, and how far it reaches to each side, to the front and to the back. */
export const TABLE = { top: 0.53, half: 1.95, front: -1.12, back: -2.24 };

/** The round board in the middle of the table that the named fruit stands on. */
export const STAND = { x: 0, z: -1.5, r: 0.36, high: 0.03 };

/** Where the named fruit stands: on the board. `foot` is the height its foot rests at. */
export const HERO = { x: 0, z: -1.5, foot: TABLE.top + STAND.high };

/**
 * The round of colour: a big round card standing behind the table, its
 * middle straight behind the middle of the fruit as the child sees it. It is
 * pale until the voice says the fruit's colour, and then the colour spreads
 * over it from the middle. The same place and the same size every time.
 */
export const ROUND = { x: 0, y: 0.96, z: -2.34, r: 0.88, pale: '#f7dfae' };

/**
 * The name: the word in solid letters and its Hindi on a card under it, over
 * the round, square to the child. One place and one letter height for every
 * fruit; `widest` is the room the longest word ("POMEGRANATE") has. `word`
 * is the height the letters stand on, and `hindi` the foot of the card.
 */
export const NAME = { z: -1.8, word: 2.03, hindi: 1.79, card: 0.2, most: 0.17, widest: 1.95 };

/** The girl: where she stands on the table, and how far she is turned towards the fruit, in degrees. */
export const CHILD = { x: -1.4, z: -1.95, yaw: 22 };

/**
 * The basket: a flat woven tray, tipped up to show its fruits. `park` is
 * where it stands while the fruits are named; `show` is the middle of the
 * picture, where it stands for "Hello kids!" and for the last picture.
 */
export const BASKET = {
  r: 0.56, lean: 28,
  park: { x: 1.38, z: -1.98, size: 1 },
  show: { x: 0, z: -1.62, size: 1.12 },
};

/** Where each of the ten fruits lies on the tray, across and up from its middle: three, four and three. */
export const SLOTS = [
  [-0.27, 0.3], [0, 0.32], [0.27, 0.3],
  [-0.405, 0.02], [-0.135, 0.03], [0.135, 0.03], [0.405, 0.02],
  [-0.27, -0.26], [0, -0.28], [0.27, -0.26],
];

/**
 * The ten fruits, in the order the lesson names them.
 *
 *   round   the colour that spreads over the round card behind it
 *   word    the colour of its name (a yellow is deepened: pale letters do not read on cream)
 *   size    how many times its drawn size it stands at when it is named (drawn about a metre high)
 *   mini    the same, in the basket
 *   act     what is seen when the voice says its second sentence (phaltokri.js)
 */
export const FRUITS = [
  { id: 'apple', round: '#ee3b2f', word: '#d62b1f', size: 1, mini: 0.27, act: 'open' },
  { id: 'banana', round: '#ffd426', word: '#d99a00', size: 0.98, mini: 0.25, act: 'peel' },
  { id: 'mango', round: '#ffb62e', word: '#e58300', size: 0.84, mini: 0.28, act: 'crown' },
  { id: 'orange', round: '#ff8a1e', word: '#ee6c00', size: 1, mini: 0.26, act: 'roll' },
  { id: 'grapes', round: '#8d4fc7', word: '#7b3fb3', size: 0.9, mini: 0.27, act: 'drop' },
  { id: 'watermelon', round: '#4fb556', word: '#2c8a3b', size: 0.97, mini: 0.24, act: 'slice' },
  { id: 'pineapple', round: '#ffc533', word: '#c98600', size: 0.82, mini: 0.23, act: 'spring' },
  { id: 'papaya', round: '#ffd426', word: '#dd9500', size: 0.98, mini: 0.27, act: 'open' },
  { id: 'pomegranate', round: '#ee3b2f', word: '#cf2338', size: 1, mini: 0.27, act: 'open' },
  { id: 'strawberry', round: '#ee3b2f', word: '#dc2430', size: 1, mini: 0.2, act: 'grow' },
];

/**
 * When things happen, in seconds of a fruit's own step.
 *
 * Every clip says the fruit's name by 1.6 s and its second sentence from
 * about 1.5 to 2.5 s on (it differs by language), ending by 4.8 s. So the
 * fruit is in its place and named by 1.05 s; the colour and the thing the
 * sentence says begin at about 2 s and are held until 5.5 s; and then the
 * fruit goes back to the basket, in full colour.
 *
 *   rise     it leaves the basket, and is big in the middle
 *   name     its name comes, is whole, begins to go, is gone
 *   colour   the round begins to fill, is full, begins to empty, is pale
 *   act      what the sentence says begins, is fully seen, begins to undo, is undone
 *   home     it leaves the middle, and is back in the basket
 */
export const TIMES = {
  rise: [0.15, 1.05],
  name: [0.65, 1, 6, 6.3],
  colour: [1.7, 2.4, 5.95, 6.55],
  act: [2.2, 3.1, 5.5, 6],
  /** A fruit that is cut open stays whole a little longer first, so that its colour is seen on the round before its inside is. */
  whole: 0.7,
  home: [6.3, 7.25],
};

/**
 * The last step, the strawberry's ("small and red"): it stands SMALL beside
 * the watermelon, which comes and parks behind it; then the watermelon goes
 * home and the strawberry grows, so its seeds and its green cap are seen.
 * The lesson has no line after it, so the step is held longer for one last
 * picture: the basket comes back to the middle with all ten in colour.
 */
export const LAST = {
  small: { x: 0, z: -1.3, high: 0.31 },
  melon: { x: 0.1, z: -2.02, comes: [2.5, 3.4], goes: [4.7, 5.5] },
  grow: [5.3, 6.2],
  name: [0.65, 1, 9.2, 9.5],
  colour: [1.7, 2.4, 9.15, 9.75],
  home: [9.5, 10.45],
  basket: [10.8, 11.8],
  title: [11.65, 12.0],
  hops: { from: 12.1, gap: 0.13, again: 1.75 },
};

/** How long a step stays up, in milliseconds. No step is shorter than it was. */
export const LENGTH = { hello: 7000, fruit: 8500, last: 16000 };

const RAD = Math.PI / 180;

/** Where the basket is and how big, on step `step` (1 is "Hello kids!") at `t` seconds into it. */
export function basketAt(step, t) {
  const ease = (k) => { const c = k < 0 ? 0 : k > 1 ? 1 : k; return c * c * (3 - 2 * c); };
  let k = 1; // parked
  if (step <= 1) k = 0;
  else if (step === 2) k = ease(t / 0.9);
  else if (step === FRUITS.length + 1) k = 1 - ease((t - LAST.basket[0]) / (LAST.basket[1] - LAST.basket[0]));
  const { park, show } = BASKET;
  const size = show.size + (park.size - show.size) * k;
  return {
    x: show.x + (park.x - show.x) * k,
    y: TABLE.top + size * (BASKET.r * Math.cos(BASKET.lean * RAD) + 0.04),
    z: show.z + (park.z - show.z) * k,
    size,
  };
}

/** Where fruit number `n` lies when the basket is at `basket` (see `basketAt`): the middle of the fruit. */
export function slotAt(n, basket) {
  const [x, y] = SLOTS[n];
  const lean = BASKET.lean * RAD, out = 0.11;
  return {
    x: basket.x + basket.size * x,
    y: basket.y + basket.size * (y * Math.cos(lean) + out * Math.sin(lean)),
    z: basket.z + basket.size * (-y * Math.sin(lean) + out * Math.cos(lean)),
  };
}
