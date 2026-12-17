#!/usr/bin/env node
/**
 * Lay the open ground out: a village evening, and three animals that come to it.
 *
 *   node tools/build/openground.js     rewrites app/stages/outdoor.json
 *                                      and app/lessons/demo/evs-lkg-farm-animals.json
 *
 * "This is a cow." "This is a horse." "This is an elephant." Three sentences,
 * and they used to be said over three animals standing still in a field. Now
 * it is the hour when the animals come home, with the sun low and gold and dust
 * at every foot, and each one comes when it is named and does what it does:
 *
 *   cow       walks in, stops by the hay, and a crow comes down on her back
 *   horse     trots in from the other side, and puts its head down to eat
 *   elephant  walks to the pond, drinks, and blows the water out in a spray
 *
 * Each then calls, once the voice has finished. What each does is a score of
 * places and moves in seconds of its step (app/src/behaviours/perform.js).
 * The words and their clips are the ones the lesson has always had, and are not
 * written here: they stay in its file.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { ROOT, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const STAGE = 'outdoor';
const file = path.join(ROOT, 'app', 'lessons', 'demo', 'evs-lkg-farm-animals.json');
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const font = await loadFont();

/** The pond the elephant comes to: its middle, its half width, and the height of its water. */
const POND = { x: -2.3, z: -8.6, radius: 2.3, stretch: 1.55, level: 0.078 };

const sign = signs(font, { word: { x: 0.7, y: 3.7, z: -6.2, most: 0.8, widest: 5.4 }, hindi: { y: 2.98, height: 0.56 } });
const animal = (id, model, scale, score, more = {}) => ({ id, model, position: at(...score.path[0].at), scale: `${scale} ${scale} ${scale}`, contact: false, perform: tidy(score), ...more });
const drawn = (id, build, params, where = '0 0 0') => ({ id, build, contact: false, castShadow: false, params, position: where });

/* -------------------------------------------------------------- the cast -- */

const cow = animal('cow', 'zebu', 1.15, {
  moves: { walk: { clip: 'Armature|CombinedAnim|Base Layer.003', speed: 0.95 }, stand: { clip: 'Armature|CombinedAnim|Base Layer.001', speed: 0.8 } },
  path: [
    { t: 0, at: [-3.5, 0, -5.6], yaw: 66 }, { t: 1.4, at: [-2.05, 0, -5.0], yaw: 62 }, { t: 2.9, at: [-0.55, 0, -4.35], yaw: 54, stop: true },
    { t: 4.6, at: [-0.4, 0, -4.25], yaw: 46, stop: true }, { t: 12, at: [-0.4, 0, -4.25], yaw: 46, stop: true },
  ],
  play: [{ t: 0, move: 'walk' }, { t: 2.8, move: 'stand', fade: 0.45 }],
  calls: 3.4,
}, { sound: 'cow.mp3' });

/** The crow that comes down on her back: what a crow does, and the cow does not mind. */
const BACK = [-0.63, 1.36, -4.46];
const crow = animal('crow', 'realcrow', 1.5, {
  loop: [6.4, 13.4],
  moves: {
    fly: { clip: 'root|TakeOff', from: 7.44, to: 8.31, speed: 1.8 }, flare: { clip: 'root|TakeOff', from: 10.05, to: 10.4, speed: 0.8, once: true }, look: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 1 },
  },
  path: [
    { t: 0, at: [6.5, 4.6, -11], yaw: -60 }, { t: 2.6, at: [4.4, 3.6, -8], yaw: -62 }, { t: 4.2, at: [1.6, 2.2, -5.4], yaw: -72, pitch: -6 }, { t: 5, at: BACK, yaw: -50, pitch: -18, stop: true },
    { t: 5.5, at: BACK, yaw: -42, stop: true }, { t: 6.4, at: BACK, yaw: -42, stop: true }, { t: 9, at: BACK, yaw: -42, stop: true, arc: 0.07 }, { t: 9.3, at: BACK, yaw: 60, stop: true }, { t: 13, at: BACK, yaw: 60, stop: true, arc: 0.07 }, { t: 13.4, at: BACK, yaw: -42, stop: true },
  ],
  play: [{ t: 0, move: 'fly' }, { t: 4.6, move: 'flare', fade: 0.2 }, { t: 5.1, move: 'look', fade: 0.3 }],
});

