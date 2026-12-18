#!/usr/bin/env node
/**
 * Lay the "telling time: o'clock" lesson out in the clock-tower square.
 *
 *   node tools/build/clocktime.js     writes app/lessons/math-ukg-time-oclock.json
 *
 * The child stands in the paved square of an old town (app/stages/ghantaghar.json)
 * in front of its sandstone clock tower. The tower's clock is the lesson
 * (app/src/builders/clocktower.js): its numbers light up one by one as they
 * are counted, the short hand and then the long hand glow as each is named,
 * and at every time the voice says, the hands really turn round to it.
 *
 * "Hello kids!" first. Then what a clock has: twelve numbers, a short hand
 * and a long hand. Then the rule: the long hand on twelve is "o'clock", shown
 * at three o'clock. Then a day by the clock, one time a step, each with the
 * one thing that time is for, in the middle of the square:
 *
 *    7 o'clock   wake up and brush our teeth   a toothbrush and paste on a chowki
 *    8 o'clock   go to school                  the school bus drives up
 *    1 o'clock   lunch                         a thali on the chowki
 *    4 o'clock   play                          a football rolls in
 *    9 o'clock   sleep                         night falls; a teddy on a cot
 *
 * and last, both hands on twelve. Each time hangs in the air in solid letters
 * ("7 O'CLOCK") with the Hindi on a card under it ("7 बजे").
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (math-ukg-time-oclock-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-time-oclock';
const STAGE = 'ghantaghar';

/** Where the tower stands, and where its name for each step hangs: in front of it and under its face. */
const TOWER = { z: -11 };
const NAME = { y: 2.95, z: -5.6, most: 0.5, widest: 5.2, gap: 0.32 };
const CARD = { y: 2.36, z: -5.45, height: 0.42, color: '#fff3b0' };
/** Where the thing a step names stands: in the open middle of the square, near the child. */
const SPOT = { x: 0, z: -2.8 };

/**
 * The steps, in order. `clock` is what the tower's clock does on the step
 * (see clocktower.js); `name` is the words in the air and `hindi` the card;
 * `things` are what stands in the square for it.
 */
const STEPS = [
  {
    clock: '12:00',
    name: 'CLOCK', hindi: 'घड़ी', color: '#1557d6',
    say: { en: 'Hello kids! Look at the big clock. Today we will learn to tell the time.', hi: 'नमस्ते बच्चो! इस बड़ी घड़ी को देखो। आज हम समय देखना सीखेंगे।' },
    length: 8500,
  },
  {
    clock: '12:00 numbers',
    name: '1 TO 12', hindi: '1 से 12', color: '#c0280f',
    say: { en: 'A clock has twelve numbers, from one to twelve.', hi: 'घड़ी में एक से बारह तक, बारह अंक होते हैं।' },
    length: 9000,
  },
  {
    clock: '12:00 hour',
    name: 'SHORT HAND', hindi: 'छोटी सुई', color: '#d8340f',
    say: { en: 'This is the short hand. It tells the hour.', hi: 'यह छोटी सुई है। यह घंटा बताती है।' },
    length: 7000,
  },
  {
    clock: '1:00 minute',
    name: 'LONG HAND', hindi: 'बड़ी सुई', color: '#d8340f',
    say: { en: 'This is the long hand. It goes all the way round.', hi: 'यह बड़ी सुई है। यह पूरा चक्कर लगाती है।' },
    length: 8000,
  },
  {
    clock: '3:00',
    name: "3 O'CLOCK", hindi: '3 बजे', color: '#1557d6',
    say: { en: "The long hand is on twelve. The short hand is on three. It is three o'clock.", hi: 'बड़ी सुई बारह पर है। छोटी सुई तीन पर है। तीन बजे हैं।' },
    length: 9500,
  },
  {
    clock: '7:00',
    name: "7 O'CLOCK", hindi: '7 बजे', color: '#0f8a32',
    say: { en: "It is seven o'clock. Time to wake up and brush our teeth.", hi: 'सात बजे हैं। उठने और दाँत साफ़ करने का समय।' },
    things: ['chowki', 'toothbrush', 'paste'],
    length: 8000,
  },
  {
    clock: '8:00',
    name: "8 O'CLOCK", hindi: '8 बजे', color: '#e25a00',
    say: { en: "It is eight o'clock. Time to go to school.", hi: 'आठ बजे हैं। स्कूल जाने का समय।' },
    things: ['bus'],
    length: 8000,
  },
  {
    clock: '1:00',
    name: "1 O'CLOCK", hindi: '1 बजा', color: '#7b2fbe',
    say: { en: "It is one o'clock. Time to eat lunch.", hi: 'एक बजा है। खाना खाने का समय।' },
    things: ['chowki', 'thali'],
    length: 8000,
  },
  {
    clock: '4:00',
    name: "4 O'CLOCK", hindi: '4 बजे', color: '#00838a',
    say: { en: "It is four o'clock. Time to play.", hi: 'चार बजे हैं। खेलने का समय।' },
    things: ['ball'],
    length: 7500,
  },
  {
    clock: '9:00 night',
    name: "9 O'CLOCK", hindi: '9 बजे', color: '#ffd23f',
    say: { en: "It is nine o'clock. Time to sleep. Good night!", hi: 'नौ बजे हैं। सोने का समय। शुभ रात्रि!' },
    things: ['night', 'cot', 'teddy'],
    length: 8500,
  },
  {
    clock: '12:00',
    name: "12 O'CLOCK", hindi: '12 बजे', color: '#cf1414',
    say: { en: "Both hands are on twelve. It is twelve o'clock. Well done, kids!", hi: 'दोनों सुइयाँ बारह पर हैं। बारह बजे हैं। शाबाश बच्चो!' },
    length: 9000,
  },
];

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const need = (id) => {
  if (!library[id]) throw new Error(`${id} is not in the library`);
  return library[id];
};

