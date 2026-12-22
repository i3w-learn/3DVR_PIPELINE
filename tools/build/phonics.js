#!/usr/bin/env node
/**
 * Lay the letter-sounds lesson out on the letter beach.
 *
 *   node tools/build/phonics.js     rewrites app/lessons/eng-ukg-phonics.json
 *
 * The beach is where letters live (app/stages/beach.json), and this lesson is
 * about nothing but letters: what each of the twenty-six says. So it is the
 * alphabet lessons with the animals and the fruit left out:
 *
 *   "Hello kids! Let us learn the sounds of the letters."   the title
 *   "Now look at these letters."     four or five capitals drop into a row,
 *                                    one after another, each its own colour
 *   "A says “a”. Say it with me."    that letter alone, as big as the sky
 *                                    allows, capital and small side by side
 *
 * One letter is on show when its sound is said, and nothing else: no thing on
 * the sand to look at instead. The colours are the alphabet lessons' own, so
 * the red A a child met there is the red A that says "a" here.
 *
 * ## Every old sentence is kept
 *
 * The lesson had six "Now look at these letters." and twenty-six sounds, and
 * has them still, word for word, so their recorded clips carry over
 * (tools/build/carry-clips.js). Only the hello is new. The old groups were
 * five letters, five times, and then Z alone under "these letters"; the six
 * groups here are four, four, four, four, five and five, so the sentence is
 * true every time it is said.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (eng-ukg-phonics-s03.mp3), so adding or moving a step means recording again
 * from that step on, unless the sentence is one already recorded.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-phonics';

/** Noto's cap height, in em: what `letter3d` sizes its letters by. */
const CAP_HEIGHT = 0.714;

/** The seven colours of the letters on the beach, in the alphabet's order: A red, B blue, … H red again. */
const COLOURS = ['#cf1414', '#1557d6', '#0f8a32', '#e25a00', '#7b2fbe', '#d6156f', '#00838a'];
const colourOf = (letter) => COLOURS[(letter.charCodeAt(0) - 65) % COLOURS.length];

/** The card a Hindi line is written on. */
const CARD = '#fff3b0';

/**
 * Where the letters hang, as the alphabet's do: their feet three metres up,
 * nearly seven metres out over the sand. `widest` is the room between the two
 * near palms at that distance; nothing may be wider.
 */
const SKY = { feet: 3.0, z: -6.8, widest: 8.2 };

/** The one letter whose sound is being said: as tall and as thick as in the alphabet lessons. */
const BIG = { height: 3, depth: 0.4, gap: 0.9 };

/**
 * The row of capitals a group opens with, half a second apart: as tall as
 * `most`, or as tall as lets the row fit in `room` metres (V W X Y Z is the
 * wide one). Smaller than the one letter that follows, which is the point.
 */
const ROW = { most: 1.7, room: 7.6, thick: 0.14, gap: 0.45, beat: 0.5 };

/** How long each kind of step is on show, in milliseconds: the old lesson's own lengths. */
const LENGTH = { hello: 7000, group: 5500, sound: 6000 };

/** What each letter says, as the old lesson wrote it. */
const SOUNDS = {
  A: 'a', B: 'buh', C: 'kuh', D: 'duh', E: 'eh', F: 'fuh', G: 'guh', H: 'huh', I: 'ih', J: 'juh', K: 'kuh', L: 'luh', M: 'muh',
  N: 'nuh', O: 'oh', P: 'puh', Q: 'kwuh', R: 'ruh', S: 'sss', T: 'tuh', U: 'uh', V: 'vuh', W: 'wuh', X: 'ks', Y: 'yuh', Z: 'zuh',
};

/** Six groups, because the old lesson says "Now look at these letters." six times. */
const GROUPS = ['ABCD', 'EFGH', 'IJKL', 'MNOP', 'QRSTU', 'VWXYZ'];

const HELLO = { en: 'Hello kids! Let us learn the sounds of the letters.', hi: 'नमस्ते बच्चो! चलो, अक्षरों की ध्वनियाँ सीखें।' };
const GROUP = { en: 'Now look at these letters.', hi: 'अब ये अक्षर देखो।' };
const sound = (letter) => ({ en: `${letter} says “${SOUNDS[letter]}”. Say it with me.`, hi: `${letter} की ध्वनि — ${SOUNDS[letter]}।` });

const TITLE = { words: ['LETTER', 'SOUNDS'], hindi: 'अक्षरों की ध्वनियाँ' };

