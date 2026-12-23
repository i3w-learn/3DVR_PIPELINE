#!/usr/bin/env node
/**
 * Lay out the rhyme "Row, Row, Row Your Boat" as a little play on one plain
 * page, and write its place.
 *
 *   node tools/build/rhymerowboat.js
 *     writes app/stages/naavdhara.json and app/lessons/eng-nur-rhyme-rowboat.json
 *
 * The place (app/stages/naavdhara.json): one soft morning blue all round
 * (app/src/builders/studio.js) and nothing in it. The lesson was played in a
 * village stream before (app/stages/streamride.json, still there): palms,
 * huts and hills all round, the boat seen only from inside, nobody rowing it.
 *
 * The play (`naavnatak`, app/src/builders/naavnatak.js): a ribbon of blue toy
 * water across the picture, a red rowing boat seen from the side, and a child
 * in it who rows. A step is a line of the rhyme, and it is ACTED as it is said:
 *
 *   1 hello     the child waves from the bank, walks to the boat, slips the
 *               rope, jumps in and takes the oars; the title at its words
 *   2 ROW       one stroke of the oars at each "row"; at "boat" the child pats
 *               the boat and it shines; then easy strokes on
 *   3 STREAM    the oars rest, the boat glides, a leaf floats by, the child
 *               trails a hand in the water, the ducks come down the stream
 *   4 MERRILY   one merry thing at each "merrily"
 *   5 DREAM     dusk, slow stars, the child leans back, the boat floats up
 *   6           the whole rhyme, every act again at its own words
 *   7 BYE BYE   the boat goes away down the stream, the ducks after it
 *
 * WHEN EACH WORD IS SAID is in TIMES below, for each language, in seconds from
 * the start of its clip. They were read off the clips (where each burst of
 * sound begins, and where the short clips' words come again in the long one).
 * If the voice is recorded again they must be read again. The English,
 * Marathi and Odia clips of the whole rhyme say "merrily" five times and the
 * Hindi one six, though four are written; the play has a merry thing for each.
 *
 * The one sound of its own is the duck's quack, at second 2.5 of step 3.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-rhyme-rowboat';
const STAGE = 'naavdhara';
/** The page: a fresh morning blue, and the soft violet it turns to at "a dream". */
const DAY = '#cfeffa', DUSK = '#8074c4';

const LINE = {
  one: 'Row, row, row your boat,',
  two: 'Gently down the stream.',
  three: 'Merrily, merrily, merrily, merrily,',
  four: 'Life is but a dream.',
};

/* ------------------------------------------------------- when it is said */

/**
 * hello  "hello", and where the name of the rhyme begins
 * row    each "row"; `boat` is "your boat"; `again` is "row the boat" in the
 *        meaning that hi, mr and or say after the line
 * glide  "gently"
 * merry  each "merrily", then each "happily" of the meaning
 * dream  "life", "dream"
 * all    the same, in the clip of the whole rhyme
 * bye    "well done", "bye bye", "little boat"
 */