/** The chowki the small things stand on, its top a child's knee high. */
const CHOWKI = 1.4;
const chowkiTop = need('realchowki').height * CHOWKI;

const scale = (s) => at(s, s, s);

/** The things in the square, by key. Each grown to about two and a half times life, as near the child everywhere. */
const THINGS = {
  chowki: {
    id: 'chowki', model: 'realchowki', position: at(SPOT.x, 0, SPOT.z), rotation: '0 0 0', scale: scale(CHOWKI), arrive: 'pop',
  },
  toothbrush: {
    id: 'toothbrush', model: 'realtoothbrush', contact: false,
    position: at(SPOT.x - 0.05, chowkiTop, SPOT.z + 0.14), rotation: '0 80 0', scale: scale(5), arrive: 'pop',
  },
  paste: {
    id: 'paste', model: 'realbrushpaste', contact: false,
    position: at(SPOT.x + 0.05, chowkiTop, SPOT.z - 0.14), rotation: '0 96 0', scale: scale(4.2), arrive: 'pop',
  },
  thali: {
    id: 'thali', model: 'realthali', contact: false,
    position: at(SPOT.x, chowkiTop, SPOT.z), rotation: '0 200 0', scale: scale(3), arrive: 'pop',
  },
  // The school bus comes up the square from the right and stops behind the name, its side to the child.
  bus: {
    id: 'bus', model: 'realschoolbus', position: at(16, 0, -7.2), rotation: '0 -90 0', scale: scale(1),
    perform: {
      path: [
        { t: 0, at: [16, 0, -7.2], yaw: -90 },
        { t: 3.6, at: [0.6, 0, -7.2], yaw: -90, stop: true },
        { t: 20, at: [0.6, 0, -7.2], yaw: -90, stop: true },
      ],
    },
  },
  // The football rolls in from the right and comes to rest in front of the child.
  ball: {
    id: 'ball', model: 'realsoccerball', position: at(4.2, 0, SPOT.z), scale: scale(2.6),
    perform: {
      path: [
        { t: 0, at: [4.2, 0, SPOT.z], yaw: 0, roll: 0 },
        { t: 2.6, at: [0.2, 0, SPOT.z], yaw: 0, roll: 1040, stop: true },
        { t: 20, at: [0.2, 0, SPOT.z], yaw: 0, roll: 1040, stop: true },
      ],
    },
  },
  night: { id: 'night', build: 'nightfall', contact: false, castShadow: false, params: {}, position: '0 0 0' },
  cot: { id: 'cot', model: 'realcharpai', position: at(SPOT.x, 0, SPOT.z - 0.2), rotation: '0 0 0', scale: scale(1.25), arrive: 'pop' },
  teddy: {
    id: 'teddy', model: 'realteddy', contact: false,
    position: at(SPOT.x, need('realcharpai').height * 1.25 - 0.04, SPOT.z - 0.2), rotation: '0 0 0', scale: scale(2.3), arrive: 'pop',
  },
};

