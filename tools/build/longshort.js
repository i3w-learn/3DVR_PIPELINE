#!/usr/bin/env node
/**
 * Lay the "long and short" lesson out on the park lawn.
 *
 *   node tools/build/longshort.js     rewrites app/lessons/math-nur-long-short.json
 *
 * The second of the opposites (big and small was the first: see
 * tools/build/bigsmall.js, which this copies). "Hello kids!", then ONE long
 * thing alone with the word LONG over it (a train), ONE short thing alone
 * with the word SHORT (an auto), then the two together. Then the same with
 * two things of one kind, a long bench and a short bench, so the child sees
 * that long and short are about length and not about trains.
 *
 * Every thing stands side on to the child, because length is seen from the
 * side, and the two of a pair stand the same way off: a near thing looks
 * longer than a far one, and that is another lesson (near and far).
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-nur-long-short-s03.mp3), so adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-nur-long-short';
const plan = lawnPlan();

/** The two words, each always in its own colour, both written the same size. */
const WORDS = {
  long: { word: 'LONG', hindi: 'लंबा', color: SIZE_COLOURS.first, style: 'even' },
  short: { word: 'SHORT', hindi: 'छोटा', color: SIZE_COLOURS.second, style: 'even' },
};

/**
 * The same two words written larger, for the train and the auto: a train is
 * long enough to need the far side of the lawn, and a word that far off must
 * be bigger to be read as easily.
 */
const FAR = { letters: 0.82, card: 0.74, gap: 0.3, lift: 0.18, widest: 4.4, back: 0.3 };
WORDS.longFar = { ...WORDS.long, style: 'far' };
WORDS.shortFar = { ...WORDS.short, style: 'far' };

/** The title over the lawn at the start and the end. */
const TITLE = { words: ['long', 'short'], hindi: 'लंबा और छोटा' };

/**
 * A long thing is not put on a turntable: end on, a train is not long. Each
 * thing rocks a very little way to each side of side on, enough to show it is
 * a solid thing and not a picture; the train least of all, because its ends
 * swing furthest.
 */
const ROCK = { period: 12, swing: 9 };
const SWAY = { period: 14, swing: 4 };

/**
 * The things, and how tall each stands on the lawn (`tall`, in metres); its
 * length follows from that.
 *
 * The train is a two-coach train the height of the toy train a park gives
 * rides on, and nine metres long: the child must turn their head to see both
 * ends of it. The auto is a little under life size, and the train is more
 * than four autos long. The two benches are the park's own bench, the one
 * pulled out to more than twice its length and the other pushed in to two
 * thirds, and nothing else about them differs.
 *
 * `face` 90 is side on: a model faces the child as it comes.
 */
const THINGS = {
  train: { model: 'realmetrotrain', tall: 1.15, face: 90, turn: SWAY },
  auto: { model: 'realauto', tall: 1.35, face: 90, turn: ROCK },
  longBench: { model: 'realparkbench', tall: 1.1, stretch: [2.3, 1, 1], face: 0, turn: ROCK },
  shortBench: { model: 'realparkbench', tall: 1.1, stretch: [0.66, 1, 1], face: 0, turn: ROCK },
};

/**
 * Where each thing stands. The two of a pair are on one line across the
 * lawn, the long one to the left, with a clear gap between them.
 */
const SPOT = {
  train: { alone: { x: 0, z: -6.6 }, beside: { x: -2.05, z: -7.4 } },
  auto: { alone: { x: 0, z: -5.2 }, beside: { x: 4.3, z: -7.4 } },
  longBench: { x: -1.5, z: -5.4 },
  shortBench: { x: 2.9, z: -5.4 },
};

/**
 * How high a word hangs over each pair, as the height of an unseen "top" the
 * label is hung by. Both words of a pair hang at one height, and high enough
 * that the sky is behind the letters and not the far hills.
 */
const HANG = { vehicles: 2.0, benches: 1.75 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6000, both: 7000, bye: 9500 };

