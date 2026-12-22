#!/usr/bin/env node
/**
 * Lay the three Hindi word lessons out on the letter beach.
 *
 *   node tools/build/akshar.js     rewrites app/lessons/hin-ukg-do-akshar.json,
 *                                  hin-ukg-teen-akshar.json and hin-ukg-char-akshar.json
 *
 * The beach is where letters live (app/stages/beach.json): a letter hangs in
 * the sky and the thing it stands for arrives on the sand. A word is the next
 * step from a letter, so the Hindi words without matras are taught here the
 * way the small English words are (tools/build/words.js), in two steps a
 * word:
 *
 *   "Look: न, ल."                    the letters drop out of the sky one
 *                                    after another, apart, each its own colour
 *   "Together they make नल — tap."   the same letters slide together until
 *                                    their top lines join into one word, and
 *                                    a real tap lands on the sand under it
 *
 * ## Every word is a thing
 *
 * The lessons used to have words a child cannot be shown: कल (yesterday), मन
 * (the mind), सरल (easy), चमक (a shine), मकसद (a purpose), नटखट (playful).
 * The beach's rule is a common word with a clear picture, so those six gave
 * way to फल, रस, बतख, शहद, दमकल and शरबत; and मकर, which is the sea-beast of
 * the zodiac, to मगर, the everyday word for a crocodile. The other nine
 * words, and their sentences, are the ones the lessons always had.
 *
 * ## Why the letters join here and do not in English
 *
 * C, A and T stand side by side with air between them. Hindi letters hang
 * from one line: न and ल are two letters, नल is one word because the line
 * runs through. So the joined letters stand exactly where the font would set
 * them, top lines touching, and they hold still. Left to bob and turn each on
 * its own, as the English ones do, the line would break at every join.
 *
 * `letter3d` draws one outline per character and does no shaping, which is
 * right for these words and only for these: none has a matra or a half
 * letter. A word that has one cannot be built this way.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (hin-ukg-do-akshar-s03.mp3), so adding or moving a step means recording
 * again from that step on, unless the sentence is one already recorded
 * (tools/build/carry-clips.js finds those).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

/** Noto's cap height, in em: what `letter3d` sizes its letters by. */
const CAP_HEIGHT = 0.714;

/** How high a Hindi letter's top line is over its foot, in em (Noto Sans Devanagari). */
const TOP_LINE = 0.622;

/**
 * The seven colours of the letters on the beach. A word takes them in turn
 * from where the word before it stopped, so no two letters side by side are
 * alike and no two words look the same.
 */
const COLOURS = ['#cf1414', '#1557d6', '#0f8a32', '#e25a00', '#7b2fbe', '#d6156f', '#00838a'];

/** The card a Hindi line is written on, the same pale yellow as everywhere. */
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

/**
 * Each letter of a joined word stands a hair behind the one before it. Their
 * top lines overlap where they meet, and two faces in one plane flicker.
 */
const BEHIND = 0.012;

/**
 * How long each kind of step is on show, in milliseconds. A "look" step has
 * to outlast its letters landing one beat apart, so it grows with the word;
 * a "together" step has the slide, the thing arriving and the longer sentence.
 */
const LENGTH = {
  'hin-ukg-do-akshar': { hello: 7000, look: 6000, together: 8000 },
  'hin-ukg-teen-akshar': { hello: 7000, look: 6500, together: 8000 },
  'hin-ukg-char-akshar': { hello: 7000, look: 7000, together: 8500 },
};

