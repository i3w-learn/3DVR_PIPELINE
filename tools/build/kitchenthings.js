#!/usr/bin/env node
/**
 * Lay the "things in the kitchen" lesson out at one kitchen counter.
 *
 *   node tools/build/kitchenthings.js    writes app/stages/rasoicorner.json
 *                                        and app/lessons/gk-lkg-kitchen-things.json
 *
 * For the sheet's LKG G.K. "Things in the kitchen" and Nursery Hindi
 * "घर की चीज़ें". The page is one warm colour and holds one small kitchen
 * corner, close to the child: a counter, a tiled wall with one shelf behind
 * it, a fridge at its end, and behind the counter Mummy and her little girl.
 * "Hello kids!" first. Then one thing at a time stands big in the middle of
 * the counter and does its job as the voice says it: the gas stove lights blue
 * under a pot whose lid rattles; the pressure cooker hisses and whistles; the
 * rolling pin rolls a ball of dough into a round roti; the roti browns on the
 * tawa and puffs up; the food arrives in the thali; the matka is wet with cool
 * drops; the matka's tap fills the glass and the girl drinks; the fridge opens
 * and cold air rolls out. Last, all eight stand in a row and each hops as it
 * is named.
 *
 * Everything seen, and everything that happens, is app/src/builders/kitchenshow.js
 * (`acts` is what happens on each step, in step order). This file writes the
 * words and says where each name hangs. The lesson's words are written HERE,
 * in English and Hindi (`say`); Marathi and Odia come from raw/translations/.
 * A clip is named after its step (gk-lkg-kitchen-things-s04.mp3): adding or
 * moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-kitchen-things';
const STAGE = 'rasoicorner';

/** The page: the same warm cream all round. kitchenshow.js washes a thing pale towards this colour. */
const PAGE = '#ffefd2';
/** Every name is this one colour. */
const NAME = '#e4521b';
/** Where the thing of the moment stands (kitchenshow.js HERO), and how far off the tiled wall is. */
const HERO_X = -0.22, WALL_Z = -2.26;

/**
 * The steps. `act` is what happens (kitchenshow.js); `over` is how far across
 * the room its name hangs.
 */
const STEPS = [
  {
    act: 'hello', over: -0.12, word: 'KITCHEN', hindi: 'रसोई', length: 6500,
    say: { en: 'Hello kids! Today we will see the things in our kitchen.', hi: 'नमस्ते बच्चो! आज हम अपनी रसोई की चीज़ें देखेंगे।' },
  },
  {
    act: 'stove', over: HERO_X, word: 'GAS STOVE', hindi: 'गैस चूल्हा', length: 7000,
    say: { en: 'This is a gas stove. We cook our food on it.', hi: 'यह गैस चूल्हा है। इस पर हम खाना पकाते हैं।' },
  },
  {
    act: 'cooker', over: HERO_X, word: 'PRESSURE COOKER', hindi: 'प्रेशर कुकर', length: 9500,
    say: { en: 'This is a pressure cooker. It cooks rice and dal. Listen to its whistle!', hi: 'यह प्रेशर कुकर है। इसमें चावल और दाल पकते हैं। इसकी सीटी सुनो!' },
  },
  {
    act: 'rolling', over: HERO_X, word: 'ROLLING PIN', hindi: 'बेलन', length: 8500,
    say: { en: 'This is a rolling pin. We roll the roti on the board.', hi: 'यह बेलन है। हम चकले पर रोटी बेलते हैं।' },
  },
  {
    act: 'tawa', over: HERO_X, word: 'TAWA', hindi: 'तवा', length: 8000,
    say: { en: 'This is a tawa. The roti cooks on the tawa and puffs up.', hi: 'यह तवा है। तवे पर रोटी पकती है और फूल जाती है।' },
  },
  {
    act: 'thali', over: HERO_X, word: 'THALI', hindi: 'थाली', length: 7000,
    say: { en: 'This is a thali. We eat our food in a thali.', hi: 'यह थाली है। हम थाली में खाना खाते हैं।' },
  },
  {
    act: 'matka', over: HERO_X, word: 'MATKA', hindi: 'मटका', length: 7000,
    say: { en: 'This is a matka. It keeps our water cool.', hi: 'यह मटका है। इसमें पानी ठंडा रहता है।' },
  },
  {
    act: 'glass', over: HERO_X, word: 'GLASS', hindi: 'गिलास', length: 7500,
    say: { en: 'This is a glass. We drink water from a glass.', hi: 'यह गिलास है। हम गिलास से पानी पीते हैं।' },
  },
  {
    act: 'fridge', over: 1.3, word: 'FRIDGE', hindi: 'फ्रिज', length: 8000,
    say: { en: 'This is a fridge. It keeps our food cold and fresh.', hi: 'यह फ्रिज है। यह हमारा खाना ठंडा और ताज़ा रखता है।' },
  },
  {
    act: 'bye', over: -0.12, word: 'KITCHEN', hindi: 'रसोई', length: 11000,
    say: {
      en: 'Stove, cooker, rolling pin, tawa, thali, matka, glass and fridge. These are the things in our kitchen!',
      hi: 'चूल्हा, कुकर, बेलन, तवा, थाली, मटका, गिलास और फ्रिज। ये हैं हमारी रसोई की चीज़ें!',
    },
  },
];
const ACTS = STEPS.map((step) => step.act);

