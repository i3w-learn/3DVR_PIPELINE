#!/usr/bin/env node
/**
 * Lay the "wide and narrow" lesson out on the park lawn.
 *
 *   node tools/build/widenarrow.js     rewrites app/lessons/math-nur-wide-narrow.json
 *
 * One of the opposites (big and small was the first: see
 * tools/build/bigsmall.js, which this copies). "Hello kids!", then ONE wide
 * thing alone with the word WIDE over it (a road, with a bus on it), ONE
 * narrow thing alone with the word NARROW (a footpath, with a cycle on it),
 * then the two side by side. Then the same again with two doors, so the
 * child sees that wide and narrow are about how far it is across a thing and
 * not about roads.
 *
 * The road and the path are laid on the lawn for the lesson and run straight
 * away from the child to the park's own footpath: how wide a road is shows
 * best looking along it. The bus and the cycle are there to measure by: a
 * bus has room to spare on the road, and the path is only just wider than
 * the cycle.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-nur-wide-narrow-s03.mp3), so adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-nur-wide-narrow';
const plan = lawnPlan();

/** The two words, each always in its own colour, both written the same size. */
const WORDS = {
  wide: { word: 'WIDE', hindi: 'चौड़ा', color: SIZE_COLOURS.first, style: 'even' },
  narrow: { word: 'NARROW', hindi: 'सँकरा', color: SIZE_COLOURS.second, style: 'even' },
};

/** The title over the lawn at the start and the end. */
const TITLE = { words: ['wide', 'narrow'], hindi: 'चौड़ा और सँकरा' };

/** A door rocks a little way to each side of facing the child: edge on, a door has no width to see. */
const ROCK = { period: 11, swing: 16 };

/**
 * The road and the path. Both start a little in front of the child and end
 * where the park's own footpath crosses the far side of the lawn (z -12.4),
 * so they are roads that go somewhere. `width` is the lesson: the road is
 * more than four times as wide as the path.
 */
const WAY = {
  from: -1.2,
  to: -12.4,
  /** A hair above the park's own paths, so the two do not flicker where they meet. */
  lift: 0.012,
  road: { width: 4.6, surface: 'asphalt', lane: true, kerb: 0.1, repeat: 5 },
  path: { width: 1, surface: 'paving', lane: false, kerb: 0.08, repeat: 9 },
};

/**
 * The things, and how tall each stands (`tall`, in metres). The bus is a
 * little under life size and takes up less than half the road; the cycle is
 * a little over life size and nearly fills the path. The two doors are one
 * door, the one pulled out to twice its width and the other pushed in to
 * half, and both as tall.
 *
 * `face` 0 is facing the child, which is the way the road runs. The cycle is
 * turned a little so it is not seen dead ahead, where a cycle is a line.
 */
const THINGS = {
  bus: { model: 'realbus', tall: 2, face: 0 },
  cycle: { model: 'realbicycle', tall: 1.3, face: 28 },
  wideDoor: { model: 'realdoor', tall: 2.2, stretch: [2.1, 1, 1], face: 0, turn: ROCK },
  narrowDoor: { model: 'realdoor', tall: 2.2, stretch: [0.55, 1, 1], face: 0, turn: ROCK },
};

/**
 * Where each stands. `x` is the middle of a road: alone it is in front of
 * the child, and side by side the wide road is to the left. The bus is well
 * down its road and the cycle nearer, each where it is seen whole.
 */
const SPOT = {
  road: { alone: 0, beside: -1.5 },
  path: { alone: 0, beside: 2.7 },
  bus: -8.4,
  cycle: -5.4,
  /** How far off the two words hang (nearer than the bus, and over it), and the height of the unseen "top" they are hung by. */
  word: { z: -6.8, top: 2.15 },
  door: { wide: { x: -2, z: -5.2 }, narrow: { x: 2.3, z: -5.2 }, top: 2.3 },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 7500, both: 7000, door: 6000, bye: 9500 };

/** As for big and small: the checker counts everything placed, twice over for the sun shadows, and the park needs eight models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most a road, a path, a bus and a cycle. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all of the opposites lessons.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * Both words are written the same size, over a thing and in the title: the
 * size at which the wider of the two still fits. (The plan's own sizes were
 * set for BIG and SMALL, which are shorter words.)
 */
{
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const widths = TITLE.words.map((which) => wide(WORDS[which].word));
  const fit = (most, room) => Math.min(most, Math.floor((room / Math.max(...widths)) * 100) / 100);
  const together = (most, room) => Math.min(most, Math.floor((room / widths.reduce((sum, w) => sum + w, 0)) * 100) / 100);
  // A word over a road hangs further off than the plan's words do, so it is given more room.
  plan.word.even.widest = 3.9;
  plan.word.even.letters = fit(0.8, plan.word.even.widest);
  plan.word.even.card = 0.62;
  // The title may be a metre wider than BIG SMALL was: nothing hangs beside it.
  plan.title.widest = 6.6;
  plan.title.letters.even = together(plan.title.letters.even, plan.title.widest - plan.title.gap);
}

