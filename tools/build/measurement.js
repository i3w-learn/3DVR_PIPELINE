#!/usr/bin/env node
/**
 * Lay the measurement lesson out as a small play on a plain page.
 *
 *   node tools/build/measurement.js   writes app/stages/naapmanch.json and
 *                                  app/lessons/math-ukg-measurement.json
 *
 * The lesson was first laid out in front of a market row
 * (app/stages/naapbazaar.json, still there): the table, the durrie and the
 * balance were small things among shops.
 *
 * One girl does every measuring with her own body on one low stand close to
 * the child, and every number the voice counts is one thing seen: a hand put
 * down, a foot put down, an apple on the pan, a cup poured. What is seen, and
 * WHEN (for each of the four languages), is app/src/builders/naapkhel.js.
 *
 * The words are what the lesson has always said, so the clips
 * (math-ukg-measurement-s01.mp3 …) still belong to them. English and Hindi are
 * here (`say`); Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-measurement';
const STAGE = 'naapmanch';
const PAGE = '#cfe9ea';
/** Where a step's name stands: its foot, and the Hindi word under it (`card` is the height of the field it is written in; the letters are under half of it). */
const SIGN = { x: -1.3, y: 2.5, z: -2.35, letters: 0.19, card: 0.48, gap: 0.035 };
/** On the mat she walks right under the name: there it stands higher, and a little nearer the middle so the headset's lens keeps it whole. */
const OVER = { act: 'steps', x: 0.35, y: 0.3 };
/** The Hindi word's colour. It has no card behind it. */
const INK = '#22303c';

const STEPS = [
  {
    act: 'hello', word: 'MEASURE', hindi: 'नापना', length: 10500,
    say: { en: 'Hello kids! Today we will measure things. How long is it? How heavy is it? How much does it hold?', hi: 'नमस्ते बच्चो! आज हम चीज़ें नापेंगे। यह कितना लंबा है? कितना भारी है? इसमें कितना आता है?' },
  },
  {
    act: 'span', word: 'SPAN', hindi: 'बित्ता', length: 13000,
    say: { en: 'We can measure with our hand. This is a hand span. One. Two. Three. Four. Five. The table is five spans long!', hi: 'हम अपने हाथ से नाप सकते हैं। इसे बित्ता कहते हैं। एक। दो। तीन। चार। पाँच। मेज़ पाँच बित्ते लंबी है!' },
  },
  {
    act: 'steps', word: 'STEPS', hindi: 'कदम', length: 10500,
    say: { en: 'We can measure with our feet too. One. Two. Three. Four. Five. Six. The mat is six steps long!', hi: 'हम अपने पैरों से भी नाप सकते हैं। एक। दो। तीन। चार। पाँच। छह। चटाई छह कदम लंबी है!' },
  },
  {
    act: 'ruler', word: 'RULER', hindi: 'स्केल', length: 12000,
    say: { en: 'But hands and feet are not the same for everyone. So we use a ruler. The plank is one metre long!', hi: 'पर सबके हाथ-पैर एक जैसे नहीं होते। इसलिए हम स्केल से नापते हैं। यह तख़्ता एक मीटर लंबा है!' },
  },
  {
    act: 'balance', word: 'BALANCE', hindi: 'तराज़ू', length: 12000,
    say: { en: 'This is a balance. The melon is heavy, so its side goes down. The feather is light, so its side goes up.', hi: 'यह तराज़ू है। तरबूज़ भारी है, इसलिए उसका पलड़ा नीचे जाता है। पंख हल्का है, इसलिए उसका पलड़ा ऊपर रहता है।' },
  },
  {
    act: 'weigh', word: 'WEIGH', hindi: 'तौलना', length: 15500,
    say: { en: 'How many apples weigh the same as the melon? One. Two. Three. Four. Now both sides are level. The melon weighs as much as four apples!', hi: 'कितने सेब तरबूज़ के बराबर तुलेंगे? एक। दो। तीन। चार। अब दोनों पलड़े बराबर हैं। तरबूज़ चार सेब के बराबर भारी है!' },
  },
  {
    act: 'cups', word: 'CUPS', hindi: 'कप', length: 14500,
    say: { en: 'How much water does the jug hold? Let us fill it cup by cup. One. Two. Three. Four. The jug holds four cups of water!', hi: 'जग में कितना पानी आता है? चलो इसे कप से भरें। एक। दो। तीन। चार। जग में चार कप पानी आता है!' },
  },
  {
    act: 'bye', word: 'MEASURE', hindi: 'नापना', length: 13000,
    say: { en: 'Spans, steps and a ruler tell us how long. A balance tells us how heavy. Cups tell us how much. Well done, kids!', hi: 'बित्ता, कदम और स्केल बताते हैं कि कितना लंबा। तराज़ू बताता है कि कितना भारी। कप बताते हैं कि कितना आता है। शाबाश बच्चो!' },
  },
];
const acts = STEPS.map((s) => s.act).join(' ');

