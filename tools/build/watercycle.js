#!/usr/bin/env node
/**
 * Lay the water cycle out over the pond.
 *
 *   node tools/build/watercycle.js     rewrites app/lessons/evs-ukg-water-cycle.json
 *
 * The lesson is one pond and the sky over it (app/stages/pondside.json), and
 * the water going round: "Hello kids!", then the SUN on the pond, then VAPOUR
 * rising off the water, then the vapour gathered into a white CLOUD, then the
 * sky gone grey and the RAIN coming down into the pond. One of them at a time,
 * each with its name in the air this side of the pond. Last, all four at once
 * and in their places — sun on the left, vapour going up, cloud on top, rain
 * coming down on the right — with an arrow up and an arrow down, so the round
 * trip can be seen whole: the WATER CYCLE.
 *
 * The pond, the trees and the hut are real. The sun, the vapour, the cloud
 * and the rain are drawn (app/src/builders/rainbow.js and vapour.js), because
 * none of them is a thing one can scan.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. The five sentences the lesson always
 * had are kept word for word, so their recorded clips still fit; only the
 * hello is new. A clip is named after its step, and the hello now comes
 * first, so every clip's number has moved up by one.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { INK, ids, signs, sky } from '../lib/nature.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-water-cycle';

const HELLO = { en: 'Hello kids! Today we will see where rain comes from.', hi: 'नमस्ते बच्चो! आज हम देखेंगे कि बारिश कहाँ से आती है।' };

/** The four things, in the order the water meets them. The sentences are the ones the lesson always had. */
const SUN = { word: 'SUN', hindi: 'सूरज', say: { en: 'The sun warms the water in the pond.', hi: 'सूरज तालाब के पानी को गरम करता है।' } };
const VAPOUR = { word: 'VAPOUR', hindi: 'भाप', say: { en: 'The warm water turns into vapour and rises up, up into the sky.', hi: 'गरम पानी भाप बनकर ऊपर उठता है।' } };
const CLOUD = { word: 'CLOUD', hindi: 'बादल', say: { en: 'High up it is cold, and the vapour becomes a cloud.', hi: 'ऊपर ठंडा होकर भाप बादल बन जाती है।' } };
const RAIN = { word: 'RAIN', hindi: 'बारिश', say: { en: 'The cloud grows heavy and grey — and down comes the rain.', hi: 'बादल भारी होता है, और बारिश होती है।' } };
const ROUND = { word: 'WATER CYCLE', hindi: 'जल चक्र', say: { en: 'The rain fills the pond again. And then it all begins once more.', hi: 'बारिश तालाब को फिर भर देती है। और यह फिर से शुरू होता है।' } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, thing: 8000, round: 10000 };

/**
 * The checker allows a place four different models. The side of a pond is
 * made of many small living things.
 */
const BUDGET = {
  distinctProps: 10,
  why:
    'Ten models stand round the pond (mango tree, the far tree of the tree line, lotus, bulrush, boulder, rocks, duck, thatched hut, banana plant, daisies) where a place is allowed four: ' +
    'a pond with one tree beside it is a puddle in a lawn. All are light; the heaviest is the boulder at 4,500 triangles. ' +
    'Nothing the lesson itself shows is a model: the sun, the vapour, the cloud and the rain are drawn.',
};

/**
 * Where things are. The child sits at 0 0 0, eyes 1.25 m up, looking along
 * -z; the pond's near bank is 5 m ahead, its middle 11.5 m, and it is 22 m across.
 *
 * The vapour goes up over the left half of the pond and the rain of the last
 * step comes down over the right half, so the names can hang in the middle,
 * this side of the water, and hide neither.
 */
const PLAN = {
  word: { x: 0, y: 2.3, z: -6.2, most: 0.62, widest: 3.3 },
  hindi: { y: 1.62, height: 0.48 },
  /** High on the left, the side the land's own sun light comes from. */
  sun: { x: -43.1, y: 32.5, z: -51.4, radius: 4 },
  vapour: { x: -5.2, y: 0.1, z: -12.5, width: 4.6, height: 8.6 },
  /** The white cloud the vapour makes, over the pond. */
  cloud: { x: 0, y: 8.7, z: -15, width: 14.5, depth: 5, height: 2.4 },
  /** The whole sky gone grey, and rain everywhere. */
  storm: { x: 0, y: 16, z: -30, width: 100, depth: 16, height: 8 },
  rain: { x: 0, y: 0, z: -6, width: 34, depth: 30, height: 13 },
  /** The last step's rain: a shower out of the one cloud, into the right half of the pond. */
  shower: { x: 5.2, y: 0, z: -13.5, width: 5.5, depth: 4, height: 7.8 },
  /** The arrows of the last step: up beside the vapour, down beside the shower. */
  up: { x: -9.2, y: 6.2, z: -12.5 },
  down: { x: 9.4, y: 2.6, z: -13.5 },
};

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const sign = signs(font, PLAN);

