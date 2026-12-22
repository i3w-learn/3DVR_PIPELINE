#!/usr/bin/env node
/**
 * Lay the bright classroom out.
 *
 *   node tools/build/brightclassroom.js     rewrites app/stages/brightclassroom.json
 *                                           and app/lessons/demo/gk-lkg-bright-classroom.json
 *
 * Five steps in one room, each done as it is said: the class looks round and
 * the teacher says namaste; friends pat the empty mat; the teacher by the
 * board; she writes on it; the light grows at the windows, and a sparrow
 * comes to the sill.
 *
 * The words, their order and their recorded clips are those of the school
 * tour's classroom (app/lessons/demo/gk-lkg-our-classroom.json, stage
 * `classroom`). That lesson and that room are the tour's own: this reads the
 * words from it and changes neither.
 *
 * The room is app/src/builders/brightclassroom.js, the people and the light
 * are classlife.js, and where everything stands is `classPlan` in rooms-plan.js.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOM_COLOURS, classPlan } from '../../app/src/builders/rooms-plan.js';
import { loadFont } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const STAGE = 'brightclassroom';
const LESSON = 'gk-lkg-bright-classroom';
const plan = classPlan();
const { room, windows } = plan;
const font = await loadFont();

/* ------------------------------------------------------------ the place -- */

const props = [
  { build: 'brightclassroom', position: '0 0 0', contact: false },
  { build: 'classlife', position: '0 0 0', contact: false },
  ...windows.spans.map(([z0, z1]) => ({
    model: 'realwindow', position: at(room.left - 0.1, windows.low, (z0 + z1) / 2), rotation: '0 90 0', scale: at(z1 - z0, windows.high - windows.low, 1), contact: false, castShadow: false,
  })),
  { model: 'realclock', position: at(2.35, 2.42, room.back + 0.02), scale: '1.25 1.25 1.25', contact: false, castShadow: false },
  { build: 'fan', position: at(0, room.high, -1.6), contact: false, castShadow: false, params: { drop: 0.35, radius: 0.7, rpm: 34, body: '#ffffff', blade: '#eef2f4' } },
  { build: 'flagline', position: '0 0 0', contact: false, castShadow: false, _comment: 'A string of paper flags across the room under the ceiling.', params: { poles: false, height: 3.02, size: 0.2, every: 0.36, sag: 0.05, lines: `${room.left} -3.1, ${room.right} -3.1` } },
  // Outside the windows.
  { model: 'realmangotree', position: '-9.5 0 -5.5', rotation: '0 30 0', scale: '1.1 1.1 1.1' },
  { model: 'realmangotree', position: '-12.5 0 1.5', rotation: '0 150 0' },
];

