#!/usr/bin/env node
/**
 * Lay the two word lessons out on the letter beach.
 *
 *   node tools/build/words.js     rewrites app/lessons/eng-lkg-two-letter-words.json
 *                                 and app/lessons/eng-lkg-three-letter-words.json
 *
 * The beach is where letters live (app/stages/beach.json, and the five
 * alphabet lessons eng-nur-letters-*): a letter the size of a door hangs in
 * the sky and the things it stands for arrive on the sand. A word is the next
 * step from a letter, so it is taught in the same place with the same
 * letters, each in the colour it has in the alphabet.
 *
 * A word takes two steps, and both keep the sentence they always had:
 *
 *   "Look: C, A, T."                   the letters drop out of the sky one
 *                                      after another, apart
 *   "Together they spell CAT — a cat." the same letters slide together into
 *                                      the word, and a real cat walks up
 *                                      under it
 *
 * A word of two letters (IN, ON, UP, GO, NO, WE) is not a thing that can walk
 * up, so its meaning comes on a card under the word instead.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (eng-lkg-two-letter-words-s03.mp3), so adding or moving a step means
 * recording again from that step on, unless the sentence is one the lesson
 * already had.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

/** Noto's cap height, in em: what `letter3d` sizes its letters by. */
const CAP_HEIGHT = 0.714;

/**
 * The seven colours of the alphabet on the beach, in the order the alphabet
 * takes them: A is red, B blue, C green … H red again. A letter keeps its
 * colour when it goes into a word, so the C of CAT is the green C the child
 * met in "C for Cat".
 */
const COLOURS = ['#cf1414', '#1557d6', '#0f8a32', '#e25a00', '#7b2fbe', '#d6156f', '#00838a'];
const colourOf = (letter) => COLOURS[(letter.charCodeAt(0) - 65) % COLOURS.length];

/** The card a Hindi word is written on, the same pale yellow as everywhere. */
const CARD = '#fff3b0';

/**
 * Where the letters hang, as the alphabet's do: their feet three metres up,
 * nearly seven metres out over the sand. `widest` is the room between the two
 * near palms at that distance; nothing may be wider.
 */
const SKY = { feet: 3.0, z: -6.8, widest: 8.2 };

/** How thick a letter is, as a share of its height (the alphabet's 3 m letters are 0.4 m thick). */
const THICK = 0.133;

/** Seconds between one letter landing and the next beginning to fall: about the pace the voice names them at. */
const BEAT = 0.9;

