#!/usr/bin/env node
/**
 * Lay the Hindi consonants lesson (व्यंजन) out on the letter beach.
 *
 *   node tools/build/vyanjan.js     rewrites app/lessons/hin-ukg-vyanjan.json
 *
 * The beach is where letters live (app/stages/beach.json, the English
 * alphabet lessons eng-nur-letters-*, and the Hindi vowels before this:
 * tools/build/swar.js). A consonant is taught the way a vowel is: it hangs in
 * the sky as big as a door, and one real thing whose name begins with it
 * arrives on the sand.
 *
 * The consonants come in the seven groups a Hindi primer puts them in. A
 * group opens with the sentence it always had ("Now look at the ka group."),
 * and its letters fall into the sky one after another (five on two lines,
 * four in a row). Then each consonant takes two steps:
 *
 *   "This is क."                  the consonant drops out of the sky, alone
 *                                 (the sentence the lesson always had)
 *   "क for कमल — a lotus."        the consonant stays, and a lotus falls onto
 *                                 the sand under it
 *
 * Three consonants have one step and no thing: ङ, ञ and ण. No Hindi word
 * begins with any of them, and a primer shows them bare.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (hin-ukg-vyanjan-s03.mp3), so adding or moving a step means recording again
 * from that step on, unless the sentence is one the lesson already had.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { bigLetter, colourAt, forLine, row, thing, title } from '../lib/hindibeach.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const ID = 'hin-ukg-vyanjan';
const NEXT = 'hin-ukg-matra';

/** How long a step lasts, in thousandths of a second, before a clip's own length is known. */
const LENGTH = { hello: 7000, group: 6000, letter: 5000, thing: 5500 };

/** The middle of the sand, in front of the letter: where a small thing lands. */
const MIDDLE = '0.1 0 -3';

/** A thing that falls out of the sky onto the middle of the sand. */
const falls = (model, scale, ring, more) => ({ model, position: MIDDLE, scale: `${scale} ${scale} ${scale}`, arrive: { how: 'fall', from: 4.2 }, ring, ...more });

/** A thing that is simply there, in the middle of the sand. */
const stands = (model, scale, ring, more) => ({ model, position: MIDDLE, scale: `${scale} ${scale} ${scale}`, arrive: { how: 'pop' }, ring, ...more });

/**
 * The seven groups, in the order the lesson always taught them, each with
 * the sentence that opens it, and for each consonant the one thing that
 * arrives for it.
 *
 * The words are the ones a Hindi primer gives (क से कमल, ख से खरगोश, ग
 * से गमला …), and every thing is a real one. Those the English alphabet
 * already shows (the rabbit, the ship, the lion, the elephant and so on)
 * are the same models arriving the same way; a fruit is several times life
 * size, as there, so it can be seen from where the child stands. A thing
 * taller than the gap under the letter stands far back, or to one side.
 */
