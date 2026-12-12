#!/usr/bin/env node
/**
 * Lay the "parts of a house" lesson out in the home yard.
 *
 *   node tools/build/houseparts.js     rewrites app/lessons/evs-lkg-house-parts.json
 *
 * The child sits in the yard of a real house (app/stages/homeyard.json) and
 * the house itself is the thing being taught: "Hello kids! This is a
 * house…", then ONE part of it at a time. The house never changes; what
 * changes is where the red arrows and rings point (the walls, the roof, the
 * door, the windows, the steps) and the name in the air over the roof.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Steps 2
 * to 6 say exactly what the lesson has always said, in the same order, so the
 * clips recorded for them (evs-lkg-house-parts-s02.mp3 …) still belong to
 * them. Step 1 is the old first line with "Hello kids!" before it, so it is
 * recorded again. Marathi and Odia come from raw/translations/, as they do
 * for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { HOME_COLOURS, homePlan } from '../../app/src/builders/home-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { arrow, ring, towardsChild } from '../lib/homeyard.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'evs-lkg-house-parts';
const plan = homePlan();
const { house } = plan;

/**
 * Where the parts of the house are, measured on the model itself: metres to
 * the right of the middle of its floor, up from the ground, and out towards
 * its front. (The front wall is 0.75 m in front of the middle; the porch
 * floor runs on to 2.1 m, and the step is in front of that.)
 */
const WALL = 0.75;
const PARTS = {
  // The front wall, between its left end and the left window; and the side wall on the right, half way along.
  wallFront: [-2.32, 1.15, WALL],
  wallSide: [2.58, 1.15, -0.5],
  roof: [1.45, 3.0, 1.2],
  door: [-0.02, 1.26, WALL],
  windowLeft: [-1.65, 1.66, WALL],
  windowRight: [1.55, 1.66, WALL],
  step: [-0.02, 0.2, 2.4],
};

/** A place on the house as a place in the yard: the house is turned, and stands where the plan says. */
const turn = (house.turn * Math.PI) / 180;
const inYard = ([x, y, z]) => [
  house.x + (x * Math.cos(turn) + z * Math.sin(turn)) * house.scale,
  y * house.scale,
  house.z + (-x * Math.sin(turn) + z * Math.cos(turn)) * house.scale,
];

/**
 * An arrow or a ring at a part of the house. It hangs `out` metres nearer
 * the child than the part, on the line from the child's eyes to it: 1.5 m
 * brings a sign on the front wall out in front of the posts of the porch,
 * still under the edge of the thatch. Its sizes are given as they should
 * look at the part itself.
 */
const OUT = 1.5;
const hung = ([x, y, z], [right, up], out) => towardsChild(inYard([x + right, y + up, z]), out);
/** An arrow with its tip `right` and `up` of the middle of the part (metres on the house), coming `from` a direction, `length` long. */
const pointAt = (id, part, [right, up], from, length, out = OUT) => {
  const { place, keep } = hung(PARTS[part], [right, up], out);
  return arrow(id, place, from, length * house.scale * keep);
};
/** A ring round the part, `wide` by `tall` (metres on the house). */
const ringRound = (id, part, wide, tall, out = OUT) => {
  const { place, keep } = hung(PARTS[part], [0, 0], out);
  return ring(id, place, wide * house.scale * keep, tall * house.scale * keep, 0.05);
};

/**
 * The steps, in the order the lesson has always had. `word` and `hindi` hang
 * in the air over the roof; `point` is what points at the part.
 */
