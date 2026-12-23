#!/usr/bin/env node
/**
 * Lay the sight words lesson out on a plain page, and write its place.
 *
 *   node tools/build/sightwords.js
 *     writes app/stages/sightmanch.json and app/lessons/eng-ukg-sight-words.json
 *
 * Sight words are the little words that come in almost every sentence: the,
 * is, a, I, see, can, go, my, we, it. A child learns to read them on sight,
 * not by sounding them out.
 *
 * The place (app/stages/sightmanch.json): one pale mint all round, overhead
 * and underfoot, and nothing in it (app/src/builders/studio.js). It was a
 * book fair in a school courtyard: stalls, racks of books, banners, flags, a
 * school, trees and the town beyond, and over all of it the word, a tenth as
 * tall as the picture. The eye went everywhere but to the word.
 *
 * The lesson is one thing, `sightplay` (app/src/builders/sightplay.js): a low
 * round stand close to the child, two children, and for each word two beats
 * that follow the voice.
 *
 *   the sentence   "The ball is red." written in one line over the stand,
 *                  dark, with the step's word in its own bright colour, and
 *                  a small picture of the sentence acted under it
 *   the word       at "Read the word:" the coloured word lifts out of the
 *                  line, comes to the front and grows big, a pale round of
 *                  light behind it; it hops as the voice says it; then it
 *                  shrinks to a tag and takes its place on the word wall
 *
 *    1 hello   ten little tags come out like fireflies, go, come again, and
 *              settle in a row
 *    2 the     a red ball bounces in             7 can   the two of them clap
 *    3 is      a cat hops onto the mat and sits  8 go    they walk to school
 *    4 a       a dog runs round the boy          9 my    her bag on the bench
 *    5 I       she jumps                        10 we    they wave to us
 *    6 see     he sees the kite she flies       11 it    a little bird flies
 *   12 bye     the ten tags in two rows of five; each lights as it is read
 *
 * The big words are as a child meets them in a book: small letters, and a
 * capital only for I.
 *
 * The Hindi, Marathi and Odia voices say the English sentence, its meaning,
 * and the word again, so "Read the word" comes later in those clips. WHEN
 * says, for each language, the second at which it starts and the second the
 * word itself is said, read off each clip (ffmpeg silencedetect, and a
 * listen with a speech recogniser). Record a clip again and its line here
 * must be read off again.
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step: moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-sight-words';
const STAGE = 'sightmanch';

/** The page: a pale mint, which the ten bright words, the peach stand and the children's clothes all stand clear of. */
const PAGE = '#e4f5ea';
/** The round of light that comes up behind the big word. */
const GLOW = '#fcfffb';

/**
 * The stand: its top is 0.45 m up, its middle 2.3 m in front of the child.
 * From a child's eye at 1.25 m the feet on it are then just above the bar of
 * words a teacher's flat screen has along its bottom, the top of the line of
 * writing is 25 degrees above eye level, the longest sentence reaches 35
 * degrees to either side, and the word wall is 36 degrees to either side.
 */
const STAND = { x: 0, y: 0.45, z: -2.3, wide: 1.3, deep: 0.6 };

/* ------------------------------------------------------------ the words -- */

/** A sight word's step: the sentence, its meaning in Hindi, the word as it is read and its colour. */
function sight(word, color, line, hindi, length) {
  const loud = word.toUpperCase();
  return {
    act: word.toLowerCase(), word, color, line, hindi, length,
    say: { en: `${line} Read the word: ${loud}!`, hi: `${line} ${hindi} यह शब्द है — ${loud}.` },
  };
}

const STEPS = [
  {
    act: 'hello', length: 9000,
    say: {
      en: 'Hello kids! Some little words come again and again. Let\'s learn to read them on sight!',
      hi: 'नमस्ते बच्चो! कुछ छोटे शब्द बार-बार आते हैं। चलो उन्हें देखते ही पढ़ना सीखें!',
    },
  },
  sight('the', '#e8352b', 'The ball is red.', 'गेंद लाल है।', 8500),
  sight('is', '#2a6fdb', 'The cat is on the mat.', 'बिल्ली चटाई पर है।', 8500),
  sight('a', '#f07a12', 'A dog runs.', 'एक कुत्ता दौड़ता है।', 8000),
  sight('I', '#8e3fd0', 'I can jump.', 'मैं कूद सकती हूँ।', 8000),
  sight('see', '#e23a8e', 'I see the kite.', 'मुझे पतंग दिखती है।', 8500),
  sight('can', '#1f9a4a', 'We can clap.', 'हम ताली बजा सकते हैं।', 8000),
  sight('go', '#0e93ab', 'We go to school.', 'हम स्कूल जाते हैं।', 9000),
  sight('my', '#c2337a', 'My bag is on the bench.', 'मेरा बस्ता बेंच पर है।', 8500),
  sight('we', '#4a4fd6', 'We wave to you.', 'हम तुम्हें हाथ हिलाते हैं।', 8000),
  sight('it', '#d98a00', 'It can fly.', 'यह उड़ सकता है।', 8000),
  {
    act: 'bye', length: 12000,
    say: {
      en: 'The, is, a, I, see, can, go, my, we, it. Now you can read them!',
      // The article as a capital: a small "a" in a Hindi line is read as the sound in "apple".
      hi: 'The, is, A, I, see, can, go, my, we, it. अब तुम इन्हें पढ़ सकते हो!',
    },
  },
];