/**
 * On the last step, the second at which each of the eight things is named, in
 * each language: read off the pauses in the clips (ffmpeg silencedetect). The
 * English clip runs three names together, so its middle ones are a guess.
 */
const NAMED = {
  hi: [0.28, 1.06, 1.65, 2.36, 2.99, 3.6, 4.23, 4.95],
  en: [0.55, 1.15, 1.75, 2.7, 3.35, 3.9, 4.73, 5.4],
  mr: [0.2, 1.18, 2.07, 3.09, 3.67, 4.38, 5.1, 6.04],
  or: [0.32, 0.95, 1.79, 2.77, 3.45, 4.04, 5.18, 5.95],
};
/** The cooker's whistle is called for at this second of its step: the clip hisses for 1.65 s and then whistles, after the voice. */
const WHISTLE = 5.3;

/* ------------------------------------------------------- the place -- */

const props = [
  { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, radius: 45, floor: 16, shade: '#9a6a3a', strength: 0.3 } },
  {
    build: 'kitchenshow', position: '0 0 0', contact: false,
    params: { acts: ACTS.join(' '), whistleAt: WHISTLE, named: Object.entries(NAMED).map(([lang, times]) => `${lang}:${times.join(' ')}`).join(';') },
  },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the "things in the kitchen" lesson is played on: one warm cream all round, overhead and underfoot (app/src/builders/studio.js), and on it one small kitchen corner close to the child: ' +
    'a teal counter with a wooden top, a tiled wall with one shelf of jars behind it, a mint fridge at its end, and Mummy and her little girl behind the counter. ' +
    'The corner, the people, the eight things and what happens on each step are `kitchenshow` (app/src/builders/kitchenshow.js). ' +
    'WRITTEN BY tools/build/kitchenthings.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5, _comment: 'Kept for the shine on the steel; a bright sky washes the colours out.' },
  sun: {
    position: '-4.5 7.5 6', color: '#fff4e2', intensity: 1.3,
    _comment: 'To the child\'s left, in front of the counter and above it: every face and every thing is in the light, and its shadow falls back and to the right across the counter.',
  },
  light: { sky: '#fffaf0', ground: '#f8deb0', intensity: 0.7 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -1.8', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the counter, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/**
 * A name: the word in solid letters, its Hindi on a card under it with a
 * clear gap, above the tiled wall, on the plain page. `foot` is the foot of
 * the card.
 */
const FOOT = 1.92;
const name = (x) => signs(font, {
  stand: { x },
  word: { y: FOOT + 0.34, z: WALL_Z, most: 0.17, widest: 1.5 },
  hindi: { y: FOOT, z: WALL_Z, height: 0.25 },
});

/**
 * How wide a Hindi card is for each metre of its height: as wide as its words
 * and a margin. A letter counts one, a space and a mark that stands beside its
 * letter (ा ि ी ॉ ो ौ) a little over half, a mark above or below nothing.
 */
const cardWide = (text) => {
  let n = 0;
  for (const c of text) n += /[\u093e\u093f\u0940\u0949\u094b\u094c]/.test(c) ? 0.55 : /[\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962\u0963]/.test(c) ? 0 : c === ' ' ? 0.6 : 1;
  return 0.33 * n + 0.6;
};

const objects = [
  // The cooker's whistle: nothing to see (the cooker is kitchenshow's), only its sound, at its second.
  { id: 'cookerWhistle', build: 'kitchenshow', params: { whistle: WHISTLE }, sound: 'cookerwhistle.mp3', position: at(HERO_X, 1.5, -1.48), contact: false, castShadow: false },
];

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) {
  const key = each.act === 'hello' || each.act === 'bye' ? 'Title' : each.act[0].toUpperCase() + each.act.slice(1);
  const names = name(each.over)(key, each.word, each.hindi, NAME);
  for (const one of names) if (!objects.some((o) => o.id === one.id)) objects.push(one);
  step(each.say, each.length, { show: [...names.map((one) => one.id), ...(each.act === 'cooker' ? ['cookerWhistle'] : [])] });
}