const GROUPS = [
  {
    say: { en: 'Now look at the ka group.', hi: 'अब क वर्ग देखो।' },
    letters: [
      {
        // A lotus, several times life size, as the fruits are. (The primer's other word, कबूतर, has to wait:
        // the pigeon model holds its wings straight out, whichever clip it is given.)
        char: 'क', word: 'कमल', english: 'a lotus',
        thing: falls('reallotus', 2.4, 0.7),
        name: { en: 'Lotus', hi: 'कमल', mr: 'कमळ', or: 'ପଦ୍ମ' },
      },
      {
        char: 'ख', word: 'खरगोश', english: 'a rabbit',
        thing: {
          model: 'realrabbit', position: MIDDLE, scale: '2.4 2.4 2.4', clip: 'Rabbit|jackrabbit_walk_fwd_01',
          arrive: { how: 'walk', side: -1, from: 6, duration: 4, idle: 'Rabbit|jackrabbit_idle_03' }, ring: 0.54,
        },
        name: { en: 'Rabbit', hi: 'खरगोश', mr: 'ससा', or: 'ଠେକୁଆ' },
      },
      {
        char: 'ग', word: 'गमला', english: 'a flowerpot',
        thing: stands('realpottedplant', 1, 0.5),
        name: { en: 'Flowerpot', hi: 'गमला', mr: 'कुंडी', or: 'ଫୁଲକୁଣ୍ଡ' },
      },
      {
        // A village house, far back by the water so that its roof stays under the letter.
        char: 'घ', word: 'घर', english: 'a house',
        thing: { model: 'realthatchhouse', position: '0.2 0 -10.4', rotation: '0 -14 0', scale: '0.68 0.68 0.68', arrive: { how: 'pop' }, ring: 3 },
        name: { en: 'House', hi: 'घर', mr: 'घर', or: 'ଘର' },
      },
      { char: 'ङ' },
    ],
  },
  {
    say: { en: 'Now look at the cha group.', hi: 'अब च वर्ग देखो।' },
    letters: [
      {
        // A spoon lies flat, and flat on the sand it is a thin line: it is stood on end, its bowl to the child.
        char: 'च', word: 'चम्मच', english: 'a spoon',
        // Stood on end it turns about its middle, so half of it went under the sand: lifted by that half.
        thing: stands('realspoon', 7, 0.3, { rotation: '0 90 90', position: '0.1 0.572 -3', contact: false }),
        name: { en: 'Spoon', hi: 'चम्मच', mr: 'चमचा', or: 'ଚାମଚ' },
      },
      {
        char: 'छ', word: 'छाता', english: 'an umbrella',
        thing: { model: 'realumbrella', position: '0.1 0 -3.6', scale: '1 1 1', arrive: { how: 'pop' }, ring: 0.9 },
        name: { en: 'Umbrella', hi: 'छाता', mr: 'छत्री', or: 'ଛତା' },
      },
      {
        // Out on the sea, as in the English alphabet's "S for Ship".
        char: 'ज', word: 'जहाज़', english: 'a ship',
        thing: { model: 'realship', position: '-3 0.05 -34', rotation: '0 90 0', scale: '1 1 1', arrive: { how: 'walk', side: -1, from: 30, duration: 9 }, ring: 3.5, castShadow: false },
        name: { en: 'Ship', hi: 'जहाज़', mr: 'जहाज', or: 'ଜାହାଜ' },
      },
      {
        // The flag of India on its pole. झ has a tail that hangs low, so the pole stands to one side of it.
        char: 'झ', word: 'झंडा', english: 'a flag',
        thing: { build: 'flagpole', params: { height: 3.4, flagWidth: 1.35 }, position: '-3.7 0 -4.4', arrive: { how: 'pop' }, ring: 0.5 },
        name: { en: 'Flag', hi: 'झंडा', mr: 'झेंडा', or: 'ପତାକା' },
      },
      { char: 'ञ' },
    ],
  },
  {
    say: { en: 'Now look at the ta group.', hi: 'अब ट वर्ग देखो।' },
    letters: [
      {
        char: 'ट', word: 'टमाटर', english: 'a tomato',
        thing: falls('realtomato', 6, 0.35),
        name: { en: 'Tomato', hi: 'टमाटर', mr: 'टोमॅटो', or: 'ଟମାଟୋ' },
      },
      {
        // The fruit seller's hand cart, pushed in from the side.
        char: 'ठ', word: 'ठेला', english: 'a cart',
        thing: { model: 'realfruitcart', position: '-0.3 0 -4.4', rotation: '0 20 0', scale: '0.7 0.7 0.7', arrive: { how: 'walk', side: -1, from: 8, duration: 4.5 }, ring: 1.2, labelAt: '1.9 1.25 -4.4' },
        name: { en: 'Cart', hi: 'ठेला', mr: 'हातगाडी', or: 'ଠେଲାଗାଡ଼ି' },
      },
      {
        char: 'ड', word: 'डमरू', english: 'a small drum',
        thing: falls('realdamru', 4, 0.4),
        name: { en: 'Small drum', hi: 'डमरू', mr: 'डमरू', or: 'ଡମ୍ବରୁ' },
      },
      {
        char: 'ढ', word: 'ढोल', english: 'a drum',
        thing: stands('realdhol', 3, 0.5, { rotation: '0 90 0' }),
        name: { en: 'Drum', hi: 'ढोल', mr: 'ढोल', or: 'ଢୋଲ' },
      },
      { char: 'ण' },
    ],
  },
  {
    say: { en: 'Now look at the tha group.', hi: 'अब त वर्ग देखो।' },
    letters: [
      {
        char: 'त', word: 'तरबूज़', english: 'a watermelon',
        thing: stands('realwatermelon', 2.4, 0.4),
        name: { en: 'Watermelon', hi: 'तरबूज़', mr: 'कलिंगड', or: 'ତରଭୁଜ' },
      },
      {
        // A steel plate, stood on its rim so the child sees its round face.
        char: 'थ', word: 'थाली', english: 'a plate',
        thing: falls('realplate', 2.6, 0.4),
        name: { en: 'Plate', hi: 'थाली', mr: 'ताट', or: 'ଥାଳି' },
      },
      {
        // A door is as tall as a grown-up, and द has a tail that hangs low on its right: the door stands to the left of it.
        char: 'द', word: 'दरवाज़ा', english: 'a door',
        thing: { model: 'realdoor', position: '-1.7 0 -4.2', rotation: '0 12 0', scale: '1 1 1', arrive: { how: 'pop' }, ring: 0.6 },
        name: { en: 'Door', hi: 'दरवाज़ा', mr: 'दार', or: 'କବାଟ' },
      },
      {
        // An archer's bow, stood on its tip, its curve to the child.
        char: 'ध', word: 'धनुष', english: 'a bow',
        thing: { model: 'realbow', position: '0.1 0 -3.2', scale: '1.25 1.25 1.25', arrive: { how: 'pop' }, ring: 0.4 },
        name: { en: 'Bow', hi: 'धनुष', mr: 'धनुष्य', or: 'ଧନୁ' },
      },
      {
        char: 'न', word: 'नारियल', english: 'a coconut',
        thing: falls('realcoconut', 4.6, 0.4),
        name: { en: 'Coconut', hi: 'नारियल', mr: 'नारळ', or: 'ନଡ଼ିଆ' },
      },
    ],
  },
  {
    say: { en: 'Now look at the pa group.', hi: 'अब प वर्ग देखो।' },
    letters: [
      {
        // A kite flies: it stays up in the air, to one side of the letter.
        char: 'प', word: 'पतंग', english: 'a kite',
        thing: { model: 'realkite', position: '4.1 3.2 -5.2', scale: '0.98 0.98 0.98', arrive: { how: 'fly', side: 1, from: 12, duration: 4.5 }, ring: 0.49 },
        name: { en: 'Kite', hi: 'पतंग', mr: 'पतंग', or: 'ଗୁଡ଼ି' },
      },
      {
        char: 'फ', word: 'फल', english: 'fruit',
        thing: falls('realfruitbowl', 2.9, 0.5),
        name: { en: 'Fruit', hi: 'फल', mr: 'फळ', or: 'ଫଳ' },
      },
      {
        char: 'ब', word: 'बतख', english: 'a duck',
        thing: { model: 'realduck', position: MIDDLE, scale: '1.5 1.5 1.5', clip: 'walk', sound: 'duck.mp3', arrive: { how: 'walk', side: 1, from: 6, duration: 4.5 }, ring: 0.4 },
        name: { en: 'Duck', hi: 'बतख', mr: 'बदक', or: 'ବତକ' },
      },
      {
        char: 'भ', word: 'भालू', english: 'a bear',
        thing: { model: 'realbear', position: '0.4 0 -5', scale: '1 1 1', clip: 'Walk', arrive: { how: 'walk', side: -1, from: 8, duration: 5, idle: 'Stand_Idle_01' }, ring: 1 },
        name: { en: 'Bear', hi: 'भालू', mr: 'अस्वल', or: 'ଭାଲୁ' },
      },
      {
        // In the sea, leaping, as in the English alphabet's "F for Fish".
        char: 'म', word: 'मछली', english: 'a fish',
        thing: {
          model: 'realclownfish', position: '0.4 -0.1 -15', rotation: '0 90 0', scale: '7.9 7.9 7.9', clip: 'swim cycle',
          arrive: { how: 'leap', from: 0.9, duration: 1.4, again: 3 }, ring: 0.85, castShadow: false,
        },
        name: { en: 'Fish', hi: 'मछली', mr: 'मासा', or: 'ମାଛ' },
      },
    ],
  },
  {
    say: { en: 'Now look at ya ra la va.', hi: 'अब य र ल व देखो।' },
    letters: [
      {
        char: 'य', word: 'याक', english: 'a yak',
        thing: { model: 'realyak', position: '0.1 0 -5.2', rotation: '0 65 0', scale: '1 1 1', arrive: { how: 'pop' }, ring: 1.1 },
        name: { en: 'Yak', hi: 'याक', mr: 'याक', or: 'ୟାକ' },
      },
      {
        // The train runs along the edge of the water, far enough back to pass under the letter.
        char: 'र', word: 'रेल', english: 'a train',
        thing: { model: 'realtrain', position: '0 0 -10.4', rotation: '0 90 0', scale: '0.85 0.85 0.85', arrive: { how: 'walk', side: -1, from: 30, duration: 4 }, ring: 3 },
        name: { en: 'Train', hi: 'रेल', mr: 'रेल्वे', or: 'ରେଳଗାଡ଼ି' },
      },
      {
        char: 'ल', word: 'लट्टू', english: 'a spinning top',
        thing: stands('realspinningtop', 9, 0.4, { clip: 'Spin animation' }),
        name: { en: 'Spinning top', hi: 'लट्टू', mr: 'भोवरा', or: 'ଲଟୁ' },
      },
      {
        // A forest is many trees: five stand together by the water, low enough to stay under the letter. The middle one carries the name.
        char: 'व', word: 'वन', english: 'a forest',
        thing: { model: 'realmangotree', position: '0.2 0 -10.8', rotation: '0 40 0', scale: '0.5 0.5 0.5', arrive: { how: 'pop' }, ring: 2.6, labelAt: '4.3 2.5 -9.6' },
        with: [
          { model: 'realmangotree', position: '-2.4 0 -10.2', rotation: '0 160 0', scale: '0.46 0.46 0.46', arrive: { how: 'pop' } },
          { model: 'realmangotree', position: '2.7 0 -10.1', rotation: '0 250 0', scale: '0.47 0.47 0.47', arrive: { how: 'pop' } },
          { model: 'realmangotree', position: '-1.1 0 -9.1', rotation: '0 300 0', scale: '0.41 0.41 0.41', arrive: { how: 'pop' } },
          { model: 'realmangotree', position: '1.5 0 -9', rotation: '0 90 0', scale: '0.4 0.4 0.4', arrive: { how: 'pop' } },
        ],
        name: { en: 'Forest', hi: 'वन', mr: 'जंगल', or: 'ଜଙ୍ଗଲ' },
      },
    ],
  },
  {
    say: { en: 'Now look at sha sha sa ha.', hi: 'अब श ष स ह देखो।' },
    letters: [
      {
        char: 'श', word: 'शेर', english: 'a lion',
        thing: { model: 'reallion', position: '0.4 0 -5', scale: '1 1 1', clip: 'Unreal Take', sound: 'bigroar.mp3', arrive: { how: 'walk', side: -1, from: 9, duration: 5 }, ring: 1.1 },
        name: { en: 'Lion', hi: 'शेर', mr: 'सिंह', or: 'ସିଂହ' },
      },
      {
        // A shape with six sides, solid, stood on the sand.
        char: 'ष', word: 'षट्कोण', english: 'a hexagon',
        thing: { build: 'shape', params: { kind: 'hexagon', size: 1.1, color: '#1557d6' }, position: MIDDLE, arrive: { how: 'pop' }, ring: 0.6 },
        name: { en: 'Hexagon', hi: 'षट्कोण', mr: 'षटकोन', or: 'ଷଡ଼ଭୁଜ' },
      },
      {
        char: 'स', word: 'सेब', english: 'an apple',
        thing: falls('realapple', 7.5, 0.4),
        name: { en: 'Apple', hi: 'सेब', mr: 'सफरचंद', or: 'ସେଓ' },
      },
      {
        // The elephant is taller than the gap under ह, whose tail hangs low: it stands far back and to one side.
        char: 'ह', word: 'हाथी', english: 'an elephant',
        thing: {
          model: 'realelephant', position: '-3.2 0 -9.5', scale: '1 1 1', clip: 'Loco_WalkSlow', sound: 'elephant.mp3',
          arrive: { how: 'walk', side: -1, from: 10, duration: 6, idle: 'Stand_01' }, ring: 2.2,
        },
        name: { en: 'Elephant', hi: 'हाथी', mr: 'हत्ती', or: 'ହାତୀ' },
      },
    ],
  },
];