/** As for big and small: the checker counts everything placed, twice over for the sun shadows, and the park needs eight models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most two of the things. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all of the opposites lessons.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/**
 * Both words are written the same size, over a thing and in the title: the
 * size at which the wider of the two still fits. (The plan's own sizes were
 * set for BIG and SMALL, which are shorter words.)
 */
{
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const widths = TITLE.words.map((which) => wide(WORDS[which].word));
  const fit = (most, room) => Math.min(most, Math.floor((room / Math.max(...widths)) * 100) / 100);
  const together = (most, room) => Math.min(most, Math.floor((room / widths.reduce((sum, w) => sum + w, 0)) * 100) / 100);
  plan.word.even.letters = fit(plan.word.even.letters, plan.word.even.widest);
  plan.word.far = { ...FAR, letters: fit(FAR.letters, FAR.widest) };
  // The title may be a metre wider than BIG SMALL was: nothing hangs beside it.
  plan.title.widest = 6.6;
  plan.title.letters.even = together(plan.title.letters.even, plan.title.widest - plan.title.gap);
}
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/** A word over a thing, hung at the pair's own height and not at the thing's top. */
const hung = (id, which, over, height, hindi) => label(id, which, { ...over, top: height }, hindi);

// Everything the lesson places.
const heading = title('Title', TITLE);

// The train and the auto: each alone in the middle, and the two together. रेलगाड़ी is feminine in Hindi, so its card says लंबी.
const train = thing('train', 'train', SPOT.train.alone);
const auto = thing('auto', 'auto', SPOT.auto.alone);
const trainWord = hung('Train', 'longFar', train, HANG.vehicles, 'लंबी');
const autoWord = hung('Auto', 'short', auto, HANG.vehicles);
const trainToo = thing('trainToo', 'train', SPOT.train.beside);
const autoToo = thing('autoToo', 'auto', SPOT.auto.beside);
const trainTooWord = hung('TrainToo', 'longFar', trainToo, HANG.vehicles, 'लंबी');
const autoTooWord = hung('AutoToo', 'shortFar', autoToo, HANG.vehicles);

// The two benches, on one line. बेंच is feminine too: लंबी and छोटी.
const longBench = thing('longBench', 'longBench', SPOT.longBench);
const shortBench = thing('shortBench', 'shortBench', SPOT.shortBench);
const longBenchWord = hung('LongBench', 'long', longBench, HANG.benches, 'लंबी');
const shortBenchWord = hung('ShortBench', 'short', shortBench, HANG.benches, 'छोटी');

const placed = [
  ...heading,
  train, ...trainWord, auto, ...autoWord,
  trainToo, ...trainTooWord, autoToo, ...autoTooWord,
  longBench, ...longBenchWord, shortBench, ...shortBenchWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and a long thing and a short thing together to say what the words mean.
step(
  { en: 'Hello kids! Today we will learn long and short.', hi: 'नमस्ते बच्चो! आज हम लंबा और छोटा सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, trainToo, autoToo]) },
);

// One long thing, alone.
step(
  { en: 'This is a train. The train is long.', hi: 'यह रेलगाड़ी है। रेलगाड़ी लंबी है।' },
  LENGTH.one, { show: ids([train, ...trainWord]) },
);

// One short thing, alone.
step(
  { en: 'This is an auto. The auto is short.', hi: 'यह ऑटो है। ऑटो छोटा है।' },
  LENGTH.one, { show: ids([auto, ...autoWord]) },
);

// The two together, each under its word.
step(
  { en: 'The train is long. The auto is short.', hi: 'रेलगाड़ी लंबी है। ऑटो छोटा है।' },
  LENGTH.both, { show: ids([trainToo, ...trainTooWord, autoToo, ...autoTooWord]) },
);

// Two things of one kind: the long bench first…
step(
  { en: 'This bench is long.', hi: 'यह बेंच लंबी है।' },
  LENGTH.one, { show: ids([longBench, ...longBenchWord]) },
);

// …then the short bench beside it.
step(
  { en: 'And this bench is short.', hi: 'और यह बेंच छोटी है।' },
  LENGTH.both, { show: ids([longBench, ...longBenchWord, shortBench, ...shortBenchWord]) },
);

// The end: the title again over the long thing and the short thing, and a question that sends the child looking round the park.
step(
  { en: 'Long, and short. Now look around you. What is long? What is short?', hi: 'लंबा, और छोटा। अब अपने आस-पास देखो। क्या लंबा है? क्या छोटा है?' },
  LENGTH.bye, { show: ids([...heading, trainToo, autoToo]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-thick-thin',
  notes:
    'Long and short on the park lawn. "Hello kids!" first, under the two words. Then a train alone (LONG), an auto alone (SHORT), and the two together; ' +
    'then a long bench, and a short bench beside it; then the title again and a question that sends the child looking round the park for long things and short things. ' +
    'LONG is always orange and SHORT always purple. Every thing stands side on to the child and the two of a pair stand the same way off, so the only difference between them is length. ' +
    'The benches are the park\'s own bench pulled out and pushed in. Words and layout both come from tools/build/longshort.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
