#!/usr/bin/env node
/**
 * Lay the "adding" lesson out on the counting board, in number land.
 *
 *   node tools/build/addsingle.js     rewrites app/lessons/math-ukg-add-single.json
 *
 * It was two little heaps of beads on a table with a plus sign between them.
 * Numbers have a place of their own now (app/stages/numberland.json), and a
 * sum is laid out in it as tools/lib/sums.js describes: the sum written on
 * the left of the board, one number under the other, and the things on the
 * right.
 *
 * ## Two rows, then one count
 *
 * The board has two rows of five boxes. The first number stands along the
 * top row and the second along the bottom row, so they are plainly two lots.
 * Each of the three sums is three steps, and the lesson's own three lines:
 *
 *   "Count these first — 2."     two things in the top row, each box lit blue
 *                                with its count, and a blue 2 written
 *   "Now count these — 3."       three in the bottom row, lit purple and
 *                                counted from one, and "+ 3" written under
 *                                the 2 in purple
 *   "2 and 3 together make 5."   every box lit green and counted straight
 *                                through, one to five, the top row and then
 *                                the bottom; the line is drawn under the sum
 *                                and "= 5" written in green
 *
 * A different thing for each sum (balloons, oranges, apples), so the three
 * do not look like one sum said three times.
 *
 * The board's own boxes are numbered one to ten along the rows; a plain cover
 * (`boxcover`) lies over them, because the bottom row is counted from one.
 *
 * ## The words
 *
 * "Hello kids!" is new. The nine lines after it are the lesson's own, word
 * for word in every language, so each keeps the voice it was recorded with.
 * They are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, and every line has moved
 * one step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { ANSWER, FIRST, SECOND, THINGS, sumKit } from '../lib/sums.js';

const LESSON = 'math-ukg-add-single';

/** The three sums, and what each is counted in. */
const SUMS = [
  { a: 2, b: 3, thing: THINGS.balloon },
  { a: 4, b: 1, thing: THINGS.orange },
  { a: 3, b: 4, thing: THINGS.apple },
];

const HELLO = { en: 'Hello kids! Today we will add.', hi: 'नमस्ते बच्चो! आज हम जोड़ना सीखेंगे।' };

/** The lesson's own lines, as it has always said them. */
const SAY = {
  first: (a) => ({ en: `Count these first — ${a}.`, hi: `पहले गिनो — ${a}।` }),
  second: (b) => ({ en: `Now count these — ${b}.`, hi: `अब ये गिनो — ${b}।` }),
  together: (a, b) => ({ en: `${a} and ${b} together make ${a + b}.`, hi: `${a} और ${b} मिलकर ${a + b}।` }),
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, count: 6000, together: 7000 };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const kit = sumKit({ library, font });
const { plan } = kit;
const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO, LENGTH.hello, { show: [kit.cover, ...kit.title(['ADD'], 'plus', 'जोड़', FIRST)] });

for (const { a, b, thing } of SUMS) {
  // The first number along the top row, the second along the bottom row.
  const top = Array.from({ length: a }, (_, i) => i + 1);
  const bottom = Array.from({ length: b }, (_, i) => plan.cols + i + 1);
  const first = top.map((box) => kit.thing(thing, box));
  const second = bottom.map((box) => kit.thing(thing, box));
  const firstLit = top.map((box, i) => kit.lit(box, i + 1, FIRST));

  // "Count these first — 2." Nothing is ringed, here or in the next step: in
  // number land a ring lies on the floor, so the ring round the last thing
  // counted was a yellow hoop on the floorboards under the board, well below
  // the thing it was for. Each thing is marked where it stands, by its lit box
  // and its count.
  step(SAY.first(a), LENGTH.count, {
    show: [kit.cover, ...kit.written.first(a), ...first, ...firstLit],
  });

  // "Now count these — 3."
  step(SAY.second(b), LENGTH.count, {
    show: [
      kit.cover, ...kit.written.first(a), ...kit.written.second('plus', b),
      ...first, ...firstLit, ...second, ...bottom.map((box, i) => kit.lit(box, i + 1, SECOND)),
    ],
  });

  // "2 and 3 together make 5.": counted straight through, the top row and then the bottom.
  step(SAY.together(a, b), LENGTH.together, {
    show: [
      kit.cover, ...kit.written.first(a), ...kit.written.second('plus', b), ...kit.written.answer(a + b),
      ...first, ...second, ...[...top, ...bottom].map((box, i) => kit.lit(box, i + 1, ANSWER)),
    ],
  });
}

const placed = kit.placed(LESSON, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: 'numberland',
  next: 'math-ukg-sub-single',
  notes:
    'Adding, on the counting board in number land. "Hello kids!" first, with ADD, a plus sign and the Hindi word on the left. ' +
    'Then three sums of three steps each (2 + 3 in balloons, 4 + 1 in oranges, 3 + 4 in apples). ' +
    '"Count these first — 2." stands the first number along the top row of boxes, each box lit blue with its count, and writes a blue 2 on the left. ' +
    '"Now count these — 3." stands the second number along the bottom row, lit purple and counted from one, and writes "+ 3" under the 2 in purple. ' +
    '"2 and 3 together make 5." lights every box green and counts straight through, the top row and then the bottom, draws the line under the sum and writes "= 5" in green. ' +
    'The sum on the left is written as in a copybook, one number under the other, and grows a line as each line is said. ' +
    'A plain cover lies over the board\'s own box numbers, because the bottom row is counted from one. ' +
    'It runs on into taking away (math-ukg-sub-single). ' +
    'Words and layout both come from tools/build/addsingle.js and tools/lib/sums.js: change them there.',
  // No budget of its own: sixteen small things, counted twice over for the sun shadows, are inside the standard one.
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
