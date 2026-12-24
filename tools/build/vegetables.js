#!/usr/bin/env node
/**
 * Lay the vegetable lesson out on the vegetable farm.
 *
 *   npm run content:vegetables     rewrites app/lessons/eng-nur-vegetables.json
 *
 * The lesson is a farmer showing what the farm grows, one vegetable at a
 * time: "Hello kids!", then ONE vegetable on a hay bale, alone, with its name
 * in the air over it, and the voice says what it is and one thing about it.
 * Ten vegetables, eleven steps. There is no board: the place is a real farm
 * (app/stages/vegfarm.json), and the vegetable is the thing to look at.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each
 * vegetable that is named. Marathi and Odia come from raw/translations/, as
 * they do for every lesson. A clip is named after its step
 * (eng-nur-vegetables-s07.mp3), so adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { VEG_COLOURS, farmPlan } from '../../app/src/builders/veg-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3, shelfThing } from '../lib/shelf.js';

/**
 * The ten vegetables, in the order the lesson says them: the ones on every
 * child's plate first. The colour of each name is in veg-plan.js.
 *
 * `say` is the line the voice speaks while the vegetable is the one thing on
 * the bale: its name, then one thing about it that the child can SEE in the
 * vegetable in front of them (its colour, its shape, its leaves).
 *
 * `size` is how long the vegetable's longest side is on the bale, in metres.
 * All ten are far bigger than life, or a tomato could not be seen from a
 * school bench, but the pumpkin is still the biggest and round, and the
 * carrot is long, so "big" and "long" are true of what the child sees when
 * the voice says them.
 *
 * `tilt` tips a vegetable that lies flat up to face the child.
 */
const VEGETABLES = [
  {
    id: 'carrot', model: 'realcarrot2', word: 'CARROT', hindi: 'गाजर', size: 1.75,
    say: { en: 'This is a carrot. The carrot is long and orange.', hi: 'यह गाजर है। गाजर लंबी और नारंगी होती है।' },
  },
  {
    id: 'potato', model: 'realpotato', word: 'POTATO', hindi: 'आलू', size: 1.05,
    say: { en: 'This is a potato. The potato is brown.', hi: 'यह आलू है। आलू भूरा होता है।' },
  },
  {
    id: 'tomato', model: 'realtomato2', word: 'TOMATO', hindi: 'टमाटर', size: 1.3,
    say: { en: 'This is a tomato. The tomato is red.', hi: 'यह टमाटर है। टमाटर लाल होता है।' },
  },
  {
    id: 'onion', model: 'realredonion', word: 'ONION', hindi: 'प्याज़', size: 1.25,
    say: { en: 'This is an onion. The onion is round.', hi: 'यह प्याज़ है। प्याज़ गोल होता है।' },
  },
  {
    id: 'cabbage', model: 'realcabbage', word: 'CABBAGE', hindi: 'पत्तागोभी', size: 1.3,
    say: { en: 'This is a cabbage. The cabbage has many leaves.', hi: 'यह पत्तागोभी है। पत्तागोभी में बहुत सारे पत्ते होते हैं।' },
  },
  {
    id: 'cauliflower', model: 'realcauliflower7', word: 'CAULIFLOWER', hindi: 'फूलगोभी', size: 1.55,
    // It lies back with its head towards the child and its back is a wall of leaves: turned
    // right round it reads as a cabbage for half of every turn. It rocks from side to side
    // instead, and the white head never leaves the child.
    turn: { period: 9, swing: 32 },
    say: { en: 'This is a cauliflower. The cauliflower is white.', hi: 'यह फूलगोभी है। फूलगोभी सफ़ेद होती है।' },
  },
  {
    id: 'brinjal', model: 'realbrinjal2', word: 'BRINJAL', hindi: 'बैंगन', size: 1.65,
    say: { en: 'This is a brinjal. The brinjal is purple.', hi: 'यह बैंगन है। बैंगन बैंगनी होता है।' },
  },
  {
    id: 'pumpkin', model: 'realpumpkin', word: 'PUMPKIN', hindi: 'कद्दू', size: 1.8,
    say: { en: 'This is a pumpkin. The pumpkin is big and round.', hi: 'यह कद्दू है। कद्दू बड़ा और गोल होता है।' },
  },
  {
    id: 'capsicum', model: 'realcapsicumlight', word: 'CAPSICUM', hindi: 'शिमला मिर्च', size: 1.15,
    say: { en: 'This is a capsicum. The capsicum is green.', hi: 'यह शिमला मिर्च है। शिमला मिर्च हरी होती है।' },
  },
  {
    id: 'corn', model: 'realcorncob', word: 'CORN', hindi: 'भुट्टा', size: 1.8,
    say: { en: 'This is corn. The corn is yellow.', hi: 'यह भुट्टा है। भुट्टा पीला होता है।' },
  },
];

/**
 * The step that says hello: the lesson's title in the air, and a basket of
 * picked vegetables on the bale under it. The basket is the farm's own
 * basket with six of the lesson's own vegetables heaped in it (the light
 * ones: the capsicum is a heavy model and waits for its own step), so what the
 * child is about to be shown one by one is first seen together.
 *
 * `in` is where a vegetable sits in the heap: metres right of the basket's
 * middle, above its rim, and towards the child; `lean` tips it over.
 */
