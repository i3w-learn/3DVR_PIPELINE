#!/usr/bin/env node
/**
 * Lay the wild animals lesson out in the jungle clearing.
 *
 *   npm run content:animals     rewrites app/lessons/eng-nur-wild-animals.json
 *
 * The lesson is a walk into the jungle: "Hello kids!", then ONE animal in the
 * middle of the clearing, alone, in the sun, with its name in the air over
 * it, and the voice says what it is and one thing about it. Ten animals,
 * eleven steps. There is no board: the place is a real clearing
 * (app/stages/jungle.json), and the animal is the thing to look at.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each animal
 * that is named. Marathi and Odia come from raw/translations/, as they do
 * for every lesson. A clip is named after its step
 * (eng-nur-wild-animals-s07.mp3), so adding or moving a step means recording
 * again from that step on. The first eight animals keep the order the lesson
 * always had, so the clips of the sentences that did not change stay good.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ANIMAL_COLOURS, clearingPlan } from '../../app/src/builders/animal-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

/**
 * The ten animals, in the order the lesson says them.
 *
 * `say` is the line the voice speaks while the animal is the one thing in the
 * clearing: its name, then one thing about it.
 *
 * `long` is how long the animal is in the clearing, nose to tail, in metres.
 * The small ones are bigger than life, or a fox could not be seen from a
 * school bench, and the giants a little smaller, or they would hide their own
 * names; but the elephant is still the biggest and the giraffe the tallest,
 * so "very big" and "very tall" are true of what the child sees when the
 * voice says them.
 *
 * `clip` is what the animal does while it stands there (the model's own
 * movement, by its name in the file). `face` turns it from facing the child
 * (0) towards side on (90): an animal is known by its side, not its nose.
 */
const ANIMALS = [
  {
    id: 'lion', model: 'reallion', word: 'LION', hindi: 'शेर', long: 2.9, clip: 'Unreal Take',
    say: { en: 'This is a lion. The lion is the king of the forest.', hi: 'यह शेर है। शेर जंगल का राजा है।' },
  },
  {
    id: 'tiger', model: 'realtiger', word: 'TIGER', hindi: 'बाघ', long: 3.0, clip: 'Walk',
    say: { en: 'This is a tiger. The tiger has stripes.', hi: 'यह बाघ है। बाघ के शरीर पर धारियाँ हैं।' },
  },
  {
    id: 'elephant', model: 'realelephant', word: 'ELEPHANT', hindi: 'हाथी', long: 3.5, clip: 'Stand_01',
    say: { en: 'This is an elephant. The elephant is very big.', hi: 'यह हाथी है। हाथी बहुत बड़ा होता है।' },
  },
  {
    id: 'giraffe', model: 'realgiraffe', word: 'GIRAFFE', hindi: 'जिराफ़', long: 3.4, clip: 'Take 01',
    say: { en: 'This is a giraffe. The giraffe is very tall.', hi: 'यह जिराफ़ है। जिराफ़ बहुत लंबा होता है।' },
  },
  {
    id: 'bear', model: 'realbear', word: 'BEAR', hindi: 'भालू', long: 2.5, clip: 'Stand_Idle_01',
    say: { en: 'This is a bear. The bear is big and strong.', hi: 'यह भालू है। भालू बड़ा और ताकतवर होता है।' },
  },
  {
    id: 'zebra', model: 'realzebra', word: 'ZEBRA', hindi: 'ज़ेबरा', long: 2.8, clip: 'Idle01',
    say: { en: 'This is a zebra. The zebra has black and white stripes.', hi: 'यह ज़ेबरा है। ज़ेबरा के शरीर पर काली और सफ़ेद धारियाँ हैं।' },
  },
  {
    id: 'deer', model: 'realdeer', word: 'DEER', hindi: 'हिरण', long: 2.3, clip: 'Stand_Eating_01',
    say: { en: 'This is a deer. The deer runs very fast.', hi: 'यह हिरण है। हिरण बहुत तेज़ भागता है।' },
  },
  {
    id: 'monkey', model: 'realmonkey', word: 'MONKEY', hindi: 'बंदर', long: 1.2,
    say: { en: 'This is a monkey. The monkey lives in the trees.', hi: 'यह बंदर है। बंदर पेड़ों पर रहता है।' },
  },
  {
    id: 'fox', model: 'realfox', word: 'FOX', hindi: 'लोमड़ी', long: 2.1, clip: 'A3_Stand_Idle_01',
    say: { en: 'This is a fox. The fox has a bushy tail.', hi: 'यह लोमड़ी है। लोमड़ी की पूँछ झबरी होती है।' },
  },
  {
    id: 'rhino', model: 'realrhino', word: 'RHINO', hindi: 'गैंडा', long: 3.3, clip: 'Animation',
    say: { en: 'This is a rhino. The rhino has a horn on its nose.', hi: 'यह गैंडा है। गैंडे की नाक पर सींग होता है।' },
  },
];

