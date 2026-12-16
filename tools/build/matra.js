#!/usr/bin/env node
/**
 * Lay the Hindi matras lesson (मात्राएँ) out on the letter beach.
 *
 *   node tools/build/matra.js     rewrites app/lessons/hin-ukg-matra.json
 *
 * The beach is where letters live (app/stages/beach.json), and this is the
 * third Hindi lesson there, after the vowels and the consonants
 * (tools/build/swar.js, tools/build/vyanjan.js). A matra is the sign a vowel
 * leaves on a consonant: क and the aa matra make का.
 *
 * The lesson keeps क in mind first ("This is क. Keep it in mind."), as it
 * always did. Then each of six matras takes three steps:
 *
 *   "This is the aa matra."          क stands in the sky, and the matra
 *                                    comes beside it on a card
 *   "क with the aa matra makes का."   the two joined, on a third card
 *   "का for काजू — a cashew."         का alone, big, and a cashew falls onto
 *                                    the sand under it
 *
 * Why cards. The solid letters of the beach are built one outline at a time
 * (`letter3d`), and nothing in that joins a matra to its consonant: कि would
 * come out as क followed by ि, which is wrong Hindi. A `glyph` is drawn by the
 * browser, which does join them. So क is solid, as on the rest of the beach,
 * and whatever carries a matra is drawn.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (hin-ukg-matra-s03.mp3), so adding or moving a step means recording again
 * from that step on, unless the sentence is one the lesson already had.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { CARD, SKY, bigLetter, colourAt, forLine, thing, title } from '../lib/hindibeach.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'hin-ukg-matra';

/** How long a step lasts, in thousandths of a second, before a clip's own length is known. */
const LENGTH = { hello: 7000, base: 6000, matra: 6000, joined: 7000, thing: 5500 };

/** The consonant every matra is put on, in the colour it has in the consonants lesson (the first: red). */
const BASE = 'क';
const BASE_COLOUR = colourAt(0);

/** The middle of the sand, in front of the letter: where a small thing lands. */
const MIDDLE = '0.1 0 -3';

/**
 * The three places across the sky for "क, its matra, the two joined", and
 * how tall a card is. Three cards this size and the air between them just
 * fit between the palms.
 */
const ACROSS = { left: -2.75, middle: -0.15, right: 2.65, card: 2.4, feet: 3.1 };

/** The card with the joined letter alone on it, for the step that names a thing: as tall as a solid letter. */
const ALONE = { card: 3.3, feet: 2.9 };

/**
 * The six matras, in the order the lesson always taught them: the name the
 * English line gives each, the sign, the two joined, and the one thing whose
 * name begins with the joined letter (का से काजू, कि से किताब …). The things
 * are the ones the English alphabet shows, at the size it shows them.
 */
const MATRAS = [
  {
    name: 'aa', sign: 'ा', joined: 'का', word: 'काजू', english: 'a cashew',
    thing: { model: 'realcashew', position: MIDDLE, scale: '20 20 20', arrive: { how: 'fall', from: 4.2 }, ring: 0.4 },
    label: { en: 'Cashew', hi: 'काजू', mr: 'काजू', or: 'କାଜୁ' },
  },
  {
    // A book lies flat: tipped up to face the child.
    name: 'i', sign: 'ि', joined: 'कि', word: 'किताब', english: 'a book',
    // Tipped up to face the child, which swings its lower half under the sand: lifted by that much.
    thing: { model: 'realbook', position: '0.1 0.458 -3', rotation: '70 0 0', scale: '3.4 3.4 3.4', arrive: { how: 'fall', from: 4.2 }, ring: 0.45, contact: false },
    label: { en: 'Book', hi: 'किताब', mr: 'पुस्तक', or: 'ବହି' },
  },
  {
    name: 'ee', sign: 'ी', joined: 'की', word: 'कीड़ा', english: 'an insect',
    thing: { model: 'realladybug', position: MIDDLE, rotation: '0 30 0', scale: '10 10 10', arrive: { how: 'pop' }, ring: 0.4 },
    label: { en: 'Insect', hi: 'कीड़ा', mr: 'किडा', or: 'ପୋକ' },
  },
  {
    name: 'u', sign: 'ु', joined: 'कु', word: 'कुत्ता', english: 'a dog',
    thing: { model: 'realdog', position: '0.1 0 -3.4', scale: '1.6 1.6 1.6', clip: 'Animation', sound: 'dog.mp3', arrive: { how: 'walk', side: -1, from: 8, duration: 4 }, ring: 0.85 },
    label: { en: 'Dog', hi: 'कुत्ता', mr: 'कुत्रा', or: 'କୁକୁର' },
  },
  {
    name: 'e', sign: 'े', joined: 'के', word: 'केला', english: 'a banana',
    thing: { model: 'realbanana', position: MIDDLE, scale: '6 6 6', arrive: { how: 'fall', from: 4.2 }, ring: 0.5 },
    label: { en: 'Banana', hi: 'केला', mr: 'केळं', or: 'କଦଳୀ' },
  },
  {
    name: 'o', sign: 'ो', joined: 'को', word: 'कोट', english: 'a coat',
    thing: { model: 'realcoat', position: '0.1 0 -3.4', scale: '1.2 1.2 1.2', arrive: { how: 'pop' }, ring: 0.6 },
    label: { en: 'Coat', hi: 'कोट', mr: 'कोट', or: 'କୋଟ' },
  },
];

