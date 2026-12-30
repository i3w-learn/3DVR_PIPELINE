#!/usr/bin/env node
/**
 * Lay the "five senses" lesson out: a child, head and shoulders, on a plain warm page.
 *
 *   node tools/build/fivesenses.js     rewrites app/stages/sensestudio.json
 *                                      and app/lessons/evs-lkg-five-senses.json
 *   DOTS=1 node tools/build/fivesenses.js   the same, with a dot on every part
 *                                      of the face, to set them by eye
 *
 * A smiling child stands on a page of one warm colour, close enough that the
 * lesson is head and shoulders: the five parts it is about are all on a
 * face. The name of the part is on the left, the one thing it senses is on a
 * round stool on the right. One sense at a time:
 *   eyes    the eyes are lit; a butterfly leaves its sunflower and flutters
 *           by, the child turns to watch it, and sparkles go from the
 *           butterfly to the eyes;
 *   ears    the ears are lit; a sparrow on a perch sings, the child turns an
 *           ear to it, and notes go from the bird into the ear;
 *   nose    the nose is lit; the child leans to a rose in a vase, and its
 *           scent goes to the nose in soft waves;
 *   tongue  out comes the tongue, and wags; a piece of the mango comes up and
 *           lands on it, in they go, a chew, and the tongue licks the lips;
 *   skin    the cheeks are lit; the teddy hops up from the stool and is held
 *           against the cheek, the child puts both arms round it and strokes
 *           its tummy, tips its head onto it, and little hearts rise.
 * "Hello kids!" first, under FIVE SENSES; and the last step sets the five
 * things round the child on five round plates, each lighting with its part
 * as it is said.
 *
 * ## What it was, and why it changed
 *
 * It was a boy made from photographs, in a shirt painted blue: a ragged
 * white strip ran down the shirt, the collar was blotched, there were pale
 * patches under the eyes, and he looked hurt. A dark ring and an arrow lay
 * on his face (a ring round the eyes is a pair of spectacles; round the
 * mouth, a gag). TONGUE was named and no tongue was seen; for touch he held
 * up his hands while the teddy sat on a table untouched; and he was cut off
 * at the waist by the caption bar, small in a wide cold blue.
 *
 * Now the child is the clean, smiling cartoon boy of the seasons lesson
 * (`realkid`), drawn big; nothing is drawn round a part (it is lit, and the
 * rest of the child dimmed a little); and each sense is seen to go from its
 * thing to its part. All of that is app/src/builders/senseshow.js; this file
 * says where everything is and hands it the plan.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson. The
 * sheet asked for these two topics: LKG EVS "Five senses" and UKG EVS "Our
 * sense organs".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-five-senses';
const STAGE = 'sensestudio';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));

/** The one colour of the page: a warm cream. The child's red shirt, the wood of the stool and every name stand out from it, and nothing on it is cold. */
const PAGE = '#ffeccd';

/** Where the watching child's eyes are. Must match the stage's `start`. */
const EYE = { x: 0, y: 1.25, z: 0.2 };

/**
 * The child: where it stands, and how big it is drawn. Twice the model, and a
 * step and a bit away: the lesson is about parts of a FACE, and through the
 * lens of a headset a smaller one leaves a nose a few dots high. The middle of
 * the face is level with the watching child's own. It stands well into the
 * floor, so it is seen from the knees up and no shoe is cut by the lens.
 */
const FACE = 1.245;
const drawn = (scale, x = 0, face = FACE) => ({ at: [x, round(face - 0.87 * scale), -1.0], scale });
const KID = { model: 'realkid', ...drawn(2.05) };
/**
 * The steps that are not like the others. On the first the lesson's name
 * hangs over the head, so the child stands a little lower; for the nose, the
 * smallest part, it is nearer still; for the tongue it moves over for a long
 * name; on the last the five things stand round
 * the head, so the child is drawn smaller.
 */
const POSES = {
  hello: drawn(1.65, 0, 1.035),
  nose: drawn(2.3, 0.03),
  // A little to the side: TONGUE is the longest name, and it must not touch the hair.
  tongue: drawn(2.05, 0.07),
  all: drawn(1.45, 0, 0.99),
};

