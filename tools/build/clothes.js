#!/usr/bin/env node
/**
 * Lay the "our clothes" lesson out in a hill-town bazaar.
 *
 *   node tools/build/clothes.js     rewrites app/stages/pahadibazaar.json
 *                                   and app/lessons/evs-nur-clothes.json
 *
 * The child stands in the stone lane of a small hill town, in front of a
 * cloth seller's stall, with shops down both sides, fir trees between them,
 * and mountains with snow on their tops all round. A hill town is the one
 * place in India that has all three weathers the lesson needs: a hot sun in
 * summer, snow in winter and heavy rain in the monsoon.
 *
 * "Hello kids!", then ONE piece of clothing at a time, the voice naming it:
 *   T-SHIRT   on a hanger on the seller's rail
 *   FROCK     on the rail
 *   KURTA     on the seller's dummy
 *   SAREE     worn by a mother, who comes to the stall
 *   UNIFORM   worn by a schoolboy
 * then which to wear when, and the weather really changes:
 *   SUMMER    a strong sun, dark shadows: light cotton clothes on the rail
 *   WINTER    the sky goes grey, snow falls and settles white on the lane
 *   SWEATER   still snowing: a sweater on the rail and a woollen cap
 *   RAIN      the sky stays grey, rain comes down and splashes, puddles fill
 *   RAINCOAT  still raining: a girl in a yellow raincoat under an umbrella
 * and last, the right clothes for every season, in the sun again.
 *
 * Covers the sheet's LKG GK "Our clothes" and UKG EVS "Seasons and clothes".
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { INK, ids, signs, sky, thing } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-nur-clothes';
const STAGE = 'pahadibazaar';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };

/**
 * Where things are. The child stands at 0 0 0, eyes 1.25 m up, looking along
 * -z. The seller's rail stands in front of them in the lane; each piece of
 * clothing hangs on it, or stands where the rail was. The names hang over it.
 */
const PLAN = {
  word: { x: 0, y: 2.5, z: -3.7, most: 0.56, widest: 3.2 },
  hindi: { y: 1.98, height: 0.4 },
  rack: { x: 0, z: -2.45, tall: 1.6 },
  /** Where a thing on a hanger hangs from: the middle of the rail's bar. */
  hook: { x: 0, y: 1.5, z: -2.45 },
  /** The small table on the child's right, for the woollen cap. */
  table: { x: 0.95, z: -2.45, scale: [0.42, 0.95, 0.5] },
  sun: { x: -40, y: 34, z: -52, radius: 4.4 },
  cloud: { x: 0, y: 17, z: -30, width: 100, depth: 18, height: 8 },
  rain: { x: 0, y: 0, z: -5, width: 30, depth: 26, height: 13 },
  person: { x: 0, z: -2.9 },
  raincoat: { x: -0.25, z: -2.6, tall: 1.1 },
  /** Held in the raincoat girl's hand, over her head: its handle is at `up`. */
  umbrella: { right: 0.24, near: 0.08, up: 0.5, tall: 1.4, wide: 0.65, rim: 0.735 },
  puddles: [
    { x: 0.9, z: -3.4, radius: 0.6, yaw: 10 },
    { x: -1.9, z: -4.6, radius: 0.5, yaw: -25 },
    { x: 2.4, z: -5.2, radius: 0.62, yaw: 30 },
  ],
};

/* ------------------------------------------------------- the place -- */

const prop = (model, x, z, turn = 0, size = 1, more = {}) => ({
  model: need(model), position: at(x, 0, z), rotation: `0 ${turn} 0`,
  ...(size === 1 ? {} : { scale: at(size, size, size) }), contact: false, ...more,
});

/** A house at the edge of the lane is outside the sun's shadow box: its shadow would not be drawn anyway. */
const NOSHADOW = { castShadow: false };

