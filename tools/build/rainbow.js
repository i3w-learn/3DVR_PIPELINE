#!/usr/bin/env node
/**
 * Lay the rainbow lesson out as a little play, and write its place.
 *
 *   node tools/build/rainbow.js
 *     writes app/stages/indradhanush.json and app/lessons/evs-nur-rainbow.json
 *
 * "After the rain, a rainbow forms over the child; each colour glows as it is
 * named." So there is a child, and the rainbow forms over them.
 *
 * ## One page, one stand, one child
 *
 * The place is one plain page whose colour is the weather: soft grey-blue
 * while it rains, a clearing pale blue when the sun comes out, a clean light
 * sky for the rainbow. On it is one low round green stand close to the
 * class, and on that one child with a bright umbrella, a daisy and a puddle.
 * Nothing else is in the world. All of it, and the cloud, the rain, the sun,
 * the rainbow and the seven things, is drawn by `rainbowplay`
 * (app/src/builders/rainbowplay.js), which plays each sentence as it is said:
 *
 *   Hello kids!               the sun is out; the child waves, then thinks of a bow (a small
 *                             one in a bubble); the umbrella stands in the grass
 *   First, it rained.         a kind grey cloud slides over the sun, the umbrella goes up,
 *                             drops bounce off it, a puddle fills
 *   Then the sun came out.    the cloud slides off the sun, which comes in big; the rain
 *                             thins to a sparkle; the umbrella comes down
 *   And look - a rainbow!     the bow draws itself over the child, who jumps and points
 *   This is red. ... violet.  that band alone at full colour, swelling; six go pale;
 *                             one thing of that colour pops up beside the child
 *   ... seven colours.        the bands swell in turn, the seven things line up, a big 7
 *
 * The bow is the star: seven solid flat bands, red outermost and violet
 * innermost, about 636 pixels across in the teacher's flat view and 25 thick
 * a band, with its feet behind the stand. The child is not moved.
 *
 * ## The words
 *
 * One name a step, in one fixed place up on the left of the bow, clear of it:
 * the word in solid letters of its own colour, all of one height, and its
 * Hindi on a white card under it. The letters are the lesson's own objects,
 * as they always were; the card is written by `rainbowplay`. The lesson's
 * sentences are written HERE, in English and Hindi (`say`), and are the ones
 * it always had: no recording changes, and no step is shorter than it was.
 * Marathi and Odia come from raw/translations/, as they do for every lesson.
 * A clip is named after its step (evs-nur-rainbow-s07.mp3), so adding or
 * moving a step means recording again from that step on.
 *
 * The meadow the lesson used to stand in (app/stages/rainmeadow.json) is left
 * as it was; this lesson no longer uses it.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { RAINBOW, WEATHER_COLOURS } from '../../app/src/builders/rainbow-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'evs-nur-rainbow';
const STAGE = 'indradhanush';

const HELLO = {
  say: { en: 'Hello kids! Today we will see a rainbow.', hi: 'नमस्ते बच्चो! आज हम इंद्रधनुष देखेंगे।' },
};

/** The three steps of weather. Their sentences are the ones the lesson always had. */
const RAIN = { word: 'RAIN', hindi: 'बारिश', say: { en: 'First, it rained.', hi: 'पहले बारिश हुई।' } };
const SUN = { word: 'SUN', hindi: 'सूरज', say: { en: 'Then the sun came out.', hi: 'फिर सूरज निकला।' } };
const BOW = { word: 'RAINBOW', hindi: 'इंद्रधनुष', say: { en: 'And look — a rainbow!', hi: 'और देखो — इंद्रधनुष!' } };

/** What the voice says while one band is the bright one. */
const SAY = {
  red: { en: 'This is red.', hi: 'यह लाल है।' },
  orange: { en: 'This is orange.', hi: 'यह नारंगी है।' },
  yellow: { en: 'This is yellow.', hi: 'यह पीला है।' },
  green: { en: 'This is green.', hi: 'यह हरा है।' },
  blue: { en: 'This is blue.', hi: 'यह नीला है।' },
  indigo: { en: 'This is indigo.', hi: 'यह जामुनी है।' },
  violet: { en: 'This is violet.', hi: 'यह बैंगनी है।' },
};

const LAST = { word: '7', hindi: 'सात', say: { en: 'A rainbow has seven colours.', hi: 'इंद्रधनुष में सात रंग होते हैं।' } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, weather: 7000, colour: 6000, last: 7500 };

/* ---------------------------------------------------------------- place -- */

/** The page under the rainbow: `rainbowplay` paints the weather's colour over it. */
const PAGE = '#e3f2fd';
/** The eyes of whoever is watching on a screen, above the ground they stand on. */
const EYE = 1.25;
/** The stand: how high its top is, and how far its middle is from the child. */
const TOP = 0.45, AWAY = 2.7;
/** In the teacher's flat view (1280 by 720, horizon at 360) a thing a metre tall a metre off is this many pixels. */
const FOCAL = 437;

