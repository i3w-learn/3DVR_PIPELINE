#!/usr/bin/env node
/**
 * Lay out the rhyme "Hickory Dickory Dock" in the hall of an old house.
 *
 *   node tools/build/rhymehickory.js     writes app/stages/havelihall.json and
 *                                        app/lessons/eng-nur-rhyme-hickory.json
 *
 * Follows the rhyme pattern of tools/build/rhymetwinkle.js (the rules are in
 * tools/lib/rhyme.js): "Hello kids!" under the title, then one line of the
 * rhyme a step with its key word in solid letters, the line on a caption
 * card and the word in Hindi; the scene acts the line; then the whole rhyme
 * together.
 *
 * Here: the child stands in the hall of an old haveli (ochre walls, a deep red
 * dado, a wooden floor, a carpet, an armchair, a carved door). Against the
 * back wall stands a tall grandfather clock, drawn in code (`grandclock`,
 * app/src/builders/rhymeplay.js), its pendulum swinging tick, tock. A little
 * mouse lives in a hole at the foot of the wall beside it. It peeps out
 * (Hello), sits by the clock (CLOCK), runs up the clock to the top (UP); the
 * hands come to one o'clock and the clock strikes ONE, a real chime, and the
 * mouse jumps; it runs down (DOWN) and back into its hole (MOUSE).
 *
 * The chime is the mouse's own `sound` (app/assets/sfx/clockchime.mp3, made
 * for this rhyme), played by its part (`perform.calls`) at the second the
 * clock strikes: the hands, the shake and the ring of sound are timed to the
 * same second.
 *
 * The key words and the cards stand to the left of the clock, so the clock
 * and the mouse are never behind a word.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { caption, hindiCard, keyWord, rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-rhyme-hickory';
const STAGE = 'havelihall';
const STAGE_FILE = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);

const LINE = {
  one: 'Hickory, dickory, dock,',
  two: 'The mouse ran up the clock.',
  three: 'The clock struck one,',
  four: 'The mouse ran down,',
  five: 'Hickory, dickory, dock.',
};

/* ------------------------------------------------------------ the place -- */

/** The room: its back wall's inside face is at z = −3.72, near enough for the clock and the little mouse to be seen well; the open side is behind the child. */
const ROOM = { z: -1.3, width: 7, depth: 5, height: 3.5 };
const BACK = ROOM.z - ROOM.depth / 2 + 0.08;
/** The clock: 2.5 m tall, against the back wall, right of the middle. */
const CLOCK = { x: 0.85, z: BACK + 0.26, height: 2.5 };
const K = CLOCK.height / 2.4;
/** The mouse's hole, at the foot of the wall left of the clock. */
const HOLE = { x: -0.45, z: BACK + 0.005 };

