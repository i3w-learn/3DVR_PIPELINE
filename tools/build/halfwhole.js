#!/usr/bin/env node
/**
 * Lay the "whole and half" lesson out on the fruit seller's table.
 *
 *   node tools/build/halfwhole.js     rewrites app/lessons/math-lkg-half-whole.json
 *
 * One of the LKG opposites (see tools/build/fullempty.js, which was the
 * first). "Hello kids!", then ONE whole apple alone with the word WHOLE over
 * it, then ONE half apple alone with the word HALF, its cut face to the
 * child; then the same with a pear and with a coconut, so the child sees
 * that whole and half are about cutting and not about apples. At the end one
 * whole apple and two halves lie side by side: two halves make a whole.
 *
 * The place is the fruit market (app/stages/fruitmarket.json), and the fruit
 * lies on the seller's table as it does in the fruits lesson.
 *
 * The sentences that name the things are the lesson's old ones, word for
 * word, so they keep their recorded voice. The words are written HERE, in
 * English and Hindi (`say`); Marathi and Odia come from raw/translations/.
 * A clip is named after its step (math-lkg-half-whole-s03.mp3).
 */

import fs from 'node:fs/promises';

import { marketPlan } from '../../app/src/builders/fruit-plan.js';
import { SIZE_COLOURS } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { sameSize, write } from '../lib/opposites.js';
import { LIBRARY_FILE, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-half-whole';
const market = marketPlan();

/** How words hang over the table, in the shape the lawn's plan has (app/src/builders/size-plan.js). */
const plan = {
  word: { even: { letters: 0.68, card: 0.5, gap: 0.24, lift: 0.14, widest: 3, back: 0.2 } },
  title: { y: 3.75, z: -4.9, gap: 0.5, widest: 4.5, letters: {}, card: { y: 3.02, height: 0.5 } },
};

/** The two words, each always in its own colour. */
const WORDS = {
  whole: { word: 'WHOLE', hindi: 'पूरा', color: SIZE_COLOURS.first, style: 'even' },
  half: { word: 'HALF', hindi: 'आधा', color: SIZE_COLOURS.second, style: 'even' },
};

/** The title over the table at the start and the end. */
const TITLE = { words: ['whole', 'half'], hindi: 'पूरा और आधा' };

/** A whole fruit turns slowly on the table. A half does not: its cut face stays to the child. */
const SPIN = 16;

/**
 * The things, and how tall each is on the table, in metres: all about ten
 * times life size, as every fruit in the market is. A half is as tall as its
 * whole, because it is the same fruit.
 *
 * `turned` is how a half is stood so that its cut face is to the child, as
 * degrees about each axis; `lift` raises it by that share of its height when
 * turning it swings part of it under the table top.
 */
const THINGS = {
  apple: { model: 'realapplewhole', tall: 0.86, turn: SPIN },
  appleHalf: { model: 'realapplehalf', tall: 0.76, turned: '0 0 0' },
  pear: { model: 'realpearwhole', tall: 0.86, turn: SPIN },
  pearHalf: { model: 'realpearhalf', tall: 0.84, turned: '0 0 0' },
  coconut: { model: 'realcoconut', tall: 1.0, turn: SPIN },
  coconutHalf: { model: 'realcoconuthalf', tall: 0.66, turned: '50 0 0', lift: 0.28 },
};

/** Where things lie on the table: metres right of its middle. One alone is in the middle. */
const SPOT = { alone: 0, left: -0.95, right: 0.95, pair: [0.55, 1.3] };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6500, bye: 10000 };

