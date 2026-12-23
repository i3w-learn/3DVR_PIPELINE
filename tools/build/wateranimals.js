#!/usr/bin/env node
/**
 * Lay the water animals lesson out in a clear, bright sea, and write that sea.
 *
 *   node tools/build/wateranimals.js     rewrites app/lessons/eng-nur-water-animals.json
 *                                        and app/stages/clearsea.json
 *
 * The child is under the water, and the water is one page of soft aqua,
 * paler overhead where a few shafts of light come down. Close in front of
 * them is one low mound of sand with three bright corals, some sea-weed that
 * sways, a shell and a thread of bubbles. Nothing else: the animal being
 * named has the picture to itself, a little over two metres away and as big
 * as a picture in a book, and all ten are made by the one hand
 * (app/src/builders/seatoys.js): round and kind, with big eyes that blink.
 *
 * Each animal DOES what the voice says about it, and what it needs to do it
 * with is there:
 *
 *   the fish swims in the water      it swims one round of the water with three small fish after it, blowing bubbles
 *   the turtle's hard shell          it tips its patterned back to the child, the shell twinkles, and it draws its head and flippers into it
 *   the dolphin is very clever       it balances a ball on its nose, tosses it three times and catches it, and turns right round with it
 *   the whale is the biggest of all  it fills the view, and the fish the child has met comes and is tiny beside its mouth
 *   the octopus has eight arms       its arms hang in a fan facing the child; each swings out in turn and a number, 1 to 8, comes up at its tip
 *   the crab walks sideways          it faces the child and scuttles along the sand to the right, back to the left, and again
 *   the starfish looks like a star   a thought comes up beside it with a golden star in it, held the same way; both twinkle
 *   the seahorse, a little horse     a thought comes up with a little toy horse trotting in it; the seahorse nods as the horse does
 *   the shark has sharp teeth        it turns to the child and opens its mouth wide: two rows of white teeth, which twinkle; then it shuts it and smiles
 *   the jellyfish, an umbrella       a thought comes up with an umbrella that opens and shuts in time with the jellyfish's bell
 *
 * and when the jellyfish has been named, the other nine come back round it:
 * the lesson's eleven recorded steps leave no room for a goodbye of its own.
 *
 * Every name is in letters of one height, in one place: upper right, with
 * its Hindi on a card under it. No ring, no arrow: light and the animal's
 * own movement point at what is spoken of.
 *
 * The lesson was on the floor of a sea as good as a photograph
 * (app/stages/seabed.json, which is left as it was): rippled sand, boulders,
 * a wreck's chest, dark weed, and ten animals from ten downloads, small and
 * far off, some of them dark and one with its teeth bared.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Marathi
 * and Odia come from raw/translations/, as they do for every lesson. A clip is
 * named after its step (eng-nur-water-animals-s07.mp3), so adding or moving a
 * step means recording again from that step on. Not a word is changed here
 * from the lesson as it was recorded, and no step is shorter.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { MOUND, PULSE, octoTip, sandY } from '../../app/src/builders/sea-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'eng-nur-water-animals';
const STAGE = 'clearsea';

const font = await loadFont();
const tables = await loadTables();

const round = (v, places = 3) => Number(v.toFixed(places));

/* ------------------------------------------------------- the place -- */

/** The colour of the water all round, and the paler colour it is overhead. The card a Hindi name is written on. */
const WATER = '#6fcfe6';
const SURFACE = '#d3f6f6';
const CARD = '#fff3ae';
/** Where the child's eyes are. */
const EYE = [0, 1.25, 0.2];