const HELLO = {
  word: 'VEGETABLES', hindi: 'सब्ज़ियाँ',
  basket: { model: 'realbasketlight', wide: 1.5 },
  heap: [
    { id: 'Cabbage', model: 'realcabbage', size: 0.8, in: [0.04, -0.2, -0.14] },
    { id: 'Pumpkin', model: 'realpumpkin', size: 0.66, in: [-0.4, -0.16, 0.1] },
    { id: 'Brinjal', model: 'realbrinjal2', size: 0.9, in: [0.46, -0.3, -0.12], lean: -22 },
    { id: 'Carrot', model: 'realcarrot2', size: 1.0, in: [-0.36, -0.28, -0.3], lean: 24 },
    { id: 'Tomato', model: 'realtomato2', size: 0.46, in: [0.32, -0.02, 0.26] },
    { id: 'Onion', model: 'realredonion', size: 0.46, in: [-0.08, -0.06, 0.36] },
  ],
  say: { en: 'Hello kids! Today we will learn the names of vegetables.', hi: 'नमस्ते बच्चो! आज हम सब्ज़ियों के नाम सीखेंगे।' },
};

/** Seconds a vegetable takes to turn once round on the bale: slow enough to look at, quick enough that a step shows its back. */
const TURN = 12;

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, vegetable: 7500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places ten vegetables and a basket of
 * six more, and shows one. The farm also needs six models where the checker
 * allows a place four: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 6,
  why:
    'All ten vegetables and the basket are placed, but a step shows one of them; the checker counts them all at once, and twice over because the farm has sun shadows. ' +
    'Six models stand on the farm (hay bale, barn, tractor, scarecrow, vegetable rack, wheelbarrow) where a place is allowed four: a farm that is only a field is an empty field, ' +
    'and the fields themselves are drawn by a builder and download nothing. The six together are under 3.5 MB.',
};

const plan = farmPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * A name in the air over the bale: the word in solid letters, and its Hindi
 * on a card under it. The letters are thick and solid; they drop in from
 * above and then bob a little in the air, as the letters on the letter beach do.
 */
function sign(key, word, hindi, color) {
  return [
    {
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: letterHeight(font, word, plan.word.most, plan.word.widest), depth: 0.24, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: at(plan.stand.x, plan.word.y, plan.word.z),
    },
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
      position: at(plan.stand.x, plan.hindi.y, plan.hindi.z),
      arrive: 'pop',
    },
  ];
}

/** How a thing comes to the bale: it drops from a little way up, so the eye is on the bale when it lands. */
const FALL = { how: 'fall', from: 1.6, duration: 0.8 };

const file = lessonFile('eng-nur-vegetables');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** One thing stood on the bale, `size` metres along its longest side and no deeper than the bale has room for. */
function onBale(id, thing) {
  const fit = { width: thing.size, height: thing.size, depth: plan.deep };
  const { ring, ...stood } = shelfThing(library, id, thing, plan.stand.x, plan.stand.top, plan.stand.z, fit);
  // Once it has landed it turns slowly, so the child sees all round it: this is 3D, and a vegetable has a back.
  return { ...stood, arrive: FALL, turn: thing.turn ?? TURN };
}

/** The basket on the bale with its heap of vegetables: several things that land as one. */
function basketful() {
  const basket = library[HELLO.basket.model];
  const grown = HELLO.basket.wide / basket.width;
  const rim = plan.stand.top + basket.height * grown;
  const things = [{
    id: 'basket', model: HELLO.basket.model, arrive: FALL,
    position: at(plan.stand.x, plan.stand.top, plan.stand.z), scale: at(grown, grown, grown),
  }];
  for (const veg of HELLO.heap) {
    const size = library[veg.model];
    if (!size) throw new Error(`${veg.model} is not in the library`);
    const k = Number(n3(veg.size / Math.max(size.width, size.height, size.depth)));
    const [right, up, near] = veg.in;
    const thing = {
      id: `basket${veg.id}`, model: veg.model, arrive: FALL, contact: false,
      position: at(plan.stand.x + right, rim + up, plan.stand.z + near), scale: at(k, k, k),
    };
    if (veg.lean) thing.rotation = `0 0 ${veg.lean}`;
    things.push(thing);
  }
  return things;
}

const basket = basketful();
const objects = [...sign('Hello', HELLO.word, HELLO.hindi, VEG_COLOURS.hello), ...basket];
const { steps, add: step } = stepsFor('eng-nur-vegetables', tables, old);

// "Hello kids!": the title, and a basket of vegetables to say what the word means.
step(HELLO.say, LENGTH.hello, { show: ['wordHello', 'hindiHello', ...basket.map((thing) => thing.id)] });

for (const veg of VEGETABLES) {
  const name = cap(veg.id);
  objects.push(...sign(name, veg.word, veg.hindi, VEG_COLOURS[veg.id]));
  objects.push(onBale(veg.id, veg));

  // "This is a carrot. The carrot is long and orange.": the one vegetable, and its name over it.
  step(veg.say, LENGTH.vegetable, { show: [`word${name}`, `hindi${name}`, veg.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'vegfarm',
  notes:
    'Ten vegetables on the vegetable farm, one at a time, the way a farmer shows what the farm grows. ' +
    '"Hello kids!" first, over a basket of picked vegetables. Then each vegetable alone on a hay bale, with its name in the air over it in solid letters and in Hindi, ' +
    'while the voice names it and says one thing a child can see in it ("This is a tomato. The tomato is red."). ' +
    'All ten are far bigger than life so they can be seen from a bench, but the pumpkin is still the biggest. ' +
    'Words and layout both come from `npm run content:vegetables` (tools/build/vegetables.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
