#!/usr/bin/env node
/**
 * Lay the "tall and short" lesson out on the park lawn.
 *
 *   node tools/build/tallshort.js     rewrites app/lessons/math-nur-taller-shorter.json
 *
 * One of the opposites lessons, after big and small (tools/build/bigsmall.js)
 * and made of the same parts (tools/lib/lawn.js). "Hello kids!", then ONE
 * tall thing alone with the word TALL over it (a giraffe), ONE short thing
 * alone with the word SHORT (a deer), and the two side by side. Then two
 * trees: a tall palm, and a short young mango tree beside it. Then the question
 * the lesson is named after: the giraffe stands by the palm, "which one is
 * taller?", and the answer hangs over each (TALLER, SHORTER) — the giraffe
 * that was tall is the shorter of these two.
 *
 * Two things that are compared always stand the SAME way off, side by side:
 * were one nearer it would look taller, and that is the next lesson (near
 * and far), not this one.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-nur-taller-shorter-s03.mp3), so adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-nur-taller-shorter';

/**
 * Where things stand, and how a word is written over them. The lawn's own
 * plan knows three places; a giraffe and a palm tree need their own, further
 * off, or the child would be looking straight up at them.
 */
const park = lawnPlan();
const plan = {
  ...park,
  /** The animals: the tall one alone, the short one alone and nearer, and the two side by side the same way off. */
  animal: { tall: { x: 0, z: -7 }, short: { x: 0, z: -4.3 }, left: { x: -1.6, z: -6.2 }, right: { x: 2.1, z: -6.2 } },
  /** The trees, well down the lawn, side by side; the giraffe takes the short tree's place for the question. */
  tree: { left: { x: -2.6, z: -10 }, right: { x: 2.5, z: -10 } },
  word: {
    ...park.word,
    /** A word over a thing far down the lawn: written larger, or it could not be read from the bench. */
    far: { letters: 1, card: 0.7, gap: 0.5, lift: 0.15, widest: 4.4, back: 0.3 },
  },
  /**
   * The title hangs higher here than over the elephant: the giraffe's head
   * must stay under its card. TALL and SHORT are longer words than BIG and
   * SMALL, so they are written a little smaller and given a little more room.
   */
  title: { ...park.title, y: 4.85, widest: 6.2, letters: { ...park.title.letters, even: 0.66 }, card: { ...park.title.card, y: 4.08 } },
};

/**
 * TALL is always orange and SHORT always purple. Each is written in three
 * sizes, because a word is as far off as the thing it hangs over: plain
 * (`even`) for a thing near the child and for the title, larger (`loud`) for
 * the animals half way down the lawn, larger again (`far`) for the trees.
 */
const tall = { word: 'TALL', hindi: 'लंबा', color: SIZE_COLOURS.first };
const short = { word: 'SHORT', hindi: 'छोटा', color: SIZE_COLOURS.second };
const WORDS = {
  tall: { ...tall, style: 'even' },
  short: { ...short, style: 'even' },
  tallMid: { ...tall, style: 'loud' },
  shortMid: { ...short, style: 'loud' },
  tallFar: { ...tall, style: 'far' },
  shortFar: { ...short, style: 'far' },
  tallerFar: { ...tall, word: 'TALLER', hindi: 'ज़्यादा लंबा', style: 'far' },
  shorterFar: { ...short, word: 'SHORTER', hindi: 'ज़्यादा छोटा', style: 'far' },
};

/** The title over the lawn at the start: both words on one line, and both in Hindi under them. */
const TITLE = { words: ['tall', 'short'], hindi: 'लंबा और छोटा' };

/** A living thing rocks slowly a little way to each side of where it stands; it is not put on a turntable. A tree stands still. */
const ROCK = { period: 11, swing: 20 };

/**
 * The things, and how tall each is on the lawn (`tall`, in metres).
 *
 * The giraffe is a young giraffe, 3.8 m; a grown one is five metres and its
 * head would be out of sight. The deer is a little over life size. The palm
 * is a small palm and the mango tree a young one, not yet three metres: the
 * one is more than twice the other.
 *
 * The deer has no `clip`: its own movements are walking and eating grass,
 * and a deer with its head in the grass is shorter than a deer. It stands
 * with its head up, as tall as it is.
 *
 * The palm is the library's `realpalmfar`: a slender trunk with a round
 * crown, and half the weight of the fuller palm (`realpalmtree`), with which
 * the last step drew more than a headset should be asked to.
 */
