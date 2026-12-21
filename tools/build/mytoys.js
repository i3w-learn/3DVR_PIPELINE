#!/usr/bin/env node
/**
 * Lay the "My toys" lesson out in a toy shop at the edge of a fair.
 *
 *   node tools/build/mytoys.js     rewrites app/stages/toyshop.json
 *                                  and app/lessons/evs-nur-my-toys.json
 *
 * The child stands inside a small bazaar toy shop: red-oxide floor, yellow
 * walls over a green dado, wooden shelves packed with toys down both sides and
 * behind, the shutter rolled up over a wide open front, and through it the
 * fair in the sun: stalls across the lane and the giant wheel beyond. On the
 * floor in front of them, ONE toy at a time plays as the voice names it:
 *   ball      bounces across the floor;
 *   top       spins round and round;
 *   train     runs round its wooden track;
 *   car       zooms across and back;
 *   blocks    hop one by one onto a tower;
 *   teddy     sways hello;
 *   doll      turns to show her dress and cap;
 *   drum      jumps with each beat;
 *   balloon   floats up to the ceiling;
 *   kite      flies over the fair, its string held by a boy in the lane.
 * "Hello kids!" comes first, and the last step names all ten with all ten in view.
 *
 * The sheet's topic: Nursery EVS "My toys". Where the shop's walls stand is
 * here and in app/src/builders/toyshop.js (the shop itself, the track, the
 * blocks and the balloon with its string).
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-nur-my-toys';
const STAGE = 'toyshop';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };

/** The inside of the shop (toyshop.js): side walls, the wall behind the child, the open front, the ceiling, the top of the opening. */
const SHOP = { left: -3.2, right: 3.2, behind: 2.0, front: -4.6, high: 3.45, opening: 3.0 };

/** Where the one toy plays: the middle of the floor, well inside the front. */
const SPOT = { x: 0, z: -2.5 };

/**
 * Where a name hangs: in the air over the toy, against the fair seen through
 * the open front and under the beam over it, so nothing in the shop hides it.
 */
const WHERE = {
  word: { x: 0, y: 1.78, z: -2.95, most: 0.38, widest: 2.2 },
  hindi: { y: 1.36, height: 0.3 },
};