const props = [
  // The lane's stone paving, from house to house and well past them. The dark road under it was black and
  // blotched in the sun; this is a mid grey stone, pale enough to show a shadow and dark enough to show snow.
  {
    build: 'path', position: '0 0 -4', contact: false, castShadow: false,
    params: { length: 120, width: 80, kerb: 0, surface: 'paving', tint: '#a9a399', repeat: 84 },
  },
  // The mountains all round, and the snow peaks over them (the snow camp's, further off and lower).
  { model: need('realrange'), position: '0 -0.5 -110', rotation: '0 90 0', scale: '0.32 0.9 0.32', contact: false, castShadow: false },
  { model: need('realrange'), position: '112 -0.5 4', rotation: '0 182 0', scale: '0.32 0.85 0.32', contact: false, castShadow: false },
  { model: need('realrange'), position: '-112 -0.5 4', rotation: '0 358 0', scale: '0.32 0.9 0.32', contact: false, castShadow: false },
  { model: need('realpeak'), position: '62 -0.5 -92', rotation: '0 138 0', scale: '0.4 1.25 0.4', contact: false, castShadow: false },
  { model: need('realpeak'), position: '-70 -0.5 -86', rotation: '0 180 0', scale: '0.4 1.2 0.4', contact: false, castShadow: false },
  // Firs on the slopes beyond the town.
  { build: 'treeline', position: '0 0 0', contact: false, castShadow: false, params: { model: 'realfirfar', count: 22, inner: 24, outer: 70, arc: 360, facing: 0, height: 9, seed: 21 } },
  // Straight ahead, the cloth seller's shop, its stall out in the lane in front of it.
  prop('realshophouse', 0, -15.5, 0, 1, NOSHADOW),
  prop('realclothstall', 0, -9.2, 0, 1.15),
  // Down the left of the lane, shops facing across it.
  prop('realbrickshop', -9.2, -5, 90, 1, NOSHADOW),
  prop('realoldhouse', -9.4, -14.5, 90, 1, NOSHADOW),
  prop('realoldhouse', -9.4, 5.5, 90, 1, NOSHADOW),
  // Down the right.
  prop('realbrickshop', 9.4, -5.5, -90, 1, NOSHADOW),
  prop('realbrickshop', 9.4, -15, -90, 1, NOSHADOW),
  prop('realoldhouse', 9.4, 5, -90, 1, NOSHADOW),
  // Behind the child, the lane goes on between two more.
  prop('realbrickshop', -4.8, 14, 180, 1, NOSHADOW),
  prop('realoldhouse', 5.2, 14, 180, 1, NOSHADOW),
  // and the lane turns away behind a third, so it does not run on to a bare horizon.
  prop('realbrickshop', 0.4, 22.5, 180, 1, NOSHADOW),
  // Firs in the gaps between the houses, as a hill town has them.
  prop('realfir', -7.6, -10.2, 20, 1.1),
  prop('realfir', 7.8, -10.4, 70, 1.15),
  // The lane's own things.
  prop('realwoodbench', -5.6, -2.2, 90),
  prop('realpottedplant', 5.8, -2.4, 40, 0.8),
  prop('realpottedplant', -5.9, -8, 120, 0.85),
];

const stage = {
  id: STAGE,
  _comment:
    'The stone lane of a small hill town (a pahadi bazaar), for the clothes lesson: paving underfoot, a cloth seller\'s shop straight ahead with its stall out in the lane, shops and old houses down both sides, fir trees in the gaps, and all round, over the roofs, mountains with snow on their peaks. ' +
    'No grass and no green lawn (Manas, 16 December 2026: too many lessons look out on the same green); the horizon is mountains and snow, not the meadow hills. ' +
    'A hill town is chosen because it really has all three weathers the lesson shows: a hot sun, snow, and monsoon rain. ' +
    'WRITTEN BY tools/build/clothes.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, turn: 5, _comment: 'Dimmed so the sun, not the sky, lights the lane: that is what makes a shadow dark.' },
  ground: { color: 'asphalt_color.jpg', normal: 'asphalt_normal.jpg', rough: 'asphalt_rough.jpg', ao: 'asphalt_ao.jpg', repeat: 40, _comment: 'A dark road, not pale paving: the snow that settles on it and the rain that wets it both have to show.' },
  sun: {
    position: '-9 11 7', color: '#fff3e0', intensity: 2.3,
    _comment: 'To the child\'s left and a little behind: what stands at the rail is lit from the front, and its shadow falls to the right and away across the paving.',
  },
  light: { sky: '#e6edf4', ground: '#b8ad9c', intensity: 0.26 },
  fog: { color: '#dbe4ec', near: 60, far: 220 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: '0 0 -3', contactLift: 0.015, _comment: 'A small box round the rail and the people at it, so their shadows are sharp.' },
  // A step back from the rail, so its feet and a standing person's are well inside a flat screen's picture.
  start: { position: '0 1.25 0.6', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, PLAN);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);

