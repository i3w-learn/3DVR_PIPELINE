#!/usr/bin/env node
/**
 * Lay the "compare numbers" lesson out on a counting board of two rows of eight, in number land.
 *
 *   node tools/build/comparenumbers.js     rewrites app/lessons/math-ukg-compare-numbers.json
 *                                          (and app/stages/numberopen.json, from numberland.json)
 *
 * It was two number cards on a table with a sign card between them. Numbers
 * have a place of their own (number land; see tools/build/numbers.js), and
 * this is laid out in it: the two numbers and their sign on the left of the
 * board, and what they count on the right.
 *
 * It follows on from "more and less" (tools/build/moreless.js), which the
 * child did a year earlier with four balloons and two. That lesson ended on a
 * word; this one ends on a SIGN between two numbers, and the numbers go up
 * to eight, so the board has two rows of eight boxes (the land's own is five
 * over five; see tools/lib/numbergrid.js for how a lesson brings its own).
 *
 * ## Why one against one
 *
 * "7 is greater than 3" is not something a child can see in the two digits.
 * So seven red balloons stand along the top row and three blue along the
 * bottom, each blue under a red. Each sum is two steps, and the lesson's own
 * two lines:
 *
 *   "Look at 7 and 3."        every balloon in its own lit box, counted
 *                             along its row. On the left, in solid digits,
 *                             a red 7 and a blue 3, with a gap between them
 *   "7 is greater than 3."    every column with a red AND a blue is lit
 *                             green as one thing: those are matched. The red
 *                             with no partner stay in their own boxes. The
 *                             sign comes into the gap, 7 > 3, with its name
 *                             under it (GREATER, LESS or EQUAL) and the name
 *                             in Hindi under that
 *
 * The open side of the sign is towards the row that runs on further.
 *
 * ## The words
 *
 * "Hello kids!" is new. The six lines after it are the lesson's own, word
 * for word in every language, so each keeps the voice it was recorded with,
 * with one correction: the Hindi said "5, 5 से बराबर है" and now says
 * "5, 5 के बराबर है". They are written HERE, in English and Hindi; Marathi and
 * Odia come from raw/translations/. A clip is named after its step, and every
 * line has moved one step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { STAGE, gridKit, openStage, placedIn } from '../lib/numbergrid.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-ukg-compare-numbers';

/** The board: two rows of eight boxes, as tall and as wide over all as the land's own board. */
const SHAPE = { cols: 8, rows: 2, cell: 0.6, rise: 1.3, left: 2.45 };

/** The two kinds of thing: the same balloon, red along the top row and blue along the bottom, as in "more and less". */
const RED = { model: 'realredballoon', colour: '#cf1414', row: 0 };
const BLUE = { model: 'realpartyballoon', colour: '#1557d6', row: 1 };
/** A balloon is narrow, and a box of this board is too: its box's number is above this. */
const FIT = { width: 0.5, height: 0.7, depth: 0.6 };

/** A lit box behind a counted balloon, and a column of two that are matched. Both clear of red and of blue, and dark enough to read a number on. */
const COUNTED = '#7b2fbe';
const MATCHED = '#0f8a32';

/**
 * A box's number: the size for a narrow box, and moved away from the upright
 * that would hide it. The boxes far to the right are seen from the side, and
 * the upright on a box's left hides the left of its back.
 */
const NUMBER = { badge: 'narrow', clear: 0.11 };

/** The three signs, each with its name in a colour of its own and its Hindi as the lesson says it. */
const SIGNS = {
  greater: { word: 'GREATER', hindi: 'बड़ा', colour: '#e25a00' },
  less: { word: 'LESS', hindi: 'छोटा', colour: '#00838a' },
  equals: { word: 'EQUAL', hindi: 'बराबर', colour: '#7b2fbe' },
};

/** The three sums: the red number, the blue number, and the sign that goes between them. */
const SUMS = [
  {
    red: 7, blue: 3, sign: 'greater',
    look: { en: 'Look at 7 and 3.', hi: '7 और 3 देखो।' },
    say: { en: '7 is greater than 3.', hi: '7, 3 से बड़ा है।' },
  },
  {
    red: 2, blue: 8, sign: 'less',
    look: { en: 'Look at 2 and 8.', hi: '2 और 8 देखो।' },
    say: { en: '2 is less than 8.', hi: '2, 8 से छोटा है।' },
  },
  {
    red: 5, blue: 5, sign: 'equals',
    look: { en: 'Look at 5 and 5.', hi: '5 और 5 देखो।' },
    say: { en: '5 is equal to 5.', hi: '5, 5 के बराबर है।' },
  },
];

const HELLO = {
  en: 'Hello kids! Let us see which number is greater, and which is less.',
  hi: 'नमस्ते बच्चो! चलो देखें, कौन सी संख्या बड़ी है और कौन सी छोटी।',
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 9000, look: 6000, sign: 7000 };

/**
 * Fifteen balloons (seven red, eight blue) are more than the standard budget
 * allows once each is counted twice over for the sun's shadows, and no more
 * than ten of them are ever on the board together.
 */
const BUDGET = {
  triangles: 230000,
  why: 'Seven red balloons and eight blue (6,656 triangles each, counted twice for the sun shadows) so that 7, 2 and 5 can stand against 3, 8 and 5; at most ten are shown in any one step.',
};

await openStage();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const kit = gridKit({ library, font, shape: SHAPE });
const { plan, board } = kit;

