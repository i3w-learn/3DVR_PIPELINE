#!/usr/bin/env node
/**
 * Lay the describing words lesson out on a walk through a city zoo.
 *
 *   node tools/build/describingwords.js    writes app/stages/chidiyaghar.json
 *                                          and app/lessons/eng-ukg-describing-words.json
 *
 * "Describing words tell us how something looks or feels." The child stands
 * on the paved walk of a city zoo (चिड़ियाघर): the elephant's yard on the
 * left and the giraffe's on the right behind a railing, a tea and snacks
 * kiosk, a bench, trees and the zoo wall. Each word comes with a thing that
 * shows it: the BIG elephant walks up and trumpets, a SMALL mouse scurries
 * across the walk, the TALL giraffe stands by its tree, a RED apple, HOT tea
 * steaming and a COLD ice cream with cold mist rolling off it on the kiosk
 * counter, a SOFT pillow the girl pats (it squashes and springs back), a
 * HARD stone the boy knocks on, and a HAPPY girl jumping and clapping.
 *
 * The children, the pillow and what they do are `wordfolk`
 * (app/src/builders/wordfolk.js); the animals are lesson objects with their
 * own parts (app/src/behaviours/perform.js). Each word hangs over its scene
 * as in the action words lesson (tools/lib/wordcards.js): the word in solid
 * letters, a sentence on a white card ("The elephant is big.") and its Hindi
 * on a yellow card.
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step: moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { wordSign } from '../lib/wordcards.js';

const LESSON = 'eng-ukg-describing-words';
const STAGE = 'chidiyaghar';
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

const INK = {
  title: '#6a2c91', big: '#5b3fa0', small: '#0f7f86', tall: '#d99a00', red: '#d42a1f', hot: '#e8590c',
  cold: '#1c64c4', soft: '#d6336c', hard: '#5a5f66', happy: '#0f8a32',
};

/* Where things are. The child stands on the zoo walk; the yards are behind a railing ahead. */
const RAIL = -5.4;
// The two animals come right up to the railing, either side of the words: a BIG elephant and a TALL giraffe have to fill the view.
// (They stood 11 and 12 metres off, behind the trees, the cards and the children, and looked small.)
const ELEPHANT = { x: -3.1, z: -7.1 };
const GIRAFFE = { x: 3.5, z: -7.8 };
const TABLE = { x: 2.0, z: -2.6, top: 0.8 }; // the kiosk's counter table
const BENCH = { x: -2.3, z: -3.4, seat: 0.45 };
const STONE = { x: 1.05, z: -3.4, top: 0.6 };
/** Where the child is walked to for the things on the counter, and for the pillow. */
const NEAR_TABLE = '1.3 0 -0.7';
const NEAR_BENCH = '-2.2 0 -0.7';

const SPOT = {
  middle: { x: 0, z: -4.7 },
  title: { x: 0, z: -4.7, widest: 3.4 },
  table: { x: 2.0, z: -4.3, widest: 2.0 },
  bench: { x: -2.1, z: -4.6, widest: 2.0 },
  elephant: { x: 1.4, z: -5.0 },
  giraffe: { x: -0.9, z: -5.0 },
};

/* ------------------------------------------------------ who does what -- */

/** Where the mouse stops and sniffs: out on the pale paving, well in front of the child (nearer, it was under the child's chin). */
const MOUSE = [-0.35, -3.3];

