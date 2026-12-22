#!/usr/bin/env node
/**
 * Lay the Hindi vowels lesson (स्वर) out on the letter beach.
 *
 *   node tools/build/swar.js     rewrites app/lessons/hin-ukg-swar.json
 *
 * The beach is where letters live (app/stages/beach.json, and the English
 * alphabet lessons eng-nur-letters-*). A child who met "A for Apple" there
 * meets "अ से अनार" the same way: the vowel hangs in the sky as big as a
 * door, and one real thing whose name begins with it arrives on the sand.
 *
 * A vowel takes two steps:
 *
 *   "This is अ, said “a”. Say it with me."   the vowel drops out of the sky,
 *                                             alone (the sentence the lesson
 *                                             always had)
 *   "अ for अनार — a pomegranate."             the vowel stays, and a
 *                                             pomegranate falls onto the sand
 *                                             under it
 *
 * "Now look at these vowels." comes twice, as it always did: before अ–ऊ and
 * before ऋ–औ. Each time the vowels it is about fall into the sky one after
 * another, on two lines.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (hin-ukg-swar-s03.mp3), so adding or moving a step means recording again
 * from that step on, unless the sentence is one the lesson already had.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { bigLetter, colourAt, forLine, row, thing, title } from '../lib/hindibeach.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const ID = 'hin-ukg-swar';
const NEXT = 'hin-ukg-vyanjan';

/** How long a step lasts, in thousandths of a second, before a clip's own length is known. */
const LENGTH = { hello: 7000, look: 6000, letter: 5500, thing: 5500 };

/** The middle of the sand, in front of the letter: where a small thing lands. */
const MIDDLE = '0.1 0 -3';

/**
 * The eleven vowels, in the order the lesson always taught them, with the
 * sound the English line gives each and the one thing that arrives for it.
 *
 * The words are the ones a Hindi primer gives: अ से अनार, आ से आम, इ से
 * इमली … A thing is as big as the English alphabet shows it (the owl, the
 * mango and the ball of wool are the same ones, arriving the same way), and
 * a fruit is several times life size, as there, so it can be seen from where
 * the child stands.
 */
const VOWELS = [
  {
    char: 'अ', sound: 'a', word: 'अनार', english: 'a pomegranate',
    thing: { model: 'realpomegranate', position: MIDDLE, scale: '7.5 7.5 7.5', arrive: { how: 'fall', from: 4.2 }, ring: 0.4 },
    name: { en: 'Pomegranate', hi: 'अनार', mr: 'डाळिंब', or: 'ଡାଳିମ୍ବ' },
  },
  {
    char: 'आ', sound: 'aa', word: 'आम', english: 'a mango',
    thing: { model: 'realmango', position: MIDDLE, scale: '6 6 6', arrive: { how: 'fall', from: 4.2 }, ring: 0.4 },
    name: { en: 'Mango', hi: 'आम', mr: 'आंबा', or: 'ଆମ୍ବ' },
  },
  {
    // A bunch of tamarind pods, built by tools/build/imli.py (nobody has made a free one). Tipped up to face the child.
    char: 'इ', sound: 'i', word: 'इमली', english: 'tamarind',
    // Tipped up to face the child, which swings its lower half under the sand: lifted by that much.
    thing: { model: 'realimli', position: '0.1 0.308 -3', rotation: '68 0 0', scale: '4.4 4.4 4.4', arrive: { how: 'fall', from: 4.2 }, ring: 0.45, contact: false },
    name: { en: 'Tamarind', hi: 'इमली', mr: 'चिंच', or: 'ତେନ୍ତୁଳି' },
  },
  {
    // Sugarcane is taller than a child, and ई has a tail that hangs low: the cane stands to one side of it.
    char: 'ई', sound: 'ee', word: 'ईख', english: 'sugarcane',
    thing: { model: 'realsugarcane', position: '-2.3 0 -3.6', scale: '2 1.1 2', arrive: { how: 'pop' }, ring: 0.5 },
    name: { en: 'Sugarcane', hi: 'ईख', mr: 'ऊस', or: 'ଆଖୁ' },
  },
  {
    char: 'उ', sound: 'u', word: 'उल्लू', english: 'an owl',
    thing: { model: 'realowl', position: MIDDLE, scale: '1.8 1.8 1.8', sound: 'owl.mp3', arrive: { how: 'fly', side: 1, from: 9, duration: 3.5 }, ring: 0.45 },
    name: { en: 'Owl', hi: 'उल्लू', mr: 'घुबड', or: 'ପେଚା' },
  },
  {
    char: 'ऊ', sound: 'oo', word: 'ऊन', english: 'wool',
    thing: { model: 'realyarn', position: MIDDLE, scale: '4.6 4.6 4.6', arrive: { how: 'pop' }, ring: 0.4 },
    name: { en: 'Wool', hi: 'ऊन', mr: 'लोकर', or: 'ଉଲ' },
  },
  {
    char: 'ऋ', sound: 'ri', word: 'ऋषि', english: 'a sage',
    thing: { model: 'realrishi', position: '0.1 0 -3.6', scale: '1 1 1', clip: 'mixamo.com', clipSpeed: 0.8, arrive: { how: 'pop' }, ring: 0.6 },
    name: { en: 'Sage', hi: 'ऋषि', mr: 'ऋषी', or: 'ଋଷି' },
  },
  {
    // The number one, solid and stood on the sand, the way the English alphabet stands its zero.
    char: 'ए', sound: 'e', word: 'एक', english: 'one',
    // Its name card stands beside it: at its foot the card lay across the digit itself.
    thing: { build: 'letter3d', params: { char: '1', height: 1.3, depth: 0.3, color: '#3d8bd9', side: '#2a66a8', float: false, drop: 3 }, position: '0.1 0 -3.6', labelAt: '1.05 0.8 -3.6' },
    name: { en: 'One', hi: 'एक', mr: 'एक', or: 'ଏକ' },
  },
  {
    char: 'ऐ', sound: 'ai', word: 'ऐनक', english: 'glasses',
    thing: { model: 'realglasses', position: MIDDLE, rotation: '0 -90 0', scale: '4.5 4.5 4.5', arrive: { how: 'fall', from: 4.2 }, ring: 0.55 },
    name: { en: 'Glasses', hi: 'ऐनक', mr: 'चष्मा', or: 'ଚଷମା' },
  },
  {
    // The stone mortar grain is pounded in: a real one stands knee high.
    char: 'ओ', sound: 'o', word: 'ओखली', english: 'a mortar',
    thing: { model: 'realmortar', position: MIDDLE, scale: '3.2 3.2 3.2', arrive: { how: 'pop' }, ring: 0.45 },
    name: { en: 'Mortar', hi: 'ओखली', mr: 'उखळ', or: 'ହେମଦସ୍ତା' },
  },
  {
    char: 'औ', sound: 'au', word: 'औरत', english: 'a woman',
    thing: { model: 'realwoman', position: '0.1 0 -3.6', scale: '1 1 1', clip: 'mixamo.com', clipSpeed: 0.8, arrive: { how: 'pop' }, ring: 0.5 },
    name: { en: 'Woman', hi: 'औरत', mr: 'बाई', or: 'ମହିଳା' },
  },
];

