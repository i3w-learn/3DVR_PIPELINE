#!/usr/bin/env node
/**
 * Lay the birds lesson out at the bird lake.
 *
 *   node tools/build/birds.js     rewrites app/stages/birdlake.json
 *                                 and app/lessons/eng-nur-birds.json
 *
 * The lesson is a morning by a lake that birds come to: "Hello kids!", then
 * ONE bird at a time, with its name in the air over it, and the voice says
 * what it is and one thing about it. Ten birds, eleven steps.
 *
 * ## The bird does what the voice says
 *
 * Every bird used to stand on the same tree stump: a duck that "swims in
 * water" on dry wood, an owl that "is awake at night" in full sun, a penguin
 * in a garden. Now each is where that bird is found, and while the voice says
 * its one sentence the bird shows it:
 *
 *   crow      flies in over the water, lands on the bare limb, and caws
 *   sparrow   hops round the rim of the bird bath, hops in and shakes itself
 *   pigeon    four of them on the ground, pecking up grain, turning and bowing
 *   parrot    flies in and lands, then opens its wings wide: the bright feathers
 *   hen       gets up off her nest, and there are the eggs
 *   owl       night falls, the moon comes up, and it looks about, its head going from side to side while the rest of it sits still
 *   duck      swims across the lake, goes tail-up to feed, swims on
 *   eagle     sweeps past close, and climbs until it is a small thing in the sky
 *   flamingo  six of them wading, dipping their heads
 *   penguin   on the ice: flaps and hops and does not fly; dives in and swims
 *
 * What each bird does is a score of places and moves in seconds of its step
 * (app/src/behaviours/perform.js). The name is said in the first second and
 * a half and the one fact about it from then to the fourth second, in all four
 * languages, so each score has the bird arriving in the first and doing its
 * fact in the second. A score's second 0 is always a good picture, because
 * that is what a step opened while the teacher has paused shows.
 *
 * Where everything stands is `lakePlan` in app/src/builders/bird-plan.js.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Marathi
 * and Odia come from raw/translations/, as they do for every lesson. A clip is
 * named after its step (eng-nur-birds-s07.mp3), so adding or moving a step
 * means recording again from that step on. The words are the ones the lesson
 * had before this layout, so their recordings still fit.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { BIRD_COLOURS, lakePlan } from '../../app/src/builders/bird-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, round, tidy } from '../lib/score.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'eng-nur-birds';
const STAGE = 'birdlake';

const plan = lakePlan();
const { lake, bough, bath, nest, feed, ice } = plan;
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/* ------------------------------------------------- the birds' own moves -- */

/**
 * The pieces of each model's own animation, by what the bird is doing in them
 * (found by looking at each clip moment by moment).
 */
const MOVES = {
  crow: {
    fly: { clip: 'root|TakeOff', from: 7.44, to: 8.31, speed: 1.7 },
    flare: { clip: 'root|TakeOff', from: 10.05, to: 10.4, speed: 0.8, once: true },
    look: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 0.9 },
    caw: { clip: 'root|TakeOff', from: 4.55, to: 6.1, speed: 0.95, once: true },
  },
  pigeon: { strut: { clip: 'Animation', speed: 1.1 } },
  parrot: {
    fly: { clip: 'Land', from: 0.73, to: 1.46, speed: 2.1, back: true },
    fold: { clip: 'Land', from: 1.46, to: 2.35, speed: 1.5, once: true },
    sit: { clip: 'Land', from: 2.4, to: 2.9, speed: 0.4, back: true },
    open: { clip: 'Land', from: 0.1, to: 1.02, speed: 1, once: true },
    beat: { clip: 'Land', from: 0.88, to: 1.2, speed: 0.5, back: true },
  },
  hen: {
    sit: { clip: 'peck_idle2', from: 7.6, to: 8.6, speed: 0.5, back: true },
    walk: { clip: 'walk01', speed: 1 },
    peck: { clip: 'peck_idle2', from: 0.6, to: 7.4, speed: 1.1 },
  },
  chick: { cheep: { clip: 'Take 001', speed: 1.4 } },
  duck: { paddle: { clip: 'walk', speed: 0.7 } },
  eagle: {
    fly: { clip: 'motion4', from: 0, to: 3.25, speed: 2.9 },
    soar: { clip: 'motion4', from: 2.15, to: 2.4, speed: 0.12, back: true },
  },
  flamingo: { wade: { clip: 'Animation', speed: 1 } },
  penguin: {
    walk: { clip: 'Walk', speed: 1.25 },
    stand: { clip: 'Idle', speed: 1 },
    flap: { clip: 'Shake', from: 0.62, to: 1.34, speed: 2.4, back: true },
    swim: { clip: 'Penguin swim', speed: 1.25 },
  },
};

/** The models, and how many times life size each bird is shown: near to the child, all about two and a half times life, so a sparrow is still little and a flamingo still tall. */
const MODEL = {
  crow: ['realcrow', 2.9], sparrow: ['realsparrow2', 2.8], pigeon: ['realpigeon2', 2.4], parrot: ['realparrot', 2.9],
  hen: ['realhen', 2.2], chick: ['realchick', 2.6], owl: ['realowl', 2.4], duck: ['realduck', 2.6], eagle: ['realeagle', 2],
  flamingo: ['realflamingo', 1.75], penguin: ['realpenguin', 2],
};

/**
 * A bird with its part to play. `score` is what perform.js reads; `moves`
 * comes from MOVES unless the score has its own.
 */
function bird(id, kind, score, more = {}) {
  const [model, grow] = MODEL[kind];
  if (!library[model]) throw new Error(`${model} is not in the library`);
  const k = n3(grow * (more.grow ?? 1));
  const [x, y, z] = score.path[0].at;
  const { grow: _, ...rest } = more;
  const moves = MOVES[kind];
  const used = moves && score.play ? Object.fromEntries(Object.entries(moves).filter(([name]) => score.play.some((p) => p.move === name))) : undefined;
  return {
    id, model, position: at(x, y, z), scale: `${k} ${k} ${k}`, contact: false,
    perform: { ...(used ? { moves: used } : {}), ...tidy(score) },
    ...rest,
  };
}

