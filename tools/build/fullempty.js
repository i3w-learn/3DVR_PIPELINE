#!/usr/bin/env node
/**
 * Lay the "full and empty" lesson out in the wash yard of a village home.
 *
 *   node tools/build/fullempty.js     rewrites app/lessons/math-lkg-full-empty.json
 *
 * The first of the LKG opposites, and built as the nursery ones are (see
 * tools/build/inout.js and tools/lib/lawn.js): "Hello kids!", then ONE full
 * glass alone with the word FULL over it, ONE empty glass alone with the
 * word EMPTY, then the two together; then the same with a bowl, so the child
 * sees that full and empty are about what is inside and not about glasses.
 *
 * The place is the yard of the good habits lesson (app/stages/washroom.json),
 * and the things stand on its low wooden platform: a glass on a table at the
 * child's eye is seen from the side only, and on the low platform the child
 * looks down on it and sees its shadow on the wood. The bowls are tipped
 * towards the child, as you tip a bowl to show what is in it.
 *
 * The sentences that name the things are the lesson's old ones, word for
 * word, so they keep their recorded voice. The words are written HERE, in
 * English and Hindi (`say`); Marathi and Odia come from raw/translations/.
 * A clip is named after its step (math-lkg-full-empty-s03.mp3).
 */

import fs from 'node:fs/promises';

import { yardPlan } from '../../app/src/builders/habit-plan.js';
import { SIZE_COLOURS } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { sameSize, tipped, write } from '../lib/opposites.js';
import { LIBRARY_FILE, lessonFile } from '../lib/paths.js';

const LESSON = 'math-lkg-full-empty';
const yard = yardPlan();

/**
 * How words hang in the yard, in the shape the lawn's plan has (see
 * app/src/builders/size-plan.js). `even` is a word over one thing alone;
 * `pair` is the same word written smaller, for two things side by side on
 * the platform, which is only two and a half metres wide.
 */
const plan = {
  word: {
    even: { letters: 0.66, card: 0.5, gap: 0.26, lift: 0.14, widest: 3, back: 0.15 },
    pair: { letters: 0.5, card: 0.42, gap: 0.22, lift: 0.12, widest: 1.4, back: 0.15 },
  },
  title: { y: 3.55, z: -5.4, gap: 0.5, widest: 5.6, letters: {}, card: { y: 2.82, height: 0.5 } },
};

/** The two words, each always in its own colour. */
const WORDS = {
  full: { word: 'FULL', hindi: 'भरा', color: SIZE_COLOURS.first, style: 'even' },
  empty: { word: 'EMPTY', hindi: 'ख़ाली', color: SIZE_COLOURS.second, style: 'even' },
};
WORDS.fullPair = { ...WORDS.full, style: 'pair' };
WORDS.emptyPair = { ...WORDS.empty, style: 'pair' };

/** The title over the yard at the start and the end. */
const TITLE = { words: ['full', 'empty'], hindi: 'भरा और ख़ाली' };

/** A glass on the platform turns slowly, to show it is a solid thing. A tipped bowl does not. */
const SPIN = 16;

/**
 * The things, and how tall each stands on the platform, in metres. All are
 * about eight times life size, or a glass could not be seen from a school
 * bench. The two glasses are one glass, with orange juice and without (made
 * by tools/build/juiceglass.js), and the two bowls are the same bowl, so that
 * the only difference in a pair is what is in it.
 */
const THINGS = {
  glassFull: { model: 'realjuicefull', tall: 1.2, turn: SPIN },
  glassEmpty: { model: 'realjuiceempty', tall: 1.2, turn: SPIN },
  bowlFull: { model: 'realsoup', tall: 0.6 },
  bowlEmpty: { model: 'realbowl', tall: 0.6 },
};

/** How far a bowl is tipped towards the child, in degrees. */
const TIP = 38;

/** Where things stand on the platform: metres right of its middle. One alone is in the middle. */
const SPOT = { alone: 0, left: -0.8, right: 0.8 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6500, both: 7500, bye: 9500 };

/** As for good habits: the checker counts everything placed at once and twice over, and the yard needs fifteen models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 15,
  why:
    'The checker counts everything the lesson places at once, and twice over because the yard has sun shadows; a step shows at most two of the things. ' +
    'Fifteen models stand in the yard (platform, house, washbasin, hand pump, bucket, mug, washing line, two potted plants, bench, fence, sunflower, banana plant, mango tree and its far-off twin) where a place is allowed four: ' +
    'a home yard is known by its things. Most are small; the fifteen together are about 4.8 MB, and this one yard serves good habits, full and empty, and wet and dry.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
sameSize(font, plan, WORDS, TITLE);
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/** A thing standing on the platform, `right` metres from its middle. */
const onStand = (id, name, right, more) => thing(id, name, { x: yard.stand.x + right, y: yard.stand.top, z: yard.stand.z + 0.1 }, more);

