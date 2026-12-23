#!/usr/bin/env node
/**
 * Sorting by colour, as a little play on a plain page.
 *
 *   node tools/build/sortcolour.js   writes app/stages/rangtubpage.json and
 *                                    app/lessons/math-nur-sort-colour.json
 *
 * The sheet asked for: Nursery Maths "Sorting by colour", things of the same
 * colour go together. A girl has a basket of eight mixed things and a row of
 * big tubs, red, blue and yellow. She lifts one thing out and holds it up big
 * as its colour is named; the tubs glint, and the thing and its own tub glow
 * together; then it flies into that tub and stays there beside the others of
 * its colour. A green tub slides in for the green things. What is drawn and how
 * it moves: app/src/builders/rangtub.js. When each word is said, in each
 * language: app/src/builders/rangtub-plan.js.
 *
 * The page is a pale grey, so that all four colours stand out from it, yellow
 * too, and nothing else on it is one of the four.
 *
 * The spoken lines are what the lesson has always said, word for word, so the
 * recorded clips still belong to them. Marathi and Odia come from
 * raw/translations/.
 *
 * (The lesson was first laid on a river bank, app/stages/dhobighat.json. No
 * lesson uses that stage now and this tool no longer writes it.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-nur-sort-colour';
const STAGE = 'rangtubpage';
const PAGE = '#e9e6e3';

/** How long each step stays up in milliseconds (never shorter than it was), and what is said. */
const SAY = [
  [12000, { en: 'Hello kids! Today we will sort things by colour. Look at the tubs: red, blue and yellow.', hi: 'नमस्ते बच्चो! आज हम चीज़ों को रंग से छाँटेंगे। ये टब देखो: लाल, नीला और पीला।' }],
  [7500, { en: 'This is a red shirt. The red shirt goes in the red tub.', hi: 'यह लाल कमीज़ है। लाल कमीज़ लाल टब में जाती है।' }],
  [7500, { en: 'This is a blue bucket. The blue bucket goes in the blue tub.', hi: 'यह नीली बाल्टी है। नीली बाल्टी नीले टब में जाती है।' }],
  [8500, { en: 'This is a yellow towel. The yellow towel goes in the yellow tub.', hi: 'यह पीला तौलिया है। पीला तौलिया पीले टब में जाता है।' }],
  [7500, { en: 'This is a red ball. The red ball goes in the red tub.', hi: 'यह लाल गेंद है। लाल गेंद लाल टब में जाती है।' }],
  [7500, { en: 'This is a blue towel. The blue towel goes in the blue tub.', hi: 'यह नीला तौलिया है। नीला तौलिया नीले टब में जाता है।' }],
  [7500, { en: 'This is a yellow duck. The yellow duck goes in the yellow tub.', hi: 'यह पीली बत्तख है। पीली बत्तख पीले टब में जाती है।' }],
  [9500, { en: 'Here comes a green tub! This is a green shirt. The green shirt goes in the green tub.', hi: 'यह आया हरा टब! यह हरी कमीज़ है। हरी कमीज़ हरे टब में जाती है।' }],
  [7500, { en: 'This is a green mug. The green mug goes in the green tub.', hi: 'यह हरा मग है। हरा मग हरे टब में जाता है।' }],
  [11500, { en: 'All sorted! Red with red, blue with blue, yellow with yellow, green with green. Well done, kids!', hi: 'सब छँट गया! लाल के साथ लाल, नीले के साथ नीला, पीले के साथ पीला, हरे के साथ हरा। शाबाश बच्चो!' }],
];

const stage = {
  id: STAGE,
  _comment:
    'The page for "Sorting by colour": one pale warm grey all round and nothing in it, so that red, blue, yellow and green all stand out. The stand, the girl, the tubs and the things are app/src/builders/rangtub.js. ' +
    'WRITTEN BY tools/build/sortcolour.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Low: only a little shine on the tubs, so their colours stay pure.' },
  sun: { position: '-2.5 7 6', color: '#fff8ee', intensity: 0.85, _comment: 'In front, above and a little to the left: the faces and the insides of the tubs are in the light.' },
  light: { sky: '#ffffff', ground: '#ece6e0', intensity: 0.68 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 1 -2.6', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, floor: 0.1, strength: 0 } },
  ],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const objects = [{ id: 'rangtub', build: 'rangtub', contact: false, params: {}, position: at(0, 0, 0) }];
const show = objects.map((o) => o.id);

const { steps, add } = stepsFor(LESSON, tables, old);
for (const [length, say] of SAY) add(say, length, { show });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Sorting by colour as a little play on a plain page (app/src/builders/rangtub.js). A girl walks in with a basket of eight mixed things; the red, blue and yellow tubs hop as they are named. ' +
    'Then one thing a step: she holds it up big as its colour is named, the tubs glint in turn, the thing and its own tub glow together, and it flies into that tub and stays there: red shirt, blue bucket, yellow towel, red ball, blue towel, yellow duck. ' +
    'A green tub slides in for the green shirt and the green mug. At the end the basket is empty and each colour rises as it is named. ' +
    'When each word is said, in each of the four languages, is in app/src/builders/rangtub-plan.js; words and page come from tools/build/sortcolour.js: change them there. ' +
    'The recorded Marathi clip of step 1 stops before it names the tubs, so in Marathi the tubs are shown just after the voice.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
