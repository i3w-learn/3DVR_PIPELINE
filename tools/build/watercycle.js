#!/usr/bin/env node
/**
 * Lay the water cycle out as a little play, and write its place.
 *
 *   node tools/build/watercycle.js
 *     writes app/stages/jalchakra.json and app/lessons/evs-ukg-water-cycle.json
 *
 * "Sun heats the sea, clouds form, rain falls" (the voice says pond). One
 * picture stays from first to last, and the water is followed with the eyes
 * all the way round it: one plain page whose colour is the weather, one round
 * pond in a low green stand, one child beside it with a paper boat on the
 * water and an umbrella in the grass, the sun and one cloud. All of it is
 * drawn by `jalchakra` (app/src/builders/jalchakra.js), which plays each
 * sentence as it is said:
 *
 *   ... where rain comes from   a small cloud drifts over; one drop falls into the child's hand
 *   The sun warms the water     the sun comes in big, its light reaches the pond, the water glitters
 *   ... vapour ... up, up       wisps lift off the water and climb; the pond sinks to its lowest
 *   High up it is cold ...      the page turns cold high up; the wisps curl together into a cloud
 *   ... heavy and grey ...      the same cloud swells, greys, sags, and rains; the umbrella opens
 *   ... it all begins once more the pond fills to its pebbles, the sun peeps out, new wisps rise
 *
 * ## The words
 *
 * One name a step, in one fixed place up on the left: solid letters of one
 * height (the objects below), and the Hindi on a white card under them
 * (written by `jalchakra`). Each comes in about when the voice says it; the
 * four languages say it at different seconds, so the second is one that suits
 * all four. WATER CYCLE is two rows, so its letters are as tall as the rest.
 *
 * The lesson's sentences are written HERE, in English and Hindi (`say`), and
 * are the ones it always had: no recording changes, and no step is shorter
 * than it was. Marathi and Odia come from raw/translations/. A clip is named
 * after its step, so adding or moving a step means recording again from there.
 *
 * The pond the lesson used to stand by (app/stages/pondside.json) is another
 * lesson's too, and is left as it was; so are the builders that drew its sun,
 * vapour and rain there (waterround.js, rainfall.js and others).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-water-cycle';
const STAGE = 'jalchakra';

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, thing: 8000, round: 10000 };

/**
 * The six steps. `wait` is the second its name comes in. The sentences are
 * the ones the lesson always had.
 */
const STEPS = [
  { key: 'First', rows: ['RAIN'], hindi: 'बारिश', ink: 'rain', wait: 2.0, length: LENGTH.hello,
    say: { en: 'Hello kids! Today we will see where rain comes from.', hi: 'नमस्ते बच्चो! आज हम देखेंगे कि बारिश कहाँ से आती है।' } },
  { key: 'Sun', rows: ['SUN'], hindi: 'सूरज', ink: 'sun', wait: 0.1, length: LENGTH.thing,
    say: { en: 'The sun warms the water in the pond.', hi: 'सूरज तालाब के पानी को गरम करता है।' } },
  { key: 'Vapour', rows: ['VAPOUR'], hindi: 'भाप', ink: 'vapour', wait: 0.9, length: LENGTH.thing,
    say: { en: 'The warm water turns into vapour and rises up, up into the sky.', hi: 'गरम पानी भाप बनकर ऊपर उठता है।' } },
  { key: 'Cloud', rows: ['CLOUD'], hindi: 'बादल', ink: 'cloud', wait: 1.7, length: LENGTH.thing,
    say: { en: 'High up it is cold, and the vapour becomes a cloud.', hi: 'ऊपर ठंडा होकर भाप बादल बन जाती है।' } },
  { key: 'Rain', rows: ['RAIN'], hindi: 'बारिश', ink: 'rain', wait: 1.6, length: LENGTH.thing,
    say: { en: 'The cloud grows heavy and grey — and down comes the rain.', hi: 'बादल भारी होता है, और बारिश होती है।' } },
  { key: 'Round', rows: ['WATER', 'CYCLE'], hindi: 'जल चक्र', ink: 'round', wait: 2.7, length: LENGTH.round,
    say: { en: 'The rain fills the pond again. And then it all begins once more.', hi: 'बारिश तालाब को फिर भर देती है। और यह फिर से शुरू होता है।' } },
];

/** Each name's colour: the letters' face and sides, and its card's edge. */
const INK = {
  rain: ['#0b5fc4', '#084590', '#1c6fd0'],
  sun: ['#f29a00', '#b06a00', '#f5a300'],
  vapour: ['#0a7f8c', '#075a64', '#1694a3'],
  cloud: ['#5a50b8', '#3d3588', '#6f66c9'],
  round: ['#0b5fc4', '#084590', '#1c6fd0'],
};

/* ---------------------------------------------------------------- place -- */

const PAGE = '#bfe3fa';
/** The eyes of whoever is watching on a screen, above the ground they stand on. */
const EYE = 1.25;
/** The stand: how high its top is, and how far its middle is from the child. */
const TOP = 0.45, AWAY = 2.75;
/** In the teacher's flat view (1280 by 720, horizon at 360) a thing a metre tall a metre off is this many pixels. */
const FOCAL = 437;
const seen = (px, py, away) => [((px - 640) / FOCAL) * away, EYE + ((360 - py) / FOCAL) * away, -away];

