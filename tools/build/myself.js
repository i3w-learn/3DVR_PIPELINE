#!/usr/bin/env node
/**
 * Lay the "myself" lesson out in the home yard.
 *
 *   node tools/build/myself.js     rewrites app/lessons/eng-lkg-myself.json
 *
 * Meena tells the class who she is, in the yard in front of her own house:
 * "Hello kids! My name is Meena…", then ONE person of her family at a time,
 * standing alone in the middle of the yard with who they are in the air over
 * the roof (her mother, her father, her brother Raju), then all four
 * together in front of the house, which is their home, and last Meena alone
 * again, asking the child their own name. There is no board: the place is a
 * real yard (app/stages/homeyard.json).
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Steps 2
 * to 6 say exactly what the lesson has always said, in the same order, so the
 * clips recorded for them (eng-lkg-myself-s02.mp3 …) still belong to them.
 * Step 1 is the old first line with its "Hello!" made "Hello kids!", so it
 * is recorded again. Marathi and Odia come from raw/translations/, as they
 * do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { HOME_COLOURS, homePlan } from '../../app/src/builders/home-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { standers } from '../lib/homeyard.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { cap } from '../lib/shelf.js';

const LESSON = 'eng-lkg-myself';
const plan = homePlan();

/**
 * The family. Each is taller than life (Meena is four, and a four-year-old
 * two and a half metres off is small), and all by the same amount, so the
 * father is still the tallest and Meena the smallest.
 *
 * Meena and Raju cannot move of themselves, so each rocks a very little from
 * side to side; their mother and father breathe and shift their weight, with
 * the movement their models came with.
 */
const GROWN = 1.3;
const FAMILY = {
  meena: { model: 'realgirl', tall: 1.05 * GROWN },
  mother: { model: 'realwoman', tall: 1.6 * GROWN, clip: 'mixamo.com', clipSpeed: 0.8 },
  father: { model: 'realman', tall: 1.72 * GROWN, clip: 'mixamo.com', clipSpeed: 0.8 },
  brother: { model: 'realboy', tall: 1.18 * GROWN },
};

/**
 * The steps, in the order the lesson has always had. `who` stands alone in
 * the middle of the yard; `word` and `hindi` hang in the air over the roof.
 */
const STEPS = [
  {
    id: 'meena', who: 'meena', word: 'MEENA', hindi: 'मीना', length: 9500,
    say: { en: 'Hello kids! My name is Meena. I am four years old. I am a girl.', hi: 'नमस्ते बच्चो! मेरा नाम मीना है। मैं चार साल की हूँ। मैं एक लड़की हूँ।' },
  },
  {
    id: 'mother', who: 'mother', word: 'MOTHER', hindi: 'माँ', length: 8000,
    say: { en: 'This is my mother.', hi: 'यह मेरी माँ हैं।' },
  },
  {
    id: 'father', who: 'father', word: 'FATHER', hindi: 'पिता', length: 8000,
    say: { en: 'This is my father.', hi: 'यह मेरे पिता हैं।' },
  },
  {
    id: 'brother', who: 'brother', word: 'BROTHER', hindi: 'भाई', length: 8000,
    say: { en: 'This is my brother, Raju.', hi: 'यह मेरा भाई राजू है।' },
  },
];

/**
 * All four together in front of the house. Meena stays where she stood, in
 * the middle at the front, and her family stand round and behind her: who,
 * and how many metres right of her and towards the child.
 */
const TOGETHER = {
  word: 'MY HOME', hindi: 'मेरा घर', length: 9000,
  say: { en: 'This is my home. I live here with my family.', hi: 'यह मेरा घर है। मैं अपने परिवार के साथ यहाँ रहती हूँ।' },
  round: [['father', -1.85, -0.75], ['mother', -0.9, -0.9], ['brother', 1.0, -0.45]],
};

/** The last step: Meena alone again, a little nearer, asking the child. */
const ASK = {
  length: 10000,
  say: { en: 'Now you tell us — what is your name? How old are you?', hi: 'अब तुम बताओ — तुम्हारा नाम क्या है? तुम कितने साल के हो?' },
};

/**
 * The checker adds up every model the lesson places, and twice over because
 * the yard has sun shadows. Meena's mother, father and brother are each
 * placed twice (alone, and with the family), but a step shows one person or
 * the one family. The yard also needs ten models where the checker allows a
 * place four: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 160,
  distinctProps: 10,
  why:
    'Meena\'s mother, father and brother are each placed twice, once alone in the middle of the yard and once in the family standing together, but a step shows one person or the one family; the checker counts them all at once, and twice over because the yard has sun shadows. ' +
    'Ten models stand in the yard (the house, a neighbour\'s house, fence, mango tree, far mango tree, banana plant, hand pump, bucket, washing line, potted plant, marigold) where a place is allowed four: ' +
    'a yard is its house, its fence and what stands and grows in it, and with four it is a house on an empty floor. All of them together are under 3.8 MB.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan);
const person = standers(library, plan);
const ids = (list) => list.map((made) => made.id);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// One person at a time, alone in the middle of the yard, and who they are in the air.
const alone = {};
for (const each of STEPS) {
  const name = sign(cap(each.id), each.word, each.hindi, HOME_COLOURS[each.id]);
  alone[each.who] = person(each.who, FAMILY[each.who]);
  objects.push(...name, alone[each.who]);
  step(each.say, each.length, { show: [...ids(name), each.who] });
}

// "This is my home. I live here with my family.": Meena where she was, and the other three round her, in front of the house.
const home = sign('Home', TOGETHER.word, TOGETHER.hindi, HOME_COLOURS.home);
const family = TOGETHER.round.map(([who, right, near]) => person(`${who}Too`, FAMILY[who], right, near));
objects.push(...home, ...family);
step(TOGETHER.say, TOGETHER.length, { show: [...ids(home), 'meena', ...ids(family)] });

// "Now you tell us — what is your name?": Meena alone again, under her own name.
step(ASK.say, ASK.length, { show: ['wordMeena', 'hindiMeena', 'meena'] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'homeyard',
  notes:
    'Meena and her family, in the yard in front of their own house. "Hello kids! My name is Meena…" first, Meena alone under her name. ' +
    'Then one person at a time, alone in the middle of the yard, with who they are in the air over the roof in solid letters and in Hindi: her mother, her father, her brother Raju. ' +
    'Then all four together in front of the house, under MY HOME (Meena stays where she stood and her family stand round her), and last Meena alone again, asking the child their own name and age. ' +
    'Meena and Raju are figures of children downloaded for this lesson (Raju\'s arms were put down by tools/build/raju.js); everyone is taller than life, all by the same amount (1.3 times), so that Meena is not tiny. ' +
    'Steps 2 to 6 say what the lesson has always said, so their clips are the old ones; step 1 is the old line with "Hello kids!". ' +
    'Words and layout both come from tools/build/myself.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
