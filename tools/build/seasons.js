#!/usr/bin/env node
/**
 * Lay the seasons out over the meadow.
 *
 *   node tools/build/seasons.js     rewrites app/lessons/evs-ukg-seasons.json
 *
 * The lesson is ONE meadow seen in three weathers (app/stages/seasonmeadow.json),
 * so the child sees the same place change: "Hello kids!", then the three
 * seasons named, then
 *
 *   SUMMER    the sun, strong, and every tree and fence post with a dark shadow
 *   MONSOON   the sky gone grey, the shadows gone, a cloud across it and rain
 *   UMBRELLA  still raining: a child under an umbrella, and puddles on the lawn
 *   WINTER    the grey sky, mist lying on the hills, and a fire to sit by
 *
 * and last the three named again, in the sun. Each has its name in the air in
 * solid letters with its Hindi on a card under it.
 *
 * The meadow, the umbrella, the child and the fire pit are real. The sun, the
 * cloud, the rain and the mist are drawn (app/src/builders/rainbow.js),
 * because none of them is a thing one can scan. ONE grey sky serves both the
 * monsoon and the winter: it is what dims the land's sun, and two of them
 * handing over would leave the sun dim when the lesson came back to summer.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. The five sentences the lesson always
 * had are kept word for word, so their recorded clips still fit; the hello
 * and the last line are new. A clip is named after its step, and the hello
 * now comes first, so every clip's number has moved up by one.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { INK, ids, signs, sky, thing } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-seasons';

const HELLO = { en: 'Hello kids! Today we will learn about the seasons.', hi: 'नमस्ते बच्चो! आज हम मौसमों के बारे में सीखेंगे।' };

/** The sentences are the ones the lesson always had. */
const THREE = { word: 'SEASONS', hindi: 'मौसम', say: { en: 'Three seasons come every year — summer, monsoon and winter.', hi: 'साल में तीन मौसम आते हैं — गर्मी, बरसात और सर्दी।' } };
const SUMMER = { word: 'SUMMER', hindi: 'गर्मी', say: { en: 'In summer the sun shines strongly, and it is very hot.', hi: 'गर्मी में सूरज तेज़ चमकता है। बहुत गरमी लगती है।' } };
const MONSOON = { word: 'MONSOON', hindi: 'बरसात', say: { en: 'In the monsoon the clouds come, and it rains.', hi: 'बरसात में बादल आते हैं और बारिश होती है।' } };
const UMBRELLA = { word: 'UMBRELLA', hindi: 'छाता', say: { en: 'In the rain we carry an umbrella. Puddles fill up on the ground.', hi: 'बारिश में हम छाता लेते हैं। ज़मीन पर पानी भर जाता है।' } };
const WINTER = { word: 'WINTER', hindi: 'सर्दी', say: { en: 'In winter it is cold. The sky is grey, and we warm ourselves by a fire.', hi: 'सर्दी में ठंड लगती है। कोहरा छाता है, और हम आग तापते हैं।' } };
const LAST = { en: 'Summer, monsoon and winter. Three seasons, every year.', hi: 'गर्मी, बरसात और सर्दी। हर साल तीन मौसम।' };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, three: 8000, season: 8500, last: 8000 };

/**
 * The checker allows a place four different models. A meadow that is one tree
 * and a fence is a lawn.
 */
const BUDGET = {
  distinctProps: 9,
  why:
    'Nine models stand in the meadow (mango tree, the far tree of the tree line, thatched hut, hay bale, banana plant, fence, sheep, daisies, marigolds) where a place is allowed four: ' +
    'the same meadow is seen in three weathers, and it has to be a place one would know again. All are light; the heaviest is the mango tree at 4,300 triangles. ' +
    'The lesson adds two: the umbrella and the child under it (18,400 triangles, the one heavy thing, shown in one step). The sun, the cloud, the rain and the mist are drawn.',
};

/**
 * Where things are. The child sits at 0 0 0, eyes 1.25 m up, looking along
 * -z. The names hang over the middle of the lawn; the umbrella stands to the
 * left of them and the fire to the right, both nearer, so neither is behind
 * a name.
 */
const PLAN = {
  word: { x: 0, y: 2.45, z: -6.4, most: 0.62, widest: 3.9 },
  hindi: { y: 1.75, height: 0.5 },
  /** High on the left, the side the land's own sun light comes from. */
  sun: { x: -43.1, y: 32.5, z: -51.4, radius: 4.6 },
  cloud: { x: 0, y: 16, z: -30, width: 100, depth: 16, height: 8 },
  rain: { x: 0, y: 0, z: -6, width: 34, depth: 30, height: 13 },
  /** Winter mist: a pale bank lying along the hills, under the grey sky. */
  mist: { x: 0, y: 3.2, z: -27, width: 120, depth: 12, height: 5 },
  child: { x: -1.6, z: -3.7, tall: 1.15 },
  /** Held in the child's hand, over their head: its handle is at `up`, and the dome of it reaches `wide` each way. */
  umbrella: { right: 0.3, near: 0.04, up: 0.42, tall: 1.5, wide: 0.69, rim: 0.735 },
  fire: { x: 1.9, z: -4.4, radius: 0.75 },
  /** Puddles: where on the lawn, how far across, and how they are turned. */
  puddles: [
    { x: 0.5, z: -4.1, radius: 0.62, yaw: 8 },
    { x: -3.6, z: -5.6, radius: 0.55, yaw: -30 },
    { x: 2.9, z: -6, radius: 0.66, yaw: 30 },
  ],
};

const font = await loadFont();
const tables = await loadTables();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const sign = signs(font, PLAN);