/** The name: where the middle of its foot is seen and how far off; how tall and wide it may be; a second row and the card under it (metres down). */
const SIGN = { x: 308, y: 112, away: 6, most: 0.72, widest: 3.7, row: 0.92, card: 0.78, drop: 0.14 };

const font = await loadFont();
const tables = await loadTables();
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));

const FOOT = seen(SIGN.x, SIGN.y, SIGN.away);
/** One letter height for every name: what lets the widest of them fit. */
const TALL = Math.min(...STEPS.flatMap((s) => s.rows).map((word) => letterHeight(font, word, SIGN.most, SIGN.widest)));

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const { key, rows, ink, wait, length, say } of STEPS) {
  const named = rows.map((char, i) => ({
    id: `word${key}${i || ''}`, build: 'letter3d', contact: false, castShadow: false,
    params: { char, height: TALL, depth: 0.11, drop: 0.3, wait: wait + i * 0.2, color: INK[ink][0], side: INK[ink][1], float: false, shadow: false, spacing: SPACING },
    position: at(FOOT[0], FOOT[1] - i * SIGN.row, FOOT[2]),
  }));
  objects.push(...named);
  step(say, length, { show: named.map((thing) => thing.id) });
}

// No step may be shorter than the lesson had it, or say anything else.
steps.forEach((made, i) => {
  const was = old.steps[i];
  if (made.duration < was.duration || JSON.stringify(made.script) !== JSON.stringify(was.script)) throw new Error(`${LESSON}: step ${i + 1} would be shorter, or say something else, than it did`);
});

/* ---------------------------------------------------------------- stage -- */

const props = [
  {
    build: 'studio', position: at(0, 0, 0), contact: false, castShadow: false,
    params: { color: PAGE, radius: 45, floor: 18, shade: '#4f7fa8', strength: 0.2 },
    _comment: 'The plain page: all there is behind and under the stand. `jalchakra` paints the weather\'s colour over it.',
  },
  {
    build: 'jalchakra', position: at(0, TOP, -AWAY), contact: false,
    params: {
      eye: { x: 0, y: EYE - TOP, z: AWAY },
      names: STEPS.map((s) => s.hindi),
      edges: STEPS.map((s) => INK[s.ink][2]),
      waits: STEPS.map((s) => s.wait),
      rows: STEPS.map((s) => s.rows.length),
      card: { x: SIGN.x, y: Math.round(SIGN.y + (SIGN.drop * FOCAL) / SIGN.away), z: SIGN.away },
      tall: SIGN.card, row: SIGN.row,
    },
    _comment: 'The stand, the pond and the paper boat, the child and the umbrella, the sun, the vapour, the cloud and the rain.',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'The place of the water cycle lesson (जल चक्र): one plain page whose colour is the weather, and one low green stand in front of the child with one round pond in it and one built child beside it. ' +
    '`jalchakra` (app/src/builders/jalchakra.js) draws all of it and plays the lesson a sentence a step: the sun warms the pond, vapour climbs off it, a cloud is made of the vapour, the cloud rains, the pond fills, and it begins again. ' +
    'The child is not moved: the stand\'s top is 0.45 m up and its middle 2.75 m off. The light is on the right, where the drawn sun is. ' +
    'WRITTEN BY tools/build/watercycle.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.28, _comment: 'Kept only for its light: the plain page is all that is seen.' },
  sun: { position: '6 9 7.5', color: '#fffaf0', intensity: 1.12 },
  light: { sky: '#f6fbff', ground: '#e3f4d6', intensity: 0.7, _comment: 'Soft and even: a side in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, -AWAY), contact: 0.26, contactLift: 0.014, _comment: 'The stand and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};

/* --------------------------------------------------------------- lesson -- */

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'The water cycle as one picture in which the water is followed all the way round (sheet topic "Water cycle"). The child is not moved. ' +
    'One plain page whose colour is the weather, one round pond in a low green stand, one child with a paper boat and an umbrella: all drawn and played by `jalchakra` (app/src/builders/jalchakra.js). ' +
    'Step 1, a small cloud drifts over and one drop falls into the child\'s hand. Step 2, the sun comes in big and its light reaches the pond, which glitters and stands a little lower. ' +
    'Step 3, wisps of vapour lift off the water and climb the whole height of the picture while the pond sinks to its lowest. Step 4, the page turns cold high up and the wisps curl together into a white cloud, bigger with each that joins. ' +
    'Step 5, that cloud swells, turns grey, sags, puffs its cheeks and rains; the umbrella pops open. Step 6, the pond fills to its pebbles with the boat riding up on it, the rain stops, the sun peeps out, and the first new wisps rise. ' +
    'How full the pond is shows three ways: the white pebbles stand at the full line, a stone in the water has a white band there, and the boat rides on it. ' +
    'Each step has one name in one place, up on the left: solid letters (the objects below) and its Hindi on a white card (written by `jalchakra`). ' +
    'Words and layout both come from tools/build/watercycle.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, letters ${TALL} m, steps ${steps.map((s) => s.duration).join(' ')}`);
