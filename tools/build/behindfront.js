#!/usr/bin/env node
/**
 * Lay the "in front and behind" lesson out in the yard of a village house.
 *
 *   node tools/build/behindfront.js     rewrites app/lessons/eng-ukg-behind-front.json
 *
 * One of the lessons that set one thing against another (see
 * tools/build/inout.js and tools/lib/lawn.js, which they share). A hen
 * stands IN FRONT of a rock; another hen stands BEHIND a rock. The lesson
 * used to stand them on the floor of the school's classroom, which is not
 * ours to change and is no place for a hen. It stands now on the swept earth
 * of a village family's walled yard (app/stages/aangan.json), where hens do
 * walk about, and not on the park lawn the other such lessons share: too
 * many lessons look out on the same green grass. The words are the old ones, to the
 * letter, so every recorded clip still fits its step.
 *
 * "In front" and "behind" are about where the child is looking from, so the
 * two are told apart by what hides what. In front, the whole hen is seen and
 * it covers part of the rock. Behind, the rock covers the hen's legs and
 * only its top looks over. For that the rock is low and wide (lower than a
 * seated child's eye, or nothing behind it could be seen at all) and the hen
 * is taller than the rock; and each hen stands a little to one side, so that
 * the hen in front does not cover the whole rock and the hen behind is
 * plainly a hen and not a comb on a stone.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`);
 * Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { sameSize } from '../lib/opposites.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-ukg-behind-front';

/** The two words, both written the same size, each always in its own colour. */
const WORDS = {
  front: { word: 'IN FRONT', hindi: 'आगे', color: SIZE_COLOURS.first, style: 'even' },
  behind: { word: 'BEHIND', hindi: 'पीछे', color: SIZE_COLOURS.second, style: 'even' },
};

/** The title over the lawn at the start and the end. */
const TITLE = { words: ['front', 'behind'], hindi: 'आगे और पीछे' };

/**
 * The things, and how tall each is on the lawn, in metres. Both far bigger
 * than life: a hen the size of a hen is a speck from a school bench. The hen
 * pecks at the grass where it stands (the model's own movement), which is
 * what tells a child it is a live hen and not a toy.
 */
const THINGS = {
  rock: { model: 'realboulder', tall: 1.0, stretch: [1.6, 1, 1.2] },
  hen: { model: 'realhen', tall: 1.5, face: 35, clip: 'peck_idle2' },
  // The hen behind the rock walks on the spot with its head up: a hen that pecks puts its head down behind the rock and is gone.
  henUp: { model: 'realhen', tall: 1.5, face: 35, clip: 'walk01' },
};

/**
 * Where they stand. `alone` is one rock and one hen in the middle of the
 * lawn; `pair` is the two arrangements side by side, for the first step and
 * the last. In each, `near` is the hen in front of its rock and `far` the
 * hen behind it; `aside` is how far to one side each hen stands of the line
 * from the child through the middle of its rock.
 */
const SPOTS = {
  alone: { x: 0, rock: -4.3, near: -3.3, far: -5.7 },
  pair: { left: -2.3, right: 2.3, rock: -5.0, near: -4.0, far: -6.4 },
  aside: { near: -0.3, far: 0.8 },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, look: 6500, one: 7000, bye: 8000 };

