#!/usr/bin/env node
/**
 * Lay the "taking away from bigger numbers" lesson out on the wooden table.
 *
 *   node tools/build/subdouble.js     rewrites app/lessons/math-ukg-sub-double.json
 *
 * The room, the table and what stands on it are described in
 * tools/lib/sums.js. This lesson has numbers above ten, so the table has an
 * open shelf along its back for the trays of ten, over the ones, and an open
 * basket at its right end takes what is taken away.
 *
 * ## Tens and ones, and into the basket
 *
 * A number above ten is tens and ones, as the counting lessons taught it
 * (tools/build/counting.js): a ten is a tray of ten balls, a one is a single
 * tennis ball. So 18 is a tray and eight balls. Each of the three sums is two
 * steps, and the lesson's own two lines:
 *
 *   "18 - 6. Have a think."   18 as things, in blue, counted on from the
 *                             tray (10, then 11, 12 …); the six to be taken
 *                             stand apart from the two that stay, on lilac
 *                             cards that lean towards the basket, counted
 *                             from one; "18 - 6 =" written over them, and a
 *                             pale tile with a question mark where the
 *                             answer will be
 *   "18 minus 6 is 12."       the six jump into the basket, one after
 *                             another, and lie in it; what is left is green
 *                             and counted (the tray says 10, the balls 11
 *                             and 12); the tile goes and 12 is written in
 *                             its place, and what is left hops
 *
 * 30 - 10 takes a whole ten. It has no ones, so there is no shelf: its
 * three trays stand on the table itself and the sum is written bigger over
 * them. The third tray leans towards the basket, and it is the tray that
 * jumps into it.
 *
 * Nothing is struck out. A cross says "wrong", and hides the thing it is on.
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

/** When the first thing jumps into the basket, in seconds of its step, and how long after it the next one goes. */
const JUMP = { first: 0.5, next: 0.32 };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** Seconds of a step at which the other things happen. */
const WHEN = {
  /** "Have a think.": the first tray begins to fill. */
  fill: 0.3,
  /** "18 minus 6 is 12.": 12 is written this long after the last thing has landed (and no sooner than `answer`), and what is left hops. */
  answer: 1.9, after: 0.3, hop: 0.6, wave: 0.18,
};

const kit = sumKit({ library, font, tens: true, away: true });
const ONE = THINGS.ball;
const { steps, add: step } = stepsFor(LESSON, tables, old);

const hello = kit.still([ONE, ONE, ONE]);
step(HELLO, LENGTH.hello, { show: [...kit.furniture(), ...hello.ids, ...kit.title(['TAKE', 'AWAY'], 'minus', 'घटाना', FIRST, hello.top)] });

const count = (n) => Array.from({ length: n }, (_, i) => i + 1);

