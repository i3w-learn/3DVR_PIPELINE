#!/usr/bin/env node
/**
 * Lay the birds lesson out in the birds' tree.
 *
 *   node tools/build/birds.js     rewrites app/stages/birdtree.json
 *                                 and app/lessons/eng-nur-birds.json
 *
 * The lesson is the names of ten birds: "Hello kids!", then ONE bird at a
 * time, and the voice says what it is and one thing about it. Eleven steps.
 *
 * ## One tree on a plain page
 *
 * The lesson used to be a lake with hills, clouds, reeds, boulders and a bird
 * bath, and each bird was a small thing somewhere in it, with its name hung
 * high in the sky. A name is learnt from one bird, big and near, with nothing
 * else to look at. So the place is now one soft blue page and one tree on it,
 * and the tree is the frame of the picture and not the picture: its trunk
 * stands at the left edge, its leaves hang over the top corner, and two boughs
 * come from it across the page, over a strip of turf with a little pond in it
 * (app/src/builders/birdtree.js).
 *
 * ## The story the child sees
 *
 * Every bird comes to the SAME place to be named: the end of the low bough,
 * two metres in front of the child and a little under their eyes, against the
 * plain page, with its name beside it. They are picture-book birds, far bigger
 * than life: the one being named is about four tenths of the height of the
 * picture (the sparrow three tenths: it is the little one), turned so that
 * its face and its eye are seen. The birds that walk and swim come to the turf
 * and the pond just beside the bough's end. So a child always knows where to
 * look, and the bird of the moment is always the biggest thing in the picture.
 *
 * When the next bird is named, the one before has gone to a place of its own,
 * small, on the upper bough or the far water, and sits there quietly, washed
 * paler towards the page. So the tree fills up, one bird at a time, and at the
 * end all ten are there together:
 *
 *   crow      flies in, lands and caws
 *   sparrow   comes down, hops along the bough and fluffs itself: the little one
 *   pigeon    comes down, struts along the bough, bows and turns about
 *   parrot    flies in and lands, then opens its wings wide: the bright feathers.
 *             It is the green parakeet with the red beak that every child here
 *             calls a parrot (plumage.js gives the macaw of the library its coat)
 *   hen       gets up off her nest on the turf, and there are three white eggs
 *   owl       the page turns to night, the moon comes up, and it looks about
 *   duck      swims round the pond, goes tail-up to feed, and quacks
 *   eagle     stoops from high in the sky to the water in front of the child,
 *             hangs there on its great wings, and climbs away to go round, far up
 *   flamingo  wades through the pond on its long legs, head high, then feeds
 *   penguin   comes in on a floe of ice; it flaps and hops and cannot fly
 *
 * What each bird does is a score of places and moves in seconds of its step
 * (app/src/behaviours/perform.js). The name is said in the first second and a
 * half and the one fact about it from then to the fourth second, in all four
 * languages, so each score has the bird arriving in the first and doing its
 * fact in the second. At a score's second 0 the bird is already in the
 * picture and on its way, because that is what a step opened while the
 * teacher has paused shows.
 *
 * There is no peacock: no line of the voice names one, and the library has no
 * good one.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Marathi
 * and Odia come from raw/translations/, as they do for every lesson. A clip is
 * named after its step (eng-nur-birds-s07.mp3), so adding or moving a step
 * means recording again from that step on. The words are the ones the lesson
 * has always had, so their recordings still fit.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { BIRD_COLOURS } from '../../app/src/builders/bird-plan.js';
import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, round, tidy } from '../lib/score.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'eng-nur-birds';
const STAGE = 'birdtree';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/* ---------------------------------------------------------------- the place */

/** The one colour of the page, and the colour it turns for the owl's night. */
const PAGE = '#cfe8f6';
const NIGHT = '#223a7a';

/** The top of the turf, where a bird that walks stands, and the top of the water in the pond, a step down from it. */
const TURF = 0.42;
const BANK = { from: -7.6, to: 6.4, front: -0.95, back: -4.6, height: TURF, pondFrom: 0, pondTo: 5.4, pondBack: 2.95, under: 0.22, beach: 0.42, pads: '0.9 -3.72 0.13, 1.75 -3.62 0.1, 3.4 -3.3 0.14, 4.3 -2.7 0.13, 3.95 -3.7 0.1' };
const WATER = TURF - BANK.under;
const POND = { x0: BANK.pondFrom, x1: BANK.pondTo, front: BANK.front, back: BANK.front - BANK.pondBack, bed: 0.09 };

/**
 * The tree: each limb a line of `x y z thickness`. The child sits at 0 0 0 and
 * looks along -z. The tree is the frame of the picture and not the picture:
 * its trunk stands well to the left, at the edge of what the child sees
 * without turning, and its leaves hang over the top corner. Two boughs come
 * from it across the picture. The low one ends two metres in front of the
 * child, a little to the left of straight ahead and under the height of their
 * eyes: a bird as tall as a child's arm is long stands on it and fills the
 * picture. The upper one, behind and above, is where the birds already named
 * sit.
 */
const LIMBS = {
  trunk: [[-3.04, 0.3, -2.45, 0.42], [-2.98, 1.0, -2.45, 0.34], [-2.95, 1.8, -2.46, 0.29], [-2.97, 2.6, -2.48, 0.24], [-3.04, 3.3, -2.5, 0.18], [-3.14, 3.9, -2.52, 0.1], [-3.2, 4.3, -2.54, 0.05]],
  near: [[-2.98, 0.8, -2.47, 0.2], [-2.5, 0.83, -2.42, 0.172], [-2.0, 0.83, -2.32, 0.152], [-1.6, 0.76, -2.22, 0.137], [-1.1, 0.64, -2.08, 0.125], [-0.52, 0.505, -1.95, 0.112], [-0.25, 0.52, -1.88, 0.075], [-0.05, 0.62, -1.87, 0.025]],
  upper: [[-2.98, 2.06, -2.5, 0.17], [-2.5, 2.11, -2.49, 0.135], [-2.1, 2.15, -2.49, 0.115], [-1.6, 2.19, -2.5, 0.09], [-0.9, 2.2, -2.5, 0.07], [-0.4, 2.24, -2.5, 0.045], [-0.12, 2.35, -2.5, 0.018]],
  top: [[-2.98, 2.9, -2.48, 0.12], [-2.5, 3.3, -2.44, 0.08], [-2.05, 3.6, -2.42, 0.03]],
  back: [[-3.04, 3.1, -2.5, 0.11], [-3.6, 3.5, -2.56, 0.07], [-4.0, 3.85, -2.6, 0.03]],
};
/** The bunches of leaves, each `x y z radius`: a crown over the trunk, hanging into the top corner of the picture, a sprig at the end of each bough, and a bunch where each bough leaves the trunk (two round limbs meet in a hard line; leaves grow there, and hide it). None is where a bird sits. */
const LEAVES = [
  [-3.15, 4.3, -2.55, 0.85], [-2.35, 3.75, -2.42, 0.66], [-4.0, 3.95, -2.62, 0.72], [-1.85, 3.5, -2.42, 0.46], [-2.7, 3.3, -2.3, 0.5], [-3.5, 3.4, -2.3, 0.55],
  [-0.12, 2.35, -2.5, 0.13], [-0.05, 0.62, -1.87, 0.1], [-2.58, 2.13, -2.31, 0.27], [-2.58, 0.87, -2.29, 0.25],
];

