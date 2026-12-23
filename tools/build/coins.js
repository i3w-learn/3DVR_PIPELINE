#!/usr/bin/env node
/**
 * Lay the Indian money lesson out on one plain page.
 *
 *   node tools/build/coins.js     rewrites app/stages/paisadukaan.json
 *                                 and app/lessons/math-lkg-indian-coins.json
 *
 * It begins and ends at a small hand-made shop with a smiling shopkeeper; in
 * between, the shop slides away and the four coins and the four notes are
 * shown, all together and then each alone and big. Last a girl buys a
 * lollipop: the five rupee coin goes from her hand to his, and the lollipop
 * from his to hers.
 *
 * The play is app/src/builders/paisaplay.js (people: paisa-folk.js). Where
 * things are, how big, which words hang and the second each is said at in
 * each language are app/src/builders/paisa-plan.js, which this tool reads
 * too. The coins and notes themselves are drawn by tools/build/rupees.js.
 *
 * What is spoken is written HERE, in English and Hindi (`SAY`); Marathi and
 * Odia come from raw/translations/. Every line is the line that was recorded,
 * word for word, and no step is shorter than it was. A clip is named after
 * its step, so adding or moving a step means recording again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, COLOURS as INK, PLACE, SIGNS } from '../../app/src/builders/paisa-plan.js';
import { letterHeight, loadFont, loadTables, SPACING, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-indian-coins';
const STAGE = 'paisadukaan';

/** What is said on each step, by the names of paisa-plan.js's ACTS. */
const SAY = {
  hello: { en: 'Hello kids! This is a shop. Today we will learn about our money.', hi: 'नमस्ते बच्चो! यह एक दुकान है। आज हम अपने पैसों के बारे में सीखेंगे।' },
  coins: { en: 'These are coins. Coins are round and made of metal.', hi: 'ये सिक्के हैं। सिक्के गोल होते हैं और धातु के बने होते हैं।' },
  notes: { en: 'These are notes. Notes are made of paper.', hi: 'ये नोट हैं। नोट काग़ज़ के बने होते हैं।' },
  price: { en: 'Let us buy a lollipop. It costs five rupees.', hi: 'चलो, एक लॉलीपॉप ख़रीदते हैं। इसका दाम पाँच रुपये है।' },
  pay: { en: 'We give the shopkeeper a five rupee coin.', hi: 'हम दुकानदार को पाँच रुपये का सिक्का देते हैं।' },
  thanks: { en: 'The shopkeeper gives us the lollipop. Thank you!', hi: 'दुकानदार हमें लॉलीपॉप देता है। धन्यवाद!' },
  coin1: { en: 'This is a one rupee coin.', hi: 'यह एक रुपये का सिक्का है।' },
  coin2: { en: 'This is a two rupee coin.', hi: 'यह दो रुपये का सिक्का है।' },
  coin5: { en: 'This is a five rupee coin. It is golden.', hi: 'यह पाँच रुपये का सिक्का है। यह सुनहरा है।' },
  coin10: { en: 'This is a ten rupee coin. It has two colours.', hi: 'यह दस रुपये का सिक्का है। इसमें दो रंग हैं।' },
  note10: { en: 'This is a ten rupee note. It is brown.', hi: 'यह दस रुपये का नोट है। यह भूरे रंग का है।' },
  note20: { en: 'This is a twenty rupee note. It is green and yellow.', hi: 'यह बीस रुपये का नोट है। यह हरा-पीला है।' },
  note50: { en: 'This is a fifty rupee note. It is blue.', hi: 'यह पचास रुपये का नोट है। यह नीले रंग का है।' },
  note100: { en: 'This is a hundred rupee note. It is purple.', hi: 'यह सौ रुपये का नोट है। यह बैंगनी रंग का है।' },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 9000, coins: 9000, notes: 9000, price: 8000, pay: 8000, thanks: 8000 };
const ONE = 7500;

/* ------------------------------------------------------------ the words -- */

