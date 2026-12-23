#!/usr/bin/env node
/**
 * The Little Red Hen (नन्ही लाल मुर्गी), acted on one plain page.
 *
 *   node tools/build/storyhen.js    rewrites app/stages/khalihan.json
 *                                   and app/lessons/eng-lkg-story-red-hen.json
 *
 * One warm page, one low wide stand close to the child, a pale round of light
 * behind. On the right of the stand is the lazy corner, which never changes:
 * the cat on her cushion, the dog on his mat, the duck in her tub. The middle
 * and the left are the hen's work place, where the wheat's journey is seen:
 * grains, field, shoots, gold wheat, sheaves, flour, bread. (It was a
 * photographed farm yard with the hen a tenth of the picture high and the
 * three friends hidden behind her.)
 *
 * The whole play is one object, `redhenplay` (app/src/builders/redhenplay.js),
 * that stays through all thirteen steps. What each player does, and at which
 * word in each of the four languages, is app/src/builders/redhen-plan.js; how
 * the players are made is redhen-cast.js. This file says where the play stands,
 * writes the words, and keeps the lines and their clips as they were recorded.
 *
 * The heart of it is "Not I", the same every time so the child can join in:
 * the hen holds out a wing and asks; the cat yawns and turns over, the dog
 * lifts an ear, shakes his head and puts his chin down, the duck shakes hers
 * and paddles round; the hen gives a small shrug and does the work herself.
 *
 * The sheet asked for: LKG English "Story: The Little Red Hen".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-red-hen';
const STAGE = 'khalihan';
const round = (v) => Number(v.toFixed(3));

/** The one colour of the page. */
const PAGE = '#ffdfb6';
/** The stand: where its middle is, how high its top, half its width and half its depth. */
const STAND = { z: -2.27, high: 0.56, wide: 1.98, deep: 0.76 };

/* ------------------------------------------------------- the words -- */

const BEATS = {
  hello: {
    key: 'Title', word: 'LITTLE RED HEN', hindi: 'नन्ही लाल मुर्गी',
    say: { en: 'Hello kids! Let us hear a story. It is called The Little Red Hen.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है नन्ही लाल मुर्गी।' },
  },
  grains: {
    key: 'Grains', word: 'GRAINS', hindi: 'दाने',
    say: { en: 'One day, the little red hen was pecking in the yard. She found some grains of wheat.', hi: 'एक दिन नन्ही लाल मुर्गी आँगन में दाना चुग रही थी। उसे गेहूँ के कुछ दाने मिले।' },
  },
  notI: {
    key: 'NotI', word: 'NOT I', hindi: 'मैं नहीं',
    say: {
      en: '"Who will help me plant the wheat?" asked the hen. "Not I," said the cat. "Not I," said the dog. "Not I," said the duck.',
      hi: '"गेहूँ बोने में कौन मेरी मदद करेगा?" मुर्गी ने पूछा। "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली।',
    },
  },
  plant: {
    key: 'Plant', word: 'PLANT', hindi: 'बोना',
    say: { en: '"Then I will plant it myself," said the hen. And she did. She put the grains in the ground, row by row.', hi: '"तो मैं ख़ुद बोऊँगी," मुर्गी ने कहा। और उसने बो दिया। उसने एक-एक कतार में दाने ज़मीन में डाले।' },
  },
  water: {
    key: 'Water', word: 'WATER', hindi: 'पानी',
    say: { en: 'She let the water in. The water ran into her little field. Soon, small green shoots came up!', hi: 'उसने पानी छोड़ा। पानी उसके छोटे खेत में बह आया। जल्दी ही छोटे-छोटे हरे अंकुर निकल आए!' },
  },
  grow: {
    key: 'Grow', word: 'GROW', hindi: 'बढ़ना',
    say: { en: 'The sun shone, and the wheat grew. It grew tall, and it turned gold!', hi: 'धूप खिली, और गेहूँ बढ़ने लगा। वह लंबा हो गया, और सुनहरा हो गया!' },
  },
  cut: {
    key: 'Cut', word: 'CUT', hindi: 'काटना',
    say: {
      en: '"Who will help me cut the wheat?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen cut it herself.',
      hi: '"गेहूँ काटने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद गेहूँ काटा।',
    },
  },
  grind: {
    key: 'Grind', word: 'GRIND', hindi: 'पीसना',
    say: {
      en: '"Who will help me grind the wheat?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen turned the chakki, and made the flour herself.',
      hi: '"गेहूँ पीसने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद चक्की चलाई और आटा बनाया।',
    },
  },
  bake: {
    key: 'Bake', word: 'BAKE', hindi: 'सेंकना',
    say: {
      en: '"Who will help me bake the bread?" "Not I," said the cat. "Not I," said the dog. "Not I," said the duck. So the hen baked the bread herself. Mmm, it smelled so good!',
      hi: '"रोटी सेंकने में कौन मेरी मदद करेगा?" "मैं नहीं," बिल्ली बोली। "मैं नहीं," कुत्ता बोला। "मैं नहीं," बत्तख बोली। तो मुर्गी ने ख़ुद रोटी सेंकी। वाह, कितनी अच्छी ख़ुशबू आई!',
    },
  },
  eat: {
    key: 'Eat', word: 'EAT', hindi: 'खाना',
    say: {
      en: '"Who will help me eat the bread?" asked the hen. "I will!" said the cat. "I will!" said the dog. "I will!" said the duck. And they all came running!',
      hi: '"रोटी खाने में कौन मेरी मदद करेगा?" मुर्गी ने पूछा। "मैं!" बिल्ली बोली। "मैं!" कुत्ता बोला। "मैं!" बत्तख बोली। और सब दौड़े चले आए!',
    },
  },
  share: {
    key: 'Share', word: 'SHARE', hindi: 'बाँटना',
    say: { en: '"You did not help me," said the hen. But the little red hen was kind. She shared the bread with them all.', hi: '"तुमने मेरी मदद नहीं की," मुर्गी ने कहा। पर नन्ही लाल मुर्गी दयालु थी। उसने सबके साथ रोटी बाँटी।' },
  },
  help: {
    key: 'Help', word: 'HELP', hindi: 'मदद',
    say: { en: '"Thank you!" said the cat, the dog and the duck. "Next time, we will help you!"', hi: '"धन्यवाद!" बिल्ली, कुत्ते और बत्तख ने कहा। "अगली बार हम तुम्हारी मदद करेंगे!"' },
  },
  moral: {
    key: 'Moral', word: 'WORK TOGETHER', hindi: 'मिलकर काम करो',
    say: { en: 'Always help with the work. When we all work together, we can all share the bread!', hi: 'काम में हमेशा मदद करो। जब हम सब मिलकर काम करते हैं, तो सब मिलकर रोटी खाते हैं!' },
  },
};

