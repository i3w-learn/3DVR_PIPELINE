#!/usr/bin/env node
/**
 * Lay the "day and night" lesson out as one day on a little green hill, and
 * write its place.
 *
 *   node tools/build/daynight.js
 *     writes app/stages/dinraat.json and app/lessons/evs-nur-day-night.json
 *
 * ## The page is the thing taught
 *
 * The whole sky round the child is one soft colour, and it changes as the
 * day goes: peach before the sun, pale blue and gold in the morning, bright
 * blue at noon, orange and rose in the evening, deep blue at night, and
 * peach again. In front of the child is one low round hill, like a toy: a
 * little house, a round tree, a white cock on a post, a few flowers, and the
 * girl who lives in the house. All of it is drawn, and played a step a line,
 * by `dinraat` (app/src/builders/dinraat.js):
 *
 *   hello     day on the left with the sun, night on the right with the moon
 *   MORNING   the sun comes up sleepy behind the hill; the cock crows, the
 *             birds fly up, she comes out and stretches
 *   SUN       the sun comes close, big and smiling; its light pours down and
 *             the flowers open
 *   DAY       bright blue, two white clouds; her friend comes with a ball
 *   PLAY      the two of them throw the ball
 *   EVENING   the sun goes down red behind the hill; the birds fly home, her
 *             friend goes home, she walks to her door
 *   NIGHT     deep blue; the window lights up
 *   MOON      the moon comes up where the sun did, big, with a kind face
 *   STARS     the stars come out one by one and twinkle; one falls
 *   SLEEP     the house comes close and its front goes down like a doll's
 *             house: she is asleep in bed; the lamp goes out
 *   MORNING   the moon goes down, the sky warms, the sun comes up, the cock
 *             crows, and she comes out and waves
 *
 * The child is not moved. The hill is 3.3 m off and its top half a metre
 * up, so the children on it are a quarter of the picture high; the sun and
 * the moon go over on one path on the child's left, never more than thirty
 * degrees up.
 *
 * ## The words
 *
 * One word a step, always in the same place: high on the right, over the
 * house, where neither the sun nor the moon ever goes. The word in solid
 * letters, and its Hindi on a card under it. Each has a colour that reads
 * on that step's sky: pale at night.
 *
 * What is said, and its recordings, are the lesson's own and are not changed
 * here: they are read out of the lesson file as it stands and written back
 * (the English and the Hindi are below, and the two must agree). No step is
 * shorter than it was. A clip is named after its step
 * (evs-nur-day-night-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, SPACING } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-day-night';
const STAGE = 'dinraat';

/** The eyes of whoever is watching on a screen, above the ground they stand on; and how far off the middle of the hill is. */
const EYE = 1.25, HILL = 3.3;
/** The teacher's picture is 1280 dots by 720, and a thing a metre big a metre away is 437 dots. */
const VIEW = { cx: 640, cy: 360, f: 437 };

/**
 * The day, a step at a time: the word hung in the sky, its Hindi, and the
 * colour of each. `at` is the second of the step the word comes in at.
 * `say` is what the voice says, in English and Hindi (Marathi and Odia are
 * in the lesson file with them).
 */
