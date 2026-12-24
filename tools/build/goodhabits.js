#!/usr/bin/env node
/**
 * Lay the good habits lesson out in a home.
 *
 *   node tools/build/goodhabits.js     rewrites app/stages/habithome.json
 *                                      and app/lessons/evs-nur-good-habits.json
 *
 * The lesson is a morning at home, one good habit at a time, and each habit
 * is somebody DOING it, where it is done. A girl waves hello. In the
 * washroom she brushes her teeth at the basin in front of the mirror, washes
 * her hands with soap under the running tap, has her bath and dries herself
 * with a towel, and combs her hair. In the next room she sits at the table
 * and eats a fruit and a carrot, then drinks her milk; and she says namaste
 * to her mother. The name of the habit hangs in the air beside her and never
 * over her, in solid letters with its Hindi on a card under them.
 *
 * The rooms are app/src/builders/habithome.js, the girl and her mother are
 * app/src/builders/habitlife.js, and where everything stands is `washPlan`
 * and `roomPlan` in app/src/builders/habit-plan.js. The child watching sits
 * still. A step says which seat (`stand`): the one in the washroom is far
 * from the other two, so going there and back is a moment of dark.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). All
 * eight steps say exactly what they said before this layout, in the same
 * order, so their recorded clips still fit: a clip is named after its step
 * (evs-nur-good-habits-s04.mp3), and adding or moving a step means recording
 * again from that step on. Marathi and Odia come from raw/translations/, as
 * they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { HABIT_COLOURS, roomPlan, washPlan } from '../../app/src/builders/habit-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'evs-nur-good-habits';
const STAGE = 'habithome';

/**
 * The six habits with a thing to them, in the order of a child's day: teeth,
 * hands, bath, hair, food, milk. The colour of each name is in habit-plan.js.
 *
 * `say` is the line the voice speaks. `act` is what the girl in the room
 * does while it is spoken (the method of that name in habitlife.js), and
 * `where` is the seat the child watches it from (`seat`).
 */
const HABITS = [
  { id: 'toothbrush', where: 'wash', act: 'brush', word: 'TOOTHBRUSH', hindi: 'टूथब्रश', say: { en: 'We brush our teeth every morning and every night.', hi: 'हम रोज़ सुबह और रात को दाँत साफ़ करते हैं।' } },
  { id: 'soap', where: 'wash', act: 'wash', word: 'SOAP', hindi: 'साबुन', say: { en: 'We wash our hands with soap before we eat and after the toilet.', hi: 'खाने से पहले और शौच के बाद हम साबुन से हाथ धोते हैं।' } },
  { id: 'towel', where: 'wash', act: 'dry', word: 'TOWEL', hindi: 'तौलिया', say: { en: 'We take a bath every day and dry ourselves with a towel.', hi: 'हम रोज़ नहाते हैं और तौलिये से बदन पोंछते हैं।' } },
  { id: 'comb', where: 'wash', act: 'comb', word: 'COMB', hindi: 'कंघी', say: { en: 'We comb our hair.', hi: 'हम अपने बालों में कंघी करते हैं।' } },
  { id: 'fruits', where: 'table', act: 'fruit', word: 'FRUITS', hindi: 'फल', say: { en: 'We eat fruit and vegetables…', hi: 'हम फल और सब्ज़ियाँ खाते हैं…' } },
  { id: 'milk', where: 'table', act: 'milk', word: 'MILK', hindi: 'दूध', say: { en: '…and we drink our milk.', hi: '…और दूध पीते हैं।' } },
];

/** The step that says hello: the lesson's title in the air, and the girl waving under it. */
const HELLO = {
  act: 'hello', word: 'GOOD HABITS', hindi: 'अच्छी आदतें',
  say: { en: 'Hello kids! Today we will learn good habits.', hi: 'नमस्ते बच्चो! आज हम अच्छी आदतें सीखेंगे।' },
};

/**
 * The last habit is three things to say. The girl and her mother say the
 * first to each other with their hands; the other two stand beside them in
 * solid letters, PLEASE over THANK YOU.
 */
const GREETING = {
  act: 'greet', word: 'NAMASTE', hindi: 'नमस्ते',
  say: { en: 'We greet our elders, and we say — please, and thank you.', hi: 'हम बड़ों को नमस्ते कहते हैं, और कहते हैं — कृपया, और धन्यवाद।' },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, habit: 7500 };

const wash = washPlan();
const home = roomPlan();
const { room, table, rack, rug, window, door, seats } = home;
const font = await loadFont();
const tables = await loadTables();

/* ------------------------------------------------------- the place -- */

