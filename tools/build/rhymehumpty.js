#!/usr/bin/env node
/**
 * Lay out the rhyme "Humpty Dumpty" as a little play on a plain page, and
 * write its place.
 *
 *   node tools/build/rhymehumpty.js     writes app/stages/qila.json and
 *                                       app/lessons/eng-lkg-rhyme-humpty.json
 *
 * The place (app/stages/qila.json, used by this lesson only): one soft blue
 * all round, overhead and underfoot (app/src/builders/studio.js), and nothing
 * in it. It was a red fort with a gate, towers and palms, and Humpty on it was
 * a tenth of the picture high.
 *
 * The play (`humptyplay`, app/src/builders/humptyplay.js; its cast is built in
 * humptyfolk.js) is on one low round lawn close in front of the child, a pale
 * round of light behind it: one low brick wall a little right of the middle,
 * and Humpty. A step is a line of the rhyme and is ACTED as it is said:
 *
 *   1 hello     Humpty walks in, waves, bows at his name and shows us his wall
 *   2 WALL      he hops up, and sits down at "sat"; he swings his legs and hums
 *   3 FALL      he rocks too far, tips over, turns once in the air and lands
 *               sitting on the grass: stars go round, one crack shows
 *   4 HORSES    the two horses trot in from the left and look down at him
 *   5 MEN       three of the king's men march in from the right, salute, gather
 *   6 TOGETHER  they press the crack shut and it springs open, twice; at
 *               "again" they step back, scratch and shake their heads
 *   7 HUG       a boy, a girl and a rabbit run in, hug him, wind a bandage
 *               round and round and tie it; he smiles, stands up, all cheer
 *   8           the bandage comes off for the telling and the whole rhyme is
 *               acted again, line by line, with the kind ending after it
 *   9 bye       he sits safely on the GRASS with his friends; the king's men
 *               salute and march off, the horses trot off, he blows a kiss
 *
 * He is never shown in pieces: the crack is one line, and it is bandaged.
 *
 * The line being said stands in one place at the upper left, its key word in
 * colour, the key word's Hindi under it.
 *
 * The rhyme is said (not sung) in English in every language, with its meaning
 * after it in Hindi, Marathi and Odia. `WORDS_AT` says when each word an act
 * goes by is said in each language's clip. It was read off the clips with
 * the loudness and find-clip tools of the polish kit; the clips are as they were.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-rhyme-humpty';
const STAGE = 'qila';
const STAGE_FILE = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);

const LINE = {
  one: 'Humpty Dumpty sat on a wall,',
  two: 'Humpty Dumpty had a great fall.',
  horses: "All the king's horses",
  men: "and all the king's men",
  four: "Couldn't put Humpty together again.",
  kind: 'But his friends gave him a big hug and a bandage, and Humpty smiled again!',
};

/** The page: a soft blue that the cream egg, the red bricks and the green coats all stand clear of; and the pale round behind. */
const PAGE = '#a5d5ee', GLOW = '#d6eefa';
/**
 * The lawn's top is 0.5 m up and its middle 2.4 m in front of the child: from
 * a child's eye at 1.25 m the feet on it are just above the bar of words along
 * the bottom of a teacher's flat screen.
 */
const STAND = 0.5;

/* --------------------------------------------------------- when it is said */

/**
 * For each language, by step, in seconds from the start of the step:
 *   1  "Humpty Dumpty" (his name)
 *   2  Humpty Dumpty, sat; then, in the meaning, his name and "sat" again
 *   3  Humpty Dumpty, had, fall
 *   4  all, horses        5  and all, men
 *   6  couldn't, put, together, again
 *   7  friends, hug, bandage, "and Humpty", smiled
 *   8  Humpty Dumpty, sat · Humpty Dumpty, had, fall · all, horses · and all,
 *      men · couldn't, put, together, again · the voice has ended
 *   9  bye bye
 */
