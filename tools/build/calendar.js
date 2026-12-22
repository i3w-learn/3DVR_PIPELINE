#!/usr/bin/env node
/**
 * Lay the days of the week and the months of the year out on the park lawn.
 *
 *   node tools/build/calendar.js     rewrites app/lessons/eng-lkg-days-week.json
 *                                    and app/lessons/eng-lkg-months-year.json
 *
 * A day and a month are not things a child can be shown. What can be shown
 * is that there are seven of the one and twelve of the other, and that they
 * come in an order. So each lesson stands a row of real things across the
 * lawn of the park (app/stages/sizepark.json), left to right, one more with
 * every step:
 *
 *   the week   seven balloons, each tied to a name board (Mon, Tue …)
 *   the year   twelve flags on poles, each with a name board (Jan, Feb …)
 *
 * and the name being said hangs in the sky over the row in solid letters,
 * big, in the colour of its balloon or its flag, with the Hindi on a card
 * under it. A day that has been said keeps its balloon and its small board;
 * only the big name moves on. At the end the whole row stands under the
 * title: "that is the whole week".
 *
 * The old lessons stood name cards on posts in a ring on bare ground. The
 * sentences are the ones those lessons had, word for word, so their voice
 * is kept; only "Hello kids!" is new.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (eng-lkg-days-week-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

/** The card a Hindi word is written on, the same pale yellow as everywhere; and a name board's own off-white. */
const CARD = '#fff3b0';
const BOARD = '#fdf6e6';

/**
 * `count` places in a straight row across the lawn, left to right, `gap`
 * metres apart, `z` metres out.
 *
 * Straight, and not curved round the child: the sun is low on the left and
 * a little behind, so every shadow falls to the right and away. In a curved
 * row each thing on the left half stands a little behind the one before it,
 * which is where that one's shadow lies, and the name boards there were
 * grey. In a straight row every shadow falls behind the row, on the grass.
 */
const places = (count, gap, z) => Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * gap, z }));

const WEEK = {
  id: 'eng-lkg-days-week',
  hello: { en: 'Hello kids! Today we will learn the days of the week.', hi: 'नमस्ते बच्चो! आज हम हफ़्ते के दिनों के नाम सीखेंगे।' },
  whole: { en: 'Monday to Sunday — that is the whole week.', hi: 'सोमवार से रविवार — पूरा हफ़्ता।' },
  title: { words: ['THE', 'WEEK'], hindi: 'हफ़्ते के सात दिन', colors: ['#cf1414', '#1557d6'] },
  /** The row: the room each balloon has, how far off the row stands, and the name in the sky over it. */
  row: { gap: 1.45, z: -5.0 },
  sky: { y: 4.0, z: -7.3, most: 0.86, widest: 6.2, card: { y: 3.18, height: 0.62 } },
  length: { hello: 7000, first: 7000, next: 5000, whole: 7000 },
  /**
   * Seven balloons, a colour each, in the order of the rainbow as near as
   * seven strong colours come to it. No yellow: the name in the sky is
   * written in the balloon's colour, and yellow letters are lost in a sky.
   */
  items: [
    { key: 'mon', short: 'Mon', name: 'MONDAY', hindi: 'सोमवार', color: '#cf1414', model: 'realredballoon', say: { en: 'There are seven days in a week. The first is Monday.', hi: 'हफ़्ते में सात दिन होते हैं। पहला दिन सोमवार।' } },
    { key: 'tue', short: 'Tue', name: 'TUESDAY', hindi: 'मंगलवार', color: '#e25a00', model: 'realorangeballoon', say: { en: 'After Monday comes Tuesday.', hi: 'मंगलवार।' } },
    { key: 'wed', short: 'Wed', name: 'WEDNESDAY', hindi: 'बुधवार', color: '#0f8a32', model: 'realgreenballoon', say: { en: 'After Tuesday comes Wednesday.', hi: 'बुधवार।' } },
    { key: 'thu', short: 'Thu', name: 'THURSDAY', hindi: 'गुरुवार', color: '#00838a', model: 'realtealballoon', say: { en: 'After Wednesday comes Thursday.', hi: 'गुरुवार।' } },
    { key: 'fri', short: 'Fri', name: 'FRIDAY', hindi: 'शुक्रवार', color: '#1557d6', model: 'realblueballoon', say: { en: 'After Thursday comes Friday.', hi: 'शुक्रवार।' } },
    { key: 'sat', short: 'Sat', name: 'SATURDAY', hindi: 'शनिवार', color: '#7b2fbe', model: 'realpurpleballoon', say: { en: 'After Friday comes Saturday.', hi: 'शनिवार।' } },
    { key: 'sun', short: 'Sun', name: 'SUNDAY', hindi: 'रविवार', color: '#d6156f', model: 'realpinkballoon', say: { en: 'After Saturday comes Sunday.', hi: 'रविवार।' } },
  ],
  notes:
    'The days of the week on the park lawn. "Hello kids!" first, under the title. Then one day a step: a balloon tied to a small name board (Mon, Tue …) pops up in its place in a row across the lawn, ' +
    'and the day\'s whole name hangs in the sky over the row in solid letters the colour of its balloon, with the Hindi on a card under it. A day that has been said keeps its balloon, so the row grows from left to right; ' +
    'at the end all seven stand under the title. The sentences are the old lesson\'s, word for word. Words and layout both come from tools/build/calendar.js: change them there.',
};

