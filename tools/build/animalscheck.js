#!/usr/bin/env node
/**
 * Lay the animal quiz out on the park lawn.
 *
 *   npm run content:animalscheck     rewrites app/lessons/eng-nur-animals-check.json
 *
 * The lesson where the child answers (template `sort`): three animals stand
 * in a row on the lawn (app/stages/sizepark.json), the voice asks "Which of
 * these lives in water?", and the child touches one. "Hello kids!" first,
 * with the first three animals; then five questions. Over each question hangs
 * the one word it is about (WATER, WILD, DOMESTIC, SEA, FOREST), so a child
 * who cannot read the question still sees its word.
 *
 * Every animal is grown or shrunk to much the same size, as toys in a row
 * are: a quiz asks which one, not how big. An animal that swims hangs in the
 * air over the grass, swimming, and its shadow lies on the lawn under it.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step, so the hello
 * step moves every question one clip on: all six are recorded.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-animals-check';
const plan = lawnPlan();

/** Where the three animals of a question stand: left, middle, right, all the same way off. */
const SPOTS = [{ x: -3, z: -5 }, { x: 0, z: -5 }, { x: 3, z: -5 }];

/** The box every animal is fitted into: metres from nose to tail, and metres tall. */
const FIT = { long: 2.5, tall: 2 };

/** How far over the grass a swimming animal hangs. */
const SWIMS_AT = 0.75;

/**
 * The animals. `swims` hangs it in the air; `clip` is the model's own
 * movement and `speed` how fast it plays; `name` is what the headset says
 * when the child touches the right one.
 */
const ANIMALS = {
  cow: { model: 'zebu', clip: 'Armature|CombinedAnim|Base Layer.001', speed: 0.8, name: { en: 'Cow', hi: 'गाय' } },
  fish: { model: 'realclownfish', clip: 'swim cycle', speed: 0.8, swims: true, name: { en: 'Fish', hi: 'मछली' } },
  lion: { model: 'reallion', clip: 'Unreal Take', speed: 0.8, name: { en: 'Lion', hi: 'शेर' } },
  tiger: { model: 'realtiger', clip: 'Idle_Lie Prone', speed: 0.8, name: { en: 'Tiger', hi: 'बाघ' } },
  dog: { model: 'realdog', clip: 'Animation', speed: 0.8, name: { en: 'Dog', hi: 'कुत्ता' } },
  dolphin: { model: 'realdolphin', clip: 'Take 001', speed: 0.7, swims: true, name: { en: 'Dolphin', hi: 'डॉल्फ़िन' } },
  turtle: { model: 'realturtle', clip: 'Armature|Tortue Anim', speed: 0.7, swims: true, name: { en: 'Turtle', hi: 'कछुआ' } },
  elephant: { model: 'realelephant', clip: 'Stand_01', speed: 0.75, name: { en: 'Elephant', hi: 'हाथी' } },
  goat: { model: 'realgoat', clip: 'Armature|idle', speed: 0.8, name: { en: 'Goat', hi: 'बकरी' } },
  hen: { model: 'realhen', clip: 'peck_idle2', speed: 0.45, name: { en: 'Hen', hi: 'मुर्गी' } },
  whale: { model: 'realwhale', clip: 'Take 001', speed: 0.6, swims: true, name: { en: 'Whale', hi: 'व्हेल' } },
  monkey: { model: 'realmonkey', name: { en: 'Monkey', hi: 'बंदर' } },
  octopus: { model: 'realoctopus', swims: true, name: { en: 'Octopus', hi: 'ऑक्टोपस' } },
  cat: { model: 'realcat', clip: 'Take 001', speed: 0.8, name: { en: 'Cat', hi: 'बिल्ली' } },
  giraffe: { model: 'realgiraffe', clip: 'Take 01', speed: 0.7, name: { en: 'Giraffe', hi: 'जिराफ़' } },
};

/** The word over each question, and its colour. The hello step's word is the game's name. */
const WORDS = {
  hello: { word: 'ANIMALS', hindi: 'जानवर', color: '#7b2fbe' },
  water: { word: 'WATER', hindi: 'पानी', color: '#1565c0' },
  wild: { word: 'WILD', hindi: 'जंगली', color: '#c9820a' },
  domestic: { word: 'DOMESTIC', hindi: 'पालतू', color: '#d42a20' },
  sea: { word: 'SEA', hindi: 'समुद्र', color: '#00838f' },
  forest: { word: 'FOREST', hindi: 'जंगल', color: '#1f7a2e' },
};

