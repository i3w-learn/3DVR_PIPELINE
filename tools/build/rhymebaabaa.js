#!/usr/bin/env node
/**
 * Lay out the rhyme "Baa Baa Black Sheep" as a little play on one low round of
 * grass, and write its place.
 *
 *   node tools/build/rhymebaabaa.js     writes app/stages/bhedmaidan.json
 *                                       and app/lessons/eng-nur-rhyme-baabaa.json
 *
 * The place (app/stages/bhedmaidan.json): one soft blue all round, overhead and
 * underfoot, and nothing in it. It was a sheep pen in a hill village
 * (app/stages/bhedbada.json, which is kept but no longer used): stone walls,
 * seven houses, mountains and five white sheep, and the black sheep a small
 * dark patch in the middle of them.
 *
 * The play (`baabaaplay`, app/src/builders/baabaaplay.js; its people are in
 * baabaafolk.js, its sheep, bags, lane, house and words in baabaaset.js). A step is a
 * line of the rhyme, and the line is ACTED as it is said:
 *
 *   1 hello   the child walks in and waves; the sheep trots in and bows
 *   2 ask     two bleats; the wool fluffs up; the child asks, and strokes it
 *   3 bags    two nods; three bags drop, 1, 2, 3
 *   4 master  the first bag hops to him; he tips his cap
 *   5 dame    the second; she curtsies
 *   6 boy     the third; he carries it down the lane to his tiny house
 *   7 whole   the whole rhyme again, each line at its own words; then all sway
 *   8 bye     everyone waves, the sheep baas and jumps, the child hugs it
 *
 * The rhyme is SPOKEN (there is no music). In Hindi, Marathi and Odia each line
 * is said in English and then its meaning, so the act is played, and played
 * again at the meaning. The four clips are of different lengths: WHEN each word is
 * said was measured in each of them and is written in TIMES below.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength, rhymeSay } from '../lib/rhyme.js';
import { ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-rhyme-baabaa';
const STAGE = 'bhedmaidan';
/** The page: a soft sky blue that the black sheep and the green grass both stand clear of. */
const PAGE = '#c4e4f6';

const LINE = {
  one: 'Baa, baa, black sheep, have you any wool?',
  two: 'Yes sir, yes sir, three bags full!',
  three: 'One for the master,',
  four: 'One for the dame,',
  five: 'And one for the little boy who lives down the lane.',
};

/* ------------------------------------------------------------------ when */

/**
 * When each word is said, in seconds from the start of its step, a row for each
 * step: measured from the clips in app/assets/audio/ by where each burst of
 * sound begins, and for the whole rhyme (step 7) by where each line's own short clip is heard
 * again in the long one. `again` is the meaning, said after the English line.
 * Step 7: `one` is the "one" of each of the three gifts; `end` is the end of the voice.
 * The Hindi clip of step 7 says "down the lane" more than once (15.9 to 21.1 s),
 * and the Odia one goes slowly there: the boy is on the lane all that time.
 */
const TIMES = {
  en: [
    { title: 2.6 },
    { baa: [0.45, 1.0], black: 1.6, have: 2.5, wool: 3.05 },
    { yes: [0.4, 1.1], three: 1.95 },
    { one: 0.5, name: 1.0 },
    { one: 0.45, name: 0.85 },
    { one: 0.5, boy: 1.3, lane: 2.05 },
    { baa: [2.65, 3.0], black: 3.4, have: 4.35, yes: [5.45, 6.45], three: 7.25, one: [8.45, 9.6, 10.75], master: 8.75, dame: 10.05, boy: 11.2, lane: 12.15, end: 13.2 },
    { bye: 2.15, black: 3.0 },
  ],
  hi: [
    { title: 4.4 },
    { baa: [0.3, 1.05], black: 1.6, have: 2.9, wool: 3.4, again: { baa: [4.65, 4.95], black: 5.2, have: 6.05, wool: 6.9 } },
    { yes: [0.3, 2.25], three: 3.3, again: { yes: [4.8, 5.45], three: 6.4 } },
    { one: 0.3, name: 1.15 },
    { one: 0.3, name: 1.0 },
    { one: 0.6, boy: 1.4, lane: 2.55, again: { lane: 7.05 } },
    { baa: [2.65, 3.2], black: 4.05, have: 5.1, yes: [6.6, 7.3], three: 8.55, one: [9.95, 11.7, 13.4], master: 10.75, dame: 12.55, boy: 14.45, lane: 15.95, end: 21.1 },
    { bye: 1.45, black: 2.45 },
  ],
  mr: [
    { title: 4.3 },
    { baa: [0.2, 0.9], black: 1.8, have: 2.9, wool: 3.4, again: { baa: [4.3, 4.6], black: 4.8, have: 6.15, wool: 6.85 } },
    { yes: [0.2, 1.3], three: 2.4, again: { yes: [3.55, 4.8], three: 6.95 } },
    { one: 0.25, name: 1.2 },
    { one: 0.2, name: 1.15 },
    { one: 0.6, boy: 1.4, lane: 2.15, again: { lane: 5.55 } },
    { baa: [2.7, 3.55], black: 4.35, have: 5.5, yes: [7.55, 8.55], three: 9.5, one: [11.2, 12.6, 14.5], master: 11.85, dame: 13.7, boy: 15.25, lane: 16.1, end: 18.05 },
    { bye: 2.0, black: 2.8 },
  ],
  or: [
    { title: 5.85 },
    { baa: [0.3, 1.1], black: 1.6, have: 2.85, wool: 3.4, again: { baa: [4.85, 5.2], black: 5.6, have: 6.8, wool: 7.4 } },
    { yes: [0.3, 1.6], three: 3.0, again: { yes: [4.7, 5.65], three: 6.7 } },
    { one: 0.3, name: 1.15 },
    { one: 0.3, name: 0.95 },
    { one: 0.4, boy: 1.4, lane: 2.05, again: { lane: 5.5 } },
    { baa: [2.8, 3.45], black: 3.95, have: 4.8, yes: [7.45, 8.85], three: 10.0, one: [11.95, 13.6, 16.1], master: 12.55, dame: 14.6, boy: 16.9, lane: 18.2, end: 23.1 },
    { bye: 2.9, black: 4.3 },
  ],
};

