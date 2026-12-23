#!/usr/bin/env node
/**
 * Lay the words of two letters out on the letter beach.
 *
 *   node tools/build/words.js     rewrites app/lessons/eng-lkg-two-letter-words.json
 *
 * NOTE: neither word lesson is laid out here any more, and running this
 * writes nothing. Both are taught with letter blocks on a plain page with a
 * stand close to the child: tools/build/twoletters.js writes the words of two
 * letters and tools/build/threeletters.js the words of three. This file is
 * kept as the record of how the letter beach laid a word out; to put a word
 * lesson back on the beach, give it an entry in LESSONS below.
 *
 * The beach is where letters live (app/stages/beach.json, and the five
 * alphabet lessons eng-nur-letters-*): a letter the size of a door hangs in
 * the sky and the things it stands for arrive on the sand. A word is the next
 * step from a letter, so it is taught in the same place with the same
 * letters, each in the colour it has in the alphabet.
 *
 * A word takes two steps, and both keep the sentence they always had:
 *
 *   "Look: I and N."                   the letters drop out of the sky one
 *                                      after the other, apart
 *   "Together they spell IN — in."     the same letters slide together into
 *                                      the word
 *
 * A word of two letters (IN, ON, UP, GO, NO, WE) is not a thing that can walk
 * up, so its meaning comes on a card under the word.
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
import { ROOT, lessonFile } from '../lib/paths.js';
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
  // None now. See the note at the top of this file.
};

/** As the alphabet lessons: the beach is the heaviest place, and a lesson places every word it will ever show. */
const BUDGET = {
  triangles: 285000,
  drawCalls: 150,
  why:
    'Every letter of six words is placed twice over (standing apart, and joined in the word), but a step shows the two or three letters of one word and at most one thing; the checker counts them all at once. ' +
    'The beach itself is heavier than the other lands on purpose: modelled palms instead of cut-outs, because the cut-outs read as stickers in the headset.',
};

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

    // A word of two letters names no thing: what it means, on a card under it. The two letters glow as the word is read.
    const means = {
      id: `${key}means`, build: 'glyph', contact: false, castShadow: false,
      params: { char: entry.means, height: 0.78, card: CARD },
      position: at(0, SKY.feet - 1.15, SKY.z + 0.2),
      arrive: 'pop',
    };
    objects.push(means);
    step(entry.together, spec.length.together, { show: ids([...word, means]), highlight: word[0].id, partner: word[1].id });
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
