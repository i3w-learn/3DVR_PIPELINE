#!/usr/bin/env node
/**
 * Lay the "on, under and in" lesson out on the roof of a town house.
 *
 *   node tools/build/inonunder.js     rewrites app/lessons/eng-lkg-in-on-under.json
 *
 * One of the lessons that say where a thing is (see tools/build/inout.js and
 * tools/lib/lawn.js, which they share). A red ball ON a table, a blue ball
 * UNDER a table, a yellow ball IN a tub. The lesson used to stand drawn
 * beads on the school's own classroom table, which is not ours to change;
 * here the table, the tub and the balls are real things on the cement floor
 * of a flat roof (app/stages/rooftop.json), where children do play ball,
 * each with its own shadow. It is not on the park lawn the other such
 * lessons share: too many lessons look out on the same green grass. The words are the old ones, to the letter, so every
 * recorded clip still fits its step.
 *
 * Each word is written in the colour of its ball: the sentence says "the red
 * ball is ON the table", and a child who cannot read yet can still pair the
 * red word with the red ball.
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and
 * Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { sameSize } from '../lib/opposites.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-in-on-under';

/** The three words, all written the same size, each in the colour of its ball (deeper than the ball's, to read against the sky). */
const WORDS = {
  on: { word: 'ON', hindi: 'ऊपर', color: '#cf1414', style: 'even' },
  under: { word: 'UNDER', hindi: 'नीचे', color: '#1557d6', style: 'even' },
  in: { word: 'IN', hindi: 'अंदर', color: '#d99a00', style: 'even' },
};

/** The title over the lawn at the start. */
const TITLE = { words: ['on', 'under', 'in'], hindi: 'ऊपर, नीचे और अंदर' };

/** A ball on the table or on the grass turns slowly, to show it is a solid thing. The ball in the tub lies still. */
const SPIN = 14;

/**
 * The things, and how tall each is on the lawn, in metres. All are bigger
 * than life: a ball is three times its size, or it could not be seen from a
 * school bench, and the table and the tub are grown to suit it. The table is
 * made narrower than its model, so that three things fit side by side on the
 * lawn at the end.
 *
 * `top` is how far up the table's top is, as a share of its height. `holds`
 * says how a ball sits in the tub: `floor` is how far up its inside floor
 * is, as a share of its height, and `tip` how many degrees it is tipped
 * towards the child (seen level from a bench, a ball in a tub is hidden by
 * the tub's rim).
 */
const THINGS = {
  table: { model: 'realwoodtable', tall: 1.3, stretch: [0.62, 1, 0.8], top: 1 },
  tub: { model: 'realwashtub', tall: 0.72, holds: { floor: 0.18, tip: 24 } },
  red: { model: 'realredball', tall: 0.75 },
  blue: { model: 'realblueball', tall: 0.75 },
  yellow: { model: 'realyellowball', tall: 0.75 },
};

/**
 * Where things stand. `alone` is the middle of the lawn, for the one
 * arrangement a step is about; `row` is all three side by side, for the
 * first step and the last.
 */
const SPOTS = {
  alone: { x: 0, z: -4.0 },
  row: { on: { x: -3.0, z: -4.9 }, under: { x: 0, z: -4.9 }, in: { x: 2.9, z: -4.4 } },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, one: 7000, bye: 8000 };

/** The checker counts everything placed at once and twice over, and the roof needs twelve models on and round it. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 12,
  why:
    'The checker counts everything the lesson places at once, and twice over because the roof has sun shadows; a step shows at most two tables, a tub and three balls. ' +
    'Twelve models stand on and round the roof (the wall, five buildings of the town, a water tank, a washing line, a rope cot, a potted plant, a plastic chair, a kite) where a place is allowed four: ' +
    'it is the other buildings on every side that make it a roof and not a yard, and the things on it that make it a home. All but one are under eight thousand triangles.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const plan = sameSize(font, lawnPlan(), WORDS, TITLE);
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const radians = (degrees) => (degrees * Math.PI) / 180;

/** A table at `spot` with the red ball ON it. The word hangs over the ball. */
function onTable(key, spot) {
  const table = thing(`table${key}`, 'table', spot, { turn: undefined });
  const ball = thing(`red${key}`, 'red', { ...spot, y: THINGS.table.tall * THINGS.table.top }, { contact: false, turn: SPIN });
  return { stand: table, ball, word: label(key, 'on', ball) };
}

