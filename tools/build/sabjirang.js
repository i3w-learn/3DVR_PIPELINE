#!/usr/bin/env node
/**
 * Lay the "colours of vegetables" lesson (सब्ज़ी के रंग) out on the vegetable farm.
 *
 *   node tools/build/sabjirang.js     rewrites app/lessons/hin-lkg-sabji-rang.json
 *
 * "Hello kids!" over five pots of paint, then five vegetables, two steps
 * each: ONE vegetable alone on the hay bale with its name over it ("This is a
 * tomato."), and then the same vegetable with a pot of paint of its colour
 * beside it and the colour's name over it, written in that colour ("A tomato
 * is red."). The place is the vegetable farm (app/stages/vegfarm.json), where
 * the child has already met these vegetables one by one.
 *
 * The ten sentences are the lesson's old ones, word for word, so their
 * recorded voice is kept; only the greeting is new. The words are written
 * HERE, in English and Hindi (`say`); Marathi and Odia come from
 * raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { VEG_COLOURS, farmPlan } from '../../app/src/builders/veg-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, shelfThing } from '../lib/shelf.js';

const LESSON = 'hin-lkg-sabji-rang';

/**
 * The five colours: the word, and the colour it is written in and its pot is
 * painted. They are colour land's own (tools/build/colours.js), so red here
 * is the red the child learnt there.
 */
const COLOURS = {
  red: { word: 'RED', hindi: 'लाल', paint: '#cf1414' },
  orange: { word: 'ORANGE', hindi: 'नारंगी', paint: '#e25a00' },
  purple: { word: 'PURPLE', hindi: 'बैंगनी', paint: '#7b2fbe' },
  yellow: { word: 'YELLOW', hindi: 'पीला', paint: '#e0a800' },
  green: { word: 'GREEN', hindi: 'हरा', paint: '#0f8a32' },
};

/**
 * The five vegetables, in the lesson's old order. `size` is the longest side
 * on the bale in metres: far bigger than life, as on the farm's own lesson,
 * but no wider than leaves room for the pot beside it. `is` and `colour` are
 * the two sentences, word for word as they were.
 */
const VEGETABLES = [
  {
    id: 'tomato', model: 'realtomato2', word: 'TOMATO', hindi: 'टमाटर', size: 1.1, colour: 'red',
    is: { en: 'This is a tomato.', hi: 'यह टमाटर है।' },
    has: { en: 'A tomato is red.', hi: 'टमाटर का रंग लाल है।' },
  },
  {
    id: 'carrot', model: 'realcarrot2', word: 'CARROT', hindi: 'गाजर', size: 1.7, colour: 'orange',
    is: { en: 'This is a carrot.', hi: 'यह गाजर है।' },
    has: { en: 'A carrot is orange.', hi: 'गाजर का रंग नारंगी है।' },
  },
  {
    id: 'brinjal', model: 'realbrinjal2', word: 'BRINJAL', hindi: 'बैंगन', size: 1.6, colour: 'purple',
    is: { en: 'This is a brinjal.', hi: 'यह बैंगन है।' },
    has: { en: 'A brinjal is purple.', hi: 'बैंगन का रंग बैंगनी है।' },
  },
  {
    id: 'corn', model: 'realcorncob', word: 'CORN', hindi: 'भुट्टा', size: 1.7, colour: 'yellow',
    is: { en: 'This is a corn.', hi: 'यह भुट्टा है।' },
    has: { en: 'A corn is yellow.', hi: 'भुट्टा का रंग पीला है।' },
  },
  {
    id: 'cabbage', model: 'realcabbage', word: 'CABBAGE', hindi: 'पत्तागोभी', size: 1.1, colour: 'green',
    is: { en: 'This is a cabbage.', hi: 'यह पत्तागोभी है।' },
    has: { en: 'A cabbage is green.', hi: 'पत्तागोभी का रंग हरा है।' },
  },
];