/** Dark, strong colours that read against the sunny fair; no two that follow one another alike. */
const COLOURS = {
  title: '#c2185b', ball: '#1565c0', top: '#d84315', train: '#2e7d32', car: '#6a1b9a', blocks: '#c62828',
  teddy: '#5d4037', doll: '#ad1457', drum: '#00695c', balloon: '#d32f2f', kite: '#283593',
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = 8500;

const round = (v) => Number(v.toFixed(3));
const P = (x, y, z) => [round(x), round(y), round(z)];

/* ------------------------------------------------------- the place -- */

const props = [];
const add = (prop) => props.push(prop);

add({
  build: 'toyshop', position: '0 0 0', contact: false, castShadow: false, params: SHOP,
  _comment: 'The shop: floor, walls, ceiling, the front pillars and beam, the rolled-up shutter and the step down to the lane (app/src/builders/toyshop.js).',
});
add({
  model: need('realrug'), position: at(SPOT.x, 0.014, SPOT.z + 0.05), rotation: '0 90 0', scale: '1.55 1 1.6', contact: false, castShadow: false,
  _comment: 'The rug in the middle of the floor, where each toy is shown.',
});

/* The shelves: four down each side wall and three on the wall behind the child, one model drawn eleven times. */
const SHELF = 1.2;
const BOARDS = [0.07, 0.46, 0.84, 1.25, 1.63, 2.04];
const SIDE_X = 0.2;
const SHELVES = {
  l1: [SHOP.left + SIDE_X, -3.85, 90], l2: [SHOP.left + SIDE_X, -2.78, 90], l3: [SHOP.left + SIDE_X, -1.71, 90], l4: [SHOP.left + SIDE_X, -0.64, 90], l5: [SHOP.left + SIDE_X, 0.43, 90],
  r1: [SHOP.right - SIDE_X, -3.85, -90], r2: [SHOP.right - SIDE_X, -2.78, -90], r3: [SHOP.right - SIDE_X, -1.71, -90], r4: [SHOP.right - SIDE_X, -0.64, -90], r5: [SHOP.right - SIDE_X, 0.43, -90],
  b1: [-1.6, SHOP.behind - SIDE_X, 180], b2: [-0.53, SHOP.behind - SIDE_X, 180], b3: [1.9, SHOP.behind - SIDE_X, 180],
};
add({
  build: 'planted', position: '0 0 0', contact: false,
  params: { model: need('realtoyshelf'), spots: Object.values(SHELVES).map(([x, z, turn]) => `${n3(x)} ${n3(z)} ${SHELF} ${turn} 0`).join(', ') },
  _comment: 'Open wooden shelf units: five down each side wall, three on the wall behind the child.',
});

/** Every small toy on the shelves, by kind: one `planted` a kind draws all of that kind with one stroke. */
const planted = new Map();
const plant = (model, x, z, size, turn, y) => {
  need(model);
  if (!planted.has(model)) planted.set(model, []);
  planted.get(model).push([x, z, size, turn, y].map(n3).join(' '));
};
const L = -0.28, C = 0, R = 0.28;
/** Stand a toy on a board of a shelf, grown or shrunk to fit it. `side` turns a long toy along the board. */
function toy(shelf, board, along, model, { tall = 0.29, wide = 0.42, side = false } = {}) {
  // The rocking horse and the toy car are the heaviest shelf toys; boxed, as a shop keeps its bigger toys, they cost a third.
  if (model === 'realrockinghorse' || model === 'realtoycar') { model = 'realgiftlight'; side = false; tall = 0.3; }
  const size = library[need(model)];
  const [across, deep] = side ? [size.depth, size.width] : [size.width, size.depth];
  const scale = Math.min(tall / size.height, wide / across, 0.3 / deep);
  const [sx, sz, turn] = SHELVES[shelf];
  const a = (turn * Math.PI) / 180;
  plant(model, sx + along * Math.cos(a), sz - along * Math.sin(a), scale, turn + (side ? 90 : 0), BOARDS[board]);
}
const SIDE = { side: true };
const SMALL = { tall: 0.22 };
/** What stands on each shelf unit, from the top board down. Light models only. */
const ON_SHELVES = {
  l1: [[[L, 'realteddylight'], [R, 'realgiftlight']], [[C, 'realwoodtrain', SIDE]], [[L, 'realredball'], [R, 'realduckplush']], [[C, 'realrockinghorse', { tall: 0.34, side: true }]], [[L, 'realtoyrobot'], [R, 'realstackrings']], [[L, 'realgiftlight'], [R, 'realyellowball']]],
  l2: [[[L, 'realduckplush'], [R, 'realtoyrobot']], [[L, 'realblueball'], [R, 'realpartyhat']], [[C, 'realtoycar', { tall: 0.22 }]], [[L, 'realteddylight'], [R, 'realrubberduck', SMALL]], [[C, 'realwoodtrain', SIDE]], [[L, 'realstackrings'], [R, 'realgiftlight']]],
  l3: [[[C, 'realgiftlight', { tall: 0.32 }]], [[L, 'realrubberduck', SMALL], [R, 'realyellowball']], [[L, 'realteddylight'], [R, 'realtoyrobot']], [[C, 'realtoycar', { tall: 0.22 }]], [[L, 'realduckplush'], [R, 'realredball']], [[C, 'realwoodtrain', SIDE]]],
  l4: [[[L, 'realpartyhat'], [R, 'realteddylight']], [[C, 'realrockinghorse', { tall: 0.34, side: true }]], [[L, 'realgiftlight'], [R, 'realblueball']], [[L, 'realstackrings'], [R, 'realduckplush']], [[C, 'realtoycar', { tall: 0.22 }]], [[L, 'realyellowball'], [R, 'realgiftlight']]],
  r1: [[[L, 'realgiftlight'], [R, 'realteddylight']], [[L, 'realyellowball'], [R, 'realtoyrobot']], [[C, 'realwoodtrain', SIDE]], [[L, 'realduckplush'], [R, 'realstackrings']], [[C, 'realrockinghorse', { tall: 0.34, side: true }]], [[L, 'realredball'], [R, 'realgiftlight']]],
  r2: [[[C, 'realteddylight', { tall: 0.36 }]], [[C, 'realtoycar', { tall: 0.22 }]], [[L, 'realrubberduck', SMALL], [R, 'realblueball']], [[L, 'realtoyrobot'], [R, 'realpartyhat']], [[L, 'realgiftlight'], [R, 'realduckplush']], [[C, 'realwoodtrain', SIDE]]],
  r3: [[[L, 'realstackrings'], [R, 'realgiftlight']], [[L, 'realduckplush'], [R, 'realredball']], [[C, 'realwoodtrain', SIDE]], [[L, 'realteddylight'], [R, 'realyellowball']], [[C, 'realtoycar', { tall: 0.22 }]], [[L, 'realtoyrobot'], [R, 'realrubberduck', SMALL]]],
  r4: [[[L, 'realblueball'], [R, 'realteddylight']], [[L, 'realgiftlight'], [R, 'realpartyhat']], [[C, 'realrockinghorse', { tall: 0.34, side: true }]], [[L, 'realduckplush'], [R, 'realtoyrobot']], [[L, 'realstackrings'], [R, 'realredball']], [[C, 'realtoycar', { tall: 0.22 }]]],
  b1: [[[L, 'realteddylight'], [R, 'realgiftlight']], [[C, 'realwoodtrain', SIDE]], [[L, 'realyellowball'], [R, 'realduckplush']], [[L, 'realtoyrobot'], [R, 'realstackrings']], [[C, 'realtoycar', { tall: 0.22 }]], [[L, 'realredball'], [R, 'realgiftlight']]],
  b2: [[[C, 'realrockinghorse', { tall: 0.34, side: true }]], [[L, 'realduckplush'], [R, 'realblueball']], [[L, 'realgiftlight'], [R, 'realteddylight']], [[C, 'realwoodtrain', SIDE]], [[L, 'realpartyhat'], [R, 'realrubberduck', SMALL]], [[L, 'realstackrings'], [R, 'realyellowball']]],
  b3: [[[L, 'realgiftlight'], [R, 'realtoyrobot']], [[L, 'realteddylight'], [R, 'realredball']], [[C, 'realtoycar', { tall: 0.22 }]], [[L, 'realduckplush'], [R, 'realgiftlight']], [[C, 'realwoodtrain', SIDE]], [[L, 'realblueball'], [R, 'realstackrings']]],
};
ON_SHELVES.l5 = ON_SHELVES.r2;
ON_SHELVES.r5 = ON_SHELVES.l3;
/* One toy to a board, and none on the three units behind the child: a shop's shelves are full, but a headset has
   to draw every toy, and with two to a board the shelves alone came to 120,000 triangles (the last steps drew 230,000). */
const BEHIND = new Set(['b1', 'b2', 'b3']);
Object.entries(ON_SHELVES).forEach(([shelf, boards]) => {
  if (BEHIND.has(shelf)) return;
  boards.forEach((row, fromTop) => {
    // The top board is over the child's head and the bottom one at the floor: both left bare.
    if (fromTop === 0 || fromTop === boards.length - 1) return;
    const kept = row.length > 1 ? row.slice(0, 1).map(([, model, how]) => [C, model, how]) : row;
    for (const [along, model, how] of kept) toy(shelf, BOARDS.length - 1 - fromTop, along, model, how);
  });
});
for (const [model, spots] of planted) {
  add({ build: 'planted', position: '0 0 0', contact: false, castShadow: false, params: { model, spots: spots.join(', ') } });
}

/* The counter behind the child, by the door to the back: the shopkeeper's table. */
add({ model: need('realwoodtable'), position: at(0.75, 0, 1.35), rotation: '0 0 0', scale: '0.75 1.05 0.6', contact: false });

/* Kites pinned flat to the side walls over the shelves, the way a toy shop shows them. */
for (const [x, z, turn, model] of [
  [SHOP.left + 0.03, -3.3, 90, 'realdiamondkitelight'], [SHOP.left + 0.03, -1.2, 90, 'realpurplekitelight'],
  [SHOP.right - 0.03, -3.3, -90, 'realpurplekitelight'], [SHOP.right - 0.03, -1.2, -90, 'realdiamondkitelight'],
]) add({ model: need(model), position: at(x, 2.42, z), rotation: `0 ${turn} 0`, scale: '0.95 0.95 0.95', contact: false, castShadow: false });

/* A bunch of balloons tied to the right-hand pillar at the front, swaying a little in the breeze from the lane. */
const BUNCH = { x: SHOP.right - 0.42, y: 1.3, z: SHOP.front + 0.32 };
const BALLOONS = [
  ['realredballoonlight', -0.1, 1.05, 0.02, 0], ['realyellowballoonlight', 0.14, 1.12, -0.06, 0.2], ['realgreenballoonlight', -0.02, 1.32, -0.1, 0.45],
  ['realblueballoonlight', 0.2, 1.34, 0.08, 0.7], ['realpinkballoonlight', -0.22, 1.28, -0.02, 0.85], ['realorangeballoonlight', 0.04, 1.5, 0.05, 0.3],
];
const ends = [];
for (const [model, dx, dy, dz, phase] of BALLOONS) {
  add({
    build: 'livetoy', position: at(BUNCH.x + dx, BUNCH.y + dy, BUNCH.z + dz), contact: false, castShadow: false,
    params: { model: need(model), motion: 'sway', amount: 5, period: 3.4, phase },
  });
  ends.push(`${n3(dx)} ${n3(dy)} ${n3(dz)}`);
}
add({ build: 'balloonstring', position: at(BUNCH.x, BUNCH.y, BUNCH.z), contact: false, castShadow: false, params: { ends: ends.join(', ') } });

/* The fair across the lane: stalls and a tent, and beyond them the giant wheel and the swing ride. */
add({ model: need('realfairstall'), position: '-3.6 0 -12.5', rotation: '0 0 0', contact: false });
add({ model: need('realclothstall'), position: '0.4 0 -12.2', rotation: '0 0 0', contact: false });
add({ model: need('realfairstall'), position: '4.4 0 -12.8', rotation: '0 -8 0', contact: false });
add({ model: need('realfairtent'), position: '-10 0 -19', rotation: '0 20 0', contact: false, castShadow: false });
add({ model: need('realgiantwheel'), position: '-7 0 -40', rotation: '0 15 0', contact: false, castShadow: false });
add({ model: need('realswingride'), position: '13 0 -30', rotation: '0 0 0', contact: false, castShadow: false });

const stage = {
  id: STAGE,
  _comment:
    'A small bazaar toy shop at the edge of a fair, for the My toys lesson. Inside: a polished red-oxide floor, warm yellow walls over a green dado, wooden shelves packed with toys down both sides and behind the child, kites pinned over them, a bunch of balloons tied at the front. ' +
    'The shutter is rolled up over a wide open front; through it the lane, the fair\'s stalls and tent across it, and the giant wheel and the swing ride beyond. Sand underfoot outside, no grass and no hills (Manas, 16 December 2026). ' +
    'The shop itself is app/src/builders/toyshop.js. WRITTEN BY tools/build/mytoys.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, turn: 5, _comment: 'Dimmed so the sun, not the sky, lights the shop: that is what makes a shadow dark.' },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: {
    position: '-8 9.5 4', color: '#fff2dc', intensity: 2.2,
    _comment: 'High on the child\'s left and a little behind them: each toy on the floor throws a clear dark shadow to the right and away across the red floor. The shop\'s walls throw none, so the light reaches in as through the open front.',
  },
  light: { sky: '#eef0f2', ground: '#b48a6a', intensity: 0.34 },
  fog: { color: '#dcd8cf', near: 40, far: 150 },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: '0 0 -2.6', contactLift: 0.015, _comment: 'A small box round the floor of the shop, so the shadow of a small toy is sharp.' },
  // On a flat screen the eye is a seated child's (0.95 m) and a step further back than it was: from 1.2 m up and
  // 2.7 m away, a toy on the floor sat at the very bottom of the picture, half under the teacher's bar.
  start: { position: '0 0.95 0.9', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);

