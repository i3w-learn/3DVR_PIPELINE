#!/usr/bin/env node
/**
 * Lay out the land-and-water-forms lesson: a big toy model of the land, seen
 * from the wall of a toy fort.
 *
 *   node tools/build/landforms.js   writes app/stages/dhartinaksha.json
 *                                   and app/lessons/gk-ukg-land-water-forms.json
 *
 * The place is one plain sky-blue page (app/src/builders/studio.js). In front
 * of the child is one model like a relief map on a sloping table: mountains
 * at the back in the middle, hills to the right, the desert at the far right,
 * the plain down in front, a river from the mountains to the sea, a lake, the
 * sea on the left with an island, and the deep blue ocean beyond it. That is
 * where the voice says each of them is.
 *
 * A step names one form. Its place on the model lights up and rises, and a
 * big copy of it comes out and stands near the child with its word, and does
 * what the voice says: the mountain grows and snow settles on it, the plain
 * stretches wide and a farmer's crops spring up, a camel walks over the sand,
 * a light runs down the river to the sea, the land lights up all round the
 * lake and the water all round the island, the sea's waves spread and the
 * ocean's spread wider. In the last step the land turns gold, one form at a
 * time as it is named, and the water blue. All of it is drawn and moved by
 * app/src/builders/bhoomimodel.js.
 *
 * It was a real-looking view from a stone bastion (app/stages/burjnazara.json,
 * app/src/builders/landforms.js, both still there): each form was a small far
 * piece of a photographed-looking land, and an arrow pointed at it.
 *
 * THE WORDS ARE FIXED: the clips are recorded and cannot be made again. The
 * four languages say each word at a different second, so TIMES below has a
 * table for each, read off the clips (where each burst of sound starts).
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (gk-ukg-land-water-forms-s04.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { n3 } from '../lib/shelf.js';

const LESSON = 'gk-ukg-land-water-forms';
const STAGE = 'dhartinaksha';
/** The page: one soft sky colour, a little deeper than the snow and the foam. */
const PAGE = '#b7ddf5';