const horse = animal('horse', 'realhorse', 1.1, {
  moves: { trot: { clip: 'Skeleton|Walk', speed: 1.75 }, stand: { clip: 'Skeleton|1 Ilde', speed: 1 }, eat: { clip: 'Skeleton|6 Eat', from: 0, to: 6.6, speed: 1 } },
  path: [
    { t: 0, at: [3.9, 0, -6.6], yaw: -62 }, { t: 1.2, at: [2.15, 0, -5.6], yaw: -60 }, { t: 2.5, at: [0.5, 0, -4.55], yaw: -48, stop: true }, { t: 3.4, at: [0.35, 0, -4.45], yaw: -40, stop: true }, { t: 12, at: [0.35, 0, -4.45], yaw: -40, stop: true },
  ],
  play: [{ t: 0, move: 'trot' }, { t: 2.45, move: 'stand', fade: 0.4 }, { t: 5.6, move: 'eat', fade: 0.6 }],
  calls: 3.2,
}, { sound: 'horse.mp3' });

/** Its trunk reaches two and a half metres in front of it, over the water. */
const E = { x: 1.15, z: -7.6, scale: 0.92 };
const elephant = animal('elephant', 'realelephant', E.scale, {
  moves: {
    walk: { clip: 'Loco_WalkSlow', speed: 1.25 }, dip: { clip: 'Stand_01', from: 4.4, to: 6.5, speed: 0.95, once: true },
    blow: { clip: 'Stand_01', from: 8.6, to: 10.1, speed: 1.1, once: true }, hold: { clip: 'Stand_01', from: 9.8, to: 10.25, speed: 0.35, back: true }, stand: { clip: 'Stand_01', from: 10.2, to: 13.2, speed: 0.8, back: true },
  },
  loop: [3.2, 13.6],
  path: [
    { t: 0, at: [4.5, 0, -8.6], yaw: -78 }, { t: 1.6, at: [2.8, 0, -8.05], yaw: -74 }, { t: 3.1, at: [E.x, 0, E.z], yaw: -70, stop: true }, { t: 3.2, at: [E.x, 0, E.z], yaw: -70, stop: true }, { t: 13.6, at: [E.x, 0, E.z], yaw: -70, stop: true },
  ],
  play: [{ t: 0, move: 'walk' }, { t: 3, move: 'dip', fade: 0.4 }, { t: 5.4, move: 'blow', fade: 0.35 }, { t: 6.8, move: 'hold', fade: 0.25 }, { t: 9, move: 'stand', fade: 0.6 }],
  calls: 9.2,
}, { sound: 'elephant.mp3' });
/** Where the end of its trunk is when it blows. */
const TIP = [-1.28, 1.02, -6.75];
const SPRAY = '6.5 8.8';

const CAST = [
  { id: 'cow', word: 'COW', hindi: 'गाय', color: '#8a3b12', length: 11000, things: [cow, crow, drawn('cowDust', 'dusttrail', { of: 'cow', long: 1.7 })] },
  { id: 'horse', word: 'HORSE', hindi: 'घोड़ा', color: '#1b5e9b', length: 11000, things: [horse, drawn('horseDust', 'dusttrail', { of: 'horse', long: 1.8, count: 46, to: 1.2 })] },
  {
    id: 'elephant', word: 'ELEPHANT', hindi: 'हाथी', color: '#6a3fa0', length: 13500,
    things: [
      elephant,
      drawn('elephantDust', 'dusttrail', { of: 'elephant', long: 2.6, wide: 1.2, count: 40, to: 1.4 }),
      drawn('elephantSpray', 'splash', { during: SPRAY, loop: '3.2 13.6', drops: 190, size: 0.075, high: 1.25, wide: 0.8, fall: TIP[1] - POND.level, aim: '-1.5 -0.35', rings: 0, seed: 3 }, at(...TIP)),
      drawn('pondRings', 'splash', { during: '7 9.2', loop: '3.2 13.6', drops: 8, size: 0.02, high: 0.14, wide: 0.6, rings: 5, across: 2.2, seed: 6 }, at(TIP[0] - 1.4, POND.level, TIP[2] - 0.5)),
    ],
  },
];

/* -------------------------------------------------------------- the place -- */