/** The place in the land, as numbers, of what is to be seen at (px, py) of that view from `away` metres off. */
const seen = (px, py, away) => [((px - 640) / FOCAL) * away, EYE + ((360 - py) / FOCAL) * away, -away];

/**
 * The name: up on the left of the bow and clear of it. Where the middle of
 * its foot is seen and how far off it stands; how tall its letters may be and
 * how wide the word; and the Hindi card under it (how tall, and how far under
 * the letters' foot its top is). It is not turned: a word out to one side
 * that is turned to the child is skewed in the flat view.
 */
const SIGN = { x: 244, y: 126, away: 6, most: 0.86, widest: 4.55, card: 0.84, drop: 0.3 };
/** The big 7 at the end, in the same place. */
const SEVEN = { tall: 1.36, color: '#ff4f8b', side: '#b3245a', wait: 1.1 };

/**
 * The colours of the solid letters, face and sides. The letters are varnished
 * and stand in the light, which pales a colour, so each face is a good deal
 * deeper than its band for the two to look the same; and each has sides of
 * its own colour, deeper again (a yellow word with brown sides reads brown).
 */
const INK = {
  red: ['#d2120c', '#8f0b07'],
  orange: ['#ea6200', '#a84400'],
  yellow: ['#f2b400', '#b57c00'],
  green: ['#118a2e', '#0a601f'],
  blue: ['#0b66d6', '#084a9c'],
  indigo: ['#2a23a6', '#1a1570'],
  violet: ['#7f20bd', '#571489'],
  rain: ['#0b5fc4', '#084590'],
  sun: ['#f29a00', '#b06a00'],
};

const font = await loadFont();
const tables = await loadTables();
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));

/* ---------------------------------------------------------------- words -- */

const FOOT = seen(SIGN.x, SIGN.y, SIGN.away);
/** One letter height for every name: what lets the widest of them fit. */
const TALL = Math.min(...[BOW.word, RAIN.word, SUN.word, ...RAINBOW.map((colour) => colour.word)].map((word) => letterHeight(font, word, SIGN.most, SIGN.widest)));
/** A point `along` metres along the name's line from the middle of its foot. */
const onSign = (along) => at(FOOT[0] + along, FOOT[1], FOOT[2]);

/**
 * Solid letters, standing on the name's line. They hang still: out to one
 * side as they are, a sway would show as a slant.
 */
const letters = (id, char, height, color, side, along, more = {}) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char, height, depth: 0.2, drop: 2, color, ...(side ? { side } : {}), float: false, shadow: false, spacing: SPACING, ...more },
  position: onSign(along ?? 0),
});

/**
 * A name: the word in solid letters of one colour. Its Hindi is on a card
 * under it, which `rainbowplay` writes (the browser's own writing joins a
 * matra to its letter) with an edge of the same colour.
 */
function sign(key, word, color, side) {
  return [letters(`word${key}`, word, TALL, color, side)];
}

/**
 * RAINBOW has seven letters and the rainbow has seven colours, so the word is
 * written one letter to a colour, in the order of the bow: R red … W violet.
 *
 * Each letter is its own solid thing, so each has to be told where to stand.
 * `letter3d` puts a letter's middle on its own position; here the middles are
 * worked out from the font, each letter moved along by the width the font
 * gives the ones before it, exactly as it would be inside one word.
 */
function rainbowWord(key, word) {
  const height = TALL;
  const em = height / 0.714; // Noto's cap height, in em
  const { unitsPerEm, glyphs } = font;

  let pen = 0;
  const spans = [...word].map((char) => {
    const xs = glyphs[char].commands.flatMap((c) => c.slice(1).filter((_, i) => i % 2 === 0));
    const span = { char, left: pen + Math.min(...xs), right: pen + Math.max(...xs) };
    pen += glyphs[char].advance + SPACING * unitsPerEm;
    return span;
  });
  const middle = (spans[0].left + spans[spans.length - 1].right) / 2;

  return [
    ...spans.map((span, i) => letters(
      `word${key}${i + 1}`, span.char, height, ...INK[RAINBOW[i].id],
      (((span.left + span.right) / 2 - middle) / unitsPerEm) * em,
    )),
  ];
}

const title = rainbowWord('Rainbow', BOW.word);
const rainSign = sign('Rain', RAIN.word, ...INK.rain);
const sunSign = sign('Sun', SUN.word, ...INK.sun);
// The 7 comes in when the voice has said "seven", after the bands have begun to swell in turn.
const sevenSign = [
  letters('wordSeven', LAST.word, SEVEN.tall, SEVEN.color, SEVEN.side, undefined, { wait: SEVEN.wait }),
];

/** Each step's name in Hindi and the colour of its card's edge, in the order of the steps. */
const NAMES = [
  [BOW.hindi, 'rainbow'], [RAIN.hindi, WEATHER_COLOURS.rain], [SUN.hindi, WEATHER_COLOURS.sun], [BOW.hindi, 'rainbow'],
  ...RAINBOW.map((colour) => [colour.hindi, colour.sky]),
  [LAST.hindi, SEVEN.color],
];

