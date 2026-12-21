#!/usr/bin/env node
/**
 * Lay the road safety lesson out at a town crossing.
 *
 *   node tools/build/roadsafety.js     rewrites app/stages/roadcrossing.json
 *                                      and app/lessons/evs-lkg-road-safety.json
 *
 * The child stands on the footpath of a busy town street and looks across
 * it: two lanes of traffic, a zebra crossing a little to the left, and a
 * traffic light on the far footpath with its lamps turned to them. Shops and
 * blocks of flats close the street in on both sides, so the horizon is
 * rooftops, not fields.
 *
 * "Hello kids!" over the traffic going by. Then the traffic light, its three
 * lamps lit one after another; red, and the cars come in and stop at the
 * white line; yellow, and they wait; green, and they pull away. Then the
 * zebra crossing, with a mother and her daughter at the kerb: they look
 * right, left and right again, and cross hand in hand while the cars wait at
 * red. On the far footpath they walk on while the traffic goes by. Last, a
 * woman on a scooter rides in and stops in front of the child, in her
 * helmet.
 *
 * What moves, and when, is written in app/src/builders/road-plan.js and
 * played by app/src/builders/roadlife.js (a stage prop, so it is there in
 * every step). This file writes the place and the words. The words are
 * written HERE in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step
 * (evs-lkg-road-safety-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { CROSSING, LANES, LIGHT, PATHS, ROAD, VEHICLES, waitAt } from '../../app/src/builders/road-plan.js';
import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lakeroad } from '../lib/lakeroad.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-road-safety';
const STAGE = 'roadcrossing';

/* ------------------------------------------------------- the place -- */

/** A model standing somewhere, turned, the size it is. */
const put = (model, x, z, yaw = 0, more = {}) => ({ model, position: at(x, 0, z), rotation: `0 ${yaw} 0`, contact: false, ...more });

/**
 * The fronts of the buildings: the far side of the street faces the child
 * (`yaw` 0 turns a model's front to +z), and the near side, behind the
 * child, faces the road. `x` is the middle of each; `z` is set from its
 * depth so every front stands on the line of the footpath's back.
 */
const FAR_FRONT = PATHS.far - 1.55;
const NEAR_FRONT = 4.6;
const DEPTH = { realshophouse: 7.64, realbrickshop: 7.1, realflatsfour: 10.95, realflatsfive: 12.92, realflatsnine: 14.25 };
const far = (model, x, yaw = 0) => put(model, x, FAR_FRONT - DEPTH[model] / 2, yaw);
const near = (model, x, yaw = 180) => put(model, x, NEAR_FRONT + DEPTH[model] / 2, yaw);

const props = [
  // The road across the view, with its kerbs and its broken centre line.
  {
    build: 'path', position: at(0, 0, ROAD.z), rotation: '0 90 0', contact: false,
    params: { length: 170, width: ROAD.wide, kerb: ROAD.kerb, surface: 'asphalt', repeat: 42, lane: true, kerbColor: '#c9c4b8' },
  },
  // The light, the stripes and the stop lines, the vehicles and the people.
  { build: 'roadlife', position: '0 0 0', contact: false },

  // The far side of the street: shops, then flats, down to where the road goes out of sight.
  far('realflatsfour', -44),
  far('realflatsfive', -24.5),
  far('realshophouse', -7.6),
  far('realbrickshop', 0.6),
  far('realshophouse', 8.6),
  far('realflatsfour', 21.5),
  far('realflatsfive', 43),
  // The near side, behind the child.
  near('realflatsfive', -26),
  near('realshophouse', -8.5),
  near('realbrickshop', 0),
  near('realshophouse', 8.4),
  near('realflatsfour', 22),
  near('realflatsfour', 44),
  // Taller blocks behind, over the roofs: a town, not a village.
  put('realflatsnine', -10, -42, 0, { castShadow: false }),
  put('realofficeblock', 22, -58, 0, { castShadow: false }),
  put('realflatsnine', 52, -36, 90, { castShadow: false }),
  put('realflatsnine', -55, -30, 0, { castShadow: false }),
  put('realhighrise', -34, -80, 0, { castShadow: false, scale: '0.42 0.42 0.42' }),
  put('realflatsnine', 6, 40, 180, { castShadow: false }),

  // Street lights along both footpaths, leaning out over the road.
  put('realroadlight', -13, PATHS.far + 0.4, 180),
  put('realroadlight', 13.5, PATHS.far + 0.4, 180),
  put('realroadlight', -19, PATHS.near + 0.2, 0),
  put('realroadlight', 7, PATHS.near + 0.2, 0),
  // A bus stop on the far side, a snack cart and a post box.
  put('realbusshelter', 12.6, PATHS.far - 0.35, 0),
  put('realchaatcart', -8.5, 1.9, 200),
  put('realpostbox', -6.2, PATHS.far - 0.4, 10),
  put('realpottedplant', 4.6, PATHS.far - 1.1, 0),
  put('realpottedplant', -11.2, PATHS.far - 1.1, 0),
];

