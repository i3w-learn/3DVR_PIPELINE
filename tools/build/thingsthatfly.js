#!/usr/bin/env node
/**
 * Lay out the "things that fly" lesson on a sea-front promenade.
 *
 *   node tools/build/thingsthatfly.js
 *       writes app/stages/seafront.json and app/lessons/gk-lkg-things-that-fly.json
 *
 * The child stands on the paved promenade of a sea-front in a big Indian city:
 * a low sea wall in front, the sea and a whole open sky beyond it, the city's
 * towers round the bay on the right, palms, lamps and a road with flats behind.
 * No grass anywhere: the ground is stone and the horizon is the sea.
 *
 * One thing that flies per step, flying as it is named:
 *
 *   BIRD        an eagle sweeps past close, climbs and circles over the sea
 *   BUTTERFLY   a butterfly flutters round the potted flowers by the wall
 *   KITE        a boy on the promenade flies his kite over the sea
 *   AEROPLANE   an aeroplane crosses the sky, climbing
 *   HELICOPTER  a helicopter comes in, hovers over the water, blades spinning, and goes
 *   BALLOON     a hot air balloon rises slowly over the sea
 *   ROCKET      on the island out in the sea a rocket lifts off: flame, smoke, up and up
 *   NO          "Can an elephant fly? No!": an elephant walks along the promenade
 *
 * "Hello kids!" first; all the fliers together last. Each name hangs in solid
 * letters over the sea with its Hindi on a card under it.
 *
 * The models are the project's own (the eagle and butterfly of the birds and
 * five-senses lessons, the aeroplane, helicopter and balloon of the transport
 * and balloon lessons), and one new one: India's own GSLV Mk3 rocket
 * (`realgslv`, CC-BY, "GSLV Mk3" by Jainesh Pathak). The helicopter's spinning blades and the
 * rocket's flame and smoke are drawn (app/src/builders/flylife.js).
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and Odia
 * come from raw/translations/. A clip is named after its step, so adding or
 * moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { INK, ids, signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-things-that-fly';
const STAGE = 'seafront';

const SAY = {
  hello: { en: 'Hello kids! Today we will see things that fly in the sky.', hi: 'नमस्ते बच्चो! आज हम आसमान में उड़ने वाली चीज़ें देखेंगे।' },
  bird: { en: 'This is a bird. A bird flies with its wings.', hi: 'यह पक्षी है। पक्षी अपने पंखों से उड़ता है।' },
  butterfly: { en: 'This is a butterfly. It flies from flower to flower.', hi: 'यह तितली है। तितली फूल-फूल पर उड़ती है।' },
  kite: { en: 'This is a kite. The wind makes the kite fly high.', hi: 'यह पतंग है। हवा से पतंग ऊँची उड़ती है।' },
  plane: { en: 'This is an aeroplane. It flies people far, far away.', hi: 'यह हवाई जहाज़ है। यह लोगों को दूर-दूर ले जाता है।' },
  heli: { en: 'This is a helicopter. Its blades go round and round.', hi: 'यह हेलीकॉप्टर है। इसके पंखे गोल-गोल घूमते हैं।' },
  balloon: { en: 'This is a hot air balloon. It goes up, up, up!', hi: 'यह गर्म हवा का गुब्बारा है। यह ऊपर, ऊपर, ऊपर जाता है!' },
  rocket: { en: 'This is a rocket. Three, two, one, whoosh! It goes up into space.', hi: 'यह रॉकेट है। तीन, दो, एक, ज़ूम! यह अंतरिक्ष में जाता है।' },
  no: { en: 'Can an elephant fly? No! An elephant cannot fly. It walks.', hi: 'क्या हाथी उड़ सकता है? नहीं! हाथी उड़ नहीं सकता। वह चलता है।' },
  last: { en: 'Birds, kites, aeroplanes and balloons. So many things fly in the sky!', hi: 'पक्षी, पतंग, हवाई जहाज़ और गुब्बारे। आसमान में कितनी चीज़ें उड़ती हैं!' },
};

const WORD = {
  bird: ['BIRD', 'पक्षी', INK.earth],
  butterfly: ['BUTTERFLY', 'तितली', INK.city],
  kite: ['KITE', 'पतंग', INK.red],
  plane: ['AEROPLANE', 'हवाई जहाज़', '#123f9c'],
  heli: ['HELICOPTER', 'हेलीकॉप्टर', INK.leaf],
  balloon: ['BALLOON', 'गुब्बारा', '#c2185b'],
  rocket: ['ROCKET', 'रॉकेट', '#0f7f86'],
  no: ['NO', 'नहीं', INK.red],
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, step: 8500, plane: 10000, heli: 11000, rocket: 12000, no: 9500, last: 9000 };

/**
 * Where things are. The child stands at 0 0 0.4, eyes 1.25 m up, looking
 * along -z, out to sea. The sea wall runs across at z -4.7; the names hang
 * over the water, low in the sky, so everything that flies goes above them.
 */
