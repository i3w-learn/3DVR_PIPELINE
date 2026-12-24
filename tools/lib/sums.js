/**
 * What the four sum lessons share: adding and taking away on the counting
 * board in number land (app/stages/numberland.json).
 *
 *   tools/build/addsingle.js    math-ukg-add-single    2 + 3 = 5
 *   tools/build/subsingle.js    math-ukg-sub-single    5 - 2 = 3
 *   tools/build/adddouble.js    math-ukg-add-double    12 + 6 = 18
 *   tools/build/subdouble.js    math-ukg-sub-double    18 - 6 = 12
 *
 * They were beads and number cards on a table. Numbers have a place of their
 * own now (see tools/build/numbers.js), and a sum is laid out in it the way
 * every number lesson is: what is WRITTEN on the left of the board, and the
 * THINGS it is about on the right.
 *
 * ## The written sum
 *
 * On the left, the sum as a child writes it in a copybook, one number under
 * the other:
 *
 *        1 2        the first number, in blue
 *      + 0 6        the sign and the second number, in purple
 *      -----        the line
 *      = 1 8        the answer, in green
 *
 * It grows a line at a time as the voice says each line, so what is written
 * is never ahead of what has been said. Tens stand under tens and ones under
 * ones. The numbers are solid (`letter3d`), and so are the signs (`sumsign`,
 * app/src/builders/sums.js), which hang still.
 *
 * ## The things
 *
 * On the right, each colour of the written sum is a colour on the things:
 * the boxes of the first number are lit blue, those of the second purple, and
 * what the two come to is lit green and counted straight through. A thing
 * that is taken away is struck out with a red cross, as a child strikes one
 * out in a copybook, and in the next step it has gone.
 *
 * A number above ten is tens and ones, as the counting lessons taught it
 * (tools/build/counting.js): a ten is a tray of ten on the rack over the
 * board, a one is a single thing in a box.
 *
 * No colour of the three is the colour of a thing counted (red balloons,
 * oranges, apples, mangoes, footballs, coconuts, tennis balls), so a thing
 * always shows against its lit box; and nothing that is struck out is red.
 */

import { boardPlan, rackPlan } from '../../app/src/builders/board-plan.js';
import { SPACING, letterHeight } from './board.js';
import { at, n3, shelfThing } from './shelf.js';

/** Where the land stands the board: its face, as z. Must match app/stages/numberland.json. */
export const BOARD_Z = -6;

/** The first number, the second number, and what they come to. */
export const FIRST = '#1557d6';
export const SECOND = '#7b2fbe';
export const ANSWER = '#0f8a32';
/** The cross that strikes a thing out: red, which none of the three is, and nothing struck out is. */
const STRUCK = '#e0201b';
const CARD = '#fff3b0';

/** Where the child's eyes are: the seat is the middle of the land, and a seated child's eyes are about this high. */
const EYE = [0, 1.2, 0];

/** How big a thing may be in its box. A balloon is narrow, so it may stand taller: its box's number is above it still. */
const FIT = { width: 0.62, height: 0.6, depth: 0.6 };
const FIT_TALL = { ...FIT, height: 0.72 };

/** The things a sum can be about. None is blue, purple or green. */
export const THINGS = {
  balloon: { id: 'balloon', model: 'realredballoon', tall: true },
  orange: { id: 'orange', model: 'realorange' },
  apple: { id: 'apple', model: 'realapple' },
  mango: { id: 'mango', model: 'realmango' },
  football: { id: 'football', model: 'realsoccerball' },
  coconut: { id: 'coconut', model: 'realcoconut' },
  // The one of the counting lessons (tools/build/counting.js): a ten there is a tray of ten of these.
  ball: { id: 'ball', model: 'realtennisball' },
};

/** The colour of the ten balls in a tray of ten: a tennis ball's, as in the counting lessons. */
const TRAY_BALL = '#bfd400';

const NAMES = { [FIRST]: 'First', [SECOND]: 'Second', [ANSWER]: 'Answer' };

/**
 * Everything a sum lesson is made of. `put` keeps one of each: the 5 of the
 * first line is the same object in every sum that starts with 5.
 *
 * `wide` is for sums with numbers of two digits: the written sum then has a
 * tens column and a ones column.
 */