/** A thing the land's water does because a bird is in it. */
const water = (id, build, params, x = 0, y = 0, z = 0) => ({ id, build, contact: false, castShadow: false, params, position: at(x, y, z) });

/* --------------------------------------------------------- their parts -- */

const B = [bough.x, bough.y, bough.z];

/** The crow: in from the right over the water, down on the limb as it is named; then it caws, turns about with a hop, and caws the other way. */
function crow(id) {
  return bird(id, 'crow', {
    loop: [1.9, 10.9],
    path: [
      { t: 0, at: [2.5, 2.35, -4.9], yaw: -78, pitch: 4 },
      { t: 0.6, at: [1.25, 1.95, -4.0], yaw: -62, pitch: -6 },
      { t: 1.2, at: B, yaw: -48, pitch: -22, stop: true },
      { t: 1.6, at: B, yaw: -42, stop: true },
      { t: 1.9, at: B, yaw: -42, stop: true },
      { t: 3.6, at: B, yaw: -30, stop: true },
      { t: 6.4, at: B, yaw: -42, stop: true, arc: 0.12 },
      { t: 6.75, at: [B[0] + 0.05, B[1], B[2]], yaw: 38, stop: true },
      { t: 10.3, at: [B[0] + 0.05, B[1], B[2]], yaw: 38, stop: true, arc: 0.12 },
      { t: 10.65, at: B, yaw: -42, stop: true },
      { t: 10.9, at: B, yaw: -42, stop: true },
    ],
    play: [
      { t: 0, move: 'fly' }, { t: 0.85, move: 'flare', fade: 0.2 }, { t: 1.25, move: 'look', fade: 0.35 },
      { t: 4.3, move: 'caw' }, { t: 6.0, move: 'look' }, { t: 8.0, move: 'caw' }, { t: 9.6, move: 'look' },
    ],
    calls: 4.4,
  }, { sound: 'crow.mp3' });
}

/** One hop after another along a line of points, each `long` seconds in the air and `rest` on its feet. Returns the path and the second it ends. */
function hops(from, spots, { long = 0.22, rest = 0.16, high = 0.12 } = {}) {
  const path = [];
  let t = from;
  spots.forEach(([x, y, z, yaw, wait], i) => {
    const last = i === spots.length - 1;
    path.push({ t, at: [x, y, z], yaw, stop: true });
    const gone = wait ?? rest;
    if (!last) { t += gone; path.push({ t, at: [x, y, z], yaw, stop: true, arc: high }); t += long; }
  });
  return { path, end: t };
}

/** A peck: the whole bird tips to the ground about its feet, twice, and stands up. */
const peck = (t, place, yaw, { deep = 38, times = 2 } = {}) => {
  const out = [{ t, at: place, yaw, pitch: 0, stop: true }];
  for (let i = 0; i < times; i += 1) {
    out.push({ t: t + 0.22 + i * 0.36, at: place, yaw, pitch: deep, stop: true }, { t: t + 0.4 + i * 0.36, at: place, yaw, pitch: i === times - 1 ? 0 : deep * 0.45, stop: true });
  }
  return out;
};

/** The sparrow: round the rim of the bath, in, a good shake with the drops flying, and out on the rim again. */
const RIM = 0.35;
const onRim = (degrees, y = bath.rim) => [bath.x + Math.sin((degrees * Math.PI) / 180) * RIM * 1.28, y, bath.z + Math.cos((degrees * Math.PI) / 180) * RIM * 1.28];
const SHAKE = [3.0, 5.3];
function sparrow(id) {
  const wet = [bath.x, bath.water - 0.09, bath.z + 0.04];
  const path = [
    { t: 0, at: onRim(105), yaw: 20, stop: true },
    { t: 0.35, at: onRim(105), yaw: 20, stop: true, arc: 0.13 },
    { t: 0.6, at: onRim(66), yaw: -30, stop: true },
    { t: 0.85, at: onRim(66), yaw: -30, stop: true, arc: 0.13 },
    { t: 1.1, at: onRim(28), yaw: 30, stop: true },
    { t: 1.9, at: onRim(28), yaw: 55, stop: true },
    { t: 2.35, at: onRim(28), yaw: 160, stop: true, arc: 0.2 },
    { t: 2.7, at: wet, yaw: 60, stop: true },
    { t: 3.1, at: wet, yaw: 50, pitch: 16, stop: true },
    { t: 3.7, at: wet, yaw: 70, pitch: -8, stop: true },
    { t: 4.4, at: wet, yaw: 40, pitch: 18, stop: true },
    { t: 5.2, at: wet, yaw: 62, pitch: 0, stop: true },
    { t: 5.7, at: wet, yaw: 62, stop: true, arc: 0.22 },
    { t: 6.05, at: onRim(28), yaw: 30, stop: true },
    { t: 7.6, at: onRim(28), yaw: -35, stop: true },
    { t: 8.2, at: onRim(28), yaw: -35, stop: true, arc: 0.13 },
    { t: 8.45, at: onRim(66), yaw: 30, stop: true },
    { t: 9.2, at: onRim(66), yaw: 30, stop: true, arc: 0.13 },
    { t: 9.45, at: onRim(105), yaw: 20, stop: true },
    { t: 10, at: onRim(105), yaw: 20, stop: true },
  ];
  return [
    bird(id, 'sparrow', { loop: [0, 10], path, calls: 5.0 }, { sound: 'sparrow.mp3', flex: { kind: 'shake', from: 0, to: 0.08, amount: 13, period: 0.13, during: SHAKE.join(' '), every: 10 } }),
    water(`${id}Drops`, 'splash', { during: SHAKE.join(' '), loop: '0 10', drops: 40, size: 0.026, high: 0.34, wide: 0.62, fall: 0.06, rings: 3, across: 0.85, seed: 5 }, bath.x, bath.water + 0.004, bath.z),
  ];
}

