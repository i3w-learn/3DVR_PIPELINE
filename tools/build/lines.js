#!/usr/bin/env node
/**
 * Lay the "lines" lesson out in the playroom.
 *
 *   node tools/build/lines.js     rewrites app/lessons/math-lkg-lines-curves.json
 *
 * A line is the first shape a child draws, so the lesson is held where the
 * shapes lesson is (app/stages/playroom.json, tools/build/shapes.js) and is
 * told the same way: "Hello kids!", with six small lines dropping onto the
 * play table, then ONE line on the table at a time, big and solid like a
 * wooden piece, and the voice says what it is. A standing line stands, a
 * sleeping line lies down, a slanting one leans. A bead runs along the line
 * the way a pencil would draw it. Its name is in the air over the table in
 * solid letters (STANDING LINE) and in Hindi on a card on the carpet in
 * front.
 *
 * The three straight ones come first (standing, sleeping, slanting), then
 * the three that bend (zigzag, curved, wavy). The last step hangs all six
 * together in the air over the table, for "Look at these lines."
 *
 * ## The words
 *
 * Every line is the lesson's own, word for word in every language, so each
 * keeps the voice it was recorded with. The words are written HERE, in
 * English and Hindi (`say`); Marathi and Odia come from raw/translations/. A
 * clip is named after its step (math-lkg-lines-curves-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { playroomPlan } from '../../app/src/builders/playroom-plan.js';
import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'math-lkg-lines-curves';

/**
 * The six lines, in the order the lesson says them, each in a colour it
 * keeps. Deep colours, because the renderer washes a lit colour out towards
 * pastel. The Hindi names are the ones the voice says.
 */
const LINES = [
  { id: 'standing', word: 'STANDING', hindi: 'खड़ी रेखा', colour: '#d42a20', say: { en: 'This is a standing line.', hi: 'यह खड़ी रेखा है।' } },
  { id: 'sleeping', word: 'SLEEPING', hindi: 'लेटी रेखा', colour: '#1557d6', say: { en: 'This is a sleeping line.', hi: 'यह लेटी रेखा है।' } },
  { id: 'slanting', word: 'SLANTING', hindi: 'तिरछी रेखा', colour: '#0f8a32', say: { en: 'This is a slanting line.', hi: 'यह तिरछी रेखा है।' } },
  { id: 'zigzag', word: 'ZIGZAG', hindi: 'टेढ़ी-मेढ़ी रेखा', colour: '#e25a00', say: { en: 'This is a zigzag line.', hi: 'यह टेढ़ी-मेढ़ी रेखा है।' } },
  { id: 'curve', word: 'CURVED', hindi: 'वक्र रेखा', colour: '#7b2fbe', say: { en: 'This is a curved line.', hi: 'यह वक्र रेखा है।' } },
  { id: 'wavy', word: 'WAVY', hindi: 'लहरदार रेखा', colour: '#00838a', say: { en: 'This is a wavy line.', hi: 'यह लहरदार रेखा है।' } },
];

const HELLO = {
  word: 'LINES', hindi: 'रेखाएँ',
  say: { en: 'Hello kids! Today we will learn about lines.', hi: 'नमस्ते बच्चो! आज हम रेखाओं के बारे में सीखेंगे।' },
};
const ALL = { en: 'Look at these lines.', hi: 'ये रेखाएँ देखो।' };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, line: 6000, all: 7000 };

/** The card a name is written on: the cream of drawing paper, as in the shapes lesson. */
const CARD = '#fff7df';

/**
 * How big the one line is, in metres to its unit: an upright one is that
 * tall, one that runs across is that wide. And the small ones: six in a row
 * on the table for "Hello kids!", and six hung together at the end. `thick`
 * is how thick a line is, as a part of its size.
 */
const SIZE = { tall: 1.2, wide: 1.5, hello: 0.4, all: 0.78, thick: 0.13 };
const UPRIGHT = new Set(['standing', 'slanting']);

/** The six together at the end, hung in the air over the table: three across, the straight ones over the ones that bend. */
const GRID = { x: [-1.15, 0, 1.15], top: 2.02, bottom: 1.12 };

/** The line on the table looks a little from side to side, so it is seen to be a solid thing. */
const SWAY = { period: 9, swing: 14 };

const plan = playroomPlan();
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/** How wide a word in solid letters is, in metres, at a cap height. */
const wide = (text, height) => ([...text].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (text.length - 1)) * (height / 0.714);

/** A word in solid letters in the air over the table: they drop in from under the ceiling and then bob a little. */
const letters = (id, text, colour, height, x, more = {}) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: text, height, depth: 0.2, drop: 1.1, color: colour, float: true, shadow: false, spacing: SPACING, ...more },
  position: at(plan.table.x + x, plan.word.y, plan.word.z),
});

