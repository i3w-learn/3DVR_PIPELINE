#!/usr/bin/env node
/**
 * Lay the "a seed grows into a plant" lesson out in the garden with the cut bank.
 *
 *   node tools/build/germination.js     rewrites app/lessons/evs-ukg-germination.json
 *
 * The place is the flower garden with a low grass bank in it, cut open on the
 * side that faces the child (app/stages/gardenbed.json). The child looks at
 * the earth inside the bank, and the top edge of the cut is the ground line.
 * So what a seed does in the dark can be SEEN: ONE seed, in ONE place in the
 * earth, and step by step it grows. A root comes out and goes down; a shoot
 * climbs and breaks the ground bent over in a hook; two leaves open; and it
 * is a plant, with its roots spread in the earth under it.
 *
 * "Hello kids!" first, with the seed lying on the grass. Then the five stages
 * one at a time, each in the same place, with its name over it and an arrow
 * at what is new. The last step sets all five side by side along the bank,
 * seed to plant, under the word GERMINATION.
 *
 * The seed, the seedling and the plant are real models (a scanned bean, a
 * two-leaf sprout, a scanned young plant). The root and the pale stalk under
 * the ground are drawn by app/src/builders/sprouting.js: nothing to download
 * shows them.
 *
 * The six old sentences are kept word for word; only the greeting is new.
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { bedPlan } from '../lib/garden.js';
import { arrow } from '../lib/homeyard.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-germination';
const plan = bedPlan();
const { bank } = plan;

/**
 * The seed: a real bean, far bigger than life (a bean is two centimetres
 * long; this one is as long as a grown-up's two hands) so that it and its root
 * can be seen from where the child sits. `deep` is how far under the ground
 * line its middle lies; `tilt` leans it, as a seed lies that was dropped.
 */
const SEED = { model: 'realbeanseed', long: 0.42, deep: 0.42, tilt: -18 };

/** What grows from it and how big: the two-leaf seedling and the grown plant, in metres from the ground line to the top. */
const SEEDLING = { model: 'realsprout', tall: 0.85 };
const PLANT = { model: 'realyoungplant', tall: 1.6 };

/** The colours of the root, and of the stalk in the dark of the earth and in the light. */
const ROOT_COLOUR = '#f3ead2';
const STALK = { foot: '#efe8c6', top: '#a8cc63' };

/**
 * The five stages. `root` is the root (how deep it goes from the seed, how
 * thick, how many side roots and how far they reach); `shoot` is how far the
 * stalk stands above the ground line (and `hook`: it ends bent over); `point`
 * is where the arrow points, in metres right of the seed and up from the
 * ground line, and the direction it comes from. Each `say` is the old sentence.
 */
const STAGES = [
  {
    id: 'seed', word: 'SEED', hindi: 'बीज', color: '#8a4a12', length: 9000,
    point: { right: 0.3, up: -SEED.deep, from: 0 },
    say: { en: 'This is a seed. We sow it in the soil and give it water.', hi: 'यह बीज है। हम इसे मिट्टी में बोते हैं और पानी देते हैं।' },
  },
  {
    id: 'root', word: 'ROOT', hindi: 'जड़', color: '#c2185b', length: 9500, swollen: 1.12,
    root: { deep: 0.42, thick: 0.06 },
    point: { right: 0.1, up: -SEED.deep - 0.34, from: 0 },
    say: { en: 'The seed drinks water and swells. A tiny root comes out and grows down.', hi: 'बीज पानी पीकर फूलता है। उसमें से एक छोटी जड़ नीचे की ओर निकलती है।' },
  },
  {
    id: 'shoot', word: 'SHOOT', hindi: 'अंकुर', color: '#e8590c', length: 9000, swollen: 1.12,
    root: { deep: 0.5, thick: 0.065, side: 2, spread: 0.26 },
    shoot: { above: 0.3, thick: 0.06, taper: 0.8, hook: true },
    point: { right: 0.24, up: 0.22, from: 0 },
    say: { en: 'Now a shoot grows upward and peeps out of the soil.', hi: 'अब एक अंकुर ऊपर की ओर बढ़ता है और मिट्टी से बाहर झाँकता है।' },
  },
  {
    id: 'seedling', word: 'SEEDLING', hindi: 'नन्हा पौधा', color: '#1565c0', length: 9000, swollen: 1.05,
    root: { deep: 0.62, thick: 0.07, side: 4, spread: 0.42 },
    shoot: { above: 0.04, thick: 0.055, taper: 0.55 },
    grown: SEEDLING,
    point: { right: 0.44, up: SEEDLING.tall - 0.08, from: 0 },
    say: { en: 'Two little leaves open on the shoot. This is a seedling.', hi: 'अंकुर में दो नन्ही पत्तियाँ खुलती हैं। यह नन्हा पौधा है।' },
  },
  {
    id: 'plant', word: 'PLANT', hindi: 'पौधा', color: '#12863a', length: 9000,
    // The seed has given all it had and is gone: the roots hang from the foot of the stem.
    noSeed: true,
    root: { deep: 0.9, thick: 0.1, side: 8, spread: 0.95, fromGround: true },
    grown: PLANT,
    say: { en: 'With sunlight and water, it grows into a big plant.', hi: 'धूप और पानी पाकर यह बड़ा पौधा बन जाता है।' },
  },
];

