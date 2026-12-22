#!/usr/bin/env node
/**
 * Lay the playroom out: the place of the shapes and lines lessons.
 *
 *   npm run content:playroom     rewrites app/stages/playroom.json
 *
 * A real room and not a drawn land: blue walls with dark wooden posts, a red
 * plank floor, three windows with green curtains on the child's left, the
 * blackboard straight ahead and the door beside it. In the middle a red
 * carpet and on it a low play table, where a lesson puts the one thing it is
 * naming. All round, so that no way the child turns is empty: open shelves
 * full of toys, a rocking horse that rocks, a toy train that goes round a
 * castle of blocks, a toy chest and a big teddy bear, kites on the wall,
 * strings of paper flags and balloons under the ceiling, and behind the
 * child a piano and a small table with chairs.
 *
 * It is a tool and not a file kept by hand because the room has more than
 * seventy toys on seven shelf units, and where each stands and how big it is
 * are sums (which board, which third of it, the toy's own size from the
 * library). Change a shelf here and run it again.
 *
 * Where the table stands and how high its top is come from
 * app/src/builders/playroom-plan.js, which the lesson tools read too
 * (tools/build/shapes.js, tools/build/lines.js).
 *
 * ## What it costs to draw
 *
 * Every small toy on a shelf is a light copy (a few hundred to two thousand
 * triangles), because there are seventy of them and from where the child
 * sits each is a few centimetres high. Each kind is drawn in all its places
 * with one stroke (`planted`). The room with a lesson running is about
 * 155,000 triangles a frame in 110 strokes, sun shadows included; before the
 * light copies it was 350,000.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { playroomPlan } from '../../app/src/builders/playroom-plan.js';
import { APP_DIR, LIBRARY_FILE, ROOT } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const plan = playroomPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const FILE = path.join(APP_DIR, 'stages', 'playroom.json');

/** The room's own floor, a little over the land's ground. */
const FLOOR = plan.floor;

const props = [];
const add = (prop) => props.push(prop);

/* ----------------------------------------------------------------- the room -- */

add({
  model: 'realplayroom', position: at(0.86, -0.05, 0), rotation: '0 180 0', contact: false, castShadow: false,
  _comment: "The room: blue walls, dark wooden posts and rails, a red plank floor, three windows with green curtains on the child's left, the blackboard straight ahead and the door to its right. Turned so the windows are on the side the sun is, and moved so the blackboard is in front of the child. It throws no shadow of its own: the sun is let in as if the whole window wall were glass, so every toy has a clear shadow on the floor.",
});
add({
  model: 'realrug', position: at(plan.table.x, FLOOR + 0.012, plan.table.z + 0.1), rotation: '0 90 0', scale: '1.9 1 1.9', contact: false, castShadow: false,
  _comment: 'The red carpet in the middle of the room, under the play table.',
});

// The play table is the fair's low bench, stretched to the size the plan gives the table.
const bench = library.realchowki;
add({
  model: 'realchowki', position: at(plan.table.x, FLOOR, plan.table.z), rotation: '0 0 0',
  scale: at(plan.table.wide / bench.width, (plan.table.top - FLOOR) / bench.height, plan.table.deep / bench.depth),
  _comment: 'The play table: low, long and pale, where the one thing being named is put. Where it stands and how high its top is are in app/src/builders/playroom-plan.js.',
});

/* ------------------------------------------------------ shelves and toys -- */

/** How much the shelf unit is grown, and the tops of its six boards at that size. */
const SHELF = 1.2;
const BOARDS = [0.07, 0.46, 0.84, 1.25, 1.63, 2.04];

/** The seven shelf units: where each stands and how far it is turned, in degrees. */
const SHELVES = {
  frontL: [-2.17, -5.0, 0], frontR: [2.34, -5.0, 0],
  right1: [4.17, -0.75, -90], right2: [4.17, 0.4, -90], right3: [4.17, 1.55, -90],
  back1: [0.75, 5.0, 180], back2: [-0.4, 5.0, 180],
};
add({
  build: 'planted', position: '0 0 0', contact: false,
  params: { model: 'realtoyshelf', spots: Object.values(SHELVES).map(([x, z, turn]) => `${x} ${z} ${SHELF} ${turn} ${FLOOR}`).join(', ') },
  _comment: 'Seven open wooden shelf units, one model drawn seven times: two beside the blackboard, three along the right wall, two on the wall behind.',
});

