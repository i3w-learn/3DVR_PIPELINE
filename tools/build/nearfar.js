#!/usr/bin/env node
/**
 * Lay the "near and far" lesson out on the park lawn.
 *
 *   node tools/build/nearfar.js     rewrites app/lessons/math-nur-near-far.json
 *
 * One of the opposites lessons, after big and small (tools/build/bigsmall.js)
 * and made of the same parts (tools/lib/lawn.js). "Hello kids!", then a dog
 * NEAR the child, then the SAME dog, the same size, FAR down the lawn, where
 * it looks small; then the two at once. Then the same again with a ball.
 * Then the title, and a question that sends the child looking round the park.
 *
 * The whole lesson is that nothing changes but the distance: the near thing
 * and the far thing are one model at one size. The path, the benches and the
 * fence run across behind the far one, so the eye can tell it is far off and
 * not a small dog close by.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-nur-near-far-s03.mp3), so adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-nur-near-far';

/**
 * Where things stand, and how a word is written over them. A thing alone is
 * straight ahead of the child, near or far; the two together are a little to
 * either side, so that the near one does not stand in front of the far one.
 */
const park = lawnPlan();
const plan = {
  ...park,
  alone: { near: { x: 0, z: -3.7 }, far: { x: 0, z: -9.8 } },
  both: { near: { x: 1.9, z: -3.8 }, far: { x: -1.7, z: -9.8 } },
  word: {
    ...park.word,
    /** The word over the near thing: small letters, because they hang close to the child. */
    close: { letters: 0.5, card: 0.42, gap: 0.25, lift: 0.12, widest: 2.4, back: 0.3 },
    /**
     * The word over the far thing. It is written more than twice as large as
     * the word over the near thing and still looks a little smaller, as the
     * far dog does: but it can be read from the bench, which a word of the
     * near size ten metres off could not.
     */
    distant: { letters: 1.2, card: 0.95, gap: 0.5, lift: 0.22, widest: 5, back: 0.3 },
  },
  /** In the title the two words are side by side, the same way off, and so the same size. */
  title: { ...park.title, letters: { ...park.title.letters, close: park.title.letters.even, distant: park.title.letters.even } },
};

/** NEAR is always orange and FAR always purple. */
const WORDS = {
  near: { word: 'NEAR', hindi: 'पास', color: SIZE_COLOURS.first, style: 'close' },
  far: { word: 'FAR', hindi: 'दूर', color: SIZE_COLOURS.second, style: 'distant' },
};

/** The title over the lawn at the start and the end: both words on one line, and both in Hindi under them. */
const TITLE = { words: ['near', 'far'], hindi: 'पास और दूर' };

/** A living thing rocks slowly a little way to each side of where it stands; a ball may turn right round. */
const ROCK = { period: 11, swing: 20 };
const SPIN = 14;

/**
 * The things, and how tall each is on the lawn (`tall`, in metres). The dog
 * and the ball are both far bigger than life (a dog of over a metre, a
 * football of ninety centimetres), because the same dog must still be a dog,
 * and not a speck, ten metres off.
 */
const THINGS = {
  dog: { model: 'realdog', tall: 1.15, face: 60, clip: 'Animation', turn: ROCK },
  ball: { model: 'realsoccerball', tall: 0.9, face: 20, turn: SPIN },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6000, both: 7000, bye: 9500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the park has sun shadows. The park also needs eight models where the
 * checker allows a place four: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most two of the eight things. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all of the opposites lessons.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

// Everything the lesson places.
const heading = title('Title', TITLE);

// The dog: near and alone, far and alone, and the two at once.
const dogNear = thing('dogNear', 'dog', plan.alone.near);
const dogFar = thing('dogFar', 'dog', plan.alone.far);
const dogNearWord = label('DogNear', 'near', dogNear);
const dogFarWord = label('DogFar', 'far', dogFar);
const dogNearToo = thing('dogNearToo', 'dog', plan.both.near);
const dogFarToo = thing('dogFarToo', 'dog', plan.both.far);
const dogNearTooWord = label('DogNearToo', 'near', dogNearToo);
const dogFarTooWord = label('DogFarToo', 'far', dogFarToo);

// The ball: near first, then the far one as well.
const ballNear = thing('ballNear', 'ball', plan.both.near);
const ballFar = thing('ballFar', 'ball', plan.both.far);
const ballNearWord = label('BallNear', 'near', ballNear);
const ballFarWord = label('BallFar', 'far', ballFar);

const placed = [
  ...heading,
  dogNear, ...dogNearWord, dogFar, ...dogFarWord,
  dogNearToo, ...dogNearTooWord, dogFarToo, ...dogFarTooWord,
  ballNear, ...ballNearWord, ballFar, ...ballFarWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and the same dog near and far to say what the words mean.
step(
  { en: 'Hello kids! Today we will learn near and far.', hi: 'नमस्ते बच्चो! आज हम पास और दूर सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, dogNearToo, dogFarToo]) },
);

// The dog, near.
step(
  { en: 'This is a dog. The dog is near.', hi: 'यह कुत्ता है। कुत्ता पास है।' },
  LENGTH.one, { show: ids([dogNear, ...dogNearWord]) },
);

// The same dog, far: straight ahead where the near one stood, and small.
step(
  { en: 'Now the dog is far. It looks small.', hi: 'अब कुत्ता दूर है। वह छोटा दिखता है।' },
  LENGTH.both, { show: ids([dogFar, ...dogFarWord]) },
);

// The two at once, each under its word.
step(
  { en: 'This dog is near. That dog is far.', hi: 'यह कुत्ता पास है। वह कुत्ता दूर है।' },
  LENGTH.both, { show: ids([dogNearToo, ...dogNearTooWord, dogFarToo, ...dogFarTooWord]) },
);

// Another thing: the ball, near…
step(
  { en: 'This ball is near.', hi: 'यह गेंद पास है।' },
  LENGTH.one, { show: ids([ballNear, ...ballNearWord]) },
);

// …and the same ball far off as well.
step(
  { en: 'And this ball is far.', hi: 'और यह गेंद दूर है।' },
  LENGTH.both, { show: ids([ballNear, ...ballNearWord, ballFar, ...ballFarWord]) },
);

// The end: the title again over the two dogs, and a question that sends the child looking round the park.
step(
  { en: 'Near, and far. Now look around you. What is near? What is far?', hi: 'पास, और दूर। अब अपने आस-पास देखो। क्या पास है? क्या दूर है?' },
  LENGTH.bye, { show: ids([...heading, dogNearToo, dogFarToo]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-in-out',
  notes:
    'Near and far on the park lawn. "Hello kids!" first, under the two words. Then a dog near the child (NEAR), the same dog far down the lawn (FAR), where it looks small, and the two at once; ' +
    'then a ball near, and the same ball far; then the title again and a question that sends the child looking round the park. ' +
    'NEAR is always orange and FAR always purple. The near thing and the far thing are one model at one size: only the distance changes. ' +
    'The word FAR is written more than twice as large as the word NEAR and still looks a little smaller, as the far dog does. The dog and the ball are much bigger than life so that the far one can still be seen. ' +
    'Words and layout both come from tools/build/nearfar.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
