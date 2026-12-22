#!/usr/bin/env node
/**
 * Lay the "3D shapes" lesson out at a children's birthday party in a hall.
 *
 *   node tools/build/solidshapes.js    writes app/stages/partyhall.json
 *                                      and app/lessons/math-ukg-3d-shapes.json
 *
 * For the sheet's UKG maths "3D shapes". A party hall: peach walls over a teal
 * dado, a long table in the middle, bunting under the ceiling, bunches of
 * balloons, presents in the corner. "Hello kids!" from the door end, then the
 * child steps up to the table and one shape is named at a time. Each is a
 * real party thing that comes onto the table doing something, with the shape
 * on its own beside it, turning slowly (`solidshape`, app/src/builders/solids.js):
 *   cube      a big dice drops onto the table, bounces and spins;
 *   cuboid    a long gift box pops up;
 *   sphere    a ball bounces along the table to its place;
 *   cylinder  a toy drum;
 *   cone      a party hat drops onto the table.
 * Then all five together.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-ukg-3d-shapes-s03.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-3d-shapes';
const STAGE = 'partyhall';

/* ------------------------------------------------------------ the place -- */

/** The hall: its back wall's inside face is at z = −4.52; behind the child a short second room closes it. */
const ROOM = { z: -1.6, width: 7, depth: 6, height: 3.3 };
const BACK = ROOM.z - ROOM.depth / 2 + 0.08;
const WALLS = { wall: '#f6d9c2', dado: '#2f8f8a', floor: '#c9c2b6', trimColor: '#f4f1ea', ceiling: '#fbf3ea' };

/** The long table: two wooden tables end to end, 0.8 m high, across the hall. */
const TABLE = { z: -1.75, top: 0.8, halfWide: 1.77 };
/** Where each shape stands on the table, left to right. */
const SPOT = { cube: -1.32, cuboid: -0.66, sphere: 0, cylinder: 0.66, cone: 1.32 };
/** Where the child stands for each step: in front of the table, opposite its shape. */
const NEAR = -0.85;
/** And for "Hello kids!" and the goodbye: a step back from the middle of the table, near enough that the shapes on it are not specks. */
const FAR = -0.2;

/** A bunch of three balloons on strings tied to a weight on the floor. */
const BALLOONS = ['realredballoonlight', 'realyellowballoonlight', 'realblueballoonlight', 'realgreenballoonlight', 'realpinkballoonlight', 'realorangeballoonlight', 'realpurpleballoonlight'];
function bunch(x, z, first, turn = 0) {
  const ends = [[-0.16, 2.05, 0], [0.14, 2.2, 0.05], [0, 2.4, -0.1]];
  return [
    { build: 'balloonstrings', contact: false, castShadow: false, position: at(x, 0.02, z), params: { ends: ends.map((e) => e.join(' ')).join(', ') } },
    ...ends.map((e, i) => ({
      model: BALLOONS[(first + i) % BALLOONS.length], position: at(x + e[0], e[1], z + e[2]), rotation: `0 ${turn + i * 40} 0`, contact: false,
    })),
  ];
}