/** The step that says hello: the title, and the seed lying on the grass of the bank. */
const HELLO = {
  word: 'SEED TO PLANT', hindi: 'बीज से पौधा', color: '#c2185b', length: 8000,
  say: { en: 'Hello kids! Let us see how a seed grows into a plant.', hi: 'नमस्ते बच्चो! चलो देखें, बीज से पौधा कैसे बनता है।' },
};

/**
 * The last step: all five side by side along the bank, seed to plant. `right`
 * is where each stands, in metres from the middle of the bank (the plant is
 * wide, so it has more room); `shrink` is how much smaller the plant is here
 * than when it stood alone, so that the row fits the bank.
 */
const ALL = {
  word: 'GERMINATION', hindi: 'अंकुरण', color: '#7b2fb5', length: 9500,
  right: [-1.85, -1.22, -0.58, 0.14, 1.36], shrink: 0.66,
  say: { en: 'A seed growing into a plant is called germination. Try sowing a seed yourself!', hi: 'बीज से पौधा बनने को अंकुरण कहते हैं। तुम भी एक बीज बोकर देखो!' },
};

/** How long an arrow is. */
const ARROW = 0.5;

/** The checker counts everything placed, twice over for the sun shadows; the garden needs more than four models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 190,
  distinctProps: 9,
  why:
    'One seed is placed at each of its five stages and then all five again side by side for the last step, but a step shows one stage (the last shows five); the checker counts them all at once, and twice over because the garden has sun shadows. ' +
    'Nine models stand in the garden (sunflowers, daisies, yellow flowers, park bench, mango tree, far mango tree, boulder, fern, lotus, bulrush, fence) where a place is allowed four: ' +
    'it is the garden of the insects lesson with the bank of earth in place of the stump, and a garden with four things in it is a lawn. The bank, the roots and the stalks are drawn by builders and download nothing.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan);
const ids = (things) => things.map((one) => one.id);

const measured = (model) => {
  if (!library[model]) throw new Error(`${model} is not in the library`);
  return library[model];
};

/** The seed, `scale` times its usual size, with its middle `deep` under the ground line, `right` metres from the middle of the bank. */
function seedAt(id, right, scale = 1, deep = SEED.deep) {
  const size = measured(SEED.model);
  const grown = (SEED.long / size.width) * scale;
  const high = size.height * grown;
  return {
    seed: {
      id, model: SEED.model, contact: false,
      position: at(bank.x + right, bank.high - deep - high / 2, bank.z + plan.proud + 0.02),
      rotation: `0 0 ${SEED.tilt}`,
      scale: at(grown, grown, grown),
      arrive: 'pop',
    },
    // Where the root leaves it and where the stalk does, as heights over the lane.
    foot: bank.high - deep - high * 0.3,
    head: bank.high - deep + high * 0.3,
  };
}

/**
 * One stage of the seed's growing, `right` metres from the middle of the
 * bank, every id beginning `key`. `shrink` makes the grown plant and its
 * roots that much smaller, for the row of five.
 */