/** The clear left of the board: the two numbers and their sign on one line, the sign's name under it, and the name in Hindi under that. */
const MID = plan.sill + plan.height / 2;
const LEFT = {
  x: plan.numberX,
  height: 0.7,
  line: MID + 0.28,
  word: { foot: MID - 0.5, most: 0.36, widest: 2.0 },
  hindi: { foot: MID - 1.14, height: 0.42 },
  /** "Hello kids!": the three signs down the left, each with its name beside it, and the three names in Hindi under them. */
  title: {
    feet: [MID + 0.72, MID + 0.1, MID - 0.52],
    sign: { x: plan.numberX - 0.82, size: 0.4 },
    word: { x: plan.numberX + 0.28, most: 0.36, widest: 1.5 },
    hindi: { foot: MID - 1.18, height: 0.36 },
  },
};

// "Hello kids!": the three signs and their names, and the board with nothing in its boxes yet.
const hello = [
  board,
  ...Object.entries(SIGNS).flatMap(([sign, s], i) => [
    kit.sign(`title${s.word}Sign`, sign, s.colour, LEFT.title.sign.x, LEFT.title.feet[i] + LEFT.title.word.most / 2, LEFT.title.sign.size),
    kit.word(`title${s.word}`, s.word, s.colour, LEFT.title.word.x, LEFT.title.feet[i], LEFT.title.word.most, LEFT.title.word.widest),
  ]),
  kit.card('titleHindi', Object.values(SIGNS).map((s) => s.hindi).join(', '), LEFT.x, LEFT.title.hindi.foot, LEFT.title.hindi.height),
];

// A balloon and its own lit, counted box, made the first time a sum needs one there.
const made = new Map();
const once = (id, make) => { if (!made.has(id)) made.set(id, make()); return id; };
const balloon = (kind, key, i) => once(`${key}${i}`, () => kit.thing(`${key}${i}`, kind.model, kind.row, i - 1, FIT));
const counted = (kind, key, i) => once(`${key}Lit${i}`, () => kit.lit(`${key}Lit${i}`, kind.row, i - 1, { numbers: i, color: COUNTED, ...NUMBER }));
// A column lit as a matched pair: the red and the blue under it, as one thing.
const matched = (i) => once(`match${i}`, () => kit.lit(`match${i}`, 0, i - 1, { rows: 2, numbers: `${i} ${i}`, color: MATCHED, ...NUMBER }));
const upTo = (n, make) => Array.from({ length: n }, (_, i) => make(i + 1));

const { steps, add: step } = stepsFor(LESSON, tables, old);
step(HELLO, LENGTH.hello, { show: hello });

SUMS.forEach((sum, s) => {
  const key = `sum${s + 1}`;
  const sign = SIGNS[sum.sign];
  // "7 > 3" on one line; the two numbers come first, and the sign joins them.
  const [first, between, second] = kit.sum(
    [`${key}Red`, `${key}Sign`, `${key}Blue`],
    [String(sum.red), sum.sign, String(sum.blue)],
    [RED.colour, sign.colour, BLUE.colour],
    LEFT.x, LEFT.line, LEFT.height,
  );
  const always = [
    board, first, second,
    ...upTo(sum.red, (i) => balloon(RED, 'red', i)),
    ...upTo(sum.blue, (i) => balloon(BLUE, 'blue', i)),
  ];

  // "Look at 7 and 3.": every balloon in its own lit box, counted along its row.
  step(sum.look, LENGTH.look, {
    show: [...always, ...upTo(sum.red, (i) => counted(RED, 'red', i)), ...upTo(sum.blue, (i) => counted(BLUE, 'blue', i))],
  });

  // "7 is greater than 3.": the matched columns lit as one, the ones left over still on their own, and the sign with its name.
  const both = Math.min(sum.red, sum.blue);
  const over = sum.red > sum.blue ? [RED, 'red'] : [BLUE, 'blue'];
  const most = Math.max(sum.red, sum.blue);
  step(sum.say, LENGTH.sign, {
    show: [
      ...always,
      ...upTo(both, matched),
      ...upTo(most, (i) => i).filter((i) => i > both).map((i) => counted(over[0], over[1], i)),
      between,
      once(`word${sign.word}`, () => kit.word(`word${sign.word}`, sign.word, sign.colour, LEFT.x, LEFT.word.foot, LEFT.word.most, LEFT.word.widest)),
      once(`hindi${sign.word}`, () => kit.card(`hindi${sign.word}`, sign.hindi, LEFT.x, LEFT.hindi.foot, LEFT.hindi.height)),
    ],
  });
});

const placed = placedIn(LESSON, kit.objects, steps);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: STAGE,
  notes:
    'Greater than, less than and equal to, on a counting board of two rows of eight in number land (the land with its own five-over-five board taken out; the lesson brings this one). "Hello kids!" first, with the three signs and their names on the left. ' +
    'Then three sums of two steps each. Red balloons stand along the top row of boxes and blue ones along the bottom row, each blue under a red, so the two numbers are lined up one against one. ' +
    '"Look at 7 and 3." shows each balloon in a lit box with its count, and a red 7 and a blue 3 in solid digits on the left with a gap between them. ' +
    '"7 is greater than 3." lights every column that has a red and a blue green as one thing (those are matched), leaves the balloons with no partner in their own boxes, and brings the sign into the gap (7 > 3) with its name (GREATER, LESS or EQUAL) and the name in Hindi under it. ' +
    'The Hindi of the last line said "5, 5 से बराबर है" and now says "5, 5 के बराबर है"; nothing else is changed. ' +
    'Words and layout both come from tools/build/comparenumbers.js: change them there.',
  budget: BUDGET,
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
