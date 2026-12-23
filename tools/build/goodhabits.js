#!/usr/bin/env node
/**
 * Lay the good habits lesson out as one child's good day on a plain page.
 *
 *   node tools/build/goodhabits.js     writes app/stages/aadatpage.json
 *                                      and app/lessons/evs-nur-good-habits.json
 *
 * One page of one soft colour, one low stand close to the child, and one
 * little girl who does every habit at the moment the voice names it, with
 * only the one or two things that habit needs, big and close:
 *
 *   1 hello     she stretches awake and waves; the day's things peep up in a row
 *   2 brush     teeth, foam; the sun at "morning"; the moon, and her night suit, at "night"
 *   3 wash      soap, foam and the tap; a plate of food for "before we eat", a small door for "after the toilet"
 *   4 bath      a tub of foam and a mug of water; a big towel, and her hair rubbed dry
 *   5 comb      a funny mess, laid neat stroke by stroke; a hand mirror
 *   6 food      fruit hops, vegetables hop; she bites the apple, munches the carrot, thumbs up
 *   7 milk      a big glass goes down; a white lip and a strong arm
 *   8 greet     namaste to her grandparents; "please" for a sweet; "thank you" when she has it
 *
 * The play is app/src/builders/aadatplay.js, its people aadat-folk.js and its
 * things aadat-things.js. WHEN each thing happens is `TIMES` below, for each
 * language, measured on the clips.
 *
 * (The lesson was once played in a photographed home. Those files,
 * app/stages/habithome.json, habithome.js, habitlife.js and habit-plan.js,
 * are still there; other builders use parts of them.)
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). All
 * eight steps say exactly what they have always said, in the same order, so
 * their recorded clips still fit: a clip is named after its step
 * (evs-nur-good-habits-s04.mp3), and adding or moving a step means recording
 * again from that step on. Marathi and Odia come from raw/translations/, as
 * they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-good-habits';
const STAGE = 'aadatpage';

const font = await loadFont();
const tables = await loadTables();
const r3 = (n) => Math.round(n * 1000) / 1000;

/** The stand: its top, and how far off its middle is. One unit of the play (the girl is 1.38 tall) is `size` metres. */
const STAND = { y: 0.46, z: -2.38, size: 1.32 };

/**
 * The words: solid letters in one place, left of the girl's head, one letter
 * height and one colour, the Hindi on a pale card under them. `mid` is the
 * middle of the place and `rows` the feet of the lines, in metres from the
 * top of the stand; `widest` is as far as a line can go before it meets her.
 */
const WORD = { height: 0.19, card: 0.225, mid: -1.02, widest: 1.5, color: '#4a2a9c', rows: [1.62, 1.35], under: 0.275, z: 0.02 };

/**
 * The seconds at which things happen, for each language: read from the clips
 * with the loudness tool of the polish-lesson kit. The four say their words at
 * different moments, and Hindi, Marathi and Odia say "before eating, after
 * the toilet" before "soap".
 */