/** The sheep's real "baa" (app/assets/sfx/sheep.mp3): on the step of the first line, at this second of it, between the English and the meaning. */
const CALL = { step: 2, at: 4.2 };

/* ----------------------------------------------------------------- the steps */

const STEPS = [
  { act: 'hello', say: { en: 'Hello kids! Let\'s say a rhyme: Baa Baa Black Sheep.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Baa Baa Black Sheep.' } },
  { act: 'ask', say: rhymeSay(LINE.one, 'बा बा काली भेड़, क्या तुम्हारे पास ऊन है?') },
  { act: 'bags', say: rhymeSay(LINE.two, 'हाँ जी, हाँ जी, तीन थैले भरे!') },
  { act: 'master', say: rhymeSay(LINE.three, 'एक मालिक के लिए,') },
  { act: 'dame', say: rhymeSay(LINE.four, 'एक मालकिन के लिए,') },
  { act: 'boy', say: rhymeSay(LINE.five, 'और एक उस छोटे लड़के के लिए, जो गली में रहता है।'), more: 2600 },
  {
    act: 'whole', more: 2500,
    say: {
      en: 'Now let\'s say it all together! Baa, baa, black sheep, have you any wool? Yes sir, yes sir, three bags full! One for the master, one for the dame, and one for the little boy who lives down the lane.',
      hi: 'अब सब मिलकर बोलो! Baa, baa, black sheep, have you any wool? Yes sir, yes sir, three bags full! One for the master, one for the dame, and one for the little boy who lives down the lane.',
    },
  },
  { act: 'bye', say: { en: 'Well done, kids! Bye-bye, black sheep!', hi: 'शाबाश बच्चो! टाटा, काली भेड़!' } },
];

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'The page the rhyme "Baa Baa Black Sheep" is played on: one soft blue all round, overhead and underfoot, and nothing in it. The lesson lays a low round of grass on it, with a big woolly black sheep, a child, three bags of wool and the three they are for ' +
    '(app/src/builders/baabaaplay.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/rhymebaabaa.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Kept only for its light: the page hides it.' },
  sun: { position: '-3.5 6 6', color: '#fff4e2', intensity: 1.45, _comment: 'From in front and above, a little to the left: every face is in the light, and the curls of the dark wool show.' },
  light: { sky: '#ffffff', ground: '#dfe9c8', intensity: 0.75 },
  shadows: true,
  shadow: { extent: 6.4, mapSize: 2048, centre: '0 0.6 -2.8', contact: 0, _comment: 'The box is the round of grass and no more, so a shadow is drawn sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#35607a', strength: 0, floor: 0.1 } },
  ],
};

/* ---------------------------------------------------------------- the lesson */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, await loadTables(), old);

const play = {
  id: 'blackSheepPlay', build: 'baabaaplay', contact: false,
  sound: 'sheep.mp3',
  params: {
    acts: STEPS.map((s) => s.act).join(' '),
    times: JSON.stringify(TIMES),
    callStep: CALL.step, call: CALL.at,
  },
  position: '0 0 0',
};
for (const s of STEPS) step(s.say, rhymeLength(s.say.en, s.more ?? 1200), { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Baa Baa Black Sheep", a line a step, as a little play on one low round of grass on a plain soft-blue page (app/stages/bhedmaidan.json, app/src/builders/baabaaplay.js). A big black sheep of many woolly puffs, with a kind grey face and a bell, and a child who asks it for wool: ' +
    'it bleats, fluffs up its wool, and is stroked; it nods twice and three bags of wool drop in, 1, 2, 3; the first hops to the master, who tips his cap; the second to the dame, who curtsies; the little boy hugs the third and carries it down his lane to his tiny house; ' +
    'then the whole rhyme, each line acted at its own words; and everyone waves, and the child hugs the sheep. Each line is written up whole in two rows, its key word in colour, with the key word in Hindi under it. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia; the acts go by times measured in each language\'s own clip. ' +
    'Words, times and layout come from tools/build/rhymebaabaa.js: change them there.',
  objects: [play],
  steps,
};

const stageFile = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);
await fs.writeFile(stageFile, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile)}; ${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
