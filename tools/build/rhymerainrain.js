#!/usr/bin/env node
/**
 * Lay out the rhyme "Rain Rain Go Away" as a little play on a plain page, and
 * write its place.
 *
 *   node tools/build/rhymerainrain.js     writes app/stages/barsaat.json
 *                                         and app/lessons/eng-nur-rhyme-rainrain.json
 *
 * The place (app/stages/barsaat.json): THE PAGE IS THE WEATHER. One plain
 * colour all round, soft rain blue-grey, which turns slowly to a warm bright
 * sky when the sun comes; one low round green stand with two puddles. It was
 * the yard of a village house (app/stages/konkanghar.json, rainhouse.js): a
 * real-looking house, palms and walls, in which Johnny was a fifth of the
 * picture and the rain had no face to be told to go away.
 *
 * The play (`baarishnatak`, app/src/builders/baarishnatak.js): little Johnny
 * with his ball, kept dry by a big planted umbrella; a big cheeky rain cloud;
 * a smiling sun. Each word is acted as it is said:
 *
 *   1 hello     he waves; a hand out to feel the rain as the rhyme is named
 *   2 RAIN      looks up at the cloud, and it rains harder; shoos it with one hand
 *   3 ANOTHER DAY  beckons kindly; points far off; the cloud thinks about it, and stays
 *   4 PLAY      pats his chest; lifts and bounces the ball; looks at the puddles and sighs
 *   5 GO AWAY   calls up with both hands; shoos with both arms; the cloud nods, waves, drifts
 *   6 SUN       the last drops; the sun; he runs out, the ball flies up, splash!
 *   7           the cloud slides back, and the whole rhyme is acted again at its own words
 *   8 BYE-BYE   the small far cloud waves a wisp and he waves back; a small rainbow
 *
 * WHEN each word is said is in `HEARD` below, for each language, read off the
 * clips' own loudness: the voices say the line in English and then its meaning
 * in their own words, each at its own pace. A step is longer than its clip on
 * purpose (a slow rhyme, to say along with); after the voice the act is done
 * once more, gently, or its answer is seen.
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

const LESSON = 'eng-nur-rhyme-rainrain';
const STAGE = 'barsaat';

const LINE = {
  one: 'Rain, rain, go away,',
  two: 'Come again another day.',
  three: 'Little Johnny wants to play.',
  four: 'Rain, rain, go away!',
};

/** The whole rhyme, said through after a greeting. */
const whole = (greeting) => `${greeting} ${LINE.one} ${LINE.two.replace(/^Come/, 'come')} ${LINE.three} ${LINE.four}`;

const SAYS = [
  { en: 'Hello kids! Let\'s say a rhyme: Rain Rain Go Away.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Rain Rain Go Away.' },
  rhymeSay(LINE.one, 'बारिश, बारिश, चली जाओ,'),
  rhymeSay(LINE.two, 'किसी और दिन फिर आना।'),
  rhymeSay(LINE.three, 'छोटा जॉनी खेलना चाहता है।'),
  rhymeSay(LINE.four, 'बारिश, बारिश, चली जाओ!'),
  { en: 'The rain has gone and the sun is out! Now Johnny runs out to play.', hi: 'बारिश चली गई, धूप निकल आई! अब जॉनी बाहर खेलने दौड़ता है।' },
  { en: whole('Now let\'s say it all together!'), hi: whole('अब सब मिलकर बोलो!') },
  { en: 'Well done, kids! Bye-bye, rain!', hi: 'शाबाश बच्चो! टाटा, बारिश!' },
];

/* ------------------------------------------------------------- the acts -- */

/**
 * When the words are said, in seconds from the start of each step, by
 * language. Where a line is said twice (the English, then its meaning) both
 * are here. `end` is when to be still again.
 */
