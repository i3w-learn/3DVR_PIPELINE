#!/usr/bin/env node
/**
 * The months of the year as one big toy tear-off calendar that a child turns.
 *
 *   node tools/build/calendar.js     rewrites app/lessons/eng-lkg-months-year.json
 *                                    and app/stages/yearstudio.json
 *
 * ## What was wrong
 *
 * Twelve small flags went up in a row across a park lawn six metres off, with
 * the month's name nine metres off in the sky over them. The park was the
 * picture; the flags were a finger tall, their boards could not be read, a
 * yellow hoop lay round each pole, and nothing said what a month is.
 *
 * ## What it is now
 *
 * One plain page and one low white stand (app/stages/yearstudio.json). On it
 * a calendar as tall as the child can reach, its page showing the month's
 * number and its name in Hindi, with the English name in solid letters over
 * it. At every "then" the child beside it turns the page up and over. The
 * page that was turned flies small to a row along the front of the stand, so
 * the year so far stands there in order. The colour of the whole page and the
 * child's clothes are the season's, as in most of India: nobody names it, it
 * is only seen. All of that is app/src/builders/yearcalendar.js, which also
 * holds the moments at which each of the four languages says its words.
 *
 * The days of the week are the sister lesson: tools/build/weektrain.js.
 *
 * ## The words
 *
 * The sentences are the ones the lesson has always said, word for word and in
 * the same order, so every clip still belongs to its step, and no step is
 * shorter than it was. They are written HERE in English and Hindi (`say`);
 * Marathi and Odia come from raw/translations/. A clip is named after its
 * step (eng-lkg-months-year-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const STAGE = 'yearstudio';

const YEAR = {
  id: 'eng-lkg-months-year',
  hello: { en: 'Hello kids! Today we will learn the months of the year.', hi: 'नमस्ते बच्चो! आज हम साल के महीनों के नाम सीखेंगे।' },
  whole: { en: 'January to December — that is the whole year.', hi: 'जनवरी से दिसंबर — पूरा साल।' },
  /** The word over the calendar at the hello (its Hindi is on the calendar's cover) and at the end (its Hindi is on a card under it). */
  title: { word: 'MONTHS', hindi: 'महीने', color: '#1557d6' },
  end: { word: 'YEAR', hindi: 'पूरा साल', color: '#1557d6' },
  length: { hello: 7000, first: 7000, next: 4500, whole: 7000 },
  /** The twelve, each a colour of its own, going round from red to pink as the year goes round. */
  items: [
    { key: 'jan', short: 'Jan', name: 'JANUARY', hindi: 'जनवरी', color: '#cf1414', say: { en: 'There are twelve months in a year. The first is January.', hi: 'साल में बारह महीने होते हैं। पहला महीना जनवरी।' } },
    { key: 'feb', short: 'Feb', name: 'FEBRUARY', hindi: 'फ़रवरी', color: '#e25a00', say: { en: 'Then February.', hi: 'फ़रवरी।' } },
    { key: 'mar', short: 'Mar', name: 'MARCH', hindi: 'मार्च', color: '#c08400', say: { en: 'Then March.', hi: 'मार्च।' } },
    { key: 'apr', short: 'Apr', name: 'APRIL', hindi: 'अप्रैल', color: '#5a9e10', say: { en: 'Then April.', hi: 'अप्रैल।' } },
    { key: 'may', short: 'May', name: 'MAY', hindi: 'मई', color: '#0f8a32', say: { en: 'Then May.', hi: 'मई।' } },
    { key: 'jun', short: 'Jun', name: 'JUNE', hindi: 'जून', color: '#00838a', say: { en: 'Then June.', hi: 'जून।' } },
    { key: 'jul', short: 'Jul', name: 'JULY', hindi: 'जुलाई', color: '#0e7fc0', say: { en: 'Then July.', hi: 'जुलाई।' } },
    { key: 'aug', short: 'Aug', name: 'AUGUST', hindi: 'अगस्त', color: '#1557d6', say: { en: 'Then August.', hi: 'अगस्त।' } },
    { key: 'sep', short: 'Sep', name: 'SEPTEMBER', hindi: 'सितंबर', color: '#4338ca', say: { en: 'Then September.', hi: 'सितंबर।' } },
    { key: 'oct', short: 'Oct', name: 'OCTOBER', hindi: 'अक्टूबर', color: '#7b2fbe', say: { en: 'Then October.', hi: 'अक्टूबर।' } },
    { key: 'nov', short: 'Nov', name: 'NOVEMBER', hindi: 'नवंबर', color: '#b0179b', say: { en: 'Then November.', hi: 'नवंबर।' } },
    { key: 'dec', short: 'Dec', name: 'DECEMBER', hindi: 'दिसंबर', color: '#d6156f', say: { en: 'Then December.', hi: 'दिसंबर।' } },
  ],
};

