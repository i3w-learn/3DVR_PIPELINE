#!/usr/bin/env node
/**
 * Lay the "same and different" game out on the park lawn.
 *
 *   node tools/build/samedifferent.js     rewrites app/lessons/math-lkg-same-different.json
 *
 * A touch-the-answer game. "Hello kids!" first, over two apples and a
 * banana. Then four things in a row, three the same and one different, and
 * the child touches the different one: a banana among apples, a tomato among
 * carrots, a bottle among cups. The question is the lesson's old one, word
 * for word, asked three times.
 *
 * The place is the park of the opposites lessons (app/stages/sizepark.json).
 * Each thing stands on a chowki of its own, a low wooden seat, far bigger
 * than life, and the four are well apart.
 *
 * WHY THEY ARE SO FAR APART, AND WHY THE DIFFERENT ONE STANDS A LITTLE
 * NEARER THE CHILD. A touch goes to the nearest box for touching that the
 * child's pointer passes through (app/src/behaviours/tap-target.js), and two
 * things about those boxes decide this layout:
 *
 * - The box of a small model is far bigger than the thing. A box is never
 *   less than 0.2 across in the MODEL's own measure, and a life-size apple
 *   (0.07 m) grown ten times has a box grown ten times with it: two metres
 *   and more. So the four stand 1.5 m apart, and no thing is grown so far
 *   that the box of the one to be found reaches over the thing beside it:
 *   a touch on a wrong thing must never count as right.
 * - A thing a step does not show can still be touched: its box stays where it
 *   is. The three questions use the same four places, so the thing to be
 *   found stands FRONT metres in front of the row, where its box is nearer
 *   the child than the box of any other question's thing in that place, and
 *   a touch on it always counts.
 *
 * Both are checked below, and the tool stops if a change breaks either.
 * (A touch on a wrong thing may land on a box beside it or on an unseen one;
 * it is wrong either way.)
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-lkg-same-different-s02.mp3).
 */

import fs from 'node:fs/promises';

import { lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { write } from '../lib/opposites.js';
import { LIBRARY_FILE, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-same-different';
const lawn = lawnPlan();

/** Orange for the different one, purple for the two words together. */
const COLOURS = { different: '#e25a00', both: '#7b2fbe' };

/** Where the four things stand: metres right of the middle of the lawn. */
const PLACES = [-2.25, -0.75, 0.75, 2.25];

/** The row: how far in front of the child the chowkis stand, how far behind their middle the row is, and how far in front of it the thing to be found is. */
const ROW = { z: -4.3, back: 0.15, front: 0.4 };

/** A chowki: how high its top is, and how wide and deep it is. */
const STAND = { top: 0.32, wide: 1.15, deep: 1.25 };

/** The box a touch is tested against: this much bigger than the model, and never less than this across in the model's own measure (app/src/behaviours/tap-target.js). */
const BOX = { padding: 1.15, least: 0.2 };

/**
 * The things. `grown` is how many times life size each is; `tilt` tips a
 * thing that lies flat up to face the child: a banana is tipped up to show
 * its curve, and a carrot is stood nearly on end, because a carrot lying down
 * is a thin line from the child's seat. `name` is what the headset says when
 * the child touches the right one.
 */
const THINGS = {
  apple: { model: 'realapple', grown: 9, name: { en: 'Apple', hi: 'सेब' } },
  banana: { model: 'realbanana', grown: 5.2, tilt: 65, name: { en: 'Banana', hi: 'केला' } },
  carrot: { model: 'realcarrot', grown: 6, tilt: 75, name: { en: 'Carrot', hi: 'गाजर' } },
  tomato: { model: 'realtomato', grown: 9, name: { en: 'Tomato', hi: 'टमाटर' } },
  cup: { model: 'realcup', grown: 6.2, name: { en: 'Cup', hi: 'कप' } },
  bottle: { model: 'realbottle', grown: 5, name: { en: 'Bottle', hi: 'बोतल' } },
};

/** The greeting: two things the same and one different, with nothing to touch yet. They are the first question's own things. */
const HELLO = {
  key: 'Hello', word: 'SAME DIFFERENT', hindi: 'एक जैसा और अलग', color: COLOURS.both, length: 8000,
  say: {
    en: 'Hello kids! Let us play a game. Find the one that is different.',
    hi: 'नमस्ते बच्चो! चलो एक खेल खेलें। जो अलग है, उसे ढूँढ़ो।',
  },
};

/** The question, the same each time, and the three rows it is asked of. `odd` is the place (from 0) of the different one. */
const ASK = { en: 'Three are the same. One is different. Touch the different one.', hi: 'तीन एक जैसे हैं, एक अलग है। अलग वाले को छुओ।' };
const ROWS = [
  { same: 'apple', different: 'banana', odd: 2 },
  { same: 'carrot', different: 'tomato', odd: 0 },
  { same: 'cup', different: 'bottle', odd: 3 },
];
const LENGTH = 12000;

/** The checker counts everything the lesson places at once, and twice over because the park has sun shadows. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 15,
  why:
    'Twelve things and four chowkis are placed, but a step shows four things; the checker counts them all at once, and twice over because the park has sun shadows. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four, as for every opposites lesson; ' +
    'the six kinds of thing (apple, banana, carrot, tomato, cup, bottle) and the chowki are all small.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** The words hang where the lawn's title does. */
const sign = signs(font, {
  stand: { x: 0 },
  word: { y: lawn.title.y, z: lawn.title.z, most: 0.72, widest: lawn.title.widest },
  hindi: { y: lawn.title.card.y, z: lawn.title.z, height: lawn.title.card.height },
});

const radians = (degrees) => (degrees * Math.PI) / 180;

/** One thing on the chowki at place `i`; the one to be found stands in front of the row. */
function onStand(id, name, i, found) {
  const what = THINGS[name];
  const size = library[what.model];
  if (!size) throw new Error(`${what.model} is not in the library`);
  const k = what.grown;
  const a = radians(what.tilt ?? 0);
  // A tipped thing is lifted by the part of it the tip swings below where it stood.
  const lift = what.tilt ? (size.depth / 2) * Math.sin(a) * k : 0;
  const z = ROW.z + (found ? ROW.front : -ROW.back);
  const object = {
    id, model: what.model,
    position: at(PLACES[i], STAND.top + lift, z),
    scale: at(k, k, k),
    arrive: { how: 'fall', from: 1.2, duration: 0.7 },
    ring: Math.round(Math.min(0.55, (size.width * k) / 2 + 0.04) * 100) / 100,
    name: what.name,
  };
  if (what.tilt) {
    object.rotation = `${what.tilt} 0 0`;
    // The dark patch under a thing tips up with it, and stands behind it like a grey plate.
    object.contact = false;
  }

  // Its box for touching, as the headset makes it: how far it reaches to each side, and how near the child its front is.
  const side = (length) => Math.max(length, BOX.least) * BOX.padding * k;
  const deep = side(size.depth) * Math.cos(a) + side(size.height) * Math.sin(a);
  const box = { reach: side(size.width) / 2, front: z + deep / 2, half: (size.width * k) / 2 };
  return { object, name, found, box, place: i };
}

// The three rows.
const rows = ROWS.map((row, q) => PLACES.map((_, i) => onStand(`r${q + 1}o${i + 1}`, i === row.odd ? row.different : row.same, i, i === row.odd)));

// The two rules in the note at the top.
const gap = PLACES[1] - PLACES[0];
for (const [q, row] of rows.entries()) {
  const answer = row.find((one) => one.found);
  for (const one of row) {
    if (one === answer || Math.abs(one.place - answer.place) !== 1) continue;
    if (answer.box.reach + one.box.half > gap - 0.04) {
      throw new Error(`question ${q + 1}: the box of the ${answer.name} reaches over the ${one.name} beside it; a touch on the ${one.name} would count as right`);
    }
  }
  for (const [other, others] of rows.entries()) {
    if (other === q) continue;
    const behind = others[answer.place];
    if (behind.box.front > answer.box.front - 0.05) {
      throw new Error(`question ${q + 1}: the ${behind.name} of question ${other + 1} reaches in front of the ${answer.name}; a touch on the ${answer.name} would go to it`);
    }
  }
}

/** The chowki's own model is a small stool; it is stretched to the size in STAND (as tools/build/festivals.js does). */
const stool = library.realchowki;
const chowkis = PLACES.map((x, i) => ({
  id: `chowki${i + 1}`, model: 'realchowki',
  position: at(x, 0, ROW.z),
  scale: at(STAND.wide / stool.width, STAND.top / stool.height, STAND.deep / stool.depth),
}));
const stands = chowkis.map((one) => one.id);

const objects = [...chowkis];
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the two words, over two apples and a banana (the first three things of the first question).
const helloWords = sign(HELLO.key, HELLO.word, HELLO.hindi, HELLO.color);
objects.push(...helloWords);
step(HELLO.say, HELLO.length, { show: [...stands, ...helloWords.map((one) => one.id), ...rows[0].slice(0, 3).map((one) => one.object.id)] });

// The questions: four things in a row, and the child touches the different one.
const askWords = sign('Different', 'DIFFERENT', 'अलग', COLOURS.different);
objects.push(...askWords);
for (const row of rows) {
  objects.push(...row.map((one) => one.object));
  step(ASK, LENGTH, {
    show: [...stands, ...askWords.map((one) => one.id), ...row.map((one) => one.object.id)],
    answer: row.find((one) => one.found).object.id,
  });
}

await write(file, {
  id: old.id,
  template: 'sort',
  stage: 'sizepark',
  notes:
    'A touch-the-answer game on the park lawn. "Hello kids!" first, over two apples and a banana. ' +
    'Then four things in a row, each on a chowki of its own, three the same and one different, and "Touch the different one.": a banana among apples, a tomato among carrots, a bottle among cups. ' +
    'The word DIFFERENT hangs over the lawn in solid letters and in Hindi. The four stand well apart, and the thing to be found stands a little nearer the child than the row, ' +
    'so that a touch on it always counts and a touch on a wrong thing never does (the tool says why, and checks it). ' +
    'Words and layout both come from tools/build/samedifferent.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
});
