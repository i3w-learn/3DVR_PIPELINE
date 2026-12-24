#!/usr/bin/env node
/**
 * Lay the "kinds of transport" lesson out on the lake road.
 *
 *   node tools/build/transport.js     rewrites app/lessons/eng-lkg-transport-types.json
 *
 * The lesson used to be toy vehicles on three mats on a table in a drawn
 * room. Now the child stands on the pavement of a real road beside a lake
 * (app/stages/lakeroad.json), and every thing comes to the place it really
 * goes: the car drives up on the road, the train comes along the railway,
 * the boat sails in on the lake and the aeroplane flies down out of the sky.
 *
 * "Hello kids!" first, with the three places named where they are: ROAD on
 * the road, WATER on the lake, SKY in the sky. Then, for each place, its word
 * alone ("These go on the road."), and after it ONE thing at a time, alone,
 * straight in front of the child, with its name in solid letters and in
 * Hindi in the air with it.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (eng-lkg-transport-types-s03.mp3). Every sentence but the first is the one
 * the lesson always had, in the same order, so only the greeting is recorded
 * again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { STAGE, WHY, lakeroad } from '../lib/lakeroad.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-transport-types';

/** "Hello kids!": the question, its answer, and the three places. */
const HELLO = {
  en: 'Hello kids! How do we go from one place to another? By transport! Some go on the road, some on water, and some in the sky.',
  hi: 'नमस्ते बच्चो! हम एक जगह से दूसरी जगह कैसे जाते हैं? गाड़ियों से! कुछ सड़क पर चलती हैं, कुछ पानी पर, और कुछ आसमान में।',
};

/** The three places in the order the lesson takes them, what is said of each, and the things that go there. */
const GROUPS = [
  {
    where: 'road',
    say: { en: 'These go on the road.', hi: 'ये सड़क पर चलती हैं।' },
    things: [
      { key: 'car', say: { en: 'This is a car.', hi: 'यह कार है।' } },
      { key: 'bus', say: { en: 'This is a bus.', hi: 'यह बस है।' } },
      { key: 'bicycle', say: { en: 'This is a bicycle.', hi: 'यह साइकिल है।' } },
      // A train does not go on the road, and the child can see that it does not: it comes along the railway beside it.
      { key: 'train', say: { en: 'This is a train.', hi: 'यह रेलगाड़ी है।' } },
      { key: 'auto', say: { en: 'This is an auto.', hi: 'यह ऑटो है।' } },
    ],
  },
  {
    where: 'water',
    say: { en: 'These go on the water.', hi: 'ये पानी पर चलती हैं।' },
    things: [
      { key: 'boat', say: { en: 'This is a boat.', hi: 'यह नाव है।' } },
      { key: 'ship', say: { en: 'This is a ship.', hi: 'यह जहाज़ है।' } },
      { key: 'sailboat', say: { en: 'This is a sailboat.', hi: 'यह पाल वाली नाव है।' } },
    ],
  },
  {
    where: 'sky',
    say: { en: 'These fly in the sky.', hi: 'ये आसमान में उड़ते हैं।' },
    things: [
      { key: 'aeroplane', say: { en: 'This is an aeroplane.', hi: 'यह हवाई जहाज़ है।' } },
      { key: 'helicopter', say: { en: 'This is a helicopter.', hi: 'यह हेलीकॉप्टर है।' } },
      { key: 'rocket', say: { en: 'This is a rocket.', hi: 'यह रॉकेट है।' } },
    ],
  },
];

/**
 * How long a step stays up, in milliseconds; `content:timing` lengthens any
 * its clip outlasts. A thing takes three or four seconds to drive, sail or
 * fly in, and the child wants as long again to look at it standing there.
 */
const LENGTH = { hello: 15500, place: 7000, thing: 7500 };

/** Eleven vehicles, five of them on the road with shadows, and the place round them. */
const BUDGET = {
  triangles: 290000,
  drawCalls: 130,
  distinctProps: 11,
  why: WHY,
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, name, where, ids, strip } = lakeroad({ library, font });

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const places = Object.fromEntries(GROUPS.map((group) => [group.where, where(group.where)]));
const placed = Object.values(places).flat();

// "Hello kids!": the road, the lake and the sky, each with its word.
step(HELLO, LENGTH.hello, { show: ids(placed) });

for (const group of GROUPS) {
  // "These go on the road.": the place, and its word standing in it.
  step(group.say, LENGTH.place, { show: ids(places[group.where]) });

  for (const { key, say } of group.things) {
    // "This is a car.": the one thing, come to its place, and its name in the air with it.
    const it = thing(key, key);
    const named = [it, ...name(key, it)];
    placed.push(...named);
    step(say, LENGTH.thing, { show: ids(named) });
  }
}

const objects = strip(placed);
const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  next: 'eng-lkg-transport-sort',
  notes:
    'The kinds of transport, on a road beside a lake. "Hello kids!" first, with the three places named where they are: ROAD on the road, WATER on the lake, SKY in the sky. ' +
    'Then each place in turn, and after it one thing at a time, alone, in the place it really goes: car, bus, bicycle and auto on the road and the train on the railway beside it; ' +
    'boat, ship and sailboat on the lake; aeroplane, helicopter and rocket in the sky. Each drives, sails or flies in, and its name is in the air with it in solid letters and in Hindi. ' +
    'It runs on into the touch game (eng-lkg-transport-sort). Laid out by tools/build/transport.js with tools/lib/lakeroad.js: change words and places there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
