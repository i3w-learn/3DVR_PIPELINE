#!/usr/bin/env node
/**
 * Lay the rhyming words lesson out on the sandy bank of a backwater.
 *
 *   node tools/build/rhymingwords.js    writes app/stages/kayalkinara.json
 *                                       and app/lessons/eng-ukg-rhyming-words.json
 *
 * "Rhyming words sound the same at the end." The child stands on the sandy
 * bank of a wide, still backwater with coconut palms all round, a houseboat on
 * the far water, a thatched house and a mud house behind the bank, a mango
 * tree and a truck parked by the track. Each pair is the two things together,
 * one doing something with the other, so the two words belong in one picture:
 * a cat walks onto a mat and sits; a frog hops onto a log; a goat rides in a
 * boat; a bee buzzes round a tree; a mouse runs into a house; a duck waddles
 * past a truck.
 *
 * Over each pair hang its two words side by side in solid letters, the
 * beginning in the pair's own colour and the rhyming end (-AT, -OG, -OAT, -EE,
 * -OUSE, -UCK) always in orange, so the child sees the same end on both; under
 * each word its Hindi on a yellow card.
 *
 * The children are `wordfolk` (app/src/builders/wordfolk.js); the animals are
 * lesson objects with their own parts (app/src/behaviours/perform.js).
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step
 * (eng-ukg-rhyming-words-s04.mp3): moving a step means recording again from
 * that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { wordSign } from '../lib/wordcards.js';

const LESSON = 'eng-ukg-rhyming-words';
const STAGE = 'kayalkinara';
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

/** The rhyming end is always this orange; each pair's beginnings have their own colour. */
const RIME = '#e8590c';
const TITLE = '#6a2c91';

/* Where things are. The child stands on the bank, the water in front. */
const SHORE = -8.5; // where the sand meets the water
const MAT = { x: 0.7, z: -2.7 };
const LOG = { x: -0.9, z: -2.9 }; // the middle of the log lying on the sand
const LOG_R = 0.21; // the log's radius: its top is twice this
const BOAT = { x: 0.2, z: -9.7 };
/*
 * The house stands ahead on the left, the truck ahead on the right under the mango tree, and the middle is left open: water and sky.
 * (The house used to stand so far round to the left that the mouse ran out of sight to reach it, and the words hung over its tiled
 * roof, the tree and the palms, where they could not be read.)
 */
const HOUSE = { x: -5.4, z: -7.8 };
const DOOR = [HOUSE.x + 1.1, HOUSE.z + 1.4]; // on the sand in front of the house's door
const TREE = { x: 7.3, z: -10.6 };
const TRUCK = { x: 6.2, z: -7.6 };

/** Every pair's words hang in the middle, over the water, against the sky. The title has nothing under it but its Hindi, so it is let grow wider. */
const SPOT = {
  middle: { x: 0, z: -4.6 },
  title: { x: 0, z: -4.6, widest: 3.3 },
};

/* ------------------------------------------------------ who does what -- */

/** Where the duck stops: on the sand in front of the truck. */
const DUCK_STOPS = [2.5, -4.0];

