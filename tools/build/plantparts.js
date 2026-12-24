#!/usr/bin/env node
/**
 * Lay the "parts of a plant" lesson out in the garden with the cut bank.
 *
 *   node tools/build/plantparts.js     rewrites app/lessons/evs-ukg-plant-parts.json
 *
 * The place is the flower garden with a low grass bank in it, cut open on the
 * side that faces the child (app/stages/gardenbed.json). ONE plant stands on
 * the bank, a tomato plant, and it is the thing being taught: its stem,
 * leaves, flowers and fruit stand in the air against the sky, and its roots
 * hang in the earth of the cut below the ground line, where a child can see
 * them. The plant never changes. What changes is where the red arrow and the
 * red ring point (the roots, the stem, the leaves, the flower, the fruit),
 * and the name in the air over the plant.
 *
 * The plant is a real model (realtomatoplant). Two things are done to it so
 * that a child can see every part from their seat: its own roots, which are
 * brown and would be lost against the soil, are left off and drawn pale in
 * the earth (the `rootgrow` builder of the seed lesson, so the two lessons
 * show a root the same way); and its flowers, which at their true size are a
 * few centimetres across, are set on it again several times bigger
 * (realtomatoflower: the same flowers, out of the same download).
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Steps 2
 * to 7 say exactly what the lesson has always said, in the same order, so the
 * clips recorded for them (evs-ukg-plant-parts-s02.mp3 …) still belong to
 * them. Step 1 is the old first line with "Hello kids!" before it, so it is
 * recorded again. Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { bedPlan } from '../lib/garden.js';
import { arrow, ring, towardsChild } from '../lib/homeyard.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-plant-parts';
const plan = bedPlan();
const { bank } = plan;

/** The plant: which model, and how tall it stands on the bank, in metres (a tomato plant, bigger than life so that its parts can be seen). */
const PLANT = { model: 'realtomatoplant', tall: 1.62 };

/**
 * The roots, drawn in the earth under the stem: how deep the main root goes,
 * how thick it is at the top, how many side roots and how far they reach.
 */
const ROOTS = { deep: 0.9, thick: 0.1, side: 9, spread: 0.95, seed: 12, color: '#f3ead2' };

/**
 * The flowers set on the plant: which model, how wide one is (in metres),
 * and where each sits, as `PARTS` below gives a place. They sit where the
 * plant's own small flowers are.
 */
const FLOWERS = {
  model: 'realtomatoflower', wide: 0.4,
  at: [[0.11, 0.8, 0.07], [-0.07, 0.86, 0.05]],
  turn: [0, 70],
};

/**
 * Where the parts are, measured on the plant: right of the foot of the stem,
 * up from the ground line (the roots are below it) and out towards the child,
 * all as shares of the plant's height (so the plant can be made taller or
 * shorter and the arrows still find them).
 */
const PARTS = {
  roots: [0, -0.28, 0.04],
  stem: [0, 0.12, 0.04],
  leaf: [-0.19, 0.31, 0.04],
  leafHigh: [0.21, 0.55, 0.04],
  flower: [0.02, 0.92, 0.07],
  fruit: [0.115, 0.35, 0.1],
};

/**
 * The steps, in the order the lesson has always had. `word` and `hindi` hang
 * in the air over the plant. `rings` are the rings (which part, how wide and
 * how tall); `points` are the arrows (which part, how far right and up of its
 * middle the tip is, and the direction the arrow comes from: 0 from the
 * child's right, 180 from the left). Sizes are shares of the plant's height,
 * as in `PARTS`.
 */