/** No two names that follow one another are alike; none is yellow (the card under them is). */
const COLOURS = {
  title: '#c2185b', tshirt: '#1565c0', frock: '#d81b60', kurta: '#2e7d32', saree: '#b4531c', uniform: '#283593',
  summer: INK.sun, winter: INK.cold, sweater: '#8e2440', rain: INK.rain, raincoat: '#7b2fb5',
};

const HELLO = { key: 'Title', word: 'CLOTHES', hindi: 'कपड़े', color: COLOURS.title, say: { en: 'Hello kids! Today we will learn about our clothes.', hi: 'नमस्ते बच्चो! आज हम अपने कपड़ों के बारे में सीखेंगे।' } };
const STEPS = {
  tshirt: { key: 'Tshirt', word: 'T-SHIRT', hindi: 'टी-शर्ट', say: { en: 'This is a T-shirt. We wear it when we play.', hi: 'यह टी-शर्ट है। खेलते समय हम इसे पहनते हैं।' } },
  frock: { key: 'Frock', word: 'FROCK', hindi: 'फ्रॉक', say: { en: 'This is a frock. Girls wear a pretty frock.', hi: 'यह फ्रॉक है। लड़कियाँ सुंदर फ्रॉक पहनती हैं।' } },
  kurta: { key: 'Kurta', word: 'KURTA', hindi: 'कुर्ता', say: { en: 'This is a kurta. We wear a kurta on festivals.', hi: 'यह कुर्ता है। त्योहार पर हम कुर्ता पहनते हैं।' } },
  saree: { key: 'Saree', word: 'SAREE', hindi: 'साड़ी', say: { en: 'This is a saree. Mother wears a saree.', hi: 'यह साड़ी है। माँ साड़ी पहनती हैं।' } },
  uniform: { key: 'Uniform', word: 'UNIFORM', hindi: 'स्कूल की वर्दी', say: { en: 'This is a school uniform. We wear it to school.', hi: 'यह स्कूल की वर्दी है। हम इसे पहनकर स्कूल जाते हैं।' } },
  summer: { key: 'Summer', word: 'SUMMER', hindi: 'गर्मी', side: INK.sunEdge, say: { en: 'In summer the sun is hot. We wear light cotton clothes.', hi: 'गर्मी में धूप तेज़ होती है। हम हल्के सूती कपड़े पहनते हैं।' } },
  winter: { key: 'Winter', word: 'WINTER', hindi: 'सर्दी', say: { en: 'In winter it is very cold, and snow falls.', hi: 'सर्दी में बहुत ठंड होती है और बर्फ़ गिरती है।' } },
  sweater: { key: 'Sweater', word: 'SWEATER', hindi: 'स्वेटर', say: { en: 'We wear a warm sweater and a woollen cap.', hi: 'हम गरम स्वेटर और ऊनी टोपी पहनते हैं।' } },
  rain: { key: 'Rain', word: 'RAIN', hindi: 'बारिश', say: { en: 'In the rainy season it rains a lot.', hi: 'बरसात में खूब बारिश होती है।' } },
  raincoat: { key: 'Raincoat', word: 'RAINCOAT', hindi: 'रेनकोट', say: { en: 'We wear a raincoat and carry an umbrella.', hi: 'हम रेनकोट पहनते हैं और छाता लेते हैं।' } },
};
const BYE = { en: 'We wear the right clothes for every season!', hi: 'हर मौसम में हम सही कपड़े पहनते हैं!' };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, thing: 7500, weather: 8500, bye: 8000 };

const signsOf = {};
const allSigns = [];
for (const [name, step] of [['title', HELLO], ...Object.entries(STEPS)]) {
  signsOf[name] = sign(step.key, step.word, step.hindi, COLOURS[name], step.side ? { side: step.side } : {});
  allSigns.push(...signsOf[name]);
}

