#!/usr/bin/env node
/**
 * Lay the "big and small" lesson out on the park lawn.
 *
 *   node tools/build/bigsmall.js     rewrites app/lessons/math-nur-big-small.json
 *
 * The lesson is a walk on a lawn: "Hello kids!", then ONE big thing alone
 * with the word BIG over it, then ONE small thing alone with the word SMALL,
 * then the two together. Then the same again with two things of one kind (a
 * big ball and a small ball), so the child sees that big and small are about
 * size and not about elephants. There is no board and no table: the place is
 * a real park (app/stages/sizepark.json), each thing stands on the grass in
 * the sun, and its shadow is as big or as small as it is.
 *
 * The word BIG is in big letters and the word SMALL in small ones, each
 * always in its own colour.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision. Marathi and Odia come from
 * raw/translations/, as they do for every lesson. A clip is named after its
 * step (math-nur-big-small-s03.mp3), so adding or moving a step means
 * recording again from that step on.
 *
 * THE OTHER OPPOSITES (long and short, tall and short, near and far, …) are
 * the same lesson with other words and other things: `WORDS`, `THINGS` and
 * the steps below are all that changes. `thing()`, `label()` and `title()` do
 * not know what big or small is: they are in tools/lib/lawn.js, for all of
 * these lessons to use.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-nur-big-small';
const plan = lawnPlan();

/**
 * The two words the lesson teaches. `style` is how the word is written over a
 * thing (see `word` in the plan): here BIG is loud and SMALL is quiet, which
 * is the lesson said again in letters. `hindi` is the word on the card;
 * a thing whose Hindi name is feminine (गेंद) gives its own (`hindi` on the
 * step's label).
 */
const WORDS = {
  big: { word: 'BIG', hindi: 'बड़ा', color: SIZE_COLOURS.first, style: 'loud' },
  small: { word: 'SMALL', hindi: 'छोटा', color: SIZE_COLOURS.second, style: 'quiet' },
};

/** The title over the lawn at the start and the end: both words on one line, and both in Hindi under them. */
const TITLE = { words: ['big', 'small'], hindi: 'बड़ा और छोटा' };

/**
 * A living thing is not put on a turntable. It rocks slowly a little way to
 * each side of where it stands, which shows it is a solid thing with a far
 * side, and keeps its face to the child. A ball may turn right round.
 */
const ROCK = { period: 11, swing: 22 };
const SPIN = 14;

/**
 * The things, and how big each is on the lawn (`tall`, in metres).
 *
 * The elephant is as big as a real elephant. The rabbit is nearly four
 * times life size, or it could not be seen from a school bench; the
 * elephant still stands five times as tall as the rabbit on all fours. The
 * balls are a football and a cricket ball, one about three times the other,
 * as in life; the small one is red, to be seen on the grass.
 *
 * `face` turns a thing from facing the child (0) towards side on (90): an
 * animal is known by its side. `clip` is the model's own movement, and
 * `stands` how much of the model's own height it stands in that movement (a
 * rabbit on all fours is two thirds of a rabbit sitting up), so that its
 * word hangs just over it and not in the air.
 */
const THINGS = {
  elephant: { model: 'realelephant', tall: 3, face: 50, clip: 'Stand_01', turn: ROCK },
  rabbit: { model: 'realrabbit', tall: 0.92, stands: 0.66, face: 55, clip: 'Rabbit|jackrabbit_idle_03', turn: ROCK },
  football: { model: 'realsoccerball', tall: 1.5, face: 20, turn: SPIN },
  cricketball: { model: 'realcricketball', tall: 0.46, face: 20, turn: SPIN },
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
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most four of the six things. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all ten of the opposites lessons.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

// Everything the lesson places.
const heading = title('Title', TITLE);

// The elephant and the rabbit: each alone in the middle, and the two together.
const elephant = thing('elephant', 'elephant', plan.alone.far);
const rabbit = thing('rabbit', 'rabbit', plan.alone.near);
const elephantWord = label('Elephant', 'big', elephant);
const rabbitWord = label('Rabbit', 'small', rabbit);
const elephantToo = thing('elephantToo', 'elephant', plan.apart.far);
const rabbitToo = thing('rabbitToo', 'rabbit', plan.apart.near);
const elephantTooWord = label('ElephantToo', 'big', elephantToo);
const rabbitTooWord = label('RabbitToo', 'small', rabbitToo);

// The two balls, side by side. गेंद is feminine in Hindi, so its cards say बड़ी and छोटी.
const bigBall = thing('bigBall', 'football', plan.level.left);
const smallBall = thing('smallBall', 'cricketball', plan.level.right);
const bigBallWord = label('BigBall', 'big', bigBall, 'बड़ी');
const smallBallWord = label('SmallBall', 'small', smallBall, 'छोटी');

const placed = [
  ...heading,
  elephant, ...elephantWord, rabbit, ...rabbitWord,
  elephantToo, ...elephantTooWord, rabbitToo, ...rabbitTooWord,
  bigBall, ...bigBallWord, smallBall, ...smallBallWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and a big thing and a small thing together to say what the words mean.
step(
  { en: 'Hello kids! Today we will learn big and small.', hi: 'नमस्ते बच्चो! आज हम बड़ा और छोटा सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, elephantToo, rabbitToo]) },
);

// One big thing, alone.
step(
  { en: 'This is an elephant. The elephant is big.', hi: 'यह हाथी है। हाथी बड़ा है।' },
  LENGTH.one, { show: ids([elephant, ...elephantWord]) },
);

// One small thing, alone.
step(
  { en: 'This is a rabbit. The rabbit is small.', hi: 'यह खरगोश है। खरगोश छोटा है।' },
  LENGTH.one, { show: ids([rabbit, ...rabbitWord]) },
);

// The two together, each under its word.
step(
  { en: 'The elephant is big. The rabbit is small.', hi: 'हाथी बड़ा है। खरगोश छोटा है।' },
  LENGTH.both, { show: ids([elephantToo, ...elephantTooWord, rabbitToo, ...rabbitTooWord]) },
);

// Two things of one kind: the big ball first…
step(
  { en: 'This ball is big.', hi: 'यह गेंद बड़ी है।' },
  LENGTH.one, { show: ids([bigBall, ...bigBallWord]) },
);

// …then the small ball beside it.
step(
  { en: 'And this ball is small.', hi: 'और यह गेंद छोटी है।' },
  LENGTH.both, { show: ids([bigBall, ...bigBallWord, smallBall, ...smallBallWord]) },
);

// The end: the title again over the big thing and the small thing, and a question that sends the child looking round the park.
step(
  { en: 'Big, and small. Now look around you. What is big? What is small?', hi: 'बड़ा, और छोटा। अब अपने आस-पास देखो। क्या बड़ा है? क्या छोटा है?' },
  LENGTH.bye, { show: ids([...heading, elephantToo, rabbitToo]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-long-short',
  notes:
    'Big and small on a park lawn. "Hello kids!" first, under the two words. Then an elephant alone (BIG), a rabbit alone (SMALL), and the two together; ' +
    'then a big ball, and a small ball beside it; then the title again and a question that sends the child looking round the park for big things and small things. ' +
    'The word BIG is in big orange letters and the word SMALL in small purple ones, all the way through. Each thing stands on the grass in the sun, and its shadow is as big or as small as it is. ' +
    'The elephant is life size; the rabbit is nearly four times life size so it can be seen from a bench, and the elephant still stands five times as tall. ' +
    'Words and layout both come from tools/build/bigsmall.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