const LESSONS = {
  'hin-ukg-do-akshar': {
    next: 'hin-ukg-teen-akshar',
    hello: { en: 'Hello kids! Let us make small words with two letters.', hi: 'नमस्ते बच्चो! चलो, दो अक्षरों से छोटे शब्द बनाएँ।' },
    title: { number: '2', hindi: 'दो अक्षर के शब्द' },
    /** How tall the letters are, and the clear air between two standing apart. */
    letters: { tall: 2.0, apart: 1.5 },
    words: [
      { word: 'नल', look: { en: 'Look: न, ल.', hi: 'देखो — न और ल।' }, together: { en: 'Together they make नल — tap.', hi: 'मिलकर बनता है — नल। नल का मतलब tap।' }, thing: 'tap' },
      { word: 'फल', look: { en: 'Look: फ, ल.', hi: 'देखो — फ और ल।' }, together: { en: 'Together they make फल — fruit.', hi: 'मिलकर बनता है — फल। फल का मतलब fruit।' }, thing: 'fruit' },
      { word: 'घर', look: { en: 'Look: घ, र.', hi: 'देखो — घ और र।' }, together: { en: 'Together they make घर — house.', hi: 'मिलकर बनता है — घर। घर का मतलब house।' }, thing: 'house' },
      { word: 'जल', look: { en: 'Look: ज, ल.', hi: 'देखो — ज और ल।' }, together: { en: 'Together they make जल — water.', hi: 'मिलकर बनता है — जल। जल का मतलब water।' }, thing: 'water' },
      { word: 'रस', look: { en: 'Look: र, स.', hi: 'देखो — र और स।' }, together: { en: 'Together they make रस — juice.', hi: 'मिलकर बनता है — रस। रस का मतलब juice।' }, thing: 'juice' },
      { word: 'बस', look: { en: 'Look: ब, स.', hi: 'देखो — ब और स।' }, together: { en: 'Together they make बस — a bus.', hi: 'मिलकर बनता है — बस। बस का मतलब a bus।' }, thing: 'bus' },
    ],
    notes:
      'Hindi words of two letters, with no matra, on the letter beach. "Hello kids!" first, under a big 2. Then each word in two steps: its two letters drop out of the sky one after the other and stand apart ' +
      '("Look: न, ल."), then the same two slide together until their top lines join into the word, and the real thing arrives on the sand under it ("Together they make नल — tap"): ' +
      'a tap, a bowl of fruit, a house, a tub of water, a glass of juice, a bus. फल and रस stand where कल (yesterday) and मन (the mind) used to: a child cannot be shown yesterday. ' +
      'Runs on into the words of three letters. Words and layout both come from tools/build/akshar.js: change them there.',
  },

  'hin-ukg-teen-akshar': {
    next: 'hin-ukg-char-akshar',
    hello: { en: 'Hello kids! Let us make words with three letters.', hi: 'नमस्ते बच्चो! चलो, तीन अक्षरों से शब्द बनाएँ।' },
    title: { number: '3', hindi: 'तीन अक्षर के शब्द' },
    letters: { tall: 1.55, apart: 1.0 },
    words: [
      { word: 'कमल', look: { en: 'Look: क, म, ल.', hi: 'देखो — क और म और ल।' }, together: { en: 'Together they make कमल — a lotus.', hi: 'मिलकर बनता है — कमल। कमल का मतलब a lotus।' }, thing: 'lotus' },
      { word: 'नमक', look: { en: 'Look: न, म, क.', hi: 'देखो — न और म और क।' }, together: { en: 'Together they make नमक — salt.', hi: 'मिलकर बनता है — नमक। नमक का मतलब salt।' }, thing: 'salt' },
      { word: 'बतख', look: { en: 'Look: ब, त, ख.', hi: 'देखो — ब और त और ख।' }, together: { en: 'Together they make बतख — a duck.', hi: 'मिलकर बनता है — बतख। बतख का मतलब a duck।' }, thing: 'duck' },
      { word: 'मगर', look: { en: 'Look: म, ग, र.', hi: 'देखो — म और ग और र।' }, together: { en: 'Together they make मगर — a crocodile.', hi: 'मिलकर बनता है — मगर। मगर का मतलब a crocodile।' }, thing: 'crocodile' },
      { word: 'शहद', look: { en: 'Look: श, ह, द.', hi: 'देखो — श और ह और द।' }, together: { en: 'Together they make शहद — honey.', hi: 'मिलकर बनता है — शहद। शहद का मतलब honey।' }, thing: 'honey' },
      { word: 'भवन', look: { en: 'Look: भ, व, न.', hi: 'देखो — भ और व और न।' }, together: { en: 'Together they make भवन — a building.', hi: 'मिलकर बनता है — भवन। भवन का मतलब a building।' }, thing: 'building' },
    ],
    notes:
      'Hindi words of three letters, with no matra, on the letter beach. "Hello kids!" first, under a big 3. Then each word in two steps: its three letters drop out of the sky one after another and stand apart ' +
      '("Look: क, म, ल."), then the same three slide together until their top lines join into the word, and the real thing arrives on the sand under it: a lotus, a salt pot, a duck, a crocodile, a pot of honey, a building. ' +
      'बतख and शहद stand where सरल (easy) and चमक (a shine) used to, which cannot be shown; and मगर, the everyday word for a crocodile, where मकर was. ' +
      'Runs on into the words of four letters. Words and layout both come from tools/build/akshar.js: change them there.',
  },

  'hin-ukg-char-akshar': {
    hello: { en: 'Hello kids! Let us make words with four letters.', hi: 'नमस्ते बच्चो! चलो, चार अक्षरों से शब्द बनाएँ।' },
    title: { number: '4', hindi: 'चार अक्षर के शब्द' },
    letters: { tall: 1.25, apart: 0.75 },
    words: [
      { word: 'दमकल', look: { en: 'Look: द, म, क, ल.', hi: 'देखो — द और म और क और ल।' }, together: { en: 'Together they make दमकल — a fire engine.', hi: 'मिलकर बनता है — दमकल। दमकल का मतलब a fire engine।' }, thing: 'fireengine' },
      { word: 'बरगद', look: { en: 'Look: ब, र, ग, द.', hi: 'देखो — ब और र और ग और द।' }, together: { en: 'Together they make बरगद — a banyan tree.', hi: 'मिलकर बनता है — बरगद। बरगद का मतलब a banyan tree।' }, thing: 'banyan' },
      { word: 'शरबत', look: { en: 'Look: श, र, ब, त.', hi: 'देखो — श और र और ब और त।' }, together: { en: 'Together they make शरबत — a sweet drink.', hi: 'मिलकर बनता है — शरबत। शरबत का मतलब a sweet drink।' }, thing: 'sharbat' },
      { word: 'अजगर', look: { en: 'Look: अ, ज, ग, र.', hi: 'देखो — अ और ज और ग और र।' }, together: { en: 'Together they make अजगर — a python.', hi: 'मिलकर बनता है — अजगर। अजगर का मतलब a python।' }, thing: 'python' },
    ],
    notes:
      'Hindi words of four letters, with no matra, on the letter beach. "Hello kids!" first, under a big 4. Then each word in two steps: its four letters drop out of the sky one after another and stand apart ' +
      '("Look: ब, र, ग, द."), then the same four slide together until their top lines join into the word, and the real thing arrives on the sand under it: a fire engine, a banyan tree, a glass of rose sharbat, a python. ' +
      'दमकल and शरबत stand where मकसद (a purpose) and नटखट (playful) used to, which cannot be shown. ' +
      'Words and layout both come from tools/build/akshar.js: change them there.',
  },
};

