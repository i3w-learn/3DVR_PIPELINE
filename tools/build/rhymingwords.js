#!/usr/bin/env node
/**
 * Lay the rhyming words lesson out as a toy train on a plain page.
 *
 *   node tools/build/rhymingwords.js    writes app/stages/tukrail.json
 *                                       and app/lessons/eng-ukg-rhyming-words.json
 *
 * "Rhyming words sound the same at the end." The page is one pale sky colour
 * all round. In front of the child, low and close, runs a green bank with a
 * toy track on it, and on the track a small friendly engine pulls six open
 * wagons. Each wagon is one colour and carries one rhyme as a little picture
 * that is acted as its line is said:
 *
 *   a cat on a mat        the cat hops onto the mat and settles
 *   a frog on a log       the frog hops up onto the log
 *   a goat in a boat      the goat jumps into the boat, which rocks
 *   a bee in a tree       the bee flies round the tree and lands on a blossom
 *   a mouse in a house    the mouse runs in at the door and looks out of the window
 *   a duck and a truck    the duck waddles up beside the truck
 *
 * Over the wagon stand its two words in solid small letters, one over each
 * thing: the beginning of each in one quiet dark colour, the END that is the
 * same (-at, -og, -oat, -ee, -ouse, -uck) in the wagon's own bright colour in
 * both words. Each word comes up as its thing is first named and hops when it
 * is said again; at "rhyme" the two bright ends swell together, the two
 * riders bounce together and a few stars come out. The Hindi of each thing is
 * painted on the side of the wagon under it. Then the train rolls on by one
 * wagon. A pale round of light stands on the page behind the wagon being
 * taught; the wagons either side of it are washed pale.
 *
 * The first and the last step show the whole train small, as a toy train is
 * put away on two shelves: the engine and three wagons on a shelf, three
 * wagons on the bank under them. In the last step each wagon lights and hops
 * as its pair is said, its two words one over the other with their ends in
 * line; then the engine toots hearts of steam and the train rolls away.
 *
 * Everything seen is drawn by `rhymetrain` (app/src/builders/rhymetrain.js)
 * from the `plan` written here: there is no model in this lesson. The four
 * languages say a line at different speeds, so the moments at which things
 * happen (`CUES`, in seconds of the step) are given for each language; they
 * were read off the clips (where each word begins) and must be read again if
 * a clip is ever recorded again.
 *
 * (Until 23 December 2026 this lesson was on the sandy bank of a backwater,
 * app/stages/kayalkinara.json, with photographed animals among palms, houses
 * and a truck: the animals were small and far apart and the words hung over
 * roofs and trees. That stage is left as it was.)
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (eng-ukg-rhyming-words-s04.mp3): moving a step means recording again from
 * that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-rhyming-words';
const STAGE = 'tukrail';

/** The page, and how far in front of the child the track is. */
const PAGE = '#d9edfb';
const TRACK = { z: -2.3 };
/** The round of light: how far behind the track it stands, and how big it is behind one wagon and behind the whole train. */
const GLOW = { z: -3.4, one: { y: 1.08, radius: 1.26 }, all: { x: -0.05, y: 1.5, radius: 3.4 } };
/** How high the shelf is when the whole train is shown small: under the lesson's name in the hello, and with every wagon's words at the end. */
const SHELF = [1.18, 1.6];

/**
 * The six pairs, in the order they are said. `cut` is how many letters each
 * word has before the end the two share; `hi` is what each thing is in Hindi;
 * `noise` is how long the animal's own sound is, in seconds.
 */
const PAIRS = [
  { a: 'cat', b: 'mat', cut: [1, 1], hi: ['बिल्ली', 'चटाई'], color: '#1463e0', sound: 'cat.mp3', noise: 1.5 },
  { a: 'frog', b: 'log', cut: [2, 1], hi: ['मेंढक', 'लट्ठा'], color: '#f76707', sound: 'frog.mp3', noise: 1.3 },
  { a: 'goat', b: 'boat', cut: [1, 1], hi: ['बकरी', 'नाव'], color: '#7b3fc4', sound: 'goat.mp3', noise: 1.7 },
  { a: 'bee', b: 'tree', cut: [1, 2], hi: ['मधुमक्खी', 'पेड़'], color: '#e64980', sound: 'bee.mp3', noise: 2.5 },
  { a: 'mouse', b: 'house', cut: [1, 1], hi: ['चूहा', 'घर'], color: '#2f9e44' },
  { a: 'duck', b: 'truck', cut: [1, 2], hi: ['बत्तख', 'ट्रक'], color: '#e03131', sound: 'duck.mp3', noise: 2.8 },
];

