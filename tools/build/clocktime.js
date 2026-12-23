#!/usr/bin/env node
/**
 * Lay the "telling time: o'clock" lesson out as one big kind clock on a plain
 * page, and write its place.
 *
 *   node tools/build/clocktime.js
 *     writes app/stages/ghadimanch.json and app/lessons/math-ukg-time-oclock.json
 *
 * ## The clock is the thing taught
 *
 * It was the clock of a tower eleven metres off in a town square. Now it is
 * the biggest thing there is: a round clock on a wide block, its face nearly
 * half the picture high, twelve clear numbers, a short thick red hand and a
 * long thin blue one. The page behind it is one plain colour, and that colour
 * is the time of day. All of it is drawn, and played a step a line, by
 * `ghadinatak` (app/src/builders/ghadinatak.js):
 *
 *   1 to 5    the clock alone: hello; its twelve numbers come one by one; the
 *             short hand steps from hour to hour; the long hand goes all the
 *             way round; three o'clock
 *   6 to 10   the clock moves to the child's left; the hands go to the hour,
 *             and beside it a boy does what we do then: 7 wake up and brush,
 *             8 school, 1 lunch, 4 play, 9 sleep
 *   11        both hands on twelve; he and the clock cheer
 *
 * ## The words
 *
 * Always in one place, on the block under the clock, in solid letters of one
 * height, with the Hindi on a card under them. The hour is red like the short
 * hand that shows it, and O'CLOCK is blue like the long hand that says it.
 *
 * What is said, and its recordings, are the lesson's own and are not changed
 * here: they are read out of the lesson file as it stands and written back.
 * No step is shorter than it was. A clip is named after its step
 * (math-ukg-time-oclock-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-time-oclock';
const STAGE = 'ghadimanch';

/** The eyes of whoever is watching on a screen, above the ground; and how far off the middle of the stand is. */
const EYE = 1.25, AWAY = 2.5;
/** The words on the block: the foot of the letters and of the card, how far out; where the block's middle is, alone and with the boy beside it (FACE.x in ghadinatak.js). */
const WORD = { foot: 0.562, card: 0.306, z: 0.17, most: 0.235, widest: 2.2, gap: 0.13, hindi: 0.205, alone: 0, beside: -1.53 };

const RED = '#d3121f', BLUE = '#1650cc', INK = '#26325f', TEAL = '#0b7f78';

/** The steps: what the voice says, the words on the block (each its own colour), when they come, and how long the step is. */
const STEPS = [
  { words: [['CLOCK', TEAL]], hindi: 'घड़ी', when: 1.5, length: 8500, en: 'Hello kids! Look at the big clock. Today we will learn to tell the time.' },
  { words: [['1', RED], ['TO', INK], ['12', BLUE]], hindi: '1 से 12', when: 1.4, length: 9000, en: 'A clock has twelve numbers, from one to twelve.' },
  { words: [['SHORT', RED], ['HAND', RED]], hindi: 'छोटी सुई', when: 0.7, length: 9500, en: 'This is the short hand. It tells the hour.' },
  { words: [['LONG', BLUE], ['HAND', BLUE]], hindi: 'बड़ी सुई', when: 0.7, length: 8000, en: 'This is the long hand. It goes all the way round.' },
  { hour: 3, hindi: '3 बजे', when: 4.2, length: 9500, en: "The long hand is on twelve. The short hand is on three. It is three o'clock." },
  { hour: 7, hindi: '7 बजे', when: 1.35, length: 9500, en: "It is seven o'clock. Time to wake up and brush our teeth." },
  { hour: 8, hindi: '8 बजे', when: 1.35, length: 8500, en: "It is eight o'clock. Time to go to school." },
  { hour: 1, hindi: '1 बजा', when: 1.35, length: 8500, en: "It is one o'clock. Time to eat lunch." },
  { hour: 4, hindi: '4 बजे', when: 1.35, length: 8500, en: "It is four o'clock. Time to play." },
  { hour: 9, hindi: '9 बजे', when: 1.35, length: 10500, en: "It is nine o'clock. Time to sleep. Good night!" },
  { hour: 12, hindi: '12 बजे', when: 2.4, length: 9000, en: "Both hands are on twelve. It is twelve o'clock. Well done, kids!" },
].map((s) => ({ ...s, words: s.words ?? [[String(s.hour), RED], ["O'CLOCK", BLUE]] }));

const font = await loadFont();

/* ---------------------------------------------------------------- words -- */

/** Every word is the same height: that at which the longest line fits the block. */
const HIGH = Math.min(...STEPS.map((s) => letterHeight(font, s.words.map(([w]) => w).join(''), WORD.most, WORD.widest - WORD.gap * (s.words.length - 1))));
/** How wide a word is at that height. */
const wide = (word) => (([...word].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (word.length - 1)) * HIGH) / 0.714;