/**
 * What each word names. A word has one thing, so it stands alone in the
 * middle under the word where the child cannot miss it. Small things are
 * shown big, as they are everywhere on the beach; a house, a bus and a tree
 * stand back on the hard sand by the water and are shown smaller than life,
 * or they would hide the sea and the word.
 */
const THINGS = {
  // A brass garden tap, lying as it would on a plumber's cloth: the spout to the child's left.
  tap: {
    model: 'realtap', position: '0.1 0 -3.2', scale: '4.6 4.6 4.6',
    arrive: { how: 'fall', from: 4.2 }, ring: 0.85,
    name: { en: 'Tap', hi: 'नल', mr: 'नळ', or: 'ପାଣି କଳ' },
  },
  fruit: {
    model: 'realfruitbowl', position: '0.1 0 -3.3', scale: '2.6 2.6 2.6',
    arrive: { how: 'fall', from: 4.2 }, ring: 0.8,
    name: { en: 'Fruit', hi: 'फल', mr: 'फळ', or: 'ଫଳ' },
  },
  house: {
    model: 'realthatchhouse', position: '0.3 0 -8.6', rotation: '0 -20 0', scale: '0.66 0.66 0.66',
    arrive: 'pop', ring: 2.6,
    name: { en: 'House', hi: 'घर', mr: 'घर', or: 'ଘର' },
  },
  // A tub with water to the brim: water has no shape of its own, so it is shown in the thing that holds it.
  water: {
    model: 'realwashtub', position: '0.1 0 -3.3', scale: '3 3 3',
    arrive: 'pop', ring: 0.95,
    name: { en: 'Water', hi: 'जल', mr: 'पाणी', or: 'ପାଣି' },
    with: [{
      id: 'waterTop', build: 'watertop', contact: false, castShadow: false,
      params: { radius: 0.66, color: '#3f9fe0', opacity: 0.95 },
      position: '0.1 0.6 -3.3',
      arrive: 'pop',
    }],
  },
  juice: {
    model: 'realjuicefull', position: '0.1 0 -3.2', scale: '7 7 7',
    arrive: { how: 'fall', from: 4.2 }, ring: 0.45,
    name: { en: 'Juice', hi: 'रस', mr: 'रस', or: 'ରସ' },
  },
  // As in the English word lesson: on the hard sand by the water, smaller than a real one.
  bus: {
    model: 'realbus', position: '0.4 0 -8.2', rotation: '0 62 0', scale: '0.75 0.75 0.75',
    arrive: { how: 'walk', side: 1, from: 12, duration: 4.5 }, ring: 2.7,
    name: { en: 'Bus', hi: 'बस', mr: 'बस', or: 'ବସ' },
  },

  lotus: {
    model: 'reallotus', position: '0.1 0 -3.3', scale: '2.7 2.7 2.7',
    arrive: 'pop', ring: 0.85,
    name: { en: 'Lotus', hi: 'कमल', mr: 'कमळ', or: 'ପଦ୍ମ' },
  },
  salt: {
    model: 'realsaltshaker', position: '0.1 0 -3.2', scale: '8 8 8',
    arrive: { how: 'fall', from: 4.2 }, ring: 0.45,
    name: { en: 'Salt', hi: 'नमक', mr: 'मीठ', or: 'ଲୁଣ' },
  },
  duck: {
    model: 'realduck', position: '0.1 0 -3.2', rotation: '0 55 0', scale: '2.3 2.3 2.3', clip: 'walk', sound: 'duck.mp3',
    arrive: { how: 'walk', side: -1, from: 6, duration: 4.5 }, ring: 0.6,
    name: { en: 'Duck', hi: 'बतख', mr: 'बदक', or: 'ବତକ' },
  },
  crocodile: {
    model: 'realalligator', position: '0.2 0 -4.6', rotation: '0 0 0', scale: '1 1 1',
    arrive: { how: 'walk', side: -1, from: 8, duration: 5 }, ring: 1.6,
    name: { en: 'Crocodile', hi: 'मगर', mr: 'मगर', or: 'କୁମ୍ଭୀର' },
  },
  honey: {
    model: 'realhoney', position: '0.1 0 -3.2', scale: '6 6 6',
    arrive: { how: 'fall', from: 4.2 }, ring: 0.6,
    name: { en: 'Honey', hi: 'शहद', mr: 'मध', or: 'ମହୁ' },
  },
  building: {
    model: 'realbrickshop', position: '0.3 0 -8.8', rotation: '0 -20 0', scale: '0.4 0.4 0.4',
    arrive: 'pop', ring: 2.4,
    name: { en: 'Building', hi: 'भवन', mr: 'इमारत', or: 'କୋଠା' },
  },

  fireengine: {
    model: 'realfiretruck', position: '0.4 0 -8.2', rotation: '0 62 0', scale: '0.72 0.72 0.72',
    arrive: { how: 'walk', side: 1, from: 12, duration: 4.5 }, ring: 2.6,
    name: { en: 'Fire engine', hi: 'दमकल', mr: 'अग्निशमन गाडी', or: 'ଦମକଳ ଗାଡ଼ି' },
  },
  banyan: {
    model: 'realbigjungletree', position: '0.2 0 -9', scale: '0.27 0.27 0.27',
    arrive: 'pop', ring: 1.3,
    name: { en: 'Banyan tree', hi: 'बरगद', mr: 'वडाचं झाड', or: 'ବର ଗଛ' },
  },
  sharbat: {
    model: 'realsharbat', position: '0.1 0 -3.2', scale: '7 7 7',
    arrive: { how: 'fall', from: 4.2 }, ring: 0.45,
    name: { en: 'Sharbat', hi: 'शरबत', mr: 'सरबत', or: 'ସରବତ' },
  },
  python: {
    model: 'realgreensnake', position: '0.1 0 -3.4', rotation: '0 20 0', scale: '3.4 3.4 3.4',
    arrive: { how: 'walk', side: -1, from: 6, duration: 5 }, ring: 0.95,
    name: { en: 'Python', hi: 'अजगर', mr: 'अजगर', or: 'ଅଜଗର' },
  },
};

