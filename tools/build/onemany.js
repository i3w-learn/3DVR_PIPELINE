#!/usr/bin/env node
/**
 * Lay the "one and many" lesson out on the park lawn.
 *
 *   node tools/build/onemany.js     rewrites app/lessons/math-nur-one-many.json
 *
 * One of the opposites (see tools/build/bigsmall.js, which was the first, and
 * tools/lib/lawn.js, which they share). "Hello kids!", then ONE sunflower
 * alone, then MANY sunflowers in a bed, then the one beside the many; then
 * one ball, and many balls beside it, so the child sees that one and many
 * are about how many there are and not about flowers.
 *
 * Nothing is counted. "Many" is a bed of flowers the child would not try to
 * count: the lesson is the difference between a thing by itself and a crowd
 * of them, which comes before numbers do.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`);
 * Marathi and Odia come from raw/translations/. A clip is named after its
 * step (math-nur-one-many-s03.mp3), so adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-nur-one-many';

/**
 * The park's plan, with one change for this lesson: ONE MANY is a wide pair
 * of words (M, A, N and O are all wide letters), so the title's letters are
 * a little shorter here than in the other lessons, to fit the room the plan
 * gives a title.
 */
const park = lawnPlan();
const plan = { ...park, title: { ...park.title, letters: { ...park.title.letters, even: 0.66 } } };

/** The two words, both written the same size, each always in its own colour. */
const WORDS = {
  one: { word: 'ONE', hindi: 'एक', color: SIZE_COLOURS.first, style: 'even' },
  many: { word: 'MANY', hindi: 'बहुत', color: SIZE_COLOURS.second, style: 'even' },
};

/** The title over the lawn at the start and the end. */
const TITLE = { words: ['one', 'many'], hindi: 'एक और बहुत' };

/** A ball by itself on the grass turns slowly, to show it is a solid thing. A flower does not turn, and nor does a heap of balls. */
const SPIN = 14;

/**
 * The things, and how tall each is on the lawn, in metres. Both are far
 * bigger than life, to be seen from a school bench: a sunflower taller than
 * a door, so that its face is a face and not a dot against the park's own
 * flowers by the far fence; and a cricket ball eight times its
 * size, red, to be seen on the grass. Both models are light ones, because
 * "many" draws nine of them.
 */
const THINGS = {
  sunflower: { model: 'realsunflower', tall: 2.7 },
  ball: { model: 'realcricketball', tall: 0.56, face: 20 },
};

/**
 * A crowd: where each one of the many stands, as metres right of and nearer
 * than the middle of the crowd, with how much it is grown or shrunk (no two
 * flowers in a bed are one height) and how far it is turned.
 */
const CROWDS = {
  /** A bed of nine sunflowers, in three ragged rows, the tall ones at the back. */
  sunflower: [
    [-1.3, -0.9, 1.08, 12], [-0.1, -1.0, 1.12, -8], [1.2, -0.85, 1.05, 20],
    [-0.7, -0.05, 0.98, -15], [0.55, 0.0, 1.02, 6], [1.75, 0.1, 0.94, -22],
    [-1.5, 0.85, 0.86, 18], [-0.25, 0.95, 0.9, -10], [1.05, 0.9, 0.84, 14],
  ],
  /** Nine balls rolled together on the grass, not in rows. */
  ball: [
    [-0.75, -0.6, 1, 0], [0.05, -0.7, 1, 70], [0.8, -0.5, 1, 140],
    [-1.05, 0.05, 1, 210], [-0.3, 0.0, 1, 280], [0.45, 0.1, 1, 30], [1.15, 0.15, 1, 100],
    [-0.6, 0.65, 1, 170], [0.25, 0.7, 1, 240],
  ],
};

/**
 * Where things stand. `alone` is the middle of the lawn; `pair` is the one
 * on the left and the middle of the many on the right. Flowers stand further
 * back than balls: a bed of tall flowers near the bench would be a wall.
 */
const SPOTS = {
  sunflower: { alone: { x: 0, z: -4.3 }, crowd: { x: 0, z: -5.0 }, pair: { one: { x: -2.5, z: -4.6 }, many: { x: 1.4, z: -5.2 } } },
  ball: { pair: { one: { x: -2.0, z: -3.9 }, many: { x: 1.5, z: -4.1 } } },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6000, both: 7000, bye: 9500 };

/** As for big and small: the checker counts everything placed at once and twice over, and the park needs eight models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most ten sunflowers or ten balls, each about a thousand triangles. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all the opposites lessons.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/**
 * The many: one thing for each place in the crowd, round `middle`. Each is
 * the kit's own thing, then grown and turned as its place says.
 */
