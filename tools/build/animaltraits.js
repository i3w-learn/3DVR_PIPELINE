#!/usr/bin/env node
/**
 * Lay the "what is special about each wild animal" lesson out in the jungle
 * clearing.
 *
 *   npm run content:traits     rewrites app/lessons/eng-nur-wild-animal-traits.json
 *
 * The same clearing the wild animals are named in (app/stages/jungle.json):
 * a child who has just learnt "this is a giraffe" now looks at the giraffe
 * again and is told what is special about it. "Hello kids!", then ONE animal
 * in the middle of the clearing, and over it not its name but the name of its
 * special part: NECK, TRUNK, STRIPES, MANE, HORN, TAIL.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (eng-nur-wild-animal-traits-s03.mp3), and the first five animals keep the
 * order and the sentences the lesson always had, so only the greeting and
 * the last animal are recorded again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ANIMAL_COLOURS, clearingPlan } from '../../app/src/builders/animal-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs, standers } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { cap } from '../lib/shelf.js';

/**
 * The six animals, in the order the lesson says them. `word` is the special
 * part the voice talks about, and `face` turns the animal so that part is the
 * part the child sees best: side on for a neck or stripes, towards the child
 * for a mane or a horn. `long` is its length in the clearing, in metres (see
 * tools/build/wildanimals.js: the same animal is the same size in both).
 */
const ANIMALS = [
  {
    id: 'giraffe', model: 'realgiraffe', word: 'NECK', hindi: 'गर्दन', long: 3.4, clip: 'Take 01', face: 70,
    say: { en: 'The giraffe has a very long neck. It eats leaves from the tallest trees.', hi: 'जिराफ़ की गर्दन बहुत लंबी है। वह ऊँचे पेड़ों के पत्ते खाता है।' },
  },
  {
    id: 'elephant', model: 'realelephant', word: 'TRUNK', hindi: 'सूँड़', long: 3.5, clip: 'Stand_01', face: 40,
    say: { en: 'The elephant has a long trunk. It drinks water with its trunk.', hi: 'हाथी की लंबी सूँड़ है। सूँड़ से वह पानी पीता है।' },
  },
  {
    id: 'zebra', model: 'realzebra', word: 'STRIPES', hindi: 'धारियाँ', long: 2.8, clip: 'Idle01', face: 75,
    say: { en: 'The zebra has black and white stripes.', hi: 'ज़ेबरा के शरीर पर काली-सफ़ेद धारियाँ हैं।' },
  },
  {
    id: 'lion', model: 'reallion', word: 'MANE', hindi: 'अयाल', long: 2.9, clip: 'Unreal Take', face: 20,
    say: { en: 'The lion has thick hair round its neck. It is called a mane.', hi: 'शेर की गर्दन पर घने बाल हैं। इसे अयाल कहते हैं।' },
  },
  {
    id: 'rhino', model: 'realrhino', word: 'HORN', hindi: 'सींग', long: 3.3, clip: 'Animation', face: 60,
    say: { en: 'The rhinoceros has a horn on its nose.', hi: 'गैंडे की नाक पर सींग है।' },
  },
  {
    // The lesson used to end on the kangaroo's pouch. The only free kangaroo is a plain brown shape with no pouch to see
    // (and the camel in the library wears a cloth over its hump), so the fox and its tail stand here.
    id: 'fox', model: 'realfox', word: 'TAIL', hindi: 'पूँछ', long: 2.3, clip: 'A3_Stand_Idle_01', face: 115,
    say: { en: 'The fox has a bushy tail.', hi: 'लोमड़ी की पूँछ झबरी होती है।' },
  },
];

/** "Hello kids!": the title, and three of the animals standing in the clearing together. */
const HELLO = {
  word: 'SPECIAL',
  hindi: 'कुछ ख़ास',
  herd: [
    { id: 'Giraffe', model: 'realgiraffe', long: 2.6, clip: 'Take 01', right: -2.7, near: -1.6, face: 60 },
    { id: 'Zebra', model: 'realzebra', long: 2.3, clip: 'Idle01', right: 2.7, near: -1.2, face: -60 },
    { id: 'Lion', model: 'reallion', long: 2.2, clip: 'Unreal Take', right: 0.1, near: 0.9, face: 40 },
  ],
  say: {
    en: 'Hello kids! Every wild animal has something special. Let us look.',
    hi: 'नमस्ते बच्चो! हर जंगली जानवर में कुछ ख़ास होता है। चलो देखें।',
  },
};

/** An animal rocks slowly a little way to each side of where it stands; it does not turn on a turntable. */
const ROCK = { period: 11, swing: 22 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7500, animal: 8500 };

/** As for the wild animals lesson: every animal is placed and one is shown, and the clearing needs six models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 6,
  why:
    'All six animals and the three of the greeting are placed, but a step shows one of them; the checker counts them all at once, and twice over because the clearing has sun shadows. ' +
    'Six models stand in the clearing (jungle tree, banana plant, bamboo, fern, boulder, flat rocks) where a place is allowed four: a jungle that is one kind of tree on bare ground is a park.',
};

const plan = clearingPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan);
const standing = standers(library, plan);

const file = lessonFile('eng-nur-wild-animal-traits');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const herd = HELLO.herd.map((animal) => standing(`herd${animal.id}`, animal, animal.right, animal.near));
const title = sign('Hello', HELLO.word, HELLO.hindi, ANIMAL_COLOURS.hello);
const objects = [...title, ...herd];
const { steps, add: step } = stepsFor('eng-nur-wild-animal-traits', tables, old);

// "Hello kids!": the title, and three animals together.
step(HELLO.say, LENGTH.hello, { show: [...title, ...herd].map((thing) => thing.id) });

for (const animal of ANIMALS) {
  const name = cap(animal.id);
  objects.push(...sign(name, animal.word, animal.hindi, ANIMAL_COLOURS[animal.id]));
  objects.push({ ...standing(animal.id, animal), turn: ROCK });

  // "The giraffe has a very long neck.": the one animal, and the name of its special part over it.
  step(animal.say, LENGTH.animal, { show: [`word${name}`, `hindi${name}`, animal.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'jungle',
  notes:
    'What is special about six wild animals, in the jungle clearing the wild animals are named in. ' +
    '"Hello kids!" first, with three of the animals together. Then each animal alone in the middle of the clearing, turned so its special part shows, ' +
    'with the name of that part in the air over it in solid letters and in Hindi (NECK, TRUNK, STRIPES, MANE, HORN, TAIL) while the voice says what is special. ' +
    'Words and layout both come from `npm run content:traits` (tools/build/animaltraits.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
