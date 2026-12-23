#!/usr/bin/env node
/**
 * Lay the "states of India" lesson out as a journey by toy train, and write
 * its place.
 *
 *   node tools/build/states.js
 *     writes app/stages/rajyayatra.json and app/lessons/evs-ukg-states-india.json
 *
 * The place (app/stages/rajyayatra.json): one plain page of one soft colour
 * (app/src/builders/studio.js), and nothing in it. The play (`rajyayatra`,
 * app/src/builders/rajyayatra.js): one child with a yellow backpack comes in
 * on a little toy train, hops down at a low round stand, and looks at ONE
 * small toy scene, big and close: the special thing of that state.
 *
 *   Rajasthan     dunes, two camels walking      Odisha        turtles up the beach
 *   Gujarat       a lion and a lioness, forest   West Bengal   a tiger that swims among mangroves
 *   Maharashtra   a mango tree and a basket      Assam         a one-horned rhinoceros in grass
 *   Kerala        palm after palm, a long boat   Punjab        a wheat field, a farmer, grain
 *
 * There is NO MAP and NO FLAG, on purpose: an outline of India drawn by hand
 * would be wrong somewhere, and its borders are not a thing to approximate.
 * The twenty-eight tiles of the first step are plain coloured squares.
 *
 * WHEN (`WHEN` below): each act begins as its word is spoken. The words come at
 * other seconds, and in another order, in each language, so each has its own
 * table, read off the clips. If a clip is recorded again, read its times again.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. They are the lines the lesson always had.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-ukg-states-india';
const STAGE = 'rajyayatra';

/** The names on the screen, by step: English, and the Hindi under it. */
const NAMES = {
  1: ['28', 'STATES', 'भारत के 28 राज्य'],
  2: ['RAJASTHAN', 'राजस्थान'],
  3: ['GUJARAT', 'गुजरात'],
  4: ['MAHARASHTRA', 'महाराष्ट्र'],
  5: ['KERALA', 'केरल'],
  6: ['ODISHA', 'ओडिशा'],
  7: ['WEST BENGAL', 'पश्चिम बंगाल'],
  8: ['ASSAM', 'असम'],
  9: ['PUNJAB', 'पंजाब'],
};

/**
 * Seconds from the start of the step to each word, read off the clips. `name`
 * is the state's name (on step 10, the start of the question).
 */
const WHEN = {
  en: {
    1: { big: 2.05, eight: 4.44, states: 5.1, special: 6.9 },
    2: { name: 0.42, desert: 1.4, camels: 2.7 },
    3: { name: 2.5, lion: 0.45, forest: 1.5 },
    4: { name: 0.42, mangoes: 1.9 },
    5: { name: 0.42, many: 1.15 },
    6: { name: 3.84, beach: 0.2, first: 0.9, turtles: 1.68 },
    7: { name: 2.55, tiger: 0.45, trees: 0.2, sundarbans: 1.7 },
    8: { name: 3.05, rhino: 0.45, gleam: 3.05 },
    9: { name: 1.14, fields: 0.45, wheat: 1.86 },
    10: { name: 0.45, teacher: 2.13 },
  },
  hi: {
    1: { big: 2.05, eight: 4.02, states: 4.62, special: 6.18 },
    2: { name: 0.3, desert: 1.3, camels: 2.85 },
    3: { name: 0.3, lion: 2.37, forest: 1.35 },
    4: { name: 0.3, mangoes: 1.2 },
    5: { name: 0.3, many: 1.15 },
    6: { name: 0.3, beach: 0.9, first: 1.7, turtles: 2.25 },
    7: { name: 0.3, tiger: 2.6, trees: 1.55, sundarbans: 1.6 },
    8: { name: 0.3, rhino: 1.1, gleam: 2.6 },
    9: { name: 0.3, fields: 0.9, wheat: 1.71 },
    10: { name: 0.35, teacher: 2.37 },
  },
  mr: {
    1: { big: 2.31, eight: 4.5, states: 5.1, special: 7.5 },
    2: { name: 0.3, desert: 1.23, camels: 2.85 },
    3: { name: 0.3, lion: 2.28, forest: 1.4 },
    4: { name: 0.25, mangoes: 1.5 },
    5: { name: 0.25, many: 1.35 },
    6: { name: 0.25, beach: 1.0, first: 2.4, turtles: 3.45 },
    7: { name: 0.3, tiger: 2.75, trees: 1.8, sundarbans: 1.83 },
    8: { name: 0.25, rhino: 1.45, gleam: 2.8 },
    9: { name: 0.25, fields: 1.0, wheat: 2.13 },
    10: { name: 0.3, teacher: 2.31 },
  },
  or: {
    1: { big: 2.52, eight: 4.95, states: 6.0, special: 8.3 },
    2: { name: 0.3, desert: 1.5, camels: 3.1 },
    3: { name: 0.33, lion: 2.46, forest: 1.26 },
    4: { name: 0.3, mangoes: 1.44 },
    5: { name: 0.33, many: 1.2 },
    6: { name: 0.3, beach: 1.3, first: 2.3, turtles: 3.36 },
    7: { name: 0.3, tiger: 2.43, trees: 1.35, sundarbans: 1.4 },
    8: { name: 0.3, rhino: 1.17, gleam: 2.5 },
    9: { name: 0.33, fields: 1.15, wheat: 1.7 },
    10: { name: 0.35, teacher: 2.52 },
  },
};
/** The acts that follow from those words: the lion's yawn, the turtles after the first, the tiger's wading, and when a ground is laid. */
for (const by of Object.values(WHEN)) {
  by[3].ground = Math.min(0.15, by[3].lion - 0.3);
  by[3].roar = Math.max(by[3].lion + 1.6, by[3].forest + 1.6);
  by[6].five = by[6].turtles; by[6].crowd = by[6].turtles + 0.9;
  by[7].wade = Math.max(by[7].sundarbans, by[7].tiger + 1.1);
}

