#!/usr/bin/env node
/**
 * Lay the pets lesson out as a little play on a plain page.
 *
 *   node tools/build/petscare.js     writes app/stages/petghar.json and
 *                                    app/lessons/gk-lkg-pets-care.json
 *
 * Sheet topic LKG G.K. "Pets and their care". One girl and her five pets at
 * home, on one low round stand close to the child, in front of a pale house
 * of light on a plain warm page (app/src/builders/petnatak.js). Every pet is
 * made by hand in one soft-toy style, and what the voice says is what is
 * seen:
 *
 *    1 hello    she waves, and her five pets come to her one by one
 *    2 DOG      trots to the front, licks her hand, barks twice
 *    3 CAT      pads to the front, sits, says meow, rubs against her leg
 *    4 RABBIT   hops three hops to her carrot and nibbles it
 *    5 PARROT   flies a loop from its perch and back, then says hello
 *    6 FISH     swims round its bowl, bubbles rising
 *    7 FOOD     she pours the dog's food and he eats; a pinch for the fish
 *    8 WATER    she fills the cat's dish from a jug and the cat laps
 *    9 CLEAN    the fish bowl is cloudy and green; she wipes it, pours in
 *               fresh water, and it is clear; the fish looks out
 *   10 WALK     outside, the dog on his lead trots round the flower bed
 *   11 GENTLE   she sits by the cat and strokes it slowly; its eyes close
 *   12 VET      the dog is poorly; the vet listens to his chest and puts a
 *               plaster on his paw; his tail wags again
 *   13 LOVE     she sits with all five round her and hugs the dog
 *
 * The pets already met wait in a row at the back while a new one is met.
 * Each step has one name over it, in solid letters with its Hindi on a card,
 * always in the same place and the same colour.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), and are
 * what the lesson has always said, in the same order, so the clips recorded
 * for them (gk-lkg-pets-care-s01.mp3 …) still belong to them. Marathi and
 * Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-pets-care';
const STAGE = 'petghar';

const font = await loadFont();
const tables = await loadTables();
const r3 = (n) => Math.round(n * 1000) / 1000;

/**
 * The stand: its top is 0.5 m up, its middle 2.25 m in front of the child, and
 * it is 1 m deep, so the pet being met comes to within 1.6 m. From a child's
 * eye at 1.25 m the feet on its front are then just above the bar of words a
 * teacher's flat screen has along its bottom, and its two sides are 35
 * degrees to either side (the row of met pets ends at 27).
 */
const STAND = { x: 0, y: 0.5, z: -2.25, wide: 1.6, deep: 1.0 };

/**
 * A name: solid letters that stand still, and the Hindi on a pale card under
 * them with a clear gap. Its foot is 1.92 m up over the middle of the stand,
 * so the top of the letters is 26 degrees above the child's eyes, over the
 * roof of the house of light, and nothing on the stand reaches it.
 */
const NAME = { letters: 0.26, card: 0.345, gap: 0.05, foot: 1.92, z: STAND.z - 0.42, widest: 2.35, color: '#2b4fa8' };
const CARD = '#fffdf3';

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

/** A part to play that only waits, then pops up: a name comes when the voice says it. `calls` is the second its own sound is made. */
const popAt = (spot, t, calls) => ({
  exact: true,
  ...(calls === undefined ? {} : { calls }),
  path: [
    { t: 0, at: spot, size: 0.001 },
    { t: Math.max(0.05, t), at: spot, size: 0.001 },
    { t: t + 0.22, at: spot, size: 1.1 },
    { t: t + 0.4, at: spot, size: 1, stop: true },
  ],
});