/** The top of the bark of a limb at one of its own points. */
const onLimb = (limb, i, lift = 0) => [limb[i][0], limb[i][1] + limb[i][3] + lift, limb[i][2]];
/** The top of a limb at any `x` along it. */
function onAt(limb, x) {
  let i = 0;
  while (i < limb.length - 2 && limb[i + 1][0] < x) i += 1;
  const a = limb[i], b = limb[i + 1], k = (x - a[0]) / (b[0] - a[0]);
  return [x, a[1] + a[3] + (b[1] + b[3] - a[1] - a[3]) * k, a[2] + (b[2] - a[2]) * k];
}
const nearAt = (x) => onAt(LIMBS.near, x);
const upperAt = (x) => onAt(LIMBS.upper, x);

/** Where the child's eyes are, for whatever must be square to them. */
const EYE = [0, 1.25, 0.2];
/** The turn that faces the child from a place. */
const toEye = (place) => (Math.atan2(EYE[0] - place[0], EYE[2] - place[2]) * 180) / Math.PI;

/** Where a bird is named: the end of the near bough, two metres from the child. */
const PERCH = onLimb(LIMBS.near, LIMBS.near.length - 3);
/**
 * Where each bird of the tree sits afterwards, in a row along the upper bough
 * and all within a small turn of the head: its place, and which way it looks
 * (three-quarters on, so it is a bird and not a shape; the owl's body is
 * turned away and its head looks back at the child, as it was scanned).
 */
const HOME = {
  owl: { at: upperAt(-1.72), yaw: toEye(upperAt(-1.72)) - 65 },
  parrot: { at: upperAt(-1.36), yaw: 34 },
  pigeon: { at: upperAt(-1.0), yaw: 42 },
  crow: { at: upperAt(-0.64), yaw: -38 },
  sparrow: { at: upperAt(-0.32), yaw: 32 },
};
/** The hen's nest on the turf in front of the bough's end, where she is named, and how many times life size it is; and the small one she keeps to afterwards. */
const NEST = { x: -0.42, z: -1.45, grow: 2.2, floor: 0.195 };
const NEST_HOME = { x: -1.25, z: -1.65, grow: 0.95 };
/** Where a swimmer is named, under the name, and where the duck and the flamingo keep to afterwards, at the back of the pond. */
const SWIM = { x: 1.1, z: -2.2 };
const DUCK_HOME = [2.25, -3.45], FLAMINGO_HOME = [2.8, -3.85];

/* ------------------------------------------------- the birds' own moves -- */

/**
 * The pieces of each model's own animation, by what the bird is doing in them
 * (found by looking at each clip moment by moment).
 */
const MOVES = {
  crow: {
    // The whole beat throws its wings as high again as the bird is long: wider than the picture has room for
    // under a name. `fly` is the lower half of the beat, level and down and level again; `glide` holds them level.
    fly: { clip: 'root|TakeOff', from: 7.8, to: 8.03, speed: 1.3, back: true },
    glide: { clip: 'root|TakeOff', from: 7.97, to: 8.06, speed: 0.3, back: true },
    beat: { clip: 'root|TakeOff', from: 7.44, to: 8.31, speed: 1.7 },
    flare: { clip: 'root|TakeOff', from: 10.05, to: 10.4, speed: 0.8, once: true },
    look: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 0.9 },
    caw: { clip: 'root|TakeOff', from: 4.55, to: 6.1, speed: 0.95, once: true },
    rest: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 0.45 },
  },
  pigeon: { strut: { clip: 'Animation', speed: 1.1 }, rest: { clip: 'Animation', from: 0, to: 0 } },
  parrot: {
    fly: { clip: 'Land', from: 0.73, to: 1.46, speed: 2.1, back: true },
    // Coming in under its name: the lower half of the beat, level and half up, never over its head.
    come: { clip: 'Land', from: 1.0, to: 1.24, speed: 1.3, back: true },
    fold: { clip: 'Land', from: 1.46, to: 2.35, speed: 1.5, once: true },
    sit: { clip: 'Land', from: 2.4, to: 2.9, speed: 0.4, back: true },
    open: { clip: 'Land', from: 0.1, to: 1.02, speed: 1, once: true },
    beat: { clip: 'Land', from: 0.88, to: 1.2, speed: 0.5, back: true },
    rest: { clip: 'Land', from: 2.4, to: 2.9, speed: 0.25, back: true },
  },
  hen: {
    sit: { clip: 'peck_idle2', from: 7.6, to: 8.6, speed: 0.5, back: true },
    walk: { clip: 'walk01', speed: 1 },
    peck: { clip: 'peck_idle2', from: 0.6, to: 7.4, speed: 1.1 },
    rest: { clip: 'peck_idle2', from: 7.6, to: 8.6, speed: 0.3, back: true },
  },
  duck: { paddle: { clip: 'walk', speed: 0.7 }, rest: { clip: 'walk', speed: 0.3 } },
  eagle: {
    fly: { clip: 'motion4', from: 0, to: 3.25, speed: 2.9 },
    // Its wings are longer than the child is tall: a whole beat near the ground puts them through the pond and over the name.
    // One beat of the clip is 0.65 s (up at 2.00, 2.65, 3.30; down between). `soar` holds the wings in the shallow V of
    // 2.55; `hover` goes slowly from there half way up and back, and never down.
    soar: { clip: 'motion4', from: 2.535, to: 2.56, speed: 0.02, back: true },
    hover: { clip: 'motion4', from: 2.52, to: 2.61, speed: 0.22, back: true },
  },
  flamingo: { tall: { clip: 'Animation', from: 3.8, speed: 1 }, wade: { clip: 'Animation', speed: 1 }, rest: { clip: 'Animation', speed: 0.35 } },
  penguin: {
    walk: { clip: 'Walk', speed: 1.25 },
    stand: { clip: 'Idle', speed: 1 },
    flap: { clip: 'Shake', from: 0.62, to: 1.34, speed: 2.4, back: true },
    preen: { clip: 'Preen', speed: 1 },
  },
};