/** A bowl on the platform, tipped towards the child. */
function bowl(id, name, right) {
  const stood = onStand(id, name, right);
  const size = library[THINGS[name].model];
  const deep = size.depth * (THINGS[name].tall / size.height);
  // Tipped, a bowl's far rim stands higher than the bowl is tall: its word hangs clear of that.
  return { ...tipped(stood, deep, TIP), top: stood.top + deep * 0.5 * Math.sin((TIP * Math.PI) / 180) };
}

// Everything the lesson places.
const heading = title('Title', TITLE);

// The glasses: each alone in the middle, and the two side by side.
const fullAlone = onStand('glassFull', 'glassFull', SPOT.alone);
const emptyAlone = onStand('glassEmpty', 'glassEmpty', SPOT.alone);
const fullWord = label('Full', 'full', fullAlone);
const emptyWord = label('Empty', 'empty', emptyAlone);
const fullToo = onStand('glassFullToo', 'glassFull', SPOT.left);
const emptyToo = onStand('glassEmptyToo', 'glassEmpty', SPOT.right);
const fullTooWord = label('FullToo', 'fullPair', fullToo);
const emptyTooWord = label('EmptyToo', 'emptyPair', emptyToo);

// The bowls, each alone in the middle.
const bowlFull = bowl('bowlFull', 'bowlFull', SPOT.alone);
const bowlEmpty = bowl('bowlEmpty', 'bowlEmpty', SPOT.alone);
const bowlFullWord = label('BowlFull', 'full', bowlFull);
const bowlEmptyWord = label('BowlEmpty', 'empty', bowlEmpty);

const placed = [
  ...heading,
  fullAlone, ...fullWord, emptyAlone, ...emptyWord,
  fullToo, emptyToo, ...fullTooWord, ...emptyTooWord,
  bowlFull, ...bowlFullWord, bowlEmpty, ...bowlEmptyWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and one glass full and one empty.
step(
  { en: 'Hello kids! Today we will learn full and empty.', hi: 'नमस्ते बच्चो! आज हम भरा और ख़ाली सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, fullToo, emptyToo]) },
);

// One glass, full.
step({ en: 'This glass is full.', hi: 'यह गिलास भरा है।' }, LENGTH.one, { show: ids([fullAlone, ...fullWord]) });

// One glass, empty.
step({ en: 'And this glass is empty.', hi: 'और यह गिलास ख़ाली है।' }, LENGTH.one, { show: ids([emptyAlone, ...emptyWord]) });

// The two side by side, each under its word.
step(
  { en: 'This glass is full. This glass is empty.', hi: 'यह गिलास भरा है। यह गिलास ख़ाली है।' },
  LENGTH.both, { show: ids([fullToo, ...fullTooWord, emptyToo, ...emptyTooWord]) },
);

// Another thing: a bowl, full…
step({ en: 'This bowl is full.', hi: 'यह कटोरा भरा है।' }, LENGTH.one, { show: ids([bowlFull, ...bowlFullWord]) });

// …and the same bowl, empty.
step({ en: 'And this one is empty.', hi: 'और यह ख़ाली है।' }, LENGTH.one, { show: ids([bowlEmpty, ...bowlEmptyWord]) });

// The end: the title again over the two glasses, and a question that sends the child looking round.
step(
  { en: 'Full, and empty. Now look around you. What is full? What is empty?', hi: 'भरा, और ख़ाली। अब अपने आस-पास देखो। क्या भरा है? क्या ख़ाली है?' },
  LENGTH.bye, { show: ids([...heading, fullToo, emptyToo]) },
);

await write(file, {
  id: old.id,
  template: 'identify',
  stage: 'washroom',
  // The LKG opposites run on, one lesson into the next, as the nursery ones do.
  next: 'math-lkg-half-whole',
  notes:
    'Full and empty in the wash yard of a village home, on its low wooden platform. "Hello kids!" first, under the two words. ' +
    'Then a full glass alone (FULL), an empty glass alone (EMPTY), and the two side by side; then a full bowl and an empty bowl, each tipped towards the child so that what is in it can be seen. ' +
    'Then the title again and a question that sends the child looking round. FULL is always orange and EMPTY always purple. ' +
    'Everything is about eight times life size, or it could not be seen. The sentences that name the things are the old ones, word for word. ' +
    'Words and layout both come from tools/build/fullempty.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
});
