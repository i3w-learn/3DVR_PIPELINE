#!/usr/bin/env node
/**
 * Lay the "first, second, third… first and last" lesson out at a village fair race.
 *
 *   node tools/build/ordinal.js     writes app/stages/dodmaidan.json
 *                                   and app/lessons/math-lkg-ordinal-numbers.json
 *
 * The place is the race ground of a village fair: a track of trodden earth
 * on the dry grass of the village ground, rail fences down both sides,
 * strings of flags over the start and the finish, mud houses and big fair
 * tents round about, mango trees all round, and the village pond beside the
 * finish with ducks on it. Low earth hills and the trees close the view.
 *
 * (Until 22 December 2026 this was a fair in the desert, on sand among
 * dunes. One of the five racers is a duck, and a duck has no business in a
 * desert: the voice says only "the village fair", so the place was changed
 * and not the animal.)
 *
 * The track runs straight across in front of the child, behind the blocks,
 * and the race is run along it from the child's right to their left. So the
 * child watches the race from the side, where whoever is in front is plainly
 * in front: horse, camel, donkey, goat and duck, each in its own lane, the
 * small ones in the lanes nearest the child so the tall ones do not hide
 * them. In front of the track stand five painted blocks, 1st to 5th from
 * left to right, in a curve, each the same way off and each turned to face
 * the child, with its place in white on its front. An animal that has
 * crossed the finish line runs on to its own block and waits behind it, and
 * as the voice names it, it hops up. The first one home runs furthest along,
 * to the block furthest left, so the five end up behind their blocks in the
 * very order they ran in: the one in front is on the left from start to end.
 *
 * (Until 22 December 2026 the track ran straight away from the child and the
 * five raced towards them. Seen from the front, nobody can tell which runner
 * is ahead, and that is the one thing this lesson has to show. Until then,
 * too, the stands were five wide wooden platforms in a straight line with a
 * number on the ground in front of each: they ran into one another, and the
 * numbers at the two ends could not be read.)
 *
 *   1  "Hello kids!"  the five walk along the track to the start line,
 *      on the right, and turn round to face down it                    RACE
 *   2  "Ready, steady, go!"  they run across; the horse pulls ahead,
 *      each crosses the line in turn and waits behind its block         GO
 *   3–7  each step the next one hops up onto its block       FIRST … FIFTH
 *   8  the horse is first, the duck is last: both hop           FIRST  LAST
 *   9  all five named again, each word over its block
 *
 * An animal's part is a path in seconds of its step (perform.js), and a step
 * starts its seconds at 0. So an animal that moves in several steps is one
 * object per step it moves in, each starting where the last one stopped; and
 * one more, standing still on its number, for the steps after it finishes.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-ordinal-numbers';
const STAGE = 'dodmaidan';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const need = (id) => {
  if (!library[id]) throw new Error(`${id} is not in the library`);
  return library[id];
};

/* ------------------------------------------------------------ the ground -- */

/** Where the child stands (the stage's `start`). */
const CHILD = { x: 0, z: 0.2 };
/**
 * The blocks the finishers stand on: each `away` metres from the child and
 * `apart` degrees round from the next, so the five stand in a curve and none
 * is seen from the side; `wide` across, `long` from front to back (a horse is
 * long), `tall` high: low, so that a goat or a duck waiting behind its block
 * is seen over it. `label` is how tall its place is written on its front.
 */
const STAND = { away: 6.4, apart: 13.9, wide: 1.4, long: 2, tall: 0.42, label: 0.3 };
const round3 = (v) => Math.round(v * 1000) / 1000;
const RAD = Math.PI / 180;
/** Where each block stands: 1st to 5th, from the child's left to their right. */
const STANDS = [0, 1, 2, 3, 4].map((r) => {
  const a = (r - 2) * STAND.apart * RAD;
  return { x: round3(CHILD.x + STAND.away * Math.sin(a)), z: round3(CHILD.z - STAND.away * Math.cos(a)) };
});
/**
 * The track. It runs along x, across the child's view, behind the blocks.
 * `lanes` is where each racer's lane lies (z), in the order of RACERS: the
 * duck and the goat nearest the child, the camel furthest, so no small one
 * runs hidden behind a tall one. The race is run from `start` to `finish`
 * (x), from the child's right to their left; the earth of the track goes
 * from `from` to `to`.
 */
