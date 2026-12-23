/**
 * What the four sum lessons share: adding and taking away with real things
 * on a wooden table, in a room of one colour (app/stages/sumstudio.json).
 *
 *   tools/build/addsingle.js    math-ukg-add-single    2 + 3 = 5
 *   tools/build/subsingle.js    math-ukg-sub-single    5 - 2 = 3
 *   tools/build/adddouble.js    math-ukg-add-double    12 + 6 = 18
 *   tools/build/subdouble.js    math-ukg-sub-double    18 - 6 = 12
 *
 * They were on the counting board in number land: a school hall full of
 * toys, a pink board, ten boxes of which most stood empty, and the tens as
 * small trays on a rack over the top. Here there is nothing but the sum:
 *
 *   - a wall and floor of one warm colour, and nothing else in the room;
 *   - a table of light wood straight ahead of the child, a little below
 *     their eyes, with the things standing on it in one row, each in front
 *     of a solid pale card that carries its count in white on a band of the
 *     colour of its number;
 *   - the sum written big over them, left to right as it is said, and in
 *     the middle of the picture at every moment: what is written slides
 *     aside as the next part of it arrives;
 *   - an open basket at the right end of the table in the taking-away
 *     lessons, tipped towards the child. A thing that is taken away jumps
 *     off the table into it and is seen lying there.
 *
 * Only what a sum is about is on the table: no empty boxes.
 *
 * ## The colours
 *
 * Each colour of the written sum is a colour on the things: the first number
 * is blue (its cards pale sky), the sign and the second number purple (pale
 * lilac), and the answer green (pale mint). Nothing is ever struck out: a
 * cross says "wrong". The things that are to be taken away stand apart from
 * the ones that stay, on lilac cards that lean towards the basket, and then
 * they go.
 *
 * ## Tens and ones
 *
 * A number above ten is tens and ones, as the counting lessons taught it
 * (tools/build/counting.js): a ten is a tray of ten balls, a one is a single
 * ball. A tray is the same coral tray wherever it is, so that "ten" is one
 * thing the child knows by sight; its count (10, 20, 30) stands on a tab in
 * the colour of its number. When the child first sees a tray it fills, ball
 * by ball, and only then says 10. In a sum with ones as well, the trays
 * stand on an open shelf along the back of the table, over the ones; in a
 * sum of whole tens they stand on the table itself. The ones are counted on
 * from the tens (10 on the tray, then 11, 12), so the last count is the
 * number itself.
 *
 * ## One of everything for each thing it does
 *
 * A step's seconds begin at nothing each time (app/src/behaviours/perform.js),
 * so a thing that moves in one step and stands in the next is two objects:
 * one that plays its part, and one that stands. The lessons show whichever
 * the step needs. They are never shown together.
 */

import fs from 'node:fs/promises';

import { SPACING, letterHeight } from './board.js';
import { relative, stageFile } from './paths.js';
import { at } from './shelf.js';

export const STAGE = 'sumstudio';

/** The first number, the second number, and what they come to. */
export const FIRST = '#1557d6';
export const SECOND = '#7b2fbe';
export const ANSWER = '#0f8a32';
/** The solid pale colour of a card of each. */
const PALE = { [FIRST]: '#cfe3ff', [SECOND]: '#e8d5ff', [ANSWER]: '#cff3d6' };
const NAMES = { [FIRST]: 'First', [SECOND]: 'Second', [ANSWER]: 'Answer' };
/** The card the Hindi word of the title is written on. */
const CARD = '#ffedb8';

/** The one colour of the room. */
const PAGE = '#ffd978';

/** Where the child's eyes are. Must match the stage's `start`. */
const EYE = [0, 1.25, 0.2];

/**
 * The table: how deep it is and how far off its middle is, and how high its
 * top is. A lesson with tens has three things one over another (the ones,
 * the trays of ten, the written sum), so its table is a low one.
 */
const TABLE = { depth: 1.15, z: -3, top: { ones: 0.95, tens: 0.68 } };
/** The shelf along its back for the trays of ten: how far over the table its top is, and how deep it is. */
const SHELF = { rise: 0.85, depth: 0.5 };
/**
 * A tray of ten: how far apart two stand, its colours, and how tall it is
 * for its width, count and all (the same sums as `trayPlan` in
 * app/src/builders/sumtable.js).
 */
const TRAY = { gap: 0.08, colour: '#d8360c', ball: '#c6da2b', shape: 0.666 };
/** The basket the taken things jump into: its model, how wide it stands, and how far it is tipped towards the child. */
const BASKET = { model: 'realbasketlight', width: 0.85, tilt: 24, room: 1.12 };

/** Degrees a card leans towards the basket when its thing is about to be taken. */
const LEAN = 6;
/** The room left between two lots in one row, in places. */
const GAP = 0.5;