// (Not `sun`: the land's own sun light is the page's `#sun`, and a lesson
// thing of the same name would be taken for it.)
const sun = sky('sunDisc', 'sunglow', PLAN.sun, { radius: PLAN.sun.radius });
const vapour = sky('vapourRise', 'steam', PLAN.vapour, {
  width: PLAN.vapour.width, height: PLAN.vapour.height, size: 2.5, puffs: 72, life: 7, opacity: 0.9, seed: 3,
});
const cloud = sky('whiteCloud', 'stormcloud', PLAN.cloud, {
  width: PLAN.cloud.width, depth: PLAN.cloud.depth, height: PLAN.cloud.height, puffs: 48, size: 3.7,
  top: '#ffffff', base: '#c3ced9', opacity: 0.97, drift: 0.8, gather: 2.2, seed: 6,
});
const grey = sky('greySky', 'overcast', { x: 0, y: 0, z: 0 });
const storm = sky('greyCloud', 'stormcloud', PLAN.storm, {
  width: PLAN.storm.width, depth: PLAN.storm.depth, height: PLAN.storm.height, puffs: 140, size: 13, drift: 1.5, seed: 4,
});
const rain = sky('rainFall', 'rainfall', PLAN.rain, {
  width: PLAN.rain.width, depth: PLAN.rain.depth, height: PLAN.rain.height, drops: 900, seed: 3,
});
const shower = sky('rainShower', 'rainfall', PLAN.shower, {
  width: PLAN.shower.width, depth: PLAN.shower.depth, height: PLAN.shower.height, drops: 300, slant: 0.03, clear: 0.1, opacity: 0.85, seed: 8,
});
const up = sky('arrowUp', 'partarrow', PLAN.up, { length: 3, from: 270, color: INK.vapour, nudge: 0.18 });
const down = sky('arrowDown', 'partarrow', PLAN.down, { length: 3, from: 90, color: INK.rain, nudge: 0.18 });

const sunSign = sign('Sun', SUN.word, SUN.hindi, INK.sun, { side: INK.sunEdge });
const vapourSign = sign('Vapour', VAPOUR.word, VAPOUR.hindi, INK.vapour);
const cloudSign = sign('Cloud', CLOUD.word, CLOUD.hindi, INK.cloud);
const rainSign = sign('Rain', RAIN.word, RAIN.hindi, INK.rain);
const roundSign = sign('Round', ROUND.word, ROUND.hindi, INK.rain, { widest: 4.3 });

const objects = [
  ...sunSign, ...vapourSign, ...cloudSign, ...rainSign, ...roundSign,
  sun, vapour, cloud, grey, storm, rain, shower, up, down,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids! Today we will see where rain comes from.": the pond on a bright morning.
step(HELLO, LENGTH.hello, { show: [] });

// "The sun warms the water in the pond."
step(SUN.say, LENGTH.thing, { show: [...ids(sunSign), sun.id] });

// "The warm water turns into vapour and rises up, up into the sky."
step(VAPOUR.say, LENGTH.thing, { show: [...ids(vapourSign), sun.id, vapour.id] });

// "High up it is cold, and the vapour becomes a cloud.": the vapour goes on rising, and the cloud gathers over it.
step(CLOUD.say, LENGTH.thing, { show: [...ids(cloudSign), vapour.id, cloud.id] });

// "The cloud grows heavy and grey — and down comes the rain.": the light goes dull, the shadows go, and it rains.
step(RAIN.say, LENGTH.thing, { show: [...ids(rainSign), grey.id, storm.id, rain.id] });

// "The rain fills the pond again. And then it all begins once more.": the whole round trip at once.
step(ROUND.say, LENGTH.round, { show: [...ids(roundSign), sun.id, vapour.id, cloud.id, shower.id, up.id, down.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'pondside',
  notes:
    'The water cycle over one pond. "Hello kids!" first, over the pond on a bright morning. ' +
    'Then one thing at a time, each with its name in solid letters and in Hindi this side of the water: the SUN on the pond, VAPOUR rising off it, the vapour gathered into a white CLOUD, then the sky gone grey and the RAIN coming down (the light goes dull and the shadows go). ' +
    'Last, all four in their places at once (sun on the left, vapour going up, cloud on top, a shower coming down into the pond on the right) with an arrow up and an arrow down: the WATER CYCLE. ' +
    'The sun, the vapour, the cloud and the rain are drawn (app/src/builders/rainbow.js, vapour.js); the pond and everything round it is real. ' +
    'Words and layout both come from tools/build/watercycle.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