const STEPS = [
  {
    id: 'plant', word: 'PLANT', hindi: 'पौधा', color: '#12863a', length: 10000, soil: true,
    say: {
      en: 'Hello kids! This is a plant. It grows in the soil. Let us look at its parts.',
      hi: 'नमस्ते बच्चो! यह एक पौधा है। यह मिट्टी में उगता है। चलो इसके हिस्से देखें।',
    },
  },
  {
    id: 'roots', word: 'ROOTS', hindi: 'जड़ें', color: '#8a4a12', length: 10500,
    rings: [['roots', 1.08, 0.62]],
    points: [['roots', [0.59, 0.05], 0]],
    say: {
      en: 'These are the roots. Roots grow under the soil. They drink water and hold the plant firm.',
      hi: 'ये जड़ें हैं। जड़ें मिट्टी के नीचे होती हैं। वे पानी पीती हैं और पौधे को पकड़े रखती हैं।',
    },
  },
  {
    id: 'stem', word: 'STEM', hindi: 'तना', color: '#1565c0', length: 10000,
    rings: [['stem', 0.2, 0.3]],
    points: [['stem', [0.13, 0], 0]],
    say: {
      en: 'This is the stem. The stem holds the plant up and carries water to the top.',
      hi: 'यह तना है। तना पौधे को सीधा खड़ा रखता है और पानी ऊपर पहुँचाता है।',
    },
  },
  {
    id: 'leaves', word: 'LEAVES', hindi: 'पत्तियाँ', color: '#12863a', length: 9000,
    rings: [['leaf', 0.37, 0.33], ['leafHigh', 0.3, 0.26]],
    points: [['leaf', [-0.215, 0], 180], ['leafHigh', [0.18, 0], 0]],
    say: {
      en: 'These are the leaves. Leaves make food for the plant from sunlight.',
      hi: 'ये पत्तियाँ हैं। पत्तियाँ धूप से पौधे का खाना बनाती हैं।',
    },
  },
  {
    id: 'flower', word: 'FLOWER', hindi: 'फूल', color: '#e8a400', length: 8000,
    rings: [['flower', 0.52, 0.36]],
    points: [['flower', [0.29, 0], 0]],
    say: { en: 'This is the flower. The flower turns into a fruit.', hi: 'यह फूल है। फूल से फल बनता है।' },
  },
  {
    id: 'fruit', word: 'FRUIT', hindi: 'फल', color: '#d81f26', length: 8000,
    rings: [['fruit', 0.31, 0.27]],
    points: [['fruit', [0.185, 0], 0]],
    say: { en: 'This is the fruit. Inside the fruit are the seeds.', hi: 'यह फल है। फल के अंदर बीज होते हैं।' },
  },
  {
    id: 'needs', word: 'WATER SUN AIR', hindi: 'पानी धूप हवा', color: '#1565c0', length: 9000,
    say: { en: 'A plant needs water, sunlight and air to grow.', hi: 'पौधे को बढ़ने के लिए पानी, धूप और हवा चाहिए।' },
  },
];

/**
 * The pair of small cards on the earth that names it in the first step
 * ("It grows in the soil"): the Hindi word and, under it, the English.
 * `right` is metres from the middle of the bank; `y` is the height of the
 * Hindi card's foot.
 */
const SOIL = { hi: 'मिट्टी', en: 'SOIL', right: 1.5, y: 0.56, hiTall: 0.4, enTall: 0.3, gap: 0.05, colour: '#fff3b0' };

/** How long an arrow is, how thick a ring is, and how far in front of the part they hang (on the line from the child's eyes to it). */
const ARROW = 0.48;
const RING = 0.045;
const OUT = 0.35;

/** The checker counts everything placed, twice over for the sun shadows; the garden needs more than four models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 190,
  distinctProps: 9,
  why:
    'One plant, its drawn roots and two flowers are placed, with the arrows and rings of five steps; the checker counts them all at once, and twice over because the garden has sun shadows. ' +
    'Nine models stand in the garden (sunflowers, daisies, yellow flowers, park bench, mango tree, far mango tree, boulder, fern, lotus, bulrush, fence) where a place is allowed four: ' +
    'it is the garden of the insects lesson with the bank of earth in place of the stump, and a garden with four things in it is a lawn. The bank and the roots are drawn by builders and download nothing.',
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

/** The foot of the stem: on the ground line, at the very edge of the cut, so that the roots in the earth hang straight under it. */
const foot = [bank.x, bank.high, bank.z + plan.proud];
/** A place on the plant (shares of its height) as a place in the garden. */
const K = PLANT.tall;
const inGarden = ([right, up, out]) => [foot[0] + right * K, foot[1] + up * K, foot[2] + out * K];

