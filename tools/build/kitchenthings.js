#!/usr/bin/env node
/**
 * Lay the "things in the kitchen" lesson out in an Indian home kitchen.
 *
 *   node tools/build/kitchenthings.js    writes app/stages/homekitchen.json
 *                                        and app/lessons/gk-lkg-kitchen-things.json
 *
 * For the sheet's LKG G.K. "Things in the kitchen" and Nursery Hindi
 * "घर की चीज़ें". "Hello kids!" from the doorway, then the child walks along
 * the platform and one thing is named at a time, doing its job: the gas stove
 * lights blue; the pressure cooker steams and whistles; the rolling pin rolls
 * a ball of dough out into a round roti on the chakla; the roti puffs up on
 * the tawa; the thali with a meal on it; the matka on its brass ring; the
 * matka's tap fills a glass; the fridge opens and cold air rolls out. Then
 * all of them together.
 *
 * The room and what it does are app/src/builders/homekitchen.js; where
 * everything stands is app/src/builders/kitchen-plan.js. The lesson's words
 * are written HERE, in English and Hindi (`say`); Marathi and Odia come from
 * raw/translations/. A clip is named after its step
 * (gk-lkg-kitchen-things-s04.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, CHAKLA, COUNTER, FRIDGE, MATKA, ON_BURNER, ROOM, SEATS, SIGNS, STOVE, THALI, WINDOW } from '../../app/src/builders/kitchen-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-kitchen-things';
const STAGE = 'homekitchen';

/** The colour of each name: warm kitchen colours, each its own. */
const COLOUR = {
  title: '#e8541c', stove: '#1f63c9', cooker: '#6b7a8a', rolling: '#b5651d', tawa: '#3b3b3b',
  thali: '#8c8f94', matka: '#b8481f', glass: '#1a9bd7', fridge: '#2c8c5a',
};

/**
 * The steps, one for each act in kitchen-plan.js, in order. `seat` is where
 * the child stands, and which name plan the word hangs from.
 */