function crowd(id, name, middle) {
  return CROWDS[name].map(([right, near, grow, yaw], i) => {
    const one = thing(`${id}${i + 1}`, name, { x: middle.x + right, z: middle.z + near });
    const [size] = one.scale.split(' ').map(Number);
    return { ...one, scale: at(size * grow, size * grow, size * grow), rotation: `0 ${yaw} 0`, top: one.top * grow, turn: undefined };
  });
}

/** What a word hangs over when it is over a crowd: the middle of the crowd, and the top of its tallest. */
const over = (many, middle) => ({ position: at(middle.x, 0, middle.z), top: Math.max(...many.map((one) => one.top)) });

// Everything the lesson places.
const heading = title('Title', TITLE);

// Sunflowers. In the middle of the lawn: one alone, and then a bed of many.
const flower = thing('flower', 'sunflower', SPOTS.sunflower.alone);
const flowerWord = label('Flower', 'one', flower);
const flowers = crowd('flowers', 'sunflower', SPOTS.sunflower.crowd);
const flowersWord = label('Flowers', 'many', over(flowers, SPOTS.sunflower.crowd));

// The one beside the many.
const flowerToo = thing('flowerToo', 'sunflower', SPOTS.sunflower.pair.one);
const flowerTooWord = label('FlowerToo', 'one', flowerToo);
const flowersToo = crowd('flowersToo', 'sunflower', SPOTS.sunflower.pair.many);
const flowersTooWord = label('FlowersToo', 'many', over(flowersToo, SPOTS.sunflower.pair.many));

// Balls: one, and many beside it.
const ball = thing('ball', 'ball', SPOTS.ball.pair.one, { turn: SPIN });
const ballWord = label('Ball', 'one', ball);
const balls = crowd('balls', 'ball', SPOTS.ball.pair.many);
const ballsWord = label('Balls', 'many', over(balls, SPOTS.ball.pair.many));

const placed = [
  ...heading,
  flower, ...flowerWord, ...flowers, ...flowersWord,
  flowerToo, ...flowerTooWord, ...flowersToo, ...flowersTooWord,
  ball, ...ballWord, ...balls, ...ballsWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, with one flower and a bed of many.
step(
  { en: 'Hello kids! Today we will learn one and many.', hi: 'नमस्ते बच्चो! आज हम एक और बहुत सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, flowerToo, ...flowersToo]) },
);

// One flower, alone.
step(
  { en: 'Here is one flower.', hi: 'यह एक फूल है।' },
  LENGTH.one, { show: ids([flower, ...flowerWord]) },
);

// Many flowers.
step(
  { en: 'Here are many flowers.', hi: 'ये बहुत सारे फूल हैं।' },
  LENGTH.one, { show: ids([...flowers, ...flowersWord]) },
);

// The one beside the many, each under its word.
step(
  { en: 'One flower. Many flowers.', hi: 'एक फूल। बहुत सारे फूल।' },
  LENGTH.both, { show: ids([flowerToo, ...flowerTooWord, ...flowersToo, ...flowersTooWord]) },
);

// Another kind of thing: one ball first…
step(
  { en: 'Here is one ball.', hi: 'यह एक गेंद है।' },
  LENGTH.one, { show: ids([ball, ...ballWord]) },
);

// …then many balls beside it.
step(
  { en: 'And here are many balls.', hi: 'और ये बहुत सारी गेंदें हैं।' },
  LENGTH.both, { show: ids([ball, ...ballWord, ...balls, ...ballsWord]) },
);

// The end: the title again over the flowers, and a question that sends the child looking round.
step(
  { en: 'One, and many. Now look around you. What is one? What are many?', hi: 'एक, और बहुत। अब अपने आस-पास देखो। क्या एक है? क्या बहुत हैं?' },
  LENGTH.bye, { show: ids([...heading, flowerToo, ...flowersToo]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-light-heavy',
  notes:
    'One and many on the park lawn. "Hello kids!" first, under the two words. Then one sunflower alone (ONE), a bed of nine sunflowers (MANY), and the one beside the many; ' +
    'then one ball, and nine balls beside it; then the title again and a question that sends the child looking round the park. ' +
    'ONE is always orange and MANY always purple. Nothing is counted: many is a crowd the child would not try to count. ' +
    'Each flower and each ball throws its own shadow, so the many throw many. ' +
    'Words and layout both come from tools/build/onemany.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
