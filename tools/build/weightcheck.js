#!/usr/bin/env node
/**
 * Lay the check for "light and heavy" out on the park lawn.
 *
 *   node tools/build/weightcheck.js     rewrites app/lessons/math-nur-weight-check.json
 *
 * The lesson before it (tools/build/lightheavy.js) showed a feather, a rock,
 * a balloon and a watermelon, and a see-saw whose heavy end is down. This
 * one asks. It is the `sort` template, the one where the child answers:
 * two things sit on the see-saw, the voice asks which is heavier (or
 * lighter), and the child touches one. A wrong touch rings it for a moment
 * and nothing else; the right one is ringed and stays.
 *
 * No word hangs over anything here: the see-saw is the only clue, and
 * reading it is what is being checked. There are two see-saws, the lesson's
 * own two (rock and feather, heavy end on the right; watermelon and balloon,
 * heavy end on the left), and each is asked about twice: once for the
 * heavier thing and once for the lighter. So neither "touch the one on the
 * right" nor "touch the one you touched last time" is an answer.
 *
 * WHY ONLY TWO SEE-SAWS. A thing a step is not showing can still be
 * touched: its hit box stays where it stands, unseen (app/src/behaviours/
 * tap-target.js). If a third see-saw put a watermelon where the first one
 * has its rock, a touch on the watermelon would land on the hidden rock and
 * count as wrong. So no two things in this lesson ever share a place: each
 * of the four seats has its one thing.
 *
 * "Hello kids!" comes first, as in every lesson: a step with no answer,
 * which the template allows (it shows, and does not ask). The see-saw in it
 * is the one as it was downloaded, nearly level, with nothing on it.
 *
 * The things, their sizes and the see-saw's seats are the lesson's own:
 * they are read from tools/build/lightheavy.js, so the two cannot drift.
 * Marathi and Odia come from raw/translations/. A clip is named after its
 * step (math-nur-weight-check-s02.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { BUDGET, SEESAW, THINGS as LESSON_THINGS, TITLE, WORDS, planFor, seesawWith } from './lightheavy.js';

const LESSON = 'math-nur-weight-check';

/** The see-saw with nobody on it, for the greeting: the model as it was downloaded, at the size the tipped one is. */
const EMPTY = 'realseesawwood';

/** The two see-saws: the two things on each, and `turned` for the one whose heavy end is on the child's left. */
const SETS = {
  A: { heavy: 'rock', light: 'feather', turned: false },
  B: { heavy: 'watermelon', light: 'balloon', turned: true },
};

/** The four questions, in English and Hindi. The first two are the ones the lesson always asked. */
const HEAVIER = { en: 'Which one is heavier? Touch it.', hi: 'कौन सा भारी है? उसे छुओ।' };
const LIGHTER_NOW = { en: 'Now, which one is lighter? Touch it.', hi: 'अब कौन सा हल्का है? उसे छुओ।' };
const LIGHTER = { en: 'Which one is lighter? Touch it.', hi: 'कौन सा हल्का है? उसे छुओ।' };
const HEAVIER_NOW = { en: 'Now, which one is heavier? Touch it.', hi: 'अब कौन सा भारी है? उसे छुओ।' };

/** The four rounds: which see-saw is up (`on`), which of its two things is the answer (`ask`), and the question (`say`). */
const ROUNDS = [
  { on: 'A', ask: 'heavy', say: HEAVIER },
  { on: 'B', ask: 'light', say: LIGHTER_NOW },
  { on: 'A', ask: 'light', say: LIGHTER },
  { on: 'B', ask: 'heavy', say: HEAVIER_NOW },
];

/**
 * The ring a touched thing gets, in metres across its middle: the page's own
 * ring is sized for a cow, and round a feather it would take in the see-saw.
 */
const RING = { rock: 0.75, watermelon: 0.7, balloon: 0.5, feather: 0.4 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, ask: 10000 };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const plan = planFor(font);

// The empty see-saw is as big as the tipped one: both are the same model, grown by the same amount.
const grown = LESSON_THINGS.seesaw.tall / library[LESSON_THINGS.seesaw.model].height;
const THINGS = { ...LESSON_THINGS, empty: { model: EMPTY, tall: library[EMPTY].height * grown, face: 0 } };

const kit = lawnKit({ library, font, plan, words: WORDS, things: THINGS });
const { thing, title, ids, strip } = kit;

const heading = title('Title', TITLE);
const empty = thing('seesawEmpty', 'empty', { x: 0, z: SEESAW.z }, { contact: false });

const sets = Object.fromEntries(Object.entries(SETS).map(([key, what]) => {
  const set = seesawWith(kit, library, key, what);
  set.heavy.ring = RING[what.heavy];
  set.light.ring = RING[what.light];
  return [key, { ...set, shown: [set.seesaw, set.heavy, set.light] }];
}));

const placed = [...heading, empty, ...Object.values(sets).flatMap((set) => set.shown)];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the two words, and the see-saw waiting with nothing on it. No answer: this step shows, it does not ask.
step(
  { en: 'Hello kids! Let us play a game with light and heavy.', hi: 'नमस्ते बच्चो! चलो हल्के और भारी का खेल खेलें।' },
  LENGTH.hello, { show: ids([...heading, empty]) },
);

for (const round of ROUNDS) {
  // Two things on the see-saw, and a question. Touching the right one is the answer.
  const set = sets[round.on];
  step(round.say, LENGTH.ask, { show: ids(set.shown), answer: set[round.ask].id });
}

const lesson = {
  id: old.id,
  template: 'sort',
  stage: 'sizepark',
  notes:
    'The check for light and heavy, on the same park lawn with the same four things. "Hello kids!" first, under the two words, with the see-saw empty. ' +
    'Then four rounds: two things on the see-saw, the heavy end down, and the child touches the heavier one or the lighter one. ' +
    'No word hangs over anything: the see-saw is the only clue. Rounds one and three are the rock and the feather (heavy end on the right), rounds two and four the watermelon and the balloon (heavy end on the left). ' +
    'No two things share a place, because a hidden thing can still be touched. ' +
    'Laid out by tools/build/weightcheck.js, which takes the things and the see-saw from tools/build/lightheavy.js.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
