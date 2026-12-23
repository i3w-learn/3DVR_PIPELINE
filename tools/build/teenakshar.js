#!/usr/bin/env node
/**
 * Lay out the Hindi words of three letters, and the page they are taught on.
 *
 *   node tools/build/teenakshar.js     rewrites app/lessons/hin-ukg-teen-akshar.json
 *                                      and app/stages/teenmanch.json
 *
 * The lesson was on the letter beach with the other word lessons
 * (tools/build/akshar.js): letters a metre and a half tall, seven metres off
 * between two palms, and under them on the sand a lotus the size of a
 * thumbnail with a yellow hoop round it. This is the same lesson on a plain
 * page with one low round stand close to the child.
 *
 * Each word is two steps, as it always was, and the same letters are on show
 * through both:
 *
 *   "Look: क, म, ल."                   the three letters come down over the
 *                                      stand one at a time, apart, each as it
 *                                      is named; when the voice is done each
 *                                      is lit once more, slowly, for the
 *                                      class to say
 *   "Together they make कमल — lotus."  they slide together until their top
 *                                      lines are one line, click, and go up
 *                                      to hang as the word; the thing the
 *                                      word names comes up on the stand under
 *                                      it, and does something: the lotus
 *                                      opens, salt is shaken onto a plate,
 *                                      the duck swims in and quacks, the
 *                                      crocodile crawls up, bees go round the
 *                                      honey, the building goes up
 *
 * The words, and so the sentences and their recorded clips, are the ones the
 * lesson had: nothing here can be said that was not recorded. The letters,
 * the stand and the hand-made things are app/src/builders/wordjoin.js.
 *
 * ## Where things are, and why
 *
 * The child's eye is 1.25 m up. The stand's top is 0.86 m up and its middle
 * 2.6 m away, so a thing on it is seen whole over the teacher's caption bar
 * and is a little below the eye. Letters standing apart are 0.8 m tall and
 * their row is at most 3.3 m wide: 32 degrees to either side. The word hangs
 * with its top line 2.46 m up, 25 degrees over the eye, which is as high as
 * a child looks without tipping their head back; so the word is 0.54 m tall
 * and the thing under it has 0.8 m to itself.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'hin-ukg-teen-akshar';
const STAGE = 'teenmanch';

/** How high a Hindi letter's top line is over its foot, in em (Noto Sans Devanagari). */
const TOP_LINE = 0.622;

/** The child: where their eye is. */
const EYE = { y: 1.25, z: 0.2 };

/** The stand: where its middle is, half its width and depth, how high its top is, and the name plate on its front. */
const STAND = { z: -2.4, wide: 1.9, deep: 1.0, tall: 0.8, top: 0.862, plate: { wide: 0.92, tall: 0.2, y: 0.635 } };

/** The letters: how tall standing apart, the air between them and under the lowest of them, and how much of that size the word keeps hung up. */
const LETTERS = { tall: 0.8, gap: 0.3, small: 0.68, depth: 0.085, hover: 0.28, rise: 1.05 };

/** How far to either side, and how far up, a child should have to look: degrees. */
const VIEW = { side: 35, up: 25.5 };

/** The seven colours the letters take in turn, so no two side by side are alike. */
const COLOURS = ['#cf1414', '#1557d6', '#0f8a32', '#e25a00', '#7b2fbe', '#d6156f', '#00838a'];

/** The page, and the paler arch on it. */
const PAGE = { color: '#ffeccd', arch: '#fff7e4', shade: '#9a6a3a' };
/** The ink a line of Hindi or English is written in: on the page, or on the stand's name plate. */
const INK = '#5a3a22';

/**
 * When things happen in a step, in seconds, set against the four voices
 * (their pauses were measured in the clips): the letters are named between
 * about 1.0 and 2.0 s; "together they make" ends near 1.2 s, the word is said
 * by 1.8 s, and what it means between 1.9 and 3.6 s.
 */
