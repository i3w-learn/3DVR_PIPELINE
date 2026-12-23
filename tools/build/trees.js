#!/usr/bin/env node
/**
 * Lay out "Trees around us" as a little play on one page of soft sky.
 *
 *   node tools/build/trees.js   writes app/stages/vrikshmanch.json
 *                               and app/lessons/evs-nur-trees.json
 *
 * The lesson was first told as a walk down a village lane (treelane): walls
 * and roofs on every side, a boy sixty pixels tall far off, a mango on the
 * ground that nobody ate. A child asked "what does a mango tree look like?"
 * must see one mango tree, big enough to stand under, and nothing else.
 *
 * So there is one page of sky (`studio`), one low round of grass close to the
 * child with a pale round of light behind it, and one girl in a red frock.
 * One tree a step comes up as it is named, about three times as tall as she
 * is, and does what its line says: its mangoes ripen and one comes down to
 * her; its twig cleans her teeth; it spreads and she rests in its shade. The
 * play is app/src/builders/vrikshmela.js, which also has the second of every
 * word in each of the four recordings; the trees are vriksh-trees.js.
 *
 * The names: one place, at the upper left, solid letters all of one height
 * with the Hindi on a card under them. They are drawn by `vrikshmela` too,
 * because a name comes when it is said, and that is not the same second in
 * the four languages.
 *
 * The sheet asked for Nursery EVS "Trees around us" and, from UKG, "Save
 * water, save trees" (a dry land turns green as trees are planted: step 8).
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (evs-nur-trees-s04.mp3): adding or moving a step means recording again from
 * that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-nur-trees';
const STAGE = 'vrikshmanch';
/** The one colour of the page. */
const PAGE = '#c4e6f8';

/** The steps, in order: what the play does (`act`), the name that comes up, how long the step is, and what is said. */
const STEPS = [
  { act: 'hello', word: 'TREES', hindi: 'पेड़', colour: '#2f8f3a', length: 9000, say: { en: 'Hello kids! Let us walk down the lane and meet the trees around us.', hi: 'नमस्ते बच्चो! चलो गली में चलें और अपने आसपास के पेड़ों से मिलें।' } },
  { act: 'mango', word: 'MANGO', hindi: 'आम का पेड़', colour: '#e8780c', length: 12757, say: { en: 'This is a mango tree. It gives us sweet mangoes.', hi: 'यह आम का पेड़ है। यह हमें मीठे आम देता है।' } },
  { act: 'neem', word: 'NEEM', hindi: 'नीम का पेड़', colour: '#5c9a1e', length: 16807, say: { en: 'This is a neem tree. Its twig cleans our teeth.', hi: 'यह नीम का पेड़ है। इसकी दातुन से हम दाँत साफ़ करते हैं।' } },
  { act: 'banyan', word: 'BANYAN', hindi: 'बरगद का पेड़', colour: '#a0582a', length: 17040, say: { en: 'This is a banyan tree. It is very big and gives us cool shade.', hi: 'यह बरगद का पेड़ है। यह बहुत बड़ा है और हमें ठंडी छाया देता है।' } },
  { act: 'coconut', word: 'COCONUT', hindi: 'नारियल का पेड़', colour: '#0f8a63', length: 16608, say: { en: 'This is a coconut tree. It is very tall and gives us coconuts.', hi: 'यह नारियल का पेड़ है। यह बहुत ऊँचा है और हमें नारियल देता है।' } },
  { act: 'banana', word: 'BANANA', hindi: 'केले का पेड़', colour: '#d99200', length: 15557, say: { en: 'This is a banana plant. It gives us bananas.', hi: 'यह केले का पेड़ है। यह हमें केले देता है।' } },
  { act: 'peepal', word: 'PEEPAL', hindi: 'पीपल का पेड़', colour: '#1f8f7a', length: 15154, say: { en: 'This is a peepal tree. Birds make their nests in it.', hi: 'यह पीपल का पेड़ है। इस पर चिड़ियाँ घोंसला बनाती हैं।' } },
  { act: 'plant', word: 'PLANT A TREE', hindi: 'पेड़ लगाओ', colour: '#2f8f3a', length: 14029, say: { en: 'Let us plant a tree and give it water every day.', hi: 'चलो एक पेड़ लगाएँ और रोज़ उसे पानी दें।' } },
  { act: 'bye', word: 'SAVE TREES', hindi: 'पेड़ बचाओ', colour: '#2f8f3a', length: 9000, say: { en: 'Trees give us fruit, shade and fresh air. Let us save trees!', hi: 'पेड़ हमें फल, छाया और ताज़ी हवा देते हैं। चलो पेड़ बचाएँ!' } },
];

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page "Trees around us" is played on: one soft sky blue all round, and nothing in it (app/src/builders/studio.js). ' +
    'The lesson draws the rest itself (app/src/builders/vrikshmela.js): a low round of grass close to the child, a pale round of light behind it, one girl, and one big tree a step. ' +
    'The child is not moved. The sun is in front of the girl, high and a little to the left, so her face is in the light and a tree throws its shadow behind it. ' +
    'WRITTEN BY tools/build/trees.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32, _comment: 'Low: it is kept for a little shine on round things; the page is all that is seen.' },
  sun: { position: '-3.5 8 6.5', color: '#fff4e2', intensity: 1.35 },
  light: { sky: '#fffaf0', ground: '#e8f4dc', intensity: 0.45 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0.8 -2.6', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#4f7a96', strength: 0, floor: 0.1 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'treePlay', build: 'vrikshmela', contact: false, position: '0 0 0',
  params: {
    acts: STEPS.map((s) => s.act).join(' '),
    words: STEPS.map((s) => s.word).join('|'),
    // A space at each end keeps the card's edge off the first and last letters.
    hindi: STEPS.map((s) => ` ${s.hindi} `).join('|'),
    colours: STEPS.map((s) => s.colour).join(' '),
  },
};
for (const each of STEPS) step(each.say, each.length, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Trees around us, as a little play on one page of soft sky (app/src/builders/vrikshmela.js): a low round of grass, a pale round of light, one girl in a red frock, and one big tree a step for her to stand under. ' +
    '1: she walks in and waves, and six small trees come up round her; TREES. 2: the mangoes turn golden, one comes down on its stalk, she bites it and rubs her tummy. 3: a neem twig comes to her hand; a close picture of her brushing; a white twinkle. ' +
    '4: the banyan spreads and its roots reach the ground; the sun shines, she sits in its shade and cools down, and a calf lies down by her. 5: the coconut palm rises and rises; one coconut comes gently down and she drinks. ' +
    '6: the bunch turns yellow; she picks a banana, peels it and eats. 7: two sparrows build a nest twig by twig; one sits in it; two chicks look out. ' +
    '8: on bare brown ground she plants a sapling and waters it; the sun goes over three times, it grows each day and the ground turns green. 9: all six trees: fruit, shade, fresh air; she hugs a trunk and waves. ' +
    'What must fall on a word falls on it in each of the four recordings (CUES in vrikshmela.js). ' +
    'Covers the sheet\'s Nursery EVS "Trees around us" and the trees half of UKG EVS "Save water, save trees". ' +
    'Words, names and the place all come from tools/build/trees.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
