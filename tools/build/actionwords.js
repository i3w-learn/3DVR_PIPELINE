#!/usr/bin/env node
/**
 * Lay the action words lesson out on a village ground.
 *
 *   node tools/build/actionwords.js    writes app/stages/gaonmaidan.json
 *                                      and app/lessons/eng-ukg-action-words.json
 *
 * "Action words tell us what someone is doing." Each action, one at a time,
 * really happening on the open ground at the edge of a village, on bare red
 * earth: a boy runs down the racing lane, a girl jumps, a boy walks by, four
 * children clap, a girl waves; a duck swims on the pond; a crow flies over and
 * lands on the stone platform under the old tree; a boy eats a banana, a boy
 * sleeps on the rope cot, a girl reads a book on the platform; and all of them
 * wave goodbye.
 *
 * The children and what they do are app/src/builders/actionlife.js; the duck
 * and the crow are lesson objects with their own parts
 * (app/src/behaviours/perform.js). Where everything stands is `actionPlan` in
 * app/src/builders/action-plan.js. Each action hangs in the air over its
 * scene: the word in solid letters, the sentence on a white card ("The boy
 * runs."), and its Hindi on a yellow card.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-ukg-action-words-s04.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTION_COLOURS as INK, ACTS, actionPlan } from '../../app/src/builders/action-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, round, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-action-words';
const STAGE = 'gaonmaidan';
const plan = actionPlan();
const { pond, tree, cot, lane, platform } = plan;
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;

/**
 * The steps, in order, one for each act in action-plan.js. `where` is which
 * scene the name hangs over; `word`, `line` and `hindi` are the name, the
 * sentence and the Hindi; `with` is what else the step shows.
 */
/** For the two scenes under the tree the child walks a few steps nearer to them, and back again after. */
// (Straight in front of the cot and the platform: from further left the sleeping boy and the reading girl were off at the right edge,
// and the name, turned to face the child, looked crooked on the teacher's screen.)
const NEAR_TREE = '2.6 0 -1.4';

/**
 * Where the names hang: as action-plan.js has them, but the title (which has no sentence under it) is let grow wider, and the name
 * under the tree hangs straight in front of the child's new place there.
 */
const signs = {
  ...plan.signs,
  title: { ...plan.signs.middle, word: { ...plan.signs.middle.word, widest: 2.7 } },
  tree: { ...plan.signs.tree, stand: { x: 2.9 }, turn: 0 },
};

