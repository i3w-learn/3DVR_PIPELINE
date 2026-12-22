#!/usr/bin/env node
/**
 * Lay the "light and heavy" lesson out on the park lawn.
 *
 *   node tools/build/lightheavy.js     rewrites app/lessons/math-nur-light-heavy.json
 *
 * One of the opposites (see tools/build/bigsmall.js, which was written first
 * and says how they all go): "Hello kids!", then ONE light thing alone with
 * the word LIGHT over it, then ONE heavy thing alone with the word HEAVY,
 * then the two together. Then the same again with two other things, so the
 * child sees that light and heavy are not about feathers and rocks.
 *
 * Light and heavy cannot be seen in a thing standing on the grass: a big
 * balloon looks heavier than a small rock. So "the two together" is on a
 * see-saw, which every child has sat on: the heavy thing's end is DOWN and
 * the light thing's end is UP. The see-saw is a real one whose plank has
 * been tipped (tools/build/seesaw.js). For the second pair it is turned
 * round, so that the heavy end is the other end: down is where the heavy
 * thing is, not "the right".
 *
 * The lesson's words are written HERE, in English and Hindi (`say`).
 * Marathi and Odia come from raw/translations/. A clip is named after its
 * step (math-nur-light-heavy-s03.mp3), so adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-nur-light-heavy';

/**
 * The two words, both written the same size: a word in thin little letters
 * would say "small", not "light". `lightOn` and `heavyOn` are the same two
 * words as they hang over the two ends of the see-saw, a little smaller
 * (style `pair`, see planFor) so that neither reaches the park's trees.
 */
export const WORDS = {
  light: { word: 'LIGHT', hindi: 'हल्का', color: SIZE_COLOURS.first, style: 'even' },
  heavy: { word: 'HEAVY', hindi: 'भारी', color: SIZE_COLOURS.second, style: 'even' },
  lightOn: { word: 'LIGHT', hindi: 'हल्का', color: SIZE_COLOURS.first, style: 'pair' },
  heavyOn: { word: 'HEAVY', hindi: 'भारी', color: SIZE_COLOURS.second, style: 'pair' },
};

/** The title over the lawn at the start and the end. */
export const TITLE = { words: ['light', 'heavy'], hindi: 'हल्का और भारी' };

/**
 * A light thing sways a little where it is, as a feather or a balloon does
 * in the least wind. A heavy thing alone on the grass turns slowly right
 * round so all of it is seen; on the see-saw it sits still, as a heavy thing
 * does.
 */
const SWAY = { period: 9, swing: 24 };
const SPIN = 16;

/**
 * The things, and how tall each is on the lawn, in metres. All four are far
 * bigger than life, to be seen from a school bench: the feather is as long
 * as a child is tall. The feather is also made half as broad again as it grew
 * (`stretch`), because a real one seen from four metres off is a line.
 *
 * The see-saw's plank is 4.3 m long at this size, a little more than a park
 * see-saw's is, to hold things that big.
 */
export const THINGS = {
  feather: { model: 'realfeather', tall: 1.3, stretch: [1.6, 1, 1], face: 0, turn: SWAY },
  rock: { model: 'realboulder', tall: 1, face: 20, turn: SPIN },
  // The red one: the blue balloon was lost against the blue sky at the high end of the see-saw.
  balloon: { model: 'realredballoon', tall: 1.15, face: 0, turn: SWAY },
  watermelon: { model: 'realwatermelon', tall: 0.9, face: 70, turn: SPIN },
  seesaw: { model: 'realseesawtipped', tall: 1.55, face: 0 },
};

/**
 * The see-saw: how far off its middle is, and where its two seats are in
 * the model's own metres, measured on the model as the library has it (see
 * `realseesawtipped` there): each seat's middle is `out` from the stand, the
 * high seat's top is `high` up and the low seat's `low`. As the model was
 * made, the LOW seat is on the child's right; `turned` puts it on the left.
 */
export const SEESAW = { z: -4.6, seat: { out: 1.2, high: 0.885, low: 0.062 } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6000, both: 9000, more: 6000, bye: 9500 };

/** As for big and small: everything placed is counted at once and twice over, and the park needs eight models. */
export const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most three of the eleven things. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all of the opposites lessons.',
};

/**
 * The lawn's plan, with the title's letters made as tall as LIGHT and HEAVY
 * side by side have room for: the plan's own size is for shorter words.
 */
export function planFor(font) {
  const plan = lawnPlan();
  // Two five-letter words want more room than BIG and SMALL: the sky between the park's two near trees has it.
  plan.title.widest = 7;
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const room = plan.title.widest - plan.title.gap * (TITLE.words.length - 1);
  const fits = room / TITLE.words.reduce((sum, which) => sum + wide(WORDS[which].word), 0);
  plan.title.letters.even = Math.min(plan.title.letters.even, Math.floor(fits * 100) / 100);
  // Two words up at once, one over each end of the see-saw.
  plan.word.pair = { ...plan.word.even, letters: 0.52, card: 0.44, widest: 2.4 };
  return plan;
}

/**
 * The see-saw and the two things on it, for this lesson and for its check
 * (tools/build/weightcheck.js). `key` goes on the end of each id, `heavy`
 * and `light` name things in THINGS, and `turned` puts the heavy end on the
 * child's left instead of the right.
 *
 * A thing on a seat says `contact: false`: the dark disc that seats a thing
 * on the grass would lie in mid-air under the high seat. The sun still
 * throws every shadow on the lawn.
 */
