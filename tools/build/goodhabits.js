#!/usr/bin/env node
/**
 * Lay the good habits lesson out in the wash yard.
 *
 *   node tools/build/goodhabits.js     rewrites app/lessons/evs-nur-good-habits.json
 *
 * The lesson is a morning at home, one good habit at a time: "Hello kids!",
 * then ONE thing on the platform in the yard, alone, with its name in the air
 * over it, while the voice says the habit it stands for: the toothbrush and
 * the paste, the soap, the towel, the comb, the bowl of fruit, the glass of
 * milk. The last habit is words and has no thing: NAMASTE hangs in the air,
 * and PLEASE and THANK YOU stand on the platform in solid letters. There is no
 * board: the place is a real yard (app/stages/washroom.json).
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Steps 2
 * to 8 say exactly what they said before this layout, so their recorded clips
 * still fit: a clip is named after its step (evs-nur-good-habits-s04.mp3), and
 * adding or moving a step means recording again from that step on. Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { HABIT_COLOURS, yardPlan } from '../../app/src/builders/habit-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3, shelfThing } from '../lib/shelf.js';

/**
 * The six things, in the order of a child's day: teeth, hands, bath, hair,
 * food, milk. The colour of each name is in habit-plan.js.
 *
 * `say` is the line the voice speaks while the thing is the one thing on the
 * platform.
 *
 * `size` is how long the thing's longest side is on the platform, in metres. All
 * six are many times bigger than life, or a bar of soap could not be seen
 * from a school bench.
 *
 * A thing that lies flat would be seen edge on, because the platform top is
 * nearly at the child's eye. `tilt` stands it up on its end, leaning back
 * like a picture on an easel; `across` lays it long side across the platform and
 * tips its face up towards the child by `face` degrees.
 *
 * `turn` is how it moves once it has landed: a number is the seconds of one
 * full turn; a thing with a face rocks from side to side instead, so the face
 * never leaves the child.
 */
const HABITS = [
  {
    id: 'toothbrush', model: 'realbrushpaste', word: 'TOOTHBRUSH', hindi: 'टूथब्रश', size: 1.5,
    tilt: 62, turn: { period: 9, swing: 30 },
    say: { en: 'We brush our teeth every morning and every night.', hi: 'हम रोज़ सुबह और रात को दाँत साफ़ करते हैं।' },
  },
  {
    id: 'soap', model: 'realsoap', word: 'SOAP', hindi: 'साबुन', size: 1.45,
    across: 90, face: 60, turn: { period: 9, swing: 26 },
    say: { en: 'We wash our hands with soap before we eat and after the toilet.', hi: 'खाने से पहले और शौच के बाद हम साबुन से हाथ धोते हैं।' },
  },
  {
    id: 'towel', model: 'realtowel', word: 'TOWEL', hindi: 'तौलिया', size: 1.4,
    tilt: 24, turn: { period: 9, swing: 30 },
    say: { en: 'We take a bath every day and dry ourselves with a towel.', hi: 'हम रोज़ नहाते हैं और तौलिये से बदन पोंछते हैं।' },
  },
  {
    id: 'comb', model: 'realcomb', word: 'COMB', hindi: 'कंघी', size: 1.5,
    across: 90, face: 62, turn: { period: 9, swing: 26 },
    say: { en: 'We comb our hair.', hi: 'हम अपने बालों में कंघी करते हैं।' },
  },
  {
    id: 'fruits', model: 'realfruitbowl', word: 'FRUITS', hindi: 'फल', size: 1.5,
    say: { en: 'We eat fruit and vegetables…', hi: 'हम फल और सब्ज़ियाँ खाते हैं…' },
  },
  {
    id: 'milk', model: 'realmilkglass', word: 'MILK', hindi: 'दूध', size: 1.3,
    say: { en: '…and we drink our milk.', hi: '…और दूध पीते हैं।' },
  },
];

