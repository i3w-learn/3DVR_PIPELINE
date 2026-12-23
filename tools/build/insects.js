#!/usr/bin/env node
/**
 * Lay the insects lesson out in the tiny garden, and write that garden.
 *
 *   node tools/build/insects.js     rewrites app/lessons/eng-nur-insects.json
 *                                   and app/stages/tinygarden.json
 *
 * The child is as small as an insect. Close in front of them, on a plain
 * sky-blue page, is one slice of a garden: a thin edge of earth with turf on
 * it, a daisy that stands over them like a tree, a little pond with lily
 * pads. Nothing else, so the insect being named has the picture to itself:
 * it is as big as a dog, two metres away, and every one of the ten is made
 * by the one hand (app/src/builders/bugkit.js), round and kind, with eyes
 * that blink, legs that step and wings that beat.
 *
 * Each insect DOES what the voice says about it, and what it needs to do it
 * with is there:
 *
 *   the ant works hard          three ants in a line, each carrying a load over its head
 *   the bee makes honey         it takes yellow dust from the daisy to a golden comb, and honey drips into a pot
 *   the butterfly's wings       it flutters, lands on a flower in front of the child, and slowly opens and shuts its wings
 *   the ladybird's back         it climbs a blade of grass with its spotted back to the child; the blade bends, it slides down and flies
 *   the dragonfly, near water   it darts to the pond and skims the water
 *   the grasshopper jumps high  it crouches, springs in one high arc, and lands on a blade that bends under it
 *   the housefly                it sits on a heap of rubbish, makes for a plate of sweets, and a cover comes down in time
 *   the mosquito bites us       it lands on a child's forearm, a pink bump comes up, and a net comes down
 *   the cockroach runs fast     it dashes across a kitchen floor and back
 *   the beetle's horn           it lifts its head, and its horn glows and grows while the rest of it dims
 *
 * and when the beetle has been named, the other nine come back round the
 * pond and the daisy: the lesson's eleven recorded steps leave no room for a
 * goodbye of its own.
 *
 * Every name is in letters of one height, in one place: upper right, clear
 * of the daisy, with its Hindi on a card under it.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each insect
 * that is named. Marathi and Odia come from raw/translations/, as they do
 * for every lesson. A clip is named after its step (eng-nur-insects-s07.mp3),
 * so adding or moving a step means recording again from that step on. Not a
 * word is changed here from the lesson as it was recorded.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { keyed, keyedAt, onBlade } from '../../app/src/builders/bug-plan.js';
import { INSECT_COLOURS } from '../../app/src/builders/insect-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'eng-nur-insects';
const STAGE = 'tinygarden';

const font = await loadFont();
const tables = await loadTables();

const round = (v, places = 3) => Number(v.toFixed(places));
const DEG = Math.PI / 180;

/* ------------------------------------------------------- the place -- */

/** The one colour of the page, all round: a pale sky. The card a Hindi name is written on. */
const PAGE = '#cfe8f8';
const CARD = '#fff3b0';
/** Where the child's eyes are. */
const EYE = [0, 1.25, 0.2];

/**
 * The slice of garden: `z` is its cut face, which looks at the child from a
 * little over a metre away; its turf runs `deep` metres back from there,
 * `high` over the floor. It is high and close so that only a thin edge of
 * earth is seen under the grass: the picture belongs to the insect.
 */
const MOUND = { z: -1.25, wide: 5, high: 0.7, deep: 1.9, turf: 0.12 };
/** The height feet stand at, and the line across the turf that the insects keep to: under two metres from the child. */
const TOP = MOUND.high;
const LINE = -1.75;
/** The pond, at the right end, near the front where its water is seen. */
const POND = { x: 1.55, z: -1.75, wide: 0.6, deep: 0.4 };

/** The daisy, at the left end: where it stands, how high the middle of its flower is, and how far it is turned to face the child. */
const DAISY = { x: -2.25, z: -2.8, centre: 2.08, head: 1.2, reach: 0.3, nod: 8, turn: 32 };
/** The middle of the daisy's flower, and the way it faces. */
const FLOWER = {
  x: round(DAISY.x + DAISY.reach * Math.sin(DAISY.turn * DEG)),
  y: DAISY.centre,
  z: round(DAISY.z + DAISY.reach * Math.cos(DAISY.turn * DEG)),
  out: [Math.sin(DAISY.turn * DEG), 0, Math.cos(DAISY.turn * DEG)],
};
/** A place on the flower's face: so far to the child's right of its middle, so far up, and so far out from it. */
const onFlower = (right, up, out = 0.1) => [
  round(FLOWER.x + right * FLOWER.out[2] + out * FLOWER.out[0]),
  round(FLOWER.y + up),
  round(FLOWER.z - right * FLOWER.out[0] + out * FLOWER.out[2]),
];