const stage = {
  id: STAGE,
  _comment:
    'The place of the water animals lesson: the child is under the water of a clear, bright sea, which is one page of soft aqua, paler overhead, with a few shafts of light coming down (`seapage`). ' +
    'Close in front of them is one low mound of sand (`seamound`): three bright corals at its two ends, sea-weed that sways, a shell and a thread of bubbles. ' +
    'The water over the middle of the mound is empty: the animal being named swims there, a little over two metres from the child, and its name stands upper right. ' +
    'The lesson was once on the floor of a sea as good as a photograph (seabed.json), where rippled sand, boulders, a chest and dark weed took the picture and the animal was small and far off. ' +
    'Drawn by app/src/builders/seatoys.js. WRITTEN BY tools/build/wateranimals.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5 },
  sun: {
    position: '-4.5 10 7', color: '#fffbea', intensity: 1.0,
    _comment: 'From above, to the child\'s left and a little behind them: the side of the animal the child sees is in the light, and its shadow falls on the sand under it.',
  },
  light: { sky: '#ffffff', ground: '#d6f3f2', intensity: 0.58, _comment: 'Plenty of soft light from all round, as there is in shallow water over pale sand: an animal\'s underside is never dark.' },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: at(0, 0, MOUND.z + 0.4), contact: 0.3, contactLift: 0.012, _comment: 'Everything is within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(...EYE), facing: 0 },
  props: [
    {
      build: 'seapage', position: '0 0 0', contact: false, castShadow: false,
      _comment: 'The water: one colour all round and underfoot, paler overhead. Five wide, soft shafts of light lean down through it, far behind everything.',
      params: { color: WATER, top: SURFACE, rays: 5, strength: 0.36 },
    },
    {
      build: 'seamound', position: at(MOUND.x, 0, MOUND.z), contact: false, castShadow: false,
      _comment: 'The mound of sand. Its top is well under the child\'s eyes and close; the crab walks on it and the others swim over it. Corals and weed stand at its two ends and its back, none in the middle.',
      params: { bubblesX: 2.15, bubblesZ: 0.45 },
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------- the names -- */

/**
 * A name: the word in solid letters, and its Hindi on a card under it.
 *
 * Every name has letters of the one height, the height at which the longest
 * of them (JELLYFISH) fits, and stands in the one place: upper right, its
 * top no higher than a child looks without tipping their head back. A name
 * whose size and place change from step to step has to be found again each
 * time. The letters drop a hand's width into place and then stand still.
 */
const NAME = { x: 1.12, z: -2.9, foot: 1.93, card: 0.27, lift: 0.08, widest: 2.3 };
const LETTER = letterHeight(font, 'JELLYFISH', 1, NAME.widest);
const word = (id, text, color, y, x = NAME.x) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: text, height: LETTER, depth: round(LETTER * 0.3, 2), drop: 0.4, color, float: false, shadow: false, spacing: SPACING },
  position: at(x, y, NAME.z),
});
const card = (id, hindi, foot) => ({
  id, build: 'glyph', contact: false, castShadow: false,
  params: { char: hindi, height: NAME.card, card: CARD },
  position: at(NAME.x, foot, NAME.z),
  arrive: 'pop',
});
const sign = (key, text, hindi, color) => [word(`word${key}`, text, color, NAME.foot + NAME.card + NAME.lift), card(`hindi${key}`, hindi, NAME.foot)];

/** The colour of each name: the colour of its animal, deep enough to read on the water. */
const INK = {
  hello: '#f2600f', fish: '#f2600f', turtle: '#2a9a44', dolphin: '#2f6fd6', whale: '#2b5cc4', octopus: '#9440d8',
  crab: '#e23a26', starfish: '#f0502e', seahorse: '#ee8500', shark: '#3d6cb4', jellyfish: '#e6408f',
};

/* ----------------------------------------------------- the animals -- */

let made = 0;
/**
 * One animal of the lesson, doing its part. `size` is how long it is, in
 * metres. Where it goes is its `part` (behaviours/perform.js); what its own
 * body does (a jaw, arms, a ball) is in `params` (builders/seatoys.js).
 */
function toy(id, kind, size, part, params = {}) {
  made += 1;
  return {
    id, build: 'seatoy', contact: false,
    params: { kind, size, seed: made, ...params },
    position: at(...part.path[0].at),
    perform: part,
  };
}

/** Round and round a small ring in the water: a swimmer that keeps its place and never quite stops. `turned` is how it is held. */
function hang([x, y, z], ring, seconds, turned, from = 0) {
  const points = [];
  for (let i = 0; i <= 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    points.push({ t: round(from + (seconds * i) / 8, 2), at: [round(x + Math.cos(a) * ring), round(y + Math.sin(a) * ring), round(z)], ...turned });
  }
  return points;
}
/** How far a thing at `place` must turn to look straight at the child, in degrees. */
const toChild = ([x, , z]) => round((Math.atan2(EYE[0] - x, EYE[2] - z) * 180) / Math.PI, 1);
const still = (place, turned, till = 9) => [{ t: 0, at: place, ...turned, stop: true }, { t: till, at: place, ...turned, stop: true }];

