#!/usr/bin/env node
/**
 * Lay out the rhyme "Hickory Dickory Dock" as a little play on a plain page,
 * and write its place.
 *
 *   node tools/build/rhymehickory.js
 *     writes app/stages/chuhaghadi.json and app/lessons/eng-nur-rhyme-hickory.json
 *
 * The place (app/stages/chuhaghadi.json): one soft peach all round
 * (app/src/builders/studio.js). It was a hall in an old house
 * (app/stages/havelihall.json, kept but no longer used), where the mouse was a
 * speck on the carpet and the clock a small dark thing on the far wall.
 *
 * The play (`ghadichuha`, app/src/builders/ghadichuha.js): a tall smiling toy
 * clock with ledges up its side, and a small round mouse. A step is a line of
 * the rhyme and the line is ACTED as it is said:
 *
 *   1 hello   the mouse scampers in, waves, and looks up at the clock (five to one)
 *   2         the pendulum swings once to each word and the mouse's head with it; at "dock" it crouches
 *   3 up      at "ran" it runs up the clock, ledge to ledge, and sits by the bell
 *   4 one     the long hand comes to 12 at "struck"; at "one" a big 1 pops up; the bell swings with the chime; the mouse jumps
 *   5 down    at "ran" it runs down, puffs, and giggles
 *   6         the three swings again; it pats the clock
 *   7         all of it again, each act at its own word
 *   8 bye     tick, tock; the mouse waves, runs behind the clock and peeps out; the clock shuts its eyes
 *
 * THE CHIME is app/assets/sfx/clockchime.mp3, at second 2.4 of step 4 as it
 * has always been: carried by an unseen `soundsource`. It falls just after
 * "one" in the English line. Step 7 has no chime sound and never had.
 *
 * THE TIMES below were read off the clips (loudness by window, and each short
 * line's own clip found inside the long one of step 7). The clips say the
 * words at different seconds in each language. If a clip is ever recorded
 * again, read them again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-rhyme-hickory';
const STAGE = 'chuhaghadi';
const PAGE = '#ffe0bd';
/** The second of step 4 the chime sounds. */
const CHIME = 2.4;

/**
 * Seconds from the start of the step.
 *   s2, s6   Hickory, dickory, dock        s3, s5   ran
 *   s4       struck, one                   s8       tick, tock; bye
 *   s7       the three words · ran (up) · the clock · struck · one · ran (down) · the three words
 */
const TIMES = {
  en: {
    s2: [0.45, 1.15, 1.8], s3: [1.15], s4: [1.2, 1.45], s5: [1.1], s6: [0.45, 1.2, 1.85],
    s7: { h1: [2.8, 3.4, 4.05], run1: 5.15, clock2: 6.75, struck: 7.15, one: 7.5, run2: 8.75, h2: [9.5, 10.0, 10.6] },
    s8: { tick: [2.35, 2.65], bye: 3.05 },
  },
  hi: {
    s2: [0.3, 0.9, 1.55], s3: [0.85], s4: [0.8, 1.1], s5: [0.85], s6: [0.3, 0.95, 1.65],
    s7: { h1: [2.2, 2.9, 3.6], run1: 4.75, clock2: 6.65, struck: 8.2, one: 8.55, run2: 10.2, h2: [11.4, 11.75, 12.05] },
    s8: { tick: [1.75, 2.05], bye: 2.5 },
  },
  mr: {
    s2: [0.2, 1.25, 1.95], s3: [0.9], s4: [1.05, 1.3], s5: [0.9], s6: [0.2, 1.0, 1.9],
    s7: { h1: [2.4, 3.15, 3.9], run1: 5.05, clock2: 6.85, struck: 8.7, one: 9.0, run2: 10.1, h2: [11.0, 11.7, 12.45] },
    s8: { tick: [1.9, 2.2], bye: 2.9 },
  },
  or: {
    s2: [0.35, 1.05, 1.8], s3: [1.1], s4: [1.2, 1.65], s5: [1.1], s6: [0.3, 1.05, 1.8],
    s7: { h1: [2.65, 3.5, 4.5], run1: 5.95, clock2: 8.15, struck: 8.95, one: 9.25, run2: 11.35, h2: [12.55, 13.35, 14.1] },
    s8: { tick: [1.8, 2.2], bye: 2.8 },
  },
};

