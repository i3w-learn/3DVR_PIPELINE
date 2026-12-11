#!/usr/bin/env node
/**
 * Lay the "in and out" lesson out on the park lawn.
 *
 *   node tools/build/inout.js     rewrites app/lessons/math-nur-in-out.json
 *
 * One of the opposites (see tools/build/bigsmall.js, which was the first, and
 * tools/lib/lawn.js, which they share). "Hello kids!", then an apple IN a
 * basket, then the apple OUT of it on the grass, then one apple in and one
 * out; then the same with a ball and a bucket, so the child sees that in and
 * out are about where a thing is and not about apples.
 *
 * IN and OUT need something to be in or out of, so a basket or a bucket is
 * in every picture. Each is tipped a little towards the child, as you tip a
 * basket to show what is in it: seen level from a bench, a thing inside a
 * basket is hidden by the basket.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`);
 * Marathi and Odia come from raw/translations/. A clip is named after its
 * step (math-nur-in-out-s03.mp3), so adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-nur-in-out';
const plan = lawnPlan();

/** The two words, both written the same size, each always in its own colour. */
const WORDS = {
  in: { word: 'IN', hindi: 'अंदर', color: SIZE_COLOURS.first, style: 'even' },
  out: { word: 'OUT', hindi: 'बाहर', color: SIZE_COLOURS.second, style: 'even' },
};

/** The title over the lawn at the start and the end. */
const TITLE = { words: ['in', 'out'], hindi: 'अंदर और बाहर' };

/** A ball or an apple lying on the grass turns slowly, to show it is a solid thing. Nothing inside a basket turns. */
const SPIN = 14;

/**
 * The things, and how tall each is on the lawn, in metres. All are far
 * bigger than life: an apple is six times its size, or it could not be seen
 * from a school bench, and the basket and the bucket are grown to hold it.
 *
 * A holder (`holds`) says how a thing sits in it: `floor` is how far up its
 * inside floor is, as a share of its height, and `tip` how many degrees it
 * is tipped towards the child.
 */
const THINGS = {
  basket: { model: 'realbasketlight', tall: 0.9, holds: { floor: 0.16, tip: 24 } },
  apple: { model: 'realapple', tall: 0.8 },
  bucket: { model: 'realbucket', tall: 1.35, holds: { floor: 0.42, tip: 18 } },
  ball: { model: 'realsoccerball', tall: 0.72 },
};

/**
 * Where things stand. `alone` is the middle of the lawn, for the one holder
 * with a thing in it; `pair` is the holder on the left and the thing that is
 * out of it on the right, a little nearer, so neither hides the other.
 */
const SPOTS = {
  alone: { x: 0, z: -3.8 },
  pair: { holder: { x: -1.4, z: -4.1 }, out: { x: 1.35, z: -3.6 } },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6000, both: 7000, bye: 9500 };

/** As for big and small: the checker counts everything placed at once and twice over, and the park needs eight models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most a basket and two apples, or a bucket and a ball. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all the opposites lessons.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const radians = (degrees) => (degrees * Math.PI) / 180;

/**
 * A holder (basket or bucket) at `spot`, tipped towards the child. Tipping
 * turns it about the middle of its foot, which would push the near edge of
 * the foot into the ground, so it is lifted by as much as that edge sinks.
 */
function holder(id, name, spot) {
  const what = THINGS[name];
  const size = library[what.model];
  const grown = what.tall / size.height;
  const sink = (size.depth * grown * 0.3) * Math.sin(radians(what.holds.tip));
  return thing(id, name, { ...spot, y: sink }, { rotation: `${what.holds.tip} ${what.face ?? 0} 0`, turn: undefined });
}

/**
 * A thing IN a holder: standing on the holder's inside floor, which the tip
 * has moved a little towards the child. It does not turn, and its shadow is
 * the holder's.
 */
function inside(id, name, held, holderName) {
  const what = THINGS[holderName];
  const [x, y, z] = held.position.split(' ').map(Number);
  const up = what.tall * what.holds.floor;
  const tip = radians(what.holds.tip);
  return thing(id, name, { x, y: y + up * Math.cos(tip), z: z + up * Math.sin(tip) }, { contact: false, turn: undefined });
}

/**
 * A thing in a holder is tipped towards the child with the holder, so it looks
 * taller than it stands; its word hangs this much higher, clear of it.
 */