/** The things a sum can be about. None is blue, purple or green, so each shows against its card. */
export const THINGS = {
  // It floats on a short string, and rides up and down a little.
  balloon: { id: 'balloon', model: 'realredballoonlight', tall: true, float: 0.17 },
  teddy: { id: 'teddy', model: 'realteddylight' },
  apple: { id: 'apple', model: 'realapplewhole' },
  // It lies on its side as it was made, long and low; stood up on its end it is a mango a child would draw.
  mango: { id: 'mango', model: 'realmango', roll: 58 },
  football: { id: 'football', model: 'realsoccerball' },
  pumpkin: { id: 'pumpkin', model: 'realpumpkin' },
  // The one of the counting lessons (tools/build/counting.js): a ten there is a tray of ten of these.
  // In this room's bright light its own pale felt is nearly white, so it is drawn with less of its blue: the yellow-green of the balls in a tray.
  ball: { id: 'ball', model: 'realtennisball', tint: [0.86, 0.96, 0.42] },
};

const DEG = Math.PI / 180;
const r3 = (v) => Number(v.toFixed(3));
const p3 = (p) => p.map(r3);

/** The room: one colour all round and underfoot, and nothing in it. Written by every sum tool, the same each time. */
export async function writeStage() {
  const stage = {
    id: STAGE,
    _comment:
      'The page the four sum lessons are taught on (tools/lib/sums.js): one pale warm colour all round, overhead and underfoot, and nothing in it. ' +
      'The lessons stand a table of light wood in front of the child with the things of the sum on it and the sum written over them. ' +
      'They were in number land, a school hall full of toys round a board of ten boxes, and a child looked at the hall. ' +
      'Written by tools/lib/sums.js: change it there and lay a sum lesson out again; do not edit this file.',
    sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
    sun: {
      position: '-5 9 8',
      color: '#fff6e6',
      intensity: 2.1,
      _comment: 'To the left of the child and behind them: the front of everything on the table is in the light, and its shadow falls back and to the right.',
    },
    light: { sky: '#fff6e0', ground: '#ffdc8c', intensity: 0.35 },
    shadows: true,
    shadow: { extent: 9, mapSize: 3072, centre: '0 0 -2.6', contact: 0.3, contactLift: 0.012 },
    start: { position: at(...EYE), facing: 0 },
    props: [
      { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a6a2a', strength: 0.4 } },
    ],
  };
  const file = stageFile(STAGE);
  await fs.writeFile(file, `${JSON.stringify(stage, null, 2)}\n`);
  return relative(file);
}

/* ------------------------------------------------------------ the parts -- */

/**
 * The parts things play, as `perform` reads them: where a thing is at each
 * second of its step. Every place is a rest (`stop`) unless it says not, and
 * nothing overshoots (`exact`).
 */
const key = (t, place, more = {}) => ({ t: r3(t), at: p3(place), yaw: 0, stop: true, ...more });
const part = (path, more = {}) => ({ exact: true, ...more, path: [...path, { ...path[path.length - 1], t: 90 }] });

/** Stands at `from`, and between seconds `t0` and `t1` slides to `to`. */
const slide = (from, to, t0, t1) => [key(0, from), key(t0, from), key(t1, to)];

/** Not there until second `t`; then it swells into its place. */
const popIn = (place, t) => [
  key(0, place, { size: 0.001 }), key(t, place, { size: 0.001 }),
  key(t + 0.2, place, { size: 1.14 }), key(t + 0.34, place, { size: 1 }),
];

/** There until second `t`; then it shrinks to nothing. */
const popOut = (place, t) => [key(0, place, { size: 1 }), key(t, place, { size: 1 }), key(t + 0.18, place, { size: 0.001 })];

/** Not there until second `t`; then it drops into its place from a little above, and settles. */
const dropIn = (place, t, from = 0.55) => {
  const above = [place[0], place[1] + from, place[2]];
  return [
    key(0, above, { size: 0.001, squash: 1 }), key(t, above, { size: 0.001, squash: 1 }),
    key(t + 0.06, above, { size: 1, squash: 1 }), key(t + 0.42, place, { size: 1, squash: 0.86 }),
    key(t + 0.58, place, { size: 1, squash: 1 }),
  ];
};

/** Hangs a little above its place, there to be seen from the first moment, and at second `t` falls into it and settles. */
const fallIn = (place, t, from = 0.45) => {
  const above = [place[0], place[1] + from, place[2]];
  return [
    key(0, above, { squash: 1 }), key(t, above, { squash: 1 }),
    key(t + 0.34, place, { squash: 0.86 }), key(t + 0.5, place, { squash: 1 }),
  ];
};

/** Stands at `place`, and at second `t` gathers itself and hops `high` metres on the spot. */
const hop = (place, t, high) => [
  key(0, place, { squash: 1 }), key(t - 0.14, place, { squash: 1 }),
  key(t, place, { squash: 0.86, arc: high }), key(t + 0.4, place, { squash: 0.9 }),
  key(t + 0.54, place, { squash: 1 }),
];

/**
 * Everything a sum lesson is made of. `put` keeps one of each: the same
 * object under the same name is the same thing in every step that shows it.
 *
 * `tens`  the lesson has numbers above ten: its ones are smaller, there is a
 *         shelf for the trays when a sum needs one, and the sum is written
 *         smaller, over them.
 * `away`  a taking-away lesson: a basket stands at the right end of the
 *         table, and the rows keep clear of it.
 *
 * Every maker returns the names of what it made, as a list: a balloon is a
 * balloon and its string.
 */
export function sumKit({ library, font, tens = false, away = false }) {
  const objects = new Map();
  const put = (object) => { if (!objects.has(object.id)) objects.set(object.id, object); return object.id; };

  /* --------------------------------------------------- the furniture -- */

  /**
   * How wide the things and the basket may be together: within about 35
   * degrees to either side of straight ahead, which is as far as a child
   * looks without turning their head. The basket's own outer edge is a
   * little beyond that; nothing that is counted is.
   */
  const SPAN = away ? 4.75 : 4.3;
  const most = SPAN - (away ? BASKET.room : 0);
  const middle = away ? -BASKET.room / 2 : 0;
  const tableWidth = SPAN + 0.45;
  const TOP = tens ? TABLE.top.tens : TABLE.top.ones;
  const thingZ = tens ? -2.74 : -2.78;
  const cardZ = tens ? -3.02 : -3.12;
  const front = TABLE.z + TABLE.depth / 2;
  const shelfZ = TABLE.z - TABLE.depth / 2 + SHELF.depth / 2 - 0.02;
  /** How wide a tray of ten is here: three of them stand side by side, and in a taking-away lesson beside the basket. */
  const trayWide = away ? 1.1 : 1.25;

  const basketScale = BASKET.width / library[BASKET.model].width;
  const basketHigh = library[BASKET.model].height * basketScale;
  // Tipped about the middle of its foot, the front of the foot would go down through the table: so it is lifted by that much.
  const basketAt = [SPAN / 2 - BASKET.width / 2 + 0.05, TOP + 0.085, thingZ];
  /** The middle of its open mouth. */
  const mouth = [
    basketAt[0],
    basketAt[1] + basketHigh * Math.cos(BASKET.tilt * DEG),
    basketAt[2] + basketHigh * Math.sin(BASKET.tilt * DEG),
  ];

  const basketObject = () => ({
    id: 'basket', model: BASKET.model, contact: false,
    position: at(...basketAt),
    rotation: at(BASKET.tilt, 0, 0),
    scale: at(basketScale, basketScale, basketScale),
  });

  /**
   * The table and, in a taking-away lesson, the basket. Shown in every step.
   *
   * `shelf`  the shelf for trays of ten that stands on it: how long, and
   *          where its middle is (a row of trays says: `trays(…).shelf`).
   * `drops`  the seconds of this step at which something lands in the
   *          basket: it gives a little under each.
   */
  function furniture({ shelf = null, drops = [] } = {}) {
    const ids = [put({
      id: shelf ? `tableShelf${Math.round(shelf.width * 100)}at${Math.round(shelf.x * 100 + 1000)}` : 'table', build: 'sumtable', contact: false,
      params: {
        width: r3(tableWidth), depth: TABLE.depth, top: TOP,
        ...(shelf ? { rise: SHELF.rise, shelfDepth: SHELF.depth, shelfWidth: r3(shelf.width), shelfX: r3(shelf.x) } : {}),
      },
      position: at(0, 0, TABLE.z),
    })];
    if (!away) return ids;
    if (!drops.length) return [...ids, put(basketObject())];

    const rest = { pitch: BASKET.tilt, roll: 0, squash: 1 };
    const path = [key(0, basketAt, rest)];
    const times = [...drops].sort((a, b) => a - b);
    times.forEach((t, k) => {
      const next = times[k + 1] ?? t + 1;
      const beat = Math.min(0.13, (next - t) / 3);
      path.push(key(t - 0.02, basketAt, rest));
      path.push(key(t + beat, basketAt, { pitch: BASKET.tilt + 2.5, roll: k % 2 ? -3 : 3, squash: 0.93 }));
      path.push(key(t + beat * 2, basketAt, { pitch: BASKET.tilt, roll: k % 2 ? 1.5 : -1.5, squash: 1.03 }));
    });
    path.push(key(times[times.length - 1] + 0.45, basketAt, rest));
    return [...ids, put({ ...basketObject(), id: `basketAt${times.map((t) => Math.round(t * 10)).join('x')}`, perform: part(path) })];
  }

  /* ------------------------------------------------------ the things -- */

  /**
   * A row of `n` things on the table. `gapAfter` leaves room after that many
   * of them: between the two numbers of an adding sum, or between what stays
   * and what is taken. `tall` is a row of tall things (balloons): its cards
   * are taller.
   *
   * The things stand towards the front of the table and their cards behind
   * them. Seen from the child's seat a thing in front of its card looks
   * further out to the side than it is, so each card is moved out along the
   * line from the child's eyes through its thing, and is seen straight
   * behind it.
   */
  function row(n, { gapAfter = 0, tall = false } = {}) {
    const units = n + (gapAfter ? GAP : 0);
    const pitch = Math.min(tens ? 0.6 : 0.76, most / units);
    const total = pitch * units;
    const width = pitch - (tens ? 0.07 : 0.06);
    const spread = (EYE[2] - cardZ) / (EYE[2] - thingZ);
    /** Where thing `i` stands. */
    const x = (i) => middle - total / 2 + pitch * (i - 0.5) + (gapAfter && i > gapAfter ? pitch * GAP : 0);
    /** Where it stands before the gap has opened: the ones after it are still up against the others. */
    const shut = (i) => x(i) - (gapAfter && i > gapAfter ? pitch * GAP : 0);
    /** Where thing `i` of the first `gapAfter` stands while they are the only ones there: in the middle. */
    const alone = (i) => middle + pitch * (i - (gapAfter + 1) / 2);

    // A thing takes the card below its band; the band takes the count.
    const fit = tens
      ? { width: width * 0.78, height: width * 0.78, depth: 0.5 }
      : { width: width * 0.78, height: width * (tall ? 0.76 : 0.8), depth: 0.6 };
    const band = tens ? 0.27 : width * 0.44;
    const height = tens ? Math.min(SHELF.rise - 0.09, fit.height * 1.1 + band + 0.01) : width * (tall ? 1.52 : 1.36);
    return {
      key: `${n}${gapAfter ? `g${gapAfter}` : ''}`,
      n, pitch, gapAfter, x, shut, alone, fit, wide: total,
      card: { width, height, tab: band / height, x: (thingX) => EYE[0] + (thingX - EYE[0]) * spread },
      top: TOP + height,
      /** The middle of the gap between the two lots. */
      gapX: gapAfter ? (x(gapAfter) + x(gapAfter + 1)) / 2 : null,
    };
  }

  /**
   * A thing of `kind`, as big as fits in `fit`, standing at `x y z`. A kind
   * with a `roll` is stood up on its end, that many degrees: it is measured
   * as an egg turned that far, lifted by what then hangs under its foot and
   * moved over by how far its middle has gone to the side. `foot` is where
   * the object itself is, which is what a part it plays is written from.
   */
  function fitted(kind, id, fit, x, y, z) {
    const size = library[kind.model];
    if (!size) throw new Error(`${kind.model} is not in the library`);
    const a = (kind.roll ?? 0) * DEG;
    const [hw, hh] = [size.width / 2, size.height / 2];
    const across = 2 * Math.hypot(hw * Math.cos(a), hh * Math.sin(a));
    const up = 2 * Math.hypot(hw * Math.sin(a), hh * Math.cos(a));
    const scale = Math.floor(Math.min(fit.width / across, fit.height / up, fit.depth / size.depth) * 20) / 20;
    const float = kind.float ?? 0;
    const side = hh * Math.sin(a) * scale;
    const lift = (up / 2 - hh * Math.cos(a)) * scale;
    const foot = [x + side, y + float + lift, z];
    const object = { id, model: kind.model, contact: false, position: at(...foot), scale: at(scale, scale, scale) };
    if (kind.roll) object.rotation = at(0, 0, kind.roll);
    if (float) object.hover = { bob: 0.022, drift: 0.012, period: r3(2.9 + ((id.length * 37 + id.charCodeAt(id.length - 1)) % 10) / 9), beats: 0 };
    return { object, scale, foot, side, lift, wide: across * scale, high: up * scale, ring: Math.round(Math.min(0.55, (across * scale) / 2 + 0.04) * 100) / 100 };
  }

  /** Thing `i` of row `r`, of `kind`, as it stands at `x`: what every object of it starts from. */
  const body = (kind, r, i, x) => fitted(kind, `${kind.id}${i}of${r.key}`, r.fit, x, TOP, thingZ);

  /** The string a floating thing is held by: from the table up into its knot. */
  const string = (kind, id, x) => ({
    id: `${id}String`, build: 'balloonstrings', contact: false, castShadow: false,
    params: { ends: at(0, kind.float + 0.05, 0), radius: 0.008, bow: 0.03, color: '#8c7b6a' },
    position: at(x, TOP, thingZ),
  });

  /**
   * Thing `i` of row `r` standing at `x` (its own place in the row if none
   * is given). It falls into its place when it is first shown. `tag` names
   * it apart from the same thing standing somewhere else.
   */
  function thing(kind, r, i, { x = r.x(i), tag = '' } = {}) {
    // Only a thing that plays a part can be tinted: so a tinted one drops in as a part, each a moment after the one before.
    if (kind.tint) return player(kind, r, i, `In${tag}`, (foot) => fallIn(foot, 0.1 + 0.07 * (i - 1)), { x });
    const { object, ring } = body(kind, r, i, x);
    const id = `${object.id}${tag}`;
    const ids = [put({ ...object, id, ring, arrive: { how: 'fall', from: 0.45, duration: 0.7 } })];
    if (kind.float) ids.push(put({ ...string(kind, id, x), arrive: 'pop' }));
    return ids;
  }

  /**
   * Thing `i` of row `r` playing a part: `path` is where it is, second by
   * second (made by `slide`, `hop`, `dropIn` above, from its `foot`; `side`
   * is how far its foot is from the place it stands at).
   */
  function player(kind, r, i, tag, path, { x = r.x(i), more = {}, shadow = true } = {}) {
    const { object, foot, side } = body(kind, r, i, x);
    const id = `${object.id}${tag}`;
    // What turns it also holds it turned: a part says how it is turned at every place.
    const moves = path(foot, side).map((k) => (kind.roll ? { roll: kind.roll, ...k } : k));
    const ids = [put({ ...object, id, ...(shadow ? {} : { castShadow: false }), perform: part(moves, { ...(kind.tint ? { tint: kind.tint } : {}), ...more }) })];
    if (kind.float) {
      // Its string goes where it goes, from the table under it; it is not squashed with it.
      const down = moves.map(({ squash, ...k }) => ({ ...k, at: [k.at[0], r3(k.at[1] - kind.float), k.at[2]] }));
      ids.push(put({ ...string(kind, id, x), perform: part(down) }));
    }
    return ids;
  }

  /** Thing `i` standing in its place and, at second `t`, hopping on the spot: one of the things the answer counts. */
  const hopping = (kind, r, i, t) => player(kind, r, i, `Hop${Math.round(t * 100)}`, (foot) => hop(foot, t, 0.2), { more: { stretch: 0.14 } });

  /** Thing `i`, which stood at `from`, sliding to its place in the row between seconds `t0` and `t1`. */
  const sliding = (kind, r, i, from, t0, t1) => player(kind, r, i, 'Slide', (foot, side) => slide([from + side, foot[1], foot[2]], foot, t0, t1));

  /** Thing `i` dropping into its place at second `t`. */
  const dropping = (kind, r, i, t) => player(kind, r, i, 'Drop', (foot) => dropIn(foot, t));

  /**
   * The card behind a thing standing at `x` of row `r`, in `colour`, with
   * the count `n` on it. `lean`: it leans towards the basket. `path`: it
   * plays a part (see `player`); otherwise it swells into its place when it
   * is first shown.
   */
  function card(r, i, n, colour, { x = r.x(i), lean = false, tag = '', path = null } = {}) {
    const place = [r.card.x(x), TOP + 0.004, cardZ];
    const object = {
      id: `card${NAMES[colour]}${i}of${r.key}n${n}${lean ? 'Lean' : ''}${tag}`, build: 'countcard', contact: false, castShadow: false,
      params: {
        n, color: colour, fill: PALE[colour],
        width: r3(r.card.width), height: r3(r.card.height), tab: r3(r.card.tab), lean: lean ? LEAN : 0,
      },
      position: at(...place),
    };
    if (path) object.perform = part(path(place, (thingX) => [r.card.x(thingX), place[1], place[2]]));
    else object.arrive = 'pop';
    return [put(object)];
  }

  /**
   * The plus sign that stands on the table between the two numbers of row
   * `r`. Given a second `t`, it swells in then; given none, it is simply
   * there, as in a step after the one it came in.
   */
  function between(r, t = null) {
    const place = [r.gapX, TOP + r.card.height * 0.42, thingZ];
    const object = {
      id: `between${r.key}${t === null ? '' : `At${Math.round(t * 10)}`}`, build: 'sumsign', contact: false, castShadow: false,
      params: { sign: 'plus', size: r3(Math.min(0.3, r.pitch * 0.42)), color: SECOND, depth: 0.07 },
      position: at(...place),
    };
    if (t !== null) object.perform = part(popIn(place, t));
    return [put(object)];
  }

  /* ------------------------------------------------------ the basket -- */

  /**
   * Where `n` things lie in the basket, and how wide each may be there: one
   * row, or a little heap. Each is the middle of a thing, seen over the
   * basket's front edge.
   */
  function heap(n) {
    const rows = n <= 2 ? [n] : n === 3 ? [2, 1] : n === 4 ? [3, 1] : n === 5 ? [3, 2] : [3, 2, 1];
    const wide = n <= 3 ? 0.33 : 0.24;
    const places = [];
    rows.forEach((count, level) => {
      for (let k = 0; k < count; k += 1) {
        places.push([
          mouth[0] + (k - (count - 1) / 2) * wide * 1.04,
          mouth[1] - 0.1 + level * wide * 0.8,
          mouth[2] - 0.04 - level * 0.03,
        ]);
      }
    });
    return { wide, places };
  }

  /**
   * Something jumping off the table into the basket. It stands at `from`,
   * gathers itself, and at second `t` goes up and over in one hop, as big as
   * it is; over the basket it drops in, and lies there at `lie` (its foot),
   * `small` of its size. `before` is anything it does first (a slide).
   * Returns the path and the second it lands.
   */
  function jump(from, t, lie, small, { before = [], squashy = true } = {}) {
    const over = [lie[0], mouth[1] + 0.3, lie[2]];
    const far = Math.hypot(over[0] - from[0], over[1] - from[1]);
    const air = 0.6 + far * 0.07;
    const s = (v) => (squashy ? { squash: v } : {});
    const path = [
      ...(before.length ? before : [key(0, from, { size: 1, ...s(1) })]),
      key(t - 0.16, from, { size: 1, ...s(1) }),
      key(t, from, { size: 1, ...s(0.84), arc: 0.12 + far * 0.05 }),
      key(t + air, over, { size: 1, ...s(1.04), stop: false }),
      key(t + air + 0.24, lie, { size: small, ...s(0.9) }),
      key(t + air + 0.38, lie, { size: small, ...s(1) }),
    ];
    return { path, lands: t + air + 0.24 };
  }

  /**
   * The things of row `r` that are taken away, going into the basket. `who`
   * are their places in the row, in the order they go; `first` is the second
   * the first one jumps and `next` how long after it each next one does.
   * `open`: they first step aside from the others (between those seconds),
   * as the gap opens. Returns their names and the seconds they land.
   */
  function going(kind, r, who, { first, next, open = null, slots = heap(who.length), from = 0 }) {
    const ids = [];
    const lands = [];
    who.forEach((i, k) => {
      const t = first + next * k;
      const { wide, high, side, lift } = body(kind, r, i, r.x(i));
      const small = Math.min(1, slots.wide / Math.max(wide, high));
      const [sx, sy, sz] = slots.places[from + k];
      const lie = [sx + side * small, sy + (lift - high / 2) * small, sz];
      ids.push(...player(kind, r, i, `Going${Math.round(t * 10)}`, (foot) => {
        const before = open ? slide([r.shut(i) + side, foot[1], foot[2]], foot, open[0], open[1]).map((p) => ({ ...p, size: 1, squash: 1 })) : [];
        const { path, lands: when } = jump(foot, t, lie, small, { before });
        lands.push(when);
        return path;
      }, { more: { stretch: 0.12 }, shadow: false }));
    });
    return { ids, lands };
  }

  /** The same things lying in the basket, after they have gone. */
  function gone(kind, r, who) {
    const slots = heap(who.length);
    return who.map((i, k) => {
      const { object, scale, wide, high, side, lift } = body(kind, r, i, r.x(i));
      const small = Math.min(1, slots.wide / Math.max(wide, high));
      const [sx, sy, sz] = slots.places[k];
      return put({
        ...object, id: `${object.id}Gone`, castShadow: false,
        position: at(sx + side * small, sy + (lift - high / 2) * small, sz),
        scale: at(scale * small, scale * small, scale * small),
      });
    });
  }

  /* -------------------------------------------------------- the tens -- */

  /**
   * A row of `n` trays of ten on the shelf, over the row of ones `over`.
   * `gapAfter` leaves a little room after that many, between two numbers.
   * The shelf is as long as the longer of the two rows and a little more,
   * so no card under it stands across its end; `shelf` is what `furniture`
   * needs to build it. A sum of whole tens has no ones (`over` is nothing):
   * its trays stand along the back of the table itself, and `shelf` is
   * nothing too.
   */
  function trays(n, { gapAfter = 0, over = null } = {}) {
    const pitch = trayWide + TRAY.gap;
    const gap = gapAfter && gapAfter < n ? 0.2 : 0;
    const wide = pitch * n - TRAY.gap + gap;
    // The posts stand further back than the cards, so they look nearer the middle than they are: where there is
    // room the shelf is long enough for both to show clear of the outermost cards, leaning ones too.
    const room = away ? basketAt[0] - BASKET.width / 2 - 0.06 + tableWidth / 2 - 0.06 : tableWidth - 0.12;
    const long = Math.min(room, Math.max(wide + 0.34, over ? over.wide * 1.1 + (away ? 0.55 : 0.45) : 0));
    // In a taking-away lesson the shelf stops short of the basket.
    const centre = away ? Math.min(middle, basketAt[0] - BASKET.width / 2 - 0.06 - long / 2) : middle;
    const x = (t) => centre + pitch * (t - (n + 1) / 2) + (gap ? (t > gapAfter ? gap / 2 : -gap / 2) : 0);
    // With no ones under them there is nothing for a shelf to make room for: they stand on the table, along the back of it.
    const y = over ? TOP + SHELF.rise : TOP;
    return {
      key: `${n}${gapAfter ? `g${gapAfter}` : ''}${over ? `o${over.key}` : ''}`, n, x, y, z: shelfZ - 0.02,
      top: y + trayWide * TRAY.shape,
      shelf: over ? { width: long, x: centre } : null,
    };
  }

  const trayObject = (r, t, n, colour, params = {}) => ({
    id: `tray${NAMES[colour]}${t}of${r.key}n${n}`, build: 'tentray', contact: false,
    params: { n, color: colour, body: TRAY.colour, bed: PALE[colour], ball: TRAY.ball, width: trayWide, tilt: 5, ...params },
    position: at(r.x(t), r.y, r.z),
  });

  /**
   * Tray `t` of row `r`, in `colour`, with the count `n` tens on it (10, 20,
   * 30). `fill`: it is empty when the step begins and fills from that
   * second, a ball at a time. `lean`: it leans towards the basket. `hopAt`:
   * it hops on the spot at that second.
   */
  function tray(r, t, n, colour, { fill = null, lean = false, hopAt = null } = {}) {
    const object = trayObject(r, t, n, colour, { ...(fill === null ? {} : { fillFrom: fill, fillEvery: 0.07 }), ...(lean ? { lean: LEAN - 2 } : {}) });
    const tag = `${fill === null ? '' : 'Fill'}${lean ? 'Lean' : ''}${hopAt === null ? '' : `Hop${Math.round(hopAt * 100)}`}`;
    if (hopAt !== null) return [put({ ...object, id: `${object.id}${tag}`, perform: part(hop([r.x(t), r.y, r.z], hopAt, 0.13)) })];
    return [put({ ...object, id: `${object.id}${tag}`, ...(fill === null ? { arrive: 'pop' } : {}) })];
  }

  /** How long a tray takes to fill, and to say its count. */
  const FILL = 1;

  /** Tray `t` of row `r` as it is taken away: at second `when` it jumps into the basket, and stands in it. */
  function trayGoing(r, t, n, colour, when) {
    const object = trayObject(r, t, n, colour);
    const small = 0.66;
    const lie = [mouth[0], mouth[1] - 0.2, mouth[2] - 0.05];
    const { path, lands } = jump([r.x(t), r.y, r.z], when, lie, small, { squashy: false });
    return { ids: [put({ ...object, id: `${object.id}Going${Math.round(when * 10)}`, castShadow: false, perform: part(path) })], lands: [lands] };
  }

  /* ------------------------------------------------- the written sum -- */

  /**
   * The sum written over the things, left to right as it is said:
   * "5 - 2 = 3". It is in the middle of the picture at every moment. In a
   * lesson that says it a part at a time, what is written slides aside as
   * the next part arrives:
   *
   *   first            the first number, alone, in the middle
   *   second(t)        at second `t` the first number moves over and the
   *                    sign and the second number swell in beside it
   *   answer(t)        at second `t` those three move over and the equals
   *                    sign and the answer swell in
   *
   * In a lesson that gives thinking time, the place of the answer is held
   * by a pale tile with a question mark, so nothing has to move:
   *
   *   think            "18 - 6 =" and the tile
   *   is(t)            the same, and at second `t` the tile goes and the
   *                    answer swells in where it was
   *
   * `feet` is how high the foot of the writing is: just over whatever the
   * sum stands on the table. `big`: that many times its usual size, for a
   * sum with little under it.
   */
  const WRITTEN = tens ? 0.44 : 0.7;
  const spacing = 0.03;
  const writtenZ = tens ? -3.2 : -3.14;

  function sum(a, which, b, feet, { big = 1 } = {}) {
    const height = r3(WRITTEN * big);
    const em = height / 0.714;
    const digit = (font.glyphs['0'].advance / font.unitsPerEm) * em;
    const c = which === 'plus' ? a + b : a - b;
    const name = `sum${a}${which}${b}`;
    const all = [
      { number: a, colour: FIRST },
      { sign: which, colour: SECOND },
      { number: b, colour: SECOND },
      { sign: 'equals', colour: ANSWER },
      { number: c, colour: ANSWER },
    ];
    const wide = (p) => (p.sign ? digit * 0.9 : String(p.number).length * (digit + spacing * em) - spacing * em);
    const gap = digit * 0.46;
    /** Where the middle of each of the first `count` parts is when only they are written. */
    const laid = (count) => {
      const parts = all.slice(0, count);
      const total = parts.reduce((w, p) => w + wide(p), 0) + gap * (count - 1);
      let pen = -total / 2;
      return parts.map((p) => { const x = pen + wide(p) / 2; pen += wide(p) + gap; return x; });
    };
    const place = (p, x) => [x, p.sign ? feet + height / 2 : feet, writtenZ];

    /** Part `k` of the sum, written at `x`. `path`: it plays a part; otherwise it is simply there. */
    const piece = (k, x, tag, path = null) => {
      const p = all[k];
      const where = place(p, x);
      const object = p.sign
        ? { id: `${name}p${k}${tag}`, build: 'sumsign', params: { sign: p.sign, size: r3(height * 0.56), color: p.colour, depth: 0.1 } }
        : { id: `${name}p${k}${tag}`, build: 'letter3d', params: { char: String(p.number), height, depth: 0.13, drop: 0, color: p.colour, float: false, shadow: false, spacing } };
      Object.assign(object, { contact: false, castShadow: false, position: at(...where) });
      if (path) object.perform = part(path(where));
      return put(object);
    };

    /** Stage `count` of the sum arriving at second `t`: the parts before it move over, and its own swell in. */
    const stage = (count, was, t) => {
      const [from, to] = [laid(was), laid(count)];
      return to.map((x, k) => (k < was
        ? piece(k, x, `Of${count}At${Math.round(t * 10)}`, (where) => slide(place(all[k], from[k]), where, t - 0.3, t + 0.1))
        : piece(k, x, `Of${count}At${Math.round(t * 10)}`, (where) => popIn(where, t + 0.02 * (k - was)))));
    };

    const whole = laid(5);
    const slot = {
      wide: Math.max(digit * 1.15, wide(all[4]) * 0.86), high: height * 1.16,
      at: [whole[4], feet + height / 2, writtenZ - 0.01],
    };
    const tile = (tag, path = null) => put({
      id: `${name}Slot${tag}`, build: 'answerslot', contact: false, castShadow: false,
      params: { width: r3(slot.wide), height: r3(slot.high) },
      position: at(...slot.at),
      ...(path ? { perform: part(path) } : { arrive: 'pop' }),
    });

    return {
      first: [piece(0, 0, 'Alone')],
      second: (t) => stage(3, 1, t),
      answer: (t) => stage(5, 3, t),
      think: [...[0, 1, 2, 3].map((k) => piece(k, whole[k], 'Whole')), tile('')],
      is: (t) => [
        ...[0, 1, 2, 3].map((k) => piece(k, whole[k], 'Whole')),
        tile(`Until${Math.round(t * 10)}`, popOut(slot.at, t - 0.12)),
        piece(4, whole[4], `At${Math.round(t * 10)}`, (where) => popIn(where, t)),
      ],
      top: feet + height,
    };
  }

  /* ------------------------------------------------------- the title -- */

  /**
   * "Hello kids!": what the lesson is about, over the table. The words on
   * one line, and under them the sign and the word in Hindi on a card.
   * `over` is how high whatever stands on the table reaches.
   */
  function title(words, which, hindi, colour, over = TOP) {
    const tall = letterHeight(font, words.join(''), 0.56, 3.9 - 0.3 * (words.length - 1));
    const letterEm = tall / 0.714;
    const wide = (text) => [...text].reduce((w, c) => w + font.glyphs[c].advance / font.unitsPerEm + SPACING, -SPACING) * letterEm;
    const space = tall * 0.5;
    const total = words.reduce((w, text) => w + wide(text), 0) + space * (words.length - 1);
    const low = over + 0.14;
    const feet = low + 0.36 + 0.14;
    let pen = -total / 2;
    const ids = words.map((text, i) => {
      const x = pen + wide(text) / 2;
      pen += wide(text) + space;
      return put({
        id: `title${i + 1}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: text, height: r3(tall), depth: Math.round(tall * 28) / 100, drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
        position: at(x, feet, writtenZ),
      });
    });
    ids.push(put({
      id: 'titleSign', build: 'sumsign', contact: false, castShadow: false,
      params: { sign: which, size: 0.34, color: SECOND, depth: 0.12 },
      position: at(-0.6, low + 0.18, writtenZ),
      arrive: 'pop',
    }));
    ids.push(put({
      id: 'titleHindi', build: 'wordcard', contact: false, castShadow: false,
      params: { char: hindi, height: 0.36, card: CARD },
      position: at(0.38, low, writtenZ),
      arrive: 'pop',
    }));
    return ids;
  }

  /**
   * What the lesson counts with, set out on the table under the title: one
   * of each of `kinds`, and before them a tray of ten in a lesson that has
   * tens. Returns their names and how high they reach.
   */
  function still(kinds) {
    const ids = [];
    const pitch = tens ? 0.62 : 1;
    const count = kinds.length + (tens ? 2 : 0);
    const left = middle - (pitch * (count - 1)) / 2;
    let reach = TOP;
    if (tens) {
      const small = 0.8;
      const r = { key: 'still', x: () => left + 0.2, y: TOP, z: thingZ - 0.1 };
      ids.push(put({ ...trayObject(r, 1, 1, FIRST, { width: r3(trayWide * small) }), id: 'stillTray', arrive: 'pop' }));
      reach = TOP + trayWide * TRAY.shape * small;
    }
    kinds.forEach((kind, k) => {
      const x = left + pitch * (k + (tens ? 2 : 0)) + (tens ? 0.2 : 0);
      const fit = tens ? { width: 0.42, height: 0.42, depth: 0.5 } : { width: 0.6, height: kind.float ? 0.5 : 0.6, depth: 0.6 };
      const { object, ring, high, foot } = fitted(kind, `still${k + 1}`, fit, x, TOP, thingZ);
      if (kind.float) ids.push(put({ ...string(kind, object.id, x), arrive: 'pop' }));
      ids.push(put(kind.tint ? { ...object, perform: part([key(0, foot)], { tint: kind.tint }) } : { ...object, ring }));
      reach = Math.max(reach, TOP + (kind.float ?? 0) + high);
    });
    return { ids, top: reach };
  }

  /**
   * The lesson's objects: only those some step shows, in the order they were
   * made. A piece no step uses would stand there unnamed, and the checker
   * says so.
   */
  function placed(lesson, steps) {
    const known = new Set(objects.keys());
    steps.forEach((s, i) => {
      for (const id of [...s.show, s.highlight].filter(Boolean)) {
        if (!known.has(id)) throw new Error(`${lesson} step ${i + 1} shows ${id}, which is not placed`);
      }
      if (new Set(s.show).size !== s.show.length) throw new Error(`${lesson} step ${i + 1} shows something twice`);
    });
    const shown = new Set(steps.flatMap((s) => [...s.show, s.highlight].filter(Boolean)));
    return [...objects.values()].filter((object) => shown.has(object.id));
  }

  return {
    furniture, row, thing, hopping, sliding, dropping, card, between, going, gone,
    trays, tray, trayGoing, FILL, sum, title, still, placed,
    /** The paths a card or a tray may play, for the lessons to hand to `card`. */
    paths: { slide, popIn, hop, dropIn },
    front,
  };
}