const stage = {
  id: STAGE,
  _comment:
    'The hall of an old haveli: ochre walls over a deep red dado, a dark wooden floor, a Persian carpet, an armchair, a carved door, a lamp on a table, ' +
    'a palm in a pot. The fourth wall is open behind the child (room.js), and the afternoon sun comes in low through it from behind on the right, ' +
    'so the clock and the furniture throw long shadows on the floor and the back wall. The grandfather clock and the mouse are the lesson\'s own ' +
    '(tools/build/rhymehickory.js). Made for "Hickory Dickory Dock".',
  sky: { hdri: 'cloudy.jpg', intensity: 0.45 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: { position: '4.5 4.2 9', color: '#ffe8c4', intensity: 2.1, _comment: 'Low, from behind on the right. The back part of the hall throws no shadow, so the light comes in as if through a wide doorway behind the child: long shadows of the clock and the furniture.' },
  light: { sky: '#f3e6d0', ground: '#7a5a40', intensity: 0.62 },
  fog: { color: '#e6dccb', near: 30, far: 90 },
  shadows: true,
  shadow: { extent: 7, mapSize: 2048, centre: '0 0 -2.3', contactLift: 0.02 },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    {
      build: 'room', contact: false, position: at(0, 0, ROOM.z),
      _comment: 'The hall: ochre plaster over a deep red dado, a dark floor, windows down both sides.',
      params: { width: ROOM.width, depth: ROOM.depth, height: ROOM.height, windows: 2, doors: '', wall: '#e7cf9f', dado: '#7c2f28', floor: '#6e4a32', trimColor: '#4e2e1c', ceiling: '#efe3c9' },
    },
    {
      build: 'room', contact: false, castShadow: false, position: at(0, 0, ROOM.z + ROOM.depth / 2 + 1), rotation: '0 180 0',
      _comment: 'The rest of the hall behind the child, turned round, so its back wall closes the open side: the child is inside the house whichever way they look.',
      params: { width: ROOM.width, depth: 2, height: ROOM.height, windows: 0, doors: '', wall: '#e7cf9f', dado: '#7c2f28', floor: '#6e4a32', trimColor: '#4e2e1c', ceiling: '#efe3c9' },
    },
    { _comment: 'A Persian carpet in the middle of the floor.', model: 'realrug', position: at(0, 0.012, -1.9), rotation: '0 90 0', scale: '1.9 1.9 1.9', contact: false, castShadow: false },
    { _comment: 'A carved wooden door in the back wall, on the left.', model: 'realdoor', position: at(-2.35, 0, BACK + 0.06), rotation: '0 0 0', scale: '1.12 1.12 1.12' },
    { _comment: 'An old armchair in the left corner, turned to the room.', model: 'realarmchair', position: at(-2.55, 0, -1.7), rotation: '0 70 0', scale: '1.1 1.1 1.1' },
    { _comment: 'A wooden table on the right with a brass lamp on it.', model: 'realwoodtable', position: at(2.75, 0, -1.9), rotation: '0 -90 0', scale: '0.9 0.9 0.9' },
    { model: 'reallantern', position: at(2.75, 0.72, -1.7), rotation: '0 20 0', scale: '1 1 1' },
    { _comment: 'A palm in a pot in the back right corner.', model: 'realpottedpalm', position: at(2.85, 0, BACK + 0.45), rotation: '0 30 0', scale: '1.1 1.1 1.1' },
    { _comment: 'The mouse\'s hole at the foot of the back wall.', build: 'mousehole', contact: false, castShadow: false, position: at(HOLE.x, 0, HOLE.z), params: { width: 0.3 } },
  ],
};

/* ----------------------------------------------------------- the lesson -- */

/** The words stand left of the clock. */
const TEXT = { x: -1.3, word: 2.3, caption: 1.8, hindi: 1.4, z: BACK + 0.75 };

const clock = (id, minute0, minute1, more = {}) => ({
  id, build: 'grandclock', contact: false,
  params: { height: CLOCK.height, minute0, minute1, ...more },
  position: at(CLOCK.x, 0, CLOCK.z),
});

/** Where the mouse goes, in metres: by the clock's foot, up its front left corner, on top of its hood. */
const FOOT = [CLOCK.x - 0.45, 0, CLOCK.z + 0.42];
const CORNER_X = CLOCK.x - 0.27 * K;
const FRONT_Z = CLOCK.z + 0.25 * K;
/** On top of the arched crown, in front of its brass ball: on the top of the arch, not inside it (the arch is a half barrel 0.31 across at 2.38). */
const TOP = [CLOCK.x - 0.16, (2.38 + 0.31) * K + 0.005, CLOCK.z + 0.18 * K];
/** Up there it sits side-on to the child, so its whole body is seen and not just its nose. */
const PERCH = 78;
const DOOR = [HOLE.x, 0, HOLE.z + 0.06];
const OUT = [HOLE.x + 0.25, 0, HOLE.z + 0.6];
const MOUSE_SIZE = 3.6;
/**
 * How the mouse is turned (`yaw`): this model's nose points to the child at 0, to the right at 90, to the wall at 180.
 * Its middle is the middle of its body, which is 0.43 m long either way at this size (the tail is half of that).
 */