/**
 * The models, and how many times its stored size each is shown: when it is
 * the bird being named, and afterwards in its own place. They are picture-book
 * birds, far bigger than life: the one being named stands two metres from the
 * child and is close to half the height of the picture (the sparrow is still
 * the little one, a third of it). Afterwards each is about half that size and
 * further off.
 */
const MODEL = {
  crow: ['realcrow', 4.3, 1.2], sparrow: ['realsparrow2', 5.6, 2.0], pigeon: ['realpigeon2', 3.5, 1.05], parrot: ['realparrot', 3.5, 1.0],
  hen: ['realhen', 2.0, 0.85], owl: ['realowl', 2.55, 0.75], duck: ['realduck', 3.5, 1.3], eagle: ['realeagle', 1.9, 1.3],
  flamingo: ['realflamingo', 1.33, 0.7], penguin: ['realpenguin', 1.9, 1.5],
};
/** How much smaller a bird is in its own place than when it is named. */
const back = (kind) => MODEL[kind][2] / MODEL[kind][1];

/** A bird named earlier is drawn part of the way to the page: there, and not asking to be looked at. */
const PALE = { color: PAGE, amount: 0.14 };
const DIM = { color: NIGHT, amount: 0.4 };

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

/** A thing that is built, stands on nothing and throws no shadow. */
const built = (id, build, params, x = 0, y = 0, z = 0, more = {}) => ({ id, build, contact: false, castShadow: false, params, position: at(x, y, z), ...more });

/* --------------------------------------------------------- their parts -- */

/**
 * To the end of the near bough: in over the pond, low under the name, and up
 * onto the bark, growing as it comes. A picture-book bird has picture-book
 * wings, wider than the child is tall: it comes from behind the pond so that
 * they are small while they are open, and it never crosses the name. At
 * second 0 it is already over the water and plain to see, because that is the
 * picture of a step opened while the teacher has paused. `t` is the second it
 * lands.
 */
const flyIn = (land, { t = 1.35, yaw = -42, lift = 0 } = {}) => [
  { t: 0, at: [1.5, 0.95 + lift, -4.6], size: 0.82 },
  { t: t * 0.55, at: [0.5, 0.86 + lift, -3.2], pitch: -8, size: 0.92 },
  { t, at: land, yaw, pitch: -20, size: 1, stop: true },
];

/** One hop after another along a line of points, each `long` seconds in the air and `rest` on its feet. Returns the path and the second it ends. */
function hops(from, spots, { long = 0.22, rest = 0.16, high = 0.12 } = {}) {
  const out = [];
  let t = from;
  spots.forEach(([x, y, z, yaw, wait], i) => {
    const last = i === spots.length - 1;
    out.push({ t, at: [x, y, z], yaw, stop: true });
    const gone = wait ?? rest;
    if (!last) { t += gone; out.push({ t, at: [x, y, z], yaw, stop: true, arc: high }); t += long; }
  });
  return { path: out, end: t };
}

/** A bow: the whole bird tips forward about its feet, `times` over, and stands up. */
const bow = (t, place, yaw, { deep = 30, times = 2, each = 0.4 } = {}) => {
  const out = [{ t, at: place, yaw, pitch: 0, stop: true }];
  for (let i = 0; i < times; i += 1) {
    out.push({ t: t + each * 0.55 + i * each, at: place, yaw, pitch: deep, stop: true }, { t: t + each + i * each, at: place, yaw, pitch: i === times - 1 ? 0 : deep * 0.4, stop: true });
  }
  return out;
};

/** A bird at home in the tree: one place, one quiet move, smaller, and drawn paler. */
const atHome = (id, kind, place, yaw, wash, { move = 'rest', more = {} } = {}) => bird(id, kind, {
  path: [{ t: 0, at: place, yaw, stop: true }],
  ...(MOVES[kind]?.[move] ? { play: [{ t: 0, move }] } : {}),
  wash, ...more,
}, { grow: back(kind) });

/**
 * The crow: in from the right, down on the bough as it is named; then it caws,
 * turns about with a hop, and caws the other way. It is a black bird, and a
 * black bird drawn this big is a black hole unless light is put on it: its own
 * picture is drawn brighter, its feathers are given a gloss, and the sky draws
 * a blue line round it (plumage.js).
 */
const CROW_LOOK = { tint: [1.45, 1.45, 1.62], plumage: { gloss: 0.42, rim: { color: '#bcd6ff', amount: 0.14, power: 3.2 } } };
function crow(id) {
  const on = PERCH, off = [on[0] + 0.1, on[1], on[2]];
  return bird(id, 'crow', {
    loop: [1.9, 10.9],
    path: [
      ...flyIn(on, { t: 1.3 }),
      { t: 1.65, at: on, yaw: -40, stop: true },
      { t: 1.9, at: on, yaw: -38, stop: true },
      { t: 3.25, at: on, yaw: -36, stop: true },
      { t: 3.6, at: on, yaw: 40, stop: true },
      { t: 6.4, at: on, yaw: 36, stop: true, arc: 0.16 },
      { t: 6.75, at: off, yaw: -44, stop: true },
      { t: 10.3, at: off, yaw: -40, stop: true, arc: 0.16 },
      { t: 10.65, at: on, yaw: -38, stop: true },
      { t: 10.9, at: on, yaw: -38, stop: true },
    ],
    play: [
      { t: 0, move: 'fly' }, { t: 0.8, move: 'glide', fade: 0.2 }, { t: 1.2, move: 'look', fade: 0.4 },
      { t: 4.3, move: 'caw' }, { t: 6.0, move: 'look' }, { t: 8.0, move: 'caw' }, { t: 9.6, move: 'look' },
    ],
    calls: 4.4,
    ...CROW_LOOK,
  }, { sound: 'crow.mp3' });
}

/**
 * The sparrow: down on the bough, three quick hops along it, a fluff of its
 * feathers and a peck: a little bird, and never still.
 *
 * The scan looks along its own +x and not at the child, with its head turned
 * back over its right shoulder. So its turns are counted from there
 * (`facing`: 0 is at the child, 90 to the child's right), a bow is a `roll`,
 * and it is kept turned a little away, where its face looks out at the child
 * over its shoulder: seen from the front its face is hidden.
 */
