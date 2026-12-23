#!/usr/bin/env node
/**
 * Lay the "places around us" lesson out as a walk down the road, on a plain
 * page, like a pop-up book.
 *
 *   node tools/build/places.js     writes app/stages/sairmanch.json and
 *                                  app/lessons/gk-lkg-places-around-us.json
 *
 * A sister and her brother walk on the spot on a low ribbon of road close to
 * the child, and the places come to them. At each one the walk stops, one toy
 * building front folds up behind the footpath, and what the voice says is
 * what happens there (app/src/builders/sairnatak.js):
 *
 *    1 hello     they walk hand in hand and wave; the road's dashes, the lamp
 *                posts and the trees slide past
 *    2 hospital  a white front with a red plus; the doctor comes out, then a
 *                boy with his arm in a bandage, well again; an ambulance
 *                rolls up and stops at the door
 *    3 police    a khaki front with a badge; the officer salutes; a ball gets
 *                away onto the road, he stops a car with his hand and brings
 *                the ball back
 *    4 post      a red front with an envelope; she posts a letter in the red
 *                letter box; the postman takes the letters and rides off
 *    5 bank      pillars and a gold coin; he tips his piggy bank over the
 *                counter, the coins go into the big safe, its door shuts
 *    6 school    a yellow front with a bell; children run up with their bags,
 *                learn their shapes at the board, then hopscotch and a ball
 *    7 temple    steps, a tower and a small saffron flag; a mother rings the
 *                bell; everyone folds their hands and bows
 *    8 park      a green gate and a fence; she swings, he slides
 *    9 station   a clock, a board, and rails where the road was; the train
 *                rolls in and everyone climbs in and waves
 *   10 bye       all eight fronts small, in two rows, each one lighting and
 *                hopping as its name is said
 *
 * Nobody is carried anywhere: the child stays where they are and the places
 * come to the two children on the ribbon. Each place has its name beside it,
 * always in the same spot, in solid letters with its Hindi on a card.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), and are
 * what the lesson has always said, in the same order, so the clips recorded
 * for them (gk-lkg-places-around-us-s01.mp3 …) still belong to them. Marathi
 * and Odia come from raw/translations/, as they do for every lesson. No step
 * is shorter than it was.
 *
 * The road the lesson used to walk (app/stages/stationroad.json, with
 * app/src/builders/places-plan.js and placeslife.js) is left where it is; no
 * lesson stands on it now.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-places-around-us';
const STAGE = 'sairmanch';

const font = await loadFont();
const tables = await loadTables();
const r3 = (n) => Math.round(n * 1000) / 1000;

/**
 * The ribbon: its top is 0.45 m up and the line the children walk along is
 * 2.55 m in front of the child. From a child's eye at 1.25 m their feet are
 * then just above the bar of words a teacher's flat screen has along its
 * bottom, they are about a third of the picture tall, and the building front
 * that stands 0.7 m behind them (2.3 m tall at its tallest) reaches 25
 * degrees above the eyes and 32 degrees to the right.
 */
const RIBBON = { x: 0, y: 0.45, z: -2.55 };

/**
 * A name: solid letters that stand still, and the Hindi on a pale card under
 * them with a clear gap. Every place's name is in the same spot, over the two
 * children on the left and beside the building, with letters of one height
 * (the height at which the longest word, HOSPITAL, fits). A name of two words
 * is two lines. The title of the first and last steps is in the middle, and
 * on the last step it is higher, over the roofs of the little town.
 */
const NAME = { card: 0.22, gap: 0.07, line: 0.07, foot: 1.93, x: -1.42, z: -3.3, widest: 2.0 };
const CARD = '#fffdf3';

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

/** A part to play that only waits, then pops up: a name comes when the voice says it. */
const popAt = (spot, t) => ({
  exact: true,
  path: [
    { t: 0, at: spot, size: 0.001 },
    { t: Math.max(0.05, t), at: spot, size: 0.001 },
    { t: t + 0.22, at: spot, size: 1.1 },
    { t: t + 0.4, at: spot, size: 1, stop: true },
  ],
});

/**
 * The ten steps: the act the play gives it, what is said, and the name by it.
 * `length` is the least a step may last; the lesson keeps the longer time
 * each step had before (they were long, for the walk), and the play uses it.
 */