const LESSONS = {
  'eng-lkg-two-letter-words': {
    next: 'eng-lkg-three-letter-words',
    hello: { en: 'Hello kids! Let us make small words with two letters.', hi: 'नमस्ते बच्चो! चलो, दो अक्षरों से छोटे शब्द बनाएँ।' },
    title: { words: ['TWO', 'LETTERS'], hindi: 'दो अक्षरों के शब्द' },
    /** How tall the letters are, the clear air between two letters standing apart, and between two in a word. */
    letters: { height: 2.5, apart: 1.7, joined: 0.3 },
    length: { hello: 7000, look: 5500, together: 6500 },
    words: [
      { word: 'IN', look: { en: 'Look: I and N.', hi: 'देखो — I और N।' }, together: { en: 'Together they spell IN — in.', hi: 'मिलकर बनता है IN — अंदर।' }, means: 'अंदर' },
      { word: 'ON', look: { en: 'Look: O and N.', hi: 'देखो — O और N।' }, together: { en: 'Together they spell ON — on.', hi: 'मिलकर बनता है ON — ऊपर।' }, means: 'ऊपर' },
      { word: 'UP', look: { en: 'Look: U and P.', hi: 'देखो — U और P।' }, together: { en: 'Together they spell UP — up.', hi: 'मिलकर बनता है UP — ऊपर की ओर।' }, means: 'ऊपर की ओर' },
      { word: 'GO', look: { en: 'Look: G and O.', hi: 'देखो — G और O।' }, together: { en: 'Together they spell GO — go.', hi: 'मिलकर बनता है GO — जाओ।' }, means: 'जाओ' },
      { word: 'NO', look: { en: 'Look: N and O.', hi: 'देखो — N और O।' }, together: { en: 'Together they spell NO — no.', hi: 'मिलकर बनता है NO — नहीं।' }, means: 'नहीं' },
      { word: 'WE', look: { en: 'Look: W and E.', hi: 'देखो — W और E।' }, together: { en: 'Together they spell WE — we.', hi: 'मिलकर बनता है WE — हम।' }, means: 'हम' },
    ],
    notes:
      'Words of two letters on the letter beach. "Hello kids!" first, under the title. Then each word in two steps: its two letters drop out of the sky one after the other and stand apart ' +
      '("Look: I and N."), then the same two slide together into the word, with what it means in Hindi on a card under it ("Together they spell IN"). ' +
      'Each letter has the colour it has in the alphabet lessons. Runs on into the words of three letters. Words and layout both come from tools/build/words.js: change them there.',
  },

  'eng-lkg-three-letter-words': {
    hello: { en: 'Hello kids! Let us make words with three letters.', hi: 'नमस्ते बच्चो! चलो, तीन अक्षरों से शब्द बनाएँ।' },
    title: { words: ['THREE', 'LETTERS'], hindi: 'तीन अक्षरों के शब्द' },
    letters: { height: 2.1, apart: 1.0, joined: 0.26 },
    length: { hello: 7000, look: 6000, together: 8000 },
    words: [
      { word: 'CAT', look: { en: 'Look: C, A, T.', hi: 'देखो — C, A, T।' }, together: { en: 'Together they spell CAT — a cat.', hi: 'मिलकर बनता है CAT — बिल्ली।' }, thing: 'cat' },
      { word: 'DOG', look: { en: 'Look: D, O, G.', hi: 'देखो — D, O, G।' }, together: { en: 'Together they spell DOG — a dog.', hi: 'मिलकर बनता है DOG — कुत्ता।' }, thing: 'dog' },
      { word: 'SUN', look: { en: 'Look: S, U, N.', hi: 'देखो — S, U, N।' }, together: { en: 'Together they spell SUN — the sun.', hi: 'मिलकर बनता है SUN — सूरज।' }, thing: 'sun' },
      { word: 'CUP', look: { en: 'Look: C, U, P.', hi: 'देखो — C, U, P।' }, together: { en: 'Together they spell CUP — a cup.', hi: 'मिलकर बनता है CUP — प्याला।' }, thing: 'cup' },
      { word: 'HEN', look: { en: 'Look: H, E, N.', hi: 'देखो — H, E, N।' }, together: { en: 'Together they spell HEN — a hen.', hi: 'मिलकर बनता है HEN — मुर्गी।' }, thing: 'hen' },
      { word: 'BUS', look: { en: 'Look: B, U, S.', hi: 'देखो — B, U, S।' }, together: { en: 'Together they spell BUS — a bus.', hi: 'मिलकर बनता है BUS — बस।' }, thing: 'bus' },
    ],
    notes:
      'Words of three letters on the letter beach. "Hello kids!" first, under the title. Then each word in two steps: its three letters drop out of the sky one after another and stand apart ' +
      '("Look: C, A, T."), then the same three slide together into the word and the real thing arrives under it, the way it would in life: the cat, the dog and the hen walk up, the cup falls onto the sand, ' +
      'the bus drives in, and the sun comes out in the sky over the word. Each letter has the colour it has in the alphabet lessons. Words and layout both come from tools/build/words.js: change them there.',
  },
};

/**
 * The things the three-letter words name. The cat, the dog and the hen are
 * the ones the alphabet lessons use, with the same walk. There a letter has
 * three things and they share the sand; here a word has one, so it stands
 * alone in the middle under the word, and bigger, where the child cannot
 * miss it.
 */