const FLUFF = [2.9, 3.7];
const facing = (turn) => turn - 90;
function sparrow(id) {
  const L = nearAt(-0.94), M = nearAt(-0.72), R = nearAt(-0.5);
  const dip = (list) => list.map(({ pitch, ...p }) => ({ ...p, roll: -(pitch ?? 0) }));
  const along = (from) => hops(from, [[...L, facing(102)], [...M, facing(106)], [...R, facing(120), 0.3]], { high: 0.2 });
  const first = along(1.3);
  const t1 = first.end;
  const there = hops(6.2, [[...R, facing(128)], [...M, facing(118)], [...L, facing(110), 0.5]], { high: 0.2 });
  const again = along(there.end + 1.0);
  const end = again.end + 0.4;
  const path = [
    ...flyIn(L, { t: 1.1, yaw: facing(102) }).map((p) => ({ ...p, pitch: 0 })),
    ...first.path,
    { t: t1 + 0.35, at: R, yaw: facing(125), stop: true },
    { t: FLUFF[0], at: R, yaw: facing(125), stop: true },
    { t: FLUFF[1], at: R, yaw: facing(125), stop: true },
    ...dip(bow(4.0, R, facing(125), { deep: 30, times: 1, each: 0.36 })),
    { t: 5.6, at: R, yaw: facing(128), stop: true },
    ...there.path,
    ...dip(bow(there.end + 0.15, L, facing(110), { deep: 30, times: 2, each: 0.34 })),
    ...again.path,
    { t: end, at: R, yaw: facing(125), stop: true },
  ];
  return bird(id, 'sparrow', { nose: -90, loop: [round(t1 + 0.35), round(end)], path, calls: 4.6 }, {
    sound: 'sparrow.mp3',
    flex: { kind: 'shake', from: 0, to: 0.08, amount: 13, period: 0.13, during: FLUFF.join(' '), every: round(end - t1 - 0.35) },
  });
}

/**
 * The pigeon: comes down on the bough, struts to its end with its head going
 * and bows to the child; then along the bough and back again, a bow at each
 * end. It is always seen from the side or three-quarters on, where a pigeon is
 * a round grey bird: straight on it is a thin shape, so it only turns through
 * that.
 */
function pigeon(id) {
  const a = nearAt(-0.3), on = PERCH, far = nearAt(-0.72);
  const path = [
    ...flyIn(a, { t: 1.15, yaw: -72 }).map((p, i) => (i === 2 ? { ...p, pitch: 0 } : { ...p, pitch: 8 })),
    { t: 1.8, at: on, yaw: -76, stop: true },
    { t: 2.15, at: on, yaw: 38, stop: true },
    ...bow(2.4, on, 38, { deep: 22, times: 3, each: 0.5 }),
    { t: 4.3, at: on, yaw: 38, stop: true },
    { t: 4.6, at: on, yaw: -74, stop: true },
    { t: 5.9, at: far, yaw: -76, stop: true },
    // At the far end it turns back to the child before it bows: bowing the other way put its head too far to the left.
    { t: 6.2, at: far, yaw: 38, stop: true },
    ...bow(6.3, far, 38, { deep: 22, times: 2, each: 0.5 }),
    { t: 7.5, at: far, yaw: 38, stop: true },
    { t: 7.8, at: far, yaw: 76, stop: true },
    { t: 9.1, at: on, yaw: 76, stop: true },
    { t: 9.4, at: on, yaw: 38, stop: true },
    ...bow(9.5, on, 38, { deep: 22, times: 2, each: 0.5 }),
    { t: 10.6, at: on, yaw: 38, stop: true },
  ];
  return bird(id, 'pigeon', {
    loop: [4.3, 10.6], path,
    play: [{ t: 0, move: 'rest' }, { t: 1.1, move: 'strut', fade: 0.15 }],
    calls: 4.6,
  }, { sound: 'pigeon.mp3' });
}

/** The parrot: down on the bough, and then its wings open wide, and beat, and fold: that is the bright feathers. */
/** The coat of the green parakeet every child here calls a parrot, on a model photographed blue and gold: where its upper beak and its face are, in the model's own space (plumage.js). */
const PARROT_LOOK = { plumage: { green: { beak: [0.142, 0.268, 0, 0.034], head: [0.095, 0.29, 0, 0.075] } } };
const PARROT_UP = -0.41 * MODEL.parrot[1]; // its feet are this far over the foot of the model: its long tail hangs below the bough
const parrotOn = (place, grow = 1) => [place[0], place[1] + PARROT_UP * grow, place[2]];
function parrot(id) {
  const on = parrotOn(PERCH);
  return bird(id, 'parrot', {
    loop: [1.7, 9.2],
    path: [
      // A quarter of a metre higher on the way in, because its tail is long and the pond is under it; and smaller, so that its wings stay under the name.
      ...flyIn(on, { t: 1.2, yaw: -34, lift: PARROT_UP }).map((p, i) => (i < 2 ? { ...p, at: [p.at[0], p.at[1] + 0.25, p.at[2]], size: round(p.size * 0.85) } : p)),
      { t: 1.6, at: on, yaw: -28, stop: true },
      { t: 1.7, at: on, yaw: -28, stop: true },
      { t: 2.1, at: on, yaw: 36, pitch: -6, stop: true },
      { t: 4.1, at: on, yaw: 36, pitch: -6, stop: true },
      { t: 4.7, at: on, yaw: 34, stop: true },
      { t: 6.4, at: on, yaw: 34, stop: true },
      { t: 7.2, at: on, yaw: -30, stop: true },
      { t: 8.6, at: on, yaw: -30, stop: true },
      { t: 9.2, at: on, yaw: -28, stop: true },
    ],
    play: [
      { t: 0, move: 'come' }, { t: 1.1, move: 'fold', fade: 0.15 }, { t: 1.6, move: 'sit', fade: 0.2 },
      { t: 1.9, move: 'open', fade: 0.2 }, { t: 2.8, move: 'beat', fade: 0.15 }, { t: 4.0, move: 'fold', fade: 0.3 }, { t: 4.7, move: 'sit', fade: 0.3 },
    ],
    calls: 4.9,
    ...PARROT_LOOK,
  }, { sound: 'parrot.mp3' });
}

/**
 * The hen: on her nest as she is named, big and close; then up she gets with a
 * hop onto the rim at the side away from the name, and there are her three
 * eggs. She stays bent over them, looking: standing up straight she would be
 * taller than the picture.
 */
