#!/usr/bin/env node
/**
 * Lay the "more, less, the same" lesson out on the counting board, in number land.
 *
 *   node tools/build/moreless.js     rewrites app/lessons/math-lkg-more-less-same.json
 *
 * It was two little heaps of beads on a table. Numbers have a place of their
 * own now (app/stages/numberland.json; see tools/build/numbers.js), and this
 * is laid out in it: numbers and a word on the left of the board, and what is
 * counted on the right.
 *
 * ## One against one
 *
 * "More" is not seen in two heaps. It is seen when the two are lined up one
 * against one and one line runs on past the other. The board has two rows of
 * five boxes, so the red balloons stand along the top row and the blue ones
 * along the bottom row, each blue under a red.
 *
 * Each of the three sums is two steps, and the lesson's own two lines:
 *
 *   "Here are 4, and here are 2."      the balloons, each in a lit box with its
 *                                      count, and the two numbers on the left:
 *                                      4 in red beside the red row, 2 in blue
 *                                      beside the blue row
 *   "The red are more than the blue."  every column that has both a red and a
 *                                      blue is lit green as ONE thing
 *                                      (`pairlit`): those are matched. The
 *                                      balloons left over keep their own lit
 *                                      boxes, the last of them is ringed, and
 *                                      the word (MORE, LESS or SAME) comes up
 *                                      beside the numbers with its Hindi
 *
 * The board's own boxes are numbered one to ten along the rows; a plain cover
 * (`boxcover`) lies over them, because here each row is counted from one.
 *
 * ## The words
 *
 * "Hello kids!" is new. The six lines after it are the lesson's own, word for
 * word in every language, so each keeps the voice it was recorded with. They
 * are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, and every line has moved
 * one step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { boardPlan } from '../../app/src/builders/board-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-more-less-same';

/** Where the land stands the board: its face, as z. Must match app/stages/numberland.json. */
const BOARD_Z = -6;

/** The two kinds of thing: the same balloon, red along the top row and blue along the bottom. */
const RED = { model: 'realredballoon', colour: '#cf1414' };
const BLUE = { model: 'realpartyballoon', colour: '#1557d6' };
/** Taller than a counted thing usually is: a balloon is narrow, and its box's number is above this. */
const FIT = { width: 0.62, height: 0.72, depth: 0.6 };

/** A lit box behind a counted balloon, and a column of two that are matched. Both clear of red and of blue, and dark enough to read a number on. */
const COUNTED = '#7b2fbe';
const MATCHED = '#0f8a32';
const CARD = '#fff3b0';

/** The three words, each in a colour of its own, with its Hindi as the lesson says it. */
const WORDS = {
  more: { word: 'MORE', hindi: 'ज़्यादा', colour: '#e25a00' },
  less: { word: 'LESS', hindi: 'कम', colour: '#00838a' },
  same: { word: 'SAME', hindi: 'बराबर', colour: '#7b2fbe' },
};

/** The three sums: how many red, how many blue, and which word that makes the red. */
const SUMS = [
  {
    red: 4, blue: 2, word: 'more',
    count: { en: 'Here are 4, and here are 2.', hi: 'यहाँ 4 हैं और यहाँ 2।' },
    say: { en: 'The red are more than the blue.', hi: 'लाल, नीले से ज़्यादा हैं।' },
  },
  {
    red: 2, blue: 5, word: 'less',
    count: { en: 'Here are 2, and here are 5.', hi: 'यहाँ 2 हैं और यहाँ 5।' },
    say: { en: 'The red are less than the blue.', hi: 'लाल, नीले से कम हैं।' },
  },
  {
    red: 3, blue: 3, word: 'same',
    count: { en: 'Here are 3, and here are 3.', hi: 'यहाँ 3 हैं और यहाँ 3।' },
    say: { en: 'The red are the same as the blue.', hi: 'लाल, नीले से बराबर हैं।' },
  },
];