const TIME = {
  beats: [1.05, 1.5, 1.95],
  echo: [3.3, 4.0, 4.7],
  slideAt: 0.35, slideFor: 0.8,
  riseAt: 1.65, riseFor: 0.7,
  /** The thing the word names begins to come up. */
  thing: 2.3,
};

/** How long each kind of step is on show, in milliseconds. Never shorter than the lesson had. */
const LENGTH = { hello: 7500, look: 6500, together: 8000 };

const HELLO = { en: 'Hello kids! Let us make words with three letters.', hi: 'नमस्ते बच्चो! चलो, तीन अक्षरों से शब्द बनाएँ।' };

const WORDS = [
  { word: 'कमल', means: 'lotus', look: { en: 'Look: क, म, ल.', hi: 'देखो — क और म और ल।' }, together: { en: 'Together they make कमल — a lotus.', hi: 'मिलकर बनता है — कमल। कमल का मतलब a lotus।' } },
  { word: 'नमक', means: 'salt', look: { en: 'Look: न, म, क.', hi: 'देखो — न और म और क।' }, together: { en: 'Together they make नमक — salt.', hi: 'मिलकर बनता है — नमक। नमक का मतलब salt।' } },
  { word: 'बतख', means: 'duck', look: { en: 'Look: ब, त, ख.', hi: 'देखो — ब और त और ख।' }, together: { en: 'Together they make बतख — a duck.', hi: 'मिलकर बनता है — बतख। बतख का मतलब a duck।' } },
  { word: 'मगर', means: 'crocodile', look: { en: 'Look: म, ग, र.', hi: 'देखो — म और ग और र।' }, together: { en: 'Together they make मगर — a crocodile.', hi: 'मिलकर बनता है — मगर। मगर का मतलब a crocodile।' } },
  { word: 'शहद', means: 'honey', look: { en: 'Look: श, ह, द.', hi: 'देखो — श और ह और द।' }, together: { en: 'Together they make शहद — honey.', hi: 'मिलकर बनता है — शहद। शहद का मतलब honey।' } },
  { word: 'भवन', means: 'building', look: { en: 'Look: भ, व, न.', hi: 'देखो — भ और व और न।' }, together: { en: 'Together they make भवन — a building.', hi: 'मिलकर बनता है — भवन। भवन का मतलब a building।' } },
];

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;
const deg = (rad) => (rad * 180) / Math.PI;

/** A place on the stand: `x` to the child's right, `up` over its top, `back` behind its middle. */
const on = (x, up = 0, back = 0) => [r3(x), r3(STAND.top + up), r3(STAND.z - back)];

/**
 * A part for a thing that is not there until its moment, then comes up from
 * nothing a little too big and settles: `perform` plays it by the step's own
 * second, so it happens again each time the step is gone back to.
 */
function comesUp(place, { t = TIME.thing, yaw = 0, roll = 0, more = {} } = {}) {
  return {
    exact: true,
    path: [
      { t: 0, at: place, yaw, roll, size: 0.001, stop: true },
      { t, at: place, yaw, roll, size: 0.001, stop: true },
      { t: r2(t + 0.32), at: place, yaw, roll, size: 1.08 },
      { t: r2(t + 0.5), at: place, yaw, roll, size: 1, stop: true },
    ],
    ...more,
  };
}

/** A model from the library at `tall` metres, or an error that says which is missing. */
function model(name, tall) {
  const entry = library[name];
  if (!entry) throw new Error(`${name} is not in the library`);
  const k = r3(tall / entry.height);
  return { model: name, scale: `${k} ${k} ${k}`, contact: false };
}

/**
 * What each word names: the things that come up on the stand in its second
 * step. Each list is whole: every thing in it is shown, and nothing else.
 */
