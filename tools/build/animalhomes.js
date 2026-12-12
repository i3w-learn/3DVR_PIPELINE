#!/usr/bin/env node
/**
 * Lay the "who lives where" lesson out in the yard at the edge of the
 * village.
 *
 *   node tools/build/animalhomes.js     rewrites app/lessons/evs-lkg-animal-habitats.json
 *
 * The place is app/stages/villageedge.json: a yard of pale beaten earth with
 * the village on the child's left and the jungle beginning at the far end,
 * so a sparrow, a dog, a bee, a cow and a lion can all turn up in it.
 * "Hello kids!", then ONE animal alone in the middle with its name over it
 * ("This is a sparrow."), and then its home comes up beside it, with the
 * home's name over that ("The sparrow lives in a nest."): NEST, KENNEL, HIVE,
 * DEN, SHED. The animal does not move between the two steps: the child sees
 * the dog, and then the dog and its kennel. An animal and its home are
 * written in one colour.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every sentence after the greeting is the one
 * the lesson always had, in the same order, so only the greeting is recorded
 * again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { EDGE_COLOURS, edgePlan } from '../../app/src/builders/edge-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-lkg-animal-habitats';
const plan = edgePlan();

/** Every word hung in the air: the two of the title, the five animals and the five homes. */
const WORDS = {
  animal: { word: 'ANIMAL', hindi: '', color: EDGE_COLOURS.title, style: 'name' },
  homes: { word: 'HOMES', hindi: '', color: EDGE_COLOURS.title, style: 'name' },
  sparrow: { word: 'SPARROW', hindi: 'गौरैया', color: EDGE_COLOURS.sparrow, style: 'name' },
  nest: { word: 'NEST', hindi: 'घोंसला', color: EDGE_COLOURS.sparrow, style: 'name' },
  dog: { word: 'DOG', hindi: 'कुत्ता', color: EDGE_COLOURS.dog, style: 'name' },
  kennel: { word: 'KENNEL', hindi: 'कुत्ताघर', color: EDGE_COLOURS.dog, style: 'name' },
  bee: { word: 'BEE', hindi: 'मधुमक्खी', color: EDGE_COLOURS.bee, style: 'name' },
  hive: { word: 'HIVE', hindi: 'छत्ता', color: EDGE_COLOURS.bee, style: 'name' },
  lion: { word: 'LION', hindi: 'शेर', color: EDGE_COLOURS.lion, style: 'name' },
  den: { word: 'DEN', hindi: 'माँद', color: EDGE_COLOURS.lion, style: 'far' },
  cow: { word: 'COW', hindi: 'गाय', color: EDGE_COLOURS.cow, style: 'name' },
  shed: { word: 'SHED', hindi: 'गौशाला', color: EDGE_COLOURS.cow, style: 'far' },
};

/** The title over the yard at the start. */
const TITLE = { words: ['animal', 'homes'], hindi: 'जानवरों के घर' };

/** An animal alone rocks slowly a little way to each side; it does not turn on a turntable, and a home does not move at all. */
const ROCK = { period: 11, swing: 22 };

/**
 * The things, and how tall each stands in the yard (`tall`, in metres).
 *
 * The cow, the lion and the dog are a little over life size, so that the dog
 * is not a speck beside them. The sparrow and the bee are many times life
 * size, or they could not be seen at all: the sparrow sits on a tree stump
 * and the bee hangs in the air, as each does, and the nest and the hive sit
 * on the same stump. A home is always big enough
 * for its animal to go in: the kennel is taller than the dog, the den and
 * the shed taller than the lion and the cow.
 *
 * `face` turns a thing from facing the child (0) towards side on (90).
 */