const STEPS = [
  {
    key: 'hello',
    say: { en: 'Hello kids! Today we will learn about day and night.', hi: 'नमस्ते बच्चो! आज हम दिन और रात के बारे में सीखेंगे।' },
    length: 7000,
  },
  {
    key: 'morning', word: 'MORNING', hindi: 'सुबह', ink: '#6a3fd6', side: '#4a2aa0', at: 0.9,
    say: { en: 'This is morning. The sun comes up.', hi: 'यह सुबह है। सूरज निकलता है।' },
    length: 9000,
  },
  {
    key: 'sun', word: 'SUN', hindi: 'सूरज', ink: '#f2600c', side: '#b9400a',
    say: { en: 'This is the sun. The sun gives us light.', hi: 'यह सूरज है। सूरज हमें रोशनी देता है।' },
    length: 7500,
  },
  {
    key: 'day', word: 'DAY', hindi: 'दिन', ink: '#ffd83b', side: '#e08a00',
    say: { en: 'It is day. The sky is bright and blue.', hi: 'अब दिन है। आसमान साफ़ और नीला है।' },
    length: 7500,
  },
  {
    key: 'play', word: 'PLAY', hindi: 'खेलना', ink: '#ffffff', side: '#2f6fc0',
    say: { en: 'In the day, we play.', hi: 'दिन में हम खेलते हैं।' },
    length: 8500,
  },
  {
    key: 'evening', word: 'EVENING', hindi: 'शाम', ink: '#fff3c4', side: '#d9843a',
    say: { en: 'This is evening. The sun goes down.', hi: 'यह शाम है। सूरज डूबता है।' },
    length: 9500,
  },
  {
    key: 'night', word: 'NIGHT', hindi: 'रात', ink: '#cfe0ff', side: '#6f86e0', night: true,
    say: { en: 'This is night. The sky is dark.', hi: 'यह रात है। आसमान में अँधेरा है।' },
    length: 7500,
  },
  {
    key: 'moon', word: 'MOON', hindi: 'चाँद', ink: '#fffbe6', side: '#9aa8ee', night: true,
    say: { en: 'This is the moon. The moon shines at night.', hi: 'यह चाँद है। चाँद रात में चमकता है।' },
    length: 7500,
  },
  {
    key: 'stars', word: 'STARS', hindi: 'तारे', ink: '#fff8d8', side: '#8f9be8', night: true,
    say: { en: 'These are the stars. The stars twinkle.', hi: 'ये तारे हैं। तारे टिमटिमाते हैं।' },
    length: 7500,
  },
  {
    key: 'sleep', word: 'SLEEP', hindi: 'सोना', ink: '#e3d6ff', side: '#8a72d6', night: true,
    say: { en: 'At night, we sleep.', hi: 'रात में हम सोते हैं।' },
    length: 8000,
  },
  {
    key: 'again', word: 'MORNING', hindi: 'सुबह', ink: '#6a3fd6', side: '#4a2aa0', at: 5.0,
    say: { en: 'Night goes, and the morning comes again!', hi: 'रात जाती है, और फिर से सुबह आती है!' },
    length: 10500,
  },
];

/**
 * Where the word is, in the picture's dots: the middle of it across, the
 * foot of its letters, and the foot of the card under it; how far off it is;
 * how tall its letters are at most, how wide the word may be, and how tall
 * the card is. All in metres but the dots.
 */
const WORD = { x: 900, foot: 128, card: 192, far: 3.9, most: 0.6, widest: 2.9, hindi: 0.46 };
/** The title: DAY on the left, on the day's sky, and NIGHT on the right, on the night's. */
const TITLE = [
  { key: 'TitleDay', word: 'DAY', hindi: 'दिन', ink: '#ffd83b', side: '#e08a00', x: 246, at: 0.5 },
  { key: 'TitleNight', word: 'NIGHT', hindi: 'रात', ink: '#cfe0ff', side: '#6f86e0', x: 1012, at: 0.8, night: true },
];
/** The card the Hindi is on: cream by day, a paler one at night. */
const CARD = '#fff3b0', CARD_NIGHT = '#fff7d6';

const font = await loadFont();
const readJson = async (file) => JSON.parse(await fs.readFile(file, 'utf8'));
const round = (n) => Math.round(n * 1000) / 1000;

/* ---------------------------------------------------------------- words -- */

/** A place of the picture (dots across, dots down), this many metres from the child's eyes, in the land's metres. */
const spot = (x, y, far) => [round(((x - VIEW.cx) * far) / VIEW.f), round(EYE - ((y - VIEW.cy) * far) / VIEW.f), round(-far)];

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

/** A word in solid letters with its Hindi on a card under it, at a place across the picture. */
function named({ key, word, hindi, ink, side, night, at: when = 0.35, x = WORD.x }) {
  const name = key[0].toUpperCase() + key.slice(1);
  const height = letterHeight(font, word, WORD.most, WORD.widest);
  const letters = spot(x, WORD.foot, WORD.far), card = spot(x, WORD.card, WORD.far + 0.02);
  return [
    {
      id: `word${name}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height, depth: round(height * 0.14), drop: 0, color: ink, side, float: false, shadow: false, halo: 0, spacing: SPACING },
      position: at(...letters),
      perform: pops(letters, when),
    },
    {
      id: `hindi${name}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: WORD.hindi, card: night ? CARD_NIGHT : CARD },
      position: at(...card),
      perform: pops(card, when + 0.25),
    },
  ];
}

