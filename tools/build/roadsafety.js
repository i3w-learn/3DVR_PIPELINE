#!/usr/bin/env node
/**
 * Lay the road safety lesson out on a plain page.
 *
 *   node tools/build/roadsafety.js     rewrites app/stages/roadcrossing.json
 *                                      and app/lessons/evs-lkg-road-safety.json
 *
 * The page is one soft colour all round, and on it, close to the child,
 * stands one small piece of a street at a time, like a model on a table:
 * nothing is there that is not the lesson.
 *
 * "Hello kids!": a mother and her daughter wave from a brick footpath, and a
 * red car and a yellow taxi drive by on the road behind them. Then the traffic
 * light by itself on a round stand, all dark: its red lamp lights as "red"
 * is said, then the yellow, then the green, each with its name beside it.
 * Back on the street, the light behind the lane: red, and the car comes in
 * and stops at the white line, the taxi behind it, a smiling driver in
 * each; yellow, and their engines rev; green, and they pull away. Then the
 * zebra crossing, seen from the side: the two walk up to the kerb and the
 * car stops at its line. Close up, face to face with the child, they look
 * right, left and right again. They join hands, the little green walking
 * figure lights, and they walk over the white bars while the car waits.
 * They walk along the footpath, the road behind them. The mother, on a red
 * scooter, lifts her helmet on, takes both grips, rolls on and stops. And last,
 * all of it once more in three: stop at the kerb, look, and cross hand in
 * hand; and they wave.
 *
 * What stands on the page and what moves, and when, is written in
 * app/src/builders/road-plan.js and played by app/src/builders/roadlife.js
 * (a stage prop, so it is there in every step). This file writes the place
 * and the words. The words are written HERE in English and Hindi; Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (evs-lkg-road-safety-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { LIGHT_AT, STEPS as PLAN, lampY } from '../../app/src/builders/road-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lakeroad } from '../lib/lakeroad.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-road-safety';
const STAGE = 'roadcrossing';

/* ------------------------------------------------------- the place -- */

const PAGE = '#dcecf7';