const HEARD = {
  en: {
    name: 2.4,
    s2: [['rain', 0.4], ['away', 1.5], ['rain', 3.4], ['away', 4.2], ['idle', 5.6]],
    s3: [['again', 0.4], ['day', 1.3], ['again', 3.7], ['idle', 5.5]],
    s4: [['johnny', 0.4], ['play', 1.3], ['sigh', 3.0], ['down', 5.0]],
    s5: [['call', 0.4], ['shoo', 1.4], ['watch', 3.3]],
    s6: { gone: 0.3, sun: 1.75, runs: 3.1 },
    s7: { rain: 2.55, away: 3.85, again: 4.9, day: 5.55, johnny: 6.55, play: 7.0, sigh: 7.85, call: 8.2, shoo: 9.15 },
    bye: 1.95,
  },
  hi: {
    name: 4.2,
    s2: [['rain', 0.3], ['away', 1.6], ['rain', 2.8], ['away', 3.55], ['idle', 5.2]],
    s3: [['again', 0.3], ['day', 1.2], ['again', 3.3], ['idle', 5.2]],
    s4: [['johnny', 0.3], ['play', 1.0], ['johnny', 2.05], ['play', 2.85], ['sigh', 4.2], ['down', 5.6]],
    s5: [['call', 0.3], ['shoo', 1.7], ['call', 2.9], ['shoo', 3.85], ['watch', 5.6]],
    s6: { gone: 0.3, sun: 1.65, runs: 3.4 },
    s7: { rain: 2.05, away: 3.65, again: 4.5, day: 5.8, johnny: 6.65, play: 7.4, sigh: 8.3, call: 8.7, shoo: 10.35 },
    bye: 2.2,
  },
  mr: {
    name: 5.15,
    s2: [['rain', 0.2], ['away', 1.7], ['rain', 2.9], ['away', 4.6], ['idle', 5.9]],
    s3: [['again', 0.3], ['day', 1.45], ['again', 3.6], ['idle', 5.5]],
    s4: [['johnny', 0.2], ['play', 1.4], ['johnny', 3.0], ['play', 3.95], ['sigh', 4.95], ['down', 5.7]],
    s5: [['call', 0.2], ['shoo', 2.8], ['call', 4.6], ['shoo', 5.95], ['watch', 7.3]],
    s6: { gone: 0.2, sun: 1.6, runs: 3.1 },
    s7: { rain: 2.1, away: 3.5, again: 4.85, day: 6.25, johnny: 7.5, play: 8.3, sigh: 9.15, call: 9.55, shoo: 11.05 },
    bye: 2.05,
  },
  or: {
    name: 4.7,
    s2: [['rain', 0.3], ['away', 1.5], ['rain', 2.7], ['away', 3.7], ['idle', 5.2]],
    s3: [['again', 0.3], ['day', 1.3], ['again', 3.8], ['idle', 5.6]],
    s4: [['johnny', 0.3], ['play', 1.75], ['johnny', 3.3], ['play', 4.05], ['sigh', 5.0], ['down', 5.75]],
    s5: [['call', 0.3], ['shoo', 1.6], ['call', 2.75], ['shoo', 3.55], ['watch', 5.3]],
    s6: { gone: 0.3, sun: 1.4, runs: 3.4 },
    s7: { rain: 2.2, away: 3.65, again: 4.4, day: 5.2, johnny: 6.15, play: 6.6, sigh: 7.2, call: 7.5, shoo: 9.1 },
    bye: 3.25,
  },
};

const r2 = (n) => Math.round(n * 100) / 100;
/** Every step's acts, in order, in one language: the names are baarishnatak.js's. */
const played = ({ name, s2, s3, s4, s5, s6, s7, bye }) => [
  [['idle', 0], ['hello', 0.3], ['feel', name], ['hello', name + 2.4], ['idle', name + 3.7]],
  s2, s3, s4, s5,
  [['dry', s6.gone], ['sun', s6.sun], ['runout', s6.runs], ['toss', s6.runs + 1.5], ['jump', s6.runs + 4.3], ['glad', s6.runs + 7.6]],
  [['back', 0], ...Object.entries(s7), ['watch', s7.shoo + 1.9], ['sun', s7.shoo + 3], ['skip', s7.shoo + 4.6], ['bounce', s7.shoo + 6.1]],
  [['bounce', 0], ['byecloud', bye], ['byeus', bye + 2.4], ['easy', 6.8]],
].map((acts) => acts.map(([act, at]) => [act, r2(at)]));