/** As the alphabet lessons: the beach is the heaviest place, and a lesson places every word it will ever show. */
const BUDGET = {
  triangles: 285000,
  drawCalls: 150,
  why:
    'Every letter of every word is placed twice over (standing apart, and joined in the word), but a step shows the letters of one word and one thing; the checker counts them all at once. ' +
    'The beach itself is heavier than the other lands on purpose: modelled palms instead of cut-outs, because the cut-outs read as stickers in the headset.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

function glyphOf(char) {
  const glyph = font.glyphs[char];
  if (!glyph) throw new Error(`the letter font has no "${char}": a word with a matra or a half letter cannot be built this way`);
  return glyph;
}

/** The `height` a `letter3d` must be given for a Hindi letter to stand `tall` metres from foot to top line. */
const heightFor = (tall) => Math.round((tall * CAP_HEIGHT / TOP_LINE) * 100) / 100;

/** Metres for one font unit, for letters given `height`. */
const metres = (height) => height / CAP_HEIGHT / font.unitsPerEm;

/** Where the middle of each letter of `word` is when the letters stand `gap` metres clear of each other, the row centred. */
function apartRow(word, height, gap) {
  const widths = [...word].map((char) => (glyphOf(char).box[2] - glyphOf(char).box[0]) * metres(height));
  const all = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  if (all > SKY.widest) throw new Error(`${word} is ${all.toFixed(2)} m wide with ${gap} m between its letters; the palms leave ${SKY.widest}`);
  let left = -all / 2;
  return widths.map((w) => {
    const middle = left + w / 2;
    left += w + gap;
    return middle;
  });
}

/**
 * Where the middle of each letter is when the word is set as type is: each
 * letter begins where the one before it ends, which is what makes their top
 * lines one line. The word is centred.
 */
function joinedRow(word, height) {
  const unit = metres(height);
  let pen = 0;
  const middles = [];
  let right = 0;
  for (const char of word) {
    const { advance, box } = glyphOf(char);
    middles.push(pen + (box[0] + box[2]) / 2);
    right = pen + box[2];
    pen += advance;
  }
  const left = glyphOf([...word][0]).box[0];
  const centre = (left + right) / 2;
  return middles.map((middle) => (middle - centre) * unit);
}

/** One solid letter in the sky. */
const letter = (id, char, height, x, z, color, more) => ({
  id, build: 'letter3d',
  params: { char, height, depth: Math.round(height * THICK * 100) / 100, color, ...more },
  position: at(x, SKY.feet, z),
});

/**
 * The title for "Hello kids!": how many letters the words will have, as one
 * big number, and the lesson's name in Hindi on a card under it. The name
 * cannot be solid letters: "अक्षर" has a half letter in it.
 */
function title(spec) {
  return [
    {
      id: 'titleNumber', build: 'letter3d',
      params: { char: spec.number, height: 2.3, depth: 0.32, color: COLOURS[1] },
      position: at(0, SKY.feet + 0.5, SKY.z),
    },
    {
      id: 'titleHindi', build: 'glyph', contact: false, castShadow: false,
      params: { char: spec.hindi, height: 1.2, card: CARD },
      position: at(0, SKY.feet - 1.1, SKY.z + 0.2),
      arrive: 'pop',
    },
  ];
}

let turn = 0; // which of the seven colours the next letter takes

for (const [id, spec] of Object.entries(LESSONS)) {
  const file = lessonFile(id);
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const { steps, add: step } = stepsFor(id, tables, old);
  const objects = [];
  const ids = (placed) => placed.map((one) => one.id);

  // "Hello kids!": the title alone in the sky.
  const heading = title(spec.title);
  objects.push(...heading);
  step(spec.hello, LENGTH[id].hello, { show: ids(heading) });

  const height = heightFor(spec.letters.tall);
  turn = 0;

  spec.words.forEach((entry, n) => {
    const key = `w${n + 1}`;
    const chars = [...entry.word];
    const standing = apartRow(entry.word, height, spec.letters.apart);
    const inWord = joinedRow(entry.word, height);
    const colours = chars.map(() => COLOURS[turn++ % COLOURS.length]);

    // The letters apart: each drops out of the sky when its turn comes.
    const loose = chars.map((char, i) => letter(`${key}l${i + 1}`, char, height, standing[i], SKY.z, colours[i], { wait: Math.round(i * BEAT * 10) / 10 }));
    // The same letters as the word: each starts where it stood and slides to its place, and then holds still.
    const word = chars.map((char, i) => letter(`${key}j${i + 1}`, char, height, inWord[i], SKY.z - i * BEHIND, colours[i], {
      drop: 0, slide: Math.round((standing[i] - inWord[i]) * 100) / 100, float: false,
    }));
    objects.push(...loose, ...word);

    step(entry.look, LENGTH[id].look, { show: ids(loose) });

    // The thing the word names arrives under it, and is the one named.
    const { with: withIt = [], ...what } = THINGS[entry.thing];
    if (what.model && !library[what.model]) throw new Error(`${what.model} is not in the library`);
    const thing = { id: entry.thing, ...what };
    objects.push(thing, ...withIt);
    step(entry.together, LENGTH[id].together, { show: ids([...word, thing, ...withIt]), highlight: thing.id });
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
