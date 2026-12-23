#!/usr/bin/env node
/**
 * The Hare and the Tortoise (खरगोश और कछुआ), as a toy play on one plain page.
 *
 *   node tools/build/storyharetortoise.js    rewrites app/stages/daudpath.json
 *                                            and app/lessons/eng-lkg-story-hare-tortoise.json
 *
 * ## The one rule
 *
 * The race is always seen from the SIDE. One straight track runs across the
 * picture, the start on the child's left and the finish on the right, and the
 * runners go from left to right: at every moment it is plain who is ahead, and
 * by how much. (An earlier race was seen from the front, and nobody could
 * tell. The one after it was a path that wound away through a forest.)
 *
 * ## What is here
 *
 * A plain cream page; a long low stand of grass close to the child with the
 * track on it; behind it a high bank and one round tree, and a low bank for
 * those who watch. On it a hare and a tortoise,
 * the same two from the first step to the last, and three friends who watch.
 * All of it, and what each of them does at each word, is in
 * app/src/builders/hareplay.js (`racestand`, `racestory`).
 *
 * ## The voice
 *
 * The ten lines are as they were recorded, word for word: no line is new, no
 * clip changes and no step is shorter. The four voices say the same line at
 * different moments, so `TIMES` below holds the second of each word that is
 * acted, for each language, read off the clips. If a clip is ever recorded
 * again, read them again and change them here.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-hare-tortoise';
const STAGE = 'daudpath';
const round = (v) => Math.round(v * 1000) / 1000;

/** The one colour of the page, and the one ink of the words. */
const PAGE = '#ffeecb';
const INK = '#263c86';

/* ----------------------------------------------------- the lines, the words -- */

const STEPS = [
  { key: 'Title', word: 'HARE AND TORTOISE', hindi: 'खरगोश और कछुआ', long: 9000,
    say: { en: 'Hello kids! Let us hear a story. It is called The Hare and the Tortoise.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है खरगोश और कछुआ।' } },
  { key: 'Hare', word: 'HARE', hindi: 'खरगोश', long: 11000,
    say: { en: 'Once there was a hare. He could run very fast. He laughed at the tortoise. You are so slow!', hi: 'एक खरगोश था। वह बहुत तेज़ दौड़ता था। वह कछुए पर हँसा। तुम कितने धीमे हो!' } },
  // A little longer than it was: they walk to the start line before the race can begin.
  { key: 'Tortoise', word: 'TORTOISE', hindi: 'कछुआ', long: 14000,
    say: { en: 'The tortoise walked slowly, step by step. He said, let us have a race!', hi: 'कछुआ धीरे-धीरे, एक-एक कदम चलता था। उसने कहा, चलो, दौड़ लगाते हैं!' } },
  { key: 'Race', word: 'RACE', hindi: 'दौड़', long: 9500,
    say: { en: 'Ready, steady, go! The race began. The hare ran far ahead.', hi: 'एक, दो, तीन, दौड़ो! दौड़ शुरू हुई। खरगोश बहुत आगे निकल गया।' } },
  { key: 'Sleep', word: 'SLEEP', hindi: 'सोना', long: 16628,
    say: { en: 'The tortoise was far behind. I have time for a nap, said the hare. He lay down by the track and fell asleep.', hi: 'कछुआ बहुत पीछे था। खरगोश ने सोचा, मैं थोड़ा सो लेता हूँ। वह रास्ते के किनारे लेटकर सो गया।' } },
  { key: 'Steady', word: 'STEADY', hindi: 'लगातार', long: 11000,
    say: { en: 'The tortoise did not stop. Slowly and steadily, he walked on, past the sleeping hare.', hi: 'कछुआ रुका नहीं। धीरे-धीरे, लगातार, वह सोते हुए खरगोश के पास से आगे निकल गया।' } },
  { key: 'Finish', word: 'FINISH', hindi: 'मंज़िल', long: 12410,
    say: { en: 'On and on he walked, and he reached the finish line!', hi: 'वह चलता रहा, चलता रहा, और मंज़िल तक पहुँच गया!' } },
  // A little longer than it was: after "too late" they all come to the front for the prize.
  { key: 'Wake', word: 'WAKE UP', hindi: 'जागना', long: 14500,
    say: { en: 'The hare woke up. He ran as fast as he could. But it was too late!', hi: 'खरगोश की नींद खुली। वह पूरी तेज़ी से दौड़ा। पर अब बहुत देर हो चुकी थी!' } },
  { key: 'Winner', word: 'WINNER', hindi: 'विजेता', long: 9000,
    say: { en: 'The tortoise won the race! All the animals cheered for him.', hi: 'कछुआ दौड़ जीत गया! सब जानवरों ने उसके लिए तालियाँ बजाईं।' } },
  { key: 'Moral', word: 'SLOW AND STEADY', hindi: 'धीरे-धीरे, लगातार', long: 10000,
    say: { en: 'Slow and steady wins the race. Do not show off, and never stop trying!', hi: 'धीरे-धीरे और लगातार चलने वाला ही जीतता है। घमंड मत करो, और कोशिश मत छोड़ो!' } },
];

