#!/usr/bin/env node
/**
 * Lay the blends lesson out at a village pond by the railway line.
 *
 *   node tools/build/blends.js    writes app/stages/relpokhar.json
 *                                 and app/lessons/eng-ukg-blends.json
 *
 * A blend is two letters said together at the start of a word: B and L make
 * "bl" in BLOCK. Each step shows it happen in solid letters: the two letters
 * hang apart, slide together as the voice says the blend, the rest of the
 * word comes up after them, and the thing itself is there and doing
 * something: a frog hops out of the pond, a crab scuttles along the mud, the
 * flag by the shrine flutters, a train runs along the line behind the pond.
 *
 * The place (रेल वाली पोखर) is the edge of a village where the railway line
 * runs behind the pond: bare earth underfoot, the pond in front with reeds
 * and lily pads, a little white shrine to the right, a jute mat where the
 * children have their things, and mud houses all round. The children and
 * what they do are `wordfolk` (app/src/builders/wordfolk.js); the animals,
 * the train and the things are lesson objects with their own parts
 * (app/src/behaviours/perform.js).
 *
 * WHEN the letters slide and the rest of the word comes is written here
 * (`BEAT`), in seconds from the start of a step, to the pace of a voice that
 * says "B and L say bluh" in about two seconds. Once the clips are recorded,
 * listen to one step and change BEAT, not the words.
 *
 * Words are written HERE in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. The English words the Hindi, Marathi and Odia
 * voices say ("bluh", "block") are in tools/lib/tts/spoken-data.js. A clip is
 * named after its step (eng-ukg-blends-s04.mp3): moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText, tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-ukg-blends';
const STAGE = 'relpokhar';
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };
const round = (v) => Number(v.toFixed(3));
const TINY = 0.0001;

/** When things happen in a blend step, in seconds. */
// Measured from the recorded English clips (Whisper word times, 2026-12-19): "say" at about 1.3 s, the blend at 1.7, the word at 2.6–3.2.
const BEAT = { slide: 1.2, joined: 1.7, rest: 2.6, gap: 0.14, thing: 3.3 };

/**
 * The colours of the alphabet on the letter beach: a letter keeps its colour
 * here, so the B of BLOCK is the blue B the child met in "B for Ball". The
 * rest of the word is a quiet slate, so the blend stands out.
 */
const COLOURS = ['#cf1414', '#1557d6', '#0f8a32', '#e25a00', '#7b2fbe', '#d6156f', '#00838a'];
const colourOf = (letter) => COLOURS[(letter.charCodeAt(0) - 65) % COLOURS.length];
const REST = '#3b4a5a';
const TITLE = '#6a2c91';

/* Where the word hangs: over the middle of the pond's near bank, as the grammar lessons hang theirs. */
const SIGN = { x: 0, z: -4.9, base: 1.66 };
const HEIGHT = 0.5;

/* Where things are. The child stands on the bank; the pond is in front and to the left. */
const POND = { x: -2.6, z: -6.6, radius: 2.3, stretch: 1.6 };
const MAT = { x: 1.75, z: -3.2 };
const SHRINE = { x: 4.6, z: -7.6 };
const LINE = -17.5; // the railway line behind the pond
const BANK = 1.0; // how high its bank is
const STONE = { x: -0.95, z: -3.55 };

/* ------------------------------------------------------ who does what -- */

