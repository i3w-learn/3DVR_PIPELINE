#!/usr/bin/env node
/**
 * Lay the "This and That" lesson out on a fishing harbour's stone quay.
 *
 *   node tools/build/thisthat.js    writes app/stages/bandarghat.json
 *                                   and app/lessons/eng-ukg-this-that.json
 *
 * THIS is for a thing near us, THAT for a thing far away. The child stands on
 * the wide stone quay of a fishing harbour with the sea in front, twelve
 * metres off: near is the boat drawn up on the stones beside them, the crab at
 * their feet, the shells on the bench; far is the boat out on the water, the
 * lighthouse on its rock, the ships on the horizon. A child touches the near
 * thing ("This is a boat") and points at the far one ("That is a boat"), and
 * the word hangs over it: near words close to the child, far words big and far
 * out over the far thing, so the distance itself is what the child sees.
 * THESE and THOSE come after, for many near shells and many far ships.
 *
 * The children are `wordfolk` (app/src/builders/wordfolk.js), told here what
 * to do on each step; the crab and the boats are lesson objects with their own
 * parts (app/src/behaviours/perform.js). Each word is hung as in the naming
 * words lesson (tools/lib/wordcards.js).
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (eng-ukg-this-that-s04.mp3): moving a step means recording again from that
 * step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { wordSign } from '../lib/wordcards.js';

const LESSON = 'eng-ukg-this-that';
const STAGE = 'bandarghat';
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

/** Near words warm, far words cool: THIS/THESE red and orange, THAT/THOSE blue and purple. */
const INK = { title: '#6a2c91', this: '#d6336c', that: '#1c64c4', these: '#e8590c', those: '#5f3dc4' };

/* Where things are. The child stands on the quay, looking out to sea. */
const QUAY_EDGE = -12; // where the stone ends and the water begins
const NEAR_BOAT = { x: -2.7, z: -3.4 }; // drawn up on the stones, on its side, being mended
const FAR_BOAT = { x: -6, z: -28 };
const LIGHT = { x: 15, z: -36 }; // the lighthouse on its rock
const BENCH = { x: 1.25, z: -3.1 };
const SEAT = 0.45;

/**
 * Where each word hangs: always near the child, as big as every other word. For a far thing it hangs in line with the thing and over it
 * (the far boat and the ships lie low on the water), or just beside it (the lighthouse). Hung far out over the far things themselves,
 * THAT and THOSE were too small to read.
 */
const SPOT = {
  middle: { x: 0, z: -4.6 },
  boatnear: { x: -1.0, z: -4.9 },
  benchnear: { x: 0.2, z: -4.8 },
  farboat: { x: -0.8, z: -4.7 },
  light: { x: -0.2, z: -4.7 },
  ships: { x: 0, z: -4.7 },
};

/* ------------------------------------------------------ who does what -- */