const LANE = 0.9;
const TRACK = { lanes: [-12.1, -13, -11.2, -10.3, -9.4], start: 12, finish: 5.6, from: 15.1, to: -7.4 };
/** The two edges of the track: the one nearer the child, and the far one. */
const NEAR = round3(Math.max(...TRACK.lanes) + LANE * 0.85);
const FAR = round3(Math.min(...TRACK.lanes) - LANE * 0.85);
/** The way the race is run, as a turn in degrees: towards the child's left. And the other way, the way to the start line. */
const WEST = -90;
const EAST = 90;

/* ----------------------------------------------------------- the racers -- */

/**
 * The five, in the order they finish. `scale` makes each its size (the duck
 * is about twice life, the goat a little over: from ten metres a real duck
 * is a dot). `face` is how far the model's own front is turned from the
 * child's forward (the camel was made looking away; the others look the child's way). `walk` and
 * `rest` are their own clips; `pace` is how fast the walk clip is played
 * while they run.
 */
const RACERS = [
  { key: 'horse', face: 0, model: 'realhorse', scale: 1, walk: 'Skeleton|Walk', pace: 1.9, rest: 'Skeleton|1 Ilde', sound: 'horse.mp3',
    en: 'horse', hi: 'घोड़ा' },
  { key: 'camel', face: 180, model: 'realcamel', scale: 1, walk: 'Armature|WalkCycle', pace: 1.6, rest: 'Armature|Idle_01',
    en: 'camel', hi: 'ऊँट' },
  // The donkey's clips hold it a third of a metre up and a third to the left of where it is put: `offset` puts it back on its feet.
  { key: 'donkey', face: 0, offset: [0.31, -0.32, 0], model: 'realdonkey', scale: 1.05, walk: 'H_Walk', pace: 1.7, rest: 'H_Idle_01', sound: 'donkey.mp3',
    en: 'donkey', hi: 'गधा' },
  { key: 'goat', face: 0, model: 'realgoat', scale: 1.2, walk: 'Armature|walk', pace: 1.6, rest: 'Armature|idle', sound: 'goat.mp3',
    en: 'goat', hi: 'बकरी' },
  { key: 'duck', face: 0, model: 'realduck', scale: 2, walk: 'walk', pace: 1.8, rest: null, sound: 'duck.mp3',
    en: 'duck', hi: 'बत्तख' },
];

/** Metres from nose to tail, at the size each is drawn: on the start line every nose is on the line. */
const LONG = { horse: 2.6, camel: 2.5, donkey: 1.2, goat: 1.2, duck: 1.07 };
/**
 * Step 1: where each one is on the track (x) as the lesson opens, walking to
 * the start line: in a line along the track, one behind the other, the duck
 * in front and the horse at the back, so the child sees all five from the
 * side, one by one, smallest to biggest. They all walk at AMBLE metres a
 * second, so the line keeps its gaps; each one turns round on the start line
 * as it gets there. `STROLL` is how fast each one's walk is played for that.
 */
const COMING = { duck: 8.5, goat: 6, donkey: 3.5, camel: 0.5, horse: -2.5 };
const AMBLE = 2.2;
const STROLL = { horse: 1.5, camel: 1.5, donkey: 1.7, goat: 1.8, duck: 2 };
/** The second of step 2 at which they are off, and how many seconds after that each one's nose is on the finish line. */
const GO = 1.6;
const CROSS = [2.4, 3.5, 4.6, 5.7, 6.9];
/**
 * How far behind its block a racer waits to be named (far enough back to be
 * seen over the block); how far behind that it turns to come in straight; how
 * near the block it steps before it hops; and the second of its step it sets off.
 */
const WAIT = 2;
const COME_IN = 1.2;
const HOP_FROM = 0.4;
const UP = 0.7;