/** It is not there, then it pops up at second `when`, a little past its size and back. */
const pops = (place, when) => ({
  exact: true,
  path: [
    { t: 0, at: place, size: 0.001 },
    { t: when, at: place, size: 0.001 },
    { t: when + 0.22, at: place, size: 1.1 },
    { t: when + 0.4, at: place, size: 1, stop: true },
  ],
});

function sign(step, i) {
  const middle = i < 5 ? WORD.alone : WORD.beside, z = WORD.z - AWAY, key = `step${i + 1}`;
  const widths = step.words.map(([w]) => wide(w));
  let left = middle - (widths.reduce((a, b) => a + b, 0) + WORD.gap * (widths.length - 1)) / 2;
  const things = step.words.map(([word, color], n) => {
    const place = [left + widths[n] / 2, WORD.foot, z];
    left += widths[n] + WORD.gap;
    return {
      id: `${key}Word${n + 1}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: HIGH, depth: 0.012, drop: 0, color, float: false, shadow: false, spacing: SPACING },
      position: at(...place), perform: pops(place, step.when),
    };
  });
  const card = [middle, WORD.card, z];
  things.push({
    id: `${key}Hindi`, build: 'glyph', contact: false, castShadow: false,
    params: { char: step.hindi, height: WORD.hindi, card: '#ffffff' },
    position: at(...card), perform: pops(card, step.when + 0.2),
  });
  return things;
}

/* ---------------------------------------------------------------- stage -- */

const props = [
  {
    build: 'studio', position: at(0, 0, 0), contact: false, castShadow: false,
    params: { color: '#fdeed6', radius: 45, floor: 0.1 },
    _comment: 'The plain page. `ghadinatak` lays its own page of the hour\'s colour inside this one.',
  },
  {
    build: 'ghadinatak', position: at(0, 0, -AWAY), contact: false,
    _comment: 'The stand, the clock, the boy, and what each hour brings.',
  },
];
const stage = {
  id: STAGE,
  _comment:
    'The clock\'s own little stage (घड़ी मंच): a big round clock on a wide block, on one low stand in front of the child, on a plain page whose colour is the time of day. Nothing else. ' +
    '`ghadinatak` (app/src/builders/ghadinatak.js) draws all of it and plays the lesson a line a step. The child is not moved. ' +
    'The light written here is the day\'s; `ghadinatak` dims it for nine o\'clock at night and puts it back. ' +
    'WRITTEN BY tools/build/clocktime.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Kept only for its light: the page is all that is seen.' },
  sun: { position: '-2 9 8', color: '#fff3e0', intensity: 1.15 },
  light: { sky: '#fff8ee', ground: '#ffe9cc', intensity: 0.6, _comment: 'Soft and warm: a side in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, -AWAY), contact: 0.26, contactLift: 0.014, _comment: 'The stand and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};

/* --------------------------------------------------------------- lesson -- */

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));
if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${STEPS.length} here`);
const objects = [];
const steps = old.steps.map((was, i) => {
  const s = STEPS[i];
  if (was.script.en !== s.en) throw new Error(`${LESSON} step ${i + 1}: the lesson says "${was.script.en}", and this says "${s.en}"`);
  const things = sign(s, i);
  objects.push(...things);
  return { duration: Math.max(was.duration, s.length), script: was.script, audio: was.audio, show: things.map((o) => o.id) };
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    "Telling the time, o'clock (sheet topic 165), with one big kind clock on a plain page whose colour is the time of day. The child is not moved. " +
    'The clock, the boy and all he uses are drawn by `ghadinatak` (app/src/builders/ghadinatak.js), and each line is seen as it is said. The short thick hand is red and the long thin hand blue all through. ' +
    'Step 1, the clock pops up and its hands run round to twelve. Step 2, its twelve numbers come one by one. Step 3, the short hand lights, wags and steps from hour to hour. Step 4, the long hand lights and goes once all the way round. ' +
    "Step 5, the long hand goes to 12, the short hand to 3: 3 O'CLOCK. Then the clock moves to the child's left and a boy does what we do at each hour: 7, he wakes, stretches and brushes his teeth; 8, bag on, he waves and walks in at the school door; " +
    '1, he eats from a thali; 4, he plays with a ball; 9, the page is night, he yawns, gets into bed and sleeps. Step 11, both hands lie on twelve, and he and the clock cheer. ' +
    "The words are always on the block under the clock, the hour red like the short hand and O'CLOCK blue like the long one, with the Hindi on a card. " +
    'It all runs on the lesson\'s clock: the same on every headset, still on Pause. The words said are kept from the lesson as it stands; the layout comes from tools/build/clocktime.js: change it there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}; letters ${HIGH} m tall`);