const props = [
  {
    build: 'studio', position: '0 0 0', contact: false, castShadow: false,
    _comment: 'A plain page of one soft colour all the way round: the wall and the floor are one, and only shadows show where the floor is.',
    params: { color: PAGE, shade: '#3f6a8c', strength: 0.34 },
  },
  {
    build: 'roadlife', position: '0 0 0', contact: false,
    _comment: 'The pieces of street, the traffic light, the vehicles and the people: all of it, step by step (app/src/builders/road-plan.js).',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'A plain page for the road safety lesson (tools/build/roadsafety.js): one soft colour all round, no ground, no trees, no hills. ' +
    'Everything the lesson shows is `roadlife` (app/src/builders/roadlife.js), which stands one small piece of a street on the page at a time, close to the child and raised on a low base, and plays app/src/builders/road-plan.js on it step by step: ' +
    'a one-way street with brick footpaths, a zebra crossing seen from the side, the kerb close up for looking right and left, the traffic light by itself on a round stand, and a kerb where the mother puts her helmet on. ' +
    'WRITTEN BY tools/build/roadsafety.js: change the place there, not here.',
  sky: {
    hdri: 'cloudy.jpg', intensity: 0.75,
    _comment: 'Only for the soft light it gives: the page hides it.',
  },
  sun: {
    position: '5 9 8', color: '#fff6e6', intensity: 2.1,
    _comment: 'Behind the child and to the right: everybody here walks from left to right, and this is the side that lights their faces. Shadows fall away from the child and a little to the left, short and soft.',
  },
  light: { sky: '#f4faff', ground: '#bcd6ea', intensity: 0.38 },
  shadows: true,
  shadow: {
    extent: 13, mapSize: 3072, centre: '0 0 -4', contact: 0.3, contactLift: 0.012,
    _comment: 'The piece of street in front of the child.',
  },
  start: { position: '0 1.25 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { letters, card } = lakeroad({ library, font });

/** How wide a word is, its letters `tall`. Two words have a gap of half a letter's height between them. */
const GAP = 0.5;
const widthOf = (word, tall) => {
  const words = word.split(' ');
  return (words.reduce((sum, text) => sum + 1 / letterHeight(font, text, Infinity, 1), 0) + GAP * (words.length - 1)) * tall;
};
/** How wide the card of a Hindi word is, `tall` high: the sum glyph.js does. */
const COMBINING = /[ँऺ-ॏॕ-ॗॢॣ़]/;
const cardWide = (hindi, tall) => tall * (0.54 * ([...hindi].filter((c) => !COMBINING.test(c)).length || 1) + 0.4);
const round = (n) => Math.round(n * 100) / 100;

/**
 * A line of solid letters. `left` is where it begins (or `right` where it
 * ends, or `x` its middle), `y` the height of the letters' feet. The words
 * stand still: a word that sways is harder to read. `wait` keeps it unseen
 * for that many seconds; it comes down from `drop` metres up, or in from
 * `slide` metres to the right.
 */
function line(id, word, color, tall, { left, right, x, y, z, wait = 0, drop = 1.2, slide = 0 }) {
  const wide = widthOf(word, tall);
  const middle = x ?? (left !== undefined ? left + wide / 2 : right - wide / 2);
  return letters(id, word, color, tall, round(middle), y, z)
    .map((one) => ({ ...one, params: { ...one.params, float: false, drop, ...(slide ? { slide } : {}), ...(wait ? { wait } : {}) } }));
}

/** A Hindi card, `tall` high, its foot at `y`: `left` where it begins, or `right` where it ends, or `x` its middle. `wait` keeps it no size at all until then. */
function hindi(id, word, tall, { left, right, x, y, z, wait = 0 }) {
  const wide = cardWide(word, tall);
  const middle = round(x ?? (left !== undefined ? left + wide / 2 : right - wide / 2));
  const made = card(id, word, tall, middle, y, z);
  if (wait) {
    delete made.arrive;
    made.perform = {
      path: [
        { t: 0, at: [middle, y, z], size: 0.001, stop: true },
        { t: wait, at: [middle, y, z], size: 0.001, stop: true },
        { t: round(wait + 0.3), at: [middle, y, z], size: 1, stop: true },
      ],
      exact: true,
    };
  }
  return made;
}

/** The lamps' own colours, deep enough to read as letters on the page. */
const RED = '#d8231c';
const AMBER = '#e08a00';
const GREEN = '#0f9a44';
const SLATE = '#263645';
const BLUE = '#1565c0';

/**
 * Every word in the lesson is made the same way: solid letters, facing the
 * child, and its Hindi on a card under it. They all stand on one sheet of
 * air 3.4 m away, behind everything that moves, and over the plain page
 * only: no car, head or lamp is ever behind a word or in front of one.
 *
 * `x` is the middle of the word and `foot` the height of its letters' feet.
 * `wait` keeps it unseen until the voice comes to it; `leave` takes it away
 * again at that second, for a step with more than one thing to name.
 * `cardX` puts the card somewhere other than under the middle.
 */
const WORDS_Z = -3.4;
function word(key, text, hindiText, color, tall, { x, foot, z = WORDS_Z, cardTall = 0.27, cardX, wait = 0, leave, lines }) {
  const rows = lines ?? [text];
  const made = [];
  rows.forEach((row, i) => {
    const up = (rows.length - 1 - i) * (tall + 0.1);
    made.push(...line(`word${key}${rows.length > 1 && i < rows.length - 1 ? 'Top' : ''}`, row, color, tall, { x, y: round(foot + up), z, wait, drop: 0.8 }));
  });
  made.push(hindi(`hindi${key}`, hindiText, cardTall, { x: cardX ?? x, y: round(foot - cardTall - 0.09), z, wait: wait ? wait + 0.35 : 0 }));
  if (leave) for (const one of made) one.perform = goes(one, leave, wait);
  return made;
}

/** A thing that is there (from `wait` on, if it waits) and shrinks to nothing at second `leave`. */
function goes(one, leave, wait = 0) {
  const [x, y, z] = one.position.split(' ').map(Number);
  delete one.arrive;
  const here = wait && one.build === 'glyph' ? [{ t: 0, at: [x, y, z], size: 0.001, stop: true }, { t: wait, at: [x, y, z], size: 0.001, stop: true }, { t: round(wait + 0.3), at: [x, y, z], size: 1, stop: true }] : [{ t: 0, at: [x, y, z], size: 1, stop: true }];
  return { path: [...here, { t: leave, at: [x, y, z], size: 1, stop: true }, { t: round(leave + 0.3), at: [x, y, z], size: 0.001, stop: true }], exact: true };
}

/** The second each lamp first lights in the traffic light step. */
const lit = Object.fromEntries(PLAN[1].light.filter(([, name]) => name !== 'none').reverse().map(([t, name]) => [name, t]));

/**
 * A lamp's colour name: level with its lamp, to the right of the light, its
 * Hindi beside it on the same line (the lamps are too close one over the
 * other for a card under each). The three cards stand in one column, clear
 * of the longest name. A name comes in when its lamp first lights.
 */
const NAMES = { z: -2.2, left: LIGHT_AT.podium.x + 0.5, tall: 0.22, cardTall: 0.3 };
const NAMES_WIDE = Math.max(...['RED', 'YELLOW', 'GREEN'].map((text) => widthOf(text, NAMES.tall)));
function lampName(lamp, text, hindiText, color) {
  const { z, left, tall, cardTall } = NAMES;
  // Level with the lamp as the child sees it: the names stand a little behind the light.
  const level = 1.25 + (lampY('podium', lamp) - 1.25) * (z / LIGHT_AT.podium.z);
  const foot = round(level - tall / 2);
  const key = text[0] + text.slice(1).toLowerCase();
  return [
    // In from the side, not from above: from above it would come down through the name over it.
    ...line(`name${key}`, text, color, tall, { left, y: foot, z, wait: lit[lamp], drop: 0.06, slide: 0.35 }),
    hindi(`nameHindi${key}`, hindiText, cardTall, { left: round(left + NAMES_WIDE + 0.14), y: round(level - cardTall / 2), z, wait: lit[lamp] + 0.35 }),
  ];
}

const SAY = [
  { en: 'Hello kids! Today we will learn how to stay safe on the road.', hi: 'नमस्ते बच्चो! आज हम सीखेंगे कि सड़क पर सुरक्षित कैसे रहें।' },
  { en: 'This is a traffic light. It has three lights: red, yellow and green.', hi: 'यह ट्रैफ़िक लाइट है। इसमें तीन बत्तियाँ हैं: लाल, पीली और हरी।' },
  { en: 'Red light means stop. All the cars stop.', hi: 'लाल बत्ती का मतलब है — रुको। सारी गाड़ियाँ रुक जाती हैं।' },
  { en: 'Yellow light means get ready.', hi: 'पीली बत्ती का मतलब है — तैयार हो जाओ।' },
  { en: 'Green light means go. Now the cars can go.', hi: 'हरी बत्ती का मतलब है — चलो। अब गाड़ियाँ चल सकती हैं।' },
  { en: 'This is a zebra crossing. We cross the road only at the zebra crossing.', hi: 'यह ज़ेबरा क्रॉसिंग है। हम सड़क हमेशा ज़ेबरा क्रॉसिंग से ही पार करते हैं।' },
  { en: 'Before we cross, we look right, look left, and look right again.', hi: 'पार करने से पहले हम दाएँ देखते हैं, बाएँ देखते हैं, और फिर से दाएँ देखते हैं।' },
  { en: "We hold a grown-up's hand and walk across. We never run on the road.", hi: 'हम बड़ों का हाथ पकड़कर सड़क पार करते हैं। सड़क पर कभी दौड़ते नहीं।' },
  { en: 'We walk on the footpath, not on the road.', hi: 'हम फ़ुटपाथ पर चलते हैं, सड़क पर नहीं।' },
  { en: 'On a scooter or a bike, we always wear a helmet.', hi: 'स्कूटर या बाइक पर हम हमेशा हेलमेट पहनते हैं।' },
  { en: 'Stop, look, and then cross. Be safe on the road, kids!', hi: 'रुको, देखो, फिर पार करो। सड़क पर सुरक्षित रहो, बच्चो!' },
];
const LENGTHS = [8500, 9500, 8000, 6500, 8000, 9000, 8500, 12500, 9000, 8500, 9000];

/** One size for every word, and one for every card. A name too long for one line in the child's view stands on two. */
const TALL = 0.4;
const CARD = 0.26;
/** Over the road, where the car stops under it, to the right of the light. */
const OVER_CAR = { x: 0.16, foot: 2.3, cardTall: CARD };
/** Over the crossing, higher than the mother's head as she walks under. */
const OVER_CROSSING = { x: 0.05, foot: 2.62, cardTall: CARD };
/** The light's own name: to the right of the light on its stand, clear of its head. */
const TITLE_LEFT = -0.2;
const titleX = (lines, left) => round(left + Math.max(...lines.map((text) => widthOf(text, TALL))) / 2);

const MADE = [
  // 1 The title, over the road and to the right of the two who wave.
  word('RoadSafety', 'ROAD SAFETY', 'सड़क सुरक्षा', BLUE, TALL, { x: 0.39, foot: 2.42, cardTall: CARD }),
  // 2 The light's own name beside it, on two lines; it goes as the lamps begin, and each lamp's colour comes in level with it.
  [
    ...word('TrafficLight', 'TRAFFIC LIGHT', 'ट्रैफ़िक लाइट', SLATE, TALL, { x: titleX(['TRAFFIC', 'LIGHT'], TITLE_LEFT), foot: 1.8, cardTall: CARD, lines: ['TRAFFIC', 'LIGHT'], leave: 2.95 }),
    ...lampName('red', 'RED', 'लाल', RED), ...lampName('yellow', 'YELLOW', 'पीली', AMBER), ...lampName('green', 'GREEN', 'हरी', GREEN),
  ],
  // 3, 4, 5 What each lamp means, in its colour, over the car it is said to.
  word('Stop', 'STOP', 'रुको', RED, TALL, { ...OVER_CAR, wait: 1.3 }),
  word('GetReady', 'GET READY', 'तैयार', AMBER, TALL, { ...OVER_CAR, x: 0.42, wait: 1.3 }),
  word('Go', 'GO', 'चलो', GREEN, TALL, { ...OVER_CAR, wait: 1.3 }),
  // 6 On two lines over the road and the car, to the right of the two who walk up.
  word('ZebraCrossing', 'ZEBRA CROSSING', 'ज़ेबरा क्रॉसिंग', SLATE, TALL, { x: titleX(['ZEBRA', 'CROSSING'], -0.72), foot: 2.0, cardTall: CARD, lines: ['ZEBRA', 'CROSSING'], wait: 0.8 }),
  // 7 Close up: over the girl's head, beside her mother's.
  word('Look', 'LOOK', 'देखो', '#7b2fbe', TALL, { x: -0.8, foot: 2.52, cardTall: CARD, wait: 1.0 }),
  // 8
  word('HoldHands', 'HOLD HANDS', 'हाथ पकड़ो', '#c2185b', TALL, { ...OVER_CROSSING, wait: 0.9 }),
  // 9 Over the footpath: the two walk along under it.
  word('Footpath', 'FOOTPATH', 'फ़ुटपाथ', '#a8480c', TALL, { x: 0, foot: 2.6, cardTall: CARD, wait: 0.9 }),
  // 10 Behind the rider, to the left, level with her head: she rides on from it.
  word('Helmet', 'HELMET', 'हेलमेट', '#c77700', TALL, { x: -1.27, foot: 2.0, cardTall: CARD, wait: 2.3 }),
  // 11
  word('BeSafe', 'BE SAFE', 'सुरक्षित रहो', BLUE, TALL, { ...OVER_CROSSING, wait: 2.3 }),
];

/** Where each thing is on the teacher's flat picture (1280 by 720, the eye at 1.25 m): `--boxes` prints it, to check that nothing touches. */
if (process.argv.includes('--boxes')) {
  const px = (x, y, z) => [Math.round(640 + (437 * x) / -z), Math.round(360 - (437 * (y - 1.25)) / -z)];
  MADE.forEach((made, i) => {
    for (const one of made) {
      const [x, y, z] = one.position.split(' ').map(Number);
      const tall = one.params.height;
      const wide = one.build === 'glyph' ? cardWide(one.params.char, tall) : widthOf(one.params.char, tall);
      const [l, b] = px(x - wide / 2, y, z), [r, t] = px(x + wide / 2, y + tall, z);
      console.log(`s${String(i + 1).padStart(2, '0')} ${one.id.padEnd(22)} x ${l}..${r}  y ${t}..${b}  (${Math.round((Math.atan2(Math.max(Math.abs(x - wide / 2), Math.abs(x + wide / 2)), -z) * 180) / Math.PI)} deg out, ${Math.round((Math.atan2(y + tall - 1.25, -z) * 180) / Math.PI)} deg up)`);
    }
  });
}

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

MADE.forEach((made, i) => {
  objects.push(...made);
  step(SAY[i], LENGTHS[i], { show: made.map((thing) => thing.id) });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Road safety on a plain page (sheet topics: LKG road safety, UKG traffic rules). One small piece of a street stands in front of the child at a time, raised on a low base. ' +
    '"Hello kids!": a mother and her daughter wave from a brick footpath, a red car and a yellow taxi drive by behind them. ' +
    'The traffic light by itself, dark: red, yellow and green light one at a time as each is said, its name coming in level with its lamp. ' +
    'On the street, the light behind the lane so that nothing that drives is cut by its pole: red, and the car comes in and stops at the white line with the taxi behind it, a smiling driver in each (STOP); yellow, and the engines rev (GET READY); green, and they pull away (GO). ' +
    'The zebra crossing seen from the side: the two walk up to the kerb and the car stops at its line. There is no traffic light at the crossing: a red lamp shining at the class as the two walk would say stop. ' +
    'Close up at the kerb, face to face with the child, they look right, left and right again: heads only, as a mirror does it (their first look is to the CHILD\'s right, and the road is lit on that side). ' +
    'They join hands, a little green walking figure lights, and they walk over the bars while the car waits; they wave from the far side. ' +
    'They walk along the footpath with the road behind them. The mother, on a clean red scooter, lifts her helmet on with both hands, the strap clicks, she takes both grips and only then rolls on, and stops. ' +
    'Last, all of it in three: stop at the kerb, look, cross hand in hand; and wave. ' +
    'What moves is app/src/builders/road-plan.js, played by roadlife.js; the words and the page come from tools/build/roadsafety.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
