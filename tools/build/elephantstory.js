#!/usr/bin/env node
/**
 * Lay the story of Appu the elephant out in the jungle clearing.
 *
 *   npm run content:appu     rewrites app/lessons/eng-nur-elephant-story.json
 *
 * A story, told as a picture book is: each step is a page. The first three
 * pages are in the clearing the wild animals are named in
 * (app/stages/jungle.json): Appu, Appu hot and thirsty, Appu and his friend
 * the monkey. Then the page turns and there is a pond in the clearing, with
 * reeds and lotus on it: Appu at the water, the deer drinking beside him, and
 * the three friends together. Over each page hangs ONE word, the one the page
 * is about: APPU, THIRSTY, MONKEY, POND, DEER, FRIENDS.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (eng-nur-elephant-story-s03.mp3), and pages two to six say what the story
 * always said, so only the first page ("Hello kids!") is recorded again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ANIMAL_COLOURS, clearingPlan } from '../../app/src/builders/animal-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs, standers } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-elephant-story';

/** The colour of each page's word. An animal's word is the colour its name has in the wild animals lesson. */
const COLOURS = {
  appu: ANIMAL_COLOURS.elephant,
  thirsty: '#d9480f',
  monkey: ANIMAL_COLOURS.monkey,
  pond: '#00838f',
  deer: ANIMAL_COLOURS.deer,
  friends: ANIMAL_COLOURS.hello,
};

/**
 * The animals. `long` is nose to tail in metres, `face` which way each stands
 * (0 is towards the child, 90 is side on, facing the child's right), and
 * `right` and `near` are metres from the middle of the clearing.
 *
 * In the clearing Appu stands a little left of the middle and the monkey sits
 * on his right, looking up at him. At the pond Appu stands on the left bank
 * with his trunk towards the water, the deer on the right bank with its head
 * down to drink (its own grazing movement), and the monkey between them.
 */
const APPU = { model: 'realelephant', long: 3.3, clip: 'Stand_01' };
const MONKEY = { model: 'realmonkey', long: 0.72 };
const DEER = { model: 'realdeer', long: 2.0, clip: 'Stand_Eating_01' };

const CAST = {
  appu: { ...APPU, face: 50, right: -0.9, near: -0.2 },
  monkey: { ...MONKEY, face: -40, right: 2.1, near: 0.9 },
  appuAtPond: { ...APPU, face: 75, right: -2.6, near: -0.9 },
  deerAtPond: { ...DEER, face: -100, right: 3.9, near: -0.1 },
  monkeyAtPond: { ...MONKEY, face: 10, right: -0.5, near: 1.7 },
};

/**
 * The pond, which is not in the clearing until the story goes to it: the
 * water, reeds on its far bank and two lotus on it. It lies inside the ring
 * the clearing keeps clear of grass tufts (see `avoid` in the stage), so no
 * tuft stands up through the water.
 */
const POND = [
  { id: 'pond', build: 'waterbody', contact: false, castShadow: false, params: { shape: 'pond', radius: 1.4, stretch: 1.6 }, position: '1 0 -5.5', rotation: '0 8 0' },
  { id: 'pondReeds', model: 'realreeds', contact: false, position: '1.2 0 -7.35', rotation: '0 6 0', scale: '0.9 0.9 0.9' },
  { id: 'pondLotus1', model: 'reallotus', contact: false, castShadow: false, position: '0.3 0.06 -5.9', rotation: '0 30 0', scale: '1.3 1.3 1.3' },
  { id: 'pondLotus2', model: 'reallotus', contact: false, castShadow: false, position: '1.9 0.06 -5.1', rotation: '0 140 0', scale: '1.1 1.1 1.1' },
];