/** When each word is said, in seconds from the start of the step, in each language. */
const TIMES = {
  hello: {
    en: { land: 5.5, water: 6.6 }, hi: { land: 7.3, water: 8.0 }, mr: { land: 8.0, water: 9.0 }, or: { land: 8.0, water: 8.9 },
  },
  mountain: {
    en: { look: 0.4, name: 1.3, high: 3.3, snow: 5.2 }, hi: { look: 0.3, name: 0.7, high: 3.4, snow: 5.8 },
    mr: { look: 0.2, name: 0.8, high: 3.0, snow: 6.4 }, or: { look: 0.3, name: 0.9, high: 2.7, snow: 5.5 },
  },
  hill: {
    en: { look: 0.6, name: 1.9, small: 4.3 }, hi: { look: 0.3, name: 1.8, small: 5.3 }, mr: { look: 0.3, name: 1.9, small: 7.1 }, or: { look: 0.3, name: 2.6, small: 6.1 },
  },
  plain: {
    en: { look: 0.4, name: 1.5, flat: 3.0, farm: 4.7, crop: 5.2 }, hi: { look: 0.3, name: 1.1, flat: 3.0, farm: 5.2, crop: 6.1 },
    mr: { look: 0.2, name: 1.2, flat: 3.5, farm: 6.8, crop: 7.5 }, or: { look: 0.3, name: 1.4, flat: 3.8, farm: 6.2, crop: 7.2 },
  },
  desert: {
    en: { look: 0.6, name: 2.3, water: 5.1, camel: 6.5 }, hi: { look: 0.4, name: 2.3, water: 5.7, camel: 7.5 },
    mr: { look: 0.3, name: 2.6, water: 6.5, camel: 8.6 }, or: { look: 0.3, name: 3.3, water: 7.1, camel: 9.0 },
  },
  river: {
    en: { look: 0.3, name: 0.8, from: 2.2, across: 3.9, sea: 5.3, done: 6.5 }, hi: { look: 0.2, name: 0.6, from: 2.6, across: 4.1, sea: 5.5, done: 6.7 },
    mr: { look: 0.2, name: 0.5, from: 2.4, across: 4.1, sea: 5.9, done: 7.2 }, or: { look: 0.2, name: 0.6, from: 2.4, across: 3.9, sea: 5.3, done: 6.8 },
  },
  lake: {
    en: { look: 0.3, name: 0.9, water: 2.0, round: 2.9, boat: 4.5 }, hi: { look: 0.2, name: 0.6, water: 3.3, round: 1.6, boat: 4.9 },
    mr: { look: 0.2, name: 0.5, water: 3.7, round: 1.8, boat: 5.4 }, or: { look: 0.2, name: 0.6, water: 4.1, round: 1.8, boat: 5.8 },
  },
  sea: {
    en: { look: 0.5, name: 2.0, big: 3.3, salty: 5.0, boats: 6.3 }, hi: { look: 0.3, name: 2.2, big: 3.7, salty: 5.4, boats: 6.9 },
    mr: { look: 0.3, name: 2.0, big: 3.5, salty: 6.0, boats: 7.7 }, or: { look: 0.3, name: 2.4, big: 4.3, salty: 6.7, boats: 8.0 },
  },
  island: {
    en: { look: 0.3, name: 0.9, land: 2.0, round: 2.8, house: 4.6 }, hi: { look: 0.2, name: 0.6, land: 3.5, round: 1.7, house: 5.3 },
    mr: { look: 0.2, name: 0.5, land: 3.6, round: 1.6, house: 5.2 }, or: { look: 0.2, name: 0.6, land: 3.8, round: 1.7, house: 5.6 },
  },
  ocean: {
    en: { look: 0.5, name: 2.0, big: 4.2, ship: 6.5 }, hi: { look: 0.3, name: 1.5, big: 4.7, ship: 7.0 }, mr: { look: 0.3, name: 1.7, big: 4.9, ship: 7.2 }, or: { look: 0.3, name: 2.0, big: 5.2, ship: 7.0 },
  },
  all: {
    en: { mountain: 0.4, hill: 1.2, plain: 1.85, desert: 2.45, island: 3.1, saysLand: 3.7, river: 4.7, lake: 5.3, sea: 6.1, ocean: 6.75, saysWater: 7.3, well: 8.3 },
    hi: { mountain: 0.3, hill: 0.8, plain: 1.45, desert: 2.25, island: 3.4, saysLand: 4.05, river: 5.15, lake: 6.45, sea: 7.65, ocean: 8.3, saysWater: 9.1, well: 10.6 },
    mr: { mountain: 0.2, hill: 0.85, plain: 1.45, desert: 2.25, island: 3.3, saysLand: 3.8, river: 5.1, lake: 5.9, sea: 6.75, ocean: 7.6, saysWater: 8.6, well: 9.8 },
    or: { mountain: 0.3, hill: 1.15, plain: 1.95, desert: 3.0, island: 4.0, saysLand: 4.8, river: 5.85, lake: 6.5, sea: 7.0, ocean: 7.9, saysWater: 9.1, well: 10.05 },
  },
};

/** The land's words are in one warm colour and the water's in one blue, from the first step to the last. */
const LAND = '#d4581c', WATER = '#1561c4', AND = '#4a5568';
const TITLE = { rows: [[['LAND', LAND], ['AND', AND]], [['WATER', WATER]]], hindi: 'ज़मीन और पानी' };
const one = (word, colour, hindi) => ({ rows: [[[word, colour]]], hindi, on: 'name' });

