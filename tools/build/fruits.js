#!/usr/bin/env node
/**
 * Lay the fruit lesson out at the fruit basket.
 *
 *   npm run content:fruits     rewrites app/lessons/eng-nur-fruits.json
 *                              and its own place, app/stages/phaltokri.json
 *
 * The lesson teaches the NAMES of ten fruits and one thing about each, most
 * often its colour, and it is a small story: a girl has a flat basket of
 * fruit. "Hello kids!", and there she is beside it, waving, with all ten in
 * it. Then, one step for each fruit: as the voice names it, that fruit jumps
 * out of the basket to the middle of the picture and is BIG, under its name
 * in English and Hindi, while the others wait in the basket, pale. When the
 * voice says its second sentence a round card behind the fruit fills with
 * the fruit's colour, and what the sentence says is seen (the banana's peel
 * folds down, a crown drops on the mango, the orange rolls, the watermelon
 * gives up a red slice, the strawberry stands small beside the watermelon).
 * Then it goes back to the basket in full colour, so the basket fills with
 * colour as the lesson goes. The lesson has no line after the tenth fruit,
 * so the last step is held a few seconds longer: the basket comes back to
 * the middle, all ten in colour, under the lesson's title.
 *
 * The place is a plain cream page with one low table on it, drawn by
 * app/src/builders/phaltokri.js, which also draws the fruits and the girl
 * and moves them; where and when is the plan,
 * app/src/builders/phaltokri-plan.js. The lesson used to stand in the fruit
 * market (app/stages/fruitmarket.json): that place is other lessons' too,
 * and is not touched here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each fruit
 * that is named. Marathi and Odia come from raw/translations/, as they do for
 * every lesson. A clip is named after its step (eng-nur-fruits-s07.mp3), so
 * adding or moving a step means recording again from that step on. Nothing
 * here changes a word of them.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { FRUITS, LAST, LENGTH, NAME, PAGE, TIMES } from '../../app/src/builders/phaltokri-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const ID = 'eng-nur-fruits';
const STAGE = 'phaltokri';

/**
 * What is written and said of each fruit, by its name in the plan, which
 * also gives the order: the ones a child here eats most first.
 *
 * `say` is the line the voice speaks while the fruit is in the middle of the
 * picture: its name, then one thing about it that the child SEES as it is
 * said (its colour on the round card, its size, its crown). The mango's
 * second sentence is a saying and not a sight, so it is made one: the mango
 * is crowned, and the other fruits bow to it.
 */
const WORDS = {
  apple: { word: 'APPLE', hindi: 'सेब', say: { en: 'This is an apple. The apple is red.', hi: 'यह सेब है। सेब लाल होता है।' } },
  banana: { word: 'BANANA', hindi: 'केला', say: { en: 'This is a banana. The banana is yellow.', hi: 'यह केला है। केला पीला होता है।' } },
  mango: { word: 'MANGO', hindi: 'आम', say: { en: 'This is a mango. The mango is the king of fruits.', hi: 'यह आम है। आम फलों का राजा है।' } },
  orange: { word: 'ORANGE', hindi: 'संतरा', say: { en: 'This is an orange. The orange is round.', hi: 'यह संतरा है। संतरा गोल होता है।' } },
  grapes: { word: 'GRAPES', hindi: 'अंगूर', say: { en: 'These are grapes. The grapes are purple.', hi: 'ये अंगूर हैं। अंगूर बैंगनी होते हैं।' } },
  watermelon: { word: 'WATERMELON', hindi: 'तरबूज़', say: { en: 'This is a watermelon. The watermelon is big and green.', hi: 'यह तरबूज़ है। तरबूज़ बड़ा और हरा होता है।' } },
  pineapple: { word: 'PINEAPPLE', hindi: 'अनानास', say: { en: 'This is a pineapple. The pineapple has a crown.', hi: 'यह अनानास है। अनानास के सिर पर ताज होता है।' } },
  papaya: { word: 'PAPAYA', hindi: 'पपीता', say: { en: 'This is a papaya. The papaya is yellow.', hi: 'यह पपीता है। पपीता पीला होता है।' } },
  pomegranate: { word: 'POMEGRANATE', hindi: 'अनार', say: { en: 'This is a pomegranate. The pomegranate is red.', hi: 'यह अनार है। अनार लाल होता है।' } },
  strawberry: { word: 'STRAWBERRY', hindi: 'स्ट्रॉबेरी', say: { en: 'This is a strawberry. The strawberry is small and red.', hi: 'यह स्ट्रॉबेरी है। स्ट्रॉबेरी छोटी और लाल होती है।' } },
};

const HELLO = {
  word: 'FRUITS', hindi: 'फल', color: '#d62b1f',
  say: { en: 'Hello kids! Today we will learn the names of fruits.', hi: 'नमस्ते बच्चो! आज हम फलों के नाम सीखेंगे।' },
};

const font = await loadFont();
const tables = await loadTables();

/**
 * One height for every word of the lesson: the tallest that lets the longest
 * of them ("POMEGRANATE") stand in the room the plan gives a name.
 */
const HEIGHT = Math.min(...[HELLO.word, ...Object.values(WORDS).map((one) => one.word)]
  .map((word) => letterHeight(font, word, NAME.most, NAME.widest)));