const HELLO = {
  en: 'Hello kids! Let us see which are more, and which are less.',
  hi: 'नमस्ते बच्चो! चलो देखें, कौन ज़्यादा हैं और कौन कम।',
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, count: 6000, word: 7000 };

const plan = boardPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** The top row's ledge and the bottom row's, as heights. */
const ROW = { red: plan.box(1).y, blue: plan.box(plan.cols + 1).y };

/**
 * The clear left of the board: the two numbers down its left side, each
 * beside its own row, and the word to the right of them. MORE and LESS are
 * said of the red, so they stand beside the red number; SAME is said of both,
 * and stands between. Everything is a little right of where it would be
 * centred, and out from the face: seen from the child's seat a thing in front
 * of the board looks further left than it is (see numbers.js).
 */
const LEFT = {
  number: { x: plan.numberX - 0.6, lift: 0.2, z: BOARD_Z + 0.32, height: 0.8 },
  word: { x: plan.numberX + 0.56, z: BOARD_Z + 0.25, height: 0.32, widest: 1.2, card: 0.34, under: 0.52 },
  /** Where a word's foot is: beside the red number, or half way between the two. */
  beside: ROW.red + 0.42,
  between: (ROW.red + ROW.blue) / 2 + 0.42,
  /** "Hello kids!": the three words down the middle, and the three in Hindi under them. */
  title: { x: plan.numberX + 0.045, feet: [plan.sill + 2.04, plan.sill + 1.42, plan.sill + 0.8], height: 0.44, widest: 2.2, hindi: plan.sill + 0.22 },
};

const objects = [];
const put = (object) => { objects.push(object); return object.id; };

const solidWord = (id, text, colour, x, y, most, widest) => {
  const height = letterHeight(font, text, most, widest);
  return put({
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: text, height, depth: Math.round(height * 28) / 100, drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
    position: at(x, y, LEFT.word.z),
  });
};
const card = (id, text, x, y, height = LEFT.word.card) => put({
  id, build: 'wordcard', contact: false, castShadow: false,
  params: { char: text, height, card: CARD },
  position: at(x, y, BOARD_Z + 0.12),
  arrive: 'pop',
});
const number = (id, n, colour, row) => put({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: String(n), height: LEFT.number.height, depth: 0.2, drop: 3, color: colour, shadow: false },
  position: at(LEFT.number.x, row + LEFT.number.lift, LEFT.number.z),
});

// The boxes with no numbers in them: under everything, in every step.
const cover = put({ id: 'cover', build: 'boxcover', contact: false, castShadow: false, params: {}, position: at(0, 0, BOARD_Z) });

// "Hello kids!": the three words, and nothing in the boxes yet.
const hello = [
  cover,
  ...Object.entries(WORDS).map(([key, w], i) => solidWord(`title${w.word}`, w.word, w.colour, LEFT.title.x, LEFT.title.feet[i], LEFT.title.height, LEFT.title.widest)),
  card('titleHindi', Object.values(WORDS).map((w) => w.hindi).join(', '), LEFT.title.x - 0.025, LEFT.title.hindi, 0.3),
];

// Five balloons of each colour, each with its own lit box and count; and each column lit as a matched pair.
function balloons(kind, key, firstBox) {
  const size = library[kind.model];
  if (!size) throw new Error(`${kind.model} is not in the library`);
  const scale = Math.floor(Math.min(FIT.width / size.width, FIT.height / size.height, FIT.depth / size.depth) * 20) / 20;
  const things = [];
  const lit = [];
  for (let i = 1; i <= plan.cols; i += 1) {
    const box = plan.box(firstBox + i - 1);
    things.push(put({
      id: `${key}${i}`, model: kind.model,
      position: at(box.x, box.y, BOARD_Z + 0.33),
      scale: at(scale, scale, scale),
      arrive: { how: 'fall', from: 0.45, duration: 0.7 },
      ring: Math.round(((size.width * scale) / 2 + 0.03) * 100) / 100,
    }));
    lit.push(put({
      id: `${key}Lit${i}`, build: 'countlit', contact: false, castShadow: false,
      params: { n: i, color: COUNTED },
      position: at(box.x, box.mid, BOARD_Z + 0.012),
      arrive: 'pop',
    }));
  }
  return { things, lit };
}
const red = balloons(RED, 'red', 1);
const blue = balloons(BLUE, 'blue', plan.cols + 1);
const matched = [];
for (let i = 1; i <= plan.cols; i += 1) {
  const top = plan.box(i);
  const bottom = plan.box(i + plan.cols);
  matched.push(put({
    id: `match${i}`, build: 'pairlit', contact: false, castShadow: false,
    params: { top: i, bottom: i, color: MATCHED },
    position: at(top.x, (top.mid + bottom.mid) / 2, BOARD_Z + 0.012),
    arrive: 'pop',
  }));
}