/** A name over a step: `word` in solid letters, the Hindi on its card under it. */
function named(key, { word, hindi, comes = 0.4, sound, calls }) {
  const height = Math.min(NAME.letters, Math.floor((NAME.widest / wide(word)) * 100) / 100);
  const y = NAME.foot + NAME.card + NAME.gap;
  return [
    {
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height, depth: r3(height * 0.14), drop: 0, color: NAME.color, float: false, shadow: false, spacing: SPACING },
      position: at(STAND.x, y, NAME.z),
      ...(sound ? { sound } : {}),
      perform: popAt([STAND.x, r3(y), r3(NAME.z)], comes, sound ? calls : undefined),
    },
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: NAME.card, card: CARD },
      position: at(STAND.x, NAME.foot, NAME.z),
      perform: popAt([STAND.x, r3(NAME.foot), r3(NAME.z)], comes + 0.25),
    },
  ];
}

/**
 * The thirteen steps: the act the play gives it, what is said, and the name
 * over it. A pet's own sound (a bark, a meow, a squawk) comes after the voice
 * has finished with it, at `calls` seconds, when the play opens its mouth.
 */
const STEPS = [
  {
    key: 'Pets', act: 'hello', length: 10000,
    say: { en: 'Hello kids! Today we will meet some pets. A pet is an animal that lives with us at home.', hi: 'नमस्ते बच्चो! आज हम पालतू जानवरों से मिलेंगे। पालतू जानवर हमारे साथ घर में रहते हैं।' },
    name: { word: 'PETS', hindi: 'पालतू जानवर', comes: 1.4 },
  },
  {
    key: 'Dog', act: 'dog', length: 7500,
    say: { en: 'This is a dog. A dog is a good friend. Woof, woof!', hi: 'यह कुत्ता है। कुत्ता अच्छा दोस्त होता है। भौं, भौं!' },
    name: { word: 'DOG', hindi: 'कुत्ता', comes: 0.7, sound: 'dog.mp3', calls: 5.3 },
  },
  {
    key: 'Cat', act: 'cat', length: 7000,
    say: { en: 'This is a cat. The cat says meow.', hi: 'यह बिल्ली है। बिल्ली म्याऊँ करती है।' },
    name: { word: 'CAT', hindi: 'बिल्ली', comes: 0.7, sound: 'cat.mp3', calls: 3.4 },
  },
  {
    key: 'Rabbit', act: 'rabbit', length: 8000,
    say: { en: 'This is a rabbit. A rabbit hops, and it loves carrots.', hi: 'यह खरगोश है। खरगोश फुदकता है, और उसे गाजर बहुत पसंद है।' },
    name: { word: 'RABBIT', hindi: 'खरगोश', comes: 0.7 },
  },
  {
    key: 'Parrot', act: 'parrot', length: 7500,
    say: { en: 'This is a parrot. A parrot can fly, and it can talk!', hi: 'यह तोता है। तोता उड़ सकता है, और बोल भी सकता है!' },
    name: { word: 'PARROT', hindi: 'तोता', comes: 0.7, sound: 'parrot.mp3', calls: 5.0 },
  },
  {
    key: 'Fish', act: 'fish', length: 7000,
    say: { en: 'This is a fish. It lives in water, in a fish bowl.', hi: 'यह मछली है। यह पानी में, मछली के बर्तन में रहती है।' },
    name: { word: 'FISH', hindi: 'मछली', comes: 0.7 },
  },
  {
    key: 'Food', act: 'food', length: 10000,
    say: { en: 'Pets need food. Give your pet its food every day.', hi: 'पालतू जानवरों को खाना चाहिए। अपने पालतू को रोज़ खाना दो।' },
    name: { word: 'FOOD', hindi: 'खाना', comes: 0.8 },
  },
  {
    key: 'Water', act: 'water', length: 10000,
    say: { en: 'Give your pet fresh, clean water to drink.', hi: 'अपने पालतू को पीने के लिए ताज़ा, साफ़ पानी दो।' },
    name: { word: 'WATER', hindi: 'पानी', comes: 1.9 },
  },
  {
    key: 'Clean', act: 'clean', length: 9000,
    say: { en: "Keep your pet's home clean.", hi: 'अपने पालतू का घर साफ़ रखो।' },
    name: { word: 'CLEAN', hindi: 'सफ़ाई', comes: 1.9 },
  },
  {
    key: 'Walk', act: 'walk', length: 10500,
    say: { en: 'Take your dog for a walk every day.', hi: 'अपने कुत्ते को रोज़ सैर पर ले जाओ।' },
    name: { word: 'WALK', hindi: 'सैर', comes: 1.5 },
  },
  {
    key: 'Gentle', act: 'gentle', length: 8500,
    say: { en: 'Be gentle. Pat your pet softly.', hi: 'प्यार से रहो। अपने पालतू को धीरे से सहलाओ।' },
    name: { word: 'GENTLE', hindi: 'प्यार से', comes: 0.5 },
  },
  {
    key: 'Vet', act: 'vet', length: 11000,
    say: { en: 'When a pet is sick, we take it to the vet. A vet is a doctor for animals.', hi: 'जब पालतू बीमार हो, तो हम उसे पशु डॉक्टर के पास ले जाते हैं।' },
    name: { word: 'VET', hindi: 'पशु डॉक्टर', comes: 2.3 },
  },
  {
    key: 'Love', act: 'love', length: 8500,
    say: { en: 'Love your pets, and take good care of them!', hi: 'अपने पालतू जानवरों से प्यार करो, और उनका अच्छे से ध्यान रखो!' },
    name: { word: 'LOVE', hindi: 'प्यार', comes: 0.3 },
  },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the pets lesson is played on: one warm colour all round, overhead and underfoot, and nothing in it. The lesson stands one low round stand in front of the child, ' +
    'with a girl and her five pets on it and a pale house of light behind. ' +
    'Drawn by app/src/builders/studio.js; the play is app/src/builders/petnatak.js. WRITTEN BY tools/build/petscare.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the round heads and the wet eyes; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff4e2', intensity: 1.25, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each body throws a short shadow back and to the right across the rug.' },
  light: { sky: '#fffaf0', ground: '#f6e2c0', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.25', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#ffe9c2', shade: '#9a6a3a', strength: 0 } },
  ],
};

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'petPlay', build: 'petnatak', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), stand: STAND.y, wide: STAND.wide, deep: STAND.deep },
  position: at(STAND.x, STAND.y, STAND.z),
};
const objects = [play];

