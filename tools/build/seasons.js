#!/usr/bin/env node
/**
 * Lay the seasons out over the meadow.
 *
 *   node tools/build/seasons.js     rewrites app/lessons/evs-ukg-seasons.json
 *
 * The lesson is ONE meadow seen in three weathers (app/stages/seasonmeadow.json),
 * and ONE boy who lives through them on one spot (`seasonchild`,
 * app/src/builders/seasonplay.js), so the child sees the same place and the
 * same child change with the season, and sees him DO what each sentence says:
 *
 *   hello     he waves; SEASONS hangs beside him
 *   three     three cards stand up beside him one after another, and he
 *             points at each: yellow with a sun, blue with an umbrella, lilac
 *             with a woolly cap, each with its name and its Hindi under it
 *   SUMMER    a big sun, warm yellow light, dark shadows; he has a sun cap on,
 *             licks a big ice cream, wipes his brow, and sweats
 *   MONSOON   the sky goes grey (not dark: the grass stays fresh green), a
 *             cloud, rain; he looks up, holds his palms out, jumps for joy
 *   UMBRELLA  still raining: an umbrella opens in his fist, right over his
 *             head; a puddle fills, two paper boats sail on it, he points
 *   WINTER    cool light and thin mist over everything far; a red woollen
 *             sweater, a scarf and a woolly cap; he hugs himself and shivers,
 *             then turns and holds both hands out to the fire
 *
 * and last the three cards again, and a wave goodbye.
 *
 * He stands near the child, on a low grassy rise (`seasonmound`), so he is a
 * third of the picture tall and is seen down to his shoes over the teacher's
 * caption. Each name hangs right of him, in shallow letters, never over him. Nothing tall stands near: no leaves in the corners, no hut.
 *
 * ONE grey sky serves both the monsoon and the winter (it is what dims the
 * land's sun, and two of them handing over would leave the sun dim), and ONE
 * `seasonmood` colours the light for every step, for the same reason.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. The sentences are kept word for word,
 * so their recorded clips still fit.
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
const LENGTH = { hello: 6500, three: 8500, season: 8500, winter: 10000, last: 8000 };

const BUDGET = {
  distinctProps: 5,
  why:
    'Five models stand in the meadow (a mango tree far off, the far tree of the tree line, a fence, a sheep, daisies behind the child) where a place is allowed four: ' +
    'it is one meadow seen in three weathers, and has to be a place one would know again. All are light and none is near; the heaviest is the mango tree at 4,300 triangles. ' +
    'The boy, his clothes, the cards and the fire are drawn, and the only models the lesson adds are two paper boats of 12 triangles each.',
};

/**
 * Where things are. The child sits at 0 0 0, eyes 1.25 m up, looking along -z.
 * (On the teacher's flat screen the caption covers ground nearer than 2.5 m,
 * which is why the boy and his fire are up on the rise.)
 */
const RISE = { x: -0.75, z: -2.3, top: 1.25, skirt: 2, height: 0.42 };
/** `aside`: how far to his side he stands while the three cards are up, to leave them the middle of the picture. */
const BOY = { x: -0.92, y: RISE.height, z: -2.08, tall: 1.34, face: 14, aside: -0.43 };
const PLAN = {
  /** Each season's name: right of the boy, turned to face the child. */
  word: { x: 1.0, y: 1.74, z: -3.2, most: 0.5, widest: 2.3 },
  hindi: { y: 1.22, height: 0.42 },
  /** Up on the left, over the boy: big, and in the teacher's picture. */
  sun: { x: -20, y: 31, z: -56, radius: 7.5 },
  cloud: { x: 0, y: 16, z: -30, width: 100, depth: 16, height: 8 },
  rain: { x: 0, y: 0, z: -6, width: 34, depth: 30, height: 13 },
  /** On the rise beside him, a little nearer the child than he is, so he turns to it and is still seen from the front. */
  fire: { x: 0.02, z: -2.08, radius: 0.4 },
  /** Puddles: the first is the one he points at, with the boats on it. None is on the rise. */
  puddles: [
    { x: 1.9, z: -3.3, radius: 0.62, yaw: 8 },
    { x: -2.9, z: -5.6, radius: 0.5, yaw: -30 },
    { x: 3.0, z: -6.2, radius: 0.6, yaw: 30 },
  ],
  /** The three cards: in a row, flat to the picture, so the three are seen the same size. */
  cards: { z: -4, xs: [-1.245, 0.305, 1.855], width: 1.45, height: 2.15, legs: 0.45, signAt: 0.68, word: 0.5, most: 0.3, widest: 1.24, hindi: 0.13, card: 0.27, first: 0.5, apart: 1 },
};