/** Its head out of the hole, its face to the child. */
const PEEP = [HOLE.x, 0, HOLE.z + 0.22];
/** At the foot of the clock, side-on to the child, looking up at it. */
const LOOKS = 100;
/** Up the corner of the clock: its middle from just over the floor to just under the top of the hood. */
const LOW = 0.45;
const HIGH = 2.2 * K;

const mouse = (id, path, more = {}) => ({
  id, model: 'mouse', contact: false,
  position: at(...path[0].at),
  scale: at(MOUSE_SIZE, MOUSE_SIZE, MOUSE_SIZE),
  perform: { path, ...more },
});

/** Which way the mouse's nose points, in degrees round, for a run from a to b. */
const heading = (a, b) => Math.round((Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI);

const STEPS = [
  {
    key: 'Hello', title: true,
    say: { en: 'Hello kids! Let\'s say a rhyme: Hickory Dickory Dock.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Hickory Dickory Dock.' },
    clock: [55, 55],
    // Out of the hole, a sniff to the left and the right, and sit.
    mouse: [
      { t: 0, at: DOOR, yaw: 0, stop: true },
      { t: 1.2, at: DOOR, yaw: 0, stop: true },
      { t: 2.2, at: OUT, yaw: -30, stop: true },
      { t: 3.0, at: OUT, yaw: -70, stop: true },
      { t: 3.8, at: OUT, yaw: 20, stop: true },
      { t: 4.6, at: OUT, yaw: -20, stop: true },
    ],
  },
  {
    key: 'Clock', word: 'CLOCK', hindi: 'घड़ी', ink: '#7b2fbe', side: '#451a6e', line: LINE.one,
    say: rhymeSay(LINE.one, 'टिक टिक करती घड़ी,'),
    clock: [55, 55, { swing: 13 }],
    // Across the floor to the foot of the clock, and look up at it.
    mouse: [
      { t: 0, at: OUT, yaw: -20, stop: true },
      { t: 0.5, at: OUT, yaw: heading(OUT, FOOT), stop: true },
      { t: 1.9, at: FOOT, stop: true },
      { t: 2.4, at: FOOT, yaw: LOOKS, pitch: -25, stop: true },
      { t: 5, at: FOOT, yaw: LOOKS, pitch: -25, stop: true },
    ],
  },
  {
    key: 'Up', word: 'UP', hindi: 'ऊपर', ink: '#0f8a32', side: '#07501c', line: LINE.two,
    say: rhymeSay(LINE.two, 'चूहा घड़ी पर ऊपर चढ़ा।'),
    clock: [55, 55],
    // To the front corner, then straight up it, nose to the sky, and onto the top.
    mouse: [
      { t: 0, at: FOOT, yaw: LOOKS, stop: true },
      { t: 0.5, at: FOOT, yaw: 90, stop: true },
      { t: 1.0, at: [CORNER_X, LOW, FRONT_Z + 0.06], yaw: 180, pitch: -85, stop: true },
      { t: 3.2, at: [CORNER_X, HIGH, FRONT_Z + 0.06], yaw: 180, pitch: -85, stop: true },
      { t: 3.8, at: TOP, yaw: PERCH, stop: true },
      { t: 4.4, at: TOP, yaw: PERCH, stop: true },
    ],
  },
  {
    key: 'One', word: 'ONE', hindi: 'एक बजा', ink: '#cf1414', side: '#7a0c0c', line: LINE.three,
    say: rhymeSay(LINE.three, 'घड़ी ने एक बजाया,'),
    // The long hand comes up to twelve; at 2.4 s, DONG.
    clock: [55, 60, { wait: 0.3, over: 1.6, strike: 2.4 }],
    mouse: [
      { t: 0, at: TOP, yaw: PERCH, stop: true },
      { t: 2.45, at: TOP, yaw: PERCH, stop: true },
      { t: 2.65, at: [TOP[0], TOP[1] + 0.22, TOP[2]], yaw: PERCH, stop: true },
      { t: 2.9, at: TOP, yaw: PERCH, stop: true },
      { t: 4, at: TOP, yaw: PERCH, stop: true },
    ],
    chime: 2.4,
  },
  {
    key: 'Down', word: 'DOWN', hindi: 'नीचे', ink: '#1557d6', side: '#0b2f7a', line: LINE.four,
    say: rhymeSay(LINE.four, 'चूहा नीचे भागा,'),
    clock: [60, 60],
    // Down the corner, head first, and off across the floor.
    mouse: [
      { t: 0, at: TOP, yaw: PERCH, stop: true },
      { t: 0.5, at: [CORNER_X, HIGH, FRONT_Z + 0.06], yaw: 0, pitch: 85, stop: true },
      { t: 2.0, at: [CORNER_X, LOW, FRONT_Z + 0.06], yaw: 0, pitch: 85, stop: true },
      { t: 2.4, at: [CORNER_X - 0.25, 0, FRONT_Z + 0.3], yaw: heading([CORNER_X, 0, FRONT_Z], OUT), stop: true },
      { t: 3.3, at: OUT, stop: true },
      { t: 3.9, at: OUT, yaw: -10, stop: true },
    ],
  },
  {
    key: 'Mouse', word: 'MOUSE', hindi: 'चूहा', ink: '#d6156f', side: '#7d0c41', line: LINE.five,
    say: rhymeSay(LINE.five, 'टिक टिक करती घड़ी।'),
    clock: [60, 60],
    // Home: into the hole, the tail last.
    mouse: [
      { t: 0, at: OUT, yaw: -10, stop: true },
      { t: 0.8, at: OUT, yaw: heading(OUT, DOOR), stop: true },
      { t: 2.0, at: DOOR, yaw: 180 },
      { t: 2.8, at: [HOLE.x, 0, HOLE.z - 0.5], yaw: 180, stop: true },
    ],
  },
  {
    key: 'Together', together: true,
    say: {
      en: 'Now let\'s say it all together! Hickory, dickory, dock, the mouse ran up the clock. The clock struck one, the mouse ran down, hickory, dickory, dock.',
      hi: 'अब सब मिलकर बोलो! Hickory, dickory, dock, the mouse ran up the clock. The clock struck one, the mouse ran down, hickory, dickory, dock.',
    },
    clock: [60, 60, { swing: 11 }],
    // Peeping out of the hole while they say it.
    mouse: [
      { t: 0, at: [HOLE.x, 0, HOLE.z - 0.2], yaw: 0, stop: true },
      { t: 1.5, at: PEEP, yaw: 0, stop: true },
      { t: 6, at: PEEP, yaw: -30, stop: true },
      { t: 9, at: PEEP, yaw: 30, stop: true },
    ],
  },
  {
    key: 'Bye', bye: true,
    say: { en: 'Well done, kids! Tick tock, bye bye!', hi: 'शाबाश बच्चो! टिक टिक, टाटा!' },
    clock: [60, 60],
    mouse: [
      { t: 0, at: PEEP, yaw: 0, stop: true },
      { t: 1.0, at: OUT, yaw: -20, stop: true },
      { t: 2.0, at: [OUT[0], 0.05, OUT[2]], yaw: 0, pitch: -20, stop: true },
      { t: 2.4, at: OUT, yaw: 0, stop: true },
      { t: 2.8, at: [OUT[0], 0.05, OUT[2]], yaw: 0, pitch: -20, stop: true },
      { t: 3.2, at: OUT, yaw: 0, stop: true },
    ],
  },
];

const BUDGET = {
  distinctProps: 8,
  triangles: 60000,
  why:
    'A hall is known by its furniture: a carpet, a door, an armchair, a table with a lamp and a palm in a pot, all light models (the lamp is the heaviest at six thousand triangles). ' +
    'The room, the grandfather clock and the mouse hole are drawn in code.',
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [];
const ids = (things) => things.map((thing) => thing.id);

// The cards stand in the shade of the hall: a small lamp in front of them.
const lamps = [{
  id: 'cardLamp', build: 'cardlamp', contact: false, castShadow: false,
  params: { intensity: 2.2, reach: 2.2 },
  position: at(TEXT.x, 1.95, TEXT.z + 1.0),
}];
objects.push(...lamps);

const title = [
  ...keyWord(font, 'wordTitle', 'HICKORY DICKORY', '#1557d6', { x: TEXT.x, y: TEXT.word, z: TEXT.z, most: 0.36, widest: 2.3, side: '#0b2f7a' }),
  caption('captionTitle', 'Hickory Dickory Dock', TEXT.x, TEXT.caption, TEXT.z, 0.21),
  hindiCard('hindiTitle', 'घड़ी और चूहा', TEXT.x, TEXT.hindi, TEXT.z),
];
objects.push(...title);

const verse = Object.values(LINE).map((text, i) => caption(`captionVerse${i + 1}`, text, TEXT.x, 2.4 - i * 0.3, TEXT.z, 0.19));
objects.push(...verse);

const bye = [
  ...keyWord(font, 'wordBye', 'TICK TOCK', '#7b2fbe', { x: TEXT.x, y: TEXT.word, z: TEXT.z, most: 0.4, widest: 2.2, side: '#451a6e' }),
  hindiCard('hindiBye', 'टिक टिक', TEXT.x, TEXT.caption, TEXT.z),
];
objects.push(...bye);

for (const s of STEPS) {
  const shown = [...lamps];
  const [m0, m1, more] = s.clock;
  const theClock = clock(`clock${s.key}`, m0, m1, more);
  const theMouse = mouse(`mouse${s.key}`, s.mouse, s.chime ? { calls: s.chime } : {});
  if (s.chime) theMouse.sound = 'clockchime.mp3';
  objects.push(theClock, theMouse);
  shown.push(theClock, theMouse);

  if (s.title) shown.push(...title);
  if (s.together) shown.push(...verse);
  if (s.bye) shown.push(...bye);
  if (s.word) {
    const named = [
      ...keyWord(font, `word${s.key}`, s.word, s.ink, { x: TEXT.x, y: TEXT.word, z: TEXT.z, side: s.side, most: 0.45, widest: 2.2 }),
      caption(`caption${s.key}`, s.line, TEXT.x, TEXT.caption, TEXT.z, 0.19),
      hindiCard(`hindi${s.key}`, s.hindi, TEXT.x, TEXT.hindi, TEXT.z),
    ];
    objects.push(...named);
    shown.push(...named);
  }
  step(s.say, rhymeLength(s.say.en, s.together ? 2500 : s.chime ? 2500 : 1200), { show: ids(shown) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Hickory Dickory Dock", a line a step, in the hall of an old haveli. A tall grandfather clock (drawn, app/src/builders/rhymeplay.js) swings its pendulum; ' +
    'a little mouse peeps out of its hole (Hello), runs to the clock (CLOCK), runs up it to the top (UP); the hands come to one and the clock strikes ONE with a real chime ' +
    '(the mouse\'s sound, clockchime.mp3) and the mouse jumps; it runs down (DOWN) and home into its hole (MOUSE); then the whole rhyme together. ' +
    'Each line: key word in solid letters, the line on a caption card, the word in Hindi. The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. ' +
    'Words, layout and the place come from tools/build/rhymehickory.js (the rhyme pattern is in tools/lib/rhyme.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(STAGE_FILE, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, STAGE_FILE)}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