/** A second sparrow on the ground by the bath, hopping and pecking. */
function groundSparrow(id, x, z, late) {
  const a = hops(0, [[x, 0, z, 60], [x + 0.2, 0, z + 0.08, 60], [x + 0.4, 0, z + 0.1, 70]], { high: 0.1 });
  const p1 = peck(a.end + 0.2, [x + 0.4, 0, z + 0.1], 70, { deep: 42 });
  const t1 = p1.at(-1).t + 0.9;
  const b = hops(t1, [[x + 0.4, 0, z + 0.1, -110], [x + 0.2, 0, z + 0.08, -100], [x, 0, z, -100]], { high: 0.1 });
  const p2 = peck(b.end + 0.3, [x, 0, z], -100, { deep: 42 });
  const end = p2.at(-1).t + 1.1;
  const path = [...a.path, ...p1, { t: t1 - 0.5, at: [x + 0.4, 0, z + 0.1], yaw: 70, stop: true }, ...b.path, ...p2, { t: end - 0.4, at: [x, 0, z], yaw: -100, stop: true }, { t: end, at: [x, 0, z], yaw: 60, stop: true }];
  return bird(id, 'sparrow', { loop: [0, end], path: path.map((p) => ({ ...p, t: p.t + 0 })) }, { grow: late ? 0.9 : 1 });
}

/** A pigeon on the ground: pecks, turns, walks a few steps with its head going, and pecks again. */
function pigeon(id, [x, z], { yaw = 0, walk = [0.3, 0.1], lead = 0, grow = 1 } = {}) {
  const from = [x, 0, z], to = [x + walk[0], 0, z + walk[1]];
  const way = (Math.atan2(walk[0], walk[1]) * 180) / Math.PI;
  const part = [
    ...peck(0.2 + lead, from, yaw, { times: 3, deep: 34 }),
    { t: 1.9 + lead, at: from, yaw, stop: true }, { t: 2.4 + lead, at: from, yaw: way, stop: true },
    { t: 3.6 + lead, at: to, yaw: way, stop: true },
    ...peck(3.9 + lead, to, way + 18, { times: 2, deep: 34 }),
    { t: 5.3 + lead, at: to, yaw: way + 18, stop: true }, { t: 6 + lead, at: to, yaw: way - 180, stop: true },
    { t: 7.2 + lead, at: from, yaw: way - 180, stop: true }, { t: 8 + lead, at: from, yaw: yaw - 360 * Math.round((yaw - way + 180) / 360), stop: true },
  ];
  const path = lead > 0 ? [{ t: 0, at: from, yaw, stop: true }, ...part] : [{ t: 0, at: from, yaw, stop: true }, ...part];
  return bird(id, 'pigeon', { loop: [0, 8 + lead + 0.4], path: [...path, { ...path.at(-1), t: 8 + lead + 0.4 }], play: [{ t: 0, move: 'strut' }] }, { grow });
}

/** The pigeon that is named: it looks at the child, then struts round in a ring and bows, as a pigeon does to be seen. */
function proudPigeon(id) {
  const c = [feed.x, 0, feed.z];
  const path = [
    { t: 0, at: [c[0] - 0.25, 0, c[2] - 0.1], yaw: 62, stop: true },
    { t: 1.1, at: [c[0] + 0.05, 0, c[2] + 0.08], yaw: 40, stop: true },
    { t: 1.8, at: [c[0] + 0.05, 0, c[2] + 0.08], yaw: 28, stop: true },
  ];
  // Round on the spot in eight small turns, a bow with each.
  for (let i = 1; i <= 8; i += 1) {
    const t = 1.8 + i * 0.42;
    path.push({ t: t - 0.2, at: [c[0] + 0.05 + Math.sin(i * 0.78) * 0.06, 0, c[2] + 0.08], yaw: 28 + i * 45 - 22, pitch: 12 }, { t, at: [c[0] + 0.05, 0, c[2] + 0.08], yaw: 28 + i * 45, pitch: -2 });
  }
  const spot = [c[0] + 0.05, 0, c[2] + 0.08];
  path.push({ t: 5.8, at: spot, yaw: 388, stop: true }, ...peck(6.2, spot, 388, { times: 3, deep: 34 }), { t: 8.6, at: spot, yaw: 388, stop: true }, { t: 9.6, at: [c[0] - 0.25, 0, c[2] - 0.1], yaw: 422, stop: true }, { t: 10, at: [c[0] - 0.25, 0, c[2] - 0.1], yaw: 422, stop: true });
  return bird(id, 'pigeon', { loop: [0, 10], path, play: [{ t: 0, move: 'strut' }], calls: 4.8 }, { sound: 'pigeon.mp3' });
}

/** The parrot: down on the limb, and then its wings open wide, and beat, and fold: that is the bright feathers. */
const PARROT_UP = -0.41 * MODEL.parrot[1]; // its feet are this far over the foot of the model: its long tail hangs below the limb
function parrot(id, call = true) {
  const on = [B[0], B[1] + PARROT_UP, B[2]];
  return bird(id, 'parrot', {
    loop: [1.7, 9.2],
    path: [
      { t: 0, at: [2.3, 2.2 + PARROT_UP, -4.8], yaw: -70, pitch: 10 },
      { t: 0.6, at: [1.2, 1.85 + PARROT_UP, -3.9], yaw: -55, pitch: 0 },
      { t: 1.15, at: on, yaw: -34, pitch: -14, stop: true },
      { t: 1.6, at: on, yaw: -20, stop: true },
      { t: 1.7, at: on, yaw: -20, stop: true },
      { t: 2.1, at: on, yaw: 0, pitch: -6, stop: true },
      { t: 4.1, at: on, yaw: 0, pitch: -6, stop: true },
      { t: 4.7, at: on, yaw: 24, stop: true },
      { t: 6.4, at: on, yaw: 24, stop: true },
      { t: 7.2, at: on, yaw: -28, stop: true },
      { t: 8.6, at: on, yaw: -28, stop: true },
      { t: 9.2, at: on, yaw: -20, stop: true },
    ],
    play: [
      { t: 0, move: 'fly' }, { t: 1.05, move: 'fold', fade: 0.15 }, { t: 1.6, move: 'sit', fade: 0.2 },
      { t: 1.9, move: 'open', fade: 0.2 }, { t: 2.8, move: 'beat', fade: 0.15 }, { t: 4.0, move: 'fold', fade: 0.3 }, { t: 4.7, move: 'sit', fade: 0.3 },
    ],
    ...(call ? { calls: 4.9 } : {}),
  }, call ? { sound: 'parrot.mp3' } : {});
}