const font = await loadFont();
const tables = await loadTables();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** The same place, but `ahead` metres nearer the child along the way the thing faces. */
const before = (x, z, yaw, ahead) => ({ x: x + Math.sin((yaw * Math.PI) / 180) * ahead, z: z + Math.cos((yaw * Math.PI) / 180) * ahead });

/* ------------------------------------------------------------- the names */

const plainSign = signs(font, PLAN);
/**
 * A name in the air: shallow letters, so no dark side shows, and its Hindi card. It is flat to the picture, not turned
 * to the child: turned, the teacher's wide flat view draws it leaning, and at this small angle a headset sees no difference.
 */
const sign = (...told) => plainSign(...told).map((one) => {
  // (Not floating either: a name that sways shows its side, and looks as if it leaned.)
  if (one.build === 'letter3d') Object.assign(one.params, { depth: 0.08, float: false });
  return one;
});

/** The side of each name's letters is darker than its face. */
const EDGE = { leaf: '#14532d', rain: '#0c3a78', red: '#7a1712', cold: '#3b1f7a' };
const COLD = '#6d4bc4';
const threeSign = sign('Seasons', THREE.word, THREE.hindi, INK.leaf, { side: EDGE.leaf });
const summerSign = sign('Summer', SUMMER.word, SUMMER.hindi, INK.sun, { side: INK.sunEdge });
const monsoonSign = sign('Monsoon', MONSOON.word, MONSOON.hindi, INK.rain, { side: EDGE.rain });
const umbrellaSign = sign('Umbrella', UMBRELLA.word, UMBRELLA.hindi, INK.red, { side: EDGE.red });
const winterSign = sign('Winter', WINTER.word, WINTER.hindi, COLD, { side: EDGE.cold });

/* ------------------------------------------------------------- the cards */

/**
 * The three seasons as three equal cards side by side, in the order the voice
 * says them: warm yellow, rain blue, lilac. Each has ONE big sign (a sun, an
 * umbrella, a woolly cap: what the boy has in that season), its name under the
 * sign and the Hindi under the name. A card, its name and its Hindi stand up
 * together, one card a second.
 */
const CARDS = PLAN.cards;
const SEASONS = [
  { key: 'Summer', kind: 'summer', name: SUMMER, card: '#ffd666', ink: '#b34700', side: '#7a2e00' },
  { key: 'Monsoon', kind: 'monsoon', name: MONSOON, card: '#8fcaf5', ink: '#0d47a1', side: '#082f6b' },
  { key: 'Winter', kind: 'winter', name: WINTER, card: '#cdb6f2', ink: '#5b2aa8', side: '#3b1f7a' },
];
const cardSpots = [];
const list = SEASONS.flatMap((season, i) => {
  const x = CARDS.xs[i], z = CARDS.z, yaw = 0;
  const wait = CARDS.first + i * CARDS.apart;
  cardSpots.push([x, CARDS.legs + CARDS.height * 0.55, z]);
  /** Nothing at all until its turn, then up with a little bounce. */
  const standsUp = (one) => {
    const [px, py, pz] = one.position.split(' ').map(Number);
    const here = { at: [px, py, pz], yaw, stop: true };
    const { arrive, ...rest } = one;
    return {
      ...rest, rotation: at(0, yaw, 0),
      perform: { path: [{ t: 0, ...here, size: 0.001 }, { t: wait, ...here, size: 0.001 }, { t: wait + 0.3, ...here, size: 1.08 }, { t: wait + 0.5, ...here, size: 1 }], exact: true },
    };
  };
  const front = before(x, z, yaw, 0.075);
  const letters = signs(font, {
    word: { x: front.x, y: CARDS.legs + CARDS.word, z: front.z, most: CARDS.most, widest: CARDS.widest },
    hindi: { y: CARDS.legs + CARDS.hindi, height: CARDS.card },
  })(`List${season.key}`, season.name.word, season.name.hindi, season.ink, { side: season.side });
  for (const one of letters) if (one.build === 'letter3d') Object.assign(one.params, { depth: 0.05, drop: 0, float: false });
  const card = {
    id: `card${season.key}`, build: 'seasoncard', contact: false,
    params: { kind: season.kind, color: season.card, width: CARDS.width, height: CARDS.height, legs: CARDS.legs, signAt: CARDS.signAt },
    position: at(x, 0, z),
  };
  return [card, ...letters].map(standsUp);
});

