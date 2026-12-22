#!/usr/bin/env node
/**
 * Lay the naming words lesson out on a small-town railway platform.
 *
 *   node tools/build/namingwords.js    writes app/stages/railplatform.json
 *                                      and app/lessons/eng-ukg-naming-words.json
 *
 * "Naming words are names of people, animals, places and things." The child
 * stands on the platform of a small-town station: two lines of track in front,
 * a goods engine standing on the far line, tin-roofed platform sheds either
 * side, and over the tracks a town with a school and a park. Each name comes
 * as its thing does something: a teacher and a doctor waiting on the
 * platform, a cow wandering along it (as cows do), a dog trotting up and
 * barking, the school bus pulling up at the school across the line, the
 * children's park beside it, a schoolbag put down on the platform, and a ball a
 * boy kicks across the platform.
 *
 * The children, the ball and what they do are `wordfolk`
 * (app/src/builders/wordfolk.js), told here what to do on each step; the
 * teacher, the cow, the dog and the bus are lesson objects, the animals and
 * the bus with their own parts (app/src/behaviours/perform.js). Each name
 * hangs over its scene as in the action words lesson (tools/lib/wordcards.js):
 * the word in solid letters, a sentence on a white card ("The cow is an
 * animal.") and its Hindi on a yellow card.
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (eng-ukg-naming-words-s04.mp3): moving a step means recording again from
 * that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { wordSign } from '../lib/wordcards.js';

const LESSON = 'eng-ukg-naming-words';
const STAGE = 'railplatform';
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

/** The colour of each kind of name: people blue, animals green, places orange, things pink. */
const INK = { title: '#6a2c91', person: '#1c64c4', animal: '#0f8a32', place: '#e8590c', thing: '#d6336c' };

/* Where things are. The child stands at the middle of the platform, looking over the tracks. */
const EDGE = -5.0; // the platform's edge
const NEAR_LINE = -7.0, FAR_LINE = -10.8; // the two lines of track
const ROAD = -17.0; // the town road over the line, in front of the school
const SCHOOL = { x: -6.5, z: -25.5 };
const PARK = { x: 9.5, z: -16.3 }; // right behind the railway fence: the town road ends at its edge
const BENCH = { x: -3.0, z: -3.9 }; // a platform bench
/** The bag stands on the pale stone in front of the child: on the brown bench it was brown on brown, behind the boy. */
const BAG = { x: -0.25, z: -3.2 };

/**
 * Where each name hangs: near the child, in the middle, or (for the two places) near the child but in line with the school and the park
 * across the line, over their roofs and trees and turned to face the child. Hung out over the places themselves, 18 m off, the signs
 * were too small to read. The title has no sentence under it, so it is let grow wider.
 */
const SPOT = {
  middle: { x: 0, z: -4.7 },
  title: { x: 0, z: -4.7, widest: 3.3 },
  school: { x: -1.75, z: -5.75, base: 2.3, k: 1.25, turn: 9 },
  park: { x: 2.2, z: -5.5, base: 2.3, k: 1.25, turn: -12 },
};

/* ------------------------------------------------------ who does what -- */

