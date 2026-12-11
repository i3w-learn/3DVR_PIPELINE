#!/usr/bin/env node
/**
 * Lay the birds lesson out in the bird garden.
 *
 *   node tools/build/birds.js     rewrites app/lessons/eng-nur-birds.json
 *
 * The lesson is a walk into a garden that birds come to: "Hello kids!", then
 * ONE bird on a tree stump, alone, with its name in the air over it, and the
 * voice says what it is and one thing about it. Ten birds, eleven steps.
 * There is no board: the place is a real garden (app/stages/birdgarden.json),
 * and the bird is the thing to look at.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each bird
 * that is named. Marathi and Odia come from raw/translations/, as they do for
 * every lesson. A clip is named after its step (eng-nur-birds-s07.mp3), so
 * adding or moving a step means recording again from that step on. The
 * birds this lesson had before keep the step they had and the words they had,
 * so their recordings still fit: the crow is still step 2, the eagle step 9.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { BIRD_COLOURS, gardenPlan } from '../../app/src/builders/bird-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

/**
 * The ten birds, in the order the lesson says them: the ones a child sees
 * from the classroom window first. The colour of each name is in bird-plan.js.
 *
 * `say` is the line the voice speaks while the bird is the one thing on the
 * stump: its name, then one short thing about it.
 *
 * `grow` is how many times bigger than life the bird is. All ten are far
 * bigger than life, or a sparrow could not be seen from a school bench, but
 * the sparrow is still the smallest and the flamingo the tallest, so
 * "little" is true of what the child sees when the voice says it.
 *
 * A living thing is not put on a turntable. Each bird stands on the stump and
 * rocks a little from side to side (`swing`, in degrees each way), so the
 * child sees round it without ever seeing it spin, and where its model can
 * move (`clip`) it does what the bird does: looks about, pecks, flaps.
 * `faces` turns a bird that was made looking sideways round to the child.
 */
const BIRDS = [
  {
    id: 'crow', model: 'realcrow', word: 'CROW', hindi: 'कौआ', grow: 5,
    clip: 'root|TakeOff', clipSpeed: 0.6,
    say: { en: 'This is a crow. The crow is black.', hi: 'यह कौआ है। कौआ काला होता है।' },
  },
  {
    id: 'sparrow', model: 'realsparrow2', word: 'SPARROW', hindi: 'गौरैया', grow: 5,
    say: { en: 'This is a sparrow. It is a little bird.', hi: 'यह गौरैया है। यह छोटी चिड़िया है।' },
  },
  {
    id: 'pigeon', model: 'realpigeon2', word: 'PIGEON', hindi: 'कबूतर', grow: 4.5,
    clip: 'Animation',
    say: { en: 'This is a pigeon. The pigeon is grey.', hi: 'यह कबूतर है। कबूतर सलेटी रंग का होता है।' },
  },
  {
    id: 'parrot', model: 'realparrot', word: 'PARROT', hindi: 'तोता', grow: 2.5,
    clip: 'Land', clipSpeed: 0.6, up: 0.05,
    say: { en: 'This is a parrot. The parrot has bright feathers.', hi: 'यह तोता है। तोते के पंख रंग-बिरंगे हैं।' },
  },
  {
    id: 'hen', model: 'realhen', word: 'HEN', hindi: 'मुर्गी', grow: 3.3,
    clip: 'peck_idle2',
    say: { en: 'This is a hen. The hen lays eggs.', hi: 'यह मुर्गी है। मुर्गी अंडे देती है।' },
  },
  {
    id: 'owl', model: 'realowl', word: 'OWL', hindi: 'उल्लू', grow: 3.5,
    say: { en: 'This is an owl. The owl is awake at night.', hi: 'यह उल्लू है। उल्लू रात को जागता है।' },
  },
  {
    id: 'duck', model: 'realduck', word: 'DUCK', hindi: 'बत्तख', grow: 3.7,
    clip: 'walk', clipSpeed: 0.8,
    say: { en: 'This is a duck. The duck swims in water.', hi: 'यह बत्तख है। बत्तख पानी में तैरती है।' },
  },
  {
    id: 'eagle', model: 'realeagle', word: 'EAGLE', hindi: 'चील', grow: 1.8,
    up: 0.3, faces: 180,
    say: { en: 'This is an eagle. The eagle flies very high.', hi: 'यह चील है। चील बहुत ऊँचा उड़ती है।' },
  },
  {
    id: 'flamingo', model: 'realflamingo', word: 'FLAMINGO', hindi: 'राजहंस', grow: 1.45,
    clip: 'Animation',
    say: { en: 'This is a flamingo. The flamingo is pink.', hi: 'यह राजहंस है। राजहंस गुलाबी होता है।' },
  },
  {
    id: 'penguin', model: 'realpenguin', word: 'PENGUIN', hindi: 'पेंगुइन', grow: 2.6,
    clip: 'Idle', up: 0.08,
    say: { en: 'This is a penguin. The penguin cannot fly.', hi: 'यह पेंगुइन है। पेंगुइन उड़ नहीं सकता।' },
  },
];

