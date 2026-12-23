#!/usr/bin/env node
/**
 * Lay the simple sentences lesson out as one calm page to read from.
 *
 *   node tools/build/sentences.js    writes app/stages/vakyapage.json
 *                                    and app/lessons/eng-ukg-simple-sentences.json
 *
 * A sentence is a few words that tell one whole thing: "The cat sits." The
 * written sentence is what is taught, so it is big, in one place, each word on
 * a tile of its own, a capital at the start and a full stop at the end; and
 * under it, on one low stand, a small play shows what it says
 * (`vakyanatak`, app/src/builders/vakyanatak.js):
 *
 *   1 hello   two children wave; three loose tiles float in mixed up, then snap
 *             into a line, and the cat comes and sits
 *   2 The cat sits.       she walks in and sits
 *   3 the rules           the T comes down big and gold and stands beside a
 *                         small t; the full stop grows and bounces
 *   4 I see a bird.       the girl looks under her hand, a bird lands, she points
 *   5 The boy runs.       he runs across
 *   6 The sun is hot.     it rises and glows, the girl fans herself
 *   7 We play ball.       two children throw and catch
 *   8 The camel walks.    it walks across
 *   9 all six sentences; the capitals light, the full stops bounce, all wave
 *
 * It was taught in a sandstone square of a desert town (jaisalchowk): the
 * letters hung before brown walls, the cat was twenty pixels tall, and the
 * boy, the bird and the camel were lost in the houses.
 *
 * WHEN each word is said is written here (`SAID`), measured from the recorded
 * clips (Whisper word times against the gaps between the words, 2026-12-23).
 * Every language's clip says the English sentence first, each at its own pace;
 * the English one then says it again ("Read it with me: ..."), the others say
 * what it means. So the tiles are timed language by language: with the voice
 * wherever it says the words, and then again, slowly, in the quiet after the
 * clip, for the class to read by themselves. If a clip is recorded again,
 * measure it and change SAID, not the words.
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (eng-ukg-simple-sentences-s03.mp3): moving a step means recording again
 * from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-simple-sentences';
const STAGE = 'vakyapage';
const round = (v) => Number(v.toFixed(2));

/**
 * The stand: its top 0.4 m up and its middle 2.3 m in front of the child, so
 * that from an eye at 1.25 m the feet on it are well above the bar of words a
 * teacher's flat screen has along its bottom, even when that bar has two rows.
 */
const STAND = { y: 0.4, z: -2.3, wide: 1.7, deep: 0.5 };

/* ---------------------------------------------------------- the words -- */

const SENTENCES = [
  {
    act: 'cat', words: ['The', 'cat', 'sits'],
    say: { en: 'The cat sits. Read it with me: the cat sits.', hi: 'The cat sits. — बिल्ली बैठी है।' },
  },
  {
    act: 'rules', words: ['The', 'cat', 'sits'],
    say: {
      en: 'Look! A sentence begins with a capital letter, and it ends with a full stop.',
      hi: 'देखो! वाक्य बड़े अक्षर से शुरू होता है, और पूर्ण विराम पर ख़त्म होता है।',
    },
  },
  {
    act: 'bird', words: ['I', 'see', 'a', 'bird'],
    say: { en: 'I see a bird. Read it with me: I see a bird.', hi: 'I see A bird. — मुझे एक चिड़िया दिखती है।' },
  },
  {
    act: 'boy', words: ['The', 'boy', 'runs'],
    say: { en: 'The boy runs. Read it with me: the boy runs.', hi: 'The boy runs. — लड़का दौड़ता है।' },
  },
  {
    act: 'sun', words: ['The', 'sun', 'is', 'hot'],
    say: { en: 'The sun is hot. Read it with me: the sun is hot.', hi: 'The sun is hot. — सूरज गरम है।' },
  },
  {
    act: 'ball', words: ['We', 'play', 'ball'],
    say: { en: 'We play ball. Read it with me: we play ball.', hi: 'We play ball. — हम गेंद खेलते हैं।' },
  },
  {
    act: 'camel', words: ['The', 'camel', 'walks'],
    say: { en: 'The camel walks. Read it with me: the camel walks.', hi: 'The camel walks. — ऊँट चलता है।' },
  },
];

const HELLO = {
  en: 'Hello kids! A sentence is a few words that tell us one whole thing. Let us read some!',
  hi: 'नमस्ते बच्चो! कुछ शब्द मिलकर एक पूरी बात बताते हैं — उसे वाक्य कहते हैं। चलो कुछ वाक्य पढ़ें!',
};
const BYE = {
  en: 'Capital letter at the start, full stop at the end. Well done, kids!',
  hi: 'शुरू में बड़ा अक्षर, अंत में पूर्ण विराम। शाबाश बच्चो!',
};

/**
 * When each word of a sentence is said, in seconds into its clip, and how
 * long the clip is. `en` has the second reading too, as the voice says it.
 */