export function sumKit({ library, font, wide = false }) {
  const plan = boardPlan();
  const rack = rackPlan(plan);
  const objects = new Map();
  const put = (object) => { if (!objects.has(object.id)) objects.set(object.id, object); return object.id; };

  /**
   * The written sum, in the clear left of the board. Three lines, a line
   * drawn between the second and the third. Everything is a little right of
   * the middle and out from the face: seen from the child's seat a thing in
   * front of the board looks further left than it is (see numbers.js).
   */
  const height = 0.66;
  const advance = (font.glyphs['0'].advance / font.unitsPerEm) * (height / 0.714);
  const cell = advance * 1.12;
  const LEFT = {
    z: BOARD_Z + 0.3,
    feet: { 1: plan.sill + 2.16, 2: plan.sill + 1.3, 3: plan.sill + 0.3 },
    rule: plan.sill + 1.13,
    // The ones column, the tens column to its left, and the sign to the left of both.
    ones: plan.numberX + (wide ? 0.72 : 0.42),
    sign: plan.numberX + (wide ? -0.6 : -0.42),
  };
  LEFT.tens = LEFT.ones - cell;

  const digit = (id, char, colour, x, y) => put({
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char, height, depth: 0.14, drop: 3, color: colour, float: false, shadow: false },
    position: at(x, y, LEFT.z),
  });
  const sign = (id, which, colour, y, size = 0.36) => put({
    id, build: 'sumsign', contact: false, castShadow: false,
    params: { sign: which, size, color: colour, depth: 0.1 },
    position: at(LEFT.sign, y, LEFT.z),
    arrive: 'pop',
  });

  /** The number `n` written on line 1, 2 or 3, in the colour of that line. */
  const COLOUR = { 1: FIRST, 2: SECOND, 3: ANSWER };
  function number(line, n) {
    const ids = [];
    const tens = Math.floor(n / 10);
    if (tens) ids.push(digit(`line${line}Tens${tens}`, String(tens), COLOUR[line], LEFT.tens, LEFT.feet[line]));
    ids.push(digit(`line${line}Ones${n % 10}`, String(n % 10), COLOUR[line], LEFT.ones, LEFT.feet[line]));
    return ids;
  }
  /** The lines of a written sum: the first number; the sign and the second; the line and the answer. */
  const written = {
    first: (n) => number(1, n),
    second: (which, n) => [sign(`line2${which}`, which, SECOND, LEFT.feet[2] + height / 2), ...number(2, n)],
    answer: (n) => [
      put({
        id: 'rule', build: 'sumsign', contact: false, castShadow: false,
        params: { sign: 'line', size: (wide ? 2.05 : 1.5), weight: 0.03, color: '#3a3f55', depth: 0.06 },
        position: at((LEFT.sign + LEFT.ones) / 2 + 0.02, LEFT.rule, LEFT.z - 0.06),
        arrive: 'pop',
      }),
      sign('line3equals', 'equals', ANSWER, LEFT.feet[3] + height / 2),
      ...number(3, n),
    ],
  };

  /* ------------------------------------------------------ the things -- */

  const cover = put({ id: 'cover', build: 'boxcover', contact: false, castShadow: false, params: {}, position: at(0, 0, BOARD_Z) });

  /** One thing of `kind` standing in box `box`. */
  function thing(kind, box) {
    const where = plan.box(box);
    const object = shelfThing(library, `${kind.id}${box}`, kind, where.x, where.y, BOARD_Z + 0.33, kind.tall ? FIT_TALL : FIT);
    object.arrive = { how: 'fall', from: 0.45, duration: 0.7 };
    return put(object);
  }

  /** Box `box` lit in `colour`, with the count `n` on it. */
  const lit = (box, n, colour) => put({
    id: `lit${NAMES[colour]}${box}n${n}`, build: 'countlit', contact: false, castShadow: false,
    params: { n, color: colour },
    position: at(plan.box(box).x, plan.box(box).mid, BOARD_Z + 0.012),
    arrive: 'pop',
  });

  /**
   * A cross over the middle of something at `x y z`, hung `out` metres
   * nearer the child on the straight line from the child's eyes to it, so
   * that it is seen exactly over the thing and not to one side of it.
   */
  function crossOver(id, [x, y, z], out, size) {
    const far = Math.hypot(x - EYE[0], y - EYE[1], z - EYE[2]);
    const keep = 1 - out / far;
    const [cx, cy, cz] = [x, y, z].map((v, i) => EYE[i] + (v - EYE[i]) * keep);
    return put({
      id, build: 'sumsign', contact: false, castShadow: false,
      params: { sign: 'cross', size: Number(n3(size * keep)), weight: 0.17, color: STRUCK, depth: 0.05 },
      position: at(cx, cy, cz),
      arrive: 'pop',
    });
  }

  /**
   * The cross that strikes out the thing of `kind` in box `box`: as big as
   * the open box below its number, whatever stands in it, so a flat mango is
   * struck out as plainly as a football.
   */
  function cross(kind, box) {
    const size = library[kind.model];
    const object = objects.get(`${kind.id}${box}`);
    if (!object) throw new Error(`no ${kind.id} in box ${box} to strike out`);
    const scale = Number(object.scale.split(' ')[0]);
    const where = plan.box(box);
    const middle = [where.x, where.y + Math.max(0.33, (size.height * scale) / 2), BOARD_Z + 0.33];
    return crossOver(`cross${kind.id}${box}`, middle, (Math.max(size.depth, size.height) * scale) / 2 + 0.06, 0.52);
  }

  /* -------------------------------------------------------- the tens -- */

  const rackId = () => put({ id: 'rack', build: 'tensrack', contact: false, params: {}, position: at(0, 0, BOARD_Z) });

  /** A tray of ten in place `place` of the rack, in `colour`, with the count `n` tens on it (10, 20, 30). */
  const tray = (place, n, colour) => put({
    id: `tray${NAMES[colour]}${place}n${n}`, build: 'tenstray', contact: false, castShadow: false,
    params: { n, color: colour, ball: TRAY_BALL },
    position: at(rack.place(place).x, rack.place(place).y, BOARD_Z + 0.02),
    arrive: 'pop',
  });

  /** The cross that strikes out the tray in place `place`. */
  const trayCross = (place) => crossOver(
    `trayCross${place}`, [rack.place(place).x, rack.place(place).y - 0.04, BOARD_Z + 0.02], 0.2, 0.5,
  );

  /* ------------------------------------------------------- the title -- */

  /**
   * "Hello kids!": what the lesson is about, down the middle of the clear
   * left of the board. The word (one line or two), the sign, and the word in
   * Hindi on a card.
   */
  function title(words, which, hindi, colour) {
    const x = plan.numberX + 0.045;
    const most = words.length > 1 ? 0.46 : 0.6;
    const feet = words.length > 1 ? [plan.sill + 2.36, plan.sill + 1.76] : [plan.sill + 2.1];
    const ids = words.map((text, i) => {
      const tall = letterHeight(font, text, most, 2.1);
      return put({
        id: `title${i + 1}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: text, height: tall, depth: Math.round(tall * 28) / 100, drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
        position: at(x, feet[i], BOARD_Z + 0.25),
      });
    });
    ids.push(put({
      id: 'titleSign', build: 'sumsign', contact: false, castShadow: false,
      params: { sign: which, size: 0.62, color: SECOND, depth: 0.16 },
      position: at(x, plan.sill + 1.2, BOARD_Z + 0.3),
      arrive: 'pop',
    }));
    ids.push(put({
      id: 'titleHindi', build: 'wordcard', contact: false, castShadow: false,
      params: { char: hindi, height: 0.36, card: CARD },
      position: at(x - 0.025, plan.sill + 0.26, BOARD_Z + 0.12),
      arrive: 'pop',
    }));
    return ids;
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
    });
    const shown = new Set(steps.flatMap((s) => [...s.show, s.highlight].filter(Boolean)));
    return [...objects.values()].filter((object) => shown.has(object.id));
  }

  return { plan, rack, cover, written, thing, lit, cross, rackId, tray, trayCross, title, placed };
}