function things(means, step) {
  switch (means) {
    case 'lotus':
      // A pond with a lotus in the middle of it: up as a bud, and then it opens, the outer petals first.
      return [{
        id: 'lotus', build: 'lotuspond', contact: false,
        params: { wide: 1.3, deep: 0.8, lotus: 0.64, step, openAt: r2(TIME.thing + 0.7), pads: '-0.95 0.2 0.2 40, 0.96 -0.16 0.18 200, 0.72 0.42 0.13 120, -0.6 -0.5 0.12 300' },
        position: at(...on(0, 0, -0.08)),
        perform: comesUp(on(0, 0, -0.08)),
      }];

    case 'salt': {
      // A plate, and a shaker tipped over it and shaken: the grains fall and the heap grows.
      const plate = on(-0.14, 0, -0.05);
      const mouth = [0.2, 0.46];              // where the salt leaves the shaker: right of the plate's middle, and up
      const tall = 0.52, lean = 128;         // the shaker's height, and how far over it is tipped, in degrees
      const a = (lean * Math.PI) / 180;
      // Tipped that far about its foot, its top is this far to the left of the foot and below it.
      const foot = [plate[0] + mouth[0] + Math.sin(a) * tall, plate[1] + mouth[1] - Math.cos(a) * tall, plate[2]];
      const shake = (t, dy, roll) => ({ t, at: [r3(foot[0]), r3(foot[1] + dy), r3(foot[2])], yaw: 0, roll, size: 1 });
      const pourAt = r2(TIME.thing + 0.75);
      return [
        {
          id: 'salt', build: 'saltplate', contact: false,
          params: { radius: 0.6, heap: 0.32, from: `${mouth[0]} ${mouth[1]} 0`, step, pourAt },
          position: at(...plate),
          perform: comesUp(plate),
        },
        {
          id: 'shaker', ...model('realsaltshaker', tall),
          position: at(...foot), rotation: `0 0 ${lean}`,
          perform: {
            exact: true,
            // The model is white all over and so is the page behind it, nearly: a little blue, as of glass, and it is seen.
            tint: [0.42, 0.7, 1.0],
            path: [
              { t: 0, at: foot, yaw: 0, roll: lean - 60, size: 0.001, stop: true },
              { t: r2(TIME.thing + 0.15), at: foot, yaw: 0, roll: lean - 60, size: 0.001, stop: true },
              { t: r2(TIME.thing + 0.5), at: foot, yaw: 0, roll: lean - 30, size: 1.06 },
              { ...shake(pourAt, 0, lean), stop: true },
              shake(r2(pourAt + 0.16), 0.035, lean - 7),
              { ...shake(r2(pourAt + 0.32), 0, lean), stop: true },
              shake(r2(pourAt + 0.48), 0.035, lean - 7),
              { ...shake(r2(pourAt + 0.64), 0, lean), stop: true },
            ],
            loop: [pourAt, r2(pourAt + 0.64)],
          },
        },
      ];
    }

    case 'duck': {
      // The pond again, and a duck that swims in from the left, turns to the child and rides the water. Its legs are under the water.
      const low = -0.19;
      const swim = (t, x, back, yaw, more = {}) => ({ t, at: on(x, low, back), yaw, size: 1, ...more });
      return [
        {
          id: 'pond', build: 'lotuspond', contact: false,
          params: { wide: 1.3, deep: 0.8, pads: '0.96 -0.16 0.17 200, 0.72 0.42 0.12 120, -0.9 0.3 0.14 60', ripple: '0.05 0.05' },
          position: at(...on(0, 0, -0.08)),
          perform: comesUp(on(0, 0, -0.08), { t: r2(TIME.thing - 0.25) }),
        },
        {
          id: 'duck', ...model('realduck', 0.9), sound: 'duck.mp3',
          position: at(...on(0.08, low, -0.1)), rotation: '0 40 0',
          perform: {
            exact: true,
            moves: { paddle: { clip: 'walk', speed: 0.7 } },
            play: [{ t: 0, move: 'paddle' }],
            path: [
              { t: 0, at: on(-0.72, low, -0.02), yaw: 90, size: 0.001, stop: true },
              { t: r2(TIME.thing + 0.15), at: on(-0.72, low, -0.02), yaw: 90, size: 0.001, stop: true },
              swim(r2(TIME.thing + 0.55), -0.6, -0.03, 90),
              swim(r2(TIME.thing + 1.9), -0.05, -0.08, 75),
              swim(r2(TIME.thing + 2.6), 0.08, -0.1, 40, { stop: true }),
            ],
            bob: { high: 0.016, every: 1.7 },
            // After every voice has finished with it.
            calls: 5.4,
          },
        },
      ];
    }

    case 'crocodile': {
      // It crawls up from the back of the stand towards the child's left, swinging as it comes, and then looks about.
      // The model lies along its own x, head at +x: turned 210 degrees its head is to the child's left and a little forward.
      const face = -162;
      const crawl = (t, x, back, swing, more = {}) => ({ t, at: on(x, 0, back), yaw: face + swing, size: 1, ...more });
      return [{
        id: 'crocodile', ...model('realalligator', 0.4),
        position: at(...on(0.05, 0, 0)), rotation: `0 ${face} 0`,
        perform: {
          exact: true,
          // A livelier green than the model's own grey.
          tint: [1.2, 1.5, 1.0],
          path: [
            { t: 0, at: on(0.55, 0, 0.3), yaw: face, size: 0.001, stop: true },
            { t: TIME.thing, at: on(0.55, 0, 0.3), yaw: face, size: 0.001, stop: true },
            crawl(r2(TIME.thing + 0.4), 0.5, 0.27, 6),
            crawl(r2(TIME.thing + 0.9), 0.38, 0.2, -6),
            crawl(r2(TIME.thing + 1.4), 0.26, 0.13, 6),
            crawl(r2(TIME.thing + 1.9), 0.14, 0.06, -6),
            crawl(r2(TIME.thing + 2.4), 0.05, 0, 0, { stop: true }),
            crawl(r2(TIME.thing + 3.4), 0.05, 0, 5, { stop: true }),
            crawl(r2(TIME.thing + 4.4), 0.05, 0, -5, { stop: true }),
            crawl(r2(TIME.thing + 5.4), 0.05, 0, 5, { stop: true }),
          ],
          loop: [r2(TIME.thing + 3.4), r2(TIME.thing + 5.4)],
        },
      }];
    }

    case 'honey':
      // A pot of honey running over, a dipper lifted out of it on a thread of honey, and two bees.
      return [{
        id: 'honey', build: 'honeypot', contact: false,
        params: { tall: 0.6 },
        position: at(...on(0, 0, -0.05)),
        perform: comesUp(on(0, 0, -0.05)),
      }];

    case 'building': {
      // It goes up from the stand: low first, then to its height.
      const place = on(0, 0, 0.05);
      const yaw = 28;
      return [{
        id: 'building', ...model('realshophouse', 0.82),
        position: at(...place), rotation: `0 ${yaw} 0`,
        perform: {
          exact: true,
          path: [
            { t: 0, at: place, yaw, size: 0.001, squash: 0.6, stop: true },
            { t: TIME.thing, at: place, yaw, size: 0.001, squash: 0.6, stop: true },
            { t: r2(TIME.thing + 0.3), at: place, yaw, size: 0.8, squash: 0.6 },
            { t: r2(TIME.thing + 1.0), at: place, yaw, size: 1, squash: 1.06 },
            { t: r2(TIME.thing + 1.25), at: place, yaw, size: 1, squash: 1, stop: true },
          ],
        },
      }];
    }

    default:
      throw new Error(`nothing to show for "${means}"`);
  }
}