/** The checker counts everything the lesson places at once, and twice over because the market has sun shadows. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  why: 'Six fruits and their halves are placed, but a step shows three of them at most; the checker counts them all at once, and twice over because the market has sun shadows.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
sameSize(font, plan, WORDS, TITLE);
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/** A thing on the table, `right` metres from its middle. A half is stood with its cut face to the child. */
function onTable(id, name, right) {
  const what = THINGS[name];
  const spot = { x: market.table.x + right, y: market.table.top, z: market.table.z + 0.15 };
  const stood = thing(id, name, spot, { arrive: { how: 'fall', from: 1, duration: 0.7 } });
  if (!what.turned) return stood;
  const { turn, ...still } = stood;
  const up = what.tall * (what.lift ?? 0);
  return { ...still, position: at(spot.x, spot.y + up, spot.z), rotation: what.turned, top: stood.top + up, contact: !up };
}

// Everything the lesson places.
const heading = title('Title', TITLE);
const FRUITS = [
  { whole: 'apple', half: 'appleHalf', hi: ['यह पूरा सेब है।', 'और यह आधा सेब है।'], en: 'This is a whole apple.' },
  { whole: 'pear', half: 'pearHalf', hi: ['यह पूरा नाशपाती है।', 'और यह आधा नाशपाती है।'], en: 'This is a whole pear.' },
  { whole: 'coconut', half: 'coconutHalf', hi: ['यह पूरा नारियल है।', 'और यह आधा नारियल है।'], en: 'This is a whole coconut.' },
].map((fruit) => {
  const whole = onTable(fruit.whole, fruit.whole, SPOT.alone);
  const half = onTable(fruit.half, fruit.half, SPOT.alone);
  return { ...fruit, wholeShown: [whole, ...label(`Whole${fruit.whole}`, 'whole', whole)], halfShown: [half, ...label(`Half${fruit.whole}`, 'half', half)] };
});

// For the greeting: a whole apple and a half apple. For the end: the whole apple, and two halves beside it.
const appleToo = onTable('appleToo', 'apple', SPOT.left);
const halfToo = onTable('appleHalfToo', 'appleHalf', SPOT.right);
const halves = SPOT.pair.map((right, i) => onTable(`appleHalf${i + 1}`, 'appleHalf', right));

const placed = [...heading, ...FRUITS.flatMap((fruit) => [...fruit.wholeShown, ...fruit.halfShown]), appleToo, halfToo, ...halves];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and one whole apple and one half.
step(
  { en: 'Hello kids! Today we will learn whole and half.', hi: 'नमस्ते बच्चो! आज हम पूरा और आधा सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, appleToo, halfToo]) },
);

for (const fruit of FRUITS) {
  // One whole fruit…
  step({ en: fruit.en, hi: fruit.hi[0] }, LENGTH.one, { show: ids(fruit.wholeShown) });
  // …and half of one, its cut face to the child.
  step({ en: 'And this is half of one.', hi: fruit.hi[1] }, LENGTH.one, { show: ids(fruit.halfShown) });
}

// The end: the title again, over one whole apple and the two halves it makes.
step(
  {
    en: 'Whole, and half. When we cut a whole apple in two, we get two halves.',
    hi: 'पूरा, और आधा। जब हम एक पूरे सेब को बीच से काटते हैं, तो दो आधे मिलते हैं।',
  },
  LENGTH.bye, { show: ids([...heading, appleToo, ...halves]) },
);

await write(file, {
  id: old.id,
  template: 'identify',
  stage: 'fruitmarket',
  // The LKG opposites run on, one lesson into the next.
  next: 'eng-lkg-hot-cold',
  notes:
    'Whole and half on the fruit seller\'s table. "Hello kids!" first, under the two words, with a whole apple and a half. ' +
    'Then a whole apple alone (WHOLE) and half an apple alone (HALF), its cut face to the child; then a pear and a coconut the same way. ' +
    'At the end one whole apple lies beside two halves: cut a whole in two and you get two halves. WHOLE is always orange and HALF always purple. ' +
    'Everything is about ten times life size, as every fruit in the market is. The sentences that name the things are the old ones, word for word. ' +
    'Words and layout both come from tools/build/halfwhole.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
});