const washLater = (eat, goes, out, soap) => ({ word: soap, eat, goes, out, wash: [[soap + 0.05, 5.8]], shows: [[eat + 0.1, goes, 0], [5.85, 6.45]], takes: 6.5 });
const TIMES = {
  hello: {
    en: { hello: 0.4, good: 2.65 }, hi: { hello: 0.35, good: 2.15 }, mr: { hello: 0.3, good: 2.3 }, or: { hello: 0.35, good: 2.85 },
  },
  brush: {
    en: { word: 0.6, morning: 1.7, night: 3.05, done: 5.8 }, hi: { word: 0.6, morning: 1.1, night: 2.2, done: 5.6 },
    mr: { word: 0.6, morning: 1.0, night: 2.1, done: 5.6 }, or: { word: 0.6, morning: 1.6, night: 2.6, done: 5.7 },
  },
  wash: {
    en: { word: 0.6, eat: 2.2, goes: 3.3, out: 3.95, wash: [[0.6, 2.25], [4.8, 6.3]], shows: [[2.4, 3.3]], takes: 6.45 },
    hi: washLater(0.3, 1.05, 1.85, 2.75), mr: washLater(0.25, 0.95, 1.8, 2.7), or: washLater(0.4, 1.2, 1.9, 2.75),
  },
  bath: {
    en: { bath: 0.9, towel: 2.4, wrapped: 3.1, dry: 5.8 }, hi: { bath: 1.0, towel: 2.15, wrapped: 2.85, dry: 5.6 }, mr: { bath: 1.0, towel: 2.5, wrapped: 3.2, dry: 5.8 }, or: { bath: 1.4, towel: 2.65, wrapped: 3.35, dry: 5.8 },
  },
  comb: { en: { comb: 0.65 }, hi: { comb: 1.45 }, mr: { comb: 1.0 }, or: { comb: 1.7 } },
  food: { en: { fruit: 1.05, veg: 1.55 }, hi: { fruit: 0.55, veg: 1.05 }, mr: { fruit: 0.65, veg: 1.35 }, or: { fruit: 0.85, veg: 1.55 } },
  milk: { en: { drink: 0.75, milk: 1.35 }, hi: { drink: 0.8, milk: 0.75 }, mr: { drink: 1.1, milk: 1.05 }, or: { drink: 1.05, milk: 1.0 } },
  greet: {
    en: { greet: 0.9, please: 3.1, thank: 3.75 }, hi: { greet: 1.15, please: 3.65, thank: 4.35 }, mr: { greet: 1.2, please: 3.6, thank: 4.45 }, or: { greet: 1.45, please: 4.05, thank: 5.0 },
  },
};

const STEPS = [
  {
    act: 'hello', length: 6500, words: [{ lines: ['GOOD', 'HABITS'], hindi: 'अच्छी आदतें', at: 'good' }],
    say: { en: 'Hello kids! Today we will learn good habits.', hi: 'नमस्ते बच्चो! आज हम अच्छी आदतें सीखेंगे।' },
  },
  {
    act: 'brush', length: 8000, words: [{ lines: ['BRUSH'], hindi: 'दाँत साफ़', at: 'word' }],
    say: { en: 'We brush our teeth every morning and every night.', hi: 'हम रोज़ सुबह और रात को दाँत साफ़ करते हैं।' },
  },
  {
    act: 'wash', length: 8000, words: [{ lines: ['WASH', 'HANDS'], hindi: 'हाथ धोना', at: 'word' }],
    say: { en: 'We wash our hands with soap before we eat and after the toilet.', hi: 'खाने से पहले और शौच के बाद हम साबुन से हाथ धोते हैं।' },
  },
  {
    act: 'bath', length: 8000, words: [{ lines: ['BATH'], hindi: 'नहाना', at: 'bath', until: 'wrapped' }, { lines: ['TOWEL'], hindi: 'तौलिया', at: 'wrapped' }],
    say: { en: 'We take a bath every day and dry ourselves with a towel.', hi: 'हम रोज़ नहाते हैं और तौलिये से बदन पोंछते हैं।' },
  },
  {
    act: 'comb', length: 8000, words: [{ lines: ['COMB'], hindi: 'कंघी', at: 'comb' }],
    say: { en: 'We comb our hair.', hi: 'हम अपने बालों में कंघी करते हैं।' },
  },
  {
    act: 'food', length: 8000,
    words: [{ lines: ['FRUIT'], hindi: 'फल', at: 'fruit' }, { lines: ['VEGETABLES'], hindi: 'सब्ज़ियाँ', at: 'veg', lower: 1 }],
    say: { en: 'We eat fruit and vegetables…', hi: 'हम फल और सब्ज़ियाँ खाते हैं…' },
  },
  {
    act: 'milk', length: 8000, words: [{ lines: ['MILK'], hindi: 'दूध', at: 'milk' }],
    say: { en: '…and we drink our milk.', hi: '…और दूध पीते हैं।' },
  },
  {
    act: 'greet', length: 9500, mid: -1.22,
    words: [
      { lines: ['NAMASTE'], hindi: 'नमस्ते', at: 'greet', until: 'please' },
      { lines: ['PLEASE'], hindi: 'कृपया', at: 'please', until: 'thank' }, { lines: ['THANK', 'YOU'], hindi: 'धन्यवाद', at: 'thank' },
    ],
    say: { en: 'We greet our elders, and we say — please, and thank you.', hi: 'हम बड़ों को नमस्ते कहते हैं, और कहते हैं — कृपया, और धन्यवाद।' },
  },
];