const scaled = (s) => at(s, s, s);

/** The moves a racer's clips give it. The duck has no clip to stand in: it stands in the first moment of its walk. */
function moves(racer) {
  return {
    run: { clip: racer.walk, speed: racer.pace },
    walk: { clip: racer.walk, speed: STROLL[racer.key] },
    stand: racer.rest ? { clip: racer.rest, speed: 1 } : { clip: racer.walk, from: 0, to: 0 },
    hop: racer.rest ? { clip: racer.rest, speed: 1 } : { clip: racer.walk, speed: 2 },
  };
}

/**
 * Where the model must be put for the animal to stand at `where`, turned
 * `yaw`. The donkey's clips hold it off to one side of itself, so which way
 * that is on the ground turns as the donkey turns.
 */
function shifted(racer, where, yaw = 0) {
  if (!racer.offset) return where;
  const turn = (yaw + racer.face) * RAD;
  const [ox, oy, oz] = racer.offset;
  return [
    round3(where[0] + ox * Math.cos(turn) + oz * Math.sin(turn)),
    round3(where[1] + oy),
    round3(where[2] - ox * Math.sin(turn) + oz * Math.cos(turn)),
  ];
}

/** A racer as one object, with its part (`path` and `play`) for the steps it is shown in. */
function racerObject(racer, id, path, play, more = {}) {
  return {
    id,
    model: racer.model,
    position: at(...shifted(racer, path[0].at, path[0].yaw)),
    rotation: '0 0 0',
    scale: scaled(racer.scale),
    contact: false,
    perform: tidy({ moves: moves(racer), path: path.map((p) => ({ ...p, at: shifted(racer, p.at, p.yaw), yaw: p.yaw + racer.face })), play, ...more }),
  };
}

const HOLD = 40; // seconds a still part lasts: longer than any step
const standsAt = (r) => [STANDS[r].x, STAND.tall, STANDS[r].z];
/** A block, and the animal on it, is turned to look at the child, degrees: the outer ones turn most. */
const toChild = (r) => Math.round(Math.atan2(CHILD.x - STANDS[r].x, CHILD.z - STANDS[r].z) / RAD);
/** A place `far` metres in front of the middle of block `r` (behind it, if `far` is less than nothing), `high` up. */
function byStand(r, far, high = 0) {
  const turn = toChild(r) * RAD;
  return [round3(STANDS[r].x + Math.sin(turn) * far), high, round3(STANDS[r].z + Math.cos(turn) * far)];
}
/** On the start line, in its own lane, its nose on the line. */
const startsAt = (r) => [round3(TRACK.start + LONG[RACERS[r].key] / 2), 0, TRACK.lanes[r]];
/** Behind its own block, where it waits to be named. */
const waitsAt = (r) => byStand(r, -(STAND.long / 2 + WAIT));

/** Still: on the start line, behind its block, or on it. */
const still = (racer, id, where, yaw) =>
  racerObject(racer, id, [
    { t: 0, at: where, yaw, stop: true },
    { t: HOLD, at: where, yaw, stop: true },
  ], [{ t: 0, move: 'stand' }]);

/** Step 1: it walks along its lane to the start line, and there turns round, by way of looking at the child, to face down the track. */
function walksToStart(racer, r, id) {
  const from = [COMING[racer.key], 0, TRACK.lanes[r]];
  const to = startsAt(r);
  const there = Math.round(((to[0] - from[0]) / AMBLE) * 100) / 100;
  return racerObject(racer, id, [
    { t: 0, at: from, yaw: EAST },
    { t: there, at: to, yaw: EAST, stop: true },
    { t: there + 0.65, at: to, yaw: 0 },
    { t: there + 1.3, at: to, yaw: WEST, stop: true },
    { t: HOLD, at: to, yaw: WEST, stop: true },
  ], [{ t: 0, move: 'walk' }, { t: there + 1.1, move: 'stand', fade: 0.4 }]);
}

const apart = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const hundredth = (v) => Math.round(v * 100) / 100;

