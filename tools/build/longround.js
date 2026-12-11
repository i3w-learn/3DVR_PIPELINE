#!/usr/bin/env node
/**
 * Lay the "which is round, which is long" game out in the fruit market.
 *
 *   npm run content:longround     rewrites app/lessons/math-nur-long-round.json
 *
 * The one kind of lesson where the child answers (template `sort`): three
 * things lie in a row on the fruit seller's table (app/stages/fruitmarket.json),
 * the voice asks which is round, and the child touches it. "Hello kids!"
 * first, over one round thing and one long thing; then the two questions.
 * The word being asked about (ROUND, then LONG) hangs in the air over the
 * table, so a child who cannot yet read the question still sees its word.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { marketPlan } from '../../app/src/builders/fruit-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, shelfThing } from '../lib/shelf.js';

const LESSON = 'math-nur-long-round';

/** The colour of each word: orange for ROUND (an orange is), green for LONG, purple for the two together. */
const COLOURS = { round: '#e25a00', long: '#0f8a32', both: '#7b2fbe' };

/**
 * Where the three things of a question lie: metres right of the table's
 * middle. The table is 3.2 m wide, and no thing is wider than a metre, so
 * there is air between each and the next. (Four in a row were tried: each
 * was then too small to see well, and a thin carrot was a line.)
 */
const PLACES = [-1.07, 0, 1.07];

/**
 * The things. `long` says which of the two it is; `size` is its longest side
 * on the table in metres (far bigger than life, as every fruit in the market
 * is); `yaw` turns a long thing side on so its length runs across the table;
 * `tilt` tips a thing that lies flat up to face the child, and `roll` does the
 * same for a thing turned side on (it rolls about its own length). `name` is
 * what the headset says when the child touches the right one.
 */
const THINGS = {
  orange: { model: 'realorange', size: 0.8, name: { en: 'Orange', hi: 'संतरा' } },
  tomato: { model: 'realtomato', size: 0.8, name: { en: 'Tomato', hi: 'टमाटर' } },
  watermelon: { model: 'realwatermelon', size: 0.95, name: { en: 'Watermelon', hi: 'तरबूज़' } },
  carrot: { model: 'realcarrot', size: 1, long: true, yaw: 90, roll: 60, name: { en: 'Carrot', hi: 'गाजर' } },
  banana: { model: 'realbanana', size: 1, long: true, tilt: 65, name: { en: 'Banana', hi: 'केला' } },
  corn: { model: 'realcorn', size: 1, long: true, name: { en: 'Corn', hi: 'भुट्टा' } },
};

/**
 * The game. `row` is what lies on the table, left to right; the right answers
 * are worked out from `long`, so a row cannot disagree with its question.
 * The two questions are the lesson's old ones, word for word.
 */
const HELLO = {
  key: 'Hello', word: 'ROUND LONG', hindi: 'गोल और लंबा', color: COLOURS.both,
  row: ['orange', null, 'banana'], length: 9000,
  say: {
    en: 'Hello kids! Some things are round, and some things are long. Let us find them.',
    hi: 'नमस्ते बच्चो! कुछ चीज़ें गोल होती हैं, और कुछ लंबी। चलो इन्हें ढूँढें।',
  },
};
const QUESTIONS = [
  {
    key: 'Round', word: 'ROUND', hindi: 'गोल', color: COLOURS.round, want: 'round',
    row: ['orange', 'carrot', 'tomato'], length: 12000,
    say: { en: 'Which thing is round? Touch it.', hi: 'गोल चीज़ कौन सी है? उसे छुओ।' },
  },
  {
    key: 'Long', word: 'LONG', hindi: 'लंबा', color: COLOURS.long, want: 'long',
    row: ['banana', 'watermelon', 'corn'], length: 12000,
    say: { en: 'Which thing is long? Touch it.', hi: 'लंबी चीज़ कौन सी है? उसे छुओ।' },
  },
];

/** The checker counts everything the lesson places at once, and twice over because the market has sun shadows. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  why: 'Seven fruits and vegetables are placed, but a step shows three of them at most; the checker counts them all at once, and twice over because the market has sun shadows.',
};

const plan = marketPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, { ...plan, stand: plan.table });

/** One thing lying on the table at place `i` of the row, its own `size` metres along its longest side. */
function onTable(id, name, i) {
  const what = THINGS[name];
  const fit = { width: what.size, height: what.size, depth: plan.deep };
  const stood = shelfThing(library, id, what, plan.table.x + PLACES[i], plan.table.top, plan.table.z, fit);
  if (what.roll) {
    // Rolled about its own length to show its face, and lifted by the edge the roll swings under the table top.
    const grown = Number(stood.scale.split(' ')[0]);
    const lift = (library[what.model].width / 2) * Math.sin((Math.abs(what.roll) * Math.PI) / 180) * grown;
    stood.position = at(plan.table.x + PLACES[i], plan.table.top + lift, plan.table.z);
    stood.rotation = `0 ${what.yaw ?? 0} ${what.roll}`;
    stood.contact = false;
  }
  return { ...stood, name: what.name, arrive: { how: 'fall', from: 1.2, duration: 0.7 } };
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the two words, over one round thing and one long thing.
{
  const words = sign(HELLO.key, HELLO.word, HELLO.hindi, HELLO.color);
  const shown = HELLO.row.map((name, i) => name && onTable(`hello${i + 1}`, name, i)).filter(Boolean);
  objects.push(...words, ...shown);
  step(HELLO.say, HELLO.length, { show: [...words, ...shown].map((one) => one.id) });
}

// The questions: three things in a row, and the child touches the ones the voice asks for.
QUESTIONS.forEach((question, q) => {
  const words = sign(question.key, question.word, question.hindi, question.color);
  const row = question.row.map((name, i) => onTable(`r${q + 1}o${i + 1}`, name, i));
  const answer = row.filter((one, i) => Boolean(THINGS[question.row[i]].long) === (question.want === 'long')).map((one) => one.id);
  objects.push(...words, ...row);
  step(question.say, question.length, { show: [...words, ...row].map((one) => one.id), answer });
});

const lesson = {
  id: old.id,
  template: 'sort',
  stage: 'fruitmarket',
  notes:
    'A touch-the-answer game on the fruit seller\'s table. "Hello kids!" first, over an orange (round) and a banana (long). ' +
    'Then three things in a row and "Which thing is round? Touch it.", then three more and "Which thing is long? Touch it."; two of each three are right. ' +
    'The word being asked about hangs over the table in solid letters and in Hindi. ' +
    'Words and layout both come from `npm run content:longround` (tools/build/longround.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
