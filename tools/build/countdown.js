#!/usr/bin/env node
/**
 * Count up to ten, then back from ten to zero, with a toy rocket that flies at
 * zero, and learn that zero means nothing.
 *
 *   node tools/build/countdown.js    rewrites app/stages/launchsite.json
 *                                    and app/lessons/math-lkg-countdown-zero.json
 *
 * The place is one plain page of pale blue with nothing in it. (It was a
 * realistic launch site with offices, palms and a fence: the numbers were a
 * fifteenth of the picture and the buildings pulled the eye.)
 *
 * The lesson is one thing, `countdownplay` (app/src/builders/countdownplay.js):
 * a low stand close to the child with ten big numbers in one row and one long
 * arrow along its front; the number being said, very big, on the left; and a
 * small hand-made rocket with its pad and tower on the right. Counting up, the
 * arrow is green and grows from left to right; counting back it is orange and
 * grows from right to left, so the child sees which way each count goes (asked
 * for on 22 December 2026). Then two more ways of seeing zero: three mangoes
 * leave a basket one by one, and two birds leave their nest.
 *
 * The sheet asked for: LKG Maths "Counting backwards 10 to 1" and "Concept of zero".
 *
 * All the seconds below were measured on the clips, for each of the four
 * languages (bursts of the voice, and a picture of its sound). If a recorded
 * line runs slower or faster, change the seconds, not the words. Two clips
 * leave words out: the Marathi clip of the birds ends before "zero birds, the
 * nest is empty", and the Hindi "four" is run together with "five"; there the
 * play goes on at an even pace.
 *
 * Three of the clips were not recorded for this lesson but cut from clips that
 * were, on 22 December 2026, when there was no voice engine to hand: the count
 * up is the end of math-ukg-tens-ones-s02 ("…let us count them: one, two, …
 * ten!"), and "Hello kids! The rocket is ready to fly." and "Let us count back
 * from ten!" are the two halves of this lesson's old first line. The count up
 * was also brought to one pace in the four languages (English and Hindi a
 * tenth slower, Marathi and Odia a tenth faster). raw/audio/<lang>.json says
 * so for each.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-lkg-countdown-zero';
const STAGE = 'launchsite';
const PAGE = '#cfe7f8';

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the countdown is taught on: one calm pale blue all round, overhead and underfoot, and nothing in it. The stand, the numbers and the toy rocket are drawn by app/src/builders/countdownplay.js. ' +
    'WRITTEN BY tools/build/countdown.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for a little shine on the numbers and the rocket; a bright sky washes their colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff6e8', intensity: 1.25, _comment: 'To the child\'s left, in front of the stand and above it: everything is in the light, and shadows fall short, back and to the right.' },
  light: { sky: '#fffdf6', ground: '#f0e6d8', intensity: 0.85 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0.6 -2.3', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3f6a8a', strength: 0, floor: 0.1 } },
  ],
};

/* ------------------------------------------------------ the lesson -- */

const each = (en, hi, mr, or) => ({ en, hi, mr, or });

/**
 * The steps: what is said, how long the step stays up (milliseconds; never
 * made shorter than it was), what is acted, and the second of each word in
 * each language.
 */