const STEPS = [
  {
    act: 'hello', seat: 'hello', word: 'KITCHEN', hindi: 'रसोई', colour: COLOUR.title, length: 6500,
    say: { en: 'Hello kids! Today we will see the things in our kitchen.', hi: 'नमस्ते बच्चो! आज हम अपनी रसोई की चीज़ें देखेंगे।' },
  },
  {
    act: 'stove', seat: 'stove', word: 'GAS STOVE', hindi: 'गैस चूल्हा', colour: COLOUR.stove, length: 7000,
    say: { en: 'This is a gas stove. We cook our food on it.', hi: 'यह गैस चूल्हा है। इस पर हम खाना पकाते हैं।' },
  },
  {
    act: 'cooker', seat: 'stove', word: 'COOKER', hindi: 'प्रेशर कुकर', colour: COLOUR.cooker, length: 9500,
    say: { en: 'This is a pressure cooker. It cooks rice and dal. Listen to its whistle!', hi: 'यह प्रेशर कुकर है। इसमें चावल और दाल पकते हैं। इसकी सीटी सुनो!' },
  },
  {
    act: 'rolling', seat: 'rolling', word: 'ROLLING PIN', hindi: 'बेलन', colour: COLOUR.rolling, length: 8500,
    say: { en: 'This is a rolling pin. We roll the roti on the board.', hi: 'यह बेलन है। हम चकले पर रोटी बेलते हैं।' },
  },
  {
    act: 'tawa', seat: 'stove', word: 'TAWA', hindi: 'तवा', colour: COLOUR.tawa, length: 8000,
    say: { en: 'This is a tawa. The roti cooks on the tawa and puffs up.', hi: 'यह तवा है। तवे पर रोटी पकती है और फूल जाती है।' },
  },
  {
    act: 'thali', seat: 'thali', word: 'THALI', hindi: 'थाली', colour: COLOUR.thali, length: 7000,
    say: { en: 'This is a thali. We eat our food in a thali.', hi: 'यह थाली है। हम थाली में खाना खाते हैं।' },
  },
  {
    act: 'matka', seat: 'matka', word: 'MATKA', hindi: 'मटका', colour: COLOUR.matka, length: 7000,
    say: { en: 'This is a matka. It keeps our water cool.', hi: 'यह मटका है। इसमें पानी ठंडा रहता है।' },
  },
  {
    act: 'glass', seat: 'matka', word: 'GLASS', hindi: 'गिलास', colour: COLOUR.glass, length: 7500,
    say: { en: 'This is a glass. We drink water from a glass.', hi: 'यह गिलास है। हम गिलास से पानी पीते हैं।' },
  },
  {
    act: 'fridge', seat: 'fridge', word: 'FRIDGE', hindi: 'फ्रिज', colour: COLOUR.fridge, length: 8000,
    say: { en: 'This is a fridge. It keeps our food cold and fresh.', hi: 'यह फ्रिज है। यह हमारा खाना ठंडा और ताज़ा रखता है।' },
  },
  {
    act: 'bye', seat: 'hello', word: 'KITCHEN', hindi: 'रसोई', colour: COLOUR.title, length: 11000,
    say: {
      en: 'Stove, cooker, rolling pin, tawa, thali, matka, glass and fridge. These are the things in our kitchen!',
      hi: 'चूल्हा, कुकर, बेलन, तवा, थाली, मटका, गिलास और फ्रिज। ये हैं हमारी रसोई की चीज़ें!',
    },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in kitchen-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const top = COUNTER.top;
const props = [
  { build: 'homekitchen', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
  // The matka on its brass ring at the end of the platform.
  { model: 'realmatka', position: at(MATKA.x, top + MATKA.ring, MATKA.z), rotation: '0 20 0', contact: false },
  // The sink's tap, on the wall side of the sink, spout towards the child.
  { model: 'realtap', position: at(-2.35, top + 0.01, ROOM.back + 0.08), rotation: '0 0 0', scale: '0.8 0.8 0.8', contact: false },
  // The window over the sink: its frame in the hole the back wall leaves.
  { model: 'realwindow', position: at(WINDOW.x, WINDOW.low, ROOM.back - 0.06), scale: at(WINDOW.wide, WINDOW.high - WINDOW.low, 1), contact: false, castShadow: false },
  // The door behind the child, to the rest of the house.
  { model: 'realdoor', position: at(1.2, 0, ROOM.front - 0.04), rotation: '0 180 0', contact: false, castShadow: false },
  // A steel bucket under the sink's end of the platform, and a potted plant on the window sill.
  { model: 'realbucket', position: at(-3.05, 0, -0.62), rotation: '0 30 0', contact: false },
  { model: 'realclock', position: at(ROOM.right - 0.03, 2.1, 0.6), rotation: '0 -90 0', scale: '0.9 0.9 0.9', contact: false, castShadow: false },
  // The rest of the kitchen: a rack of steel vessels on the left wall, and a small dining table with two chairs behind the child.
  { build: 'shelf', position: at(ROOM.left + 0.2, 0, 0.9), rotation: '0 90 0', params: { width: 1.5, height: 1.1, shelves: 3, contents: 'vessels' } },
  { model: 'realwoodtable', position: at(-1.6, 0, 2.05), rotation: '0 0 0', scale: '0.7 0.95 0.75', contact: false },
  { model: 'realplasticchair', position: at(-2.25, 0, 1.55), rotation: '0 160 0', contact: false },
  { model: 'realplasticchair', position: at(-0.95, 0, 1.5), rotation: '0 200 0', contact: false },
  { model: 'realfruitbowl', position: at(-1.6, 0.76, 2.05), scale: '0.45 0.45 0.45', contact: false },
  // Outside the window: the backs of flats across a lane, and the sky.
  { model: 'realflatsfive', position: '-6 0 -16', rotation: '0 0 0', scale: '0.7 0.7 0.7', castShadow: false, contact: false },
  { model: 'realflatsfive', position: '14 0 -18', rotation: '0 -20 0', scale: '0.7 0.7 0.7', castShadow: false, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'An Indian home kitchen (रसोई), for the "things in the kitchen" lesson. A black granite platform along the back wall over wooden cupboards, white tiles with a blue band behind it, ' +
    'a steel sink under a barred window, a two-burner gas stove with the red cylinder in the open bay under it, a steel rack of plates, glasses and tins high on the wall, ' +
    'the matka on a brass ring at the end of the platform and the fridge beside it. The room is `homekitchen` (app/src/builders/homekitchen.js); `acts` is what happens in it on each step, in step order. ' +
    'Where everything stands is app/src/builders/kitchen-plan.js. WRITTEN BY tools/build/kitchenthings.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.55 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 30 },
  sun: {
    position: '-3.5 8 7.5', color: '#fff2dc', intensity: 1.9,
    _comment: 'High, behind the child and to the left. The walls and the ceiling throw no shadow, so this is the light in the room: every pot on the platform throws a clear shadow back onto the granite and the tiles.',
  },
  light: { sky: '#f3efe6', ground: '#c9b89a', intensity: 0.55 },
  fog: { color: '#dfe5e8', near: 30, far: 110 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0.9 -1', contactLift: 0.01 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const sign = Object.fromEntries(Object.entries(SIGNS).map(([where, one]) => [where, signs(font, one)]));

/** The cooker on the left burner, handle turned back from the tawa's burner. */
const cookerAt = [STOVE.x + STOVE.burners[0], ON_BURNER, STOVE.z];
const COOKER_TURN = 125;
const cooker = {
  id: 'cooker', model: 'realcooker', position: at(...cookerAt), rotation: `0 ${COOKER_TURN} 0`, contact: false,
  sound: 'cookerwhistle.mp3',
  // It whistles when the voice has said "Listen to its whistle!".
  perform: { calls: 5.6, path: [{ t: 0, at: cookerAt, yaw: COOKER_TURN, stop: true }] },
};
const cookerSteam = {
  id: 'cookerSteam', build: 'steam', contact: false, castShadow: false,
  params: { width: 0.03, height: 0.55, size: 0.07, puffs: 12, life: 1.6, opacity: 0.85 },
  position: at(cookerAt[0], ON_BURNER + 0.3, cookerAt[2]),
};
const cookerStill = { ...cooker, id: 'cookerStill' };
delete cookerStill.sound;
delete cookerStill.perform;

/**
 * The rolling pin rolls the roti out: forward and back over the chakla,
 * a little askew every other pair of strokes, as a hand rolls a round. (It
 * is round, so its turning on its own length cannot be seen, and the model
 * turns about its foot, not its middle: it slides, and looks rolled.)
 */
const pinY = top + CHAKLA.tall + 0.004;
const pinAt = (dz) => [CHAKLA.x, pinY, CHAKLA.z + dz];
const rolls = [];
let time = 0;
for (let i = 0; i < 8; i += 1) {
  const dz = i % 2 ? -0.075 : 0.075;
  rolls.push({ t: time, at: pinAt(dz), yaw: 90 + (i % 4 < 2 ? 0 : 25), stop: true });
  time += 0.85;
}
const belan = {
  id: 'belan', model: 'realbelan', position: at(...pinAt(0.075)), rotation: '0 90 0', contact: false,
  perform: { loop: [0, time - 0.85], path: [{ t: 0, at: pinAt(-0.075), yaw: 90, stop: true }, ...rolls.map((r) => ({ ...r, t: r.t + 0.85 }))] },
};
/** At the end it lies beside the board. */
const belanStill = { id: 'belanStill', model: 'realbelan', position: at(CHAKLA.x + 0.26, top, CHAKLA.z + 0.02), rotation: '0 80 0', contact: false };

const thali = { id: 'thali', model: 'realthali', position: at(THALI.x, top, THALI.z), rotation: '0 0 0', scale: '1.3 1.3 1.3', contact: false, arrive: 'pop' };
const tawaSteam = {
  id: 'tawaSteam', build: 'steam', contact: false, castShadow: false,
  params: { width: 0.16, height: 0.4, size: 0.09, puffs: 9, life: 2.2, opacity: 0.55 },
  position: at(STOVE.x + STOVE.burners[1], ON_BURNER + 0.06, STOVE.z),
};

/**
 * The fridge is built with the room (homekitchen.js) and opens on its own
 * step. What is in it is here, shown only while it is open: milk on the top
 * shelf, fruit and vegetables on the lower one; and cold air rolls out.
 */
const shelfY = FRIDGE.shelves.map((y) => y + 0.004);
const inFridge = (id, model, dx, y, dz, turn = 0, size = 1) => ({
  id, model, position: at(FRIDGE.x + dx, y, FRIDGE.z + dz), rotation: `0 ${turn} 0`, scale: at(size, size, size), contact: false, castShadow: false,
});
const fridgeFood = [
  inFridge('fridgeMilk', 'realmilkbottle', -0.12, shelfY[1], 0.0, 20),
  inFridge('fridgeEggs', 'realbowl', 0.13, shelfY[1], 0.02, 0, 1.1),
  inFridge('fridgeApple', 'realapple', -0.16, shelfY[0], 0.04, 0, 1.2),
  inFridge('fridgeOrange', 'realorange', -0.05, shelfY[0], 0.06, 30, 1.2),
  inFridge('fridgeTomato', 'realtomato2', 0.08, shelfY[0], 0.02, 60),
  inFridge('fridgeCarrot', 'realcarrot2', 0.18, shelfY[0] + 0.024, 0.0, 0, 1),
];
fridgeFood[5].rotation = '0 -70 90';
const fridgeMist = {
  id: 'fridgeMist', build: 'steam', contact: false, castShadow: false,
  params: { width: 0.5, height: 0.7, size: 0.26, puffs: 16, life: 3.6, opacity: 0.7, sink: true, color: '#d6efff' },
  position: at(FRIDGE.x, FRIDGE.split - 0.1, FRIDGE.front + 0.08),
};

const objects = [cooker, cookerSteam, cookerStill, belan, belanStill, thali, tawaSteam, ...fridgeFood, fridgeMist];
/** What each step shows beside its name, by act. */
const MORE = {
  hello: [],
  stove: [],
  cooker: ['cooker', 'cookerSteam'],
  rolling: ['belan'],
  tawa: ['tawaSteam'],
  thali: ['thali'],
  matka: [],
  glass: [],
  fridge: [...fridgeFood.map((f) => f.id), 'fridgeMist'],
  bye: ['cookerStill', 'belanStill', 'thali'],
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const words = sign[each.seat === 'hello' ? 'hello' : each.seat](key, each.word, each.hindi, each.colour);
  // Thin letters. The child stands an arm's length from these names, and letters deeper than they
  // are tall (the helper's 0.26 m, made for names twenty steps off) showed as long slabs seen from below.
  for (const w of words) if (w.build === 'letter3d') w.params.depth = each.seat === 'hello' ? 0.07 : 0.035;
  objects.push(...words);
  const seat = SEATS[each.seat];
  step(each.say, each.length, { show: [...words.map((w) => w.id), ...MORE[each.act]], stand: at(seat.x, 0, seat.z) });
}

const BUDGET = {
  distinctProps: 16,
  why:
    'Fifteen different models are in the kitchen (matka, tap, window, door, bucket, clock, table, chairs, fruit bowl, flats outside the window; and on their own steps the cooker, rolling pin, thali and the food in the fridge) where a place is allowed four: ' +
    'a kitchen is known by its things, and the lesson is those things. The heaviest is the thali, at fourteen thousand triangles; the flats outside are a few hundred each. ' +
    'Not in the checker\'s sum, because they are built and not placed: the room, its platform, sink, stove, cylinder and steel rack, the fridge, the flames, the tawa and the rotis, the chakla and the glass.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Things in an Indian home kitchen, one at a time, each doing its job (app/stages/homekitchen.json). "Hello kids!" from the middle of the floor; then the child stands at the platform: ' +
    'the gas stove lights blue; the pressure cooker on the left burner steams and whistles; the rolling pin rolls a ball of dough out into a round roti on the chakla; the roti on the tawa puffs up; ' +
    'a thali with a meal on it; the matka on its brass ring; the matka\'s tap runs and a glass fills; the fridge opens and cold air rolls out. Then all of them together. ' +
    'Each name hangs over its thing in solid letters, with its Hindi on a card under it. The flames, the rotis and the water are app/src/builders/homekitchen.js, driven by `acts`; ' +
    'the cooker\'s whistle is its own sound, after the voice. Things are their real size: the child stands at the platform to see them. ' +
    'Words, layout and the place all come from tools/build/kitchenthings.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