function stage(key, each, right, shrink = 1) {
  const made = [];
  const x = bank.x + right;
  const z = bank.z + plan.proud;
  let foot = bank.high;
  let head = bank.high;
  if (!each.noSeed) {
    const { seed, foot: f, head: h } = seedAt(`${key}Seed`, right, each.swollen ?? 1);
    made.push(seed);
    foot = f;
    head = h;
  }
  if (each.root) {
    const { fromGround, deep, thick, spread, ...params } = each.root;
    const sized = { deep: Number(n3(deep * shrink)), thick: Number(n3(thick * shrink)) };
    if (spread) sized.spread = Number(n3(spread * shrink));
    made.push({
      id: `${key}Root`, build: 'rootgrow', contact: false,
      params: { ...sized, ...params, color: ROOT_COLOUR, seed: 3 + made.length + Math.round(Math.abs(right) * 10) },
      position: at(x, fromGround ? bank.high - 0.01 : foot, z),
      arrive: 'pop',
    });
  }
  if (each.shoot) {
    made.push({
      id: `${key}Stalk`, build: 'shootgrow', contact: false,
      params: { tall: Number(n3(bank.high + each.shoot.above - head)), thick: each.shoot.thick, taper: each.shoot.taper, hook: Boolean(each.shoot.hook), color: STALK.foot, top: STALK.top },
      position: at(x + 0.02, head - 0.02, z),
      arrive: 'pop',
    });
  }
  if (each.grown) {
    const size = measured(each.grown.model);
    const grown = Number(n3((each.grown.tall * shrink) / size.height));
    made.push({
      id: `${key}Grown`, model: each.grown.model, contact: false,
      position: at(x + (each.shoot ? 0.02 : 0), bank.high - 0.005, bank.z - plan.behind),
      scale: at(grown, grown, grown),
      arrive: 'pop',
    });
  }
  return made;
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids! Let us see how a seed grows into a plant.": the title, and the seed lying on the grass.
{
  const title = sign('Hello', HELLO.word, HELLO.hindi, HELLO.color);
  const size = measured(SEED.model);
  const grown = (SEED.long * 1.5) / size.width;
  const seed = {
    id: 'helloSeed', model: SEED.model,
    position: at(bank.x, bank.high, bank.z - 0.35),
    rotation: `0 0 ${SEED.tilt}`,
    scale: at(grown, grown, grown),
    arrive: 'pop',
  };
  objects.push(...title, seed);
  step(HELLO.say, HELLO.length, { show: ids([...title, seed]) });
}

// The five stages, one at a time and all in the same place.
for (const each of STAGES) {
  const name = sign(each.id[0].toUpperCase() + each.id.slice(1), each.word, each.hindi, each.color);
  const things = stage(each.id, each, 0);
  const pointer = each.point
    ? [arrow(`${each.id}Arrow`, [bank.x + each.point.right, bank.high + each.point.up, bank.z + plan.proud + 0.08], each.point.from, ARROW)]
    : [];
  objects.push(...name, ...things, ...pointer);
  step(each.say, each.length, { show: ids([...name, ...things, ...pointer]) });
}

// "A seed growing into a plant is called germination.": all five side by side, seed to plant.
{
  const name = sign('All', ALL.word, ALL.hindi, ALL.color);
  const row = STAGES.flatMap((each, i) => stage(`all${i + 1}`, each, ALL.right[i], each.id === 'plant' ? ALL.shrink : 1));
  objects.push(...name, ...row);
  step(ALL.say, ALL.length, { show: ids([...name, ...row]) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'gardenbed',
  next: 'evs-ukg-flowers',
  notes:
    'How a seed grows into a plant, in the flower garden. A low grass bank is cut open towards the child, so they see the earth inside it; the top edge of the cut is the ground line. ' +
    '"Hello kids!" first, with a seed lying on the grass. Then ONE seed in ONE place in the earth, and step by step it grows: the seed, then a root coming out of it and going down, ' +
    'then a shoot climbing and breaking the ground bent over in a hook, then two leaves open on it (a seedling), then a plant with its roots spread in the earth under it. ' +
    'Each stage has its name over it and a red arrow at what is new. The last step sets all five side by side along the bank, seed to plant, under GERMINATION. ' +
    'The seed, the seedling and the plant are real models, far bigger than life so that a seed can be seen; the root and the pale stalk under the ground are drawn (app/src/builders/sprouting.js). ' +
    'It was a `sequence` lesson with five drawn blocks of soil in a row on a table; it is `identify` now because each stage is several things shown together. ' +
    'The six old sentences are kept word for word. Words and layout both come from tools/build/germination.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
