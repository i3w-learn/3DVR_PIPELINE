#!/usr/bin/env node
/**
 * Lay the naming words lesson out as a small museum of names on a plain page.
 *
 *   node tools/build/namingwords.js    writes app/stages/namepage.json
 *                                      and app/lessons/eng-ukg-naming-words.json
 *
 * "Naming words are names of people, animals, places and things." The child
 * is to take away each name, and that names come in four kinds. So there is
 * one plain page, one low round stand with a round of light behind it, and
 * four shelves in four colours: people pink, animals orange, places green,
 * things blue. One thing at a time comes on to the stand, big, and does what
 * it does; as the voice says its kind the round takes the kind's colour and
 * the kind's tag lights; as she says its name the label springs up beside it;
 * and then a small copy of it hops on to its kind's shelf. At the end the
 * shelves are full, and each thing lights and hops as it is named.
 *
 * Everything seen is `namelife` (app/src/builders/namelife.js). What is
 * written here is the words, and WHEN each is said: a kind, a name and the
 * list at the end come at different seconds in the four languages.
 *
 * (The lesson used to stand on a railway platform: that stage and its
 * children, app/stages/railplatform.json and app/src/builders/wordfolk.js,
 * are still there and are no longer used by this lesson.)
 *
 * The words are what the lesson has always said, so the clips are the old
 * ones. Marathi and Odia come from raw/translations/. A clip is named after
 * its step (eng-ukg-naming-words-s04.mp3): moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-ukg-naming-words';
const STAGE = 'namepage';
const PAGE = '#fff7e8';

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    length: 9000,
    say: { en: 'Hello kids! Naming words are names of people, animals, places and things. Let\'s look!', hi: 'नमस्ते बच्चो! संज्ञा शब्द लोगों, जानवरों, जगहों और चीज़ों के नाम होते हैं। चलो देखें!' },
  },
  { length: 8000, hindi: 'शिक्षिका', say: { en: 'The teacher is a person. Teacher!', hi: 'शिक्षिका एक व्यक्ति है। शिक्षिका!' } },
  { length: 8000, hindi: 'डॉक्टर', say: { en: 'The doctor is a person. Doctor!', hi: 'डॉक्टर एक व्यक्ति है। डॉक्टर!' } },
  { length: 9500, hindi: 'गाय', sound: 'cowMoo', say: { en: 'The cow is an animal. Cow!', hi: 'गाय एक जानवर है। गाय!' } },
  { length: 8500, hindi: 'कुत्ता', sound: 'dogBark', say: { en: 'The dog is an animal. Dog!', hi: 'कुत्ता एक जानवर है। कुत्ता!' } },
  { length: 9500, hindi: 'विद्यालय', sound: 'schoolBell', say: { en: 'The school is a place. School!', hi: 'विद्यालय एक जगह है। विद्यालय!' } },
  { length: 8500, hindi: 'पार्क', say: { en: 'The park is a place. Park!', hi: 'पार्क एक जगह है। पार्क!' } },
  { length: 8000, hindi: 'बस्ता', say: { en: 'The bag is a thing. Bag!', hi: 'बस्ता एक चीज़ है। बस्ता!' } },
  { length: 8000, hindi: 'गेंद', say: { en: 'The ball is a thing. Ball!', hi: 'गेंद एक चीज़ है। गेंद!' } },
  {
    length: 12000,
    say: {
      en: 'Teacher, doctor, cow, dog, school, park, bag, ball. These are naming words!',
      hi: 'शिक्षिका, डॉक्टर, गाय, कुत्ता, विद्यालय, पार्क, बस्ता, गेंद। ये संज्ञा शब्द हैं!',
    },
  },
];

/* ----------------------------------------------- when each word is said -- */

/*
 * Read off the pauses and the loudness of the clips. Where a clip runs its
 * words together the second is a good guess (Odia's first line most of all).
 */

