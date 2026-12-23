#!/usr/bin/env node
/**
 * Lay the patterns lesson out: a guessing game on one long low shelf.
 *
 *   node tools/build/patterns.js     rewrites app/stages/patternpage.json
 *                                    and app/lessons/math-nur-patterns.json
 *
 * One plain page, one shelf close to the child with a clear place for every
 * thing, and one built smiling girl at its left end who guesses. Each pattern
 * is played in three beats: the things hop onto their places as they are
 * named; "What comes next?" and the empty place glows under a big question
 * mark while the girl thinks; and the right thing drops in, she cheers, and
 * the whole row hops in rhythm.
 *
 *   colour       red ball, blue ball (AB)
 *   size         big pot, small pot (AB): the same pot, one twice the other
 *   fruit        apple, banana (AB)
 *   flowers      orange, red, red (ABB): one flower in two colours, in threes
 *   toys         teddy, car, duck (ABC), in threes
 *   growing      stairs of one, two, three, four blocks: then five
 *   everywhere   a marigold garland, orange and yellow, and two beads to make one's own
 *
 * It was a stall in a village haat, where the things on the table were a
 * tenth of the picture among houses, stalls and carts. That stage
 * (app/stages/haat.json) is left as it was, and nothing writes it now.
 *
 * All that moves is drawn by app/src/builders/patternplay.js, and WHEN each
 * thing comes, in each of the four languages, is in its `TIMES`.
 *
 * The sheet asked for: Nursery Maths "Simple patterns", LKG Maths "Patterns",
 * UKG Maths "Patterns".
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-nur-patterns';
const STAGE = 'patternpage';
const r3 = (v) => Number(v.toFixed(3));

const font = await loadFont();
const tables = await loadTables();

/** The shelf: its top is low, so that all of it stands above the teacher's two-line bar. */
const SHELF = { top: 0.62, z: -2.2 };

/**
 * The name over a step: solid letters, one height all through the lesson, and
 * its Hindi under it, on plain page above everything that stands on the shelf.
 * It hangs over the middle of the row, not over the girl.
 */
const NAME = { x: 0.2, z: -2.62, foot: 2.34, letters: 0.25, widest: 2.9, hindi: 1.98, card: 0.32 };
const GAP = 0.6;
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

/** A part to play that only waits, then pops up. */
const popAt = (spot, t) => ({
  exact: true,
  path: [
    { t: 0, at: spot, size: 0.001 },
    { t: Math.max(0.05, t), at: spot, size: 0.001 },
    { t: t + 0.22, at: spot, size: 1.1 },
    { t: t + 0.4, at: spot, size: 1, stop: true },
  ],
});