const PLAN = {
  word: { x: 0, y: 2.55, z: -8, most: 0.75, widest: 5.2 },
  hindi: { y: 1.61, height: 0.72 },
  wall: -4.7,
  /** The rocket's island, out in the sea ahead and to the left. */
  pad: { x: -30, y: 6.2, z: -92 },
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };
const scaleTo = (model, size, along = 'height') => library[need(model)][along] && size / library[model][along];
const s3 = (k) => at(k, k, k);

/* ================================================================ the place */

const prop = (model, x, z, yaw = 0, scale = 1, more = {}) => ({
  model: need(model), position: at(x, more.y ?? 0, z), rotation: `0 ${yaw} 0`, scale: s3(scale),
  ...Object.fromEntries(Object.entries(more).filter(([key]) => key !== 'y')),
});

function stage() {
  const props = [];
  props.push(
    {
      build: 'waterbody', position: '-40 0 -85', contact: false, castShadow: false,
      _comment: 'The sea: from the foot of the sea wall out to the horizon, and away to the left. The bay on the right ends at x 110, where the city stands.',
      params: { shape: 'river', length: 300, width: 160, color: '#2d7a92', flow: 0.04, mud: '#8a8170', swell: 0.07 },
    },
    {
      build: 'path', position: '0 0 -0.45', rotation: '0 90 0', contact: false, castShadow: false,
      _comment: 'The promenade the child stands on: warm sandstone paving. (Left its own pale grey it burnt out to white in the sun, and the whole picture was one pale wash.)',
      params: { length: 220, width: 8.5, kerb: 0, surface: 'paving', repeat: 70, tint: '#cdb99b' },
    },
    {
      build: 'wall', position: `0 0 ${PLAN.wall}`, contact: false,
      _comment: 'The sea wall: lower than the child\'s eyes, so the sea and the whole sky show over it.',
      params: { length: 220, height: 0.72, thickness: 0.42, pillarEvery: 3.6, gate: 0, wall: '#e6d2ac', trim: '#b4583c' },
    },
    {
      build: 'path', position: '0 0 8.4', rotation: '0 90 0', contact: false, castShadow: false,
      _comment: 'The sea-front road behind the child, and the flats beyond it.',
      params: { length: 220, width: 7, kerb: 0.14, surface: 'plaster', tint: '#8e8c87', repeat: 60, kerbColor: '#cfc9bc', lane: true },
    },
    {
      model: need('realcliff'), position: `${PLAN.pad.x} -1 ${PLAN.pad.z}`, rotation: '0 30 0', scale: '2.6 2.6 2.6', contact: false, castShadow: false,
      _comment: 'The rocket\'s island out in the sea on the left: a rock with the launch pad on its top.',
    },
  );
  // Lamps along the sea wall, palms along the back of the promenade.
  for (const x of [-30, -11, 11, 30]) props.push(prop('realroadlight', x, PLAN.wall + 0.55, 180, 1, { contact: false }));
  for (const x of [-21, -8.5, 8.5, 21]) props.push(prop('realpalm', x, 3.3, x * 9, 0.95));
  // Flowers by the wall on the left, for the butterfly; a bench; a snack cart on the right.
  props.push(
    prop('realpottedplant', -2.55, -3.75, 20, 0.95),
    prop('realsunflower', -1.75, -3.9, 160, 0.9),
    prop('realpottedplant', -1.05, -3.85, -30, 0.8),
    prop('realparkbench', -8.6, -3.7, 180, 1),
    // The snack cart stands well round to the right, out of the picture ahead: nearer, half of it was cut off by the edge of a flat screen.
    prop('realchaatcartlight', 8.6, 0.9, -100, 1),
    prop('realsailboat', 34, -62, 70, 1.6, { contact: false }),
  );
  // The flats along the road behind, fronts to the sea.
  for (const [model, x, z, yaw, scale] of [
    ['realflatsfive', -46, 21, 180, 1], ['realofficeblock', -21, 24, 180, 0.9], ['realflatsfive', 2, 21, 180, 1],
    ['realofficeblock', 27, 24, 180, 0.9], ['realflatsfive', 52, 21, 180, 1], ['realhighrise', 80, 44, 180, 0.7],
  ]) props.push(prop(model, x, z, yaw, scale, { contact: false }));
  // The city round the bay on the right, far off and hazy.
  for (const [model, x, z, scale] of [
    ['realhighrise', 128, -52, 0.6], ['realofficeblock', 120, -88, 1], ['realhighrise', 142, -118, 0.75],
    ['realflatsnine', 118, -140, 1.2], ['realhighrise', 160, -80, 0.55], ['realofficeblock', 135, -170, 1.1],
    ['realflatsnine', 116, -30, 1], ['realofficeblock', 150, -30, 0.9],
  ]) props.push(prop(model, x, z, -90, scale, { contact: false, castShadow: false }));

  return {
    id: STAGE,
    _comment:
      'A sea-front promenade in a big Indian city, for the things-that-fly lesson (tools/build/thingsthatfly.js, which writes this file). ' +
      'The child stands on pale stone paving behind a low sea wall: in front the sea runs to the horizon under a whole open sky, so a bird, a kite, an aeroplane, a helicopter, a balloon and a rocket all have room to fly. ' +
      'The city\'s towers stand round the bay on the right; behind the child are palms, lamps, the sea-front road and blocks of flats. Out in the sea on the left is a flat concrete island, the rocket\'s launch pad. ' +
      'No grass and no hills: the ground is stone, the horizon is water.',
    sky: { hdri: 'cloudy.jpg', intensity: 0.5, turn: 5, _comment: 'A blue sky with white clouds, for things that fly in it; dimmed, so the sun and not the sky lights the promenade. (The pale evening sky it had first washed the whole place out.)' },
    ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 90 },
    sun: {
      position: '11 8 12', color: '#fff0d6', intensity: 2.1,
      _comment: 'Where the sky image has its sun: low, behind and to the child\'s right. Shadows fall forward and to the left, out on to the open paving.',
    },
    light: { sky: '#d6e8f4', ground: '#cfc6b3', intensity: 0.24 },
    fog: { color: '#e2e2dc', near: 90, far: 360 },
    shadows: true,
    shadow: { extent: 20, mapSize: 3072, centre: '0 0 -2', contactLift: 0.03 },
    start: { position: '0 1.25 0.4', facing: 0 },
    props,
  };
}