/**
 * Where the parts of the face are on the model, in its own metres (across,
 * up from its feet, out towards its front). Set by eye, with `DOTS=1`.
 * `hear` is the ear the bird sings into: the one on the bird's side. `mouth`
 * is where the tongue comes out, and `lick` the middle of the tongue when it
 * is out, which is where the light goes.
 */
const PARTS = {
  eyes: [[-0.046, 0.908, 0.121], [0.046, 0.908, 0.121]],
  ears: [[-0.133, 0.867, -0.005], [0.133, 0.867, -0.005]],
  hear: [[0.133, 0.867, 0.0]],
  nose: [[-0.003, 0.852, 0.134]],
  mouth: [[0, 0.812, 0.124]],
  lick: [[0, 0.796, 0.126]],
  skin: [[-0.064, 0.836, 0.105], [0.064, 0.836, 0.105]],
};
/**
 * How wide the soft light on each part is, in the model's metres; how much
 * of the child's own light is taken away while a part is lit (`dim`); and
 * how bright the light on the part is (`bright`), which puts that back.
 */
const GLOW = { eyes: 0.105, ears: 0.075, hear: 0.075, nose: 0.085, lick: 0.1, skin: 0.075, color: '#fff0c8', bright: 0.055, dim: 0.38 };
/** Where the small stars twinkle about each part. */
const TWINKLES = {
  eyes: [[-0.095, 0.94, 0.1], [0.095, 0.935, 0.1], [-0.088, 0.88, 0.1], [0.09, 0.885, 0.1], [0, 0.955, 0.14]],
  ears: [[-0.165, 0.91, 0], [0.165, 0.91, 0], [-0.172, 0.84, 0], [0.172, 0.84, 0]],
  hear: [[0.165, 0.91, 0], [0.172, 0.84, 0]],
  nose: [[-0.032, 0.868, 0.14], [0.034, 0.85, 0.14], [0.004, 0.888, 0.145]],
  lick: [[-0.058, 0.828, 0.12], [0.058, 0.822, 0.12], [-0.04, 0.778, 0.12], [0.044, 0.78, 0.12]],
  skin: [[-0.112, 0.86, 0.07], [0.112, 0.86, 0.07], [-0.09, 0.8, 0.09], [0.094, 0.802, 0.09]],
};

/** A place on the model, in the model's own metres, as a place in the land (when the child stands square, as on a sense's own step). */
const onKid = ([x, y, z]) => [round(KID.at[0] + x * KID.scale), round(KID.at[1] + y * KID.scale), round(KID.at[2] + z * KID.scale)];

/** The round stool the one thing of a step stands on, on the watching child's right: the whole of its top is seen over the caption bar. */
const STOOL = { x: 0.68, z: -1.08, top: 0.78, width: 0.46 };
const TOP = STOOL.top;

/** A name is read against the page, so it is strong and warm-dark. No two that follow one another are alike. */
const COLOURS = { title: '#c2185b', eyes: '#1565c0', ears: '#6a2fb0', nose: '#d0312a', tongue: '#c2185b', skin: '#00796b' };

/**
 * Where a name stands. The name of a part is on the watching child's left,
 * level with the face and as far off as it is, turned to face whoever is
 * watching. The lesson's own name hangs over the head.
 */
const NAME = { x: -0.66 };
const WHERE = {
  word: { x: NAME.x, y: 1.38, z: KID.at[2], most: 0.115, widest: 0.645 },
  hindi: { y: 1.17, height: 0.18 },
};
const WHERE_TITLE = {
  word: { x: 0, y: 1.712, z: KID.at[2], most: 0.125, widest: 1.25 },
  hindi: { y: 1.553, height: 0.125 },
};
/**
 * How far a name on the left is turned towards the watching child: half way.
 * Square to the page, its letters show their sides; turned right round, the
 * flat screen draws it as a wedge, taller at its near end.
 */
const TURN = round(0.5 * Math.atan2(EYE.x - NAME.x, EYE.z - KID.at[2]) * 180 / Math.PI);
/**
 * The steps. `act` is what senseshow.js shows; `thing` is the one thing in view.
 */
