#!/usr/bin/env node
/**
 * Lay the "opposites" lesson out on the park lawn.
 *
 *   node tools/build/opposites.js     rewrites app/lessons/math-lkg-opposites.json
 *
 * The lesson that gathers the opposites up: big and small, long and short,
 * full and empty, hot and cold, one pair after another, each pair with the
 * things the child met in that pair's own lesson (an elephant and a rabbit, a
 * train and an auto, a glass of juice and an empty glass, a cup of tea and an
 * ice cream). "Hello kids!" first; then ONE thing alone with its word in
 * solid letters over it, then its opposite alone with its word.
 *
 * In every pair the first word is orange and its opposite purple, so that
 * "opposite" is something the child sees happen four times over.
 *
 * The place is the park of the nursery opposites (app/stages/sizepark.json).
 * The big things stand on the grass; the glass, the cup and the ice cream
 * stand on a chowki, a low wooden seat, far bigger than life.
 *
 * The sentences that name the things are the lesson's old ones, word for
 * word, so they keep their recorded voice. The words are written HERE, in
 * English and Hindi (`say`); Marathi and Odia come from raw/translations/.
 * A clip is named after its step (math-lkg-opposites-s03.mp3).
 */

import fs from 'node:fs/promises';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { vapour, write } from '../lib/opposites.js';
import { LIBRARY_FILE, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-opposites';
const plan = lawnPlan();
// OPPOSITES is a long word: on the title line it is written a little smaller than a pair of short words is.
plan.title.letters.even = 0.66;

/** The first word of a pair, and its opposite. */
const FIRST = SIZE_COLOURS.first;
const OTHER = SIZE_COLOURS.second;

const WORDS = {
  opposites: { word: 'OPPOSITES', hindi: 'उल्टा', color: '#c2185b', style: 'even' },
  big: { word: 'BIG', hindi: 'बड़ा', color: FIRST, style: 'even' },
  small: { word: 'SMALL', hindi: 'छोटा', color: OTHER, style: 'even' },
  long: { word: 'LONG', hindi: 'लंबा', color: FIRST, style: 'even' },
  short: { word: 'SHORT', hindi: 'छोटा', color: OTHER, style: 'even' },
  full: { word: 'FULL', hindi: 'भरा', color: FIRST, style: 'even' },
  empty: { word: 'EMPTY', hindi: 'ख़ाली', color: OTHER, style: 'even' },
  hot: { word: 'HOT', hindi: 'गरम', color: FIRST, style: 'even' },
  cold: { word: 'COLD', hindi: 'ठंडा', color: OTHER, style: 'even' },
};

/** The title over the lawn at the start and the end. */
const TITLE = { words: ['opposites'], hindi: 'उल्टा' };

/** An animal or a vehicle rocks a little from side to side; a glass turns slowly. */
const ROCK = { period: 11, swing: 22 };
const SWAY = { period: 14, swing: 4 };
const SPIN = 16;

/**
 * The things, as each pair's own lesson stands them (tools/build/bigsmall.js,
 * longshort.js, fullempty.js, hotcold.js), and how tall each is, in metres.
 */
const THINGS = {
  elephant: { model: 'realelephant', tall: 3, face: 50, clip: 'Stand_01', turn: ROCK },
  rabbit: { model: 'realrabbit', tall: 0.92, stands: 0.66, face: 55, clip: 'Rabbit|jackrabbit_idle_03', turn: ROCK },
  train: { model: 'realmetrotrain', tall: 1.15, face: 90, turn: SWAY },
  auto: { model: 'realauto', tall: 1.35, face: 90, turn: { period: 12, swing: 9 } },
  glassFull: { model: 'realjuicefull', tall: 1.2, turn: SPIN },
  glassEmpty: { model: 'realjuiceempty', tall: 1.2, turn: SPIN },
  tea: { model: 'realteacup', tall: 0.66 },
  icecream: { model: 'realicecream', tall: 1.4 },
};

/** The chowki the small things stand on: where it is, how high its top is, and how wide and deep. */
const STAND = { x: 0, z: -4, top: 0.45, wide: 2, deep: 1.15 };

/**
 * Where things stand. An elephant is far off and a rabbit near, a train
 * further off than an auto (as in their own lessons); the small things are
 * on the chowki. `both` is the elephant and the rabbit together, for the
 * greeting and the end.
 */
const SPOT = {
  elephant: plan.alone.far,
  rabbit: plan.alone.near,
  train: { x: 0, z: -6.6 },
  auto: { x: 0, z: -5.2 },
  stand: { x: STAND.x, y: STAND.top, z: STAND.z + 0.05 },
  both: plan.apart,
};

/** How high a word hangs over a vehicle: the same over the train and the auto. */
const HANG = 2.0;

/** Steam over the tea, and the cold mist that rolls off the ice cream (app/src/builders/vapour.js). */
const STEAM = { height: 0.9, size: 0.34, puffs: 12, life: 3.4, opacity: 0.85 };
const MIST = { sink: true, color: '#9fd6ff', height: 1.0, size: 0.48, puffs: 18, life: 4.6, opacity: 1 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6500, bye: 12000 };

/** The checker counts everything the lesson places at once, and twice over because the park has sun shadows. */
const BUDGET = {
  triangles: 520000,
  drawCalls: 190,
  distinctProps: 17,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows one thing, and the greeting two. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four, as for every opposites lesson. ' +
    'This lesson gathers four pairs up, so it brings eight things and a chowki where each pair\'s own lesson brings four: the elephant, the rabbit, the train and the auto are the ones the nursery lessons already use, and the other five are small.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/** The chowki's own model is a small stool; it is stretched to the size in STAND (as tools/build/festivals.js does). */
const stool = library.realchowki;
const CHOWKI = {
  id: 'chowki', model: 'realchowki',
  position: at(STAND.x, 0, STAND.z),
  scale: at(STAND.wide / stool.width, STAND.top / stool.height, STAND.deep / stool.depth),
};

// Everything the lesson places.
const heading = title('Title', TITLE);

// Big and small.
const elephant = thing('elephant', 'elephant', SPOT.elephant);
const rabbit = thing('rabbit', 'rabbit', SPOT.rabbit);
const big = [elephant, ...label('Big', 'big', elephant)];
const small = [rabbit, ...label('Small', 'small', rabbit)];

// Long and short. रेलगाड़ी is feminine in Hindi, so its card says लंबी.
const train = thing('train', 'train', SPOT.train);
const auto = thing('auto', 'auto', SPOT.auto);
const long = [train, ...label('Long', 'long', { ...train, top: HANG }, 'लंबी')];
const short = [auto, ...label('Short', 'short', { ...auto, top: HANG })];

// Full and empty: one glass, with juice and without.
const glassFull = thing('glassFull', 'glassFull', SPOT.stand);
const glassEmpty = thing('glassEmpty', 'glassEmpty', SPOT.stand);
const full = [CHOWKI, glassFull, ...label('Full', 'full', glassFull)];
const empty = [CHOWKI, glassEmpty, ...label('Empty', 'empty', glassEmpty)];

// Hot and cold: steam rises from the tea and its word hangs over the steam; mist rolls off the ice cream, behind it.
const tea = thing('tea', 'tea', SPOT.stand);
const icecream = thing('icecream', 'icecream', SPOT.stand);
const steam = vapour('teaSteam', tea, 0.66, STEAM);
const mist = vapour('icecreamMist', icecream, 0.44, { ...MIST, lift: -THINGS.icecream.tall * 0.15, forward: -0.16 });
const hot = [CHOWKI, tea, steam, ...label('Hot', 'hot', { ...tea, top: tea.top + STEAM.height * 0.85 })];
const cold = [CHOWKI, icecream, mist, ...label('Cold', 'cold', icecream, 'ठंडी')];

// For the greeting and the end: the elephant and the rabbit together.
const elephantToo = thing('elephantToo', 'elephant', SPOT.both.far);
const rabbitToo = thing('rabbitToo', 'rabbit', SPOT.both.near);
const pair = [elephantToo, rabbitToo];

const placed = [...new Set([...heading, ...big, ...small, ...long, ...short, ...full, ...empty, ...hot, ...cold, ...pair])];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const show = (...groups) => ({ show: ids(groups.flat()) });

// "Hello kids!": the title, over a big thing and a small one.
step({ en: 'Hello kids! Today we will learn opposites.', hi: 'नमस्ते बच्चो! आज हम उल्टे शब्द सीखेंगे।' }, LENGTH.hello, show(heading, pair));

// Big, and its opposite.
step({ en: 'This is big.', hi: 'यह बड़ा है।' }, LENGTH.one, show(big));
step({ en: 'And this is small — the opposite of big.', hi: 'और यह छोटा — बड़े का उल्टा।' }, LENGTH.one, show(small));

// Long, and its opposite.
step({ en: 'This is long.', hi: 'यह लंबा है।' }, LENGTH.one, show(long));
step({ en: 'And this is short — the opposite of long.', hi: 'और यह छोटा — लंबे का उल्टा।' }, LENGTH.one, show(short));

// Full, and its opposite.
step({ en: 'This is full.', hi: 'यह भरा है।' }, LENGTH.one, show(full));
step({ en: 'And this is empty — the opposite of full.', hi: 'और यह ख़ाली — भरे का उल्टा।' }, LENGTH.one, show(empty));

// Hot, and its opposite.
step({ en: 'This is hot.', hi: 'यह गरम है।' }, LENGTH.one, show(hot));
step({ en: 'And this is cold — the opposite of hot.', hi: 'और यह ठंडा — गरम का उल्टा।' }, LENGTH.one, show(cold));

// The end: the four pairs said once more, under the title.
step(
  {
    en: 'Big and small. Long and short. Full and empty. Hot and cold. These are opposites.',
    hi: 'बड़ा और छोटा। लंबा और छोटा। भरा और ख़ाली। गरम और ठंडा। ये सब उल्टे शब्द हैं।',
  },
  LENGTH.bye, show(heading, pair),
);

await write(file, {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The LKG opposites run on, one lesson into the next.
  next: 'math-lkg-same-different',
  notes:
    'Four pairs of opposites on the park lawn. "Hello kids!" first, under the word OPPOSITES, with an elephant and a rabbit. ' +
    'Then one thing alone under its word, and its opposite alone under its word: an elephant (BIG) and a rabbit (SMALL), a train (LONG) and an auto (SHORT), ' +
    'a glass of juice (FULL) and the same glass empty (EMPTY), a cup of tea with steam rising from it (HOT) and an ice cream with cold mist rolling off it (COLD). ' +
    'The first word of every pair is orange and its opposite purple. The glass, the cup and the ice cream stand on a chowki, far bigger than life. ' +
    'The sentences that name the things are the old ones, word for word. Words and layout both come from tools/build/opposites.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
});
