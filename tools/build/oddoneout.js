#!/usr/bin/env node
/**
 * Lay the "odd one out" game out on the park lawn.
 *
 *   node tools/build/oddoneout.js     rewrites app/lessons/math-ukg-odd-one-out.json
 *
 * A touch-the-answer game, and the one that follows "same and different"
 * (tools/build/samedifferent.js) a year on. It was four drawn counters on a
 * table. Now: "Hello kids!" first, then four things in a row, each on a
 * chowki of its own, three alike and one not, and the child touches the odd
 * one. The questions are the lesson's old ones, word for word.
 *
 * ## One difference at a time
 *
 * The question says what to look at, so the four differ in that and in
 * nothing else:
 *
 *   "…look at the colour."   three red balloons and a blue one: the same
 *                            balloon, and only its colour is different
 *   "…look at the shape."    three oranges and a carrot: all four are
 *                            orange, and only the shape is different
 *   "…look at the shape."    three tennis balls and a banana: three are
 *                            round and one is long, and all four are yellow
 *                            or near it
 *
 * The word for what to look at (COLOUR, SHAPE) hangs over the lawn in solid
 * letters, with its Hindi on a card under it.
 *
 * The place is the park of the opposites lessons (app/stages/sizepark.json).
 * The things are far bigger than life and well apart, all four in one line.
 * A touch goes to the box for touching that the child's pointer passes
 * through (app/src/behaviours/tap-target.js); the tool checks below that the
 * box of the thing to be found does not reach over the thing beside it, so a
 * touch on a wrong thing never counts as right.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-ukg-odd-one-out-s02.mp3), and every question has moved one step on.
 */

import fs from 'node:fs/promises';

import { lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { write } from '../lib/opposites.js';
import { LIBRARY_FILE, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-odd-one-out';
const lawn = lawnPlan();

/** Purple for the game's name, orange for "colour", teal for "shape". */
const COLOURS = { title: '#7b2fbe', colour: '#e25a00', shape: '#00838a' };

/** Where the four things stand: metres right of the middle of the lawn. */
const PLACES = [-2.25, -0.75, 0.75, 2.25];

/** How far in front of the child the row is. */
const ROW = { z: -4.3 };

/** A chowki: how high its top is, and how wide and deep it is. */
const STAND = { top: 0.32, wide: 1.15, deep: 1.25 };

/** The box a touch is tested against: this much bigger than the thing (app/src/behaviours/tap-target.js). */
const BOX = { padding: 1.15 };

/**
 * The things. `grown` is how many times life size each is; `tilt` tips a
 * thing that lies flat up to face the child: a banana is tipped up to show
 * its curve, and a carrot is stood nearly on end, because a carrot lying down
 * is a thin line from the child's seat. `name` is what the headset says when
 * the child touches the right one.
 */
const THINGS = {
  red: { model: 'realredballoon', grown: 2.6, name: { en: 'Red balloon', hi: 'लाल गुब्बारा' } },
  blue: { model: 'realpartyballoon', grown: 2.6, name: { en: 'Blue balloon', hi: 'नीला गुब्बारा' } },
  orange: { model: 'realorange', grown: 8, name: { en: 'Orange', hi: 'संतरा' } },
  carrot: { model: 'realcarrot', grown: 6, tilt: 75, name: { en: 'Carrot', hi: 'गाजर' } },
  ball: { model: 'realtennisball', grown: 9, name: { en: 'Ball', hi: 'गेंद' } },
  banana: { model: 'realbanana', grown: 5.2, tilt: 65, name: { en: 'Banana', hi: 'केला' } },
};

/** The greeting: three red balloons and a blue one (the first question's own things), with nothing to touch yet. */
const HELLO = {
  key: 'Hello', word: 'ODD ONE OUT', hindi: 'सबसे अलग', color: COLOURS.title, length: 9000,
  say: {
    en: 'Hello kids! Let us play a game. Find the odd one out.',
    hi: 'नमस्ते बच्चो! चलो एक खेल खेलें। जो सबसे अलग है, उसे ढूँढ़ो।',
  },
};

/** The two questions: what to look at, the word for it, and what is said. */
const ASK = {
  colour: {
    key: 'Colour', word: 'COLOUR', hindi: 'रंग', color: COLOURS.colour,
    say: { en: 'One of these is different — look at the colour. Touch it.', hi: 'इनमें से एक अलग है। रंग देखो। उसे छुओ।' },
  },
  shape: {
    key: 'Shape', word: 'SHAPE', hindi: 'आकार', color: COLOURS.shape,
    say: { en: 'One of these is different — look at the shape. Touch it.', hi: 'इनमें से एक अलग है। आकार देखो। उसे छुओ।' },
  },
};

/** The three rows. `odd` is the place (from 0) of the odd one. */
const ROWS = [
  { ask: 'colour', same: 'red', different: 'blue', odd: 1 },
  { ask: 'shape', same: 'orange', different: 'carrot', odd: 3 },
  { ask: 'shape', same: 'ball', different: 'banana', odd: 0 },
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
    'the six kinds of thing (red balloon, blue balloon, orange, carrot, tennis ball, banana) and the chowki are all small.',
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

/** One thing on the chowki at place `i`. */
function onStand(id, name, i, found) {
  const what = THINGS[name];
  const size = library[what.model];
  if (!size) throw new Error(`${what.model} is not in the library`);
  const k = what.grown;
  const a = radians(what.tilt ?? 0);
  // A tipped thing is lifted by the part of it the tip swings below where it stood.
  const lift = what.tilt ? (size.depth / 2) * Math.sin(a) * k : 0;
  const object = {
    id, model: what.model,
    position: at(PLACES[i], STAND.top + lift, ROW.z),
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
  // Its box for touching, as the headset makes it: how far it reaches to each side.
  const half = (size.width * k) / 2;
  return { object, name, found, place: i, half, reach: half * BOX.padding };
}

const rows = ROWS.map((row, q) => PLACES.map((_, i) => onStand(`r${q + 1}o${i + 1}`, i === row.odd ? row.different : row.same, i, i === row.odd)));

// The rule in the note at the top: the box of the thing to be found stops short of the thing beside it.
const gap = PLACES[1] - PLACES[0];
for (const [q, row] of rows.entries()) {
  const answer = row.find((one) => one.found);
  for (const one of row) {
    if (Math.abs(one.place - answer.place) !== 1) continue;
    if (answer.reach + one.half > gap - 0.04) {
      throw new Error(`question ${q + 1}: the box of the ${answer.name} reaches over the ${one.name} beside it; a touch on the ${one.name} would count as right`);
    }
  }
}

/** The chowki's own model is a small stool; it is stretched to the size in STAND (as tools/build/samedifferent.js does). */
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

// "Hello kids!": the game's name, over the first question's four things. No chowki stands empty, and nothing is asked yet.
const helloWords = sign(HELLO.key, HELLO.word, HELLO.hindi, HELLO.color);
objects.push(...helloWords);
step(HELLO.say, HELLO.length, { show: [...stands, ...helloWords.map((one) => one.id), ...rows[0].map((one) => one.object.id)] });

// The questions: four things in a row, the word for what to look at over them, and the child touches the odd one.
const words = {};
for (const [which, ask] of Object.entries(ASK)) {
  words[which] = sign(ask.key, ask.word, ask.hindi, ask.color);
  objects.push(...words[which]);
}
ROWS.forEach((asked, q) => {
  const row = rows[q];
  objects.push(...row.map((one) => one.object));
  step(ASK[asked.ask].say, LENGTH, {
    show: [...stands, ...words[asked.ask].map((one) => one.id), ...row.map((one) => one.object.id)],
    answer: row.find((one) => one.found).object.id,
  });
});

await write(file, {
  id: old.id,
  template: 'sort',
  stage: 'sizepark',
  notes:
    'A touch-the-answer game on the park lawn. "Hello kids!" first, with the game\'s name over three red balloons and a blue one. ' +
    'Then four things in a row, each on a chowki of its own, three alike and one not, and the child touches the odd one. ' +
    'The question says what to look at, and the four differ in that and in nothing else: for the colour, three red balloons and a blue one; for the shape, three oranges and a carrot (all orange), then three tennis balls and a banana (three round, one long). ' +
    'The word for what to look at (COLOUR, SHAPE) hangs over the lawn in solid letters and in Hindi. The four stand well apart in one line, so that a touch on a wrong thing never counts as right (the tool checks it). ' +
    'Words and layout both come from tools/build/oddoneout.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
});
