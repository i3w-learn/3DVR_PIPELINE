#!/usr/bin/env node
/**
 * Lay the "adding bigger numbers" lesson out on the wooden table.
 *
 *   node tools/build/adddouble.js     rewrites app/lessons/math-ukg-add-double.json
 *
 * The room, the table and what stands on it are described in
 * tools/lib/sums.js. This lesson has numbers above ten, so the table has an
 * open shelf along its back for the trays of ten, over the ones.
 *
 * ## Tens and ones
 *
 * A number above ten is tens and ones, as the counting lessons taught it
 * (tools/build/counting.js): a ten is a tray of ten balls, a one is a single
 * tennis ball. So 12 is a tray and two balls. Each of the three sums is two
 * steps, and the lesson's own two lines:
 *
 *   "12 + 6. Have a think."   both numbers as things: the first in blue (a
 *                             tray that fills ball by ball and then says 10
 *                             on a blue tab, and two balls on sky-blue cards
 *                             counted on from it: 11, 12), a plus sign, and
 *                             the second after it in lilac, counted from
 *                             one; "12 + 6 =" written over them, and a pale
 *                             tile with a question mark where the answer
 *                             will be
 *   "12 plus 6 is 18."        all of it green, and counted straight through:
 *                             the tray says 10 and the balls 11 to 18; the
 *                             tile goes and 18 is written in its place; the
 *                             tray and the balls hop one after another
 *
 * The first step is the thinking time: everything needed to work the sum out
 * is on the table, and the answer is not.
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

const LESSON = 'math-ukg-add-double';

/** The three sums. None carries: the ones never come to more than nine. */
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

/** Seconds of a step at which things happen. */
const WHEN = {
  /** "Have a think.": the first tray begins to fill. */
  fill: 0.3,
  /** "12 plus 6 is 18.": 18 is written, and the things begin to hop, `wave` apart. */
  answer: 1.9, hop: 2.5, wave: 0.15,
};

const kit = sumKit({ library, font, tens: true });
const ONE = THINGS.ball;
const { steps, add: step } = stepsFor(LESSON, tables, old);

const hello = kit.still([ONE, ONE, ONE]);
step(HELLO, LENGTH.hello, { show: [...kit.furniture(), ...hello.ids, ...kit.title(['ADD'], 'plus', 'जोड़', FIRST, hello.top)] });

const count = (n) => Array.from({ length: n }, (_, i) => i + 1);

for (const [a, b] of SUMS) {
  const [aTens, aOnes, bTens, bOnes] = [Math.floor(a / 10), a % 10, Math.floor(b / 10), b % 10];
  if (aOnes + bOnes > 9) throw new Error(`${a} + ${b} carries, and the table has no way to show that`);

  const [nTens, nOnes] = [aTens + bTens, aOnes + bOnes];
  // The ones: the first number's on the left, the second number's after them, with a plus sign between if there are both.
  const both = aOnes && bOnes;
  const ones = nOnes ? kit.row(nOnes, both ? { gapAfter: aOnes } : {}) : null;
  // The tens, on a shelf over them that is as long as the longer row.
  const tens = kit.trays(nTens, { gapAfter: bTens ? aTens : 0, over: ones });
  const room = kit.furniture({ shelf: tens.shelf });
  const written = kit.sum(a, 'plus', b, tens.top + 0.08);

  // "12 + 6. Have a think.": the first number in blue, the second after it in lilac, each counted from its own tens. The trays fill, one after another.
  let filling = WHEN.fill;
  const fill = () => { const t = filling; filling += kit.FILL; return t; };
  step(SAY.think(a, b), LENGTH.think, {
    show: [
      ...room, ...written.think,
      ...count(aTens).flatMap((t) => kit.tray(tens, t, t, FIRST, { fill: fill() })),
      ...count(bTens).flatMap((t) => kit.tray(tens, aTens + t, t, SECOND, { fill: fill() })),
      ...count(aOnes).flatMap((i) => kit.card(ones, i, aTens * 10 + i, FIRST)),
      ...count(bOnes).flatMap((i) => kit.card(ones, aOnes + i, bTens * 10 + i, SECOND)),
      ...count(nOnes).flatMap((i) => kit.thing(ONE, ones, i)),
      ...(both ? kit.between(ones, 0.2) : []),
    ],
  });

  // "12 plus 6 is 18.": all of it green, and counted straight through; then they hop, the trays first.
  let hops = 0;
  const hopAt = () => WHEN.hop + WHEN.wave * hops++;
  step(SAY.is(a, b), LENGTH.is, {
    show: [
      ...room, ...written.is(WHEN.answer),
      ...count(nTens).flatMap((t) => kit.tray(tens, t, t, ANSWER, { hopAt: hopAt() })),
      ...count(nOnes).flatMap((i) => kit.card(ones, i, nTens * 10 + i, ANSWER)),
      ...count(nOnes).flatMap((i) => kit.hopping(ONE, ones, i, hopAt())),
      ...(both ? kit.between(ones) : []),
    ],
  });
}

const placed = kit.placed(LESSON, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: STAGE,
  next: 'math-ukg-sub-double',
  notes:
    'Adding numbers above ten, with real things on a table of light wood in a room of one colour (tools/lib/sums.js). "Hello kids!" first, with ADD, a plus sign and the Hindi word over the table, and a tray of ten and three balls standing on it. ' +
    'Then three sums of two steps each (10 + 5, 12 + 6, 20 + 15). A number is tens and ones, as in the counting lessons: a ten is a coral tray of ten balls on the open shelf along the back of the table, a one is a tennis ball on the table under it. ' +
    '"12 + 6. Have a think." shows both numbers as things, the first in blue (a tray that fills ball by ball and then says 10 on a blue tab, two balls on sky-blue cards counted on from the tray) and the second after it in lilac (six balls on lilac cards, counted from one), with a plus sign between them, and writes "12 + 6 =" over them with a pale question-mark tile where the answer will be. ' +
    '"12 plus 6 is 18." turns all of it green and counts straight through (the tray says 10, the balls 11 to 18); 18 is written in green where the tile was, and the tray and the balls hop one after another. ' +
    'None of the sums carries. ' +
    'It follows taking away (math-ukg-sub-single) and runs on into taking away from bigger numbers (math-ukg-sub-double). ' +
    'Words and layout both come from tools/build/adddouble.js and tools/lib/sums.js: change them there.',
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${await writeStage()}; ${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