const HELLO = { key: 'Title', act: 'hello', word: 'FIVE SENSES', hindi: 'पाँच इंद्रियाँ', color: COLOURS.title, length: 8000, say: { en: 'Hello kids! We have five senses. Let us learn about them.', hi: 'नमस्ते बच्चो! हमारी पाँच इंद्रियाँ हैं। चलो इनके बारे में सीखें।' } };
const SENSES = [
  { key: 'Eyes', act: 'eyes', thing: 'butterfly', word: 'EYES', hindi: 'आँखें', color: COLOURS.eyes, say: { en: 'These are our eyes. We see with our eyes. Look, a butterfly!', hi: 'ये हमारी आँखें हैं। आँखों से हम देखते हैं। देखो, एक तितली!' } },
  { key: 'Ears', act: 'ears', thing: 'sparrow', word: 'EARS', hindi: 'कान', color: COLOURS.ears, say: { en: 'These are our ears. We hear with our ears. Listen, a bird is singing!', hi: 'ये हमारे कान हैं। कानों से हम सुनते हैं। सुनो, चिड़िया गा रही है!' } },
  { key: 'Nose', act: 'nose', thing: 'rose', word: 'NOSE', hindi: 'नाक', color: COLOURS.nose, say: { en: 'This is our nose. We smell with our nose. The rose smells so sweet!', hi: 'यह हमारी नाक है। नाक से हम सूँघते हैं। गुलाब की खुशबू कितनी अच्छी है!' } },
  { key: 'Tongue', act: 'tongue', thing: 'mango', word: 'TONGUE', hindi: 'जीभ', color: COLOURS.tongue, say: { en: 'This is our tongue. We taste with our tongue. The mango tastes sweet!', hi: 'यह हमारी जीभ है। जीभ से हम स्वाद लेते हैं। आम मीठा लगता है!' } },
  { key: 'Skin', act: 'skin', thing: 'teddy', word: 'SKIN', hindi: 'त्वचा', color: COLOURS.skin, say: { en: 'This is our skin. We feel with our skin. The teddy is soft!', hi: 'यह हमारी त्वचा है। त्वचा से हम छूकर महसूस करते हैं। टेडी मुलायम है!' } },
];
const BYE = { act: 'all', length: 9000, say: { en: 'Eyes, ears, nose, tongue and skin. These are our five senses!', hi: 'आँखें, कान, नाक, जीभ और त्वचा। ये हैं हमारी पाँच इंद्रियाँ!' } };

/** How long a step stays up, in milliseconds; a step is never shorter than it was. */
const LENGTH = 8500;

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the five senses lesson is taught on: one warm cream all round, overhead and underfoot, and nothing in it. ' +
    'The lesson stands a child in the middle and, one at a time, the thing each sense is for on a stool beside it. ' +
    'Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/fivesenses.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Low: the shiny faces of the names take the sky, and a bright sky washes their colour out.' },
  sun: {
    position: '-7 6.5 5.5', color: '#fff4e2', intensity: 1.9,
    _comment: 'Well to the watching child\'s left: the face is in the light and has a round shape to it, and the shine of the sun is not on the letters of the lesson\'s name over the head.',
  },
  light: { sky: '#fffaf0', ground: '#f1d7b4', intensity: 0.75 },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: '0 0 -1.5', contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within a couple of metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    // No shadow on the floor: the caption bar hides the floor near by, and a shadow thrown far back shows over the bar as a brown blot.
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#9a6a3a', strength: 0 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the things -- */

const WOOD = { color: '#d9a15e', trim: '#b98148' };
const stool = { id: 'stool', build: 'senseprop', position: at(STOOL.x, 0, STOOL.z), contact: false, params: { kind: 'stool', height: STOOL.top, width: STOOL.width, ...WOOD } };

