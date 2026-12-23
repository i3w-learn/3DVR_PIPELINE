#!/usr/bin/env node
/**
 * Lay "Things in my classroom" out as one small play (कक्षा नाटक).
 *
 *   node tools/build/classthings.js   writes app/stages/kakshamanch.json
 *                                     and app/lessons/eng-nur-classroom-things.json
 *
 * One plain warm page, one low wide stand close to the child with a pale round
 * of light behind it, and on it only the thing the voice is naming, big, with
 * the person who uses it. A teacher, a boy and a girl, the same three all
 * through, use twelve things one after another, and each act leads to the
 * next: the teacher draws on the blackboard, writes A, B, C with the chalk
 * and wipes them away with the duster; the girl piles three books on the desk;
 * the boy sits on the bench and takes a book out of his bag; the girl opens
 * her book, writes a, a, a with her pencil and rubs it out; the clock goes
 * tick, tock and round to three; the paper goes in the dustbin; and the fan
 * blows everybody's hair. At the end the twelve stand in two rows and each
 * lights and hops as it is named.
 *
 * What happens is app/src/builders/kakshanatak.js; the people are
 * kaksha-folk.js and the things kaksha-things.js. The words that are hung,
 * and WHEN each thing is said, in each language, are here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-nur-classroom-things-s04.mp3): adding or moving a step means
 * recording again from that step on.
 *
 * (The lesson used to be taught in a real school room. That place is still in
 * the app: app/stages/gaonshala.json, classthings.js and classthings-plan.js.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-nur-classroom-things';
const STAGE = 'kakshamanch';
const PLAY = 'kakshaPlay';
/** Every name in one colour: the blue of the school uniform, which nothing else on the page has so strongly. */
const WORD_COLOUR = '#2450b8';

/** The steps, in order: what happens, the name that is hung, how long it lasts at least, what is said. */
const STEPS = [
  { act: 'hello', word: 'CLASSROOM', hindi: 'कक्षा', length: 8500, say: { en: 'Hello kids! This is our classroom. Let\'s see the things in it!', hi: 'नमस्ते बच्चो! यह हमारी कक्षा है। चलो इसकी चीज़ें देखें!' } },
  { act: 'blackboard', word: 'BLACKBOARD', hindi: 'श्यामपट्ट', length: 10500, say: { en: 'This is the blackboard. The teacher writes on it.', hi: 'यह श्यामपट्ट है। टीचर इस पर लिखती हैं।' } },
  { act: 'chalk', word: 'CHALK', hindi: 'चॉक', length: 9500, say: { en: 'This is chalk. The teacher writes A, B, C with the chalk.', hi: 'यह चॉक है। टीचर चॉक से A, B, C लिखती हैं।' } },
  { act: 'duster', word: 'DUSTER', hindi: 'डस्टर', length: 9000, say: { en: 'This is a duster. It wipes the blackboard clean.', hi: 'यह डस्टर है। यह श्यामपट्ट को साफ़ करता है।' } },
  { act: 'desk', word: 'DESK', hindi: 'डेस्क', length: 10500, say: { en: 'This is a desk. We keep our books on the desk.', hi: 'यह डेस्क है। हम अपनी किताबें डेस्क पर रखते हैं।' } },
  { act: 'bench', word: 'BENCH', hindi: 'बेंच', length: 8000, say: { en: 'This is a bench. The boy sits on the bench.', hi: 'यह बेंच है। लड़का बेंच पर बैठता है।' } },
  { act: 'bag', word: 'SCHOOL BAG', hindi: 'बस्ता', length: 9000, say: { en: 'This is a school bag. The boy takes out his book.', hi: 'यह बस्ता है। लड़का अपनी किताब निकालता है।' } },
  { act: 'book', word: 'BOOK', hindi: 'किताब', length: 11000, say: { en: 'This is a book. The girl opens her book.', hi: 'यह किताब है। लड़की अपनी किताब खोलती है।' } },
  { act: 'pencil', word: 'PENCIL', hindi: 'पेंसिल', length: 8500, say: { en: 'This is a pencil. She writes with her pencil.', hi: 'यह पेंसिल है। वह पेंसिल से लिखती है।' } },
  { act: 'eraser', word: 'ERASER', hindi: 'रबड़', length: 8500, say: { en: 'This is an eraser. It rubs out the pencil marks.', hi: 'यह रबड़ है। यह पेंसिल के निशान मिटाता है।' } },
  { act: 'clockStep', word: 'CLOCK', hindi: 'घड़ी', length: 10500, say: { en: 'This is a clock. Tick, tock! It tells us the time.', hi: 'यह घड़ी है। टिक, टिक! यह हमें समय बताती है।' } },
  { act: 'dustbin', word: 'DUSTBIN', hindi: 'कूड़ेदान', length: 11500, say: { en: 'This is a dustbin. The girl throws paper in the dustbin.', hi: 'यह कूड़ेदान है। लड़की कागज़ कूड़ेदान में डालती है।' } },
  { act: 'fan', word: 'FAN', hindi: 'पंखा', length: 10000, say: { en: 'This is a fan. Whirr! The fan goes round and round.', hi: 'यह पंखा है। सर्र! पंखा गोल-गोल घूमता है।' } },
  {
    act: 'bye', word: 'CLASSROOM', hindi: 'कक्षा', length: 15000,
    say: {
      en: 'Blackboard, chalk, duster, desk, bench, bag, book, pencil, eraser, clock, dustbin and fan. Bye bye, kids!',
      hi: 'श्यामपट्ट, चॉक, डस्टर, डेस्क, बेंच, बस्ता, किताब, पेंसिल, रबड़, घड़ी, कूड़ेदान और पंखा। बाय-बाय, बच्चो!',
    },
  },
];