/** The place in front of the child where a swimmer stops to be named. */
const SHOW = [-0.2, 1.12, -2.0];
/** Where the thought of an animal that looks like something comes up: to its right, under its name. */
const THINK = { at: [0.66, 1.1, -2.0], size: 0.95, from: 2.1 };
const thought = (id, kind, till = -1) => ({
  id, build: 'seathought', contact: false, castShadow: false,
  params: { kind, size: THINK.size, from: THINK.from, till, side: -1 },
  position: at(...THINK.at),
});
/** A place on the sand, `x` across and at `z`; `up` over it. */
const onSand = (x, z, up = 0) => [round(x), round(sandY(x, z) + up), round(z)];

/* ---- the fish: one round of the water, with three small fish after it ---- */

const FISH_LONG = 1.3;
const ROUND = [
  { t: 2.9, at: [0.7, 1.18, -2.3] },
  { t: 3.6, at: [0.8, 1.34, -2.95] },
  { t: 4.4, at: [-0.25, 1.46, -3.2] },
  { t: 5.2, at: [-1.2, 1.32, -2.8] },
  { t: 5.9, at: [-0.95, 1.16, -2.25] },
];
const fish = toy('fish', 'fish', FISH_LONG, {
  bank: 0.35, climb: 0.4,
  path: [
    { t: 0, at: [-1.15, 1.22, -2.3], yaw: 80 },
    { t: 1.3, at: SHOW, yaw: 70, stop: true },
    { t: 2.1, at: SHOW, yaw: 70, stop: true },
    ...ROUND,
    { t: 6.6, at: SHOW, yaw: 70, stop: true },
    { t: 7.6, at: [SHOW[0], SHOW[1] + 0.05, SHOW[2]], yaw: 67, stop: true },
    { t: 8.6, at: SHOW, yaw: 70, stop: true },
  ],
  loop: [6.6, 8.6],
  // Its bubbles trail back from it as they rise, clear of its name.
}, { puffs: '1.4:3 6.9:4', drift: -0.3 });
/** A small fish that goes the same round a little later, and waits behind the big one. */
function follower(id, coat, size, late, off, rest) {
  const lift = (p) => p.map((v, k) => round(v + off[k]));
  const back = round(5.9 + late + 0.75, 2);
  return toy(id, 'fish', size, {
    bank: 0.35, climb: 0.4,
    path: [
      { t: 0, at: [round(rest[0] - 0.75 - late * 0.3), rest[1], round(rest[2] - 0.2)], yaw: 82 },
      { t: round(1.5 + late * 0.4, 2), at: rest, yaw: 74, stop: true },
      { t: round(2.1 + late, 2), at: rest, yaw: 74, stop: true },
      ...ROUND.map((p) => ({ t: round(p.t + late, 2), at: lift(p.at) })),
      { t: back, at: rest, yaw: 74, stop: true },
      { t: round(back + 1, 2), at: [rest[0], round(rest[1] + 0.04), rest[2]], yaw: 72, stop: true },
      { t: round(back + 2, 2), at: rest, yaw: 74, stop: true },
    ],
    loop: [back, round(back + 2, 2)],
  }, { coat });
}
const shoal = [
  follower('fishYellow', 'yellow', 0.5, 0.45, [0, 0.16, -0.2], [-1.2, 1.34, -2.25]),
  follower('fishBlue', 'blue', 0.42, 0.8, [0, -0.12, -0.1], [-1.4, 1.08, -2.15]),
  follower('fishPink', 'pink', 0.36, 1.15, [0, 0.08, -0.35], [-1.68, 1.3, -2.45]),
];

/* ---- the turtle: it tips its patterned back to the child, and draws its head and flippers into its shell ---- */