const HEN_ON = [NEST.x, TURF + 0.08, NEST.z];
function hen(id) {
  const k = NEST.grow / 3.25;
  const on = HEN_ON, up = [NEST.x - 0.12, TURF + 0.38 * k, NEST.z - 0.02], rim = [NEST.x - 0.56 * k, TURF + 0.31 * k, NEST.z - 0.12];
  return bird(id, 'hen', {
    loop: [3.9, 13.9],
    path: [
      { t: 0, at: on, yaw: 30, stop: true },
      { t: 1.35, at: on, yaw: 24, stop: true },
      // She steps off sideways, still turned to the child: side on, her neck reaches into the leaves at the foot of the bough.
      { t: 1.85, at: up, yaw: 36, stop: true, arc: 0.08 },
      { t: 2.5, at: rim, yaw: 44, stop: true },
      { t: 3.2, at: rim, yaw: 48, stop: true },
      { t: 3.9, at: rim, yaw: 48, stop: true },
      { t: 13.9, at: rim, yaw: 48, stop: true },
    ],
    play: [{ t: 0, move: 'sit' }, { t: 1.5, move: 'peck', fade: 0.45 }],
    calls: 4.6,
  }, { sound: 'hen.mp3' });
}
/** The nest and the three eggs in it: they are under her from the start, and seen when she gets up. */
const nest = () => [
  { id: 'nest', model: 'realnest', position: at(NEST.x, TURF - 0.01, NEST.z), rotation: '0 25 0', scale: at(NEST.grow, NEST.grow, NEST.grow), contact: false },
  built('eggs', 'birdeggs', { size: 0.195, glow: 0.3 }, NEST.x + 0.02, TURF + NEST.floor, NEST.z + 0.05),
];
/** Afterwards: a small hen sitting on a small nest of her own, on the turf under the bough. */
const henHome = (id, wash) => {
  const k = NEST_HOME.grow;
  return [
    atHome(id, 'hen', [NEST_HOME.x, TURF + 0.035, NEST_HOME.z], 32, wash, { move: 'sit' }),
    { id: `${id}Nest`, model: 'realnest', position: at(NEST_HOME.x, TURF - 0.01, NEST_HOME.z), rotation: '0 25 0', scale: at(k, k, k), contact: false, perform: tidy({ path: [{ t: 0, at: [NEST_HOME.x, TURF - 0.01, NEST_HOME.z], yaw: 25, stop: true }], wash }) },
  ];
};

/**
 * The owl: it comes down without a sound, sits quite still on the bough, and
 * only its head goes round. The scan was made looking back over its shoulder,
 * so it sits half turned away and its face looks over its shoulder at the
 * child, as owls do. Its head turns a little either way from there and no
 * more: the skin has no bones, and a wide turn drags the shoulder round too.
 */
/** The scan stands on a block of wood: the owl's feet are this far over the foot of the model, and the block under them is not drawn (plumage.js `cut`, in the scan's own space). */
const OWL_CUT = { cut: [0.0482, 0.8749, 0.4818, -0.0786] };
const OWL_UP = -0.076 * MODEL.owl[1];
const owlOn = (place, grow = 1) => [place[0], place[1] + OWL_UP * grow, place[2]];
function owl(id) {
  const on = owlOn(PERCH);
  return bird(id, 'owl', {
    path: [
      ...flyIn(on, { t: 1.15, yaw: -40 }).map((p, i) => (i === 2 ? { ...p, pitch: 0 } : { ...p, pitch: 12 })),
      { t: 1.6, at: on, yaw: -40, stop: true },
    ],
    bob: { high: 0.006, every: 3.4 },
    calls: 4.9,
    // The moon is behind it, up and to the right: a line of its light along that side of the owl.
    plumage: { ...OWL_CUT, rim: { color: '#eaf2ff', amount: 1.5, power: 1.7, from: [0.75, 0.66] } },
  }, { sound: 'owl.mp3', flex: { kind: 'head', from: 0.28, to: 0.35, at: '-0.052 0.067', tint: '1.3 1.32 1.42', looks: '0 -12, 1.7 -12, 2.6 24, 3.5 -30, 4.5 -12, 6.0 28, 7.0 -28, 8.2 -12', every: 9 } });
}

/** The duck: round the pond in front of the child, tail up to feed, and round again. */
const AFLOAT = WATER - 0.1 * MODEL.duck[1];
const DUCK_UP = [5.1, 7.0];
function duck(id) {
  const y = AFLOAT, x = SWIM.x - 0.4, mid = [x + 0.05, y, SWIM.z], dip = [x + 0.1, AFLOAT + 0.124 * MODEL.duck[1], SWIM.z];
  return bird(id, 'duck', {
    loop: [0, 13.2],
    bank: 0.3,
    bob: { high: 0.016, every: 1.5 },
    path: [
      { t: 0, at: [x + 0.9, y, SWIM.z - 0.2], yaw: -84 },
      { t: 1.3, at: [x + 0.35, y, SWIM.z - 0.1], yaw: -72 },
      { t: 2.3, at: [x + 0.05, y, SWIM.z + 0.04], yaw: -35 },
      { t: 3.6, at: [x, y, SWIM.z + 0.1], yaw: 40 },
      { t: 4.8, at: mid, yaw: 62, stop: true },
      { t: 5.35, at: dip, yaw: 62, pitch: 80, stop: true },
      { t: 5.75, at: [dip[0], dip[1] + 0.04, dip[2]], yaw: 56, pitch: 72, stop: true },
      { t: 6.15, at: dip, yaw: 68, pitch: 82, stop: true },
      { t: 6.55, at: [dip[0], dip[1] + 0.04, dip[2]], yaw: 62, pitch: 74, stop: true },
      { t: 7.0, at: mid, yaw: 56, stop: true },
      { t: 8.6, at: [x + 0.5, y, SWIM.z - 0.02], yaw: 84 },
      { t: 10.0, at: [x + 0.9, y, SWIM.z - 0.3], yaw: 30 },
      { t: 11.4, at: [x + 1.0, y, SWIM.z - 0.5], yaw: -50 },
      { t: 13.2, at: [x + 0.9, y, SWIM.z - 0.2], yaw: -84 },
    ],
    play: [{ t: 0, move: 'paddle' }],
    calls: 7.1,
  }, { sound: 'duck.mp3' });
}
const rings = (id, of, small = 1.0, large = 3.0) => built(id, 'pondrings', { of, level: WATER, within: `${n3(POND.x0 + 0.02)} ${n3(POND.x1 - 0.02)} ${n3(POND.front - 0.02)} ${n3(POND.back + 0.02)}`, count: 4, life: 2.4, small, large });

/**
 * The eagle: it stoops from high on the right, down under the name to the
 * water in front of the child, and hangs there on its great wings while it is
 * named, as big as the child; then up it goes, and round and round high in
 * the sky beside its name, small and far: the one bird that never lands. (The
 * model looks backwards along its own length: a `yaw` given to it is a half
 * turn more than the way it faces, and a `pitch` lifts its head.) Its ring is
 * no higher than a child looks up without tipping the head back, and it goes
 * and comes back to the right of the name, never across it.
 */