/** What the girl does on each step, in step order: the one thing the place must agree with the lesson about. */
const acts = [HELLO, ...HABITS, GREETING].map((step) => step.act).join(' ');

const wide = window.to - window.from;
/** A thing in the washroom, placed in that room's own space. */
const inWash = (x, y, z) => at(wash.at.x + x, y, wash.at.z + z);
const ledge = wash.room.floor + wash.shower.wall.high + 0.03;
const props = [
  { build: 'habithome', position: '0 0 0', params: { room: 'home' }, contact: false },
  { build: 'habithome', position: inWash(0, 0, 0), params: { room: 'wash' }, contact: false },
  { build: 'habitlife', position: '0 0 0', params: { acts }, contact: false },
  // A yellow duck on the low wall of the shower, looking at whoever comes in.
  { model: 'realrubberduck', position: inWash(1.9, ledge, wash.shower.wall.z), rotation: '0 -30 0', scale: '1.15 1.15 1.15', contact: false },
  // The window and the door stand in the holes the room leaves for them in its back wall.
  { model: 'realwindow', position: at((window.from + window.to) / 2, window.low, room.back - 0.1), scale: at(wide, window.high - window.low, 1), contact: false, castShadow: false },
  // It opens outwards, so that the garden is seen through it.
  { model: 'realdooropen', position: at((door.from + door.to) / 2, room.floor, room.back - 0.47), rotation: '0 180 0', contact: false, castShadow: false },
  // The table; the chair behind it is the room's own.
  { model: 'realwoodtable', position: at(...table.position), scale: at(table.size, table.size, table.size), contact: false },
  { model: 'realfruitbowl', position: at(table.fruit[0], table.top, table.fruit[1]), scale: '0.5 0.5 0.5', contact: false },
  // Vegetables for "fruit and vegetables": a little heap of tomatoes and carrots on the other side.
  { model: 'realtomato2', position: at(table.greens[0] + 0.07, table.top, table.greens[1] - 0.06), scale: '0.75 0.75 0.75', contact: false },
  { model: 'realtomato2', position: at(table.greens[0] - 0.05, table.top, table.greens[1] - 0.1), rotation: '0 130 0', scale: '0.66 0.66 0.66', contact: false },
  { model: 'realcarrot2', position: at(table.greens[0] - 0.1, table.top + 0.022, table.greens[1] + 0.02), rotation: '0 -60 90', contact: false },
  { model: 'realcarrot2', position: at(table.greens[0] - 0.07, table.top + 0.022, table.greens[1] + 0.075), rotation: '0 -78 90', contact: false },
  // The rug is a model 1.44 m by 2.05 m, laid long side across the room and pressed thin.
  { model: 'realrug', position: at(rug.x, room.floor, rug.z), rotation: '0 90 0', scale: at(rug.scale, 0.5, rug.scale), contact: false, castShadow: false },
  { model: 'realsnakeplant', position: at(0.62, room.floor, room.back + 0.4), contact: false },
  { model: 'realtoyshelf', position: at(rack.x, room.floor, rack.z), rotation: '0 90 0', scale: at(rack.size, rack.size, rack.size), contact: false },
  // The garden, through the window and the door.
  { model: 'realmangotree', position: '-3.4 0 -10.5', rotation: '0 40 0' },
  { model: 'realmangotree', position: '4.6 0 -11.5', rotation: '0 160 0', scale: '1.15 1.15 1.15' },
];