const SAY = {
  hello: { en: 'Hello kids! Let us learn the Hindi consonants.', hi: 'नमस्ते बच्चो! चलो, हिंदी के व्यंजन सीखें।' },
  letter: (c) => ({ en: `This is ${c.char}.`, hi: `यह ${c.char} है।` }),
};

/** As the English alphabet lessons: the beach is the heaviest place, and a lesson places everything it will ever show. */
const BUDGET = {
  triangles: 500000,
  drawCalls: 200,
  why:
    'Thirty-three consonants are each placed twice (small in the row of their group, and big on their own) with the thing that arrives for each, but a step shows one row or one consonant and at most one thing; the checker counts them all at once (about 475,000, most of it thirty things that are never on show together). ' +
    'The beach itself is heavier than the other lands on purpose: modelled palms instead of cut-outs, because the cut-outs read as stickers in the headset.',
};

const NOTES =
  'The Hindi consonants on the letter beach, the way the English alphabet is taught there. "Hello kids!" first, under the title. Each of the seven groups opens with its letters falling into the sky together ("Now look at the ka group."). ' +
  'Then each consonant in two steps: it drops out of the sky alone, as big as a door ("This is क."), and one real thing whose name begins with it arrives on the sand under it ("क for कमल"): ' +
  'कमल, खरगोश, गमला, घर · चम्मच, छाता, जहाज़, झंडा · टमाटर, ठेला, डमरू, ढोल · तरबूज़, थाली, दरवाज़ा, धनुष, नारियल · पतंग, फल, बतख, भालू, मछली · याक, रेल, लट्टू, वन · शेर, षट्कोण, सेब, हाथी. ' +
  'ङ, ञ and ण have one step and no thing: no Hindi word begins with them. Runs on into the matras. Words and layout both come from tools/build/vyanjan.js: change them there.';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);
