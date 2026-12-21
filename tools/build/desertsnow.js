#!/usr/bin/env node
/**
 * Lay out "Animals of the desert and the snow" (LKG GK).
 *
 *   node tools/build/desertsnow.js     writes app/stages/desertsnow.json and
 *                                      app/lessons/gk-lkg-desert-snow-animals.json
 *
 * Two places in one lesson. The land is a Thar desert: golden dunes all round,
 * thorny acacias (the khejri's look) and prickly pear, a low hot sun that throws
 * hard shadows on the sand. "Hello kids!" there, then ONE desert animal at a
 * time doing what the voice says of it: the camel walks in on its long legs,
 * the fox trots up and sniffs about, the lizard dashes over the hot sand, the
 * cobra lifts its hood beside a rock.
 *
 * Then the view goes dark and the child is in the snow, 600 metres off to the
 * right (the same trick the birds lesson uses for its penguin: the step says
 * `stand`, the land slides, and a jump that long is made in the dark). The snow
 * place is NOT part of the land: its floor, its mountains, its ice and its
 * falling snow are lesson things shown only on the snow steps, so a desert
 * step never draws them. There the polar bear walks along the frozen shore,
 * the penguin waddles to the edge and dives in, the yak stands in the snow
 * swinging its head, the snow leopard watches from its rock, and the mountain
 * goat hops up the boulders.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (gk-lkg-desert-snow-animals-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, STAGES_DIR, lessonFile } from '../lib/paths.js';
import { lessonText, round, tidy } from '../lib/score.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'gk-lkg-desert-snow-animals';
const STAGE = 'desertsnow';

/** Where the snow place is, in the land's metres: far enough off to the right that the haze hides each place from the other. */
const S = 600;

/** Where a name hangs: the solid letters, and the Hindi card under them. */
const PLAN = { word: { x: 0, y: 3.35, z: -7.2, most: 0.62, widest: 5.6 }, hindi: { y: 2.55, height: 0.62 } };

/** The colour of each name's letters. */
const COLOURS = {
  desert: '#c2410c', camel: '#b45309', fox: '#c2410c', lizard: '#15803d', snake: '#7c2d12',
  snow: '#1d4ed8', polarbear: '#0e7490', penguin: '#1e3a8a', yak: '#6d28d9', snowleopard: '#0f766e', goat: '#9a3412',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/* ------------------------------------------------------------ the land -- */

/** A prop of the land. */
const prop = (model, x, z, turn = 0, size = 1, more = {}) => ({ model, position: at(x, 0, z), rotation: `0 ${turn} 0`, scale: `${size} ${size} ${size}`, ...more });

const STAGE_FILE = {
  id: STAGE,
  _comment:
    'The Thar desert of the desert-and-snow animals lesson (gk-lkg-desert-snow-animals). Golden dunes rise all round from a flat sandy middle; ' +
    'thorny acacias stand near enough to throw a shadow, with prickly pear and a few rocks between. The sun is low on the child\'s left, so every animal throws a long hard shadow across the sand. ' +
    'The snow place of the second half is not here: it is in the lesson, 600 m off to the right, and only there on its own steps. WRITTEN BY tools/build/desertsnow.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.75, turn: 0 },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: { position: '-12 8.5 5', color: '#ffe9c4', intensity: 2.4, _comment: 'Low on the child\'s left and a little behind: a desert noon would leave no shadow to see; this one lies long across the sand to the right.' },
  light: { sky: '#dce8f2', ground: '#d9c7a4', intensity: 0.26 },
  fog: { color: '#eae4d8', near: 55, far: 210 },
  shadows: true,
  shadow: { extent: 22, mapSize: 3072, centre: '0 0 -6', contactLift: 0.03, _comment: 'The shadow picture follows the child, so it also covers the snow place when the child is there.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props: [
    { build: 'dunes', position: '0 0 0', castShadow: false, contact: false, params: { radius: 130, inner: 13, height: 5.5, texture: 'sand', repeat: 46, tint: '#f3cf8e', segments: 120, seed: 5, matte: false } },
    // Thorny acacias, the khejri's look: near enough to throw a shadow, none in the middle.
    prop('realneem', -10.5, -15, 20, 0.72),
    prop('realneem', 13, -19, 140, 0.8),
    prop('realneem', -17, 4, 260, 0.66),
    prop('realneem', 16, 7, 80, 0.7),
    prop('realneem', -6, 15, 150, 0.75),
    prop('realneem', 10, 19, 310, 0.85),
    prop('realpricklypear', 2.5, 9, 60, 0.9),
    prop('realneem', -30, -42, 0, 0.9, { castShadow: false }),
    prop('realneem', 34, -38, 200, 0.85, { castShadow: false }),
    // Prickly pear in clumps, low.
    prop('realpricklypear', -5.6, -9.5, 30, 0.85),
    prop('realpricklypear', 6.8, -11, 200, 1.0),
    prop('realpricklypear', -7.5, 2.5, 300, 0.8),
    // A few rocks; the cobra's is by the middle (it is a lesson thing).
    prop('realboulder', -3.8, -12.5, 0, 2.2),
    prop('realboulder', 4.6, -15.5, 90, 3.2),
    prop('realboulder', 11, -8.5, 40, 1.6),
  ],
};

/* ----------------------------------------------------------- the animals -- */

/** An animal with its part to play. `long` is how many metres its longest side is here. */
function animal(id, model, long, score, more = {}) {
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);
  const k = n3(long / Math.max(size.width, size.height, size.depth));
  return { id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), ...more };
}