const props = [
  {
    build: 'room', contact: false, castShadow: false, position: at(0, 0, ROOM.z),
    _comment: 'The hall: peach plaster over a teal dado, a pale stone floor, two windows down each side. Its walls and ceiling throw no shadow, so the sun lights the room as if through the open side.',
    params: { width: ROOM.width, depth: ROOM.depth, height: ROOM.height, windows: 2, doors: '', ...WALLS },
  },
  {
    build: 'room', contact: false, castShadow: false, position: at(0, 0, ROOM.z + ROOM.depth / 2 + 1), rotation: '0 180 0',
    _comment: 'The rest of the hall behind the child, turned round, so its back wall closes the open side.',
    params: { width: ROOM.width, depth: 2, height: ROOM.height, windows: 0, doors: '', ...WALLS },
  },
  { _comment: 'The long table, two tables end to end.', model: 'realwoodtable', position: at(-0.885, 0, TABLE.z), contact: false },
  { model: 'realwoodtable', position: at(0.885, 0, TABLE.z), contact: false },
  {
    _comment: 'Bunting from wall to wall under the ceiling: one swag along the back wall, one over the child.', build: 'flagline', contact: false, castShadow: false, position: '0 0 0',
    params: { lines: `-3.45 ${BACK + 0.3}, 3.45 ${BACK + 0.3}; -3.45 0.3, 3.45 0.3`, height: 3.25, poles: false, every: 0.42, size: 0.26, sag: 0.09 },
  },
  ...bunch(-2.9, BACK + 0.55, 0, 10),
  ...bunch(2.9, BACK + 0.55, 3, -20),
  ...bunch(-3.0, -0.4, 5, 30),
  { _comment: 'Chairs along the back wall for the party.', model: 'realplasticchair', position: at(-1.6, 0, BACK + 0.45), rotation: '0 0 0', contact: false },
  { model: 'realplasticchair', position: at(-0.8, 0, BACK + 0.45), rotation: '0 0 0', contact: false },
  { model: 'realplasticchair', position: at(0.8, 0, BACK + 0.45), rotation: '0 0 0', contact: false },
  { model: 'realplasticchair', position: at(1.6, 0, BACK + 0.45), rotation: '0 0 0', contact: false },
  { _comment: 'Presents for the birthday child by the back wall on the right, where the whole of them is in view.', model: 'realgiftpair', position: at(2.25, 0, BACK + 0.55), rotation: '0 -25 0', scale: '1.2 1.2 1.2', contact: false },
  { _comment: 'A door at the back on the left.', model: 'realdoor', position: at(-2.7, 0, BACK + 0.06), rotation: '0 0 0', scale: '1.05 1.05 1.05', contact: false, castShadow: false },
  { model: 'realpottedpalm', position: at(2.95, 0, BACK + 0.45), rotation: '0 30 0', contact: false },
  { model: 'realclock', position: at(3.2, 1.6, BACK + 0.03), contact: false, castShadow: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A hall decked out for a child\'s birthday party, for the 3D shapes lesson: peach walls over a teal dado, a pale stone floor, a long wooden table across the middle, ' +
    'bunting from wall to wall under the ceiling, bunches of balloons on strings in the corners, party chairs along the back wall, presents in the corner. ' +
    'The fourth wall is open behind the child (room.js) and a second, shorter room closes it. WRITTEN BY tools/build/solidshapes.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '4.5 5 6.5', color: '#fff1dc', intensity: 2.3,
    _comment: 'Low, behind the child and to the right. The walls and ceiling throw no shadow, so this is the light in the room: every shape on the table throws a clear dark shadow forward and to the left on the table top.',
  },
  light: { sky: '#f4ece4', ground: '#bfae98', intensity: 0.42 },
  fog: { color: '#e8e0d8', near: 30, far: 100 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0.8 -1.9', contactLift: 0.01 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** A name over each shape's place on the table; the title higher, over the middle. */
const nameOver = (x) => signs(font, { stand: { x }, word: { y: 1.42, z: TABLE.z - 0.3, most: 0.22, widest: 1.1 }, hindi: { y: 1.2, z: TABLE.z - 0.3, height: 0.13 } });
const titleSign = signs(font, { stand: { x: 0 }, word: { y: 1.85, z: TABLE.z - 0.7, most: 0.34, widest: 1.9 }, hindi: { y: 1.56, z: TABLE.z - 0.7, height: 0.16 } });

const top = TABLE.top;
const Z = TABLE.z;
/** The real thing stands left of its spot, the plain shape right of it. */
const REAL = -0.13;
const PLAIN = 0.15;

const plain = (kind, color, size) => ({
  id: `plain${kind[0].toUpperCase()}${kind.slice(1)}`, build: 'solidshape', contact: false,
  params: { kind, color, size }, position: at(SPOT[kind] + PLAIN, top, Z), turn: 7, arrive: 'pop',
});

/** The dice drops from over the table, bounces twice and spins to rest. */
const diceAt = (dy, dx = 0) => [SPOT.cube + REAL + dx, top + dy, Z];
const dice = {
  id: 'dice', model: 'realdice', position: at(...diceAt(0)), rotation: '0 20 0', scale: '4 4 4', contact: false,
  perform: {
    path: [
      { t: 0, at: diceAt(0.55, 0.12), yaw: 0, pitch: 30, roll: 20 },
      { t: 0.55, at: diceAt(0, 0.06), yaw: 90, pitch: 0, roll: 0, arc: 0.12 },
      { t: 1.05, at: diceAt(0, 0.02), yaw: 160, arc: 0.04 },
      { t: 1.4, at: diceAt(0), yaw: 200, stop: true },
    ],
  },
};
const diceStill = { id: 'diceStill', model: 'realdice', position: at(...diceAt(0)), rotation: '0 200 0', scale: '4 4 4', contact: false };

/** A long gift box: the gift model drawn long and low. */
const gift = { id: 'gift', model: 'realgift', position: at(SPOT.cuboid + REAL - 0.03, top, Z), rotation: '0 0 0', scale: '1.45 0.62 1', contact: false, arrive: 'pop' };

/** The ball comes bouncing along the table from the right and settles. */
const ballAt = (dx) => [SPOT.sphere + REAL + dx, top, Z];
const ball = {
  id: 'ball', model: 'realredball', position: at(...ballAt(0)), contact: false,
  perform: {
    path: [
      { t: 0, at: ballAt(0.62), yaw: -90, arc: 0.3 },
      { t: 0.7, at: ballAt(0.3), yaw: -90, arc: 0.16 },
      { t: 1.25, at: ballAt(0.08), yaw: -90, arc: 0.06 },
      { t: 1.65, at: ballAt(0), yaw: -90, stop: true },
    ],
  },
};
const ballStill = { id: 'ballStill', model: 'realredball', position: at(...ballAt(0)), contact: false };

const drum = { id: 'drum', model: 'realtoydrum', position: at(SPOT.cylinder + REAL - 0.03, top, Z), rotation: '0 30 0', scale: '0.8 0.8 0.8', contact: false, arrive: 'pop' };

/** The party hat drops onto the table from above and settles. */
const hatAt = (dy) => [SPOT.cone + REAL, top + dy, Z];
const hat = {
  id: 'hat', model: 'realpartyhat', position: at(...hatAt(0)), scale: '1.1 1.1 1.1', contact: false,
  perform: {
    path: [
      { t: 0, at: hatAt(0.6), yaw: 0, roll: 25 },
      { t: 0.8, at: hatAt(0), yaw: 40, roll: 0, arc: 0.05 },
      { t: 1.2, at: hatAt(0), yaw: 60, stop: true },
    ],
  },
};
const hatStill = { id: 'hatStill', model: 'realpartyhat', position: at(...hatAt(0)), rotation: '0 60 0', scale: '1.1 1.1 1.1', contact: false };

const solids = {
  cube: plain('cube', '#e63946', 0.18),
  cuboid: plain('cuboid', '#2a7de1', 0.12),
  sphere: plain('sphere', '#f4b400', 0.2),
  cylinder: plain('cylinder', '#2a9d5c', 0.22),
  cone: plain('cone', '#8e44c9', 0.24),
};

const STEPS = [
  {
    act: 'hello', word: '3D SHAPES', hindi: 'ठोस आकार', colour: '#e8541c', length: 8000,
    say: { en: 'Hello kids! Today we will learn 3D shapes. We can hold them in our hands.', hi: 'नमस्ते बच्चो! आज हम ठोस आकार सीखेंगे। इन्हें हम हाथ में पकड़ सकते हैं।' },
    // The five plain shapes wait on the table, turning: an empty table was a dull first picture.
    show: Object.values(solids).map((s) => s.id),
  },
  {
    act: 'cube', word: 'CUBE', hindi: 'घन', colour: '#e63946', length: 9000,
    say: { en: 'This is a cube. A dice is a cube. It has six square faces.', hi: 'यह घन है। पासा एक घन है। इसके छह चौकोर मुख होते हैं।' },
    show: ['dice', solids.cube.id],
  },
  {
    act: 'cuboid', word: 'CUBOID', hindi: 'घनाभ', colour: '#2a7de1', length: 9000,
    say: { en: 'This is a cuboid. A gift box is a cuboid. It is like a long box.', hi: 'यह घनाभ है। उपहार का डिब्बा एक घनाभ है। यह लंबे डिब्बे जैसा होता है।' },
    show: ['gift', solids.cuboid.id],
  },
  {
    act: 'sphere', word: 'SPHERE', hindi: 'गोला', colour: '#e09a00', length: 9500,
    say: { en: 'This is a sphere. A ball is a sphere. It is round all over, so it can roll and bounce.', hi: 'यह गोला है। गेंद एक गोला है। यह चारों ओर से गोल है, इसलिए लुढ़कती और उछलती है।' },
    show: ['ball', solids.sphere.id],
  },
  {
    act: 'cylinder', word: 'CYLINDER', hindi: 'बेलन', colour: '#2a9d5c', length: 9500,
    say: { en: 'This is a cylinder. A drum is a cylinder. It is round at the top and round at the bottom.', hi: 'यह बेलन है। ढोल एक बेलन है। यह ऊपर से गोल और नीचे से भी गोल है।' },
    show: ['drum', solids.cylinder.id],
  },
  {
    act: 'cone', word: 'CONE', hindi: 'शंकु', colour: '#8e44c9', length: 9500,
    say: { en: 'This is a cone. A party hat is a cone. It is round at the bottom and has a point at the top.', hi: 'यह शंकु है। पार्टी टोपी एक शंकु है। यह नीचे से गोल और ऊपर से नुकीली होती है।' },
    show: ['hat', solids.cone.id],
  },
  {
    act: 'bye', word: '3D SHAPES', hindi: 'ठोस आकार', colour: '#e8541c', length: 10000,
    say: { en: 'Cube, cuboid, sphere, cylinder and cone. These are 3D shapes!', hi: 'घन, घनाभ, गोला, बेलन और शंकु। ये हैं ठोस आकार!' },
    show: ['diceStill', 'gift', 'ballStill', 'drum', 'hatStill', ...Object.values(solids).map((s) => s.id)],
  },
];

const objects = [dice, diceStill, gift, ball, ballStill, drum, hat, hatStill, ...Object.values(solids)];
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const titled = each.act === 'hello' || each.act === 'bye';
  const words = (titled ? titleSign : nameOver(SPOT[each.act]))(key, each.word, each.hindi, each.colour);
  objects.push(...words);
  const stand = titled ? at(0, 0, FAR) : at(SPOT[each.act], 0, NEAR);
  step(each.say, each.length, { show: [...words.map((w) => w.id), ...each.show], stand });
}

const BUDGET = {
  distinctProps: 14,
  why:
    'Thirteen different models are in the hall (table, chairs, door, palm, clock, presents, seven colours of balloon; and on their own steps the dice, gift box, ball, drum and party hat) where a place is allowed four: ' +
    'a party is known by its things, and the lesson is five of them. The heaviest is the drum, at five thousand triangles; each balloon is thirteen hundred. ' +
    'Not in the checker\'s sum, because they are built and not placed: the hall, the bunting, the balloon strings and the five plain shapes.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The five 3D shapes at a birthday party in a hall (app/stages/partyhall.json). "Hello kids!" from the door end; then the child stands at the long table, opposite one shape at a time: ' +
    'a big dice drops onto the table and spins (cube); a long gift box pops up (cuboid); a ball bounces along the table (sphere); a toy drum (cylinder); a party hat drops onto the table (cone). ' +
    'Beside each real thing its plain shape stands in one bright colour and turns slowly (`solidshape`, app/src/builders/solids.js). Then all five together. ' +
    'Each name hangs over its place in solid letters, with its Hindi on a card under it. Words, layout and the place all come from tools/build/solidshapes.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