/* ============================================================ the fliers */

/** The eagle's own wing beats (the same pieces the birds lesson found in its clip). */
const EAGLE_MOVES = {
  fly: { clip: 'motion4', from: 0, to: 3.25, speed: 2.9 },
  soar: { clip: 'motion4', from: 2.15, to: 2.4, speed: 0.12, back: true },
};

/** The bird: past the child close enough to feel, then up and round in a wide circle over the sea. */
function eagle() {
  const top = { x: -1, y: 8.5, z: -16, r: 5.5 };
  const ring = (a) => [top.x + Math.cos(a) * top.r, top.y, top.z + Math.sin(a) * top.r];
  const path = [
    { t: 0, at: [-4.2, 2.9, -6.6] },
    { t: 1.0, at: [-1.2, 2.5, -5.4] },
    { t: 1.9, at: [1.8, 3.0, -6.0] },
    { t: 3.0, at: [4.4, 5.2, -11] },
    { t: 4.2, at: [3.4, 7.2, -13.5] },
    { t: 5.4, at: [0.2, 8.4, -11.2] },
  ];
  const STEPS = 12, LAP = 11;
  for (let i = 0; i <= STEPS; i += 1) path.push({ t: 6.8 + (i / STEPS) * LAP, at: ring(1.9 + (i / STEPS) * Math.PI * 2) });
  return {
    id: 'bird', model: need('realeagle'), scale: s3(2.1), contact: false,
    position: at(...path[0].at),
    perform: {
      moves: EAGLE_MOVES, loop: [6.8, 6.8 + LAP], nose: 180, bank: -0.9, climb: -0.6, path,
      play: [
        { t: 0, move: 'fly' }, { t: 0.9, move: 'soar', fade: 0.35 }, { t: 1.9, move: 'fly', fade: 0.35 }, { t: 5.6, move: 'soar', fade: 0.5 },
        { t: 10.4, move: 'fly', fade: 0.5 }, { t: 12.7, move: 'soar', fade: 0.5 },
      ],
    },
  };
}