// A word and its Hindi, where that word stands.
const worded = {};
for (const [key, w] of Object.entries(WORDS)) {
  const foot = key === 'same' ? LEFT.between : LEFT.beside;
  worded[key] = [
    solidWord(`word${w.word}`, w.word, w.colour, LEFT.word.x, foot, LEFT.word.height, LEFT.word.widest),
    card(`hindi${w.word}`, w.hindi, LEFT.word.x - 0.025, foot - LEFT.word.under),
  ];
}

const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO, LENGTH.hello, { show: hello });

const numbers = new Map();
const numbered = (key, n, colour, row) => {
  const id = `${key}Num${n}`;
  if (!numbers.has(id)) numbers.set(id, number(id, n, colour, row));
  return id;
};

for (const sum of SUMS) {
  const both = Math.min(sum.red, sum.blue);
  const always = [
    cover,
    numbered('red', sum.red, RED.colour, ROW.red),
    numbered('blue', sum.blue, BLUE.colour, ROW.blue),
    ...red.things.slice(0, sum.red),
    ...blue.things.slice(0, sum.blue),
  ];

  // "Here are 4, and here are 2.": every balloon in its own lit box, counted along its row.
  step(sum.count, LENGTH.count, { show: [...always, ...red.lit.slice(0, sum.red), ...blue.lit.slice(0, sum.blue)] });

  // "The red are more than the blue.": the matched columns lit as one, and the ones left over still on their own.
  const over = sum.red > both ? red : blue;
  const most = Math.max(sum.red, sum.blue);
  const show = [...always, ...matched.slice(0, both), ...over.lit.slice(both, most), ...worded[sum.word]];
  step(sum.say, LENGTH.word, most > both ? { show, highlight: over.things[most - 1] } : { show });
}

const known = new Set(objects.map((object) => object.id));
steps.forEach((s, i) => {
  for (const id of [...s.show, s.highlight].filter(Boolean)) {
    if (!known.has(id)) throw new Error(`${LESSON} step ${i + 1} shows ${id}, which is not placed`);
  }
});
// A lit box no sum uses would stand there unnamed, and the checker says so.
const shown = new Set(steps.flatMap((s) => [...s.show, s.highlight].filter(Boolean)));
const placed = objects.filter((object) => shown.has(object.id));

const lesson = {
  id: LESSON,
  template: 'count',
  stage: 'numberland',
  notes:
    'More, less and the same on the counting board in number land. "Hello kids!" first, with the three words on the left. ' +
    'Then three sums of two steps each. Red balloons stand along the top row of boxes and blue ones along the bottom row, each blue under a red, so the two are lined up one against one. ' +
    '"Here are 4, and here are 2." shows each balloon in a lit box with its count, and the two numbers on the left, red beside the red row and blue beside the blue row. ' +
    '"The red are more than the blue." lights every column that has a red and a blue green as one thing (those are matched), leaves the balloons with no partner in their own boxes with the last of them ringed, and brings up the word (MORE, LESS or SAME) with its Hindi. ' +
    'A plain cover lies over the board\'s own box numbers, because each row is counted from one. ' +
    'Words and layout both come from tools/build/moreless.js: change them there.',
  // No budget of its own: ten balloons, counted twice over for the sun shadows, are inside the standard one.
  objects: placed,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
