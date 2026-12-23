#!/usr/bin/env node
/**
 * Lay the "people at work" lesson out on one low stand.
 *
 *   node tools/build/jobs.js     rewrites app/stages/kaamghar.json
 *                                and app/lessons/evs-lkg-professions.json
 *
 * "Hello kids!" first: two children wave, and the five workers walk in, wave,
 * and each holds up the tool of their work. Then each of the five twice:
 * alone in the middle with their name over them ("This is a doctor."), and
 * then AT work with the tool the voice names, the name of the tool in the
 * same place ("The doctor listens to our heartbeat with a stethoscope."):
 * the doctor and a boy's heartbeat, the teacher and a big book, the postman
 * on his bicycle and a letter, the farmer and his tractor on a strip of
 * field, the firefighter and the fire engine and a small fire of straw.
 *
 * The people and the play are app/src/builders/jobslife.js (figures:
 * jobs-folk.js); who they are, where the words hang and the second each word
 * is spoken at in each language are jobs-plan.js, which this tool reads too.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every line is the line that was recorded, word
 * for word, and no step is shorter than it was. A clip is named after its
 * step (evs-lkg-professions-s03.mp3), so adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, JOBS_COLOURS as INK, PLACE } from '../../app/src/builders/jobs-plan.js';
import { letterHeight, loadFont, loadTables, SPACING, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-professions';
const STAGE = 'kaamghar';

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 10500, person: 6000, tool: 8000 };

/** The steps: the word that hangs, its Hindi, and what is said. In the order of ACTS (jobs-plan.js). */
const STEPS = [
  {
    word: 'JOBS', hindi: 'काम', length: LENGTH.hello,
    say: {
      en: 'Hello kids! Everybody has a job to do, and every job has its own tools.',
      hi: 'नमस्ते बच्चो! हर कोई अपना काम करता है, और हर काम का अपना औज़ार होता है।',
    },
  },
  { word: 'DOCTOR', hindi: 'डॉक्टर', length: LENGTH.person, say: { en: 'This is a doctor.', hi: 'यह डॉक्टर हैं।' } },
  {
    word: 'STETHOSCOPE', hindi: 'स्टेथोस्कोप', length: LENGTH.tool,
    say: { en: 'The doctor listens to our heartbeat with a stethoscope.', hi: 'डॉक्टर स्टेथोस्कोप से हमारी धड़कन सुनते हैं।' },
  },
  { word: 'TEACHER', hindi: 'शिक्षिका', length: LENGTH.person, say: { en: 'This is a teacher.', hi: 'यह शिक्षिका हैं।' } },
  { word: 'BOOK', hindi: 'किताब', length: LENGTH.tool, say: { en: 'The teacher teaches from a book.', hi: 'शिक्षिका किताब से पढ़ाती हैं।' } },
  { word: 'POSTMAN', hindi: 'डाकिया', length: LENGTH.person, say: { en: 'This is a postman.', hi: 'यह डाकिया हैं।' } },
  { word: 'LETTERS', hindi: 'चिट्ठियाँ', length: LENGTH.tool, say: { en: 'The postman brings letters.', hi: 'डाकिया चिट्ठियाँ लाते हैं।' } },
  { word: 'FARMER', hindi: 'किसान', length: LENGTH.person, say: { en: 'This is a farmer.', hi: 'यह किसान हैं।' } },
  { word: 'TRACTOR', hindi: 'ट्रैक्टर', length: LENGTH.tool, say: { en: 'The farmer ploughs the field with a tractor.', hi: 'किसान ट्रैक्टर से खेत जोतते हैं।' } },
  { word: 'FIREFIGHTER', hindi: 'दमकलकर्मी', length: LENGTH.person, say: { en: 'This is a firefighter.', hi: 'यह दमकलकर्मी हैं।' } },
  {
    word: 'FIRE ENGINE', hindi: 'दमकल', length: LENGTH.tool,
    say: { en: 'The firefighter goes to put out fires in a fire engine.', hi: 'दमकलकर्मी दमकल की गाड़ी से आग बुझाने जाते हैं।' },
  },
];
if (STEPS.length !== ACTS.length) throw new Error('A step for every act in jobs-plan.js, and an act for every step.');

