#!/usr/bin/env node
/**
 * Lay the "adding bigger numbers" lesson out on the counting board, in number land.
 *
 *   node tools/build/adddouble.js     rewrites app/lessons/math-ukg-add-double.json
 *
 * It was three number cards on a table: "10 + 5", and then "= 15", with
 * nothing to count. Numbers have a place of their own now
 * (app/stages/numberland.json), and a sum is laid out in it as
 * tools/lib/sums.js describes: the sum written on the left of the board, one
 * number under the other, and the things on the right.
 *
 * ## Tens and ones
 *
 * A number above ten is tens and ones, as the counting lessons taught it
 * (tools/build/counting.js): a ten is a tray of ten balls on the rack over the
 * board, a one is a single tennis ball in a box. So 12 + 6 is a tray and two
 * balls, and six balls more. Each of the three sums is two steps, and the
 * lesson's own two lines:
 *
 *   "12 + 6. Have a think."   both numbers as things: the first in blue (a
 *                             blue tray, two boxes lit blue) and the second
 *                             after it in purple (six boxes lit purple and
 *                             counted from one); "12" and "+ 6" written, tens
 *                             under tens and ones under ones
 *   "12 plus 6 is 18."        all of it green and counted straight through:
 *                             the tray says 10, the boxes one to eight; the
 *                             line is drawn and "= 18" written in green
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

const LESSON = 'math-ukg-add-double';

/** The three sums. None carries: the ones of the two numbers never come to ten. */
const SUMS = [[10, 5], [12, 6], [20, 15]];

const HELLO = { en: 'Hello kids! Let us add bigger numbers.', hi: 'नमस्ते बच्चो! चलो, बड़ी संख्याएँ जोड़ें।' };

/** The lesson's own lines, as it has always said them. */
const SAY = {
  think: (a, b) => ({ en: `${a} + ${b}. Have a think.`, hi: `${a} + ${b}। सोचो।` }),
  is: (a, b) => ({ en: `${a} plus ${b} is ${a + b}.`, hi: `${a} और ${b} — ${a + b}।` }),
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, think: 7000, is: 7000 };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const kit = sumKit({ library, font, wide: true });
const ONE = THINGS.ball;
const rack = kit.rackId();
const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO, LENGTH.hello, { show: [kit.cover, rack, ...kit.title(['ADD'], 'plus', 'जोड़', FIRST)] });

const count = (n) => Array.from({ length: n }, (_, i) => i + 1);

for (const [a, b] of SUMS) {
  const [aTens, aOnes, bTens, bOnes] = [Math.floor(a / 10), a % 10, Math.floor(b / 10), b % 10];
  if (aOnes + bOnes > 9) throw new Error(`${a} + ${b} carries, and the board has no way to show that`);

  // The ones: the first number's in the first boxes, the second number's after them.
  const ones = count(aOnes + bOnes).map((box) => kit.thing(ONE, box));

  // "12 + 6. Have a think.": the first number in blue, the second after it in purple, each counted from one.
  step(SAY.think(a, b), LENGTH.think, {
    show: [
      kit.cover, rack, ...kit.written.first(a), ...kit.written.second('plus', b),
      ...count(aTens).map((t) => kit.tray(t, t, FIRST)),
      ...count(bTens).map((t) => kit.tray(aTens + t, t, SECOND)),
      ...ones,
      ...count(aOnes).map((i) => kit.lit(i, i, FIRST)),
      ...count(bOnes).map((i) => kit.lit(aOnes + i, i, SECOND)),
    ],
    // One ten alone is small and up on the rack: ringed, so it is not missed. (Three in a row are seen, and a ring round one would hide its neighbours.)
    ...(aTens + bTens === 1 ? { highlight: kit.tray(1, 1, FIRST) } : {}),
  });

  // "12 plus 6 is 18.": all of it green, and counted straight through.
  step(SAY.is(a, b), LENGTH.is, {
    show: [
      kit.cover, rack, ...kit.written.first(a), ...kit.written.second('plus', b), ...kit.written.answer(a + b),
      ...count(aTens + bTens).map((t) => kit.tray(t, t, ANSWER)),
      ...ones,
      ...count(aOnes + bOnes).map((i) => kit.lit(i, i, ANSWER)),
    ],
  });
}

const placed = kit.placed(LESSON, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: 'numberland',
  next: 'math-ukg-sub-double',
  notes:
    'Adding numbers above ten, on the counting board in number land. "Hello kids!" first, with ADD, a plus sign and the Hindi word on the left. ' +
    'Then three sums of two steps each (10 + 5, 12 + 6, 20 + 15). A number is tens and ones, as in the counting lessons: a ten is a tray of ten balls on the rack over the board, a one is a tennis ball in a box. ' +
    '"12 + 6. Have a think." shows both numbers as things, the first in blue (a blue tray, two boxes lit blue) and the second after it in purple (six boxes lit purple, counted from one), and writes "12" and "+ 6" on the left, tens under tens and ones under ones. The answer is not there yet: this is the thinking time. ' +
    '"12 plus 6 is 18." turns all of it green and counts straight through (the tray says 10, the boxes one to eight), draws the line under the sum and writes "= 18" in green. ' +
    'None of the sums carries. ' +
    'It follows taking away (math-ukg-sub-single) and runs on into taking away from bigger numbers (math-ukg-sub-double). ' +
    'Words and layout both come from tools/build/adddouble.js and tools/lib/sums.js: change them there.',
  // No budget of its own: eight tennis balls, counted twice over for the sun shadows, are inside the standard one.
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
