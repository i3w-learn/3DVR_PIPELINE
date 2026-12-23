#!/usr/bin/env node
/**
 * Lay the "my school" lesson out: one school in five small sets.
 *
 *   node tools/build/myschool.js     rewrites app/stages/schoolsets.json
 *                                    and app/lessons/evs-nur-school-visit.json
 *
 * The lesson is a visit to a school, and it is told as its sister, the rooms
 * of a home, is told (tools/build/myhome.js): small sets made by hand, on one
 * plain warm page, each close and big.
 *
 *   SCHOOL        the school from outside, like a toy school; two friends
 *                 show it, and the lamps in its windows come on
 *                 (again, bigger and nearer, with its door open; and at the
 *                 end, with the whole class singing in front of it)
 *   PLAYGROUND    one on the swing, two with a ball
 *   TEACHER       Didi in the door: namaste, come in
 *   CLASSROOM     the class sitting round the mat
 *   BLACKBOARD    its letters and numbers, and the shelf of toys and books
 *
 * ## One stand, and the child stays where they are
 *
 * There is one low round stand in front of the child, on a cream page
 * (`studio`), and each step puts one set on it. Nothing else is in the
 * world. The stand is 0.45 m high and its sets are two to two and a half
 * metres off, so a child of the story is nearly half the picture high and
 * stands level with the eyes of whoever is watching. Everything that is to be
 * looked at is within about 35 degrees of straight ahead. Nobody is moved: no step has a
 * `stand`, and the sets come up out of the stand like the pages of a pop-up
 * book.
 *
 * The sets, and the six people in them, are all drawn by `schoolsets`
 * (app/src/builders/schoolsets.js): which set a step is told on is `SETS`
 * here, and is handed to it.
 *
 * ## The words
 *
 * What is said, and its recordings, are the lesson's own and are not
 * changed here: they are read out of the lesson file as it stands and
 * written back. (Steps 3 to 7 have no recording yet: their lines are read
 * by the teacher from the caption.) No step is shorter than it was.
 *
 * Every name is on the same cream board with a wooden edge, as in the rooms
 * of the home: the word in solid letters and its Hindi under it.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, SPACING } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-school-visit';
const STAGE = 'schoolsets';

/** The page the stand is on. */
const PAGE = '#ffe9cf';
/** The eyes of whoever is watching on a screen, above the ground they stand on. */
const EYE = 1.25;
/** The stand: how high its top is, and how far the card at its back is from the child. */
const TOP = 0.45, CARD = 3.5;

/** A point of a set (across from the stand's middle, up from its top, out from its card), in the land's metres. */
const onStand = (x, y, z) => at(x, TOP + y, z - CARD);

/** Which set each step is told on. */
const SETS = ['front', 'front', 'yard', 'door', 'class', 'board', 'front'];
/** No step may be shorter than this: what the lesson gave it before. */
const LEAST = [14000, 16000, 12000, 17000, 14000, 12000, 12000];

const font = await loadFont();
const readJson = async (file) => JSON.parse(await fs.readFile(file, 'utf8'));

/* ---------------------------------------------------------------- names -- */

/**
 * A name on its board: the word in solid letters and its Hindi under it.
 * Every name is the same: shallow letters, the same cream board with a
 * wooden edge (drawn by `schoolsets`), the Hindi in the middle of it. Only
 * the colour of the letters is the set's own.
 *
 * `spot` is the middle of the board's foot in its set: across, up and out
 * from the card. `k` is how big it is: a board on the card is further off
 * than one that stands on the stand, and is made bigger to be read as easily.
 * `posts` for one that stands on two posts.
 */
const LETTER = 0.2, HINDI = 0.27, BOARD = 0.7, GAP = 0.5;
const BOARDS = [];
function sign(key, set, word, hindi, color, [x, foot, z], k, posts = false) {
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const words = word.split(' ');
  const across = (words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1)) * LETTER * k;
  // The Hindi is drawn on a see-through sheet this wide (glyph.js), and fills most of it.
  const shapes = [...hindi].filter((c) => !/[\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962\u0963]/.test(c)).length;
  const sheet = HINDI * k * 0.95 * Math.max(1, shapes * 0.62);
  const round = (n) => Math.round(n * 100) / 100;
  BOARDS.push(set, x, foot, z, round(Math.max(across, sheet * 0.85) + 0.36 * k), round(BOARD * k), posts ? 1 : 0);

  let left = -across / 2;
  const letters = words.map((text, i) => {
    const width = wide(text) * LETTER * k;
    const middle = left + width / 2;
    left += width + GAP * LETTER * k;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: round(LETTER * k), depth: 0.03, drop: 0, color, float: false, shadow: false, spacing: SPACING },
      position: onStand(x + middle, foot + 0.39 * k, z + 0.045),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: round(HINDI * k), bare: true, ink: '#5a3418' },
      position: onStand(x, foot + 0.06 * k, z + 0.03),
    },
  ];
}

