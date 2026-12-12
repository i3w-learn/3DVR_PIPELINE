#!/usr/bin/env node
/**
 * Lay the "whose footprints" lesson out in the yard at the edge of the
 * village.
 *
 *   node tools/build/footprints.js     rewrites app/lessons/evs-lkg-animal-footprints.json
 *
 * The place is app/stages/villageedge.json, the same yard the animals' homes
 * are shown in (tools/build/animalhomes.js). Its floor is pale beaten earth,
 * which is where footprints are found, and a dark print shows on it as
 * clearly as a shadow does. ONE trail of prints alone, walking away from
 * the child across the yard ("Whose footprints are these on the ground?"),
 * and then the animal that made them standing at the end of its own trail
 * with its name over it ("The cow made them!").
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. The lesson has the eight steps it always had,
 * so every recorded clip keeps its number. The first step is the first
 * question with "Hello kids!" said before it; the other seven sentences are
 * the old ones word for word. (The Hindi of the horse's line read "घोड़ा के";
 * it now reads "घोड़े के".)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { EDGE_COLOURS, edgePlan } from '../../app/src/builders/edge-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'evs-lkg-animal-footprints';
const plan = edgePlan();

/** Every word hung in the air: the title (which is also what a trail is called), and the four animals. */
const WORDS = {
  prints: { word: 'FOOTPRINTS', hindi: 'पैरों के निशान', color: EDGE_COLOURS.prints, style: 'name' },
  cow: { word: 'COW', hindi: 'गाय', color: EDGE_COLOURS.cow, style: 'far' },
  horse: { word: 'HORSE', hindi: 'घोड़ा', color: EDGE_COLOURS.horse, style: 'far' },
  hen: { word: 'HEN', hindi: 'मुर्गी', color: EDGE_COLOURS.hen, style: 'name' },
  elephant: { word: 'ELEPHANT', hindi: 'हाथी', color: EDGE_COLOURS.elephant, style: 'far' },
};

/** An animal that has just walked up the yard stands side on, turned a little away, at the end of its trail. */
const AWAY = 112;

/**
 * The four animals in the order the lesson shows them. `tall` is how tall
 * the animal stands, in metres: the cow, the horse and the elephant about
 * life size, the hen twice life size so that it can be seen across the yard.
 *
 * `prints` is its trail (see app/src/builders/tracks.js): `size` the length
 * of one print, drawn larger than life to be seen, `count` how many, `stride`
 * the step from one to the next and `gait` how far each is to the side.
 * `from` is how far in front of the child the first print is, and `stands`
 * how far off the animal is, a step or two beyond its last print.
 */
const ANIMALS = [
  {
    id: 'cow', model: 'zebu', tall: 1.6, clip: 'Armature|CombinedAnim|Base Layer.001',
    prints: { kind: 'cow', size: 0.55, count: 5, stride: 0.74, gait: 0.26 }, from: -2.6, stands: -6.9,
    say: { en: 'The cow made them!', hi: 'ये गाय के पैरों के निशान हैं!' },
  },
  {
    id: 'horse', model: 'realhorse', tall: 1.85, clip: 'Skeleton|1 Ilde',
    prints: { kind: 'horse', size: 0.55, count: 5, stride: 0.74, gait: 0.26 }, from: -2.6, stands: -7.1,
    say: { en: 'The horse made them!', hi: 'ये घोड़े के पैरों के निशान हैं!' },
  },
  {
    id: 'hen', model: 'realhen', tall: 1.0, clip: 'peck_idle2', clipSpeed: 0.45,
    prints: { kind: 'hen', size: 0.46, count: 6, stride: 0.45, gait: 0.17 }, from: -2.4, stands: -5.5,
    say: { en: 'The hen made them!', hi: 'ये मुर्गी के पैरों के निशान हैं!' },
  },
  {
    id: 'elephant', model: 'realelephant', tall: 3.1, clip: 'Stand_01',
    prints: { kind: 'elephant', size: 0.85, count: 5, stride: 1.15, gait: 0.5 }, from: -2.8, stands: -9.5,
    say: { en: 'The elephant made them!', hi: 'ये हाथी के पैरों के निशान हैं!' },
  },
];