/** The hen: on her nest as she is named; then up, over the rim and off to one side, and there are her eggs. */
function hen(id) {
  const on = [nest.x, 0.05, nest.z], rim = [nest.x - 0.42, 0.3, nest.z + 0.14], off = [nest.x - 0.95, 0, nest.z + 0.2];
  return bird(id, 'hen', {
    loop: [3.9, 13.9],
    path: [
      { t: 0, at: on, yaw: -38, stop: true },
      { t: 1.35, at: on, yaw: -46, stop: true },
      { t: 1.85, at: [on[0], 0.26, on[2]], yaw: -62, stop: true, arc: 0.06 },
      { t: 2.35, at: rim, yaw: -74, arc: 0.04 },
      { t: 3.2, at: off, yaw: -66, stop: true },
      { t: 3.9, at: off, yaw: 34, stop: true },
      { t: 13.9, at: off, yaw: 34, stop: true },
    ],
    play: [{ t: 0, move: 'sit' }, { t: 1.75, move: 'walk', fade: 0.2 }, { t: 3.75, move: 'peck', fade: 0.4 }],
    calls: 4.6,
  }, { sound: 'hen.mp3' });
}
/** The hen at home on her nest, for the hello. */
const sittingHen = (id) => bird(id, 'hen', { path: [{ t: 0, at: [nest.x, 0.05, nest.z], yaw: -38, stop: true }], play: [{ t: 0, move: 'sit' }] });
/** The nest and the three eggs in it: they are under her from the start, and seen when she gets up. */
const eggs = (key) => [
  { id: `nest${key}`, model: 'realnest', position: at(nest.x, 0, nest.z), rotation: '0 25 0', scale: at(nest.grow, nest.grow, nest.grow), contact: true },
  ...[[-0.1, 0.07, 18, 64], [0.1, 0.09, -30, 70], [0, -0.08, 75, 60]].map(([dx, dz, turn, tip], i) => ({
    id: `egg${key}${i + 1}`, model: 'realegg', position: at(nest.x + dx, nest.floor, nest.z + dz), rotation: `${tip} ${turn} 0`, scale: '2.3 2.3 2.3', contact: false,
  })),
];
/** Her chicks, by the nest, hopping to her when she is down. */
function chick(id, x, z, late) {
  const to = [nest.x - 0.62 + late * 0.2, 0, nest.z + 0.5 + late * 0.06];
  const spots = Array.from({ length: 6 }, (_, i) => [x + ((to[0] - x) * i) / 5, 0, z + ((to[2] - z) * i) / 5, -80 + i * 8]);
  const go = hops(2.9 + late, spots, { long: 0.16, rest: 0.1, high: 0.05 });
  return bird(id, 'chick', { path: [{ t: 0, at: [x, 0, z], yaw: -55 + late * 60, stop: true }, { t: 2.6 + late, at: [x, 0, z], yaw: -55 + late * 60, stop: true }, ...go.path, { t: go.end + 0.5, at: to, yaw: -120 + late * 90, stop: true }], play: [{ t: 0, move: 'cheep' }] });
}

/**
 * The owl: it sits quite still on the limb, and only its head goes round.
 * (The scan was made looking over its left shoulder: a head turned by -65 is
 * looking at the child.)
 */
function owl(id) {
  return bird(id, 'owl', {
    path: [{ t: 0, at: [B[0], B[1] - 0.13, B[2]], yaw: 20, stop: true }],
    bob: { high: 0.004, every: 3.4 },
    calls: 4.9,
  }, { sound: 'owl.mp3', flex: { kind: 'head', from: 0.28, to: 0.35, at: '-0.052 0.067', tint: '1.35 1.35 1.4', looks: '0 -65, 1.5 -108, 2.5 -15, 3.7 -65, 5.2 -100, 6.2 -25, 7.6 -65', every: 9 } });
}

/** The duck: on the lake, across in front of the child, tail up to feed, and round again. */
const AFLOAT = lake.level - 0.1 * MODEL.duck[1];
const DUCK_UP = [5.1, 7.0];
function duck(id, call = true) {
  const y = AFLOAT;
  return bird(id, 'duck', {
    loop: [0, 13.2],
    bank: 0.35,
    bob: { high: 0.012, every: 1.5 },
    path: [
      { t: 0, at: [0.1, y, -5.9] },
      { t: 1.4, at: [0.95, y, -5.15] },
      { t: 2.8, at: [1.95, y, -5.0] },
      { t: 4.1, at: [2.6, y, -5.7], },
      { t: 4.9, at: [2.15, y, -6.3], yaw: 250, stop: true },
      { t: 5.35, at: [2.05, lake.level + 0.06, -6.35], yaw: 250, pitch: 82, stop: true },
      { t: 5.75, at: [2.05, lake.level + 0.09, -6.35], yaw: 243, pitch: 74, stop: true },
      { t: 6.15, at: [2.05, lake.level + 0.05, -6.35], yaw: 257, pitch: 84, stop: true },
      { t: 6.55, at: [2.05, lake.level + 0.09, -6.35], yaw: 250, pitch: 76, stop: true },
      { t: 7.0, at: [2.0, y, -6.36], yaw: 250, stop: true },
      { t: 8.2, at: [1.1, y, -6.9], yaw: 246 },
      { t: 10.2, at: [-0.5, y, -7.4], yaw: 280 },
      { t: 11.9, at: [-0.8, y, -6.7], yaw: 395 },
      { t: 13.2, at: [0.1, y, -5.9] },
    ],
    play: [{ t: 0, move: 'paddle' }],
    ...(call ? { calls: 7.1 } : {}),
  }, call ? { sound: 'duck.mp3' } : {});
}
const duckWater = (id) => [
  water(`${id}Wake`, 'wake', { of: id, level: lake.level, every: 0.34, life: 3.2, from: 0.5, to: 2.5 }),
  water(`${id}Dip`, 'splash', { during: `${DUCK_UP[0]} ${DUCK_UP[0]}`, loop: '0 13.2', drops: 26, size: 0.035, high: 0.35, wide: 0.5, rings: 4, across: 1.9, seed: 9 }, 2.05, lake.level, -6.35),
];