for (const s of STEPS) {
  const name = named(s.key, s.name);
  objects.push(...name);
  step(s.say, s.length, { show: [play.id, ...name.map((o) => o.id)] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Pets and their care as a little play on a plain warm page (app/src/builders/petnatak.js): one girl and her five pets at home, on one low round stand close to the child, a pale house of light behind. ' +
    'Every pet is made by hand in one soft-toy style: a dog, a round grey cat, a rabbit with long ears, a green parrot with a red beak on its perch, a goldfish in a round glass bowl. ' +
    'Hello, and the five come to her one by one. Then one pet a step, each coming to the front and doing what is said: the DOG licks her hand and barks, the CAT says meow and rubs against her leg, the RABBIT hops three hops to her carrot, ' +
    'the PARROT flies a loop from its perch and says hello, the FISH swims round its bowl; the ones already met wait in a row at the back. ' +
    'Then the care, each seen done: FOOD poured into the dog\'s bowl and a pinch for the fish, WATER poured into the cat\'s dish, the cloudy green fish bowl wiped CLEAN and filled with fresh water, ' +
    'a WALK with the dog on his lead round the flower bed, the cat stroked GENTLY till its eyes close, the poorly dog at the VET, who listens to his chest and puts a plaster on his paw; and last all five round her and a hug for the dog. ' +
    'One name over each step, in solid letters with its Hindi on a card, always in the same place. The words are what the lesson has always said, so the clips are the old ones. ' +
    'Words and layout come from tools/build/petscare.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