/** A thing of the snow place, which stands on nothing of the land. */
const still = { contact: false, castShadow: false };

/** The camel walks in from the left on its long legs, stops side on, and stands chewing. */
const camel = (id, { x = 0.4, z = -5.8, late = 0 } = {}) => animal(id, 'realcamel', 2.7, {
  path: [
    { t: 0, at: [x - 5.2, 0, z - 2.4] },
    { t: 2.2 + late, at: [x - 1.6, 0, z - 0.4] },
    { t: 3.6 + late, at: [x, 0, z], yaw: 96 + 180, stop: true },
    { t: 30, at: [x, 0, z], yaw: 96 + 180, stop: true },
  ],
  nose: 180,
  moves: { walk: { clip: 'Armature|WalkCycle', speed: 1.05 }, chew: { clip: 'Armature|Idle_01', speed: 1 } },
  play: [{ t: 0, move: 'walk' }, { t: 3.4 + late, move: 'chew', fade: 0.5 }],
});

/** The fox trots up from the right, stops, looks about, and sniffs the sand. */
const fox = (id) => animal(id, 'realfox', 1.35, {
  path: [
    { t: 0, at: [4.2, 0, -7.4] },
    { t: 2.4, at: [0.4, 0, -5.4] },
    { t: 3.0, at: [0, 0, -5.2], yaw: -70, stop: true },
    { t: 30, at: [0, 0, -5.2], yaw: -70, stop: true },
  ],
  moves: { trot: { clip: 'Loco_Walk', speed: 1.5 }, look: { clip: 'A3_Stand_Idle_01', speed: 1 }, sniff: { clip: 'A2_Stand_Eating_01', speed: 1 } },
  play: [{ t: 0, move: 'trot' }, { t: 2.8, move: 'look', fade: 0.3 }, { t: 7.8, move: 'sniff', fade: 0.4 }],
});

