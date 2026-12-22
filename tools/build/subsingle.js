#!/usr/bin/env node
/**
 * Lay the "taking away" lesson out on the counting board, in number land.
 *
 *   node tools/build/subsingle.js     rewrites app/lessons/math-ukg-sub-single.json
 *
 * It was a row of beads on a table, some of which vanished. Numbers have a
 * place of their own now (app/stages/numberland.json), and a sum is laid out
 * in it as tools/lib/sums.js describes: the sum written on the left of the
 * board, one number under the other, and the things on the right.
 *
 * ## Struck out, then gone
 *
 * A thing that simply vanishes was never seen to be taken. So taking away is
 * two steps to the eye, as it is in a copybook: the things to be taken are
 * struck out with a cross, and then they have gone. Each of the three sums is
 * three steps, and the lesson's own three lines:
 *
 *   "Count these first — 5."     five things along the top row, each box lit
 *                                blue with its count, and a blue 5 written
 *   "Take 2 away."               the last two are struck out with a red
 *                                cross, their boxes lit purple and counted
 *                                from one, and "- 2" is written under the 5
 *                                in purple
 *   "5 take away 2 leaves 3."    the two have gone; the three that are left
 *                                are lit green and counted; the line is drawn
 *                                under the sum and "= 3" written in green
 *
 * A different thing for each sum (mangoes, footballs, coconuts). None of them
 * is red, because the cross is.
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

const LESSON = 'math-ukg-sub-single';

/** The three sums, and what each is counted in. */
const SUMS = [
  { a: 5, b: 2, thing: THINGS.mango },
  { a: 4, b: 3, thing: THINGS.football },
  { a: 5, b: 1, thing: THINGS.coconut },
];

const HELLO = { en: 'Hello kids! Today we will take away.', hi: 'नमस्ते बच्चो! आज हम घटाना सीखेंगे।' };

/** The lesson's own lines, as it has always said them. */
const SAY = {
  first: (a) => ({ en: `Count these first — ${a}.`, hi: `पहले गिनो — ${a}।` }),
  take: (b) => ({ en: `Take ${b} away.`, hi: `${b} हटा दो।` }),
  leaves: (a, b) => ({ en: `${a} take away ${b} leaves ${a - b}.`, hi: `${a} में से ${b} गए, बचे ${a - b}।` }),
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, count: 6000, take: 7000, leaves: 7000 };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const kit = sumKit({ library, font });
const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO, LENGTH.hello, { show: [kit.cover, ...kit.title(['TAKE', 'AWAY'], 'minus', 'घटाना', FIRST)] });

for (const { a, b, thing } of SUMS) {
  // All of them along the top row; the last `b` are the ones taken.
  const boxes = Array.from({ length: a }, (_, i) => i + 1);
  const kept = boxes.slice(0, a - b);
  const taken = boxes.slice(a - b);
  const things = boxes.map((box) => kit.thing(thing, box));

  // "Count these first — 5." Nothing is ringed: in number land a ring lies on
  // the floor, so the ring round the last thing counted was a yellow hoop on
  // the floorboards under the board, two metres below the thing it was for.
  // Each thing is marked where it stands, by its lit box and its count.
  step(SAY.first(a), LENGTH.count, {
    show: [kit.cover, ...kit.written.first(a), ...things, ...boxes.map((box) => kit.lit(box, box, FIRST))],
  });

  // "Take 2 away.": struck out, and counted as they are.
  step(SAY.take(b), LENGTH.take, {
    show: [
      kit.cover, ...kit.written.first(a), ...kit.written.second('minus', b),
      ...things, ...kept.map((box) => kit.lit(box, box, FIRST)),
      ...taken.map((box, i) => kit.lit(box, i + 1, SECOND)), ...taken.map((box) => kit.cross(thing, box)),
    ],
  });

  // "5 take away 2 leaves 3.": they have gone, and what is left is counted.
  step(SAY.leaves(a, b), LENGTH.leaves, {
    show: [
      kit.cover, ...kit.written.first(a), ...kit.written.second('minus', b), ...kit.written.answer(a - b),
      ...things.slice(0, a - b), ...kept.map((box) => kit.lit(box, box, ANSWER)),
    ],
  });
}

const placed = kit.placed(LESSON, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: 'numberland',
  next: 'math-ukg-add-double',
  notes:
    'Taking away, on the counting board in number land. "Hello kids!" first, with TAKE AWAY, a minus sign and the Hindi word on the left. ' +
    'Then three sums of three steps each (5 - 2 in mangoes, 4 - 3 in footballs, 5 - 1 in coconuts). ' +
    '"Count these first — 5." stands them along the top row of boxes, each box lit blue with its count, and writes a blue 5 on the left. ' +
    '"Take 2 away." strikes the last two out with a red cross, lights their boxes purple and counts them from one, and writes "- 2" under the 5 in purple. ' +
    '"5 take away 2 leaves 3." shows them gone: the three that are left are lit green and counted, the line is drawn under the sum and "= 3" written in green. ' +
    'The sum on the left is written as in a copybook, one number under the other, and grows a line as each line is said. ' +
    'It follows adding (math-ukg-add-single) and runs on into adding bigger numbers (math-ukg-add-double). ' +
    'Words and layout both come from tools/build/subsingle.js and tools/lib/sums.js: change them there.',
  // No budget of its own: fourteen small things, counted twice over for the sun shadows, are inside the standard one.
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
