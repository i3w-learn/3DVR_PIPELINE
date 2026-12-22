#!/usr/bin/env node
/**
 * Lay the family's one-room home out.
 *
 *   node tools/build/familyhome.js     rewrites app/stages/familyhome.json
 *                                      and app/lessons/demo/demo-home.json
 *
 * Two steps. "This is a home. This is where we live.": a family in its one
 * room, the mother at the stove, the girl drawing on the mat, the boy coming
 * in from the yard, and all of them glad to see the child. "The stove, the
 * cupboard, the mats, all in one room.": each does something as it is named
 * (the flames leap, the cupboard swings open, a mat rolls out), with its name
 * over it.
 *
 * The room is app/src/builders/familyhome.js, the people in it are
 * familylife.js, and where everything stands, and the second each thing is
 * named, is `familyPlan` in rooms-plan.js.
 *
 * The stage `home` is another place: the safe-touch lesson is held in it, and
 * that lesson is locked, so it stays as it is.
 *
 * The words are the ones the lesson always had, in the same order, in all
 * four languages, so its recorded clips still fit: this tool keeps them as
 * they are in the lesson's file.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOM_COLOURS, familyPlan } from '../../app/src/builders/rooms-plan.js';
import { loadFont } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const STAGE = 'familyhome';
const plan = familyPlan();
const { room, window, bed, named } = plan;
const font = await loadFont();

/* ------------------------------------------------------------ the place -- */

const props = [
  { build: 'familyhome', position: '0 0 0', contact: false },
  { build: 'familylife', position: '0 0 0', contact: false },
  { model: 'realwindow', position: at(room.left - 0.1, window.low, (window.from + window.to) / 2), rotation: '0 90 0', scale: at(window.to - window.from, window.high - window.low, 1), contact: false, castShadow: false },
  { model: 'realcharpai', position: at(bed.x, room.floor, bed.z), rotation: '0 90 0', scale: at(bed.scale, bed.scale, bed.scale), contact: false },
  { model: 'realcat', position: at(bed.x - 0.08, bed.ropes + 0.026, bed.z - 0.06), rotation: '0 -62 0', scale: '0.92 0.92 0.92', contact: false, clip: 'Take 001', clipSpeed: 0.8 },
  { model: 'realclock', position: at(1.22, 1.78, room.back + 0.02), contact: false, castShadow: false },
  { build: 'fan', position: at(0.2, room.high, -1.55), contact: false, castShadow: false, params: { drop: 0.28, radius: 0.62, rpm: 34, body: '#f4ead6', blade: '#e8d8b8' } },
  // The yard through the door.
  { model: 'realpottedplant', position: at(2.75, 0.015, room.back - 0.95), rotation: '0 40 0', scale: '0.75 0.75 0.75', contact: false },
  { model: 'realmangotree', position: '3.4 0 -13.5', rotation: '0 70 0', scale: '1.05 1.05 1.05' },
  { model: 'realmangotree', position: '-9 0 -9', rotation: '0 160 0' },
];

const library = JSON.parse(await fs.readFile(path.join(ROOT, 'app/assets/library.json'), 'utf8')).models;
for (const prop of props) if (prop.model && !library[prop.model]) throw new Error(`${prop.model} is not in the library`);

const stage = {
  id: STAGE,
  _comment:
    'One room that is a whole home, on a bright morning: the kitchen counter and the stove along the left wall under the window, a cupboard against the back wall, the door open on the yard, a rope bed with the cat on it, and mats on a red floor. ' +
    'The room is `familyhome` and the family and everything they move is `familylife` (app/src/builders/); where it all stands is `familyPlan` in app/src/builders/rooms-plan.js. ' +
    'WRITTEN BY tools/build/familyhome.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6 },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 44 },
  sun: {
    position: '-4.5 8.5 5.5', color: '#ffeccb', intensity: 2,
    _comment: 'High, from the window side and in front of everybody. The walls and the ceiling throw no shadow, so this is the light in the room: it gives everybody and everything a clear shadow on the floor.',
  },
  light: { sky: '#f7efe0', ground: '#c99a78', intensity: 0.48 },
  fog: { color: '#d8dfe0', near: 30, far: 115 },
  shadows: true,
  shadow: { extent: 8, mapSize: 2048, centre: '0.1 0 -2.6', _comment: 'A small box: only the room, so the shadow of a hand is sharp.' },
  start: { position: '0 1.15 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

const file = lessonFile('demo/demo-home');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** A name that comes up when the voice says it: the solid letters wait for it, and the Hindi card with them. */
function cued(key, word, hindi, color, where, when) {
  const [letters, card] = signs(font, where)(key, word, hindi, color);
  // The card hangs under the word, or stands beside it where the plan says so.
  if (where.beside) card.position = at(where.word.x + where.beside, where.hindi.y, where.word.z);
  return [
    { ...letters, params: { ...letters.params, depth: 0.12, drop: 0.5, wait: when, float: false } },
    { id: card.id, build: 'cuecard', contact: false, castShadow: false, params: { ...card.params, at: when + 0.1 }, position: card.position },
  ];
}

const home = signs(font, plan.signs.home)('Home', 'HOME', 'घर', ROOM_COLOURS.home);
const things = [
  ...cued('Stove', 'STOVE', 'चूल्हा', ROOM_COLOURS.stove, plan.signs.stove, named.stove),
  ...cued('Cupboard', 'CUPBOARD', 'अलमारी', ROOM_COLOURS.cupboard, plan.signs.cupboard, named.cupboard),
  ...cued('Mats', 'MATS', 'चटाई', ROOM_COLOURS.mats, plan.signs.mats, named.mats),
];
const show = [home, things];

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'A family in its one-room home. Step 1: the mother cooking, the girl drawing on the mat, the boy coming in from the yard, all looking up and waving. ' +
    'Step 2: the stove, the cupboard and the mats, each doing something at the second it is named (flames leap, the doors swing open, a rolled mat runs out over the floor), with its name over it. ' +
    'The words and their order are the ones the lesson always had, so their clips still fit. Laid out by tools/build/familyhome.js: change it there.',
  budget: {
    distinctProps: 7,
    why:
      'Seven different models stand in the home (window, rope bed, cat, clock, plant, and the mango tree in the yard, twice) where a place is allowed four: a home is known by its things. They are light. ' +
      'Not in the checker\'s sum, because they are built and not placed: the room, the mother (7,900 triangles) and the two children (5,700 and 5,900).',
  },
  objects: show.flat(),
  steps: old.steps.map((step, i) => { const { show: _, ...rest } = step; return { ...rest, show: show[i].map((thing) => thing.id) }; }),
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${lesson.steps.length} steps`);