const stage = {
  id: STAGE,
  _comment:
    'The place of the insects lesson: the child is as small as an insect, and close in front of them is one slice of a garden on a plain sky-blue page. ' +
    'A thin edge of earth with turf on it (`bugmound`), a daisy that stands over the child like a tree at its left end (`softdaisy`), and a little pond with lily pads at its right end. ' +
    'The middle of the turf is bare: the insect being named walks, jumps or flies there, under two metres from the child, and its name stands upper right. ' +
    'The lesson was once in a flower garden (flowergarden.json), where a child looked at the bench, the mango trees, the boulder and the pond, and the insect was a dark shape on a dark stump; ' +
    'and then on a deeper bank whose earth and water took as much of the picture as the insect did. ' +
    'Drawn by app/src/builders/studio.js and bugkit.js. WRITTEN BY tools/build/insects.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5 },
  sun: {
    position: '-5.5 9 8', color: '#fff6e6', intensity: 1.05,
    _comment: 'To the child\'s left and a little behind them: the side of the insect the child sees is in the light, and its shadow falls on the grass to the right of it and away.',
  },
  light: { sky: '#ffffff', ground: '#e3efd2', intensity: 0.52, _comment: 'Plenty of soft light from all round: colours stay as rich as they were painted, and an insect\'s underside is never dark.' },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: at(0, 0, LINE), contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(...EYE), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3d5f7a', strength: 0.4 } },
    {
      build: 'bugmound', position: at(0, 0, MOUND.z), contact: false, castShadow: false,
      _comment: 'The slice of garden. Its turf is under the child\'s eyes and close: an insect on it is in front of them, not at their feet, and only a thin edge of earth shows under the grass.',
      params: { wide: MOUND.wide, high: MOUND.high, deep: MOUND.deep, turf: MOUND.turf, pondX: POND.x, pondZ: round(POND.z - MOUND.z), pondWide: POND.wide, pondDeep: POND.deep },
    },
    {
      build: 'softdaisy', position: at(DAISY.x, TOP, DAISY.z), rotation: `0 ${DAISY.turn} 0`, contact: false,
      _comment: 'The daisy. A daisy is a small flower, and here it stands over the child: that is what says how small they are. Smooth white petals and a warm middle; it sways a little.',
      params: { tall: round(DAISY.centre - TOP), head: DAISY.head, reach: DAISY.reach, nod: DAISY.nod },
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------- the names -- */

/**
 * A name: the word in solid letters, and its Hindi on a card under it.
 *
 * Every name has letters of the one height, the height at which the longest
 * of them (GRASSHOPPER) fits, and stands in the one place: upper right,
 * clear of the daisy, its top no higher than a child looks without tipping
 * their head back. A name whose size and place change from step to step has
 * to be found again each time. The letters drop a hand's width into place
 * and then stand still.
 */
const NAME = { x: 1.05, z: -2.75, foot: 1.97, card: 0.28, lift: 0.09, widest: 2.85 };
const LETTER = letterHeight(font, 'GRASSHOPPER', 1, NAME.widest);
function sign(key, word, hindi, color, { height = LETTER, card = NAME.card, foot = NAME.foot } = {}) {
  return [
    {
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height, depth: round(height * 0.3, 2), drop: 0.4, color, float: false, shadow: false, spacing: SPACING },
      position: at(NAME.x, foot + card + NAME.lift, NAME.z),
    },
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: card, card: CARD },
      position: at(NAME.x, foot, NAME.z),
      arrive: 'pop',
    },
  ];
}

/* ----------------------------------------------------- the insects -- */

/** Which way a thing looks, in degrees: towards the child's right, their left, and at the child. */
const RIGHT = 90;

/** A place on the turf, `x` along it. */
const ground = (x, z = LINE, up = 0) => [round(x), round(TOP + up), round(z)];

let made = 0;
/**
 * One insect of the lesson, doing its part. `size` is how long it is, in
 * metres. Where it goes is its `part` (behaviours/perform.js); what its own
 * body does (wings, legs, horn) is in `params` (builders/bugkit.js).
 */
function bug(id, kind, size, part, params = {}) {
  made += 1;
  return {
    id, build: 'toybug', contact: false,
    params: { kind, size, seed: made, ...params },
    position: at(...part.path[0].at),
    perform: { exact: true, ...part },
  };
}

/** A thing an insect needs for its part. */
const thing = (id, build, position, params = {}, more = {}) => ({ id, build, contact: false, params, position: at(...position), ...more });

/** Round and round a small ring in the air: a flier that hangs in one place and never quite stops. `turned` is how it is held. */
function hang([x, y, z], ring, seconds, turned, from = 0) {
  const points = [];
  for (let i = 0; i <= 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    points.push({ t: round(from + (seconds * i) / 8, 2), at: [round(x + Math.cos(a) * ring), round(y + Math.sin(a * 2) * ring * 0.6), round(z + Math.sin(a) * ring * 0.4)], ...turned });
  }
  return points;
}

/**
 * The places of an insect that is on a blade of grass while the blade bends.
 * `blade.leans` is how far the blade is bent towards the child's right at
 * each second (bug-plan.js: the blade is drawn from the very same numbers);
 * `along` is how far up the blade the insect is at each second. The insect
 * is held along the blade where it is, its head towards the tip.
 */