const THINGS = {
  giraffe: { model: 'realgiraffe', tall: 3.8, face: 68, clip: 'Take 01', turn: ROCK },
  deer: { model: 'realdeer', tall: 1.35, face: -60, turn: ROCK },
  palm: { model: 'realpalmfar', tall: 6, face: 0 },
  sapling: { model: 'realmangotree', tall: 2.7, face: 30 },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6000, both: 7000, ask: 7000 };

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
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most two of the seven things. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all of the opposites lessons.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

// Everything the lesson places.
const heading = title('Title', TITLE);

// The giraffe and the deer: each alone, and the two side by side, the same way off.
const giraffe = thing('giraffe', 'giraffe', plan.animal.tall);
const deer = thing('deer', 'deer', plan.animal.short);
const giraffeWord = label('Giraffe', 'tallMid', giraffe);
const deerWord = label('Deer', 'short', deer);
const giraffeToo = thing('giraffeToo', 'giraffe', plan.animal.left);
const deerToo = thing('deerToo', 'deer', plan.animal.right);
const giraffeTooWord = label('GiraffeToo', 'tallMid', giraffeToo);
const deerTooWord = label('DeerToo', 'shortMid', deerToo);

// The two trees, side by side down the lawn.
const palm = thing('palm', 'palm', plan.tree.left);
const sapling = thing('sapling', 'sapling', plan.tree.right);
const palmWord = label('Palm', 'tallFar', palm);
const saplingWord = label('Sapling', 'shortFar', sapling);

// The question: the giraffe by the palm. The palm does not move; only its word changes.
const giraffeByTree = thing('giraffeByTree', 'giraffe', plan.tree.right);
const palmTaller = label('PalmTaller', 'tallerFar', palm);
const giraffeShorter = label('GiraffeShorter', 'shorterFar', giraffeByTree);

const placed = [
  ...heading,
  giraffe, ...giraffeWord, deer, ...deerWord,
  giraffeToo, ...giraffeTooWord, deerToo, ...deerTooWord,
  palm, ...palmWord, sapling, ...saplingWord,
  giraffeByTree, ...palmTaller, ...giraffeShorter,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and a tall thing and a short thing side by side to say what the words mean.
step(
  { en: 'Hello kids! Today we will learn tall and short.', hi: 'नमस्ते बच्चो! आज हम लंबा और छोटा सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, giraffeToo, deerToo]) },
);

// One tall thing, alone.
step(
  { en: 'This is a giraffe. The giraffe is tall.', hi: 'यह जिराफ़ है। जिराफ़ लंबा है।' },
  LENGTH.one, { show: ids([giraffe, ...giraffeWord]) },
);

// One short thing, alone.
step(
  { en: 'This is a deer. The deer is short.', hi: 'यह हिरण है। हिरण छोटा है।' },
  LENGTH.one, { show: ids([deer, ...deerWord]) },
);

// The two side by side, each under its word.
step(
  { en: 'The giraffe is tall. The deer is short.', hi: 'जिराफ़ लंबा है। हिरण छोटा है।' },
  LENGTH.both, { show: ids([giraffeToo, ...giraffeTooWord, deerToo, ...deerTooWord]) },
);

// Two trees: the tall one first…
step(
  { en: 'This tree is tall.', hi: 'यह पेड़ लंबा है।' },
  LENGTH.one, { show: ids([palm, ...palmWord]) },
);

// …then the short one beside it.
step(
  { en: 'And this tree is short.', hi: 'और यह पेड़ छोटा है।' },
  LENGTH.both, { show: ids([palm, ...palmWord, sapling, ...saplingWord]) },
);

// The question: the tall giraffe by the tall tree, and no words.
step(
  { en: 'Now look at these. Which one is taller?', hi: 'अब ये देखो। कौन सा लंबा है?' },
  LENGTH.ask, { show: ids([palm, giraffeByTree]) },
);

// The answer, over each.
step(
  { en: 'The tree is taller. The giraffe is shorter.', hi: 'पेड़ ज़्यादा लंबा है। जिराफ़ छोटा है।' },
  LENGTH.both, { show: ids([palm, ...palmTaller, giraffeByTree, ...giraffeShorter]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-near-far',
  notes:
    'Tall and short on the park lawn. "Hello kids!" first, under the two words. Then a giraffe alone (TALL), a deer alone (SHORT), and the two side by side; ' +
    'then a tall palm tree, and a short young mango tree beside it; then the giraffe by the palm and the question "which one is taller?", and the answer over each (TALLER, SHORTER). ' +
    'TALL is always orange and SHORT always purple. Two things that are compared stand the same way off, so that the only difference is their height; each stands on the grass in the sun and throws a shadow as long as it is tall. ' +
    'The giraffe is a young one (3.8 m); a grown giraffe would have its head out of sight. ' +
    'Words and layout both come from tools/build/tallshort.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