/** The butterfly: round the flowers by the wall, in front of the child, settling now and then. */
function butterfly() {
  const FLOWER = [-1.79, 1.33, -3.82];
  return {
    id: 'butterfly', model: need('realbutterfly2'), scale: s3(4.2), contact: false,
    position: at(-0.6, 1.0, -2.4),
    perform: {
      moves: { fly: { clip: 'metarig|2', speed: 1.1 } },
      play: [{ t: 0, move: 'fly' }],
      bob: { high: 0.06, every: 0.6 },
      path: [
        { t: 0, at: [-0.6, 1.0, -2.4], pitch: 30 },
        { t: 1.5, at: [0.2, 1.15, -2.7], pitch: 30 },
        { t: 3.0, at: [-0.4, 0.95, -3.4], pitch: 30 },
        { t: 4.4, at: [-1.2, 1.2, -3.2], pitch: 30 },
        { t: 5.6, at: FLOWER, yaw: 0, pitch: 70, stop: true },
        { t: 8.0, at: FLOWER, yaw: 0, pitch: 70, stop: true },
        { t: 9.2, at: [-2.7, 1.25, -3.0], pitch: 30 },
        { t: 10.6, at: [-1.4, 0.95, -2.3], pitch: 30 },
        { t: 12, at: [-0.6, 1.0, -2.4], pitch: 30 },
      ],
      loop: [0, 12],
    },
  };
}

/** The boy on the promenade, his kite riding the wind high over the sea, and its string. */
function kite() {
  const BOY = { x: 1.7, z: -3.0 };
  const KITE = [-3.5, 9.5, -17];
  // He faces his kite; his hands are up in front of him, a hand's length from his chest.
  const dx = KITE[0] - BOY.x, dz = KITE[2] - BOY.z;
  const facing = Math.atan2(dx, dz);
  const boy = {
    id: 'kiteBoy', build: 'kiteflyer', contact: true,
    params: { kind: 'boy', height: 1.15, facing: Number(((facing * 180) / Math.PI).toFixed(1)), tone: 1 },
    position: at(BOY.x, 0, BOY.z),
  };
  const fly = {
    id: 'kite', model: need('realpatang'), contact: false, castShadow: false,
    position: at(...KITE), rotation: '0 10 0', scale: s3(3),
    perform: {
      path: [
        { t: 0, at: KITE, yaw: 10, roll: -8, pitch: -6 },
        { t: 2.1, at: [-1.8, 10.6, -17.6], yaw: 12, roll: 12, pitch: -12 },
        { t: 4.3, at: [-4.6, 9.1, -16.6], yaw: 8, roll: -15, pitch: -4 },
        { t: 6.3, at: [-2.6, 10.3, -17.3], yaw: 11, roll: 7, pitch: -10 },
        { t: 8.4, at: KITE, yaw: 10, roll: -8, pitch: -6 },
      ],
      loop: [0, 8.4],
    },
  };
  const reach = 0.3;
  const string = {
    id: 'kiteString', build: 'kiteline', contact: false, castShadow: false,
    params: { kite: 'kite', sag: 0.06 },
    position: at(BOY.x + Math.sin(facing) * reach, 1.0, BOY.z + Math.cos(facing) * reach),
  };
  return [boy, fly, string];
}