/**
 * The step that says hello: the lesson's title in the air, and four of the
 * things on the platform together, so what the child is about to be shown one by
 * one is first seen as one morning's things. `right` is metres right of the
 * platform's middle, `near` metres towards the child.
 */
const HELLO = {
  word: 'GOOD HABITS', hindi: 'अच्छी आदतें',
  things: [
    { id: 'Towel', model: 'realtowel', size: 0.7, tilt: 24, right: -0.8, near: 0 },
    { id: 'Brush', model: 'realbrushpaste', size: 1.1, tilt: 62, right: -0.22, near: -0.05 },
    { id: 'Milk', model: 'realmilkglass', size: 0.78, right: 0.27, near: -0.05 },
    { id: 'Soap', model: 'realsoap', size: 0.66, across: 90, face: 60, right: 0.84, near: 0.05 },
  ],
  say: { en: 'Hello kids! Today we will learn good habits.', hi: 'नमस्ते बच्चो! आज हम अच्छी आदतें सीखेंगे।' },
};

/**
 * The last habit is three things to say, and there is no thing to stand on
 * the platform for a word. So the words themselves are the things: NAMASTE in
 * the air where every name hangs, and PLEASE on top of THANK YOU on the
 * platform, in solid letters that throw their shadows on it like wooden blocks.
 */
const GREETING = {
  word: 'NAMASTE', hindi: 'नमस्ते',
  /** How tall the letters on the platform are, in metres. */
  tall: 0.28,
  say: { en: 'We greet our elders, and we say — please, and thank you.', hi: 'हम बड़ों को नमस्ते कहते हैं, और कहते हैं — कृपया, और धन्यवाद।' },
};

/** Seconds a thing takes to turn once round on the platform: slow enough to look at, quick enough that a step shows its back. */
const TURN = 12;

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, habit: 7500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places six things and four more for
 * the greeting, and shows one. The yard also needs fifteen models where the
 * checker allows a place four: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 15,
  why:
    'All six things and the four of the greeting are placed, but a step shows one of them; the checker counts them all at once, and twice over because the yard has sun shadows. ' +
    'Fifteen models stand in the yard (platform, house, washbasin, hand pump, bucket, mug, washing line, two potted plants, bench, fence, sunflower, banana plant, mango tree and its far-off twin) where a place is allowed four: ' +
    'a wash place is known by its things, and a yard with a platform alone is an empty yard. Most are small; the fifteen together are about 4.8 MB.',
};

const plan = yardPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** A name in the air over the platform: the word in solid letters, and its Hindi on a card under it. */
const sign = signs(font, plan);

/** How a thing comes to the platform: it drops from a little way up, so the eye is on the platform when it lands. */
const FALL = { how: 'fall', from: 1.6, duration: 0.8 };

const file = lessonFile('evs-nur-good-habits');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/**
 * One thing stood on the platform, `size` metres along its longest side, `right`
 * and `near` metres from the platform's middle.
 */
function onStand(id, thing, right = 0, near = 0) {
  const fit = { width: thing.size, height: thing.size, depth: plan.deep };
  const [x, y, z] = [plan.stand.x + right, plan.stand.top, plan.stand.z + near];
  if (!thing.across) {
    const { ring, ...stood } = shelfThing(library, id, thing, x, y, z, fit);
    return { ...stood, arrive: FALL };
  }

  // Laid long side across the platform and tipped up about that long side. It
  // turns about its middle, so the half of its width that swings below the
  // platform top has to be lifted clear.
  const size = library[thing.model];
  if (!size) throw new Error(`${thing.model} is not in the library`);
  const a = (Math.abs(thing.face) * Math.PI) / 180;
  const tall = size.width * Math.sin(a) + size.height * Math.cos(a);
  const deep = size.width * Math.cos(a) + size.height * Math.sin(a);
  const grown = Math.floor(Math.min(fit.width / size.depth, fit.height / tall, fit.depth / deep) * 20) / 20;
  return {
    id, model: thing.model,
    position: at(x, y + (size.width / 2) * Math.sin(a) * grown, z),
    rotation: `0 ${thing.across} ${thing.across === 90 ? thing.face : -thing.face}`,
    scale: at(grown, grown, grown),
    arrive: FALL,
    // The dark patch under a thing tips up with it, and stands behind it like a grey plate.
    contact: false,
  };
}

