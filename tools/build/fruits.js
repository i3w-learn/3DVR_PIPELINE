#!/usr/bin/env node
/**
 * Lay the fruit lesson out in the fruit market.
 *
 *   npm run content:fruits     rewrites app/lessons/eng-nur-fruits.json
 *
 * The lesson is a fruit seller holding up one fruit at a time: "Hello kids!",
 * then ONE fruit on the seller's table, alone, with its name in the air over
 * it, and the voice says what it is and one thing about it. Ten fruits,
 * eleven steps. There is no board: the place is a real market under mango
 * trees (app/stages/fruitmarket.json), and the fruit is the thing to look at.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each fruit
 * that is named. Marathi and Odia come from raw/translations/, as they do for
 * every lesson. A clip is named after its step (eng-nur-fruits-s07.mp3), so
 * adding or moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { FRUIT_COLOURS, marketPlan } from '../../app/src/builders/fruit-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, shelfThing } from '../lib/shelf.js';

/**
 * The ten fruits, in the order the lesson says them: the ones a child here
 * eats most first. The colour of each name is in fruit-plan.js.
 *
 * `say` is the line the voice speaks while the fruit is the one thing on the
 * table: its name, then one thing about it that the child can SEE in the
 * fruit in front of them (its colour, its size, its crown). Only the mango's
 * second sentence is a saying and not a sight, because every child is told it.
 *
 * `size` is how long the fruit's longest side is on the table, in metres.
 * All ten are far bigger than life, or a strawberry could not be seen from a
 * school bench, but a watermelon is still the biggest and a strawberry the
 * smallest, so "big" and "small" are true of what the child sees when the
 * voice says them.
 *
 * `tilt` tips a fruit that lies flat up to face the child.
 */
const FRUITS = [
  {
    id: 'apple', model: 'realapple', word: 'APPLE', hindi: 'सेब', size: 1.1,
    say: { en: 'This is an apple. The apple is red.', hi: 'यह सेब है। सेब लाल होता है।' },
  },
  {
    id: 'banana', model: 'realbanana', word: 'BANANA', hindi: 'केला', size: 1.7, tilt: 65,
    say: { en: 'This is a banana. The banana is yellow.', hi: 'यह केला है। केला पीला होता है।' },
  },
  {
    id: 'mango', model: 'realmango', word: 'MANGO', hindi: 'आम', size: 1.3,
    say: { en: 'This is a mango. The mango is the king of fruits.', hi: 'यह आम है। आम फलों का राजा है।' },
  },
  {
    id: 'orange', model: 'realorange', word: 'ORANGE', hindi: 'संतरा', size: 1.0,
    say: { en: 'This is an orange. The orange is round.', hi: 'यह संतरा है। संतरा गोल होता है।' },
  },
  {
    id: 'grapes', model: 'realpurplegrapes', word: 'GRAPES', hindi: 'अंगूर', size: 1.6,
    say: { en: 'These are grapes. The grapes are purple.', hi: 'ये अंगूर हैं। अंगूर बैंगनी होते हैं।' },
  },
  {
    id: 'watermelon', model: 'realwatermelon', word: 'WATERMELON', hindi: 'तरबूज़', size: 1.8,
    say: { en: 'This is a watermelon. The watermelon is big and green.', hi: 'यह तरबूज़ है। तरबूज़ बड़ा और हरा होता है।' },
  },
  {
    id: 'pineapple', model: 'realpineapple', word: 'PINEAPPLE', hindi: 'अनानास', size: 1.85,
    say: { en: 'This is a pineapple. The pineapple has a crown.', hi: 'यह अनानास है। अनानास के सिर पर ताज होता है।' },
  },
  {
    id: 'papaya', model: 'realpapaya', word: 'PAPAYA', hindi: 'पपीता', size: 1.9,
    say: { en: 'This is a papaya. The papaya is yellow.', hi: 'यह पपीता है। पपीता पीला होता है।' },
  },
  {
    id: 'pomegranate', model: 'realpomegranate', word: 'POMEGRANATE', hindi: 'अनार', size: 1.05,
    say: { en: 'This is a pomegranate. The pomegranate is red.', hi: 'यह अनार है। अनार लाल होता है।' },
  },
  {
    id: 'strawberry', model: 'realstrawberry', word: 'STRAWBERRY', hindi: 'स्ट्रॉबेरी', size: 0.9,
    say: { en: 'This is a strawberry. The strawberry is small and red.', hi: 'यह स्ट्रॉबेरी है। स्ट्रॉबेरी छोटी और लाल होती है।' },
  },
];