/**
 * The race. Off at GO; its nose over the finish line CROSS seconds later; on
 * along its lane until it is level with its own block; then round towards
 * the child and in behind the block, where it stops and waits. The duck's
 * block is right by the line, so it only has to turn in.
 */
function races(racer, r, id) {
  const lane = TRACK.lanes[r];
  const turn = toChild(r);
  const from = startsAt(r);
  const line = [round3(TRACK.finish + LONG[racer.key] / 2), 0, lane];
  const wait = waitsAt(r);
  const back = byStand(r, -(STAND.long / 2 + WAIT + COME_IN));
  // How fast it is going as it crosses the line: it started from a stand, so faster than the whole run comes to.
  const speed = ((from[0] - line[0]) / CROSS[r]) * 1.25;
  const path = [
    { t: 0, at: from, yaw: WEST, stop: true },
    { t: GO, at: from, yaw: WEST, stop: true },
    { t: GO + CROSS[r], at: line, yaw: WEST },
  ];
  let t = GO + CROSS[r];
  let here = line;
  const go = (to, yaw, metresASecond, more = {}) => {
    t = hundredth(t + apart(here, to) / metresASecond);
    path.push({ t, at: to, yaw, ...more });
    here = to;
  };
  // Clear of the finish post before it leaves its lane.
  const leaves = round3(Math.min(back[0] + 1.6, TRACK.finish - 0.65));
  go([leaves, 0, lane], WEST, speed);
  if (leaves - back[0] >= 1) go(back, turn, Math.max(speed * 0.65, 1.1));
  go(wait, turn, 1.1, { stop: true });
  path.push({ t: HOLD, at: wait, yaw: turn, stop: true });
  return racerObject(racer, id, path, [{ t: 0, move: 'stand' }, { t: GO, move: 'run', fade: 0.3 }, { t: hundredth(t - 0.1), move: 'stand', fade: 0.4 }]);
}

/** Named: it steps forward to its block, hops up onto it, and calls once there. */
function stepsUp(racer, r, id) {
  const turn = toChild(r);
  const from = waitsAt(r);
  const edge = byStand(r, -(STAND.long / 2 + HOP_FROM));
  const up = standsAt(r);
  return {
    ...racerObject(racer, id, [
      { t: 0, at: from, yaw: turn, stop: true },
      { t: UP, at: from, yaw: turn, stop: true },
      { t: UP + 0.9, at: edge, yaw: turn, stop: true, arc: 0.4 },
      { t: UP + 1.8, at: up, yaw: turn, stop: true },
      { t: HOLD, at: up, yaw: turn, stop: true },
    ], [{ t: 0, move: 'stand' }, { t: UP, move: 'run', fade: 0.2 }, { t: UP + 0.8, move: 'stand', fade: 0.3 }], racer.sound ? { calls: racer.key === 'duck' ? 5.2 : 4 } : {}),
    ...(racer.sound ? { sound: racer.sound } : {}),
  };
}

/** On its stand, and hops for joy as it is named again. */
const hops = (racer, r, id, when) =>
  racerObject(racer, id, [
    { t: 0, at: standsAt(r), yaw: toChild(r), stop: true },
    { t: when, at: standsAt(r), yaw: toChild(r), stop: true, arc: 0.35 },
    { t: when + 0.7, at: standsAt(r), yaw: toChild(r), stop: true },
    { t: HOLD, at: standsAt(r), yaw: toChild(r), stop: true },
  ], [{ t: 0, move: 'stand' }]);

/* --------------------------------------------------------------- names -- */

const sign = signs(font, { word: { x: 0, y: 3.75, z: -6.6, most: 0.78, widest: 5 }, hindi: { y: 3.12, height: 0.5 } });
/** The small names of step 9: each over its own block and turned to the child as the block is, its Hindi card above it. */
const small = signs(font, { word: { x: 0, y: 3.0, z: 0, most: 0.3, widest: 1.3 }, hindi: { y: 3.42, height: 0.3 } });