/** Every small toy, by kind: one `planted` a kind draws all of that kind with one stroke. */
const planted = new Map();
const plant = (model, x, z, size, turn, y) => {
  if (!library[model]) throw new Error(`${model} is not in the library`);
  if (!planted.has(model)) planted.set(model, []);
  planted.get(model).push([x, z, size, turn, y].map(n3).join(' '));
};
/** A rigged toy cannot be drawn many times with one stroke: it is stood by itself. */
const single = [];

/** Where along a board a toy stands: the left third, the middle, the right third. */
const L = -0.3;
const C = 0;
const R = 0.3;

/**
 * Stand a toy on a board of a shelf, grown or shrunk to fit the board.
 * `side` turns a long thing (a bus, a train) side on, so its length runs along the board.
 */
function toy(shelf, board, along, model, { tall = 0.29, wide = 0.44, side = false, rigged = false } = {}) {
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);
  const [across, deep] = side ? [size.depth, size.width] : [size.width, size.depth];
  const scale = Math.min(tall / size.height, wide / across, 0.3 / deep);
  const [sx, sz, turn] = SHELVES[shelf];
  const a = (turn * Math.PI) / 180;
  const x = sx + along * Math.cos(a);
  const z = sz - along * Math.sin(a);
  const y = FLOOR + BOARDS[board];
  const yaw = turn + (side ? 90 : 0);
  if (rigged) single.push({ model, position: at(x, y, z), rotation: `0 ${yaw} 0`, scale: at(scale, scale, scale), contact: false, castShadow: false });
  else plant(model, x, z, scale, yaw, y);
}

const SIDE = { side: true };
const SMALL = { tall: 0.24 };
const DICE = { tall: 0.2 };
const CAR = { tall: 0.26 };
const NARROW = { tall: 0.26, wide: 0.2 };

/** What is on each shelf unit, from the top board down. Light things only. */
const ON_SHELVES = {
  frontL: [
    [[C, 'realgiraffe', { tall: 0.62, side: true, rigged: true }]],
    [[L, 'realredball'], [R, 'realduckplush']],
    [[C, 'realbulldozerlight', SIDE]],
    [[L, 'realgiftlight'], [R, 'realtoyrobot']],
    [[C, 'realwoodtrain', SIDE]],
    [[L, 'realbasketballlight'], [R, 'realpartyhat']],
  ],
  frontR: [
    [[C, 'realsailboat', { tall: 0.52, side: true }]],
    [[L, 'realteddylight'], [R, 'realblueball']],
    [[C, 'realtoycar', CAR]],
    [[L, 'realrubberduck', SMALL], [R, 'realstackrings', { tall: 0.28 }]],
    [[C, 'realbuslight', SIDE]],
    [[L, 'realduckplush'], [R, 'realgiftlight']],
  ],
  right1: [
    [[C, 'realrockinghorse', { tall: 0.46, side: true }]],
    [[L, 'realtoyrobot'], [R, 'realredball']],
    [[L, 'realduckplush'], [R, 'realpartyhat']],
    [[C, 'realwoodtrain', SIDE]],
    [[L, 'realgiftlight'], [R, 'realdice', DICE]],
    [[L, 'realtoycar', NARROW], [R, 'realbasketballlight']],
  ],
  right2: [
    [[C, 'realteddylight', { tall: 0.42 }]],
    [[C, 'realtrumpetlight', { tall: 0.2 }]],
    [[L, 'realgiftlight'], [R, 'realrubberduck', SMALL]],
    [[C, 'realbulldozerlight', SIDE]],
    [[L, 'realrubberduck', SMALL], [R, 'realyellowball']],
    [[L, 'realpartyhat'], [R, 'realduckplush']],
  ],
  right3: [
    [[C, 'realgiftlight', { tall: 0.34 }]],
    [[L, 'realduckplush'], [R, 'realdice', DICE]],
    [[C, 'realbuslight', SIDE]],
    [[L, 'realbasketballlight'], [R, 'realteddylight']],
    [[C, 'realtoyrobot']],
    [[L, 'realgiftlight'], [R, 'realpartyhat']],
  ],
  back1: [
    [[C, 'realgiftlight', { tall: 0.34 }]],
    [[L, 'realpartyhat'], [R, 'realdice', DICE]],
    [[L, 'realtoycar', NARROW], [R, 'realrubberduck', SMALL]],
    [[C, 'realwoodtrain', SIDE]],
    [[L, 'realduckplush'], [R, 'realteddylight']],
    [[L, 'realgiftlight'], [R, 'realpartyhat']],
  ],
  back2: [
    [[C, 'realwoodtrain', SIDE]],
    [[L, 'realbasketballlight'], [R, 'realteddylight']],
    [[C, 'realtoycar', CAR]],
    [[L, 'realdice', DICE], [R, 'realduckplush']],
    [[L, 'realgiftlight'], [R, 'realpartyhat']],
    [[L, 'realrubberduck', SMALL], [R, 'realgiftlight']],
  ],
};
for (const [shelf, boards] of Object.entries(ON_SHELVES)) {
  boards.forEach((toys, fromTop) => {
    for (const [along, model, how] of toys) toy(shelf, BOARDS.length - 1 - fromTop, along, model, how);
  });
}