const SKY = { x: 10.6, y: 6.9, z: -13.8, wide: 0.4, deep: 0.35 };
const ringAt = (ring, a) => [ring.x + Math.cos(a) * ring.wide, ring.y, ring.z + Math.sin(a) * ring.deep];
function eagle(id) {
  const hang = [0.3, 0.4, -2.3];
  const STEPS = 12, LAP = 8, FROM = 4.6, start = 0, FAR = 0.82;
  const way = [
    { t: 0, at: ringAt(SKY, start), size: FAR },
    { t: 0.5, at: [6.2, 2.7, -8.4], size: 0.92 },
    { t: 0.95, at: [2.0, 0.9, -4.4], size: 1 },
    { t: 1.3, at: hang, yaw: 150, pitch: 22, stop: true },
    { t: 1.9, at: [hang[0], hang[1] + 0.07, hang[2]], yaw: 156, pitch: 24, stop: true },
    { t: 2.6, at: hang, yaw: 150, pitch: 20, stop: true },
    // Away low over the water to the right first, and only then up: a wing lifted in the turn would cross its name.
    { t: 3.15, at: [2.7, 0.85, -3.7], size: 0.98 },
    { t: 3.75, at: [6.6, 2.4, -7.8], size: 0.94 },
  ];
  // Round its ring, high over the far end of the pond: a wide slow turn.
  for (let i = 0; i <= STEPS; i += 1) way.push({ t: FROM + (i / STEPS) * LAP, at: ringAt(SKY, start + (i / STEPS) * Math.PI * 2), size: FAR });
  return bird(id, 'eagle', {
    loop: [FROM, FROM + LAP], nose: 180, bank: -0.12, climb: -0.5, path: way,
    play: [
      { t: 0, move: 'soar' }, { t: 1.1, move: 'hover', fade: 0.25 }, { t: 3.5, move: 'fly', fade: 0.3 }, { t: 5.4, move: 'soar', fade: 0.5 }, { t: 7.6, move: 'fly', fade: 0.5 }, { t: 9.4, move: 'soar', fade: 0.5 }, { t: 11.4, move: 'fly', fade: 0.5 },
    ],
  });
}
/** The eagle afterwards: still up there over the far bank, smaller and further off, going round. */
function eagleHome(id, wash) {
  const sky = { x: 9.3, y: 2.47, z: -13.8, wide: 0.7, deep: 0.5 };
  const STEPS = 12, LAP = 12;
  const way = [];
  for (let i = 0; i <= STEPS; i += 1) way.push({ t: (i / STEPS) * LAP, at: ringAt(sky, (i / STEPS) * Math.PI * 2) });
  return bird(id, 'eagle', { loop: [0, LAP], clock: 'lesson', nose: 180, bank: -0.7, path: way, play: [{ t: 0, move: 'soar' }], wash: { ...wash, amount: Math.max(wash.amount, 0.3) } }, { grow: back('eagle') });
}

/** The flamingo: wading through the pond on its long legs, a step at a time. */
const WADE = POND.bed;
function flamingo(id) {
  const x = SWIM.x - 0.7, mid = [x, WADE, SWIM.z - 0.05], by = [x + 0.24, WADE, SWIM.z + 0.08];
  return bird(id, 'flamingo', {
    loop: [2.4, 14.4],
    path: [
      { t: 0, at: [x + 0.85, WADE, SWIM.z - 0.3], yaw: -76 },
      { t: 2.4, at: mid, yaw: -32, stop: true },
      { t: 3.2, at: mid, yaw: 32, stop: true },
      { t: 7.4, at: mid, yaw: 38, stop: true },
      { t: 9.4, at: by, yaw: 80, stop: true },
      { t: 10.2, at: by, yaw: -34, stop: true },
      { t: 12.4, at: by, yaw: -40, stop: true },
      { t: 14.4, at: mid, yaw: -32, stop: true },
    ],
    play: [{ t: 0, move: 'tall' }, { t: 4.6, move: 'wade', fade: 0.6 }],
    tint: [1, 0.8, 1.28],
  });
}

/** The penguin: in on its floe of ice. It flaps as hard as it can, and hops, and comes down again every time. */
const FLOE = { x: SWIM.x - 0.6, z: -2.0, high: 0.1 };
const drift = (y) => [
  { t: 0, at: [FLOE.x + 0.6, y, FLOE.z - 0.1], stop: true },
  { t: 1.5, at: [FLOE.x, y, FLOE.z], stop: true },
];
function penguin(id) {
  const y = WATER + FLOE.high - 0.01, on = [FLOE.x, y, FLOE.z];
  const flap = (t, turn) => [
    { t, at: on, yaw: turn, stop: true, arc: 0.1 },
    { t: t + 0.42, at: on, yaw: turn + 4, stop: true },
    { t: t + 0.6, at: on, yaw: turn + 4, stop: true, arc: 0.13 },
    { t: t + 1.05, at: on, yaw: turn - 4, stop: true },
    { t: t + 1.2, at: on, yaw: turn - 4, stop: true, arc: 0.09 },
    { t: t + 1.55, at: on, yaw: turn, stop: true },
  ];
  return bird(id, 'penguin', {
    loop: [1.9, 13.9],
    path: [
      ...drift(y).map((p) => ({ ...p, yaw: -50 })),
      { t: 1.9, at: on, yaw: -26, stop: true },
      ...flap(2.1, -26),
      // Never mind. It looks up at the birds in the tree, and tries once more.
      { t: 4.2, at: on, yaw: -26, stop: true },
      { t: 5.6, at: on, yaw: -62, pitch: -14, stop: true },
      { t: 7.4, at: on, yaw: -62, pitch: -14, stop: true },
      { t: 8.0, at: on, yaw: 28, pitch: 0, stop: true },
      ...flap(8.4, 28),
      { t: 10.4, at: on, yaw: 28, stop: true },
      { t: 13.9, at: on, yaw: -26, stop: true },
    ],
    play: [
      { t: 0, move: 'stand' }, { t: 1.95, move: 'flap', fade: 0.15 }, { t: 3.75, move: 'stand' },
      { t: 8.25, move: 'flap', fade: 0.15 }, { t: 10.0, move: 'stand' }, { t: 10.6, move: 'preen', fade: 0.4 },
    ],
  });
}
/** Its floe: a flat piece of ice on the pond, drifting in with the penguin on it. */
const floe = (id) => ({
  ...built(id, 'icebergs', { seed: 3, pieces: `0 0 0 1.0 ${FLOE.high} 0.78 14 f` }, FLOE.x + 0.6, WATER - 0.012, FLOE.z - 0.1),
  perform: tidy({ path: drift(WATER - 0.012) }),
});

/** Three birds going over for the hello, under the name and behind the tree: birds are coming. */
function passing(id, kind, lead, high, move, look = {}) {
  const y = 1.05 + high, z = -4.7 - high;
  return bird(id, kind, {
    loop: [0, 7],
    path: [
      { t: 0, at: [6.4 + lead * 1.25, y - 0.2, z], yaw: -90 },
      { t: 3.5, at: [0.4 + lead * 1.25, y + 0.12, z - 0.1], yaw: -90 },
      { t: 7, at: [-5.6 + lead * 1.25, y - 0.2, z], yaw: -90 },
    ],
    bob: { high: 0.05, every: 1.1 + lead * 0.2 },
    play: [{ t: 0, move }],
    ...look,
  }, { grow: back(kind) * 1.7 });
}