const CLEAR = 0.2;
const raised = (held) => ({ ...held, top: held.top + CLEAR });

/** A thing OUT of its holder: on the grass, turning slowly. */
const outside = (id, name, spot) => thing(id, name, spot, { turn: SPIN });

// Everything the lesson places.
const heading = title('Title', TITLE);

// The apple and the basket. In the middle: the basket with the apple in it.
const basketAlone = holder('basketAlone', 'basket', SPOTS.alone);
const appleAlone = inside('appleAlone', 'apple', basketAlone, 'basket');
const inAlone = label('InAlone', 'in', raised(appleAlone));

// As a pair: the basket on the left, with or without an apple in it, and an apple out of it on the right.
const basket = holder('basket', 'basket', SPOTS.pair.holder);
const appleIn = inside('appleIn', 'apple', basket, 'basket');
const appleOut = outside('appleOut', 'apple', SPOTS.pair.out);
const inWord = label('In', 'in', raised(appleIn));
const outWord = label('Out', 'out', appleOut);

// The ball and the bucket, the same two ways.
const bucketAlone = holder('bucketAlone', 'bucket', SPOTS.alone);
const ballAlone = inside('ballAlone', 'ball', bucketAlone, 'bucket');
const ballInWord = label('BallIn', 'in', raised(ballAlone));
const bucket = holder('bucket', 'bucket', SPOTS.pair.holder);
const ballOut = outside('ballOut', 'ball', SPOTS.pair.out);
const ballOutWord = label('BallOut', 'out', ballOut);

const placed = [
  ...heading,
  basketAlone, appleAlone, ...inAlone,
  basket, appleIn, appleOut, ...inWord, ...outWord,
  bucketAlone, ballAlone, ...ballInWord,
  bucket, ballOut, ...ballOutWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and one apple in the basket and one out of it.
step(
  { en: 'Hello kids! Today we will learn in and out.', hi: 'नमस्ते बच्चो! आज हम अंदर और बाहर सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, basket, appleIn, appleOut]) },
);

// One apple, in the basket.
step(
  { en: 'This apple is in the basket.', hi: 'यह सेब टोकरी के अंदर है।' },
  LENGTH.one, { show: ids([basketAlone, appleAlone, ...inAlone]) },
);

// The basket is empty: the apple is out of it, on the grass.
step(
  { en: 'This apple is out of the basket.', hi: 'यह सेब टोकरी के बाहर है।' },
  LENGTH.one, { show: ids([basket, appleOut, ...outWord]) },
);

// One in and one out, each under its word.
step(
  { en: 'This apple is in. This apple is out.', hi: 'यह सेब अंदर है। यह सेब बाहर है।' },
  LENGTH.both, { show: ids([basket, appleIn, ...inWord, appleOut, ...outWord]) },
);

// Another thing and another holder: the ball in the bucket…
step(
  { en: 'The ball is in the bucket.', hi: 'गेंद बाल्टी के अंदर है।' },
  LENGTH.one, { show: ids([bucketAlone, ballAlone, ...ballInWord]) },
);

// …and the ball out of it.
step(
  { en: 'Now the ball is out of the bucket.', hi: 'अब गेंद बाल्टी के बाहर है।' },
  LENGTH.one, { show: ids([bucket, ballOut, ...ballOutWord]) },
);

// The end: the title again over the two apples, and a question that sends the child looking round.
step(
  { en: 'In, and out. Now look around you. What is in? What is out?', hi: 'अंदर, और बाहर। अब अपने आस-पास देखो। क्या अंदर है? क्या बाहर है?' },
  LENGTH.bye, { show: ids([...heading, basket, appleIn, appleOut]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-up-down',
  notes:
    'In and out on the park lawn. "Hello kids!" first, under the two words. Then an apple in a basket (IN), the apple out of the basket on the grass (OUT), and one apple in and one out; ' +
    'then a ball in a bucket, and the ball out of it; then the title again and a question that sends the child looking round. ' +
    'IN is always orange and OUT always purple. The basket and the bucket are tipped a little towards the child so that what is in them can be seen from a bench. ' +
    'Everything is far bigger than life (the apple six times), or it could not be seen. ' +
    'Words and layout both come from tools/build/inout.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
