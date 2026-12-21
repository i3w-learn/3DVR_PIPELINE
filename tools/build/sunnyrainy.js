#!/usr/bin/env node
/**
 * Lay the sunny-day and rainy-day lesson out over the society courtyard.
 *
 *   node tools/build/sunnyrainy.js     writes app/lessons/evs-nur-sunny-rainy.json
 *
 * One courtyard of a housing society (app/stages/societyyard.json), seen
 * through one day that turns: sun, then cloud, then rain, then sun again.
 *
 *   SUNNY      the sun in the sky and every pot and chair with a dark shadow
 *   CAP        a boy in a cap, standing in the sun
 *   CLOTHES    the washing on the line, drying in the sun
 *   CLOUDS     the sky goes grey and the shadows go; a dark cloud comes over
 *   RAIN       it rains: drops land and splash, the cement goes dark, puddles fill
 *   UMBRELLA   the boy again, under an umbrella; the rain breaks on it and drips off its rim
 *   RAINCOAT   a girl in a yellow raincoat
 *   PAPER BOAT a paper boat sails across the big puddle, leaving ripples
 *   FROG       a frog hops across the cement and jumps into a puddle: splash, croak
 *   RAINBOW    the rain stops, the sun comes back, and a rainbow stands over the wall
 *
 * "Hello kids!" first; the whole day named again last. Each thing has its
 * name in the air in solid letters with its Hindi on a card under it.
 *
 * The boy, girl, umbrella, cap, frog and boat are real models; the sun, the
 * cloud, the rain, the puddles, the splash and the rainbow are drawn
 * (rainbow.js, rainfall.js, realwater.js, wake.js), because none of them is
 * a thing one can scan.
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and
 * Odia come from raw/translations/. A clip is named after its step, so
 * adding or moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { INK, ids, signs, sky, thing } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-nur-sunny-rainy';

const SAY = {
  hello: { en: 'Hello kids! Today we will see a sunny day and a rainy day.', hi: 'नमस्ते बच्चो! आज हम धूप वाला दिन और बारिश वाला दिन देखेंगे।' },
  sunny: { en: 'Look, the sun is shining. It is a sunny day!', hi: 'देखो, सूरज चमक रहा है। आज धूप वाला दिन है!' },
  cap: { en: 'On a sunny day, we wear a cap.', hi: 'धूप में हम टोपी पहनते हैं।' },
  clothes: { en: 'The sun dries our wet clothes.', hi: 'धूप हमारे गीले कपड़े सुखाती है।' },
  clouds: { en: 'Oh! Dark clouds are coming.', hi: 'अरे! काले बादल आ रहे हैं।' },
  rain: { en: 'Now it is raining. Drip, drop, splash!', hi: 'अब बारिश हो रही है। टप, टप, छप!' },
  umbrella: { en: 'In the rain, we open an umbrella.', hi: 'बारिश में हम छाता खोलते हैं।' },
  raincoat: { en: 'We can wear a raincoat, too.', hi: 'हम रेनकोट भी पहन सकते हैं।' },
  boat: { en: 'Let us sail a paper boat in the puddle!', hi: 'चलो, पानी में कागज़ की नाव चलाएँ!' },
  frog: { en: 'A frog hops in the rain. Croak, croak!', hi: 'बारिश में मेंढक कूदता है। टर्र, टर्र!' },
  rainbow: { en: 'The rain stops. The sun comes out, and look, a rainbow!', hi: 'बारिश रुक गई। सूरज निकल आया, और देखो, इंद्रधनुष!' },
  last: { en: 'A sunny day and a rainy day. Both are fun!', hi: 'धूप वाला दिन और बारिश वाला दिन। दोनों में मज़ा है!' },
};

const WORD = {
  sunny: ['SUNNY', 'धूप'],
  cap: ['CAP', 'टोपी'],
  clothes: ['CLOTHES', 'कपड़े'],
  clouds: ['CLOUDS', 'बादल'],
  rain: ['RAIN', 'बारिश'],
  umbrella: ['UMBRELLA', 'छाता'],
  raincoat: ['RAINCOAT', 'रेनकोट'],
  boat: ['PAPER BOAT', 'कागज़ की नाव'],
  frog: ['FROG', 'मेंढक'],
  rainbow: ['RAINBOW', 'इंद्रधनुष'],
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, step: 7500, boat: 10000, frog: 10000, rainbow: 9000, last: 8000 };

/**
 * Where things are. The child sits at 0 0 0, eyes 1.25 m up, looking along
 * -z. The names hang over the middle of the yard, against the open sky over
 * the wall. The boy stands to the left of them, the girl to the right, both
 * nearer, so neither is behind a name. The sun light comes from the left.
 */