/** The child's eyes are 1.25 m up. The names stand on one line, a little in front of the calendar so that a page passes behind them. */
const EYE = 1.25;
const SIGN = { x: 0.16, y: 2.18, z: -2.12, most: 0.27, widest: 2.4 };

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(YEAR.id);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** One letter height for all fourteen names: what lets the widest of them fit. */
const names = [YEAR.title.word, YEAR.end.word, ...YEAR.items.map((item) => item.name)];
const TALL = Math.min(...names.map((name) => letterHeight(font, name, SIGN.most, SIGN.widest)));
/** Thin letters that hang still and face straight ahead; `yearcalendar` brings each in on its word. */
const letters = (id, word, color, x = SIGN.x) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: word, height: TALL, depth: 0.045, drop: 0, float: false, shadow: false, color, spacing: SPACING },
  position: at(x, SIGN.y, SIGN.z),
});

const objects = [
  letters('monthsWord', YEAR.title.word, YEAR.title.color),
  ...YEAR.items.map((item) => letters(`${item.key}Name`, item.name, item.color)),
  letters('yearWord', YEAR.end.word, YEAR.end.color, 0),
];

const { steps, add: step } = stepsFor(YEAR.id, tables, old);
// "Hello kids!": the calendar hops in, shut.
step(YEAR.hello, YEAR.length.hello, { show: ['monthsWord'] });
// "There are twelve months …" and then one page a month.
YEAR.items.forEach((item, i) => step(item.say, i === 0 ? YEAR.length.first : YEAR.length.next, { show: [`${item.key}Name`] }));
// "January to December": the light runs along the row, and the twelve rise round the child.
step(YEAR.whole, YEAR.length.whole, { show: ['yearWord'] });

// No step may be shorter than the lesson had it, or say anything else.
steps.forEach((made, i) => {
  if (made.duration < old.steps[i].duration || made.script.en !== old.steps[i].script.en || made.audio !== old.steps[i].audio) throw new Error(`${YEAR.id}: step ${i + 1} is not the step it was`);
});

const stage = {
  id: STAGE,
  _comment:
    'The page the months of the year are taught on: one plain colour, which is the season\'s, and one low white stand with a big toy tear-off calendar and a child who turns it. ' +
    '`yearcalendar` (app/src/builders/yearcalendar.js) draws all of it and plays the lesson a sentence a step. Written by tools/build/calendar.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.32, _comment: 'Kept only for its light: the plain page is all that is seen.' },
  sun: { position: '-5 9 8', color: '#fff8ee', intensity: 1.2, _comment: 'To the left of the child and behind them: the calendar and the face beside it are in the light.' },
  light: { sky: '#fffaf4', ground: '#f3e6d4', intensity: 0.7 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: at(0, 0, -2.4), contact: 0.26, _comment: 'The stand and what is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props: [
    { build: 'studio', position: at(0, 0, 0), contact: false, castShadow: false, params: { color: '#ffe9cc', radius: 45, floor: 0.1 } },
    {
      build: 'yearcalendar', position: at(0, 0, 0), contact: false,
      params: {
        hindi: YEAR.items.map((item) => item.hindi), short: YEAR.items.map((item) => item.short.toUpperCase()), colors: YEAR.items.map((item) => item.color),
        cover: YEAR.title.hindi, whole: YEAR.end.hindi,
        words: objects.map((thing) => thing.id), lengths: steps.map((one) => one.duration / 1000),
      },
    },
  ],
};

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'The months of the year as one big toy tear-off calendar on a plain page, and a child beside it who turns it. "Hello kids!": the calendar hops in, shut, with 12 महीने on its cover. "There are twelve months": twelve coloured pages fan out and close, and the cover turns up to January. ' +
    'Then a page a month: at "then" the child turns the page up and over; the month\'s number and its Hindi name are on the one under it, and its English name lands over the calendar as it is said. The turned page flies small to a row along the front of the stand, so the year so far is always there in order. ' +
    'The page\'s colour and the child\'s clothes follow the season of most of India and are never named: cap and muffler, light shirt, sun hat, raincoat and umbrella, light sweater. ' +
    'At the end a light runs along the row from January to December, and the twelve pages rise round the child, who jumps. The sentences are the old lesson\'s, word for word. ' +
    'Words and layout come from tools/build/calendar.js, the play and its timing in each language from app/src/builders/yearcalendar.js.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps, letters ${TALL.toFixed(3)} m`);
