#!/usr/bin/env node
/**
 * Lay the flowers lesson out in the garden with the low wooden platform.
 *
 *   node tools/build/flowers.js     rewrites app/lessons/evs-ukg-flowers.json
 *
 * The place is the flower garden, with a low platform of pale wood in front
 * of the child (app/stages/gardenstand.json). "Hello kids!" first, over all
 * six flowers in a row. Then ONE flower at a time, alone on the platform:
 * growing in a clay pot, far bigger than life so that its head is as big as
 * the child's own, with its name in the air over it in solid letters and in
 * Hindi. The lotus does not grow in a pot: it floats in a wide clay bowl of
 * water, because the sentence is "The lotus grows in water". The last step
 * is the row again: "Flowers look best on the plant."
 *
 * Every flower is a real model. Five were in the library; the marigold is
 * new (realgenda, built by tools/build/marigold.py, because no free model
 * shows the genda of a garland) and takes the place of a drawn stand-in.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Steps 2
 * to 8 say exactly what the lesson has always said, in the same order, so the
 * clips recorded for them (evs-ukg-flowers-s02.mp3 …) still belong to them.
 * Step 1 is the old first line with "Hello kids!" before it, so it is
 * recorded again. Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { standPlan } from '../lib/garden.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-flowers';
const plan = standPlan();
const { stand } = plan;

/**
 * The clay pot a flower grows in: how tall it stands when the flower is alone
 * (the pot is the size of a bucket, as the flower in it is the size of a
 * child), how far below its rim the soil lies and how wide the soil is, both
 * as shares of the pot's height.
 */
const POT = { model: 'realgamla', tall: 0.62, soilDown: 0.1, soilWide: 0.43 };

/**
 * The bowl the lotus floats in: how wide and how tall it stands (it is made
 * shallower than the model, so that the child looks down on the water), how
 * far below the rim the water lies, and how wide the water is, as a share of
 * the bowl's width.
 */
const BOWL = { model: 'realclaybowl', wide: 1.5, tall: 0.36, waterDown: 0.05, waterWide: 0.445, water: '#3f8fb5' };

/**
 * The six flowers, in the order the lesson has always had. `tall` is how
 * tall the flower stands over the soil of its pot when it is alone, in
 * metres; `face` turns it to the child; `sunk` is how far its foot goes into
 * the soil. The lotus has no pot: `wide` is how wide it floats.
 * Each `say` is the old sentence.
 */
const FLOWERS = [
  {
    id: 'rose', model: 'realrose', word: 'ROSE', hindi: 'गुलाब', color: '#d81f26', tall: 1.6, length: 9000,
    say: { en: 'This is a rose. The rose has thorns. It smells lovely.', hi: 'यह गुलाब है। गुलाब में काँटे होते हैं। इसकी ख़ुशबू बहुत अच्छी है।' },
  },
  {
    id: 'sunflower', model: 'realsunflower', word: 'SUNFLOWER', hindi: 'सूरजमुखी', color: '#e8a400', tall: 1.62, face: 180, length: 8000,
    say: { en: 'This is a sunflower. It turns its face to the sun.', hi: 'यह सूरजमुखी है। यह सूरज की तरफ़ मुँह करता है।' },
  },
  {
    id: 'marigold', model: 'realgenda', word: 'MARIGOLD', hindi: 'गेंदा', color: '#f57c00', tall: 1.4, length: 8000,
    say: { en: 'This is a marigold. We make garlands from marigolds.', hi: 'यह गेंदा है। गेंदे की माला बनती है।' },
  },
  {
    id: 'lotus', model: 'reallotus', word: 'LOTUS', hindi: 'कमल', color: '#e0559a', wide: 1.0, inWater: true, length: 10000,
    say: { en: 'This is a lotus. The lotus grows in water. It is our national flower.', hi: 'यह कमल है। कमल पानी में खिलता है। यह हमारा राष्ट्रीय फूल है।' },
  },
  {
    id: 'hibiscus', model: 'realhibiscus', word: 'HIBISCUS', hindi: 'गुड़हल', color: '#b71c1c', tall: 1.6, length: 7000,
    say: { en: 'This is a hibiscus. It is deep red.', hi: 'यह गुड़हल है। इसका रंग गहरा लाल है।' },
  },
  {
    id: 'jasmine', model: 'realjasmine', word: 'JASMINE', hindi: 'चमेली', color: '#12863a', tall: 1.5, length: 9000,
    say: { en: 'This is jasmine. These little white flowers smell very sweet.', hi: 'यह चमेली है। ये छोटे सफ़ेद फूल बहुत महकते हैं।' },
  },
];

/**
 * The row of all six, for the first step and the last: how much smaller a
 * flower and its pot are in the row than alone, where the five pots stand
 * (metres right of the middle of the platform, in lesson order without the
 * lotus), how far behind the middle they stand, and how far in front of it
 * the lotus's bowl stands and how much smaller it is.
 */
const ROW = { shrink: 0.66, right: [-1.2, -0.6, 0, 0.6, 1.2], behind: 0.3, bowlNear: 0.36, bowlShrink: 0.62 };

const HELLO = {
  word: 'FLOWERS', hindi: 'फूल', color: '#c2185b', length: 10000,
  say: {
    en: 'Hello kids! Flowers bloom on plants. Every flower has its own colour and its own smell.',
    hi: 'नमस्ते बच्चो! फूल पौधों पर खिलते हैं। हर फूल का अपना रंग और अपनी ख़ुशबू होती है।',
  },
};
const LAST = {
  word: 'ON THE PLANT', hindi: 'पौधे पर', color: '#12863a', length: 9000,
  say: { en: 'Flowers look best on the plant. We do not pluck them for no reason.', hi: 'फूल पौधे पर ही सुंदर लगते हैं। हम उन्हें बेवजह नहीं तोड़ते।' },
};