/** How long a step stays up at the least, in milliseconds. */
const LENGTH = { hello: 13000, state: 9500, ask: 9000 };

const SAY = [
  [{ en: 'Hello kids! India is a very big country. It has twenty-eight states. Every state has something special.', hi: 'नमस्ते बच्चो! भारत बहुत बड़ा देश है। इसमें अट्ठाईस राज्य हैं। हर राज्य की अपनी ख़ास बात है।' }, LENGTH.hello],
  [{ en: 'Rajasthan has a desert. Camels walk there.', hi: 'राजस्थान में रेगिस्तान है। वहाँ ऊँट चलते हैं।' }, LENGTH.state],
  [{ en: 'Lions live in the Gir forest of Gujarat.', hi: 'गुजरात के गिर जंगल में शेर रहते हैं।' }, LENGTH.state],
  [{ en: 'Maharashtra is famous for its Alphonso mangoes.', hi: 'महाराष्ट्र के हापुस आम बहुत मशहूर हैं।' }, LENGTH.state],
  [{ en: 'Kerala has many, many coconut trees.', hi: 'केरल में नारियल के बहुत पेड़ हैं।' }, LENGTH.state],
  [{ en: 'Every year, lakhs of turtles come to the beaches of Odisha.', hi: 'ओडिशा के समुद्र तट पर हर साल लाखों कछुए आते हैं।' }, LENGTH.state],
  [{ en: 'Tigers live in the Sundarbans of West Bengal.', hi: 'पश्चिम बंगाल के सुंदरबन में बाघ रहते हैं।' }, LENGTH.state],
  [{ en: 'The one-horned rhinoceros lives in Assam.', hi: 'असम में एक सींग वाला गैंडा रहता है।' }, LENGTH.state],
  [{ en: 'The fields of Punjab grow lots of wheat.', hi: 'पंजाब के खेतों में ख़ूब गेहूँ उगता है।' }, LENGTH.state],
  [{ en: 'Which state do you live in? Ask your teacher.', hi: 'तुम किस राज्य में रहते हो? अपनी दीदी से पूछो।' }, LENGTH.ask],
];

const stage = {
  id: STAGE,
  _comment:
    'The plain page of "States of India": one soft colour all round, overhead and underfoot, and nothing in it. The lesson stands a low round stand and a line of toy rails in it, and tints the page a little for each state ' +
    '(app/src/builders/rajyayatra.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/states.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.22 },
  sun: { position: '-3 6 5', color: '#fff3e0', intensity: 0.95, _comment: 'Soft, from in front and above, a little to the left: every face is in the light.' },
  light: { sky: '#ffffff', ground: '#f0e6d2', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 0.6 -2.6', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#cfe6f7', strength: 0, floor: 0.1 } },
  ],
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add } = stepsFor(LESSON, await loadTables(), old);
const play = {
  id: 'statesPlay', build: 'rajyayatra', contact: false,
  params: { times: JSON.stringify(WHEN), names: JSON.stringify(NAMES) },
  position: '0 0 0',
};
for (const [say, length] of SAY) add(say, length, { show: [play.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'A journey round eight states of India on a little toy train (app/stages/rajyayatra.json, app/src/builders/rajyayatra.js). One child with a yellow backpack rides in, hops down and looks; on one low round stand is the one special thing of the state, big and moving: ' +
    'camels on the dunes (Rajasthan), a lion and a lioness in the Gir forest (Gujarat), a tree and a basket of Alphonso mangoes (Maharashtra), coconut palms and a long boat (Kerala), turtles coming up the beach (Odisha), a tiger swimming among mangroves (West Bengal), a one-horned rhinoceros in tall grass (Assam), wheat, a farmer and a heap of grain (Punjab). ' +
    'First twenty-eight plain tiles and the number 28; at the end the eight names, and the question. ' +
    'NO MAP and NO FLAG, on purpose: a hand-drawn outline of India would be wrong somewhere, and its borders are not a thing to approximate. ' +
    'Each act begins at its word, by a table of times for each language. Words, times and place come from tools/build/states.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