/* -------------------------------------------------------------- the names -- */

/**
 * A bird's name: solid letters, and its Hindi on a card under them. One size
 * for every name, standing still, square to the child, with nothing but the
 * page behind it, and its first letter always in the same place: beside the
 * bird on the bough, and over the one in the pond.
 */
const NAME = { z: -2.1, word: 2.066, hindi: 1.734, tall: 0.24, card: 0.27, left: 0.263 };
const CAP_HEIGHT = 0.714; // Noto's cap height, in em: what `letter3d` sizes its letters by
/** How wide a word is, in metres, at a letter height. */
const wordWide = (word, tall) => (([...word].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (word.length - 1)) * tall) / CAP_HEIGHT;
function sign(key, word, hindi, color, { centre, lift = 0, tall = NAME.tall, card = NAME.card } = {}) {
  const x = centre ?? NAME.left + wordWide(word, tall) / 2;
  return [
    built(`word${key}`, 'letter3d', { char: word, height: tall, depth: 0.07, drop: 0.2, color, float: false, shadow: false, spacing: SPACING }, x, NAME.word + lift, NAME.z),
    built(`hindi${key}`, 'glyph', { char: hindi, height: card, card: '#fff3b0' }, x, NAME.hindi + lift - (card - NAME.card), NAME.z, { arrive: 'pop' }),
  ];
}

/* -------------------------------------------------------------- the steps -- */

/**
 * The ten birds, in the order the lesson says them. `cast` is the bird being
 * named and what belongs to it on that step; `home` is the same bird on every
 * step after, in its own place, paler (`wash` is what it is washed with: the
 * day's page, or the night's for the owl). `say` is the line the voice speaks.
 */
const BIRDS = [
  {
    id: 'crow', word: 'CROW', hindi: 'कौआ', cast: () => [crow('crow')],
    home: (id, wash) => [atHome(id, 'crow', HOME.crow.at, HOME.crow.yaw, wash, { more: { tint: [1.45, 1.45, 1.62] } })],
    say: { en: 'This is a crow. The crow is black.', hi: 'यह कौआ है। कौआ काला होता है।' },
  },
  {
    id: 'sparrow', word: 'SPARROW', hindi: 'गौरैया', cast: () => [sparrow('sparrow')],
    home: (id, wash) => [atHome(id, 'sparrow', HOME.sparrow.at, HOME.sparrow.yaw, wash)],
    say: { en: 'This is a sparrow. It is a little bird.', hi: 'यह गौरैया है। यह छोटी चिड़िया है।' },
  },
  {
    id: 'pigeon', word: 'PIGEON', hindi: 'कबूतर', cast: () => [pigeon('pigeon')],
    home: (id, wash) => [atHome(id, 'pigeon', HOME.pigeon.at, HOME.pigeon.yaw, wash)],
    say: { en: 'This is a pigeon. The pigeon is grey.', hi: 'यह कबूतर है। कबूतर सलेटी रंग का होता है।' },
  },
  {
    id: 'parrot', word: 'PARROT', hindi: 'तोता', cast: () => [parrot('parrot')],
    home: (id, wash) => [atHome(id, 'parrot', parrotOn(HOME.parrot.at, back('parrot')), HOME.parrot.yaw, wash, { more: PARROT_LOOK })],
    say: { en: 'This is a parrot. The parrot has bright feathers.', hi: 'यह तोता है। तोते के पंख रंग-बिरंगे हैं।' },
  },
  {
    id: 'hen', word: 'HEN', hindi: 'मुर्गी', cast: () => [hen('hen'), ...nest()],
    home: (id, wash) => henHome(id, wash),
    say: { en: 'This is a hen. The hen lays eggs.', hi: 'यह मुर्गी है। मुर्गी अंडे देती है।' },
  },
  {
    id: 'owl', word: 'OWL', hindi: 'उल्लू',
    cast: () => [owl('owl'), built('night', 'nightfall', { top: '#16255e', edge: NIGHT, sun: 0.8, sky: 0.55, stars: 260, moon: { x: 10.6, y: 15.4, z: -22 }, across: 3.4, ease: 1.1 })],
    home: (id, wash) => [atHome(id, 'owl', owlOn(HOME.owl.at, back('owl')), HOME.owl.yaw, wash, { more: { plumage: OWL_CUT } })],
    say: { en: 'This is an owl. The owl is awake at night.', hi: 'यह उल्लू है। उल्लू रात को जागता है।' },
  },
  {
    id: 'duck', word: 'DUCK', hindi: 'बत्तख', cast: () => [duck('duck'), rings('duckRings', 'duck')],
    home: (id, wash) => [bird(id, 'duck', { path: [{ t: 0, at: [DUCK_HOME[0], WATER - 0.1 * MODEL.duck[2], DUCK_HOME[1]], yaw: -40, stop: true }], bob: { high: 0.008, every: 1.9 }, play: [{ t: 0, move: 'rest' }], wash }, { grow: back('duck') })],
    say: { en: 'This is a duck. The duck swims in water.', hi: 'यह बत्तख है। बत्तख पानी में तैरती है।' },
  },
  {
    id: 'eagle', word: 'EAGLE', hindi: 'चील', cast: () => [eagle('eagle')],
    home: (id, wash) => [eagleHome(id, wash)],
    say: { en: 'This is an eagle. The eagle flies very high.', hi: 'यह चील है। चील बहुत ऊँचा उड़ती है।' },
  },
  {
    id: 'flamingo', word: 'FLAMINGO', hindi: 'राजहंस', cast: () => [flamingo('flamingo'), rings('flamingoRings', 'flamingo', 0.4, 1.3)],
    home: (id, wash) => [bird(id, 'flamingo', { path: [{ t: 0, at: [FLAMINGO_HOME[0], WADE, FLAMINGO_HOME[1]], yaw: -40, stop: true }], play: [{ t: 0, move: 'rest' }], tint: [1, 0.8, 1.28], wash }, { grow: back('flamingo') })],
    say: { en: 'This is a flamingo. The flamingo is pink.', hi: 'यह राजहंस है। राजहंस गुलाबी होता है।' },
  },
  {
    id: 'penguin', word: 'PENGUIN', hindi: 'पेंगुइन', cast: () => [penguin('penguin'), floe('floe'), rings('floeRings', 'floe', 1.0, 2.1)],
    say: { en: 'This is a penguin. The penguin cannot fly.', hi: 'यह पेंगुइन है। पेंगुइन उड़ नहीं सकता।' },
  },
];