const INKS = ['#d6332b', '#1c6fd0', '#2f8f3a', '#7a3fb0', '#e25a00'];
const ORDINALS = [
  { word: 'FIRST', hi: 'पहला' },
  { word: 'SECOND', hi: 'दूसरा' },
  { word: 'THIRD', hi: 'तीसरा' },
  { word: 'FOURTH', hi: 'चौथा' },
  { word: 'FIFTH', hi: 'पाँचवाँ' },
];

/** Each block's place, in white on its front: 1st to 5th. */
const PLACES = ['1st', '2nd', '3rd', '4th', '5th'];
const LABEL_DEEP = 0.07;
const numbers = STANDS.map((stand, i) => ({
  id: `standNumber${i + 1}`, build: 'letter3d', castShadow: false, contact: false,
  params: { char: PLACES[i], height: STAND.label, depth: LABEL_DEEP, drop: 0, color: '#ffffff', side: '#d9d9d9', float: false, shadow: false, spacing: SPACING },
  position: at(...byStand(i, STAND.long / 2 + LABEL_DEEP / 2, round3((STAND.tall - STAND.label) / 2))),
  rotation: `0 ${toChild(i)} 0`,
}));
/** The blocks: painted wood, each its own colour (the colour its place is named in). */
const stands = STANDS.map((stand, i) => ({
  id: `stand${i + 1}`, build: 'solidshape', contact: false,
  params: { kind: 'cube', size: 1, color: INKS[i] },
  position: at(stand.x, 0, stand.z), rotation: `0 ${toChild(i)} 0`, scale: at(STAND.wide, STAND.tall, STAND.long),
}));
const ALWAYS = [...stands, ...numbers];

/* --------------------------------------------------------------- steps -- */

const STEPS = [];
const objects = [...ALWAYS];
const shown = (list) => list.map((o) => o.id);

// 1. The five walk along the track in a line, across in front of the child, to the start line on the right, and each turns round there.
{
  const racers = RACERS.map((racer, r) => walksToStart(racer, r, `${racer.key}Start`));
  const words = sign('Race', 'RACE', 'दौड़', '#d6332b');
  objects.push(...racers, ...words);
  STEPS.push({
    say: { en: 'Hello kids! It is race day at the village fair. Five animals will run a race.', hi: 'नमस्ते बच्चो! आज गाँव के मेले में दौड़ है। पाँच जानवर दौड़ लगाएँगे।' },
    length: 9000, show: [...shown(ALWAYS), ...shown(racers), ...shown(words)],
  });
}

// 2. Go! They run across in front of the child. The horse pulls ahead and the duck drops back; each crosses the line in its turn and goes on to wait behind its own block.
{
  const racers = RACERS.map((racer, r) => races(racer, r, `${racer.key}Go`));
  const words = sign('Go', 'GO', 'दौड़ो', '#2f8f3a');
  objects.push(...racers, ...words);
  STEPS.push({
    say: { en: 'Ready, steady, go! Who will come first?', hi: 'एक, दो, तीन... दौड़ो! कौन पहले आएगा?' },
    length: 13000, show: [...shown(ALWAYS), ...shown(racers), ...shown(words)],
  });
}

// 3–7. Each step the next one is named and hops up onto its block; the ones before it are on theirs, the ones after it wait behind theirs.
const waiting = RACERS.map((racer, r) => still(racer, `${racer.key}Wait`, waitsAt(r), toChild(r)));
const resting = RACERS.map((racer, r) => still(racer, `${racer.key}Rest`, standsAt(r), toChild(r)));
const SAY = [
  { en: 'The horse comes first. The horse is first!', hi: 'घोड़ा सबसे पहले आया। घोड़ा पहला है!' },
  { en: 'The camel comes second. The camel is second.', hi: 'ऊँट दूसरे नंबर पर आया। ऊँट दूसरा है।' },
  { en: 'The donkey comes third. The donkey is third.', hi: 'गधा तीसरे नंबर पर आया। गधा तीसरा है।' },
  { en: 'The goat comes fourth. The goat is fourth.', hi: 'बकरी चौथे नंबर पर आई। बकरी चौथी है।' },
  { en: 'The duck comes fifth. The duck is last.', hi: 'बत्तख पाँचवें नंबर पर आई। बत्तख सबसे आख़िरी है।' },
];
RACERS.forEach((racer, n) => {
  const here = RACERS.map((other, r) => {
    if (r < n) return resting[r];
    if (r === n) return stepsUp(other, r, `${other.key}Up`);
    return waiting[r];
  });
  const words = sign(ORDINALS[n].word, ORDINALS[n].word, ORDINALS[n].hi, INKS[n]);
  for (const o of [...here, ...words]) if (!objects.includes(o)) objects.push(o);
  STEPS.push({ say: SAY[n], length: 8500, show: [...shown(ALWAYS), ...shown(here), ...shown(words)] });
});

