#!/usr/bin/env node
/**
 * Lay the "divide" lesson out on a counting board of three rows of six, in number land.
 *
 *   node tools/build/divide.js     rewrites app/lessons/math-ukg-divide-single.json
 *                                  (and app/stages/numberopen.json, from numberland.json)
 *
 * It was beads on a table with a number card behind them. Numbers have a
 * place of their own (number land; see tools/build/numbers.js), and this is
 * laid out in it: the sum on the left of the board, and what is shared on
 * the right. It follows on from multiplying (tools/build/multiply.js), on
 * the same kind of board: there, rows were put together; here, things are
 * dealt out into equal rows.
 *
 * ## Sharing is dealing out into equal rows
 *
 * The board has three rows of six boxes (the land's own is five over five;
 * see tools/lib/numbergrid.js for how a lesson brings its own). Each sum is
 * three steps, and the lesson's own three lines:
 *
 *   "Here are 6."                      six oranges along the top row, each in
 *                                      its own lit box, counted 1 to 6. On the
 *                                      left, in solid digits: 6
 *   "Share them into 2 equal groups."  the same six, dealt out again: three in
 *                                      the top row and three in the row under
 *                                      it. Each row is lit as ONE thing, in a
 *                                      colour of its own, and counted from
 *                                      one: 1 2 3, and 1 2 3. On the left the
 *                                      sum grows: 6 ÷ 2
 *   "6 ÷ 2 is 3."                      and under the sum: = 3
 *
 * Twelve is two rows of six, and shared into three it is three rows of four.
 * The old lesson said "Share them into 2 equal groups." twice and "…3 equal
 * groups." three times, once for each group it pointed at. Here all the
 * groups are seen at once, each in its own colour, so the line is said once.
 *
 * ## The words
 *
 * "Hello kids!" is new. The six lines after it are the lesson's own, word
 * for word in every language, so each keeps the voice it was recorded with.
 * They are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { STAGE, gridKit, openStage, placedIn } from '../lib/numbergrid.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-ukg-divide-single';

/** The board: three rows of six boxes, as wide over all as the land's own board and a little taller, like the multiplying board. */
const SHAPE = { cols: 6, rows: 3, cell: 0.72, rise: 0.96, left: 2.93 };

/** What is shared: an orange, as big as a box of this board will hold with its number showing over it. */
const THING = 'realorange';
const FIT = { width: 0.5, height: 0.46, depth: 0.52 };

/** A lit box behind a thing that is only counted, and a colour for each group once they are shared. All clear of orange. */
const COUNTED = '#7b2fbe';
const GROUPS = ['#0f8a32', '#1557d6', '#c2185b'];

/**
 * A box's number: small, for a low box, and moved away from the upright that
 * would hide it. The boxes far to the right are seen from the side, and the
 * upright on a box's left hides the left of its back.
 */
const NUMBER = { badge: 'small', clear: 0.18 };

/** The sum's colours: how many there are, the sign, how many groups, and the answer. */
const INK = { all: '#cf1414', sign: '#22303c', groups: '#1557d6', answer: '#0f8a32' };

/** The two sums: how many things, and how many groups they are shared into. */
const SUMS = [
  {
    key: 'a', all: 6, groups: 2,
    here: { en: 'Here are 6.', hi: 'यहाँ 6 हैं।' },
    share: { en: 'Share them into 2 equal groups.', hi: '2 बराबर हिस्सों में बाँटो।' },
    say: { en: '6 ÷ 2 is 3.', hi: '6 ÷ 2 = 3।' },
  },
  {
    key: 'b', all: 12, groups: 3,
    here: { en: 'Here are 12.', hi: 'यहाँ 12 हैं।' },
    share: { en: 'Share them into 3 equal groups.', hi: '3 बराबर हिस्सों में बाँटो।' },
    say: { en: '12 ÷ 3 is 4.', hi: '12 ÷ 3 = 4।' },
  },
];

const HELLO = {
  en: 'Hello kids! Let us learn to divide.',
  hi: 'नमस्ते बच्चो! चलो भाग करना सीखें।',
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, here: 6000, share: 7000, sum: 7000 };

await openStage();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const kit = gridKit({ library, font, shape: SHAPE });
const { plan, board } = kit;

/** The clear left of the board. The sum is two lines of solid digits: "12 ÷ 3" above, and "= 4" under it when the answer is said. */
const MID = plan.sill + plan.height / 2;
const HEIGHT = 0.7;
const LEFT = {
  x: plan.numberX,
  height: HEIGHT,
  line: MID + 0.16,
  answer: MID - 0.2 - HEIGHT,
  /** "Hello kids!": the sign, the word under it, and the word in Hindi under that. */
  title: { sign: MID + 0.86, size: 0.95, word: MID - 0.42, most: 0.5, widest: 2.45, hindi: MID - 1.12 },
};