const YEAR = {
  id: 'eng-lkg-months-year',
  hello: { en: 'Hello kids! Today we will learn the months of the year.', hi: 'नमस्ते बच्चो! आज हम साल के महीनों के नाम सीखेंगे।' },
  whole: { en: 'January to December — that is the whole year.', hi: 'जनवरी से दिसंबर — पूरा साल।' },
  title: { words: ['THE', 'YEAR'], hindi: 'साल के बारह महीने', colors: ['#cf1414', '#1557d6'] },
  row: { gap: 1.05, z: -6.0 },
  sky: { y: 4.9, z: -9.3, most: 0.95, widest: 6.8, card: { y: 4.06, height: 0.66 } },
  length: { hello: 7000, first: 7000, next: 4500, whole: 7000 },
  /** Twelve flags, the colours going round from red to pink as the year goes round. */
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
  notes:
    'The months of the year on the park lawn. "Hello kids!" first, under the title. Then one month a step: a flag on a pole goes up in its place in a row across the lawn, with a small name board on its pole (Jan, Feb …), ' +
    'and the month\'s whole name hangs in the sky over the row in solid letters the colour of its flag, with the Hindi on a card under it. A month that has been said keeps its flag, so the row grows from left to right; ' +
    'at the end all twelve stand under the title. The sentences are the old lesson\'s, word for word. Words and layout both come from tools/build/calendar.js: change them there.',
};

/**
 * One day of the week on the lawn: a name board on a post, and a balloon
 * tied to the top of it. The balloon is a party balloon three times the size
 * of a real one, so that seven of them can be told apart across a lawn.
 */
const BALLOON = { tall: 1.25, post: 0.8, board: 0.52 };

function day(library, item, spot) {
  const size = library[item.model];
  if (!size) throw new Error(`${item.model} is not in the library`);
  const grown = Math.round((BALLOON.tall / size.height) * 100) / 100;
  return [
    {
      id: item.key, build: 'glyph',
      params: { char: item.short, height: BALLOON.board, card: BOARD, post: BALLOON.post },
      position: at(spot.x, 0, spot.z),
      arrive: 'pop',
    },
    {
      // Its knot sits on the top edge of the board, where its string is tied.
      id: `${item.key}Balloon`, model: item.model, contact: false,
      position: at(spot.x, BALLOON.post + BALLOON.board - 0.03, spot.z),
      scale: at(grown, grown, grown),
      arrive: 'pop',
    },
  ];
}