const X = SPOT.x, Z = SPOT.z;

/** The ball bounces across the floor and back, rolling as it goes. */
function ball(id, x0 = -0.85, x1 = 0.85, z = Z) {
  const hops = 8;
  const path = [];
  for (let i = 0; i <= hops; i += 1) {
    const k = i <= hops / 2 ? i / (hops / 2) : (hops - i) / (hops / 2);
    path.push({ t: round(i * 0.85), at: P(x0 + (x1 - x0) * k, 0, z), roll: round(-k * 540), stop: true, arc: i < hops ? 0.5 - 0.12 * Math.abs(Math.sin((i * Math.PI) / hops)) : 0 });
  }
  return { id, model: need('realsoccerball'), scale: '1.9 1.9 1.9', contact: false, position: at(x0, 0, z), perform: { path, loop: [0, round(hops * 0.85)] } };
}

/** The top spins on the floor, wandering in a little circle and leaning as a spinning top does. */
function top(id, x = X, z = Z) {
  const path = [];
  for (let i = 0; i <= 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    path.push({ t: round(i * 0.5), at: P(x + Math.cos(a) * 0.14, 0, z + Math.sin(a) * 0.1), yaw: round(i * 300), pitch: round(6 * Math.sin(a * 2)), roll: round(6 * Math.cos(a * 2)) });
  }
  return {
    id, model: need('realspinningtop'), scale: '9 9 9', contact: false, position: at(x, 0, z),
    perform: { moves: { spin: { clip: 'Spin animation', speed: 2 } }, play: [{ t: 0, move: 'spin' }], path, loop: [0, 8] },
  };
}

