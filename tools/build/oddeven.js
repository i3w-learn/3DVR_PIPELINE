#!/usr/bin/env node
/**
 * Lay the "odd and even" lesson out on the counting board, in number land.
 *
 *   node tools/build/oddeven.js     rewrites app/lessons/math-lkg-odd-even.json
 *
 * It was ten beads in two rows on a table, with a small card counting them.
 * Numbers have a place of their own now (app/stages/numberland.json; see
 * tools/build/numbers.js for one to ten and tools/build/counting.js for the
 * rest), and this is laid out in it the same way: the big number, a word and
 * its Hindi on the left of the board, and what is counted on the right.
 *
 * ## Two by two
 *
 * Odd and even is one question asked ten times: can these be put in pairs?
 * So the footballs do not fill the boxes along the rows, as counting does.
 * They go in two by two, down the columns: the first at the top of a column
 * and the second under it. A full column is a pair, and is lit as one thing,
 * blue, with one edge round both boxes (`pairlit`). When the number is odd
 * the last football has the top of a column to itself: its box is lit red on
 * its own, and it is the one ringed. The number and the word beside it (ODD
 * or EVEN) are red or blue to match.
 *
 * The board's own boxes are numbered along the rows, so a plain cover with no
 * numbers (`boxcover`) lies over them here: under the second football there
 * would otherwise be a grey 6.
 *
 * ## The words
 *
 * "Hello kids!" is new. The ten lines after it are the lesson's own, word for
 * word in every language, so each keeps the voice it was recorded with. They
 * are written HERE, in English and Hindi (`say`); Marathi and Odia come from
 * raw/translations/. A clip is named after its step
 * (math-lkg-odd-even-s03.mp3), and every line has moved one step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { boardPlan } from '../../app/src/builders/board-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-odd-even';

/** Where the land stands the board: its face, as z. Must match app/stages/numberland.json. */
const BOARD_Z = -6;

/** Odd is red and even is blue, all through: the number, its word, and the lit boxes. */
const ODD = '#cf1414';
const EVEN = '#1557d6';
const CARD = '#fff3b0';

/** The one thing counted: a football, black and white, clear on red and on blue alike. */
const BALL = 'realsoccerball';
const FIT = { width: 0.62, height: 0.6, depth: 0.6 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8500, odd: 5500, even: 6000 };

const HELLO = {
  en: 'Hello kids! Some numbers are odd, and some are even. Let us see.',
  hi: 'नमस्ते बच्चो! कुछ संख्याएँ विषम होती हैं, और कुछ सम। चलो देखें।',
};

/** The lesson's own lines, as it has always said them. */
const say = (n) => (n % 2
  ? { en: `${n} — odd, one is left over.`, hi: `${n} — विषम।` }
  : { en: `${n} — even, every one has a pair.`, hi: `${n} — सम।` });

const plan = boardPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/**
 * The clear left of the board. Each thing is a little right of the middle and
 * a little out from the face: seen from the child's seat a thing in front of
 * the board looks further left than it is (see numbers.js).
 */
const LEFT = {
  number: { x: plan.numberX + 0.085, y: plan.sill + 1.6, z: BOARD_Z + 0.32, height: 1.05 },
  word: { x: plan.numberX + 0.045, y: plan.sill + 0.86, z: BOARD_Z + 0.25, height: 0.46, widest: 2.2 },
  hindi: { x: plan.numberX + 0.02, y: plan.sill + 0.34, z: BOARD_Z + 0.12, height: 0.36 },
  /** "Hello kids!": ODD over EVEN, and the two in Hindi under them. */
  title: { odd: plan.sill + 1.86, even: plan.sill + 1.1, height: 0.56 },
};

const objects = [];
const put = (object) => { objects.push(object); return object.id; };

const solidWord = (id, text, colour, y, most = LEFT.word.height) => {
  const height = letterHeight(font, text, most, LEFT.word.widest);
  return put({
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: text, height, depth: Math.round(height * 28) / 100, drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
    position: at(LEFT.word.x, y, LEFT.word.z),
  });
};
const card = (id, text) => put({
  id, build: 'wordcard', contact: false, castShadow: false,
  params: { char: text, height: LEFT.hindi.height, card: CARD },
  position: at(LEFT.hindi.x, LEFT.hindi.y, LEFT.hindi.z),
  arrive: 'pop',
});

// The boxes with no numbers in them: under everything, in every step.
const cover = put({ id: 'cover', build: 'boxcover', contact: false, castShadow: false, params: {}, position: at(0, 0, BOARD_Z) });

