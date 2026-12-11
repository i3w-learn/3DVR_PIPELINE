#!/usr/bin/env node
/**
 * Lay the "thick and thin" lesson out on the park lawn.
 *
 *   node tools/build/thickthin.js     rewrites app/lessons/math-nur-thick-thin.json
 *
 * One of the opposites (big and small was the first: see
 * tools/build/bigsmall.js, which this copies). "Hello kids!", then ONE thick
 * thing alone with the word THICK over it (a log), ONE thin thing alone with
 * the word THIN (a thin log), then the two together. Then the same again
 * with two carrots, so the child sees that thick and thin are about how far
 * it is round a thing and not about wood.
 *
 * Both things of a pair stand upright and are exactly as tall as each other:
 * the only difference between them is the one the lesson is about. They are
 * the same model, the one made wider and the other narrower.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-nur-thick-thin-s03.mp3), so adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-nur-thick-thin';
const plan = lawnPlan();

/** The two words, each always in its own colour, both written the same size. */
const WORDS = {
  thick: { word: 'THICK', hindi: 'मोटा', color: SIZE_COLOURS.first, style: 'even' },
  thin: { word: 'THIN', hindi: 'पतला', color: SIZE_COLOURS.second, style: 'even' },
};

/** The title over the lawn at the start and the end. */
const TITLE = { words: ['thick', 'thin'], hindi: 'मोटा और पतला' };

/** A thing turns slowly right round where it stands: a log is as thick from every side. */
const SPIN = 16;

/**
 * The things, and how tall each stands on the lawn (`tall`, in metres).
 * `stretch` is what makes one thick and one thin: the same log, the same
 * carrot, made wider or narrower and left as tall.
 *
 * The thick log is as thick as an old tree, a metre and three quarters
 * through; the thin one is a fence post. The carrots are far bigger than
 * life, as the balls of big and small are, to be seen from the bench.
 */
const THINGS = {
  thickLog: { model: 'realtrunklog', tall: 1.5, stretch: [1.4, 1, 1.4], turn: SPIN },
  thinLog: { model: 'realtrunklog', tall: 1.5, stretch: [0.34, 1, 0.34], turn: SPIN },
  thickCarrot: { model: 'realcarrot2', tall: 1.8, stretch: [2, 1, 2], turn: SPIN },
  thinCarrot: { model: 'realcarrot2', tall: 1.8, stretch: [0.5, 1, 0.5], turn: SPIN },
};

/** Where each thing stands: alone in the middle, or the two of a pair on one line, the thick one to the left, far enough apart that the two words over them do not touch. */
const SPOT = {
  log: { alone: { x: 0, z: -5 }, thick: { x: -1.8, z: -5.4 }, thin: { x: 2, z: -5.4 } },
  carrot: { thick: { x: -1.7, z: -4.8 }, thin: { x: 1.9, z: -4.8 } },
};

/**
 * How high a word hangs over each pair, as the height of an unseen "top" the
 * label is hung by: both words of a pair at one height, and high enough that
 * the sky is behind the letters and not the far hills.
 */
const HANG = { logs: 1.85, carrots: 1.95 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6000, both: 8000, bye: 9500 };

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
  // The title may be a metre wider than BIG SMALL was: nothing hangs beside it.
  plan.title.widest = 6.6;
  plan.title.letters.even = together(plan.title.letters.even, plan.title.widest - plan.title.gap);
}

const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/** A word over a thing, hung at the pair's own height and not at the thing's top. */
const hung = (id, which, over, height, hindi) => label(id, which, { ...over, top: height }, hindi);

// Everything the lesson places.
const heading = title('Title', TITLE);