const TINY = 0.0001;
const key = (t, size) => ({ t, at: [0, 0, 0], yaw: 0, size, stop: true });

/**
 * A name over the round card: the word in solid letters, and its Hindi on a
 * card under it, both square to the child and neither touching anything.
 * `times` is when it comes and when it goes, in seconds of its step; left
 * out, it is there from the first moment (the title). The last pair of
 * `times` may be left out too: then it stays to the end of the step.
 *
 * The Hindi is drawn by the browser on its card, so its joined letters are
 * right ("स्ट्रॉबेरी", "तरबूज़").
 */
function sign(name, word, hindi, color, times) {
  const comes = (y, lag) => {
    if (!times) return {};
    const [a, b, c, d] = times;
    const keys = [key(0, TINY), key(a + lag, TINY), key(b + lag, 1)];
    if (c !== undefined) keys.push(key(c, 1), key(d, TINY));
    return { perform: { exact: true, path: keys.map((one) => ({ ...one, at: [0, y, NAME.z] })) } };
  };
  return [
    {
      id: `word${name}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: HEIGHT, depth: 0.035, color, float: false, drop: 0, shadow: false, spacing: SPACING },
      position: at(0, NAME.word, NAME.z),
      ...comes(NAME.word, 0),
    },
    {
      id: `hindi${name}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: NAME.card, card: '#fff3b0' },
      position: at(0, NAME.hindi, NAME.z),
      ...comes(NAME.hindi, 0.15),
    },
  ];
}

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const title = sign('Hello', HELLO.word, HELLO.hindi, HELLO.color);
const objects = [...title];
const { steps, add: step } = stepsFor(ID, tables, old);

// "Hello kids!": the girl and her basket of ten fruits, and the lesson's title over them.
step(HELLO.say, LENGTH.hello, { show: title.map((one) => one.id) });

FRUITS.forEach((fruit, n) => {
  const words = WORDS[fruit.id];
  const final = n === FRUITS.length - 1;
  const name = sign(cap(fruit.id), words.word, words.hindi, fruit.word, final ? LAST.name : TIMES.name);
  objects.push(...name);
  const show = name.map((one) => one.id);
  if (final) {
    // The last picture: the basket in the middle again, all ten in colour, under the title.
    const again = sign('All', HELLO.word, HELLO.hindi, HELLO.color, LAST.title);
    objects.push(...again);
    show.push(...again.map((one) => one.id));
  }
  // "This is an apple. The apple is red.": that one comes out of the basket, and its name over it.
  step(words.say, final ? LENGTH.last : LENGTH.fruit, { show });
});

const stage = {
  id: STAGE,
  _comment:
    'The page the fruit basket is on (tools/build/fruits.js): one soft cream all round, overhead and underfoot, and on it one low table, ' +
    'a girl, her basket of ten fruits and a round card, all drawn by app/src/builders/phaltokri.js. Nothing else: the fruit that is named is the thing to look at. ' +
    'Written by tools/build/fruits.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-4 9 8', color: '#fff4e2', intensity: 2.0,
    _comment: 'To the left of the child and behind them: the front of every fruit is in the light, and shadows fall back and to the right, on the table.',
  },
  light: { sky: '#fff8ec', ground: '#f3e2c2', intensity: 0.5 },
  shadows: true,
  shadow: {
    extent: 8, mapSize: 3072, centre: '0 0 -1.9', contact: 0.3, contactLift: 0.024,
    _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.',
  },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a5a22', strength: 0.22 } },
    { build: 'phaltokri', position: '0 0 0', contact: false },
  ],
};

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'The names of ten fruits and the colour of each, as a small story on a plain cream page. A girl has a flat basket of fruit. ' +
    '"Hello kids!": she waves beside it, all ten in it, under the title. Then each fruit as it is named: it jumps out of the basket to the middle of the picture and is big, ' +
    'under its name in solid letters and in Hindi, while the others wait in the basket, pale. When the voice says its second sentence a round card behind it fills with its colour, and the sentence is seen ' +
    '(the apple, the papaya and the pomegranate open to show their insides; the banana\'s peel folds down; a crown drops on the mango and the others bow; the orange rolls and shows its segments; ' +
    'a grape drops into the girl\'s hand; the watermelon rolls in and gives up a red slice; the pineapple\'s crown springs up; the strawberry stands small beside the watermelon and then grows). ' +
    'Then it goes back to the basket in full colour. The lesson has no closing line, so the last step is held longer: the basket comes back to the middle, all ten in colour, under the title. ' +
    'Every fruit is far bigger than life so that it can be seen from a bench. ' +
    'The table, the girl, the basket and the fruits are drawn and moved by app/src/builders/phaltokri.js to the plan in app/src/builders/phaltokri-plan.js. ' +
    'Words and layout both come from `npm run content:fruits` (tools/build/fruits.js): change them there.',
  objects,
  steps,
};

// The place is this lesson's own. A file of that name which this tool did not write is some other lesson's place: leave it be.
const standing = await fs.readFile(stageFile(STAGE), 'utf8').then(JSON.parse, () => null);
if (standing && !String(standing._comment ?? '').includes('tools/build/fruits.js')) {
  throw new Error(`app/stages/${STAGE}.json is not this lesson's place: choose another name for it`);
}
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((one) => one.duration / 1000).join(' ')} s); words ${HEIGHT} m high`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
