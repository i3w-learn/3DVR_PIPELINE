#!/usr/bin/env node
/**
 * Lay the "which is healthy food" game out in the fruit market.
 *
 *   node tools/build/healthyfood.js     rewrites app/lessons/evs-lkg-healthy-food.json
 *
 * A lesson where the child answers (template `sort`): three things to eat lie
 * in a row on the fruit seller's table (app/stages/fruitmarket.json), the
 * voice asks which is healthy food, and the child touches it. "Hello kids!"
 * first, over a bowl of fruit; then the three questions. The words HEALTHY
 * FOOD hang in the air over the table all the while, so a child who cannot
 * yet read the question still sees what it is about.
 *
 * It copies tools/build/longround.js, the other game on this table. As there,
 * three things lie in a row and not four: four on this table are each too
 * small to see well. Two of each three are healthy and one is not, so the
 * table shows six healthy things and three that are not.
 *
 * The question is the lesson's old one, word for word, so its recorded voice
 * is kept. The words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { marketPlan } from '../../app/src/builders/fruit-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { shelfThing } from '../lib/shelf.js';

const LESSON = 'evs-lkg-healthy-food';

/** The colour of the words: the green of a leaf. */
const GREEN = '#0f8a32';

/** Where the three things of a question lie: metres right of the table's middle (as in the round-or-long game). */
const PLACES = [-1.07, 0, 1.07];

/**
 * The things. `healthy` says which they are; `size` is the longest side on
 * the table in metres (far bigger than life, as every fruit in the market
 * is); `tilt` tips a thing that lies flat up to face the child. `name` is
 * what the headset shows when the child touches the right one.
 *
 * The thing that is not healthy lies in a different place in each row. The
 * glass of milk lies at the left, where the dark stall is behind it: at the
 * right it stood in front of the white of the fruit cart's umbrella and was lost.
 */
const THINGS = {
  apple: { model: 'realapple', size: 0.85, healthy: true, name: { en: 'Apple', hi: 'सेब' } },
  carrot: { model: 'realcarrot2', size: 1.25, healthy: true, name: { en: 'Carrot', hi: 'गाजर' } },
  banana: { model: 'realbanana', size: 1, tilt: 65, healthy: true, name: { en: 'Banana', hi: 'केला' } },
  milk: { model: 'realmilkglass', size: 1, healthy: true, name: { en: 'Milk', hi: 'दूध' } },
  tomato: { model: 'realtomato2', size: 0.9, healthy: true, name: { en: 'Tomato', hi: 'टमाटर' } },
  egg: { model: 'realegg', size: 0.8, healthy: true, name: { en: 'Egg', hi: 'अंडा' } },
  burger: { model: 'realburger', size: 1, name: { en: 'Burger', hi: 'बर्गर' } },
  donut: { model: 'realpinkdonut', size: 1, tilt: 70, name: { en: 'Donut', hi: 'डोनट' } },
  lollipop: { model: 'reallollipop', size: 1.35, name: { en: 'Lollipop', hi: 'लॉलीपॉप' } },
};

/** The step that says hello: the words, and a bowl of fruit under them. */
const HELLO = {
  bowl: { model: 'realfruitbowl', size: 2.2 },
  length: 9000,
  say: {
    en: 'Hello kids! Healthy food makes us strong. Let us find the healthy food.',
    hi: 'नमस्ते बच्चो! सेहतमंद खाना हमें ताक़तवर बनाता है। चलो, सेहतमंद खाना ढूँढ़ें।',
  },
};

/** The question, asked three times, each time over a new row. It is the lesson's old line, word for word. */
const ASK = { en: 'Which of these is healthy food? Touch it.', hi: 'इनमें से सेहतमंद खाना कौन सा है? उसे छुओ।' };
const ROWS = [
  ['apple', 'burger', 'carrot'],
  ['milk', 'banana', 'donut'],
  ['lollipop', 'tomato', 'egg'],
];
const LENGTH = 12000;

/** The checker counts everything the lesson places at once, and twice over because the market has sun shadows. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  why: 'Nine things to eat and a bowl of fruit are placed, but a step shows three of them at most; the checker counts them all at once, and twice over because the market has sun shadows.',
};

const plan = marketPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, { ...plan, stand: plan.table });

/** One thing on the table, `right` metres from its middle, its own `size` metres along its longest side. */
function onTable(id, what, right) {
  const fit = { width: what.size, height: what.size, depth: plan.deep };
  const stood = shelfThing(library, id, what, plan.table.x + right, plan.table.top, plan.table.z, fit);
  const thing = { ...stood, arrive: { how: 'fall', from: 1.2, duration: 0.7 } };
  if (what.name) thing.name = what.name;
  return thing;
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// The words hang over the table for the whole lesson.
const words = sign('Healthy', 'HEALTHY FOOD', 'सेहतमंद खाना', GREEN);
const shown = words.map((one) => one.id);
const objects = [...words];

// "Hello kids!": the words, and a bowl of fruit.
{
  const bowl = onTable('bowl', HELLO.bowl, 0);
  objects.push(bowl);
  step(HELLO.say, HELLO.length, { show: [...shown, bowl.id] });
}

// The questions: three things in a row, and the child touches the healthy ones.
ROWS.forEach((names, r) => {
  const row = names.map((name, i) => onTable(`r${r + 1}o${i + 1}`, THINGS[name], PLACES[i]));
  const answer = row.filter((one, i) => THINGS[names[i]].healthy).map((one) => one.id);
  objects.push(...row);
  step(ASK, LENGTH, { show: [...shown, ...row.map((one) => one.id)], answer });
});

const lesson = {
  id: old.id,
  template: 'sort',
  stage: 'fruitmarket',
  notes:
    'A touch-the-answer game on the fruit seller\'s table. "Hello kids!" first, over a bowl of fruit. ' +
    'Then three things to eat in a row and "Which of these is healthy food? Touch it.", three times; two of each three are healthy ' +
    '(apple, carrot, banana, milk, tomato, egg) and one is not (burger, donut, lollipop). ' +
    'The words HEALTHY FOOD hang over the table in solid letters and in Hindi all the while. ' +
    'Words and layout both come from tools/build/healthyfood.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