const objects = [];
const ids = (placed) => placed.map((one) => one.id);

// "Hello kids!": the title alone in the sky.
const heading = title(font, ['HINDI', 'CONSONANTS'], 'हिंदी के व्यंजन');
objects.push(...heading);
step(SAY.hello, LENGTH.hello, { show: ids(heading) });

let n = 0;
GROUPS.forEach((group, g) => {
  // The group, together: each consonant in the colour it will have on its own.
  const colours = group.letters.map((_, i) => colourAt(n + i));
  const chars = group.letters.map((c) => c.char);
  // Five in one row would have to be written small to fit between the palms: they go on two lines, three and two.
  const line = chars.length > 4
    ? [
      ...row(font, `group${g + 1}c`, chars.slice(0, 3), colours.slice(0, 3), { most: 1.5, feet: 4.9 }),
      ...row(font, `group${g + 1}c`, chars.slice(3), colours.slice(3), { most: 1.5, feet: 2.6, first: 3 }),
    ]
    : row(font, `group${g + 1}c`, chars, colours, { most: 1.6 });
  objects.push(...line);
  step(group.say, LENGTH.group, { show: ids(line) });

  for (const consonant of group.letters) {
    const key = `c${n + 1}`;
    const letter = bigLetter(font, key, consonant.char, colourAt(n));
    objects.push(letter);
    step(SAY.letter(consonant), LENGTH.letter, { show: [letter.id], highlight: letter.id });

    if (consonant.thing) {
      const what = thing(library, `${key}thing`, { ...consonant.thing, name: consonant.name });
      // What stands with it and is part of the same thing (the other trees of the forest).
      const rest = (consonant.with ?? []).map((spec, i) => thing(library, `${key}thing${i + 2}`, spec));
      objects.push(what, ...rest);
      step(forLine(consonant.char, consonant.word, consonant.english), LENGTH.thing, {
        show: [letter.id, what.id, ...ids(rest)], highlight: what.id, partner: letter.id,
      });
    }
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