const stage = {
  id: STAGE,
  _comment:
    'A bright classroom in the morning: the blackboard across the back wall, two tall windows on the left with the light falling in, the class on striped mats with a place left for the child, and the walls full of what a class makes. ' +
    'The room is `brightclassroom`; the teacher, the class, the writing on the board and the light are `classlife` (app/src/builders/); where it all stands is `classPlan` in app/src/builders/rooms-plan.js. ' +
    'WRITTEN BY tools/build/brightclassroom.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.66 },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 44 },
  sun: {
    position: '-7 8.5 3.5', color: '#fff0d0', intensity: 1.9,
    _comment: 'From the window side, high, a little in front of the class. The walls and the ceiling throw no shadow, so this is the light in the room.',
  },
  light: { sky: '#f4f4ee', ground: '#cfc2a4', intensity: 0.5 },
  fog: { color: '#d8e2e6', near: 30, far: 115 },
  shadows: true,
  shadow: { extent: 9, mapSize: 2048, centre: '0 0 -3.6', _comment: 'A small box: only the room, so the shadow of a hand is sharp.' },
  start: { position: '0 1.15 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

const words = JSON.parse(await fs.readFile(lessonFile('demo/gk-lkg-our-classroom'), 'utf8'));

const NAMES = [
  ['Classroom', 'CLASSROOM', 'कक्षा', ROOM_COLOURS.classroom, plan.signs.board],
  ['Friends', 'FRIENDS', 'दोस्त', ROOM_COLOURS.friends, plan.signs.friends],
  ['Didi', 'DIDI', 'दीदी', ROOM_COLOURS.didi, plan.signs.board],
  ['Blackboard', 'BLACKBOARD', 'ब्लैकबोर्ड', ROOM_COLOURS.blackboard, plan.signs.board],
  ['Windows', 'WINDOWS', 'खिड़कियाँ', ROOM_COLOURS.windows, plan.signs.windows],
];
const named = NAMES.map(([key, word, hindi, color, where]) => signs(font, where)(key, word, hindi, color));

/** A sparrow that comes to the near window's sill in the last step, hops along it, and chirps when the voice has finished. */
const sill = { x: room.left + 0.045, y: windows.low, z0: windows.spans[1][0] + 0.2, z1: windows.spans[1][1] - 0.35 };
const along = (k) => [sill.x, sill.y, sill.z0 + (sill.z1 - sill.z0) * k];
const hop = (t, from, to, yaw) => [{ t, at: along(from), yaw, stop: true, arc: 0.07 }, { t: t + 0.2, at: along(to), yaw, stop: true }];
const sparrow = {
  id: 'sparrow', model: 'realsparrow2', position: at(...along(0)), scale: '1.5 1.5 1.5', contact: false, sound: 'sparrow.mp3',
  perform: {
    loop: [0, 9], calls: 4.3,
    path: [
      { t: 0, at: along(0.1), yaw: 60, stop: true }, ...hop(0.9, 0.1, 0.4, 20), ...hop(1.5, 0.4, 0.7, 10), { t: 2.4, at: along(0.7), yaw: 80, stop: true },
      { t: 2.9, at: along(0.7), yaw: 80, pitch: 34, stop: true }, { t: 3.2, at: along(0.7), yaw: 80, pitch: 0, stop: true }, { t: 4.1, at: along(0.7), yaw: 96, stop: true }, { t: 4.6, at: along(0.7), yaw: 88, pitch: -12, stop: true },
      { t: 6.4, at: along(0.7), yaw: 70, stop: true }, ...hop(6.9, 0.7, 0.4, 160), ...hop(7.6, 0.4, 0.1, 160), { t: 9, at: along(0.1), yaw: 60, stop: true },
    ],
  },
};
const library = JSON.parse(await fs.readFile(path.join(ROOT, 'app/assets/library.json'), 'utf8')).models;
for (const id of [sparrow.model, ...props.map((prop) => prop.model).filter(Boolean)]) if (!library[id]) throw new Error(`${id} is not in the library`);

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Our classroom, with everybody in it doing what the voice says: the class looks round and the teacher says namaste; the nearest friends pat the empty mat; the teacher stands by the board and shows it; she writes A, B, C on it, the chalk line growing under her hand; and the light grows at the windows, with a sparrow on the sill. ' +
    'The words, their order and the clips are those of gk-lkg-our-classroom (the school tour\'s own room, which is left as it is): the clips are named `our_classroom_s1` to `_s5`. ' +
    'Laid out by tools/build/brightclassroom.js: change it there.',
  budget: {
    distinctProps: 4,
    why:
      'Not in the checker\'s sum, because they are built and not placed: the room, the teacher (7,900 triangles) and the six children of the class (5,700 to 5,900 each). The school visit has eleven such people.',
  },
  objects: [...named.flat(), sparrow],
  steps: words.steps.map(({ duration, script, audio }, i) => ({ duration, script, audio, show: [...named[i].map((thing) => thing.id), ...(i === 4 ? [sparrow.id] : [])] })),
};
await fs.writeFile(lessonFile(`demo/${LESSON}`), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(`demo/${LESSON}`))}: ${lesson.objects.length} objects, ${lesson.steps.length} steps`);