/**
 * When things are said, in seconds of the step, for each language.
 *
 *   hello   `listen`: when the first wagon comes to the front; `c1`, `c2`:
 *           "cat", "mat"
 *   pairs   for each pair [a, b, w1, w2, r, e]: the first thing is named, the
 *           second thing is named, the two words are said again, "… and …
 *           rhyme" begins, the line ends
 *   bye     `on`: for each pair, when its two words are said; `well`: "Well
 *           done"; `end`: the line ends
 *
 * The Hindi clip of the last step stops for three seconds after its third
 * word and then says the rest fast: its moments after that are a best guess.
 */
const CUES = {
  en: {
    hello: { listen: 4.46, c1: 5.36, c2: 5.86 },
    pairs: [
      [0.46, 1.2, 2.1, 2.66, 3.34, 4.8], [0.45, 1.1, 1.94, 2.44, 3.22, 4.5], [0.46, 1.0, 1.78, 2.28, 2.88, 5.0],
      [0.46, 1.0, 1.78, 2.38, 3.1, 4.4], [0.44, 1.1, 1.92, 2.64, 3.02, 4.9], [0.44, 1.4, 2.28, 3.04, 3.76, 6.0],
    ],
    bye: { on: [[0.42, 0.82], [1.58, 1.98], [2.64, 3.2], [3.9, 4.36], [4.86, 5.36], [6.02, 6.56]], well: 7.04, end: 8.8 },
  },
  hi: {
    hello: { listen: 6.04, c1: 6.94, c2: 7.58 },
    pairs: [
      [0.28, 1.62, 4.1, 4.58, 5.3, 7.0], [0.3, 1.96, 4.78, 5.42, 6.12, 8.2], [0.26, 1.94, 5.14, 5.8, 6.58, 8.5],
      [0.3, 2.2, 4.72, 5.04, 5.84, 7.1], [0.3, 1.56, 3.64, 4.3, 4.98, 6.6], [0.3, 1.5, 3.32, 3.82, 4.54, 7.8],
    ],
    bye: { on: [[0.28, 0.86], [1.46, 1.95], [5.14, 5.6], [5.9, 6.2], [6.7, 7.0], [7.4, 7.7]], well: 8.58, end: 9.5 },
  },
  mr: {
    hello: { listen: 5.76, c1: 6.66, c2: 7.24 },
    pairs: [
      [0.2, 1.32, 4.88, 6.02, 6.74, 9.2], [0.3, 2.36, 4.98, 5.72, 6.8, 10.1], [0.22, 1.54, 4.04, 4.88, 5.74, 7.9],
      [0.3, 2.06, 3.86, 4.68, 5.34, 8.2], [0.2, 1.88, 3.66, 4.54, 5.44, 10.8], [0.2, 1.7, 3.3, 4.04, 4.76, 7.7],
    ],
    bye: { on: [[0.2, 0.7], [1.6, 2.05], [2.56, 2.95], [3.3, 3.68], [4.04, 4.5], [5.06, 5.5]], well: 6.4, end: 8.3 },
  },
  or: {
    hello: { listen: 4.5, c1: 5.4, c2: 5.8 },
    pairs: [
      [0.32, 2.04, 3.9, 4.76, 5.38, 7.7], [0.38, 2.18, 4.7, 5.6, 6.36, 7.7], [0.32, 1.64, 3.16, 3.66, 4.34, 6.8],
      [0.32, 2.14, 3.48, 3.96, 4.66, 6.0], [0.32, 1.76, 3.34, 4.18, 5.36, 6.9], [0.32, 1.84, 3.26, 3.92, 4.48, 7.1],
    ],
    bye: { on: [[0.32, 0.78], [1.32, 1.84], [2.68, 3.32], [3.64, 4.24], [5.08, 5.6], [6.32, 6.82]], well: 7.16, end: 7.7 },
  },
};