/**
 * The aeroplane: in from the left high over the sea, climbing as it crosses
 * in front of the child, and away to the right. Shown big: 38 m long, a real
 * airliner, a hundred metres out.
 */
function aeroplane() {
  const k = 38 / library[need('realairplane')].depth;
  return {
    id: 'plane', model: 'realairplane', contact: false, castShadow: false, scale: s3(k),
    position: at(-170, 24, -120),
    perform: {
      nose: 0, bank: 0, climb: 1,
      path: [
        { t: 0, at: [-150, 24, -118] },
        { t: 6, at: [-30, 34, -105] },
        { t: 12, at: [90, 48, -100] },
        { t: 16, at: [170, 58, -105] },
      ],
      loop: [0, 16],
    },
  };
}

/** The helicopter: in from the right over the water, hovers in front of the child, turns and goes off left. */
function helicopter() {
  const k = 1.5;
  const heli = {
    id: 'heli', model: need('realhelicopter'), contact: false, scale: s3(k),
    position: at(60, 22, -60),
    perform: {
      nose: 0, bank: 0.6,
      path: [
        { t: 0, at: [55, 20, -58] },
        { t: 4.5, at: [5, 8.5, -24] },
        { t: 6.0, at: [2.5, 7.6, -22], yaw: 0 },
        { t: 8.6, at: [1.8, 7.9, -22], yaw: 30, stop: true },
        { t: 12, at: [-40, 16, -55] },
        { t: 15, at: [-90, 24, -80] },
      ],
      bob: { high: 0.25, every: 2.2 },
      loop: [0, 15],
    },
  };
  const blades = {
    id: 'heliBlades', build: 'rotorblur', contact: false, castShadow: false, position: '0 0 0',
    params: { of: 'heli', hub: { x: 0, y: 2.88, z: 0 }, radius: 4.1, speed: 6, tail: { x: 0, y: 2.2, z: 0 }, tailRadius: 0 },
  };
  return [heli, blades];
}

/** The hot air balloon: from just over the water, far out, up into the sky, slowly drifting left. */
function balloon() {
  return {
    id: 'balloon', model: need('realballoon'), contact: false, castShadow: false, scale: s3(1.1),
    position: at(10, 3, -46),
    perform: {
      path: [
        { t: 0, at: [10, 3, -46], yaw: 0 },
        { t: 8, at: [7, 13, -47], yaw: 20 },
        { t: 16, at: [3, 23, -49], yaw: 40 },
        { t: 30, at: [-5, 38, -52], yaw: 70 },
      ],
      bob: { high: 0.3, every: 4 },
    },
  };
}

/** The rocket on its island: it waits, smoking, for "three, two, one", then goes. */
function rocket() {
  const TALL = 40;
  const k = TALL / library[need('realgslv')].height;
  const { x, y, z } = PLAN.pad;
  return [
    { id: 'rocket', model: 'realgslv', contact: false, castShadow: false, scale: s3(k), position: at(x, y, z) },
    {
      id: 'rocketGo', build: 'rocketlaunch', contact: false, castShadow: false, position: at(x, y, z),
      params: { of: 'rocket', lift: 5, pull: 8, tall: TALL, puffs: 60, size: 13, life: 24 },
    },
  ];
}

/** The elephant: walks in along the promenade from the left, stops on the child's left, and trumpets. */
function elephant() {
  // A young elephant, and stopped in the middle of the view: the big one stopped hard on the left, and its back half was off the picture.
  const k = 2.1 / library[need('realelephant')].height;
  return {
    id: 'elephant', model: 'realelephant', scale: s3(k), sound: 'elephant.mp3',
    position: at(-11, 0, -3.2),
    perform: {
      moves: { walk: { clip: 'Loco_WalkSlow', speed: 1 }, stand: { clip: 'Stand_01', speed: 1 } },
      play: [{ t: 0, move: 'walk' }, { t: 6.8, move: 'stand', fade: 0.6 }],
      nose: 0, calls: 7.4,
      path: [
        { t: 0, at: [-11, 0, -3.2] },
        { t: 7, at: [-0.5, 0, -3.2], yaw: 90, stop: true },
      ],
    },
  };
}

