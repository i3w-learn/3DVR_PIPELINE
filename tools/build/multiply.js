#!/usr/bin/env node
/**
 * Lay the "multiply" lesson out on a counting board of three rows of four, in number land.
 *
 *   node tools/build/multiply.js     rewrites app/lessons/math-ukg-multiply-single.json
 *                                    (and app/stages/numberopen.json, from numberland.json)
 *
 * It was rows of beads on a table with a number card behind them. Numbers
 * have a place of their own (number land; see tools/build/numbers.js), and
 * this is laid out in it: the sum on the left of the board, and what is
 * counted on the right.
 *
 * ## Rows
 *
 * "2 × 3" is two rows of three, so the board has ROWS: three of them, four
 * boxes long (the land's own board is five over five; see
 * tools/lib/numbergrid.js for how a lesson brings its own). An apple stands
 * in a box, and a row comes in whole:
 *
 *   "1 row of 3."    three green apples along the top row, and the row lit as ONE
 *                    thing, inside a single edge, counted 1 2 3. On the left,
 *                    in solid digits: 1 × 3
 *   "2 rows of 3."   the second row, lit in a colour of its own and counted
 *                    on, 4 5 6. On the left: 2 × 3
 *   "2 × 3 is 6."    both rows, and under the sum: = 6. The last box of the
 *                    last row says 6 too
 *
 * and the same for three rows of four. The first number of the sum is how
 * many rows are lit, and the second how many are in a row, so the child sees
 * the sum grow with the rows. Each row has its own colour, so the rows can be
 * counted as well as the apples.
 *
 * ## The words
 *
 * "Hello kids!" is new. The seven lines after it are the lesson's own, in
 * the same order, so each keeps the voice it was recorded with, with one
 * correction: the English said "2 row of 3", "2 row of 4" and "3 row of 4",
 * and now says "rows". Hindi, Marathi and Odia are word for word as they
 * were. They are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step, and every line has
 * moved one step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { STAGE, gridKit, openStage, placedIn } from '../lib/numbergrid.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-ukg-multiply-single';

/**
 * The board: three rows of four boxes, and a wide clear part on the left for
 * the sum. As wide over all as the land's own board, and a little taller, so
 * that a box has room for its number over the apple in it.
 */
const SHAPE = { cols: 4, rows: 3, cell: 0.95, rise: 0.96, left: 3.45 };

/**
 * What is counted: a green apple, as big as a box of this board will hold
 * with its number showing over it. Green, because a box is in the shade of
 * the ledge over it and a red apple is dark there.
 */
const THING = 'realgreenapple';
const FIT = { width: 0.56, height: 0.46, depth: 0.5 };

/** A colour for each row, top to bottom: clear of the green of the apples, and dark enough to read a number on. */
const ROWS = ['#7b2fbe', '#c2410c', '#1557d6'];

/**
 * A box's number: small, for a low box, and moved away from the upright that
 * would hide it. The boxes far to the right are seen from the side, and the
 * upright on a box's left hides the left of its back.
 */
const NUMBER = { badge: 'small', clear: 0.2 };

/** The sum's colours: how many rows, the sign, how many in a row, and the answer. */
const INK = { rows: '#cf1414', sign: '#22303c', each: '#1557d6', answer: '#0f8a32' };

/** The two sums: how many in a row, and how many rows. */
const SUMS = [
  {
    key: 'a', each: 3, rows: 2,
    row: [
      { en: '1 row of 3.', hi: '1 पंक्ति में 3।' },
      { en: '2 rows of 3.', hi: '2 पंक्ति में 3।' },
    ],
    say: { en: '2 × 3 is 6.', hi: '2 × 3 = 6।' },
  },
  {
    key: 'b', each: 4, rows: 3,
    row: [
      { en: '1 row of 4.', hi: '1 पंक्ति में 4।' },
      { en: '2 rows of 4.', hi: '2 पंक्ति में 4।' },
      { en: '3 rows of 4.', hi: '3 पंक्ति में 4।' },
    ],
    say: { en: '3 × 4 is 12.', hi: '3 × 4 = 12।' },
  },
];

const HELLO = {
  en: 'Hello kids! Let us learn to multiply.',
  hi: 'नमस्ते बच्चो! चलो गुणा करना सीखें।',
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, row: 6000, sum: 7000 };

