#!/usr/bin/env node
/**
 * Lay the snake house out.
 *
 *   node tools/build/snakehouse.js     rewrites app/stages/vivarium.json
 *                                      and app/lessons/evs-ukg-serpentarium.json
 *
 * A reptile house as a good zoo has one: a cool dim gallery with four big lit
 * windows in its wall, each looking into a small country of its own. The child
 * first sees all four; is shown the glass; and is then taken along the wall and
 * stood before one window at a time, which brightens as the others go dark:
 *
 *   cobra        on dry sand among rocks: comes up, spreads its hood, sways
 *   green snake  wound round a branch in the leaves, looking about, its coils
 *                sliding on themselves
 *   lizard       walks over warm rock on its four legs, its long tail behind it
 *   turtle       on the bank of its pool: in go its head and its legs, under
 *                the shell; it waits; it looks out
 *
 * The last step is about a snake met outside, and there is no snake: three
 * picture boards come down and light up as the voice says them (do not touch
 * it, go away slowly, tell a grown-up).
 *
 * ## It is locked, and it stays gentle
 *
 * `gate` is the lesson's own and is copied through untouched: it needs a trial
 * with real children. Nothing here moves quickly, nothing turns to the child
 * and nothing is ever on this side of the glass.
 *
 * Going from one window to the next is a short walk (a step's `stand`, see
 * app/src/behaviours/travel.js), and the voice waits until the child is there.
 * So each animal does what is said of it two to three seconds into its step.
 *
 * The words are the lesson's own and are not touched here: the steps keep
 * their script and their clips, in their order.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { REPTILE_COLOURS, reptilePlan } from '../../app/src/builders/reptile-plan.js';
import { loadFont } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'evs-ukg-serpentarium';
const STAGE = 'vivarium';

const plan = reptilePlan();
const { window: pane, hall, middles, stands } = plan;
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** A place inside window `i`: metres right of its middle, over its floor, and in from the glass. */
const inside = (i, right, up, deep) => [middles[i] + right, pane.sill + 0.03 + up, hall.wall - deep];

/* -------------------------------------------------------- the animals -- */

function animal(id, model, size, score, more = {}) {
  if (!library[model]) throw new Error(`${model} is not in the library`);
  return { id, model, position: at(...score.path[0].at), scale: at(size, size, size), contact: false, perform: tidy(score), ...more };
}

