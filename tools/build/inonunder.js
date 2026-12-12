#!/usr/bin/env node
/**
 * Write the steps of the "in, on and under" lesson.
 *
 *   node tools/build/inonunder.js     rewrites the steps of app/lessons/eng-lkg-in-on-under.json
 *
 * A red ball is ON the table, a blue ball UNDER it and a yellow ball IN the
 * tub, in the school's own classroom. The room is not ours to change, and the
 * balls, the table and the tub stay exactly where the lesson file already has
 * them: this tool writes only the words (as tools/build/findshapes.js does
 * for the shapes game). It adds the greeting every lesson now opens with
 * ("Hello kids!"), and then says the four old sentences in the old order,
 * each pointing at what it always pointed at.
 *
 * The words are written HERE in English and Hindi; Marathi and Odia come from
 * raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-in-on-under';

const HELLO = {
  en: 'Hello kids! Today we will learn on, under and in.',
  hi: 'नमस्ते बच्चो! आज हम ऊपर, नीचे और अंदर सीखेंगे।',
};

/**
 * The old sentences, in the old order. `point` is what the step lights up
 * (`highlight`) and what it is shown against (`against`): ids of things the
 * lesson file already places.
 */
const SAID = [
  { en: 'The red ball is ON the table.', hi: 'लाल गेंद मेज़ के ऊपर है।', point: { highlight: 'on' } },
  { en: 'The blue ball is UNDER the table.', hi: 'नीली गेंद मेज़ के नीचे है।', point: { highlight: 'under', against: 'on' } },
  { en: 'The yellow ball is IN the tub.', hi: 'पीली गेंद टब के अंदर है।', point: { highlight: 'in', against: 'tub' } },
  { en: 'On. Under. In.', hi: 'ऊपर, नीचे, अंदर।', point: {}, length: 8000 },
];

/** How long each step stays, in milliseconds. */
const LENGTH = { hello: 7000, one: 7000 };

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

for (const { point } of SAID) {
  for (const id of Object.values(point)) {
    if (!old.objects.some((object) => object.id === id)) throw new Error(`the lesson places nothing called ${id}`);
  }
}

const { steps, add: step } = stepsFor(LESSON, tables, old);
step(HELLO, LENGTH.hello, {});
for (const { en, hi, point, length } of SAID) step({ en, hi }, length ?? LENGTH.one, point);

const lesson = {
  ...old,
  notes:
    'On, under and in, in the school\'s own classroom: a red ball on the table, a blue ball under it, a yellow ball in the tub. "Hello kids!" first, then the four old sentences, each lighting up its ball. ' +
    'The room and the things in it are not changed: the steps are written by tools/build/inonunder.js, and everything else stays as this file has it.',
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps`);