/** The toy train runs round its track, nose first. */
const TRACK = { x: X, z: Z, radius: 0.7 };
function train(id, x = TRACK.x, z = TRACK.z, period = 6) {
  const path = [];
  const N = 24;
  for (let i = 0; i <= N; i += 1) {
    const a = (i / N) * Math.PI * 2;
    path.push({ t: round((i / N) * period), at: P(x + Math.cos(a) * TRACK.radius, 0.05, z + Math.sin(a) * TRACK.radius) });
  }
  return { id, model: need('realtoytrain'), scale: '2 2 2', contact: false, position: at(x + TRACK.radius, 0.05, z), perform: { path, nose: 90, loop: [0, period] } };
}
const track = (id, x = TRACK.x, z = TRACK.z) => ({ id, build: 'toytrack', contact: false, castShadow: false, position: at(x, 0.036, z), params: { radius: TRACK.radius, wide: 0.22 } });

/** The toy car zooms across the floor, turns, and zooms back. */
function car(id) {
  const path = [
    { t: 0, at: P(-1.3, 0, Z + 0.1), yaw: 90, stop: true },
    { t: 0.6, at: P(-1.3, 0, Z + 0.1), yaw: 90, stop: true },
    { t: 1.9, at: P(1.1, 0, Z + 0.1), yaw: 90 },
    { t: 2.6, at: P(1.35, 0, Z - 0.25), yaw: 0 },
    { t: 3.3, at: P(1.1, 0, Z - 0.55), yaw: -90 },
    { t: 4.6, at: P(-1.1, 0, Z - 0.55), yaw: -90 },
    { t: 5.3, at: P(-1.35, 0, Z - 0.2), yaw: -180 },
    { t: 6.0, at: P(-1.3, 0, Z + 0.1), yaw: -270, stop: true },
    { t: 7.0, at: P(-1.3, 0, Z + 0.1), yaw: -270, stop: true },
  ];
  return { id, model: need('realtoycar'), scale: '3 3 3', contact: false, position: at(-1.3, 0, Z + 0.1), perform: { path, loop: [0, 7] } };
}