/**
 * When things are said, in seconds from the start of each step's clip, for
 * each language.
 *
 *   hello  when "Some little words…" starts, when "Let's learn to read them…" starts
 *   a word when "Read the word" starts, when the word itself is said
 *   bye    when each of the ten words is said, then when "Now you can read them" starts
 */
const WHEN = {
  hello: { en: [1.2, 3.8], hi: [1.48, 3.91], mr: [1.78, 4.04], or: [2.1, 5.25] },
  the: { en: [2.0, 3.04], hi: [3.4, 4.56], mr: [3.77, 5.24], or: [3.21, 4.5] },
  is: { en: [2.36, 3.36], hi: [3.77, 5.09], mr: [4.41, 5.55], or: [5.35, 6.62] },
  a: { en: [1.86, 2.74], hi: [2.73, 3.76], mr: [3.78, 4.28], or: [3.34, 4.77] },
  i: { en: [1.68, 2.74], hi: [3.67, 4.61], mr: [3.44, 4.86], or: [3.26, 4.44] },
  see: { en: [1.84, 2.6], hi: [3.47, 4.45], mr: [3.45, 4.59], or: [3.5, 4.71] },
  can: { en: [1.38, 2.38], hi: [3.57, 4.6], mr: [3.4, 4.3], or: [4.06, 5.39] },
  go: { en: [1.8, 3.12], hi: [3.66, 4.79], mr: [3.75, 4.5], or: [3.56, 4.84] },
  my: { en: [2.42, 3.28], hi: [4.37, 5.74], mr: [5.64, 6.5], or: [6.7, 8.0] },
  we: { en: [1.88, 3.04], hi: [4.41, 5.54], mr: [5.01, 6.69], or: [3.74, 4.75] },
  it: { en: [1.58, 2.34], hi: [3.08, 4.3], mr: [3.4, 4.44], or: [4.21, 5.54] },
  bye: {
    en: [0.48, 0.72, 1.12, 1.42, 1.86, 2.34, 2.82, 3.26, 3.56, 4.06, 4.28],
    hi: [0.21, 1.17, 1.67, 2.27, 2.78, 3.38, 3.96, 4.42, 4.96, 5.68, 6.21],
    mr: [0.2, 0.84, 1.61, 1.92, 2.69, 3.12, 3.5, 4.05, 4.8, 5.48, 6.71],
    or: [0.32, 1.13, 1.94, 2.2, 2.58, 3.26, 3.92, 4.63, 5.27, 5.96, 6.9],
  },
};

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the sight words are read on: one pale mint all round, overhead and underfoot, and nothing in it. The lesson stands one low round stand in front of the child; ' +
    'the sentence is written over it, its picture is acted on it, and the word comes out of the sentence and grows big in front of it. ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/sightwords.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for a little shine on the solid letters and the round heads; a bright sky washes their colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff6e8', intensity: 1.25, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each body throws a short shadow back and to the right across the top of the stand.' },
  light: { sky: '#fbfff8', ground: '#d8ecd8', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3f7a5a', strength: 0 } },
  ],
};

/* ---------------------------------------------------------- the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const PLAY = 'sightPlay';
for (const s of STEPS) step(s.say, s.length, { show: [PLAY] });

const words = STEPS.filter((s) => s.word);
const plan = {
  page: PAGE,
  glow: GLOW,
  title: { line: 'Sight words', hindi: 'देखते ही पढ़ो' },
  words: words.map((s) => ({ word: s.word, color: s.color, line: s.line, hindi: s.hindi })),
  // `long`: how many seconds the step lasts, so the word is on the wall before it ends.
  steps: STEPS.map((s, i) => ({
    act: s.act,
    ...(s.word ? { word: words.indexOf(s) } : {}),
    long: steps[i].duration / 1000,
    at: WHEN[s.act],
  })),
};

const play = {
  id: PLAY, build: 'sightplay', contact: false,
  params: { plan: JSON.stringify(plan), stand: STAND.y, wide: STAND.wide, deep: STAND.deep },
  position: at(STAND.x, STAND.y, STAND.z),
};
const objects = [play];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Sight words on a plain mint page (app/stages/sightmanch.json): one low round stand close to the child, two children, and the ten words the, is, a, I, see, can, go, my, we, it (app/src/builders/sightplay.js). ' +
    'Each word\'s step has two beats that follow the voice. First its sentence is written in one line over the stand, dark, with the word in its own bright colour, and a small picture of the sentence is acted on the stand: ' +
    'a red ball bounces in; a cat hops onto the mat; a dog runs round the boy; the girl jumps; the boy sees the kite the girl flies; both clap; both walk to school with their bags; her bag on the bench; both wave to us; a little bird flies. ' +
    'Then, at "Read the word", the coloured word lifts out of the line, comes to the front and grows big with a pale round of light behind it, hops as the voice says it, and shrinks to a tag on the word wall at the sides. ' +
    'The first step lets ten little tags out like fireflies and settles them in a row; the last sets the ten tags in two rows of five, and each lights and hops as it is read. ' +
    'The hi/mr/or voices say the English sentence, its meaning, and the word; when each says "Read the word" is in WHEN in tools/build/sightwords.js. Words and layout come from that tool: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