// The two logs: each alone in the middle, and the two together. लकड़ी is feminine in Hindi, so its cards say मोटी and पतली.
const thickLog = thing('thickLog', 'thickLog', SPOT.log.alone);
const thinLog = thing('thinLog', 'thinLog', SPOT.log.alone);
const thickLogWord = hung('ThickLog', 'thick', thickLog, HANG.logs, 'मोटी');
const thinLogWord = hung('ThinLog', 'thin', thinLog, HANG.logs, 'पतली');
const thickLogToo = thing('thickLogToo', 'thickLog', SPOT.log.thick);
const thinLogToo = thing('thinLogToo', 'thinLog', SPOT.log.thin);
const thickLogTooWord = hung('ThickLogToo', 'thick', thickLogToo, HANG.logs, 'मोटी');
const thinLogTooWord = hung('ThinLogToo', 'thin', thinLogToo, HANG.logs, 'पतली');

// The two carrots, on one line. गाजर is feminine too.
const thickCarrot = thing('thickCarrot', 'thickCarrot', SPOT.carrot.thick);
const thinCarrot = thing('thinCarrot', 'thinCarrot', SPOT.carrot.thin);
const thickCarrotWord = hung('ThickCarrot', 'thick', thickCarrot, HANG.carrots, 'मोटी');
const thinCarrotWord = hung('ThinCarrot', 'thin', thinCarrot, HANG.carrots, 'पतली');

const placed = [
  ...heading,
  thickLog, ...thickLogWord, thinLog, ...thinLogWord,
  thickLogToo, ...thickLogTooWord, thinLogToo, ...thinLogTooWord,
  thickCarrot, ...thickCarrotWord, thinCarrot, ...thinCarrotWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and a thick thing and a thin thing together to say what the words mean.
step(
  { en: 'Hello kids! Today we will learn thick and thin.', hi: 'नमस्ते बच्चो! आज हम मोटा और पतला सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, thickLogToo, thinLogToo]) },
);

// One thick thing, alone.
step(
  { en: 'This log is thick.', hi: 'यह लकड़ी मोटी है।' },
  LENGTH.one, { show: ids([thickLog, ...thickLogWord]) },
);

// One thin thing, alone.
step(
  { en: 'This log is thin.', hi: 'यह लकड़ी पतली है।' },
  LENGTH.one, { show: ids([thinLog, ...thinLogWord]) },
);

// The two together, each under its word: as tall as each other, and that is said.
step(
  { en: 'Both logs are just as tall. One is thick, and one is thin.', hi: 'दोनों लकड़ियाँ बराबर ऊँची हैं। एक मोटी है, और एक पतली।' },
  LENGTH.both, { show: ids([thickLogToo, ...thickLogTooWord, thinLogToo, ...thinLogTooWord]) },
);

// Two things of another kind: the thick carrot first…
step(
  { en: 'This carrot is thick.', hi: 'यह गाजर मोटी है।' },
  LENGTH.one, { show: ids([thickCarrot, ...thickCarrotWord]) },
);

// …then the thin carrot beside it.
step(
  { en: 'And this carrot is thin.', hi: 'और यह गाजर पतली है।' },
  LENGTH.one, { show: ids([thickCarrot, ...thickCarrotWord, thinCarrot, ...thinCarrotWord]) },
);

// The end: the title again over the thick thing and the thin thing, and a question that sends the child looking round the park.
step(
  { en: 'Thick, and thin. Now look around you. What is thick? What is thin?', hi: 'मोटा, और पतला। अब अपने आस-पास देखो। क्या मोटा है? क्या पतला है?' },
  LENGTH.bye, { show: ids([...heading, thickLogToo, thinLogToo]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-wide-narrow',
  notes:
    'Thick and thin on the park lawn. "Hello kids!" first, under the two words. Then a thick log alone (THICK), a thin log alone (THIN), and the two together, as tall as each other; ' +
    'then a thick carrot, and a thin carrot beside it; then the title again and a question that sends the child looking round the park for thick things and thin things. ' +
    'THICK is always orange and THIN always purple. The two of a pair are one model, made wider and narrower and left as tall, so the only difference between them is how thick they are. ' +
    'Words and layout both come from tools/build/thickthin.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