// The seller's rail, and what hangs on it. A thing on a hanger is placed by its top: the hook.
const rack = thing(library, 'rack', need('realclothrack'), PLAN.rack, PLAN.rack.tall, 90, { contact: false });
const hanging = (id, model, tall, yaw = 0, drop = 0) => thing(
  library, id, need(model), { x: PLAN.hook.x, y: PLAN.hook.y - tall - drop, z: PLAN.hook.z }, tall, yaw, { contact: false, arrive: 'pop' },
);
const tshirt = hanging('tshirt', 'realtshirthanger', 0.8);
const frock = hanging('frock', 'realkidfrock', 0.78, 0, 0.06);
const sweater = hanging('sweater', 'realsweater', 0.62, 0, 0.08);

const kurta = thing(library, 'kurta', need('realkurta'), { x: PLAN.person.x, z: PLAN.person.z }, 1.75, -90, { arrive: 'pop' });
const saree = thing(library, 'saree', need('realsareewoman'), { x: PLAN.person.x, z: PLAN.person.z }, 1.6, 0, { arrive: 'pop' });
// The schoolboy is the school's own (app/src/builders/clothesfolk.js): its children come in the school's uniform, a white shirt and navy below.
const uniform = { id: 'uniform', build: 'clothesfolk', position: at(PLAN.person.x, 0, PLAN.person.z + 0.3), params: { kind: 'boy', height: 1.12, pose: 'wave' }, arrive: 'pop' };

const TOP = library.realwoodtable.height * PLAN.table.scale[1];
const table = { id: 'capTable', model: need('realwoodtable'), position: at(PLAN.table.x, 0, PLAN.table.z), scale: PLAN.table.scale.map(n3).join(' '), contact: false };
const cap = thing(library, 'cap', need('realwoolcap'), { x: PLAN.table.x, y: TOP, z: PLAN.table.z }, 0.36, -20, { contact: false, arrive: 'pop' });

// The weather. (Not `sun`: the land's own sun light is the page's `#sun`.)
const sunDisc = sky('sunDisc', 'sunglow', PLAN.sun, { radius: PLAN.sun.radius });
const grey = sky('greySky', 'overcast', { x: 0, y: 0, z: 0 });
const cloud = sky('rainCloud', 'stormcloud', PLAN.cloud, {
  width: PLAN.cloud.width, depth: PLAN.cloud.depth, height: PLAN.cloud.height, puffs: 140, size: 13, drift: 1.5, seed: 4,
});
const snowfall = sky('snowFall', 'snowfall', { x: 0, y: 0, z: -3 }, { count: 520, radius: 13, ceiling: 10, speed: 0.6, size: 0.08 });
const snowCover = sky('snowCover', 'snowsettle', { x: 0, y: 0.012, z: -3 }, { radius: 11, fills: 7, most: 0.9 });

const girl = thing(library, 'raincoatGirl', need('realraincoatgirl'), PLAN.raincoat, PLAN.raincoat.tall, 0, { arrive: 'pop' });
const held = { x: PLAN.raincoat.x + PLAN.umbrella.right, y: PLAN.umbrella.up, z: PLAN.raincoat.z + PLAN.umbrella.near };
const dome = [held.x, held.y + PLAN.umbrella.tall, held.z, PLAN.umbrella.wide, held.y + PLAN.umbrella.tall * PLAN.umbrella.rim].map(n3).join(' ');
const umbrella = thing(library, 'umbrella', need('realumbrella'), held, PLAN.umbrella.tall, 20, { arrive: 'pop', contact: false });
const rain = sky('rainFall', 'rainfall', PLAN.rain, {
  width: PLAN.rain.width, depth: PLAN.rain.depth, height: PLAN.rain.height, drops: 520, near: 340, reach: 10.5, seed: 5,
  after: 1.2, fills: 12, drains: 6, dries: 2,
  roofs: [`cone ${dome} #umbrella`],
});
const puddles = PLAN.puddles.map((puddle, i) => ({
  id: `puddle${i + 1}`, build: 'waterbody', contact: false, castShadow: false,
  params: { shape: 'pond', radius: puddle.radius, rainfed: Number(n3(puddle.radius * 1.1)), stretch: 1.5, mud: '#5a5650' },
  position: at(puddle.x, 0, puddle.z),
  rotation: `0 ${puddle.yaw} 0`,
}));


