#!/usr/bin/env node
/**
 * Lay the "lines" lesson out on the board in shape land.
 *
 *   node tools/build/lines.js     rewrites app/lessons/math-lkg-lines-curves.json
 *
 * It was six small cards on a table, three at a time, with a line drawn on
 * each. A line is the first shape a child draws, so the lesson stands where
 * the shapes lesson does (app/stages/shapeland.json, tools/build/shapes.js)
 * and is told the same way: "Hello kids!", then ONE line on the board at a
 * time, big and solid, and the voice says what it is. Its name is up on the
 * left in solid letters (STANDING over LINE) with the Hindi on a card under
 * it, and a bead runs along the line the way a pencil would draw it.
 *
 * The three straight ones come first (standing, sleeping, slanting), then
 * the three that bend (zigzag, curved, wavy). The last step hangs all six
 * together, small, for "Look at these lines."
 *
 * ## The words
 *
 * "Hello kids!" is new. Every other line is the lesson's own, word for word
 * in every language, so each keeps the voice it was recorded with. The lesson
 * used to say "Look at these lines." twice, once before each three; now it
 * says it once, at the end, over all six. The words are written HERE, in
 * English and Hindi (`say`); Marathi and Odia come from raw/translations/. A
 * clip is named after its step (math-lkg-lines-curves-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { shapePlan } from '../../app/src/builders/shape-plan.js';
import { ONE as BOARD, SPACING, letterHeight, loadFont, loadTables, stepsFor, title } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'math-lkg-lines-curves';

/** Where the land stands the board: the face of its panel, as z. Must match app/stages/shapeland.json. */
const BOARD_Z = -6;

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

/**
 * The board: the name on the left, as tools/lib/board.js has it, in two rows
 * of letters with the Hindi card under them; and the one line on the right,
 * with the board to itself.
 */
const NAME = { x: BOARD.word.x, first: 2.8, second: 2.2, hindi: 1.62, most: 0.44, widest: BOARD.nameWidth };
/** How big the one line is (metres to its unit), and the six of them together at the end; and how thick, as a part of that. */
const SIZE = { one: 1.9, all: 1.1, thick: 0.13 };
const GRID = { x: [-2.5, 0, 2.5], up: 0.7 };

const plan = shapePlan();
const mid = plan.bottom + plan.height / 2;
const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const letters = (id, text, colour, y) => {
  const height = letterHeight(font, text, NAME.most, NAME.widest);
  return {
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: text, height, depth: 0.12, drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
    position: at(NAME.x, y, BOARD_Z + 0.2),
  };
};

const objects = [...title(HELLO.word, HELLO.hindi, '#1557d6', mid, BOARD_Z)];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the board says what today is about, and nothing else is on it.
step(HELLO.say, LENGTH.hello, { show: ['helloWord', 'helloHindi'] });

const small = [];
LINES.forEach((line, i) => {
  const name = cap(line.id);
  objects.push(
    letters(`word${name}`, line.word, line.colour, NAME.first),
    letters(`line${name}`, 'LINE', line.colour, NAME.second),
    {
      id: `hindi${name}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: line.hindi, height: 0.4, card: '#fff3b0' },
      position: at(NAME.x, NAME.hindi, BOARD_Z + 0.1),
      arrive: 'pop',
    },
    // The line itself, hung on the board, with a bead drawing it over and over.
    {
      id: `big${name}`, build: 'boldline', contact: false,
      params: { kind: line.id, size: SIZE.one, thick: SIZE.thick, color: line.colour, trace: true },
      position: at(BOARD.x, mid, BOARD_Z),
      arrive: 'pop',
    },
    // And small, for the end: the straight three along the top, the three that bend under them.
    {
      id: `small${name}`, build: 'boldline', contact: false,
      params: { kind: line.id, size: SIZE.all, thick: SIZE.thick, color: line.colour },
      position: at(GRID.x[i % 3], mid + (i < 3 ? GRID.up : -GRID.up), BOARD_Z),
      arrive: 'pop',
    },
  );
  small.push(`small${name}`);

  // "This is a standing line.": that line, and its name.
  step(line.say, LENGTH.line, { highlight: `big${name}`, show: [`word${name}`, `line${name}`, `hindi${name}`, `big${name}`] });
});

// "Look at these lines.": all six.
step(ALL, LENGTH.all, { show: small });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: 'shapeland',
  notes:
    'Six lines on the board in shape land, one at a time, the way the shapes lesson shows a shape. "Hello kids!" first. ' +
    'Then each line alone, big and solid, with a bead running along it the way a pencil draws it, and its name on the left in solid letters ' +
    '(STANDING over LINE) with the Hindi on a card: standing, sleeping and slanting, then zigzag, curved and wavy. Every line keeps one colour. ' +
    'The last step hangs all six together, small ("Look at these lines."). ' +
    'Words and layout both come from tools/build/lines.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