const NAMES = [
  // On two posts at the gate, to the left of the school: over its roof it would be too high to read.
  ...sign('School', 'front', 'SCHOOL', 'स्कूल', '#c8402e', [-1.66, 0.6, 0.55], 0.82, true),
  // On two tall posts at the back of the yard, over the heads of the two with the ball.
  ...sign('Playground', 'yard', 'PLAYGROUND', 'खेल का मैदान', '#2c8a4a', [0.72, 1.72, 0.15], 1.0, true),
  // On the school's wall, over the two friends.
  ...sign('Teacher', 'door', 'TEACHER', 'दीदी', '#c2255c', [-1.52, 1.6, 0.02], 1.2),
  ...sign('Classroom', 'class', 'CLASSROOM', 'कक्षा', '#0f8a8f', [0, 1.42, 0.02], 1.15),
  // On the wall over the blackboard.
  ...sign('Blackboard', 'board', 'BLACKBOARD', 'ब्लैकबोर्ड', '#3f4fb0', [-1.05, 1.72, 0.02], 1.0),
];
const named = (key) => NAMES.filter((o) => o.id.startsWith(`word${key}`) || o.id === `hindi${key}`).map((o) => o.id);

/* ---------------------------------------------------------------- stage -- */

const props = [
  {
    build: 'studio', position: at(0, 0, 0), contact: false, castShadow: false,
    params: { color: PAGE, radius: 45, floor: 18, shade: '#8a5a2a', strength: 0.36 },
    _comment: 'The cream page: all there is behind and under the stand.',
  },
  {
    build: 'schoolsets', position: onStand(0, 0, 0), contact: false,
    params: { steps: SETS, eye: { x: 0, y: EYE - TOP, z: CARD }, boards: BOARDS },
    _comment: 'The stand, the set each step is told on, and the six people of the school.',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'One school in five small sets, for the "my school" lesson: the school from outside like a toy school, its playground, its door with the teacher in it, its classroom, and its blackboard and shelf. ' +
    'There is one low round stand in front of the child on a cream page (`studio`), and each step puts one set on it: `schoolsets` (app/src/builders/schoolsets.js) draws the stand, the sets and the six people. ' +
    'The child is not moved: every set is two to three metres off and level with their eyes. ' +
    'The sun is on the child\'s left and a little behind them, so the front of everything is in the light and a shadow falls to the right and away. ' +
    'WRITTEN BY tools/build/myschool.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6, _comment: 'Kept only for its light: the cream page is all that is seen.' },
  sun: { position: '-6.5 9 7.5', color: '#fff3e0', intensity: 1.35 },
  light: { sky: '#fff6e8', ground: '#ffe6c4', intensity: 0.85, _comment: 'Soft and warm: a wall in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, -2.4), contact: 0.26, contactLift: 0.014, _comment: 'The stand and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};

/* --------------------------------------------------------------- lesson -- */

/** What each step shows: the name of its set. */
const SHOWS = [named('School'), named('School'), named('Playground'), named('Teacher'), named('Classroom'), named('Blackboard'), named('School')];

// What is said, its recordings and how long each step is are the lesson's own: read from it as it stands, and written back.
const old = await readJson(lessonFile(LESSON));
if (old.steps.length !== SETS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are sets for ${SETS.length}`);
const steps = old.steps.map((was, i) => {
  const step = { duration: Math.max(was.duration, LEAST[i]), show: SHOWS[i], script: was.script };
  if (was.audio) step.audio = was.audio;
  return step;
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  stageOverride: {},
  notes:
    'A visit to a school, told as small sets made by hand on one plain page (sheet topic "My school"). The child is not moved: one low stand is in front of them and each step puts one set on it (app/src/builders/schoolsets.js). ' +
    'Step 1, the school from outside like a toy school, under SCHOOL: two friends wave and hold a hand out to it, and the lamps in its windows and the light on its door come on in turn. ' +
    'Step 2, the same school grown bigger and nearer: its door opens, and the two run in and wave from its windows. ' +
    'Step 3, the playground: one child on the swing, and the two friends throwing a ball to each other. ' +
    'Step 4, the school\'s door: Didi in it with her hands together, the two greeting her back; then she steps aside and they go in. ' +
    'Step 5, the classroom: six children sitting in a ring on the mat, one of them with her back to us. Step 6, the blackboard with its letters and numbers and the shelf of toys and books: Didi shows each, the toys hop, and one book comes out and opens. ' +
    'Step 7, the whole class and Didi in front of the school as for a class picture (Didi in the middle of the row, two kneeling in front), clapping and jumping, with notes of music and hearts going up, all of them kept away from the flag. ' +
    'The flag on the school is the flag of India, drawn exactly: saffron, white and green in three equal bands, the navy wheel of 24 spokes in the middle of the white, three wide to two high; nothing is put over it. ' +
    'Everybody has a smile: it is drawn on the models\' faces by schoolsets, and the models themselves are as they came. ' +
    'Each set has its name on the same cream board, with the Hindi under it. ' +
    'Steps 3 to 7 have no recorded voice yet; the teacher reads them aloud from the caption until they are recorded. ' +
    'The words are kept from the lesson as it stands; the layout comes from tools/build/myschool.js: change it there.',
  objects: NAMES,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${NAMES.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