const tables = await loadTables();

/**
 * The steps. A step is long enough, in every language, for its line, for the
 * animal's own sound after the line, and for the train to roll on; the last
 * one for the engine's horn after "Well done, kids!". (No step is shorter
 * than it was: the clips cannot be recorded again.)
 */
const STEPS = [
  {
    act: 'hello', length: 10500,
    say: {
      en: 'Hello kids! Rhyming words sound the same at the end. Listen: cat, mat! Let\'s look!',
      hi: 'नमस्ते बच्चो! तुकांत शब्दों का आख़िरी हिस्सा एक जैसा सुनाई देता है। सुनो: कैट, मैट! चलो देखें!',
    },
  },
  {
    act: 'catmat', length: 11500,
    say: { en: 'A cat on a mat. Cat, mat! Cat and mat rhyme.', hi: 'कैट यानी बिल्ली, मैट यानी चटाई। कैट, मैट! कैट और मैट की तुक मिलती है।' },
  },
  {
    act: 'froglog', length: 12000,
    say: { en: 'A frog on a log. Frog, log! Frog and log rhyme.', hi: 'फ्रॉग यानी मेंढक, लॉग यानी लकड़ी का लट्ठा। फ्रॉग, लॉग! फ्रॉग और लॉग की तुक मिलती है।' },
  },
  {
    act: 'goatboat', length: 11500,
    say: { en: 'A goat in a boat. Goat, boat! Goat and boat rhyme.', hi: 'गोट यानी बकरी, बोट यानी नाव। गोट, बोट! गोट और बोट की तुक मिलती है।' },
  },
  {
    act: 'beetree', length: 11500,
    say: { en: 'A bee in a tree. Bee, tree! Bee and tree rhyme.', hi: 'बी यानी मधुमक्खी, ट्री यानी पेड़। बी, ट्री! बी और ट्री की तुक मिलती है।' },
  },
  {
    act: 'mousehouse', length: 13000,
    say: { en: 'A mouse in a house. Mouse, house! Mouse and house rhyme.', hi: 'माउस यानी चूहा, हाउस यानी घर। माउस, हाउस! माउस और हाउस की तुक मिलती है।' },
  },
  {
    act: 'ducktruck', length: 12000,
    say: { en: 'A duck and a truck. Duck, truck! Duck and truck rhyme.', hi: 'डक यानी बत्तख, ट्रक यानी ट्रक। डक, ट्रक! डक और ट्रक की तुक मिलती है।' },
  },
  {
    act: 'bye', length: 14500,
    say: {
      en: 'Cat, mat. Frog, log. Goat, boat. Bee, tree. Mouse, house. Duck, truck. Well done, kids!',
      hi: 'कैट, मैट। फ्रॉग, लॉग। गोट, बोट। बी, ट्री। माउस, हाउस। डक, ट्रक। शाबाश बच्चो!',
    },
  },
];

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** A colour a little of the way from white to `color`: the round of light takes a breath of its wagon's colour. */
function tint(color, much) {
  const n = parseInt(color.slice(1), 16);
  const part = (shift) => Math.round(255 + (((n >> shift) & 255) - 255) * much).toString(16).padStart(2, '0');
  return `#${part(16)}${part(8)}${part(0)}`;
}
/** A moment for each language, as `rhymeglow` reads it. */
const each = (pick) => Object.entries(CUES).map(([lang, cues]) => `${lang}:${Math.round(pick(cues) * 100) / 100}`).join(' ');

/*
 * What the lesson itself places: the round of light, one for each step. It
 * also carries the step's own sound (the cat's mew, the engine's horn), which
 * the train asks for when its moment comes.
 */