/** First step: when "people", "animals", "places", "things" are said; and when "naming words" is. */
const FIRST = { en: [2.9, 3.4, 4.15, 4.5], hi: [2.3, 2.8, 3.55, 4.15], mr: [2.35, 2.9, 3.78, 4.7], or: [3.65, 4.87, 5.52, 6.3] };
const TITLE_AT = { en: 1.6, hi: 1.45, mr: 1.7, or: 2.1 };
/** Steps 2 to 9: when the kind is said ("... a PERSON"), and when the name is called out ("Teacher!"). */
const KIND_AT = {
  en: [1.35, 1.3, 1.15, 1.1, 1.35, 1.3, 1.15, 1.25],
  hi: [1.4, 1.28, 1.4, 1.0, 1.4, 1.1, 0.9, 1.2],
  mr: [1.2, 0.85, 1.12, 1.2, 0.9, 0.9, 0.9, 0.95],
  or: [1.5, 1.0, 1.3, 1.15, 1.5, 1.5, 1.25, 1.2],
};
const NAME_AT = {
  en: [2.05, 1.95, 2.12, 2.0, 2.0, 2.0, 1.8, 1.95],
  hi: [2.67, 2.33, 2.34, 2.28, 2.44, 2.18, 1.95, 2.2],
  mr: [2.62, 1.5, 2.22, 2.62, 1.4, 2.8, 2.28, 2.34],
  or: [2.3, 2.2, 2.03, 2.04, 2.65, 3.05, 2.0, 1.87],
};
/** Last step: when each of the eight is named, and when "These are naming words!" begins. */
const LAST = {
  en: [0.45, 1.1, 1.75, 2.33, 2.92, 3.44, 3.85, 4.25],
  hi: [0.28, 1.2, 2.02, 2.66, 3.38, 4.37, 5.0, 5.6],
  mr: [0.2, 1.03, 1.96, 3.02, 3.8, 4.64, 5.38, 6.19],
  or: [0.44, 1.4, 2.33, 2.84, 3.52, 4.49, 5.22, 6.03],
};
const END = { en: 4.88, hi: 6.53, mr: 7.1, or: 6.93 };

/** When the cow moos, the dog barks and the bell rings: after the voice has done, in every language. */
const CALLS = { cow: 3.4, dog: 4.45, school: 4.1 };

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the naming words are taught on: one warm cream all round, overhead and underfoot (app/src/builders/studio.js), and nothing in it. ' +
    'The stand, the round of light, the four shelves, the eight things and their labels are the lesson\'s own (app/src/builders/namelife.js). ' +
    'WRITTEN BY tools/build/namingwords.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for a little shine; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff4e2', intensity: 1.35, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each thing throws a short shadow back and to the right.' },
  light: { sky: '#fffaf0', ground: '#f6e2c0', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0.6 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two and a half metres, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, radius: 45, floor: 16, shade: '#9a6a3a', strength: 0 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) step(each.say, each.length, { show: ['namePage', ...(each.sound ? [each.sound] : [])] });

const plan = {
  hindi: STEPS.filter((s) => s.hindi).map((s) => s.hindi), title: 'संज्ञा',
  lengths: steps.map((s) => s.duration / 1000),
  first: FIRST, titleAt: TITLE_AT, kinds: KIND_AT, names: NAME_AT, last: LAST, end: END, calls: CALLS,
};
/** Nothing to see: only a noise, at its second, where the thing stands. */
const noise = (id, sound, call) => ({ id, build: 'namelife', params: { call }, sound, position: '-0.2 1.2 -2.4', contact: false, castShadow: false });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Naming words, as a small museum on a plain page (app/stages/namepage.json, app/src/builders/namelife.js). Four kinds of names in four colours kept all through: a person pink, an animal orange, a place green, a thing blue. ' +
    '"Hello kids!": four big shelves come one by one as people, animals, places and things are said, with the soft shapes of what will stand on them, then go to the side. ' +
    'Then one thing at a time comes on to the stand and does what it does: the teacher writes A B C; the doctor listens to a teddy; the cow chews and moos; the dog trots in, wags and barks; the school rises and its bell rings; the park slides in, its swing swinging; the bag\'s flap lifts and a book looks out; the ball bounces in and rolls. ' +
    'At "...is a person" the round behind takes the kind\'s colour and the kind\'s tag lights; at "Teacher!" the label springs up beside it (the word in solid letters, its Hindi under it); then a small copy hops on to its kind\'s shelf. ' +
    'Last, the full shelves come back to the middle and each thing lights, hops and gets its name as it is named; at "These are naming words!" all eight names pop together. ' +
    'When each word is said was measured from the clips for each language. Words, seconds and the place come from tools/build/namingwords.js: change them there.',
  objects: [
    { id: 'namePage', build: 'namelife', params: { plan: JSON.stringify(plan) }, position: '0 0 0', contact: false },
    noise('cowMoo', 'cow.mp3', CALLS.cow),
    noise('dogBark', 'dog.mp3', CALLS.dog),
    noise('schoolBell', 'templebell.mp3', CALLS.school),
  ],
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${lesson.objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