const PLAN = {
  word: { x: 0.2, y: 2.5, z: -6.8, most: 0.62, widest: 3.9 },
  hindi: { y: 1.8, height: 0.5 },
  /** Up on the left, over the low houses, where the light comes from. */
  sun: { x: -40, y: 30, z: -50, radius: 4.2 },
  cloud: { x: 0, y: 16, z: -26, width: 90, depth: 18, height: 8 },
  rain: { x: 0, y: 0, z: -5, width: 30, depth: 28, height: 13 },
  /** A rainbow over the wall: its foot line far off, so the arch stands in the open sky. */
  bow: { x: 0, y: 0, z: -58, radius: 44, band: 1.7 },
  boy: { x: -1.3, z: -3.0, tall: 1.15 },
  /** Held in the boy's hand, over his head (the same hold the seasons lesson worked out for this boy). */
  umbrella: { right: 0.3, near: 0.04, up: 0.42, tall: 1.5, wide: 0.69, rim: 0.735 },
  /** Sits on his head: how far up from his feet, and how far forward of his middle. */
  cap: { up: 0.985, forward: 0.08, long: 0.54, yaw: 14 },
  girl: { x: 1.3, z: -3.4, tall: 1.05 },
  /** The puddles: where on the cement, how far across, and how they are turned. The first is the boat's. */
  puddles: [
    { x: 0.3, z: -4.4, radius: 0.95, yaw: 0 },
    { x: -2.6, z: -5.6, radius: 0.62, yaw: -25 },
    { x: 3.1, z: -6.4, radius: 0.7, yaw: 20 },
  ],
  /** Water stands this high over the cement (realwater.js draws its surface there). */
  level: 0.075,
};

/** The checker allows a place four different models. A yard that is one wall is a car park. */
const BUDGET = {
  distinctProps: 10,
  triangles: 175000,
  why:
    'Ten models make the courtyard (the boundary wall, two kinds of block of flats, a veranda house, an old house, a shop, the washing line, a bicycle, plastic chairs, potted plants) where a place is allowed four: ' +
    'a society yard is made of many small things, and a wall alone is a car park. The flats are light (under 1,000 triangles each) and throw no shadow. ' +
    'The lesson adds six real things, each shown in its own step (boy 18,400, girl in a raincoat 10,000, frog 6,500, cap 4,400, umbrella 3,800, boat 12); the count adds them all at once and doubles them for shadows, which no step ever shows together, so the total is raised to 175,000. ' +
    'The sun, the cloud, the rain, the puddles and the rainbow are drawn.',
};

const font = await loadFont();
const tables = await loadTables();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const sign = signs(font, PLAN);

/* ------------------------------------------------------------- the weather */

// (Not `sun`: the land's own sun light is the page's `#sun`, and a lesson
// thing of the same name would be taken for it.)
const sun = sky('sunDisc', 'sunglow', PLAN.sun, { radius: PLAN.sun.radius });
const grey = sky('greySky', 'overcast', { x: 0, y: 0, z: 0 });
const cloud = sky('rainCloud', 'stormcloud', PLAN.cloud, {
  width: PLAN.cloud.width, depth: PLAN.cloud.depth, height: PLAN.cloud.height, puffs: 140, size: 13, drift: 1.5, seed: 6,
});

/** Where the umbrella's handle is, and the top and rim of its dome: the rain stops there. */
const held = { x: PLAN.boy.x + PLAN.umbrella.right, y: PLAN.umbrella.up, z: PLAN.boy.z + PLAN.umbrella.near };
const dome = [held.x, held.y + PLAN.umbrella.tall, held.z, PLAN.umbrella.wide, held.y + PLAN.umbrella.tall * PLAN.umbrella.rim].map(n3).join(' ');
const rain = sky('rainFall', 'rainfall', PLAN.rain, {
  width: PLAN.rain.width, depth: PLAN.rain.depth, height: PLAN.rain.height, drops: 520, near: 340, reach: 10, seed: 5,
  // The puddles start filling when the rain does and stay full for the boat and the frog;
  // the cement dries once the sun is back.
  after: 0.8, fills: 6, drains: 0, dries: 6,
  roofs: [`cone ${dome} #umbrella`],
});