const THINGS = {
  stump: { model: 'realstump2', tall: 0.55 },
  sparrow: { model: 'realsparrow2', tall: 0.8, face: 20, turn: ROCK },
  sparrowHome: { model: 'realsparrow2', tall: 0.5, face: 25 },
  nest: { model: 'realnest', tall: 0.5 },
  dog: { model: 'realdog', tall: 1.25, face: -45, clip: 'Animation', turn: ROCK },
  kennel: { model: 'realkennel', tall: 2.0, face: 24 },
  bee: { model: 'realhoneybee', tall: 0.8, face: -30, turn: ROCK },
  beeToo: { model: 'realhoneybee', tall: 0.6, face: 70 },
  hive: { model: 'realhive', tall: 1.3 },
  lion: { model: 'reallion', tall: 1.6, face: -50, clip: 'Unreal Take', turn: ROCK },
  den: { model: 'realden', tall: 3.1, face: 14 },
  cow: { model: 'zebu', tall: 1.6, face: -58, clip: 'Armature|CombinedAnim|Base Layer.001', turn: ROCK },
  shed: { model: 'realbarn', tall: 3.3, face: 16 },
  helloDog: { model: 'realdog', tall: 1.15, face: 45, clip: 'Animation' },
  helloCow: { model: 'zebu', tall: 1.6, face: -55, clip: 'Armature|CombinedAnim|Base Layer.001' },
};

/** How high the top of the stump is, where the sparrow, the nest and the hive sit. */
const STUMP_TOP = 0.5;

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 11500, animal: 6000, home: 8000 };

