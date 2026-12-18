#!/usr/bin/env node
/**
 * Lay the "first, second, third… first and last" lesson out at a desert fair race.
 *
 *   node tools/build/ordinal.js     writes app/stages/dodmaidan.json
 *                                   and app/lessons/math-lkg-ordinal-numbers.json
 *
 * The place is the race ground of a village fair in the desert: a track of
 * trodden earth on sand, rope fences down both sides, strings of flags over
 * the start and the finish, mud houses and big fair tents round about, and
 * sand dunes closing the view on every side. No grass anywhere.
 *
 * The track runs straight away from the child. Five animals race down it
 * towards them, each in its own lane: horse, camel, donkey, goat and duck.
 * Just past the finish line, in front of the child, stand five low wooden
 * stands with a big number in front of each, 1 to 5 from left to right, one
 * in line with each lane. So an animal that finishes walks straight on, up
 * onto its stand, and the row of stands fills up left to right in the order
 * they come in.
 *
 *   1  "Hello kids!"  the five wait at the start, far away       RACE
 *   2  "Ready, steady, go!"  all five run; they string out       GO
 *   3–7  each step one animal crosses the line and stands on its
 *        number while the rest run on            FIRST … FIFTH
 *   8  the horse is first, the duck is last: both hop      FIRST  LAST
 *   9  all five named again, each word over its stand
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

/** The lanes, left to right: one per animal, one per stand. */
const LANES = [-4.4, -2.2, 0, 2.2, 4.4];
/** Where the race starts and ends, and where the stands are (their middle), along the track. */
const START = -30;
const FINISH = -8.2;
const STAND = { z: -5.2, wide: 0.7, deep: 1.0, top: need('realwoodplatform').height };
/** Half the width of the track, and where its fences run. */
const TRACK = { half: 6.2, from: START - 6, to: FINISH + 4.4 };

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

/** Where each racer is along the track after step 2 (strung out), and how far the ones still running go each step after. */
const STRUNG = [-12, -14.5, -17, -19.5, -22];
const ON = 2.5;
/** Where a racer waits, just behind the line, when its turn to finish comes: the front of the field. */
const LEADER = -12;

/** Where racer `r` is when step `s` (1-based) ends. Null once it is on its stand. */
function placeAfter(r, s) {
  if (s <= 1) return START;
  if (s === 2) return STRUNG[r];
  const finishedAt = 3 + r; // the step it crosses the line in
  if (s >= finishedAt) return null;
  return STRUNG[r] + ON * (s - 2);
}

const scaled = (s) => at(s, s, s);

/** The moves a racer's clips give it. The duck has no clip to stand in: it stands in the first moment of its walk. */
function moves(racer) {
  return {
    run: { clip: racer.walk, speed: racer.pace },
    stand: racer.rest ? { clip: racer.rest, speed: 1 } : { clip: racer.walk, from: 0, to: 0 },
    hop: racer.rest ? { clip: racer.rest, speed: 1 } : { clip: racer.walk, speed: 2 },
  };
}

/** Where the model must be put for the animal to stand at `where`. */
const shifted = (racer, where) => (racer.offset ? where.map((v, i) => Math.round((v + racer.offset[i]) * 1000) / 1000) : where);

/** A racer as one object, with its part (`path` and `play`) for the steps it is shown in. */
function racerObject(racer, id, path, play, more = {}) {
  return {
    id,
    model: racer.model,
    position: at(...shifted(racer, path[0].at)),
    rotation: '0 0 0',
    scale: scaled(racer.scale),
    contact: false,
    perform: tidy({ moves: moves(racer), path: path.map((p) => ({ ...p, at: shifted(racer, p.at), yaw: p.yaw + racer.face })), play, ...more }),
  };
}

const HOLD = 40; // seconds a still part lasts: longer than any step
const standsAt = (r) => [LANES[r], STAND.top, STAND.z];
const laneAt = (r, z) => [LANES[r], 0, z];
/** On its stand an animal turns to look at the child, degrees: the outer ones turn most. */
const toChild = (r) => Math.round((Math.atan2(-LANES[r], -STAND.z) * 180) / Math.PI);

/** Still, in its lane at `z`, or on its stand. */
const still = (racer, r, id, where, yaw = 0) =>
  racerObject(racer, id, [
    { t: 0, at: where, yaw, stop: true },
    { t: HOLD, at: where, yaw, stop: true },
  ], [{ t: 0, move: 'stand' }]);