const objects = [];
STEPS.forEach((one, n) => {
  // The hello ends with the first wagon in front: its round of light is that wagon's.
  const pair = PAIRS[Math.max(0, n - 1)];
  const sound = n >= 1 ? PAIRS[n - 1]?.sound : null;
  const whole = n === STEPS.length - 1;
  const where = whole ? GLOW.all : GLOW.one;
  const glow = {
    id: `glow${n + 1}`, build: 'rhymeglow', contact: false, castShadow: false,
    position: at(where.x ?? 0, where.y, GLOW.z),
    params: {
      radius: where.radius,
      // (Behind the blue wagon it is white: a breath of blue on this page is the page.)
      color: whole || n <= 1 ? '#ffffff' : tint(pair.color, 0.1),
      strength: whole ? 0.75 : 1,
      // In the hello it comes up as the first wagon comes to the front; behind a wagon it goes as the train rolls on.
      from: n === 0 ? each((cues) => cues.hello.listen + 0.45) : '0.15',
      until: n === 0 || whole ? '999' : String(one.length / 1000 - (n === PAIRS.length ? 1.7 : 1.3)),
    },
    ...(sound ? { sound } : {}),
    ...(whole ? { sound: 'trainhorn.mp3' } : {}),
  };
  objects.push(glow);
  step(one.say, one.length, { show: [glow.id] });
});

const plan = {
  page: PAGE,
  pairs: PAIRS.map(({ a, b, cut, hi, color }) => ({ a, b, cut, hi, color })),
  noise: PAIRS.map((pair) => pair.noise ?? 0),
  title: 'RHYMING WORDS',
  titleHi: 'तुकांत शब्द',
  titleAt: [-0.05, 2.02],
  shelf: SHELF,
  long: steps.map((one) => one.duration / 1000),
  sounds: objects.map((glow) => (glow.sound ? glow.id : null)),
  cues: CUES,
};

const stage = {
  id: STAGE,
  _comment:
    'The page the rhyme train runs on: one pale sky colour all round, overhead and underfoot, and nothing on it but the train. ' +
    'In front of the child, low and close, a green bank with a toy track; on it a small engine and six open wagons, each with the two things of one rhyme and their two words. ' +
    'All of it is drawn by app/src/builders/rhymetrain.js from the plan below, which tools/build/rhymingwords.js writes: change it there. The photographed sky is kept only for its light.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6, _comment: 'Low: a bright sky washes the toys\' colours out.' },
  sun: { position: '-4 8 7', color: '#fff4e2', intensity: 1.7, _comment: 'To the child\'s left, in front of the train and above it: every face is in the light, and each thing throws a short soft shadow back and to the right.' },
  light: { sky: '#ffffff', ground: '#e4f1d6', intensity: 0.55 },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, TRACK.z), contact: 0.3, _comment: 'The part of the train the child looks at is a few metres wide.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, strength: 0 }, _comment: 'No shadows on the floor: the train stands on its bank, and a shadow on the page far behind it is a smudge.' },
    { build: 'rhymetrain', position: at(0, 0, TRACK.z), contact: false, params: { plan: JSON.stringify(plan) } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Rhyming words as a toy train on a plain pale page (app/stages/tukrail.json): a small engine with a smiling driver and six open wagons, each one colour, each carrying one rhyme as a little picture. ' +
    '"Hello kids!": the whole train rolls in small on two tracks under the lesson\'s name; at "Listen: cat, mat!" the first wagon comes to the front, life-size, and its two words come up and flash their end. ' +
    'Then a pair a step, its wagon in the middle with a round of light behind it and the wagons either side washed pale: a cat hops onto a mat and settles; a frog hops onto a log; a goat jumps into a boat that rocks; a bee flies round a tree and lands on a blossom; a mouse runs into a house and looks out of the window; a duck waddles up beside a truck. ' +
    'Over the wagon its two words in solid small letters, the beginning dark and the end they share (-at, -og, -oat, -ee, -ouse, -uck) in the wagon\'s bright colour in both: each comes up as its thing is named, hops when it is said again, and at "rhyme" the two ends swell together and the two riders bounce. The Hindi of each thing is painted on the wagon under it. After the line the animal makes its own sound, and the train rolls on by one wagon. ' +
    'Last, all six: the train stands small on its two tracks, each wagon lights and hops as its pair is said, and at "Well done, kids!" the engine toots hearts of steam and the train rolls away. ' +
    'Everything is drawn by `rhymetrain` (app/src/builders/rhymetrain.js); the lesson\'s own objects are only the round of light of each step, which also carries that step\'s sound. Words, colours and the moments things happen at all come from tools/build/rhymingwords.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps (${steps.map((one) => one.duration / 1000).join(', ')} s)`);