/** Two words side by side on one row, as tall as will let the two fit in the room a word has: "STANDING" and "LINE". */
function row(first, second, colour, ids) {
  let height = plan.word.most;
  const gap = () => 0.5 * height;
  while (wide(first, height) + gap() + wide(second, height) > plan.word.widest) height -= 0.01;
  height = Math.round(height * 100) / 100;
  const whole = wide(first, height) + gap() + wide(second, height);
  return [
    // Still, where one word would bob: each word sways about its own middle, and two swaying apart do not read as one name.
    letters(ids[0], first, colour, height, -whole / 2 + wide(first, height) / 2, { float: false }),
    letters(ids[1], second, colour, height, whole / 2 - wide(second, height) / 2, { float: false, wait: 0.25 }),
  ];
}

/** A word on a card. */
const card = (id, text, height, x, y, z) => ({
  id, build: 'glyph', contact: false, castShadow: false,
  params: { char: text, height, card: CARD },
  position: at(x, y, z),
  arrive: 'pop',
});

/** One line as a solid piece, stood on the table. */
const stood = (id, line, size, x, z, more = {}) => ({
  id, build: 'boldline', contact: false,
  params: { kind: line.id, size, thick: SIZE.thick, color: line.colour, stand: true, ...more },
  position: at(plan.table.x + x, plan.table.top, z),
  arrive: 'pop',
});

const objects = [
  letters('helloWord', HELLO.word, '#1557d6', plan.word.most, 0),
  card('helloHindi', HELLO.hindi, plan.hindi.height, plan.table.x, plan.hindi.y, plan.hindi.z),
];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and the six lines, small, dropping onto the table one after another.
LINES.forEach((line, i) => {
  objects.push({
    ...stood(`hello${cap(line.id)}`, line, SIZE.hello, (i - 2.5) * 0.5, plan.table.z + 0.1),
    arrive: { how: 'fall', from: 0.8 + i * 0.3, duration: 0.55 + i * 0.2 },
  });
});
step(HELLO.say, LENGTH.hello, { show: objects.map((o) => o.id) });

const small = [];
LINES.forEach((line, i) => {
  const name = cap(line.id);
  objects.push(
    ...row(line.word, 'LINE', line.colour, [`word${name}`, `line${name}`]),
    // Its Hindi name, on the carpet against the front of the table.
    card(`hindi${name}`, line.hindi, 0.26, plan.table.x, plan.label.y + 0.06, plan.label.z),
    // The line itself, stood on the table, with a bead drawing it over and over.
    { ...stood(`big${name}`, line, UPRIGHT.has(line.id) ? SIZE.tall : SIZE.wide, 0, plan.table.z, { trace: true }), turn: SWAY },
    // And smaller, for the end: the straight three along the top, the three that bend under them.
    {
      id: `small${name}`, build: 'boldline', contact: false, castShadow: false,
      params: { kind: line.id, size: SIZE.all, thick: SIZE.thick, color: line.colour },
      position: at(plan.table.x + GRID.x[i % 3], i < 3 ? GRID.top : GRID.bottom, plan.table.z),
      arrive: 'pop',
    },
  );
  small.push(`small${name}`);

  // "This is a standing line.": that line, and its name.
  step(line.say, LENGTH.line, { show: [`word${name}`, `line${name}`, `hindi${name}`, `big${name}`] });
});

// "Look at these lines.": all six.
step(ALL, LENGTH.all, { show: small });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: 'playroom',
  notes:
    'Six lines in the playroom, one at a time, the way the shapes lesson shows a shape. "Hello kids!" first, under the word LINES, ' +
    'while six small lines drop onto the play table. Then each line alone, big and solid like a wooden piece stood on the table (a standing ' +
    'line stands, a sleeping line lies down), with a bead running along it the way a pencil draws it, its name in the air in solid letters ' +
    '(STANDING LINE) and the Hindi on a card on the carpet: standing, sleeping and slanting, then zigzag, curved and wavy. Every line keeps ' +
    'one colour. The last step hangs all six together in the air over the table ("Look at these lines."). ' +
    'Words and layout both come from tools/build/lines.js: change them there.',
  budget: {
    triangles: 420000,
    drawCalls: 200,
    distinctProps: 40,
    why: 'The lesson itself places only lines and letters. The count is the playroom: about forty kinds of model, because a room full of toys is many kinds of thing, each fetched once, and the shelf unit and every small toy on a shelf drawn in all their places with one stroke a kind. The checker counts them all, and twice over because the room has sun shadows.',
  },
  objects,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
