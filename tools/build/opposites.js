#!/usr/bin/env node
/**
 * Lay the "opposites" lesson out as a small play on a plain page.
 *
 *   node tools/build/opposites.js     writes app/stages/ultapage.json and
 *                                     app/lessons/math-lkg-opposites.json
 *
 * The lesson was first laid out on the park lawn (app/stages/sizepark.json,
 * still there for the lessons that use it): one thing at a time, so the two
 * halves of a pair were never seen together, and each pair was two different
 * things (an elephant and a rabbit, a train and an auto).
 *
 * An opposite is only seen when the two stand side by side and nothing else
 * about them differs. So here each pair is the SAME thing twice: a big
 * elephant and a small one, a long train and a short one, a full glass and an
 * empty one, a hot cup and a bowl of ice. The first word of every pair is
 * orange and its opposite purple. What is seen, and WHEN in each of the four
 * languages, is app/src/builders/ultakhel.js.
 *
 * The sentences are what the lesson has always said, word for word, so the
 * clips (math-lkg-opposites-s01.mp3 …) still belong to them. English and
 * Hindi are here (`say`); Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-lkg-opposites';
const STAGE = 'ultapage';
const PAGE = '#d8d2f6';

/** The words on the stand, as the voice says them in Hindi. */
const WORDS = [
  ['title', 'OPPOSITES', 'उल्टे शब्द'],
  ['big', 'BIG', 'बड़ा'], ['small', 'SMALL', 'छोटा'],
  ['long', 'LONG', 'लंबा'], ['short', 'SHORT', 'छोटा'],
  ['full', 'FULL', 'भरा'], ['empty', 'EMPTY', 'ख़ाली'],
  ['hot', 'HOT', 'गरम'], ['cold', 'COLD', 'ठंडा'],
];

const STEPS = [
  { act: 'hello', length: 6500, say: { en: 'Hello kids! Today we will learn opposites.', hi: 'नमस्ते बच्चो! आज हम उल्टे शब्द सीखेंगे।' } },
  { act: 'big', length: 6500, say: { en: 'This is big.', hi: 'यह बड़ा है।' } },
  { act: 'small', length: 7000, say: { en: 'And this is small — the opposite of big.', hi: 'और यह छोटा — बड़े का उल्टा।' } },
  { act: 'long', length: 6500, say: { en: 'This is long.', hi: 'यह लंबा है।' } },
  { act: 'short', length: 7000, say: { en: 'And this is short — the opposite of long.', hi: 'और यह छोटा — लंबे का उल्टा।' } },
  { act: 'full', length: 6500, say: { en: 'This is full.', hi: 'यह भरा है।' } },
  { act: 'empty', length: 7000, say: { en: 'And this is empty — the opposite of full.', hi: 'और यह ख़ाली — भरे का उल्टा।' } },
  { act: 'hot', length: 6500, say: { en: 'This is hot.', hi: 'यह गरम है।' } },
  { act: 'cold', length: 7000, say: { en: 'And this is cold — the opposite of hot.', hi: 'और यह ठंडा — गरम का उल्टा।' } },
  {
    act: 'bye', length: 12000,
    say: {
      en: 'Big and small. Long and short. Full and empty. Hot and cold. These are opposites.',
      hi: 'बड़ा और छोटा। लंबा और छोटा। भरा और ख़ाली। गरम और ठंडा। ये सब उल्टे शब्द हैं।',
    },
  },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the opposites lesson is played on: one calm pale lavender all round (app/src/builders/studio.js) and nothing in it. The lesson itself stands one low wide stand on it with a pale round of light behind, ' +
    'and brings out only the things of the step. The play is app/src/builders/ultakhel.js. WRITTEN BY tools/build/opposites.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Low: kept for a little shine on the glass; a bright sky washes the colours out.' },
  sun: { position: '-4 7.5 6', color: '#fff4e2', intensity: 1.3, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light and every shadow falls back and to the right.' },
  light: { sky: '#fffaf2', ground: '#e9e4f6', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: '0 0 -2.9', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within a few metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [{ build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#6a5f9a', strength: 0.25 } }],
};

const play = {
  id: 'ultaPlay', build: 'ultakhel', contact: false, position: '0 0 0',
  params: { acts: STEPS.map((s) => s.act).join(' '), words: WORDS.map((w) => w.join(':')).join('|') },
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, await loadTables(), old);
for (const s of STEPS) step(s.say, s.length, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  // The LKG opposites run on, one lesson into the next.
  next: 'math-lkg-same-different',
  notes:
    'Four pairs of opposites as a small play on a plain page (app/stages/ultapage.json). An opposite is only seen when the two stand side by side, so the first of a pair comes alone with its word, then moves left while its opposite comes in on the right, ' +
    'made the same way so that only the taught difference differs: the same elephant big and a quarter as tall; the same engine with five coaches and with one, their fronts in line; the same glass filled to the brim and with nothing in it; a steaming cup and a bowl of ice. ' +
    'One built girl acts every word with her body. As the voice says "the opposite of big" the two light in turn, in the order each language says them. The first word of every pair is orange and its opposite purple; each stands on the front of the stand under its own thing, English over Hindi. ' +
    'At the end the four pairs stand on two shelves and each half lights and hops as it is named. When each word is said in each language is `CUES` in app/src/builders/ultakhel.js. ' +
    'The sentences are the old ones, word for word, so the clips are too. Words and layout come from tools/build/opposites.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