/** The step that says hello: the tree, waiting, and birds going over. */
const HELLO = {
  word: 'BIRDS', hindi: 'पक्षी',
  cast: () => [passing('helloCrow', 'crow', 0, -0.15, 'beat', { tint: [1.45, 1.45, 1.62] }), passing('helloParrot', 'parrot', 1.2, -0.5, 'fly', PARROT_LOOK), passing('helloCrow2', 'crow', 2.5, -0.3, 'beat', { tint: [1.45, 1.45, 1.62] })],
  say: { en: 'Hello kids! Today we will learn the names of birds.', hi: 'नमस्ते बच्चो! आज हम पक्षियों के नाम सीखेंगे।' },
};

/**
 * How long a step stays up, in milliseconds. Each bird is named, shows what is
 * said of it, and then calls, once the voice has finished. `content:timing`
 * lengthens any its clip outlasts.
 */
const LENGTH = { hello: 7500, bird: 9500, owl: 10500, duck: 10500, penguin: 14500 };

/* -------------------------------------------------------------- the stage -- */

const limbs = Object.values(LIMBS).map((limb) => limb.map((p) => p.join(' ')).join(', ')).join(' | ');
const still = { contact: false, castShadow: false };
const props = [
  { build: 'studio', position: '0 0 0', ...still, _comment: 'The page: one soft blue all round, overhead and underfoot.', params: { color: PAGE, shade: '#3d5f7a', strength: 0 } },
  { build: 'birdbank', position: '0 0 0', contact: false, _comment: 'The strip of ground the tree grows from, cut open towards the child, with a little pond in it for the birds that swim.', params: { ...BANK } },
  { build: 'birdtree', position: '0 0 0', contact: false, _comment: 'The tree, the frame of the picture: its trunk at the left edge, the low bough across the picture to end two metres in front of the child, the upper bough behind and above it. Where a bird sits on each is worked out with these same numbers.', params: { limbs, bark: '#ad6b3a', shade: '#6f3f20', seed: 5 } },
  { build: 'birdleaves', position: '0 0 0', contact: false, _comment: 'A crown of leaves over the trunk, a bunch where each bough leaves it, and a sprig at the end of each bough. None is where a bird sits.', params: { clumps: LEAVES.map((one) => one.join(' ')).join(', '), seed: 7 } },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the names of birds are taught on: one soft blue all round, and one tree on it. The trunk stands at the left edge on a strip of turf; a sturdy bough comes from it across the picture and towards the child, and ends two metres in front of them, a little under their eyes: that is where each bird comes to be named, as big as the picture has room for. ' +
    'On the upper bough and the far water each bird has a small place of its own for afterwards. The strip of turf has a little pond cut into it, for the birds that swim and wade. ' +
    'Drawn by app/src/builders/studio.js and birdtree.js. WRITTEN BY tools/build/birds.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: { position: '-4.5 9 8', color: '#fff6e6', intensity: 2.1, _comment: 'To the child\'s left and a little behind them: the side of each bird that the child sees is in the light.' },
  light: { sky: '#f4faff', ground: '#bcd9ee', intensity: 0.3 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '-0.6 0 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** One step: the things that are its own, and the ones already in the tree. */
function shown(own, kept, say, length) {
  objects.push(...own);
  step(say, length, { show: [...own.map((one) => one.id), ...kept] });
}

// "Hello kids!": the tree, and birds going over.
shown([...sign('Hello', HELLO.word, HELLO.hindi, BIRD_COLOURS.hello, { tall: 0.32, card: 0.3 }), ...HELLO.cast()], [], HELLO.say, LENGTH.hello);

// "This is a crow. The crow is black.": the one bird, doing what is said of it, with its name beside it; and every bird named before, in its place in the tree.
const NIGHT_STEP = BIRDS.findIndex((one) => one.id === 'owl');
const made = new Map();
BIRDS.forEach((one, n) => {
  const night = n === NIGHT_STEP;
  const kept = [];
  for (const before of BIRDS.slice(0, n)) {
    const id = `${before.id}${night ? 'Night' : 'Home'}`;
    if (!made.has(id)) { const things = before.home(id, night ? DIM : PALE); made.set(id, things.map((thing) => thing.id)); objects.push(...things); }
    kept.push(...made.get(id));
  }
  shown([...sign(cap(one.id), one.word, one.hindi, BIRD_COLOURS[one.id], one.name), ...one.cast()], kept, one.say, LENGTH[one.id] ?? LENGTH.bird);
});

/**
 * The checker adds up every model the lesson places, and twice over because
 * the page has sun shadows: 30 placements, 160,221 triangles, 320,442 counted.
 * Only a part of them is ever drawn together.
 */
const BUDGET = {
  triangles: 325000,
  why:
    'Each bird is placed twice: once big, coming to the near bough to be named, and once small in its own place for every step after (and the five named before the owl a third time, dimmed for its night; the hen has her nest with her each time). ' +
    'The checker counts all 30 placements at once, and twice over because the page has sun shadows: 320,442. ' +
    'What is drawn together is one of each bird at most: on the last step all ten and the nest, 63,610 triangles, 127,220 with their shadows, which is inside the usual 150,000.',
};

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Ten birds, one at a time, in one tree on a plain blue page. "Hello kids!" first, over the tree with birds going over far off. ' +
    'Then each bird comes to the SAME place to be named, the end of the near bough straight ahead of the child, with its name beside it: the crow flies in and caws; the sparrow hops along the bough and fluffs itself; ' +
    'the pigeon struts, bows and turns about; the parrot lands and opens its bright wings; the hen gets up off her eggs on the turf below; the page turns to night for the owl, which looks about with only its head; ' +
    'the duck swims round the pond and goes tail-up; the eagle stoops from high up to the water in front of the child, hangs there on its wings, and climbs away to go round far up beside its name; the flamingo wades, head high, then feeds; and the penguin comes in on a floe of ice, flaps and hops and cannot fly. ' +
    'Each bird, once named, is in its own place in the tree on every step after, drawn paler (perform.js `wash`), so the tree fills and at the end all ten are there. ' +
    'They are picture-book birds, far bigger than life: the one being named is about four tenths of the height of the picture (the sparrow, the little one, three tenths), turned so that its face is seen. ' +
    'The parrot is the green parakeet with a red beak: the library has only a blue and gold macaw, and plumage.js gives it that coat. ' +
    'Every movement runs on the lesson\'s clock: it is the same on every headset and stops on Pause (app/src/behaviours/perform.js). ' +
    'There is no peacock: no line names one, and the library has no good one. ' +
    'Words, layout and the place all come from `node tools/build/birds.js`: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