const TURTLE_LONG = 1.55;
const TURTLE_AT = [-0.25, 1.2, -2.0];
/** Its back to the child: that is when the voice speaks of its shell. */
const BACK = { yaw: 90, roll: 64 };
const turtle = toy('turtle', 'turtle', TURTLE_LONG, {
  exact: true,
  path: [
    { t: 0, at: [-1.1, 1.26, -2.3], yaw: 80, roll: 0 },
    { t: 1.4, at: TURTLE_AT, yaw: 74, roll: 0, stop: true },
    { t: 2, at: TURTLE_AT, yaw: 74, roll: 0, stop: true },
    { t: 2.8, at: TURTLE_AT, ...BACK, stop: true },
    { t: 5.4, at: TURTLE_AT, ...BACK, stop: true },
    { t: 6.3, at: TURTLE_AT, yaw: 62, roll: 12, stop: true },
    { t: 7.4, at: [TURTLE_AT[0], TURTLE_AT[1] + 0.06, TURTLE_AT[2]], yaw: 60, roll: 12, stop: true },
    { t: 8.5, at: TURTLE_AT, yaw: 62, roll: 12, stop: true },
  ],
  loop: [6.3, 8.5],
}, { tucks: '3.5:1.4', shine: '2.9:5.2', idle: 4 });

/* ---- the dolphin: a ball on its nose, tossed and caught three times, and a turn right round with it ---- */

const DOLPHIN_LONG = 1.7;
const DOLPHIN_AT = [-1.02, 1.1, -2.0];
/** Nose up, like a dolphin standing in the water at a show, and turned a little to the child. */
const UP = { yaw: 62, pitch: -30 };
const dolphin = toy('dolphin', 'dolphin', DOLPHIN_LONG, {
  exact: true,
  path: [
    { t: 0, at: [-1.5, 1.04, -2.3], yaw: 80, pitch: -14 },
    { t: 1.3, at: DOLPHIN_AT, ...UP, stop: true },
    { t: 6.6, at: DOLPHIN_AT, ...UP, stop: true },
    { t: 7.1, at: DOLPHIN_AT, yaw: 62, pitch: -20, stop: true },
    { t: 7.6, at: DOLPHIN_AT, ...UP, stop: true },
    { t: 8.6, at: DOLPHIN_AT, ...UP, stop: true },
  ],
  bob: { high: 0.025, every: 1.7 },
}, { ball: true, tosses: '2.1 3 3.9', toss: 0.13, spins: '5.2:1.2', idle: 6 });

/* ---- the whale: it fills the view, and the fish the child has met is tiny beside it ---- */

const WHALE_LONG = 3.4;
const WHALE_AT = [-0.45, 1.25, -2.45];
const whale = toy('whale', 'whale', WHALE_LONG, {
  exact: true,
  path: [
    { t: 0, at: [-1.15, 1.28, -2.5], yaw: 84 },
    { t: 2.2, at: WHALE_AT, yaw: 80, stop: true },
    { t: 9, at: WHALE_AT, yaw: 80, stop: true },
  ],
  bob: { high: 0.03, every: 3.4 },
  // The air it blows leans back a little as it rises, clear of its name.
}, { puffs: '2.7:6 5.6:6', drift: -0.12, idle: 3, gain: 30 });
/** The fish of the second step, as big as it was then to the whale: it comes along under the whale's chin and stops by its mouth, looking up. */
const SMALL_AT = [1.06, 0.94, -1.8];
const smallFish = toy('whaleFish', 'fish', 0.46, {
  exact: true,
  path: [
    { t: 0, at: [-0.2, 0.9, -1.8], yaw: 84 },
    { t: 3, at: SMALL_AT, yaw: 60, pitch: -10, stop: true },
    { t: 4.2, at: [SMALL_AT[0], SMALL_AT[1] + 0.04, SMALL_AT[2]], yaw: 56, pitch: -12, stop: true },
    { t: 5.4, at: SMALL_AT, yaw: 60, pitch: -10, stop: true },
  ],
  loop: [3, 5.4],
}, { puffs: '3.4:2' });

/* ---- the octopus: eight arms in a fan, each swinging out as it is counted, with its number at its tip ---- */