const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(v.toFixed(3));
const { words: W } = PLACE;

/** How wide a word is, in letters `W.cap` tall. */
const wide = (text) => W.cap / letterHeight(font, text, Infinity, 1);
/** The space between two words, in letter heights. */
const SPACE = 0.55;
/** A sign in solid English letters, one size for all. The Hindi card under it is painted by paisaplay.js. */
function letters({ key, word, color, shop }) {
  const parts = word.split(' ');
  let left = (shop ? W.shop : 0) - (parts.reduce((sum, text) => sum + wide(text), 0) + SPACE * W.cap * (parts.length - 1)) / 2;
  return parts.map((text, i) => {
    const middle = left + wide(text) / 2;
    left += wide(text) + SPACE * W.cap;
    return {
      id: `word${key}${i ? `Part${i + 1}` : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: W.cap, depth: 0.014, drop: 0, color, float: false, shadow: false, halo: 0, spacing: SPACING, curves: 5, bevels: 2 },
      position: at(r3(middle), W.english, W.z),
    };
  });
}
const signs = SIGNS.map((sign) => ({ act: sign.act, things: letters(sign) }));

/* ------------------------------------------------------------ the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The place of the money lesson: one plain page of warm cream, one low oval stand close to the child, and a pale round of light behind. The page is warm so that the blue of the fifty rupee note is seen to be blue. ' +
    'The stand, the small shop, the shopkeeper, the girl, the coins and the notes, and what they do on each step, are `paisaplay` (app/src/builders/paisaplay.js); where everything is, and the second of each word, are in app/src/builders/paisa-plan.js. ' +
    'WRITTEN BY tools/build/coins.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5, _comment: 'Kept only for its light: the page hides it.' },
  sun: {
    position: '-4 9 8', color: '#fff4e2', intensity: 1.45,
    _comment: 'To the left of the child and behind them: every face is in the light, and shadows fall back and to the right.',
  },
  light: { sky: '#fffaf2', ground: '#ecd9ba', intensity: 0.25 },
  shadows: true,
  shadow: { extent: 7, mapSize: 2048, centre: '0 0 -2.2', contact: 0.3, _comment: 'The box is the stand and no more, so a shadow is drawn sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    {
      build: 'studio', position: '0 0 0', contact: false, castShadow: false,
      params: { color: INK.page, shade: '#9a6a34', strength: 0.3 },
      _comment: 'The page: one soft colour all round, overhead and underfoot.',
    },
    { build: 'paisaplay', position: '0 0 0', contact: false, _comment: 'The stand, the shop, the people, the money, and what they do on each step.' },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const act of ACTS) {
  step(SAY[act], LENGTH[act] ?? ONE, { show: signs.filter((sign) => sign.act === act).flatMap((sign) => sign.things.map((one) => one.id)) });
}

const objects = signs.flatMap((sign) => sign.things);
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Indian money, on one plain warm page. "Hello kids!" at a small hand-made shop with a smiling shopkeeper; at "our money" two coins and a note come up beside him. Then the shop slides away. ' +
    'The coins: all four roll in and stand in a row, turn like wheels at "round" and glint at "metal"; then one at a time (₹1, ₹2, ₹5, ₹10), big, each rolling in and turning once. ' +
    'The notes: all four flutter down into two rows of two and ripple at "paper"; then one at a time (₹10, ₹20, ₹50, ₹100), big, with light of its own colour behind it when the colour is named. Coins and notes are each drawn at one size for all, so the child can compare them. ' +
    'Last the shop comes back and a girl buys a lollipop: its price is ₹5, the ₹5 coin goes from her hand to the shopkeeper\'s, and the lollipop from his hand to hers. ' +
    'The play is `paisaplay` in the place (app/src/builders/paisaplay.js, with paisa-folk.js and paisa-plan.js); the lesson\'s own objects are only the English words. ' +
    'The coins and notes are drawn by tools/build/rupees.js; words and layout come from tools/build/coins.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
