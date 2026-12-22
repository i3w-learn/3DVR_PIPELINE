#!/usr/bin/env node
/**
 * Lay the sorting-by-colour lesson out at a dhobi ghat on a river bank.
 *
 *   node tools/build/sortcolour.js   rewrites app/stages/dhobighat.json
 *                                    and app/lessons/math-nur-sort-colour.json
 *
 * The child stands on the stone landing of a ghat where clothes are washed,
 * with the river across the whole view, a boat on it, the town's houses on
 * the far bank, wash lines hung with clothes, wash tubs, a donkey that
 * carries the bundles, and houses closing the bank on both sides and behind.
 *
 * On a durrie in front of the child lies a heap of mixed things: two red, two
 * blue, two yellow, two green. Behind it stand plastic tubs, red, blue and
 * yellow. One thing at a time is named ("This is a red shirt."), gives a
 * little hop where it lies, and then jumps into the tub of its own colour
 * ("The red shirt goes in the red tub."). Later a green tub slides in for the
 * green things, and the last step says "All sorted!".
 *
 * The sheet asked for: Nursery Maths "Sorting by colour".
 *
 * WHEN a thing hops and jumps is written here, in seconds from the start of
 * its step (`BEAT`), and played by `perform` (app/src/behaviours/perform.js).
 * The voice is written to the same beat. If a recorded line runs slower or
 * faster, change the beat, not the words.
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

const LESSON = 'math-nur-sort-colour';
const STAGE = 'dhobighat';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));

/* ------------------------------------------------------- the place -- */

/** The river: a strip across the whole view, its near edge 6 m ahead of the child. */
const RIVER = { z: -15, width: 17 };

/**
 * Houses that close the bank: to the left, behind and to the right of the
 * child, in a ring 15 m out, each turned to look at the ghat. None stands in
 * front, where the river is.
 */
const RING = [
  ['realoldhouse', 64], ['realshophouse', 88], ['realverandahouse', 112], ['realmudhouse', 136],
  ['realbrickshop', 160], ['realoldhouse', 184], ['realshophouse', 208], ['realthatchhouse', 232],
  ['realverandahouse', 256], ['realmudhouse', 280], ['realoldhouse', 300],
];
function ring() {
  return RING.map(([model, deg]) => {
    const a = (deg * Math.PI) / 180;
    const far = 15;
    const x = far * Math.sin(a), z = -far * Math.cos(a);
    const yaw = (Math.atan2(-x, -z) * 180) / Math.PI;
    return { model: need(model), position: at(x, 0, z), rotation: `0 ${n3(yaw)} 0`, contact: false };
  });
}

/** The town on the far bank, looking across the water at the child. */
const FAR_BANK = [
  ['realoldhouse', -34], ['realverandahouse', -24], ['realshophouse', -15], ['realbrickshop', -6],
  ['realoldhouse', 4], ['realmudhouse', 13], ['realshophouse', 22], ['realverandahouse', 32],
];
const farZ = RIVER.z - RIVER.width / 2 - 5;

const props = [
  // The river and, on it, a wooden boat tied near the far bank.
  {
    build: 'waterbody', position: at(0, 0, RIVER.z), contact: false, castShadow: false,
    _comment: 'The river, a strip across the whole view: 17 m from the ghat to the far bank.',
    params: { shape: 'river', length: 220, width: RIVER.width, color: '#3f7f86', flow: 0.18, mud: '#7d7465' },
  },
  { model: need('realboat'), position: at(-7.5, 0, -17), rotation: '0 70 0', scale: '0.8 0.8 0.8', contact: false },

  // The stone edge of the ghat, low enough that the whole river shows over it.
  {
    build: 'wall', position: at(0, 0, RIVER.z + RIVER.width / 2 + 0.25), contact: false,
    _comment: 'A knee-high stone edge where the landing meets the water.',
    params: { length: 60, height: 0.32, thickness: 0.6, pillarEvery: 4, gate: 0, wall: '#b9ae99', trim: '#8f8573' },
  },

  // Washing day: two lines hung with clothes, a rope cot, and the dhobi's donkey. (No other tubs or buckets: in a colour lesson a stray blue tub reads as a fifth basket.)
  { model: need('realwashline'), position: '-4.6 0 -4.2', rotation: '0 70 0', scale: '1.15 1.15 1.15', contact: false },
  { model: need('realwashline'), position: '4.8 0 -4.6', rotation: '0 -65 0', scale: '1.15 1.15 1.15', contact: false },
  { model: need('realcharpai'), position: '-4.2 0 2.6', rotation: '0 80 0', scale: '1.15 1.15 1.15', contact: false },
  { model: need('realdonkey'), position: '5.4 0 -1.2', rotation: '0 -110 0', contact: false },

  // Two tall palms on the far bank: no lawn and no hills, only the town.
  { model: need('realpalm'), position: at(-11, 0, farZ + 1.5), contact: false },
  { model: need('realpalm'), position: at(9.5, 0, farZ + 1), rotation: '0 120 0', contact: false },

  // The town on the far bank, and the houses round the ghat.
  ...FAR_BANK.map(([model, x]) => ({ model: need(model), position: at(x, 0, farZ), contact: false })),
  ...ring(),
];