/** The sunflower in its pot, and the butterfly that leaves it, flutters by the child's eyes and comes back to settle. */
const FLOWER = { x: STOOL.x + 0.02, z: STOOL.z, scale: 0.82, lift: 0.39, turn: 158 };
function eyesThings() {
  const { x, z } = FLOWER;
  const pot = { id: 'pot', build: 'senseprop', position: at(x, TOP, z), contact: false, arrive: 'pop', params: { kind: 'pot', height: 0.2, color: '#e07a45', trim: '#c25f30' } };
  // The flower comes up through its pot: its lowest leaves are just over the rim, and its face is beside the child's.
  const sunflower = { id: 'sunflower', model: need('realsunflower'), position: at(x, FLOWER.lift, z), rotation: at(0, FLOWER.turn, 0), scale: at(FLOWER.scale, FLOWER.scale, FLOWER.scale), contact: false, arrive: 'pop' };
  // The middle of the sunflower's face, just in front of it: set by eye.
  const face = [round(x - 0.02), 1.5, round(z + 0.16)];
  const by = (dx, dy, dz) => [round(face[0] + dx), round(face[1] + dy), round(face[2] + dz)];
  const butterfly = {
    id: 'butterfly', model: need('realbutterfly2'), scale: '1.5 1.5 1.5', contact: false,
    position: at(...face),
    perform: {
      moves: { fly: { clip: 'metarig|2', speed: 1.1 } },
      play: [{ t: 0, move: 'fly' }],
      bob: { high: 0.03, every: 0.6 },
      path: [
        { t: 0, at: face, yaw: 0, pitch: 70, stop: true },
        { t: 2.4, at: face, yaw: 0, pitch: 70, stop: true },
        { t: 3.3, at: by(-0.16, 0.11, 0.1), pitch: 30 },
        { t: 4.3, at: by(-0.3, 0.08, 0.2), pitch: 30 },
        { t: 5.2, at: by(-0.24, -0.04, 0.24), pitch: 30 },
        { t: 6.1, at: by(-0.12, 0.1, 0.14), pitch: 30 },
        { t: 7.1, at: face, yaw: 0, pitch: 70, stop: true },
        { t: 9.4, at: face, yaw: 0, pitch: 70, stop: true },
        { t: 10.4, at: by(-0.2, 0.11, 0.16), pitch: 30 },
        { t: 11.4, at: by(-0.26, -0.02, 0.2), pitch: 30 },
        { t: 12.6, at: face, yaw: 0, pitch: 70, stop: true },
      ],
      loop: [7.1, 12.6],
    },
  };
  return [pot, sunflower, butterfly];
}

/** The perch and the sparrow on it: it faces the child, hops along the bar, and sings once the voice has said "Listen". */
const PERCH = { x: STOOL.x, z: STOOL.z, height: 0.4 };
const BAR = round(TOP + PERCH.height * 1.02);
/** The way the sparrow faces: at the child, and a little towards whoever is watching. */
const BIRD_FACES = -150;
function earsThings() {
  const { x, z, height } = PERCH;
  const perch = { id: 'perch', build: 'senseprop', position: at(x, TOP, z), contact: false, arrive: 'pop', params: { kind: 'perch', height, color: '#c9925a', trim: '#a06f3d' } };
  const stand = [x, BAR, z];
  const hop = (dx) => [round(x + dx), BAR, z];
  const f = BIRD_FACES;
  const sparrow = {
    id: 'sparrow', model: need('realsparrow2'), scale: '1.8 1.8 1.8', contact: false, sound: 'sparrow.mp3',
    position: at(...stand), rotation: at(0, f, 0),
    perform: {
      path: [
        { t: 0, at: stand, yaw: f, stop: true },
        { t: 1.2, at: stand, yaw: f, stop: true, arc: 0.05 },
        { t: 1.45, at: hop(0.08), yaw: f + 25, stop: true },
        { t: 2.6, at: hop(0.08), yaw: f - 15, stop: true },
        { t: 3.4, at: hop(0.08), yaw: f - 15, stop: true, arc: 0.05 },
        { t: 3.65, at: stand, yaw: f, stop: true },
        { t: 4.4, at: stand, yaw: f, pitch: -14, stop: true },
        { t: 6.2, at: stand, yaw: f, pitch: -14, stop: true },
        { t: 6.6, at: stand, yaw: f, stop: true },
        { t: 9, at: stand, yaw: f, stop: true },
      ],
      loop: [0, 9],
      calls: 4.6,
    },
  };
  return [perch, sparrow];
}