/* ------------------------------------------------------------ the letters */

function glyphOf(char) {
  const glyph = font.glyphs[char];
  if (!glyph) throw new Error(`the letter font has no "${char}": a word with a matra or a half letter cannot be built this way`);
  return glyph;
}

/** Metres for one font unit, for letters `tall` metres from foot to top line. */
const metres = (tall) => tall / TOP_LINE / font.unitsPerEm;

/** How wide the row is with the letters standing apart, as `wordjoin` sets them. */
function apartWidth(word) {
  const chars = [...word];
  return chars.reduce((sum, c) => sum + (glyphOf(c).box[2] - glyphOf(c).box[0]) * metres(LETTERS.tall), 0) + LETTERS.gap * (chars.length - 1);
}

/** How far the deepest tail in the word hangs under its letters' feet: ह's hook is most of a hand. */
const tailOf = (word) => Math.max(0, ...[...word].map((c) => -glyphOf(c).box[1])) * metres(LETTERS.tall);

/** The angle a point `across` metres to the side, or `up` metres over the eye, is at from the eye, for a thing over the stand's middle. */
const far = EYE.z - STAND.z;
const sideways = (across) => deg(Math.atan2(across, far));
const upward = (height) => deg(Math.atan2(height - EYE.y, far));

/* ---------------------------------------------------------------- the page */

