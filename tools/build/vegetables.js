#!/usr/bin/env node
/**
 * Lay the vegetable lesson out at the vegetable market.
 *
 *   npm run content:vegetables     rewrites app/lessons/eng-nur-vegetables.json
 *                                  and its own place, app/stages/sabzistall.json
 *
 * The lesson teaches the NAMES of ten vegetables, and it is a small story: a
 * girl has come to a vegetable stall with an empty cloth bag. "Hello kids!",
 * and there is the stall, the seller beside it, the girl and her bag. Then,
 * one step for each vegetable: as the voice names it, that vegetable comes up
 * out of its crate to the middle of the picture, big, turning slowly, under
 * its name in English and Hindi, while the stall behind it goes pale. What the
 * voice says next is seen (the carrot grows longer, the onion rolls, leaves
 * open round the cabbage, a light of its own colour comes up behind the
 * tomato), and then it goes into the girl's bag. The bag fills and the crates
 * empty through the lesson. The lesson has no line after the tenth
 * vegetable, so the last step is held a few seconds longer: all ten come out
 * of the full bag and stand in two rows, in the order they were named.
 *
 * The place is a plain page of one colour with one stall on it, drawn by
 * app/src/builders/sabzistall.js, which also moves the vegetables; where and
 * when is the plan, app/src/builders/sabzistall-plan.js. The lesson used to stand
 * on the vegetable farm (app/stages/vegfarm.json): that place is now the
 * colours-of-vegetables lesson's alone (tools/build/sabjirang.js), and is not
 * touched here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each
 * vegetable that is named. Marathi and Odia come from raw/translations/, as
 * they do for every lesson. A clip is named after its step
 * (eng-nur-vegetables-s07.mp3), so adding or moving a step means recording
 * again from that step on. Nothing here changes a word of them.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import {
  BUYER, LENGTH, NAME, PAGE, SELLER, TIMES, VEGETABLES, footOf, restOf,
} from '../../app/src/builders/sabzistall-plan.js';
import { VEG_COLOURS } from '../../app/src/builders/veg-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

const ID = 'eng-nur-vegetables';
const STAGE = 'sabzistall';

/** What is written and said of each vegetable, by its name in the plan. */
const WORDS = {
  carrot: { word: 'CARROT', hindi: 'गाजर', say: { en: 'This is a carrot. The carrot is long and orange.', hi: 'यह गाजर है। गाजर लंबी और नारंगी होती है।' } },
  potato: { word: 'POTATO', hindi: 'आलू', say: { en: 'This is a potato. The potato is brown.', hi: 'यह आलू है। आलू भूरा होता है।' } },
  tomato: { word: 'TOMATO', hindi: 'टमाटर', say: { en: 'This is a tomato. The tomato is red.', hi: 'यह टमाटर है। टमाटर लाल होता है।' } },
  onion: { word: 'ONION', hindi: 'प्याज़', say: { en: 'This is an onion. The onion is round.', hi: 'यह प्याज़ है। प्याज़ गोल होता है।' } },
  cabbage: { word: 'CABBAGE', hindi: 'पत्तागोभी', say: { en: 'This is a cabbage. The cabbage has many leaves.', hi: 'यह पत्तागोभी है। पत्तागोभी में बहुत सारे पत्ते होते हैं।' } },
  cauliflower: { word: 'CAULIFLOWER', hindi: 'फूलगोभी', say: { en: 'This is a cauliflower. The cauliflower is white.', hi: 'यह फूलगोभी है। फूलगोभी सफ़ेद होती है।' } },
  brinjal: { word: 'BRINJAL', hindi: 'बैंगन', say: { en: 'This is a brinjal. The brinjal is purple.', hi: 'यह बैंगन है। बैंगन बैंगनी होता है।' } },
  pumpkin: { word: 'PUMPKIN', hindi: 'कद्दू', say: { en: 'This is a pumpkin. The pumpkin is big and round.', hi: 'यह कद्दू है। कद्दू बड़ा और गोल होता है।' } },
  capsicum: { word: 'CAPSICUM', hindi: 'शिमला मिर्च', say: { en: 'This is a capsicum. The capsicum is green.', hi: 'यह शिमला मिर्च है। शिमला मिर्च हरी होती है।' } },
  corn: { word: 'CORN', hindi: 'भुट्टा', say: { en: 'This is corn. The corn is yellow.', hi: 'यह भुट्टा है। भुट्टा पीला होता है।' } },
};

const HELLO = {
  word: 'VEGETABLES', hindi: 'सब्ज़ियाँ',
  say: { en: 'Hello kids! Today we will learn the names of vegetables.', hi: 'नमस्ते बच्चो! आज हम सब्ज़ियों के नाम सीखेंगे।' },
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const need = (model) => {
  if (!library[model]) throw new Error(`${model} is not in the library`);
  return library[model];
};

/**
 * One height for every word of the lesson: the tallest that lets the longest
 * of them ("CAULIFLOWER") stand in the window of the stall, between its posts.
 */
const HEIGHT = Math.min(...[HELLO.word, ...Object.values(WORDS).map((one) => one.word)]
  .map((word) => letterHeight(font, word, NAME.most, NAME.widest)));

/**
 * The colour of each name: the farm lesson's, which are the vegetables' own.
 * The corn's is deepened: its yellow was pale on this page.
 */
const COLOUR = { ...VEG_COLOURS, corn: '#c98600' };

const TINY = 0.0001;
const key = (t, size) => ({ t, at: [0, 0, 0], yaw: 0, size, stop: true });

/**
 * A name in the window of the stall: the word in solid letters, and its
 * Hindi on a card under it, both square to the child and neither touching
 * anything. `times` is when it comes and when it goes, in seconds of its
 * step; left out, it is there from the first moment (the title).
 *
 * The Hindi is drawn by the browser on its card, so its joined letters are
 * right ("प्याज़", "सब्ज़ियाँ", "शिमला मिर्च").
 */
function sign(name, word, hindi, color, times) {
  const comes = (y, lag) => {
    if (!times) return {};
    const [a, b, c, d] = times;
    const place = [0, y, NAME.z];
    const path = [key(0, TINY), key(a + lag, TINY), key(b + lag, 1), key(c, 1), key(d, TINY)].map((one) => ({ ...one, at: place }));
    return { perform: { exact: true, path } };
  };
  return [
    {
      id: `word${name}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: HEIGHT, depth: 0.035, color, float: false, drop: 0, shadow: false, spacing: SPACING },
      position: at(0, NAME.word, NAME.z),
      ...comes(NAME.word, 0),
    },
    {
      id: `hindi${name}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: NAME.card, card: '#fff8e1' },
      position: at(0, NAME.hindi, NAME.z),
      ...comes(NAME.hindi, 0.15),
    },
  ];
}