/** (Nearer and a little bigger than it was first: at five metres it was a twig on the sand.) The lizard dashes over the hot sand, stops dead, lifts its head, and dashes again: a lizard never walks. */
const lizard = (id) => animal(id, 'reallizard', 1.8, {
  loop: [0, 9],
  path: [
    { t: 0, at: [-2.6, 0, -3.7], yaw: 70, stop: true },
    { t: 0.8, at: [-2.6, 0, -3.7], yaw: 70, stop: true },
    { t: 1.6, at: [-0.4, 0, -3.0], yaw: 80, stop: true },
    { t: 3.4, at: [-0.4, 0, -3.0], yaw: 80, stop: true },
    { t: 4.2, at: [1.9, 0, -3.7], yaw: 110, stop: true },
    { t: 5.8, at: [1.9, 0, -3.7], yaw: 200, stop: true },
    { t: 7.3, at: [-1.0, 0, -4.5], yaw: 255, stop: true },
    { t: 8.4, at: [-2.6, 0, -3.7], yaw: 430, stop: true },
    { t: 9, at: [-2.6, 0, -3.7], yaw: 430, stop: true },
  ],
  moves: { dash: { clip: 'Armature|WALK.002', speed: 2.6 }, rest: { clip: 'Armature|idle', speed: 1 } },
  play: [
    { t: 0, move: 'rest' }, { t: 0.8, move: 'dash', fade: 0.1 }, { t: 1.6, move: 'rest', fade: 0.1 }, { t: 3.4, move: 'dash', fade: 0.1 },
    { t: 4.2, move: 'rest', fade: 0.1 }, { t: 5.9, move: 'dash', fade: 0.1 }, { t: 8.4, move: 'rest', fade: 0.1 },
  ],
});

/** The cobra, coiled by its rock in the shade, lifts its hood and sways (flex.js `hood`, as in the snake house). */
const cobra = (id) => ({
  ...animal(id, 'realcobra', 1.8, { path: [{ t: 0, at: [0.3, 0, -3.9], yaw: 12, stop: true }] }),
  flex: { kind: 'hood', from: 0.1, to: 0.46, at: '-0.08 0.2', amount: 0.035, period: 4.6, looks: '0 0.2, 2.2 0.3, 3.4 1, 11.5 0.85', tint: '1.7 1.5 1.25' },
});
const cobraRock = { id: 'snakeRock', model: 'realboulder', position: at(-1.0, 0, -4.7), rotation: '0 30 0', scale: '1.6 1.6 1.6' };

/* -------------------------------------------------------- the snow place -- */

/** A place in the snow, measured from where the child stands there. */
const sp = (x, y, z) => [S + x, y, z];

/** The frozen sea ahead and to the left, where the polar bear and the penguin live. */
const SEA = { x: -3.4, z: -16, radius: 6.5, stretch: 2.2 };
const SWIM = -0.24;