const OCTOPUS_TALL = 1.3;
/** The foot of its head. It stays quite still while its arms are counted: the numbers stand where the tips are. */
const OCTOPUS_AT = [-0.55, 1.38, -2.1];
/** The second each arm is counted: all eight inside the three seconds the voice takes to say so. */
const COUNTED = [2, 2.4, 2.8, 3.2, 3.6, 4, 4.4, 4.8];
const octopus = toy('octopus', 'octopus', OCTOPUS_TALL, {
  exact: true,
  path: [
    { t: 0, at: [OCTOPUS_AT[0] - 0.2, OCTOPUS_AT[1] + 0.16, OCTOPUS_AT[2] - 0.1], yaw: 0, stop: true },
    { t: 1.2, at: OCTOPUS_AT, yaw: 0, stop: true },
    { t: 9, at: OCTOPUS_AT, yaw: 0, stop: true },
  ],
}, { counts: COUNTED.join(' ') });
const OCTOPUS_SCALE = OCTOPUS_TALL / 1.12;
const NUMBER = { height: 0.15, beyond: 0.115, color: '#ff7a1a' };
const numbers = COUNTED.map((second, i) => {
  const [x, y] = octoTip(i, NUMBER.beyond);
  const place = [round(OCTOPUS_AT[0] + x * OCTOPUS_SCALE), round(OCTOPUS_AT[1] + (0.03 + y) * OCTOPUS_SCALE - NUMBER.height / 2), round(OCTOPUS_AT[2] + 0.1)];
  return {
    id: `count${i + 1}`, build: 'letter3d', contact: false, castShadow: false,
    params: { char: String(i + 1), height: NUMBER.height, depth: 0.045, drop: 0, color: NUMBER.color, float: false, shadow: false },
    position: at(...place),
    perform: {
      exact: true,
      path: [
        { t: 0, at: place, size: 0.001, stop: true },
        { t: round(second + 0.12, 2), at: place, size: 0.001, stop: true },
        { t: round(second + 0.3, 2), at: place, size: 1.25, stop: true },
        { t: round(second + 0.45, 2), at: place, size: 1, stop: true },
        { t: 9, at: place, size: 1, stop: true },
      ],
    },
  };
});

/* ---- the crab: it faces the child and walks along the sand, sideways ---- */

const CRAB_WIDE = 1.7;
const CRAB_Z = -1.9;
/** Its feet on the sand at each place it is `x` across, the least bit sunk in. */
const crabAt = (x) => onSand(x, CRAB_Z, -0.015);
/** From one place across to another, by way of the places between: the sand is a heap, and its feet follow it. */
function scuttle(from, to, starts, ends, turned) {
  const points = [];
  const n = Math.max(2, Math.round(Math.abs(to - from) / 0.3));
  for (let i = 0; i <= n; i += 1) {
    const point = { t: round(starts + ((ends - starts) * i) / n, 2), at: crabAt(from + ((to - from) * i) / n), ...turned };
    if (i === 0 || i === n) point.stop = true;
    points.push(point);
  }
  return points;
}
const FACING = { yaw: 0 };
const crab = toy('crab', 'crab', CRAB_WIDE, {
  exact: true,
  path: [
    { t: 0, at: crabAt(-0.55), ...FACING, stop: true },
    ...scuttle(-0.55, 0.45, 2, 3.4, FACING),
    ...scuttle(0.45, -0.65, 3.7, 5.3, FACING),
    ...scuttle(-0.65, -0.15, 5.6, 6.4, FACING),
    { t: 9, at: crabAt(-0.15), ...FACING, stop: true },
  ],
}, { waves: '0.3:1.3 6.8:1.5', stride: 0.2 });

/* ---- the starfish: a golden star comes up in a thought beside it ---- */

const STARFISH_WIDE = 1.25;
const STARFISH_AT = [-0.75, 1.14, -2.0];
const STAR_FACE = { yaw: toChild(STARFISH_AT), pitch: -5 };
const starfish = toy('starfish', 'starfish', STARFISH_WIDE, {
  exact: true,
  path: [
    { t: 0, at: [STARFISH_AT[0], STARFISH_AT[1] + 0.14, STARFISH_AT[2]], ...STAR_FACE, roll: -6, stop: true },
    { t: 1, at: STARFISH_AT, ...STAR_FACE, roll: 0, stop: true },
    { t: 9, at: STARFISH_AT, ...STAR_FACE, roll: 0, stop: true },
  ],
}, { waves: '0.3:1.3 6.4:1.6', shine: '2.5:5.6' });
const starThought = thought('starThought', 'star');

/* ---- the seahorse: a little toy horse trots in a thought beside it ---- */

