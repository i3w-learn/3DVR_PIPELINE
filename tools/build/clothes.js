#!/usr/bin/env node
/**
 * Lay the "our clothes" lesson out as a dressing-up play on one low stand.
 *
 *   node tools/build/clothes.js     rewrites app/stages/kapdemanch.json
 *                                   and app/lessons/evs-nur-clothes.json
 *
 * The lesson was first told in a hill-town lane: a small rail among brick
 * shops, one small garment on it, and a different person fetched from the
 * library for each step. A child had to find the clothes among the shops, and
 * nobody ever put anything ON.
 *
 * Now it is a play on a plain page (`kapdeplay`, app/src/builders/kapdeplay.js):
 * a low round stand close to the child, a clothes rail at one side with the
 * clothes hanging on it in order, and a boy, his sister and their mother, all
 * drawn in one hand. Each piece of clothing leaves the rail, shows itself BIG
 * to the class with its name beside it, and lands ON the one who wears it,
 * who then does what the line says:
 *
 *   T-SHIRT   on the boy: he and his sister kick a ball
 *   FROCK     on the girl: she twirls, and the skirt flies out
 *   KURTA     on the boy: a string of marigolds, and a diya in his hands
 *   SAREE     Mother comes; it lands on her; the children hug her
 *   UNIFORM   shirt, tie, shorts, the bag on his back; the bell rings
 * and then the PAGE changes with the season, behind the same stand:
 *   SUMMER    warm yellow, a hot sun: he fans himself, then light cotton
 *             clothes and a cap, and a glass of cool water
 *   WINTER    pale blue, snow falls: he shivers
 *   SWEATER   a sweater, a woollen cap and a muffler: warm, and snow on the cap
 *   RAIN      soft grey-blue, a cloud, rain, a puddle
 *   RAINCOAT  a yellow raincoat and gumboots; the umbrella opens, and he
 *             jumps in the puddle
 * and last, the same boy three times, each under his own bit of sky.
 *
 * The name of each step stands in one place, over the rail: solid letters,
 * all one height, with the Hindi on a card under them.
 *
 * Covers the sheet's LKG GK "Our clothes" and UKG EVS "Seasons and clothes".
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson. What is
 * said is as it was, so its recordings still fit; no step is shorter than it
 * was.
 *
 * The lane the lesson used to stand in, app/stages/pahadibazaar.json, is left
 * as it is: nothing writes it any more.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ids, signs } from '../lib/nature.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-clothes';
const STAGE = 'kapdemanch';

/** The page the stand is on, before the seasons change it. */
const PAGE = '#fdebd2';
/** The eyes of whoever is watching on a screen, above the ground they stand on. */
const EYE = 1.25;
/** How far in front of the child the middle of the stand is. */
const AWAY = 2.3;

/**
 * Where the names are. The child stands at 0 0 0, eyes 1.25 m up, looking
 * along -z. Every name stands in the same place, over the clothes rail on the
 * child's left, as high as a head can look without tipping back (25 degrees),
 * and no wider than the rail under it.
 */
const PLAN = {
  word: { x: -1.13, y: 2.48, z: -3.2, most: 0.34, widest: 2.35 },
  hindi: { y: 1.94, height: 0.45 },
};

/* ------------------------------------------------------- the place -- */

