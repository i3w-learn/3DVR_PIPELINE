#!/usr/bin/env node
/**
 * Lay the "taking away from bigger numbers" lesson out on the counting board, in number land.
 *
 *   node tools/build/subdouble.js     rewrites app/lessons/math-ukg-sub-double.json
 *
 * It was three number cards on a table: "15 - 5", and then "= 10", with
 * nothing to count. Numbers have a place of their own now
 * (app/stages/numberland.json), and a sum is laid out in it as
 * tools/lib/sums.js describes: the sum written on the left of the board, one
 * number under the other, and the things on the right.
 *
 * ## Tens and ones, and a cross
 *
 * A number above ten is tens and ones, as the counting lessons taught it
 * (tools/build/counting.js): a ten is a tray of ten balls on the rack over the
 * board, a one is a single tennis ball in a box. So 18 is a tray and eight
 * balls, and taking 6 away strikes six of the balls out. Each of the
 * three sums is two steps, and the lesson's own two lines:
 *
 *   "18 - 6. Have a think."   18 as things, in blue; the six to be taken are
 *                             struck out with a red cross, their boxes lit
 *                             purple and counted from one; "18" and "- 6"
 *                             written, tens under tens and ones under ones
 *   "18 minus 6 is 12."       the six have gone; what is left is green and
 *                             counted (the tray says 10, the boxes one and
 *                             two); the line is drawn and "= 12" written in
 *                             green
 *
 * 30 - 10 takes a whole ten: the third tray is the one struck out.
 *
 * The first step is the thinking time: everything needed to work the sum out
 * is on the board, and the answer is not.
 *
 * ## The words
 *
 * "Hello kids!" is new. The six lines after it are the lesson's own, word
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

const LESSON = 'math-ukg-sub-double';

/** The three sums. None borrows: the ones taken are never more than the ones there. */
const SUMS = [[15, 5], [18, 6], [30, 10]];

const HELLO = { en: 'Hello kids! Let us take away from bigger numbers.', hi: 'नमस्ते बच्चो! चलो, बड़ी संख्याओं में से घटाएँ।' };

/** The lesson's own lines, as it has always said them. */
const SAY = {
  think: (a, b) => ({ en: `${a} - ${b}. Have a think.`, hi: `${a} - ${b}। सोचो।` }),
  is: (a, b) => ({ en: `${a} minus ${b} is ${a - b}.`, hi: `${a} में से ${b} — ${a - b}।` }),
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7500, think: 7000, is: 7000 };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const kit = sumKit({ library, font, wide: true });
const ONE = THINGS.ball;
const rack = kit.rackId();
const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO, LENGTH.hello, { show: [kit.cover, rack, ...kit.title(['TAKE', 'AWAY'], 'minus', 'घटाना', FIRST)] });

const count = (n) => Array.from({ length: n }, (_, i) => i + 1);

for (const [a, b] of SUMS) {
  const [aTens, aOnes, bTens, bOnes] = [Math.floor(a / 10), a % 10, Math.floor(b / 10), b % 10];
  if (bOnes > aOnes || bTens > aTens) throw new Error(`${a} - ${b} borrows, and the board has no way to show that`);

  // What is left, and what is taken: the last of the ones, the last of the tens.
  const [tensLeft, onesLeft] = [aTens - bTens, aOnes - bOnes];
  const ones = count(aOnes).map((box) => kit.thing(ONE, box));

  // "18 - 6. Have a think.": 18 in blue, and the six to be taken struck out in purple and counted from one.
  step(SAY.think(a, b), LENGTH.think, {
    show: [
      kit.cover, rack, ...kit.written.first(a), ...kit.written.second('minus', b),
      ...count(tensLeft).map((t) => kit.tray(t, t, FIRST)),
      ...count(bTens).map((t) => kit.tray(tensLeft + t, t, SECOND)),
      ...count(bTens).map((t) => kit.trayCross(tensLeft + t)),
      ...ones,
      ...count(onesLeft).map((i) => kit.lit(i, i, FIRST)),
      ...count(bOnes).map((i) => kit.lit(onesLeft + i, i, SECOND)),
      ...count(bOnes).map((i) => kit.cross(ONE, onesLeft + i)),
    ],
    // One ten alone is small and up on the rack: ringed, so it is not missed. (Three in a row are seen, and a ring round one would hide its neighbours.)
    ...(aTens === 1 && tensLeft === 1 ? { highlight: kit.tray(1, 1, FIRST) } : {}),
  });

  // "18 minus 6 is 12.": they have gone, and what is left is green and counted.
  step(SAY.is(a, b), LENGTH.is, {
    show: [
      kit.cover, rack, ...kit.written.first(a), ...kit.written.second('minus', b), ...kit.written.answer(a - b),
      ...count(tensLeft).map((t) => kit.tray(t, t, ANSWER)),
      ...ones.slice(0, onesLeft),
      ...count(onesLeft).map((i) => kit.lit(i, i, ANSWER)),
    ],
  });
}

const placed = kit.placed(LESSON, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: 'numberland',
  notes:
    'Taking away from numbers above ten, on the counting board in number land. "Hello kids!" first, with TAKE AWAY, a minus sign and the Hindi word on the left. ' +
    'Then three sums of two steps each (15 - 5, 18 - 6, 30 - 10). A number is tens and ones, as in the counting lessons: a ten is a tray of ten balls on the rack over the board, a one is a tennis ball in a box. ' +
    '"18 - 6. Have a think." shows 18 as things in blue (a blue tray, boxes lit blue), strikes the six to be taken out with a red cross, lights their boxes purple and counts them from one, and writes "18" and "- 6" on the left, tens under tens and ones under ones. The answer is not there yet: this is the thinking time. ' +
    '"18 minus 6 is 12." shows them gone: what is left is green and counted (the tray says 10, the boxes one and two), the line is drawn under the sum and "= 12" written in green. ' +
    '30 - 10 takes a whole ten, and it is the third tray that is struck out. None of the sums borrows. ' +
    'It follows adding bigger numbers (math-ukg-add-double) and is the last of the four sum lessons. ' +
    'Words and layout both come from tools/build/subdouble.js and tools/lib/sums.js: change them there.',
  // No budget of its own: eight tennis balls, counted twice over for the sun shadows, are inside the standard one.
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
