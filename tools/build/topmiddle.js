#!/usr/bin/env node
/**
 * Lay the "top, middle, bottom; before, after, between" lesson out as a small
 * play on a plain page.
 *
 *   node tools/build/topmiddle.js     writes app/stages/khaanapage.json and
 *                                     app/lessons/math-lkg-top-middle-bottom.json
 *
 * The lesson was first laid out on a river ghat (app/stages/ghat.json, kept
 * as it was): a bare rack with a thin black cat that never faced the class,
 * small shoes, and three grey boats far out on the water. Nothing acted but
 * a swelling of the thing named.
 *
 * Here one shoe rack fills the picture. A ginger cat jumps to its top shelf,
 * a girl puts the chappals on the middle one and the shoes on the bottom one,
 * and each shelf's board has the colour of its own word, which stands beside
 * it. Then three boats, alike in everything but the number on the sail, stop
 * in a row: 4, 5, 6. They come up on the water 4 first, so that four really is BEFORE five
 * and six AFTER it, in time as well as in the row. What is seen, and WHEN in
 * each of the four languages, is app/src/builders/khaanaplay.js.
 *
 * The sentences are what the lesson has always said, word for word, so the
 * clips (math-lkg-top-middle-bottom-s01.mp3 …) still belong to them. English
 * and Hindi are here (`say`); Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-lkg-top-middle-bottom';
const STAGE = 'khaanapage';
const PAGE = '#c9e4f6';

/** The words that are shown, as the voice says them in Hindi. */
const WORDS = [
  ['top', 'TOP', 'ऊपर'], ['middle', 'MIDDLE', 'बीच'], ['bottom', 'BOTTOM', 'नीचे'],
  ['before', 'BEFORE', 'पहले'], ['after', 'AFTER', 'बाद में'], ['between', 'BETWEEN', 'बीच में'],
];

const STEPS = [
  { act: 'hello', length: 8000, say: { en: 'Hello kids! Today we will learn top, middle and bottom.', hi: 'नमस्ते बच्चो! आज हम ऊपर, बीच और नीचे सीखेंगे।' } },
  { act: 'top', length: 9000, say: { en: 'The cat jumps up. Now the cat is on the top shelf. Top!', hi: 'बिल्ली ऊपर कूदी। अब बिल्ली सबसे ऊपर वाले खाने पर है। ऊपर!' } },
  { act: 'middle', length: 9000, say: { en: 'The chappals go on the middle shelf. Middle!', hi: 'चप्पलें बीच वाले खाने में रखीं। बीच में!' } },
  { act: 'bottom', length: 9000, say: { en: 'The shoes go on the bottom shelf. Bottom!', hi: 'जूते सबसे नीचे वाले खाने में रखे। नीचे!' } },
  { act: 'all', length: 10000, say: { en: 'The cat is on the top. The chappals are in the middle. The shoes are at the bottom.', hi: 'बिल्ली ऊपर है। चप्पलें बीच में हैं। जूते नीचे हैं।' } },
  { act: 'boats', length: 9000, say: { en: 'Look at these boats. Their numbers are four, five and six.', hi: 'इन नावों को देखो। इनके नंबर हैं चार, पाँच और छह।' } },
  { act: 'before', length: 9000, say: { en: 'Which number comes before five? Four! Four comes before five.', hi: 'पाँच से पहले कौन सा नंबर आता है? चार! चार, पाँच से पहले आता है।' } },
  { act: 'after', length: 9000, say: { en: 'Which number comes after five? Six! Six comes after five.', hi: 'पाँच के बाद कौन सा नंबर आता है? छह! छह, पाँच के बाद आता है।' } },
  { act: 'between', length: 9000, say: { en: 'Which number is between four and six? Five! Five is in between.', hi: 'चार और छह के बीच में कौन सा नंबर है? पाँच! पाँच बीच में है।' } },
  { act: 'bye', length: 8500, say: { en: 'Well done, kids! Top, middle, bottom. Before, after, between.', hi: 'शाबाश बच्चो! ऊपर, बीच, नीचे। पहले, बाद में, बीच में।' } },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the top-middle-bottom lesson is played on: one calm pale blue all round (app/src/builders/studio.js) and nothing in it. The lesson itself stands a low cream stand on it with a pale round of light behind. ' +
    'The play is app/src/builders/khaanaplay.js. WRITTEN BY tools/build/topmiddle.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, _comment: 'Low: a bright sky washes the colours out.' },
  sun: { position: '-3.5 7.5 6.5', color: '#fff4e2', intensity: 1.15, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light and every shadow falls back and to the right.' },
  light: { sky: '#fffaf2', ground: '#e6eef4', intensity: 0.56 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0 -2.7', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within a few metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [{ build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#4a6a8a', strength: 0.22 } }],
};

const play = {
  id: 'khaanaPlay', build: 'khaanaplay', contact: false, position: '0 0 0',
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
  notes:
    'Top, middle and bottom on one big shoe rack, then before, after and between on three boats numbered 4, 5 and 6, as a small play on a plain page (app/stages/khaanapage.json). ' +
    'A ginger cat jumps up to the TOP shelf; a girl puts the chappals on the MIDDLE shelf and the shoes on the BOTTOM shelf; each shelf has the colour of its own word, which stands beside it and stays. ' +
    'The boats are alike in everything but the number and come up on the water 4 first. In a question the number it is about lights and BEFORE, AFTER or BETWEEN comes in on the middle of the water block, where it gives nothing away; the girl thinks; then the answer stands up out of the row and the word slides to under it. At the end the rack and the boats stand together and all six words light in turn. ' +
    'When each word is said in each language is `CUES` in app/src/builders/khaanaplay.js. The sentences are the old ones, word for word, so the clips are too. ' +
    'Covers the sheet\'s LKG Maths "Top, middle and bottom" and "Before, after, between". Words and layout come from tools/build/topmiddle.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