// "Hello kids!": the divide sign and its name, and the board with nothing in its boxes yet.
const hello = [
  board,
  kit.sign('titleSign', 'divide', INK.all, LEFT.x, LEFT.title.sign, LEFT.title.size),
  kit.word('titleWord', 'DIVIDE', COUNTED, LEFT.x, LEFT.title.word, LEFT.title.most, LEFT.title.widest),
  kit.card('titleHindi', 'भाग', LEFT.x, LEFT.title.hindi, 0.46),
];

// An orange for a box, made the first time a step needs one there.
const oranges = new Map();
const orange = (row, col) => {
  const id = `orange${row + 1}${col + 1}`;
  if (!oranges.has(id)) oranges.set(id, kit.thing(id, THING, row, col, FIT));
  return id;
};

const { steps, add: step } = stepsFor(LESSON, tables, old);
step(HELLO, LENGTH.hello, { show: hello });

for (const sum of SUMS) {
  const each = sum.all / sum.groups;
  if (!Number.isInteger(each) || each > SHAPE.cols || sum.groups > SHAPE.rows) throw new Error(`${sum.all} ÷ ${sum.groups} does not fit the board`);

  // "6 ÷ 2": the first number is written when the things are counted, and the rest joins it.
  const written = (parts) => kit.sum(
    [`${sum.key}All`, `${sum.key}Divide`, `${sum.key}Groups`].slice(0, parts),
    [String(sum.all), 'divide', String(sum.groups)],
    [INK.all, INK.sign, INK.groups],
    LEFT.x, LEFT.line, LEFT.height,
  ).slice(0, parts);

  // "Here are 6.": along the rows as a page is read, each in its own lit box with its count.
  const counted = Array.from({ length: sum.all }, (_, i) => {
    const row = Math.floor(i / SHAPE.cols);
    const col = i % SHAPE.cols;
    return [orange(row, col), kit.lit(`${sum.key}Count${i + 1}`, row, col, { numbers: i + 1, color: COUNTED, ...NUMBER })];
  }).flat();
  step(sum.here, LENGTH.here, { show: [board, ...counted, ...written(1)] });

  // "Share them into 2 equal groups.": dealt out again, a group a row, each row lit as one thing and counted from one.
  const shared = Array.from({ length: sum.groups }, (_, row) => [
    ...Array.from({ length: each }, (__, col) => orange(row, col)),
    kit.lit(`${sum.key}Group${row + 1}`, row, 0, {
      cols: each,
      numbers: Array.from({ length: each }, (__, i) => i + 1).join(' '),
      color: GROUPS[row],
      ...NUMBER,
    }),
  ]).flat();
  step(sum.share, LENGTH.share, { show: [board, ...shared, ...written(3)] });

  // "6 ÷ 2 is 3.": the answer under the sum.
  const answer = kit.sum(
    [`${sum.key}Equals`, `${sum.key}Answer`],
    ['equals', String(each)],
    [INK.sign, INK.answer],
    LEFT.x, LEFT.answer, LEFT.height,
  );
  step(sum.say, LENGTH.sum, { show: [board, ...shared, ...written(3), ...answer] });
}

const placed = placedIn(LESSON, kit.objects, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: STAGE,
  next: 'math-ukg-compare-numbers',
  notes:
    'Dividing as sharing into equal rows, on a counting board of three rows of six in number land (the land with its own five-over-five board taken out; the lesson brings this one). "Hello kids!" first, with the divide sign and its name on the left. ' +
    'Then two sums of three steps each. "Here are 6." stands six oranges along the top row, each in its own lit box counted 1 to 6, with a solid 6 on the left. ' +
    '"Share them into 2 equal groups." deals the same six out again, three in the top row and three in the row under it; each row is lit as one thing in a colour of its own and counted from one, and the sum on the left grows to "6 ÷ 2". ' +
    '"6 ÷ 2 is 3." brings "= 3" in under the sum. Then twelve, two rows of six, shared into three rows of four: "12 ÷ 3 = 4". ' +
    'The old lesson said the sharing line once for each group; here all the groups are seen at once, so it is said once. ' +
    'Words and layout both come from tools/build/divide.js: change them there.',
  // No budget of its own: sixteen oranges, counted twice over for the sun shadows, are inside the standard one.
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
