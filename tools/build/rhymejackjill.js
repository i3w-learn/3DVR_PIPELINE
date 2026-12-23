#!/usr/bin/env node
/**
 * Lay out the rhyme "Jack and Jill" as a little play on one round toy hill,
 * and write its place.
 *
 *   node tools/build/rhymejackjill.js
 *     writes app/stages/pahadipage.json and app/lessons/eng-nur-rhyme-jackjill.json
 *
 * The place (app/stages/pahadipage.json): one soft sky colour all round and
 * nothing in it (app/src/builders/studio.js). It was a wide green land with
 * trees, bushes and a cottage, seen from the foot of the hill and then from
 * part of the way up: the fall came straight at the child, and the climb was
 * two backs. (That place, app/stages/pahadkuan.json, and its builder,
 * jackjill.js, are still there; this lesson no longer uses them.)
 *
 * The play (`pahadinatak`, app/src/builders/pahadinatak.js): one smooth green
 * hill from the SIDE, a winding path of pale stones, a well with a little roof
 * on its top, and Jack, Jill and a red pail, all built by hand in one style.
 * Up is up, down is down, and everybody stays in the picture:
 *
 *   1 hello   they come round the foot of the hill hand in hand, and wave
 *   2 HILL    a hop as each is named; up the path step by step, a rest and a
 *             look at the well halfway, and on to the top
 *   3 WATER   the pail goes down the well, Jill winds it up full
 *   4 FELL DOWN  Jack slips, the water flies, he rolls to the foot; he holds
 *             his head, a bump comes up and stars go round it
 *   5 TUMBLING   Jill reaches out, slips and rolls after him; the pail comes
 *             last and is a hat
 *   6 FINE    they pull each other up, dust off, laugh, dance round
 *   7         the whole rhyme, each act again at its own words
 *   8         a wave, and hand in hand up the path again
 *
 * WHEN each thing happens is `SAID` below: the moments the words are said in
 * each language, in seconds from the start of the step, measured on the clips
 * (the loudness of each clip, and for step 7 where each line's own clip is
 * heard again in it). The Hindi, Marathi and Odia clips say the English line
 * and then its meaning; where the meaning tells the fall or the tumble once
 * more ("fell down", "came rolling"), `again` is when, and it is acted once
 * more too. The meanings say "slipped and fell" for "broke his crown": no hurt.
 *
 * The lengths of the steps are kept as they are in the lesson file; step 2 is
 * long because the child once walked up the hill in it, and is now filled by
 * the climb.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { rhymeLength, rhymeSay } from '../lib/rhyme.js';

const LESSON = 'eng-nur-rhyme-jackjill';
const STAGE = 'pahadipage';
const PAGE = '#bfe5fb';

const LINE = {
  one: 'Jack and Jill went up the hill,',
  two: 'To fetch a pail of water.',
  three: 'Jack fell down and broke his crown,',
  four: 'And Jill came tumbling after.',
};
const joined = `${LINE.one} ${LINE.two.replace(/^To/, 'to')} ${LINE.three} ${LINE.four.replace(/^And/, 'and')}`;

/** When the words of each step are said, language by language. */
const SAID = {
  en: [
    { title: 2.68 },
    { jack: 0.4, jill: 0.95, go: 1.75 },
    { first: 0.44, water: 1.6 },
    { first: 0.44, fell: 0.8, crown: 2.24 },
    { first: 0.48, came: 1.16, tumbling: 1.52 },
    { up: 0.48, fine: 2.5, laugh: 3.4 },
    { jack: 2.36, first2: 4.76, water: 5.78, first3: 6.64, fell: 7.0, crown: 8.36, first4: 9.0, came: 9.6, tumbling: 10.08 },
    { bye: 1.96 },
  ],
  hi: [
    { title: 4.52 },
    { jack: 0.32, jill: 1.05, go: 1.95 },
    { first: 0.32, water: 1.55 },
    { first: 0.28, fell: 0.72, crown: 2.36, again: 5.04 },
    { first: 0.32, came: 1.28, tumbling: 1.68, again: 5.0 },
    { up: 0.76, fine: 3.75, laugh: 5.16 },
    { jack: 1.8, first2: 4.04, water: 5.2, first3: 6.8, fell: 7.16, crown: 9.48, first4: 10.36, came: 10.75, tumbling: 11.44 },
    { bye: 1.56 },
  ],
  mr: [
    { title: 4.4 },
    { jack: 0.32, jill: 0.9, go: 1.75 },
    { first: 0.32, water: 1.7 },
    { first: 0.32, fell: 0.8, crown: 2.76, again: 5.2 },
    { first: 0.2, came: 0.92, tumbling: 1.36, again: 4.9 },
    { up: 0.92, fine: 3.7, laugh: 5.45 },
    { jack: 2.48, first2: 5.64, water: 6.88, first3: 8.16, fell: 8.48, crown: 10.84, first4: 11.64, came: 12.1, tumbling: 12.5 },
    { bye: 1.96 },
  ],
  or: [
    { title: 4.64 },
    { jack: 0.32, jill: 1.0, go: 1.95 },
    { first: 0.32, water: 1.9 },
    { first: 0.32, fell: 0.75, crown: 2.6, again: 5.1 },
    { first: 0.32, came: 1.2, tumbling: 1.76, again: 4.88 },
    { up: 1.08, fine: 4.44, laugh: 6.3 },
    { jack: 2.76, first2: 6.44, water: 8.72, first3: 9.88, fell: 10.48, crown: 12.68, first4: 13.48, came: 14.52, tumbling: 15.12 },
    { bye: 2.0 },
  ],
};