await openStage();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const kit = gridKit({ library, font, shape: SHAPE });
const { plan, board } = kit;

/**
 * The clear left of the board. The sum is two lines of solid digits: "3 × 4"
 * above, and "= 12" under it when the answer is said.
 */
const MID = plan.sill + plan.height / 2;
const HEIGHT = 0.86;
const LEFT = {
  x: plan.numberX,
  height: HEIGHT,
  line: MID + 0.16,
  answer: MID - 0.2 - HEIGHT,
  /** "Hello kids!": the sign, the word under it, and the word in Hindi under that. */
  title: { sign: MID + 0.86, size: 0.95, word: MID - 0.42, most: 0.5, widest: 2.9, hindi: MID - 1.12 },
};

// "Hello kids!": the times sign and its name, and the board with nothing in its boxes yet.
const hello = [
  board,
  kit.sign('titleSign', 'times', INK.rows, LEFT.x, LEFT.title.sign, LEFT.title.size),
  kit.word('titleWord', 'MULTIPLY', ROWS[0], LEFT.x, LEFT.title.word, LEFT.title.most, LEFT.title.widest),
  kit.card('titleHindi', 'गुणा', LEFT.x, LEFT.title.hindi, 0.46),
];

// An apple for every box; a sum uses the ones in its own rows.
const apples = [];
for (let row = 0; row < SHAPE.rows; row += 1) {
  apples.push([]);
  for (let col = 0; col < SHAPE.cols; col += 1) {
    apples[row].push(kit.thing(`apple${row + 1}${col + 1}`, THING, row, col, FIT));
  }
}

const { steps, add: step } = stepsFor(LESSON, tables, old);
step(HELLO, LENGTH.hello, { show: hello });

for (const sum of SUMS) {
  // Each row lit as one thing, counted on from the row above.
  const lit = sum.row.map((_, r) => kit.lit(`${sum.key}Row${r + 1}`, r, 0, {
    cols: sum.each,
    numbers: Array.from({ length: sum.each }, (__, i) => r * sum.each + i + 1).join(' '),
    color: ROWS[r],
    ...NUMBER,
  }));
  const things = (rows) => apples.slice(0, rows).flatMap((row) => row.slice(0, sum.each));
  // "2 × 3": the first digit is how many rows are lit; the sign and the second digit stay where they are.
  const written = (rows) => kit.sum(
    [`${sum.key}Rows${rows}`, `${sum.key}Times`, `${sum.key}Each`],
    [String(rows), 'times', String(sum.each)],
    [INK.rows, INK.sign, INK.each],
    LEFT.x, LEFT.line, LEFT.height,
  );

  sum.row.forEach((say, r) => {
    step(say, LENGTH.row, { show: [board, ...things(r + 1), ...lit.slice(0, r + 1), ...written(r + 1)] });
  });

  // "2 × 3 is 6.": every row, and the answer under the sum.
  const answer = kit.sum(
    [`${sum.key}Equals`, `${sum.key}Answer`],
    ['equals', String(sum.rows * sum.each)],
    [INK.sign, INK.answer],
    LEFT.x, LEFT.answer, LEFT.height,
  );
  step(sum.say, LENGTH.sum, { show: [board, ...things(sum.rows), ...lit, ...written(sum.rows), ...answer] });
}

const placed = placedIn(LESSON, kit.objects, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: STAGE,
  next: 'math-ukg-divide-single',
  notes:
    'Multiplying as rows, on a counting board of three rows of four in number land (the land with its own five-over-five board taken out; the lesson brings this one). "Hello kids!" first, with the times sign and its name on the left. ' +
    'Then two sums. "1 row of 3." stands three green apples along the top row and lights the row as one thing, counted 1 2 3, with "1 × 3" in solid digits on the left. ' +
    '"2 rows of 3." adds the second row in a colour of its own, counted on to 6, and the sum becomes "2 × 3". "2 × 3 is 6." brings "= 6" in under the sum. Then three rows of four the same way, to "3 × 4 = 12". ' +
    'The first number of the sum is how many rows are lit and the second how many are in a row. ' +
    'The English lines said "2 row of 3" and now say "rows"; nothing else is changed. ' +
    'Words and layout both come from tools/build/multiply.js: change them there.',
  // No budget of its own: twelve apples, counted twice over for the sun shadows, are inside the standard one.
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