/** A table at `spot` with the blue ball UNDER it, on the grass. The word hangs over the table: there is no room for it under one. */
function underTable(key, spot) {
  const table = thing(`table${key}`, 'table', spot, { turn: undefined });
  const ball = thing(`blue${key}`, 'blue', spot, { turn: SPIN });
  return { stand: table, ball, word: label(key, 'under', table) };
}

/**
 * The tub at `spot`, tipped towards the child, with the yellow ball IN it.
 * Tipping turns the tub about the middle of its foot, which would push the
 * near edge of the foot into the ground, so it is lifted by as much as that
 * edge sinks; the ball stands on the tub's inside floor, which the tip has
 * moved a little towards the child.
 */
function inTub(key, spot) {
  const what = THINGS.tub;
  const size = library[what.model];
  const grown = what.tall / size.height;
  const tip = radians(what.holds.tip);
  // The foot is four fifths as wide as the tub. Taken as three fifths, the
  // near edge of the foot still stood 7 cm down in the cement.
  const sink = (size.depth * grown * 0.4) * Math.sin(tip);
  const tub = thing(`tub${key}`, 'tub', { ...spot, y: sink }, { rotation: `${what.holds.tip} 0 0`, turn: undefined });
  const up = what.tall * what.holds.floor;
  const ball = thing(`yellow${key}`, 'yellow', { x: spot.x, y: sink + up * Math.cos(tip), z: spot.z + up * Math.sin(tip) }, { contact: false, turn: undefined });
  // A ball in a tipped tub looks taller than it stands; its word hangs a little higher, clear of it.
  return { stand: tub, ball, word: label(key, 'in', { ...ball, top: ball.top + 0.2 }) };
}

const heading = title('Title', TITLE);
const onAlone = onTable('OnAlone', SPOTS.alone);
const underAlone = underTable('UnderAlone', SPOTS.alone);
const inAlone = inTub('InAlone', SPOTS.alone);
const on = onTable('On', SPOTS.row.on);
const under = underTable('Under', SPOTS.row.under);
const inside = inTub('In', SPOTS.row.in);

const all = (one) => [one.stand, one.ball, ...one.word];
const bare = (one) => [one.stand, one.ball];
const objects = strip([...heading, ...all(onAlone), ...all(underAlone), ...all(inAlone), ...all(on), ...all(under), ...all(inside)]);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, over all three with no word on any of them yet.
step(
  { en: 'Hello kids! Today we will learn on, under and in.', hi: 'नमस्ते बच्चो! आज हम ऊपर, नीचे और अंदर सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, ...bare(on), ...bare(under), ...bare(inside)]) },
);

// One at a time, alone in the middle of the lawn, under its word.
step({ en: 'The red ball is ON the table.', hi: 'लाल गेंद मेज़ के ऊपर है।' }, LENGTH.one, { show: ids(all(onAlone)) });
step({ en: 'The blue ball is UNDER the table.', hi: 'नीली गेंद मेज़ के नीचे है।' }, LENGTH.one, { show: ids(all(underAlone)) });
step({ en: 'The yellow ball is IN the tub.', hi: 'पीली गेंद टब के अंदर है।' }, LENGTH.one, { show: ids(all(inAlone)) });

// The end: all three side by side, each under its word.
step({ en: 'On. Under. In.', hi: 'ऊपर, नीचे, अंदर।' }, LENGTH.bye, { show: ids([...all(on), ...all(under), ...all(inside)]) });

const lesson = {
  id: old.id,
  // No ring is drawn round anything, as on the rest of the lawn: the word over a thing does the pointing.
  template: 'identify',
  stage: 'rooftop',
  notes:
    'On, under and in on the flat roof of a town house, with the town all round. "Hello kids!" first, under the three words, over a red ball on a table, a blue ball under a table and a yellow ball in a tub. ' +
    'Then each alone in the middle of the roof under its word (ON, UNDER, IN), and at the end all three side by side, each under its word. ' +
    'Each word is written in the colour of its ball. The tub is tipped a little towards the child so that the ball in it can be seen from a bench. ' +
    'Everything is bigger than life (a ball three times), or it could not be seen. The sentences are the ones the lesson always had, so its clips are unchanged. ' +
    'Words and layout both come from tools/build/inonunder.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