const stage = {
  id: STAGE,
  _comment:
    'The page the Hindi words of three letters are taught on (tools/build/teenakshar.js): one warm cream all round, overhead and underfoot, a paler arch on it, and in front of the arch one low round stand with a painted border and a blank name plate on its front. ' +
    'The letters of a word come down over the stand, join into the word and go up; the thing the word names comes up on the stand under it, and its English name on the plate. Nothing else is here to look at. ' +
    'Written by tools/build/teenakshar.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for the shine on the letters, and a bright sky washes their colour out.' },
  sun: {
    position: '-4.5 9 8',
    color: '#fff4e2',
    intensity: 1.5,
    _comment: 'To the left of the child and behind them: the fronts of the letters and of the thing on the stand are in the light, and their shadows fall back across the stand.',
  },
  light: { sky: '#fffaf0', ground: '#f8dcb4', intensity: 0.6 },
  shadows: true,
  shadow: {
    extent: 8,
    mapSize: 3072,
    centre: `0 0 ${STAND.z}`,
    contact: 0.3,
    _comment: 'Everything is on or over the one stand, so the shadow picture is stretched over a small box and its edges are sharp.',
  },
  start: { position: `0 ${EYE.y} ${EYE.z}`, facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE.color, shade: PAGE.shade, strength: 0.4 } },
    {
      id: 'manch', build: 'wordmanch', contact: false,
      params: { wide: STAND.wide, deep: STAND.deep, tall: STAND.tall, arch: PAGE.arch, plate: STAND.plate.wide, plateTall: STAND.plate.tall },
      position: at(0, 0, STAND.z),
    },
  ],
};

/* -------------------------------------------------------------- the lesson */

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);
const objects = [];
const ids = (placed) => placed.map((one) => one.id);

// "Hello kids!": a big 3, "three letters" under it, and on the stand three blank tiles,
// each hanging from its own bit of line as a letter does, that come in one, two, three
// and slide together until the three bits are one line.
// "अक्षर" has a half letter in it, so it is written flat, not built of solid letters.
const hello = [
  {
    id: 'titleNumber', build: 'letter3d', contact: false,
    params: { char: '3', height: 0.52, depth: 0.1, color: COLOURS[1], shadow: false, drop: 2.2 },
    position: at(0, STAND.top + 1.07, STAND.z),
  },
  {
    id: 'titleHindi', build: 'glyph', contact: false, castShadow: false,
    params: { char: 'तीन अक्षर', height: 0.34, ink: INK, bare: true },
    position: at(0, STAND.top + 0.6, STAND.z),
    arrive: 'pop',
  },
  {
    id: 'titleTiles', build: 'jointiles', contact: false,
    params: { colors: COLOURS.slice(0, 3).join(','), size: 0.4, gap: 0.3, step: 1, beats: '2.3,2.75,3.2', joinAt: 4.4 },
    position: at(0, STAND.top + 0.08, STAND.z + 0.1),
  },
];
objects.push(...hello);
step(HELLO, LENGTH.hello, { show: ids(hello) });