const SEAHORSE_TALL = 1.5;
const SEAHORSE_AT = [-0.7, 1.24, -2.0];
const UPRIGHT = { yaw: 68 };
const seahorse = toy('seahorse', 'seahorse', SEAHORSE_TALL, {
  exact: true,
  path: [
    { t: 0, at: [SEAHORSE_AT[0] - 0.45, SEAHORSE_AT[1] + 0.05, SEAHORSE_AT[2] - 0.15], ...UPRIGHT, stop: true },
    { t: 1.3, at: SEAHORSE_AT, ...UPRIGHT, stop: true },
    { t: 9, at: SEAHORSE_AT, ...UPRIGHT, stop: true },
  ],
  // It rides up and down as a horse does at a trot.
  bob: { high: 0.035, every: 0.63 },
}, { waves: '2.5:2.9 6.6:1.2' });
const horseThought = thought('horseThought', 'horse');

/* ---- the shark: it turns to the child and opens its mouth: two rows of white teeth ---- */

const SHARK_LONG = 1.9;
const SHARK_AT = [-0.2, 1.14, -2.05];
/** Turned so that the child looks into its open mouth from a little to one side, its nose lifted. */
const MOUTH = { yaw: 56, pitch: -12 };
const shark = toy('shark', 'shark', SHARK_LONG, {
  exact: true,
  path: [
    { t: 0, at: [-1.0, 1.2, -2.3], yaw: 80, pitch: 0 },
    { t: 1.4, at: SHARK_AT, yaw: 66, pitch: 0, stop: true },
    { t: 1.9, at: SHARK_AT, yaw: 66, pitch: 0, stop: true },
    { t: 2.5, at: SHARK_AT, ...MOUTH, stop: true },
    { t: 5.5, at: SHARK_AT, ...MOUTH, stop: true },
    { t: 6.3, at: SHARK_AT, yaw: 64, pitch: 0, stop: true },
    { t: 9, at: SHARK_AT, yaw: 64, pitch: 0, stop: true },
  ],
  bob: { high: 0.02, every: 2.3 },
}, { bites: '2.3:3', shine: '2.9:5.1', idle: 4 });

/* ---- the jellyfish: an umbrella opens and shuts in a thought beside it; and then everybody comes back ---- */

const JELLYFISH_TALL = 1.3;
const JELLYFISH_AT = [-0.75, 1.56, -2.1];
/** The second the others begin to come back. The thought of the umbrella has gone by then. */
const BACK_AT = 5.6;
const jellyfish = toy('jellyfish', 'jellyfish', JELLYFISH_TALL, {
  exact: true,
  path: [
    { t: 0, at: [JELLYFISH_AT[0], JELLYFISH_AT[1] - 0.16, JELLYFISH_AT[2]], yaw: toChild(JELLYFISH_AT), stop: true },
    { t: 1.4, at: JELLYFISH_AT, yaw: toChild(JELLYFISH_AT), stop: true },
    { t: 9, at: JELLYFISH_AT, yaw: toChild(JELLYFISH_AT), stop: true },
  ],
}, {});
const umbrellaThought = thought('umbrellaThought', 'umbrella', BACK_AT - 0.45);

/**
 * When the jellyfish has been named, the other nine come back: each pops up
 * in its own place round it, one after another, small beside it, and stays
 * to the end. The crab and the starfish are on the sand, the whale behind.
 */