const objects = [
  ...allSigns, rack, tshirt, frock, sweater, kurta, saree, uniform,
  table, cap, sunDisc, grey, cloud, snowfall, snowCover, girl, umbrella, rain, ...puddles,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO.say, LENGTH.hello, { show: [...ids(signsOf.title), rack.id] });
step(STEPS.tshirt.say, LENGTH.thing, { show: [...ids(signsOf.tshirt), rack.id, tshirt.id] });
step(STEPS.frock.say, LENGTH.thing, { show: [...ids(signsOf.frock), rack.id, frock.id] });
step(STEPS.kurta.say, LENGTH.thing, { show: [...ids(signsOf.kurta), kurta.id] });
step(STEPS.saree.say, LENGTH.thing, { show: [...ids(signsOf.saree), saree.id] });
step(STEPS.uniform.say, LENGTH.thing, { show: [...ids(signsOf.uniform), uniform.id] });
step(STEPS.summer.say, LENGTH.weather, { show: [...ids(signsOf.summer), sunDisc.id, rack.id, tshirt.id] });
step(STEPS.winter.say, LENGTH.weather, { show: [...ids(signsOf.winter), grey.id, snowfall.id, snowCover.id, rack.id] });
step(STEPS.sweater.say, LENGTH.weather, { show: [...ids(signsOf.sweater), grey.id, snowfall.id, snowCover.id, rack.id, sweater.id, table.id, cap.id] });
step(STEPS.rain.say, LENGTH.weather, { show: [...ids(signsOf.rain), grey.id, cloud.id, rain.id, ...ids(puddles)] });
step(STEPS.raincoat.say, LENGTH.weather, { show: [...ids(signsOf.raincoat), grey.id, cloud.id, rain.id, ...ids(puddles), girl.id, umbrella.id] });
step(BYE, LENGTH.bye, { show: [...ids(signsOf.title), sunDisc.id, rack.id, frock.id] });

/** The checker allows a place four different models; a hill town is known by more. */
const BUDGET = {
  triangles: 215000,
  distinctProps: 11,
  why:
    'A hill-town lane is known by its things: the mountains and the snow peaks, far firs, near firs, the cloth stall, two kinds of shop and an old house, a bench and pots. ' +
    'All are light (the shops and houses are under 2,000 triangles each; the mountains 8,500). ' +
    'Each step adds one piece of clothing or one person; the heaviest are the mother in the saree and the girl in the raincoat, 15,000 triangles each, never shown together. ' +
    'The checker adds up every piece of clothing and every person as if all stood there at once; no step shows more than two of them, so what is on screen at any moment is well under this. ' +
    'The sun, cloud, rain, snow and the snow on the lane are drawn.',
};

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Our clothes, in the stone lane of a hill town, at a cloth seller\'s rail, ONE thing at a time. "Hello kids!" first, under CLOTHES. ' +
    'Then T-SHIRT and FROCK on hangers on the rail, KURTA on the seller\'s dummy, SAREE worn by a mother, UNIFORM worn by a schoolboy. ' +
    'Then which clothes for which weather, and the weather really changes: SUMMER (strong sun, dark shadows; T-shirt and frock, light cotton), ' +
    'WINTER (the sky goes grey, snow falls and settles white on the lane), SWEATER (still snowing; a sweater on the rail and a woollen cap on the table), ' +
    'RAIN (grey sky, a cloud, rain that splashes, puddles fill), RAINCOAT (still raining; a girl in a yellow raincoat under an umbrella the rain breaks on). ' +
    'Last, the right clothes for every season, in the sun again. Each name hangs in solid letters with its Hindi on a card. ' +
    'Covers the sheet\'s LKG GK "Our clothes" and UKG EVS "Seasons and clothes". ' +
    'One grey sky (`greySky`) serves winter and rain, as in the seasons lesson. The snow on the lane is app/src/builders/snowsettle.js. ' +
    'Words, layout and the place all come from tools/build/clothes.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