// 8. First and last: the horse and the duck hop as each is named.
{
  const horse = hops(RACERS[0], 0, 'horseHop', 0.9);
  const duck = hops(RACERS[4], 4, 'duckHop', 2.9);
  const here = [horse, resting[1], resting[2], resting[3], duck];
  const first = sign('BestFirst', 'FIRST', 'पहला', INKS[0], { x: -2.9, widest: 2.8, most: 0.66 });
  const last = sign('BestLast', 'LAST', 'आख़िरी', INKS[4], { x: 2.9, widest: 2.8, most: 0.66 });
  objects.push(horse, duck, ...first, ...last);
  STEPS.push({
    say: { en: 'The horse is first. The duck is last. First and last!', hi: 'घोड़ा पहला है। बत्तख आख़िरी है। पहला और आख़िरी!' },
    length: 9000, show: [...shown(ALWAYS), ...shown(here), ...shown(first), ...shown(last)],
  });
}

// 9. All five again, each word over its own stand.
{
  const words = ORDINALS.flatMap((o, i) => small(`All${i + 1}`, o.word, o.hi, INKS[i], { x: STANDS[i].x, z: STANDS[i].z }).map((one) => ({ ...one, rotation: `0 ${toChild(i)} 0` })));
  objects.push(...words);
  STEPS.push({
    say: { en: 'First, second, third, fourth, fifth. Well done, kids!', hi: 'पहला, दूसरा, तीसरा, चौथा, पाँचवाँ। शाबाश बच्चो!' },
    length: 9500, show: [...shown(ALWAYS), ...shown(resting), ...shown(words)],
  });
  for (const o of resting) if (!objects.includes(o)) objects.push(o);
}

/* --------------------------------------------------------------- stage -- */

const props = [];
const prop = (p) => props.push(p);

