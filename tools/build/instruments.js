#!/usr/bin/env node
/**
 * Lay the musical instruments lesson out on its own plain page.
 *
 *   node tools/build/instruments.js     rewrites app/stages/vadyamanch.json
 *                                       and app/lessons/hin-nur-vadya-yantra.json
 *
 * A small boy on a low round stand plays nine instruments, one a step, and a
 * little bird listens. "Hello kids!": he walks in and waves, and at "musical
 * instruments" all nine peep up small in a row. Then each comes up BIG as
 * its name is said, and he plays it just as the voice says it is played:
 * "It is played with the hands", "It has many strings", "We press its keys".
 *
 * The page is app/src/builders/studio.js. The stand, the boy, the bird, the
 * nine instruments and all that they do are app/src/builders/vadyanatak.js
 * (with vadya-baal.js and vadya-yantra.js); places, colours and the second
 * each word is said in each language are vadya-plan.js, which this tool
 * reads too. The lesson's own objects are only the names.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson. The
 * voice was recorded once: what is said, the clips, and how long each step
 * lasts are as they were.
 *
 * The name in solid letters is the English one and the Hindi one is on the
 * card under it: the solid-letter font has none of the vowel signs that join
 * on to a Hindi letter, so it cannot write तबला.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, PLACE, VADYA_COLOURS as INK } from '../../app/src/builders/vadya-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'hin-nur-vadya-yantra';
const STAGE = 'vadyamanch';

/** The steps, in the order of ACTS: the name that comes up, and the line the voice speaks. */
const STEPS = {
  hello: {
    word: 'MUSICAL INSTRUMENTS', hindi: 'वाद्य यंत्र', length: 6500,
    say: { en: 'Hello kids! Today we will learn the names of musical instruments.', hi: 'नमस्ते बच्चो! आज हम वाद्य यंत्रों के नाम सीखेंगे।' },
  },
  tabla: { word: 'TABLA', hindi: 'तबला', say: { en: 'This is the tabla. It is played with the hands.', hi: 'यह तबला है। इसे हाथों से बजाते हैं।' } },
  sitar: { word: 'SITAR', hindi: 'सितार', say: { en: 'This is the sitar. It has many strings.', hi: 'यह सितार है। इसमें बहुत सारे तार होते हैं।' } },
  harmonium: { word: 'HARMONIUM', hindi: 'हारमोनियम', say: { en: 'This is the harmonium. We press its keys to play.', hi: 'यह हारमोनियम है। इसकी पट्टियाँ दबाकर बजाते हैं।' } },
  flute: { word: 'FLUTE', hindi: 'बाँसुरी', say: { en: 'This is the flute. We blow into it to play.', hi: 'यह बाँसुरी है। इसमें फूँक मारकर बजाते हैं।' } },
  guitar: { word: 'GUITAR', hindi: 'गिटार', say: { en: 'This is the guitar. We pluck its strings.', hi: 'यह गिटार है। इसके तार छेड़कर बजाते हैं।' } },
  drum: { word: 'DRUM', hindi: 'ढोल', say: { en: 'This is the drum. It is played with sticks.', hi: 'यह ढोल है। इसे डंडियों से बजाते हैं।' } },
  trumpet: { word: 'TRUMPET', hindi: 'तुरही', say: { en: 'This is the trumpet. It makes a loud sound.', hi: 'यह तुरही है। इसकी आवाज़ बहुत तेज़ होती है।' } },
  violin: { word: 'VIOLIN', hindi: 'वायलिन', say: { en: 'This is the violin. It is played with a bow.', hi: 'यह वायलिन है। इसे गज से बजाते हैं।' } },
  piano: { word: 'PIANO', hindi: 'पियानो', say: { en: 'This is the piano. It has black and white keys.', hi: 'यह पियानो है। इसमें काली और सफ़ेद पट्टियाँ होती हैं।' } },
};
/** How long an instrument's step stays up, in milliseconds. */
const LENGTH = 7500;

const r3 = (v) => Number(v.toFixed(3));
const font = await loadFont();
const tables = await loadTables();
const { word: WORD, hindi: HINDI } = PLACE;

/* ------------------------------------------------------------ the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The musical instruments lesson: one plain warm page with one low round stand on it, close to the child, and a pale round of light behind. ' +
    'The stand, the boy who plays, the bird who listens, the nine instruments and what happens on each step are `vadyanatak` (app/src/builders/vadyanatak.js). ' +
    'WRITTEN BY tools/build/instruments.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6, _comment: 'Kept only for its light: the page hides it.' },
  sun: { position: '-4 9 8', color: '#fff4e2', intensity: 1.7, _comment: 'To the left of the child and behind them, so the front of everything is in the light.' },
  light: { sky: '#fff7ec', ground: '#ffd9b4', intensity: 0.5 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0.4 -2.4', contact: 0.3 },
  start: { position: at(0, PLACE.eye, 0), facing: 0 },
  props: [
    {
      build: 'studio', position: '0 0 0', contact: false, castShadow: false,
      params: { color: INK.page, floor: 0.1 },
      _comment: 'The page: one warm colour all round, overhead and underfoot.',
    },
    { build: 'vadyanatak', position: '0 0 0', contact: false, _comment: 'The stand, the boy, the bird, the instruments and the play.' },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

/** How wide a word is in letters as tall as every name's. */
const wide = (text) => WORD.letter / letterHeight(font, text, Infinity, 1);
/** The space between two words, which the solid letters have no letter for. */
const GAP = WORD.letter * 0.5;

/** A name: solid letters, and its Hindi on a card under them. Always in the same place and the same size. */
function sign(key, text, hindi) {
  const words = text.split(' ');
  let left = -(words.reduce((sum, one) => sum + wide(one), 0) + GAP * (words.length - 1)) / 2;
  const letters = words.map((one, i) => {
    const x = left + wide(one) / 2;
    left += wide(one) + GAP;
    return {
      id: `word${key}${i ? 'Two' : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: one, height: WORD.letter, depth: 0.045, drop: 0, color: INK.word, float: false, shadow: false, spacing: SPACING },
      position: at(r3(x), WORD.foot, WORD.z),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      // A space at each end, so nothing clips the edge of a letter.
      params: { char: ` ${hindi} `, height: HINDI.box, bare: true, ink: INK.hindi },
      position: at(0, HINDI.foot, HINDI.z),
    },
  ];
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const act of ACTS) {
  const { word, hindi, say, length = LENGTH } = STEPS[act];
  const names = sign(cap(act), word, hindi);
  objects.push(...names);
  step(say, length, { show: names.map((one) => one.id) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Nine musical instruments, one a step, played by one small boy on a low round stand on a plain warm page, with a little bird listening. ' +
    '"Hello kids!": he walks in and waves, and at "musical instruments" all nine peep up small in a row. Then each comes up big as its name is said, with the name over it in solid letters and in Hindi, and he plays it as the voice says: ' +
    'hands tap the two skins of the tabla; light runs over the sitar\'s many strings; a finger presses the harmonium\'s keys while the other hand works the bellows; he blows into the flute; plucks the guitar string by string; beats the drum with two sticks; blows the trumpet so loud that the bird hops back and then laughs; draws the bow over the violin; and on the piano the black keys light, then the white, and his fingers walk along them. ' +
    'No instrument is heard, only the voice: there is no recording of them in the library. ' +
    'The play is `vadyanatak` in the place (app/src/builders/vadyanatak.js); the lesson\'s own objects are only the names. Words and layout come from `node tools/build/instruments.js`: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