/**
 * The second of each acted word in each voice's clip, a step at a time (read
 * off how loud the clips are). `word`: when the written word comes.
 */
const TIMES = {
  en: [
    { word: 3.65, hare: 3.7, tort: 4.65 },
    { word: 1.4, hare: 1.4, run: 2.5, laugh: 4.1, slow: 5.8, slowEnd: 6.7 },
    { word: 0.6, beats: [1.25, 2.05, 2.75], race: 4.2, track: 4.9, raceEnd: 5.4 },
    { word: 2.55, flaps: [0.45, 1.05], go: 1.6, began: 2.4, ran: 3.9, far: 4.45 },
    { word: 6.4, far: 1.35, nap: 3.2, lay: 4.85, asleep: 6.4 },
    { word: 3.35, past: 6.0 },
    { word: 3.4, reach: 3.45 },
    { word: 0.85, woke: 0.85, ran: 2.0, late: 4.3 },
    { word: 1.1, won: 1.1, cheer: 2.85 },
    { word: 0.4, slow: 0.4, show: 2.95, never: 4.3 },
  ],
  hi: [
    { word: 4.2, hare: 4.2, tort: 5.1 },
    { word: 0.5, hare: 0.5, run: 2.6, laugh: 5.2, slow: 6.35, slowEnd: 7.4 },
    { word: 0.3, beats: [0.8, 1.75, 2.45], race: 4.6, track: 5.25, raceEnd: 6.1 },
    { word: 2.8, flaps: [0.25, 1.25, 1.85], go: 2.3, began: 3.5, ran: 5.0, far: 5.65 },
    { word: 6.4, far: 1.05, nap: 3.7, lay: 5.5, asleep: 6.5 },
    { word: 3.3, past: 6.45 },
    { word: 2.6, reach: 3.3 },
    { word: 1.05, woke: 1.05, ran: 2.4, late: 4.5 },
    { word: 0.95, won: 0.95, cheer: 3.3 },
    { word: 0.3, slow: 0.3, show: 4.2, never: 5.6 },
  ],
  mr: [
    { word: 5.25, hare: 5.25, tort: 6.1 },
    { word: 0.5, hare: 0.5, run: 2.3, laugh: 4.6, slow: 5.8, slowEnd: 7.0 },
    { word: 0.2, beats: [0.75, 1.65, 2.4], race: 4.75, track: 5.35, raceEnd: 6.4 },
    { word: 3.95, flaps: [0.25, 1.1, 2.1], go: 2.65, began: 4.45, ran: 5.7, far: 6.2 },
    { word: 7.9, far: 1.2, nap: 3.85, lay: 6.15, asleep: 7.9 },
    { word: 3.25, past: 5.8 },
    { word: 3.5, reach: 4.6 },
    { word: 0.6, woke: 0.6, ran: 2.6, late: 4.6 },
    { word: 1.1, won: 1.1, cheer: 3.6 },
    { word: 0.2, slow: 0.2, show: 2.8, never: 4.4 },
  ],
  or: [
    { word: 5.85, hare: 5.85, tort: 6.8 },
    { word: 1.0, hare: 1.0, run: 3.1, laugh: 6.2, slow: 7.45, slowEnd: 8.5 },
    { word: 0.3, beats: [0.95, 1.85, 2.55], race: 4.7, track: 5.5, raceEnd: 7.2 },
    { word: 3.3, flaps: [0.35, 1.1, 1.85], go: 2.4, began: 3.9, ran: 5.35, far: 5.95 },
    { word: 6.7, far: 1.25, nap: 4.25, lay: 5.75, asleep: 6.7 },
    { word: 2.95, past: 6.2 },
    { word: 3.2, reach: 4.0 },
    { word: 0.95, woke: 0.95, ran: 2.6, late: 5.6 },
    { word: 1.1, won: 1.1, cheer: 3.6 },
    { word: 0.5, slow: 0.5, show: 2.95, never: 4.7 },
  ],
};