const FOLK = {
  hello: [
    { who: 'girl', x: -0.55, z: -2.7, face: 8, do: 'wave' },
    { who: 'boy', x: 0.55, z: -2.8, face: -8, do: 'wave' },
  ],
  block: [{ who: 'boy', x: 0.55, z: -2.3, face: 75, do: 'point', at: [MAT.x, 0.25, MAT.z], hand: 1, from: 3.4 }],
  crab: [{ who: 'girl', x: 0.3, z: -2.4, face: -50, do: 'point', at: [-1.4, 0.1, -3.4], hand: -1, from: 3.6 }],
  flag: [{ who: 'boy', x: 1.6, z: -3.2, face: 140, do: 'point', at: [SHRINE.x, 3.2, SHRINE.z], hand: 1, from: 3.4 }],
  frog: [{ who: 'girl', x: 0.4, z: -2.5, face: -40, do: 'point', at: [-0.8, 0.2, -4.4], hand: -1, from: 3.6 }],
  grapes: [{ who: 'boy', x: 0.55, z: -2.3, face: 75, do: 'point', at: [MAT.x + 0.3, 0.2, MAT.z], hand: 1, from: 3.4 }],
  plate: [{ who: 'girl', x: 0.55, z: -2.3, face: 75, do: 'point', at: [MAT.x - 0.3, 0.1, MAT.z], hand: 1, from: 3.4 }],
  snake: [{ who: 'boy', x: 0.6, z: -2.5, face: -45, do: 'stand', at: [-2.0, 0.1, -3.4] }],
  stone: [{ who: 'girl', x: STONE.x + 0.55, z: STONE.z + 0.15, face: -95, do: 'knock', at: [STONE.x + 0.08, 0.5, STONE.z], from: 3.4 }],
  train: [
    { who: 'girl', x: -0.6, z: -2.9, face: 180, do: 'wave', both: true },
    { who: 'boy', x: 0.6, z: -2.9, face: 180, do: 'wave' },
  ],
  bye: [
    { who: 'girl', x: -0.55, z: -2.7, face: 8, do: 'wave' },
    { who: 'boy', x: 0.55, z: -2.8, face: -8, do: 'wave' },
  ],
};

/* ------------------------------------------------------------ the steps -- */

/**
 * Each blend: its two letters, the word, the sound as the voice writes it
 * ("bluh": the two letters said together, as the phonics lesson writes "buh"
 * for B), the word's Hindi, and what the voice says.
 */
const BLENDS = [
  { act: 'block', word: 'BLOCK', sound: 'bluh', hindi: 'गुटका', means: 'लकड़ी का गुटका' },
  { act: 'crab', word: 'CRAB', sound: 'kruh', hindi: 'केकड़ा', means: 'केकड़ा' },
  { act: 'flag', word: 'FLAG', sound: 'fluh', hindi: 'झंडा', means: 'झंडा' },
  { act: 'frog', word: 'FROG', sound: 'fruh', hindi: 'मेंढक', means: 'मेंढक' },
  { act: 'grapes', word: 'GRAPES', sound: 'gruh', hindi: 'अंगूर', means: 'अंगूर' },
  { act: 'plate', word: 'PLATE', sound: 'pluh', hindi: 'थाली', means: 'थाली' },
  { act: 'snake', word: 'SNAKE', sound: 'snuh', hindi: 'साँप', means: 'साँप' },
  { act: 'stone', word: 'STONE', sound: 'stuh', hindi: 'पत्थर', means: 'पत्थर' },
  { act: 'train', word: 'TRAIN', sound: 'truh', hindi: 'रेलगाड़ी', means: 'रेलगाड़ी' },
];
for (const b of BLENDS) {
  const [one, two] = b.word;
  const lower = b.word.toLowerCase();
  b.say = {
    en: `${one} and ${two} say ${b.sound}. ${b.sound[0].toUpperCase()}${b.sound.slice(1)}, ${lower}. ${lower[0].toUpperCase()}${lower.slice(1)}!`,
    hi: `${one} और ${two} मिलकर — ${b.sound}। ${b.sound}, ${lower} — ${b.means}!`,
  };
}