/** The checker counts everything placed at once and twice over, and a yard is made of the things kept in it. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 170,
  distinctProps: 13,
  why:
    'The checker counts everything the lesson places at once, and twice over because the ground has sun shadows; a step shows at most two rocks and two hens. ' +
    'Thirteen models stand in and round the yard (the wall, the gate, three houses, banana plants, the pump, a clay pot, a bucket, a rope cot, a hay bale, a rangoli) where a place is allowed four: ' +
    'a yard is the things a family keeps in it, and with four it is an empty pen. All are small: the heaviest is the pump, at five thousand triangles.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const plan = sameSize(font, lawnPlan(), WORDS, TITLE);
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/** A rock and a hen at `x`: the hen in front of the rock (`where` is 'near') or behind it ('far'). */
function arrangement(key, x, spots, where) {
  const rock = thing(`rock${key}`, 'rock', { x, z: spots.rock }, { turn: undefined });
  // "In front" and "behind" are as the child sees them: the hen stands on the line from the child through the rock, not square to the lawn.
  const hen = thing(`hen${key}`, where === 'far' ? 'henUp' : 'hen', { x: (x * spots[where]) / spots.rock + SPOTS.aside[where], z: spots[where] }, { turn: undefined });
  // The word hangs over whichever of the two stands taller in the picture, so that it is clear of both.
  const over = { position: rock.position, top: Math.max(rock.top, hen.top) };
  const word = label(key, where === 'near' ? 'front' : 'behind', over);
  return { rock, hen, word };
}

const heading = title('Title', TITLE);
const frontAlone = arrangement('FrontAlone', SPOTS.alone.x, SPOTS.alone, 'near');
const behindAlone = arrangement('BehindAlone', SPOTS.alone.x, SPOTS.alone, 'far');
const front = arrangement('Front', SPOTS.pair.left, SPOTS.pair, 'near');
const behind = arrangement('Behind', SPOTS.pair.right, SPOTS.pair, 'far');

const placed = [
  ...heading,
  frontAlone.rock, frontAlone.hen, ...frontAlone.word,
  behindAlone.rock, behindAlone.hen, ...behindAlone.word,
  front.rock, front.hen, ...front.word,
  behind.rock, behind.hen, ...behind.word,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, over a hen in front of a rock and a hen behind one.
step(
  { en: 'Hello kids! Today we will learn in front and behind.', hi: 'नमस्ते बच्चो! आज हम आगे और पीछे सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, front.rock, front.hen, behind.rock, behind.hen]) },
);

// One rock and one hen, with no word yet: the rock is the thing the hen will be placed by.
step(
  { en: 'Here is a rock, and here is a hen.', hi: 'यह पत्थर है, और यह मुर्गी।' },
  LENGTH.look, { show: ids([frontAlone.rock, frontAlone.hen]) },
);

// The same two, and the word for where the hen is.
step(
  { en: 'The hen is in front of the rock.', hi: 'मुर्गी पत्थर के आगे है।' },
  LENGTH.one, { show: ids([frontAlone.rock, frontAlone.hen, ...frontAlone.word]) },
);

// Another rock, with the hen on the far side of it.
step(
  { en: 'Now look at this one.', hi: 'अब देखो।' },
  LENGTH.look, { show: ids([behindAlone.rock, behindAlone.hen]) },
);

step(
  { en: 'The hen is behind the rock.', hi: 'मुर्गी पत्थर के पीछे है।' },
  LENGTH.one, { show: ids([behindAlone.rock, behindAlone.hen, ...behindAlone.word]) },
);

// The end: both, side by side, each under its word.
step(
  { en: 'In front, and behind. Remember them.', hi: 'आगे और पीछे — याद रखो।' },
  LENGTH.bye, { show: ids([front.rock, front.hen, ...front.word, behind.rock, behind.hen, ...behind.word]) },
);

const lesson = {
  id: old.id,
  // No ring is drawn round anything, as on the rest of the lawn: the word over the two does the pointing.
  template: 'identify',
  stage: 'aangan',
  notes:
    'In front and behind in the walled yard of a village house, on swept earth. "Hello kids!" first, under the two words, over a hen in front of a rock and a hen behind one. ' +
    'Then one rock and one hen with no word; the same two with IN FRONT over them; another rock with the hen on its far side; the same two with BEHIND over them; ' +
    'and both side by side, each under its word. IN FRONT is always orange and BEHIND always purple. ' +
    'The hen is as tall as the rock and the one behind stands a little to one side, so that it is seen over and round the rock. ' +
    'Everything is far bigger than life, or it could not be seen. The sentences are the ones the lesson always had, so its clips are unchanged. ' +
    'Words and layout both come from tools/build/behindfront.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