// The names are all alike: thin, still (a name that bobs is hard to read), and each Hindi card as wide as its own words.
for (const o of objects) {
  if (o.build === 'glyph') o.params.width = Math.round(o.params.height * cardWide(o.params.char) * 100) / 100;
  if (o.build !== 'letter3d') continue;
  o.params.depth = Math.max(0.03, Math.round(o.params.height * 16) / 100);
  o.params.float = false;
  o.params.drop = 0;
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Things in an Indian kitchen, one at a time, each doing its job, at one kitchen counter on a plain warm page (app/stages/rasoicorner.json). Mummy and her little girl stand behind the counter. ' +
    '"Hello kids!" with a namaste and a wave. Then each thing stands big in the middle of the counter: the gas stove (Mummy sets a pot on it, the flame lights blue, the lid rattles, steam rises); ' +
    'the pressure cooker (it hisses, and after the voice it whistles: a jet of steam, and the girl covers her ears); the rolling pin (Mummy rolls a ball of dough into a round roti on the board); ' +
    'the tawa (the roti lands on it, browns and puffs up); the thali (Mummy holds it out and the food arrives in it); the matka on its stool (cool drops run down it; the girl touches it and shivers); ' +
    'the glass (the matka\'s tap fills it; the girl drinks from her own little glass); the fridge at the end of the counter (the girl pulls it open, cold air rolls out, milk, fruit and vegetables inside). ' +
    'Last, all eight in a row along the counter, and each hops and grows as the voice names it (timed for each language). ' +
    'The things are drawn much bigger than life, like toys on a table, and Mummy and the girl are dolls with big faces, so that each thing is read from where the child stands. ' +
    'Nothing points: a round of light on the wall is behind the thing of the moment, and a thing already taught that is needed again (the stove under the cooker and the tawa, the matka over the glass) is washed pale. ' +
    'Each name hangs above the tiled wall in solid letters with its Hindi on a card under it, all in one colour. The cooker\'s whistle is its own sound (`cookerWhistle`). ' +
    `What happens on each step is \`acts\` ("${ACTS.join(' ')}"). Words, the names\' places and the stage come from tools/build/kitchenthings.js; everything seen comes from app/src/builders/kitchenshow.js.`,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