const objects = [];
const shown = new Map();
for (const s of STEPS) {
  const things = s.word ? named(s) : TITLE.flatMap((t) => named(t));
  objects.push(...things);
  shown.set(s.key, things.map((o) => o.id));
}
// The cock's crow is the sound of the morning's word: `dinraat` asks for it when he throws his head up.
const VOICE = objects.find((o) => o.id === 'wordMorning');
VOICE.sound = 'rooster.mp3';

/* ---------------------------------------------------------------- stage -- */

const props = [
  {
    build: 'dinraat', position: at(0, 0, -HILL), contact: false,
    params: { eye: { x: 0, y: EYE, z: HILL }, radius: 40, voice: VOICE.id },
    _comment: 'The sky all round, the sun, the moon, the stars and the clouds; the hill, the house, the tree, the cock, the birds, the two children and their ball.',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'Day and night (दिन-रात): one low round green hill in front of the child, with a little house, a tree, a cock on a post and a girl, and all round it a sky of one soft colour that changes as the day goes. ' +
    '`dinraat` (app/src/builders/dinraat.js) draws all of it and plays the day a step at a time: the sun comes up, comes close, the children play, the sun goes down, the window lights, the moon and the stars come out, she sleeps, and morning comes again. ' +
    'The child is not moved: the hill is 3.3 m off, and the sun and the moon go over on the child\'s left. ' +
    'The light written here is the day\'s; `dinraat` moves and colours it with the time of day, and puts it back when the lesson ends. ' +
    'WRITTEN BY tools/build/daynight.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.6, _comment: 'Kept only for its light: the sky that is seen is drawn by `dinraat`.' },
  sun: { position: at(-2.5, 10, 7 - HILL), color: '#fff3e0', intensity: 1.5 },
  light: { sky: '#f2f8ff', ground: '#d6ecb8', intensity: 0.85, _comment: 'Soft: a side in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: at(0, 0, -HILL), contact: 0.26, contactLift: 0.014, _comment: 'The hill and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};

/* --------------------------------------------------------------- lesson -- */

// What is said, its recordings and how long each step is are the lesson's own: read from it as it stands, and written back.
const old = await readJson(lessonFile(LESSON));
if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${STEPS.length} here`);
const steps = old.steps.map((was, i) => {
  const s = STEPS[i];
  for (const lang of ['en', 'hi']) {
    if (was.script[lang] !== s.say[lang]) throw new Error(`${LESSON} step ${i + 1} (${lang}): the lesson says "${was.script[lang]}", and this says "${s.say[lang]}"`);
  }
  const step = { duration: Math.max(was.duration, s.length), script: was.script };
  if (was.audio) step.audio = was.audio;
  step.show = shown.get(s.key);
  return step;
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'One whole day on a little green hill, on a sky of one soft colour that changes with the time of day (sheet topic "Sun, moon and stars": day sky changes to night sky). The child is not moved. ' +
    'The sky, the sun, the moon, the stars, the hill, the house, the cock, the birds and the two children are drawn by `dinraat` (app/src/builders/dinraat.js), and each line is seen as it is said: ' +
    'step 1, the sky is day on the left with the sun and night on the right with the moon, and the children wave; step 2, the sun comes up behind the hill, the cock crows, the birds fly up and the girl comes out and stretches (MORNING); ' +
    'step 3, the sun comes close, big and smiling, its light pours down and the flowers open (SUN); step 4, the sky is bright blue with two clouds and her friend comes with a ball (DAY); ' +
    'step 5, they throw the ball (PLAY); step 6, the sun goes down red behind the hill, the birds fly home to the tree, the friend goes home and she walks to her door (EVENING); ' +
    'step 7, the sky is deep blue and the window lights up (NIGHT); step 8, the moon comes up where the sun did, big, and shines (MOON); step 9, the stars come out one by one and twinkle, and one falls (STARS); ' +
    'step 10, the house comes close and its front goes down like a doll\'s house: she is asleep in bed and the lamp goes out (SLEEP); step 11, the moon goes down, the sky warms, the sun comes up, the cock crows and she comes out and waves (MORNING). ' +
    'Each step has one word, high on the right where the sun and the moon never go: solid letters with the Hindi on a card under it, in a colour that reads on that sky. ' +
    'The cock\'s crow is the `sound` of the morning\'s word. The words said are kept from the lesson as it stands; the layout comes from tools/build/daynight.js: change it there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