// (Not `sun`: the land's own sun light is the page's `#sun`, and a lesson
// thing of the same name would be taken for it.)
const sun = sky('sunDisc', 'sunglow', PLAN.sun, { radius: PLAN.sun.radius });
const grey = sky('greySky', 'overcast', { x: 0, y: 0, z: 0 });
const cloud = sky('rainCloud', 'stormcloud', PLAN.cloud, {
  width: PLAN.cloud.width, depth: PLAN.cloud.depth, height: PLAN.cloud.height, puffs: 140, size: 13, drift: 1.5, seed: 4,
});
/** Where the umbrella's handle is, and the top and the rim of its dome: the rain stops there. */
const held = { x: PLAN.child.x + PLAN.umbrella.right, y: PLAN.umbrella.up, z: PLAN.child.z + PLAN.umbrella.near };
const dome = [held.x, held.y + PLAN.umbrella.tall, held.z, PLAN.umbrella.wide, held.y + PLAN.umbrella.tall * PLAN.umbrella.rim].map(n3).join(' ');
const rain = sky('rainFall', 'rainfall', PLAN.rain, {
  width: PLAN.rain.width, depth: PLAN.rain.depth, height: PLAN.rain.height, drops: 520, near: 340, reach: 10.5, seed: 3,
  // The puddles start when the rain does and are full while the voice is telling of them.
  // By the winter step the grass is dry again, or the fire would shine in it.
  after: 1.2, fills: 13, drains: 6, dries: 2,
  // It rains on the umbrella only while there is an umbrella: see `roofs` in rainfall.js.
  roofs: [`cone ${dome} #umbrella`],
});
const mist = sky('winterMist', 'stormcloud', PLAN.mist, {
  width: PLAN.mist.width, depth: PLAN.mist.depth, height: PLAN.mist.height, puffs: 90, size: 11,
  top: '#f3f6f8', base: '#e3e8ec', opacity: 0.85, drift: 1.2, gather: 2, seed: 9,
});

const umbrella = thing(library, 'umbrella', 'realumbrella', held, PLAN.umbrella.tall, 20, { arrive: 'pop', contact: false });
const child = thing(library, 'umbrellaChild', 'realkid', PLAN.child, PLAN.child.tall, 12, { arrive: 'pop' });
const puddles = PLAN.puddles.map((puddle, i) => ({
  id: `puddle${i + 1}`, build: 'waterbody', contact: false, castShadow: false,
  params: { shape: 'pond', radius: puddle.radius, rainfed: Number(n3(puddle.radius * 1.1)), stretch: 1.5, mud: '#5a5236' },
  position: at(puddle.x, 0, puddle.z),
  rotation: `0 ${puddle.yaw} 0`,
}));
const fire = {
  id: 'fire', build: 'campfire', contact: false,
  params: { radius: PLAN.fire.radius },
  position: at(PLAN.fire.x, 0, PLAN.fire.z),
};

const threeSign = sign('Seasons', THREE.word, THREE.hindi, INK.leaf);
const summerSign = sign('Summer', SUMMER.word, SUMMER.hindi, INK.sun, { side: INK.sunEdge });
const monsoonSign = sign('Monsoon', MONSOON.word, MONSOON.hindi, INK.rain);
const umbrellaSign = sign('Umbrella', UMBRELLA.word, UMBRELLA.hindi, INK.red);
const winterSign = sign('Winter', WINTER.word, WINTER.hindi, INK.cold);

const objects = [
  ...threeSign, ...summerSign, ...monsoonSign, ...umbrellaSign, ...winterSign,
  sun, grey, cloud, rain, mist, umbrella, child, ...puddles, fire,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids! Today we will learn about the seasons.": the meadow on a bright morning.
step(HELLO, LENGTH.hello, { show: [] });

// "Three seasons come every year — summer, monsoon and winter."
step(THREE.say, LENGTH.three, { show: ids(threeSign) });

// "In summer the sun shines strongly, and it is very hot."
step(SUMMER.say, LENGTH.season, { show: [...ids(summerSign), sun.id] });

// "In the monsoon the clouds come, and it rains.": the light goes dull, the shadows go, and it rains.
step(MONSOON.say, LENGTH.season, { show: [...ids(monsoonSign), grey.id, cloud.id, rain.id, ...ids(puddles)] });

// "In the rain we carry an umbrella. Puddles fill up on the ground.": it goes on raining.
step(UMBRELLA.say, LENGTH.season, { show: [...ids(umbrellaSign), grey.id, cloud.id, rain.id, umbrella.id, child.id, ...ids(puddles)] });

// "In winter it is cold. The sky is grey, and we warm ourselves by a fire.": the rain stops; the grey stays.
step(WINTER.say, LENGTH.season, { show: [...ids(winterSign), grey.id, mist.id, fire.id] });

// "Summer, monsoon and winter. Three seasons, every year.": the sun comes back.
step(LAST, LENGTH.last, { show: [...ids(threeSign), sun.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'seasonmeadow',
  notes:
    'The three seasons, as one meadow seen in three weathers. "Hello kids!" first, then the three named over the meadow in the sun. ' +
    'SUMMER: the sun, strong, and dark shadows. MONSOON: the sky goes grey, the shadows go, a cloud and rain. UMBRELLA: still raining, a child under an umbrella and puddles on the lawn. ' +
    'WINTER: the grey sky, mist along the hills, and a fire. Last, the three named again in the sun. Each has its name in solid letters and in Hindi. ' +
    'One grey sky (`greySky`) serves the monsoon and the winter: do not give each its own, or the sun stays dim afterwards. ' +
    'The sun, cloud, rain and mist are drawn (app/src/builders/rainbow.js). Words and layout both come from tools/build/seasons.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