function onBlades(blade, from, to, along, turned, every = 0.08) {
  const leans = keyed(blade.leans), up = keyed(along);
  const points = [];
  const n = Math.round((to - from) / every);
  for (let i = 0; i <= n; i += 1) {
    const t = round(from + ((to - from) * i) / n, 3);
    const [across, high, slope] = onBlade(keyedAt(up, t), keyedAt(leans, t), blade.tall);
    points.push({ t, at: [round(blade.x + across), round(TOP + high), round(blade.z + (blade.off ?? 0))], yaw: RIGHT, pitch: round(slope - 90, 1), ...turned });
  }
  return points;
}
const bladeThing = (id, blade) => thing(id, 'bendblade', [blade.x, TOP - 0.02, blade.z], { tall: blade.tall, wide: blade.wide, leans: blade.leans, color: blade.color ?? '#5fb83c' });

/* ---- the ants: three in a line, each with a load over its head ---- */

/** They come in a line from the child's left, the one that is named in front and biggest; each is turned a little to the child, so its face is seen. */
const MARCH = { far: 0.45, seconds: 5.6 };
function marcher(id, size, [x, z], yaw, carry, carrySize) {
  const dx = Math.sin(yaw * DEG) * MARCH.far, dz = Math.cos(yaw * DEG) * MARCH.far;
  return bug(id, 'ant', size, {
    path: [
      { t: 0, at: ground(x - dx, z - dz), yaw, stop: true },
      { t: MARCH.seconds, at: ground(x, z), yaw, stop: true },
    ],
  }, { carry, carrySize, stride: 0.22 });
}
const ants = [
  marcher('ant', 1.3, [-0.3, -1.62], 66, 'crumb', 0.32),
  marcher('antTwo', 0.8, [-1.65, -1.95], 72, 'leaf', 0.4),
  marcher('antThree', 0.6, [-2.38, -2.12], 76, 'sugar', 0.34),
];

/* ---- the bee: yellow dust from the daisy, to a golden comb that drips honey ---- */

const BEE_LONG = 1.2;
/** The comb on its twig, and the pot under it: how big, and the second honey begins to drip. */
const COMB = { x: -0.25, z: -1.9, size: 1, drips: 3 };
/** Beside the flower, not in front of its face; at the flower's edge; and beside the comb, the bee's head at it. */
const BESIDE_FLOWER = [round(FLOWER.x + 1.5), 1.42, round(FLOWER.z + 0.55)];
const AT_FLOWER = [round(FLOWER.x + 1.25), 1.62, round(FLOWER.z + 0.42)];
const AT_COMB = [round(COMB.x - 0.16 * COMB.size - 0.5 * BEE_LONG - 0.03), round(TOP + 0.6 * COMB.size - 0.33 * BEE_LONG), -1.82];
const bee = bug('bee', 'bee', BEE_LONG, {
  path: [
    { t: 0, at: BESIDE_FLOWER, yaw: -70, stop: true },
    { t: 0.8, at: AT_FLOWER, yaw: -78, pitch: 8, stop: true },
    { t: 1.35, at: AT_FLOWER, yaw: -78, pitch: 8, stop: true },
    { t: 2.1, at: [round((AT_FLOWER[0] + AT_COMB[0]) / 2), 1.3, -1.9], yaw: 60 },
    ...hang(AT_COMB, 0.04, 2.4, { yaw: 78 }, 2.9),
  ],
  loop: [2.9, 5.3],
}, { beats: '0:12', dust: 1.05 });
const comb = thing('comb', 'honeycomb', ground(COMB.x, COMB.z), { from: COMB.drips }, { scale: at(COMB.size, COMB.size, COMB.size) });

/* ---- the butterfly: it flutters, lands on a flower in front of the child, and slowly opens and shuts its wings ---- */

/** Across its open wings. */
const BUTTERFLY_WIDE = 1.4;
/** A low pink flower in the middle of the turf, its face turned up to the child: on the daisy the butterfly would be far off and over their heads. */
const BLOOM = { x: -0.55, z: -2, tall: 0.56, head: 1, reach: 0.22, up: 38 };
const BLOOM_FACE = [BLOOM.x, round(TOP + BLOOM.tall), round(BLOOM.z + BLOOM.reach)];
/** How it is held for its wings to be seen: head up, its back to the child, like a butterfly on a wall; and tipped, as nothing alive is square. */
const OPEN = { yaw: 194, pitch: -64 };
/** Settled on the flower, its wings flat to the flower's face. On the big daisy, the same (for the hello and the goodbye). */
const SETTLED = { yaw: 196, pitch: BLOOM.up - 90 };
const ON_BLOOM = [BLOOM_FACE[0], round(BLOOM_FACE[1] + 0.05), round(BLOOM_FACE[2] + 0.07)];
const ON_DAISY = { at: onFlower(0.26, 0.12, 0.12), yaw: 180 + DAISY.turn, pitch: -76 };
const SHOW = [-0.45, 1.3, LINE];
const butterfly = bug('butterfly', 'butterfly', BUTTERFLY_WIDE, {
  path: [
    ...hang(SHOW, 0.08, 1.8, OPEN, 0),
    { t: 2.3, at: [round((SHOW[0] + ON_BLOOM[0]) / 2), 1.5, -1.72], yaw: 195, pitch: -60 },
    { t: 2.9, at: ON_BLOOM, ...SETTLED, stop: true },
    { t: 7.4, at: ON_BLOOM, ...SETTLED, stop: true },
  ],
}, { beats: '0:3.4 2.9:0.42', tilt: -16 });
const bloom = thing('butterflyFlower', 'softdaisy', ground(BLOOM.x, BLOOM.z), { tall: BLOOM.tall, head: BLOOM.head, reach: BLOOM.reach, nod: -BLOOM.up, petals: 12, petal: '#ff9ec7', under: '#ff7bb0', centre: '#ffd23f' });