const puddles = PLAN.puddles.map((puddle, i) => ({
  id: `puddle${i + 1}`, build: 'waterbody', contact: false, castShadow: false,
  params: { shape: 'pond', radius: puddle.radius, rainfed: Number(n3(puddle.radius * 1.1)), stretch: 1.5, mud: '#5c5a55', color: '#3a5560', trees: 0 },
  position: at(puddle.x, 0, puddle.z),
  rotation: `0 ${puddle.yaw} 0`,
}));

const bow = sky('bow', 'rainbowband', PLAN.bow, { band: -1, radius: PLAN.bow.radius, width: PLAN.bow.band, opacity: 0.92, sweep: 2.4 });

/* ------------------------------------------------------------ the people */

const boy = thing(library, 'boy', 'realkid', PLAN.boy, PLAN.boy.tall, 14, { arrive: 'pop' });
const capScale = PLAN.cap.long / library.realcap.depth;
const cap = {
  id: 'cap', model: 'realcap', contact: false,
  position: at(PLAN.boy.x, PLAN.cap.up, PLAN.boy.z + PLAN.cap.forward),
  rotation: `0 ${PLAN.cap.yaw} 0`,
  scale: at(capScale, capScale, capScale),
  arrive: 'pop',
};
const umbrella = thing(library, 'umbrella', 'realumbrella', held, PLAN.umbrella.tall, 20, { arrive: 'pop', contact: false });
const girl = thing(library, 'girl', 'realraincoatgirl', PLAN.girl, PLAN.girl.tall, -14, { arrive: 'pop' });

/* ------------------------------------------------- the boat and the frog */

const pool = PLAN.puddles[0];
const BOAT_SIZE = 0.6; // metres long: twice a real one, or it is a white speck at four metres
const boatScale = BOAT_SIZE / library.realpaperboat.width;
const boat = {
  id: 'boat', model: 'realpaperboat', contact: false, castShadow: true,
  position: at(pool.x - 0.95, PLAN.level, pool.z + 0.1),
  scale: at(boatScale, boatScale, boatScale),
  arrive: 'pop',
  perform: {
    bob: { high: 0.012, every: 1.6 },
    loop: [0, 16],
    path: [
      { t: 0, at: [pool.x - 0.95, PLAN.level, pool.z + 0.1], yaw: 8 },
      { t: 4, at: [pool.x - 0.2, PLAN.level, pool.z - 0.12], yaw: -6 },
      { t: 8, at: [pool.x + 0.75, PLAN.level, pool.z + 0.05], yaw: 10 },
      { t: 12, at: [pool.x + 0.05, PLAN.level, pool.z + 0.22], yaw: 175 },
      { t: 16, at: [pool.x - 0.95, PLAN.level, pool.z + 0.1], yaw: 368 },
    ],
  },
};
const boatWake = {
  id: 'boatWake', build: 'wake', contact: false, castShadow: false,
  params: { of: 'boat', level: PLAN.level, every: 0.5, life: 2.6, from: 0.18, to: 0.9 },
  position: at(0, 0, 0),
};

const pond = PLAN.puddles[1];
const FROG_LONG = 0.42; // twice life: a real frog is a thumb at four metres
const frogScale = FROG_LONG / library.realfrog.width;
const sitting = PLAN.level - 0.04; // half in the water once it is in
const hops = [
  [-4.3, 0, -4.4],
  [-3.85, 0, -4.75],
  [-3.4, 0, -5.05],
  [pond.x, sitting, pond.z],
];
/** When each hop lands: three on the cement, then the big one into the puddle. */
const LAND = [0, 1.2, 2.4, 3.8];
const frog = {
  id: 'frog', model: 'realfrog', contact: false,
  position: at(...hops[0]),
  scale: at(frogScale, frogScale, frogScale),
  sound: 'frog.mp3',
  arrive: 'pop',
  perform: {
    // Its own front is along +x: turned so it looks the way it hops.
    nose: 90,
    calls: 5.6,
    path: [
      { t: LAND[0], at: hops[0], stop: true, arc: 0.28 },
      { t: LAND[1], at: hops[1], stop: true, arc: 0.28 },
      { t: LAND[2], at: hops[2], stop: true, arc: 0.45 },
      { t: LAND[3], at: hops[3], stop: true },
    ],
  },
};
const frogSplash = {
  id: 'frogSplash', build: 'splash', contact: false, castShadow: false,
  params: { during: `${LAND[3]} ${LAND[3]}`, drops: 60, size: 0.04, high: 0.55, wide: 0.6, rings: 5, across: 1.4, seed: 4 },
  position: at(pond.x, PLAN.level, pond.z),
};