/** The checker counts everything placed, twice over for the sun shadows; a step shows three things at most. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 190,
  distinctProps: 12,
  why:
    'The checker counts everything the lesson places at once, and twice over because the yard has sun shadows; a step shows an animal and its home and no more. ' +
    'Twelve models stand in the yard (fence, thatched house, mud house, mango tree, jungle tree, bamboo, banana plant, fern, boulder, rocks, hay bale, wheelbarrow) where a place is allowed four: ' +
    'the edge of a village is a village on one side and a jungle on the other, and one kind of tree on bare ground is neither.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

// The title's two words are written the same size, as large as lets both fit on one line.
{
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const all = TITLE.words.reduce((sum, which) => sum + wide(WORDS[which].word), 0);
  plan.title.letters.name = Math.min(plan.title.letters.name, Math.floor(((plan.title.widest - plan.title.gap) / all) * 100) / 100);
}
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const mid = plan.middle;
const heading = title('Title', TITLE);

// "Hello kids!": the title, and a dog and a cow in the yard, with the village house behind them.
const hello = [thing('helloDog', 'helloDog', { x: -1.7, z: -3.9 }), thing('helloCow', 'helloCow', { x: 1.7, z: -5.6 })];

// The sparrow on a tree stump, and then in its nest on the same stump. (The sparrow in the nest throws no shadow of its own: the nest's covers it.)
const stump = thing('stump', 'stump', { x: 0, z: -3.9 }, { arrive: undefined });
const sparrow = thing('sparrow', 'sparrow', { x: 0, y: STUMP_TOP, z: -3.9 }, { contact: false });
const nest = thing('nest', 'nest', { x: 0, y: STUMP_TOP - 0.04, z: -3.9 }, { contact: false });
const sparrowHome = thing('sparrowHome', 'sparrowHome', { x: 0.05, y: STUMP_TOP + 0.2, z: -3.95 }, { contact: false, castShadow: false });

// The dog stays where it is, and its kennel comes up behind it.
const dog = thing('dog', 'dog', { x: 0, z: -3.8 });
const kennel = thing('kennel', 'kennel', { x: -1.75, z: -5.3 });

// The bee stays in the air, and its hive comes up beside it on a tree stump of its own, with a second bee.
const bee = thing('bee', 'bee', { x: 0.2, y: 0.75, z: -3.3 }, { contact: false });
const hiveStump = thing('hiveStump', 'stump', { x: -1.5, z: -4.3 });
const hive = thing('hive', 'hive', { x: -1.5, y: STUMP_TOP - 0.06, z: -4.3 }, { contact: false });
const beeToo = thing('beeToo', 'beeToo', { x: -2.45, y: 1.45, z: -3.9 }, { contact: false });

// The lion stays, and its den comes up behind it.
const lion = thing('lion', 'lion', { x: 0.3, z: -4.5 });
const den = thing('den', 'den', { x: -2.5, z: -7.4 });

// The cow stays, and its shed comes up behind it.
const cow = thing('cow', 'cow', { x: 0.5, z: -4.8 });
const shed = thing('shed', 'shed', { x: -3.2, z: -9.6 });

/** Each pair: the animal alone and its word, then the animal with its home, whatever the home stands on, and the home's word. */
const PAIRS = [
  {
    animal: [sparrow, stump], animalWord: label('Sparrow', 'sparrow', sparrow),
    home: [stump, nest, sparrowHome], homeWord: label('Nest', 'nest', { ...nest, top: sparrowHome.top }),
    is: { en: 'This is a sparrow.', hi: 'यह गौरैया है।' },
    lives: { en: 'The sparrow lives in a nest.', hi: 'गौरैया घोंसले में रहती है।' },
  },
  {
    animal: [dog], animalWord: label('Dog', 'dog', dog),
    home: [kennel, dog], homeWord: label('Kennel', 'kennel', kennel),
    is: { en: 'This is a dog.', hi: 'यह कुत्ता है।' },
    lives: { en: 'The dog lives in a kennel.', hi: 'कुत्ता कुत्ताघर में रहता है।' },
  },
  {
    animal: [bee], animalWord: label('Bee', 'bee', bee),
    home: [hiveStump, hive, bee, beeToo], homeWord: label('Hive', 'hive', hive),
    is: { en: 'This is a bee.', hi: 'यह मधुमक्खी है।' },
    lives: { en: 'The bee lives in a hive.', hi: 'मधुमक्खी छत्ते में रहती है।' },
  },
  {
    animal: [lion], animalWord: label('Lion', 'lion', lion),
    home: [den, lion], homeWord: label('Den', 'den', den),
    is: { en: 'This is a lion.', hi: 'यह शेर है।' },
    lives: { en: 'The lion lives in a den.', hi: 'शेर माँद में रहता है।' },
  },
  {
    animal: [cow], animalWord: label('Cow', 'cow', cow),
    home: [shed, cow], homeWord: label('Shed', 'shed', shed),
    is: { en: 'This is a cow.', hi: 'यह गाय है।' },
    lives: { en: 'The cow lives in a shed.', hi: 'गाय गौशाला में रहती है।' },
  },
];

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const placed = new Map();
const keep = (list) => { for (const one of list) placed.set(one.id, one); return ids(list); };

step(
  { en: 'Hello kids! We live in a house. Animals have homes too. Let us see who lives where.', hi: 'नमस्ते बच्चो! हम घर में रहते हैं। जानवरों के भी घर होते हैं। देखो, कौन कहाँ रहता है।' },
  LENGTH.hello,
  { show: keep([...heading, ...hello]) },
);
for (const pair of PAIRS) {
  step(pair.is, LENGTH.animal, { show: keep([...pair.animalWord, ...pair.animal]) });
  step(pair.lives, LENGTH.home, { show: keep([...pair.homeWord, ...pair.home]) });
}

const objects = strip([...placed.values()]);
const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'villageedge',
  notes:
    'Who lives where, in a yard at the edge of a village: the village on the left, the jungle at the far end. "Hello kids!" first, with a dog and a cow in the yard. ' +
    'Then each animal alone in the middle with its name over it in solid letters and in Hindi, and after it the same animal at its home with the home\'s name over that ' +
    '(SPARROW and NEST, DOG and KENNEL, BEE and HIVE, LION and DEN, COW and SHED). The sparrow and the bee are many times life size, to be seen. ' +
    'Words and layout both come from tools/build/animalhomes.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
