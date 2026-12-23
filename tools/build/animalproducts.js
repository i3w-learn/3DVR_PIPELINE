#!/usr/bin/env node
/**
 * Lay "who gives us what" out as a little play on a plain page.
 *
 *   node tools/build/animalproducts.js     writes app/stages/dengaurjeev.json and
 *                                          app/lessons/eng-lkg-animal-products.json
 *
 * A cow, a hen, a sheep and a bee come one at a time to a low green stand
 * close to the child; each says hello, and then gives what it gives, and a
 * toy child takes it: milk from the pail into a glass, three eggs into a
 * basket, a coat of wool knitted into a sweater, honey from the comb into a
 * jar. The play, its words and the moment of every act are in
 * app/src/builders/animalgifts.js; this file has the place, what is said and
 * how long each step is.
 *
 * What is said is what the lesson has always said, in the same order, so the
 * clips recorded for it (eng-lkg-animal-products-s01.mp3 …) still belong to
 * it. Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-animal-products';
const STAGE = 'dengaurjeev';
const tables = await loadTables();

/** The top of the stand is 0.35 m up and its middle 2.4 m in front of the child. */
const STAND = { high: 0.35, z: -2.4 };

/** What is said, and how long the step is in milliseconds: never shorter than it was. */
const STEPS = [
  [9500, 'Hello kids! Animals give us many things. Let us see who gives us what.', 'नमस्ते बच्चो! जानवर हमें बहुत कुछ देते हैं। देखो, कौन क्या देता है।'],
  [6000, 'This is a cow.', 'यह गाय है।'],
  [8500, 'The cow gives us milk.', 'गाय हमें दूध देती है।'],
  [6000, 'This is a hen.', 'यह मुर्गी है।'],
  [7500, 'The hen gives us eggs.', 'मुर्गी हमें अंडे देती है।'],
  [6000, 'This is a sheep.', 'यह भेड़ है।'],
  [9000, 'The sheep gives us wool. Wool makes our sweaters.', 'भेड़ हमें ऊन देती है। ऊन से स्वेटर बनता है।'],
  [6000, 'This is a bee.', 'यह मधुमक्खी है।'],
  [7000, 'The bee collects nectar from flowers.', 'मधुमक्खी फूलों से रस लेती है।'],
  [7500, 'The bee gives us honey.', 'मधुमक्खी हमें शहद देती है।'],
];

const stage = {
  id: STAGE,
  _comment:
    'One soft blue page all round, overhead and underfoot, and nothing in it: no farm, no fence. The lesson stands one low green stand in front of the child, with a pale round of light behind it. ' +
    'Drawn by app/src/builders/studio.js; the play is app/src/builders/animalgifts.js. WRITTEN BY tools/build/animalproducts.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, _comment: 'Low: it is only for a little shine on the pail, the glass and the honey.' },
  sun: { position: '-4 7.5 6.5', color: '#fff4e2', intensity: 0.95, _comment: 'In front, above and to the left: every face is lit, and each body throws a short shadow back across the stand.' },
  light: { sky: '#ffffff', ground: '#dfe8e4', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0 -2.4', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#a9d8ec', shade: '#2f5f78', strength: 0 } },
  ],
};

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add } = stepsFor(LESSON, tables, old);

const play = { id: 'giftsPlay', build: 'animalgifts', contact: false, position: at(0, STAND.high, STAND.z) };
for (const [length, en, hi] of STEPS) add({ en, hi }, length, { show: [play.id] });
play.params = { high: STAND.high, long: steps.map((s) => s.duration / 1000).join(' ') };

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Who gives us what, as a little play on a plain blue page (app/src/builders/animalgifts.js): a cow, a hen, a sheep and a bee, one at a time, on one low green stand close to the child. ' +
    'Each walks or flies in, says hello in its own way and is named; then it gives, and a toy child takes: milk into a pail and a glass, three eggs into a basket, a coat of wool wound into a ball and knitted into a sweater, honey from a comb into a jar. ' +
    'One name over each step, English and Hindi side by side. The words said are what the lesson has always said, so the clips are the old ones; when each word is spoken in each language is in the builder. ' +
    'Words and lengths come from tools/build/animalproducts.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