const stage = {
  id: STAGE,
  _comment:
    'The page the measurement lesson is played on: one calm pale blue-green all round (app/src/builders/studio.js) and nothing in it. The lesson itself stands one low wide stand on it with a pale round of light behind, ' +
    'and brings out only the things of the step. The play is app/src/builders/naapkhel.js. WRITTEN BY tools/build/measurement.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Low: kept for a little shine on the melon and the pans; a bright sky washes the colours out.' },
  sun: { position: '-4 7.5 6', color: '#fff4e2', intensity: 1.35, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light and every shadow falls back and to the right.' },
  light: { sky: '#fffaf2', ground: '#e6efe6', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -1.9', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [{ build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#4d7a7c', strength: 0.25 } }],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

const play = {
  id: 'naapPlay', build: 'naapkhel', contact: false, position: '0 0 0',
  params: { acts, names: STEPS.map((s) => s.word).join('|'), sign: at(SIGN.x, SIGN.y, SIGN.z), letters: SIGN.letters, over: `${OVER.act} ${OVER.x} ${OVER.y}` },
};
const objects = [play];
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, await loadTables(), old);
const cards = new Map();
for (const s of STEPS) {
  const up = s.act === OVER.act ? OVER : { x: 0, y: 0 };
  if (!cards.has(s.hindi)) {
    const id = `hindi${s.act[0].toUpperCase()}${s.act.slice(1)}`;
    cards.set(s.hindi, id);
    objects.push({
      id, build: 'glyph', contact: false, castShadow: false, arrive: 'pop',
      // `lead` in the word's own colour changes nothing to be seen, but has every word written by the browser, so all are one size.
      params: { char: s.hindi, height: SIGN.card, bare: true, ink: INK, lead: INK },
      position: at(Math.round((SIGN.x + up.x) * 1000) / 1000, Math.round((SIGN.y + up.y - SIGN.gap - SIGN.card) * 1000) / 1000, SIGN.z),
    });
  }
  step(s.say, s.length, { show: [play.id, cards.get(s.hindi)] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Measurement as a small play on a plain page (app/stages/naapmanch.json): measuring is something a child DOES, so one built girl does all of it on one low stand, and each number counted is one thing seen. ' +
    'The three questions come in small (plank and ruler, balance, jug and cup); her spread hand goes five times along the front of a table that is exactly five spans long; she walks heel to toe along a mat of exactly six feet; ' +
    'her mother\'s hand needs three spans where hers needs five, so a ruler is laid along a plank that it fits end to end; a melon sinks one pan of a balance and a feather rides up on the other; four apples, side by side in one row, bring the beam level; ' +
    'standing beside it, she fills a clear jug with four cups, mark by mark; and the three questions are lit again, one by one. The plank and ruler are drawn larger than a metre, as everything here is drawn larger than life, so that they can be read. ' +
    'The English names and all the numbers are drawn by the play, because they come at a different second in each language (`CUES` in app/src/builders/naapkhel.js, read off the pauses in the clips); the Hindi words are objects here. ' +
    'The words are what the lesson has always said, so the clips are the old ones. Covers the sheet\'s UKG Maths "Measurement". Words and layout come from tools/build/measurement.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