const SAID = {
  cat: {
    en: [[0.2, 0.52, 0.78], [2.68, 2.84, 3.08]],
    hi: [[0.3, 0.48, 0.74]], mr: [[0.2, 0.48, 0.72]], or: [[0.32, 0.74, 0.97]],
    long: { hi: 2.53, mr: 2.88, or: 3.33 },
  },
  bird: {
    en: [[0.25, 0.6, 0.84, 1.02], [3.22, 3.42, 3.62, 3.82]],
    hi: [[0.31, 0.48, 0.7, 0.86]], mr: [[0.21, 0.36, 0.62, 0.86]], or: [[0.32, 0.52, 0.94, 1.16]],
    long: { hi: 3.39, mr: 3.67, or: 4.02 },
  },
  boy: {
    en: [[0.2, 0.52, 0.8], [2.94, 3.1, 3.36]],
    hi: [[0.26, 0.42, 0.7]], mr: [[0.24, 0.44, 0.7]], or: [[0.32, 0.62, 0.95]],
    long: { hi: 2.6, mr: 2.92, or: 3.11 },
  },
  sun: {
    en: [[0.2, 0.54, 0.9, 1.14], [3.05, 3.2, 3.5, 3.74]],
    hi: [[0.27, 0.42, 0.66, 0.9]], mr: [[0.21, 0.42, 0.85, 1.06]], or: [[0.31, 0.58, 1.08, 1.36]],
    long: { hi: 2.52, mr: 3.38, or: 3.28 },
  },
  ball: {
    en: [[0.24, 0.56, 0.85], [2.95, 3.15, 3.38]],
    hi: [[0.31, 0.47, 0.7]], mr: [[0.2, 0.53, 0.72]], or: [[0.32, 0.76, 0.97]],
    long: { hi: 2.78, mr: 2.96, or: 3.21 },
  },
  camel: {
    en: [[0.24, 0.52, 0.82], [2.82, 3.06, 3.34]],
    hi: [[0.3, 0.45, 0.84]], mr: [[0.2, 0.46, 0.94]], or: [[0.32, 0.76, 1.26]],
    long: { hi: 2.82, mr: 2.95, or: 3.22 },
  },
};
/** One more reading for the class alone: a word every so many seconds, from `from`. */
const slowly = (from, words, gap) => Array.from({ length: words }, (_, i) => round(from + i * gap));
/** The three readings of a sentence, for each language. */
function passes(act) {
  const { long, ...said } = SAID[act];
  const words = said.en[0].length;
  const out = {};
  for (const [lang, voiced] of Object.entries(said)) {
    const all = [...voiced];
    if (all.length < 2) all.push(slowly(long[lang] + 0.55, words, 0.5));
    const last = all[1][words - 1];
    all.push(slowly(last + 2.0, words, 0.55));
    out[lang] = all;
  }
  return out;
}

/** hello: "a few words", "one whole thing", and "let us read". */
const HELLO_AT = {
  en: { few: 2.2, whole: 3.56, read: slowly(4.9, 3, 0.45) },
  hi: { few: 1.5, whole: 3.1, read: slowly(6.15, 3, 0.45) },
  mr: { few: 1.92, whole: 3.55, read: slowly(7.15, 3, 0.45) },
  or: { few: 2.43, whole: 4.3, read: slowly(8.16, 3, 0.45) },
};
/** the rules: "a capital letter", "a full stop". */
const RULES_AT = {
  en: { capital: 2.34, stop: 4.68 }, hi: { capital: 1.74, stop: 3.66 },
  mr: { capital: 2.3, stop: 4.4 }, or: { capital: 1.3, stop: 4.04 },
};
/** the last step: "capital letter", "full stop", "well done". */
const LIST_AT = {
  en: { capital: 0.36, stop: 2.12, well: 3.78 }, hi: { capital: 0.74, stop: 2.55, well: 3.99 },
  mr: { capital: 1.3, stop: 3.45, well: 4.65 }, or: { capital: 1.0, stop: 2.8, well: 4.04 },
};

/* ---------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the simple sentences are read from: one pale sky blue all round, overhead and underfoot, and nothing in it. The lesson stands one low round stand in front of the child, with a pale round of light behind it, and hangs the sentence over it. ' +
    'Drawn by app/src/builders/studio.js; the stand, the writing and the play are app/src/builders/vakyanatak.js. WRITTEN BY tools/build/sentences.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff4e2', intensity: 1.25, _comment: 'To the child\'s left, in front of the stand and above it: every face is in the light, and each body throws a short shadow back and to the right across the top of the stand.' },
  light: { sky: '#fffaf0', ground: '#f6e2c0', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything is within two metres of the stand, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#c9e8f7', shade: '#4a7a94', strength: 0 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* --------------------------------------------------------- the lesson -- */

const tables = await loadTables();
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add } = stepsFor(LESSON, tables, old);

const parts = [
  { act: 'hello', words: SENTENCES[0].words, when: HELLO_AT },
  ...SENTENCES.map(({ act, words }) => ({ act, words, when: act === 'rules' ? RULES_AT : passes(act) })),
  { act: 'list', when: LIST_AT },
];
const play = {
  id: 'vakyaPlay', build: 'vakyanatak', contact: false,
  params: { parts: JSON.stringify(parts), stand: STAND.y, wide: STAND.wide, deep: STAND.deep },
  position: at(0, STAND.y, STAND.z),
};
const only = { show: [play.id] };

add(HELLO, 9000, only);
for (const { act, say } of SENTENCES) add(say, act === 'rules' ? 10000 : act === 'camel' ? 12000 : 9500, only);
add(BYE, 8000, only);

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'UKG English "Simple sentences", on one calm pale blue page (app/stages/vakyapage.json). The written sentence is what is taught: big solid letters, each word on its own tile, always in one place over one low stand, the capital and the full stop in red. ' +
    'As the voice says each word its tile hops in; when the line is read again each tile lights and lifts in turn, as a finger moves under the words, and once more slowly after the voice for the class to read alone. Under it a small play shows what it says: ' +
    'the cat walks in and sits; the girl looks under her hand, a bird lands and she points; the boy runs across; the sun rises and glows and the girl fans herself; two children throw and catch a ball; a camel walks across. ' +
    'Step 3 shows the two rules: the T comes down big and gold beside a small t, and the full stop grows and bounces. The last step has all six sentences: the capitals light together, the full stops bounce together, and everyone waves. ' +
    'When each word is said, in each language, is `SAID` in tools/build/sentences.js: change it there. The play is app/src/builders/vakyanatak.js.',
  objects: [play],
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