prop({
  build: 'dunes', position: '0 0 0', contact: false, castShadow: false,
  _comment: 'The land all round: low hills of the same dry grassy earth as the ground, rising from twenty-eight metres out.',
  params: { radius: 110, inner: 28, height: 4.5, texture: 'earth', repeat: 40, seed: 7, segments: 64, matte: true, tint: '#d9dcae' },
});
prop({
  build: 'treeline', position: '0 0 0', contact: false, castShadow: false,
  _comment: 'Mango trees all round the ground, as round any village: they, and not dunes, are what the child sees at the end of every view.',
  params: { model: 'realmangotreefar', count: 26, inner: 31, outer: 62, arc: 360, facing: 0, height: 8.5, seed: 9 },
});
/** The village pond, in front of the track on the child's right, beside the fifth block: what a duck is doing at this fair. */
const POND = { x: 8.6, z: -5, radius: 2.4, stretch: 1.3 };
prop({
  build: 'waterbody', position: at(POND.x, 0, POND.z), contact: false, castShadow: false,
  _comment: 'The village pond, just to the right of the fifth block, where the duck stands. No ducks on it: five animals run this race, and a child counting them must find five.',
  params: { shape: 'pond', radius: POND.radius, stretch: POND.stretch, color: '#2f6a6e', mud: '#6b5236', rim: 0.6, trees: 2 },
});
for (const [dx, dz, yaw] of [[-1.7, -0.2, 0], [-0.5, -1.2, 70], [0.8, 0.5, 150]]) {
  prop({ model: 'reallotus', position: at(POND.x + dx, 0.05, POND.z + dz), rotation: `0 ${yaw} 0`, scale: scaled(1.8), contact: false, castShadow: false, _comment: 'A lotus on the pond.' });
}
// (No reeds on the bank: a clump of them is ten things to draw, and two clumps took the lesson over what it may draw.)
const MIDDLE = round3((NEAR + FAR) / 2);
prop({
  build: 'path', position: at((TRACK.from + TRACK.to) / 2, 0, MIDDLE), rotation: '0 90 0', contact: false, castShadow: false,
  _comment: 'The race track: earth trodden hard, running straight across in front of the child, behind the blocks, from the start on the right to past the first block on the left.',
  params: { length: TRACK.from - TRACK.to, width: round3(NEAR - FAR), kerb: 0, surface: 'plaster', tint: '#c48f63', repeat: 30 },
});
// The white lines: start, finish, and the four between the lanes.
for (const [x, name] of [[TRACK.start, 'start'], [TRACK.finish, 'finish']]) {
  prop({
    build: 'path', position: at(x, 0.006, MIDDLE), rotation: '0 90 0', contact: false, castShadow: false,
    _comment: `The ${name} line, chalk white across all five lanes.`,
    params: { length: 0.3, width: round3(NEAR - FAR - 0.3), kerb: 0, surface: 'plaster', tint: '#ffffff', repeat: 1 },
  });
}
const inOrder = [...TRACK.lanes].sort((a, b) => a - b);
for (let i = 0; i < inOrder.length - 1; i += 1) {
  prop({
    build: 'path', position: at((TRACK.start + TRACK.finish) / 2, 0.005, round3((inOrder[i] + inOrder[i + 1]) / 2)), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: TRACK.start - TRACK.finish, width: 0.07, kerb: 0, surface: 'plaster', tint: '#f4efe6', repeat: 6 },
  });
}
// Flags over the start and the finish.
prop({
  build: 'flagline', position: '0 0 0', contact: false,
  _comment: 'Strings of flags across the track at the finish and at the start, and one more behind the child over the stalls of the fair.',
  params: {
    lines: `${TRACK.finish} ${round3(NEAR + 0.3)}, ${TRACK.finish} ${round3(FAR - 0.3)}; ${TRACK.start} ${round3(NEAR + 0.3)}, ${TRACK.start} ${round3(FAR - 0.3)}; -9 5, -3 5.5, 3 5.5, 9 5`,
    height: 3.3, colors: '#d6332b, #f5a300, #1c6fd0, #2f8f3a, #e25a00, #7a3fb0', every: 0.6, size: 0.4,
  },
});
// The rail fence along the far side of the track, a panel every three metres. None on the near side: it would stand between the child and the runners' legs.
for (let x = TRACK.to + 1.45; x <= TRACK.from - 1.4; x += 2.9) {
  prop({ model: 'realfence', position: at(round3(x), 0, round3(FAR - 0.5)), rotation: '0 0 0', scale: '1 1 1' });
}
// The fair round about: mud houses and big tents, none straight ahead (the names hang there) and none on the track.
const around = [
  ['realmudhouse', -15.5, -9, 74, 1], ['realmudhouse', 24, -3, -90, 1], ['realmudhouse', -17, 6, 120, 1.05],
  ['realmudhouse', 15, 8, -125, 0.95], ['realmudhouse', 2, 17, 180, 1],
  ['realfairtent', -15, -27, 20, 0.95], ['realfairtent', 15.5, -31, -10, 1.05],
  // The stalls of the fair, to the sides and behind the child: a cloth stall, two fair stalls and a chaat cart.
  ['realclothstall', -10.5, 0.5, 90, 1], ['realfairstall', 12, 3.2, -90, 1],
  // Two mango trees near the track, for shade.
  ['realmangotree', -11.5, -17, 40, 1], ['realmangotree', 12, -24, 200, 1],
  ['realfairstall', -4.5, 8.5, 180, 1], ['realfairstall', 4.5, 8.5, 180, 1], ['realchaatcartlight', 0, 7.5, 170, 1],
];
for (const [model, x, z, yaw, s] of around) {
  // The far tents and the cart behind the child throw no shadow anyone sees, and drawing it again cost the last steps the headset's budget.
  const quiet = model === 'realfairtent' || model === 'realchaatcartlight' || model === 'realmangotree';
  prop({ model, position: at(x, 0, z), rotation: `0 ${yaw} 0`, scale: scaled(s), ...(quiet ? { castShadow: false } : {}) });
}
// (No watchers: two people here cost 27,000 triangles and pushed the last steps over the headset's 150,000.)
// (No hay bales by the stands: with all five names up, the last steps needed their 5,000 triangles to stay under the headset's 150,000.)

