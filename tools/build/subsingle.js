#!/usr/bin/env node
/**
 * Lay the "taking away" lesson out on the wooden table.
 *
 *   node tools/build/subsingle.js     rewrites app/lessons/math-ukg-sub-single.json
 *
 * The room, the table and what stands on it are described in
 * tools/lib/sums.js. An open basket stands at the right end of the table,
 * tipped towards the child, and a thing that is taken away jumps into it:
 * the child sees it go, and sees it lying there afterwards.
 *
 * Each of the three sums is three steps, and the lesson's own three lines:
 *
 *   "Count these first — 5."     five mangoes in a row on the table, each
 *                                in front of a sky-blue card with its count;
 *                                a blue 5 written over them
 *   "Take 2 away."               the last two step aside from the others,
 *                                onto lilac cards that lean towards the
 *                                basket and are counted from one; "- 2" is
 *                                written; then they jump into the basket,
 *                                one after the other, and the basket gives
 *                                a little under each
 *   "5 take away 2 leaves 3."    the three that are left are on mint green
 *                                cards and counted; the two lie in the
 *                                basket; "= 3" is written in green, and the
 *                                three hop one after another
 *
 * Nothing is struck out. A cross says "wrong", and hides the thing it is on.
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

const LESSON = 'math-ukg-sub-single';

/** The three sums, and what each is counted in. */
const SUMS = [
  { a: 5, b: 2, thing: THINGS.mango },
  { a: 4, b: 3, thing: THINGS.football },
  { a: 5, b: 1, thing: THINGS.pumpkin },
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

/** When the first thing jumps into the basket, in seconds of "Take 2 away.", and how long after it the next one goes. */
const JUMP = { first: 2.2, next: 0.9 };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** Seconds of a step at which the other things happen. */
const WHEN = {
  /** "Take 2 away.": the two step aside between these, and "- 2" is written. */
  open: [0.2, 0.75], second: 1.1,
  /** "5 take away 2 leaves 3.": "= 3" is written, and what is left begins to hop, `wave` apart. */
  answer: 2.1, hop: 2.7, wave: 0.26,
};

const kit = sumKit({ library, font, away: true });
const room = kit.furniture();
const { steps, add: step } = stepsFor(LESSON, tables, old);

const hello = kit.still(SUMS.map(({ thing }) => thing));
step(HELLO, LENGTH.hello, { show: [...room, ...hello.ids, ...kit.title(['TAKE', 'AWAY'], 'minus', 'घटाना', FIRST, hello.top)] });

const count = (n) => Array.from({ length: n }, (_, i) => i + 1);

for (const { a, b, thing } of SUMS) {
  const left = a - b;
  const row = kit.row(a, { gapAfter: left });
  const written = kit.sum(a, 'minus', b, row.top + 0.12);
  const kept = count(left);
  const taken = count(b).map((i) => left + i);
  // The one nearest the basket goes first.
  const order = [...taken].reverse();
  /** A thing that will be taken stands up against the others until it steps aside: it is named apart from itself in the row. */
  const shut = (i) => (i > left ? { x: row.shut(i), tag: 'Shut' } : {});

  // "Count these first — 5.": all of them in one row, with no gap yet.
  step(SAY.first(a), LENGTH.count, {
    show: [
      ...room, ...written.first,
      ...count(a).flatMap((i) => kit.card(row, i, i, FIRST, shut(i))),
      ...count(a).flatMap((i) => kit.thing(thing, row, i, shut(i))),
    ],
  });

  // "Take 2 away.": the last two step aside onto leaning lilac cards, counted from one, and then jump into the basket.
  const away = kit.going(thing, row, order, { first: JUMP.first, next: JUMP.next, open: WHEN.open });
  step(SAY.take(b), LENGTH.take, {
    show: [
      ...kit.furniture({ drops: away.lands }), ...written.second(WHEN.second),
      ...kept.flatMap((i) => kit.card(row, i, i, FIRST)),
      ...taken.flatMap((i, k) => kit.card(row, i, k + 1, SECOND, {
        lean: true, tag: 'Open', path: (place, behind) => kit.paths.slide(behind(row.shut(i)), place, ...WHEN.open),
      })),
      ...kept.flatMap((i) => kit.thing(thing, row, i)),
      ...away.ids,
    ],
  });

  // "5 take away 2 leaves 3.": what is left is green and counted; what was taken lies in the basket.
  step(SAY.leaves(a, b), LENGTH.leaves, {
    show: [
      ...room, ...written.answer(WHEN.answer),
      ...kept.flatMap((i) => kit.card(row, i, i, ANSWER)),
      ...kept.flatMap((i, k) => kit.hopping(thing, row, i, WHEN.hop + WHEN.wave * k)),
      ...kit.gone(thing, row, order),
    ],
  });
}

const placed = kit.placed(LESSON, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: STAGE,
  next: 'math-ukg-add-double',
  notes:
    'Taking away, with real things on a table of light wood in a room of one colour (tools/lib/sums.js). "Hello kids!" first, with TAKE AWAY, a minus sign and the Hindi word over the table, and one of each thing the lesson counts standing on it. ' +
    'Then three sums of three steps each (5 - 2 in mangoes, 4 - 3 in footballs, 5 - 1 in pumpkins). ' +
    '"Count these first — 5." stands them in a row on the table, each in front of a solid sky-blue card with its count, and writes a blue 5 over them. ' +
    '"Take 2 away." has the last two step aside onto lilac cards that lean towards the basket, counted from one; "- 2" is written; and then they jump into the open basket at the right end of the table, one after the other. Nothing is struck out. ' +
    '"5 take away 2 leaves 3." shows the three that are left on mint green cards, counted, and the two lying in the basket; "= 3" is written in green and the three hop one after another. ' +
    'What is written is in the middle of the picture at every moment: it moves over as the next part of the sum arrives. ' +
    'It follows adding (math-ukg-add-single) and runs on into adding bigger numbers (math-ukg-add-double). ' +
    'Words and layout both come from tools/build/subsingle.js and tools/lib/sums.js: change them there.',
  budget: {
    triangles: 240000,
    why: 'The checker adds up every object of every step as if all were shown at once, and each a second time for its shadow. A thing here is in the lesson two or three times over: standing in the row, jumping into the basket, lying in it, hopping when the sum is done. A step begins its seconds at nothing, so a thing that moves in one step and stands in the next has to be two objects, and they are never shown together. The most a step really shows is four footballs and the basket: about 63,000 triangles, shadows counted. It comes to more than the standard budget only on paper.',
  },
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${await writeStage()}; ${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