const FOLK = {
  hello: [
    { who: 'girl', x: -0.5, z: -2.7, face: 8, do: 'wave' },
    { who: 'boy', x: 0.5, z: -2.8, face: -8, do: 'wave' },
  ],
  teacher: [], doctor: [],
  cow: [{ who: 'girl', x: -1.9, z: -2.4, face: 40, do: 'point', at: [0.2, 1.0, -4.4], from: 3.0, to: 6.5 }],
  dog: [{ who: 'boy', x: 1.3, z: -2.5, face: -40, do: 'stand', at: [-0.2, 0.3, -3.3] }],
  school: [],
  // Two children playing in the park over the line: one jumping for joy, one waving.
  park: [
    { who: 'girl2', x: PARK.x - 0.9, z: PARK.z + 1.0, face: -15, do: 'happy', from: 0.5 },
    { who: 'boy2', x: PARK.x + 2.6, z: PARK.z + 0.9, face: -30, do: 'wave' },
  ],
  bag: [{ who: 'boy', x: 0.85, z: -2.9, face: -70, do: 'point', at: [BAG.x, 0.3, BAG.z], hand: -1, from: 1.2 }],
  ball: [{ who: 'boy', x: -1.0, z: -2.9, face: 80, do: 'kick', from: 1.2 }],
  bye: [
    { who: 'girl2', x: -1.3, z: -3.2, face: 15, do: 'wave' },
    { who: 'girl', x: -0.45, z: -2.9, face: 6, do: 'wave' },
    { who: 'boy', x: 0.42, z: -2.95, face: -6, do: 'wave' },
    { who: 'boy2', x: 1.25, z: -3.25, face: -15, do: 'wave' },
  ],
};
// The ball stops near the child, in the middle: far off to the right it was a red dot.
const BALL = { from: [-0.76, -2.86], to: [0.9, -3.0], time: 2.8 };

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    act: 'hello', where: 'title', word: 'NAMING WORDS', hindi: 'संज्ञा', ink: INK.title, length: 9000,
    say: { en: 'Hello kids! Naming words are names of people, animals, places and things. Let\'s look!', hi: 'नमस्ते बच्चो! संज्ञा शब्द लोगों, जानवरों, जगहों और चीज़ों के नाम होते हैं। चलो देखें!' },
  },
  {
    act: 'teacher', where: 'middle', word: 'TEACHER', line: 'The teacher is a person.', hindi: 'शिक्षिका', ink: INK.person, length: 8000, with: 'teacher',
    say: { en: 'The teacher is a person. Teacher!', hi: 'शिक्षिका एक व्यक्ति है। शिक्षिका!' },
  },
  {
    act: 'doctor', where: 'middle', word: 'DOCTOR', line: 'The doctor is a person.', hindi: 'डॉक्टर', ink: INK.person, length: 8000, with: 'doctor',
    say: { en: 'The doctor is a person. Doctor!', hi: 'डॉक्टर एक व्यक्ति है। डॉक्टर!' },
  },
  {
    act: 'cow', where: 'middle', word: 'COW', line: 'The cow is an animal.', hindi: 'गाय', ink: INK.animal, length: 9500, with: 'cow',
    say: { en: 'The cow is an animal. Cow!', hi: 'गाय एक जानवर है। गाय!' },
  },
  {
    act: 'dog', where: 'middle', word: 'DOG', line: 'The dog is an animal.', hindi: 'कुत्ता', ink: INK.animal, length: 8500, with: 'dog',
    say: { en: 'The dog is an animal. Dog!', hi: 'कुत्ता एक जानवर है। कुत्ता!' },
  },
  {
    act: 'school', where: 'school', word: 'SCHOOL', line: 'The school is a place.', hindi: 'विद्यालय', ink: INK.place, length: 9500, with: 'bus',
    say: { en: 'The school is a place. School!', hi: 'विद्यालय एक जगह है। विद्यालय!' },
  },
  {
    act: 'park', where: 'park', word: 'PARK', line: 'The park is a place.', hindi: 'पार्क', ink: INK.place, length: 8500,
    say: { en: 'The park is a place. Park!', hi: 'पार्क एक जगह है। पार्क!' },
  },
  {
    act: 'bag', where: 'middle', word: 'BAG', line: 'The bag is a thing.', hindi: 'बस्ता', ink: INK.thing, length: 8000, with: 'bag',
    say: { en: 'The bag is a thing. Bag!', hi: 'बस्ता एक चीज़ है। बस्ता!' },
  },
  {
    act: 'ball', where: 'middle', word: 'BALL', line: 'The ball is a thing.', hindi: 'गेंद', ink: INK.thing, length: 8000,
    say: { en: 'The ball is a thing. Ball!', hi: 'गेंद एक चीज़ है। गेंद!' },
  },
  {
    act: 'bye', where: 'title', word: 'NAMING WORDS', hindi: 'संज्ञा', ink: INK.title, length: 12000,
    say: {
      en: 'Teacher, doctor, cow, dog, school, park, bag, ball. These are naming words!',
      hi: 'शिक्षिका, डॉक्टर, गाय, कुत्ता, विद्यालय, पार्क, बस्ता, गेंद। ये संज्ञा शब्द हैं!',
    },
  },
];
const ACTS = STEPS.map((step) => step.act);

/* ------------------------------------------------------- the place -- */