const stage = {
  id: STAGE,
  _comment:
    'A dhobi ghat: the stone landing on a river bank where clothes are washed. The river runs across the whole view, with a boat on it and the town\'s houses on the far bank; ' +
    'two wash lines hung with clothes stand by the water, a rope cot and the donkey that carries the bundles behind the child, and houses close the bank on both sides and behind. ' +
    'Paved ground, no lawn and no hills (Manas, 16 December 2026). Made for the sorting-by-colour lesson. WRITTEN BY tools/build/sortcolour.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116, _comment: 'Dimmed so the sun, not the sky, lights the ghat: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 70, _comment: 'The stone landing of the ghat.' },
  sun: {
    position: '-10 11 7', color: '#fff3e0', intensity: 2.3,
    _comment: 'To the child\'s left and a little behind: the tubs and the things in them throw clear dark shadows to the right and away.',
  },
  light: { sky: '#dde7ee', ground: '#a49a86', intensity: 0.27 },
  fog: { color: '#d8dfe2', near: 40, far: 130 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: '0 0 -3', contactLift: 0.015, _comment: 'A small box round the durrie and the tubs, so their shadows are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a name hangs: over the tubs, against the river and the far bank. */
const WHERE = {
  word: { x: 0, y: 2.9, z: -5.2, most: 0.62, widest: 3.6 },
  hindi: { y: 2.3, height: 0.42 },
};

const INK = { title: '#7b2fb5', red: '#d6332b', blue: '#1c5fc0', yellow: '#e0a800', green: '#2e8f3a' };
const HINDI = { red: 'लाल', blue: 'नीला', yellow: 'पीला', green: 'हरा' };

/** The tubs, left to right; the green one comes later. */
const TUB = { size: 0.44, z: -4.15 };
const TUBS = { red: -1.95, blue: -0.65, yellow: 0.65, green: 1.95 };
const tubModel = (colour) => need(`realtub${colour}`);
const tubScale = TUB.size / library.realtubred.height;
const RIM = round(library.realtubred.height * tubScale);

/** The plain jute mat the heap lies on: none of the four colours, so it does not read as a fifth. */
const RUG = { z: -2.95, wide: 2.4, deep: 1.15 };
/**
 * The heap and the tubs stand a little further off and are a little bigger than they were: the heap lay so near the child's feet
 * that it was under the bottom of the teacher's screen. `BIG` is how much bigger each thing is and how much wider the heap is spread (each thing's `heap` place is written for the old, smaller durrie at z -2.4).
 */
const BIG = 1.2;

/**
 * The things, in the order they are sorted. `size` is how tall it is made
 * (metres, its longest side), `heap` where it lies on the durrie, `yaw` how
 * it is turned. `side` is where it sits in its tub, left or right of middle.
 */
const THINGS = [
  { key: 'redshirt', colour: 'red', model: 'realtshirtred', size: 0.58, heap: [-0.7, -2.52], yaw: 10, side: -1, lie: true, word: 'shirt', say: { en: 'This is a red shirt. The red shirt goes in the red tub.', hi: 'यह लाल कमीज़ है। लाल कमीज़ लाल टब में जाती है।' } },
  { key: 'bluebucket', colour: 'blue', model: 'realbucket', size: 0.32, heap: [0.15, -2.65], yaw: 0, side: -1, say: { en: 'This is a blue bucket. The blue bucket goes in the blue tub.', hi: 'यह नीली बाल्टी है। नीली बाल्टी नीले टब में जाती है।' } },
  { key: 'yellowtowel', colour: 'yellow', model: 'realtowelyellow', size: 0.36, heap: [0.62, -2.2], yaw: 15, side: -1, say: { en: 'This is a yellow towel. The yellow towel goes in the yellow tub.', hi: 'यह पीला तौलिया है। पीला तौलिया पीले टब में जाता है।' } },
  { key: 'redball', colour: 'red', model: 'realredball', size: 0.26, heap: [-0.2, -2.18], yaw: 0, side: 1, say: { en: 'This is a red ball. The red ball goes in the red tub.', hi: 'यह लाल गेंद है। लाल गेंद लाल टब में जाती है।' } },
  { key: 'bluetowel', colour: 'blue', model: 'realtowelblue', size: 0.36, heap: [-0.62, -2.12], yaw: -20, side: 1, say: { en: 'This is a blue towel. The blue towel goes in the blue tub.', hi: 'यह नीला तौलिया है। नीला तौलिया नीले टब में जाता है।' } },
  { key: 'yellowduck', colour: 'yellow', model: 'realrubberduck', size: 0.24, heap: [0.7, -2.62], yaw: 30, side: 1, say: { en: 'This is a yellow duck. The yellow duck goes in the yellow tub.', hi: 'यह पीली बत्तख है। पीली बत्तख पीले टब में जाती है।' } },
  { key: 'greenshirt', colour: 'green', model: 'realtshirtgreen', size: 0.58, heap: [-0.3, -2.75], yaw: -8, side: -1, lie: true, say: { en: 'Here comes a green tub! This is a green shirt. The green shirt goes in the green tub.', hi: 'यह आया हरा टब! यह हरी कमीज़ है। हरी कमीज़ हरे टब में जाती है।' } },
  { key: 'greenmug', colour: 'green', model: 'realmuggreen', size: 0.2, heap: [0.25, -2.2], yaw: 40, side: 1, say: { en: 'This is a green mug. The green mug goes in the green tub.', hi: 'यह हरा मग है। हरा मग हरे टब में जाता है।' } },
];

/**
 * When it happens, in seconds from the start of its step: the thing hops
 * where it lies as it is named, then jumps to its tub as the voice says
 * "goes in". On the green step the tub slides in first.
 */
const BEAT = { hop: 0.4, jump: 2.5, tubIn: [0.3, 1.5], greenHop: 2.4, greenJump: 4.6 };

const HELLO = { say: { en: 'Hello kids! Today we will sort things by colour. Look at the tubs: red, blue and yellow.', hi: 'नमस्ते बच्चो! आज हम चीज़ों को रंग से छाँटेंगे। ये टब देखो: लाल, नीला और पीला।' } };
const BYE = { say: { en: 'All sorted! Red with red, blue with blue, yellow with yellow, green with green. Well done, kids!', hi: 'सब छँट गया! लाल के साथ लाल, नीले के साथ नीला, पीले के साथ पीला, हरे के साथ हरा। शाबाश बच्चो!' } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, thing: 7500, green: 9500, bye: 10000 };

/* ------------------------------------------------------ the things -- */

/** How big a thing is made, and how it is turned when it lies on the durrie. */
function fit(thing) {
  const box = library[need(thing.model)];
  const longest = Math.max(box.width, box.height, box.depth);
  const s = (thing.size * BIG) / longest;
  // A shirt on its hanger lies flat on the durrie, as folded washing does, and stands up in the tub.
  return { s, high: box.height * s, deep: box.depth * s };
}

/** Where it lies in the heap: [x, y, z], and its pose there. */
function heapPlace(thing) {
  const { deep } = fit(thing);
  const x = round(thing.heap[0] * BIG), z = round(RUG.z + (thing.heap[1] + 2.4) * BIG);
  if (thing.lie) return { where: [x, round(deep / 2 + 0.01), z], pose: { yaw: thing.yaw, pitch: -90, roll: 0 } };
  return { where: [x, 0.012, z], pose: { yaw: thing.yaw, pitch: 0, roll: 0 } };
}

/** Where it sits in its tub: low enough to be in it, high enough that most of it shows over the rim. */
function tubPlace(thing) {
  const { high } = fit(thing);
  const y = Math.max(0.05, RIM - high * 0.4);
  return { where: [round(TUBS[thing.colour] + thing.side * 0.13), round(y), TUB.z], pose: { yaw: thing.yaw, pitch: 0, roll: 0 } };
}

/** A model at a place and pose, still. */
function still(id, thing, place) {
  const { s } = fit(thing);
  return {
    id, model: need(thing.model), contact: false,
    position: at(...place.where), rotation: `${n3(place.pose.pitch)} ${n3(place.pose.yaw)} ${n3(place.pose.roll)}`,
    scale: at(s, s, s),
  };
}

/** A model that hops where it lies at `hop`, then jumps into its tub at `jump`. */
function mover(id, thing, hop, jump) {
  const { s } = fit(thing);
  const from = heapPlace(thing), to = tubPlace(thing);
  const p = (t, place, more = {}) => ({ t: round(t), at: place.where, ...place.pose, stop: true, ...more });
  return {
    id, model: need(thing.model), contact: false,
    position: at(...from.where), scale: at(s, s, s),
    perform: {
      path: [
        p(0, from), p(hop, from, { arc: 0.22 }), p(hop + 0.5, from),
        p(jump, from, { arc: 0.85 }), p(jump + 0.9, to),
      ],
    },
  };
}

/* ------------------------------------------------------ the steps -- */

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

const rugBox = library[need('realjutemat')];
const rug = { id: 'durrie', model: 'realjutemat', contact: false, position: at(0, 0, RUG.z), scale: at(round(RUG.wide / rugBox.width), 1, round(RUG.deep / rugBox.depth)) };
objects.push(rug);

const tub = (colour) => ({ id: `tub${colour}`, model: tubModel(colour), contact: false, position: at(TUBS[colour], 0, TUB.z), scale: at(tubScale, tubScale, tubScale) });
const tubs = ['red', 'blue', 'yellow', 'green'].map(tub);
objects.push(...tubs);
const firstTubs = tubs.slice(0, 3).map((one) => one.id);

// The green tub slides in from the right along the landing on its own step.
const greenIn = {
  ...tub('green'), id: 'tubgreenIn',
  perform: { path: [
    { t: 0, at: [4.2, 0, TUB.z], yaw: 0, stop: true }, { t: BEAT.tubIn[0], at: [4.2, 0, TUB.z], yaw: 0, stop: true },
    { t: BEAT.tubIn[1], at: [TUBS.green, 0, TUB.z], yaw: 0, stop: true },
  ] },
};
objects.push(greenIn);

const heaped = THINGS.map((thing) => still(`heap${thing.key}`, thing, heapPlace(thing)));
const sorted = THINGS.map((thing) => still(`in${thing.key}`, thing, tubPlace(thing)));
objects.push(...heaped, ...sorted);

// "Hello kids!": the title over the tubs, the whole heap on the durrie, and three tubs.
const title = sign('Title', 'SORTING', 'रंग से छाँटो', INK.title);
objects.push(...title);
step(HELLO.say, LENGTH.hello, { show: [...ids(title), rug.id, ...firstTubs, ...ids(heaped)] });

const signed = new Map();
THINGS.forEach((thing, i) => {
  const colour = thing.colour;
  if (!signed.has(colour)) {
    const made = sign(colour[0].toUpperCase() + colour.slice(1), colour.toUpperCase(), HINDI[colour], INK[colour]);
    objects.push(...made);
    signed.set(colour, ids(made));
  }
  const green = thing.key === 'greenshirt';
  const move = mover(`move${thing.key}`, thing, green ? BEAT.greenHop : BEAT.hop, green ? BEAT.greenJump : BEAT.jump);
  objects.push(move);

  const waiting = THINGS.slice(i + 1).map((one) => `heap${one.key}`);
  const done = THINGS.slice(0, i).map((one) => `in${one.key}`);
  const greenTub = i < 6 ? [] : green ? [greenIn.id] : ['tubgreen'];
  step(thing.say, green ? LENGTH.green : LENGTH.thing, {
    show: [...signed.get(colour), rug.id, ...firstTubs, ...greenTub, ...waiting, ...done, move.id],
  });
});

// "All sorted!": four tubs, each with its two things in it, the durrie empty.
const allDone = sign('Done', 'ALL SORTED', 'सब छँट गया', INK.title);
objects.push(...allDone);
step(BYE.say, LENGTH.bye, { show: [...ids(allDone), rug.id, ...ids(tubs), ...ids(sorted)] });

/** The checker allows a place four different models; this ghat has more, and the lesson its own things. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 170,
  distinctProps: 16,
  why:
    'A dhobi ghat is known by what stands round it: the river with a boat, wash lines, a rope cot, the donkey, and the houses of the town on the far bank and round the landing (no lawn, no hills). ' +
    'The lesson places every thing three times over (lying in the heap, jumping, sitting in its tub), and the checker counts them all; a step shows each thing once. ' +
    'The heaviest are the two towels (5,000 triangles each) and the two shirts (4,200 each).',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Sorting by colour, at a dhobi ghat on a river bank. "Hello kids!" first, under SORTING, over a heap of eight mixed things on a durrie and three plastic tubs, red, blue and yellow. ' +
    'Then one thing per step: it is named ("This is a red shirt."), hops where it lies, and jumps into the tub of its colour ("The red shirt goes in the red tub."). ' +
    'Red shirt, blue bucket, yellow towel, red ball, blue towel, yellow duck; then a green tub slides in for the green shirt and the green mug. The last step shows all four tubs with their things: "All sorted!". ' +
    'Covers the sheet\'s Nursery Maths "Sorting by colour". When each thing moves is written in tools/build/sortcolour.js (`BEAT`), to the pace of the voice: change it there. Words, layout and the place all come from that tool.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