/** An arrow whose tip is `right` and `up` of the middle of the part, coming `from` a direction. */
const pointAt = (id, part, [right, up], from) => {
  const [x, y, z] = PARTS[part];
  const { place, keep } = towardsChild(inGarden([x + right, y + up, z]), OUT);
  return arrow(id, place, from, ARROW * keep);
};
/** A ring round the part, `wide` by `tall` metres. */
const ringRound = (id, part, wide, tall) => {
  const { place, keep } = towardsChild(inGarden(PARTS[part]), OUT);
  return ring(id, place, wide * K * keep, tall * K * keep, RING);
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// The plant: there from the first step to the last, and it does not move.
const whole = [];
{
  const size = measured(PLANT.model);
  const grown = Number(n3(PLANT.tall / size.height));
  whole.push({
    id: 'plant', model: PLANT.model, contact: false,
    // The model's stem stands a little in front of its own middle; the roots hang from the stem, not from the middle.
    position: at(foot[0], foot[1] - 0.01, foot[2] - 0.04 * grown),
    scale: at(grown, grown, grown),
    arrive: 'pop',
  });
  const { model, wide, turn, ...rest } = FLOWERS;
  const bloom = Number(n3(wide / measured(model).width));
  rest.at.forEach((spot, i) => {
    whole.push({
      id: `flower${i + 1}`, model, contact: false,
      position: at(...inGarden(spot)),
      rotation: `0 ${turn[i]} 0`,
      scale: at(bloom, bloom, bloom),
      arrive: 'pop',
    });
  });
  const { deep, thick, side, spread, seed, color } = ROOTS;
  whole.push({
    id: 'roots', build: 'rootgrow', contact: false,
    params: { deep, thick, side, spread, seed, color },
    position: at(foot[0], foot[1] - 0.005, foot[2]),
    arrive: 'pop',
  });
  objects.push(...whole);
}

for (const each of STEPS) {
  const name = sign(each.id[0].toUpperCase() + each.id.slice(1), each.word, each.hindi, each.color);
  const pointers = [
    ...(each.rings ?? []).map(([part, wide, tall], i) => ringRound(`${each.id}Ring${i + 1}`, part, wide, tall)),
    ...(each.points ?? []).map(([part, offset, from], i) => pointAt(`${each.id}Arrow${i + 1}`, part, offset, from)),
  ];
  const cards = [];
  if (each.soil) {
    const card = (id, char, height, y) => ({
      id, build: 'glyph', contact: false, castShadow: false,
      params: { char, height, card: SOIL.colour },
      position: at(bank.x + SOIL.right, y, bank.z + 0.02),
      arrive: 'pop',
    });
    cards.push(card('soilHindi', SOIL.hi, SOIL.hiTall, SOIL.y), card('soilEnglish', SOIL.en, SOIL.enTall, SOIL.y - SOIL.gap - SOIL.enTall));
  }
  objects.push(...name, ...pointers, ...cards);
  step(each.say, each.length, { show: ids([...whole, ...name, ...pointers, ...cards]) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'gardenbed',
  next: 'evs-ukg-germination',
  notes:
    'The parts of a plant, in the flower garden. A low grass bank is cut open towards the child, so they see the earth inside it; the top edge of the cut is the ground line. ' +
    'ONE tomato plant stands on the bank from the first step to the last: its stem, leaves, flowers and fruit in the air, its roots in the earth of the cut where they can be seen. ' +
    '"Hello kids! This is a plant…" first, with the earth named on a pair of cards (मिट्टी / SOIL). Then one part at a time: a red ring goes round it, a red arrow points at it, and its name hangs over the plant ' +
    '(roots, stem, leaves, flower, fruit). The last step is the whole plant again, with what it needs to grow. ' +
    'The plant is a real model; its roots are drawn pale in the earth (the model\'s own are brown and are lost against the soil), and its flowers are set on it again several times bigger, so that both can be seen from the seat. ' +
    'Steps 2 to 7 keep the old sentences word for word; step 1 is the old first line with "Hello kids!" before it. Words and layout both come from tools/build/plantparts.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