export function seesawWith(kit, library, key, { heavy, light, turned = false }) {
  const grown = THINGS.seesaw.tall / library[THINGS.seesaw.model].height;
  const lowSide = turned ? -1 : 1;
  const seat = (end) => ({
    x: (end === 'low' ? lowSide : -lowSide) * SEESAW.seat.out * grown,
    y: SEESAW.seat[end] * grown,
    z: SEESAW.z,
  });
  return {
    seesaw: kit.thing(`seesaw${key}`, 'seesaw', { x: 0, z: SEESAW.z }, { contact: false, ...(turned ? { rotation: '0 180 0' } : {}) }),
    heavy: kit.thing(`${heavy}On${key}`, heavy, seat('low'), { contact: false, turn: undefined }),
    light: kit.thing(`${light}On${key}`, light, seat('high'), { contact: false }),
  };
}

// Everything below builds the lesson; the check imports the tables above and must not run it.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
  const font = await loadFont();
  const tables = await loadTables();
  const plan = planFor(font);
  const kit = lawnKit({ library, font, plan, words: WORDS, things: THINGS });
  const { thing, label, title, ids, strip } = kit;

  const heading = title('Title', TITLE);

  // The feather and the rock: each alone, near the child, and the two on the see-saw.
  const feather = thing('feather', 'feather', plan.alone.near);
  const rock = thing('rock', 'rock', plan.alone.near);
  const featherWord = label('Feather', 'light', feather);
  const rockWord = label('Rock', 'heavy', rock);
  const first = seesawWith(kit, library, 'A', { heavy: 'rock', light: 'feather' });
  const firstWords = [...label('FeatherOn', 'lightOn', first.light), ...label('RockOn', 'heavyOn', first.heavy)];
  const firstGroup = [first.seesaw, first.heavy, first.light];

  // The balloon alone, then the balloon and the watermelon on the see-saw, turned round: the heavy end is now the left one.
  const balloon = thing('balloon', 'balloon', plan.alone.near);
  const balloonWord = label('Balloon', 'light', balloon);
  const second = seesawWith(kit, library, 'B', { heavy: 'watermelon', light: 'balloon', turned: true });
  const secondWords = [...label('BalloonOn', 'lightOn', second.light), ...label('WatermelonOn', 'heavyOn', second.heavy)];
  const secondGroup = [second.seesaw, second.heavy, second.light];

  const placed = [
    ...heading,
    feather, ...featherWord, rock, ...rockWord,
    ...firstGroup, ...firstWords,
    balloon, ...balloonWord,
    ...secondGroup, ...secondWords,
  ];
  const objects = strip(placed);

  const file = lessonFile(LESSON);
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const { steps, add: step } = stepsFor(LESSON, tables, old);

  // "Hello kids!": the title, and the see-saw with a heavy thing down and a light thing up, to say what the words mean.
  step(
    { en: 'Hello kids! Today we will learn light and heavy.', hi: 'नमस्ते बच्चो! आज हम हल्का और भारी सीखेंगे।' },
    LENGTH.hello, { show: ids([...heading, ...firstGroup]) },
  );

  // One light thing, alone.
  step(
    { en: 'This is a feather. The feather is light.', hi: 'यह पंख है। पंख हल्का है।' },
    LENGTH.one, { show: ids([feather, ...featherWord]) },
  );

  // One heavy thing, alone.
  step(
    { en: 'This is a rock. The rock is heavy.', hi: 'यह पत्थर है। पत्थर भारी है।' },
    LENGTH.one, { show: ids([rock, ...rockWord]) },
  );

  // The two on the see-saw, each under its word: the heavy end is down.
  step(
    {
      en: 'The rock is heavy, so it goes down. The feather is light, so it goes up.',
      hi: 'पत्थर भारी है, इसलिए नीचे जाता है। पंख हल्का है, इसलिए ऊपर जाता है।',
    },
    LENGTH.both, { show: ids([...firstGroup, ...firstWords]) },
  );

  // Two other things: the light one first, alone…
  step(
    { en: 'This balloon is light.', hi: 'यह गुब्बारा हल्का है।' },
    LENGTH.more, { show: ids([balloon, ...balloonWord]) },
  );

  // …then on the see-saw with the heavy one, which is on the other end this time.
  step(
    { en: 'And this watermelon is heavy.', hi: 'और यह तरबूज़ भारी है।' },
    LENGTH.more + 1000, { show: ids([...secondGroup, ...secondWords]) },
  );

  // The end: the title again over the first see-saw, and a question that sends the child looking round the park.
  step(
    {
      en: 'Light, and heavy. Now look around you. What is light? What is heavy?',
      hi: 'हल्का, और भारी। अब अपने आस-पास देखो। क्या हल्का है? क्या भारी है?',
    },
    LENGTH.bye, { show: ids([...heading, ...firstGroup]) },
  );

  const lesson = {
    id: old.id,
    template: 'identify',
    stage: 'sizepark',
    // The opposites run on, one lesson into the next; the check for this one comes last of all.
    next: 'math-nur-weight-check',
    notes:
      'Light and heavy on the park lawn. "Hello kids!" first, under the two words, with a see-saw: a rock on its low end and a feather on its high end. ' +
      'Then a feather alone (LIGHT), a rock alone (HEAVY), and the two on the see-saw, the heavy end down; ' +
      'then a balloon alone, and the balloon and a watermelon on the see-saw turned round, so the heavy end is the other end; then the title again and a question. ' +
      'LIGHT is always orange and HEAVY always purple. All four things are far bigger than life so they can be seen from a bench. ' +
      'The see-saw is a downloaded one with its plank tipped by tools/build/seesaw.js. Words and layout both come from tools/build/lightheavy.js: change them there.',
    budget: BUDGET,
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}