const STEPS = [
  {
    act: 'hello', where: 'title', word: 'ACTION WORDS', hindi: 'क्रिया शब्द', ink: INK.title, length: 8000,
    say: { en: 'Hello kids! Action words tell us what someone is doing. Let\'s look!', hi: 'नमस्ते बच्चो! क्रिया शब्द बताते हैं कि कोई क्या कर रहा है। चलो देखें!' },
  },
  {
    act: 'run', where: 'middle', word: 'RUN', line: 'The boy runs.', hindi: 'दौड़ना', ink: INK.run, length: 8000,
    say: { en: 'The boy runs. Run!', hi: 'लड़का दौड़ता है। दौड़ना!' },
  },
  {
    act: 'jump', where: 'middle', word: 'JUMP', line: 'The girl jumps.', hindi: 'कूदना', ink: INK.jump, length: 7000,
    say: { en: 'The girl jumps. Jump!', hi: 'लड़की कूदती है। कूदना!' },
  },
  {
    act: 'walk', where: 'middle', word: 'WALK', line: 'The boy walks.', hindi: 'चलना', ink: INK.walk, length: 9500,
    say: { en: 'The boy walks. Walk!', hi: 'लड़का चलता है। चलना!' },
  },
  {
    act: 'clap', where: 'middle', word: 'CLAP', line: 'The children clap.', hindi: 'ताली बजाना', ink: INK.clap, length: 7000,
    say: { en: 'The children clap. Clap!', hi: 'बच्चे ताली बजाते हैं। ताली बजाना!' },
  },
  {
    act: 'wave', where: 'middle', word: 'WAVE', line: 'The girl waves.', hindi: 'हाथ हिलाना', ink: INK.wave, length: 7000,
    say: { en: 'The girl waves. Wave!', hi: 'लड़की हाथ हिलाती है। हाथ हिलाना!' },
  },
  {
    act: 'swim', where: 'pond', word: 'SWIM', line: 'The duck swims.', hindi: 'तैरना', ink: INK.swim, length: 8000, with: 'duck',
    say: { en: 'The duck swims. Swim!', hi: 'बत्तख तैरती है। तैरना!' },
  },
  {
    act: 'fly', where: 'middle', word: 'FLY', line: 'The bird flies.', hindi: 'उड़ना', ink: INK.fly, length: 8500, with: 'crow',
    say: { en: 'The bird flies. Fly!', hi: 'चिड़िया उड़ती है। उड़ना!' },
  },
  {
    act: 'eat', where: 'middle', word: 'EAT', line: 'The boy eats a banana.', hindi: 'खाना', ink: INK.eat, length: 9000,
    say: { en: 'The boy eats a banana. Eat!', hi: 'लड़का केला खाता है। खाना!' },
  },
  {
    act: 'sleep', where: 'tree', word: 'SLEEP', line: 'The boy sleeps.', hindi: 'सोना', ink: INK.sleep, length: 8500, with: 'zzz', stand: NEAR_TREE,
    say: { en: 'The boy sleeps. Sleep!', hi: 'लड़का सोता है। सोना!' },
  },
  {
    act: 'read', where: 'tree', word: 'READ', line: 'The girl reads a book.', hindi: 'पढ़ना', ink: INK.read, length: 9000, stand: NEAR_TREE,
    say: { en: 'The girl reads a book. Read!', hi: 'लड़की किताब पढ़ती है। पढ़ना!' },
  },
  {
    act: 'bye', where: 'title', word: 'ACTION WORDS', hindi: 'क्रिया शब्द', ink: INK.title, length: 11000,
    say: {
      en: 'Run, jump, walk, clap, wave, swim, fly, eat, sleep, read. These are action words!',
      hi: 'दौड़ना, कूदना, चलना, ताली बजाना, हाथ हिलाना, तैरना, उड़ना, खाना, सोना, पढ़ना। ये क्रिया शब्द हैं!',
    },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in action-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const FAR = { castShadow: false, contact: false };
const props = [
  // The ground: bare red earth (laterite) from wall to wall. A plain warm floor shows a shadow best.
  {
    build: 'path', position: '0 0 -2', contact: false, castShadow: false,
    params: { length: 34, width: 34, kerb: 0, surface: 'sand', tint: '#d9926a', repeat: 26 },
  },
  // The racing lane: two lines of white lime across the ground, in front of the child.
  ...[lane.near, lane.far].map((z) => ({
    build: 'path', position: at(lane.mid, 0.012, z), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: lane.long, width: 0.08, kerb: 0, surface: 'plaster', tint: '#ffffff', repeat: 4 },
  })),
  { build: 'actionlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },

  // The pond on the left, with a muddy bank, a few reeds and lily pads.
  {
    build: 'waterbody', position: at(pond.x, 0, pond.z), contact: false, castShadow: false,
    params: { shape: 'pond', radius: pond.radius, stretch: pond.stretch, color: '#2a5a5e', mud: '#6b4a33', rim: 0.5, trees: 2 },
  },
  {
    build: 'pondlife', position: at(pond.x, 0, pond.z), contact: false,
    params: { radius: pond.radius, stretch: pond.stretch, reeds: 9, tufts: 0, pads: 7, flies: 0, clear: 70, seed: 11 },
  },

  // The old tree on the right; its stone platform and the pillow on the cot are drawn by actionlife.
  { model: 'realneem', position: at(tree.x, 0, tree.z), rotation: '0 35 0', scale: '0.9 0.9 0.9', contact: false },
  { model: 'realcharpai', position: at(cot.x, 0, cot.z), rotation: `0 ${cot.facing} 0`, contact: false },
  { model: 'realclaypot', position: at(platform.x + 1.15, platform.top, platform.z + 0.9), contact: false },
  { model: 'realclaypot', position: at(platform.x + 1.55, 0, platform.z + 1.1), rotation: '0 40 0', contact: false },
  // (A buffalo stood here too: in the shade or in the sun, far off it was only a flat black shape.)
  { model: 'realhaybale', position: '8.0 0 -3.4', rotation: '0 25 0', scale: '1.4 1.4 1.4', contact: false },
  { model: 'realhandpump', position: at(pond.x + 2.2, 0, pond.z - 3.0), rotation: '0 40 0', contact: false },

  // The village all round: mud and thatched houses, a tiled old house, and mud walls between, so the ground is closed by the village and not by green hills.
  { model: 'realverandahouse', position: '-5.5 0 -18', rotation: '0 0 0', contact: false },
  // (Set well back: nearer, its tall roof stood right behind the word.)
  { model: 'realoldhouse', position: '6.5 0 -25', rotation: '0 0 0', contact: false },
  { model: 'realthatchhouse', position: '12.5 0 -15', rotation: '0 -35 0', contact: false },
  { model: 'realmudhouse', position: '-14.5 0 -14', rotation: '0 35 0', contact: false },
  { model: 'realmudhouse', position: '-15.5 0 -2.5', rotation: '0 90 0', ...FAR },
  { model: 'realthatchhouse', position: '-14.5 0 6.5', rotation: '0 110 0', contact: false },
  { model: 'realoldhouse', position: '15.5 0 -4.5', rotation: '0 -90 0', ...FAR },
  { model: 'realverandahouse', position: '14.5 0 6.5', rotation: '0 -100 0', contact: false },
  { model: 'realmudhouse', position: '-5 0 14', rotation: '0 180 0', ...FAR },
  { model: 'realthatchhouse', position: '5.5 0 13.5', rotation: '0 180 0', contact: false },
  { model: 'realmudwall', position: '-3.1 0 9', rotation: '0 180 0', contact: false },
  { model: 'realmudwall', position: '3.1 0 9', rotation: '0 180 0', contact: false },
  { model: 'realmudwall', position: '9.3 0 9.5', rotation: '0 170 0', contact: false },
  { model: 'realmudwall', position: '-9.3 0 9.5', rotation: '0 190 0', contact: false },
  { model: 'realmudwall', position: '-10.5 0 -16.5', rotation: '0 25 0', contact: false },
  { model: 'realmudwall', position: '9.8 0 -18.2', rotation: '0 -15 0', contact: false },
  { model: 'realmudwall', position: '-16 0 -8.5', rotation: '0 90 0', contact: false },
  { model: 'realmudwall', position: '16 0 1', rotation: '0 -90 0', contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The open ground at the edge of a village (गाँव का मैदान), on bare red earth: the place the action words lesson is taught in. ' +
    'Two white lime lines across the ground in front of the child mark the lane children race in. On the left a pond with a muddy bank, reeds and lily pads, and a hand pump beyond it; on the right an old neem tree on a round stone platform, a rope cot in front of it, and hay further off. Mud and thatched houses, a tiled old house and mud walls close it all round. ' +
    'The children and what they do on each step are `actionlife` (app/src/builders/actionlife.js); `acts` is what they do, in step order. Where everything stands is `actionPlan` in app/src/builders/action-plan.js. ' +
    'WRITTEN BY tools/build/actionwords.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: {
    position: '-11.8 11.7 7', color: '#fff1da', intensity: 2.3,
    _comment: 'Low and to the child\'s left, a little behind them: every child on the ground throws a clear dark shadow to the right and away, across the red earth.',
  },
  light: { sky: '#e2e9ee', ground: '#a07a5c', intensity: 0.2 },
  fog: { color: '#d8dfe2', near: 34, far: 115 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0.5 0 -4', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/**
 * A name in the air over its scene: the word in solid letters (two words are
 * two sets of letters side by side), the sentence on a white card and the
 * Hindi on a yellow card under it.
 */
function sign(key, where, word, line, hindi, color) {
  const spot = signs[where];
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.5;
  const words = word.split(' ');
  const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
  const widest = words.length > 1 ? spot.word.widest * 1.3 : spot.word.widest;
  const height = Math.min(spot.word.most, Math.floor((widest / perMetre) * 100) / 100);
  let left = -(perMetre * height) / 2;
  const things = words.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: 0.26, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: at(spot.stand.x + middle * Math.cos((spot.turn ?? 0) * Math.PI / 180), spot.word.y, spot.word.z - middle * Math.sin((spot.turn ?? 0) * Math.PI / 180)),
      ...(spot.turn ? { rotation: `0 ${spot.turn} 0` } : {}),
    };
  });
  // Without a sentence the Hindi card goes up into its place.
  if (line) {
    things.push({
      id: `line${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: line, height: spot.sentence.height, card: '#ffffff', ink: '#22303c' },
      position: at(spot.stand.x, spot.sentence.y, spot.sentence.z),
      ...(spot.turn ? { rotation: `0 ${spot.turn} 0` } : {}),
      arrive: 'pop',
    });
  }
  things.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: spot.hindi.height, card: '#fff3b0' },
    position: at(spot.stand.x, line ? spot.hindi.y : spot.sentence.y, spot.hindi.z),
    ...(spot.turn ? { rotation: `0 ${spot.turn} 0` } : {}),
    arrive: 'pop',
  });
  return things;
}

/* The duck and the crow: their parts, as birds.js writes them. */
const DUCK = 2.4;
const AFLOAT = round(pond.level - 0.1 * DUCK);
/** The duck: round and round a loop on the near half of the pond, from its first moment already swimming. */
function duck() {
  const c = { x: pond.x + 0.55, z: pond.z + 0.45 }, rx = 1.55, rz = 0.75, LAP = 12;
  const path = [];
  for (let i = 0; i <= 8; i += 1) {
    // Anticlockwise seen from above, starting on the near side going right, so it crosses in front of the child first.
    const angle = Math.PI / 2 - (i / 8) * Math.PI * 2;
    path.push({ t: (i / 8) * LAP, at: [c.x + Math.cos(angle) * rx, AFLOAT, c.z + Math.sin(angle) * rz] });
  }
  return {
    id: 'swimDuck', model: 'realduck', position: at(path[0].at[0], AFLOAT, path[0].at[2]), scale: `${DUCK} ${DUCK} ${DUCK}`, contact: false,
    sound: 'duck.mp3',
    perform: tidy({ moves: { paddle: { clip: 'walk', speed: 0.7 } }, loop: [0, LAP], bank: 0.35, bob: { high: 0.012, every: 1.5 }, path, play: [{ t: 0, move: 'paddle' }], calls: 4.2 }),
  };
}
const duckWake = { id: 'swimDuckWake', build: 'wake', contact: false, castShadow: false, params: { of: 'swimDuck', level: pond.level, every: 0.34, life: 3.2, from: 0.5, to: 2.5 }, position: '0 0 0' };

/** The crow: already in the air over the tree, it swoops left across in front of the child, comes round, and lands on the edge of the stone platform, where it caws. */
function crow() {
  const CROW = 2.9;
  const perch = [platform.x - 1.25, platform.top + 0.01, platform.z + 1.15];
  const path = [
    { t: 0, at: [4.2, 4.4, -7.2], pitch: -6 },
    { t: 1.1, at: [1.6, 3.2, -5.6] },
    { t: 2.2, at: [-1.4, 2.7, -4.8] },
    { t: 3.2, at: [-3.6, 3.3, -6.2] },
    { t: 4.3, at: [-1.8, 3.6, -7.8] },
    { t: 5.4, at: [1.6, 2.4, -6.6], pitch: -12 },
    { t: 6.2, at: perch, yaw: -40, pitch: -18, stop: true },
    { t: 6.6, at: perch, yaw: -38, stop: true },
    { t: 12, at: perch, yaw: -38, stop: true },
  ];
  return {
    id: 'flyCrow', model: 'realcrow', position: at(...path[0].at), scale: `${CROW} ${CROW} ${CROW}`, contact: false, sound: 'crow.mp3',
    perform: tidy({
      moves: {
        fly: { clip: 'root|TakeOff', from: 7.44, to: 8.31, speed: 1.7 },
        flare: { clip: 'root|TakeOff', from: 10.05, to: 10.4, speed: 0.8, once: true },
        look: { clip: 'root|TakeOff', from: 0.2, to: 4.2, speed: 0.9 },
        caw: { clip: 'root|TakeOff', from: 4.55, to: 6.1, speed: 0.95, once: true },
      },
      path,
      play: [{ t: 0, move: 'fly' }, { t: 5.85, move: 'flare', fade: 0.2 }, { t: 6.3, move: 'look', fade: 0.35 }, { t: 7.2, move: 'caw' }],
      calls: 7.3,
    }),
  };
}

/** "Z z z" over the sleeping boy's head. */
const zzz = {
  id: 'sleepZ', build: 'sleepz', contact: false, castShadow: false,
  params: { size: 0.2, rise: 0.6, every: 3.6 },
  position: at(cot.x - 0.5, cot.top + 0.45, cot.z + 0.05),
};

const WITH = { duck: () => [duck(), duckWake], crow: () => [crow()], zzz: () => [zzz] };
for (const model of ['realduck', 'realcrow', 'realneem', 'realcharpai']) if (!library[model]) throw new Error(`${model} is not in the library`);

const BUDGET = {
  distinctProps: 13,
  maxTriangles: 120000,
  why:
    'Eleven different models stand on the village ground (the tree, the rope cot, clay pots, a hay bale, a hand pump, three kinds of house, an old house, mud walls, and the duck and the crow on their own steps), where a place is allowed four: ' +
    'a village ground is known by its things, and with four it is an empty field. The houses are a few hundred to four thousand triangles each. ' +
    'Not in the checker\'s sum, because they are built and not placed: the children (about 6,000 triangles each; a page shows one to four of them), the stone platform, the pillow, the banana and the book.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = [...sign(key, each.where, each.word, each.line, each.hindi, each.ink), ...(each.with ? WITH[each.with]() : [])];
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id), ...(each.stand ? { stand: each.stand } : {}) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Action words, on the open ground at the edge of a village, on bare red earth (app/stages/gaonmaidan.json), each one somebody or something DOING it as the voice says it. ' +
    '"Hello kids!": a girl and a boy wave. Then: a boy runs down the racing lane and back; a girl jumps on the spot; a boy walks slowly across; four children clap; a girl waves; ' +
    'a duck swims round the pond while the girl points at it; a crow flies over, round, and lands on the stone platform, and caws; a boy eats a banana, bite by bite; ' +
    'a boy sleeps on the rope cot with "Z z z" over him; a girl reads a book on the platform, turning its pages; and all four wave goodbye. ' +
    'Each action hangs over its scene: the word in solid letters, the sentence on a white card, its Hindi on a yellow card. ' +
    `What the children do on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); they are app/src/builders/actionlife.js. The duck and the crow play their parts by app/src/behaviours/perform.js. ` +
    'Words, layout and the place all come from tools/build/actionwords.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