/* ============================================================ the lesson */

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const sign = signs(font, PLAN);

// "NO" hangs higher than the rest: the elephant stands under it, in front.
const signsOf = Object.fromEntries(Object.entries(WORD).map(([key, [word, hindi, color]]) => [key, sign(key[0].toUpperCase() + key.slice(1), word, hindi, color, key === 'no' ? { y: 1.7 } : {})]));
// The lesson's own name, for "Hello kids!": the sea-front stood empty and nameless on the first step.
const title = sign('Title', 'THINGS THAT FLY', 'उड़ने वाली चीज़ें', '#c2185b', { widest: 6.4 });

const bird = eagle();
const fly = butterfly();
const [kiteBoy, kiteThing, kiteString] = kite();
const plane = aeroplane();
const [heli, blades] = helicopter();
const hotAir = balloon();
const [rocketThing, rocketGo] = rocket();
const tusker = elephant();

const objects = [
  ...title, ...Object.values(signsOf).flat(),
  bird, fly, kiteBoy, kiteThing, kiteString, plane, heli, blades, hotAir, rocketThing, rocketGo, tusker,
];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const kiteSet = [kiteBoy.id, kiteThing.id, kiteString.id];

step(SAY.hello, LENGTH.hello, { show: ids(title) });
step(SAY.bird, LENGTH.step, { show: [...ids(signsOf.bird), bird.id] });
step(SAY.butterfly, LENGTH.step, { show: [...ids(signsOf.butterfly), fly.id] });
step(SAY.kite, LENGTH.step, { show: [...ids(signsOf.kite), ...kiteSet] });
step(SAY.plane, LENGTH.plane, { show: [...ids(signsOf.plane), plane.id] });
step(SAY.heli, LENGTH.heli, { show: [...ids(signsOf.heli), heli.id, blades.id] });
step(SAY.balloon, LENGTH.step, { show: [...ids(signsOf.balloon), hotAir.id] });
step(SAY.rocket, LENGTH.rocket, { show: [...ids(signsOf.rocket), rocketThing.id, rocketGo.id] });
step(SAY.no, LENGTH.no, { show: [...ids(signsOf.no), tusker.id] });
step(SAY.last, LENGTH.last, { show: [bird.id, ...kiteSet, plane.id, hotAir.id] });

/** The checker allows a place four different models; a city sea-front is many things. */
const BUDGET = {
  distinctProps: 12,
  triangles: 215000,
  drawCalls: 120,
  why:
    'The sea-front is made of eleven kinds of model (lamps, palms, potted plants, a sunflower, a bench, a snack cart, a sailboat, and five kinds of building for the flats behind and the city round the bay) where a place is allowed four: ' +
    'a city sea-front is many small things, and a wall by the sea alone is nowhere. The buildings are light (most under 4,000 triangles) and the far ones throw no shadow. ' +
    'Each step adds one flier (aeroplane 14,000, rocket 15,900, boy with kite 15,600, balloon 10,000, helicopter 9,600, elephant 4,800, eagle 3,900, butterfly 3,900); the checker adds them all at once and doubles them for shadows, which no step shows together.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Things that fly, on a sea-front promenade with a whole open sky over the sea. "Hello kids!" first. ' +
    'BIRD: an eagle sweeps past close, climbs and circles. BUTTERFLY: it flutters round the flowers by the wall and settles. KITE: a boy on the promenade flies his kite over the sea. ' +
    'AEROPLANE: an airliner crosses the sky, climbing. HELICOPTER: it comes in over the water, hovers with its blades spinning, and goes. BALLOON: a hot air balloon rises over the sea. ' +
    'ROCKET: on the island out at sea it smokes, "three, two, one", lifts off with a flame and climbs out of sight leaving a column of smoke. ' +
    'NO: "Can an elephant fly? No!": an elephant walks along the promenade and trumpets. Last: the fliers together. ' +
    'Each name in solid letters and in Hindi. Words, layout and the place all come from tools/build/thingsthatfly.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage(), null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