const THINGS = {
  cat: {
    model: 'realcat', position: '0.1 0 -3.2', scale: '2.6 2.6 2.6', clip: 'Take 001', sound: 'cat.mp3',
    arrive: { how: 'walk', side: -1, from: 7, duration: 4.5 }, ring: 0.72,
    name: { en: 'Cat', hi: 'बिल्ली', mr: 'मांजर', or: 'ବିଲେଇ' },
  },
  dog: {
    model: 'realdog', position: '0.1 0 -3.4', scale: '1.6 1.6 1.6', clip: 'Animation', sound: 'dog.mp3',
    arrive: { how: 'walk', side: -1, from: 8, duration: 4 }, ring: 0.85,
    name: { en: 'Dog', hi: 'कुत्ता', mr: 'कुत्रा', or: 'କୁକୁର' },
  },
  // The sun is not on the sand: it comes out in the sky, over the word that names it.
  sun: {
    build: 'sunglow', params: { radius: 1.3, rise: 2.2 }, position: '0 12.4 -15', contact: false, castShadow: false,
    labelAt: '2.3 7.9 -9',
    name: { en: 'Sun', hi: 'सूरज', mr: 'सूर्य', or: 'ସୂର୍ଯ୍ୟ' },
  },
  cup: {
    model: 'realcup', position: '0.1 0 -3.2', rotation: '0 -35 0', scale: '8 8 8',
    arrive: { how: 'fall', from: 4.2 }, ring: 0.72,
    name: { en: 'Cup', hi: 'प्याला', mr: 'कप', or: 'କପ' },
  },
  hen: {
    model: 'realhen', position: '0.1 0 -3.2', scale: '2.1 2.1 2.1', clip: 'walk01', sound: 'hen.mp3',
    arrive: { how: 'walk', side: -1, from: 6, duration: 4.5, idle: 'peck_idle2' }, ring: 0.6,
    name: { en: 'Hen', hi: 'मुर्गी', mr: 'कोंबडी', or: 'କୁକୁଡ଼ା' },
  },
  // A bus under the word, on the hard sand by the water: smaller than a real one, or it would hide the sea.
  bus: {
    model: 'realbus', position: '0.4 0 -8.2', rotation: '0 62 0', scale: '0.75 0.75 0.75',
    arrive: { how: 'walk', side: 1, from: 12, duration: 4.5 }, ring: 2.7,
    name: { en: 'Bus', hi: 'बस', mr: 'बस', or: 'ବସ' },
  },
};