const SAY = {
  hello: { en: 'Hello kids! Let us learn the matras.', hi: 'नमस्ते बच्चो! चलो, मात्राएँ सीखें।' },
  base: { en: `This is ${BASE}. Keep it in mind.`, hi: `यह ${BASE} है। इसे याद रखो।` },
  matra: (m) => ({ en: `This is the ${m.name} matra.`, hi: `यह ${m.sign} मात्रा है।` }),
  joined: (m) => ({ en: `${BASE} with the ${m.name} matra makes ${m.joined}.`, hi: `${BASE} में ${m.sign} मात्रा लगी — ${m.joined}।` }),
};

/** As the English alphabet lessons: the beach is the heaviest place, and a lesson places everything it will ever show. */
const BUDGET = {
  triangles: 285000,
  drawCalls: 120,
  why:
    'Six matras, each with its card, the joined letter twice (beside क, and big on its own) and the thing that arrives for it, but a step shows three cards at most, or one card and one thing; the checker counts them all at once. ' +
    'The beach itself is heavier than the other lands on purpose: modelled palms instead of cut-outs, because the cut-outs read as stickers in the headset.',
};

const NOTES =
  'The Hindi matras on the letter beach, after the vowels and the consonants. "Hello kids!" first, under the title, then क alone ("Keep it in mind."). Then each of six matras (ा ि ी ु े ो) in three steps: ' +
  'क in the sky with the matra beside it on a card ("This is the aa matra."), the two joined on a third card ("क with the aa matra makes का."), and the joined letter alone and big with one real thing whose name begins with it arriving on the sand ' +
  '("का for काजू"): काजू, किताब, कीड़ा, कुत्ता, केला, कोट. क is a solid letter as on the rest of the beach; whatever carries a matra is a card drawn by the browser, because only the browser joins a matra to its consonant correctly. ' +
  'Words and layout both come from tools/build/matra.js: change them there.';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);
const objects = [];
const ids = (placed) => placed.map((one) => one.id);

/** A card in the sky with a letter or a sign drawn on it. A card is hung by its bottom edge. */
const card = (id, char, ink, x, { height = ACROSS.card, feet = ACROSS.feet, arrive = 'pop' } = {}) => ({
  id, build: 'glyph', contact: false, castShadow: false,
  params: { char, height, ink, card: CARD },
  position: at(x, feet, SKY.z),
  arrive,
});

// "Hello kids!": the title alone in the sky.
const heading = title(font, ['HINDI', 'MATRAS'], 'हिंदी की मात्राएँ');
objects.push(...heading);
step(SAY.hello, LENGTH.hello, { show: ids(heading) });

// क alone, as big as a door: the letter every matra will be put on.
const base = bigLetter(font, 'base', BASE, BASE_COLOUR);
objects.push(base);
step(SAY.base, LENGTH.base, { show: [base.id], highlight: base.id });

// क again, smaller and to the left: where it stands while a matra is shown beside it.
// Its letters are as tall as the ones drawn on the cards (a card draws its letter at two thirds of its own height).
const beside = bigLetter(font, 'beside', BASE, BASE_COLOUR, { x: ACROSS.left, height: 1.5 });
beside.position = at(ACROSS.left, ACROSS.feet + 0.55, SKY.z);
objects.push(beside);

MATRAS.forEach((matra, n) => {
  const key = `m${n + 1}`;
  // Each matra has its own colour: the six after क's red.
  const colour = colourAt(n + 1);

  // The sign with a space each side of it. A sign that has no consonant to sit on is drawn by the browser on a
  // dotted ring, the way a primer prints it: the ring is where a consonant goes, so the child sees which side of the
  // letter the sign sits on. (Without the spaces the card draws the bare sign, and one that hangs under the line, ु,
  // fell off its card.) The card is told its width, or it would make room for two letters.
  const sign = card(`${key}sign`, ` ${matra.sign} `, colour, ACROSS.middle);
  sign.params.width = ACROSS.card;
  const joined = card(`${key}joined`, matra.joined, colour, ACROSS.right);
  const alone = card(`${key}alone`, matra.joined, colour, 0, { height: ALONE.card, feet: ALONE.feet });
  const what = thing(library, `${key}thing`, { ...matra.thing, name: matra.label });
  objects.push(sign, joined, alone, what);

  // No card is ringed: the ring is a disc on the ground, made for a thing on the sand, and under a card in the sky
  // it lay across the letter. A card that has just popped in is already the newest thing to look at.
  step(SAY.matra(matra), LENGTH.matra, { show: [beside.id, sign.id] });
  step(SAY.joined(matra), LENGTH.joined, { show: [beside.id, sign.id, joined.id] });
  step(forLine(matra.joined, matra.word, matra.english), LENGTH.thing, { show: [alone.id, what.id], highlight: what.id });
});

const lesson = {
  id: old.id,
  template: 'match',
  stage: 'beach',
  // As on the rest of the beach: no line is drawn between a thing and its letter.
  link: false,
  notes: NOTES,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