/**
 * The step that says hello: the lesson's title in the air, and a few of the
 * garden's birds together under it, so what the child is about to be shown one
 * by one is first seen as "birds". One is on the stump and the others are on
 * the grass round it.
 *
 * `at` is where a bird stands: metres right of the stump, and metres towards
 * the child from it. `on` says it is on the stump's top and not on the grass.
 */
const HELLO = {
  word: 'BIRDS', hindi: 'पक्षी',
  flock: [
    { id: 'Parrot', model: 'realparrot', grow: 2.4, clip: 'Land', clipSpeed: 0.6, at: [0, 0], on: true },
    { id: 'Hen', model: 'realhen', grow: 2.2, clip: 'peck_idle2', at: [-2.05, 0.35], faces: 35 },
    { id: 'Duck', model: 'realduck', grow: 2.4, clip: 'walk', clipSpeed: 0.6, at: [2.0, 0.4], faces: -30 },
    { id: 'Pigeon', model: 'realpigeon2', grow: 3, clip: 'Animation', at: [-1.0, 1.3], faces: 25 },
    { id: 'Sparrow', model: 'realsparrow2', grow: 3.2, at: [0.95, 1.35], faces: -15 },
  ],
  say: { en: 'Hello kids! Today we will learn the names of birds.', hi: 'नमस्ते बच्चो! आज हम पक्षियों के नाम सीखेंगे।' },
};

/** How a bird rocks on the stump: seconds for one rock there and back, and degrees each way. */
const ROCK = { period: 10, swing: 30 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, bird: 7500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places ten birds and a flock of five
 * more, and shows one. The garden also needs ten models where the
 * checker allows a place: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 10,
  why:
    'All ten birds and the flock of five are placed, but a step shows one of them; the checker counts them all at once, and twice over because the garden has sun shadows. ' +
    'Ten models stand in the garden where a place is allowed four: a garden is the things in it, and a lawn with nothing on it is a field.',
};

const plan = gardenPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * A name in the air over the stump: the word in solid letters, and its Hindi
 * on a card under it. The letters are thick and solid; they drop in from
 * above and then bob a little in the air, as the letters on the letter beach do.
 */
function sign(key, word, hindi, color) {
  return [
    {
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: letterHeight(font, word, plan.word.most, plan.word.widest), depth: 0.24, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: at(plan.stand.x, plan.word.y, plan.word.z),
    },
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
      position: at(plan.stand.x, plan.hindi.y, plan.hindi.z),
      arrive: 'pop',
    },
  ];
}

/** A bird stood at a spot, `grow` times life size. It pops into place: a bird does not fall out of the sky. */
function bird(id, thing, x, y, z) {
  if (!library[thing.model]) throw new Error(`${thing.model} is not in the library`);
  const k = n3(thing.grow);
  const stood = { id, model: thing.model, position: at(x, y, z), scale: `${k} ${k} ${k}`, arrive: 'pop' };
  if (thing.faces) stood.rotation = `0 ${thing.faces} 0`;
  if (thing.clip) stood.clip = thing.clip;
  if (thing.clipSpeed) stood.clipSpeed = thing.clipSpeed;
  return stood;
}

const file = lessonFile('eng-nur-birds');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** The few birds of the hello step: one on the stump, the others on the grass round it. */
const flock = HELLO.flock.map((one) => {
  const [right, near] = one.at;
  return bird(`flock${one.id}`, one, plan.stand.x + right, one.on ? plan.stand.top : 0, plan.stand.z + near);
});

const objects = [...sign('Hello', HELLO.word, HELLO.hindi, BIRD_COLOURS.hello), ...flock];
const { steps, add: step } = stepsFor('eng-nur-birds', tables, old);

// "Hello kids!": the title, and a few birds together to say what the word means.
step(HELLO.say, LENGTH.hello, { show: ['wordHello', 'hindiHello', ...flock.map((one) => one.id)] });

for (const one of BIRDS) {
  const name = cap(one.id);
  objects.push(...sign(name, one.word, one.hindi, BIRD_COLOURS[one.id]));
  objects.push({ ...bird(one.id, one, plan.stand.x, plan.stand.top + (one.up ?? 0), plan.stand.z), turn: one.rock ?? ROCK });

  // "This is a crow. The crow is black.": the one bird, and its name over it.
  step(one.say, LENGTH.bird, { show: [`word${name}`, `hindi${name}`, one.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'birdgarden',
  notes:
    'Ten birds in the bird garden, one at a time. ' +
    '"Hello kids!" first, over a few birds together. Then each bird alone on a tree stump, with its name in the air over it in solid letters and in Hindi, ' +
    'while the voice names it and says one thing about it ("This is a crow. The crow is black."). ' +
    'All ten are far bigger than life so they can be seen from a bench, but the sparrow is still the smallest. ' +
    'No bird spins: each rocks a little from side to side on the stump, and moves as its model lets it. ' +
    'There is no peacock: the library has no realistic one. ' +
    'Words and layout both come from `node tools/build/birds.js`: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