const FOLK = {
  hello: [
    { who: 'girl', x: -0.5, z: -2.7, face: 8, do: 'wave' },
    { who: 'boy', x: 0.5, z: -2.8, face: -8, do: 'wave' },
  ],
  // Each child stands on the far side of the words from the animal, pointing across at it: never between the child and the animal.
  big: [{ who: 'girl', x: 0.7, z: -3.1, face: -140, do: 'point', at: [ELEPHANT.x, 2.0, ELEPHANT.z], hand: -1, from: 3.5, to: 7.5 }],
  small: [{ who: 'boy', x: 0.2, z: -4.3, face: -10, do: 'stand', at: [MOUSE[0], 0.0, MOUSE[1]] }],
  tall: [{ who: 'boy', x: -0.6, z: -3.1, face: 140, do: 'point', at: [GIRAFFE.x, 4.0, GIRAFFE.z], from: 2.5, to: 6.5 }],
  red: [], hot: [], cold: [],
  soft: [{ who: 'girl', x: -1.75, z: -2.85, face: -125, do: 'pat', from: 1.2 }],
  hard: [{ who: 'boy', x: 0.5, z: -3.05, face: 118, do: 'knock', at: [STONE.x - 0.05, STONE.top + 0.03, STONE.z], from: 1.4 }],
  happy: [{ who: 'girl', x: 0, z: -2.9, face: 0, do: 'happy', from: 0.6 }],
  bye: [
    { who: 'girl2', x: -1.3, z: -3.2, face: 15, do: 'wave' },
    { who: 'girl', x: -0.45, z: -2.9, face: 6, do: 'wave' },
    { who: 'boy', x: 0.42, z: -2.95, face: -6, do: 'wave' },
    { who: 'boy2', x: 1.25, z: -3.25, face: -15, do: 'wave' },
  ],
};
const PILLOW = { x: BENCH.x, y: BENCH.seat, z: BENCH.z + 0.05, turn: 0 };

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    act: 'hello', where: 'title', word: 'DESCRIBING WORDS', hindi: 'विशेषण', ink: INK.title, length: 9000,
    say: { en: 'Hello kids! Describing words tell us how something looks or feels. Let\'s look!', hi: 'नमस्ते बच्चो! विशेषण शब्द बताते हैं कि कोई चीज़ कैसी दिखती है या कैसी लगती है। चलो देखें!' },
  },
  {
    act: 'big', where: 'elephant', word: 'BIG', line: 'The elephant is big.', hindi: 'बड़ा', ink: INK.big, length: 10000, with: 'elephant',
    say: { en: 'The elephant is big. Big!', hi: 'हाथी बड़ा है। बड़ा!' },
  },
  {
    act: 'small', where: 'middle', word: 'SMALL', line: 'The mouse is small.', hindi: 'छोटा', ink: INK.small, length: 8000, with: 'mouse',
    say: { en: 'The mouse is small. Small!', hi: 'चूहा छोटा है। छोटा!' },
  },
  {
    act: 'tall', where: 'giraffe', word: 'TALL', line: 'The giraffe is tall.', hindi: 'लंबा', ink: INK.tall, length: 8500, with: 'giraffe',
    say: { en: 'The giraffe is tall. Tall!', hi: 'जिराफ़ लंबा है। लंबा!' },
  },
  {
    act: 'red', where: 'table', word: 'RED', line: 'The apple is red.', hindi: 'लाल', ink: INK.red, length: 7500, with: 'apple', stand: NEAR_TABLE,
    say: { en: 'The apple is red. Red!', hi: 'सेब लाल है। लाल!' },
  },
  {
    act: 'hot', where: 'table', word: 'HOT', line: 'The tea is hot.', hindi: 'गरम', ink: INK.hot, length: 8000, with: 'tea', stand: NEAR_TABLE,
    say: { en: 'The tea is hot. Hot!', hi: 'चाय गरम है। गरम!' },
  },
  {
    act: 'cold', where: 'table', word: 'COLD', line: 'The ice cream is cold.', hindi: 'ठंडा', ink: INK.cold, length: 8000, with: 'icecream', stand: NEAR_TABLE,
    say: { en: 'The ice cream is cold. Cold!', hi: 'आइसक्रीम ठंडी है। ठंडी!' },
  },
  {
    act: 'soft', where: 'bench', word: 'SOFT', line: 'The pillow is soft.', hindi: 'नरम', ink: INK.soft, length: 8000, stand: NEAR_BENCH,
    say: { en: 'The pillow is soft. Soft!', hi: 'तकिया नरम है। नरम!' },
  },
  {
    act: 'hard', where: 'middle', word: 'HARD', line: 'The stone is hard.', hindi: 'कठोर', ink: INK.hard, length: 8000,
    say: { en: 'The stone is hard. Hard!', hi: 'पत्थर कठोर है। कठोर!' },
  },
  {
    act: 'happy', where: 'middle', word: 'HAPPY', line: 'The girl is happy.', hindi: 'खुश', ink: INK.happy, length: 8000,
    say: { en: 'The girl is happy. Happy!', hi: 'लड़की खुश है। खुश!' },
  },
  {
    act: 'bye', where: 'title', word: 'DESCRIBING WORDS', hindi: 'विशेषण', ink: INK.title, length: 12000,
    say: {
      en: 'Big, small, tall, red, hot, cold, soft, hard, happy. These are describing words!',
      hi: 'बड़ा, छोटा, लंबा, लाल, गरम, ठंडा, नरम, कठोर, खुश। ये विशेषण शब्द हैं!',
    },
  },
];
const ACTS = STEPS.map((step) => step.act);

