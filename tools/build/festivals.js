#!/usr/bin/env node
/**
 * Lay the festivals lesson out as a little play on a plain page.
 *
 *   node tools/build/festivals.js     writes app/stages/utsavmanch.json and
 *                                     app/lessons/evs-nur-festivals.json
 *
 * A year of festivals in one family: a sister and her little brother on one
 * low stand close to the child. Every festival has its own colour of page and
 * one small hand-made set, and what the voice says is what the two of them
 * do (app/src/builders/utsavnatak.js):
 *
 *   1 hello     a cream page, strings of marigolds, petals falling; they wave
 *   2 Diwali    an indigo night; five clay diyas lit one by one, the glow grows
 *   3 rangoli   the same night; a rangoli draws itself, petal by petal, on a
 *               slab of the courtyard floor tipped up to face the child
 *   4 kites     a sky-blue page; two big kites climb on their strings and tug
 *   5 Holi      a white page that gets coloured: gulal thrown, clouds of
 *               colour, colour on their white kurtas and each other's cheeks
 *   6 the tree  a pine-green page with snow; baubles, lights, then the star
 *   7 gifts     the same page; each gives the other a wrapped box
 *   8 Eid       a dusk page; the new moon rises over a dome and a minaret,
 *               they point to it, then hug
 *   9 at home?  the cream page; a diya, a kite, a plate of colours, a tree and
 *               a moon in an arc, each lighting in turn
 *
 * Each step has one name over it, in solid letters with its Hindi on a card.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), and are
 * what the lesson has always said, in the same order, so the clips recorded
 * for them (evs-nur-festivals-s01.mp3 …) still belong to them. Marathi and
 * Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-festivals';
const STAGE = 'utsavmanch';

const font = await loadFont();
const tables = await loadTables();
const r3 = (n) => Math.round(n * 1000) / 1000;

/**
 * The stand: its top is 0.5 m up, its middle 2.3 m in front of the child.
 * From a child's eye at 1.25 m the feet on it are then just above the bar of
 * words a teacher's flat screen has along its bottom, and the two ends of the
 * widest set (the row of diyas) are 33 degrees to either side.
 */
const STAND = { x: 0, y: 0.5, z: -2.3, wide: 1.8, deep: 0.7 };

/**
 * A name: solid letters that stand still, and the Hindi on a pale card under
 * them with a clear gap. Its foot is 1.95 m up and it is 0.42 m behind the
 * middle of the stand, so the top of the letters is 24 degrees above the
 * child's eyes and nothing on the stand stands in front of it. A long word is
 * made as tall as fits in `widest`.
 */
const NAME = { letters: 0.26, card: 0.2, gap: 0.07, foot: 1.95, z: STAND.z - 0.42, widest: 2.35 };
const CARD = '#fffdf3';

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

/** A part to play that only waits, then pops up: a name comes when the voice says it. */
const popAt = (spot, t) => ({
  exact: true,
  path: [
    { t: 0, at: spot, size: 0.001 },
    { t: Math.max(0.05, t), at: spot, size: 0.001 },
    { t: t + 0.22, at: spot, size: 1.1 },
    { t: t + 0.4, at: spot, size: 1, stop: true },
  ],
});

/**
 * A name over a step: `words` in solid letters (two words stand side by side
 * with a gap of a little over half a letter, as the solid letters have no
 * space), the Hindi on its card under them. Centred on `x`.
 */