/**
 * Letters only, so this is the lightest lesson on the beach; but there are
 * seventy-eight of them (a row capital, a big capital and a big small letter
 * for each of twenty-six) and the checker counts them all at once.
 */
const BUDGET = {
  triangles: 285000,
  drawCalls: 150,
  why:
    'Every letter is placed three times over (in its row, and big as a capital and as a small letter), but a step shows one row or one pair; the checker counts all seventy-eight at once. ' +
    'The beach itself is heavier than the other lands on purpose: modelled palms instead of cut-outs, because the cut-outs read as stickers in the headset.',
};

const font = await loadFont();
const tables = await loadTables();

/** Metres for one font unit, for letters given `height`. */
const metres = (height) => height / CAP_HEIGHT / font.unitsPerEm;
const widthOf = (char, height) => (font.glyphs[char].box[2] - font.glyphs[char].box[0]) * metres(height);

/** Where the middle of each of `chars` is when they stand `gap` metres clear of each other, the row centred. */
function rowOf(chars, height, gap) {
  const widths = chars.map((char) => widthOf(char, height));
  const all = widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
  if (all > SKY.widest) throw new Error(`${chars.join(' ')} is ${all.toFixed(2)} m wide; the palms leave ${SKY.widest}`);
  let left = -all / 2;
  return widths.map((w) => {
    const middle = left + w / 2;
    left += w + gap;
    return Math.round(middle * 100) / 100;
  });
}

/** The title for "Hello kids!": its two words one over the other, and the Hindi on a card under them. */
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
      params: { char: spec.hindi, height: 0.9, card: CARD },
      position: at(0, SKY.feet - 1.15, SKY.z + 0.2),
      arrive: 'pop',
    },
  ];
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
const ids = (placed) => placed.map((one) => one.id);

// "Hello kids!": the title alone in the sky.
const heading = title(TITLE);
objects.push(...heading);
step(HELLO, LENGTH.hello, { show: ids(heading) });

for (const group of GROUPS) {
  const letters = [...group];

  // The group's capitals in a row, each dropping in when its turn comes.
  const perMetre = letters.reduce((sum, letter) => sum + widthOf(letter, 1), 0);
  const height = Math.min(ROW.most, Math.floor(((ROW.room - ROW.gap * (letters.length - 1)) / perMetre) * 100) / 100);
  const places = rowOf(letters, height, ROW.gap);
  const row = letters.map((letter, i) => ({
    id: `row${letter}`, build: 'letter3d',
    params: { char: letter, height, depth: Math.round(height * ROW.thick * 100) / 100, color: colourOf(letter), wait: Math.round(i * ROW.beat * 10) / 10 },
    position: at(places[i], SKY.feet + 0.4, SKY.z),
  }));
  objects.push(...row);
  step(GROUP, LENGTH.group, { show: ids(row) });

  // Then each letter alone: capital and small side by side, and its sound.
  for (const letter of letters) {
    const small = letter.toLowerCase();
    const [left, right] = rowOf([letter, small], BIG.height, BIG.gap);
    const pair = [
      { id: `letter${letter}`, build: 'letter3d', params: { char: letter, height: BIG.height, depth: BIG.depth, color: colourOf(letter) }, position: at(left, SKY.feet, SKY.z) },
      { id: `small${letter}`, build: 'letter3d', params: { char: small, height: BIG.height, depth: BIG.depth, color: colourOf(letter), wait: 0.4 }, position: at(right, SKY.feet, SKY.z) },
    ];
    objects.push(...pair);
    step(sound(letter), LENGTH.sound, { show: ids(pair), highlight: pair[0].id });
  }
}

const lesson = {
  id: old.id,
  template: 'match',
  stage: 'beach',
  // As on the rest of the beach: no line is drawn between a pair. The letters are the biggest thing in the sky.
  link: false,
  notes:
    'What each of the twenty-six letters says, on the letter beach. "Hello kids!" first, under the title. Then six groups (A–D, E–H, I–L, M–P, Q–U, V–Z): ' +
    'the group\'s capitals drop into a row one after another ("Now look at these letters."), and then each letter stands alone in the sky, capital and small side by side in its alphabet colour, while its sound is said ' +
    '("A says “a”. Say it with me."). Letters only: nothing arrives on the sand, so there is one thing to look at when a sound is said. ' +
    'Every old sentence is kept word for word; only the hello is new. Words and layout both come from tools/build/phonics.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