for (const [a, b] of SUMS) {
  const [aTens, aOnes, bTens, bOnes] = [Math.floor(a / 10), a % 10, Math.floor(b / 10), b % 10];
  if (bOnes > aOnes || bTens > aTens) throw new Error(`${a} - ${b} borrows, and the table has no way to show that`);
  if (bOnes && bTens) throw new Error(`${a} - ${b} takes tens and ones, and the basket holds one kind of thing at a time`);

  // What is left, and what is taken: the last of the ones, the last of the tens.
  const [tensLeft, onesLeft] = [aTens - bTens, aOnes - bOnes];
  const ones = aOnes ? kit.row(aOnes, onesLeft && bOnes ? { gapAfter: onesLeft } : {}) : null;
  // The tens, on a shelf over the ones that is as long as the longer row and stops short of the basket.
  // A sum of whole tens has no ones: its trays stand on the table itself, and it is written bigger over them.
  const tens = kit.trays(aTens, { gapAfter: bTens ? tensLeft : 0, over: ones });
  const { shelf } = tens;
  const written = ones ? kit.sum(a, 'minus', b, tens.top + 0.08) : kit.sum(a, 'minus', b, tens.top + 0.3, { big: 1.25 });

  // "18 - 6. Have a think.": 18 in blue, counted on from the tray; the six to be taken stand apart on leaning lilac cards, counted from one.
  let filling = WHEN.fill;
  const fill = () => { const t = filling; filling += kit.FILL; return t; };
  step(SAY.think(a, b), LENGTH.think, {
    show: [
      ...kit.furniture({ shelf }), ...written.think,
      ...count(tensLeft).flatMap((t) => kit.tray(tens, t, t, FIRST, { fill: fill() })),
      ...count(bTens).flatMap((t) => kit.tray(tens, tensLeft + t, t, SECOND, { fill: fill(), lean: true })),
      ...count(onesLeft).flatMap((i) => kit.card(ones, i, aTens * 10 + i, FIRST)),
      ...count(bOnes).flatMap((i) => kit.card(ones, onesLeft + i, bTens * 10 + i, SECOND, { lean: true })),
      ...count(aOnes).flatMap((i) => kit.thing(ONE, ones, i)),
    ],
  });

  // "18 minus 6 is 12.": they jump into the basket, the one nearest it first, and what is left is green and counted.
  let jumps = 0;
  const when = () => JUMP.first + JUMP.next * jumps++;
  const traysAway = count(bTens).reverse().map((t) => kit.trayGoing(tens, tensLeft + t, t, SECOND, when()));
  const onesAway = bOnes
    ? kit.going(ONE, ones, count(bOnes).reverse().map((i) => onesLeft + i), { first: when(), next: JUMP.next })
    : { ids: [], lands: [] };
  const lands = [...traysAway.flatMap((gone) => gone.lands), ...onesAway.lands];
  const answer = Math.max(WHEN.answer, Math.max(...lands) + WHEN.after);
  let hops = 0;
  const hopAt = () => answer + WHEN.hop + WHEN.wave * hops++;
  step(SAY.is(a, b), LENGTH.is, {
    show: [
      ...kit.furniture({ shelf, drops: lands }), ...written.is(answer),
      ...count(tensLeft).flatMap((t) => kit.tray(tens, t, t, ANSWER, { hopAt: hopAt() })),
      ...traysAway.flatMap((gone) => gone.ids),
      ...count(onesLeft).flatMap((i) => kit.card(ones, i, tensLeft * 10 + i, ANSWER)),
      ...count(onesLeft).flatMap((i) => kit.hopping(ONE, ones, i, hopAt())),
      ...onesAway.ids,
    ],
  });
}

const placed = kit.placed(LESSON, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: STAGE,
  notes:
    'Taking away from numbers above ten, with real things on a table of light wood in a room of one colour (tools/lib/sums.js). "Hello kids!" first, with TAKE AWAY, a minus sign and the Hindi word over the table, and a tray of ten and three balls standing on it. ' +
    'Then three sums of two steps each (15 - 5, 18 - 6, 30 - 10). A number is tens and ones, as in the counting lessons: a ten is a coral tray of ten balls on the open shelf along the back of the table, a one is a tennis ball on the table under it. ' +
    '"18 - 6. Have a think." shows 18 as things in blue, counted on from the tray (it fills ball by ball, says 10, then 11, 12); the six to be taken stand apart on lilac cards that lean towards the basket, counted from one; "18 - 6 =" is written over them, with a pale question-mark tile where the answer will be. Nothing is struck out. ' +
    '"18 minus 6 is 12." has the six jump into the open basket at the right end of the table, one after another, and lie there; what is left is green and counted; 12 is written in green where the tile was, and what is left hops. ' +
    '30 - 10 takes a whole ten. It has no ones, so there is no shelf: its three trays stand on the table itself and the sum is written bigger over them; the third tray leans towards the basket, and it is the tray that jumps into it. None of the sums borrows. ' +
    'It follows adding bigger numbers (math-ukg-add-double) and is the last of the four sum lessons. ' +
    'Words and layout both come from tools/build/subdouble.js and tools/lib/sums.js: change them there.',
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${await writeStage()}; ${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