const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/** A road or a path laid on the lawn, its middle `x` metres to the child's right. */
function way(id, which, x) {
  const { width, surface, lane, kerb, repeat } = WAY[which];
  const length = WAY.from - WAY.to;
  return {
    id, build: 'path', contact: false, castShadow: false,
    params: { length, width, kerb, surface, repeat, lane },
    position: at(x, WAY.lift, (WAY.from + WAY.to) / 2),
  };
}

/** The word over a road: hung over its middle, part of the way down it. */
const over = (id, which, x, hindi) => label(id, which, { position: at(x, 0, SPOT.word.z), top: SPOT.word.top }, hindi);

/** A road with what goes along it and its word, at `x`: everything a step needs to show it. */
function shown(suffix, which, x) {
  const road = which === 'road';
  const laid = way(`${which}${suffix}`, which, x);
  const rider = road
    ? thing(`bus${suffix}`, 'bus', { x, z: SPOT.bus })
    : thing(`cycle${suffix}`, 'cycle', { x, z: SPOT.cycle });
  // सड़क is feminine in Hindi, so the road's card says चौड़ी.
  const word = road ? over(`Road${suffix}`, 'wide', x, 'चौड़ी') : over(`Path${suffix}`, 'narrow', x);
  return { laid, rider, word, all: [laid, rider, ...word], bare: [laid, rider] };
}

// Everything the lesson places.
const heading = title('Title', TITLE);

// The road and the path: each alone in front of the child, and the two side by side.
const road = shown('', 'road', SPOT.road.alone);
const footpath = shown('', 'path', SPOT.path.alone);
const roadToo = shown('Too', 'road', SPOT.road.beside);
const footpathToo = shown('Too', 'path', SPOT.path.beside);

// The two doors, on one line.
const wideDoor = thing('wideDoor', 'wideDoor', SPOT.door.wide);
const narrowDoor = thing('narrowDoor', 'narrowDoor', SPOT.door.narrow);
const wideDoorWord = label('WideDoor', 'wide', { ...wideDoor, top: SPOT.door.top });
const narrowDoorWord = label('NarrowDoor', 'narrow', { ...narrowDoor, top: SPOT.door.top });

const placed = [
  ...heading,
  ...road.all, ...footpath.all, ...roadToo.all, ...footpathToo.all,
  wideDoor, ...wideDoorWord, narrowDoor, ...narrowDoorWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and the wide road and the narrow path side by side to say what the words mean.
step(
  { en: 'Hello kids! Today we will learn wide and narrow.', hi: 'नमस्ते बच्चो! आज हम चौड़ा और सँकरा सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, ...roadToo.bare, ...footpathToo.bare]) },
);

// One wide thing, alone: the road, and a bus with room to spare on it.
step(
  { en: 'This road is wide. A bus can go along it.', hi: 'यह सड़क चौड़ी है। इस पर बस चल सकती है।' },
  LENGTH.one, { show: ids(road.all) },
);

// One narrow thing, alone: the path, and a cycle that only just fits.
step(
  { en: 'This path is narrow. Only a cycle can go along it.', hi: 'यह रास्ता सँकरा है। इस पर सिर्फ़ साइकिल चल सकती है।' },
  LENGTH.one, { show: ids(footpath.all) },
);

// The two side by side, each under its word.
step(
  { en: 'The road is wide. The path is narrow.', hi: 'सड़क चौड़ी है। रास्ता सँकरा है।' },
  LENGTH.both, { show: ids([...roadToo.all, ...footpathToo.all]) },
);

// Two things of another kind: the wide door first…
step(
  { en: 'This door is wide.', hi: 'यह दरवाज़ा चौड़ा है।' },
  LENGTH.door, { show: ids([wideDoor, ...wideDoorWord]) },
);

// …then the narrow door beside it.
step(
  { en: 'And this door is narrow.', hi: 'और यह दरवाज़ा सँकरा है।' },
  LENGTH.door, { show: ids([wideDoor, ...wideDoorWord, narrowDoor, ...narrowDoorWord]) },
);

// The end: the title again over the road and the path, and a question that sends the child looking round the park.
step(
  { en: 'Wide, and narrow. Now look around you. What is wide? What is narrow?', hi: 'चौड़ा, और सँकरा। अब अपने आस-पास देखो। क्या चौड़ा है? क्या सँकरा है?' },
  LENGTH.bye, { show: ids([...heading, ...roadToo.bare, ...footpathToo.bare]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-taller-shorter',
  notes:
    'Wide and narrow on the park lawn. "Hello kids!" first, under the two words. Then a wide road alone with a bus on it (WIDE), a narrow footpath alone with a cycle on it (NARROW), and the two side by side; ' +
    'then a wide door, and a narrow door beside it; then the title again and a question that sends the child looking round the park for wide things and narrow things. ' +
    'WIDE is always orange and NARROW always purple. The road and the path are laid on the lawn for the lesson and run straight away from the child to the park\'s own footpath; the bus and the cycle are there to measure them by. ' +
    'The doors are one door pulled out and pushed in. Words and layout both come from tools/build/widenarrow.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
