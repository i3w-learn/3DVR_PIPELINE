#!/usr/bin/env node
/**
 * Lay the "odd and even" lesson out on a plain page, and write its place.
 *
 *   node tools/build/oddeven.js
 *     writes app/stages/jodipage.json and app/lessons/math-lkg-odd-even.json
 *
 * It was footballs put two by two into the boxes of the counting board in
 * number land: a hall full of other things, small balls, and a red box to say
 * "left over". Now it is acted by children, who make pairs.
 *
 * The place (app/stages/jodipage.json): one pale blue all round, overhead and
 * underfoot, and nothing in it (app/src/builders/studio.js). The lesson is one
 * thing, `jodiplay` (app/src/builders/jodiplay.js): a low stand close to the
 * child, a pale round of light, ten small toy children, the number, and its
 * word on a card.
 *
 *    1 hello        all ten run in and wave; ODD and EVEN show as they are
 *                   said; at "Let us see" they run off
 *    2 1, odd       one child runs in, looks for a partner, finds nobody, waves
 *    3 2, even      a second in the same colour runs in; they join hands and hop
 *    4 3, odd       a child in blue comes; the red pair stays hand in hand
 *    ...            and so on, one new child a step, each step beginning
 *                   exactly as the last one ended
 *    9 8, even      the new pair is made in front, then climbs to the step behind
 *   11 10, even     the same; five pairs hop one after another, and all cheer
 *
 * ## The words
 *
 * Every line is the lesson's own, word for word in every language, so each
 * keeps the voice it was recorded with. They are written HERE, in English and
 * Hindi (`say`); Marathi and Odia come from raw/translations/. A clip is named
 * after its step (math-lkg-odd-even-s03.mp3).
 *
 * WHEN says, for each language, when things are said, read off the loudness of
 * each clip. Record a clip again and its line here must be read off again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-odd-even';
const STAGE = 'jodipage';

/** The page: a pale sky blue, which all five colours of the pairs stand clear of. */
const PAGE = '#d3e9f8';
/** The round of light behind the children, and the stand. */
const PLACE = { glow: '#eef8ff', stand: '#ffedd2', rim: '#f3c79d', step: '#fbe6cb' };

/** Orange for odd and teal for even, all through: the number and its word. No pair wears either. */
const ODD = { word: 'ODD', hindi: 'विषम', color: '#ee6a0c' };
const EVEN = { word: 'EVEN', hindi: 'सम', color: '#0a8794' };

/** The ten children, in the order they come. The two of a pair wear one colour. */
const RED = '#e5342f', BLUE = '#2b66e0', YELLOW = '#fbc51c', GREEN = '#35a844', PURPLE = '#8b46cf';
const LIGHT = '#e2ab7a', WARM = '#cf9160', DEEP = '#a86c42';
const BLACK = '#2a1a14', BROWN = '#4a2c1a';
const CHILDREN = [
  { cloth: RED, frock: true, kind: 'bunches', skin: WARM, hair: BLACK },
  { cloth: RED, frock: false, kind: 'short', skin: LIGHT, hair: BROWN },
  { cloth: BLUE, frock: false, kind: 'curls', skin: DEEP, hair: BLACK },
  { cloth: BLUE, frock: true, kind: 'plaits', skin: WARM, hair: BLACK },
  { cloth: YELLOW, frock: true, kind: 'bob', skin: LIGHT, hair: BROWN },
  { cloth: YELLOW, frock: false, kind: 'short', skin: DEEP, hair: BLACK },
  { cloth: GREEN, frock: false, kind: 'short', skin: WARM, hair: BLACK },
  { cloth: GREEN, frock: true, kind: 'bun', skin: DEEP, hair: BLACK },
  { cloth: PURPLE, frock: true, kind: 'bunches', skin: LIGHT, hair: BROWN },
  { cloth: PURPLE, frock: false, kind: 'curls', skin: WARM, hair: BLACK },
];

/** How long a step stays up, in milliseconds. Never shorter than it was; longer at 8 and 10, whose new pair also climbs to the step behind. */
const LENGTH = { hello: 8500, odd: 5500, even: 6000, 8: 7000, 10: 8500 };

const HELLO = {
  en: 'Hello kids! Some numbers are odd, and some are even. Let us see.',
  hi: 'नमस्ते बच्चो! कुछ संख्याएँ विषम होती हैं, और कुछ सम। चलो देखें।',
};
/** The lesson's own lines, as it has always said them. */
const say = (n) => (n % 2
  ? { en: `${n} — odd, one is left over.`, hi: `${n} — विषम।` }
  : { en: `${n} — even, every one has a pair.`, hi: `${n} — सम।` });