/** Words in solid letters standing on the platform, their feet `up` metres above its top and their middle `right` of its middle. */
function block(id, text, color, right, up) {
  return {
    id, build: 'letter3d', contact: false,
    params: { char: text, height: GREETING.tall, depth: 0.3, drop: 2, color, float: false, shadow: false, spacing: SPACING },
    position: at(plan.stand.x + right, plan.stand.top + up, plan.stand.z + 0.15),
  };
}

/** PLEASE on top of THANK YOU. The letters have no space among them, so THANK and YOU are two sets side by side. */
function politeWords() {
  const wide = (text) => GREETING.tall / letterHeight(font, text, Infinity, 1);
  const gap = GREETING.tall * 0.5;
  const line = wide('THANK') + gap + wide('YOU');
  if (line > plan.stand.wide) throw new Error(`THANK YOU is ${n3(line)} m wide and the platform is ${plan.stand.wide} m`);
  return [
    block('wordPlease', 'PLEASE', HABIT_COLOURS.please, 0, GREETING.tall + 0.08),
    block('wordThank', 'THANK', HABIT_COLOURS.thanks, -line / 2 + wide('THANK') / 2, 0),
    block('wordYou', 'YOU', HABIT_COLOURS.thanks, line / 2 - wide('YOU') / 2, 0),
  ];
}

const together = HELLO.things.map((thing) => onStand(`hello${thing.id}`, thing, thing.right, thing.near));
const title = sign('Hello', HELLO.word, HELLO.hindi, HABIT_COLOURS.hello);
const objects = [...title, ...together];
const { steps, add: step } = stepsFor('evs-nur-good-habits', tables, old);

// "Hello kids!": the title, and four of the things together to say what the words mean.
step(HELLO.say, LENGTH.hello, { show: [...title, ...together].map((thing) => thing.id) });

for (const habit of HABITS) {
  const name = sign(cap(habit.id), habit.word, habit.hindi, HABIT_COLOURS[habit.id]);
  // Once it has landed it turns or rocks slowly: this is 3D, and a bar of soap has a back.
  const thing = { ...onStand(habit.id, habit), turn: habit.turn ?? TURN };
  objects.push(...name, thing);

  // "We comb our hair.": the one thing, and its name over it.
  step(habit.say, LENGTH.habit, { show: [...name.map((part) => part.id), habit.id] });
}

// "We greet our elders…": the three words. NAMASTE in the air, PLEASE and THANK YOU on the platform.
const namaste = sign('Namaste', GREETING.word, GREETING.hindi, HABIT_COLOURS.namaste);
const polite = politeWords();
objects.push(...namaste, ...polite);
step(GREETING.say, LENGTH.habit, { show: [...namaste, ...polite].map((thing) => thing.id) });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'washroom',
  notes:
    'Good habits in the wash yard of a home, one at a time, the way a morning goes. ' +
    '"Hello kids!" first, over four of the things together. Then each thing alone on the platform, with its name in the air over it in solid letters and in Hindi, ' +
    'while the voice says the habit: toothbrush and paste, soap, towel, comb, a bowl of fruit, a glass of milk. ' +
    'The last habit is words: NAMASTE in the air, and PLEASE and THANK YOU in solid letters on the platform. ' +
    'All the things are many times bigger than life so they can be seen from a bench. Steps 2 to 8 say what they always said, so their clips still fit. ' +
    'Words and layout both come from tools/build/goodhabits.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