/* ---------------------------------------------- the boy, and his weather */

const rise = {
  id: 'rise', build: 'seasonmound', contact: false, castShadow: false,
  params: { top: RISE.top, skirt: RISE.skirt, height: RISE.height },
  position: at(RISE.x, 0, RISE.z),
};
const fireAt = [PLAN.fire.x, RISE.height, PLAN.fire.z];
const puddleAt = [PLAN.puddles[0].x, 0.05, PLAN.puddles[0].z];
const ACTS = 'hello list summer monsoon umbrella winter last';
const boy = {
  id: 'seasonBoy', build: 'seasonchild', contact: false,
  params: { acts: ACTS, height: BOY.tall, face: BOY.face, plan: JSON.stringify({ cards: cardSpots, fire: fireAt, puddle: puddleAt, aside: BOY.aside }) },
  position: at(BOY.x, BOY.y, BOY.z),
};
/** The colour of the light in each step: see `seasonmood`. */
const mood = {
  id: 'seasonLight', build: 'seasonmood', contact: false, castShadow: false,
  params: {
    acts: 'plain plain summer monsoon monsoon winter plain',
    moods: JSON.stringify({
      summer: { sun: '#ffdc94', sky: '#fff4d2', ground: '#b89a4a', fill: 2 },
      monsoon: { sky: '#e6f6ea', ground: '#5f8f4f', fill: 4.5 },
      winter: { sun: '#dfe8ff', sky: '#cfdfff', ground: '#8f9aaa', fill: 4, fog: '#bcc7d2', near: 4, far: 36 },
    }),
  },
  position: at(0, 0, 0),
};

// (Not `sun`: the land's own sun light is the page's `#sun`, and a lesson
// thing of the same name would be taken for it.)
const sun = sky('sunDisc', 'sunglow', PLAN.sun, { radius: PLAN.sun.radius });
// Grey, but a light grey: under the old one the meadow went nearly black and the boy sank into it.
const grey = sky('greySky', 'overcast', { x: 0, y: 0, z: 0 }, { sun: 0.18, light: 3.6, color: '#a9b5c1', veil: 0.8 });
const cloud = sky('rainCloud', 'stormcloud', PLAN.cloud, {
  width: PLAN.cloud.width, depth: PLAN.cloud.depth, height: PLAN.cloud.height, puffs: 140, size: 13, drift: 1.5, seed: 4,
});
/** The top and the rim of the umbrella in his fist (`seasonchild` holds it over the middle of his head): the rain stops there. */
const turned = (BOY.face * Math.PI) / 180;
const over = { x: 0, z: 0.17 * BOY.tall };
const dome = [
  BOY.x + over.x * Math.cos(turned) + over.z * Math.sin(turned), BOY.y + 1.2 * BOY.tall, BOY.z - over.x * Math.sin(turned) + over.z * Math.cos(turned),
  0.34 * BOY.tall, BOY.y + (1.2 - 0.13) * BOY.tall,
].map(n3).join(' ');
const rain = sky('rainFall', 'rainfall', PLAN.rain, {
  // A third of the drops that used to land: the splashes were the brightest things in the picture.
  width: PLAN.rain.width, depth: PLAN.rain.depth, height: PLAN.rain.height, drops: 420, near: 120, reach: 10.5, opacity: 0.5, seed: 3,
  // The puddles start when the rain does and are full while the voice is telling of them.
  // By the winter step the grass is dry again, or the fire would shine in it.
  after: 1.2, fills: 9, drains: 6, dries: 2,
  // It rains on the umbrella only while there is an umbrella (its name is up then), and on the rise, not through it.
  roofs: [`cone ${dome} #hindiUmbrella`, `box ${RISE.x} ${RISE.height} ${RISE.z} ${RISE.top * 2} ${RISE.top * 2}`],
});