const stage = {
  id: STAGE,
  _comment:
    'A home in two rooms, for the good habits lesson: a tiled washroom (basin, tap and mirror on the left, a shower behind a low wall, the toilet on the right), and the room one comes out of it to, with the door to the garden and a table by the window. ' +
    'The rooms are `habithome` (app/src/builders/habithome.js); the girl who lives there and her mother are `habitlife` (app/src/builders/habitlife.js), and `acts` is what the girl does on each step of the lesson, in step order. ' +
    'Where everything stands is `washPlan` and `roomPlan` in app/src/builders/habit-plan.js. ' +
    'WRITTEN BY tools/build/goodhabits.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.62 },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 44 },
  sun: {
    position: '4 9 5.5', color: '#fff1d8', intensity: 2,
    _comment: 'High, in front of the girl and to the right. The walls and the ceiling throw no shadow (habithome.js), so this is the light in the room: it lies on the floor and gives everybody a clear shadow.',
  },
  light: { sky: '#f3f1e8', ground: '#cdbb98', intensity: 0.5 },
  fog: { color: '#d3dde4', near: 30, far: 115 },
  shadows: true,
  shadow: {
    extent: 8, mapSize: 2048, centre: '0 0 -2.4',
    _comment: 'A small box: only what is in front of the seat, so the shadow of a hand is sharp.',
  },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/**
 * The checker allows a place four different models and this home has eleven
 * (see `why`). It also counts only models: the rooms themselves, the girl,
 * her reflection and her mother are built in the headset and are not in its sum.
 */
const BUDGET = {
  distinctProps: 11,
  why:
    'Eleven different models stand in the home (window, door, table, bowl of fruit, tomato, carrot, rug, plant, shelf, rubber duck, and the mango tree in the garden, twice) where a place is allowed four: ' +
    'a home is known by its things, and a room with a table alone is a hall. They are all light. ' +
    'Not in the checker\'s sum, because they are built and not placed: the two rooms (one of them is in view at a time), the girl and her twin in the mirror (5,900 triangles each), her mother (7,900, on the last step only) and what they hold.',
};

/** A name in the air: the word in solid letters, and its Hindi on a card under it. One maker for each seat. */
const over = {
  wash: signs(font, { ...wash.sign, stand: { x: wash.at.x + wash.sign.stand.x } }),
  middle: signs(font, home.signs.middle),
  table: signs(font, home.signs.table),
};
/** Where the child watching sits for each. */
const seat = {
  wash: at(wash.at.x, 0, wash.at.z),
  middle: at(seats.middle.x, 0, seats.middle.z),
  table: at(seats.table.x, 0, seats.table.z),
};

/** PLEASE over THANK YOU, in solid letters, between the two of them. The letters have no space among them, so THANK and YOU are two sets side by side. Each drops in as the voice comes to it. */
function politeWords() {
  const { x, y, z, tall } = home.signs.polite;
  const wideOf = (text) => tall / letterHeight(font, text, Infinity, 1);
  const gap = tall * 0.5;
  const line = wideOf('THANK') + gap + wideOf('YOU');
  const block = (id, text, color, right, up, wait) => ({
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: text, height: tall, depth: 0.14, drop: 0.02, wait, color, float: false, shadow: false, spacing: SPACING },
    position: at(x + right, y + up, z),
  });
  return [
    block('wordPlease', 'PLEASE', HABIT_COLOURS.please, 0, tall + 0.1, 4.1),
    block('wordThank', 'THANK', HABIT_COLOURS.thanks, -line / 2 + wideOf('THANK') / 2, 0, 5.1),
    block('wordYou', 'YOU', HABIT_COLOURS.thanks, line / 2 - wideOf('YOU') / 2, 0, 5.1),
  ];
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** One step: where the child sits for it, its name in the air, anything else it shows, and its line. */
function shown(where, key, { word, hindi, say }, color, length, more = []) {
  const things = [...over[where](key, word, hindi, color), ...more];
  objects.push(...things);
  step(say, length, { show: things.map((thing) => thing.id), stand: seat[where] });
}

// "Hello kids!": the title, over the girl waving.
shown('middle', 'Hello', HELLO, HABIT_COLOURS.hello, LENGTH.hello);
// "We comb our hair.": the habit's name, beside the girl doing it.
for (const habit of HABITS) shown(habit.where, cap(habit.id), habit, HABIT_COLOURS[habit.id], LENGTH.habit);
// "We greet our elders…": NAMASTE in the air, and PLEASE and THANK YOU under it as they are said.
shown('middle', 'Namaste', GREETING, HABIT_COLOURS.namaste, LENGTH.habit, politeWords());

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Good habits in a home, one at a time, the way a morning goes, and each one is a girl DOING it where it is done. ' +
    '"Hello kids!": she waves. Then the washroom: she brushes her teeth at the basin in front of the mirror (and is seen in it), washes her hands with soap under the running tap, ' +
    'has her bath under the shower behind a low wall and comes out to dry herself with a towel, and combs her hair. ' +
    'Then the next room: she sits at the table and eats a banana and a carrot, drinks her milk (it goes down in the glass, and leaves her a white lip), and says namaste to her mother. ' +
    'The name of each habit hangs beside her in solid letters, with its Hindi on a card under it; on the last step PLEASE and THANK YOU drop in as the voice says them. ' +
    'The child watching sits still; `stand` is the seat a step is watched from, and the washroom is far enough off that going there is a moment of dark. ' +
    'The girl is where a step wants her from its first moment, so a lesson that is paused, or stepped back, shows the right picture. ' +
    'All eight steps say what they always said, in the same order, so their clips still fit. ' +
    `What she does on each step is \`acts\` in app/stages/${STAGE}.json ("${acts}"). ` +
    'Words, layout and the place all come from tools/build/goodhabits.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