const HELLO = {
  en: 'Hello kids! When two letters are said together, they make a blend. Let us hear them!',
  hi: 'नमस्ते बच्चो! जब दो अक्षर एक साथ बोले जाते हैं, तो मिश्रित ध्वनि बनती है। चलो सुनें!',
};
const BYE = {
  en: 'Block, crab, flag, frog, grapes, plate, snake, stone, train. Well done!',
  hi: 'block, crab, flag, frog, grapes, plate, snake, stone, train। शाबाश!',
};
const ACTS = ['hello', ...BLENDS.map((b) => b.act), 'bye'];

/* ------------------------------------------------------- the place -- */

const FAR = { castShadow: false, contact: false };
const props = [
  // Bare sun-dried earth all round: no grass. (A light warm brown: the darker brown it was made the whole near view one heavy dark
  // band, and the frog, the crab and the shadows were lost on it.)
  {
    build: 'path', position: at(0, 0, -2), contact: false, castShadow: false,
    params: { length: 40, width: 40, kerb: 0, surface: 'sand', tint: '#c9b594', repeat: 30 },
  },
  // The pond: muddy edges, reeds, lily pads.
  {
    build: 'waterbody', position: at(POND.x, 0, POND.z), contact: false, castShadow: false,
    params: { shape: 'pond', radius: POND.radius, stretch: POND.stretch, color: '#2b5a55', mud: '#5d4733', rim: 0.55, trees: 2 },
  },
  { build: 'pondlife', position: at(POND.x, 0, POND.z), contact: false, params: { radius: POND.radius, stretch: POND.stretch, reeds: 10, tufts: 0, pads: 7, flies: 0, clear: 80, seed: 23 } },
  { model: need('realrocks'), position: at(POND.x + 3.2, 0, POND.z + 1.7), rotation: '0 30 0', scale: '0.8 0.8 0.8', contact: false },
  { model: need('realcattail'), position: at(POND.x - 3.4, 0, POND.z + 1.5), rotation: '0 20 0', contact: false },
  { model: 'realcattail', position: at(POND.x - 2.6, 0, POND.z + 2.0), rotation: '0 120 0', contact: false },

  // The jute mat where the children keep their things.
  { model: need('realjutemat'), position: at(MAT.x, 0.005, MAT.z), rotation: '0 90 0', scale: '0.62 1 0.62', contact: false, castShadow: false },

  // A little whitewashed stone platform to the right, under a neem: the shrine's flag stands on it.
  { build: 'wall', position: at(SHRINE.x, 0, SHRINE.z), rotation: '0 -20 0', params: { length: 1.6, height: 0.45, thickness: 1.4, pillarEvery: 1000, gate: 0, wall: '#ece6da', trim: '#d9d1c2' }, contact: false },
  { model: need('realneem'), position: at(SHRINE.x + 2.6, 0, SHRINE.z - 1.6), rotation: '0 35 0', scale: '0.85 0.85 0.85', contact: false },
  { model: need('realclaypot'), position: at(SHRINE.x - 1.2, 0, SHRINE.z + 0.9), rotation: '0 40 0', contact: false },

  // Off to the right, a rope cot; to the left behind the pond, a hand pump. (A buffalo stood here too: under the neem it was a flat black shape.)
  { model: need('realcharpai'), position: at(6.2, 0, -3.4), rotation: '0 -70 0', contact: false },
  { model: need('realhandpump'), position: at(-6.6, 0, -9.8), rotation: '0 40 0', contact: false },

  // The railway behind the pond, up on its earth bank.
  { build: 'wall', position: at(0, 0, LINE), params: { length: 140, height: BANK, thickness: 5, pillarEvery: 1000, gate: 0, wall: '#9b8466', trim: '#8f7a5e' }, contact: false, castShadow: false },
  { build: 'railway', position: at(0, BANK, LINE), rotation: '0 90 0', params: { length: 140 }, contact: false, castShadow: false },

  // The village beyond the line, and palms over it.
  { model: need('realthatchhouse'), position: at(-9, 0, -27), rotation: '0 10 0', ...FAR },
  { model: need('realmudhouse'), position: at(-1.5, 0, -28), rotation: '0 -5 0', ...FAR },
  { model: 'realthatchhouse', position: at(7, 0, -26.5), rotation: '0 -20 0', ...FAR },
  { model: 'realmudhouse', position: at(15, 0, -29), rotation: '0 -30 0', ...FAR },
  { model: need('realpalm'), position: at(-4.5, 0, -31), rotation: '0 0 0', ...FAR },
  { model: 'realpalm', position: at(11, 0, -33), rotation: '0 120 0', ...FAR },
  { model: need('realbigjungletree'), position: at(-17, 0, -30), rotation: '0 40 0', ...FAR },

  // Mud houses and walls round the child's side of the pond.
  { model: 'realmudhouse', position: at(-13.5, 0, -6), rotation: '0 70 0', contact: false },
  { model: 'realthatchhouse', position: at(-14, 0, 4), rotation: '0 100 0', contact: false },
  { model: 'realthatchhouse', position: at(13.5, 0, 3), rotation: '0 -100 0', contact: false },
  { model: 'realmudhouse', position: at(-4.5, 0, 12.5), rotation: '0 180 0', castShadow: false, contact: false },
  { model: 'realthatchhouse', position: at(5, 0, 12.5), rotation: '0 180 0', contact: false },
  { model: need('realmudwall'), position: at(-3.1, 0, 8.5), rotation: '0 180 0', contact: false },
  { model: 'realmudwall', position: at(3.1, 0, 8.5), rotation: '0 180 0', contact: false },
  { model: 'realmudwall', position: at(9.3, 0, 8.0), rotation: '0 170 0', contact: false },
  { model: 'realmudwall', position: at(-9.3, 0, 8.0), rotation: '0 190 0', contact: false },

  { build: 'wordfolk', position: '0 0 0', params: { acts: ACTS.join(' '), plan: JSON.stringify({ acts: FOLK }) }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A village pond by the railway line (रेल वाली पोखर): the place the blends lesson is taught in. ' +
    'The child stands on bare earth at the pond\'s near bank: the pond in front and to the left with muddy edges, reeds and lily pads; a jute mat to the right where the children keep their things; ' +
    'a little whitewashed stone platform with an orange flag under a neem, a rope cot further right; a hand pump beyond the pond. Behind the pond the railway line runs across the view on its earth bank, and the village and palms beyond. Mud houses and walls behind the child. ' +
    'The children and what they do on each step are `wordfolk` (app/src/builders/wordfolk.js). ' +
    'WRITTEN BY tools/build/blends.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: {
    position: '-11.8 11.7 7', color: '#fff1da', intensity: 2.3,
    _comment: 'Low and to the child\'s left, a little behind them: everyone on the bank throws a clear dark shadow to the right and away, across the earth.',
  },
  light: { sky: '#e2e9ee', ground: '#9a8466', intensity: 0.2 },
  fog: { color: '#d8dfe2', near: 40, far: 130 },
  shadows: true,
  shadow: { extent: 16, mapSize: 3072, centre: '0.5 0 -4', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** Where each letter of `text` stands, in metres from the word's middle, at letters `height` tall. */
function lettersOf(text, height) {
  const scale = height / 0.714 / font.unitsPerEm;
  const glyphs = [...text].map((c) => font.glyphs[c]);
  const pens = [];
  let pen = 0;
  for (const g of glyphs) { pens.push(pen); pen += g.advance + SPACING * font.unitsPerEm; }
  const left = pens[0] + glyphs[0].box[0];
  const right = pens.at(-1) + glyphs.at(-1).box[2];
  const middle = (left + right) / 2;
  return glyphs.map((g, i) => round((pens[i] + (g.box[0] + g.box[2]) / 2 - middle) * scale));
}

const p = (t, where, size = 1) => ({ t: round(t), at: where, yaw: 0, size, stop: true });

/** A word whose first two letters slide together and whose rest comes up after them. */
function blendWord(key, word) {
  const xs = lettersOf(word, HEIGHT);
  const y = SIGN.base + 0.94;
  const apart = 0.55;
  return [...word].map((c, i) => {
    const home = [round(SIGN.x + xs[i]), y, SIGN.z];
    const common = { id: `${key}_${i}`, build: 'letter3d', contact: false, castShadow: false, position: at(...home) };
    if (i < 2) {
      const from = [round(home[0] + (i === 0 ? -apart : apart)), y, SIGN.z];
      return {
        ...common,
        params: { char: c, height: HEIGHT, depth: 0.13, drop: 0, color: colourOf(c), float: false, shadow: false },
        perform: { path: [p(0, from), p(BEAT.slide, from), p(BEAT.joined, home), p(BEAT.joined + 0.15, [home[0], round(y + 0.08), SIGN.z], 1.08), p(BEAT.joined + 0.35, home)] },
      };
    }
    const t = BEAT.rest + (i - 2) * BEAT.gap;
    return {
      ...common,
      params: { char: c, height: HEIGHT, depth: 0.13, drop: 0, color: REST, float: false, shadow: false },
      perform: { path: [p(0, home, TINY), p(t, home, TINY), p(t + 0.2, home, 1.12), p(t + 0.36, home)] },
    };
  });
}

/** The two cards under the word: "b + l = bl" on white, the Hindi on yellow. */
function cards(key, one, two, hindi) {
  const things = [];
  if (one) {
    things.push({
      id: `line${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: `${one} + ${two} = ${one}${two}`, height: 0.34, card: '#ffffff', ink: '#22303c' },
      position: at(SIGN.x, SIGN.base + 0.42, SIGN.z), arrive: 'pop',
    });
  }
  things.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: 0.34, card: '#fff3b0' },
    position: at(SIGN.x, one ? SIGN.base : SIGN.base + 0.42, SIGN.z), arrive: 'pop',
  });
  return things;
}

/** A title in solid letters with its Hindi card: for hello and bye. */
function title(key) {
  const word = 'BLENDS';
  const xs = lettersOf(word, 0.62);
  const y = SIGN.base + 0.94;
  return [
    ...[...word].map((c, i) => ({
      id: `${key}_${i}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: c, height: 0.62, depth: 0.16, drop: 3, color: i < 2 ? colourOf(c) : TITLE, float: true, shadow: false },
      position: at(round(SIGN.x + xs[i]), y, SIGN.z),
    })),
    ...cards(key, null, null, 'मिश्रित ध्वनियाँ'),
  ];
}