/** The rose in its vase, on the near side of the stool: the stem goes down into the vase, and the flower is level with the child's nose. */
const ROSE = { x: STOOL.x, z: STOOL.z + 0.02, scale: 1.5, bloom: 1.29 };
function noseThings() {
  const { x, z } = ROSE;
  const tall = library.realrose.height * ROSE.scale;
  return [
    { id: 'vase', build: 'senseprop', position: at(x, TOP, z), contact: false, arrive: 'pop', params: { kind: 'vase', height: 0.26, color: '#6fb7e8', trim: '#ffffff' } },
    { id: 'rose', model: need('realrose'), position: at(x, ROSE.bloom + 0.04 - tall, z), rotation: '0 20 0', scale: at(ROSE.scale, ROSE.scale, ROSE.scale), contact: false, arrive: 'pop' },
  ];
}

/** The mango on the stool. The slice that comes up from it to the tongue is drawn by senseshow.js. */
const MANGO = { x: STOOL.x - 0.03, z: STOOL.z + 0.02, scale: 3.1 };
function tongueThings() {
  return [{ id: 'mango', model: need('realmango'), position: at(MANGO.x, TOP, MANGO.z), rotation: '0 -30 0', scale: at(MANGO.scale, MANGO.scale, MANGO.scale), contact: false, arrive: 'pop' }];
}

/** The teddy: it sits on the stool, then hops up and is held against the child's cheek, and nuzzles. */
const cheek = onKid(PARTS.skin[1]);
const TEDDY = { scale: 1.5, sits: [STOOL.x, TOP, STOOL.z + 0.02], held: [round(cheek[0] + 0.24), round(cheek[1] - 0.35), cheek[2]] };
/**
 * Where the two hands go on the teddy, in the child's own metres (see `arms`
 * in senseshow.js): the near arm goes round behind it, the other crosses the
 * chest and its hand strokes the tummy.
 */
const HUG = {
  from: 2.9, to: 3.7,
  near: { hand: [0.275, 0.755, 0.05], elbow: [0.28, 0.45, 0] },
  far: { hand: [0.105, 0.75, 0.215], elbow: [-0.1, 0.5, 0.14] },
};
function skinThings() {
  const { sits, held } = TEDDY;
  const rub = (dx, roll) => ({ at: [round(held[0] + dx), held[1], held[2]], yaw: -18, roll, stop: true });
  return [{
    id: 'teddy', model: need('realteddy'), position: at(...sits), rotation: '0 -20 0', scale: at(TEDDY.scale, TEDDY.scale, TEDDY.scale), contact: false,
    perform: {
      path: [
        { t: 0, at: sits, yaw: -20, stop: true },
        { t: 2.5, at: sits, yaw: -20, stop: true, arc: 0.2 },
        { t: 3.4, ...rub(0, 12) },
        { t: 4.1, ...rub(-0.015, 16) },
        { t: 4.8, ...rub(0.008, 10) },
        { t: 5.5, ...rub(-0.015, 16) },
        { t: 6.2, ...rub(0.008, 10) },
      ],
      loop: [3.4, 6.2],
      exact: true,
    },
  }];
}

/**
 * The last step: the five things on five round plates in an arc round the
 * child's head, in the order they are said, left to right. The plates are
 * as far from one another as from the head, and none is more than a glance
 * away: the top one is 20 degrees up at its middle.
 */