/** The four blocks: in a row on the rug at first, then one by one each hops up onto the tower. */
const BLOCK = 0.26;
const BLOCKS = [['#e53935', 'A'], ['#1e88e5', 'B'], ['#43a047', 'C'], ['#fdd835', 'D']];
function blocks(prefix, tower = { x: X, z: Z + 0.15 }, start = 1.1, every = 1.35) {
  return BLOCKS.map(([color, letter], i) => {
    const home = P(-0.66 + i * 0.44, 0, tower.z - 0.5);
    const up = P(tower.x, i * BLOCK, tower.z);
    const t0 = start + i * every;
    return {
      id: `${prefix}${letter}`, build: 'toyblock', contact: false, position: at(...home), params: { size: BLOCK, color, letter },
      perform: {
        path: [
          { t: 0, at: home, yaw: 0, stop: true },
          { t: round(t0), at: home, yaw: 0, stop: true, arc: 0.45 },
          { t: round(t0 + 0.7), at: up, yaw: 90, stop: true },
          { t: 12, at: up, yaw: 90, stop: true },
        ],
      },
    };
  });
}

/** The teddy bear sits on the rug and sways hello from side to side. */
function teddy(id, x = X, z = Z, yaw = 0) {
  const path = [];
  for (let i = 0; i <= 8; i += 1) path.push({ t: i, at: P(x, 0, z), yaw, roll: i % 2 ? 9 : -9, stop: true });
  return { id, model: need('realteddy'), scale: '2.6 2.6 2.6', contact: false, position: at(x, 0, z), rotation: `0 ${yaw} 0`, perform: { path, loop: [0, 8] } };
}