const puddles = PLAN.puddles.map((puddle, i) => ({
  id: `puddle${i + 1}`, build: 'waterbody', contact: false, castShadow: false,
  params: { shape: 'pond', radius: puddle.radius, rainfed: Number(n3(puddle.radius * 1.1)), stretch: 1.5, mud: '#5a5236' },
  position: at(puddle.x, 0, puddle.z),
  rotation: `0 ${puddle.yaw} 0`,
}));
/** Two paper boats on the first puddle: they are set down once it has water in it, and sail a little. */
const boats = [
  { dx: -0.3, dz: 0.08, yaw: 70, to: 0.32, wait: 3.2 },
  { dx: 0.2, dz: -0.16, yaw: 100, to: 0.26, wait: 3.9 },
].map((boat, i) => {
  const x = PLAN.puddles[0].x + boat.dx, z = PLAN.puddles[0].z + boat.dz, y = 0.045;
  const here = { at: [x, y, z], yaw: boat.yaw, stop: true };
  return {
    ...thing(library, `boat${i + 1}`, 'realpaperboat', { x, y, z }, 0.2, boat.yaw, { contact: false, castShadow: false }),
    perform: {
      path: [
        { t: 0, ...here, size: 0.001 }, { t: boat.wait, ...here, size: 0.001 }, { t: boat.wait + 0.4, ...here, size: 1 },
        { t: 8.4, at: [x + boat.to, y, z + 0.05], yaw: boat.yaw + 14, size: 1, stop: true },
      ],
      exact: true,
    },
  };
});
const fire = {
  id: 'fire', build: 'campfire', contact: false,
  params: { radius: PLAN.fire.radius },
  position: at(...fireAt),
};

const objects = [
  rise, boy, mood,
  ...threeSign, ...summerSign, ...monsoonSign, ...umbrellaSign, ...winterSign, ...list,
  sun, grey, cloud, rain, ...puddles, ...boats, fire,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** What every step has: the rise, the light, and the boy. */
const always = [rise.id, mood.id, boy.id];

// "Hello kids! Today we will learn about the seasons.": he waves.
step(HELLO, LENGTH.hello, { show: [...always, ...ids(threeSign)] });

// "Three seasons come every year — summer, monsoon and winter.": the three cards, and he points at each.
step(THREE.say, LENGTH.three, { show: [...always, ...ids(list)] });

// "In summer the sun shines strongly, and it is very hot.": a sun cap, an ice cream, sweat.
step(SUMMER.say, LENGTH.season, { show: [...always, ...ids(summerSign), sun.id] });

// "In the monsoon the clouds come, and it rains.": he looks up, holds his palms out, and jumps for joy.
step(MONSOON.say, LENGTH.season, { show: [...always, ...ids(monsoonSign), grey.id, cloud.id, rain.id, ...ids(puddles)] });

// "In the rain we carry an umbrella. Puddles fill up on the ground.": the umbrella opens over his head; boats on the puddle.
step(UMBRELLA.say, LENGTH.season, { show: [...always, ...ids(umbrellaSign), grey.id, cloud.id, rain.id, ...ids(puddles), ...ids(boats)] });

// "In winter it is cold. The sky is grey, and we warm ourselves by a fire.": he shivers, then warms his hands.
step(WINTER.say, LENGTH.winter, { show: [...always, ...ids(winterSign), grey.id, fire.id] });

// "Summer, monsoon and winter. Three seasons, every year.": the cards again, and a wave goodbye.
step(LAST, LENGTH.last, { show: [...always, ...ids(list)] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'seasonmeadow',
  notes:
    'The three seasons, as one meadow seen in three weathers, and one boy who lives through them on one spot (`seasonchild`, app/src/builders/seasonplay.js; every step shows him). ' +
    'He stands near the child on a low grassy rise (`seasonmound`), so he is big in the picture and seen down to his shoes. ' +
    '"Hello kids!": he waves. Then three cards stand up beside him (yellow with a sun, blue with an umbrella, lilac with a woolly cap) and he points at each. ' +
    'SUMMER: a big sun, warm light; a sun cap, a big ice cream he licks, sweat. MONSOON: a light grey sky, a cloud, rain; he holds his palms out and jumps. ' +
    'UMBRELLA: it opens in his fist, over his head; a puddle fills and two paper boats sail on it. WINTER: cool light and thin mist; a red sweater, scarf and woolly cap; he shivers, then warms his hands at the fire. ' +
    'Last, the cards again and a wave. Each name hangs right of him in shallow letters. ' +
    'One grey sky (`greySky`) serves the monsoon and the winter, and one `seasonLight` colours every step: do not give each season its own, or the light stays changed afterwards. ' +
    'Words and layout both come from tools/build/seasons.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
