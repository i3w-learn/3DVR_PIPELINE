#!/usr/bin/env node
/**
 * One and many, as a little play on a plain page.
 *
 *   node tools/build/onemany.js    writes app/stages/ekanekpage.json and
 *                                  app/lessons/math-nur-one-many.json
 *
 * The sheet asked for: one thing, and then lots and lots of it, growing in
 * number round the child. The voice says flowers and balls. So one flower
 * grows and opens, then many spring up round it; one ball bounces in, then
 * many come bouncing after it. A boy says the two words with his hands: one
 * finger, and both arms thrown wide. What is drawn and how it moves:
 * app/src/builders/ekanek.js. When each word is said, in each language:
 * app/src/builders/ekanek-plan.js.
 *
 * Nothing is counted. "Many" is a crowd the child would not try to count: the
 * lesson is the difference between a thing by itself and a crowd of them,
 * which comes before numbers do.
 *
 * The spoken lines are what the lesson has always said, word for word, so the
 * recorded clips still belong to them. Marathi and Odia come from
 * raw/translations/.
 *
 * (The lesson was first laid on the park lawn; that stage, sizepark, is still
 * used by the other opposites and is left as it was.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS } from '../../app/src/builders/ekanek-plan.js';
import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-nur-one-many';
const STAGE = 'ekanekpage';
const PAGE = '#bfe6e8';

/** Each act of the play: what is said, and how long it stays up in milliseconds (never shorter than it was). */
const SAY = {
  hello: [6500, { en: 'Hello kids! Today we will learn one and many.', hi: 'नमस्ते बच्चो! आज हम एक और बहुत सीखेंगे।' }],
  oneFlower: [6000, { en: 'Here is one flower.', hi: 'यह एक फूल है।' }],
  manyFlowers: [6000, { en: 'Here are many flowers.', hi: 'ये बहुत सारे फूल हैं।' }],
  bothFlowers: [7000, { en: 'One flower. Many flowers.', hi: 'एक फूल। बहुत सारे फूल।' }],
  oneBall: [6000, { en: 'Here is one ball.', hi: 'यह एक गेंद है।' }],
  manyBalls: [7000, { en: 'And here are many balls.', hi: 'और ये बहुत सारी गेंदें हैं।' }],
  ask: [9500, { en: 'One, and many. Now look around you. What is one? What are many?', hi: 'एक, और बहुत। अब अपने आस-पास देखो। क्या एक है? क्या बहुत हैं?' }],
};

const stage = {
  id: STAGE,
  _comment:
    'The page for "One and many": one soft blue-green all round and nothing in it. The round of light, the stand, the boy, the flowers and the balls are app/src/builders/ekanek.js. ' +
    'WRITTEN BY tools/build/onemany.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: only a little shine on the balls.' },
  sun: { position: '-2.5 7 6', color: '#fff6e8', intensity: 1.1, _comment: 'In front, above and a little to the left: faces and flowers are in the light.' },
  light: { sky: '#ffffff', ground: '#f1ead9', intensity: 0.6 },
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

const objects = [{ id: 'ekanek', build: 'ekanek', contact: false, params: {}, position: at(0, 0, 0) }];
const show = objects.map((o) => o.id);

const { steps, add } = stepsFor(LESSON, tables, old);
for (const act of ACTS) add(SAY[act][1], SAY[act][0], { show });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-light-heavy',
  notes:
    'One and many as a little play on a plain page (app/src/builders/ekanek.js). A boy says the two words with his hands: ONE is one finger, MANY is both arms thrown wide. ' +
    'One flower grows out of its pot and opens; then eleven more spring up round it; then the one stands alone on the left and the crowd on the right, and each lights at its word. ' +
    'One big ball bounces in and he holds it up; then many come bouncing in from both sides. At the end one ball and a heap of balls, and he looks round him: one smiling sun, many birds. ' +
    'ONE is always orange on the left and MANY always purple on the right, on the front of the stand. Nothing is counted: many is a crowd the child would not try to count. ' +
    'When each word is said, in each of the four languages, is in app/src/builders/ekanek-plan.js; words and page come from tools/build/onemany.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