/** The doll turns slowly round on the spot, to show her dress and her cap. */
function doll(id, x = X, z = Z) {
  const path = [];
  for (let i = 0; i <= 8; i += 1) path.push({ t: i * 1.25, at: P(x, 0, z), yaw: round(Math.sin((i / 8) * Math.PI * 2) * 25) });
  return { id, model: need('realdoll'), scale: '1.9 1.9 1.9', contact: false, position: at(x, 0, z), perform: { path, loop: [0, 10] } };
}

/** The drum jumps a little at each beat: dum, dum, dum. */
function drum(id, x = X, z = Z) {
  const path = [{ t: 0, at: P(x, 0, z), stop: true }];
  for (const beat of [2.0, 2.55, 3.1, 4.6, 5.15, 5.7, 7.2, 7.75, 8.3]) {
    path.push({ t: round(beat - 0.18), at: P(x, 0, z), stop: true, arc: 0.05 });
    path.push({ t: beat, at: P(x, 0, z), pitch: 0, stop: true });
  }
  path.push({ t: 9.5, at: P(x, 0, z), stop: true });
  return { id, model: need('realtoydrum'), scale: '2 2 2', contact: false, position: at(x, 0, z), rotation: '0 15 0', perform: { path, loop: [0, 9.5] } };
}

/** The balloon: resting on its string over the rug, then up, up, up to the ceiling, where it bobs. */
const BALLOON = { x: 1.12, z: Z - 0.1 };
function balloon(id, risen = false) {
  const low = P(BALLOON.x, 0.95, BALLOON.z);
  const high = P(BALLOON.x + 0.1, SHOP.high - 0.62, BALLOON.z - 0.2);
  const path = risen
    ? [{ t: 0, at: high, stop: true }, { t: 9, at: high, stop: true }]
    : [{ t: 0, at: low, stop: true }, { t: 2.4, at: low, stop: true }, { t: 3.4, at: P(BALLOON.x + 0.05, 1.7, BALLOON.z - 0.08) }, { t: 4.6, at: high, stop: true }, { t: 9, at: high, stop: true }];
  return {
    id, build: 'toyballoon', contact: false, castShadow: false, position: at(...(risen ? high : low)), params: { model: need('realredballoon'), scale: 1.8, string: 0.88 },
    perform: { path, bob: { high: 0.035, every: 2.2 } },
  };
}

/** The boy in the lane flying his kite over the fair, and its string to his hand. */
const BOY = { x: -1.1, z: -6.4 };
function kiteFlying(prefix) {
  const boy = { id: `${prefix}Boy`, model: need('realboy'), contact: true, position: at(BOY.x, 0, BOY.z), rotation: '0 200 0' };
  const kite = {
    id: `${prefix}Kite`, model: need('realpatang'), contact: false, castShadow: false, scale: '3 3 3', position: at(-3.4, 2.85, -9.2),
    perform: {
      path: [
        { t: 0, at: [-3.4, 2.85, -9.2], yaw: -18, roll: -8, pitch: -6 },
        { t: 2.2, at: [-2.9, 3.2, -9.5], yaw: -15, roll: 10, pitch: -12 },
        { t: 4.4, at: [-3.9, 2.65, -9.0], yaw: -20, roll: -14, pitch: -4 },
        { t: 6.4, at: [-3.1, 3.05, -9.3], yaw: -16, roll: 6, pitch: -10 },
        { t: 8.4, at: [-3.4, 2.85, -9.2], yaw: -18, roll: -8, pitch: -6 },
      ],
      loop: [0, 8.4],
    },
  };
  const string = { id: `${prefix}String`, build: 'kiteline', contact: false, castShadow: false, params: { kite: kite.id, sag: 0.06 }, position: at(BOY.x - 0.2, 1.0, BOY.z - 0.12) };
  return [boy, kite, string];
}

