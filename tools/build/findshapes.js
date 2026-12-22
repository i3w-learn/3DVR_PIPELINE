#!/usr/bin/env node
/**
 * Write the steps of the "find the shapes" game.
 *
 *   npm run content:findshapes   rewrites app/lessons/eng-nur-find-shapes.json
 *
 * Five shapes are hidden about the classroom (on the shelf, on the cupboard,
 * on the table, on the floor) and the child touches the one asked for. The
 * room is the school's own classroom and is not ours to change, and the
 * shapes stay where the lesson file already hides them: this tool writes only
 * the words. It adds the greeting every lesson now opens with ("Hello kids!"),
 * with nothing to touch yet, and then asks for the five shapes in the old order.
 *
 * The words are written HERE in English and Hindi; Marathi and Odia come from
 * raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-find-shapes';

const HELLO = {
  en: 'Hello kids! Shapes are hiding in the room. Let us find them.',
  hi: 'नमस्ते बच्चो! कमरे में आकार छिपे हैं। चलो, उन्हें ढूँढ़ें।',
};

/** The shapes in the order they are asked for; `id` is the hidden shape's id in the lesson file. */
const ASKED = [
  { id: 'circle', en: 'A circle is hiding in the room. Find it and touch it.', hi: 'कमरे में गोला कहाँ छिपा है? उसे ढूँढ़ो और छुओ।' },
  { id: 'square', en: 'A square is hiding in the room. Find it and touch it.', hi: 'कमरे में वर्ग कहाँ छिपा है? उसे ढूँढ़ो और छुओ।' },
  { id: 'triangle', en: 'A triangle is hiding in the room. Find it and touch it.', hi: 'कमरे में त्रिभुज कहाँ छिपा है? उसे ढूँढ़ो और छुओ।' },
  { id: 'star', en: 'A star is hiding in the room. Find it and touch it.', hi: 'कमरे में तारा कहाँ छिपा है? उसे ढूँढ़ो और छुओ।' },
  { id: 'rectangle', en: 'A rectangle is hiding in the room. Find it and touch it.', hi: 'कमरे में आयत कहाँ छिपा है? उसे ढूँढ़ो और छुओ।' },
];

/** How long each step stays, in milliseconds: the greeting, then time to look round the room. */
const LENGTH = { hello: 9000, find: 14000 };

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

for (const { id } of ASKED) {
  if (!old.objects.some((shape) => shape.id === id)) throw new Error(`no ${id} is hidden in the lesson`);
}

const { steps, add: step } = stepsFor(LESSON, tables, old);
step(HELLO, LENGTH.hello, {});
for (const { id, en, hi } of ASKED) step({ en, hi }, LENGTH.find, { answer: id });

const lesson = {
  ...old,
  notes:
    'Five shapes hidden about the classroom, one asked for at a time, after "Hello kids!". The words say "in the room", so this one stays in the classroom and not in shape land. ' +
    'Each shape is the colour it has in the shapes lesson (app/src/builders/shape-plan.js), so the red circle on the board is the red circle on the table. ' +
    'The steps are written by `npm run content:findshapes` (tools/build/findshapes.js); the shapes stay where this file hides them.',
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps`);