const TIMES = {
  en: {
    hello: [0.45, 3.25],
    row: [0.45, 1.15, 1.8], boat: [2.8, 3.9], again: [],
    glide: 0.45,
    merry: [0.45, 1.15, 1.9, 2.65, 3.35],
    dream: [0.45, 1.55],
    all: { row: [2.55, 3.05, 3.7], boat: [4.4, 5.0], glide: 5.05, merry: [6.75, 7.25, 8.05, 8.5, 9.15], dream: [10.0, 11.0] },
    bye: [0.45, 1.75, 2.9],
  },
  hi: {
    hello: [0.3, 3.75],
    row: [0.3, 0.9, 1.8], boat: [2.4, 3.05], again: [3.15, 4.05],
    glide: 0.3,
    merry: [0.3, 1.35, 2.5, 3.25, 4.3, 5.4],
    dream: [0.3, 1.35],
    all: { row: [2.15, 2.85, 3.45], boat: [4.0, 4.6], glide: 4.7, merry: [6.3, 7.25, 8.35, 9.25, 10.05, 11.05], dream: [12.0, 13.1] },
    bye: [0.3, 1.45, 1.9],
  },
  mr: {
    hello: [0.2, 5.0],
    row: [0.3, 1.05, 2.05], boat: [2.8, 4.2], again: [4.4, 5.75],
    glide: 0.4,
    merry: [0.3, 1.5, 2.4, 3.4, 4.35, 5.6, 6.85, 7.75],
    dream: [0.2, 1.7],
    all: { row: [2.0, 2.75, 3.45], boat: [4.15, 4.8], glide: 4.9, merry: [6.8, 7.65, 8.6, 9.5, 10.5], dream: [11.6, 13.1] },
    bye: [0.3, 1.8, 2.6],
  },
  or: {
    hello: [0.3, 4.65],
    row: [0.3, 1.05, 1.7], boat: [2.35, 3.0], again: [3.1, 4.2],
    glide: 0.3,
    merry: [0.3, 1.05, 1.85, 2.7, 3.75, 4.6, 5.5, 6.4],
    dream: [0.3, 1.75],
    all: { row: [2.95, 3.9, 4.55], boat: [5.05, 5.65], glide: 5.75, merry: [7.9, 8.85, 9.45, 10.4, 11.55], dream: [12.45, 14.1] },
    bye: [0.3, 1.65, 2.3],
  },
};

/** Who is merry at each "merrily", in turn; then round again, the frog home on its first leaf. */
const WHO = ['child', 'fish', 'ducks', 'frog', 'all', 'child', 'fish', 'ducks'];
/** Merry things after the voice has stopped, to the end of the step: a quiet echo of the line. */
const ECHO = { en: [[4.6, 'child'], [5.6, 'fish'], [6.6, 'ducks'], [7.6, 'child']], hi: [[6.5, 'fish'], [7.4, 'ducks'], [8.2, 'child']], mr: [], or: [[7.6, 'child']] };

const r2 = (n) => Math.round(n * 100) / 100;
/** More easy strokes, from second `from`, every `every` seconds, the last over a good second before `end`. */
const easy = (from, end, every = 1.15) => { const list = []; for (let t = from; t + every + 0.9 < end; t += every) list.push(r2(t)); return list; };
/** The merry acts of a line, and a light stroke at those that leave the oars in the child's hands. */
const merry = (times, more = []) => {
  const list = [...times.map((t, i) => [t, WHO[i]]), ...more];
  return { merry: list, strokes: list.filter(([, who]) => !['child', 'all'].includes(who)).map(([t]) => t) };
};

/** What is played on each step in one language. `long(n)` is step n's length in seconds. */
function play(lang, long) {
  const at = TIMES[lang], all = at.all;
  const gladAt = r2(all.dream[1] + 3.6);
  return [
    [{ act: 'hello', from: 0, to: long(1), words: at.hello, line: 'title', lineAt: at.hello[1] }],
    [{
      act: 'row', from: 0, to: long(2), words: at.boat, line: 'row', lineAt: at.row[0],
      strokes: [...at.row, ...at.again, ...easy((at.again.at(-1) ?? at.boat[1] - 0.9) + 1.25, long(2))],
    }],
    [{ act: 'glide', from: 0, to: long(3), line: 'glide', lineAt: at.glide }],
    [{ act: 'merry', from: 0, to: long(4), line: 'merry', lineAt: at.merry[0], ...merry(at.merry, ECHO[lang]) }],
    [{ act: 'dream', from: 0, to: long(5), words: at.dream, line: 'dream', lineAt: at.dream[0] }],
    [
      { act: 'ready', from: 0, to: r2(all.row[0] - 0.05) },
      { act: 'row', from: r2(all.row[0] - 0.05), to: r2(all.glide - 0.05), words: all.boat, strokes: all.row, line: 'row' },
      { act: 'glide', from: r2(all.glide - 0.05), to: r2(all.merry[0] - 0.05), line: 'glide' },
      { act: 'merry', from: r2(all.merry[0] - 0.05), to: r2(all.dream[0] - 0.05), line: 'merry', ...merry(all.merry) },
      { act: 'dream', from: r2(all.dream[0] - 0.05), to: gladAt, words: all.dream, line: 'dream' },
      { act: 'cheer', from: gladAt, to: long(6), line: 'title' },
    ],
    [{ act: 'bye', from: 0, to: long(7), words: at.bye, line: 'bye', lineAt: at.bye[1], strokes: [0.1, 1.2, 2.3].map((d) => r2(at.bye[2] + d)) }],
  ];
}