/**
 * "Hello kids!": the words WILD ANIMALS, and three of the animals standing in
 * the clearing together to say what the words mean, each `right` and `near`
 * of the middle and `long` metres from nose to tail.
 */
const HELLO = {
  word: 'WILD ANIMALS',
  hindi: 'जंगली जानवर',
  herd: [
    { id: 'Elephant', model: 'realelephant', long: 3.3, clip: 'Stand_01', right: -2.7, near: -1.5, face: 50 },
    { id: 'Giraffe', model: 'realgiraffe', long: 2.6, clip: 'Take 01', right: 2.8, near: -1.6, face: -55 },
    { id: 'Lion', model: 'reallion', long: 2.3, clip: 'Unreal Take', right: 0.1, near: 0.8, face: 40 },
  ],
  say: { en: 'Hello kids! Today we will learn the names of wild animals.', hi: 'नमस्ते बच्चो! आज हम जंगली जानवरों के नाम सीखेंगे।' },
};

/** Which way an animal stands if it does not say: three quarters on, so the child sees its face and its side. */
const FACE = 55;

/**
 * An animal does not turn on a turntable as a fruit does. It rocks slowly a
 * little way to each side of where it stands, which shows it is a solid
 * thing with a far side, and keeps its face to the child.
 */
const ROCK = { period: 11, swing: 24 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, animal: 7500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places ten animals and a herd of
 * three more, and shows one. The clearing also needs six models where the
 * checker allows a place four: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 6,
  why:
    'All ten animals and the three of the greeting are placed, but a step shows one of them; the checker counts them all at once, and twice over because the clearing has sun shadows. ' +
    'Six models stand in the clearing (jungle tree, banana plant, bamboo, fern, boulder, flat rocks) where a place is allowed four: a jungle that is one kind of tree on bare ground is a park. ' +
    'The six together are under 4 MB.',
};

const plan = clearingPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * A name in the air over the animal: the word in solid letters, and its Hindi
 * on a card under it. The letters have no space among them, so two words
 * ("WILD ANIMALS") are two sets of letters side by side on one line, with a
 * gap between, both small enough that the line fits.
 */
function sign(key, word, hindi, color) {
  const words = word.split(' ');
  // How wide a word is for each metre of letter height.
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.5;
  const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
  // A title of two words may run wider than one animal's name: nothing stands under its ends.
  const widest = words.length > 1 ? plan.word.widest * 1.3 : plan.word.widest;
  const height = Math.min(plan.word.most, Math.floor((widest / perMetre) * 100) / 100);
  let left = -(perMetre * height) / 2;
  const letters = words.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: 0.26, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: at(plan.stand.x + middle, plan.word.y, plan.word.z),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
      position: at(plan.stand.x, plan.hindi.y, plan.hindi.z),
      arrive: 'pop',
    },
  ];
}

/** One animal standing on the ground, `long` metres from nose to tail and no taller than the plan allows. */
function standing(id, animal, right = 0, near = 0) {
  const size = library[animal.model];
  if (!size) throw new Error(`${animal.model} is not in the library`);
  const grown = Math.floor(Math.min(animal.long / Math.max(size.width, size.depth), plan.tallest / size.height) * 100) / 100;
  const object = {
    id, model: animal.model,
    position: at(plan.stand.x + right, plan.stand.top, plan.stand.z + near),
    rotation: `0 ${animal.face ?? FACE} 0`,
    scale: at(grown, grown, grown),
    arrive: 'pop',
  };
  if (animal.clip) object.clip = animal.clip;
  return object;
}

const file = lessonFile('eng-nur-wild-animals');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const herd = HELLO.herd.map((animal) => standing(`herd${animal.id}`, animal, animal.right, animal.near));
const title = sign('Hello', HELLO.word, HELLO.hindi, ANIMAL_COLOURS.hello);
const objects = [...title, ...herd];
const { steps, add: step } = stepsFor('eng-nur-wild-animals', tables, old);

// "Hello kids!": the title, and three animals together to say what the words mean.
step(HELLO.say, LENGTH.hello, { show: [...title, ...herd].map((thing) => thing.id) });

for (const animal of ANIMALS) {
  const name = cap(animal.id);
  objects.push(...sign(name, animal.word, animal.hindi, ANIMAL_COLOURS[animal.id]));
  objects.push({ ...standing(animal.id, animal), turn: ROCK });

  // "This is a lion. The lion is the king of the forest.": the one animal, and its name over it.
  step(animal.say, LENGTH.animal, { show: [`word${name}`, `hindi${name}`, animal.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'jungle',
  notes:
    'Ten wild animals in a jungle clearing, one at a time. ' +
    '"Hello kids!" first, with three of the animals standing together. Then each animal alone in the middle of the clearing, in the sun, with its name in the air over it in solid letters and in Hindi, ' +
    'while the voice names it and says one thing about it ("This is a tiger. The tiger has stripes."). ' +
    'The small animals are bigger than life so they can be seen from a bench, but the elephant is still the biggest and the giraffe the tallest. ' +
    'Words and layout both come from `npm run content:animals` (tools/build/wildanimals.js): change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