/** The eagle: past the child close enough to feel, and then up, and up, going round. */
function eagle(id) {
  const top = { x: -1.5, y: 14.5, z: -25, r: 6.5 };
  const ring = (a) => [top.x + Math.cos(a) * top.r, top.y, top.z + Math.sin(a) * top.r];
  const path = [
    { t: 0, at: [-3.6, 2.5, -6.2] },
    { t: 1.0, at: [-0.7, 2.0, -4.6] },
    { t: 1.9, at: [2.0, 2.6, -5.4] },
    { t: 3.0, at: [4.4, 4.8, -10] },
    { t: 4.2, at: [3.4, 8.2, -16.4] },
    { t: 5.4, at: [-0.5, 11.2, -18.6] },
  ];
  // Round its circle overhead, a wide slow turn to the left.
  const STEPS = 12, LAP = 11;
  for (let i = 0; i <= STEPS; i += 1) path.push({ t: 6.8 + (i / STEPS) * LAP, at: ring(1.9 + (i / STEPS) * Math.PI * 2) });
  return bird(id, 'eagle', {
    loop: [6.8, 6.8 + LAP], nose: 180, bank: -0.9, climb: -0.6, path,
    play: [
      { t: 0, move: 'fly' }, { t: 0.9, move: 'soar', fade: 0.35 }, { t: 1.9, move: 'fly', fade: 0.35 }, { t: 5.6, move: 'soar', fade: 0.5 },
      { t: 10.4, move: 'fly', fade: 0.5 }, { t: 12.7, move: 'soar', fade: 0.5 },
    ],
  });
}

/** Flamingos wading: each stands in the shallows and dips its head in its own time. */
function flamingo(id, x, z, yaw, from, grow = 1) {
  const score = { path: [{ t: 0, at: [x, lake.level - 0.2, z], yaw, stop: true }, { t: 5, at: [x, lake.level - 0.2, z], yaw: yaw + 8, stop: true }, { t: 10, at: [x, lake.level - 0.2, z], yaw, stop: true }], loop: [0, 10], play: [{ t: 0, move: 'wade' }] };
  const made = bird(id, 'flamingo', score, { grow });
  // Each begins somewhere else in the one movement the model has (it dips its head two seconds in).
  made.perform.moves = { lead: { clip: 'Animation', from, to: 16, speed: 1, once: true }, wade: { clip: 'Animation', from: 0, to: 16, speed: 1 } };
  made.perform.loop = undefined;
  made.perform.path = [{ t: 0, at: made.perform.path[0].at, yaw, stop: true }];
  made.perform.play = [{ t: 0, move: 'lead' }, { t: round(16 - from), move: 'wade', fade: 0.2 }];
  return made;
}
const FLOCK = [['', 1.65, -5.1, -48, 14.3, 1], ['2', 3.6, -5.9, 40, 9.5, 0.94], ['3', 2.5, -7.9, 70, 12.2, 1.03], ['4', 5.3, -6.9, -80, 1.2, 1], ['5', 0.7, -9.0, 55, 4.4, 0.97], ['6', 4.3, -9.2, -30, 7.4, 1.02]];

/** The penguin, on its own shore. All its places are measured from where the child is there. */
const SEA = { x: 1.3, z: -13.4, radius: 8.5, stretch: 1.9 };
const PEN = { dive: 6.15, out: 13.2 };
function penguin(id) {
  const p = (x, y, z) => [ice.x + x, y, ice.z + z];
  const w = lake.level - 0.28;
  return bird(id, 'penguin', {
    loop: [0, 16.2],
    path: [
      { t: 0, at: p(-1.25, 0, -3.55), yaw: 62 },
      { t: 1.5, at: p(-0.1, 0, -3.1), yaw: 40, stop: true },
      { t: 1.85, at: p(-0.1, 0, -3.1), yaw: 0, stop: true },
      // It flaps as hard as it can, and hops, and comes down again every time.
      { t: 2.1, at: p(-0.1, 0, -3.1), yaw: 0, stop: true, arc: 0.16 },
      { t: 2.5, at: p(-0.1, 0, -3.1), yaw: 4, stop: true },
      { t: 2.7, at: p(-0.1, 0, -3.1), yaw: 4, stop: true, arc: 0.2 },
      { t: 3.15, at: p(-0.05, 0, -3.1), yaw: -4, stop: true },
      { t: 3.3, at: p(-0.05, 0, -3.1), yaw: -4, stop: true, arc: 0.13 },
      { t: 3.65, at: p(-0.05, 0, -3.1), yaw: 0, stop: true },
      // Never mind. Round to the water, down to the edge, and in.
      { t: 4.1, at: p(-0.05, 0, -3.1), yaw: 10, stop: true },
      { t: 4.6, at: p(0.1, 0, -3.15), yaw: 145 },
      { t: 5.6, at: p(0.75, 0.02, -4.35), yaw: 152, stop: true, arc: 0.5 },
      { t: PEN.dive, at: p(1.35, w, -5.9), yaw: 155, pitch: 42 },
      { t: 6.7, at: p(1.75, w - 0.12, -6.9), yaw: 150, pitch: 6 },
      { t: 7.6, at: p(2.9, w, -7.5), yaw: 75, pitch: 0, arc: 0 },
      { t: 8.5, at: p(3.7, w, -6.5), yaw: -10 },
      { t: 9.4, at: p(2.9, w, -5.7), yaw: -95, arc: 0.55 },
      { t: 10.1, at: p(1.5, w, -5.8), yaw: -95, pitch: 8 },
      { t: 11.0, at: p(-0.1, w, -6.6), yaw: -115 },
      { t: 12.0, at: p(-1.6, w, -6.9), yaw: -80 },
      { t: 12.7, at: p(-2.35, w, -6.1), yaw: 0, arc: 0.55 },
      { t: PEN.out, at: p(-2.2, 0, -4.3), yaw: 12, stop: true },
      { t: 13.6, at: p(-2.2, 0, -4.3), yaw: 40, stop: true },
      { t: 15.4, at: p(-1.6, 0, -3.7), yaw: 60 },
      { t: 16.2, at: p(-1.25, 0, -3.55), yaw: 62 },
    ],
    play: [
      { t: 0, move: 'walk' }, { t: 1.5, move: 'stand' }, { t: 1.95, move: 'flap', fade: 0.15 }, { t: 3.7, move: 'stand' },
      { t: 4.2, move: 'walk' }, { t: 5.6, move: 'swim', fade: 0.25 }, { t: 12.95, move: 'stand', fade: 0.3 }, { t: 13.6, move: 'walk' },
    ],
  });
}