function named(key, { words, hindi, color, x = 0, widest = NAME.widest, comes = 0.4 }) {
  const GAP = 0.6;
  const all = words.reduce((sum, w) => sum + wide(w), 0) + GAP * (words.length - 1);
  const height = Math.min(NAME.letters, Math.floor((widest / all) * 100) / 100);
  const y = NAME.foot + NAME.card + NAME.gap;
  const made = [];
  let left = x - (all * height) / 2;
  words.forEach((word, i) => {
    const mid = r3(left + (wide(word) * height) / 2);
    made.push({
      id: `word${key}${words.length > 1 ? 'AB'[i] : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height, depth: r3(height * 0.14), drop: 0, color, float: false, shadow: false, spacing: SPACING },
      position: at(mid, y, NAME.z),
      perform: popAt([mid, r3(y), r3(NAME.z)], comes),
    });
    left += (wide(word) + GAP) * height;
  });
  made.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: NAME.card, card: CARD },
    position: at(x, NAME.foot, NAME.z),
    perform: popAt([r3(x), r3(NAME.foot), r3(NAME.z)], comes + 0.25),
  });
  return made;
}

/**
 * The nine steps: the act the play gives it, what is said, and the name over
 * it. A name on a dark page is in a pale colour. The tree and the moon are
 * tall and stand to the right, so their names are over the children on the
 * left; every other name is in the middle.
 */
const STEPS = [
  {
    key: 'Hello', act: 'hello', length: 6500,
    say: { en: 'Hello kids! Today we will learn about festivals.', hi: 'नमस्ते बच्चो! आज हम त्योहारों के बारे में सीखेंगे।' },
    name: { words: ['FESTIVALS'], hindi: 'त्योहार', color: '#e5502a', comes: 0.5 },
  },
  {
    key: 'Diwali', act: 'diwali', length: 8000,
    say: { en: 'Diwali is the festival of lights. We light diyas.', hi: 'दिवाली रोशनी का त्योहार है। हम दीये जलाते हैं।' },
    name: { words: ['DIWALI'], hindi: 'दिवाली', color: '#ffc93c', comes: 0.3 },
  },
  {
    key: 'Rangoli', act: 'rangoli', length: 8000,
    say: { en: 'And we make a rangoli on the floor.', hi: 'और आँगन में रंगोली बनाते हैं।' },
    name: { words: ['RANGOLI'], hindi: 'रंगोली', color: '#ff8fc0', comes: 0.9 },
  },
  {
    key: 'Kite', act: 'kite', length: 8000,
    say: { en: 'On Makar Sankranti we fly kites.', hi: 'मकर संक्रांति पर हम पतंग उड़ाते हैं।' },
    name: { words: ['KITE'], hindi: 'पतंग', color: '#e8452c', comes: 1.5 },
  },
  {
    key: 'Holi', act: 'holi', length: 8500,
    say: { en: 'Holi is the festival of colours. We put gulal on one another.', hi: 'होली रंगों का त्योहार है। हम एक-दूसरे को गुलाल लगाते हैं।' },
    name: { words: ['HOLI'], hindi: 'होली', color: '#e6337f', comes: 0.3 },
  },
  {
    key: 'Christmas', act: 'tree', length: 8000,
    say: { en: 'At Christmas we decorate a Christmas tree…', hi: 'क्रिसमस पर हम क्रिसमस ट्री सजाते हैं…' },
    name: { words: ['CHRISTMAS'], hindi: 'क्रिसमस', color: '#ffd95a', x: -0.46, widest: 1.75, comes: 0.4 },
  },
  {
    key: 'Gift', act: 'gifts', length: 7500,
    say: { en: '…and we give each other gifts.', hi: '…और एक-दूसरे को उपहार देते हैं।' },
    name: { words: ['GIFT'], hindi: 'उपहार', color: '#ff9c9c', x: -0.46, comes: 0.9 },
  },
  {
    key: 'Eid', act: 'eid', length: 8000,
    say: { en: 'At Eid we look for the moon, and we wish everyone Eid Mubarak.', hi: 'ईद पर हम चाँद देखते हैं, और सबको गले लगाकर ईद मुबारक कहते हैं।' },
    name: { words: ['EID'], hindi: 'ईद', color: '#ffe9a8', x: -0.5, comes: 0.5 },
  },
  {
    key: 'Ask', act: 'ask', length: 8000,
    say: { en: 'Which festivals do you celebrate at your home?', hi: 'तुम्हारे घर में कौन-सा त्योहार मनाते हैं?' },
  },
];

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the festivals are played on: one colour all round, overhead and underfoot, and nothing in it. The lesson stands one low oval stand in front of the child, with a sister and her brother on it, ' +
    'and paints the page a new colour for every festival (an indigo night for Diwali, sky blue for the kites, white for Holi, pine green for Christmas, dusk for Eid). ' +
    'Drawn by app/src/builders/studio.js; the play is app/src/builders/utsavnatak.js. WRITTEN BY tools/build/festivals.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff4e2', intensity: 1.25, _comment: 'To the child\'s left, in front of the stand and above it: both faces are in the light, and each body throws a short shadow back and to the right across the top of the stand.' },
  light: { sky: '#fffaf0', ground: '#f6e2c0', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#ffedcc', shade: '#9a6a3a', strength: 0 } },
  ],
};

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'utsavPlay', build: 'utsavnatak', contact: false,
  params: { acts: STEPS.map((s) => s.act).join(' '), stand: STAND.y, wide: STAND.wide, deep: STAND.deep },
  position: at(STAND.x, STAND.y, STAND.z),
};
const objects = [play];

for (const s of STEPS) {
  const name = s.name ? named(s.key, s.name) : [];
  objects.push(...name);
  step(s.say, s.length, { show: [play.id, ...name.map((o) => o.id)] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'A year of festivals as a little play on a plain page (app/src/builders/utsavnatak.js): a sister and her brother on one low stand close to the child, and for every festival its own colour of page and one small hand-made set. ' +
    'Hello under strings of marigolds; Diwali on an indigo night, five diyas lit one by one; a rangoli that draws itself petal by petal on a slab of floor tipped up to face the child; two kites climbing on a sky-blue page; ' +
    'Holi on a white page that takes the colours, gulal on their white kurtas and on each other\'s cheeks; a Christmas tree that gets its baubles, its lights and its star on a pine-green page, and a box given each to the other; ' +
    'the new moon of Eid rising over a dome and a minaret at dusk, and a hug; and last a diya, a kite, a plate of colours, a tree and a moon in an arc, each lighting in turn, for "which do you celebrate at home?". ' +
    'One name over each step, in solid letters with its Hindi on a card. The words are what the lesson has always said, so the clips are the old ones. ' +
    'Words and layout come from tools/build/festivals.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