/* ---- the ladybird: it climbs a blade with its spotted back to the child; the blade bends, it slides down and flies ---- */

const LADYBIRD_LONG = 1.25;
/** The blade it climbs. It stands straight until the ladybird is near its top, bends over under it, and springs back when it has slid off. */
const CLIMBED = { x: -1.05, z: -1.87, off: 0.07, tall: 1.4, wide: 0.26, leans: '0:3 2.3:3 4.3:10 5:50 5.7:56 6.3:-7 6.7:7 7.1:1 7.5:3', color: '#55b033' };
/** Its back to the child while it is on the blade: that is when the voice speaks of its spots. */
const BACK = { roll: 90 };
const WALKED = LINE - 0.05;
const ladybird = bug('ladybird', 'ladybird', LADYBIRD_LONG, {
  path: [
    { t: 0, at: ground(-1.9, WALKED), yaw: RIGHT, stop: true },
    { t: 1.5, at: ground(-1.3, WALKED), yaw: RIGHT, stop: true },
    ...onBlades(CLIMBED, 2.3, 5.8, '2.3:0.68 4.4:0.98 5:0.95 5.8:0.66', BACK, 0.1),
    { t: 6.2, at: ground(-0.1, WALKED), yaw: RIGHT, stop: true },
    { t: 6.5, at: ground(-0.1, WALKED), yaw: RIGHT, stop: true },
    { t: 7.3, at: [-0.4, 1.0, -1.65], yaw: 70, stop: true },
    { t: 8, at: [-0.45, 1.04, -1.65], yaw: 60, stop: true },
  ],
}, { beats: '6.45:13', stride: 0.4 });
const climbed = bladeThing('ladybirdBlade', CLIMBED);

/* ---- the dragonfly: it darts to the pond and skims the water ---- */

const DRAGONFLY_LONG = 1.45;
const SKIM = TOP + 0.02;
/** Over the far half of the pond, so that the wing on the child's side stays well away from the child. */
const OVER_POND = round(POND.z - 0.1);
/** As it hangs in the air it is tipped a little to the child, so that its back and all four wings are seen. */
const dragonfly = bug('dragonfly', 'dragonfly', DRAGONFLY_LONG, {
  path: [
    ...hang([-0.45, 1.0, -1.95], 0.06, 1.9, { yaw: 68, roll: 28 }, 0),
    { t: 2.7, at: [0.5, 0.95, -1.8], yaw: 80, pitch: 8, roll: 14 },
    { t: 3.3, at: [0.85, SKIM, OVER_POND], yaw: 84, pitch: 4, roll: 0, stop: true },
    { t: 3.9, at: [1.2, SKIM, OVER_POND], yaw: 84, pitch: 0, roll: 0, stop: true },
    { t: 4.5, at: [1.25, 0.9, -1.82], yaw: 10, pitch: -6, roll: -8 },
    ...hang([1.05, 0.95, -1.85], 0.05, 2.2, { yaw: -70, roll: -15 }, 5.1),
  ],
  loop: [5.1, 7.3],
}, { beats: '0:18' });

/* ---- the grasshopper: it crouches, springs in one high arc, and lands on a blade that bends ---- */

const GRASSHOPPER_LONG = 1.15;
/** The blade it lands on, and how far up it. The blade goes over under it, springs back a little, and settles. */
const LANDED = { x: -1.05, z: -1.8, tall: 1.05, wide: 0.24, leans: '0:8 3.7:8 4.1:82 4.5:66 4.9:78 5.4:73 6:75', at: 0.72 };
const JUMP = { from: -1.7, start: 2.6, lands: 3.7, high: 0.6 };
/** The jump, place by place: up and over in one arc, nose up as it leaves, level at the top, and up again to take hold of the blade. */
const leap = (() => {
  const [across, high, slope] = onBlade(LANDED.at, 8, LANDED.tall);
  const to = [LANDED.x + across, TOP + high];
  const nose = keyed(`0:-38 0.5:-4 0.8:-20 1:${round(slope - 90, 1)}`);
  const points = [];
  const n = 8;
  for (let i = 1; i < n; i += 1) {
    const u = i / n;
    points.push({
      t: round(JUMP.start + (JUMP.lands - JUMP.start) * u, 3),
      at: [round(JUMP.from + (to[0] - JUMP.from) * u), round(TOP + (to[1] - TOP) * u + JUMP.high * 4 * u * (1 - u)), LANDED.z],
      yaw: RIGHT,
      pitch: round(keyedAt(nose, u), 1),
    });
  }
  return points;
})();
const grasshopper = bug('grasshopper', 'grasshopper', GRASSHOPPER_LONG, {
  path: [
    { t: 0, at: ground(JUMP.from, LANDED.z), yaw: 78, squash: 1, stop: true },
    { t: 2.2, at: ground(JUMP.from, LANDED.z), yaw: 78, squash: 1, stop: true },
    { t: JUMP.start, at: ground(JUMP.from, LANDED.z), yaw: RIGHT, pitch: -12, squash: 0.76, stop: true },
    ...leap,
    ...onBlades(LANDED, JUMP.lands, 6, `0:${LANDED.at}`, {}, 0.05),
  ],
}, { kicks: `${JUMP.start}:${round(JUMP.lands - JUMP.start + 0.1, 2)}`, stride: 0 });
const landed = bladeThing('grasshopperBlade', LANDED);