/** The shore of ice the penguin is on. It is a lesson thing and not part of the land, so it is only there on the penguin's own step. */
function iceShore() {
  const p = (x, y, z) => at(ice.x + x, y, ice.z + z);
  const still = { contact: false, castShadow: false };
  return [
    { id: 'iceFloor', build: 'snowfloor', ...still, params: { radius: 95, lift: 0.03, sky: 0.5, color: '#f2f8fd' }, position: p(0, 0, 0) },
    { id: 'iceSea', build: 'waterbody', ...still, params: { shape: 'pond', radius: SEA.radius, stretch: SEA.stretch, color: '#0f4e78', mud: '#e6f4fb', rim: 0.5, trees: 1.2, flow: 0.07 }, position: p(SEA.x, 0.02, SEA.z) },
    {
      id: 'iceBlocks', build: 'icebergs', contact: false,
      params: {
        seed: 3,
        pieces: [
          '-3.2 0 -5.3 1.7 0.95 1.3 20 b', '-4.3 0 -4.3 1.2 0.6 1.1 70 b', '-3.9 0 -5.9 1.1 1.35 1 130 b', '3.6 0 -4.6 1.4 0.65 1.1 40 b', '4.9 0 -5.2 1.9 1.25 1.4 110 b', '5.6 0 -5.6 1.2 1.7 1.1 15 b', '6.3 0 -4.3 1.1 0.5 1 10 b',
          '-1.8 0.02 -9.8 2.6 0.2 1.9 30 f', '5.2 0.02 -10.4 3.4 0.24 2.4 80 f', '0.6 0.02 -13.8 3.2 0.2 2.2 140 f', '8.6 0.02 -8.6 2.1 0.2 1.6 10 f', '-6.8 0.02 -12 3.6 0.26 2.6 55 f',
          '-11 0 -25 13 3.4 7 12 b', '-13.5 0 -27 6 8.2 6 50 b', '-8 0 -28 5 5.2 5 100 b', '3.5 0 -30 17 3 7 170 b', '1 0 -31 6.5 9.6 6 20 b', '6.5 0 -31 7 6.2 6 75 b', '17 0 -27 14 3 7 30 b', '20 0 -29 7 7.4 6 110 b', '-27 0 -22 12 5 8 60 b', '31 0 -20 12 4.4 8 100 b',
          '-12.5 0 -7 4.6 2.4 3.8 25 b', '-14.5 0 -9 3.4 3.8 3 80 b', '16.5 0 -7.5 5 2.6 4 80 b', '18 0 -10 3.4 4.2 3 10 b', '-9 0 6 4 2 3.2 60 b', '10 0 8 4.6 2.4 3.6 10 b',
        ].join(', '),
      },
      position: p(0, 0, 0),
    },
    { id: 'iceDrifts', build: 'drifts', contact: false, castShadow: false, params: { count: 22, inner: 7, outer: 34 }, position: p(0, 0.03, 14) },
    { id: 'iceFlakes', build: 'snowfall', contact: false, castShadow: false, params: { count: 260, radius: 9, speed: 0.4 }, position: p(0, 0, -11.5) },
  ];
}
const penguinWater = (id) => [
  water(`${id}Splash`, 'splash', { during: `${PEN.dive - 0.02} ${PEN.dive - 0.02}`, loop: '0 16.2', drops: 110, size: 0.075, high: 1.25, wide: 1.2, rings: 5, across: 3.6, seed: 2 }, ice.x + 1.35, 0.1, ice.z - 5.9),
  water(`${id}Leap`, 'splash', { during: '10.08 10.08', loop: '0 16.2', drops: 70, size: 0.065, high: 0.8, wide: 0.9, rings: 4, across: 2.8, seed: 7 }, ice.x + 1.5, 0.1, ice.z - 5.8),
  water(`${id}Out`, 'splash', { during: '12.72 12.72', loop: '0 16.2', drops: 34, size: 0.04, high: 0.5, wide: 0.6, rings: 4, across: 2, seed: 8 }, ice.x - 2.35, 0.1, ice.z - 6.1),
  water(`${id}Wake`, 'wake', { of: id, level: 0.1, every: 0.3, life: 2.8, from: 0.45, to: 2.4, during: `${PEN.dive} 12.7` }),
];

/* -------------------------------------------------------------- the steps -- */

/**
 * The ten birds, in the order the lesson says them. The colour of each name
 * is in bird-plan.js. `say` is the line the voice speaks. `sign` moves the
 * name from its usual place (metres), so that it hangs over the bird it names.
 */