/** The child begins turned a little to their right, degrees (less than nothing is to the right): the blocks are then to the left of straight ahead and the start line to the right, both in view. */
const FACING = -6;

const stage = {
  id: STAGE,
  _comment:
    'The race ground of a village fair, for the ordinal numbers lesson. A straight track of trodden earth runs across in front of the child, five lanes wide, from a chalk start line on their right to a finish line a little right of straight ahead and on past it to the left; strings of flags hang over both lines. ' +
    'A rail fence runs along its far side (none on the near side, where it would hide the runners\' legs); mud houses and two big fair tents stand round about, and behind the child the stalls of the fair and a chaat cart; the village pond, with lotus on it, lies in front of the track on the child\'s right; mango trees and low earth hills close the view on every side. The ground is the dry grassy earth of a village field, not sand. The five numbered blocks, in a curve in front of the track, and the animals are the lesson\'s. ' +
    'WRITTEN BY tools/build/ordinal.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116, _comment: 'Dimmed, so the sun and not the sky lights the ground: that is what makes a shadow dark.' },
  ground: { color: 'earth_color.jpg', normal: 'earth_normal.jpg', rough: 'earth_rough.jpg', ao: 'earth_ao.jpg', repeat: 44 },
  sun: { position: '-7 12 10.5', color: '#fff0d8', intensity: 2.3, _comment: 'Behind the child and a little to the left: it lights the front of every block and the face of every animal that turns to the child, and throws each shadow away from the child and a little to the right.' },
  light: { sky: '#e3e8ec', ground: '#97876a', intensity: 0.16 },
  fog: { color: '#dfe4dc', near: 36, far: 120 },
  shadows: true,
  shadow: { contactLift: 0.02, extent: 22, mapSize: 3072, centre: '2 0 -10', _comment: 'Centred on the track, reaching the blocks, the fence and the runners on the start line.' },
  start: { position: '0 1.25 0.2', facing: FACING },
  props,
};

/* -------------------------------------------------------------- lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add } = stepsFor(LESSON, tables, old);
for (const s of STEPS) add(s.say, s.length, { show: s.show });

const BUDGET = {
  triangles: 640000,
  drawCalls: 190,
  distinctProps: 16,
  why:
    'An animal is one placement for each part it plays (waiting on the start line, the race, waiting behind its block, hopping up, standing on it, hopping for joy), so the checker adds up about thirty animal placements; no step shows more than five animals at once, and the browser draws about what one step shows. ' +
    'The camel is the heaviest at 26,000 triangles. The race ground is closed by low earth hills, a ring of mango trees, tents and mud houses, and the sun shadows count every animal twice.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'First, second, third, fourth, fifth, and first and last, at the race of a village fair, beside the village pond (the fifth racer is a duck). "Hello kids!" first, with five animals waiting on the start line to the child\'s right: horse, camel, donkey, goat and duck. On "go" they run across in front of the child, from right to left, so the child sees from the side who is in front: the horse pulls ahead and the duck drops back, each crosses the finish line in its turn and runs on to wait behind its own painted block (1st to 5th in white on the fronts, left to right; the blocks stand in a curve and each faces the child). ' +
    'Then one step each: the next one is named and hops up onto its block, and its place hangs in the air (FIRST … FIFTH) with the Hindi on a card. The duck is fifth, and last. ' +
    'Then the horse hops as "first" is said and the duck as "last"; and last all five names over their stands. Words, place and parts come from `node tools/build/ordinal.js`: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
