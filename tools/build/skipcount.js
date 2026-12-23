#!/usr/bin/env node
/**
 * Lay the skip-counting lesson out on a plain page, and write its place.
 *
 *   node tools/build/skipcount.js   writes app/stages/skipmanch.json
 *                                   and app/lessons/math-ukg-skip-counting.json
 *
 * The place (app/stages/skipmanch.json): one calm colour all round and
 * nothing in it. It was a cobbler's square with houses, an umbrella, a cycle
 * and a tree (app/stages/mochichowk.json, kept, no longer used): the chappals
 * were a thirtieth of the picture and the jump over the numbers was never
 * seen.
 *
 * The lesson is one thing, `skipplay` (app/src/builders/skipplay.js): a low
 * stand of two steps close to the child, a smiling child, a board, a track of
 * numbers with a frog on it, and one big numeral.
 *
 *   in twos   a pair of chappals for each number:   2, 4, 6 … 20
 *   in fives  a painted hand for each number:       5, 10, 15 … 50
 *   in tens   a ten-rupee note for each number:     10, 20, 30 … 100
 *
 * In every number's step the group flies from the child's hand and lands on
 * the board in the moment the frog lands on its number, over the ones it has
 * skipped, and the numeral changes. Each part has its own soft page colour.
 * Each opens by saying what one group is and closes by saying the whole run,
 * which lights the groups and sends the frog along again in time.
 *
 * The lesson's words are the ones it always had, so every line keeps the clip
 * it was recorded with. The clips of the numbers say "Now say, eight.": the
 * landing waits for the number itself. All the seconds below were measured on
 * the clips, for each of the four languages (ffmpeg, silences of the voice
 * with the hum below 450 Hz taken off).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-ukg-skip-counting';
const STAGE = 'skipmanch';

/** The page of each part. */
const PAGES = { twos: '#fff0d4', fives: '#deedfb', tens: '#e2f3df' };

/** The numbers, in each language's words. */
const WORDS = {
  2: ['Two', 'दो'], 4: ['Four', 'चार'], 6: ['Six', 'छह'], 8: ['Eight', 'आठ'], 10: ['Ten', 'दस'],
  12: ['Twelve', 'बारह'], 14: ['Fourteen', 'चौदह'], 16: ['Sixteen', 'सोलह'], 18: ['Eighteen', 'अठारह'], 20: ['Twenty', 'बीस'],
  5: ['Five', 'पाँच'], 15: ['Fifteen', 'पंद्रह'], 25: ['Twenty-five', 'पच्चीस'], 30: ['Thirty', 'तीस'], 35: ['Thirty-five', 'पैंतीस'],
  40: ['Forty', 'चालीस'], 45: ['Forty-five', 'पैंतालीस'], 50: ['Fifty', 'पचास'], 60: ['Sixty', 'साठ'], 70: ['Seventy', 'सत्तर'],
  80: ['Eighty', 'अस्सी'], 90: ['Ninety', 'नब्बे'], 100: ['One hundred', 'सौ'],
};
const said = (n) => ({ en: `${WORDS[n][0]}.`, hi: `${WORDS[n][1]}।` });

const HELLO = { en: 'Hello kids! Today we will skip count. We jump over numbers, and count in twos, fives and tens!', hi: 'नमस्ते बच्चो! आज हम छलांग लगाकर गिनेंगे। हम दो-दो, पाँच-पाँच और दस-दस करके गिनेंगे!' };
const BYE = { en: 'Well done, kids! We counted in twos, in fives and in tens.', hi: 'शाबाश बच्चो! हमने दो-दो, पाँच-पाँच और दस-दस करके गिना।' };

const LANGS = ['en', 'hi', 'mr', 'or'];
const each = (en, hi, mr, or) => ({ en, hi, mr, or });

/** "Today", "we jump", "twos", "fives", "tens". */
const HELLO_AT = each([1.5, 3.31, 5.47, 5.96, 6.68], [1.6, 2.2, 4.1, 5.11, 6.37], [1.71, 2.45, 4.44, 5.51, 6.81], [2.34, 2.9, 4.95, 5.82, 7.02]);
/** "Twos", "fives", "tens", and when all is said. */
const BYE_AT = each([3.15, 3.97, 4.79, 5.45], [2.2, 3.2, 4.45, 5.75], [2.18, 3.07, 4.35, 5.6], [2.28, 3.13, 4.45, 5.95]);

/**
 * The three runs. `intro`: the group is named, one of it, how many it is,
 * "let us count". `land`: for each number, the second it is said, in each
 * language. `run`: the ten numbers said in one breath, then the total. (The
 * English clip of the fives leaves "forty" out: the frog goes over 40 in the
 * breath between thirty-five and forty-five.)
 */