const stage = {
  id: STAGE,
  _comment:
    'A town crossing, for the road safety lesson (tools/build/roadsafety.js). The child stands on the near footpath and looks across a two-lane street: the near lane comes from the right (India keeps left), the far lane from the left. ' +
    'A zebra crossing goes across a little to the left, and the traffic light stands on the far footpath at its right-hand edge with its lamps to the child. Shops and blocks of flats line both sides, so every way the child turns is town. ' +
    'The light, the road paint, the vehicles, the woman on the scooter and the mother and girl who cross are `roadlife` (app/src/builders/roadlife.js), which plays app/src/builders/road-plan.js step by step. ' +
    'WRITTEN BY tools/build/roadsafety.js: change the place there, not here.',
  sky: {
    hdri: 'cloudy.jpg', intensity: 0.36, turn: 40,
    _comment: 'Dimmed, so the sun and not the sky lights the street: that is what makes a shadow dark.',
  },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 56, matte: true },
  sun: {
    position: '-11.8 11.7 7', color: '#fff1dc', intensity: 2.25,
    _comment: 'Low, behind the child and to the left: every car, pole and person throws its shadow forward and to the right, across the road where the child can see it.',
  },
  light: { sky: '#e6ecf0', ground: '#b9b0a0', intensity: 0.17 },
  fog: { color: '#d9dfe4', near: 38, far: 125 },
  shadows: true,
  shadow: {
    extent: 22, mapSize: 3072, centre: '0 0 -5',
    _comment: 'The street in front of the child, the crossing and both footpaths.',
  },
  start: { position: '0 1.2 0.3', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/**
 * Each step: what is said, the word in the air for it, and where the word
 * hangs. `spot` is the middle of the word's letters at their feet; the
 * Hindi card is under them. `tall` is how tall the letters are.
 */
const BESIDE_LIGHT = { x: 4.3, y: 3.25, z: LIGHT.z - 0.3, tall: 0.68 };
const OVER_CROSSING = { x: CROSSING.x, y: 2.75, z: ROAD.z - 0.4, tall: 0.5 };
const TITLE = { x: 5.1, y: 3.5, z: LIGHT.z - 0.6, tall: 0.72 };
const scooterAt = waitAt('near', [VEHICLES.scooter.long]);

const STEPS = [
  {
    word: 'ROAD SAFETY', hindi: 'सड़क सुरक्षा', color: '#5cc8ff', spot: TITLE, length: 8000,
    say: { en: 'Hello kids! Today we will learn how to stay safe on the road.', hi: 'नमस्ते बच्चो! आज हम सीखेंगे कि सड़क पर सुरक्षित कैसे रहें।' },
  },
  {
    word: 'TRAFFIC LIGHT', hindi: 'ट्रैफ़िक लाइट', color: '#ffffff', spot: BESIDE_LIGHT, length: 9500,
    say: { en: 'This is a traffic light. It has three lights: red, yellow and green.', hi: 'यह ट्रैफ़िक लाइट है। इसमें तीन बत्तियाँ हैं: लाल, पीली और हरी।' },
  },
  {
    word: 'STOP', hindi: 'रुको', color: '#ff4336', spot: BESIDE_LIGHT, length: 8000,
    say: { en: 'Red light means stop. All the cars stop.', hi: 'लाल बत्ती का मतलब है — रुको। सारी गाड़ियाँ रुक जाती हैं।' },
  },
  {
    word: 'GET READY', hindi: 'तैयार', color: '#ffd21f', spot: BESIDE_LIGHT, length: 6500,
    say: { en: 'Yellow light means get ready.', hi: 'पीली बत्ती का मतलब है — तैयार हो जाओ।' },
  },
  {
    word: 'GO', hindi: 'चलो', color: '#3ddc61', spot: BESIDE_LIGHT, length: 8000,
    say: { en: 'Green light means go. Now the cars can go.', hi: 'हरी बत्ती का मतलब है — चलो। अब गाड़ियाँ चल सकती हैं।' },
  },
  {
    word: 'ZEBRA CROSSING', hindi: 'ज़ेबरा क्रॉसिंग', color: '#ffffff', spot: OVER_CROSSING, length: 9000,
    say: { en: 'This is a zebra crossing. We cross the road only at the zebra crossing.', hi: 'यह ज़ेबरा क्रॉसिंग है। हम सड़क हमेशा ज़ेबरा क्रॉसिंग से ही पार करते हैं।' },
  },
  {
    word: 'LOOK', hindi: 'देखो', color: '#d9a3ff', spot: OVER_CROSSING, length: 8000,
    say: { en: 'Before we cross, we look right, look left, and look right again.', hi: 'पार करने से पहले हम दाएँ देखते हैं, बाएँ देखते हैं, और फिर से दाएँ देखते हैं।' },
  },
  {
    word: 'HOLD HANDS', hindi: 'हाथ पकड़ो', color: '#ff7ab0', spot: { ...OVER_CROSSING, y: 3.1 }, length: 12500,
    say: { en: "We hold a grown-up's hand and walk across. We never run on the road.", hi: 'हम बड़ों का हाथ पकड़कर सड़क पार करते हैं। सड़क पर कभी दौड़ते नहीं।' },
  },
  {
    word: 'FOOTPATH', hindi: 'फ़ुटपाथ', color: '#ffc27a', spot: { x: 3.6, y: 2.6, z: PATHS.far - 0.2, tall: 0.6 }, length: 9000,
    say: { en: 'We walk on the footpath, not on the road.', hi: 'हम फ़ुटपाथ पर चलते हैं, सड़क पर नहीं।' },
  },
  {
    word: 'HELMET', hindi: 'हेलमेट', color: '#ff5a4f', spot: { x: scooterAt + 2.4, y: 1.75, z: LANES.near.z - 0.4, tall: 0.5 }, length: 8500,
    say: { en: 'On a scooter or a bike, we always wear a helmet.', hi: 'स्कूटर या बाइक पर हम हमेशा हेलमेट पहनते हैं।' },
  },
  {
    word: 'BE SAFE', hindi: 'सुरक्षित रहो', color: '#5cc8ff', spot: TITLE, length: 9000,
    say: { en: 'Stop, look, and then cross. Be safe on the road, kids!', hi: 'रुको, देखो, फिर पार करो। सड़क पर सुरक्षित रहो, बच्चो!' },
  },
];

/**
 * The checker allows a place four different models; this street has
 * thirteen, and the roadlife builder fetches six vehicles and two people of
 * its own (see `why`).
 */
const BUDGET = {
  triangles: 290000,
  drawCalls: 150,
  distinctProps: 13,
  why:
    'Thirteen different models stand in the street (four kinds of building, two of tall flats behind, an office block, a tower, street lights, a bus shelter, a snack cart, a post box, a plant) where a place is allowed four: ' +
    'a town street is known by its shops, and with fewer the child looks down a gap at fields. All but one building are under 2,000 triangles. ' +
    'Not in the checker\'s sum, because roadlife.js fetches them itself: at most four vehicles on the road at once (car 9,000, auto 8,100, bus 3,400, school bus, scooter 29,000 triangles), ' +
    'the mother and the girl and the woman on the scooter (about 6,000 each), and the light, which is a few hundred.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { letters, card } = lakeroad({ library, font });

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

STEPS.forEach(({ word, hindi, color, spot, length, say }, i) => {
  const key = `${word.split(' ').map((w) => w[0] + w.slice(1).toLowerCase()).join('')}${i + 1}`;
  const cardTall = Math.round(spot.tall * 0.82 * 100) / 100;
  // A dark board behind the letters, as a road sign has: the names hang against shop fronts, flats and
  // passing buses, and without it not one of them could be read. On it the letters are bright, the
  // traffic light's own red, yellow and green among them.
  const GAP = 0.5;
  const words = word.split(' ');
  const wide = (words.reduce((sum, text) => sum + 1 / letterHeight(font, text, Infinity, 1), 0) + GAP * (words.length - 1)) * spot.tall;
  const board = {
    id: `board${key}`, build: 'solidshape', contact: false, castShadow: false,
    params: { kind: 'cube', size: 1, color: '#1f2a33' },
    position: at(spot.x, spot.y - spot.tall * 0.28, spot.z - 0.14),
    scale: at(wide + spot.tall * 0.9, spot.tall * 1.56, 0.06),
  };
  const made = [
    board,
    // Fixed to the board: a word that sways swings its ends in behind the board's face.
    ...letters(`word${key}`, word, color, spot.tall, spot.x, spot.y, spot.z).map((one) => ({ ...one, params: { ...one.params, float: false } })),
    card(`hindi${key}`, hindi, cardTall, spot.x, spot.y - cardTall - spot.tall * 0.25, spot.z),
  ];
  objects.push(...made);
  step(say, length, { show: made.map((thing) => thing.id) });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Road safety at a town crossing (sheet topics: LKG road safety, UKG traffic rules). "Hello kids!" over a busy street. Then the traffic light, its lamps lit one after another; ' +
    'red, and the cars come in and stop at the white line; yellow, and they wait; green, and they pull away. Then the zebra crossing, with a mother and her daughter at the kerb: ' +
    'they look right, left and right again (India keeps left, so the near traffic comes from the right), and cross hand in hand while the cars wait at red. ' +
    'They walk on along the far footpath while the traffic goes by; then a woman on a scooter rides in and stops in front of the child in her red helmet; last, the scooter rides off and the two of them wave. ' +
    'Each step has its word in solid letters in the air, with its Hindi on a card under it. What moves is app/src/builders/road-plan.js, played by roadlife.js; the words and the place come from tools/build/roadsafety.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
