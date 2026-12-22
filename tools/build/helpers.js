#!/usr/bin/env node
/**
 * Lay the "people who help us" lesson out in the town square.
 *
 *   node tools/build/helpers.js     rewrites app/lessons/evs-lkg-community-helpers.json
 *
 * The lesson is taught in the square of a small town (app/stages/townsquare.json),
 * where these people are met. "Hello kids!" first, with all six standing in the
 * square together. Then each of them alone in the middle, in the sun, with
 * their name in the air over them in solid letters and in Hindi, while the
 * voice says who they are and how they help us. The red post box stands
 * behind the postman, because that is how a child knows him. At the end all
 * six stand together again and the lesson says thank you.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every line after the greeting is the old
 * lesson's line, word for word, so it keeps the voice already recorded for it.
 * A clip is named after its step (evs-lkg-community-helpers-s03.mp3), so
 * adding or moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SQUARE_COLOURS, squarePlan } from '../../app/src/builders/square-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';
import { PEOPLE, people, rows } from '../lib/square.js';

const LESSON = 'evs-lkg-community-helpers';

/** The six helpers, in the order the lesson says them. */
const HELPERS = [
  { who: 'doctor', say: { en: 'This is a doctor. When we are ill, the doctor makes us well.', hi: 'यह डॉक्टर हैं। जब हम बीमार होते हैं, डॉक्टर हमें ठीक करते हैं।' } },
  { who: 'teacher', say: { en: 'This is a teacher. She teaches us.', hi: 'यह शिक्षिका हैं। वे हमें पढ़ाती हैं।' } },
  { who: 'police', say: { en: 'This is a police officer. The police keep us safe.', hi: 'यह पुलिस हैं। पुलिस हमारी रक्षा करती है।' } },
  { who: 'farmer', say: { en: 'This is a farmer. The farmer grows our food.', hi: 'यह किसान हैं। किसान हमारे लिए अनाज उगाते हैं।' } },
  { who: 'firefighter', say: { en: 'This is a firefighter. Firefighters put out fires.', hi: 'यह दमकलकर्मी हैं। वे आग बुझाते हैं।' } },
  { who: 'postman', say: { en: 'This is a postman. The postman brings our letters.', hi: 'यह डाकिया हैं। डाकिया हमारी चिट्ठियाँ लाते हैं।' } },
];

/** "Hello kids!": the title, and all six standing in the square together. */
const HELLO = {
  word: 'HELPERS',
  hindi: 'हमारे मददगार',
  say: {
    en: 'Hello kids! These are our community helpers. Every one of them helps us.',
    hi: 'नमस्ते बच्चो! ये हमारे मददगार हैं। ये सब हमारी मदद करते हैं।',
  },
};

/** The end: all six again, and thank you. */
const THANKS = {
  word: 'THANK YOU',
  hindi: 'धन्यवाद',
  say: { en: 'When they help us, we say — thank you!', hi: 'जब ये हमारी मदद करें, तो हम कहते हैं — धन्यवाद!' },
};

/** The post box that stands behind the postman: a little bigger than life, as he is. */
const POSTBOX = { model: 'realpostbox', x: 1.25, z: -3.7, face: -20 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 10500, person: 8000, thanks: 7500 };

/** Every person is placed twice (alone, and in the row of six) and a step shows six at most; the square needs twelve models. */
const BUDGET = {
  triangles: 420000,
  drawCalls: 190,
  distinctProps: 13,
  why:
    'Each of the six people is placed twice, alone in the middle and in the row of six, but a step shows six of them at most and usually one; ' +
    'the checker counts all twelve at once, and twice over because the square has sun shadows. ' +
    'Thirteen models stand round the square (five different houses, a yard wall, mango trees near and far, a palm, a snack cart, an auto, a hand pump and potted plants) ' +
    'where a place is allowed four: a town square whose houses are all one house is a film set, and the child can look all the way round. ' +
    'The houses are a few hundred to two thousand triangles each, and the thirteen together are under 6 MB.',
};

const plan = squarePlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan);
const person = people(library, plan);
const row = rows(library, plan);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const names = HELPERS.map((helper) => helper.who);
const together = row('row', names);
const title = sign('Hello', HELLO.word, HELLO.hindi, SQUARE_COLOURS.hello);
const thanks = sign('Thanks', THANKS.word, THANKS.hindi, SQUARE_COLOURS.thanks);
const objects = [...title, ...together];

// "Hello kids!": the title, and the six together.
step(HELLO.say, LENGTH.hello, { show: [...title, ...together].map((thing) => thing.id) });

for (const { who, say } of HELPERS) {
  const name = cap(who);
  const label = sign(name, PEOPLE[who].word, PEOPLE[who].hindi, SQUARE_COLOURS[who]);
  objects.push(...label, person(who, who));
  const show = [...label.map((thing) => thing.id), who];

  if (who === 'postman') {
    const size = library[POSTBOX.model];
    if (!size) throw new Error(`${POSTBOX.model} is not in the library`);
    objects.push({
      id: 'postbox', model: POSTBOX.model,
      position: at(POSTBOX.x, plan.stand.top, POSTBOX.z),
      rotation: `0 ${POSTBOX.face} 0`,
      scale: at(plan.grown, plan.grown, plan.grown),
      arrive: 'pop',
    });
    show.push('postbox');
  }

  // "This is a doctor.": the one person, and their name over them.
  step(say, LENGTH.person, { show });
}

// "Thank you!": the six together again.
objects.push(...thanks);
step(THANKS.say, LENGTH.thanks, { show: [...thanks, ...together].map((thing) => thing.id) });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'townsquare',
  notes:
    'The people who help us, met in the square of a small town. "Hello kids!" first, with all six standing in the square together. ' +
    'Then each alone in the middle with their name in the air over them in solid letters and in Hindi (DOCTOR, TEACHER, POLICE, FARMER, FIREFIGHTER, POSTMAN) ' +
    'while the voice says who they are and how they help us; the red post box stands behind the postman. At the end all six stand together and the lesson says thank you. ' +
    'Words and layout both come from tools/build/helpers.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
