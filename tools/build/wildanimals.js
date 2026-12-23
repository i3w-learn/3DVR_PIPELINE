#!/usr/bin/env node
/**
 * "Wild animals": ten soft toy animals, one at a time, on one plain page.
 *
 *   npm run content:animals     rewrites app/lessons/eng-nur-wild-animals.json
 *                               and app/stages/wildpage.json
 *
 * "Hello kids!" first, with a small child who waves and four heads that peep
 * over the stand. Then ten animals, eleven steps: each walks in from the
 * child's left, is named, DOES the one thing the voice says about it at the
 * word, and walks off as the next one comes. The play is
 * app/src/builders/wildplay.js; what is said when, in each language, and how
 * long each step stays up are in app/src/builders/wildplay-plan.js.
 *
 * It was a photo jungle with ten scanned animals that stood still, a quarter
 * of the picture high, under slanting words. That stage (jungle) is still used
 * by two other lessons and was not touched.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Marathi
 * and Odia come from raw/translations/, as they do for every lesson. A clip is
 * named after its step (eng-nur-wild-animals-s07.mp3), so adding or moving a
 * step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { CAST, LONG } from '../../app/src/builders/wildplay-plan.js';
import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-wild-animals';
const STAGE = 'wildpage';
/** The page: one soft leaf green. */
const PAGE = '#cfe9b6';

/** What the voice says, step by step. */
const SAY = {
  hello: { en: 'Hello kids! Today we will learn the names of wild animals.', hi: 'नमस्ते बच्चो! आज हम जंगली जानवरों के नाम सीखेंगे।' },
  lion: { en: 'This is a lion. The lion is the king of the forest.', hi: 'यह शेर है। शेर जंगल का राजा है।' },
  tiger: { en: 'This is a tiger. The tiger has stripes.', hi: 'यह बाघ है। बाघ के शरीर पर धारियाँ हैं।' },
  elephant: { en: 'This is an elephant. The elephant is very big.', hi: 'यह हाथी है। हाथी बहुत बड़ा होता है।' },
  giraffe: { en: 'This is a giraffe. The giraffe is very tall.', hi: 'यह जिराफ़ है। जिराफ़ बहुत लंबा होता है।' },
  bear: { en: 'This is a bear. The bear is big and strong.', hi: 'यह भालू है। भालू बड़ा और ताकतवर होता है।' },
  zebra: { en: 'This is a zebra. The zebra has black and white stripes.', hi: 'यह ज़ेबरा है। ज़ेबरा के शरीर पर काली और सफ़ेद धारियाँ हैं।' },
  deer: { en: 'This is a deer. The deer runs very fast.', hi: 'यह हिरण है। हिरण बहुत तेज़ भागता है।' },
  monkey: { en: 'This is a monkey. The monkey lives in the trees.', hi: 'यह बंदर है। बंदर पेड़ों पर रहता है।' },
  fox: { en: 'This is a fox. The fox has a bushy tail.', hi: 'यह लोमड़ी है। लोमड़ी की पूँछ झबरी होती है।' },
  rhino: { en: 'This is a rhino. The rhino has a horn on its nose.', hi: 'यह गैंडा है। गैंडे की नाक पर सींग होता है।' },
};

const stage = {
  id: STAGE,
  _comment:
    'The page of "Wild animals": one soft leaf green all round and nothing in it. The pale round of light, the low round stand, the ten animals, the child and the words are app/src/builders/wildplay.js. ' +
    'WRITTEN BY tools/build/wildanimals.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32, _comment: 'Low: only a little shine on eyes, noses and the crown.' },
  sun: { position: '-2.6 7 5', color: '#fff4e0', intensity: 1.15, _comment: 'In front, above and a little to the left: every face is in the light, and shadows fall behind on the stand.' },
  light: { sky: '#ffffff', ground: '#dcebc4', intensity: 0.46 },
  shadows: true,
  shadow: { extent: 7.5, mapSize: 2048, centre: '0 0.8 -3.1', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, floor: 14, shade: '#4a7a34', strength: 0.28 } },
  ],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const objects = [{ id: 'wildplay', build: 'wildplay', contact: false, params: {}, position: '0 0 0' }];
const show = objects.map((o) => o.id);

const { steps, add } = stepsFor(LESSON, tables, old);
for (const id of ['hello', ...CAST.map((one) => one.id)]) add(SAY[id], Math.round(LONG[id] * 1000), { show });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Ten wild animals as a small parade on one plain leaf-green page (app/src/builders/wildplay.js): soft toy animals of one style, about half the picture high, each walking in on its own legs, named in solid letters and in Hindi beside its head, and then acting its line at the word. ' +
    'Lion: a small gold crown comes down on his head and he roars. Tiger: his stripes light one after another. Elephant: a small child stands by his knee and he lifts his trunk to her. Giraffe: stretches up to the top leaves of a tree. Bear: stands up and lifts a log over his head. ' +
    'Zebra: the black stripes light, then the white. Deer: runs across and back in leaps. Monkey: hangs from a branch by one hand and his tail and swings. Fox: his tail fluffs up, swishes and curls round his feet. Rhino: lowers his head and the horn gleams. ' +
    'No animal sound is played: the roar is seen, not heard. ' +
    'When each word is said, in each of the four languages, is in app/src/builders/wildplay-plan.js; words and page come from `npm run content:animals` (tools/build/wildanimals.js): change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