/* ------------------------------------------------------------ the words -- */

const font = await loadFont();
const tables = await loadTables();

/** Every word: the same height, the same place over the middle of the track, the same ink, its Hindi under it. */
const WORD = { y: 2.8, z: -2.9, tall: 0.31, deep: 0.05, gap: 0.42, hindi: 2.29, card: 0.48 };

function word({ key, word: text, hindi }) {
  const parts = text.split(' ');
  const wide = parts.map((one) => WORD.tall / letterHeight(font, one, Infinity, 1));
  let left = -(wide.reduce((sum, w) => sum + w, 0) + WORD.gap * WORD.tall * (parts.length - 1)) / 2;
  const made = parts.map((one, i) => {
    const x = left + wide[i] / 2;
    left += wide[i] + WORD.gap * WORD.tall;
    return {
      id: `word${key}${parts.length > 1 ? i + 1 : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: one, height: WORD.tall, depth: WORD.deep, drop: 0, color: INK, float: false, shadow: false, spacing: 0.07 },
      position: at(round(x), WORD.y, WORD.z),
    };
  });
  // (A space at each end keeps the last curl of a letter clear of the edge of its picture.)
  made.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: ` ${hindi} `, height: WORD.card, bare: true, ink: INK },
    position: at(0, WORD.hindi, WORD.z),
  });
  return made;
}

/* ----------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const written = STEPS.map(word);
const ids = written.map((made) => made.map((one) => one.id));
STEPS.forEach((one, i) => step(one.say, one.long, { show: ['racePlay', ...ids[i]] }));

const play = {
  id: 'racePlay', build: 'racestory', contact: false,
  params: {
    lengths: JSON.stringify(steps.map((one) => one.duration / 1000)),
    times: JSON.stringify(TIMES),
    words: JSON.stringify(ids),
  },
  position: '0 0 0',
};

const stage = {
  id: STAGE,
  _comment:
    'The place of The Hare and the Tortoise: a plain cream page, a pale oval of light, and close to the child one long low stand of grass with a straight race track on it, seen from the side: the start on the left, the finish on the right. Behind the track, a high bank beside one round tree, where the hare sleeps well above the tortoise\'s back, and past the finish a low bank for those who watch. Nothing else. ' +
    'The runners, their friends, the posts and the ribbon are the lesson\'s. Drawn by app/src/builders/studio.js and hareplay.js (`racestand`). WRITTEN BY tools/build/storyharetortoise.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42 },
  sun: { position: '-2.2 7 5', color: '#fff4e2', intensity: 1.15, _comment: 'High and in front, a little to the left: every face is in the light and a soft shadow lies under each foot.' },
  light: { sky: '#ffffff', ground: '#f6e2bd', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0.6 -2.5', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a6a3a', strength: 0.2, floor: 0.1 } },
    { build: 'racestand', position: '0 0 0', contact: false },
  ],
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hare and the Tortoise as a toy play on one plain page, the race always seen from the side: one straight track across the picture, start on the left, finish on the right, so it is plain at every moment who is ahead (app/src/builders/hareplay.js). ' +
    'They come in and wave; the hare runs to the right end and back in a blur and laughs, and the tortoise only blinks; the tortoise takes three slow steps, asks for a race, and the posts and the ribbon pop up; ready, steady, go, and the hare is far ahead; he looks back, yawns, lies down under the tree and sleeps; ' +
    'the tortoise walks on past him and is ahead; his nose breaks the ribbon; the hare wakes, tears along and skids to a stop, too late; the tortoise stands on a winner\'s block with a medal while the squirrel, the bird and the little deer jump and clap; and the hare lowers his ears, shakes his foot, and they wave together. ' +
    'It is one play, not ten: each step begins exactly where the last one ended. The acts go by the second of each spoken word in each of the four languages (`TIMES` in tools/build/storyharetortoise.js). ' +
    'Covers the sheet\'s LKG English "Story: The Hare and the Tortoise" and UKG Hindi "कहानी: खरगोश और कछुआ". Place, words and times come from tools/build/storyharetortoise.js: change them there.',
  objects: [play, ...written.flat()],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