const far = { contact: false, castShadow: false };
const props = [
  { build: 'dunes', position: '0 0 0', ...far, _comment: 'Dry summer grass, and low hills of it all round.', params: { texture: 'grass', radius: 120, inner: 30, height: 7, repeat: 40, arc: 360, facing: 0, seed: 12, matte: true, segments: 120, tint: '#fff0bd' } },
  { build: 'treeline', position: '0 0 0', ...far, params: { model: 'realmangotreefar', count: 20, inner: 40, outer: 78, arc: 360, facing: 0, height: 9.5, seed: 8 } },
  { build: 'waterbody', position: at(POND.x, 0, POND.z), ...far, _comment: 'The pond the elephant drinks from.', params: { shape: 'pond', radius: POND.radius, stretch: POND.stretch, color: '#3d5f55', rim: 0.75, trees: 5 } },
  { build: 'pondlife', position: at(POND.x, 0, POND.z), contact: false, params: { radius: POND.radius, stretch: POND.stretch, reeds: 12, tufts: 30, pads: 8, flies: 2, clear: 190, seed: 9 } },
  { model: 'realbigjungletree', position: '-9.5 0 -13', rotation: '0 40 0', scale: '1.05 1.05 1.05', contact: false, _comment: 'The old tree of the village green.' },
  { model: 'realthatchhouse', position: '10.5 0 -15', rotation: '0 -32 0', scale: '1.05 1.05 1.05', contact: false },
  { model: 'realmudhouse', position: '17 0 -18', rotation: '0 -60 0', scale: '1.2 1.2 1.2', ...far },
  { model: 'realhaybale', position: '4.7 0 -4.5', rotation: '0 28 0', scale: '1.5 1.5 1.5' },
  { model: 'realhaybale', position: '5.45 0 -5.3', rotation: '0 -14 0', scale: '1.5 1.5 1.5' },
  { model: 'realhaybale', position: '5.05 0.66 -4.9', rotation: '0 64 0', scale: '1.4 1.4 1.4', contact: false },
  { model: 'realfence', position: '8.6 0 -9.6', rotation: '0 -30 0', scale: '1.1 1.1 1.1', contact: false },
  { model: 'realfence', position: '11.4 0 -11.2', rotation: '0 -30 0', scale: '1.1 1.1 1.1', contact: false },
  { model: 'realfence', position: '-6.4 0 -6.2', rotation: '0 24 0', scale: '1.1 1.1 1.1', contact: false },
  { model: 'realclaypot', position: '3.95 0 -4.0', scale: '1.3 1.3 1.3' },
  { model: 'realboulder', position: '-5.2 -0.1 -10.4', rotation: '0 30 0', scale: '1.6 1.2 1.5' },
  { model: 'realmangotree', position: '-12 0 5', rotation: '0 130 0', ...far },
  { model: 'realmangotree', position: '11 0 7', rotation: '0 60 0', ...far },
  { build: 'grassfield', position: '0 0 0', ...far, params: { count: 190, inner: 2.6, outer: 26, height: 0.34, seed: 21, avoid: ['-0.4 -4.6 2.6', '2.6 -6 2.2', '-2.3 -8.6 4', '5 -4.9 1.4', '1.5 -7.8 2.4'] } },
];

const stage = {
  id: STAGE,
  _comment:
    'The open ground at the edge of a village, in the hour when the animals come home: dry gold grass, a pond, an old spreading tree, two huts, hay, and the sun low on the left. ' +
    'Made for the three farm animals (evs-lkg-farm-animals). WRITTEN BY tools/build/openground.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.36, turn: -116, _comment: 'Turned so the bright spot in the photographed sky is where the sun light below comes from.' },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 40 },
  sun: { position: '-13.5 7.6 5.5', color: '#ffc985', intensity: 2.5, _comment: 'Low, gold and to the child\'s left: long shadows to the right.' },
  light: { sky: '#f6dcb8', ground: '#8a6a3c', intensity: 0.22 },
  fog: { color: '#ecd5ae', near: 22, far: 105 },
  shadows: true,
  shadow: { extent: 17, mapSize: 3072, centre: '0 0 -6' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------------- the lesson -- */

const objects = [];
const steps = CAST.map((one, i) => {
  const name = sign(one.id[0].toUpperCase() + one.id.slice(1), one.word, one.hindi, one.color);
  objects.push(...name, ...one.things);
  return { duration: one.length, script: old.steps[i].script, audio: old.steps[i].audio, show: [...name, ...one.things].map((made) => made.id) };
});

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Three animals come home to the edge of a village in the evening, each as it is named. The cow walks in and a crow comes down on her back; the horse trots in and eats; the elephant walks to the pond, drinks and blows the water out in a spray. ' +
    'Each calls once the voice has finished. Every movement runs on the lesson\'s clock and stops on Pause (app/src/behaviours/perform.js). ' +
    'The words and their clips are the ones the lesson has always had. Written by tools/build/openground.js: change the layout there.',
  budget: {
    triangles: 190000, drawCalls: 140, distinctProps: 12,
    why: 'A village green is the things on it: an old tree, two huts, hay, a fence, a pot, a stone and the far trees, where a place is allowed four models. One animal is shown at a time; the checker counts all three, and twice over because of the sun\'s shadows.',
  },
  objects,
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