/* ------------------------------------------------------- the place -- */

const FAR = { castShadow: false, contact: false };
const props = [
  // The zoo walk: warm stone paving across the view, from the railing back past the child.
  {
    build: 'path', position: at(0, 0, (RAIL + 5) / 2), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 70, width: 5 - RAIL - 0.2, kerb: 0.1, surface: 'paving', tint: '#d8c6a6', repeat: 30 },
  },
  // The railing between the walk and the yards: a gap in it at the middle so the child sees through.
  ...[-14.5, -8.7, -2.9, 2.9, 8.7, 14.5].map((x) => ({ model: need('realfence'), position: at(x, 0, RAIL - 0.15), rotation: '0 0 0', scale: '2 1 1', contact: false })),
  // The elephant's yard: bare earth, a few rocks and a big tree for shade.
  { model: need('realrocks'), position: at(-9.5, 0, -9.0), rotation: '0 30 0', scale: '2 2 2', contact: false },
  { model: need('realboulder'), position: at(-6.8, 0, -7.2), rotation: '0 70 0', scale: '1.6 1.6 1.6', contact: false },
  { model: need('realmangotreedeep'), position: at(-11.5, 0, -16), rotation: '0 40 0', contact: false },
  // The low wall between the two yards.
  { model: need('realyardwall'), position: at(0, 0, -12.5), rotation: '0 90 0', scale: '1 0.55 1', contact: false },
  { model: 'realyardwall', position: at(0, 0, -18.7), rotation: '0 90 0', scale: '1 0.55 1', contact: false },
  // The giraffe's yard: a tall neem it browses from, rocks.
  { model: need('realneem'), position: at(GIRAFFE.x + 5.4, 0, GIRAFFE.z - 5.2), rotation: '0 -30 0', contact: false },
  { model: 'realrocks', position: at(9.5, 0, -8.0), rotation: '0 -40 0', scale: '1.6 1.6 1.6', contact: false },
  // The zoo's outer wall behind the yards, and trees beyond it.
  ...[-18.9, -12.6, -6.3, 0, 6.3, 12.6, 18.9].map((x) => ({ model: 'realyardwall', position: at(x, 0, -22), rotation: '0 0 0', contact: false })),
  { model: 'realmangotreedeep', position: at(-4, 0, -27), rotation: '0 10 0', ...FAR },
  { model: 'realmangotreedeep', position: at(9, 0, -28), rotation: '0 200 0', ...FAR },
  { model: 'realneem', position: at(-17, 0, -26), rotation: '0 80 0', ...FAR },

  // On the walk: the tea and snacks kiosk with its counter table, a bench, the stone, lamps.
  {
    build: 'building', position: at(7.6, 0, -3.6), contact: false,
    params: { floors: 1, width: 3.4, depth: 2.4, floorHeight: 2.8, windows: 1, veranda: false, sign: 'TEA SNACKS', wall: '#f4d9a0', trim: '#c4372c', roof: '#d2c9b4' },
  },
  { model: need('realwoodtable'), position: at(TABLE.x, 0, TABLE.z), rotation: '0 0 0', scale: '0.7 1 0.8', contact: false },
  { model: need('realparkbench'), position: at(BENCH.x, 0, BENCH.z), rotation: '0 0 0', contact: false },
  { model: 'realboulder', position: at(STONE.x, 0, STONE.z), rotation: '0 20 0', contact: false },
  { model: need('realroadlight'), position: at(-6.4, 0, -4.6), scale: '0.65 0.65 0.65', contact: false },
  // The name boards on the railing, as a zoo has them.
  { build: 'glyph', position: at(-1.25, 0.62, RAIL - 0.02), contact: false, castShadow: false, params: { char: 'ELEPHANT', height: 0.3, card: '#2f6b3a', ink: '#fff6d8' } },
  { build: 'glyph', position: at(0.5, 0.62, RAIL - 0.02), contact: false, castShadow: false, params: { char: 'GIRAFFE', height: 0.3, card: '#2f6b3a', ink: '#fff6d8' } },
  { model: need('realpottedplant'), position: at(6.8, 0, -2.6), contact: false },
  // Behind the child: the zoo's gate house and more trees along the walk.
  {
    build: 'building', position: at(0, 0, 11), rotation: '0 180 0', contact: false,
    params: { floors: 1, width: 16, depth: 6, floorHeight: 4.0, windows: 5, veranda: true, sign: 'CITY ZOO', wall: '#e6d7b8', trim: '#2f6b3a', roof: '#cfc7b4' },
  },
  { model: 'realmangotreedeep', position: at(-12, 0, 6), rotation: '0 70 0', contact: false },
  { model: 'realmangotreedeep', position: at(12, 0, 5), rotation: '0 150 0', contact: false },
  { model: 'realparkbench', position: at(-7, 0, 3.6), rotation: '0 180 0', contact: false },

  { build: 'wordfolk', position: '0 0 0', params: { acts: ACTS.join(' '), plan: JSON.stringify({ acts: FOLK, pillow: PILLOW }) }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A walk through a city zoo (चिड़ियाघर): the place the describing words lesson is taught in. ' +
    'The child stands on warm stone paving; ahead a railing, and behind it the elephant\'s yard (left: bare earth, rocks, a mango tree) and the giraffe\'s yard (right: a tall neem) with a low wall between, the zoo\'s outer wall and trees beyond. ' +
    'On the walk: a TEA SNACKS kiosk with a counter table, a bench, a big stone, a lamp; behind the child the CITY ZOO gate house. ' +
    'The children, the pillow and what they do on each step are `wordfolk` (app/src/builders/wordfolk.js). ' +
    'WRITTEN BY tools/build/describingwords.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 50 },
  sun: {
    position: '-11.8 11.7 7', color: '#fff1da', intensity: 2.3,
    _comment: 'Low and to the child\'s left, a little behind them: the animals and the children throw clear dark shadows to the right and away.',
  },
  light: { sky: '#e2e9ee', ground: '#a8906e', intensity: 0.2 },
  fog: { color: '#d8dfe2', near: 40, far: 120 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0 0 -6', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** An animal with a part to play: its size is `long` metres at its longest. */
function actor(id, model, long, score, more = {}) {
  const size = library[need(model)];
  const k = Math.round((long / Math.max(size.width, size.height, size.depth)) * 1000) / 1000;
  return { id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), ...more };
}
const onTable = (id, model, size, dx, turn, more = {}) => ({
  id, model: need(model), position: at(TABLE.x + dx, TABLE.top, TABLE.z + 0.05), rotation: `0 ${turn} 0`, scale: at(size, size, size), contact: false, arrive: 'pop', ...more,
});

const WITH = {
  // The elephant walks slowly up its yard from the back, stops side on, and trumpets.
  elephant: () => [actor('elephant', 'realelephant', 4.4, {
    path: [
      { t: 0, at: [ELEPHANT.x - 3.5, 0, ELEPHANT.z - 4.0] },
      { t: 5.0, at: [ELEPHANT.x - 0.4, 0, ELEPHANT.z - 0.3] },
      { t: 6.0, at: [ELEPHANT.x, 0, ELEPHANT.z], yaw: 70, stop: true },
      { t: 30, at: [ELEPHANT.x, 0, ELEPHANT.z], yaw: 70, stop: true },
    ],
    moves: { walk: { clip: 'Loco_WalkSlow', speed: 1 }, stand: { clip: 'Stand_01', speed: 0.75 } },
    play: [{ t: 0, move: 'walk' }, { t: 5.7, move: 'stand', fade: 0.6 }],
    calls: 6.4,
  }, { sound: 'elephant.mp3' })],
  // A mouse darts out from beside the stone, across the walk in little runs, and stops to sniff.
  // (Side on to the child when it stops: seen from behind, a mouse is a dot.)
  mouse: () => [actor('mouse', 'realfieldmouse', 0.7, {
    path: [
      { t: 0, at: [STONE.x - 0.55, 0, STONE.z - 0.1] },
      { t: 0.9, at: [0.15, 0, -3.6], stop: true },
      { t: 1.6, at: [0.15, 0, -3.6], stop: true },
      { t: 2.5, at: [-1.0, 0, -3.5], stop: true },
      { t: 3.2, at: [-1.0, 0, -3.5], stop: true },
      { t: 4.0, at: [MOUSE[0], 0, MOUSE[1]], yaw: 90, stop: true },
      { t: 30, at: [MOUSE[0], 0, MOUSE[1]], yaw: 90, stop: true },
    ],
    moves: { idle: { clip: 'SandMouseALL_Idle2' }, run: { clip: 'SandMouseALL_Run', speed: 1 } },
    play: [{ t: 0, move: 'run' }, { t: 0.9, move: 'idle', fade: 0.15 }, { t: 1.6, move: 'run', fade: 0.15 }, { t: 2.5, move: 'idle', fade: 0.15 }, { t: 3.2, move: 'run', fade: 0.15 }, { t: 4.0, move: 'idle', fade: 0.2 }],
  })],
  giraffe: () => [{
    id: 'giraffe', model: need('realgiraffe'), position: at(GIRAFFE.x, 0, GIRAFFE.z), rotation: '0 -75 0', clip: 'Take 01', clipSpeed: 0.7, arrive: 'fade', contact: false,
  }],
  apple: () => [onTable('apple', 'realapple', 3.2, 0, 0, { turn: { period: 8, swing: 40 } })],
  tea: () => [
    onTable('tea', 'realteacup', 4, 0, -30),
    { id: 'teaSteam', build: 'steam', contact: false, castShadow: false, params: { width: 0.2, height: 0.7, size: 0.14, puffs: 12, life: 2.6, opacity: 0.85 }, position: at(TABLE.x, TABLE.top + 0.22, TABLE.z + 0.05) },
  ],
  icecream: () => [
    onTable('iceCream', 'realicecream', 2.4, 0, 20),
    { id: 'iceMist', build: 'steam', contact: false, castShadow: false, params: { width: 0.16, height: 0.5, size: 0.16, puffs: 14, life: 3.2, opacity: 0.95, sink: true, color: '#9fd6ff' }, position: at(TABLE.x, TABLE.top + 0.48, TABLE.z + 0.05) },
  ],
};

const BUDGET = {
  distinctProps: 16,
  maxTriangles: 140000,
  why:
    'A zoo walk is known by its things: railings, yards with rocks and trees, the walls, a kiosk, a bench, lamps, and the animals the lesson names on their own steps. ' +
    'Not in the checker\'s sum, because they are built and not placed: the children (about 6,000 triangles each; a page shows one to four), the pillow and the buildings.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = [...wordSign(font, key, SPOT[each.where], each.word, each.line, each.hindi, each.ink), ...(each.with ? WITH[each.with]() : [])];
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id), ...(each.stand ? { stand: each.stand } : {}) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Describing words, on a walk through a city zoo (app/stages/chidiyaghar.json). "Hello kids!": a girl and a boy wave. ' +
    'Then each word with a thing that shows it: the BIG elephant walks up its yard and trumpets (the girl points); a SMALL mouse darts across the walk; the TALL giraffe by its tree (the boy points up); ' +
    'on the kiosk counter a RED apple, HOT tea with steam rising, a COLD ice cream with cold mist rolling down (the child is walked up to the counter); a SOFT pillow on the bench that the girl pats and that squashes under her hand; ' +
    'a HARD stone the boy knocks on; a HAPPY girl jumping and clapping; and all four children wave goodbye. ' +
    'Each word hangs over its scene: the word in solid letters, a sentence on a white card ("The elephant is big."), its Hindi on a yellow card. ' +
    `What the children do on each step is \`wordfolk\` in app/stages/${STAGE}.json (app/src/builders/wordfolk.js). Words, layout and the place all come from tools/build/describingwords.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
