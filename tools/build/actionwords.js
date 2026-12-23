#!/usr/bin/env node
/**
 * Lay the action words lesson out as a little play on a plain page.
 *
 *   node tools/build/actionwords.js    writes app/stages/kriyamanch.json
 *                                      and app/lessons/eng-ukg-action-words.json
 *
 * "Action words tell us what someone is doing." One boy, one girl, a duck and
 * a bird on one low round stand close to the child, on one warm page with
 * nothing else on it. Each does its action big, as the voice says it: the boy
 * runs, the girl jumps, the boy walks, both clap, the girl waves, the duck
 * swims, the bird flies, the boy eats a banana, the boy sleeps, the girl reads.
 * On the last step every action is done again at its own word, and the ten
 * words gather in two rows. The play is app/src/builders/kriyanatak.js.
 *
 * At the single word that ends each line ("Run!") the word itself comes in,
 * in solid letters with its Hindi on a card, and does the action a little.
 * When that word is said is different in each language's clip: `CUES` and
 * `ROLL` are read off the loudness of the clips themselves. If a clip is
 * recorded again, measure it again.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), and are
 * what the lesson has always said, in the same order, so the clips recorded
 * for them (eng-ukg-action-words-s01.mp3 …) still belong to them. Marathi and
 * Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-action-words';
const STAGE = 'kriyamanch';

const font = await loadFont();
const tables = await loadTables();

/**
 * The stand: its top 0.36 m up, its middle 2.1 m in front of the child. From
 * a child's eye at 1.25 m the feet on it are just above the bar of words a
 * teacher's flat screen has along its bottom, and a child of 1.5 m on it is
 * over half as tall as what is left above that bar.
 */
const STAND = { y: 0.36, z: -2.1, wide: 1.72, deep: 0.78 };

/** The steps: what is done, the word (a slash is where CLAP comes apart), its Hindi, its colour, what is said. */
const STEPS = [
  {
    act: 'hello', word: 'ACTION/WORDS', hindi: 'क्रिया शब्द', ink: '#6a2c91', length: 9000,
    say: { en: 'Hello kids! Action words tell us what someone is doing. Let\'s look!', hi: 'नमस्ते बच्चो! क्रिया शब्द बताते हैं कि कोई क्या कर रहा है। चलो देखें!' },
  },
  { act: 'run', word: 'RUN', hindi: 'दौड़ना', ink: '#f04e12', length: 8000, say: { en: 'The boy runs. Run!', hi: 'लड़का दौड़ता है। दौड़ना!' } },
  { act: 'jump', word: 'JUMP', hindi: 'कूदना', ink: '#e5267c', length: 7000, say: { en: 'The girl jumps. Jump!', hi: 'लड़की कूदती है। कूदना!' } },
  { act: 'walk', word: 'WALK', hindi: 'चलना', ink: '#0b9384', length: 9500, say: { en: 'The boy walks. Walk!', hi: 'लड़का चलता है। चलना!' } },
  { act: 'clap', word: 'CL/AP', hindi: 'ताली बजाना', ink: '#e88a00', length: 7000, say: { en: 'The children clap. Clap!', hi: 'बच्चे ताली बजाते हैं। ताली बजाना!' } },
  { act: 'wave', word: 'WAVE', hindi: 'हाथ हिलाना', ink: '#2566ea', length: 7000, say: { en: 'The girl waves. Wave!', hi: 'लड़की हाथ हिलाती है। हाथ हिलाना!' } },
  { act: 'swim', word: 'SWIM', hindi: 'तैरना', ink: '#0791c4', length: 8000, say: { en: 'The duck swims. Swim!', hi: 'बत्तख तैरती है। तैरना!' } },
  { act: 'fly', word: 'FLY', hindi: 'उड़ना', ink: '#8b3ff0', length: 11500, say: { en: 'The bird flies. Fly!', hi: 'चिड़िया उड़ती है। उड़ना!' } },
  { act: 'eat', word: 'EAT', hindi: 'खाना', ink: '#2f9e2f', length: 10000, say: { en: 'The boy eats a banana. Eat!', hi: 'लड़का केला खाता है। खाना!' } },
  { act: 'sleep', word: 'SLEEP', hindi: 'सोना', ink: '#4a55c0', length: 10000, say: { en: 'The boy sleeps. Sleep!', hi: 'लड़का सोता है। सोना!' } },
  { act: 'read', word: 'READ', hindi: 'पढ़ना', ink: '#d42a2a', length: 9000, say: { en: 'The girl reads a book. Read!', hi: 'लड़की किताब पढ़ती है। पढ़ना!' } },
  {
    act: 'all', length: 17000,
    say: {
      en: 'Run, jump, walk, clap, wave, swim, fly, eat, sleep, read. These are action words!',
      hi: 'दौड़ना, कूदना, चलना, ताली बजाना, हाथ हिलाना, तैरना, उड़ना, खाना, सोना, पढ़ना। ये क्रिया शब्द हैं!',
    },
  },
];