/* ----------------------------------------------------------- the words -- */

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
const GAP = 0.6;
const wideLine = (line) => line.split(' ').reduce((sum, w) => sum + wide(w), 0) + GAP * (line.split(' ').length - 1);

/** Every word of one step: where each run of letters stands and where its card does. The solid letters have no space, so two words on a line are two runs. */
function laid({ act, words, mid = WORD.mid }) {
  return words.map(({ lines, hindi, at: from, until, lower = 0 }) => {
    const height = Math.min(WORD.height, Math.floor((WORD.widest / Math.max(...lines.map(wideLine))) * 1000) / 1000);
    const top = WORD.rows[0] - lower * 0.53;
    const rows = lines.flatMap((line, i) => {
      let left = mid - (wideLine(line) * height) / 2;
      return line.split(' ').map((char) => {
        const row = { char, x: r3(left + (wide(char) * height) / 2), y: r3(top - i * (WORD.rows[0] - WORD.rows[1])) };
        left += (wide(char) + GAP) * height;
        return row;
      });
    });
    return { act, rows, hindi, x: mid, foot: r3(rows.at(-1).y - WORD.under), z: WORD.z, height, card: WORD.card, color: WORD.color, spacing: SPACING, at: from, ...(until ? { until } : {}) };
  });
}

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the good habits are played on: one soft colour all round, overhead and underfoot, and nothing in it. The lesson stands one low oval stand in front of the child, with one little girl on it, ' +
    'and turns the page to a soft evening when the voice says "night". Drawn by app/src/builders/studio.js; the play is app/src/builders/aadatplay.js. WRITTEN BY tools/build/goodhabits.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-3.5 7 6.5', color: '#fff4e2', intensity: 1.2, _comment: 'In front of the stand, above it and to the child\'s left: the face is in the light and the shadow is short.' },
  light: { sky: '#fffaf0', ground: '#f6e2c0', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5, mapSize: 2048, centre: '0 0 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#bfe8e4', shade: '#3a6a70', strength: 0 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ---------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'habitPlay', build: 'aadatplay', contact: false,
  params: {
    acts: STEPS.map((s) => s.act).join(' '), stand: STAND.y, size: STAND.size,
    times: JSON.stringify(TIMES), words: JSON.stringify(STEPS.flatMap(laid)),
  },
  position: at(0, STAND.y, STAND.z),
};
for (const s of STEPS) step(s.say, s.length, { show: [play.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Good habits as one child\'s good day, on a plain page of one soft colour with one low stand (app/src/builders/aadatplay.js). The same little girl does every habit at the moment the voice names it: ' +
    'she stretches awake and waves while the day\'s things peep up; brushes her teeth, by the sun at "morning" and in her night suit under the moon at "night"; washes her hands with soap and foam under a tap, with a plate of food for "before we eat" and a small door for "after the toilet"; ' +
    'sits in a tub of foam, only head, shoulders and arms over it, and dries herself in a big towel; has a funny mess of hair combed neat stroke by stroke; bites an apple and munches a carrot; drinks a big glass of milk that leaves a white lip; ' +
    'and folds her hands to her grandparents, asks for a sweet at "please" and has it at "thank you". ' +
    'One word or pair a step, in one place, in solid letters with its Hindi on a card. The words are part of the play (they come at a different second in each language), so they are in its `words` and not separate objects. ' +
    'All eight steps say what they always said, so their clips still fit. Words, moments and layout come from tools/build/goodhabits.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
for (const w of STEPS.flatMap(laid)) console.log(w.rows.map((r) => r.char).join(' '), 'letters', w.height, 'm');