const FOLK = {
  hello: [
    { who: 'girl', x: -0.5, z: -2.6, face: 8, do: 'wave' },
    { who: 'boy', x: 0.5, z: -2.7, face: -8, do: 'wave' },
  ],
  // The girl lays her hand on the boat beside her.
  thisboat: [
    { who: 'girl', x: -1.35, z: -2.75, face: -75, do: 'point', at: [NEAR_BOAT.x + 0.95, 0.72, NEAR_BOAT.z + 0.35], from: 0.8 },
    { who: 'boy', x: 0.7, z: -2.9, face: -20, do: 'stand', at: [NEAR_BOAT.x + 0.9, 0.7, NEAR_BOAT.z] },
  ],
  // The boy points out to sea, at the boat far away; the girl looks too.
  thatboat: [
    // (The girl stands well to the left: where she stood, her head hid the far boat.)
    { who: 'boy', x: 0.5, z: -2.6, face: 185, do: 'point', at: [FAR_BOAT.x, 1.4, FAR_BOAT.z], hand: -1, from: 0.8 },
    { who: 'girl', x: -1.75, z: -2.6, face: 170, do: 'stand', at: [FAR_BOAT.x, 1.2, FAR_BOAT.z] },
  ],
  // The crab at their feet: the girl bends her hand down to it.
  thiscrab: [
    { who: 'girl', x: -0.55, z: -2.35, face: 120, do: 'point', at: [0.15, 0.12, -2.4], from: 0.8 },
    { who: 'boy', x: 1.0, z: -2.8, face: -110, do: 'stand', at: [0.15, 0.1, -2.4] },
  ],
  thatlight: [
    { who: 'boy', x: 0.4, z: -2.6, face: 160, do: 'point', at: [LIGHT.x, 9, LIGHT.z], from: 0.8 },
    { who: 'girl', x: -0.6, z: -2.5, face: 165, do: 'stand', at: [LIGHT.x, 8, LIGHT.z] },
  ],
  // The shells on the bench: the boy touches them.
  theseshells: [
    // (The boy stands at the bench's right-hand end and the girl to its left: in front of it, he hid the shells.)
    { who: 'boy', x: BENCH.x + 1.3, z: BENCH.z + 0.25, face: -100, do: 'point', at: [BENCH.x + 0.3, SEAT + 0.1, BENCH.z + 0.05], hand: -1, from: 0.8 },
    { who: 'girl', x: -0.15, z: -2.75, face: 100, do: 'stand', at: [BENCH.x, SEAT, BENCH.z] },
  ],
  thoseships: [
    // (One in the gap between the two ships, one out to the left: side by side, their heads hid the ships.)
    { who: 'girl', x: -1.8, z: -2.6, face: 170, do: 'point', at: [-40, 3, -150], from: 0.8 },
    { who: 'boy', x: 0.0, z: -2.7, face: 178, do: 'stand', at: [35, 3, -175] },
  ],
  bye: [
    { who: 'girl', x: -0.5, z: -2.6, face: 8, do: 'wave' },
    { who: 'boy', x: 0.5, z: -2.7, face: -8, do: 'wave' },
  ],
};

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    act: 'hello', where: 'middle', word: 'THIS THAT', hindi: 'यह और वह', ink: INK.title, length: 10000,
    say: {
      en: 'Hello kids! We say this for a thing that is near. We say that for a thing that is far. Let\'s look!',
      hi: 'नमस्ते बच्चो! पास की चीज़ के लिए हम दिस कहते हैं, यानी यह। दूर की चीज़ के लिए हम दैट कहते हैं, यानी वह। चलो देखें!',
    },
  },
  {
    act: 'thisboat', where: 'boatnear', word: 'THIS', line: 'This is a boat.', hindi: 'यह नाव है।', ink: INK.this, length: 8500,
    say: { en: 'This is a boat. It is near me. This!', hi: 'दिस इज़ अ बोट। यह नाव है। नाव मेरे पास है। दिस!' },
  },
  {
    act: 'thatboat', where: 'farboat', word: 'THAT', line: 'That is a boat.', hindi: 'वह नाव है।', ink: INK.that, length: 8500, with: 'farboat',
    say: { en: 'That is a boat. It is far away. That!', hi: 'दैट इज़ अ बोट। वह नाव है। नाव बहुत दूर है। दैट!' },
  },
  {
    act: 'thiscrab', where: 'middle', word: 'THIS', line: 'This is a crab.', hindi: 'यह केकड़ा है।', ink: INK.this, length: 8500, with: 'crab',
    say: { en: 'This is a crab. It is near me. This!', hi: 'दिस इज़ अ क्रैब। यह केकड़ा है। केकड़ा मेरे पास है। दिस!' },
  },
  {
    act: 'thatlight', where: 'light', word: 'THAT', line: 'That is a lighthouse.', hindi: 'वह दीपस्तंभ है।', ink: INK.that, length: 9000,
    say: { en: 'That is a lighthouse. It is far away. That!', hi: 'दैट इज़ अ लाइटहाउस। वह दीपस्तंभ है। वह बहुत दूर है। दैट!' },
  },
  {
    act: 'theseshells', where: 'benchnear', word: 'THESE', line: 'These are shells.', hindi: 'ये सीपियाँ हैं।', ink: INK.these, length: 9500, with: 'shells',
    say: { en: 'These are shells. Many things, near me. These!', hi: 'दीज़ आर शेल्स। ये सीपियाँ हैं। बहुत सारी, मेरे पास। दीज़!' },
  },
  {
    act: 'thoseships', where: 'ships', word: 'THOSE', line: 'Those are ships.', hindi: 'वे जहाज़ हैं।', ink: INK.those, length: 9500, with: 'ships',
    say: { en: 'Those are ships. Many things, far away. Those!', hi: 'दोज़ आर शिप्स। वे जहाज़ हैं। बहुत सारे, बहुत दूर। दोज़!' },
  },
  {
    act: 'bye', where: 'middle', word: 'THIS THAT', line: 'This is near. That is far.', hindi: 'यह पास, वह दूर', ink: INK.title, length: 11000,
    say: {
      en: 'This and these are near. That and those are far. Well done, kids!',
      hi: 'दिस और दीज़ पास की चीज़ों के लिए। दैट और दोज़ दूर की चीज़ों के लिए। शाबाश बच्चो!',
    },
  },
];
const ACTS = STEPS.map((step) => step.act);

/* ------------------------------------------------------- the place -- */