function friend(id, kind, size, place, turned, late, params = {}, bob = null) {
  const from = round(BACK_AT + late, 2);
  return toy(id, kind, size, {
    exact: true,
    path: [
      { t: 0, at: place, ...turned, size: 0.001, stop: true },
      { t: from, at: place, ...turned, size: 0.001, stop: true },
      { t: round(from + 0.4, 2), at: place, ...turned, size: 1, stop: true },
      { t: 9, at: place, ...turned, size: 1, stop: true },
    ],
    ...(bob ? { bob } : {}),
  }, params);
}
const ride = (every) => ({ high: 0.03, every });
const friends = [
  friend('byeWhale', 'whale', 1.85, [0.64, 1.59, -3.3], { yaw: -78 }, 0, { idle: 3 }, ride(3.1)),
  friend('byeDolphin', 'dolphin', 0.85, [-2.05, 1.92, -2.6], { yaw: 66, pitch: -12 }, 0.12, {}, ride(1.9)),
  friend('byeTurtle', 'turtle', 0.66, [-1.9, 1.46, -2.4], { yaw: 62, roll: 22 }, 0.24, { idle: 4 }, ride(2.3)),
  friend('byeShark', 'shark', 0.95, [2.0, 1.42, -2.9], { yaw: -70 }, 0.36, { idle: 4 }, ride(2.6)),
  friend('byeFish', 'fish', 0.52, [0.05, 1.06, -2.0], { yaw: -64 }, 0.48, {}, ride(1.5)),
  friend('byeOctopus', 'octopus', 0.6, [0.84, 1.04, -2.15], { yaw: -14 }, 0.6, { counts: '0 0 0 0 0 0 0 0' }),
  friend('byeSeahorse', 'seahorse', 0.72, [1.52, 0.9, -2.3], { yaw: -62 }, 0.72, {}, ride(1.3)),
  friend('byeCrab', 'crab', 0.85, onSand(-0.24, -1.82, -0.01), { yaw: 6 }, 0.84, { waves: `${BACK_AT + 1.3}:1.6` }),
  friend('byeStarfish', 'starfish', 0.56, onSand(0.55, -1.8, 0.25), { yaw: -14, pitch: -24 }, 0.96, { waves: `${BACK_AT + 1.4}:1.5` }),
];

/* ----------------------------------------------------- the lesson -- */

/** Each animal: its name, what is shown with it, and what the voice says of it. */
const ANIMALS = [
  { id: 'fish', word: 'FISH', hindi: 'मछली', things: [fish, ...shoal], say: { en: 'This is a fish. The fish swims in the water.', hi: 'यह मछली है। मछली पानी में तैरती है।' } },
  { id: 'turtle', word: 'TURTLE', hindi: 'कछुआ', things: [turtle], say: { en: 'This is a turtle. The turtle has a hard shell on its back.', hi: 'यह कछुआ है। कछुए की पीठ पर कड़ा खोल होता है।' } },
  { id: 'dolphin', word: 'DOLPHIN', hindi: 'डॉल्फ़िन', things: [dolphin], say: { en: 'This is a dolphin. The dolphin is very clever.', hi: 'यह डॉल्फ़िन है। डॉल्फ़िन बहुत समझदार होती है।' } },
  { id: 'whale', word: 'WHALE', hindi: 'व्हेल', things: [whale, smallFish], say: { en: 'This is a whale. The whale is the biggest animal of all.', hi: 'यह व्हेल है। व्हेल सबसे बड़ा जानवर है।' } },
  { id: 'octopus', word: 'OCTOPUS', hindi: 'ऑक्टोपस', things: [octopus, ...numbers], say: { en: 'This is an octopus. It has eight arms.', hi: 'यह ऑक्टोपस है। इसकी आठ भुजाएँ हैं।' } },
  { id: 'crab', word: 'CRAB', hindi: 'केकड़ा', things: [crab], say: { en: 'This is a crab. The crab walks sideways.', hi: 'यह केकड़ा है। केकड़ा टेढ़ा चलता है।' } },
  { id: 'starfish', word: 'STARFISH', hindi: 'तारा मछली', things: [starfish, starThought], say: { en: 'This is a starfish. It looks like a star.', hi: 'यह तारा मछली है। यह तारे जैसी दिखती है।' } },
  { id: 'seahorse', word: 'SEAHORSE', hindi: 'समुद्री घोड़ा', things: [seahorse, horseThought], say: { en: 'This is a seahorse. It looks like a little horse.', hi: 'यह समुद्री घोड़ा है। यह छोटे घोड़े जैसा दिखता है।' } },
  { id: 'shark', word: 'SHARK', hindi: 'शार्क', things: [shark], say: { en: 'This is a shark. The shark has sharp teeth.', hi: 'यह शार्क है। शार्क के दाँत नुकीले होते हैं।' } },
  { id: 'jellyfish', word: 'JELLYFISH', hindi: 'जेलीफ़िश', things: [jellyfish, umbrellaThought, ...friends], say: { en: 'This is a jellyfish. The jellyfish looks like an umbrella.', hi: 'यह जेलीफ़िश है। जेलीफ़िश छाते जैसी दिखती है।' } },
];

/* ---- hello: the title, and five of the lesson's own animals, each in its own place ---- */