const animals = [
  // Its hood is bent up and spread by `flex` (its model has no bones): `looks` is how far up it is, second by second.
  animal('cobra', 'realcobra', 1.42, { path: [{ t: 0, at: inside(0, 0.06, 0, 0.92), yaw: 10, stop: true }] }, {
    flex: { kind: 'hood', from: 0.1, to: 0.46, at: '-0.08 0.2', amount: 0.035, period: 4.6, looks: '0 0.25, 3 0.55, 4.6 1, 11.5 0.8', tint: '1.85 1.65 1.35' },
  }),
  animal('greensnake', 'realgreensnake', 2.15, {
    loop: [0, 16], path: [{ t: 0, at: inside(1, 0.02, 0.36, 0.8), yaw: -8, pitch: 13, stop: true }, { t: 4, at: inside(1, 0.12, 0.365, 0.8), yaw: 4, pitch: 13, size: 1.015, stop: true }, { t: 8, at: inside(1, 0.2, 0.36, 0.8), yaw: 16, pitch: 13, stop: true }, { t: 12, at: inside(1, 0.1, 0.365, 0.8), yaw: 4, pitch: 13, size: 1.015, stop: true }, { t: 16, at: inside(1, 0.02, 0.36, 0.8), yaw: -8, pitch: 13, stop: true }],
  }, { flex: { kind: 'head', from: 0.085, to: 0.15, at: '0 0', looks: '0 -14, 1.4 10, 3.4 -18, 5.2 14, 7.4 -8, 9.4 12', every: 12, tint: '0.72 1.3 0.62' } }),
  animal('lizard', 'reallizard', 4.1, {
    loop: [0, 18],
    path: [
      { t: 0, at: inside(2, -0.42, 0.01, 0.75), yaw: 78, stop: true }, { t: 2.2, at: inside(2, -0.42, 0.01, 0.75), yaw: 78, stop: true }, { t: 5.6, at: inside(2, 0.34, 0.015, 0.72), yaw: 84, stop: true }, { t: 8.2, at: inside(2, 0.34, 0.015, 0.72), yaw: 70, stop: true },
      { t: 9.8, at: inside(2, 0.46, 0.03, 0.95), yaw: 180 }, { t: 11.2, at: inside(2, 0.24, 0.035, 1.08), yaw: 262 }, { t: 14.4, at: inside(2, -0.5, 0.03, 1.02), yaw: 276 }, { t: 16.2, at: inside(2, -0.62, 0.015, 0.84), yaw: 400 }, { t: 18, at: inside(2, -0.42, 0.01, 0.75), yaw: 438, stop: true },
    ],
    moves: { rest: { clip: 'Armature|idle', speed: 0.7 }, walk: { clip: 'Armature|WALK.002', speed: 0.8 } },
    play: [{ t: 0, move: 'rest' }, { t: 2.1, move: 'walk', fade: 0.4 }, { t: 5.5, move: 'rest', fade: 0.4 }, { t: 8.2, move: 'walk', fade: 0.4 }, { t: 17.7, move: 'rest', fade: 0.3 }],
  }),
  animal('turtle', 'realturtle', 1.12, {
    loop: [0, 23], path: [{ t: 0, at: inside(3, 0.3, 0.0, 0.72), yaw: -52, stop: true }, { t: 23, at: inside(3, 0.3, 0.0, 0.72), yaw: -52, stop: true }],
    moves: { slow: { clip: 'Armature|Tortue Anim', from: 4.1, to: 5.2, speed: 0.22, back: true } }, play: [{ t: 0, move: 'slow' }],
  }),
];

/* ---------------------------------------------------------- the steps -- */

const boards = (id, step, y) => ({ id, build: 'reptileboards', contact: false, castShadow: false, params: { step, y, z: step === 2 ? -1.75 : -2.2, size: step === 2 ? 0.86 : 0.9 }, position: '0 0 0' });

/** The lesson's seven steps: the name over each, where the child stands for it, and how long it stays up, in milliseconds. */
const STEPS = [
  { id: 'hello', word: 'SNAKE HOUSE', hindi: 'सर्प-घर', stand: stands.all, last: 10500, sign: { most: 0.5, widest: 4.2 } },
  { id: 'glass', word: 'GLASS', hindi: 'शीशा', stand: stands.all, last: 10500, cast: () => [boards('glassBoards', 2, 1.42)], sign: { y: 0.06 } },
  { id: 'cobra', word: 'COBRA', hindi: 'नाग', window: 0, last: 12500 },
  { id: 'greensnake', word: 'GREEN SNAKE', hindi: 'हरा साँप', window: 1, last: 10500 },
  { id: 'lizard', word: 'LIZARD', hindi: 'छिपकली', window: 2, last: 11000 },
  { id: 'turtle', word: 'TURTLE', hindi: 'कछुआ', window: 3, last: 11500 },
  { id: 'outside', word: 'A SNAKE OUTSIDE', hindi: 'बाहर साँप दिखे तो', stand: stands.last, last: 14500, cast: () => [boards('outsideBoards', 7, 1.46)], sign: { y: 0.04, widest: 3 } },
];

/* ---------------------------------------------------------- the place -- */