/** As the alphabet lessons: the beach is the heaviest place, and a lesson places every word it will ever show. */
const BUDGET = {
  triangles: 285000,
  drawCalls: 150,
  why:
    'Every letter of six words is placed twice over (standing apart, and joined in the word), but a step shows the two or three letters of one word and at most one thing; the checker counts them all at once. ' +
    'The beach itself is heavier than the other lands on purpose: modelled palms instead of cut-outs, because the cut-outs read as stickers in the headset.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** How wide a letter's ink is, in metres, when its capitals are `height` tall. */
function inkWidth(letter, height) {
  const glyph = font.glyphs[letter];
  if (!glyph) throw new Error(`the letter font has no "${letter}"`);
  return ((glyph.box[2] - glyph.box[0]) / font.unitsPerEm) * (height / CAP_HEIGHT);
}

/** Where the middle of each letter of `word` is, when the letters stand `gap` metres clear of each other and the row is centred. */
function row(word, height, gap) {
  const widths = [...word].map((letter) => inkWidth(letter, height));
  const all = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  if (all > SKY.widest) throw new Error(`${word} is ${all.toFixed(2)} m wide with ${gap} m between its letters; the palms leave ${SKY.widest}`);
  let left = -all / 2;
  return widths.map((w) => {
    const middle = left + w / 2;
    left += w + gap;
    return middle;
  });
}

/** One solid letter in the sky. */
const letter = (id, char, height, x, more) => ({
  id, build: 'letter3d',
  params: { char, height, depth: Math.round(height * THICK * 100) / 100, color: colourOf(char), ...more },
  position: at(x, SKY.feet, SKY.z),
});

/**
 * The title for "Hello kids!": its words one over the other, each in one
 * colour, and the Hindi on a card under them. Two words on one line would
 * have to be written small to fit between the palms.
 */
function title(spec) {
  const MOST = 1.25, ROOM = 6.4, SPACING = 0.07, LINE = 1.42;
  const perMetre = (word) => ([...word].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (word.length - 1)) / CAP_HEIGHT;
  const height = Math.min(MOST, Math.floor((ROOM / Math.max(...spec.words.map(perMetre))) * 100) / 100);
  const lines = spec.words.map((word, i) => ({
    id: `title${i + 1}`, build: 'letter3d',
    params: { char: word, height, depth: 0.24, color: COLOURS[i % COLOURS.length], spacing: SPACING },
    position: at(0, SKY.feet + (spec.words.length - 1 - i) * height * LINE, SKY.z),
  }));
  return [
    ...lines,
    {
      id: 'titleHindi', build: 'glyph', contact: false, castShadow: false,
      params: { char: spec.hindi, height: 0.78, card: CARD },
      position: at(0, SKY.feet - 1.15, SKY.z + 0.2),
      arrive: 'pop',
    },
  ];
}

for (const [id, spec] of Object.entries(LESSONS)) {
  const file = lessonFile(id);
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const { steps, add: step } = stepsFor(id, tables, old);
  const objects = [];
  const ids = (placed) => placed.map((one) => one.id);

  // "Hello kids!": the title alone in the sky.
  const heading = title(spec.title);
  objects.push(...heading);
  step(spec.hello, spec.length.hello, { show: ids(heading) });

  const { height, apart, joined } = spec.letters;

  spec.words.forEach((entry, n) => {
    const key = `w${n + 1}`;
    const chars = [...entry.word];
    const standing = row(entry.word, height, apart);
    const inWord = row(entry.word, height, joined);

    // The letters apart: each drops out of the sky when its turn comes.
    const loose = chars.map((char, i) => letter(`${key}l${i + 1}`, char, height, standing[i], { wait: Math.round(i * BEAT * 10) / 10 }));
    // The same letters as the word: each starts where it stood and slides to its place.
    const word = chars.map((char, i) => letter(`${key}j${i + 1}`, char, height, inWord[i], {
      drop: 0, slide: Math.round((standing[i] - inWord[i]) * 100) / 100,
    }));
    objects.push(...loose, ...word);

    step(entry.look, spec.length.look, { show: ids(loose) });

    if (entry.thing) {
      // A word that names a thing: the thing arrives under it, and is the one named.
      const what = THINGS[entry.thing];
      if (what.model && !library[what.model]) throw new Error(`${what.model} is not in the library`);
      const thing = { id: entry.thing, ...what };
      objects.push(thing);
      step(entry.together, spec.length.together, { show: ids([...word, thing]), highlight: thing.id });
    } else {
      // A word that names no thing: what it means, on a card under it. The two letters glow as the word is read.
      const means = {
        id: `${key}means`, build: 'glyph', contact: false, castShadow: false,
        params: { char: entry.means, height: 0.78, card: CARD },
        position: at(0, SKY.feet - 1.15, SKY.z + 0.2),
        arrive: 'pop',
      };
      objects.push(means);
      step(entry.together, spec.length.together, { show: ids([...word, means]), highlight: word[0].id, partner: word[1].id });
    }
  });

  const lesson = {
    id: old.id,
    template: 'match',
    stage: 'beach',
    // As on the rest of the beach: no line is drawn between a pair. The letters are the biggest thing in the sky.
    link: false,
    ...(spec.next ? { next: spec.next } : {}),
    notes: spec.notes,
    budget: BUDGET,
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}
