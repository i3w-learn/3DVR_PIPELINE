#!/usr/bin/env node
/**
 * Lay the describing words lesson out as a little play on a plain page.
 *
 *   node tools/build/describingwords.js    writes app/stages/visheshanmanch.json
 *                                       and app/lessons/eng-ukg-describing-words.json
 *
 * "Describing words tell us how something looks or feels." So each word is
 * SEEN or FELT, never only named: one smiling girl on a low round stand, close
 * to the child, and nine things (app/src/builders/describeplay.js):
 *
 *   1 hello   she waves; the nine things peep up in small
 *   2 BIG     the elephant walks in, twice as high as she is; arms wide
 *   3 SMALL   a mouse by his foot, then on a stool near the child; she pinches
 *   4 TALL    the giraffe's neck goes up and up; on tiptoe she reaches its knee
 *   5 RED     an apple rubbed till it shines; the round of light turns red
 *   6 HOT     she touches the tea, snatches her hand away, blows: foo
 *   7 COLD    an ice cream, frost, a slow drip; she hugs herself and shivers
 *   8 SOFT    a pillow pressed deep puffs back; her cheek goes down on it
 *   9 HARD    she knocks on a stone; a ball bounces off it
 *  10 HAPPY   she jumps and twirls, hearts rise
 *  11 all     each does its showing as it is said, and its word joins the wall
 *
 * What is said is what the lesson has always said, in the same order, so the
 * clips recorded for it still belong to it. The single words ("Big!") land when
 * the voice says them: `WORDS`, `HELLO` and `ROLL` below are the seconds
 * measured from the clips, one row for each language. Record a clip again and
 * its row here must be measured again.
 *
 * (The lesson used to be a walk through a zoo; that place,
 * app/stages/chidiyaghar.json, is kept but no longer used by it.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-describing-words';
const STAGE = 'visheshanmanch';
/** The top of the stand: feet on it are above the bar of words on a teacher's flat screen. */
const STAND = 0.5;

/** Steps 2 to 10: the second at which the word is said by itself. */
const WORDS = {
  en: [1.97, 1.95, 2.05, 2.12, 1.86, 2.22, 1.92, 2.2, 1.86],
  hi: [1.88, 2.4, 1.7, 1.83, 2.37, 1.7, 1.62, 1.85, 2.16],
  mr: [1.12, 2.0, 2.5, 2.26, 1.82, 2.27, 2.24, 1.35, 2.37],
  or: [1.39, 1.44, 1.77, 1.49, 1.38, 2.9, 2.26, 1.49, 1.66],
};
/** Step 1: "describing words", then "let's look!". */
const HELLO = { en: [1.28, 4.75], hi: [1.43, 6.67], mr: [1.62, 6.8], or: [2.1, 7.73] };
/** Step 11: the nine words, then "These are describing words!". */
const ROLL = {
  en: [0.4, 1.0, 1.75, 2.16, 2.76, 3.26, 3.75, 4.38, 4.95, 6.0],
  hi: [0.3, 0.96, 1.69, 2.47, 3.07, 3.82, 4.44, 5.17, 6.04, 6.69],
  mr: [0.21, 1.05, 1.78, 2.63, 3.14, 3.87, 4.54, 5.31, 6.46, 7.42],
  or: [0.32, 1.05, 1.55, 2.14, 2.82, 3.74, 4.49, 5.36, 6.0, 7.15],
};
const rows = (all) => Object.entries(all).map(([lang, list]) => `${lang}:${list.join(' ')}`).join(';');

const STEPS = [
  ['hello', 9000, 'Hello kids! Describing words tell us how something looks or feels. Let\'s look!', 'नमस्ते बच्चो! विशेषण शब्द बताते हैं कि कोई चीज़ कैसी दिखती है या कैसी लगती है। चलो देखें!'],
  ['big', 10000, 'The elephant is big. Big!', 'हाथी बड़ा है। बड़ा!'],
  ['small', 8000, 'The mouse is small. Small!', 'चूहा छोटा है। छोटा!'],
  ['tall', 8500, 'The giraffe is tall. Tall!', 'जिराफ़ लंबा है। लंबा!'],
  ['red', 7500, 'The apple is red. Red!', 'सेब लाल है। लाल!'],
  ['hot', 8000, 'The tea is hot. Hot!', 'चाय गरम है। गरम!'],
  ['cold', 8000, 'The ice cream is cold. Cold!', 'आइसक्रीम ठंडी है। ठंडी!'],
  ['soft', 8000, 'The pillow is soft. Soft!', 'तकिया नरम है। नरम!'],
  ['hard', 8000, 'The stone is hard. Hard!', 'पत्थर कठोर है। कठोर!'],
  ['happy', 8000, 'The girl is happy. Happy!', 'लड़की खुश है। खुश!'],
  ['all', 12000, 'Big, small, tall, red, hot, cold, soft, hard, happy. These are describing words!', 'बड़ा, छोटा, लंबा, लाल, गरम, ठंडा, नरम, कठोर, खुश। ये विशेषण शब्द हैं!'],
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the describing words are played on: one calm colour all round, overhead and underfoot, and nothing in it. The lesson stands one low round stand in front of the child, with a girl on it, ' +
    'warms the page to a soft orange for HOT and cools it to a pale blue for COLD. ' +
    'Drawn by app/src/builders/studio.js; the play is app/src/builders/describeplay.js. WRITTEN BY tools/build/describingwords.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for the shine on the apple and the letters; a bright sky washes the colours out.' },
  sun: { position: '-4.2 7.5 6.5', color: '#fff4e2', intensity: 1.3, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each body throws a short shadow back across the stand.' },
  light: { sky: '#fffaf2', ground: '#efe3d6', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5.5, mapSize: 3072, centre: '0 0.5 -2.7', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#e8e6f9', shade: '#6a5a8a', strength: 0 } },
  ],
};

/* ---------------------------------------------------------- the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'describePlay', build: 'describeplay', contact: false,
  params: { acts: STEPS.map(([act]) => act).join(' '), stand: STAND, words: rows(WORDS), hello: rows(HELLO), roll: rows(ROLL) },
  position: at(0, STAND, 0),
};
for (const [, length, en, hi] of STEPS) step({ en, hi }, length, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Describing words as a little play on a plain page (app/src/builders/describeplay.js): a smiling girl on one low stand close to the child shows every word with her body. ' +
    'The BIG elephant walks in and she opens her arms wide; a SMALL mouse by his foot hops onto a stool near the child and she pinches her fingers; the TALL giraffe\'s neck goes up past the word and on tiptoe she reaches its knee; ' +
    'she rubs a RED apple and the round of light turns red; she touches HOT tea, snatches her hand away and blows; by a COLD ice cream with a slow drip she hugs herself and shivers; a SOFT pillow is pressed deep and puffs back; ' +
    'she knocks on a HARD stone and a ball bounces off it; and she is HAPPY: she jumps and twirls. Last, all nine do their showing as each is said and nine words make a wall. ' +
    'Each solid word lands as the voice says it by itself, with its Hindi on a card under it; the seconds are measured from each language\'s clip. ' +
    'The words are what the lesson has always said, so the clips are the old ones. Words, seconds and place come from tools/build/describingwords.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