/* ------------------------------------------------------------ the words -- */

const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(v.toFixed(3));
const { words: W } = PLACE;

/** How wide a word is, in letters `W.cap` tall. */
const wide = (text) => W.cap / letterHeight(font, text, Infinity, 1);
/** The space between two words, in letter heights. */
const SPACE = 0.55;
/** One word in its place, in solid English letters, one size for all. The Hindi card under it is painted by jobslife.js, to the width the word comes out at. */
function sign(key, word) {
  const parts = word.split(' ');
  let left = -(parts.reduce((sum, text) => sum + wide(text), 0) + SPACE * W.cap * (parts.length - 1)) / 2;
  return parts.map((text, i) => {
    const middle = left + wide(text) / 2;
    left += wide(text) + SPACE * W.cap;
    return {
      id: `word${key}${i ? `Part${i + 1}` : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: W.cap, depth: 0.035, drop: 0, color: INK.word, float: false, shadow: false, spacing: SPACING, curves: 5, bevels: 2 },
      position: at(r3(middle), W.english, W.z),
    };
  });
}

const KEYS = ACTS.map((act) => act[0].toUpperCase() + act.slice(1));
const signs = STEPS.map((each, i) => sign(KEYS[i], each.word));

/* ------------------------------------------------------------ the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The place of the "people at work" lesson (काम): one plain page of soft blue-green, one low oval stand across it close to the child, and a pale round of light behind. ' +
    'The stand, the five workers, the two children, the tools and vehicles and what they do on each step are `jobslife` (app/src/builders/jobslife.js); `words` tells it which of the lesson\'s own words belong to which step, because it brings each in at the second the language being heard says it. ' +
    'Where everything is, and those seconds, are in app/src/builders/jobs-plan.js. WRITTEN BY tools/build/jobs.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5, _comment: 'Kept only for its light: the page hides it.' },
  sun: {
    position: '-4 9 8', color: '#fff4e2', intensity: 1.45,
    _comment: 'To the left of the child and behind them: every face is in the light, and shadows fall back and to the right.',
  },
  light: { sky: '#f7fcff', ground: '#e8dcc4', intensity: 0.25 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '0 0 -2.8', contact: 0.3, _comment: 'The box is the stand and no more, so a shadow is drawn sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    {
      build: 'studio', position: '0 0 0', contact: false, castShadow: false,
      params: { color: INK.page, shade: '#2f6f7c', strength: 0.3 },
      _comment: 'The page: one soft colour all round, overhead and underfoot.',
    },
    {
      build: 'jobslife', position: '0 0 0', contact: false,
      params: { words: signs.map((sign) => sign.map((one) => one.id).join('+')).join(' '), hindi: STEPS.map((each) => each.hindi).join('|') },
      _comment: 'The stand, the people and what they do on each step.',
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ----------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
STEPS.forEach((each, i) => step(each.say, each.length, { show: signs[i].map((one) => one.id) }));

const objects = signs.flat();
const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Five workers and what each works with, on one low stand on a plain soft page. "Hello kids!": two children wave, the five walk in and wave, and each holds up a tool. ' +
    'Then each worker walks in alone and stands under their name (DOCTOR, TEACHER, POSTMAN, FARMER, FIREFIGHTER), and on the next step does the work with the tool the voice names (STETHOSCOPE, BOOK, LETTERS, TRACTOR, FIRE ENGINE): ' +
    'the doctor listens to a boy\'s heart and a soft heart beats beside him; the teacher opens a big book to two children; the postman comes on his bicycle and gives a girl a letter at her door; the farmer drives a tractor from side to side and the plough leaves furrows; the firefighter comes in the fire engine and puts out a small fire of straw. ' +
    'The people and the play are `jobslife` in the place (app/src/builders/jobslife.js, with jobs-folk.js and jobs-plan.js); the lesson\'s own objects are only the English words, all one size and in one place, and the Hindi card under each is painted by `jobslife`. ' +
    'Words and layout both come from tools/build/jobs.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
for (const each of STEPS) console.log(each.word, 'is', r3(each.word.split(' ').reduce((s, x) => s + wide(x), 0)), 'm wide');