/* ---- the housefly: it sits on rubbish, makes for the sweets, and a cover comes down in time ---- */

const HOUSEFLY_LONG = 1.15;
const HEAP = { x: -0.8, z: -1.9, size: 1.2 };
const PLATE = { x: 0.42, z: -1.85, size: 1 };
/** The cover: how wide and tall, the second it is first seen over the plate, and the second it is down. */
const COVER = { radius: 0.5, tall: 0.52, seen: 3.9, down: 4.75, color: '#3d8fe0' };
const ON_HEAP = [round(HEAP.x + 0.1), round(TOP + 0.34 * HEAP.size), HEAP.z + 0.05];
const ON_PLATE = round(TOP + 0.325 * PLATE.size);
/** In the air between the two, and at the cover: up against its side, and no further. */
const BETWEEN = [-0.3, 0.84, LINE];
const AT_COVER = [round(PLATE.x - COVER.radius - 0.52), 1.04, LINE - 0.05];
const housefly = bug('housefly', 'housefly', HOUSEFLY_LONG, {
  path: [
    { t: 0, at: BETWEEN, yaw: -72, stop: true },
    { t: 0.7, at: [BETWEEN[0] - 0.05, BETWEEN[1] + 0.06, LINE], yaw: -72 },
    { t: 1.4, at: BETWEEN, yaw: -72 },
    { t: 2.1, at: ON_HEAP, yaw: -60, stop: true },
    { t: 3.2, at: ON_HEAP, yaw: -60, stop: true },
    { t: 3.7, at: ON_HEAP, yaw: 70, stop: true },
    { t: 4.3, at: [-0.7, 1.4, LINE], yaw: 82 },
    { t: 4.95, at: AT_COVER, yaw: 84, pitch: 10, stop: true },
    { t: 5.4, at: [AT_COVER[0] - 0.2, AT_COVER[1] + 0.12, LINE], yaw: 80, stop: true },
    { t: 6, at: AT_COVER, yaw: 84, pitch: 8, stop: true },
    ...hang([AT_COVER[0] - 0.12, AT_COVER[1] + 0.1, LINE], 0.05, 2, { yaw: 78 }, 6.6),
  ],
  loop: [6.6, 8.6],
}, { beats: '0:15 2.1:0 3.7:15', stride: 0 });
const heap = thing('rubbish', 'rubbishheap', ground(HEAP.x, HEAP.z), { size: HEAP.size });
const plate = thing('sweets', 'sweetplate', ground(PLATE.x, PLATE.z), { size: PLATE.size });
const cover = thing('foodCover', 'meshdome', [PLATE.x, ON_PLATE + 1.2, PLATE.z], { radius: COVER.radius, tall: COVER.tall, color: COVER.color, hoops: 3, ribs: 6 }, {
  perform: {
    exact: true,
    path: [
      { t: 0, at: [PLATE.x, ON_PLATE + 1.2, PLATE.z], size: 0.001, stop: true },
      { t: COVER.seen, at: [PLATE.x, ON_PLATE + 1.2, PLATE.z], size: 0.001, stop: true },
      { t: COVER.seen + 0.3, at: [PLATE.x, ON_PLATE + 1, PLATE.z], size: 1 },
      { t: COVER.down, at: [PLATE.x, ON_PLATE, PLATE.z], size: 1, stop: true },
    ],
  },
});

/* ---- the mosquito: it lands on a child's forearm, a pink bump comes up, and a net comes down ---- */

const MOSQUITO_LONG = 1.05;
/**
 * The forearm lies in over the front of the turf from the child's left, its
 * hand in the middle: as their own arm would. `turn` is how far it is turned
 * from lying straight across. The mosquito comes down on it from the middle
 * of the picture, and never at the child's face.
 */