/* ----------------------------------------------------------- the lesson -- */

const SAY = [
  { en: 'Hello kids! Let\'s say a rhyme: Row Row Row Your Boat.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Row Row Row Your Boat.' },
  rhymeSay(LINE.one, 'नाव चलाओ, नाव चलाओ,'),
  rhymeSay(LINE.two, 'धीरे-धीरे धारा के साथ।'),
  rhymeSay(LINE.three, 'खुशी-खुशी, खुशी-खुशी,'),
  rhymeSay(LINE.four, 'जीवन है एक सपना।'),
  {
    en: 'Now let\'s say it all together! Row, row, row your boat, gently down the stream. Merrily, merrily, merrily, merrily, life is but a dream.',
    hi: 'अब सब मिलकर बोलो! Row, row, row your boat, gently down the stream. Merrily, merrily, merrily, merrily, life is but a dream.',
  },
  { en: 'Well done, kids! Bye bye, little boat!', hi: 'शाबाश बच्चो! टाटा, छोटी नाव!' },
];

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const tables = await loadTables();
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const say of SAY) step(say, rhymeLength(say.en), { show: ['boatPlay'] });

const seconds = steps.map((s) => s.duration / 1000);
const parts = Object.fromEntries(Object.keys(TIMES).map((lang) => [lang, play(lang, (n) => seconds[n - 1])]));

const stage = {
  id: STAGE,
  _comment:
    'The page the rhyme "Row, Row, Row Your Boat" is played on: one soft morning blue all round, and nothing in it. The lesson lays the stream, the banks and the boat on it, and turns it to dusk for "a dream" ' +
    '(app/src/builders/naavnatak.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/rhymerowboat.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Low, so the colours stay bright and are not washed out.' },
  sun: { position: '-3 6 6', color: '#fff3df', intensity: 1.35, _comment: 'From in front and above, a little to the left: every face is in the light.' },
  light: { sky: '#eef7ff', ground: '#cfe6d8', intensity: 0.7 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 0.8 -2.8', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: DAY, shade: '#3b6a86', strength: 0, floor: 0.1 } },
  ],
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Row, Row, Row Your Boat", a line a step, as a little play on one plain page (app/stages/naavdhara.json, app/src/builders/naavnatak.js): a ribbon of blue toy water runs across the picture, and a smiling child rows a red boat on it, seen from the side. ' +
    'The child waves from the bank, jumps in and takes the oars; one stroke at each "row" and a pat for "your boat" (ROW); the oars rest and the boat glides with the stream (STREAM); one merry thing at each "merrily": the child, a fish, the ducks, a frog, all of them (MERRILY); ' +
    'the page turns to dusk and the boat floats up among clouds (DREAM); then the whole rhyme, every act again at its own words; and the boat goes away down the stream, small, with the ducks after it. ' +
    'When each word is said in each language is in TIMES in tools/build/rhymerowboat.js, read off the clips: change words, layout and times there. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. The duck quacks once, in step 3.',
  objects: [{
    id: 'boatPlay', build: 'naavnatak', contact: false, sound: 'duck.mp3',
    params: { parts: JSON.stringify(parts), lengths: JSON.stringify(seconds), day: DAY, dusk: DUSK, quackStep: 3, quack: 2.5 },
    position: '0 0 0',
  }],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