const objects = [...title, ...rainSign, ...sunSign];
const ids = (things) => things.map((thing) => thing.id);
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids! Today we will see a rainbow.": the child waves, under the word in its seven colours.
step(HELLO.say, LENGTH.hello, { show: ids(title) });

// "First, it rained.": the page goes grey-blue, the cloud comes over, the umbrella goes up and the rain falls on it.
step(RAIN.say, LENGTH.weather, { show: ids(rainSign) });

// "Then the sun came out.": the cloud slides off the sun, the page clears, the umbrella comes down.
step(SUN.say, LENGTH.weather, { show: ids(sunSign) });

// "And look — a rainbow!": it draws itself over the child.
step(BOW.say, LENGTH.weather, { show: ids(title) });

// "This is red.": that band alone at full colour, its thing beside the child, and its name in its own colour.
RAINBOW.forEach((colour) => {
  const named = sign(cap(colour.id), colour.word, ...INK[colour.id]);
  objects.push(...named);
  step(SAY[colour.id], LENGTH.colour, { show: ids(named) });
});

// "A rainbow has seven colours.": the bands swell in turn, the seven things line up, and a big 7.
objects.push(...sevenSign);
step(LAST.say, LENGTH.last, { show: ids(sevenSign) });

// No step may be shorter than the lesson had it.
steps.forEach((made, i) => {
  if (old.steps[i] && made.duration < old.steps[i].duration) throw new Error(`${LESSON}: step ${i + 1} would be shorter than it was`);
});

/* ---------------------------------------------------------------- stage -- */

const props = [
  {
    build: 'studio', position: at(0, 0, 0), contact: false, castShadow: false,
    params: { color: PAGE, radius: 45, floor: 18, shade: '#4f7fa8', strength: 0.22 },
    _comment: 'The plain page: all there is behind and under the stand. `rainbowplay` paints the weather\'s colour over it.',
  },
  {
    build: 'rainbowplay', position: at(0, TOP, -AWAY), contact: false,
    params: {
      eye: { x: 0, y: EYE - TOP, z: AWAY },
      names: NAMES.map(([hindi]) => hindi),
      edges: NAMES.map(([, edge]) => edge),
      card: { x: SIGN.x, y: Math.round(SIGN.y + (SIGN.drop * FOCAL) / SIGN.away), z: SIGN.away },
      tall: SIGN.card,
    },
    _comment: 'The stand, the child and the umbrella, the daisy and the puddle, the cloud, the rain, the sun, the rainbow and the seven things.',
  },
];

const stage = {
  id: STAGE,
  _comment:
    'The place of the rainbow lesson (इंद्रधनुष): one plain page whose colour is the weather, and one low round green stand in front of the child with one child on it. ' +
    '`rainbowplay` (app/src/builders/rainbowplay.js) draws all of it and plays the lesson a sentence a step: the rain on a bright umbrella under a kind grey cloud, the sun coming out from behind it, ' +
    'the rainbow drawing itself over the child, each of its seven bands glowing alone as it is named with one thing of that colour beside the child, and all seven at the end. ' +
    'The child is not moved: the stand\'s top is 0.45 m up and its middle 2.7 m off, and the bow stands 7 m off, its feet behind the stand. ' +
    'The sun is on the child\'s left and a little behind them, so the front of everything is in the light. ' +
    'WRITTEN BY tools/build/rainbow.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.28, _comment: 'Kept only for its light: the plain page is all that is seen.' },
  sun: { position: '-6.5 9 7.5', color: '#fffaf0', intensity: 1.12 },
  light: { sky: '#f6fbff', ground: '#e3f4d6', intensity: 0.7, _comment: 'Soft and even: a side in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, -AWAY), contact: 0.26, contactLift: 0.014, _comment: 'The stand and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props,
};

/* --------------------------------------------------------------- lesson -- */

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'A rainbow after rain, over a child, and its seven colours one at a time (sheet topic "Colours of the rainbow"). The child is not moved. ' +
    'One plain page whose colour is the weather, one low round green stand, one child with a bright umbrella: all drawn and played by `rainbowplay` (app/src/builders/rainbowplay.js). ' +
    'Step 1, the sun is out and the child waves hello, then thinks of a rainbow (a small one in a bubble). Step 2, a kind grey cloud slides over the sun, the page goes grey-blue, the umbrella goes up, drops bounce off it and a puddle fills. ' +
    'Step 3, the cloud slides off the sun, which comes in big; the page clears, the rain thins to a sparkle and the umbrella comes down. Step 4, the rainbow draws itself over the child, who jumps and points. ' +
    'Steps 5 to 11, one colour each from the outside in, red to violet: that band alone is at full colour and swells while the other six go pale, and one thing of that colour pops up beside the child ' +
    '(apple, orange, banana, leaf, ball, jamuns, brinjal). Step 12, the bands swell in turn, the seven things line up in the bow\'s order, a big 7 comes in, and the child claps. ' +
    'Each step has one name in one place, up on the left of the bow: solid letters of its own colour (the objects below) and its Hindi on a white card under them (written by `rainbowplay` from the names it is given). ' +
    'Words and layout both come from tools/build/rainbow.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