const ARM = { wrist: [-0.1, -1.82], turn: 14, long: 2.35, thick: 0.18, hand: 1.2, bumpAt: 0.95, bitten: 3.3 };
/** Along the arm from the wrist towards the elbow, on the ground. */
const UP_ARM = [-Math.cos(ARM.turn * DEG), Math.sin(ARM.turn * DEG)];
/** A place on top of the arm, so far from the wrist (the arm is thicker towards the elbow: builders/bugkit.js `forearm`). */
const onArm = (along) => [
  round(ARM.wrist[0] + UP_ARM[0] * along),
  round(TOP + ARM.thick * (1.74 + (0.44 * along) / ARM.long) - 0.012),
  round(ARM.wrist[1] + UP_ARM[1] * along),
];
/** It stands on the arm facing up it, its beak over the place it bites. */
const ARM_YAW = round(Math.atan2(UP_ARM[0], UP_ARM[1]) / DEG, 1);
const ON_ARM = onArm(ARM.bumpAt - 0.6 * MOSQUITO_LONG);
const NET = { x: 0, z: -1.87, radius: 0.72, tall: 0.8, wide: 1.3, deep: 0.6, seen: 4.3, down: 5.3 };
const AWAY = [1.12, 0.62, -1.7];
const mosquito = bug('mosquito', 'mosquito', MOSQUITO_LONG, {
  path: [
    { t: 0, at: [-0.2, 0.82, -1.72], yaw: -72, stop: true },
    { t: 0.8, at: [-0.15, 0.88, -1.72], yaw: -72 },
    { t: 1.6, at: [-0.2, 0.82, -1.72], yaw: -72 },
    { t: 2.7, at: ON_ARM, yaw: ARM_YAW, stop: true },
    { t: 3.05, at: ON_ARM, yaw: ARM_YAW, stop: true },
    { t: 3.3, at: ON_ARM, yaw: ARM_YAW, pitch: 17, stop: true },
    { t: 3.85, at: ON_ARM, yaw: ARM_YAW, pitch: 6, stop: true },
    { t: 4.7, at: [AWAY[0] - 0.1, AWAY[1] + 0.1, AWAY[2]], yaw: -76, stop: true },
    ...hang(AWAY, 0.06, 2, { yaw: -76 }, 5.4),
  ],
  loop: [5.4, 7.4],
}, { beats: '0:24 2.7:0 3.85:24', stride: 0 });
const arm = thing('arm', 'forearm', ground(...ARM.wrist), { long: ARM.long, thick: ARM.thick, hand: ARM.hand, bump: ARM.bitten, bumpAt: ARM.bumpAt }, { rotation: `0 ${180 + ARM.turn} 0` });
const net = thing('net', 'meshdome', ground(NET.x, NET.z, 1.5), { radius: NET.radius, tall: NET.tall, color: '#ffffff', hoops: 5, ribs: 9, wire: 0.008, veil: 0.3, knob: true }, {
  scale: at(NET.wide, 1, NET.deep), castShadow: false,
  perform: {
    exact: true,
    path: [
      { t: 0, at: ground(NET.x, NET.z, 1.5), size: 0.001, stop: true },
      { t: NET.seen, at: ground(NET.x, NET.z, 1.5), size: 0.001, stop: true },
      { t: NET.seen + 0.3, at: ground(NET.x, NET.z, 1.3), size: 1 },
      { t: NET.down, at: ground(NET.x, NET.z, 0.01), size: 1, stop: true },
    ],
  },
});

/* ---- the cockroach: it dashes across a kitchen floor and back ---- */

const COCKROACH_LONG = 1.5;
/** A patch of kitchen floor on the turf: where a cockroach is met, and what says it is not the beetle. */
const FLOOR = { x: -0.4, z: -1.87, cols: 4, rows: 2, tile: 0.55, up: 0.045 };
const tiled = (x) => ground(x, FLOOR.z + 0.05, FLOOR.up);
const cockroach = bug('cockroach', 'cockroach', COCKROACH_LONG, {
  path: [
    { t: 0, at: tiled(-0.85), yaw: 72, stop: true },
    { t: 2.2, at: tiled(-0.7), yaw: 72, stop: true },
    { t: 2.6, at: tiled(0), yaw: 84, stop: true },
    { t: 3.2, at: tiled(0), yaw: 84, stop: true },
    { t: 3.4, at: tiled(-0.05), yaw: -84, stop: true },
    { t: 3.85, at: tiled(-0.85), yaw: -84, stop: true },
    { t: 4.4, at: tiled(-0.85), yaw: -84, stop: true },
    { t: 4.6, at: tiled(-0.8), yaw: 80, stop: true },
    { t: 5.05, at: tiled(-0.3), yaw: 80, stop: true },
    { t: 5.8, at: tiled(-0.3), yaw: 56, stop: true },
    { t: 7.4, at: tiled(-0.3), yaw: 56, stop: true },
  ],
}, { stride: 0.55 });
const floor = thing('kitchenFloor', 'floortile', ground(FLOOR.x, FLOOR.z, 0.002), { cols: FLOOR.cols, rows: FLOOR.rows, size: FLOOR.tile });

/* ---- the beetle: it lifts its head, and its horn glows and grows while the rest of it dims ---- */