/** The second the last word of steps 2 to 11 begins ("Run!" … "Read!"), in each language's clip. */
const CUES = {
  en: [1.83, 1.68, 1.75, 1.80, 1.70, 2.13, 1.77, 2.25, 1.84, 2.30],
  hi: [2.36, 1.67, 1.78, 2.03, 2.06, 2.35, 1.90, 2.46, 1.84, 2.39],
  mr: [2.05, 2.08, 1.63, 2.04, 2.01, 1.71, 1.73, 2.10, 1.64, 1.93],
  or: [1.52, 1.84, 1.54, 2.53, 1.89, 1.95, 1.48, 1.75, 1.38, 2.15],
};
/** The second each of the ten words begins on the last step, and then "These are action words!". */
const ROLL = {
  en: [0.36, 0.93, 1.60, 2.15, 2.80, 3.35, 4.05, 4.60, 4.95, 5.52, 6.15],
  hi: [0.24, 1.13, 1.84, 2.59, 3.68, 5.09, 6.35, 7.02, 7.80, 8.55, 9.42],
  mr: [0.21, 1.19, 2.33, 3.18, 4.50, 6.15, 7.32, 8.29, 9.15, 9.60, 11.14],
  or: [0.31, 1.16, 2.13, 3.14, 4.22, 5.35, 6.37, 7.24, 8.28, 9.10, 9.99],
};

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => Math.round(1000 / letterHeight(font, text, Infinity, 1)) / 1000;
const widths = (word) => `${word} ${word.split('/').map(wide).join('/')}`;
const byLanguage = (table) => Object.entries(table).map(([lang, times]) => `${lang}:${times.join(' ')}`).join(';');

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the action words are played on (क्रिया मंच): one warm colour all round, overhead and underfoot, and nothing in it. The lesson stands one low round stand in front of the child with a pale round of light behind it, ' +
    'and a boy, a girl, a duck and a bird do each action there (app/src/builders/kriyanatak.js). WRITTEN BY tools/build/actionwords.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the letters and the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4 8 6.5', color: '#fff4e2', intensity: 1.3, _comment: 'To the child\'s left, in front of the stand and above it: faces are in the light, and each body throws a short shadow back and to the right across the stand. When someone jumps, the shadow leaves their feet.' },
  light: { sky: '#fffaf0', ground: '#f6e2c0', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0 -2.2', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#ffecd0', shade: '#9a6a3a', strength: 0 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ---------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const named = STEPS.filter((s) => s.word);
const [title, ...ten] = named;
const play = {
  id: 'kriyaPlay', build: 'kriyanatak', contact: false,
  params: {
    acts: STEPS.map((s) => s.act).join(' '),
    title: widths(title.word),
    words: ten.map((s) => widths(s.word)).join('|'),
    hindi: named.map((s) => s.hindi).join('|'),
    inks: named.map((s) => s.ink).join(' '),
    cues: byLanguage(CUES), roll: byLanguage(ROLL),
    stand: STAND.y, wide: STAND.wide, deep: STAND.deep,
  },
  position: at(0, STAND.y, STAND.z),
};
for (const s of STEPS) step(s.say, s.length, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Action words as a little play on a plain page (app/src/builders/kriyanatak.js): one boy, one girl, a duck and a bird on one low round stand close to the child, each doing its action big as the voice says it. ' +
    'They run in, wave, hop, clap and twirl; the boy runs; the girl jumps three times; the boy walks, much slower; both clap, sparks at their hands; the girl waves at the child; a duck swims on a round pond in the stand; ' +
    'a bird flies two loops and lands; the boy peels a banana and eats it in three bites; he sleeps on a mat, the light a little dimmer; the girl reads a picture book and turns its pages. ' +
    'On the last step each action is done again at its own word, the ten words gather in two rows, and at "These are action words!" everyone jumps. ' +
    'At the last word of each line the word comes in, in solid letters with its Hindi on a card, and does the action a little as it lands; when that is, in each language, is `cues` and `roll`. ' +
    'The words said are what the lesson has always said, so the clips are the old ones. Words, times and layout come from tools/build/actionwords.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