let turn = 0; // which of the seven colours the next letter takes
const report = [];

WORDS.forEach((entry, n) => {
  const chars = [...entry.word];
  const look = steps.length + 1, join = look + 1;
  const colours = chars.map(() => COLOURS[turn++ % COLOURS.length]);

  const wide = apartWidth(entry.word);
  const side = sideways(wide / 2);
  if (side > VIEW.side) throw new Error(`${entry.word} standing apart is ${wide.toFixed(2)} m wide: ${side.toFixed(1)} degrees to either side`);
  // Standing apart, the letters keep the same air over the stand whatever tails they have.
  const hover = r3(LETTERS.hover + tailOf(entry.word));
  const top = STAND.top + LETTERS.rise + LETTERS.tall * LETTERS.small;
  if (upward(top) > VIEW.up) throw new Error(`${entry.word} hangs with its top line ${top.toFixed(2)} m up: ${upward(top).toFixed(1)} degrees over the eye`);
  report.push(`${entry.word}: ${wide.toFixed(2)} m apart (${side.toFixed(1)}° each side), top line ${top.toFixed(2)} m (${upward(top).toFixed(1)}° up)`);

  // The letters: one thing, on show through both of the word's steps.
  const word = {
    id: `w${n + 1}`, build: 'wordjoin', contact: false,
    params: {
      word: entry.word, colors: colours.join(','), look, join,
      tall: LETTERS.tall, gap: LETTERS.gap, small: LETTERS.small, depth: LETTERS.depth, hover, rise: LETTERS.rise,
      beats: TIME.beats.join(','), echo: TIME.echo.join(','),
      slideAt: TIME.slideAt, slideFor: TIME.slideFor, riseAt: TIME.riseAt, riseFor: TIME.riseFor,
    },
    position: at(0, STAND.top, STAND.z),
  };
  objects.push(word);
  step(entry.look, LENGTH.look, { show: [word.id] });

  // What the word means in English, written on the stand's name plate when the thing comes.
  const high = 0.19;
  const front = [0, r3(STAND.plate.y - high / 2), r3(STAND.z + STAND.deep + 0.036)];
  const tag = {
    id: `tag${n + 1}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: entry.means, height: high, ink: INK, bare: true },
    position: at(...front),
    perform: comesUp(front, { t: r2(TIME.thing + 0.2) }),
  };
  const shown = things(entry.means, join);
  objects.push(...shown, tag);
  step(entry.together, LENGTH.together, { show: [word.id, ...ids(shown), tag.id] });
});

const lesson = {
  id: old.id,
  template: 'match',
  stage: STAGE,
  // Nothing is ringed and no line is drawn: the letters light as they are named, and the thing comes up under its word.
  link: false,
  ...(old.next ? { next: old.next } : {}),
  notes:
    'Hindi words of three letters, with no matra, on a plain cream page with one low round stand. "Hello kids!" first, under a big 3 and "तीन अक्षर", while three blank tiles, each hanging from its own bit of line, come in and join into one line. ' +
    'Then each word in two steps. "Look: क, म, ल.": its three letters come down over the stand one at a time, apart, as they are named, and each is lit once more after the voice. ' +
    '"Together they make कमल — a lotus.": the same letters slide together until their top lines are one line, click, and go up to hang as the word; the thing it names comes up on the stand under it and does something: ' +
    'a lotus opens on a pond, salt is shaken onto a plate, a duck swims in and quacks, a crocodile crawls up, bees go round a pot of honey, a building goes up. Its English name is written on the name plate on the front of the stand. ' +
    'Nothing is ringed. Runs on into the words of four letters. Words, timing and layout come from tools/build/teenakshar.js and app/src/builders/wordjoin.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: the page`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
for (const line of report) console.log(`  ${line}`);