/** How long each step stays up, in ms; `stepsFor` never lets one get shorter than it was. */
const LENGTH = { hello: 8000, grains: 9500, notI: 12000, plant: 12500, water: 11500, grow: 9500, cut: 15500, grind: 17000, bake: 17500, eat: 13500, share: 12000, help: 9500, moral: 10000 };

/** One ink for every word, one height, one place: high in the middle, over the hen and clear of her comb. */
const INK = '#9b2f1b';
const WORD = { x: 0, y: 2.8, hindi: 2.27, z: -3.35, tall: 0.345, widest: 3.9, deep: 0.03 };

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** A step's word: solid letters, and its Hindi under them in the same ink. */
function word(beat) {
  const parts = beat.word.split(' ');
  const wide = (one) => 1 / letterHeight(font, one, Infinity, 1);
  const GAP = 0.5;
  const perMetre = parts.reduce((sum, one) => sum + wide(one), 0) + GAP * (parts.length - 1);
  const height = Math.min(WORD.tall, Math.floor((WORD.widest / perMetre) * 100) / 100);
  let left = WORD.x - (perMetre * height) / 2;
  const made = parts.map((one, i) => {
    const width = wide(one) * height;
    const spot = [round(left + width / 2), WORD.y, WORD.z];
    left += width + GAP * height;
    return {
      id: parts.length > 1 ? `word${beat.key}${i + 1}` : `word${beat.key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: one, height, depth: WORD.deep, drop: 0, color: INK, float: false, shadow: false, spacing: 0.08, halo: 0, curves: 5, bevels: 2 },
      position: at(...spot),
    };
  });
  // The drawing fits each word to its own box, so a word with no signs above it comes out larger: even them.
  const [even, up] = { 'मदद': [0.84, 0.07], 'खाना': [1.17, -0.01] }[beat.hindi] ?? [1, 0];
  made.push({
    id: `hindi${beat.key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: beat.hindi, height: round(0.46 * even), bare: true, ink: INK },
    position: at(WORD.x, round(WORD.hindi + up), WORD.z),
  });
  objects.push(...made);
  return made.map((one) => one.id);
}

/* ------------------------------------------------------- the lesson -- */

const PLAY = { id: 'play', build: 'redhenplay', contact: false, params: { hen: 1.17 }, position: at(0, STAND.high, STAND.z) };
objects.push(PLAY);
for (const [name, beat] of Object.entries(BEATS)) step(beat.say, LENGTH[name], { show: [...word(beat), PLAY.id] });

const stage = {
  id: STAGE,
  _comment:
    'The place of The Little Red Hen: a plain warm page and one low wide stand close to the child. The hen, the cat, the dog, the duck, ' +
    'everything they use and the pale round of light behind them are the lesson\'s. WRITTEN BY tools/build/storyhen.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5 },
  sun: { position: '-2.2 8 5', color: '#fff4e0', intensity: 1.0, _comment: 'High and in front, a little from the left: every face is lit, and a soft shadow falls behind.' },
  light: { sky: '#ffffff', ground: '#f6e2c0', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 7, mapSize: 2048, centre: at(0, 0.5, STAND.z), contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a6a3a', strength: 0.25 } },
    { build: 'henstand', position: at(0, 0, STAND.z), contact: false, params: { wide: STAND.wide, deep: STAND.deep, high: STAND.high }, _comment: 'The one stand.' },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Little Red Hen, acted on one plain page by four soft toy animals who stay through all thirteen steps (`redhenplay`; its score, timed to the words in each language, is app/src/builders/redhen-plan.js). ' +
    'The cat on her cushion, the dog on his mat and the duck in her tub rest on the right all through; the hen works in the middle and on the left. ' +
    'Each "Not I" is one animal\'s own lazy no, exactly at its words; then the hen shrugs, nods and does it herself: three furrows and grains row by row, water from a can and green shoots, a smiling sun and wheat as tall as she is that turns gold from the top down, a sickle and three sheaves, a chakki and white flour, dough, a clay oven and a golden loaf whose smell goes across to three noses. ' +
    'At each "I will!" one jumps up; they all run to her, are sorry, and she shares the loaf in four. They promise to help, and in the last step all four work and then eat together. ' +
    'The Hindi clip of step 10 was recorded without its last words (the duck\'s "मैं!" and "और सब दौड़े चले आए!"); they are acted in the quiet after it. Covers the sheet\'s LKG English "Story: The Little Red Hen".',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