const STEPS = [
  {
    key: 'Title', act: 'hello', length: 8500,
    say: { en: 'Hello kids! Let us walk down the road and see the places around us.', hi: 'नमस्ते बच्चो! चलो सड़क पर चलें और अपने आसपास की जगहें देखें।' },
    name: { words: ['PLACES'], hindi: 'हमारे आसपास की जगहें', color: '#e5502a', x: 0, comes: 0.4 },
  },
  {
    key: 'Hospital', act: 'hospital', length: 10000,
    say: { en: 'This is a hospital. Doctors make sick people well here. Here comes an ambulance!', hi: 'यह अस्पताल है। यहाँ डॉक्टर बीमार लोगों को ठीक करते हैं। देखो, एम्बुलेंस आ रही है!' },
    name: { words: ['HOSPITAL'], hindi: 'अस्पताल', color: '#e0392f' },
  },
  {
    key: 'Police', act: 'police', length: 8500,
    say: { en: 'This is a police station. The police keep us safe.', hi: 'यह पुलिस थाना है। पुलिस हमारी रक्षा करती है।' },
    name: { words: ['POLICE', 'STATION'], hindi: 'पुलिस थाना', color: '#27408b' },
  },
  {
    key: 'Post', act: 'post', length: 8500,
    say: { en: 'This is a post office. We post our letters here.', hi: 'यह डाकघर है। हम यहाँ अपनी चिट्ठियाँ डालते हैं।' },
    name: { words: ['POST', 'OFFICE'], hindi: 'डाकघर', color: '#d4491e' },
  },
  {
    key: 'Bank', act: 'bank', length: 8500,
    say: { en: 'This is a bank. We keep our money safe in a bank.', hi: 'यह बैंक है। हम अपने पैसे बैंक में सुरक्षित रखते हैं।' },
    name: { words: ['BANK'], hindi: 'बैंक', color: '#2a66b8' },
  },
  {
    key: 'School', act: 'school', length: 8500,
    say: { en: 'This is a school. Children go to school to learn and play.', hi: 'यह स्कूल है। बच्चे स्कूल में पढ़ने और खेलने जाते हैं।' },
    name: { words: ['SCHOOL'], hindi: 'स्कूल', color: '#7a3fc0' },
  },
  {
    key: 'Temple', act: 'temple', length: 8500,
    say: { en: 'This is a temple. People go to a temple to pray.', hi: 'यह मंदिर है। लोग मंदिर में पूजा करने जाते हैं।' },
    name: { words: ['TEMPLE'], hindi: 'मंदिर', color: '#e8711a' },
  },
  {
    key: 'Park', act: 'park', length: 8500,
    say: { en: 'This is a park. We play on the swing and the slide in the park.', hi: 'यह पार्क है। हम पार्क में झूला झूलते हैं और फिसलपट्टी पर खेलते हैं।' },
    name: { words: ['PARK'], hindi: 'पार्क', color: '#2f9e4f' },
  },
  {
    key: 'Station', act: 'station', length: 11000,
    say: { en: 'This is a railway station. We get on a train here. Here comes the train!', hi: 'यह रेलवे स्टेशन है। हम यहाँ से रेलगाड़ी में बैठते हैं। देखो, रेलगाड़ी आ गई!' },
    name: { words: ['RAILWAY', 'STATION'], hindi: 'रेलवे स्टेशन', color: '#b3432b' },
  },
  {
    key: 'Bye', act: 'bye', length: 9500,
    say: { en: 'Hospital, police station, post office, bank, school, temple, park and railway station. These are the places around us!', hi: 'अस्पताल, पुलिस थाना, डाकघर, बैंक, स्कूल, मंदिर, पार्क और रेलवे स्टेशन। ये हैं हमारे आसपास की जगहें!' },
    name: { words: ['PLACES'], hindi: 'हमारे आसपास की जगहें', color: '#e5502a', x: 0, foot: 2.42, comes: 0.3 },
  },
];

/** One height for every name's letters: the height at which the longest line of any of them fits. */
const LETTERS = Math.floor((NAME.widest / Math.max(...STEPS.flatMap((s) => s.name.words.map(wide)))) * 100) / 100;

/**
 * A name by a step: each of `words` is a line of solid letters, the last line
 * lowest and always at the same height, the Hindi on its card under it.
 */