const BEETLE_LONG = 1.35;
/** The seconds its horn is lit: while the voice speaks of it. No arrow: the light is on the horn itself. */
const HORN = { from: 2, to: 5.2 };
const LEAF = { x: -0.65, z: -1.84, long: 2.4, wide: 1.15 };
const leafed = (x) => ground(x, LEAF.z + 0.02, 0.035);
const beetle = bug('beetle', 'beetle', BEETLE_LONG, {
  path: [
    { t: 0, at: leafed(-1.15), yaw: 72, pitch: 0, stop: true },
    { t: 1.6, at: leafed(-0.68), yaw: 72, pitch: 0, stop: true },
    { t: 2.2, at: leafed(-0.68), yaw: 66, pitch: -15, stop: true },
    { t: 5.2, at: leafed(-0.68), yaw: 66, pitch: -15, stop: true },
    { t: 5.8, at: leafed(-0.68), yaw: 62, pitch: -4, stop: true },
    { t: 7.4, at: leafed(-0.68), yaw: 62, pitch: -4, stop: true },
  ],
}, { shine: `${HORN.from}:${HORN.to}`, stride: 0.45 });
const leaf = thing('beetleLeaf', 'bigleaf', ground(LEAF.x, LEAF.z, 0.004), { long: LEAF.long, wide: LEAF.wide }, { rotation: '0 6 0' });

/**
 * The others come back. The lesson has eleven recorded steps and no room for
 * a goodbye, so when the beetle's sentence is done and its horn has gone
 * out, the nine that were named before it pop up round the pond and the
 * daisy, small beside the beetle, and flutter there to the end.
 */
const BACK_AT = 5.5;
function visitor(id, kind, size, place, turned, late, params = {}, bob = null) {
  const from = round(BACK_AT + late, 2);
  return bug(id, kind, size, {
    path: [
      { t: 0, at: place, ...turned, size: 0.001, stop: true },
      { t: from, at: place, ...turned, size: 0.001, stop: true },
      { t: round(from + 0.4, 2), at: place, ...turned, size: 1, stop: true },
      { t: 7.5, at: place, ...turned, size: 1, stop: true },
    ],
    ...(bob ? { bob } : {}),
  }, params);
}
const flutter = (every) => ({ high: 0.05, every });
const visitors = [
  visitor('byeButterfly', 'butterfly', 1.1, ON_DAISY.at, { yaw: ON_DAISY.yaw, pitch: ON_DAISY.pitch }, 0, { beats: '0:0.7', tilt: 24 }),
  visitor('byeBee', 'bee', 0.65, [-0.8, 1.78, -2.3], { yaw: -62 }, 0.12, { beats: '0:12' }, flutter(1.1)),
  visitor('byeDragonfly', 'dragonfly', 1, [1.55, 1.15, POND.z], { yaw: -70 }, 0.24, { beats: '0:18' }, flutter(1.3)),
  visitor('byeGrasshopper', 'grasshopper', 0.8, ground(0.8, -2.5), { yaw: -50 }, 0.36),
  visitor('byeHousefly', 'housefly', 0.55, [0.52, 1.36, -2.3], { yaw: -60 }, 0.48, { beats: '0:15' }, flutter(0.9)),
  visitor('byeLadybird', 'ladybird', 0.6, ground(1.38, -1.45), { yaw: -68 }, 0.6),
  visitor('byeAnt', 'ant', 0.7, ground(-1.72, -1.55), { yaw: 55 }, 0.72, { carry: 'crumb' }),
  visitor('byeCockroach', 'cockroach', 0.55, ground(0.5, -1.45), { yaw: -15 }, 0.84),
  visitor('byeMosquito', 'mosquito', 0.55, [1.8, 1.55, -2.15], { yaw: -70 }, 0.96, { beats: '0:24' }, flutter(0.8)),
];

/** The ten, in the order they are named: what is said of each, and everything its step shows beside its name. */
const INSECTS = [
  {
    id: 'ant', word: 'ANT', hindi: 'चींटी', things: ants,
    say: { en: 'This is an ant. The ant works very hard.', hi: 'यह चींटी है। चींटी बहुत मेहनती होती है।' },
  },
  {
    id: 'bee', word: 'BEE', hindi: 'मधुमक्खी', things: [comb, bee],
    say: { en: 'This is a bee. The bee makes honey.', hi: 'यह मधुमक्खी है। मधुमक्खी शहद बनाती है।' },
  },
  {
    id: 'butterfly', word: 'BUTTERFLY', hindi: 'तितली', things: [bloom, butterfly],
    say: { en: 'This is a butterfly. The butterfly has colourful wings.', hi: 'यह तितली है। तितली के पंख रंग-बिरंगे हैं।' },
  },
  {
    id: 'ladybird', word: 'LADYBIRD', hindi: 'लेडीबग', things: [climbed, ladybird],
    say: { en: 'This is a ladybird. It has black spots on its red back.', hi: 'यह लेडीबग है। इसकी लाल पीठ पर काले धब्बे हैं।' },
  },
  {
    id: 'dragonfly', word: 'DRAGONFLY', hindi: 'व्याध पतंगा', things: [dragonfly],
    say: { en: 'This is a dragonfly. It flies near water.', hi: 'यह व्याध पतंगा है। यह पानी के पास उड़ता है।' },
  },
  {
    id: 'grasshopper', word: 'GRASSHOPPER', hindi: 'टिड्डा', things: [landed, grasshopper],
    say: { en: 'This is a grasshopper. The grasshopper jumps high.', hi: 'यह टिड्डा है। टिड्डा ऊँचा कूदता है।' },
  },
  {
    id: 'housefly', word: 'HOUSEFLY', hindi: 'मक्खी', things: [heap, plate, cover, housefly],
    say: { en: 'This is a housefly. It sits on dirt, so keep your food covered.', hi: 'यह मक्खी है। मक्खी गंदगी पर बैठती है, इसलिए खाना ढककर रखो।' },
  },
  {
    id: 'mosquito', word: 'MOSQUITO', hindi: 'मच्छर', things: [arm, net, mosquito],
    say: { en: 'This is a mosquito. The mosquito bites us.', hi: 'यह मच्छर है। मच्छर हमें काटता है।' },
  },
  {
    id: 'cockroach', word: 'COCKROACH', hindi: 'तिलचट्टा', things: [floor, cockroach],
    say: { en: 'This is a cockroach. The cockroach runs very fast.', hi: 'यह तिलचट्टा है। तिलचट्टा बहुत तेज़ भागता है।' },
  },
  {
    id: 'beetle', word: 'BEETLE', hindi: 'भृंग', things: [leaf, beetle, ...visitors],
    say: { en: 'This is a beetle. It has a horn on its head.', hi: 'यह भृंग है। इसके सिर पर सींग है।' },
  },
];