const ARC = { z: -1.04, size: 0.215 };
/** How much bigger the things are than they were on plates of 0.15. */
const GROWN = ARC.size / 0.15;
const SLOTS = [[-0.76, 0.93], [-0.56, 1.44], [0, 1.7], [0.56, 1.44], [0.76, 0.93]];
/** Soft, and none like the thing on it: the orange butterfly on sky, the brown bird on lilac, the red rose on mint, the yellow mango on pink, the brown teddy on butter. */
const PLATE_COLOURS = ['#bfe3ff', '#e2d2ff', '#c9f0d8', '#ffd0dd', '#ffe49c'];
/** When each part is said in the last step, in seconds: found from the pauses in the four voices. */
const TURNS = [0.35, 1.15, 1.9, 2.7, 3.5];
function allThings() {
  const front = ARC.z + 0.07;
  const [eyes, ears, nose, tongue, skin] = SLOTS;
  const grown = (v) => { const k = round(v * GROWN); return at(k, k, k); };
  /** A little hop as its part is said. */
  const hops = (i, place, more = {}) => ({
    path: [
      { t: 0, at: place, stop: true, ...more },
      { t: TURNS[i], at: place, stop: true, arc: 0.05, ...more },
      { t: TURNS[i] + 0.4, at: place, stop: true, ...more },
    ],
    exact: true,
  });
  // Each is set by eye in the middle of its plate: a model's own middle is not always where it stands.
  // None throws a shadow: there is nothing behind a plate for one to fall on.
  const fly = [round(eyes[0] + 0.08 * GROWN), round(eyes[1] + 0.02 * GROWN), front];
  const bird = [ears[0], round(ears[1] - 0.085 * GROWN), front];
  const flower = [round(nose[0] + 0.005 * GROWN), round(nose[1] - 0.165 * GROWN), front];
  const fruit = [round(tongue[0] - 0.012 * GROWN), round(tongue[1] - 0.058 * GROWN), front];
  const bear = [round(skin[0] - 0.035 * GROWN), round(skin[1] - 0.072 * GROWN), front];
  return [
    {
      id: 'butterflyAll', castShadow: false, model: need('realbutterfly2'), scale: grown(0.92), contact: false, position: at(...fly),
      perform: { moves: { fly: { clip: 'metarig|2', speed: 0.9 } }, play: [{ t: 0, move: 'fly' }], path: [{ t: 0, at: fly, yaw: 0, pitch: 60, stop: true }, { t: 9, at: fly, yaw: 0, pitch: 60, stop: true }], bob: { high: 0.012, every: 1.1 } },
    },
    { id: 'sparrowAll', castShadow: false, model: need('realsparrow2'), scale: grown(1.05), contact: false, position: at(...bird), rotation: '0 -30 0', perform: hops(1, bird, { yaw: -30 }) },
    { id: 'roseAll', castShadow: false, model: need('realrose'), scale: grown(0.52), contact: false, position: at(...flower), rotation: '0 20 0', perform: hops(2, flower, { yaw: 20 }) },
    { id: 'mangoAll', castShadow: false, model: need('realmango'), scale: grown(1.7), contact: false, position: at(...fruit), rotation: '0 -30 0', perform: hops(3, fruit, { yaw: -30 }) },
    { id: 'teddyAll', castShadow: false, model: need('realteddy'), scale: grown(0.68), contact: false, position: at(...bear), rotation: '0 -10 0', perform: hops(4, bear, { yaw: -10 }) },
  ];
}

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const titleSign = signs(font, WHERE_TITLE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);

const things = { butterfly: eyesThings(), sparrow: earsThings(), rose: noseThings(), mango: tongueThings(), teddy: skinThings() };
const all = allThings();

const acts = [HELLO, ...SENSES, BYE].map((step) => step.act).join(' ');

/** Everything senseshow.js needs to know about where things are. */
const plan = {
  child: { at: KID.at, scale: KID.scale },
  poses: POSES,
  parts: PARTS,
  glow: GLOW,
  twinkles: TWINKLES,
  twinkle: 0.026,
  tongue: { wide: 0.023, long: 0.046 },
  from: {
    eyes: { id: 'butterfly', add: [0, 0.02, 0.02] },
    ears: { id: 'sparrow', add: [-0.19, 0.22, 0.08] },
    nose: [round(ROSE.x - 0.05), ROSE.bloom, round(ROSE.z + 0.06)],
  },
  slice: { from: [MANGO.x, round(TOP + 0.2), MANGO.z], size: 0.053 },
  yum: 0.33,
  hug: HUG,
  hearts: [round(cheek[0] + 0.27), round(cheek[1] + 0.2), round(cheek[2] + 0.04)],
  plates: SLOTS.map(([x, y], i) => ({ at: [x, y, ARC.z], color: PLATE_COLOURS[i], size: ARC.size })),
  turns: TURNS,
};

