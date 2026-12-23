/**
 * The shapes lesson's page (app/stages/shapepage.json): where things stand,
 * how big they are, and which thing belongs to which shape.
 *
 * Numbers and names only, so the browser (shapematch.js, which draws it) and
 * the tool that lays the lesson out (tools/build/shapes.js) read one plan:
 * the tool hangs a thing's name over the place the browser stands it.
 *
 * All in the land's own space: the child stands at 0 0 0, eyes 1.25 m up,
 * and looks along -z at a low table two metres off.
 */

/** The table: how high its top is, where its middle is, how wide and deep. */
export const TABLE = { top: 0.62, z: -2.0, wide: 3.5, deep: 0.8 };

/**
 * The places on the table, in metres from the table's middle.
 *
 *   hero     the thing being named: the middle of the box it must fit, and
 *            that box (a clock a metre across is right on this page: it is
 *            the biggest thing in the picture, and the circle in it cannot
 *            be missed)
 *   pal      the shape itself, small, standing at the left and looking on
 *   parked   where the things already named wait, small, at the right, so by
 *            the third thing the whole family is in view
 */
export const SPOT = {
  hero: { x: 0.05, wide: 1.34, high: 1.0 },
  pal: { x: -1.2, size: 0.44 },
  parked: [{ x: 1.0 }, { x: 1.38 }],
  parkedSize: 0.32,
};

/** Where the ten shapes stand to say hello: five on the table and five on a step behind. */
export const HELLO = { size: 0.42, apart: 0.58, front: 0.16, back: -0.24, step: 0.5 };

/**
 * How big each outline is, in its own units (app/src/builders/shapes.js draws
 * them about one unit across): [left, right, bottom, top].
 */
export const BOX = {
  circle: [-0.5, 0.5, -0.5, 0.5],
  square: [-0.5, 0.5, -0.5, 0.5],
  triangle: [-0.55, 0.55, -0.48, 0.48],
  rectangle: [-0.7, 0.7, -0.4, 0.4],
  oval: [-0.68, 0.68, -0.42, 0.42],
  star: [-0.552, 0.552, -0.469, 0.58],
  diamond: [-0.42, 0.42, -0.6, 0.6],
  heart: [-0.57, 0.57, -0.5, 0.53],
  crescent: [-0.39, 0.391, -0.52, 0.52],
  semicircle: [-0.6, 0.6, -0.3, 0.3],
};

/**
 * The ten shapes in the order the lesson says them, and the three things of
 * each. `turn` is how many quarter turns (anticlockwise) the outline makes to
 * lie on the thing: a door is a rectangle stood on end, a slice of pizza a
 * triangle with its point down. `hover` lifts a thing that flies or stands on
 * a stick (a balloon, a kite, a star on a wand) off the table, in metres, and
 * `scale` makes it that much smaller than its box allows (a hat with a bobble
 * on top, a banana that would be wider than a door).
 */
export const FAMILIES = [
  { id: 'circle', things: [{ id: 'clock' }, { id: 'plate' }, { id: 'biscuit' }] },
  { id: 'square', things: [{ id: 'carrom' }, { id: 'window' }, { id: 'dice' }] },
  { id: 'triangle', things: [{ id: 'pizza', turn: 2 }, { id: 'samosa' }, { id: 'hat', scale: 0.9 }] },
  { id: 'rectangle', things: [{ id: 'door', turn: 1 }, { id: 'book' }, { id: 'phone', turn: 1 }] },
  { id: 'oval', things: [{ id: 'egg', turn: 1 }, { id: 'mirror', turn: 1 }, { id: 'lemon' }] },
  { id: 'star', things: [{ id: 'starfish' }, { id: 'gold', hover: 0.28 }, { id: 'red', hover: 0.14 }] },
  { id: 'diamond', things: [{ id: 'kite', hover: 0.2 }, { id: 'card' }, { id: 'patang', hover: 0.2 }] },
  { id: 'heart', things: [{ id: 'balloon', hover: 0.26 }, { id: 'chocolates' }, { id: 'lollipops', hover: 0.36 }] },
  { id: 'crescent', things: [{ id: 'moon' }, { id: 'banana', turn: 1, scale: 0.82 }, { id: 'cashew', turn: 2, scale: 0.9 }] },
  { id: 'semicircle', things: [{ id: 'slice', turn: 2 }, { id: 'fan' }, { id: 'bowl', turn: 2 }] },
];

/** The box of an outline after `turn` quarter turns. */
export function turnedBox(kind, turn = 0) {
  let [l, r, b, t] = BOX[kind];
  for (let i = 0; i < ((turn % 4) + 4) % 4; i += 1) [l, r, b, t] = [-t, -b, l, r];
  return [l, r, b, t];
}

/**
 * Metres to an outline's unit when it is the hero: as big as its box lets it
 * be, with what it hovers over the table taken off the box's height.
 */
export function heroSize(kind, turn = 0, scale = 1, hover = 0) {
  const [l, r, b, t] = turnedBox(kind, turn);
  const size = Math.min(SPOT.hero.wide / (r - l), (SPOT.hero.high - hover) / (t - b)) * scale;
  return Math.floor(size * 100) / 100;
}

/** One thing of one shape, as the plan has it. */
export function thingOf(kind, id) {
  return FAMILIES.find((family) => family.id === kind)?.things.find((thing) => thing.id === id) ?? null;
}

/**
 * The colour of the page behind each shape's four steps: pale, and far from
 * the colours of that shape's things, so a yellow moon is not on a yellow
 * page. `hello` is the page the lesson opens on.
 */
export const PAGES = {
  hello: '#fff4dc',
  circle: '#dcecfb',
  square: '#ffe9dc',
  triangle: '#e9e4fb',
  rectangle: '#dff3e6',
  oval: '#d9f0f1',
  star: '#dde4fb',
  diamond: '#fff2cf',
  heart: '#dff0fb',
  crescent: '#e3dcf6',
  semicircle: '#fdf0d4',
};