const WORDS_AT = {
  en: {
    1: [2.9], 2: [0.45, 1.15], 3: [0.5, 1.65, 2.3], 4: [0.45, 1.3], 5: [0.45, 1.4], 6: [0.45, 1.1, 1.75, 2.4],
    7: [0.9, 2.1, 3.2, 4.05, 4.6],
    8: [2.9, 3.6, 4.95, 5.85, 6.45, 7.35, 8.0, 8.4, 9.2, 9.95, 10.2, 10.9, 11.5, 12.0], 9: [2.55],
  },
  hi: {
    1: [3.55], 2: [0.3, 1.4, 2.75, 4.25], 3: [0.3, 1.6, 2.25], 4: [0.3, 1.05], 5: [0.3, 1.5], 6: [0.3, 0.85, 1.65, 2.5],
    7: [1.0, 2.4, 3.8, 4.9, 5.7],
    8: [1.8, 2.5, 3.95, 5.35, 6.05, 7.0, 8.0, 8.85, 9.85, 10.2, 10.65, 11.55, 12.05, 12.4], 9: [2.25],
  },
  mr: {
    1: [4.8], 2: [0.3, 1.7, 3.7, 5.5], 3: [0.3, 2.05, 2.7], 4: [0.2, 1.35], 5: [0.2, 1.4], 6: [0.2, 0.95, 1.9, 2.65],
    7: [1.1, 2.6, 3.9, 5.65, 6.3],
    8: [2.65, 4.0, 5.35, 6.7, 7.4, 8.2, 9.3, 9.95, 11.25, 11.95, 12.55, 13.5, 14.0, 14.4], 9: [2.4],
  },
  or: {
    1: [4.75], 2: [0.35, 1.85, 3.55, 5.4], 3: [0.35, 2.05, 3.0], 4: [0.3, 1.6], 5: [0.3, 2.4], 6: [0.35, 1.0, 2.35, 3.2],
    7: [1.45, 3.05, 5.05, 6.4, 7.2],
    8: [3.1, 4.6, 6.5, 8.15, 9.35, 10.2, 11.75, 12.25, 14.15, 15.1, 15.7, 17.95, 18.8, 19.3], 9: [1.6],
  },
};

/* --------------------------------------------------------- what is written */

/** What is written up, a row at a time; the key word stands between stars. */
const WRITTEN = {
  title: { rows: ['*Humpty Dumpty*'], ink: '#1557d6', hindi: 'हम्प्टी डम्प्टी', big: 1.35 },
  again: { rows: ['*Humpty Dumpty*'], ink: '#1557d6', hindi: 'हम्प्टी डम्प्टी' },
  one: { rows: ['Humpty Dumpty', 'sat on a *wall,*'], ink: '#1557d6', hindi: 'दीवार' },
  two: { rows: ['Humpty Dumpty', 'had a great *fall.*'], ink: '#cf1414', hindi: 'गिरना' },
  horses: { rows: ["All the king's", '*horses*'], ink: '#7b2fbe', hindi: 'घोड़े' },
  men: { rows: ["and all the king's", '*men*'], ink: '#0f8a32', hindi: 'सिपाही' },
  four: { rows: ["Couldn't put Humpty", '*together* again.'], ink: '#d6156f', hindi: 'जोड़ना' },
  kind: { rows: ['His friends gave him', 'a big *hug*'], ink: '#00838a', hindi: 'गले लगाना' },
  smile: { rows: ['and Humpty', '*smiled* again!'], ink: '#d6156f', hindi: 'मुस्कुराया' },
  bye: { rows: ['*Bye bye,*', 'Humpty!'], ink: '#1557d6', hindi: 'टाटा' },
};

/* --------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'The page the rhyme "Humpty Dumpty" is played on: one soft blue all round, overhead and underfoot, and nothing in it. The lesson stands one low round lawn in front of the child, a pale round of light behind it, ' +
    'and on the lawn one low brick wall and Humpty (app/src/builders/humptyplay.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/rhymehumpty.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for a little shine on the egg; a bright sky washes the colours out.' },
  sun: { position: '-3.5 7 6.5', color: '#fff3df', intensity: 1.15, _comment: 'In front, above, a little to the left: every face is in the light, and each body throws a short shadow back across the lawn.' },
  light: { sky: '#ffffff', ground: '#d9e6c8', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0.4 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the lawn, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3d6f8f', strength: 0 } },
  ],
};

/* --------------------------------------------------------------- the steps */