const FOLK = {
  hello: [
    { who: 'girl', x: -0.5, z: -2.5, face: 8, do: 'wave' },
    { who: 'boy', x: 0.5, z: -2.6, face: -8, do: 'wave' },
  ],
  catmat: [{ who: 'girl', x: -0.55, z: -2.2, face: 70, do: 'point', at: [MAT.x, 0.2, MAT.z], from: 3.0 }],
  froglog: [{ who: 'boy', x: 0.55, z: -2.3, face: -70, do: 'point', at: [LOG.x, 0.5, LOG.z], hand: -1, from: 3.0 }],
  // The two stand apart, to either side: side by side in the middle they hid the boat they were looking at.
  goatboat: [
    { who: 'girl', x: -1.7, z: -2.7, face: 165, do: 'point', at: [BOAT.x, 1.0, BOAT.z], from: 1.0 },
    { who: 'boy', x: 1.7, z: -2.8, face: -165, do: 'stand', at: [BOAT.x, 0.8, BOAT.z] },
  ],
  beetree: [{ who: 'boy', x: -0.5, z: -2.7, face: 130, do: 'point', at: [TREE.x, 3.2, TREE.z], from: 1.0 }],
  mousehouse: [{ who: 'girl', x: 0.6, z: -2.5, face: -110, do: 'point', at: [DOOR[0], 0.3, DOOR[1]], hand: -1, from: 2.0 }],
  ducktruck: [{ who: 'boy', x: -0.2, z: -2.5, face: 120, do: 'point', at: [DUCK_STOPS[0], 0.3, DUCK_STOPS[1]], from: 2.0 }],
  bye: [
    { who: 'girl', x: -0.5, z: -2.5, face: 8, do: 'wave' },
    { who: 'boy', x: 0.5, z: -2.6, face: -8, do: 'wave' },
  ],
};

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    act: 'hello', where: 'title', title: 'RHYMING WORDS', hindi: 'तुकांत शब्द', length: 10000,
    say: {
      en: 'Hello kids! Rhyming words sound the same at the end. Listen: cat, mat! Let\'s look!',
      hi: 'नमस्ते बच्चो! तुकांत शब्दों का आख़िरी हिस्सा एक जैसा सुनाई देता है। सुनो: कैट, मैट! चलो देखें!',
    },
  },
  {
    act: 'catmat', where: 'middle', ink: '#1c64c4', with: 'catmat', length: 9500,
    pair: [{ word: 'CAT', cut: 1, hindi: 'बिल्ली' }, { word: 'MAT', cut: 1, hindi: 'चटाई' }],
    say: { en: 'A cat on a mat. Cat, mat! Cat and mat rhyme.', hi: 'कैट यानी बिल्ली, मैट यानी चटाई। कैट, मैट! कैट और मैट की तुक मिलती है।' },
  },
  {
    act: 'froglog', where: 'middle', ink: '#0f8a32', with: 'froglog', length: 9500,
    pair: [{ word: 'FROG', cut: 2, hindi: 'मेंढक' }, { word: 'LOG', cut: 1, hindi: 'लट्ठा' }],
    say: { en: 'A frog on a log. Frog, log! Frog and log rhyme.', hi: 'फ्रॉग यानी मेंढक, लॉग यानी लकड़ी का लट्ठा। फ्रॉग, लॉग! फ्रॉग और लॉग की तुक मिलती है।' },
  },
  {
    act: 'goatboat', where: 'middle', ink: '#d6336c', with: 'goatboat', length: 9500,
    pair: [{ word: 'GOAT', cut: 1, hindi: 'बकरी' }, { word: 'BOAT', cut: 1, hindi: 'नाव' }],
    say: { en: 'A goat in a boat. Goat, boat! Goat and boat rhyme.', hi: 'गोट यानी बकरी, बोट यानी नाव। गोट, बोट! गोट और बोट की तुक मिलती है।' },
  },
  {
    act: 'beetree', where: 'middle', ink: '#7a5a00', with: 'beetree', length: 9500,
    pair: [{ word: 'BEE', cut: 1, hindi: 'मधुमक्खी' }, { word: 'TREE', cut: 2, hindi: 'पेड़' }],
    say: { en: 'A bee in a tree. Bee, tree! Bee and tree rhyme.', hi: 'बी यानी मधुमक्खी, ट्री यानी पेड़। बी, ट्री! बी और ट्री की तुक मिलती है।' },
  },
  {
    act: 'mousehouse', where: 'middle', ink: '#5f3dc4', with: 'mousehouse', length: 9500,
    pair: [{ word: 'MOUSE', cut: 1, hindi: 'चूहा' }, { word: 'HOUSE', cut: 1, hindi: 'घर' }],
    say: { en: 'A mouse in a house. Mouse, house! Mouse and house rhyme.', hi: 'माउस यानी चूहा, हाउस यानी घर। माउस, हाउस! माउस और हाउस की तुक मिलती है।' },
  },
  {
    act: 'ducktruck', where: 'middle', ink: '#0b7285', with: 'ducktruck', length: 9500,
    pair: [{ word: 'DUCK', cut: 1, hindi: 'बत्तख' }, { word: 'TRUCK', cut: 2, hindi: 'ट्रक' }],
    say: { en: 'A duck and a truck. Duck, truck! Duck and truck rhyme.', hi: 'डक यानी बत्तख, ट्रक यानी ट्रक। डक, ट्रक! डक और ट्रक की तुक मिलती है।' },
  },
  {
    act: 'bye', where: 'title', title: 'RHYMING WORDS', hindi: 'तुकांत शब्द', length: 13000,
    say: {
      en: 'Cat, mat. Frog, log. Goat, boat. Bee, tree. Mouse, house. Duck, truck. Well done, kids!',
      hi: 'कैट, मैट। फ्रॉग, लॉग। गोट, बोट। बी, ट्री। माउस, हाउस। डक, ट्रक। शाबाश बच्चो!',
    },
  },
];
const ACTS = STEPS.map((step) => step.act);