/** A name in solid letters across the air in front of the tower: its words side by side, centred. */
function name(key, text, hindi, color) {
  const words = text.split(' ');
  const height = letterHeight(font, words.join(''), NAME.most, NAME.widest - NAME.gap * (words.length - 1));
  const wide = (word) => height / letterHeight(font, word, Infinity, 1);
  const widths = words.map(wide);
  let left = -(widths.reduce((sum, w) => sum + w, 0) + NAME.gap * (words.length - 1)) / 2;
  const placed = words.map((word, i) => {
    const middle = left + widths[i] / 2;
    left += widths[i] + NAME.gap;
    return {
      id: `${key}Word${i + 1}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height, depth: Math.round(height * 28) / 100, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: at(middle, NAME.y, NAME.z),
    };
  });
  placed.push({
    id: `${key}Hindi`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: CARD.height, card: CARD.color },
    position: at(0, CARD.y, CARD.z),
    arrive: 'pop',
  });
  return placed;
}

const clock = {
  id: 'clock', build: 'clocktower', castShadow: true,
  params: { plan: STEPS.map((s) => s.clock), face: 6.6, radius: 1.55 },
  position: at(0, 0, TOWER.z),
};

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const objects = [clock];
const used = new Set();
STEPS.forEach((s, i) => {
  const words = name(`step${i + 1}`, s.name, s.hindi, s.color);
  objects.push(...words);
  const things = (s.things ?? []).map((key) => THINGS[key]);
  for (const thing of things) if (!used.has(thing.id)) { used.add(thing.id); objects.push(thing); }
  step(s.say, s.length, { show: [clock.id, ...words.map((w) => w.id), ...things.map((t) => t.id)] });
});

/**
 * The square is a whole town round the child: flats, shops and houses on
 * every side so no green field shows, and the tower in front.
 */
const BUDGET = {
  triangles: 320000,
  drawCalls: 160,
  distinctProps: 14,
  why:
    'The square is closed on every side by the town\'s own buildings (flats, shops, an old house, a veranda house), with lamps, benches, a snack cart, an auto and pigeons round the edge: an open side would show the same green field every other lesson looks out on. ' +
    'The sun shadows count the square\'s things twice. The clock tower is a few hundred boxes baked into one mesh, and its face and hands are six small meshes more. The thali is the heaviest thing a step adds.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    "Telling the time, o'clock, in the clock-tower square of an old town. \"Hello kids!\" first, before the tower's big clock. Then what a clock has: its twelve numbers light up one after the other as they are counted; the short hand glows as it is named, then the long hand, which goes once all the way round. " +
    "Then the rule, at three o'clock: the long hand on twelve, the short hand on three. Then a day by the clock, the hands turning round to each time as it is said: seven o'clock, wake up and brush (a toothbrush and paste on a chowki); eight, school (the school bus drives up); one, lunch (a thali); four, play (a football rolls in); nine, sleep (night falls, the clock face is lit, a teddy on a cot). " +
    "Last, both hands on twelve. Each time hangs in the air in solid letters with the Hindi on a card. The hands run on the lesson's clock: the same on every headset, still on Pause. Words, layout and the clock's part come from `node tools/build/clocktime.js`: change them there.",
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