/** An animal or a train with a part to play: `long` metres at its longest. */
function actor(id, model, long, score, more = {}) {
  const size = library[need(model)];
  const k = round(long / Math.max(size.width, size.height, size.depth));
  return { id, model, position: at(...score.path[0].at), scale: `${k} ${k} ${k}`, contact: false, perform: tidy(score), ...more };
}
const T = BEAT.thing;

const WITH = {
  // Three toy blocks drop onto the mat one on another.
  block: () => ['#d6332b', '#1e6fd9', '#f0b419'].map((color, i) => {
    const x = MAT.x - 0.2, z = MAT.z + 0.1, s = 0.26, y = round(0.01 + i * s);
    const t = T + i * 0.45;
    return {
      id: `block${i}`, build: 'toyblock', contact: false, params: { size: s, color, letter: 'OLB'[i] }, position: at(x, y, z),
      perform: { path: [p(0, [x, y + 0.9, z], TINY), p(t, [x, y + 0.9, z], TINY), p(t + 0.05, [x, y + 0.9, z]), p(t + 0.35, [x, y, z])] },
    };
  }),
  // A crab comes out of the reeds and scuttles sideways along the mud of the bank, then stops and waves its claws.
  crab: () => [actor('crab', 'realcrab', 0.5, {
    path: [
      { t: 0, at: [-3.6, 0.01, -3.75], yaw: 10, stop: true },
      { t: T, at: [-3.6, 0.01, -3.75], yaw: 10, stop: true },
      { t: T + 2.6, at: [-1.4, 0.01, -3.5], yaw: 10, stop: true },
      { t: 40, at: [-1.4, 0.01, -3.5], yaw: 10, stop: true },
    ],
    moves: { dance: { clip: 'Dance', speed: 1 } },
    play: [{ t: 0, move: 'dance' }],
  })],
  // The shrine's flag flutters on its pole in the wind.
  flag: () => [{
    id: 'flag', build: 'pennant', contact: false, params: { height: 3.4, width: 1.25, drop: 0.8, color: '#f07a12', wave: 0.2, speed: 1.4 },
    position: at(SHRINE.x, 0.45, SHRINE.z), arrive: 'pop',
  }],
  // A frog sits on a lily pad, then hops out of the pond onto the bank: hop, hop, hop.
  frog: () => [actor('frog', 'realfrog', 0.42, {
    path: [
      { t: 0, at: [-1.7, 0.02, -5.3], yaw: 20, stop: true },
      { t: T, at: [-1.7, 0.02, -5.3], yaw: 20, stop: true, arc: 0.45 },
      { t: T + 0.6, at: [-1.25, 0.02, -4.55], yaw: 25, stop: true },
      { t: T + 1.2, at: [-1.25, 0.02, -4.55], yaw: 25, stop: true, arc: 0.45 },
      { t: T + 1.8, at: [-0.85, 0.02, -3.85], yaw: 30, stop: true },
      { t: T + 2.4, at: [-0.85, 0.02, -3.85], yaw: 30, stop: true, arc: 0.35 },
      { t: T + 2.95, at: [-0.55, 0.02, -3.35], yaw: 30, stop: true },
      { t: 40, at: [-0.55, 0.02, -3.35], yaw: 30, stop: true },
    ],
    calls: 7.0,
  }, { sound: 'frog.mp3' })],
  // A bowl of grapes is set down on the mat.
  grapes: () => [{
    id: 'grapes', model: need('realgrapes'), position: at(MAT.x + 0.3, 0.01, MAT.z - 0.15), rotation: '0 20 0', scale: '3.2 3.2 3.2', contact: false,
    perform: { path: [p(0, [MAT.x + 0.3, 0.01, MAT.z - 0.15], TINY), p(T, [MAT.x + 0.3, 0.01, MAT.z - 0.15], TINY), p(T + 0.25, [MAT.x + 0.3, 0.01, MAT.z - 0.15], 1.1), p(T + 0.45, [MAT.x + 0.3, 0.01, MAT.z - 0.15])] },
  }],
  // A plate is laid on the mat.
  plate: () => [{
    id: 'plate', model: need('realplate'), position: at(MAT.x - 0.05, 0.03, MAT.z + 0.1), rotation: '-62 0 0', scale: '2.4 2.4 2.4', contact: false,
    arrive: 'pop',
  }],
  // A green snake slides out of the reeds along the bank, its head swinging side to side.
  snake: () => [actor('snake', 'realgreensnake', 0.85, {
    path: [
      { t: 0, at: [-4.3, 0.01, -3.9], yaw: 80, stop: true },
      { t: T, at: [-4.3, 0.01, -3.9], yaw: 80, stop: true },
      { t: T + 1.0, at: [-3.6, 0.01, -3.6], yaw: 60 },
      { t: T + 2.0, at: [-2.9, 0.01, -3.75], yaw: 100 },
      { t: T + 3.0, at: [-2.2, 0.01, -3.5], yaw: 70, stop: true },
      { t: 40, at: [-2.2, 0.01, -3.5], yaw: 70, stop: true },
    ],
  })],
  // A big smooth stone on the bank: the girl knocks on it and it is hard.
  stone: () => [{
    id: 'stone', model: need('realboulder'), position: at(STONE.x, 0, STONE.z), rotation: '0 30 0', scale: '0.75 0.75 0.75', contact: false, arrive: 'pop',
  }],
  // A train runs along the line behind the pond, right to left: an engine and two coaches, its horn as it comes.
  train: () => {
    const ENGINE = 13.4, COACH = 23.2, GAP = 0.6;
    const go = (x) => [
      { t: 0, at: [x + 40, BANK + 0.25, LINE], yaw: -90, stop: true },
      { t: T - 1.0, at: [x + 40, BANK + 0.25, LINE], yaw: -90 },
      { t: T + 9, at: [x - 22, BANK + 0.25, LINE], yaw: -90 },
      { t: 40, at: [x - 120, BANK + 0.25, LINE], yaw: -90 },
    ];
    const first = ENGINE / 2 + GAP + COACH / 2;
    return [
      { id: 'engine', model: need('realeleloco'), position: at(40, BANK + 0.25, LINE), contact: false, perform: tidy({ path: go(0), calls: 3.0 }), sound: 'trainhorn.mp3' },
      { id: 'coach1', model: need('reallhbcoach'), position: at(40 + first, BANK + 0.25, LINE), contact: false, perform: tidy({ path: go(first) }) },
      { id: 'coach2', model: 'reallhbcoach', position: at(40 + first + COACH + GAP, BANK + 0.25, LINE), contact: false, perform: tidy({ path: go(first + COACH + GAP) }) },
    ];
  },
};