// "king's" would be read as "king" and a letter S: the Hindi line is written without the apostrophe.
const sayKings = (line, meaning) => ({ en: line, hi: `${line.replace(/'/g, '').replace('Couldnt', 'Could not')} — ${meaning}` });

/** `extra` is more time for the step, in ms, over the time to say its line. */
const STEPS = [
  { say: { en: 'Hello kids! Let\'s say a rhyme: Humpty Dumpty.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Humpty Dumpty.' }, extra: 1200 },
  { say: rhymeSay(LINE.one, 'हम्प्टी डम्प्टी दीवार पर बैठा,'), extra: 1200 },
  { say: rhymeSay(LINE.two, 'हम्प्टी डम्प्टी धड़ाम से गिरा।'), extra: 1200 },
  { say: sayKings(LINE.horses, 'राजा के सारे घोड़े'), extra: 2600 },
  { say: sayKings(LINE.men, 'और राजा के सारे सिपाही'), extra: 2600 },
  { say: sayKings(LINE.four, 'हम्प्टी को फिर से जोड़ न पाए।'), extra: 2400 },
  { say: { en: LINE.kind, hi: 'पर उसके दोस्तों ने उसे प्यार से गले लगाया, पट्टी बाँधी, और हम्प्टी फिर मुस्कुराया!' }, extra: 1500 },
  {
    say: {
      en: "Now let's say it all together! Humpty Dumpty sat on a wall, Humpty Dumpty had a great fall. All the king's horses and all the king's men couldn't put Humpty together again.",
      hi: 'अब सब मिलकर बोलो! Humpty Dumpty sat on a wall, Humpty Dumpty had a great fall. All the kings horses and all the kings men could not put Humpty together again.',
    },
    extra: 2500,
  },
  { say: { en: 'Well done, kids! Bye bye, Humpty!', hi: 'शाबाश बच्चो! टाटा, हम्प्टी!' }, extra: 1200 },
];

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'humptyPlay', build: 'humptyplay', contact: false,
  // The horse calls once in the fourth step, after the voice, as it always has (humptyplay.js, `neigh`).
  sound: 'horse.mp3',
  params: { stand: STAND, glow: GLOW, neigh: '4 5.2', words: JSON.stringify(WORDS_AT), lines: JSON.stringify(WRITTEN) },
  position: at(0, STAND, 0),
};
// A step keeps the length the lesson file has for it (stepsFor): the lengths are set to the clips.
for (const s of STEPS) step(s.say, rhymeLength(s.say.en, s.extra), { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Humpty Dumpty", a line a step, as a little play on a plain soft-blue page: one low round lawn close to the child, one low brick wall, and Humpty, big, with a kind face (app/src/builders/humptyplay.js, humptyfolk.js). ' +
    'He walks in, waves and bows (Hello); hops up and sits on the wall, swinging his legs (WALL); rocks too far and tumbles to the grass, sitting up with stars round his head and one crack line (FALL); the king\'s two horses trot in (HORSES), three of his men march in and salute (MEN); ' +
    'they press the crack shut and it springs open, and they shake their heads (TOGETHER). A kind ending in every language: his friends hug him, wind a bandage round and he smiles again (HUG). Then the whole rhyme acted again, and bye bye from the grass. He is never in pieces. ' +
    'Each line is written up with its key word in colour and the word in Hindi. The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia; the acts go by the words of whichever clip is playing. ' +
    'Words, times and the place come from tools/build/rhymehumpty.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(STAGE_FILE, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, STAGE_FILE)}; ${path.relative(ROOT, file)}: ${lesson.objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
