#!/usr/bin/env node
/**
 * "गिनती 1 से 20" (hin-lkg-ginti-1-20): counting to twenty in Hindi while a small bee wakes the flowers of a valley.
 *
 *   node tools/build/ginti.js     rewrites app/lessons/hin-lkg-ginti-1-20.json and app/stages/ghati.json
 *
 * A sunny slope in the foothills of the Himalaya at sunrise, four terraces of grass and natural stone one above the other, a brook at
 * the side. At each of the twenty places waits a small green bud. The sun comes down the slope: it reaches the top terrace first, and
 * there the bee begins. At each number it touches one bud; its stem stretches over the row, the flower opens there large, petal by petal, the row is counted with light, and
 * it sinks back into its place, so that nothing ever covers a flower that counts. The big figure and its Hindi name come up; a girl of five on a stone by the brook shows it with her fingers (up to ten) and lives with it. Five to a row, one kind and one colour to a row
 * (hibiscus, marigold, blue poppy, daisy): the eye sees 5, 10, 15 and 20 without counting.
 * Each row has its own place and hour: dawn before the snow mountains, a waterfall with a small rainbow, the shade of a deodar with rays of sun, a broad
 * meadow at the brook. From row to row the view changes in a short dark blink, four times in the lesson.
 *
 * Everything that is seen is built and played by `ghati` (app/src/builders/ghati.js and its helpers ghati-*.js). Here is written
 * what it plays: figures, names, questions, and the second of every word (ginti-times.json, measured on the recordings). The
 * pictures are painted by tools/build/ghati-pictures.js, ghati-pahad.js and ghati-deodar.js. tools/check/ghati-count.js tries that the count is right at every moment.
 *
 * What is said, and its recordings, are the lesson's own and are not changed here: they are read out of the lesson file as it stands
 * and written back. No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'hin-lkg-ginti-1-20', STAGE = 'ghati', LANGS = ['en', 'hi', 'mr', 'or'], TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools/build/ginti-times.json'), 'utf8'));

/** The Hindi name of each number, as it was always written in this lesson. */
const HINDI = ['एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस'];
/** What the voice says in English, only to be sure that this and the lesson are the same. */
const EN = ['Hello kids! Flowers bloom on plants. Every flower has its own colour and its own smell.', ...HINDI.map((_, i) => `${i + 1}.`), 'Here are many flowers.'];

/** The questions: three figures from left to right, which is right, and what is written: asked, answered, and kindly said to one that does not fit. */
const COUNT = { en: ['How many flowers?', 'Count once more!'], hi: ['कितने फूल?', 'फिर से गिनो!'], mr: ['किती फुलं?', 'पुन्हा मोजा!'], or: ['କେତୋଟି ଫୁଲ?', 'ଆଉ ଥରେ ଗଣ!'] };
const many = (n, en, hi, mr, or) => Object.fromEntries(LANGS.map((l, i) => [l, [COUNT[l][0], [`Yes! ${en} flowers!`, `हाँ! ${hi} फूल!`, `हो! ${mr} फुलं!`, `ହଁ! ${or} ଫୁଲ!`][i], COUNT[l][1]]]));
const ASK = {
  5: { cards: [3, 5, 4], right: 1, say: many(5, 'Five', 'पाँच', 'पाच', 'ପାଞ୍ଚଟି') },
  8: { cards: [9, 7, 10], right: 0, say: { en: ['What comes after 8?', 'Yes! After 8 comes 9!', 'One more than 8!'], hi: ['8 के बाद क्या?', 'हाँ! 8 के बाद 9!', '8 से एक ज़्यादा!'], mr: ['8 नंतर काय?', 'हो! 8 नंतर 9!', '8 पेक्षा एक जास्त!'], or: ['8 ପରେ କ’ଣ?', 'ହଁ! 8 ପରେ 9!', '8 ଠାରୁ ଗୋଟିଏ ଅଧିକ!'] } },
  10: { cards: [8, 9, 10], right: 2, say: many(10, 'Ten', 'दस', 'दहा', 'ଦଶଟି') },
  15: { cards: [15, 12, 20], right: 0, say: many(15, 'Fifteen', 'पंद्रह', 'पंधरा', 'ପନ୍ଦରଟି') },
  20: { cards: [10, 20, 15], right: 1, say: many(20, 'Twenty', 'बीस', 'वीस', 'କୋଡ଼ିଏଟି') },
};