const BUDGET = {
  distinctProps: 16,
  triangles: 280000,
  drawCalls: 330,
  why:
    'A village pond by a railway line is known by its things: the pond with reeds, the line with a train on it, a shrine under a neem, a mat, a cot, mud houses and palms. ' +
    'The checker adds up every step\'s things at once (the frog, the crab, the snake, the train and the things on the mat are never on screen together), and twice for the sun\'s shadows. ' +
    'The train is the heaviest step: an engine and two coaches, about 45,000 triangles, far off and in no shadow. Measured in the browser a step draws 60,000 to 100,000 triangles. ' +
    'The draw calls are counted the same way, for every step\'s letters at once (each letter of each word is its own solid piece, so that the first two can slide); a step shows one word.',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add } = stepsFor(LESSON, tables, old);
const objects = [];

const hello = title('Hello');
objects.push(...hello);
add(HELLO, 9000, { show: hello.map((o) => o.id) });

for (const b of BLENDS) {
  const key = b.act[0].toUpperCase() + b.act.slice(1);
  const letters = blendWord(`word${key}`, b.word);
  const things = [...letters, ...cards(key, b.word[0].toLowerCase(), b.word[1].toLowerCase(), b.hindi), ...WITH[b.act]()];
  objects.push(...things);
  add(b.say, b.act === 'train' ? 12000 : 9500, { show: things.map((o) => o.id) });
}

const bye = title('Bye');
objects.push(...bye);
add(BYE, 11000, { show: bye.map((o) => o.id) });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'UKG English "Blends", at a village pond by the railway line (app/stages/relpokhar.json). "Hello kids!": a girl and a boy wave under BLENDS. ' +
    'Then nine blends, one a step: the two letters hang apart in their alphabet colours, slide together as the voice says the blend ("B and L say bluh"), the rest of the word comes up after them in slate, ' +
    'a white card says "b + l = bl" and a yellow card the Hindi; and the thing is there doing something: toy blocks drop onto the mat, a crab scuttles along the mud, the shrine\'s flag flutters, a frog hops out of the pond, ' +
    'grapes and a plate on the mat, a snake slides out of the reeds, the girl knocks on a big stone, a train runs along the line behind the pond and the children wave. ' +
    `When the letters slide is \`BEAT\` in tools/build/blends.js, to the pace of the voice: change it there. What the children do on each step is \`wordfolk\` in app/stages/${STAGE}.json.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
