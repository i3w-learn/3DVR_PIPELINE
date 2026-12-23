#!/usr/bin/env node
/**
 * Lay the "adding" lesson out on the wooden table.
 *
 *   node tools/build/addsingle.js     rewrites app/lessons/math-ukg-add-single.json
 *
 * The room, the table and what stands on it are described in
 * tools/lib/sums.js. The two numbers stand in one row, the first on the left
 * and the second after it, with a plus sign between them: the row on the
 * table is the sum written over it.
 *
 * Each of the three sums is three steps, and the lesson's own three lines:
 *
 *   "Count these first — 2."     two balloons in the middle of the table,
 *                                each in front of a sky-blue card with its
 *                                count; a blue 2 written over them
 *   "Now count these — 3."       the two move over to the left and three
 *                                more drop in beside them, on lilac cards
 *                                counted from one, with a plus sign between
 *                                the two lots; the 2 moves over and "+ 3"
 *                                is written beside it
 *   "2 and 3 together make 5."   every card is mint green and the row is
 *                                counted straight through; "2 + 3" moves
 *                                over, "= 5" is written in green, and the
 *                                five hop one after another
 *
 * What is on the table and what is written are in the middle of the picture
 * at every moment: nothing waits at one side for the rest to come.
 *
 * ## The words
 *
 * Unchanged, in every language, so each line keeps the voice it was recorded
 * with. They are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { ANSWER, FIRST, SECOND, STAGE, THINGS, sumKit, writeStage } from '../lib/sums.js';

const LESSON = 'math-ukg-add-single';

/** The three sums, and what each is counted in. */
const SUMS = [
  { a: 2, b: 3, thing: THINGS.balloon },
  { a: 4, b: 1, thing: THINGS.teddy },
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

/** Seconds of a step at which things happen: the voice says the number at about the second its writing comes. */
const WHEN = {
  /** "Now count these — 3.": the first lot moves over between these, and the new ones drop in from `drop`, `next` apart. */
  move: [0.15, 0.8], drop: 0.9, next: 0.16,
  /** … and "+ 3" is written. */
  second: 1.9,
  /** "2 and 3 together make 5.": "= 5" is written, and the things begin to hop, `wave` apart. */
  answer: 2.1, hop: 2.7, wave: 0.2,
};

const kit = sumKit({ library, font });
const room = kit.furniture();
const { steps, add: step } = stepsFor(LESSON, tables, old);

const hello = kit.still(SUMS.map(({ thing }) => thing));
step(HELLO, LENGTH.hello, { show: [...room, ...hello.ids, ...kit.title(['ADD'], 'plus', 'जोड़', FIRST, hello.top)] });

const count = (n) => Array.from({ length: n }, (_, i) => i + 1);

for (const { a, b, thing } of SUMS) {
  const row = kit.row(a + b, { gapAfter: a, tall: thing.tall });
  const written = kit.sum(a, 'plus', b, row.top + 0.12);
  const firsts = count(a);
  const seconds = count(b).map((i) => a + i);

  // "Count these first — 2.": the first number alone, in the middle of the table.
  step(SAY.first(a), LENGTH.count, {
    show: [
      ...room, ...written.first,
      ...firsts.flatMap((i) => kit.card(row, i, i, FIRST, { x: row.alone(i), tag: 'Alone' })),
      ...firsts.flatMap((i) => kit.thing(thing, row, i, { x: row.alone(i), tag: 'Alone' })),
    ],
  });

  // "Now count these — 3.": the first lot moves over, and the second drops in beside it with a plus sign between.
  step(SAY.second(b), LENGTH.count, {
    show: [
      ...room, ...written.second(WHEN.second),
      ...firsts.flatMap((i) => kit.card(row, i, i, FIRST, {
        tag: 'Slide', path: (place, behind) => kit.paths.slide(behind(row.alone(i)), place, ...WHEN.move),
      })),
      ...firsts.flatMap((i) => kit.sliding(thing, row, i, row.alone(i), ...WHEN.move)),
      ...kit.between(row, WHEN.move[1]),
      ...seconds.flatMap((i, k) => kit.card(row, i, k + 1, SECOND, {
        tag: 'Late', path: (place) => kit.paths.popIn(place, WHEN.drop + WHEN.next * k + 0.3),
      })),
      ...seconds.flatMap((i, k) => kit.dropping(thing, row, i, WHEN.drop + WHEN.next * k)),
    ],
  });

  // "2 and 3 together make 5.": counted straight through, in green; then they hop, one after another.
  step(SAY.together(a, b), LENGTH.together, {
    show: [
      ...room, ...written.answer(WHEN.answer),
      ...count(a + b).flatMap((i) => kit.card(row, i, i, ANSWER)),
      ...count(a + b).flatMap((i, k) => kit.hopping(thing, row, i, WHEN.hop + WHEN.wave * k)),
      ...kit.between(row),
    ],
  });
}

const placed = kit.placed(LESSON, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: STAGE,
  next: 'math-ukg-sub-single',
  budget: {
    triangles: 190000,
    why: 'The checker adds up every object of every step as if all were shown at once, and each a second time for its shadow. A thing here is in the lesson two or three times over: standing in the middle, moving over to make room, hopping when the sum is done. A step begins its seconds at nothing, so a thing that moves in one step and stands in the next has to be two objects, and they are never shown together. The most a step really shows is seven apples: about 44,000 triangles, shadows counted. It comes to more than the standard budget only on paper.',
  },
  notes:
    'Adding, with real things on a table of light wood in a room of one colour (tools/lib/sums.js). "Hello kids!" first, with ADD, a plus sign and the Hindi word over the table, and one of each thing the lesson counts standing on it. ' +
    'Then three sums of three steps each (2 + 3 in balloons, 4 + 1 in teddy bears, 3 + 4 in apples). ' +
    '"Count these first — 2." stands the first number in the middle of the table, each thing in front of a solid sky-blue card with its count, and writes a blue 2 over them. ' +
    '"Now count these — 3." moves them over to the left and drops the second number in beside them on lilac cards counted from one, with a plus sign standing between the two lots; the 2 moves over and "+ 3" is written beside it. ' +
    '"2 and 3 together make 5." turns every card mint green and counts the row straight through; "2 + 3" moves over, "= 5" is written in green, and the things hop one after another. ' +
    'What is on the table and what is written over it are in the middle of the picture at every moment. A balloon floats on a short string. ' +
    'It runs on into taking away (math-ukg-sub-single). ' +
    'Words and layout both come from tools/build/addsingle.js and tools/lib/sums.js: change them there.',
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${await writeStage()}; ${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