function named(key, { words, hindi, color, x = NAME.x, foot = NAME.foot, comes = 0.85 }) {
  const base = foot + NAME.card + NAME.gap;
  const made = words.map((word, i) => {
    const y = r3(base + (words.length - 1 - i) * (LETTERS + NAME.line));
    return {
      id: `word${key}${words.length > 1 ? 'AB'[i] : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: LETTERS, depth: r3(LETTERS * 0.14), drop: 0, color, float: false, shadow: false, spacing: SPACING },
      position: at(x, y, NAME.z),
      perform: popAt([x, y, NAME.z], comes + i * 0.12),
    };
  });
  made.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: NAME.card, card: CARD },
    position: at(x, foot, NAME.z),
    perform: popAt([x, foot, NAME.z], comes + 0.25),
  });
  return made;
}

/**
 * The last line names the eight places one after another. When each name is
 * said, in seconds from the start of the step, measured on each language's
 * own clip; and when the sentence after the names begins.
 */
const NAMED = {
  en: [0.45, 1.1, 2.1, 3.0, 3.65, 4.2, 4.9, 5.45],
  hi: [0.35, 1.0, 2.05, 2.95, 3.6, 4.25, 5.0, 5.5],
  mr: [0.3, 1.6, 2.4, 3.3, 4.15, 4.95, 5.8, 6.7],
  or: [0.4, 1.55, 2.1, 2.7, 3.45, 4.0, 4.95, 5.6],
};
const AFTER = { en: 6.9, hi: 6.65, mr: 8.3, or: 7.55 };

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the walk down the road is played on: one soft sky blue all round, overhead and underfoot, and nothing in it. The lesson stands one low ribbon of road in front of the child, with a sister and her brother on its footpath, ' +
    'and folds one toy building front up behind them at each place. Drawn by app/src/builders/studio.js; the play is app/src/builders/sairnatak.js. WRITTEN BY tools/build/places.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff4e2', intensity: 1.25, _comment: 'To the child\'s left, in front of the ribbon and above it: every face and every building front is in the light, and each thing throws a short shadow back and to the right.' },
  light: { sky: '#fbfdff', ground: '#e9eef2', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 6, mapSize: 3072, centre: '0 0 -2.6', contact: 0.3, contactLift: 0.012, _comment: 'Everything that matters is within three metres of the middle of the ribbon, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#d3ebfb', shade: '#5a7a9a', strength: 0 } },
  ],
};

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const times = (table) => Object.entries(table).map(([lang, t]) => `${lang}:${[t].flat().join(' ')}`).join(';');
const play = {
  id: 'sairPlay', build: 'sairnatak', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), high: RIBBON.y, named: times(NAMED), after: times(AFTER) },
  position: at(RIBBON.x, RIBBON.y, RIBBON.z),
};
const objects = [play];

for (const s of STEPS) {
  const name = named(s.key, s.name);
  objects.push(...name);
  step(s.say, s.length, { show: [play.id, ...name.map((o) => o.id)] });
}
// The first step is one long walk: it ends where the walk of the second step begins.
play.params.walk = steps[0].duration / 1000;

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'A walk down the road as a pop-up book on a plain page (app/src/builders/sairnatak.js): a sister and her brother walk on the spot on a low ribbon of road close to the child, and the places come to them. ' +
    'At each place the walk stops, one toy building front folds up behind the footpath, and what the voice says happens: the doctor and a boy made well, and the ambulance that rolls up; the officer who salutes, stops a car with his hand and brings back a ball; ' +
    'a letter posted in the red letter box, and the postman who rides off with it; a piggy bank tipped out over the counter and the coins shut in the big safe; children who run up to school, learn their shapes and play; ' +
    'a mother who rings the temple bell, and folded hands; a swing and a slide in the park; the train that rolls in at the station, and everyone climbing in to wave. ' +
    'Last, all eight fronts small in two rows, each lighting and hopping as its name is said (timed on each language\'s own clip). ' +
    'Nobody is carried anywhere: there are no `stand` moves. One name by each place, always in the same spot, in solid letters with its Hindi on a card. ' +
    'The words are what the lesson has always said, so the clips are the old ones, and no step is shorter than it was. Words and layout come from tools/build/places.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json; letters ${LETTERS} m`);