function snowPlace() {
  const mountains = [[0, -0.3, -88, 90], [89.9, -0.3, 3.1, 182], [3, -0.3, 85.9, 268], [-91.9, -0.3, 3.2, 358]].map(([x, y, z, turn], i) => ({
    id: `snowRange${i + 1}`, model: 'realrange', ...still, position: at(...sp(x, y, z)), rotation: `0 ${turn} 0`, scale: '0.3 1 0.3',
  }));
  const fir = (i, x, z, size, shadow = true) => ({ id: `snowFir${i}`, model: 'realfir', contact: true, castShadow: shadow, position: at(...sp(x, 0, z)), rotation: `0 ${i * 47} 0`, scale: `${size} ${size} ${size}` });
  return [
    { id: 'snowFloor', build: 'snowfloor', ...still, params: { radius: 150, lift: 0.04, sky: 0.3, color: '#c9d5e3' }, position: at(...sp(0, 0, 0)) },
    ...mountains,
    { id: 'snowPeak', model: 'realpeak', ...still, position: at(...sp(28, -0.5, -70)), rotation: '0 30 0', scale: '0.55 0.8 0.55' },
    fir(1, 11, -15, 1.0), fir(2, 15.5, -8, 0.85), fir(3, 13, 3, 0.95), fir(4, -12, 6, 0.9), fir(5, 19, -20, 1.1, false), fir(6, -17, -3, 1.0, false),
    { id: 'snowSea', build: 'waterbody', ...still, params: { shape: 'pond', radius: SEA.radius, stretch: SEA.stretch, color: '#0f4e78', mud: '#e6f4fb', rim: 0.5, trees: 1.2, flow: 0.06 }, position: at(...sp(SEA.x, 0.03, SEA.z)) },
    {
      id: 'snowIce', build: 'icebergs', contact: false,
      params: {
        seed: 5,
        pieces: [
          '-7.6 0 -8.6 1.6 0.9 1.3 20 b', '-9.0 0 -9.8 1.2 1.4 1 70 b', '1.6 0 -9.4 1.3 0.6 1.1 40 b',
          '-6.4 0.03 -17.6 2.4 0.2 1.8 30 f', '0.2 0.03 -18.6 2.8 0.22 2 80 f',
          '-14 0 -27 11 3.2 7 12 b', '-6 0 -30 8 7.5 6 60 b', '2 0 -29 9 3 6 120 b', '-22 0 -18 8 4.6 6 80 b',
        ].join(', '),
      },
      position: at(...sp(0, 0, 0)),
    },
    // The rocks of the slope on the right: the snow leopard's lookout, and the boulders the goat climbs.
    { id: 'snowCliff', model: 'realcliff', contact: true, position: at(...sp(7.8, 0, -11)), rotation: '0 200 0', scale: '1.3 1.3 1.3' },
    { id: 'snowStone1', model: 'realboulder', contact: true, position: at(...sp(0.9, 0, -5.0)), rotation: '0 10 0', scale: '1.3 1.3 1.3' },
    { id: 'snowStone2', model: 'realboulder', contact: true, position: at(...sp(1.9, 0, -5.8)), rotation: '0 80 0', scale: '2.1 2.1 2.1' },
    { id: 'snowStone3', model: 'realboulder', contact: true, position: at(...sp(3.1, 0, -6.6)), rotation: '0 140 0', scale: '3.0 3.0 3.0' },
    { id: 'snowDrifts', build: 'drifts', ...still, params: { count: 20, inner: 7, outer: 32 }, position: at(...sp(0, 0.04, 10)) },
    { id: 'snowFlakes', build: 'snowfall', ...still, params: { count: 280, radius: 10, speed: 0.4 }, position: at(...sp(0, 0, -7)) },
  ];
}

/** The polar bear plods along the frozen shore from the left, in front of the child, and on round the ice. */
const polarBear = (id) => animal(id, 'realpolarbear', 2.6, {
  loop: [0, 16],
  path: [
    { t: 0, at: sp(-4.8, 0, -5.6) },
    { t: 3.2, at: sp(-2.4, 0, -4.7) },
    { t: 5.6, at: sp(-0.5, 0, -5.3) },
    { t: 8.2, at: sp(-1.0, 0, -7.5) },
    { t: 11.2, at: sp(-3.5, 0, -8.0) },
    { t: 13.8, at: sp(-5.5, 0, -7.0) },
    { t: 16, at: sp(-4.8, 0, -5.6) },
  ],
  moves: { walk: { clip: 'Walk', speed: 1 } },
  play: [{ t: 0, move: 'walk' }],
});