const STEPS = [
  { // the rocket; "ready"
    say: { en: 'Hello kids! The rocket is ready to fly.', hi: 'नमस्ते बच्चो! रॉकेट उड़ने के लिए तैयार है।' }, length: 6000, act: 'hello',
    at: each([1.68, 2.23], [1.65, 2.77], [1.35, 2.77], [1.9, 3.0]),
  },
  { // one … ten
    say: { en: 'One, two, three, four, five, six, seven, eight, nine, ten!', hi: 'एक, दो, तीन, चार, पाँच, छह, सात, आठ, नौ, दस!' }, length: 8500, act: 'up',
    at: each(
      [0.28, 0.93, 1.42, 2.05, 2.6, 3.2, 3.55, 4.35, 4.8, 5.32], [0.26, 0.71, 1.45, 1.92, 2.54, 3.32, 3.92, 4.64, 5.2, 5.6],
      [0.2, 0.75, 1.5, 1.98, 2.7, 3.23, 3.95, 4.5, 5.05, 5.5], [0.2, 0.65, 1.2, 1.82, 2.38, 3.1, 3.67, 4.5, 4.92, 5.33],
    ),
  },
  { // the arrow turns; "ten"
    say: { en: 'Let us count back from ten!', hi: 'चलो दस से उल्टी गिनती गिनें!' }, length: 5500, act: 'back',
    at: each([0.57, 1.2], [0.4, 0.62], [0.5, 0.95], [0.4, 0.65]),
  },
  {
    say: { en: 'Ten. Nine. Eight.', hi: 'दस। नौ। आठ।' }, length: 5500, act: 'count', numbers: [10, 9, 8],
    at: each([0.5, 0.95, 1.52], [0.32, 0.82, 1.93], [0.3, 1.43, 2.0], [0.33, 1.0, 1.52]),
  },
  {
    say: { en: 'Seven. Six. Five. Four.', hi: 'सात। छह। पाँच। चार।' }, length: 6000, act: 'count', numbers: [7, 6, 5, 4],
    at: each([0.5, 1.15, 1.65, 2.3], [0.3, 1.15, 1.8, 2.15], [0.33, 1.27, 2.15, 2.88], [0.33, 1.25, 1.68, 2.15]),
  },
  {
    say: { en: 'Three. Two. One.', hi: 'तीन। दो। एक।' }, length: 6500, act: 'count', numbers: [3, 2, 1],
    at: each([0.45, 1.1, 1.5], [0.3, 0.93, 1.38], [0.3, 1.3, 2.02], [0.33, 0.72, 1.25]),
  },
  { // "zero"; "blast off" (the others say "rocket"); "up"
    say: { en: 'Zero! Blast off! Up goes the rocket!', hi: 'शून्य! रॉकेट ऊपर उड़ चला!' }, length: 12000, act: 'blast',
    at: each([0.45, 1.23, 2.45], [0.3, 1.25, 1.95], [0.27, 1.3, 1.95], [0.33, 1.0, 1.75]),
  },
  { // "gone up"; "now … here"; "zero rockets"; "zero means nothing"
    say: { en: 'Where is the rocket? It has gone up into the sky. Now there are zero rockets here. Zero means nothing.', hi: 'रॉकेट कहाँ है? वह आसमान में उड़ गया। अब यहाँ शून्य रॉकेट हैं। शून्य का मतलब है कुछ नहीं।' }, length: 11000, act: 'gone',
    at: each([1.75, 3.48, 3.95, 5.53], [1.7, 3.55, 3.95, 5.65], [1.85, 3.9, 4.45, 6.72], [1.98, 3.95, 4.5, 6.12]),
  },
  { // the basket; one, two, three
    say: { en: 'Here is a basket with three mangoes. One, two, three.', hi: 'यह टोकरी है, इसमें तीन आम हैं। एक, दो, तीन।' }, length: 9000, act: 'mangoes3',
    at: each([0.72, 3.12, 3.7, 4.1], [0.72, 3.33, 3.75, 4.1], [0.68, 3.95, 4.75, 5.4], [0.68, 3.12, 3.6, 4.22]),
  },
  { // two, one, zero; "empty"
    say: { en: 'Let us take them out. Two. One. Zero! The basket is empty.', hi: 'चलो इन्हें बाहर निकालें। दो। एक। शून्य! टोकरी खाली है।' }, length: 10000, act: 'takeout',
    at: each([2.07, 2.38, 3.1, 4.5], [2.69, 2.98, 3.4, 4.75], [4.0, 5.3, 5.72, 7.55], [2.97, 3.43, 3.8, 4.5]),
  },
  { // two birds; one flies; the other flies; zero; "empty"
    say: { en: 'Two birds sit in the nest. One flies away. The other flies away. Zero birds! The nest is empty.', hi: 'घोंसले में दो चिड़ियाँ बैठी हैं। एक उड़ गई। दूसरी भी उड़ गई। शून्य चिड़ियाँ! घोंसला खाली है।' }, length: 10000, act: 'nest2',
    at: each([0.47, 2.65, 4.05, 5.1, 6.5], [1.25, 2.85, 4.3, 5.28, 7.05], [0.5, 2.95, 5.2, 6.3, 7.4], [1.35, 3.5, 5.05, 6.42, 7.95]),
  },
  { // "we counted back"; "zero means nothing" (the row takes that long to go)
    say: { en: 'Well done, kids! We counted back from ten to zero. Zero means nothing!', hi: 'शाबाश बच्चो! हमने दस से शून्य तक उल्टी गिनती गिनी। शून्य का मतलब है कुछ नहीं!' }, length: 10000, act: 'bye',
    at: each([1.85, 5.55], [2.15, 6.3], [2.0, 6.25], [1.65, 4.85]),
  },
];

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const PLAY = 'countPlay';
for (const one of STEPS) step(one.say, one.length, { show: [PLAY] });

const plan = { steps: STEPS.map(({ act, at, numbers }) => ({ act, at, ...(numbers ? { numbers } : {}) })) };
const objects = [{ id: PLAY, build: 'countdownplay', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0.6 -2.2' }];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Counting up to ten, back from ten, and zero, on a plain page (app/stages/launchsite.json). One low stand close to the child: ten big numbers in a row, a place left for zero, and one long arrow along the front; the number being said stands very big on the left with its Hindi name; a small toy rocket stands on the right (app/src/builders/countdownplay.js). ' +
    'The count up comes first, in one step (asked for on 22 December 2026): each number comes up big and takes its place in the row, and a green arrow grows from left to right. "Let us count back from ten!": the arrow turns round. ' +
    'Then the count back in three steps (10 9 8; 7 6 5 4; 3 2 1): each number hops in the row as it is said and leaves when the next one is, and an orange arrow grows from right to left, to zero. At "Zero! Blast off!" the rocket lights, smokes and climbs until it is gone; the next step shows the empty pad: zero rockets. ' +
    'Then zero close by: three mangoes counted in a basket and taken out one by one, two birds that fly from their nest. The last step counts back once more, ten to zero, and the rocket flies. ' +
    'Covers the sheet\'s LKG Maths "Counting backwards 10 to 1" and "Concept of zero". Words and times come from tools/build/countdown.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.reduce((sum, s) => sum + s.duration, 0) / 1000} s); app/stages/${STAGE}.json`);