/** The steps, in order: what each one acts, its words (each comes at a word of TIMES), and what is said. */
const STEPS = [
  {
    act: 'hello', length: 9500,
    words: [{ ...TITLE, on: 'land' }],
    say: {
      en: 'Hello kids! We are standing on an old fort, high up on a hill. Look at the land and the water all around us!',
      hi: 'नमस्ते बच्चो! हम पहाड़ी पर बने एक पुराने किले पर खड़े हैं। देखो, हमारे चारों ओर ज़मीन और पानी!',
    },
  },
  {
    act: 'mountain', length: 9000,
    words: [one('MOUNTAIN', LAND, 'पहाड़')],
    say: {
      en: 'Far away are the mountains. A mountain is very, very high. Its top is covered with snow.',
      hi: 'दूर पहाड़ हैं। पहाड़ बहुत, बहुत ऊँचा होता है। उसकी चोटी बर्फ़ से ढकी है।',
    },
  },
  {
    act: 'hill', length: 9000,
    words: [one('HILL', LAND, 'पहाड़ी')],
    say: {
      en: 'Look to the right. These are hills. A hill is high land too, but smaller than a mountain.',
      hi: 'दाईं ओर देखो। ये पहाड़ियाँ हैं। पहाड़ी भी ऊँची ज़मीन है, पर पहाड़ से छोटी।',
    },
  },
  {
    act: 'plain', length: 9000,
    words: [one('PLAIN', LAND, 'मैदान')],
    say: {
      en: 'Down in front of us is a plain. The land is flat and wide. Farmers grow crops here.',
      hi: 'हमारे सामने नीचे मैदान है। यहाँ ज़मीन समतल और चौड़ी है। किसान यहाँ फ़सल उगाते हैं।',
    },
  },
  {
    act: 'desert', length: 11000,
    words: [one('DESERT', LAND, 'रेगिस्तान')],
    say: {
      en: 'Now look far to the right. This is a desert. It is dry and sandy, with very little water. A camel walks on the sand.',
      hi: 'अब दूर दाईं ओर देखो। यह रेगिस्तान है। यह सूखा और रेतीला है, यहाँ पानी बहुत कम है। ऊँट रेत पर चलता है।',
    },
  },
  {
    act: 'river', length: 9500,
    words: [one('RIVER', WATER, 'नदी')],
    say: {
      en: 'This is a river. Its water flows from the mountains, across the plain, all the way to the sea.',
      hi: 'यह नदी है। इसका पानी पहाड़ों से निकलकर, मैदान से होते हुए, समुद्र तक बहता है।',
    },
  },
  {
    act: 'lake', length: 9000,
    words: [one('LAKE', WATER, 'झील')],
    say: {
      en: 'This is a lake. It is water with land all around it. A boat floats on it.',
      hi: 'यह झील है। इसके चारों ओर ज़मीन है, और बीच में पानी। इस पर एक नाव तैर रही है।',
    },
  },
  {
    act: 'sea', length: 10000,
    words: [one('SEA', WATER, 'समुद्र')],
    say: {
      en: 'Now look to the left. This is the sea. It is very big, and its water is salty. Boats sail on it.',
      hi: 'अब बाईं ओर देखो। यह समुद्र है। यह बहुत बड़ा है, और इसका पानी खारा है। इस पर नावें चलती हैं।',
    },
  },
  {
    act: 'island', length: 9000,
    words: [one('ISLAND', LAND, 'द्वीप')],
    say: {
      en: 'This is an island. It is land with water all around it. A lighthouse stands on it.',
      hi: 'यह द्वीप है। इसके चारों ओर पानी है, और बीच में ज़मीन। इस पर एक प्रकाश-स्तंभ खड़ा है।',
    },
  },
  {
    act: 'ocean', length: 10500,
    words: [one('OCEAN', WATER, 'महासागर')],
    say: {
      en: 'Far, far away, the sea becomes an ocean. An ocean is the biggest water of all. Big ships cross it.',
      hi: 'बहुत दूर, समुद्र महासागर बन जाता है। महासागर सबसे बड़ा जल है। बड़े जहाज़ उसे पार करते हैं।',
    },
  },
  {
    act: 'all', length: 12000,
    words: [{ ...one('LAND', LAND, 'ज़मीन'), on: 'saysLand', off: 'river' }, { ...one('WATER', WATER, 'पानी'), on: 'saysWater', off: 'well' }, { ...TITLE, on: 'well' }],
    say: {
      en: 'Mountains, hills, plains, deserts and islands are land. Rivers, lakes, seas and oceans are water. Well done, kids!',
      hi: 'पहाड़, पहाड़ी, मैदान, रेगिस्तान और द्वीप ज़मीन हैं। नदी, झील, समुद्र और महासागर पानी हैं। शाबाश बच्चो!',
    },
  },
];