/** The penguin waddles down to the edge of the ice and dives in; it cannot fly, but it swims. */
function penguin(id) {
  const edge = sp(-1.6, 0, -9.3);
  return animal(id, 'realpenguin', 1.2, {
    loop: [0, 15],
    // It stays by the child, flapping, for the first half of its turn, and swims a short way out and back:
    // it first dived at once and spent the step a dark speck in the far water.
    path: [
      { t: 0, at: sp(-0.4, 0, -4.8), yaw: 200 },
      { t: 1.8, at: sp(-1.0, 0, -5.6), yaw: 210, stop: true },
      { t: 2.4, at: sp(-1.0, 0, -5.6), yaw: 180, stop: true, arc: 0.12 },
      { t: 5.2, at: sp(-1.0, 0, -5.6), yaw: 180, stop: true },
      { t: 6.2, at: sp(-1.3, 0, -7.6), yaw: 195 },
      { t: 7.4, at: edge, yaw: 205, stop: true, arc: 0.3 },
      { t: 7.9, at: sp(-2.0, SWIM, -10.6), yaw: 205, pitch: 40 },
      { t: 8.6, at: sp(-2.8, SWIM - 0.1, -11.6), yaw: 200, pitch: 4 },
      { t: 9.6, at: sp(-4.6, SWIM, -12.6), yaw: 235 },
      { t: 10.6, at: sp(-5.0, SWIM, -13.6), yaw: 320 },
      { t: 11.4, at: sp(-3.0, SWIM, -13.4), yaw: 420 },
      { t: 12.2, at: sp(-1.0, SWIM, -11.6), yaw: 520, arc: 0.4 },
      { t: 13.0, at: sp(-0.6, 0, -9.2), yaw: 520, stop: true },
      { t: 15, at: sp(-0.4, 0, -4.8), yaw: 560 },
    ],
    moves: { walk: { clip: 'Walk', speed: 1.25 }, stand: { clip: 'Idle', speed: 1 }, flap: { clip: 'Shake', from: 0.62, to: 1.34, speed: 2.4, back: true }, swim: { clip: 'Penguin swim', speed: 1.25 } },
    play: [
      { t: 0, move: 'walk' }, { t: 1.8, move: 'flap', fade: 0.15 }, { t: 5.3, move: 'walk', fade: 0.2 },
      { t: 7.5, move: 'swim', fade: 0.25 }, { t: 12.8, move: 'walk', fade: 0.3 },
    ],
  });
}

/** The yak stands in the snow, side on, and slowly swings its great shaggy head (the model has no bones: the whole beast turns a little). */
const yak = (id) => animal(id, 'realyak2', 2.6, {
  loop: [0, 12],
  path: [
    { t: 0, at: sp(-0.6, 0, -6.2), yaw: 78, stop: true },
    { t: 4, at: sp(-0.6, 0, -6.2), yaw: 96, stop: true },
    { t: 8, at: sp(-0.6, 0, -6.2), yaw: 70, stop: true },
    { t: 12, at: sp(-0.6, 0, -6.2), yaw: 78, stop: true },
  ],
});

/** The snow leopard on a rock in the snow, turning slowly to look about. The scan came fused to a round rock stand; it is let down into the snow so only the top of the rock shows. */
const snowLeopard = (id) => animal(id, 'realsnowleopard', 3.0, {
  loop: [0, 12],
  path: [
    { t: 0, at: sp(-0.6, -0.4, -4.9), yaw: -28, stop: true },
    { t: 4, at: sp(-0.6, -0.4, -4.9), yaw: -12, stop: true },
    { t: 8, at: sp(-0.6, -0.4, -4.9), yaw: -40, stop: true },
    { t: 12, at: sp(-0.6, -0.4, -4.9), yaw: -28, stop: true },
  ],
});

/** The mountain goat hops from boulder to boulder up the slope, and stands on the top one. */
function goat(id) {
  const top = (size) => 0.6 * size - 0.02;
  const [a, b, c] = [[0.9, top(1.3), -5.0], [1.9, top(2.1), -5.8], [3.1, top(3.0), -6.6]];
  return animal(id, 'realgoat', 1.6, {
    loop: [0, 12],
    path: [
      { t: 0, at: sp(-1.4, 0, -4.2), yaw: 60 },
      { t: 1.4, at: sp(0.0, 0, -4.6), stop: true },
      { t: 2.2, at: sp(...a), stop: true, arc: 0.35 },
      { t: 3.6, at: sp(...a), yaw: 70, stop: true },
      { t: 4.4, at: sp(...b), stop: true, arc: 0.45 },
      { t: 5.8, at: sp(...b), yaw: 60, stop: true },
      { t: 6.6, at: sp(...c), stop: true, arc: 0.5 },
      { t: 9.8, at: sp(...c), yaw: -40, stop: true },
      { t: 11, at: sp(...c), yaw: -100, stop: true },
      { t: 12, at: sp(...c), yaw: -100, stop: true },
    ],
    moves: { walk: { clip: 'Armature|walk', speed: 1.2 }, stand: { clip: 'Armature|idle', speed: 1 } },
    play: [{ t: 0, move: 'walk' }, { t: 1.4, move: 'stand', fade: 0.15 }],
  });
}