/** Runs on down its lane from `from` to `to` in `secs`, then stands. */
const runs = (racer, r, id, from, to, secs, startAt = 0) =>
  racerObject(racer, id, [
    { t: 0, at: laneAt(r, from), yaw: 0 },
    ...(startAt ? [{ t: startAt, at: laneAt(r, from), yaw: 0 }] : []),
    { t: startAt + secs, at: laneAt(r, to), yaw: 0, stop: true },
    { t: HOLD, at: laneAt(r, to), yaw: 0, stop: true },
  ], [{ t: 0, move: startAt ? 'stand' : 'run' }, ...(startAt ? [{ t: startAt, move: 'run', fade: 0.3 }] : []), { t: startAt + secs - 0.1, move: 'stand', fade: 0.4 }]);

/** Comes in from `from`, over the line and up onto its stand, and calls once there. */
function finishes(racer, r, id, from, secs) {
  const up = standsAt(r);
  const edge = [LANES[r], 0, STAND.z - STAND.deep * need('realwoodplatform').depth / 2 - 0.4];
  const k = (edge[2] - from) / (up[2] - from);
  return {
    ...racerObject(racer, id, [
      { t: 0, at: laneAt(r, from), yaw: 0 },
      { t: secs * k, at: edge, yaw: 0, arc: 0.18 },
      { t: secs, at: up, yaw: toChild(r), stop: true },
      { t: HOLD, at: up, yaw: toChild(r), stop: true },
    ], [{ t: 0, move: 'run' }, { t: secs - 0.1, move: 'stand', fade: 0.4 }], racer.sound ? { calls: secs + 0.6 } : {}),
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

const sign = signs(font, { word: { x: 0, y: 3.55, z: -6.6, most: 0.78, widest: 5 }, hindi: { y: 2.92, height: 0.5 } });
/** The small names of step 9: each over its own stand, its Hindi card above it. */
const small = signs(font, { word: { x: 0, y: 2.78, z: STAND.z - 0.2, most: 0.34, widest: 1.95 }, hindi: { y: 3.28, height: 0.32 } });

const INKS = ['#d6332b', '#1c6fd0', '#2f8f3a', '#7a3fb0', '#e25a00'];
const ORDINALS = [
  { word: 'FIRST', hi: 'पहला' },
  { word: 'SECOND', hi: 'दूसरा' },
  { word: 'THIRD', hi: 'तीसरा' },
  { word: 'FOURTH', hi: 'चौथा' },
  { word: 'FIFTH', hi: 'पाँचवाँ' },
];

/** The number in front of each stand, standing on the sand: 1 to 5. */
const numbers = LANES.map((x, i) => ({
  id: `standNumber${i + 1}`, build: 'letter3d', castShadow: true,
  params: { char: String(i + 1), height: 0.5, depth: 0.16, drop: 0, color: INKS[i], float: false, shadow: false, spacing: SPACING },
  position: at(x, 0.04, STAND.z + (STAND.deep * need('realwoodplatform').depth) / 2 + 0.25),
}));
const stands = LANES.map((x, i) => ({
  id: `stand${i + 1}`, model: 'realwoodplatform',
  position: at(x, 0, STAND.z), rotation: '0 0 0', scale: at(STAND.wide, 1, STAND.deep),
}));
const ALWAYS = [...stands, ...numbers];

/* --------------------------------------------------------------- steps -- */

const STEPS = [];
const objects = [...ALWAYS];
const shown = (list) => list.map((o) => o.id);

// 1. The five wait at the start, far down the track.
{
  const racers = RACERS.map((racer, r) => still(racer, r, `${racer.key}Start`, laneAt(r, START)));
  const words = sign('Race', 'RACE', 'दौड़', '#d6332b');
  objects.push(...racers, ...words);
  STEPS.push({
    say: { en: 'Hello kids! It is race day at the village fair. Five animals will run a race.', hi: 'नमस्ते बच्चो! आज गाँव के मेले में दौड़ है। पाँच जानवर दौड़ लगाएँगे।' },
    length: 9000, show: [...shown(ALWAYS), ...shown(racers), ...shown(words)],
  });
}

// 2. Go! They all run, and string out: the horse ahead, the duck at the back.
{
  const racers = RACERS.map((racer, r) => runs(racer, r, `${racer.key}Go`, START, STRUNG[r], 9, 1.6));
  const words = sign('Go', 'GO', 'दौड़ो', '#2f8f3a');
  objects.push(...racers, ...words);
  STEPS.push({
    say: { en: 'Ready, steady, go! Who will come first?', hi: 'एक, दो, तीन... दौड़ो! कौन पहले आएगा?' },
    length: 11500, show: [...shown(ALWAYS), ...shown(racers), ...shown(words)],
  });
}

// 3–7. One finishes each step; the rest run on.
const resting = RACERS.map((racer, r) => still(racer, r, `${racer.key}Rest`, standsAt(r), toChild(r)));
const SAY = [
  { en: 'The horse comes first. The horse is first!', hi: 'घोड़ा सबसे पहले आया। घोड़ा पहला है!' },
  { en: 'The camel comes second. The camel is second.', hi: 'ऊँट दूसरे नंबर पर आया। ऊँट दूसरा है।' },
  { en: 'The donkey comes third. The donkey is third.', hi: 'गधा तीसरे नंबर पर आया। गधा तीसरा है।' },
  { en: 'The goat comes fourth. The goat is fourth.', hi: 'बकरी चौथे नंबर पर आई। बकरी चौथी है।' },
  { en: 'The duck comes fifth. The duck is last.', hi: 'बत्तख पाँचवें नंबर पर आई। बत्तख सबसे आख़िरी है।' },
];
RACERS.forEach((racer, n) => {
  const s = 3 + n;
  const here = [];
  RACERS.forEach((other, r) => {
    if (r < n) here.push(resting[r]);
    else if (r === n) here.push(finishes(other, r, `${other.key}Finish`, LEADER, other.key === 'duck' ? 4.6 : 3.4));
    else here.push(runs(other, r, `${other.key}Run${s}`, placeAfter(r, s - 1), placeAfter(r, s), 3.2));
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
  const first = sign('BestFirst', 'FIRST', 'पहला', INKS[0], { x: -3.1, widest: 2.8, most: 0.66 });
  const last = sign('BestLast', 'LAST', 'आख़िरी', INKS[4], { x: 3.1, widest: 2.8, most: 0.66 });
  objects.push(horse, duck, ...first, ...last);
  STEPS.push({
    say: { en: 'The horse is first. The duck is last. First and last!', hi: 'घोड़ा पहला है। बत्तख आख़िरी है। पहला और आख़िरी!' },
    length: 9000, show: [...shown(ALWAYS), ...shown(here), ...shown(first), ...shown(last)],
  });
}

// 9. All five again, each word over its own stand.
{
  const words = ORDINALS.flatMap((o, i) => small(`All${i + 1}`, o.word, o.hi, INKS[i], { x: LANES[i] }));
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
  _comment: 'The desert all round: sand dunes rising from twenty-eight metres out, higher than anywhere else in the app, so they and not a ring of green hills close the view.',
  params: { radius: 110, inner: 28, height: 6, texture: 'sand', repeat: 40, seed: 7 },
});
prop({
  build: 'path', position: at(0, 0, (TRACK.from + TRACK.to) / 2), rotation: '0 0 0', contact: false, castShadow: false,
  _comment: 'The race track: earth trodden hard, running straight away from the child, past the stands, to the start and beyond.',
  params: { length: TRACK.to - TRACK.from, width: TRACK.half * 2, kerb: 0, surface: 'plaster', tint: '#c48f63', repeat: 30 },
});
// The white lines: start, finish, and the four between the lanes.
for (const [z, name] of [[START + 1.3, 'start'], [FINISH, 'finish']]) {
  prop({
    build: 'path', position: at(0, 0.006, z), rotation: '0 0 0', contact: false, castShadow: false,
    _comment: `The ${name} line, chalk white across all five lanes.`,
    params: { length: 0.28, width: TRACK.half * 2 - 0.6, kerb: 0, surface: 'plaster', tint: '#ffffff', repeat: 1 },
  });
}
for (const x of [-3.3, -1.1, 1.1, 3.3]) {
  prop({
    build: 'path', position: at(x, 0.005, (START + 1.3 + FINISH) / 2), rotation: '0 0 0', contact: false, castShadow: false,
    params: { length: FINISH - START - 1.3, width: 0.07, kerb: 0, surface: 'plaster', tint: '#f4efe6', repeat: 6 },
  });
}
// Flags over the start and the finish.
prop({
  build: 'flagline', position: '0 0 0', contact: false,
  _comment: 'Strings of flags across the track at the finish and at the start, and one more behind the child over the stalls of the fair.',
  params: {
    lines: `${-TRACK.half - 0.3} ${FINISH}, ${TRACK.half + 0.3} ${FINISH}; ${-TRACK.half - 0.3} ${START + 1.3}, ${TRACK.half + 0.3} ${START + 1.3}; -9 5, -3 5.5, 3 5.5, 9 5`,
    height: 3.3, colors: '#d6332b, #f5a300, #1c6fd0, #2f8f3a, #e25a00, #7a3fb0', every: 0.6, size: 0.4,
  },
});
// The rope fences down both sides of the track, a panel every three metres.
for (const side of [-1, 1]) {
  for (let z = TRACK.from + 1.5; z <= FINISH - 1; z += 2.9) {
    prop({ model: 'realfence', position: at(side * (TRACK.half + 0.5), 0, z), rotation: '0 90 0', scale: '1 1 1' });
  }
}
// The fair round about: mud houses and big tents, none straight ahead (the names hang there) and none on the track.
const around = [
  ['realmudhouse', -15.5, -9, 74, 1], ['realmudhouse', 16.5, -13, -80, 1], ['realmudhouse', -17, 6, 120, 1.05],
  ['realmudhouse', 15, 8, -125, 0.95], ['realmudhouse', 2, 17, 180, 1],
  ['realfairtent', -15, -27, 20, 0.95], ['realfairtent', 15.5, -31, -10, 1.05],
  // The stalls of the fair, to the sides and behind the child: a cloth stall, two fair stalls and a chaat cart.
  ['realclothstall', -10.5, 0.5, 90, 1], ['realfairstall', 10.5, 1, -90, 1],
  ['realfairstall', -4.5, 8.5, 180, 1], ['realfairstall', 4.5, 8.5, 180, 1], ['realchaatcartlight', 0, 7.5, 170, 1],
];
for (const [model, x, z, yaw, s] of around) {
  prop({ model, position: at(x, 0, z), rotation: `0 ${yaw} 0`, scale: scaled(s) });
}
// Two people watching from behind the fences, near the finish.
prop({ model: 'realturbanman', position: at(-7.6, 0, -11.5), rotation: '0 90 0', scale: '1 1 1' });
prop({ model: 'realsareewoman', position: at(7.7, 0, -13.2), rotation: '0 -90 0', scale: '1 1 1' });
// Hay bales by the stands, as at any village race.
prop({ model: 'realhaybale', position: at(-6.6, 0, -4.6), rotation: '0 15 0', scale: '1.4 1.4 1.4' });
prop({ model: 'realhaybale', position: at(6.7, 0, -5.4), rotation: '0 -20 0', scale: '1.4 1.4 1.4' });

const stage = {
  id: STAGE,
  _comment:
    'The race ground of a village fair in the desert, for the ordinal numbers lesson. A straight track of trodden earth runs away from the child, five lanes wide, with a chalk start line far off and a finish line eight metres in front; strings of flags hang over both. ' +
    'Rope fences run down both sides; mud houses and two big fair tents stand round about, and behind the child the stalls of the fair and a chaat cart; sand dunes close the view on every side, so there is no grass anywhere. The five numbered stands and the animals are the lesson\'s, not the stage\'s. ' +
    'WRITTEN BY tools/build/ordinal.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116, _comment: 'Dimmed, so the sun and not the sky lights the ground: that is what makes a shadow dark.' },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 44 },
  sun: { position: '-11.8 11.7 7', color: '#fff0d8', intensity: 2.3, _comment: 'Low and to the child\'s left, a little behind: every animal throws its shadow forward and to the right across the pale track.' },
  light: { sky: '#e3e8ec', ground: '#a8916c', intensity: 0.16 },
  fog: { color: '#e6dccb', near: 36, far: 120 },
  shadows: true,
  shadow: { contactLift: 0.02, extent: 22, mapSize: 3072, centre: '0 0 -10', _comment: 'Centred down the track, reaching the stands, the fences and the far runners.' },
  start: { position: '0 1.25 0.2', facing: 0 },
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
    'An animal that moves in several steps is one placement per step it moves in (perform.js starts a part at second 0 of each step), so the checker adds up about thirty animal placements; no step shows more than five animals at once, and the browser draws about what one step shows. ' +
    'The camel is the heaviest at 26,000 triangles. The race ground is closed by dunes, tents and mud houses so that no green field shows, and the sun shadows count every animal twice.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'First, second, third, fourth, fifth, and first and last, at the race of a village fair in the desert. "Hello kids!" first, with five animals waiting at the start far down the track: horse, camel, donkey, goat and duck. On "go" they all run towards the child and string out. ' +
    'Then one step each: the one in front crosses the finish line and walks up onto its numbered stand (1 to 5, left to right, one in line with each lane) while the rest run on, and its place hangs in the air (FIRST … FIFTH) with the Hindi on a card. The duck is fifth, and last. ' +
    'Then the horse hops as "first" is said and the duck as "last"; and last all five names over their stands. Words, place and parts come from `node tools/build/ordinal.js`: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