/** The two sets the lesson looks at: "Now look at these vowels." comes before each. */
const SETS = [VOWELS.slice(0, 6), VOWELS.slice(6)];

const SAY = {
  hello: { en: 'Hello kids! Let us learn the Hindi vowels.', hi: 'नमस्ते बच्चो! चलो, हिंदी के स्वर सीखें।' },
  look: { en: 'Now look at these vowels.', hi: 'अब ये स्वर देखो।' },
  letter: (v) => ({ en: `This is ${v.char}, said “${v.sound}”. Say it with me.`, hi: `यह ${v.char} है। बोलो — ${v.char}।` }),
};

/** As the English alphabet lessons: the beach is the heaviest place, and a lesson places everything it will ever show. */
const BUDGET = {
  triangles: 340000,
  drawCalls: 120,
  why:
    'Every vowel is placed twice (small in its row, and big on its own) with the thing that arrives for it, but a step shows one row or one vowel and at most one thing; the checker counts them all at once (about 327,000). ' +
    'The beach itself is heavier than the other lands on purpose: modelled palms instead of cut-outs, because the cut-outs read as stickers in the headset.',
};

const NOTES =
  'The Hindi vowels on the letter beach, the way the English alphabet is taught there. "Hello kids!" first, under the title. "Now look at these vowels." drops a set of them into the sky on two lines (अ–ऊ, then ऋ–औ). ' +
  'Then each vowel in two steps: it drops out of the sky alone, as big as a door ("This is अ"), and one real thing whose name begins with it arrives on the sand under it ("अ for अनार"): ' +
  'अनार, आम, इमली, ईख, उल्लू, ऊन, ऋषि, एक, ऐनक, ओखली, औरत. Runs on into the consonants. Words and layout both come from tools/build/swar.js: change them there.';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);
const objects = [];
const ids = (placed) => placed.map((one) => one.id);

// "Hello kids!": the title alone in the sky.
const heading = title(font, ['HINDI', 'VOWELS'], 'हिंदी के स्वर');
objects.push(...heading);
step(SAY.hello, LENGTH.hello, { show: ids(heading) });

let n = 0;
SETS.forEach((set, s) => {
  // The set, together: each vowel in the colour it will have on its own.
  const colours = set.map((_, i) => colourAt(n + i));
  const chars = set.map((v) => v.char);
  // Five or six in one row would have to be written small to fit between the palms: they go on two lines.
  const line = set.length > 4
    ? [
      ...row(font, `set${s + 1}v`, chars.slice(0, 3), colours.slice(0, 3), { most: 1.5, feet: 4.9 }),
      ...row(font, `set${s + 1}v`, chars.slice(3), colours.slice(3), { most: 1.5, feet: 2.6, first: 3 }),
    ]
    : row(font, `set${s + 1}v`, chars, colours);
  objects.push(...line);
  step(SAY.look, LENGTH.look, { show: ids(line) });

  for (const vowel of set) {
    const key = `v${n + 1}`;
    const letter = bigLetter(font, key, vowel.char, colourAt(n));
    const what = thing(library, `${key}thing`, { ...vowel.thing, name: vowel.name });
    objects.push(letter, what);

    step(SAY.letter(vowel), LENGTH.letter, { show: [letter.id], highlight: letter.id });
    step(forLine(vowel.char, vowel.word, vowel.english), LENGTH.thing, { show: [letter.id, what.id], highlight: what.id, partner: letter.id });
    n += 1;
  }
});

const lesson = {
  id: old.id,
  template: 'match',
  stage: 'beach',
  // As on the rest of the beach: no line is drawn between a thing and its letter. The letter is the biggest thing in the sky.
  link: false,
  next: NEXT,
  notes: NOTES,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