/* ------------------------------------------------------- the place -- */

const FAR = { castShadow: false, contact: false };
const props = [
  // The backwater: wide and still, from the foot of the sand to the palms of the far shore.
  {
    build: 'waterbody', position: at(0, 0, SHORE - 22), contact: false, castShadow: false,
    params: { shape: 'river', length: 260, width: 44, color: '#2f5d52', flow: 0.03, mud: '#8b7a5c', rim: 1.4, trees: 4 },
  },
  // The far shore: a line of coconut palms with houses under them, and a houseboat on the water.
  ...[-40, -22, -6, 10, 28].map((x, i) => ({ model: need(i % 2 ? 'realpalmfar' : 'realpalms'), position: at(x, 0, SHORE - 47 - (i % 3) * 2), rotation: `0 ${i * 47} 0`, ...FAR })),
  { model: need('realthatchhouse'), position: at(-14, 0, SHORE - 46), rotation: '0 10 0', ...FAR },
  { model: 'realthatchhouse', position: at(12, 0, SHORE - 47), rotation: '0 -15 0', ...FAR },
  { model: need('realhouseboat'), position: at(16, 0, SHORE - 20), rotation: '0 -8 0', ...FAR },
  // Palms on our own bank, left and right.
  { model: 'realpalms', position: at(-12.5, 0, -5), rotation: '0 30 0' },
  { model: 'realpalmfar', position: at(13, 0, -5), rotation: '0 -40 0' },
  { model: 'realpalmfar', position: at(-14, 0, 2), rotation: '0 80 0' },
  { model: 'realpalms', position: at(14, 0, 4), rotation: '0 -110 0' },
  // The mud house the mouse runs into, the mango tree the bee buzzes round, the truck on the track.
  { model: need('realmudhouse'), position: at(HOUSE.x - 2.2, 0, HOUSE.z - 1.6), rotation: '0 42 0', scale: '0.8 0.8 0.8', contact: false },
  { model: need('realmangotree'), position: at(TREE.x, 0, TREE.z), rotation: '0 20 0', scale: '0.75 0.75 0.75', contact: false },
  { model: need('truck'), position: at(TRUCK.x, 0, TRUCK.z), rotation: '0 -150 0', scale: '0.75 0.75 0.75', contact: false },
  // A rope cot and clay pots by the house; a thatched house behind the child.
  { model: need('realcharpai'), position: at(-4.2, 0, 1.2), rotation: '0 70 0', contact: false },
  { model: need('realclaypot'), position: at(-3.6, 0, -1.6), rotation: '0 0 0', contact: false },
  { model: 'realthatchhouse', position: at(1.5, 0, 9), rotation: '0 175 0', contact: false },
  // The mat and the log, near the child, there from the start.
  { model: need('realjutemat'), position: at(MAT.x, 0.005, MAT.z), rotation: '0 90 0', scale: '0.5 1 0.5', contact: false, castShadow: false },
  { model: need('realtrunklog'), position: at(LOG.x + 0.5, LOG_R, LOG.z), rotation: '0 0 90', scale: '0.52 1.0 0.52', contact: false },

  { build: 'wordfolk', position: '0 0 0', params: { acts: ACTS.join(' '), plan: JSON.stringify({ acts: FOLK }) }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The sandy bank of a backwater (कायल का किनारा): the place the rhyming words lesson is taught in. ' +
    'The child stands on pale sand; eight metres ahead the sand meets wide still water, with coconut palms and thatched houses along the far shore and a houseboat on it. ' +
    'On our bank: a mud house ahead on the left (the mouse runs to its door), a truck parked ahead on the right under a mango tree (the bee flies out of the tree and back), a mat and a log on the sand in front, a rope cot and pots, palms. The middle is open water and sky: the words hang there. ' +
    'The children and what they do on each step are `wordfolk` (app/src/builders/wordfolk.js). ' +
    'WRITTEN BY tools/build/rhymingwords.js: change the place there, not here.',
  sky: { hdri: 'beach.jpg', intensity: 0.8 },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 60 },
  sun: {
    position: '11 8 12', color: '#fff0d6', intensity: 2.3,
    _comment: 'Where the sky image has its sun: low, behind and to the child\'s right. Every shadow falls forward and to the left across the sand.',
  },
  light: { sky: '#d6e8f4', ground: '#d8c9a8', intensity: 0.26 },
  fog: { color: '#e2e2dc', near: 70, far: 260 },
  shadows: true,
  shadow: { extent: 13, mapSize: 3072, centre: '0 0 -4', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** Noto's cap height, in em: what `letter3d` sizes its letters by (tools/lib/board.js). */
const CAP = 0.714;
const emOf = (text) => [...text].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (text.length - 1);

/**
 * Two rhyming words side by side over their scene: each word in two pieces,
 * its beginning in `ink` and its rhyming end in orange, set exactly where the
 * whole word's letters would be; its Hindi on a yellow card under it.
 */
function rhymeSign(key, spot, pair, ink) {
  const k = spot.k ?? 1;
  const base = spot.base ?? 1.66;
  const turn = spot.turn ?? 0;
  const rad = (turn * Math.PI) / 180;
  const rot = turn ? { rotation: `0 ${turn} 0` } : {};
  const place = (along, y) => at(spot.x + along * Math.cos(rad), y, spot.z - along * Math.sin(rad));
  const GAP = 1.4; // em between the two words
  const total = emOf(pair[0].word) + emOf(pair[1].word) + GAP;
  const height = Math.min(0.42 * k, Math.floor(((3.2 * k * CAP) / total) * 100) / 100);
  const metres = (em) => (em * height) / CAP;
  let left = -metres(total) / 2;
  const y = base + 0.62 * k;
  const things = [];
  pair.forEach((one, i) => {
    const front = one.word.slice(0, one.cut);
    const end = one.word.slice(one.cut);
    const letters = (text, from, color, part) => ({
      id: `word${key}${i ? 'B' : 'A'}${part}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: 0.26 * k, drop: 3, color, float: true, shadow: false, spacing: SPACING },
      position: place(left + from + metres(emOf(text)) / 2, y), ...rot,
    });
    things.push(letters(front, 0, ink, 'Front'));
    things.push(letters(end, metres(emOf(front) + SPACING), RIME, 'End'));
    things.push({
      id: `hindi${key}${i ? 'B' : 'A'}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: one.hindi, height: 0.32 * k, card: '#fff3b0' },
      position: place(left + metres(emOf(one.word)) / 2, base), ...rot, arrive: 'pop',
    });
    left += metres(emOf(one.word) + GAP);
  });
  return things;
}

/** An animal with a part to play: its size is `long` metres at its longest. */
function actor(id, model, long, score, more = {}) {
  const size = library[need(model)];
  const k = Math.round((long / Math.max(size.width, size.height, size.depth)) * 1000) / 1000;
  return { id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), ...more };
}