/** One month of the year on the lawn: a flag on a pole, and a name board fixed to the pole at a child's height. */
const FLAG = { height: 2.8, width: 0.92, drop: 0.7, board: 0.45, boardFoot: 0.98 };

function month(_library, item, spot) {
  return [
    {
      id: item.key, build: 'pennant',
      params: { height: FLAG.height, width: FLAG.width, drop: FLAG.drop, color: item.color },
      position: at(spot.x, 0, spot.z),
      arrive: 'pop',
    },
    {
      // On the child's side of the pole, a hand's width off it.
      id: `${item.key}Board`, build: 'glyph', contact: false,
      params: { char: item.short, height: FLAG.board, card: BOARD },
      position: at(spot.x, FLAG.boardFoot, spot.z + 0.07),
      arrive: 'pop',
    },
  ];
}

/**
 * The park's own budget (see tools/build/bigsmall.js), with room for a row
 * of name boards: each board and each name in the sky is a draw call or two.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 210,
  distinctProps: 8,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows the row so far and one name in the sky. ' +
    'Every day or month has a small name board and its own big name with a Hindi card, and each of those is a draw call or two: that is what takes the count past the park\'s usual 150. They are words on cards, a few triangles each. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

for (const [spec, one] of [[WEEK, day], [YEAR, month]]) {
  const file = lessonFile(spec.id);
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const { steps, add: step } = stepsFor(spec.id, tables, old);
  const ids = (placed) => placed.map((thing) => thing.id);

  /** Solid letters in the sky over the row. */
  const letters = (id, word, color, height, x, y) => ({
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: word, height, depth: Math.round(height * 28) / 100, drop: 3, color, float: true, shadow: false, spacing: SPACING },
    position: at(x, y, spec.sky.z),
  });
  const hindi = (id, word) => ({
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char: word, height: spec.sky.card.height, card: CARD },
    position: at(0, spec.sky.card.y, spec.sky.z + 0.15),
    arrive: 'pop',
  });

  // The title: its two words on one line, and the Hindi under them.
  const wide = (word, height) => height / letterHeight(font, word, Infinity, 1);
  const GAP = 0.6;
  const widths = spec.title.words.map((word) => wide(word, spec.sky.most));
  let left = -(widths.reduce((sum, w) => sum + w, 0) + GAP * (widths.length - 1)) / 2;
  const heading = [
    ...spec.title.words.map((word, i) => {
      const middle = left + widths[i] / 2;
      left += widths[i] + GAP;
      return letters(`title${i + 1}`, word, spec.title.colors[i], spec.sky.most, middle, spec.sky.y);
    }),
    hindi('titleHindi', spec.title.hindi),
  ];

  // The row, left to right, and each one's own name for the sky.
  const spots = places(spec.items.length, spec.row.gap, spec.row.z);
  const row = spec.items.map((item, i) => one(library, item, spots[i]));
  const names = spec.items.map((item) => [
    letters(`${item.key}Name`, item.name, item.color, letterHeight(font, item.name, spec.sky.most, spec.sky.widest), 0, spec.sky.y),
    hindi(`${item.key}Hindi`, item.hindi),
  ]);

  // "Hello kids!": the title over the open lawn.
  step(spec.hello, spec.length.hello, { show: ids(heading) });

  // One more each step: everything said so far stays, and the new one's name is in the sky.
  spec.items.forEach((item, i) => {
    step(item.say, i === 0 ? spec.length.first : spec.length.next, {
      show: ids([...row.slice(0, i + 1).flat(), ...names[i]]),
      highlight: item.key,
    });
  });

  // The whole row under the title.
  step(spec.whole, spec.length.whole, { show: ids([...row.flat(), ...heading]) });

  const objects = [...heading, ...row.flat(), ...names.flat()];
  const lesson = {
    id: old.id,
    template: 'identify',
    stage: 'sizepark',
    notes: spec.notes,
    budget: BUDGET,
    objects,
    steps,
  };
  await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
}