/**
 * A vegetable in its crate. Where it is written here is where it lies before
 * it is named; from then on the market moves it (sabzistall.js), by its name.
 * It is turned about its own middle, so its foot is worked back from that.
 */
function vegetable(veg) {
  const size = need(veg.model);
  const k = veg.rest.size / Math.max(size.height, size.width, size.depth);
  const foot = footOf(restOf(veg, size), veg.rest.lean, (size.height * k) / 2);
  return {
    id: veg.id, model: veg.model, contact: false,
    position: at(foot.x, foot.y, foot.z), rotation: `0 0 ${veg.rest.lean}`, scale: at(k, k, k),
  };
}

/** One of the two people, standing on the ground, `tall` metres high. */
function person(id, who) {
  const k = Number(n3(who.tall / need(who.model).height));
  const one = { id, model: who.model, position: at(who.x, 0, who.z), rotation: `0 ${who.yaw} 0`, scale: at(k, k, k) };
  // One that can stand and breathe does: a figure as still as a post is a statue.
  if (who.clip) Object.assign(one, { clip: who.clip, clipSpeed: 0.8 });
  return one;
}

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const vegetables = VEGETABLES.map(vegetable);
const people = [person('seller', SELLER), person('buyer', BUYER)];
/** In every step: the stall is the stage's, and these stand at it. */
const always = [...people.map((one) => one.id), ...vegetables.map((one) => one.id)];

const title = sign('Hello', HELLO.word, HELLO.hindi, COLOUR.hello);
const objects = [...people, ...vegetables, ...title];
const { steps, add: step } = stepsFor(ID, tables, old);

// "Hello kids!": the stall with its ten crates, and the lesson's title in its window.
step(HELLO.say, LENGTH.hello, { show: [...always, ...title.map((one) => one.id)] });

VEGETABLES.forEach((veg, n) => {
  const words = WORDS[veg.id];
  const name = sign(cap(veg.id), words.word, words.hindi, COLOUR[veg.id], TIMES.name);
  objects.push(...name);
  // "This is a carrot. The carrot is long and orange.": that one comes forward, and its name over it.
  step(words.say, n === VEGETABLES.length - 1 ? LENGTH.last : LENGTH.vegetable, { show: [...always, ...name.map((one) => one.id)] });
});

const stage = {
  id: STAGE,
  _comment:
    'The page the vegetable market is on (tools/build/vegetables.js): one pale sky all round, overhead and underfoot, and on it one small stall, ' +
    'drawn by app/src/builders/sabzistall.js. Nothing else: the vegetable that is named is the thing to look at. ' +
    'Written by tools/build/vegetables.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-5 9 8', color: '#fff6e6', intensity: 2.1,
    _comment: 'To the left of the child and behind them: the front of the stall and of every vegetable is in the light, and shadows fall back and to the right.',
  },
  light: { sky: '#f4faff', ground: '#f1e6cf', intensity: 0.4 },
  shadows: true,
  shadow: {
    extent: 9, mapSize: 3072, centre: '0 0 -2.2', contact: 0.3, contactLift: 0.024,
    _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.',
  },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#2f5876', strength: 0.2 } },
    { build: 'sabzistall', position: '0 0 0', contact: false },
  ],
};

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'The names of ten vegetables, at a vegetable stall, as a small story. A girl has come to buy with an empty cloth bag. ' +
    '"Hello kids!" over the stall with its ten crates. Then each vegetable as it is named: it comes up out of its crate to the middle of the picture, big and turning, ' +
    'under its name in solid letters and in Hindi, while the stall goes pale behind it; what the voice says of it is seen ' +
    '(the carrot grows longer, the onion and the pumpkin roll, leaves open round the cabbage, a light of its own colour comes up behind the others); ' +
    'then it goes into the bag, and its crate stays empty. The lesson has no closing line, so the last step is held longer: all ten come out of the full bag into two rows. ' +
    'Every vegetable is far bigger than life so that it can be seen from a bench. ' +
    'The stall is drawn, and the vegetables are moved, by app/src/builders/sabzistall.js to the plan in app/src/builders/sabzistall-plan.js. ' +
    'Words and layout both come from `npm run content:vegetables` (tools/build/vegetables.js): change them there.',
  objects,
  steps,
};

// The place is this lesson's own. A file of that name which this tool did not write is some other lesson's place: leave it be.
const standing = await fs.readFile(stageFile(STAGE), 'utf8').then(JSON.parse, () => null);
if (standing && !String(standing._comment ?? '').includes('tools/build/vegetables.js')) {
  throw new Error(`app/stages/${STAGE}.json is not this lesson's place: choose another name for it`);
}
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((one) => one.duration / 1000).join(' ')} s); words ${HEIGHT} m high`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