const HELLO = {
  words: ['WATER', 'ANIMALS'], hindi: 'पानी के जानवर',
  say: { en: 'Hello kids! Today we will learn the names of water animals.', hi: 'नमस्ते बच्चो! आज हम पानी के जानवरों के नाम सीखेंगे।' },
};
/** The title is two words, one over the other, in the letters of every name; so its card stands a little lower than a name's. */
const TITLE_FOOT = 1.72;
const helloSign = [
  word('wordHello', HELLO.words[0], INK.hello, round(TITLE_FOOT + NAME.card + NAME.lift + LETTER + 0.09)),
  word('wordHelloTwo', HELLO.words[1], INK.hello, TITLE_FOOT + NAME.card + NAME.lift),
  card('hindiHello', HELLO.hindi, TITLE_FOOT),
];
const helloThings = [
  // A fish comes along in the middle, blowing bubbles.
  toy('helloFish', 'fish', 1.0, { exact: true, path: [{ t: 0, at: [-0.8, 1.28, -2.1], yaw: 76, stop: true }, { t: 7.5, at: [-0.2, 1.22, -2.0], yaw: 70, stop: true }] }, { puffs: '0.8:3 3.4:3', drift: -0.3 }),
  // A turtle paddles by, higher up on the left.
  toy('helloTurtle', 'turtle', 0.85, { path: hang([-1.5, 1.8, -2.7], 0.05, 4.2, { yaw: 72, roll: 14 }), loop: [0, 4.2] }, { idle: 4 }),
  // A crab on the sand waves its claw.
  toy('helloCrab', 'crab', 0.95, { exact: true, path: still(onSand(0.72, -1.88, -0.01), { yaw: -6 }) }, { waves: '0.6:2 4.4:2' }),
  // A seahorse by the weed on the right.
  toy('helloSeahorse', 'seahorse', 0.8, { exact: true, path: still([1.62, 1.08, -2.55], { yaw: -62 }), bob: ride(1.4) }, { waves: '2:1.5' }),
  // A starfish leans on the sand.
  toy('helloStarfish', 'starfish', 0.62, { exact: true, path: still(onSand(-1.2, -1.85, 0.27), { yaw: 14, pitch: -24 }) }, { waves: '1.4:1.6 5:1.6' }),
];

/** How long a step stays up, in milliseconds; a step is never shorter than it was. */
const LENGTH = { hello: 7500, animal: 8500 };

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const ids = (things) => things.map((one) => one.id);

const objects = [...helloSign, ...helloThings];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and animals about the mound to say what the words mean.
step(HELLO.say, LENGTH.hello, { show: ids([...helloSign, ...helloThings]) });

for (const animal of ANIMALS) {
  const name = sign(cap(animal.id), animal.word, animal.hindi, INK[animal.id]);
  objects.push(...name, ...animal.things);
  // "This is a fish. The fish swims in the water.": the one animal doing its part, and its name.
  step(animal.say, LENGTH.animal, { show: ids([...name, ...animal.things]) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    `${ANIMALS.length} water animals, one at a time, in a clear bright sea that is one page of soft aqua: a low mound of sand with three corals, sea-weed, a shell and a thread of bubbles is close in front of the child, and nothing else. ` +
    'All ten are built by app/src/builders/seatoys.js in one soft picture-book hand, with big eyes that blink, and each does what the voice says about it a little over two metres from the child, while its name stands upper right in letters of one height with its Hindi under it: ' +
    'the fish swims one round of the water with three small fish after it; the turtle tips its patterned shell to the child and draws its head and flippers into it; ' +
    'the dolphin tosses and catches a ball on its nose and turns right round with it; the whale fills the view and the fish is tiny beside it; ' +
    'the octopus\'s eight arms swing out one by one, each with its number at its tip; the crab faces the child and scuttles sideways along the sand and back; ' +
    'a golden star comes up in a thought beside the starfish, and a little toy horse beside the seahorse; the shark opens its mouth on two rows of white teeth, and smiles; ' +
    'an umbrella opens and shuts in a thought beside the jellyfish, in time with its bell; and then the other nine pop up round it to end the lesson together. ' +
    `Its ${ANIMALS.length + 1} steps are the ones that were recorded: not a word is changed and no step is shorter. ` +
    'Words, parts and the place itself all come from `node tools/build/wateranimals.js`: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} things`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; letters ${LETTER} m`);