/* -------------------------------------------------------------- the steps -- */

const DESERT = at(0, 0, 0);

/** Animals that are on more than one step: one object each, shown again (its part starts over with the step). */
const CAST = { camel: camel('camel'), polarBear: polarBear('polarBear'), penguin: penguin('penguin') };
const SNOW = at(S, 0, 0);

const STEPS = [
  {
    key: 'Desert', word: 'DESERT', hindi: 'रेगिस्तान', color: COLOURS.desert, stand: DESERT,
    cast: () => [CAST.camel],
    say: { en: 'Hello kids! This is a hot desert. Let us meet the animals that live here.', hi: 'नमस्ते बच्चो! यह गरम रेगिस्तान है। चलो, यहाँ रहने वाले जानवरों से मिलें।' },
  },
  {
    key: 'Camel', word: 'CAMEL', hindi: 'ऊंट', color: COLOURS.camel, stand: DESERT,
    cast: () => [CAST.camel],
    say: { en: 'This is a camel. It can walk for many days without water.', hi: 'यह ऊँट है। यह बिना पानी पिए कई दिन चल सकता है।' },
  },
  {
    key: 'Fox', word: 'DESERT FOX', hindi: 'लोमड़ी', color: COLOURS.fox, stand: DESERT, sign: { y: -0.6 },
    cast: () => [fox('fox')],
    say: { en: 'This is a desert fox. It sleeps in the day and comes out at night.', hi: 'यह रेगिस्तानी लोमड़ी है। यह दिन में सोती है और रात को बाहर आती है।' },
  },
  {
    key: 'Lizard', word: 'LIZARD', hindi: 'छिपकली', color: COLOURS.lizard, stand: DESERT, sign: { y: -0.8 },
    cast: () => [lizard('lizard')],
    say: { en: 'This is a lizard. It runs very fast on the hot sand.', hi: 'यह छिपकली है। यह गरम रेत पर बहुत तेज़ दौड़ती है।' },
  },
  {
    key: 'Snake', word: 'SNAKE', hindi: 'साँप', color: COLOURS.snake, stand: DESERT, sign: { y: -0.6 },
    cast: () => [cobra('snake'), cobraRock],
    say: { en: 'This is a snake. It hides near the rocks to stay cool.', hi: 'यह साँप है। यह ठंडक के लिए चट्टानों के पास छिपता है।' },
  },
  {
    key: 'Snow', word: 'SNOW', hindi: 'बर्फ़', color: COLOURS.snow, stand: SNOW, sign: { x: S },
    cast: () => [CAST.polarBear, CAST.penguin],
    say: { en: 'Now we are in the cold snow. Brr! Let us meet the animals that live here.', hi: 'अब हम ठंडी बर्फ़ में हैं। ब्रर्र! चलो, यहाँ रहने वाले जानवरों से मिलें।' },
  },
  {
    key: 'Polarbear', word: 'POLAR BEAR', hindi: 'ध्रुवीय भालू', color: COLOURS.polarbear, stand: SNOW, sign: { x: S },
    cast: () => [CAST.polarBear],
    say: { en: 'This is a polar bear. Its thick white fur keeps it warm.', hi: 'यह ध्रुवीय भालू है। इसका घना सफ़ेद फ़र इसे गरम रखता है।' },
  },
  {
    key: 'Penguin', word: 'PENGUIN', hindi: 'पेंगुइन', color: COLOURS.penguin, stand: SNOW, sign: { x: S, y: -0.5 },
    cast: () => [CAST.penguin],
    say: { en: 'This is a penguin. It cannot fly, but it swims very well.', hi: 'यह पेंगुइन है। यह उड़ नहीं सकता, पर बहुत अच्छा तैरता है।' },
  },
  {
    key: 'Yak', word: 'YAK', hindi: 'याक', color: COLOURS.yak, stand: SNOW, sign: { x: S },
    cast: () => [yak('yak')],
    say: { en: 'This is a yak. Its long hair keeps it warm in the mountains.', hi: 'यह याक है। इसके लंबे बाल इसे पहाड़ों में गरम रखते हैं।' },
  },
  {
    key: 'Snowleopard', word: 'SNOW LEOPARD', hindi: 'हिम तेंदुआ', color: COLOURS.snowleopard, stand: SNOW, sign: { x: S },
    cast: () => [snowLeopard('snowLeopard')],
    say: { en: 'This is a snow leopard. It lives high up in the snowy mountains.', hi: 'यह हिम तेंदुआ है। यह ऊँचे बर्फ़ीले पहाड़ों में रहता है।' },
  },
  {
    key: 'Goat', word: 'MOUNTAIN GOAT', hindi: 'पहाड़ी बकरी', color: COLOURS.goat, stand: SNOW, sign: { x: S - 0.5 }, // left of the top boulder: further right, the goat stood in front of its own name
    cast: () => [goat('goat')],
    say: { en: 'This is a mountain goat. It climbs the steep rocks.', hi: 'यह पहाड़ी बकरी है। यह खड़ी चट्टानों पर चढ़ती है।' },
  },
  {
    key: 'Bye', word: 'HOT AND COLD', hindi: 'गरम और ठंडा', color: COLOURS.snow, stand: SNOW, sign: { x: S },
    cast: () => [CAST.polarBear, CAST.penguin],
    say: { en: 'Some animals live in the hot desert. Some animals live in the cold snow.', hi: 'कुछ जानवर गरम रेगिस्तान में रहते हैं। कुछ जानवर ठंडी बर्फ़ में रहते हैं।' },
  },
];

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, animal: 9000 };