/** The step that says hello: the title, over the five pots of paint in a row. */
const HELLO = {
  word: 'COLOURS', hindi: 'सब्ज़ियों के रंग', color: '#7b2fbe',
  /** The row of pots: how tall each is, and how far apart they stand. */
  pots: { tall: 0.5, apart: 0.5 },
  say: { en: 'Hello kids! Every vegetable has its own colour. Let us see.', hi: 'नमस्ते बच्चो! हर सब्ज़ी का अपना रंग होता है। चलो देखें।' },
};

/** The pot of paint that stands beside a vegetable: how tall, and how far right of the bale's middle. */
const POT = { tall: 0.5, right: 0.92 };

/** Seconds a vegetable takes to turn once round on the bale. */
const TURN = 12;

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, is: 6000, has: 7000 };

/** As for the farm's own lesson: the checker counts everything placed, twice over for the sun shadows, and the farm needs six models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 6,
  why:
    'Five vegetables are placed, but a step shows one of them; the checker counts them all at once, and twice over because the farm has sun shadows. ' +
    'Six models stand on the farm (hay bale, barn, tractor, scarecrow, vegetable rack, wheelbarrow) where a place is allowed four: a farm that is only a field is an empty field, ' +
    'and the fields themselves are drawn by a builder and download nothing. The pots of paint are drawn too.',
};

const plan = farmPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan);

/** How a thing comes to the bale: it drops from a little way up, so the eye is on the bale when it lands. */
const FALL = { how: 'fall', from: 1.6, duration: 0.8 };

/** One vegetable stood in the middle of the bale, turning slowly so the child sees all round it. */
function onBale(id, veg) {
  const fit = { width: veg.size, height: veg.size, depth: plan.deep };
  const { ring, ...stood } = shelfThing(library, id, veg, plan.stand.x, plan.stand.top, plan.stand.z, fit);
  return { ...stood, arrive: FALL, turn: TURN };
}

/** A pot of paint on the bale, `right` metres from its middle. Drawn by colour land's builder: it downloads nothing. */
const pot = (id, paint, right, tall) => ({
  id, build: 'paintpot', params: { color: paint, size: tall },
  position: at(plan.stand.x + right, plan.stand.top, plan.stand.z + 0.1),
  arrive: { how: 'fall', from: 1.2, duration: 0.7 },
});

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const ids = (things) => things.map((one) => one.id);

// "Hello kids!": the title, and the five pots of paint in a row on the bale.
{
  const title = sign('Hello', HELLO.word, HELLO.hindi, HELLO.color);
  const names = Object.keys(COLOURS);
  const row = names.map((name, i) => pot(`hello${cap(name)}`, COLOURS[name].paint, (i - (names.length - 1) / 2) * HELLO.pots.apart, HELLO.pots.tall));
  objects.push(...title, ...row);
  step(HELLO.say, LENGTH.hello, { show: ids([...title, ...row]) });
}

for (const veg of VEGETABLES) {
  const colour = COLOURS[veg.colour];
  const name = sign(cap(veg.id), veg.word, veg.hindi, VEG_COLOURS[veg.id]);
  const word = sign(cap(veg.colour), colour.word, colour.hindi, colour.paint);
  const thing = onBale(veg.id, veg);
  const paint = pot(`pot${cap(veg.colour)}`, colour.paint, POT.right, POT.tall);
  objects.push(...name, thing, ...word, paint);

  // "This is a tomato.": the one vegetable, and its name over it.
  step(veg.is, LENGTH.is, { show: [...ids(name), thing.id] });
  // "A tomato is red.": the same tomato, a pot of red paint beside it, and RED over them in red.
  step(veg.has, LENGTH.has, { show: [...ids(word), thing.id, paint.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'vegfarm',
  notes:
    'The colours of five vegetables, on the vegetable farm. "Hello kids!" first, over five pots of paint in a row on the hay bale. ' +
    'Then each vegetable twice: alone on the bale with its name over it ("This is a tomato."), and then with a pot of paint of its colour beside it ' +
    'and the colour\'s name over it, written in that colour ("A tomato is red."). ' +
    'The ten sentences are the old ones, word for word. Words and layout both come from tools/build/sabjirang.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