const RUNS = [
  {
    key: 'twos', by: 2,
    intro: { en: 'Look, chappals! One pair has two chappals. Let us count in twos.', hi: 'देखो, चप्पलें! एक जोड़ी में दो चप्पलें होती हैं। चलो दो-दो करके गिनें।' },
    introAt: each([0.94, 1.9, 2.88, 4.09], [0.96, 1.78, 2.9, 4.29], [0.92, 1.52, 2.52, 4.15], [1.04, 1.63, 2.87, 4.52]),
    land: [[1.74, 1.32, 1.33, 1.32], [1.39, 1.23, 1.22, 1.3], [1.38, 1.65, 1.35, 1.46], [1.4, 1.55, 1.09, 1.15], [1.26, 1.05, 1.42, 1.26],
      [1.26, 1.09, 1.17, 1.31], [1.1, 1.25, 1.37, 1.17], [1.06, 1.0, 1.07, 1.15], [1.18, 0.85, 1.18, 1.24], [1.22, 1.02, 1.25, 1.36]],
    recap: { en: 'Two, four, six, eight, ten, twelve, fourteen, sixteen, eighteen, twenty! Twenty chappals.', hi: 'दो, चार, छह, आठ, दस, बारह, चौदह, सोलह, अठारह, बीस! बीस चप्पलें।' },
    run: each(
      [0.5, 0.85, 1.36, 2.06, 2.47, 3.1, 3.72, 4.46, 5.21, 5.93, 6.7], [0.35, 0.88, 1.46, 2.03, 2.67, 3.2, 3.92, 4.54, 5.27, 6.08, 6.81],
      [0.35, 1.0, 1.59, 2.4, 3.18, 4.1, 4.94, 5.77, 6.73, 7.49, 8.3], [0.44, 1.15, 1.66, 2.3, 2.6, 3.09, 3.93, 4.73, 5.42, 6.16, 6.93]),
  },
  {
    key: 'fives', by: 5,
    intro: { en: 'Now look at the wall. Each handprint has five fingers. Let us count in fives.', hi: 'अब दीवार देखो। हर हाथ के छापे में पाँच उँगलियाँ हैं। चलो पाँच-पाँच करके गिनें।' },
    introAt: each([1.1, 2.24, 3.35, 4.84], [1.1, 1.84, 3.4, 5.37], [1.1, 2.23, 3.76, 5.46], [1.1, 2.06, 3.78, 5.86]),
    land: [[2.23, 1.69, 1.14, 1.32], [1.3, 1.11, 1.65, 1.3], [1.42, 1.33, 1.31, 1.32], [1.79, 1.46, 1.27, 1.34], [1.23, 1.09, 1.25, 1.1],
      [1.29, 1.04, 1.35, 1.3], [1.28, 1.36, 1.31, 1.24], [1.31, 1.0, 1.16, 1.26], [1.2, 0.99, 1.44, 1.29], [1.21, 1.06, 1.33, 1.22]],
    recap: { en: 'Five, ten, fifteen, twenty, twenty-five, thirty, thirty-five, forty, forty-five, fifty! Fifty fingers.', hi: 'पाँच, दस, पंद्रह, बीस, पच्चीस, तीस, पैंतीस, चालीस, पैंतालीस, पचास! पचास उँगलियाँ।' },
    run: each(
      [0.46, 1.03, 1.45, 2.17, 2.82, 3.88, 4.26, 4.8, 5.2, 5.88, 6.5], [0.31, 0.99, 1.47, 1.93, 2.4, 3.2, 3.76, 5.32, 6.14, 7.05, 7.84],
      [0.33, 1.08, 1.77, 2.65, 3.45, 4.5, 5.33, 6.28, 7.12, 8.26, 9.25], [0.34, 1.12, 1.6, 2.29, 2.76, 3.76, 4.5, 5.79, 6.69, 7.77, 8.72]),
  },
  {
    key: 'tens', by: 10,
    intro: { en: 'Here are ten rupee notes. Each note is ten rupees. Let us count in tens.', hi: 'ये दस रुपये के नोट हैं। हर नोट दस रुपये का है। चलो दस-दस करके गिनें।' },
    introAt: each([0.95, 2.64, 3.5, 4.75], [0.95, 3.2, 3.76, 5.7], [0.95, 2.95, 4.39, 6.25], [0.95, 3.4, 5.0, 6.78]),
    land: [[1.28, 1.07, 1.29, 1.26], [2.15, 1.41, 1.31, 2.04], [1.27, 1.51, 1.21, 1.32], [1.2, 1.08, 1.35, 1.24], [1.17, 1.24, 1.21, 1.34],
      [1.2, 1.04, 1.09, 1.18], [1.21, 0.99, 1.07, 1.2], [1.32, 1.03, 1.26, 1.19], [1.1, 1.04, 1.2, 1.24], [0.6, 1.0, 1.16, 1.2]],
    recap: { en: 'Ten, twenty, thirty, forty, fifty, sixty, seventy, eighty, ninety, one hundred! One hundred rupees.', hi: 'दस, बीस, तीस, चालीस, पचास, साठ, सत्तर, अस्सी, नब्बे, सौ! सौ रुपये।' },
    run: each(
      [0.46, 1.03, 1.66, 2.22, 2.87, 3.37, 3.99, 4.71, 5.38, 6.13, 7.2], [0.33, 0.97, 1.69, 2.28, 3.03, 3.54, 4.56, 5.43, 6.07, 6.69, 7.0],
      [0.3, 1.07, 1.86, 2.79, 3.67, 4.44, 5.24, 6.27, 7.05, 7.93, 8.71], [0.38, 0.98, 1.52, 2.4, 3.25, 4.1, 5.15, 6.24, 6.95, 7.73, 8.1]),
  },
];

