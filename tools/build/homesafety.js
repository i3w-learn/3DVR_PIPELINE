#!/usr/bin/env node
/**
 * Lay the "safe and unsafe at home" lesson out on one low stand.
 *
 *   node tools/build/homesafety.js     rewrites app/stages/safehome.json
 *                                      and app/lessons/evs-lkg-home-safety.json
 *
 * A boy, his Mummy and his Papa, built like soft toys, with a pale house of
 * light behind them. "Hello kids!", then one danger a step, far bigger than
 * life. The boy puts out a hand, stops well short, puts both hands behind
 * his back and shakes his head, and the grown-up does the grown-up's thing:
 *
 *   HOT IRON   Mummy irons; the iron glows red and heat rises from it
 *   SOCKET     one small flash as his finger comes near; Mummy covers the holes
 *   KNIFE      a glint runs along it; only Mummy holds it, and cuts a tomato
 *   SCISSORS   Mummy cuts paper, then puts them up in their pot
 *   MEDICINE   a big bottle beside one small sweet; Mummy gives a spoonful,
 *              Papa has the bottle
 *   BALCONY    a solid wall as high as his chest; the ball on it rolls off and
 *              falls to a tiny town far below; he stands back beside Mummy
 *   WET FLOOR  he runs, slips a little, and walks through the water slowly
 *
 * and at the end the three wave together, everything put away beside them.
 *
 * The sheet asked for these two topics: Nursery EVS "Safe and unsafe things at
 * home" and LKG EVS "Safety at home". The kitchen's own dangers (the stove)
 * are left to the kitchen lesson; this is the rest of the home.
 *
 * The play is app/src/builders/surakshaplay.js (people: suraksha-folk.js,
 * things: suraksha-things.js); where the words hang and the second each is
 * spoken at in each language are suraksha-plan.js, which this reads too. The
 * lesson's words are written HERE, in English and Hindi; Marathi and Odia
 * come from raw/translations/. Every line is the line that was recorded, word
 * for word, and no step is shorter than it was.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, PLACE, SAFE_COLOURS as INK } from '../../app/src/builders/suraksha-plan.js';
import { letterHeight, loadFont, loadTables, SPACING, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-home-safety';
const STAGE = 'safehome';

/** The steps. `act` is what happens (a method of surakshaplay.js); `word` and `hindi` are what hangs. */
const STEPS = [
  {
    act: 'hello', word: 'SAFE AT HOME', hindi: 'घर में सुरक्षा', length: 8000,
    say: { en: 'Hello kids! Let us learn how to stay safe at home.', hi: 'नमस्ते बच्चो! चलो सीखें कि घर में सुरक्षित कैसे रहें।' },
  },
  {
    act: 'iron', word: 'HOT IRON', hindi: 'गरम इस्त्री', length: 9500,
    say: { en: 'Mummy is ironing. The iron is very hot! Never touch a hot iron.', hi: 'मम्मी कपड़े इस्त्री कर रही हैं। इस्त्री बहुत गरम है! गरम इस्त्री को कभी मत छुओ।' },
  },
  {
    act: 'socket', word: 'SOCKET', hindi: 'बिजली का सॉकेट', length: 9000,
    say: { en: 'This is a plug socket. Never put your fingers in a plug socket!', hi: 'यह बिजली का सॉकेट है। सॉकेट में कभी उँगली मत डालो!' },
  },
  {
    act: 'knife', word: 'KNIFE', hindi: 'चाकू', length: 9500,
    say: { en: 'A knife is very sharp. Knives are only for grown-ups.', hi: 'चाकू बहुत तेज़ होता है। चाकू सिर्फ़ बड़ों के लिए है।' },
  },
  {
    act: 'scissors', word: 'SCISSORS', hindi: 'कैंची', length: 9500,
    say: { en: 'Scissors are sharp too. Never play with scissors.', hi: 'कैंची भी तेज़ होती है। कैंची से कभी मत खेलो।' },
  },
  {
    act: 'medicine', word: 'MEDICINE', hindi: 'दवाई', length: 10000,
    say: { en: 'Medicine is not a sweet. Take medicine only from Mummy or Papa.', hi: 'दवाई टॉफ़ी नहीं है। दवाई सिर्फ़ मम्मी या पापा से ही लो।' },
  },
  {
    act: 'balcony', word: 'BALCONY', hindi: 'बालकनी', length: 9500,
    say: { en: 'Never climb on the balcony wall. You can fall down!', hi: 'बालकनी की दीवार पर कभी मत चढ़ो। तुम गिर सकते हो!' },
  },
  {
    act: 'wet', word: 'WET FLOOR', hindi: 'गीला फ़र्श', length: 10000,
    say: { en: 'The floor is wet. Walk slowly, do not run!', hi: 'फ़र्श गीला है। धीरे-धीरे चलो, दौड़ो मत!' },
  },
  {
    act: 'bye', word: 'SAFE AT HOME', hindi: 'घर में सुरक्षा', length: 8000,
    say: { en: 'Be careful, and stay safe at home!', hi: 'सावधान रहो, और घर में सुरक्षित रहो!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in suraksha-plan.js are not in the same order.');

/* ------------------------------------------------------------ the words -- */

const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(v.toFixed(3));
const { words: W } = PLACE;

/** How wide a word is, in letters `W.cap` tall. */
const wide = (text) => W.cap / letterHeight(font, text, Infinity, 1);
/** The space between two words, in letter heights. */
const SPACE = 0.55;
/** One word in its place, in solid letters, one size for all. The Hindi card under it is painted by surakshaplay.js, to the width the word comes out at. */
function sign(key, word) {
  const parts = word.split(' ');
  let left = -(parts.reduce((sum, text) => sum + wide(text), 0) + SPACE * W.cap * (parts.length - 1)) / 2;
  return parts.map((text, i) => {
    const middle = left + wide(text) / 2;
    left += wide(text) + SPACE * W.cap;
    return {
      id: `word${key}${i ? `Part${i + 1}` : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: W.cap, depth: 0.035, drop: 0, color: INK.word, float: false, shadow: false, spacing: SPACING, curves: 5, bevels: 2 },
      position: at(r3(middle), W.english, W.z),
    };
  });
}
const signs = STEPS.map((each) => sign(each.act[0].toUpperCase() + each.act.slice(1), each.word));

/* ------------------------------------------------------------ the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The place of the home safety lesson: one plain page of soft green, one low oval stand close to the child, and a pale house of light behind it: we are at home. ' +
    'The stand, the three people, every danger and what happens on each step are `surakshaplay` (app/src/builders/surakshaplay.js); `words` tells it which of the lesson\'s own words belong to which step, because it brings each in at the second the language being heard says it. ' +
    'Where everything is, and those seconds, are in app/src/builders/suraksha-plan.js. WRITTEN BY tools/build/homesafety.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5, _comment: 'Kept only for its light: the page hides it.' },
  sun: {
    position: '-4 9 8', color: '#fff4e2', intensity: 1.45,
    _comment: 'To the left of the child and behind them: every face is in the light, and shadows fall back and to the right.',
  },
  light: { sky: '#f7fcff', ground: '#e8dcc4', intensity: 0.25 },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: '0 0 -2.6', contact: 0.3, _comment: 'The box is the stand and no more, so a shadow is drawn sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    {
      build: 'studio', position: '0 0 0', contact: false, castShadow: false,
      params: { color: INK.page, shade: '#2f6f63', strength: 0.3 },
      _comment: 'The page: one soft colour all round, overhead and underfoot.',
    },
    {
      build: 'surakshaplay', position: '0 0 0', contact: false,
      params: { words: signs.map((sign) => sign.map((one) => one.id).join('+')).join(' '), hindi: STEPS.map((each) => each.hindi).join('|') },
      _comment: 'The stand, the people, the things and what happens on each step.',
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
STEPS.forEach((each, i) => step(each.say, each.length, { show: signs[i].map((one) => one.id) }));
steps.forEach((one, i) => { if (old.steps[i] && one.duration < old.steps[i].duration) throw new Error(`Step ${i + 1} would be shorter than it was.`); });

const objects = signs.flat();
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Safe and unsafe at home: a boy, his Mummy and his Papa, three smiling built figures, on one low stand with a pale house of light behind. "Hello kids!" first, under SAFE AT HOME. ' +
    'Then one danger a step, far bigger than life, with a soft warm glow behind it and no sign over it: the boy puts out a hand, stops well short, puts both hands behind his back, steps away and shakes his head; and the grown-up does the grown-up\'s thing. ' +
    'HOT IRON (Mummy irons, the iron glows and heat rises), SOCKET (one small flash; Mummy covers the holes), KNIFE (only in Mummy\'s hand; she cuts a tomato), SCISSORS (Mummy cuts paper and puts them up in their pot), MEDICINE (a big bottle beside one small sweet; Mummy gives a spoonful, Papa has the bottle), BALCONY (a solid wall as high as his chest; a ball rolls off it and falls to a tiny town far below; he stands back beside Mummy). ' +
    'WET FLOOR is the safe way itself: he runs, slips a little, and walks through the water with small slow steps. Last, the three wave, with every thing put away beside them. ' +
    'Covers the sheet\'s Nursery EVS "Safe and unsafe things at home" and LKG EVS "Safety at home". ' +
    'The people and the play are `surakshaplay` in the place (app/src/builders/surakshaplay.js, with suraksha-folk.js, suraksha-things.js and suraksha-plan.js); the lesson\'s own objects are only the English words. Words and layout come from tools/build/homesafety.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