/* ---- hello: the title, and five of the lesson's own insects, each in its own place in the garden ---- */

const HELLO = {
  word: 'INSECTS', hindi: 'कीड़े',
  say: { en: 'Hello kids! Today we will learn the names of insects.', hi: 'नमस्ते बच्चो! आज हम कीड़ों के नाम सीखेंगे।' },
};
const still = (place, turned) => [{ t: 0, at: place, ...turned, stop: true }, { t: 7, at: place, ...turned, stop: true }];
const helloThings = [
  // An ant comes along the grass with a crumb.
  bug('helloAnt', 'ant', 1.1, { path: [{ t: 0, at: ground(-1.5, -1.76), yaw: 66, stop: true }, { t: 7, at: ground(-1.1, -1.6), yaw: 66, stop: true }] }, { carry: 'crumb', carrySize: 0.38, stride: 0.22 }),
  // A ladybird sits, its side and its spots to the child.
  bug('helloLadybird', 'ladybird', 1, { path: still(ground(0.3, -1.62), { yaw: 52 }) }),
  // A butterfly on the daisy, opening and shutting its wings.
  bug('helloButterfly', 'butterfly', 1.2, { path: still(ON_DAISY.at, { yaw: ON_DAISY.yaw, pitch: ON_DAISY.pitch }) }, { beats: '0:0.5', tilt: 24 }),
  // A dragonfly over the pond.
  bug('helloDragonfly', 'dragonfly', 1.15, { path: hang([1.4, 0.92, POND.z], 0.05, 3.4, { yaw: -70 }), loop: [0, 3.4] }, { beats: '0:18' }),
  // A bee on its way to the daisy.
  bug('helloBee', 'bee', 0.8, { path: hang([-0.12, 1.4, -2.3], 0.07, 2.8, { yaw: -66 }), loop: [0, 2.8] }, { beats: '0:12' }),
];

/* ------------------------------------------------------ the lesson -- */

/** How long a step stays up, in milliseconds; a step is never shorter than it was. */
const LENGTH = { hello: 6500, insect: 7500 };

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const ids = (things) => things.map((one) => one.id);

const helloSign = sign('Hello', HELLO.word, HELLO.hindi, INSECT_COLOURS.hello, { height: 0.34, card: 0.3, foot: 1.95 });
const objects = [...helloSign, ...helloThings];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, and insects about the garden to say what the word means.
step(HELLO.say, LENGTH.hello, { show: ids([...helloSign, ...helloThings]) });

for (const insect of INSECTS) {
  const name = sign(cap(insect.id), insect.word, insect.hindi, INSECT_COLOURS[insect.id]);
  objects.push(...name, ...insect.things);
  // "This is an ant. The ant works very hard.": the one insect doing its part, and its name.
  step(insect.say, LENGTH.insect, { show: ids([...name, ...insect.things]) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    `${INSECTS.length} insects, one at a time, on a slice of a garden on a plain sky-blue page: the child is as small as an insect, a daisy stands over them like a tree, and each insect is as big as a dog and under two metres away. ` +
    'All ten are built by app/src/builders/bugkit.js in one soft picture-book hand, and each does what the voice says about it while its name stands upper right in letters of one height, with its Hindi under it: ' +
    'three ants carry loads over their heads, the bee takes yellow dust from the daisy to a golden comb that drips honey, the butterfly lands on a pink flower in front of the child and slowly opens and shuts its wings, ' +
    'the ladybird climbs a blade of grass with its spotted back to the child until the blade bends and it slides down and flies, the dragonfly darts to the pond and skims it, ' +
    'the grasshopper crouches, springs in one high arc and lands on a blade that bends under it, the housefly sits on a rubbish heap and makes for a plate of sweets as a cover comes down, ' +
    'the mosquito lands on a child\'s forearm and leaves a pink bump before a net comes down, the cockroach dashes across a kitchen floor and back, ' +
    'and the beetle lifts its head while its horn glows and grows (no arrow); then the other nine pop up round the pond and the daisy to end the lesson together. ' +
    'Words, parts and the place itself all come from `node tools/build/insects.js`: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} things`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps; letters ${LETTER} m`);