/**
 * When things are said, in seconds from the start of the step's clip, in each
 * language (read off the clips with loudness.py and their spectrograms; the
 * last step's names with findclip.mjs). `word` is when the name is said and
 * hung. The rest is what each act waits for:
 *
 *   hello       `things` "the things in it"
 *   blackboard  `walk` "the teacher"; `write` "writes on it"
 *   chalk       `walk` "the teacher"; `abc` the three letters
 *   duster      `wipe` "it wipes the blackboard"
 *   desk        `books` when each of the three goes down, from "our books" on
 *   bench       `sit` "sits"
 *   bag         `zip` the bag is opened; `out` "takes out his book"
 *   book        `open` "opens"
 *   pencil      `write` "writes"
 *   eraser      `rub` "rubs out"
 *   clock       `tick` the two ticks; `time` "tells us the time"
 *   dustbin     `throw` "throws paper"; `bin` "in the dustbin"
 *   fan         `whirr`; `round` "round and round"
 *   bye         `names` the twelve; `bye` "Bye bye"
 */
const WHEN = {
  hello: { en: { word: 2.1, things: 3.3 }, hi: { word: 2.5, things: 4.1 }, mr: { word: 2.45, things: 4.4 }, or: { word: 3.1, things: 5.2 } },
  blackboard: { en: { word: 0.95, walk: 1.95, write: 2.45 }, hi: { word: 0.5, walk: 2.2, write: 2.95 }, mr: { word: 0.42, walk: 1.88, write: 2.6 }, or: { word: 0.7, walk: 1.8, write: 3.1 } },
  chalk: {
    en: { word: 0.85, walk: 1.72, abc: [2.62, 3.22, 3.7] }, hi: { word: 0.5, walk: 1.35, abc: [2.52, 3.05, 3.35] },
    mr: { word: 0.42, walk: 1.75, abc: [2.9, 3.25, 3.78] }, or: { word: 0.7, walk: 1.25, abc: [2.48, 2.72, 3.0] },
  },
  duster: { en: { word: 0.98, wipe: 2.05 }, hi: { word: 0.55, wipe: 2.2 }, mr: { word: 0.4, wipe: 2.2 }, or: { word: 0.65, wipe: 2.35 } },
  desk: {
    en: { word: 0.92, books: [2.1, 2.6, 3.1] }, hi: { word: 0.5, books: [2.2, 2.7, 3.25] },
    mr: { word: 0.42, books: [2.55, 3.1, 3.65] }, or: { word: 0.7, books: [2.2, 2.85, 3.45] },
  },
  bench: { en: { word: 1.1, sit: 2.3 }, hi: { word: 0.5, sit: 2.75 }, mr: { word: 0.42, sit: 2.6 }, or: { word: 0.65, sit: 2.75 } },
  bag: { en: { word: 1.0, zip: 1.75, out: 2.45 }, hi: { word: 0.48, zip: 2.0, out: 2.8 }, mr: { word: 0.42, zip: 2.4, out: 3.35 }, or: { word: 0.7, zip: 2.0, out: 2.7 } },
  book: { en: { word: 0.98, open: 2.12 }, hi: { word: 0.55, open: 2.75 }, mr: { word: 0.4, open: 3.3 }, or: { word: 0.65, open: 2.65 } },
  pencil: { en: { word: 0.88, write: 2.12 }, hi: { word: 0.55, write: 2.35 }, mr: { word: 0.42, write: 2.5 }, or: { word: 0.68, write: 2.6 } },
  eraser: { en: { word: 1.1, rub: 3.05 }, hi: { word: 0.45, rub: 2.4 }, mr: { word: 0.42, rub: 3.0 }, or: { word: 0.62, rub: 2.9 } },
  clockStep: { en: { word: 0.88, tick: [1.62, 2.05], time: 3.0 }, hi: { word: 0.52, tick: [1.3, 1.93], time: 2.9 }, mr: { word: 0.45, tick: [1.68, 2.25], time: 3.5 }, or: { word: 0.72, tick: [1.23, 1.58], time: 2.5 } },
  dustbin: { en: { word: 0.95, throw: 2.27, bin: 3.35 }, hi: { word: 0.55, throw: 2.1, bin: 3.3 }, mr: { word: 0.4, throw: 2.42, bin: 3.85 }, or: { word: 0.65, throw: 2.33, bin: 3.9 } },
  fan: { en: { word: 0.95, whirr: 1.5, round: 3.3 }, hi: { word: 0.55, whirr: 2.15, round: 3.5 }, mr: { word: 0.55, whirr: 1.8, round: 3.8 }, or: { word: 0.78, whirr: 1.52, round: 3.08 } },
  bye: {
    en: { word: 8.0, names: [0.42, 1.18, 1.8, 2.28, 2.8, 3.4, 3.88, 4.38, 5.1, 5.97, 6.55, 7.47], bye: 8.03 },
    hi: { word: 8.9, names: [0.3, 1.2, 1.85, 2.68, 3.27, 3.98, 4.47, 5.12, 5.83, 6.67, 7.25, 8.33], bye: 8.95 },
    mr: { word: 11.0, names: [0.23, 0.97, 1.77, 2.67, 3.52, 4.28, 5.2, 6.0, 6.97, 7.95, 9.05, 10.15], bye: 11.1 },
    or: { word: 11.5, names: [0.33, 1.48, 2.12, 2.95, 3.75, 4.6, 5.58, 6.55, 7.58, 8.5, 9.22, 10.72], bye: 11.57 },
  },
};

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the things of the classroom are shown on: one soft warm colour all round, overhead and underfoot, and nothing in it. The lesson stands one low stand in front of the child. ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/classthings.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff6e8', intensity: 1.15, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each body throws a short shadow back and to the right.' },
  light: { sky: '#fffdf8', ground: '#f0e0d0', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.5', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#ffdfc0', shade: '#8a5a3a', strength: 0, floor: 0.1 } },
  ],
};

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) step(each.say, each.length, { show: [PLAY] });

