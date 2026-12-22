#!/usr/bin/env node
/**
 * Lay the water cycle out over the pond.
 *
 *   node tools/build/watercycle.js     rewrites app/lessons/evs-ukg-water-cycle.json
 *
 * The lesson is one pond and the sky over it (app/stages/pondside.json), and
 * the water going round, each thing turning into the next. "Hello kids!", over
 * a pond that has drawn back from its bank. The SUN shines on the water, which
 * glitters, and the first wisps lift off it. They climb: VAPOUR. Where they
 * come together a white CLOUD grows out of them. That same cloud swells and
 * goes grey, and out of it comes the RAIN, which breaks on the bank and rings
 * the water, and the pond comes up to its bank again. Last, the whole round at
 * once: sun and vapour on the left, the cloud on top, white on that side and
 * grey on the other, rain on the right, and drops of water going round and
 * round the ring between an arrow up and an arrow down: the WATER CYCLE.
 *
 * The pond, the trees and the hut are real. The rest is drawn, because none
 * of it is a thing one can scan: the sun and the grey sky (rainbow.js), the
 * rain and what it does where it lands (rainfall.js), and the light on the
 * pond, the vapour, the cloud and the ring (waterround.js), which are one
 * builder because they are one water.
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
import { at, n3 } from '../lib/shelf.js';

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
    'Nothing the lesson itself shows is a model: the sun, the vapour, the cloud and the rain are drawn, the vapour and the cloud in three batches and each rain in two.',
};

/**
 * Where things are. The child sits at 0 0 0, eyes 1.25 m up, looking along
 * -z; the pond's near bank is 5 m ahead, its middle 11.5 m, and it is 22 m across.
 *
 * In the last step the vapour goes up over the left half of the pond and the
 * rain comes down over the right half, so the names can hang in the middle,
 * this side of the water, and hide neither.
 */
const PLAN = {
  word: { x: 0, y: 2.3, z: -6.2, most: 0.62, widest: 3.3 },
  hindi: { y: 1.62, height: 0.48 },
  /** High on the left, the side the land's own sun light comes from. */
  sun: { x: -43.1, y: 32.5, z: -51.4, radius: 4 },
  /** The pond, as the land has it: its middle and half its size each way. */
  pond: { x: 0, y: 0, z: -11.5, across: 11, deep: 6.5 },
  /** The cloud the vapour makes, over the pond: the middle of its flat foot, and half its size each way. */
  cloud: { x: 0, y: 8.3, z: -14.5, across: 6.4, high: 2.7, deep: 2.2 },
  /** The rain out of that cloud when it has swollen: all over the pond and the bank on the child's side of it. */
  rain: { x: 0, y: 0, z: -10, width: 23, depth: 16, height: 8.2 },
  /** The last step's rain: a shower out of the grey half of the cloud, into the right half of the pond. */
  shower: { x: 5.4, y: 0, z: -12.6, width: 6, depth: 6, height: 8.4 },
  /** The ring the drops go round in the last step: how far off, how high its middle is, and how wide and tall half of it is. */
  ring: { z: -12.5, y: 4.6, across: 7.4, high: 4.4 },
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
// The light on the pond, the vapour, the cloud and the ring: one thing, shown all the way through, that knows what each step is.
const ACTS = 'still sun vapour cloud rain round';
const { pond, cloud, ring } = PLAN;
const round = sky('waterRound', 'waterround', pond, {
  acts: ACTS, across: pond.across, deep: pond.deep,
  cloud: at(cloud.x - pond.x, cloud.y, cloud.z - pond.z),
  cloudSize: at(cloud.across, cloud.high, cloud.deep),
  sun: at(PLAN.sun.x - pond.x, PLAN.sun.y, PLAN.sun.z - pond.z),
  ring: `${at(ring.z - pond.z, ring.y, ring.across)} ${n3(ring.high)}`,
});
const grey = sky('greySky', 'overcast', { x: 0, y: 0, z: 0 }, { veil: 0.62, sun: 0.12, light: 2.3 });
const rain = sky('rainFall', 'rainfall', PLAN.rain, {
  width: PLAN.rain.width, depth: PLAN.rain.depth, height: PLAN.rain.height, drops: 380, near: 380, reach: 13.5, clear: 2.4, slant: 0.04, seed: 3,
  // The cloud goes grey first: the rain comes out of it when the voice says "and down comes the rain".
  after: 2.4, fills: 10, drains: 20,
});
const shower = sky('rainShower', 'rainfall', PLAN.shower, {
  width: PLAN.shower.width, depth: PLAN.shower.depth, height: PLAN.shower.height, drops: 90, near: 170, reach: 17, slant: 0.02, size: 0.05, color: '#7fb8ea', opacity: 0.9, seed: 8,
  after: 0.3, wets: false, fills: 10, drains: 20,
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
  sun, round, grey, rain, shower, up, down,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids! Today we will see where rain comes from.": the pond on a bright morning, low after dry weather.
step(HELLO, LENGTH.hello, { show: [round.id] });

// "The sun warms the water in the pond.": it shines on the pond, the water glitters, and the first wisps lift off it.
step(SUN.say, LENGTH.thing, { show: [...ids(sunSign), round.id, sun.id] });

// "The warm water turns into vapour and rises up, up into the sky."
step(VAPOUR.say, LENGTH.thing, { show: [...ids(vapourSign), round.id, sun.id] });

// "High up it is cold, and the vapour becomes a cloud.": it goes on rising, and where it comes together a cloud grows.
step(CLOUD.say, LENGTH.thing, { show: [...ids(cloudSign), round.id, sun.id] });

// "The cloud grows heavy and grey — and down comes the rain.": that same cloud, and then the rain out of it.
step(RAIN.say, LENGTH.thing, { show: [...ids(rainSign), round.id, grey.id, rain.id] });

// "The rain fills the pond again. And then it all begins once more.": the whole round trip at once.
step(ROUND.say, LENGTH.round, { show: [...ids(roundSign), round.id, sun.id, shower.id, up.id, down.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'pondside',
  notes:
    'The water cycle over one pond, each thing turning into the next. "Hello kids!" first, over a pond that stands low. ' +
    'Then, each with its name in solid letters and in Hindi this side of the water: the SUN on the pond, which glitters, and the first wisps off it; VAPOUR climbing, with beads of water in it; a white CLOUD growing out of the vapour; ' +
    'then that same cloud swollen and grey and the RAIN coming out of it, breaking on the bank and ringing the water, and the pond filling. ' +
    'Last, the whole round at once (sun and vapour on the left, the cloud, rain on the right, drops going round between an arrow up and an arrow down): the WATER CYCLE. ' +
    `\`waterRound\` (app/src/builders/waterround.js) draws the light, the vapour, the cloud and the ring; its \`acts\` ("${ACTS}") are the steps in order, so a step added here needs an act there. ` +
    'The rain is app/src/builders/rainfall.js; the pond and everything round it is real. ' +
    'Words and layout both come from tools/build/watercycle.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
