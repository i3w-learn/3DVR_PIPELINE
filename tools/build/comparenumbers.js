#!/usr/bin/env node
/**
 * Greater than, less than and equal, as a little play with ten mangoes and a
 * parrot on a plain page.
 *
 *   node tools/build/comparenumbers.js    writes app/stages/tulnapage.json and
 *                                         app/lessons/math-ukg-compare-numbers.json
 *
 * The sheet asked for: UKG Maths "Greater than, less than": two piles of
 * mangoes on a market cart; the bigger pile grows tall as the child compares.
 *
 * "7 is greater than 3" is not something a child can see in two digits. So
 * the seven and the three are towers of mangoes, all of one size: more is
 * taller. A parrot who loves mangoes turns his open beak to the bigger tower,
 * and the sign is his beak. What is drawn and how it moves:
 * app/src/builders/tulnakhel.js. When each word is said, in each language:
 * app/src/builders/tulnakhel-plan.js.
 *
 * The spoken lines are what the lesson has always said, word for word, so the
 * recorded clips still belong to them. Marathi and Odia come from
 * raw/translations/.
 *
 * (The lesson was first laid on number land's counting board of two rows of
 * eight; that stage, numberopen, is still used by "multiply" and "divide" and
 * is left as it was.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS } from '../../app/src/builders/tulnakhel-plan.js';
import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-compare-numbers';
const STAGE = 'tulnapage';
const PAGE = '#cfe0f7';

const HELLO = {
  en: 'Hello kids! Let us see which number is greater, and which is less.',
  hi: 'नमस्ते बच्चो! चलो देखें, कौन सी संख्या बड़ी है और कौन सी छोटी।',
};

/** The two lines of each pair, as the acts of the play name them. */
const LOOK = {
  7: { en: 'Look at 7 and 3.', hi: '7 और 3 देखो।' },
  2: { en: 'Look at 2 and 8.', hi: '2 और 8 देखो।' },
  5: { en: 'Look at 5 and 5.', hi: '5 और 5 देखो।' },
};
const SAY = {
  greater: { en: '7 is greater than 3.', hi: '7, 3 से बड़ा है।' },
  less: { en: '2 is less than 8.', hi: '2, 8 से छोटा है।' },
  equal: { en: '5 is equal to 5.', hi: '5, 5 के बराबर है।' },
};

/** How long a step stays up, in milliseconds: never shorter than it was. */
const LENGTH = { hello: 9000, look: 6000, say: 7000 };

const stage = {
  id: STAGE,
  _comment:
    'The page for "Greater than, less than": one pale blue all round and nothing in it. The round of light, the stand, the mangoes, the numbers and the parrot are app/src/builders/tulnakhel.js. ' +
    'WRITTEN BY tools/build/comparenumbers.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: only a little shine on the mangoes and the solid numbers.' },
  sun: { position: '-2.5 7 6', color: '#fff6e8', intensity: 1.05, _comment: 'In front, above and a little to the left: faces and mangoes are in the light.' },
  light: { sky: '#ffffff', ground: '#f1ead9', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 4.5, mapSize: 2048, centre: '0 0.7 -2.2', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, floor: 0.1, strength: 0 } },
  ],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const objects = [{ id: 'tulnakhel', build: 'tulnakhel', contact: false, params: {}, position: at(0, 0, 0) }];
const show = objects.map((o) => o.id);

const { steps, add } = stepsFor(LESSON, tables, old);
for (const { act, l, sign } of ACTS) add({ hello: HELLO, look: LOOK[l], say: SAY[sign] }[act], LENGTH[act], { show });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'UKG Maths "Greater than, less than, equal" as a little play on a plain page (app/src/builders/tulnakhel.js). Ten toy mangoes of one size stand in two towers, so more is seen as taller, with a big blue number over the left one and a purple number over the right. ' +
    'A green parrot who loves mangoes sits between them. "Look at 7 and 3." builds each tower at its number (later the mangoes hop from tower to tower, for 2 and 8 and then 5 and 5). ' +
    '"7 is greater than 3." turns his open beak to the bigger tower, and the sign rises from the beak, opens the same way and stands between the numbers with its word (GREATER, LESS, EQUAL) and the Hindi under it; the mangoes that have a partner in the other tower turn one soft green, and the extra ones shine. ' +
    'For 5 and 5 he cannot choose: he shuts his beak and smiles, and the two bars lie level. ' +
    'When each word is said, in each of the four languages, is in app/src/builders/tulnakhel-plan.js; words and page come from tools/build/comparenumbers.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