const FAR = { castShadow: false, contact: false };
const SHED = need('realplatformshed');
const props = [
  // The platform: grey stone paving under the child, ending at a white edge with a yellow line painted back from it.
  {
    build: 'path', position: at(0, 0, (EDGE + 8) / 2), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 70, width: 8 - EDGE, kerb: 0, surface: 'paving', tint: '#c9c2b4', repeat: 30 },
  },
  {
    build: 'path', position: at(0, 0.012, EDGE + 0.2), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 70, width: 0.4, kerb: 0, surface: 'plaster', tint: '#f1efe8', repeat: 20 },
  },
  {
    build: 'path', position: at(0, 0.014, EDGE + 0.75), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 70, width: 0.12, kerb: 0, surface: 'plaster', tint: '#f2c21b', repeat: 20 },
  },
  // Two lines of track across the view, and a goods engine standing on the far one, to the right.
  { build: 'railway', position: at(0, 0, NEAR_LINE), rotation: '0 90 0', params: { length: 120 }, contact: false, castShadow: false },
  { build: 'railway', position: at(0, 0, FAR_LINE), rotation: '0 90 0', params: { length: 120 }, contact: false, castShadow: false },
  { model: need('realtrain'), position: at(17, 0.24, FAR_LINE), rotation: '0 90 0', contact: false },
  // Tin-roofed platform sheds to either side, benches under them and on the open platform, lamps.
  { model: SHED, position: at(-10.5, 0, -1.5), rotation: '0 0 0', contact: false },
  { model: SHED, position: at(-17.4, 0, -1.5), rotation: '0 0 0', contact: false },
  { model: SHED, position: at(10.5, 0, -1.5), rotation: '0 0 0', contact: false },
  { model: SHED, position: at(17.4, 0, -1.5), rotation: '0 0 0', contact: false },
  { model: need('realwoodbench'), position: at(BENCH.x, 0, BENCH.z), rotation: '0 0 0', contact: false },
  { model: 'realwoodbench', position: at(-10.5, 0, -0.4), rotation: '0 0 0', contact: false },
  { model: 'realwoodbench', position: at(10.5, 0, -0.4), rotation: '0 0 0', contact: false },
  { model: need('realroadlight'), position: at(-7.5, 0, EDGE + 1.3), rotation: '0 0 0', scale: '0.75 0.75 0.75', contact: false },
  { model: 'realroadlight', position: at(7.5, 0, EDGE + 1.3), rotation: '0 0 0', scale: '0.75 0.75 0.75', contact: false },
  // Passengers waiting further along, with their luggage.
  { model: need('realsareewoman'), position: at(-7.8, 0, -2.6), rotation: '0 60 0', contact: false },
  { model: need('cosycrate'), position: at(8.3, 0, -2.4), rotation: '0 20 0', contact: false },
  // The back of the platform behind the child: the station's wall.
  { model: need('realyardwall'), position: at(-6.3, 0, 8), rotation: '0 180 0', contact: false },
  { model: 'realyardwall', position: at(0, 0, 8), rotation: '0 180 0', contact: false },
  { model: 'realyardwall', position: at(6.3, 0, 8), rotation: '0 180 0', contact: false },
  {
    build: 'building', position: at(0, 0, 15), rotation: '0 180 0', contact: false,
    params: { floors: 1, width: 22, depth: 8, floorHeight: 4.2, windows: 7, veranda: true, sign: 'RAILWAY STATION', wall: '#e9cfa2', trim: '#8e2a1c', roof: '#d6c6aa' },
  },

  // Over the line: a fence, the town road, the school in its compound and the children's park beside it.
  ...[-15, -9, -3, 3, 9, 15].map((x) => ({ model: need('realfence'), position: at(x, 0, -13.2), rotation: '0 0 0', scale: '2 1 1', ...FAR })),
  // The road comes in from the left, past the school gate, and ends at the park.
  {
    build: 'path', position: at(-21.2, 0, ROAD), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 49, width: 6, kerb: 0.12, surface: 'asphalt', repeat: 16 },
  },
  {
    build: 'building', position: at(SCHOOL.x, 0, SCHOOL.z), contact: false,
    params: { floors: 2, width: 15, depth: 8, floorHeight: 3.3, windows: 6, veranda: true, sign: 'SCHOOL', wall: '#f2e2b0', trim: '#2b5d9a', roof: '#d2c9b4' },
  },
  { build: 'wall', position: at(SCHOOL.x, 0, -20.6), params: { length: 18, height: 1.6, gate: 4, wall: '#efe3c6', trim: '#2b5d9a' }, contact: false, castShadow: false },
  { build: 'flagpole', position: at(SCHOOL.x - 4.8, 0, -21.8), contact: false },
  // The park: a low railing, trees, a slide and a see-saw, benches.
  // (A patch of grass right behind the railway fence, and a big slide, swings and a see-saw in bright paint at the front of it: across
  // two lines of track a park has to be near, big and bright to be seen at all. Before, it was one small slide on grey paving beyond
  // the road, and nobody could tell it was a park.)
  {
    build: 'path', position: at(PARK.x + 0.4, 0.012, PARK.z - 2.6), rotation: '0 90 0', contact: false, castShadow: false,
    params: { length: 13.2, width: 10.4, kerb: 0.1, surface: 'grass', repeat: 7 },
  },
  { model: need('realmangotreedeep'), position: at(PARK.x - 3.6, 0, PARK.z - 5.2), rotation: '0 30 0', contact: false },
  { model: need('realneem'), position: at(PARK.x + 3.8, 0, PARK.z - 4.2), rotation: '0 -20 0', scale: '0.8 0.8 0.8', contact: false },
  { model: 'realmangotreedeep', position: at(PARK.x + 0.4, 0, PARK.z - 8.6), rotation: '0 120 0', ...FAR },
  { build: 'slide', position: at(PARK.x - 3.6, 0, PARK.z - 0.5), rotation: '0 65 0', params: { height: 2.9, length: 4.8 }, contact: false },
  { build: 'swing', position: at(PARK.x + 0.7, 0, PARK.z - 1.2), rotation: '0 0 0', params: { width: 4.0, height: 2.9, seats: 2, sway: 22, frame: '#1f6fd0', seat: '#e8452f' }, contact: false },
  { build: 'seesaw', position: at(PARK.x + 4.2, 0, PARK.z + 0.2), rotation: '0 15 0', params: { length: 3.2, pivotHeight: 0.6 }, contact: false },
  { model: need('realparkbench'), position: at(PARK.x + 3.9, 0, PARK.z - 2.6), rotation: '0 -20 0', contact: false },
  // The town behind: houses and flats, so the view ends in a town and not in green hills.
  // (The white flats stand out at the two ends of the town, not behind the middle: a word hung in front of their windows could not be read.)
  { model: need('realflatsfive'), position: at(-46, 0, -34), rotation: '0 50 0', ...FAR },
  { model: need('realshophouse'), position: at(3.2, 0, -32.5), rotation: '0 0 0', contact: false },
  { model: need('realbrickshop'), position: at(20, 0, -27), rotation: '0 -10 0', contact: false },
  { model: 'realflatsfive', position: at(46, 0, -36), rotation: '0 -50 0', ...FAR },
  { model: 'realshophouse', position: at(-18, 0, -24), rotation: '0 20 0', contact: false },

  { build: 'wordfolk', position: '0 0 0', params: { acts: ACTS.join(' '), plan: JSON.stringify({ acts: FOLK, ball: BALL }) }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The platform of a small-town railway station (रेलवे प्लेटफ़ॉर्म): the place the naming words lesson is taught in. ' +
    'The child stands on grey stone paving with a white edge and a yellow line in front; two lines of track cross the view and a goods engine stands on the far one to the right. ' +
    'Tin-roofed platform sheds with benches either side, lamp posts, passengers waiting; the station building behind. Over the line: a fence, the town road, a school in its compound (SCHOOL on its front) with a flag, and a children\'s park on a patch of grass with trees, a big slide, swings, a see-saw and a bench; shops and flats beyond. ' +
    'The children, the ball and what they do on each step are `wordfolk` (app/src/builders/wordfolk.js). ' +
    'WRITTEN BY tools/build/namingwords.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 60 },
  sun: {
    position: '-11.8 11.7 7', color: '#fff1da', intensity: 2.3,
    _comment: 'Low and to the child\'s left, a little behind them: everyone on the platform throws a clear dark shadow to the right and away, across the stone.',
  },
  light: { sky: '#e2e9ee', ground: '#a8a092', intensity: 0.2 },
  fog: { color: '#d8dfe2', near: 40, far: 130 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0.5 0 -5', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** An animal or a bus with a part to play: its size is `long` metres at its longest. */
function actor(id, model, long, score, more = {}) {
  const size = library[need(model)];
  const k = Math.round((long / Math.max(size.width, size.height, size.depth)) * 1000) / 1000;
  return { id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), ...more };
}

const WITH = {
  teacher: () => [{
    id: 'teacher', model: need('realteacher'), position: at(-0.55, 0, -3.4), rotation: '0 12 0', scale: '1.0 1.0 1.0',
    arrive: 'pop', clip: 'mixamo.com', clipSpeed: 0.8, contact: false,
  }],
  doctor: () => [{
    id: 'doctor', model: need('realdoctor'), position: at(0.6, 0, -3.4), rotation: '0 -10 0', scale: '1.0 1.0 1.0',
    arrive: 'pop', turn: { period: 13, swing: 16 }, contact: false,
  }],
  // The cow wanders along the platform from the right, stops in front of the child, and moos.
  cow: () => [actor('cow', 'cow', 2.3, {
    path: [
      { t: 0, at: [5.6, 0, -4.2] },
      { t: 6.0, at: [0.3, 0, -4.4] },
      { t: 6.8, at: [0.0, 0, -4.4], yaw: -80, stop: true },
      { t: 30, at: [0.0, 0, -4.4], yaw: -80, stop: true },
    ],
    moves: { walk: { clip: 'Armature|Walk', speed: 0.8 }, idle: { clip: 'Armature|Idle', speed: 1 } },
    play: [{ t: 0, move: 'walk' }, { t: 6.4, move: 'idle', fade: 0.5 }],
    calls: 7.0,
  }, { sound: 'cow.mp3' })],
  // The dog trots in from the left and stops by the boy, looking up at him, and barks.
  dog: () => [actor('dog', 'realdog', 1.0, {
    path: [
      { t: 0, at: [-4.2, 0, -4.4] },
      { t: 3.2, at: [-0.4, 0, -3.3] },
      { t: 3.8, at: [-0.2, 0, -3.25], yaw: 60, stop: true },
      { t: 30, at: [-0.2, 0, -3.25], yaw: 60, stop: true },
    ],
    moves: { walk: { clip: 'Animation', speed: 1.3 }, stand: { clip: 'Animation', from: 0, to: 0 } },
    play: [{ t: 0, move: 'walk' }, { t: 3.6, move: 'stand', fade: 0.3 }],
    calls: 4.6,
  }, { sound: 'dog.mp3' })],
  // The yellow school bus comes along the town road and stops at the school gate.
  bus: () => [actor('schoolBus', 'realschoolbus', 9, {
    path: [
      { t: 0, at: [-26, 0, ROAD + 1.4] },
      { t: 5.5, at: [SCHOOL.x + 2.5, 0, ROAD + 1.4] },
      { t: 6.6, at: [SCHOOL.x + 4.2, 0, ROAD + 1.4], yaw: 90, stop: true },
      { t: 30, at: [SCHOOL.x + 4.2, 0, ROAD + 1.4], yaw: 90, stop: true },
    ],
  })],
  bag: () => [{
    id: 'bag', model: need('schoolbag'), position: at(BAG.x, 0, BAG.z), rotation: '0 -15 0', scale: '1.5 1.5 1.5', arrive: 'pop', contact: false,
  }],
};

const BUDGET = {
  distinctProps: 18,
  triangles: 280000,
  drawCalls: 130,
  why:
    'A railway platform is known by its things: track, an engine, platform sheds, benches, lamps, passengers, and the school and park over the line that the lesson names. ' +
    'The checker adds up every step\'s things at once (the teacher, the doctor, the cow, the dog and the bus are never on screen together), and twice for the sun\'s shadows; measured in the browser a step draws under 150,000. ' +
    'Not in the checker\'s sum, because they are built and not placed: the children (about 6,000 triangles each; a page shows one to four), the ball and the buildings.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = [...wordSign(font, key, SPOT[each.where], each.word, each.line, each.hindi, each.ink), ...(each.with ? WITH[each.with]() : [])];
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Naming words, on the platform of a small-town railway station (app/stages/railplatform.json). "Hello kids!": a girl and a boy wave. ' +
    'Then each name as its thing is there and doing something: a teacher waiting on the platform; a doctor; a cow wandering along the platform, stopping and mooing (the girl points); a dog trotting up to the boy and barking; ' +
    'the yellow school bus pulling up at the school across the line; the children\'s park beside it, two children playing in it; a schoolbag standing on the platform (the boy points); a ball the boy kicks across the platform; and all four children wave goodbye. ' +
    'Each name hangs over its scene: the word in solid letters (people blue, animals green, places orange, things pink), a sentence on a white card ("The cow is an animal."), its Hindi on a yellow card. ' +
    `What the children do on each step is \`wordfolk\` in app/stages/${STAGE}.json (app/src/builders/wordfolk.js). Words, layout and the place all come from tools/build/namingwords.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