/** The checker counts everything placed, twice over for the sun shadows; the garden needs more than four models. */
const BUDGET = {
  triangles: 450000,
  drawCalls: 190,
  distinctProps: 9,
  why:
    'Each of the six flowers is placed twice, once alone on the platform and once in the row of the first and last steps, with its pot; a step shows one flower or the row, never both, so what is drawn at one time is about half of what is placed. ' +
    'The checker counts everything placed at once, and twice over because the garden has sun shadows, and a flower is many petals (the jasmine alone is 24,000 triangles). ' +
    'Nine models stand in the garden (wooden platform, sunflowers, daisies, yellow flowers, park bench, mango tree, far mango tree, boulder, fern, lotus, bulrush, fence) where a place is allowed four: ' +
    'it is the garden of the insects lesson with a low platform in place of the stump, and a garden with four things in it is a lawn.',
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

/**
 * One flower in its pot (or the lotus in its bowl), every id beginning `key`,
 * `right` metres from the middle of the platform and `near` metres towards the
 * child, `shrink` times its size when alone.
 */
function potted(key, flower, right, near, shrink = 1) {
  const x = stand.x + right;
  const z = stand.z + near;
  const size = measured(flower.model);

  if (flower.inWater) {
    const bowl = measured(BOWL.model);
    const across = Number(n3((BOWL.wide * shrink) / bowl.width));
    const up = Number(n3((BOWL.tall * shrink) / bowl.height));
    const water = stand.top + (BOWL.tall - BOWL.waterDown) * shrink;
    const grown = Number(n3((flower.wide * shrink) / size.width));
    return [
      { id: `${key}Bowl`, model: BOWL.model, position: at(x, stand.top, z), scale: at(across, up, across), arrive: 'pop' },
      {
        id: `${key}Water`, build: 'watertop', contact: false, castShadow: false,
        params: { radius: Number(n3(BOWL.wide * shrink * BOWL.waterWide)), color: BOWL.water, opacity: 0.92 },
        position: at(x, water, z),
        arrive: 'pop',
      },
      { id: key, model: flower.model, contact: false, position: at(x, water - 0.012 * shrink, z), scale: at(grown, grown, grown), arrive: 'pop' },
    ];
  }

  const pot = measured(POT.model);
  const potScale = Number(n3((POT.tall * shrink) / pot.height));
  const soil = stand.top + POT.tall * shrink * (1 - POT.soilDown);
  const grown = Number(n3((flower.tall * shrink) / size.height));
  const plant = { id: key, model: flower.model, contact: false, position: at(x, soil - 0.02 * shrink, z), scale: at(grown, grown, grown), arrive: 'pop' };
  if (flower.face) plant.rotation = `0 ${flower.face} 0`;
  return [
    { id: `${key}Pot`, model: POT.model, position: at(x, stand.top, z), scale: at(potScale, potScale, potScale), arrive: 'pop' },
    {
      id: `${key}Soil`, build: 'soiltop', contact: false, castShadow: false,
      params: { radius: Number(n3(POT.tall * shrink * POT.soilWide)), seed: 3 + key.length },
      position: at(x, soil - 0.03 * shrink, z),
      arrive: 'pop',
    },
    plant,
  ];
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// The row of all six: five pots along the back of the platform, and the lotus in its bowl in front of them.
const row = [];
{
  const inPots = FLOWERS.filter((flower) => !flower.inWater);
  inPots.forEach((flower, i) => row.push(...potted(`row${cap(flower.id)}`, flower, ROW.right[i], -ROW.behind, ROW.shrink)));
  const lotus = FLOWERS.find((flower) => flower.inWater);
  row.push(...potted(`row${cap(lotus.id)}`, lotus, 0, ROW.bowlNear, ROW.bowlShrink));
  objects.push(...row);
}

// "Hello kids! Flowers bloom on plants. Every flower has its own colour and its own smell.": all six.
{
  const title = sign('Hello', HELLO.word, HELLO.hindi, HELLO.color);
  objects.push(...title);
  step(HELLO.say, HELLO.length, { show: ids([...title, ...row]) });
}

// One flower at a time, alone on the platform.
for (const flower of FLOWERS) {
  const name = sign(cap(flower.id), flower.word, flower.hindi, flower.color);
  const things = potted(flower.id, flower, 0, 0.1);
  objects.push(...name, ...things);
  step(flower.say, flower.length, { show: ids([...name, ...things]) });
}

// "Flowers look best on the plant. We do not pluck them for no reason.": the row again.
{
  const title = sign('Last', LAST.word, LAST.hindi, LAST.color);
  objects.push(...title);
  step(LAST.say, LAST.length, { show: ids([...title, ...row]) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'gardenstand',
  notes:
    'Flowers, in the flower garden, on a low platform of pale wood. "Hello kids!" first, over all six flowers in a row. Then ONE flower at a time, alone on the platform: ' +
    'a rose, a sunflower, a marigold, a lotus, a hibiscus and jasmine, each growing in a clay pot, far bigger than life, with its name over it in solid letters and in Hindi. ' +
    'The lotus floats in a wide clay bowl of water ("The lotus grows in water"). The last step is the row again: "Flowers look best on the plant." ' +
    'Every flower is a real model; the marigold (realgenda) is built by tools/build/marigold.py and takes the place of a drawn stand-in. ' +
    'Steps 2 to 8 keep the old sentences word for word; step 1 is the old first line with "Hello kids!" before it. Words and layout both come from tools/build/flowers.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