const WITH = {
  // The cat walks in over the sand from the right, onto the mat, turns to the child and stays.
  catmat: () => [actor('cat', 'realcat', 0.7, {
    path: [
      { t: 0, at: [2.6, 0, -2.3] },
      { t: 2.6, at: [MAT.x + 0.1, 0.01, MAT.z] },
      { t: 3.4, at: [MAT.x, 0.01, MAT.z], yaw: -20, stop: true },
      { t: 30, at: [MAT.x, 0.01, MAT.z], yaw: -20, stop: true },
    ],
    moves: { walk: { clip: 'Take 001', speed: 1 }, rest: { clip: 'Take 001', speed: 0.35 } },
    play: [{ t: 0, move: 'walk' }, { t: 3.2, move: 'rest', fade: 0.4 }],
    calls: 6.4,
  }, { sound: 'cat.mp3' })],
  // The frog hops across the sand from the right and up onto the log.
  froglog: () => [actor('frog', 'realfrog', 0.5, {
    nose: 90,
    path: [
      { t: 0, at: [0.4, 0, -3.3], yaw: -160, stop: true, arc: 0.25 },
      { t: 1.0, at: [0.0, 0, -3.1], yaw: -160, stop: true, arc: 0.25 },
      { t: 2.0, at: [-0.4, 0, -3.0], yaw: -170, stop: true, arc: 0.55 },
      { t: 3.1, at: [LOG.x, LOG_R * 2 - 0.05, LOG.z], yaw: -200, stop: true },
      { t: 30, at: [LOG.x, LOG_R * 2 - 0.05, LOG.z], yaw: -200, stop: true },
    ],
    calls: 6.2,
  }, { sound: 'frog.mp3' })],
  // The boat drifts slowly along near the bank with the goat standing in it; both rock on the water.
  goatboat: () => [
    actor('boat', 'realboat', 4.2, {
      path: [{ t: 0, at: [BOAT.x - 1.2, 0, BOAT.z], yaw: 90 }, { t: 30, at: [BOAT.x + 1.8, 0, BOAT.z], yaw: 90 }],
      bob: { high: 0.05, every: 2.6 },
    }),
    actor('goat', 'realgoat', 1.1, {
      path: [{ t: 0, at: [BOAT.x - 1.2, 0.32, BOAT.z], yaw: 70 }, { t: 30, at: [BOAT.x + 1.8, 0.32, BOAT.z], yaw: 70 }],
      bob: { high: 0.05, every: 2.6 },
      moves: { stand: { clip: 'Armature|idle', speed: 1 } },
      play: [{ t: 0, move: 'stand' }],
      calls: 6.2,
    }, { sound: 'goat.mp3' }),
  ],
  // The bee flies a long loop: out of the mango tree, down past the child (near enough to see it is a bee), and back up into the tree.
  beetree: () => {
    const LAP = 7.0, N = 14;
    const near = [1.7, 1.45, -3.3], far = [TREE.x - 0.9, 3.3, TREE.z + 1.6];
    const mid = near.map((v, i) => (v + far[i]) / 2), half = near.map((v, i) => (v - far[i]) / 2);
    const long = Math.hypot(half[0], half[2]);
    const side = [-half[2] / long, 0, half[0] / long]; // across the loop
    const path = [];
    for (let i = 0; i <= N; i += 1) {
      const a = (i / N) * Math.PI * 2;
      path.push({ t: (i / N) * LAP, at: mid.map((v, j) => Math.round((v + half[j] * Math.cos(a) + side[j] * 0.8 * Math.sin(a)) * 100) / 100) });
    }
    return [actor('bee', 'realbee', 0.5, { path, moves: { fly: { clip: 'Fly', speed: 1 } }, play: [{ t: 0, move: 'fly' }], bank: 0.4, loop: [0, LAP], calls: 6.0 }, { sound: 'bee.mp3' })];
  },
  // The mouse runs from the cot across the sand to the house and in at its door.
  mousehouse: () => [actor('mouse', 'realfieldmouse', 0.55, {
    path: [
      { t: 0, at: [-0.9, 0, -2.4], yaw: -100, stop: true },
      { t: 2.0, at: [-0.9, 0, -2.4], yaw: -100, stop: true },
      { t: 5.2, at: [DOOR[0] + 0.3, 0, DOOR[1] + 0.2] },
      // It stops in the doorway and stays in sight there: it used to shrink away to nothing at the door.
      { t: 5.6, at: [DOOR[0], 0, DOOR[1]], yaw: 140, stop: true },
      { t: 30, at: [DOOR[0], 0, DOOR[1]], yaw: 140, stop: true },
    ],
    moves: { idle: { clip: 'SandMouseALL_Idle2' }, run: { clip: 'SandMouseALL_Run', speed: 1 } },
    play: [{ t: 0, move: 'idle' }, { t: 2.0, move: 'run', fade: 0.2 }, { t: 5.5, move: 'idle', fade: 0.3 }],
  })],
  // The duck waddles across in front of the parked truck.
  ducktruck: () => [actor('duck', 'realduck', 0.6, {
    path: [
      { t: 0, at: [1.0, 0, -2.5] },
      { t: 5.5, at: [DUCK_STOPS[0] - 0.1, 0, DUCK_STOPS[1] + 0.1] },
      { t: 6.2, at: [DUCK_STOPS[0], 0, DUCK_STOPS[1]], yaw: -30, stop: true },
      { t: 30, at: [DUCK_STOPS[0], 0, DUCK_STOPS[1]], yaw: -30, stop: true },
    ],
    moves: { walk: { clip: 'walk', speed: 1 }, stand: { clip: 'walk', from: 0, to: 0 } },
    play: [{ t: 0, move: 'walk' }, { t: 6.0, move: 'stand', fade: 0.3 }],
    calls: 6.6,
  }, { sound: 'duck.mp3' })],
};