const STEPS = [
  [{ en: 'Hello kids! Let\'s say a rhyme: Jack and Jill.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Jack and Jill.' }],
  [rhymeSay(LINE.one, 'जैक और जिल पहाड़ी पर चढ़े,'), 2700],
  [rhymeSay(LINE.two, 'एक बाल्टी पानी लाने।'), 2100],
  [rhymeSay(LINE.three, 'जैक फिसलकर नीचे गिर गया,'), 1500],
  [rhymeSay(LINE.four, 'और जिल भी पीछे-पीछे लुढ़कती आई।'), 1400],
  // Not a line of the rhyme: they get up and laugh, so no child is left worried.
  [{ en: 'Up they get! Jack and Jill are fine, and they laugh.', hi: 'दोनों उठ खड़े हुए! जैक और जिल ठीक हैं, और वे हँसते हैं।' }],
  [{ en: `Now let's say it all together! ${joined}`, hi: `अब सब मिलकर बोलो! ${joined}` }, 2500],
  [{ en: 'Well done, kids! Bye-bye, Jack and Jill!', hi: 'शाबाश बच्चो! टाटा, जैक और जिल!' }],
];

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, await loadTables(), old);

const play = { id: 'jackjillPlay', build: 'pahadinatak', contact: false, params: {}, position: '0 0 0' };
for (const [say, extra = 1200] of STEPS) step(say, rhymeLength(say.en, extra), { show: [play.id] });
play.params = { words: JSON.stringify(SAID), lasts: JSON.stringify(steps.map((s) => s.duration / 1000)) };

const stage = {
  id: STAGE,
  _comment:
    'The page the rhyme "Jack and Jill" is played on: one soft sky blue all round, overhead and underfoot, and nothing in it (app/src/builders/studio.js). The lesson stands one round toy hill in it (app/src/builders/pahadinatak.js). ' +
    'WRITTEN BY tools/build/rhymejackjill.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Low: it is kept for a little shine on the round faces.' },
  sun: { position: '-3 6 6', color: '#fff3df', intensity: 1.2, _comment: 'Soft and warm, from in front and above, a little to the left: every face is in the light, and shadows fall on the hill behind.' },
  light: { sky: '#eef6ff', ground: '#cfe6c0', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 1 -3', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3d6f96', strength: 0, floor: 0.1 } },
  ],
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Jack and Jill", a line a step, as a little play on one round toy hill seen from the side, on a plain sky-blue page (app/stages/pahadipage.json, app/src/builders/pahadinatak.js). ' +
    'Jack and Jill come round the foot of the hill hand in hand and wave; they climb the path step by step, rest halfway and look up at the well, and reach the top; the pail goes down the well and Jill winds it up full; ' +
    'Jack slips, the water flies and he rolls to the foot, holds his head, and a bump and stars come up; Jill reaches out, slips and rolls after him, and the pail lands on his head like a hat; they pull each other up, dust themselves off, laugh and dance round: nobody is hurt; ' +
    'then the whole rhyme with each act again at its own words; then a wave, and hand in hand up the path again. Each line is written up in two rows with its key word in colour, and the key word in Hindi under it. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia. "Broke his crown" is given as "slipped and fell" in the meanings, and no hurt is shown. ' +
    'Words and the moments they are said come from tools/build/rhymejackjill.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