const BIRDS = [
  { id: 'crow', word: 'CROW', hindi: 'कौआ', cast: () => [crow('crow')], say: { en: 'This is a crow. The crow is black.', hi: 'यह कौआ है। कौआ काला होता है।' } },
  {
    id: 'sparrow', word: 'SPARROW', hindi: 'गौरैया', sign: { x: -0.75, y: -0.25 },
    cast: () => [...sparrow('sparrow'), groundSparrow('sparrow2', -0.1, -2.75), groundSparrow('sparrow3', 0.7, -3.2, true)],
    say: { en: 'This is a sparrow. It is a little bird.', hi: 'यह गौरैया है। यह छोटी चिड़िया है।' },
  },
  {
    id: 'pigeon', word: 'PIGEON', hindi: 'कबूतर', sign: { x: 0.8, y: -0.85 },
    cast: () => [
      { id: 'grain', build: 'grain', contact: false, castShadow: false, params: { count: 90, width: 2.9, depth: 1.1, seed: 4 }, position: at(feed.x, 0.012, feed.z - 0.1) },
      proudPigeon('pigeon'),
      pigeon('pigeon2', [-0.35, -3.5], { yaw: 70, walk: [0.28, 0.16], lead: 0.3, grow: 0.95 }),
      pigeon('pigeon3', [1.6, -3.4], { yaw: -60, walk: [-0.2, 0.22], lead: 0.9, grow: 0.97 }),
      pigeon('pigeon4', [1.85, -2.75], { yaw: -110, walk: [0.1, -0.3], lead: 0.1, grow: 0.92 }),
    ],
    say: { en: 'This is a pigeon. The pigeon is grey.', hi: 'यह कबूतर है। कबूतर सलेटी रंग का होता है।' },
  },
  { id: 'parrot', word: 'PARROT', hindi: 'तोता', cast: () => [parrot('parrot')], say: { en: 'This is a parrot. The parrot has bright feathers.', hi: 'यह तोता है। तोते के पंख रंग-बिरंगे हैं।' } },
  {
    id: 'hen', word: 'HEN', hindi: 'मुर्गी', sign: { x: 1.5, y: -0.85 },
    cast: () => [hen('hen'), ...eggs(''), chick('chick1', nest.x + 0.15, nest.z + 0.62, 0), chick('chick2', nest.x + 0.6, nest.z + 0.42, 0.5)],
    say: { en: 'This is a hen. The hen lays eggs.', hi: 'यह मुर्गी है। मुर्गी अंडे देती है।' },
  },
  {
    id: 'owl', word: 'OWL', hindi: 'उल्लू', sign: { y: 0.15 },
    cast: () => [
      owl('owl'),
      { id: 'night', build: 'nightfall', contact: false, castShadow: false, params: {}, position: '0 0 0' },
      { id: 'fireflies', build: 'fireflies', contact: false, castShadow: false, params: {}, position: at(1, 0, -5) },
    ],
    say: { en: 'This is an owl. The owl is awake at night.', hi: 'यह उल्लू है। उल्लू रात को जागता है।' },
  },
  { id: 'duck', word: 'DUCK', hindi: 'बत्तख', sign: { x: 1.3, y: -0.9 }, cast: () => [duck('duck'), ...duckWater('duck')], say: { en: 'This is a duck. The duck swims in water.', hi: 'यह बत्तख है। बत्तख पानी में तैरती है।' } },
  { id: 'eagle', word: 'EAGLE', hindi: 'चील', sign: { x: 3.05, y: -2.3 }, cast: () => [eagle('eagle')], say: { en: 'This is an eagle. The eagle flies very high.', hi: 'यह चील है। चील बहुत ऊँचा उड़ती है।' } },
  {
    id: 'flamingo', word: 'FLAMINGO', hindi: 'राजहंस', sign: { x: 1.9, y: 0.1 },
    cast: () => FLOCK.map(([n, x, z, yaw, from, grow]) => flamingo(`flamingo${n}`, x, z, yaw, from, grow)),
    say: { en: 'This is a flamingo. The flamingo is pink.', hi: 'यह राजहंस है। राजहंस गुलाबी होता है।' },
  },
  {
    id: 'penguin', word: 'PENGUIN', hindi: 'पेंगुइन', sign: { x: ice.x + 0.3, y: -0.55, z: ice.z }, stand: at(ice.x, 0, ice.z),
    cast: () => [penguin('penguin'), ...penguinWater('penguin'), ...iceShore()],
    say: { en: 'This is a penguin. The penguin cannot fly.', hi: 'यह पेंगुइन है। पेंगुइन उड़ नहीं सकता।' },
  },
];

/** The step that says hello: the lake with everybody at home, each where the child will meet it. */
const HELLO = {
  word: 'BIRDS', hindi: 'पक्षी',
  cast: () => [
    parrot('helloParrot', false),
    duck('helloDuck', false), ...duckWater('helloDuck').slice(0, 1),
    sittingHen('helloHen'), eggs('Hello')[0],
    groundSparrow('helloSparrow', -0.2, -2.75),
    pigeon('helloPigeon', [0.55, -3.45], { yaw: -40, walk: [-0.3, 0.1], lead: 0.2 }),
    flamingo('helloFlamingo', 3.5, -7.2, -70, 9.5), flamingo('helloFlamingo2', 4.8, -8.4, 60, 2.6),
  ],
  say: { en: 'Hello kids! Today we will learn the names of birds.', hi: 'नमस्ते बच्चो! आज हम पक्षियों के नाम सीखेंगे।' },
};

/**
 * How long a step stays up, in milliseconds. Each bird is named, shows what is
 * said of it, and then calls, once the voice has finished; the duck quacks as
 * it comes up from feeding, and the penguin has its swim. `content:timing`
 * lengthens any its clip outlasts.
 */
const LENGTH = { hello: 7500, bird: 9500, owl: 10500, duck: 10500, penguin: 14500 };

/* -------------------------------------------------------------- the place -- */