const plan = { steps: [
  { n: 0, length: TIMES.hello.long, words: TIMES.hello.words },
  ...HINDI.map((name, i) => ({ n: i + 1, name, length: TIMES.number.long[i], words: { number: Object.fromEntries(LANGS.map((l) => [l, TIMES.number[l][i]])) }, ...(ASK[i + 1] && { ask: ASK[i + 1] }) })),
  { n: 20, name: HINDI[19], many: true, length: TIMES.many.long, words: TIMES.many.words },
] }, LEAST = [TIMES.hello.least, ...TIMES.number.least, TIMES.many.least];

const stage = {
  id: STAGE,
  _comment:
    'A flower valley in the foothills of the Himalaya at sunrise, for "गिनती 1 से 20". Slope, brook, flowers, mountains and sky are all the play\'s own (app/src/builders/ghati.js and its helpers), because the light changes from step to step; ' +
    'the play also turns the colour and the strength of these lights and puts them back when it ends. WRITTEN BY tools/build/ginti.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3, _comment: "Only for the shine in dew, water and eyes: the sky that is seen is the play's." },
  sun: { position: '-8 5 -3', color: '#ffd9a0', intensity: 1.7, _comment: 'To the left and a little behind the slope, low: it comes through the petals and lies along every figure.' },
  light: { sky: '#cfdcf4', ground: '#a59a72', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 3.6, mapSize: 2048, centre: '0 1.0 -2.2', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));
if (old.steps.length !== EN.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${EN.length} here`);
const steps = old.steps.map((was, i) => {
  if (was.script.en !== EN[i]) throw new Error(`${LESSON} step ${i + 1}: the lesson says "${was.script.en}", and this says "${EN[i]}"`);
  const long = Math.round(plan.steps[i].length * 1000); if (long < LEAST[i] * 1000) throw new Error(`${LESSON} step ${i + 1} would be shorter than it was`);
  return { duration: long, script: was.script, audio: was.audio, show: ['valley'] };
});
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('hin-lkg-ginti-1-20'),
  notes:
    'Counting to twenty in Hindi (sheet topic 118, "गिनती 1 से 20"): the morning of a small honey bee that wakes the flowers of a valley in the foothills of the Himalaya. Twenty green buds wait on four terraces, five to a row and one kind to a row (hibiscus, marigold, blue poppy, daisy). ' +
    'The sun comes down the slope and the bee with it: at each number it touches one bud, its stem stretches over the row and the flower opens large, petal by petal, at the word; the big figure with its Hindi name comes up, the row is counted with light, and the flower sinks back into its place, so that it never hides the others. The finished rows stand together as 5, 5, 5 beside it and stay in full view, also while the number is said; the girl counts along on her fingers. From row to row (snow mountains at dawn, waterfall with a rainbow, under a deodar, meadow with butterflies) the view changes in a short dark blink. A girl of five on a stone by the brook shows the number with true fingers up to ten. ' +
    'Figure, name and open flowers always agree, also after a touch, Back or a jump (tools/check/ghati-count.js). At five, ten, fifteen and twenty the full row sways and a question comes with three figures; after eight: what comes next? Each right answer adds to the wreath on the girl\'s head and to the petals in her basket. Whatever is touched answers in two ways; a touched flower shows its own number. ' +
    'The last step draws back: a whole valley in bloom, and petals rain on the girl. The words said are kept from the lesson as it stands; the layout comes from tools/build/ginti.js: change it there.',
  objects: [{ id: 'valley', build: 'ghati', contact: false, position: '0 0 0', params: { plan: JSON.stringify(plan) } }], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