function named(key, words, hindi, comes = 0.1) {
  const all = words.reduce((sum, [w]) => sum + wide(w), 0) + GAP * (words.length - 1);
  const height = Math.min(NAME.letters, Math.floor((NAME.widest / all) * 100) / 100);
  let left = NAME.x - (all * height) / 2;
  const made = words.map(([word, color], i) => {
    const mid = r3(left + (wide(word) * height) / 2);
    left += (wide(word) + GAP) * height;
    return {
      id: `word${key}${words.length > 1 ? i + 1 : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height, depth: r3(height * 0.14), drop: 0, color, float: false, shadow: false, halo: 0, spacing: SPACING },
      position: at(mid, NAME.foot, NAME.z),
      perform: popAt([mid, NAME.foot, NAME.z], comes),
    };
  });
  made.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: NAME.card, ink: '#2b2433', bare: true },
    position: at(NAME.x, NAME.hindi, NAME.z),
    perform: popAt([NAME.x, NAME.hindi, NAME.z], comes + 0.15),
  });
  return made;
}

/** The eight steps, in the order `ACTS` of patternplay.js plays them. */
const STEPS = [
  {
    key: 'Title', words: [['PATTERNS', '#7b2fb5']], hindi: 'पैटर्न', length: 8500, comes: 0.5,
    say: { en: 'Hello kids! Today we will learn patterns. A pattern goes on again and again.', hi: 'नमस्ते बच्चो! आज हम पैटर्न सीखेंगे। पैटर्न बार-बार दोहराया जाता है।' },
  },
  {
    key: 'Colour', words: [['RED', '#dd2a22'], ['BLUE', '#1c5fd0']], hindi: 'लाल नीला', length: 11000,
    say: { en: 'Red ball, blue ball, red ball, blue ball, red ball. What comes next? A blue ball!', hi: 'लाल गेंद, नीली गेंद, लाल गेंद, नीली गेंद, लाल गेंद। आगे क्या आएगा? नीली गेंद!' },
  },
  {
    key: 'Size', words: [['BIG', '#b8481c'], ['SMALL', '#b8481c']], hindi: 'बड़ा छोटा', length: 11500,
    say: { en: 'Big pot, small pot, big pot, small pot, big pot. What comes next? A small pot!', hi: 'बड़ा गमला, छोटा गमला, बड़ा गमला, छोटा गमला, बड़ा गमला। आगे क्या आएगा? छोटा गमला!' },
  },
  {
    key: 'Fruit', words: [['APPLE', '#d6282b'], ['BANANA', '#b87900']], hindi: 'सेब केला', length: 11000,
    say: { en: 'Apple, banana, apple, banana, apple. What comes next? A banana!', hi: 'सेब, केला, सेब, केला, सेब। आगे क्या आएगा? केला!' },
  },
  {
    key: 'Flowers', words: [['FLOWERS', '#c2185b']], hindi: 'फूल', length: 11000,
    say: { en: 'Orange, red, red. Orange, red. What comes next? Another red flower!', hi: 'नारंगी, लाल, लाल। नारंगी, लाल। आगे क्या आएगा? एक और लाल फूल!' },
  },
  {
    key: 'Toys', words: [['TOYS', '#00756b']], hindi: 'खिलौने', length: 11000,
    say: { en: 'Teddy, car, duck. Teddy, car. What comes next? The duck!', hi: 'टेडी, गाड़ी, बत्तख। टेडी, गाड़ी। आगे क्या आएगा? बत्तख!' },
  },
  {
    key: 'Grow', words: [['GROWING', '#6a3d9a']], hindi: 'बढ़ता पैटर्न', length: 12000,
    say: { en: 'One block, two blocks, three blocks, four blocks. What comes next? Five blocks! This pattern grows.', hi: 'एक ब्लॉक, दो ब्लॉक, तीन ब्लॉक, चार ब्लॉक। आगे क्या आएगा? पाँच ब्लॉक! यह पैटर्न बढ़ता जाता है।' },
  },
  {
    key: 'Title', length: 12000,
    say: { en: 'Patterns are everywhere! This garland goes orange, yellow, orange, yellow. Can you make a pattern?', hi: 'पैटर्न हर जगह हैं! इस माला में नारंगी, पीला, नारंगी, पीला आता है। क्या तुम भी एक पैटर्न बना सकते हो?' },
  },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the patterns lesson is played on: one calm colour all round, overhead and underfoot, and nothing in it. The lesson stands one long low shelf on it with a row of things and a girl who guesses. ' +
    'Drawn by app/src/builders/studio.js; the play is app/src/builders/patternplay.js. WRITTEN BY tools/build/patterns.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.28, _comment: 'Low: it is kept for a little shine on the balls and the apple; a bright sky washes the colours out.' },
  sun: { position: '-3.5 8 6.5', color: '#fff6e8', intensity: 1.0, _comment: 'In front of the shelf, above it and a little to the left: every thing is lit on the side the child sees, and its short shadow falls back and to the right.' },
  light: { sky: '#fffdf6', ground: '#f2e6d2', intensity: 0.5 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.2', contact: 0.3, contactLift: 0.012, _comment: 'A small box round the shelf, so the shadows are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#d3eef2', shade: '#3f6f7a', strength: 0.12 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'patternPlay', build: 'patternplay', contact: false,
  params: { top: SHELF.top },
  position: at(0, SHELF.top, SHELF.z),
};
const objects = [play];
const signs = {};
for (const s of STEPS) {
  if (!signs[s.key]) {
    signs[s.key] = named(s.key, s.words, s.hindi, s.comes);
    objects.push(...signs[s.key]);
  }
  step(s.say, s.length, { show: [play.id, ...signs[s.key].map((o) => o.id)] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Patterns as a guessing game on a plain page (app/src/builders/patternplay.js): one long low shelf close to the child, a clear place on it for every thing, and one built smiling girl at its left end who guesses. ' +
    'First she rolls a line of red and blue balls along the shelf, again and again. Then five patterns, each in three beats: the things hop onto their places as they are named; the empty place glows under a big question mark while she thinks; the right thing drops in, she cheers, and the row hops in rhythm. ' +
    'They are red ball / blue ball; big pot / small pot, one twice the other; apple / banana; orange / red / red flowers and teddy / car / duck, each set out in threes so that the missing one is plain. ' +
    'Then a pattern that grows: stairs of one, two, three, four blocks, each built block by block, and five; a light climbs them. Last a marigold garland, its flowers lighting orange, yellow, orange, yellow as they are named, and she holds up two beads: can you make a pattern? ' +
    'Covers the sheet\'s Nursery Maths "Simple patterns", LKG Maths "Patterns" and UKG Maths "Patterns". ' +
    'When each thing comes, in each language, is in `TIMES` of patternplay.js; the words and the layout come from tools/build/patterns.js: change them there. The words are what the lesson has always said, so the clips are the old ones.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