/* The steps: what is said, the name, and the one toy that plays. */
const HELLO = { key: 'Title', word: 'MY TOYS', hindi: 'मेरे खिलौने', color: COLOURS.title, length: 7500, say: { en: 'Hello kids! These are my toys. Let us play!', hi: 'नमस्ते बच्चो! ये हैं मेरे खिलौने। चलो खेलें!' } };
const TOYS = [
  { key: 'Ball', word: 'BALL', hindi: 'गेंद', color: COLOURS.ball, things: [ball('ball')], say: { en: 'This is a ball. The ball goes bounce, bounce, bounce!', hi: 'यह गेंद है। गेंद टप, टप, टप उछलती है!' } },
  { key: 'Top', word: 'TOP', hindi: 'लट्टू', color: COLOURS.top, things: [top('top')], say: { en: 'This is a top. The top spins round and round.', hi: 'यह लट्टू है। लट्टू गोल-गोल घूमता है।' } },
  { key: 'Train', word: 'TRAIN', hindi: 'रेलगाड़ी', color: COLOURS.train, things: [track('track'), train('train')], say: { en: 'This is a toy train. Choo choo! It goes round and round.', hi: 'यह खिलौना रेलगाड़ी है। छुक छुक! यह गोल-गोल चलती है।' } },
  { key: 'Car', word: 'CAR', hindi: 'कार', color: COLOURS.car, things: [car('car')], say: { en: 'This is a toy car. The car runs fast.', hi: 'यह खिलौना कार है। कार तेज़ दौड़ती है।' } },
  { key: 'Blocks', word: 'BLOCKS', hindi: 'ब्लॉक', color: COLOURS.blocks, things: blocks('block'), say: { en: 'These are blocks. We put one block on top of another.', hi: 'ये ब्लॉक हैं। हम एक ब्लॉक के ऊपर दूसरा ब्लॉक रखते हैं।' } },
  { key: 'Teddy', word: 'TEDDY', hindi: 'टेडी भालू', color: COLOURS.teddy, things: [teddy('teddy')], say: { en: 'This is a teddy bear. It is soft and cuddly.', hi: 'यह टेडी भालू है। यह नरम और प्यारा है।' } },
  { key: 'Doll', word: 'DOLL', hindi: 'गुड़िया', color: COLOURS.doll, things: [doll('doll')], say: { en: 'This is a doll. The doll wears a pretty cap.', hi: 'यह गुड़िया है। गुड़िया ने प्यारी टोपी पहनी है।' } },
  { key: 'Drum', word: 'DRUM', hindi: 'ड्रम', color: COLOURS.drum, things: [drum('drum')], say: { en: 'This is a drum. Dum, dum, dum! We beat the drum.', hi: 'यह ड्रम है। ढम, ढम, ढम! हम ड्रम बजाते हैं।' } },
  { key: 'Balloon', word: 'BALLOON', hindi: 'गुब्बारा', color: COLOURS.balloon, things: [balloon('balloon')], say: { en: 'This is a balloon. The balloon goes up, up, up!', hi: 'यह गुब्बारा है। गुब्बारा ऊपर, ऊपर, ऊपर जाता है!' } },
  { key: 'Kite', word: 'KITE', hindi: 'पतंग', color: COLOURS.kite, things: kiteFlying('kite'), say: { en: 'This is a kite. The kite flies high in the sky.', hi: 'यह पतंग है। पतंग आसमान में ऊँची उड़ती है।' } },
];
const BYE = { length: 10000, say: { en: 'Ball, top, train, car, blocks, teddy, doll, drum, balloon and kite. I love my toys!', hi: 'गेंद, लट्टू, रेलगाड़ी, कार, ब्लॉक, टेडी, गुड़िया, ड्रम, गुब्बारा और पतंग। मुझे अपने खिलौने बहुत पसंद हैं!' } };