const font = await loadFont();
const tables = await loadTables();

/* ------------------------------------------------------------ the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The place the land-and-water-forms lesson is taught in ("धरती का नक्शा"): one soft sky blue all round, overhead and underfoot, and nothing in it. The lesson puts a big toy model of the land in front of the child ' +
    '(app/src/builders/bhoomimodel.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/landforms.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Low: it only fills the shaded sides.' },
  sun: { position: '-3 6 5', color: '#fff2dc', intensity: 1.35, _comment: 'Soft and warm, from above and in front, a little to the left: every hill has a light side and a shaded one.' },
  light: { sky: '#f2f8ff', ground: '#d8d2c0', intensity: 0.42 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0.8 -3', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#27506e', strength: 0, floor: 0.1 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------------ the words -- */

/** The one place of every word: on clear sky, over the sea; and how it is set, in metres. */
const SET = { x: -2.12, y: 1.98, z: -2.6, letter: 0.25, depth: 0.03, card: 0.29, gap: 0.06, row: 0.34, spacing: SPACING };
/** Set a row's words side by side about the middle: [word, colour] gets how far across its middle is. */
function across(row) {
  const wide = row.map(([text]) => SET.letter / letterHeight(font, text, Infinity, 1)), room = SET.letter * 0.5;
  let left = -(wide.reduce((sum, w) => sum + w, 0) + room * (row.length - 1)) / 2;
  return row.map(([text, colour], i) => { const x = left + wide[i] / 2; left += wide[i] + room; return [text, colour, Number(n3(x))]; });
}

/* ----------------------------------------------------------- the lesson -- */

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) step(each.say, each.length, { show: ['landModel'] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Land and water forms on one big toy model of the land, seen over the wall of a toy fort, on a plain sky-blue page (app/stages/dhartinaksha.json, app/src/builders/bhoomimodel.js). ' +
    'The model comes up piece by piece from the back to the front, and a girl in the corner of the fort waves. Then one form a step: its place on the model lights up and rises, and a big copy of it comes near with its word and does what the voice says. ' +
    'MOUNTAIN grows higher and higher and snow settles on it. HILL stands beside the mountain, half as high. PLAIN stretches flat and wide, and crops spring up behind a farmer. DESERT has one cactus by a tiny pool, and a camel crosses it leaving footprints. ' +
    'RIVER: a light runs down it from the mountains, across the plain, to the sea, on the model and on the big copy together. LAKE: the land lights up all round it, and a boat bobs on it. SEA: rows of waves spread wide, a fish jumps, two boats sail. ' +
    'ISLAND: the water lights up all round it, the opposite of the lake, and a lighthouse rises. OCEAN: row behind row of deeper blue, wider than the sea, and a big ship. Last, the land turns gold form by form as it is named (LAND), and the water blue (WATER). ' +
    'What has been shown stays on the model, small. Every act goes by TIMES in tools/build/landforms.js, a table for each language. Words, times and layout come from there: change them there.',
  objects: [
    {
      id: 'landModel', build: 'bhoomimodel', contact: false, position: '0 0 0',
      params: {
        page: PAGE,
        times: JSON.stringify(TIMES),
        lengths: JSON.stringify(steps.map((each) => each.duration / 1000)),
        words: JSON.stringify(STEPS.flatMap(({ words }, i) => words.map((word) => ({ ...word, step: i + 1, rows: word.rows.map(across) })))),
        set: JSON.stringify(SET),
      },
    },
  ],
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((each) => each.duration).join(' ')})`);