/* ------------------------------------------------------- toys on the floor -- */

add({
  build: 'livetoy', position: at(-1.95, FLOOR, -3.75), rotation: '0 30 0',
  params: { model: 'realrockinghorse', scale: 1.3, motion: 'rock', axis: 'z', amount: 7, period: 2.8 },
  _comment: 'The rocking horse, to the left of the table. It rocks.',
});
add({
  build: 'livetoy', position: at(2.65, FLOOR, -3.0), rotation: '0 0 0',
  params: { model: 'realtoytrain', scale: 1.7, motion: 'ride', amount: 0.95, period: 20, nose: 90 },
  _comment: "The toy train, going round and round the castle of blocks at the child's right.",
});
add({
  model: 'realblockcastle', position: at(2.65, FLOOR, -3.0), rotation: '0 -20 0', scale: '1.5 1.5 1.5',
  _comment: 'A castle of wooden blocks, on the floor at the right; the train goes round it.',
});
add({
  model: 'realoldchest', position: at(-2.2, FLOOR, -1.15), rotation: '0 90 0', scale: '1.05 1.05 1.05',
  _comment: 'The toy chest under the windows.',
});
add({
  model: 'realteddy', position: at(-1.95, FLOOR, -2.25), rotation: '0 70 0', scale: '2.3 2.3 2.3',
  _comment: 'The big teddy bear, sitting by the chest.',
});
plant('realstackrings', -1.55, -0.55, 1.7, 30, FLOOR);
plant('realtoybricks', 1.7, -1.2, 0.42, 15, FLOOR);
plant('realbasketballlight', -1.1, -4.5, 1, 0, FLOOR);
add({
  model: 'realbasketlight', position: at(3.55, FLOOR, -4.05), rotation: '0 0 0', scale: '2.3 2.3 2.3',
  _comment: 'A basket of balls by the door.',
});
plant('realredball', 3.42, -4.1, 1, 0, FLOOR + 0.2);
plant('realblueball', 3.7, -4.0, 1, 0, FLOOR + 0.22);
plant('realyellowball', 3.55, -3.88, 1, 0, FLOOR + 0.34);

/* ----------------------------------------- on the walls, under the ceiling -- */

for (const [z, y, model, roll] of [[-0.75, 2.25, 'realdiamondkitelight', 8], [0.4, 2.3, 'realpurplekitelight', -6], [1.55, 2.25, 'realpatanglight', 5]]) {
  add({
    model, position: at(4.36, y, z), rotation: `0 -90 ${roll}`, scale: '1.1 1.1 1.1', contact: false, castShadow: false,
    _comment: 'A paper kite pinned to the right wall, over the shelves.',
  });
}
add({
  build: 'flagline', position: '0 0 0', contact: false, castShadow: false,
  params: {
    poles: false, height: 3.16, size: 0.3, every: 0.42, sag: 0.045,
    lines: '-2.7 -4.9, 4.45 -0.2; -2.7 -0.2, 4.45 -4.9; -2.7 -0.2, 4.45 -0.2; -2.7 -0.2, 4.45 4.9; -2.7 4.9, 4.45 -0.2; -2.7 4.9, 4.45 4.9',
  },
  _comment: 'Strings of little paper flags from wall to wall under the ceiling, crossing over the middle of the room. High and nearly straight, so that from where the child sits none hangs in front of the words over the table.',
});