/* ----------------------------------------------------------------- names */

const signsOf = Object.fromEntries(Object.entries(WORD).map(([key, [word, hindi]]) => {
  const color = {
    sunny: INK.sun, cap: INK.red, clothes: INK.city, clouds: '#5b21b6', rain: INK.rain, // clouds: a strong violet, the slate ink was lost against the grey sky
    umbrella: INK.red, raincoat: INK.earth, boat: INK.rain, frog: INK.leaf, rainbow: INK.city,
  }[key];
  const more = key === 'sunny' ? { side: INK.sunEdge } : {};
  return [key, sign(key[0].toUpperCase() + key.slice(1), word, hindi, color, more)];
}));

// The lesson's own name, for "Hello kids!": the yard stood empty and nameless on the first step.
const title = sign('Title', 'SUNNY AND RAINY', 'धूप और बारिश', INK.city, { widest: 4.6, x: -1.5 }); // left of the washing line, which stands in front of the names' right end

const objects = [
  ...title, ...Object.values(signsOf).flat(),
  sun, grey, cloud, rain, ...puddles, bow,
  boy, cap, umbrella, girl, boat, boatWake, frog, frogSplash,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const wet = [grey.id, cloud.id, rain.id, ...ids(puddles)];

// "Hello kids!": the courtyard on a bright morning.
step(SAY.hello, LENGTH.hello, { show: [...ids(title), sun.id, boy.id] });
// "Look, the sun is shining. It is a sunny day!"
step(SAY.sunny, LENGTH.step, { show: [...ids(signsOf.sunny), sun.id] });
// "On a sunny day, we wear a cap."
step(SAY.cap, LENGTH.step, { show: [...ids(signsOf.cap), sun.id, boy.id, cap.id] });
// "The sun dries our wet clothes.": the washing on the line in the yard, in the sun.
step(SAY.clothes, LENGTH.step, { show: [...ids(signsOf.clothes), sun.id] });
// "Oh! Dark clouds are coming.": the light goes dull, the shadows go.
step(SAY.clouds, LENGTH.step, { show: [...ids(signsOf.clouds), grey.id, cloud.id] });
// "Now it is raining. Drip, drop, splash!": drops land, the cement darkens, the puddles fill.
step(SAY.rain, LENGTH.step, { show: [...ids(signsOf.rain), ...wet] });
// "In the rain, we open an umbrella.": the boy again, the rain breaking on the umbrella.
step(SAY.umbrella, LENGTH.step, { show: [...ids(signsOf.umbrella), ...wet, boy.id, umbrella.id] });
// "We can wear a raincoat, too."
step(SAY.raincoat, LENGTH.step, { show: [...ids(signsOf.raincoat), ...wet, girl.id] });
// "Let us sail a paper boat in the puddle!"
step(SAY.boat, LENGTH.boat, { show: [...ids(signsOf.boat), ...wet, boat.id, boatWake.id] });
// "A frog hops in the rain. Croak, croak!": three hops on the cement, then into the puddle.
step(SAY.frog, LENGTH.frog, { show: [...ids(signsOf.frog), ...wet, frog.id, frogSplash.id] });
// "The rain stops. The sun comes out, and look, a rainbow!"
step(SAY.rainbow, LENGTH.rainbow, { show: [...ids(signsOf.rainbow), sun.id, bow.id, ...ids(puddles)] });
// "A sunny day and a rainy day. Both are fun!"
step(SAY.last, LENGTH.last, { show: [sun.id, bow.id, ...ids(puddles), boy.id, cap.id, girl.id] });

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: 'societyyard',
  notes:
    'A sunny day and a rainy day, as one housing-society courtyard through one day. "Hello kids!" first. ' +
    'SUNNY: the sun and dark shadows. CAP: a boy in a cap. CLOTHES: the washing drying on the line. CLOUDS: grey sky, a dark cloud, the shadows go. ' +
    'RAIN: drops land and splash, the cement darkens, puddles fill. UMBRELLA: the boy under an umbrella, the rain breaking on it. RAINCOAT: a girl in a yellow raincoat. ' +
    'PAPER BOAT: it sails across the big puddle. FROG: it hops across the cement and into a puddle, splash, croak. RAINBOW: the rain stops, the sun comes back, a rainbow over the wall. ' +
    'Each name in solid letters and in Hindi. The weather, puddles and rainbow are drawn. Words and layout both come from tools/build/sunnyrainy.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