/** The question, asked over every trail in the same words. */
const WHOSE = { en: 'Whose footprints are these on the ground?', hi: 'ज़मीन पर ये निशान किसके पैरों के हैं?' };

/** The first step: "Hello kids!", and the same question asked of the first trail. */
const HELLO = {
  en: 'Hello kids! Animals leave footprints on the ground. Whose footprints are these?',
  hi: 'नमस्ते बच्चो! जानवर ज़मीन पर पैरों के निशान छोड़ते हैं। ये निशान किसके पैरों के हैं?',
};

/** How high over the trail the word FOOTPRINTS hangs: the height of an unseen "top" the label is hung by. */
const OVER_TRAIL = 1.55;

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 10500, whose: 8000, made: 8000 };

/** The checker counts everything placed, twice over for the sun shadows; a step shows one animal and its trail. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 190,
  distinctProps: 12,
  why:
    'The checker counts everything the lesson places at once, and twice over because the yard has sun shadows; a step shows one trail and one animal. ' +
    'Twelve models stand in the yard (fence, thatched house, mud house, mango tree, jungle tree, bamboo, banana plant, fern, boulder, rocks, hay bale, wheelbarrow) where a place is allowed four: ' +
    'the edge of a village is a village on one side and a jungle on the other, and one kind of tree on bare ground is neither.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const THINGS = {};
for (const animal of ANIMALS) {
  THINGS[animal.id] = { model: animal.model, tall: animal.tall, face: AWAY, clip: animal.clip };
}
// The title is one long word: written as large as lets it fit over the yard.
plan.title.letters.name = Math.min(plan.title.letters.name, Math.floor(plan.title.widest * letterHeight(font, WORDS.prints.word, Infinity, 1) * 100) / 100);
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const placed = new Map();
const keep = (list) => { for (const one of list) placed.set(one.id, one); return ids(list); };
const speed = (object, animal) => (animal.clipSpeed ? { ...object, clipSpeed: animal.clipSpeed } : object);

// "Hello kids!" is said over the first trail, under the title of the lesson.
const heading = title('Title', { words: ['prints'], hindi: WORDS.prints.hindi });

for (const [i, animal] of ANIMALS.entries()) {
  const name = cap(animal.id);
  const last = animal.from - (animal.prints.count - 1) * animal.prints.stride;
  const trail = {
    id: `${animal.id}Prints`, build: 'footprints', contact: false, castShadow: false,
    params: animal.prints,
    position: at(0, 0, animal.from),
  };
  const asked = label(`${name}Prints`, 'prints', { position: at(0, 0, (animal.from + last) / 2), top: OVER_TRAIL });
  const maker = speed(thing(animal.id, animal.id, { x: 0, z: animal.stands }), animal);
  const named = label(name, animal.id, maker);

  // "Whose footprints are these on the ground?": the trail alone, and what it is called.
  if (i === 0) step(HELLO, LENGTH.hello, { show: keep([...heading, trail]) });
  else step(WHOSE, LENGTH.whose, { show: keep([...asked, trail]) });
  // "The cow made them!": the same trail, and the animal at the end of it with its name.
  step(animal.say, LENGTH.made, { show: keep([...named, trail, maker]) });
}

const objects = strip([...placed.values()]);
const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'villageedge',
  notes:
    'Whose footprints, in a yard of pale earth at the edge of a village. "Hello kids!" first, over the first trail and under the title. ' +
    'Each trail of prints is shown alone, walking away from the child, under the word FOOTPRINTS, and after it the same trail with the animal that made it standing at its end under its own name ' +
    '(cow, horse, hen, elephant). The prints are drawn larger than life and the hen is twice life size, to be seen. ' +
    'Words and layout both come from tools/build/footprints.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
