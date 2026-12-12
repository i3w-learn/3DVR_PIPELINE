#!/usr/bin/env node
/**
 * Write the steps of the "in front and behind" lesson.
 *
 *   node tools/build/behindfront.js     rewrites the steps of app/lessons/eng-ukg-behind-front.json
 *
 * A hen stands IN FRONT of a rock, and another hen BEHIND a rock, in the
 * school's own classroom. The room is not ours to change, and the hens and
 * the rocks stay exactly where the lesson file already has them: this tool
 * writes only the words (as tools/build/inonunder.js does for "in, on and
 * under"). It adds the greeting every lesson now opens with ("Hello kids!"),
 * and then says the five old sentences in the old order, each showing and
 * pointing at what it always did.
 *
 * The words are written HERE in English and Hindi; Marathi and Odia come from
 * raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-ukg-behind-front';

/** The greeting, over the first rock and hen: what the next sentence goes on to name. */
const HELLO = {
  en: 'Hello kids! Today we will learn in front and behind.',
  hi: 'नमस्ते बच्चो! आज हम आगे और पीछे सीखेंगे।',
  show: ['rockA', 'henA'],
};

/**
 * The old sentences, in the old order. `show` is what is in the room for the
 * step; `point` is what the step lights up (`highlight`) and what it is shown
 * against (`against`): ids of things the lesson file already places.
 */
const SAID = [
  { en: 'Here is a rock, and here is a hen.', hi: 'यह पत्थर है, और यह मुर्गी।', show: ['rockA', 'henA'], point: { highlight: 'rockA' }, length: 6500 },
  { en: 'The hen is in front of the rock.', hi: 'मुर्गी पत्थर के आगे है।', show: ['rockA', 'henA'], point: { highlight: 'henA', against: 'rockA' } },
  { en: 'Now look at this one.', hi: 'अब देखो।', show: ['rockB', 'henB'], point: { highlight: 'rockB' }, length: 6000 },
  { en: 'The hen is behind the rock.', hi: 'मुर्गी पत्थर के पीछे है।', show: ['rockB', 'henB'], point: { highlight: 'henB', against: 'rockB' } },
  { en: 'In front, and behind. Remember them.', hi: 'आगे और पीछे — याद रखो।', show: ['rockA', 'henA', 'rockB', 'henB'], point: {}, length: 8000 },
];

/** How long each step stays, in milliseconds. */
const LENGTH = { hello: 7000, one: 7000 };

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

for (const { show, point } of [{ show: HELLO.show, point: {} }, ...SAID]) {
  for (const id of [...show, ...Object.values(point)]) {
    if (!old.objects.some((object) => object.id === id)) throw new Error(`the lesson places nothing called ${id}`);
  }
}

const { steps, add: step } = stepsFor(LESSON, tables, old);
step({ en: HELLO.en, hi: HELLO.hi }, LENGTH.hello, { show: HELLO.show });
for (const { en, hi, show, point, length } of SAID) step({ en, hi }, length ?? LENGTH.one, { show, ...point });

const lesson = {
  ...old,
  notes:
    'In front and behind, in the school\'s own classroom: one hen in front of a rock, another hen behind a rock. "Hello kids!" first, then the five old sentences, each showing and lighting up what it always did. ' +
    'The room and the things in it are not changed: the steps are written by tools/build/behindfront.js, and everything else stays as this file has it.',
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps`);