/* ------------------------------------------------------------------ place */

const stage = {
  id: STAGE,
  _comment:
    'The place of the rhyme "Rain Rain Go Away": one plain page whose colour is the weather, and one low round green stand close to the child, its top 0.45 m up and its middle 2.7 m off, with two shallow puddles and a big umbrella planted in it. No house and no trees. ' +
    'The lesson\'s play (app/src/builders/baarishnatak.js) draws all of it and paints the weather\'s colour over the page. ' +
    'WRITTEN BY tools/build/rhymerainrain.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.26, _comment: 'Kept only for its light: the plain page is all that is seen.' },
  sun: { position: '-5 9 8', color: '#fffaf0', intensity: 1.15, _comment: 'From in front, above and a little to the left: every face is in the light.' },
  light: { sky: '#f4f9ff', ground: '#dff0d4', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 8, mapSize: 2048, centre: '0 0 -2.5', contact: 0, contactLift: 0.014 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#b4c4da', radius: 45, floor: 0.1, strength: 0 } },
  ],
};

/* ----------------------------------------------------------------- lesson */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'rainPlay', build: 'baarishnatak', contact: false,
  params: { acts: JSON.stringify(Object.fromEntries(Object.entries(HEARD).map(([lang, heard]) => [lang, played(heard)]))) },
  position: '0 0.45 -2.7',
};
SAYS.forEach((say, i) => step(say, rhymeLength(say.en, i === 6 ? 2500 : i === 5 ? 1500 : 1200), { show: [play.id] }));

// Every act must be done before its step is.
for (const [lang, heard] of Object.entries(HEARD)) {
  played(heard).forEach((acts, i) => {
    acts.forEach(([act, at], n) => { if (n && at <= acts[n - 1][1]) throw new Error(`${lang} step ${i + 1}: ${act} begins before the act before it`); });
    if (acts.at(-1)[1] > steps[i].duration / 1000 - 1) throw new Error(`${lang} step ${i + 1}: ${acts.at(-1)[0]} begins too late`);
  });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Rain Rain Go Away", a line a step, as a little play on a plain page whose colour is the weather (app/stages/barsaat.json, app/src/builders/baarishnatak.js). Little Johnny keeps dry with his ball under a big planted umbrella; a big grey cloud with a cheeky face rains a few dozen drops. ' +
    'He waves (hello); looks up as it rains harder and shoos it with one hand (RAIN); beckons and points far off while the cloud thinks about it (ANOTHER DAY); pats his chest, bounces the ball and sighs at the puddles (PLAY); calls up and shoos with both arms, and the cloud nods, waves and drifts off (GO AWAY). ' +
    'The last drops fall, the sun comes out smiling, the page turns to a bright sky, and he runs out, sends the ball flying and jumps in the puddle (SUN). The cloud slides back and the whole rhyme is acted again at its own words; then bye-bye to the small far cloud, with a small rainbow. ' +
    'Each line stands whole in solid letters, its key word in colour, with the key word in Hindi. No lightning, no thunder, and no rain sound. ' +
    'The rhyme is said in English in every language, with its meaning after it in Hindi, Marathi and Odia; every act goes by the times its words have in that language\'s clip. ' +
    'Words, times and layout come from tools/build/rhymerainrain.js: change them there.',
  objects: [play],
  steps,
};

const stageFile = path.join(ROOT, 'app', 'stages', `${STAGE}.json`);
await fs.writeFile(stageFile, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile)}; ${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