/** The pages. `word` hangs over the page; `cast` is who is on it; `pond` whether the pond is there. */
const PAGES = [
  {
    key: 'Appu', word: 'APPU', hindi: 'अप्पू', color: COLOURS.appu, cast: ['appu'], length: 11000,
    say: { en: 'Hello kids! This is Appu. Appu is an elephant. He lives in the forest.', hi: 'नमस्ते बच्चो! यह अप्पू है। अप्पू एक हाथी है। वह जंगल में रहता है।' },
  },
  {
    key: 'Thirsty', word: 'THIRSTY', hindi: 'प्यासा', color: COLOURS.thirsty, cast: ['appu'], length: 11000,
    say: { en: 'One day it was very hot. The sun was shining brightly. Appu was very thirsty.', hi: 'एक दिन बहुत गर्मी थी। सूरज तेज़ चमक रहा था। अप्पू को बहुत प्यास लगी।' },
  },
  {
    key: 'Monkey', word: 'MONKEY', hindi: 'बंदर', color: COLOURS.monkey, cast: ['appu', 'monkey'], length: 12500,
    say: { en: 'Appu asked his friend the monkey — where is the water? The monkey said — the pond is that way!', hi: 'अप्पू ने अपने दोस्त बंदर से पूछा — पानी कहाँ है? बंदर बोला — उस तरफ़ तालाब है!' },
  },
  {
    key: 'Pond', word: 'POND', hindi: 'तालाब', color: COLOURS.pond, cast: ['appuAtPond'], pond: true, length: 9000,
    say: { en: 'Appu went to the pond. He drank and drank with his long trunk.', hi: 'अप्पू तालाब पर गया। उसने अपनी लंबी सूँड़ से ख़ूब पानी पिया।' },
  },
  {
    key: 'Deer', word: 'DEER', hindi: 'हिरण', color: COLOURS.deer, cast: ['appuAtPond', 'deerAtPond'], pond: true, length: 10000,
    say: { en: 'The deer was thirsty too. Appu filled his trunk and gave him water.', hi: 'हिरण भी प्यासा था। अप्पू ने सूँड़ में पानी भरकर उसे भी पिलाया।' },
  },
  {
    key: 'Friends', word: 'FRIENDS', hindi: 'दोस्त', color: COLOURS.friends, cast: ['appuAtPond', 'deerAtPond', 'monkeyAtPond'], pond: true, length: 9000,
    say: { en: 'Appu was happy. Helping our friends is a good thing to do.', hi: 'अप्पू ख़ुश था। दोस्तों की मदद करना अच्छी बात है।' },
  },
];

/** As for the wild animals lesson: the checker counts everything placed at once, and the clearing needs six models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 6,
  why:
    'Two elephants, two monkeys, a deer and the pond are placed, but a page shows at most three animals; the checker counts them all at once, and twice over because the clearing has sun shadows. ' +
    'Six models stand in the clearing (jungle tree, banana plant, bamboo, fern, boulder, flat rocks) where a place is allowed four: a jungle that is one kind of tree on bare ground is a park.',
};

const plan = clearingPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan);
const standing = standers(library, plan);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const cast = Object.fromEntries(Object.entries(CAST).map(([id, who]) => [id, standing(id, who, who.right, who.near)]));
const objects = [...Object.values(cast), ...POND];
const { steps, add: step } = stepsFor(LESSON, tables, old);

for (const page of PAGES) {
  const word = sign(page.key, page.word, page.hindi, page.color);
  objects.push(...word);
  step(page.say, page.length, {
    show: [...word.map((part) => part.id), ...page.cast, ...(page.pond ? POND.map((part) => part.id) : [])],
  });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'jungle',
  notes:
    'The story of Appu the elephant, told as a picture book in the jungle clearing: each step is a page with one word over it. ' +
    '"Hello kids!" and Appu; Appu hot and thirsty; Appu and the monkey; then the page turns to a pond with reeds and lotus: Appu at the water, the deer drinking beside him, and the three friends together. ' +
    'Words and layout both come from `npm run content:appu` (tools/build/elephantstory.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