/** How long a step is, in milliseconds, if the lesson was not there yet; `stepsFor` never makes one shorter than it was. */
const LENGTH = { hello: 10500, intro: 8500, count: 3500, recap: 10500, bye: 8000 };

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page skip counting is taught on: one calm colour all round, overhead and underfoot, and nothing in it. The lesson stands one low wide stand of two steps in front of the child and gives each of its three parts its own colour of page ' +
    '(warm cream for the chappals, pale blue for the hands, pale green for the notes); both are drawn by app/src/builders/skipplay.js. WRITTEN BY tools/build/skipcount.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for a little shine on the numeral and the round heads; a bright sky washes their colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff6e8', intensity: 1.25, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and shadows fall short, back and to the right.' },
  light: { sky: '#fffdf6', ground: '#f7e8d4', intensity: 0.85 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0.6 -2.3', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGES.twos, shade: '#8a6a3a', strength: 0, floor: 0.1 } },
  ],
};

/* ---------------------------------------------------------- the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const PLAY = 'skipPlay';
const acts = [];
const add = (say, length, act) => { step(say, length, { show: [PLAY] }); acts.push(act); };

add(HELLO, LENGTH.hello, { act: 'hello', page: 'twos', at: HELLO_AT });
for (const run of RUNS) {
  const page = run.key, part = run.key;
  add(run.intro, LENGTH.intro, { act: 'intro', page, part, at: run.introAt });
  run.land.forEach((row, i) => add(said(run.by * (i + 1)), LENGTH.count, { act: 'count', page, part, i, at: Object.fromEntries(LANGS.map((l, k) => [l, [row[k]]])) }));
  add(run.recap, LENGTH.recap, { act: 'recap', page, part, at: run.run });
}
add(BYE, LENGTH.bye, { act: 'bye', page: 'twos', at: BYE_AT });

const plan = {
  pages: PAGES,
  title: 'छलांग वाली गिनती',
  words: Object.fromEntries(RUNS.map((r) => [r.key, r.land.map((_, i) => WORDS[r.by * (i + 1)][1])])),
  steps: acts,
};
const objects = [{ id: PLAY, build: 'skipplay', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0.55 -2.2' }];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Skip counting on a plain page (app/stages/skipmanch.json): one low stand of two steps, a smiling child on the left, a board in the middle, one big numeral on the right, and in front a track of numbers with a frog on it (app/src/builders/skipplay.js). ' +
    'Three runs, each on its own soft colour of page: in twos a pair of chappals is added for each number (2 … 20), in fives a painted handprint (5 … 50), in tens a ten-rupee note (10 … 100), in two rows of five. ' +
    'In each number\'s step the group flies from the child\'s hand and lands as the frog lands on the number, over the numbers it skips, and the numeral changes, all as the voice says the number. ' +
    'Each run opens with what one group is and closes with the whole run said in one breath: the groups light and the frog leaps along again in time, then the total stands big. The last step lights the three finished sets as they are named. ' +
    'Covers the sheet\'s UKG Maths "Skip counting". Words, times and pages come from tools/build/skipcount.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.reduce((s, x) => s + x.duration, 0) / 1000} s); app/stages/${STAGE}.json`);