/**
 * When things are said, in seconds from the start of each step's clip.
 *
 *   hello     "odd", "even", "Let us see"
 *   a number  the number, its word, and the rest of the line. The Hindi voice
 *             has no more to say after the word: the act goes on a little
 *             after it by itself.
 */
const WHEN = {
  hello: { en: [2.7, 3.8, 4.5], hi: [3.0, 4.85, 5.33], mr: [3.08, 4.92, 5.83], or: [3.23, 5.05, 5.7] },
  1: { en: [0.45, 1.07, 1.65], hi: [0.3, 0.82, 1.5], mr: [0.2, 0.88, 1.68], or: [0.3, 1.0, 1.88] },
  2: { en: [0.47, 0.97, 1.48], hi: [0.3, 0.8, 1.5], mr: [0.23, 0.7, 1.25], or: [0.33, 1.02, 1.98] },
  3: { en: [0.5, 0.97, 1.4], hi: [0.3, 0.85, 1.5], mr: [0.2, 1.07, 1.95], or: [0.3, 0.9, 1.85] },
  4: { en: [0.5, 0.97, 1.4], hi: [0.3, 0.8, 1.5], mr: [0.23, 0.95, 1.35], or: [0.33, 0.85, 1.55] },
  5: { en: [0.47, 1.07, 1.5], hi: [0.3, 0.97, 1.6], mr: [0.2, 0.9, 1.77], or: [0.33, 1.0, 2.0] },
  6: { en: [0.47, 1.05, 1.5], hi: [0.3, 0.95, 1.6], mr: [0.33, 1.1, 1.6], or: [0.33, 1.12, 1.95] },
  7: { en: [0.42, 1.02, 1.45], hi: [0.3, 0.9, 1.6], mr: [0.35, 0.95, 1.75], or: [0.35, 1.15, 2.0] },
  8: { en: [0.45, 0.95, 1.45], hi: [0.3, 0.88, 1.6], mr: [0.2, 0.82, 1.45], or: [0.3, 1.07, 2.02] },
  9: { en: [0.42, 0.9, 1.43], hi: [0.3, 0.78, 1.5], mr: [0.2, 0.9, 1.7], or: [0.3, 1.07, 1.9] },
  10: { en: [0.45, 0.93, 1.4], hi: [0.3, 1.02, 1.6], mr: [0.2, 1.12, 1.65], or: [0.33, 1.12, 1.95] },
};

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page odd and even is played on: one pale blue all round, overhead and underfoot, and nothing in it. The lesson stands one low stand in front of the child, with a pale round of light behind it, ' +
    'and up to ten small toy children make pairs on it. Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/oddeven.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: a bright sky washes the colours of the clothes out.' },
  sun: { position: '-4 7.5 6', color: '#fff6e8', intensity: 1.3, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each child throws a short shadow back and to the right.' },
  light: { sky: '#ffffff', ground: '#e6e2dc', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0 -2.1', contact: 0.3, contactLift: 0.012 },
  start: { position: `0 ${1.25} 0`, facing: 0 },
  props: [
    // The unseen floor is kept tiny: a full one would cut the round of light in a hard line.
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3f6a8a', strength: 0, floor: 0.1 } },
  ],
};

/* ---------------------------------------------------------- the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const PLAY = 'jodiPlay';
step(HELLO, LENGTH.hello, { show: [PLAY] });
for (let n = 1; n <= 10; n += 1) step(say(n), LENGTH[n] ?? (n % 2 ? LENGTH.odd : LENGTH.even), { show: [PLAY] });

const plan = {
  place: PLACE,
  odd: ODD,
  even: EVEN,
  children: CHILDREN,
  // `long`: how many seconds the step lasts, so that everyone is at rest again before the next begins.
  steps: steps.map((s, i) => ({ ...(i ? { act: 'count', n: i } : { act: 'hello' }), long: s.duration / 1000, at: WHEN[i || 'hello'] })),
};

const objects = [
  { id: PLAY, build: 'jodiplay', contact: false, params: { plan: JSON.stringify(plan) }, position: at(0, 0.5, -2.1) },
];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Odd and even, acted by ten small toy children on a plain pale blue page (app/stages/jodipage.json, app/src/builders/jodiplay.js). Hello: all ten run in and wave, ODD and EVEN show as they are said, and they run off. ' +
    'Then one to ten, one new child a step, each step beginning exactly as the last one ended. The two of a pair wear one colour. When the number is odd the new child looks for a partner, finds nobody, and waves; ' +
    'when it is even the new child joins hands with the one who was left over, and the pairs hop one after another. The child left over is always in front at the right end; the fourth and fifth pairs are made there and then climb to a step behind. The number and the word (ODD orange, EVEN teal, with the Hindi) stand over them in one place. ' +
    'When each word is said in each language is in WHEN in tools/build/oddeven.js. Words and layout come from that tool: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