// "Hello kids!": the two words, and one to ten on tiles in the boxes, the odd ones red and the even ones blue.
const hello = [
  cover,
  solidWord('titleOdd', 'ODD', ODD, LEFT.title.odd, LEFT.title.height),
  solidWord('titleEven', 'EVEN', EVEN, LEFT.title.even, LEFT.title.height),
  card('titleHindi', 'विषम और सम'),
];
for (let n = 1; n <= 10; n += 1) {
  hello.push(put({
    id: `tile${n}`, build: 'numbertile', contact: false,
    params: { char: String(n), width: 0.8, height: 0.72, color: n % 2 ? ODD : EVEN },
    position: at(plan.box(n).x, plan.box(n).y, BOARD_Z + 0.3),
    arrive: 'pop',
  }));
}

// The word beside the number, and its Hindi: one of each for odd, one for even.
const WORD = {
  odd: [solidWord('wordOdd', 'ODD', ODD, LEFT.word.y), card('hindiOdd', 'विषम')],
  even: [solidWord('wordEven', 'EVEN', EVEN, LEFT.word.y), card('hindiEven', 'सम')],
};

// Football `k` of ten: the top of a column, then the bottom of it, then the next column.
const size = library[BALL];
if (!size) throw new Error(`${BALL} is not in the library`);
const scale = Math.floor(Math.min(FIT.width / size.width, FIT.height / size.height, FIT.depth / size.depth) * 20) / 20;
const column = (k) => Math.ceil(k / 2);
const boxOf = (k) => (k % 2 ? column(k) : column(k) + plan.cols);
const balls = [];
for (let k = 1; k <= 10; k += 1) {
  const box = plan.box(boxOf(k));
  balls.push(put({
    id: `ball${k}`, model: BALL,
    position: at(box.x, box.y, BOARD_Z + 0.33),
    scale: at(scale, scale, scale),
    arrive: { how: 'fall', from: 0.45, duration: 0.7 },
    ring: Math.round(((size.width * scale) / 2 + 0.03) * 100) / 100,
  }));
}

// A column lit as a pair (blue, both boxes inside one edge), and its top box lit alone (red) while its football has no partner yet.
const pairs = [];
const alone = [];
for (let c = 1; c <= plan.cols; c += 1) {
  const top = plan.box(c);
  const bottom = plan.box(c + plan.cols);
  pairs.push(put({
    id: `pair${c}`, build: 'pairlit', contact: false, castShadow: false,
    params: { top: c * 2 - 1, color: EVEN },
    position: at(top.x, (top.mid + bottom.mid) / 2, BOARD_Z + 0.012),
    arrive: 'pop',
  }));
  alone.push(put({
    id: `left${c}`, build: 'countlit', contact: false, castShadow: false,
    params: { n: c * 2 - 1, color: ODD },
    position: at(top.x, top.mid, BOARD_Z + 0.012),
    arrive: 'pop',
  }));
}

const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO, LENGTH.hello, { show: hello });

for (let n = 1; n <= 10; n += 1) {
  const odd = n % 2 === 1;
  const number = put({
    id: `num${n}`, build: 'letter3d', contact: false, castShadow: false,
    params: { char: String(n), height: LEFT.number.height, depth: 0.26, drop: 3, color: odd ? ODD : EVEN, shadow: false },
    position: at(LEFT.number.x, LEFT.number.y, LEFT.number.z),
  });
  const show = [cover, number, ...(odd ? WORD.odd : WORD.even), ...balls.slice(0, n), ...pairs.slice(0, Math.floor(n / 2))];
  if (odd) show.push(alone[column(n) - 1]);
  // The ring is for the one left over. An even number leaves none.
  step(say(n), odd ? LENGTH.odd : LENGTH.even, odd ? { show, highlight: balls[n - 1] } : { show });
}

const known = new Set(objects.map((object) => object.id));
steps.forEach((s, i) => {
  for (const id of [...s.show, s.highlight].filter(Boolean)) {
    if (!known.has(id)) throw new Error(`${LESSON} step ${i + 1} shows ${id}, which is not placed`);
  }
});

const lesson = {
  id: LESSON,
  template: 'count',
  stage: 'numberland',
  notes:
    'Odd and even on the counting board in number land. "Hello kids!" first, with one to ten on tiles in the boxes, the odd numbers red and the even ones blue. ' +
    'Then one to ten, a number a step: the big number on the left with ODD or EVEN under it, and that many footballs in the boxes, put in two by two down the columns. ' +
    'A full column is a pair and is lit blue as one thing; when the number is odd the last football is alone at the top of a column, its box lit red, and it is the one ringed. ' +
    'A plain cover lies over the board\'s own box numbers, which run along the rows. ' +
    'Words and layout both come from tools/build/oddeven.js: change them there.',
  // No budget of its own: ten footballs, counted twice over for the sun shadows, are inside the standard one.
  objects,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