/** The step that says hello: the lesson's title in the air, and one bowl of mixed fruit on the table under it. */
const HELLO = {
  word: 'FRUITS', hindi: 'फल',
  bowl: { model: 'realfruitbowl', size: 2.2 },
  say: { en: 'Hello kids! Today we will learn the names of fruits.', hi: 'नमस्ते बच्चो! आज हम फलों के नाम सीखेंगे।' },
};

/** Seconds a fruit takes to turn once round on the table: slow enough to look at, quick enough that a step shows its back. */
const TURN = 12;

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, fruit: 7500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places ten fruits and a bowl, and shows one.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  why: 'All ten fruits and the bowl are placed, but a step shows one of them; the checker counts them all at once, and twice over because the market has sun shadows.',
};

const plan = marketPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * A name in the air over the table: the word in solid letters, and its Hindi
 * on a card under it. The letters are thick and solid; they drop in from
 * above and then bob a little in the air, as the letters on the letter beach do.
 */
function sign(key, word, hindi, color) {
  return [
    {
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: letterHeight(font, word, plan.word.most, plan.word.widest), depth: 0.24, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: at(plan.table.x, plan.word.y, plan.word.z),
    },
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
      position: at(plan.table.x, plan.hindi.y, plan.hindi.z),
      arrive: 'pop',
    },
  ];
}

const file = lessonFile('eng-nur-fruits');
const old = JSON.parse(await fs.readFile(file, 'utf8'));
/** One thing stood on the table, `size` metres along its longest side and no deeper than the table has room for. */
function onTable(id, thing) {
  const fit = { width: thing.size, height: thing.size, depth: plan.deep };
  const { ring, ...stood } = shelfThing(library, id, thing, plan.table.x, plan.table.top, plan.table.z, fit);
  // It drops onto the table from a little way up, so the eye is on the table when it lands,
  // and then turns slowly, so the child sees all round it: this is 3D, and a fruit has a back.
  return { ...stood, arrive: { how: 'fall', from: 1.6, duration: 0.8 }, turn: TURN };
}

const objects = [...sign('Hello', HELLO.word, HELLO.hindi, FRUIT_COLOURS.apple), onTable('bowl', HELLO.bowl)];
const { steps, add: step } = stepsFor('eng-nur-fruits', tables, old);

// "Hello kids!": the title, and a bowl of fruit to say what the word means.
step(HELLO.say, LENGTH.hello, { show: ['wordHello', 'hindiHello', 'bowl'] });

for (const fruit of FRUITS) {
  const name = cap(fruit.id);
  objects.push(...sign(name, fruit.word, fruit.hindi, FRUIT_COLOURS[fruit.id]));
  objects.push(onTable(fruit.id, fruit));

  // "This is an apple. The apple is red.": the one fruit, and its name over it.
  step(fruit.say, LENGTH.fruit, { show: [`word${name}`, `hindi${name}`, fruit.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'fruitmarket',
  notes:
    'Ten fruits in the fruit market, one at a time, the way a fruit seller holds one up. ' +
    '"Hello kids!" first, over a bowl of mixed fruit. Then each fruit alone on the seller\'s table, with its name in the air over it in solid letters and in Hindi, ' +
    'while the voice names it and says one thing a child can see in it ("This is an apple. The apple is red."). ' +
    'All ten are far bigger than life so they can be seen from a bench, but the watermelon is still the biggest and ' +
    'the strawberry the smallest. Words and layout both come from `npm run content:fruits` (tools/build/fruits.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