const props = [
  {
    build: 'studio', position: at(0, 0, 0), contact: false, castShadow: false,
    params: { color: PAGE, radius: 45, floor: 18, shade: '#8a5a2a', strength: 0.34 },
    _comment: 'The cream page: all there is behind and under the stand. `kapdeplay` lays its own page of the season\'s colour inside this one.',
  },
  {
    build: 'kapdeplay', position: at(0, 0, -AWAY), contact: false,
    _comment: 'The stand, the clothes rail, the boy, his sister and their mother, every piece of clothing, and the three weathers.',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'The little stage (मंच) of the clothes lesson: one low round stand in front of the child on a plain cream page (`studio`), a clothes rail at its left end, and nothing else. ' +
    '`kapdeplay` (app/src/builders/kapdeplay.js) draws all of it and plays the lesson a line a step: each piece of clothing leaves the rail, shows itself big, and lands on the boy, his sister or their mother; ' +
    'then the page itself turns yellow for summer, pale blue for winter and grey-blue for rain, with a sun, snow and rain that are drawn. ' +
    'The child is not moved: whoever is dressed stands two metres off, nearly half the picture high, a little to the right of the middle; the name of the step is always over the rail on the left. ' +
    'The sun is on the child\'s left and a little behind them, so the front of everything is in the light and a shadow falls to the right and away. ' +
    'WRITTEN BY tools/build/clothes.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6, _comment: 'Kept only for its light: the page is all that is seen.' },
  sun: { position: '-6.5 9 7.5', color: '#fff3e0', intensity: 1.35 },
  light: { sky: '#fff6e8', ground: '#ffe6c4', intensity: 0.85, _comment: 'Soft and warm: a side in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, -AWAY), contact: 0.26, contactLift: 0.014, _comment: 'The stand and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);

/**
 * Each name is the colour of the thing it names, where that can be read on
 * its page; no two that follow one another are alike; none is yellow (the
 * card under them is).
 */
const COLOURS = {
  title: '#c2185b', tshirt: '#1565c0', frock: '#d81b60', kurta: '#2e7d32', saree: '#7b2cbf', uniform: '#283593',
  summer: '#e8590c', winter: '#1d4ed8', sweater: '#c1121f', rain: '#1e40af', raincoat: '#c2410c',
};

const HELLO = { key: 'Title', word: 'CLOTHES', hindi: 'कपड़े', color: COLOURS.title, say: { en: 'Hello kids! Today we will learn about our clothes.', hi: 'नमस्ते बच्चो! आज हम अपने कपड़ों के बारे में सीखेंगे।' } };
const STEPS = {
  tshirt: { key: 'Tshirt', word: 'T-SHIRT', hindi: 'टी-शर्ट', say: { en: 'This is a T-shirt. We wear it when we play.', hi: 'यह टी-शर्ट है। खेलते समय हम इसे पहनते हैं।' } },
  frock: { key: 'Frock', word: 'FROCK', hindi: 'फ्रॉक', say: { en: 'This is a frock. Girls wear a pretty frock.', hi: 'यह फ्रॉक है। लड़कियाँ सुंदर फ्रॉक पहनती हैं।' } },
  kurta: { key: 'Kurta', word: 'KURTA', hindi: 'कुर्ता', say: { en: 'This is a kurta. We wear a kurta on festivals.', hi: 'यह कुर्ता है। त्योहार पर हम कुर्ता पहनते हैं।' } },
  saree: { key: 'Saree', word: 'SAREE', hindi: 'साड़ी', say: { en: 'This is a saree. Mother wears a saree.', hi: 'यह साड़ी है। माँ साड़ी पहनती हैं।' } },
  uniform: { key: 'Uniform', word: 'UNIFORM', hindi: 'स्कूल की वर्दी', say: { en: 'This is a school uniform. We wear it to school.', hi: 'यह स्कूल की वर्दी है। हम इसे पहनकर स्कूल जाते हैं।' } },
  summer: { key: 'Summer', word: 'SUMMER', hindi: 'गर्मी', say: { en: 'In summer the sun is hot. We wear light cotton clothes.', hi: 'गर्मी में धूप तेज़ होती है। हम हल्के सूती कपड़े पहनते हैं।' } },
  winter: { key: 'Winter', word: 'WINTER', hindi: 'सर्दी', say: { en: 'In winter it is very cold, and snow falls.', hi: 'सर्दी में बहुत ठंड होती है और बर्फ़ गिरती है।' } },
  sweater: { key: 'Sweater', word: 'SWEATER', hindi: 'स्वेटर', say: { en: 'We wear a warm sweater and a woollen cap.', hi: 'हम गरम स्वेटर और ऊनी टोपी पहनते हैं।' } },
  rain: { key: 'Rain', word: 'RAIN', hindi: 'बारिश', say: { en: 'In the rainy season it rains a lot.', hi: 'बरसात में खूब बारिश होती है।' } },
  raincoat: { key: 'Raincoat', word: 'RAINCOAT', hindi: 'रेनकोट', say: { en: 'We wear a raincoat and carry an umbrella.', hi: 'हम रेनकोट पहनते हैं और छाता लेते हैं।' } },
};
const BYE = { en: 'We wear the right clothes for every season!', hi: 'हर मौसम में हम सही कपड़े पहनते हैं!' };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, thing: 7500, weather: 8500, bye: 8000 };

// Every name is the same height: the height at which the longest of them is as wide as the rail.
const NAMES = [['title', HELLO], ...Object.entries(STEPS)];
const tall = Math.min(...NAMES.map(([, step]) => letterHeight(font, step.word, PLAN.word.most, PLAN.word.widest)));
const sign = signs(font, { ...PLAN, word: { ...PLAN.word, most: tall } });

const signsOf = {};
const objects = [];
for (const [name, step] of NAMES) {
  signsOf[name] = sign(step.key, step.word, step.hindi, COLOURS[name]);
  objects.push(...signsOf[name]);
}
// The names stand still, and are thin: they are a label on a page, not a thing in the play.
for (const o of objects) {
  if (o.build !== 'letter3d') continue;
  o.params.depth = Math.max(0.04, Math.round(o.params.height * 22) / 100);
  o.params.drop = 0;
  o.params.float = false;
}

const { steps, add: step } = stepsFor(LESSON, tables, old);

step(HELLO.say, LENGTH.hello, { show: ids(signsOf.title) });
for (const name of ['tshirt', 'frock', 'kurta', 'saree', 'uniform']) step(STEPS[name].say, LENGTH.thing, { show: ids(signsOf[name]) });
for (const name of ['summer', 'winter', 'sweater', 'rain', 'raincoat']) step(STEPS[name].say, LENGTH.weather, { show: ids(signsOf[name]) });
step(BYE, LENGTH.bye, { show: ids(signsOf.title) });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Our clothes, as a dressing-up play on one low round stand on a plain page; the child is not moved. ' +
    'The stand, the clothes rail, the boy, his sister, their mother, every piece of clothing and the weather are drawn by `kapdeplay` (app/src/builders/kapdeplay.js), and each line is seen as it is said. ' +
    'Step 1, the two children wave under CLOTHES, and the clothes hop along the rail. ' +
    'Steps 2 to 6, one piece of clothing a step leaves the rail, shows itself big beside its name, and lands on its wearer: ' +
    'T-SHIRT on the boy (he and his sister kick a ball), FROCK on the girl (she twirls and the skirt flies out), KURTA on the boy (marigolds overhead and a diya in his hands), ' +
    'SAREE on Mother (the children hug her), UNIFORM on the boy (shirt, tie, shorts, the bag on his back; his sister rings the bell and he marches). ' +
    'Steps 7 to 11, the page changes with the season: SUMMER (yellow, a hot sun; he fans himself, changes into light cotton and a cap, drinks water), ' +
    'WINTER (pale blue, snow; he shivers), SWEATER (sweater, woollen cap and muffler; he is warm, snow lands on the cap), ' +
    'RAIN (grey-blue, a cloud, rain, a puddle), RAINCOAT (yellow raincoat, gumboots, the umbrella opens and he jumps in the puddle). ' +
    'Step 12, the same boy three times, in summer, winter and rain clothes, each under his own bit of sky, all waving. ' +
    'Each name stands in one place over the rail, in solid letters of one height, with its Hindi on a card. ' +
    'Covers the sheet\'s LKG GK "Our clothes" and UKG EVS "Seasons and clothes". ' +
    'Words, layout and the place all come from tools/build/clothes.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}; names ${tall} m tall`);