const BUDGET = {
  triangles: 560000,
  drawCalls: 190,
  distinctProps: 6,
  why:
    'Two places in one lesson. Every animal of every step is placed, and the whole snow place too (its floor, four mountain ranges, firs, ice and rocks), but a step shows one place and one animal; ' +
    'the checker counts them all at once, and twice over because both places have sun shadows. The most on show at once is the snow place with the polar bear and the penguin. ' +
    'The desert needs acacias, prickly pear and rocks (three models) and the snow place its own: a desert that is only sand is a beach. ' +
    'Measured in the browser while playing, no step draws more than 148,000 triangles (the hello step with the camel) or 80 draw calls.',
};

/* ----------------------------------------------------------------- write -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
const sign = signs(font, PLAN);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

const snow = snowPlace();
objects.push(...snow);
const snowIds = snow.map((thing) => thing.id);

STEPS.forEach((one, i) => {
  const name = sign(one.key, one.word, one.hindi, one.color, one.sign ?? {});
  const cast = one.cast();
  objects.push(...name, ...cast.filter((thing) => !objects.includes(thing)));
  const inSnow = one.stand === SNOW;
  step(one.say, i === 0 || one.key === 'Snow' ? LENGTH.hello : LENGTH.animal, {
    stand: one.stand,
    show: [...(inSnow ? snowIds : []), ...name.map((t) => t.id), ...cast.map((t) => t.id)],
  });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Animals of the hot desert and of the cold snow. "Hello kids!" in a Thar desert of golden dunes, acacias and prickly pear; then one desert animal at a time doing what the voice says: ' +
    'the camel walks in on its long legs, the desert fox trots up and sniffs about, the lizard dashes over the hot sand, the snake lifts its hood by its rock. ' +
    'Then the view goes dark and the child is in the snow (600 m off: lesson things shown only on those steps): the polar bear plods along the frozen shore, the penguin waddles to the edge and dives in, ' +
    'the yak swings its shaggy head, the snow leopard watches from its rock, the mountain goat hops up the boulders. The last step says some animals live in the heat and some in the cold. ' +
    'Every movement runs on the lesson\'s clock (app/src/behaviours/perform.js). Words, layout and the stage all come from tools/build/desertsnow.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(path.join(STAGES_DIR, `${STAGE}.json`), `${JSON.stringify(STAGE_FILE, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`app/stages/${STAGE}.json, ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