const limb = (points) => points.map((p) => p.join(' ')).join(', ');
const prop = (model, i, right, up, deep, yaw, size, more = {}) => ({ model, position: at(...inside(i, right, up, deep)), rotation: `${more.tip ?? 0} ${yaw} ${more.lean ?? 0}`, scale: Array.isArray(size) ? size.join(' ') : at(size, size, size), contact: false });
const bough = (i, limbs, tint, seed) => ({ build: 'oldbough', position: at(...inside(i, 0, 0, 0)), contact: false, params: { limbs: limbs.map(limb).join(' | '), tint, seed } });
const props = [
  { build: 'reptilehouse', position: '0 0 0', contact: false },
  { build: 'reptileglass', position: '0 0 0', contact: false, castShadow: false },

  // The cobra's dry country: stones to lie among, a dead branch, spiky leaves at the back.
  prop('realboulder', 0, -0.74, -0.04, 1.15, 40, [0.85, 0.7, 0.8]), prop('realboulder', 0, 0.86, -0.03, 1.3, 190, [0.62, 0.5, 0.6]), prop('realrocks', 0, 0.62, 0, 0.45, 20, 0.34), prop('realrocks', 0, -0.72, 0, 0.5, 130, 0.3),
  prop('realsnakeplant', 0, 0.82, 0, 1.46, 30, 0.62), prop('realsnakeplant', 0, -0.36, 0, 1.52, 100, 0.5),
  bough(0, [[[-1.05, 0.1, -1.4, 0.05], [-0.6, 0.42, -1.45, 0.04], [0, 0.62, -1.42, 0.032], [0.5, 0.94, -1.4, 0.016]], [[-0.3, 0.52, -1.44, 0.024], [-0.24, 0.85, -1.4, 0.009]]], '#d9c3a0', 9),

  // The green snake's forest: a thick level branch in front, leaves behind and below.
  bough(1, [[[-1.25, 0.2, -0.95, 0.1], [-0.65, 0.3, -0.82, 0.085], [0.1, 0.31, -0.8, 0.08], [0.7, 0.42, -0.86, 0.06], [1.25, 0.72, -1.05, 0.035]], [[-0.65, 0.3, -0.82, 0.05], [-0.82, 0.72, -1.0, 0.034], [-0.72, 1.2, -1.1, 0.014]], [[0.7, 0.42, -0.86, 0.035], [0.86, 0.2, -0.7, 0.02], [0.98, 0.1, -0.6, 0.008]]], '#b9c79a', 21),
  prop('realfern', 1, -0.72, -0.02, 1.3, 20, 0.5), prop('realfern', 1, 0.66, -0.02, 1.35, 130, 0.55), prop('realfern', 1, 0.02, -0.02, 1.5, 220, 0.48), prop('realfern', 1, -0.84, -0.02, 0.5, 80, 0.26), prop('realfern', 1, 0.88, -0.02, 0.42, 300, 0.24),
  prop('realbamboo', 1, -0.95, 0, 1.5, 40, [0.22, 0.27, 0.22]), prop('realbamboo', 1, 0.98, 0, 1.5, 200, [0.2, 0.26, 0.2]),

  // The lizard's hot rocks: flat stones and gravel.
  prop('realboulder', 2, 0.8, -0.05, 1.42, 70, [1.15, 0.85, 0.8]), prop('realboulder', 2, -0.84, -0.06, 1.46, 250, [0.95, 1.05, 0.8]), prop('realboulder', 2, 0.02, -0.14, 1.52, 10, [1.5, 0.7, 0.7]), prop('realrocks', 2, 0.84, 0, 0.46, 60, 0.36), prop('realrocks', 2, -0.82, 0, 0.36, 200, 0.28),
  prop('realstump2', 2, -0.98, -0.03, 0.95, 20, 0.24),

  // The turtle's pool and its bank.
  { build: 'waterbody', position: at(middles[3] - 0.42, pane.sill - 0.012, hall.wall - 0.92), contact: false, castShadow: false, params: { shape: 'pond', radius: 0.44, stretch: 1.35, color: '#1f6f74', mud: '#8a7a55', rim: 0.12, trees: 0.4, flow: 0.02 } },
  prop('reallotus', 3, -0.74, 0.055, 1.1, 40, 0.5), prop('reallotus', 3, -0.2, 0.055, 1.26, 160, 0.38), prop('realfern', 3, 0.84, -0.02, 1.45, 60, 0.42), prop('realfern', 3, -0.9, -0.02, 1.5, 190, 0.36), prop('realrocks', 3, 0.9, 0, 0.5, 100, 0.34), prop('realboulder', 3, 0.5, -0.05, 1.5, 120, [0.75, 0.5, 0.6]),

  // "It hides inside its shell": said from the fourth second, when the child has been walked to it.
  { build: 'tuckin', position: '0 0 0', contact: false, castShadow: false, params: { of: 'turtle', bones: 'Head.001_013, ArmFront.R.001_01, ArmFront.L.001_07, ArmBack.R.001_04, ArmBack.L.001_010', peep: 'Head.001_013', during: '4.1 8.2' } },

  // In the gallery: two palms in pots by the far wall.
  { model: 'realpottedpalm', position: at(hall.left + 0.5, 0, hall.behind - 0.5), rotation: '0 20 0', scale: '1.25 1.25 1.25', contact: false },
  { model: 'realpottedpalm', position: at(hall.right - 0.5, 0, hall.behind - 0.5), rotation: '0 140 0', scale: '1.25 1.25 1.25', contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The snake house: a dim green gallery with four lit windows in its wall, each with its own small country behind the glass (sand for the cobra, forest for the green snake, hot rocks for the lizard, a pool for the turtle). ' +
    'The gallery, the panes and the picture boards are app/src/builders/reptilehouse.js; where everything stands is `reptilePlan` in app/src/builders/reptile-plan.js. WRITTEN BY tools/build/snakehouse.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: { position: '-2.6 8 6.5', color: '#fff0d8', intensity: 1.7, _comment: 'Over the child\'s shoulder and down into the windows: the animals are lit from the front and throw their shadows on their own sand. The walls and the ceiling throw none.' },
  light: { sky: '#e6efe8', ground: '#7a8268', intensity: 0.45 },
  shadows: true,
  shadow: { extent: 11, mapSize: 2048, centre: '0 0.6 -3.4' },
  start: { position: '0 1.25 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* --------------------------------------------------------- the lesson -- */

const sign = signs(font, { word: { x: 0, y: 2.46, z: hall.wall + 0.2, most: 0.31, widest: 2.2 }, hindi: { y: 2.17, height: 0.25 } });
const objects = [], steps = [];
STEPS.forEach((one, i) => {
  const name = sign(cap(one.id), one.word, one.hindi, REPTILE_COLOURS[one.id], { ...(one.sign ?? {}), ...(one.window !== undefined ? { x: middles[one.window] } : {}) });
  const cast = one.cast?.() ?? [];
  objects.push(...name, ...cast);
  const was = old.steps[i];
  steps.push({ duration: one.last, script: was.script, audio: was.audio, stand: at(...(one.stand ?? [middles[one.window], 0, stands.at])), show: [...name, ...cast, ...animals].map((o) => o.id) });
});
objects.push(...animals);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  gate: old.gate,
  notes:
    'A reptile house: four lit windows in the wall of a dim gallery. LOCKED until it has been tried with real children (`gate`). All four windows first; then the glass, with two boards (look; do not knock); then the child is walked along the wall and stood before one window at a time, which brightens as the others go dark, while its animal shows what is said of it: ' +
    'the cobra comes up and spreads its hood, the green snake looks about on its branch, the lizard walks, the turtle goes in under its shell and looks out again. The last step is about a snake met outside, and shows none: three boards light up as the voice says them (do not touch it, go away slowly, tell a grown-up). ' +
    'Nothing moves quickly, nothing turns to the child, and nothing is ever on this side of the glass. The animals live in their windows all through the lesson; a step changes only the name and the boards. Every movement runs on the lesson\'s clock and stops on Pause. The words and their clips are as they were. ' +
    'Layout and place come from tools/build/snakehouse.js: change them there.',
  budget: {
    triangles: 250000, drawCalls: 150, distinctProps: 11,
    why: 'Four small countries stand behind the glass at once (stones, branches, ferns, bamboo, a pool), where a place is allowed four models: an empty case is what this lesson had, and it said nothing about where each animal lives. A child sees one of them close and the others through darkened panes.',
  },
  objects,
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