const LINE = {
  one: 'Hickory, dickory, dock,',
  two: 'The mouse ran up the clock.',
  three: 'The clock struck one,',
  four: 'The mouse ran down,',
  five: 'Hickory, dickory, dock.',
};
const WHOLE = 'Hickory, dickory, dock, the mouse ran up the clock. The clock struck one, the mouse ran down, hickory, dickory, dock.';

/** What is said, and the room each step keeps after it (ms). */
const STEPS = [
  { say: { en: 'Hello kids! Let\'s say a rhyme: Hickory Dickory Dock.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Hickory Dickory Dock.' } },
  { say: rhymeSay(LINE.one, 'टिक टिक करती घड़ी,') },
  { say: rhymeSay(LINE.two, 'चूहा घड़ी पर ऊपर चढ़ा।') },
  { say: rhymeSay(LINE.three, 'घड़ी ने एक बजाया,'), room: 2500, chime: true },
  { say: rhymeSay(LINE.four, 'चूहा नीचे भागा,') },
  { say: rhymeSay(LINE.five, 'टिक टिक करती घड़ी।') },
  { say: { en: `Now let's say it all together! ${WHOLE}`, hi: `अब सब मिलकर बोलो! ${WHOLE}` }, room: 2500 },
  { say: { en: 'Well done, kids! Tick tock, bye bye!', hi: 'शाबाश बच्चो! टिक टिक, टाटा!' } },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the rhyme "Hickory Dickory Dock" is played on: one soft peach all round, overhead and underfoot, and nothing in it. The lesson stands one low stand in front of the child, a pale round of light behind it, and on it a tall toy clock and a mouse ' +
    '(app/src/builders/ghadichuha.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/rhymehickory.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: a bright sky washes the colours out.' },
  sun: { position: '-3.5 6.5 6', color: '#fff4e2', intensity: 1.1, _comment: 'From in front and above, to the left: both faces are in the light and the clock\'s shadow falls short, back and to the right.' },
  light: { sky: '#fffaf0', ground: '#f6d3ac', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0.3 0.8 -2.7', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#9a6a3a', strength: 0 } },
  ],
};

const file = lessonFile(LESSON);
const tables = await loadTables();
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'hickoryPlay', build: 'ghadichuha', contact: false,
  params: { times: JSON.stringify(TIMES), chime: CHIME },
  position: '0 0 0',
};
/** Nothing to see: it carries the chime, from where the bell hangs. */
const bell = {
  id: 'clockChime', build: 'soundsource', contact: false, castShadow: false,
  position: '0.83 2.8 -2.7',
  perform: { path: [{ t: 0, at: [0.83, 2.8, -2.7], stop: true }], calls: CHIME },
  sound: 'clockchime.mp3',
};
for (const s of STEPS) step(s.say, rhymeLength(s.say.en, s.room ?? 1200), { show: s.chime ? [play.id, bell.id] : [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Hickory Dickory Dock", a line a step, as a little play on a plain peach page (app/stages/chuhaghadi.json, app/src/builders/ghadichuha.js): a tall smiling toy grandfather clock with ledges up its side, and a small round grey mouse. ' +
    'The mouse scampers in and waves; the pendulum swings once to each of "Hickory, dickory, dock"; the mouse runs up ledge by ledge; the hands come to one o\'clock, a big 1 pops up, the bell swings once with the chime (clockchime.mp3, second 2.4) and the mouse jumps; ' +
    'it runs down, puffs and giggles; it pats the clock; then the whole rhyme, every act again at its own word; and it waves, runs behind the clock and peeps out while the clock shuts its eyes. ' +
    'Each line is written whole to the left of the clock, its key word in blue, with its Hindi under it. The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia; the seconds of the words, by language, are in tools/build/rhymehickory.js: change words and times there.',
  objects: [play, bell],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