const FAR = { castShadow: false, contact: false };
const props = [
  // The sea: from the foot of the quay out to the horizon.
  {
    build: 'waterbody', position: at(0, 0, QUAY_EDGE - 80), contact: false, castShadow: false,
    params: { shape: 'river', length: 420, width: 160, color: '#2d7a92', flow: 0.04, mud: '#8a8170', swell: 0.07 },
  },
  // The quay's edge: a low stone wall, lower than the child's eyes, so the whole sea shows over it.
  { build: 'wall', position: at(0, 0, QUAY_EDGE + 0.3), params: { length: 120, height: 0.4, thickness: 0.5, pillarEvery: 6, gate: 0, wall: '#b9b2a3', trim: '#8f877a' }, contact: false, castShadow: false },
  // The lighthouse on its rock, out in the water to the right.
  { model: need('realcliff'), position: at(LIGHT.x, -1.2, LIGHT.z), rotation: '0 40 0', scale: '1.1 0.8 1.1', ...FAR },
  { model: need('reallighthouse'), position: at(LIGHT.x, 1.0, LIGHT.z), rotation: '0 0 0', scale: '0.75 0.75 0.75', contact: false },
  // Fishing boats tied up at the quay's edge, left and right, and nets in heaps.
  { model: 'realboat', position: at(-13, 0, QUAY_EDGE - 2.8), rotation: '0 165 0', scale: '1.1 1.1 1.1', ...FAR },
  { model: 'realboat', position: at(-19, 0, QUAY_EDGE - 3.0), rotation: '0 195 0', scale: '1.1 1.1 1.1', ...FAR },
  { model: 'realboat', position: at(8, 0, QUAY_EDGE - 2.8), rotation: '0 170 0', scale: '1.1 1.1 1.1', ...FAR },
  // On the quay: a fisherwoman with her basket, barrels and crates, a cart.
  { model: need('realsareewoman'), position: at(-7.5, 0, -9), rotation: '0 40 0', contact: false },
  { model: need('cosybarrels'), position: at(6.5, 0, -8.5), rotation: '0 -30 0', contact: false },
  { model: need('cosycrate'), position: at(5.4, 0, -7.6), rotation: '0 15 0', contact: false },
  { model: 'cosycrate', position: at(-5.6, 0, -6.4), rotation: '0 -25 0', contact: false },
  { model: need('realseaanchor'), position: at(3.8, 0, -9.5), rotation: '0 70 0', contact: false },
  // The bench the shells are put on.
  { model: need('realwoodbench'), position: at(BENCH.x, 0, BENCH.z), rotation: '0 -8 0', contact: false },
  // The near boat, drawn up on the stones on the child's left for mending.
  { model: need('realboat'), position: at(NEAR_BOAT.x, 0, NEAR_BOAT.z), rotation: '0 75 0', scale: '0.75 0.75 0.75', contact: false },
  // Behind the child: the harbour's sheds and the fishing town.
  {
    build: 'building', position: at(-9, 0, 11), rotation: '0 180 0', contact: false,
    params: { floors: 1, width: 14, depth: 7, floorHeight: 4.4, windows: 4, veranda: true, sign: 'FISH MARKET', wall: '#dfe6e8', trim: '#2b6a8f', roof: '#c9c3b5' },
  },
  { model: need('realshophouse'), position: at(8, 0, 12), rotation: '0 180 0', contact: false },
  { model: need('realoldhouse'), position: at(20, 0, 9), rotation: '0 -150 0', contact: false },
  { model: need('realflatsfive'), position: at(-30, 0, 24), rotation: '0 160 0', ...FAR },
  { model: need('realpalm'), position: at(-12, 0, 3), rotation: '0 40 0', scale: '0.9 0.9 0.9' },
  { model: 'realpalm', position: at(13, 0, 2.5), rotation: '0 -60 0', scale: '0.9 0.9 0.9' },
  { model: 'realpalm', position: at(-21, 0, -6), rotation: '0 120 0', scale: '0.85 0.85 0.85' },

  { build: 'wordfolk', position: '0 0 0', params: { acts: ACTS.join(' '), plan: JSON.stringify({ acts: FOLK }) }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The stone quay of a fishing harbour (बंदरगाह): the place the "This and That" lesson is taught in. ' +
    'The child stands on pale stone paving; twelve metres ahead the quay ends at a low wall and the sea runs to the horizon, with a lighthouse on a rock to the right and fishing boats tied up along the edge. ' +
    'Near the child: a boat drawn up on the stones for mending (left), a bench (right). Behind: the fish market shed, houses and palms. ' +
    'The children and what they do on each step are `wordfolk` (app/src/builders/wordfolk.js). ' +
    'WRITTEN BY tools/build/thisthat.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.9 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 90 },
  sun: {
    position: '11 8 12', color: '#fff0d6', intensity: 2.2,
    _comment: 'Where the sky image has its sun: low, behind and to the child\'s right. Shadows fall forward and to the left, out over the open stone.',
  },
  light: { sky: '#d6e8f4', ground: '#cfc6b3', intensity: 0.26 },
  fog: { color: '#e2e2dc', near: 90, far: 360 },
  shadows: true,
  shadow: { extent: 14, mapSize: 3072, centre: '0 0 -3', contactLift: 0.03 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** A thing with a part to play: its size is `long` metres at its longest. */
function actor(id, model, long, score, more = {}) {
  const size = library[need(model)];
  const k = Math.round((long / Math.max(size.width, size.height, size.depth)) * 1000) / 1000;
  return { id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), ...more };
}

const WITH = {
  // The boat far out on the water, rocking on the swell as it goes slowly right.
  farboat: () => [actor('farBoat', 'realboat', 7, {
    path: [
      { t: 0, at: [FAR_BOAT.x - 1.5, 0, FAR_BOAT.z], yaw: 95 },
      { t: 30, at: [FAR_BOAT.x + 5, 0, FAR_BOAT.z], yaw: 95 },
    ],
    bob: { high: 0.12, every: 3.2 },
  })],
  // The crab scuttles in from the right and stops at the children's feet, waving.
  crab: () => [actor('crab', 'realcrab', 0.55, {
    path: [
      { t: 0, at: [1.6, 0.02, -2.5], yaw: 0, stop: true },
      { t: 1.8, at: [0.15, 0.02, -2.4], yaw: 0, stop: true },
      { t: 30, at: [0.15, 0.02, -2.4], yaw: 0, stop: true },
    ],
    moves: { scuttle: { clip: 'Dance', speed: 3.6 }, wave: { clip: 'Dance', speed: 0.85 } },
    play: [{ t: 0, move: 'scuttle' }, { t: 1.8, move: 'wave', fade: 0.2 }],
    bob: { high: 0.01, every: 0.21 },
  })],
  // Four shells on the bench's seat.
  shells: () => [-0.45, -0.15, 0.15, 0.45].map((dx, i) => ({
    id: `shell${i + 1}`, model: need('realshell'), position: at(BENCH.x + dx, SEAT, BENCH.z + (i % 2 ? 0.08 : -0.05)),
    rotation: `0 ${[20, -40, 70, -10][i]} 0`, scale: '2 2 2', arrive: 'pop', contact: false,
  })),
  // Two ships out on the horizon, going slowly across.
  ships: () => [
    actor('shipLeft', 'realship', 60, { path: [{ t: 0, at: [-48, 0, -150], yaw: 90 }, { t: 30, at: [-38, 0, -150], yaw: 90 }] }),
    actor('shipRight', 'realship', 55, { path: [{ t: 0, at: [40, 0, -175], yaw: -90 }, { t: 30, at: [31, 0, -175], yaw: -90 }] }),
  ],
};

const BUDGET = {
  distinctProps: 18,
  triangles: 260000,
  drawCalls: 140,
  why:
    'A fishing harbour is known by its things: the sea and its boats, the lighthouse, the quay\'s barrels and crates, the fish market and the town behind. ' +
    'The checker adds up every step\'s things at once (the far boat, the crab, the shells and the ships are never on screen together), and twice for the sun\'s shadows; measured in the browser a step draws under 150,000. ' +
    'Not in the checker\'s sum, because they are built and not placed: the two children (about 6,000 triangles each), the wall and the buildings.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
STEPS.forEach((each, n) => {
  const key = `${each.act[0].toUpperCase()}${each.act.slice(1)}${n}`;
  const things = [...wordSign(font, key, SPOT[each.where], each.word, each.line, each.hindi, each.ink), ...(each.with ? WITH[each.with]() : [])];
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id) });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'This and That, on the stone quay of a fishing harbour (app/stages/bandarghat.json). "Hello kids!": a girl and a boy wave. ' +
    'THIS: the girl lays her hand on the boat drawn up beside her ("This is a boat."); THAT: the boy points out to sea at a boat far away, and the word hangs big and far out over it. ' +
    'THIS: a crab scuttles to their feet; THAT: the lighthouse on its rock. THESE: shells on the bench, which the boy touches; THOSE: two ships on the horizon. Then both wave. ' +
    'Near words hang near the child, far words big and far over the far thing; THIS/THESE are warm colours, THAT/THOSE cool. ' +
    `What the children do on each step is \`wordfolk\` in app/stages/${STAGE}.json (app/src/builders/wordfolk.js). Words, layout and the place all come from tools/build/thisthat.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