const STEPS = [
  {
    id: 'house', word: 'HOUSE', hindi: 'घर', length: 8000,
    say: { en: 'Hello kids! This is a house. A house has many parts.', hi: 'नमस्ते बच्चो! यह एक घर है। घर के कई हिस्से होते हैं।' },
    point: [],
  },
  {
    id: 'walls', word: 'WALLS', hindi: 'दीवारें', length: 7000,
    say: { en: 'These are the walls. They hold the house up.', hi: 'ये दीवारें हैं। ये घर को खड़ा रखती हैं।' },
    // Two walls can be seen, the front one and the side one: an arrow in at each from outside the house.
    point: [
      pointAt('wallsArrowFront', 'wallFront', [0, 0], 180, 1.5),
      pointAt('wallsArrowSide', 'wallSide', [0, 0], 0, 1.5, 0.6),
    ],
  },
  {
    id: 'roof', word: 'ROOF', hindi: 'छत', length: 7000,
    say: { en: 'This is the roof. It keeps off the sun and the rain.', hi: 'यह छत है। यह हमें धूप और बारिश से बचाती है।' },
    // One big arrow down onto the thatch from the upper right, clear of the name.
    point: [pointAt('roofArrow', 'roof', [0, 0], 30, 1.9, 0.2)],
  },
  {
    id: 'door', word: 'DOOR', hindi: 'दरवाज़ा', length: 7000,
    say: { en: 'This is the door. We go in through it.', hi: 'यह दरवाज़ा है। हम इससे अंदर जाते हैं।' },
    // A ring round the door, and an arrow up to it from the lower left, over plain wall.
    point: [
      ringRound('doorRing', 'door', 1.6, 1.95),
      pointAt('doorArrow', 'door', [-0.72, -0.5], 215, 1.2),
    ],
  },
  {
    id: 'window', word: 'WINDOW', hindi: 'खिड़की', length: 7500,
    say: { en: 'This is the window. It lets in air and light.', hi: 'यह खिड़की है। इससे हवा और रोशनी आती है।' },
    // The house has two windows, one each side of the door: a ring round each, and an arrow up to each from below.
    point: [
      ringRound('windowRingLeft', 'windowLeft', 1.15, 0.95),
      ringRound('windowRingRight', 'windowRight', 1.15, 0.95),
      pointAt('windowArrowLeft', 'windowLeft', [0, -0.52], 270, 0.9),
      pointAt('windowArrowRight', 'windowRight', [0, -0.52], 270, 0.9),
    ],
  },
  {
    id: 'steps', word: 'STEPS', hindi: 'सीढ़ियाँ', length: 7000,
    say: { en: 'And these are the steps.', hi: 'और ये सीढ़ियाँ हैं।' },
    // The step up to the porch: a low wide ring round it, and an arrow down to it from the left.
    point: [
      ringRound('stepsRing', 'step', 1.8, 0.44, 0.45),
      pointAt('stepsArrow', 'step', [-0.93, 0.06], 160, 1.2, 0.45),
    ],
  },
];

/**
 * The lesson places nothing but names and pointers: the house is part of the
 * yard. The yard needs ten models where the checker allows a place four:
 * see `why`.
 */
const BUDGET = {
  distinctProps: 10,
  why:
    'Ten models stand in the yard (the house, a neighbour\'s house, fence, mango tree, far mango tree, banana plant, hand pump, bucket, washing line, potted plant, marigold) where a place is allowed four: ' +
    'a yard is its house, its fence and what stands and grows in it, and with four it is a house on an empty floor. All of them together are under 3.8 MB.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
if (!library[house.model]) throw new Error(`${house.model} is not in the library`);

// The pointers are worked out from where the plan says the house is. If the place's file has since moved the house, they would point at air.
const yard = JSON.parse(await fs.readFile(path.join(ROOT, 'app/stages/homeyard.json'), 'utf8'));
const stood = yard.props.find((prop) => prop.model === house.model);
const planned = { position: at(house.x, 0, house.z), rotation: at(0, house.turn, 0), scale: at(house.scale, house.scale, house.scale) };
for (const [what, value] of Object.entries(planned)) {
  if (stood?.[what] !== value) throw new Error(`The house's ${what} is "${stood?.[what]}" in app/stages/homeyard.json but "${value}" in home-plan.js: make them agree`);
}
const font = await loadFont();
const tables = await loadTables();
// The name hangs over the middle of the house as the child sees it, which is a little right of straight ahead.
const sign = signs(font, { ...plan, stand: { ...plan.stand, x: 0.8 } });
const ids = (list) => list.map((made) => made.id);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

for (const each of STEPS) {
  const name = sign(cap(each.id), each.word, each.hindi, HOME_COLOURS[each.id]);
  objects.push(...name, ...each.point);
  step(each.say, each.length, { show: [...ids(name), ...ids(each.point)] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'homeyard',
  notes:
    'The parts of a house, taught on a real house: the child sits in its yard. "Hello kids! This is a house…" first, under HOUSE. ' +
    'Then one part at a time: red arrows and rings point at the walls, the roof, the door, the two windows and the step up to the porch, and the part\'s name hangs in the air over the roof in solid letters and in Hindi. ' +
    'The house is part of the place (app/stages/homeyard.json); the lesson itself places only the names and the pointers. ' +
    'The pointers on the front of the house hang a metre and a half in front of it, in the line from the child\'s seat, so that the posts of the porch are never in front of them. ' +
    'Steps 2 to 6 say what the lesson has always said, so their clips are the old ones; step 1 is the old line with "Hello kids!". ' +
    'Words and layout both come from tools/build/houseparts.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