const limbs = plan.limbs.map((limb) => limb.map((p) => p.join(' ')).join(', ')).join(' | ');
const far = { contact: false, castShadow: false };
const props = [
  { build: 'dunes', position: '0 0 0', ...far, _comment: 'Low hills all round the lake.', params: { texture: 'earth', radius: 125, inner: 50, height: 8, repeat: 52, arc: 360, facing: 0, seed: 27, matte: true, segments: 120 } },
  { build: 'treeline', position: '0 0 0', ...far, _comment: 'Trees on the far shore and round behind.', params: { model: 'realmangotreefar', count: 26, inner: 54, outer: 84, arc: 360, facing: 0, height: 10, seed: 23 } },
  { build: 'waterbody', position: at(lake.x, 0, lake.z), ...far, _comment: 'The lake: its near shore is four and a half metres ahead of the child.', params: { shape: 'pond', radius: lake.radius, stretch: lake.stretch, color: '#1f5560', rim: 2.4, trees: 4 } },
  { build: 'pondlife', position: at(lake.x, 0, lake.z), contact: false, params: { radius: lake.radius, stretch: lake.stretch, reeds: 22, tufts: 46, pads: 16, flies: 2, clear: 96, seed: 14 } },
  { build: 'oldbough', position: '0 0 0', contact: false, _comment: 'The dead tree the crow, the parrot and the owl come down on. Its limbs are `limbs` in bird-plan.js.', params: { limbs, seed: 5 } },
  { model: 'realbirdbath', position: at(bath.x, 0, bath.z), rotation: '0 15 0', scale: at(bath.wide, bath.tall, bath.wide) },
  { build: 'watertop', position: at(bath.x, bath.water, bath.z), ...far, _comment: 'The water in the bird bath.', params: { radius: 0.47, color: '#7fc4da', opacity: 0.82 } },
  { model: 'reallotus', position: at(-3.9, lake.level + 0.01, -7.4), rotation: '0 68 0', scale: '1.5 1.5 1.5', ...far },
  { model: 'reallotus', position: at(5.6, lake.level + 0.01, -6.4), rotation: '0 126 0', scale: '1.35 1.35 1.35', ...far },
  { model: 'reallotus', position: at(6.8, lake.level + 0.01, -7.6), rotation: '0 20 0', scale: '1.6 1.6 1.6', ...far },
  { model: 'reallotus', position: at(-5.3, lake.level + 0.01, -8.8), rotation: '0 200 0', scale: '1.3 1.3 1.3', ...far },
  { model: 'realcattail', position: '-5.1 0 -5.4', rotation: '0 20 0', scale: '1.1 1.1 1.1', contact: false },
  { model: 'realcattail', position: '-6.4 0 -6.2', rotation: '0 140 0', scale: '1 1 1', contact: false },
  { model: 'realcattail', position: '6.9 0 -5.1', rotation: '0 80 0', scale: '1.1 1.1 1.1', contact: false },
  { model: 'realcattail', position: '8.3 0 -5.7', rotation: '0 200 0', scale: '1 1 1', contact: false },
  { model: 'realboulder', position: '5.1 -0.06 -4.2', rotation: '0 30 0', scale: '1.35 1 1.2' },
  { model: 'realboulder', position: '-4.3 -0.05 -3.9', rotation: '0 200 0', scale: '1.2 1 1.1' },
  { model: 'realrocks', position: '3.9 0 -4.1', rotation: '0 40 0', scale: '0.9 0.9 0.9', castShadow: false },
  { model: 'realrocks', position: '-0.9 0 -4.25', rotation: '0 160 0', scale: '0.8 0.8 0.8', castShadow: false },
  { model: 'realmangotree', position: '-12.5 0 -5', rotation: '0 40 0', scale: '1.2 1.2 1.2', contact: false },
  { model: 'realmangotree', position: '13.5 0 -2.5', rotation: '0 250 0', scale: '1.15 1.15 1.15', contact: false },
  { model: 'realmangotree', position: '-9 0 10', rotation: '0 130 0', scale: '1.1 1.1 1.1', ...far },
  { model: 'realmangotree', position: '8 0 12.5', rotation: '0 80 0', scale: '1.15 1.15 1.15', ...far },
  { build: 'grassfield', position: '0 0 0', ...far, params: { count: 130, inner: 2.6, outer: 24, height: 0.3, seed: 8, avoid: ['2.5 -21.5 17.8', '-10 -18 14.5', '15 -18 14.5', '0.5 -2.95 1.9', '1.3 -2.8 1.2', '-0.95 -2.8 1'] } },
];

const stage = {
  id: STAGE,
  _comment:
    'A lake that birds come to, on a bright morning: the near shore is just ahead of the child, with a dead tree leaning over the water, a stone bird bath and a hen\'s nest on the bank, reeds and lotus to the sides, and low hills beyond. ' +
    'Made for the birds lesson. Where everything stands is `lakePlan` in app/src/builders/bird-plan.js. ' +
    'The penguin\'s shore of ice is not here: it is in the lesson, 420 m off to the right, and only there on its own step. ' +
    'WRITTEN BY tools/build/birds.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, turn: -116, _comment: 'Turned so the bright spot in the photographed sky is where the sun light below comes from.' },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 42 },
  sun: { position: '-11.8 11.7 7', color: '#fff1da', intensity: 2.2, _comment: 'Low and to the child\'s left, a little behind them, and much stronger than the sky: everything throws a clear shadow to the right.' },
  light: { sky: '#dde7ee', ground: '#6b6a48', intensity: 0.17 },
  fog: { color: '#d6dfe4', near: 36, far: 122 },
  shadows: true,
  shadow: { extent: 15, mapSize: 3072, centre: '0.4 0 -4.5', _comment: 'A box round the near shore, where every bird is: the shadow of a wing is sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------------- the lesson -- */

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places ten birds, their companions
 * and a lake full for the hello, and shows one bird's step at a time.
 */
const BUDGET = {
  triangles: 580000,
  drawCalls: 190,
  distinctProps: 12,
  why:
    'Every bird of every step is placed, and a step shows one of them with its companions; the checker counts them all at once, and twice over because the lake has sun shadows. ' +
    'The most on show at once is the flamingos, six of them, about 80,000 triangles. ' +
    'More than four models stand round the lake (bird bath, lotus, bulrush, boulder, stones, mango trees near and far): a lake shore is the things on it.',
};

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const sign = signs(font, plan);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

function shown(name, cast, say, length, more = {}) {
  objects.push(...name, ...cast);
  step(say, length, { show: [...name, ...cast].map((one) => one.id), ...more });
}

// "Hello kids!": the lake, and everybody on it.
shown(sign('Hello', HELLO.word, HELLO.hindi, BIRD_COLOURS.hello), HELLO.cast(), HELLO.say, LENGTH.hello);
// "This is a crow. The crow is black.": the one bird, doing what is said of it, and its name over it.
for (const one of BIRDS) {
  shown(sign(cap(one.id), one.word, one.hindi, BIRD_COLOURS[one.id], one.sign), one.cast(), one.say, LENGTH[one.id] ?? LENGTH.bird, one.stand ? { stand: one.stand } : {});
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Ten birds at a lake, one at a time, each where that bird is found and doing what the voice says of it. ' +
    '"Hello kids!" first, over the lake with several of them at home. Then the crow flies in and lands and caws; the sparrow bathes in the bird bath; pigeons peck up grain; the parrot lands and opens its bright wings; ' +
    'the hen gets up off her eggs; night falls for the owl, which looks about with only its head; the duck swims and goes tail-up; the eagle sweeps past and climbs out of reach; flamingos wade; ' +
    'and the penguin, on its own shore of ice (the view goes dark and the child is there), flaps and hops and cannot fly, and dives in and swims. ' +
    'Birds near the child are about two and a half times life size, all alike, so the sparrow is still the little one. ' +
    'Every movement runs on the lesson\'s clock: it is the same on every headset and stops on Pause (app/src/behaviours/perform.js). ' +
    'There is no peacock: the library has no realistic one. ' +
    'Words, layout and the place all come from `node tools/build/birds.js`: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