const plan = { steps: STEPS.map(({ act, word, hindi }) => ({ act, word, hindi, color: WORD_COLOUR, at: WHEN[act] })) };
const objects = [{ id: PLAY, build: 'kakshanatak', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Things in my classroom as one small play on a plain warm page (app/stages/kakshamanch.json): one low stand, a teacher in a sari, a boy and a girl in school uniform, and only the thing the voice is naming, big in the middle; its name at the upper left. ' +
    'BLACKBOARD: the teacher draws a line and a smiling sun. CHALK: she writes A, B, C, each as it is named. DUSTER: three strokes, and they are gone. DESK: the girl puts three books on it, one, two, three. BENCH: the boy walks up, sits down and swings his legs. BAG: he unzips it and takes his book out. ' +
    'BOOK: the girl opens a big one (A and an apple) and turns a page (B and a ball). PENCIL: she writes a, a, a. ERASER: she rubs them out, one by one. CLOCK: it stands in a wooden block, leans at "tick" and at "tock", then its hands go round from two to three. DUSTBIN: she picks up a ball of paper and drops it in, and then a second one; the lid swings each time. FAN: it starts at "whirr", spins to a blur at "round and round", and blows their hair. ' +
    'Last, the twelve stand in two rows, the fan over them, and each lights and hops as it is named. ' +
    'What happens is app/src/builders/kakshanatak.js (with kaksha-folk.js and kaksha-things.js); the words, and when the voice says each thing in each language (WHEN), come from tools/build/classthings.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} prop`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