/** The last step: all ten together, each where the others leave it room. */
const ALL = [
  track('allTrack', 0, Z), train('allTrain', 0, Z, 7),
  ...blocks('allBlock', { x: 0, z: Z }, 0.6, 0.9).map((b) => ({ ...b, perform: { path: [{ t: 0, at: b.perform.path[2].at, yaw: 90, stop: true }, { t: 9, at: b.perform.path[2].at, yaw: 90, stop: true }] } })),
  teddy('allTeddy', -1.2, Z - 0.05, 25), doll('allDoll', -1.85, Z + 0.15),
  drum('allDrum', 1.2, Z + 0.05), { ...car('allCar'), position: at(1.95, 0, Z - 0.35), perform: { path: [{ t: 0, at: P(1.95, 0, Z - 0.35), yaw: -60, stop: true }, { t: 9, at: P(1.95, 0, Z - 0.35), yaw: -60, stop: true }] } },
  ball('allBall', -0.95, -0.25, Z - 1.15), top('allTop', 0.7, Z - 1.15),
  balloon('allBalloon', true), ...kiteFlying('allKite'),
];

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const ids = (list) => list.map((one) => one.id);

const title = sign(HELLO.key, HELLO.word, HELLO.hindi, HELLO.color);
objects.push(...title);
step(HELLO.say, HELLO.length, { show: ids(title) });
for (const t of TOYS) {
  const name = sign(t.key, t.word, t.hindi, t.color);
  objects.push(...name, ...t.things);
  step(t.say, LENGTH, { show: [...ids(name), ...ids(t.things)] });
}
objects.push(...ALL);
step(BYE.say, BYE.length, { show: [...ids(title), ...ids(ALL)] });

/** The checker allows a place four different models and 150,000 triangles; a toy shop is its toys. */
const BUDGET = {
  triangles: 345000,
  drawCalls: 115,
  distinctProps: 30,
  why:
    'A toy shop is known by its toys: thirteen shelf units carry some 90 small toys, all light copies (a few hundred to two thousand triangles) drawn kind by kind with one stroke each (`planted`), and over them four kites and a bunch of six balloons. ' +
    'Through the open front the fair has to be seen to be a fair: two stalls, a cloth stall, a tent, the giant wheel and the swing ride, all light. ' +
    'Each step adds one toy, and the last step all ten together; the boy in the lane comes only with the kite. ' +
    'The checker adds up every toy of every step as if all were shown at once, and the shop twice over for its sun shadows. Measured in the browser (renderer.info, shadow pass included): about 172,000 triangles on a one-toy step and 230,000 on the last step, which shows all ten. ' +
    'Draw calls: each kind of shelf toy is one call, so fourteen kinds of toy and the shelves are fifteen calls for some ninety toys.',
};

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'My toys, in a small bazaar toy shop at the edge of a fair: the child stands inside among shelves packed with toys and looks out through the open front at the stalls and the giant wheel. ' +
    '"Hello kids!" first, under MY TOYS. Then one toy at a time on the rug in the middle of the floor, each doing what the voice says as it is named: the ball bounces across the floor, the top spins, the toy train runs round its track, the car zooms across and back, four alphabet blocks hop one by one onto a tower, the teddy sways hello, the doll turns to show her cap, the drum jumps at each beat, the balloon floats up to the ceiling, and a boy in the lane flies a kite over the fair. ' +
    'Each name hangs over the toy in solid letters with its Hindi on a card. The last step names all ten with all ten in view. ' +
    'Covers the sheet\'s Nursery EVS "My toys". Words, layout and the place all come from tools/build/mytoys.js (the shop itself from app/src/builders/toyshop.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
const small = [...planted.values()].reduce((sum, spots) => sum + spots.length, 0);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props, ${small} small toys on the shelves`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