/** Balloons that have floated up under the ceiling, in three corners: where, which colour, and where in its sway each starts. */
const BALLOONS = [
  [-2.25, -4.35, 'red', 0], [-1.9, -4.6, 'yellow', 0.3], [-2.4, -3.95, 'blue', 0.6],
  [4.0, -3.2, 'green', 0.2], [4.15, -2.75, 'orange', 0.7], [3.75, -2.85, 'pink', 0.45],
  [-2.2, 3.9, 'purple', 0.1], [3.6, 3.6, 'yellow', 0.8],
];
for (const [x, z, colour, phase] of BALLOONS) {
  add({
    build: 'livetoy', position: at(x, 2.66, z), contact: false, castShadow: false,
    params: { model: `real${colour}balloonlight`, scale: 1.5, motion: 'sway', amount: 5, period: 6 + phase * 3, phase },
    _comment: 'A balloon that has floated up under the ceiling. It sways.',
  });
}

/* ------------------------------------------------------- behind the child -- */

// Nothing behind the child throws a sun shadow: nobody looks at the floor behind them for long, and a shadow is drawn twice.
add({ model: 'realpiano', position: at(-1.95, FLOOR, 4.95), rotation: '0 180 0', castShadow: false, _comment: 'The piano, on the wall behind.' });
add({
  model: 'realkidstable', position: at(0.2, FLOOR, 2.9), rotation: '0 20 0', scale: '1.35 1.35 1.35', castShadow: false,
  _comment: "A children's table and chairs, behind the child, on a carpet of its own.",
});
add({ model: 'realrug', position: at(0.2, FLOOR + 0.012, 2.9), rotation: '0 0 0', scale: '1.5 1 1.3', contact: false, castShadow: false });
plant('realgiftlight', 0.2, 2.9, 0.8, 25, FLOOR + library.realkidstable.height * 1.35 * 0.8);
add({ model: 'realteddylight', position: at(-1.2, FLOOR, 3.6), rotation: '0 200 0', scale: '1.8 1.8 1.8', castShadow: false });
add({ model: 'realgiftpair', position: at(3.0, FLOOR, 2.9), rotation: '0 215 0', scale: '1.4 1.4 1.4', castShadow: false });

for (const [model, spots] of planted) {
  add({ build: 'planted', position: '0 0 0', contact: false, castShadow: false, params: { model, spots: spots.join(', ') } });
}
props.push(...single);

/* ---------------------------------------------------------------- the land -- */

const stage = {
  id: 'playroom',
  _comment:
    "The place of the shapes and lines lessons: a children's playroom. Blue walls with dark wooden posts, a red plank floor, three windows with green curtains on the left, a blackboard straight ahead with the door beside it. In the middle a red carpet and on it a low wooden play table, where each thing is put; its name hangs in the air over the table. All round: open shelves full of toys, a rocking horse that rocks, a toy train that goes round a castle of blocks, a toy chest and a big teddy bear, kites on the wall, strings of paper flags and balloons under the ceiling, and behind the child a piano and a small table with chairs. No grass and no sky. Laid out by `npm run content:playroom` (tools/build/playroom.js): change it there, not here.",
  sky: {
    hdri: 'cloudy.jpg', intensity: 0.34, turn: 5,
    _comment: 'Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.',
  },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '-11.8 11.7 7', color: '#fff3e0', intensity: 2.2,
    _comment: "From the window side, the child's left, and a little behind them: the table, the rocking horse, the teddy bear and the thing on the table each throw a clear dark shadow to the right and away, and the side of each thing the child sees is lit.",
  },
  light: {
    sky: '#e6edf2', ground: '#c79a80', intensity: 0.26,
    _comment: "A little more of the soft light than the open places have: the window wall faces away from the sun, and a room's pale walls and wooden floor throw light back at it.",
  },
  fog: { color: '#d6dfe4', near: 60, far: 200 },
  shadows: true,
  shadow: {
    extent: 9, mapSize: 3072, centre: '0.8 0 0', contactLift: 0.02,
    _comment: 'The box is the room and no more: nine metres each way from its middle, so a shadow is drawn sharp.',
  },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};

await fs.writeFile(FILE, `${JSON.stringify(stage, null, 2)}\n`);
const toys = [...planted.values()].reduce((sum, spots) => sum + spots.length, 0);
console.log(`${path.relative(ROOT, FILE)}: ${props.length} props, ${toys} small toys of ${planted.size} kinds`);