const BUDGET = {
  distinctProps: 20,
  triangles: 240000,
  drawCalls: 150,
  why:
    'A backwater bank is known by its things: palms along both shores, thatched and mud houses, a houseboat, a mango tree, a truck on the track, a rope cot and pots. ' +
    'The checker adds up every step\'s animals at once (the cat, frog, boat and goat, bee, mouse and duck are each on screen only on their own step), and twice for the sun\'s shadows; measured in the browser a step draws under 150,000. ' +
    'Not in the checker\'s sum, because they are built and not placed: the two children (about 6,000 triangles each) and the water.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
STEPS.forEach((each, n) => {
  const key = `${each.act[0].toUpperCase()}${each.act.slice(1)}${n}`;
  const sign = each.pair ? rhymeSign(key, SPOT[each.where], each.pair, each.ink) : wordSign(font, key, SPOT[each.where], each.title, null, each.hindi, TITLE);
  const things = [...sign, ...(each.with ? WITH[each.with]() : [])];
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id) });
});

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Rhyming words, on the sandy bank of a backwater (app/stages/kayalkinara.json). "Hello kids!": a girl and a boy wave. ' +
    'Then six rhyming pairs, each as one picture: a cat walks onto a mat and sits; a frog hops onto a log; a goat rides in a boat on the water; a bee buzzes round a mango tree; a mouse runs into a mud house; a duck waddles past a truck. A child points at each. ' +
    'Over each pair its two words side by side in solid letters: the beginning in the pair\'s own colour, the rhyming end (-AT, -OG, -OAT, -EE, -OUSE, -UCK) always orange; each word\'s Hindi on a yellow card under it. ' +
    `What the children do on each step is \`wordfolk\` in app/stages/${STAGE}.json (app/src/builders/wordfolk.js). Words, layout and the place all come from tools/build/rhymingwords.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