/** The five questions, word for word as the lesson always asked them: the row, left to right, and the one to touch. */
const QUESTIONS = [
  { word: 'water', row: ['cow', 'fish', 'lion'], answer: 'fish', say: { en: 'Which of these lives in water? Touch it.', hi: 'इनमें से कौन पानी में रहता है? उसे छुओ।' } },
  { word: 'wild', row: ['tiger', 'dog', 'dolphin'], answer: 'tiger', say: { en: 'Which of these is a wild animal?', hi: 'इनमें से जंगली जानवर कौन सा है?' } },
  { word: 'domestic', row: ['turtle', 'elephant', 'goat'], answer: 'goat', say: { en: 'Which of these is a domestic animal? It lives with us.', hi: 'इनमें से पालतू जानवर कौन सा है? वह हमारे साथ रहता है।' } },
  { word: 'sea', row: ['hen', 'whale', 'monkey'], answer: 'whale', say: { en: 'Which of these lives in the sea?', hi: 'इनमें से कौन समुद्र में रहता है?' } },
  { word: 'forest', row: ['octopus', 'cat', 'giraffe'], answer: 'giraffe', say: { en: 'Which of these lives in the forest?', hi: 'इनमें से कौन जंगल में रहता है?' } },
];

const HELLO = {
  say: { en: 'Hello kids! Let us play a game. Touch the right animal.', hi: 'नमस्ते बच्चो! चलो एक खेल खेलें। सही जानवर को छुओ।' },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, question: 12000 };

/** As for the other park lessons: the checker counts everything placed at once, and the park needs eight models. */
const BUDGET = {
  triangles: 420000,
  drawCalls: 170,
  distinctProps: 8,
  why:
    'Fifteen animals are placed, but a step shows three of them; the checker counts all fifteen at once, and twice over because the park has sun shadows. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** Each animal as the lawn kit wants a thing: as tall as fits the box both ways, three quarters on to the child. */
const things = Object.fromEntries(Object.entries(ANIMALS).map(([id, animal]) => {
  const size = library[animal.model];
  if (!size) throw new Error(`${animal.model} is not in the library`);
  const tall = Math.min(FIT.tall, (FIT.long * size.height) / Math.max(size.width, size.depth));
  return [id, { model: animal.model, tall: Math.round(tall * 100) / 100, face: 55, clip: animal.clip }];
}));
const { thing, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things });

/**
 * The word over a question hangs where the lawn's title does, in letters as
 * tall as the title's when the word is short and as small as it takes to fit
 * when it is long (DOMESTIC).
 */
const sign = signs(font, {
  stand: { x: 0 },
  word: { y: plan.title.y, z: plan.title.z, most: plan.title.letters.even, widest: plan.title.widest - 0.4 },
  hindi: { y: plan.title.card.y, z: plan.title.z, height: plan.title.card.height },
});
const over = (key, which) => sign(key, WORDS[which].word, WORDS[which].hindi, WORDS[which].color);

/** One animal at place `i` of the row; what the child may touch, with its name and the ring that lights round it. */
function inRow(id, name, i) {
  const animal = ANIMALS[name];
  const spot = animal.swims ? { ...SPOTS[i], y: SWIMS_AT } : SPOTS[i];
  const more = { name: animal.name, ring: Math.round((FIT.long / 2) * 100) / 100 };
  if (animal.speed) more.clipSpeed = animal.speed;
  if (animal.swims) more.contact = false;
  return thing(id, name, spot, more);
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const placed = [];

const rows = QUESTIONS.map((question, q) => question.row.map((name, i) => inRow(`r${q + 1}${name}`, name, i)));

// "Hello kids!": the game's name, over the three animals the first question is about.
{
  const word = over('Hello', 'hello');
  placed.push(...word);
  step(HELLO.say, LENGTH.hello, { show: ids([...word, ...rows[0]]) });
}

// The questions: three animals in a row, the word asked about over them, and the one to touch.
QUESTIONS.forEach((question, q) => {
  const key = question.word[0].toUpperCase() + question.word.slice(1);
  const word = over(key, question.word);
  placed.push(...word, ...rows[q]);
  step(question.say, LENGTH.question, { show: ids([...word, ...rows[q]]), answer: `r${q + 1}${question.answer}` });
});

const lesson = {
  id: old.id,
  template: 'sort',
  stage: 'sizepark',
  notes:
    'A touch-the-answer game on the park lawn. "Hello kids!" first; then five questions, each with three animals in a row and the word it asks about in the air over them ' +
    '(WATER, WILD, DOMESTIC, SEA, FOREST). All the animals are much the same size, as toys in a row are; one that swims hangs in the air over the grass, swimming. ' +
    'Words and layout both come from `npm run content:animalscheck` (tools/build/animalscheck.js): change them there.',
  budget: BUDGET,
  objects: strip(placed),
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps`);