const child = { id: 'child', model: need(KID.model), position: at(...KID.at), scale: at(KID.scale, KID.scale, KID.scale), contact: false };
const show = { id: 'show', build: 'senseshow', position: '0 0 0', contact: false, castShadow: false, params: { acts, child: child.id, plan: JSON.stringify(plan), ...(process.env.DOTS ? { dots: true } : {}) } };

const objects = [child, show, stool];
const keep = (list) => { for (const one of list) if (!objects.some((o) => o.id === one.id)) objects.push(one); return list.map((one) => one.id); };
const { steps, add: step } = stepsFor(LESSON, tables, old);
const always = [child.id, show.id];

const title = keep(titleSign(HELLO.key, HELLO.word, HELLO.hindi, HELLO.color));

step(HELLO.say, HELLO.length, { show: [...always, ...title] });
for (const sense of SENSES) {
  const name = sign(sense.key, sense.word, sense.hindi, sense.color);
  // Turned to face whoever is watching: letters seen from the side show their thickness and smear.
  for (const one of name) one.rotation = at(0, TURN, 0);
  step(sense.say, LENGTH, { show: [...always, stool.id, ...keep(name), ...keep(things[sense.thing])] });
}
step(BYE.say, BYE.length, { show: [...always, ...keep(all)] });

// The Hindi name is written straight onto the page, in the colour of its English name: the page is its card.
// A card of any pale colour is lit to a grey on this page, and a grey slip under a bright word is a smudge.
const inkOf = Object.fromEntries([HELLO, ...SENSES].map((one) => [`hindi${one.key}`, one.color]));
for (const o of objects) if (o.build === 'glyph') Object.assign(o.params, { bare: true, ink: inkOf[o.id] });
// Shallow letters: on a name this small and this near, letters as deep as they are tall read as a row of slabs.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.03, Math.round(o.params.height * 22) / 100));
// And still: a name that bobs beside a face is a name the child stops reading, and it dips into the card under it.
for (const o of objects) if (o.build === 'letter3d') o.params.float = false;
// And with no soft light behind them: on a page this pale it is a smudge round the word.
for (const o of objects) if (o.build === 'letter3d') o.params.halo = 0;

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The five senses, shown by a smiling cartoon child on a plain warm page, head and shoulders, one sense at a time, each with the one thing being sensed on a round stool beside it. ' +
    '"Hello kids!" under FIVE SENSES: the child pops up, and stars go over the five parts in turn. ' +
    'EYES: the eyes are lit; a butterfly leaves its sunflower and flutters by, the child turns to watch, and sparkles go from the butterfly to the eyes. ' +
    'EARS: the ears are lit; the sparrow on its perch sings once the voice has said "Listen", the child turns an ear to it, and notes go from the bird into the ear. ' +
    'NOSE: the nose is lit; the child leans to the rose in its vase and waves of scent go to the nose. ' +
    'TONGUE: the tongue comes out and wags; a piece comes up from the mango and lands on it, in they go, a chew, and the tongue licks the lips. ' +
    'SKIN: the cheeks are lit; the teddy hops up and is held against the cheek, the child puts both arms round it, strokes it and tips its head onto it, and hearts rise. ' +
    'Nothing is drawn round a part (no ring, no arrow): it is lit, the rest of the child is dimmed a little, and small stars twinkle about it. ' +
    'The name of the part stands on the left, level with the face, with its Hindi under it in the same colour, straight on the page. ' +
    'The last step sets the five things on five round plates in an arc round the child, and each plate swells and its part is lit as it is said. ' +
    'Covers the sheet\'s LKG EVS "Five senses" and UKG EVS "Our sense organs". ' +
    `What is shown on each step is \`acts\` ("${acts}"), played by app/src/builders/senseshow.js. Words, layout and the place all come from tools/build/fivesenses.js: change them there.`,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
