#!/usr/bin/env node
/**
 * Lay the "wet and dry" lesson out in the wash yard of a village home.
 *
 *   node tools/build/wetdry.js     rewrites app/lessons/math-lkg-wet-dry.json
 *
 * One of the LKG opposites (see tools/build/fullempty.js, which was the
 * first). "Hello kids!", then the washing on the line WET, with water
 * dripping from it into a puddle, and the same washing DRY; a tub with water
 * in it and the same tub without; then the whole yard in the rain, and the
 * yard with the sun out.
 *
 * Wet and dry cannot be seen in a model: a cloth is the same model wet or
 * dry. What a child sees is the water. So drops fall from the wet washing and
 * lie in a puddle under it, the wet tub has water in it that moves, rain
 * falls from a grey sky, and none of that is there when the thing is dry
 * (app/src/builders/vapour.js for the drops and the water,
 * app/src/builders/rainbow.js for the rain and the sun). WET is written in
 * blue and DRY in orange.
 *
 * The place is the yard of the good habits lesson (app/stages/washroom.json),
 * where the washing is done, and the things stand on its low wooden platform.
 *
 * The sentences that name the things are the lesson's old ones, word for
 * word, so they keep their recorded voice. The words are written HERE, in
 * English and Hindi (`say`); Marathi and Odia come from raw/translations/.
 * A clip is named after its step (math-lkg-wet-dry-s03.mp3).
 */

import fs from 'node:fs/promises';

import { yardPlan } from '../../app/src/builders/habit-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { sameSize, tipped, write } from '../lib/opposites.js';
import { LIBRARY_FILE, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-wet-dry';
const yard = yardPlan();

/**
 * How words hang in the yard, in the shape the lawn's plan has
 * (app/src/builders/size-plan.js). `even` is a word over one thing alone;
 * `pair` is the same word smaller, for two tubs side by side.
 */
const plan = {
  word: {
    even: { letters: 0.66, card: 0.5, gap: 0.26, lift: 0.14, widest: 3, back: 0.15 },
    pair: { letters: 0.5, card: 0.42, gap: 0.3, lift: 0.12, widest: 1.3, back: 0.15 },
  },
  title: { y: 3.55, z: -5.4, gap: 0.5, widest: 5.6, letters: {}, card: { y: 2.82, height: 0.5 } },
};

/** Blue for wet, the colour of water, and a warm orange for dry, the colour of the sun. */
const COLOUR = { wet: '#1976d2', dry: '#e8590c' };

const WORDS = {
  wet: { word: 'WET', hindi: 'गीला', color: COLOUR.wet, style: 'even' },
  dry: { word: 'DRY', hindi: 'सूखा', color: COLOUR.dry, style: 'even' },
};
WORDS.wetPair = { ...WORDS.wet, style: 'pair' };
WORDS.dryPair = { ...WORDS.dry, style: 'pair' };

/** The title over the yard at the start and the end. */
const TITLE = { words: ['wet', 'dry'], hindi: 'गीला और सूखा' };

/**
 * The things, and how tall each stands, in metres. The washing line is a
 * little over life size: its two posts stand on the floor either side of the
 * platform, and the washing hangs over the platform and drips onto it. The
 * tub is nearly three times life size, and a second, smaller one is for two
 * side by side.
 */
const THINGS = {
  line: { model: 'realwashline', tall: 2.75, face: 90 },
  tub: { model: 'realwashtub', tall: 0.62 },
  tubSmall: { model: 'realwashtub', tall: 0.46 },
};

/** How far a tub is tipped towards the child, in degrees, so that the inside of it is seen. */
const TIP = 26;

/**
 * Where the water drips from: each piece of washing on the line, as the share
 * of the line's length it hangs right of the middle, the share of the line's
 * height its hem hangs at, and the share of the line's length its hem is
 * wide. Read off the model (the shorts, the two socks, the towel).
 */
const HEMS = [
  { right: 0.228, hem: 0.655, wide: 0.2 },
  { right: -0.04, hem: 0.71, wide: 0.12 },
  { right: -0.29, hem: 0.56, wide: 0.17 },
];

/** A puddle: bluer and shinier than a wet patch on a dry floor, so it is seen on the wood. */
const PUDDLE = '#3f84b8';

/** Where things stand on the platform: metres right of its middle. One alone is in the middle. */
const SPOT = { alone: 0, left: -0.68, right: 0.68 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 9000, short: 7500, sky: 9000, bye: 9500 };

/** As for good habits: the checker counts everything placed at once and twice over, and the yard needs fifteen models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 16,
  why:
    'The checker counts everything the lesson places at once, and twice over because the yard has sun shadows; a step shows one washing line or two tubs. ' +
    'Fifteen models stand in the yard (platform, house, washbasin, hand pump, bucket, mug, washing line, two potted plants, bench, fence, sunflower, banana plant, mango tree and its far-off twin) where a place is allowed four, ' +
    'as for good habits, and the tub is the sixteenth. The rain and the cloud are drawn in code and add no download.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
sameSize(font, plan, WORDS, TITLE);
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const radians = (degrees) => (degrees * Math.PI) / 180;
const middle = { x: yard.stand.x, y: yard.stand.top, z: yard.stand.z };

/** The washing line over the platform, and with `wet` the drops falling from each piece of washing into a puddle on it. */
function washing(id, wet) {
  const line = thing(id, 'line', { ...middle, y: 0 });
  if (!wet) return [line];
  const model = library[THINGS.line.model];
  const tall = THINGS.line.tall;
  // The line runs along the model's depth; turned side on, that is across the child's view.
  const long = model.depth * (tall / model.height);
  const drops = HEMS.map(({ right, hem, wide }, i) => ({
    id: `${id}Drips${i + 1}`, build: 'drips', contact: false, castShadow: false,
    params: {
      width: Number((wide * long).toFixed(3)), drop: Number((tall * hem - middle.y).toFixed(3)),
      drops: 5, size: 0.085, puddle: Number((wide * long + 0.5).toFixed(3)), wet: PUDDLE, seed: i + 2,
    },
    position: at(middle.x + right * long, tall * hem, middle.z),
  }));
  return [line, ...drops];
}

/**
 * A tub on the platform, tipped towards the child so the inside of it is
 * seen; with `wet`, the water in it. The water is tipped as the tub is: it
 * is there to be seen, as soup is in a tipped bowl.
 */
function tub(id, name, right, wet) {
  const stood = thing(id, name, { x: middle.x + right, y: middle.y, z: middle.z + 0.15 });
  const size = library[THINGS[name].model];
  const grown = THINGS[name].tall / size.height;
  const it = { ...tipped(stood, size.depth * grown, TIP), top: stood.top + size.depth * grown * 0.5 * Math.sin(radians(TIP)) };
  if (!wet) return [it];
  // The water stands three quarters of the way up the tub, along the tub's own tipped upright.
  const [x, y, z] = it.position.split(' ').map(Number);
  const up = THINGS[name].tall * 0.74;
  const water = {
    id: `${id}Water`, build: 'watertop', contact: false, castShadow: false,
    params: { radius: Number(((size.width * grown) / 2 * 0.86).toFixed(3)), color: '#8fd6ff', opacity: 0.95 },
    position: at(x, y + up * Math.cos(radians(TIP)), z + up * Math.sin(radians(TIP))),
    rotation: `${TIP} 0 0`,
  };
  return [it, water];
}

// Everything the lesson places.
const heading = title('Title', TITLE);

const wetLine = washing('wetLine', true);
const dryLine = washing('dryLine', false);
const wetTub = tub('wetTub', 'tub', SPOT.alone, true);
const dryTub = tub('dryTub', 'tub', SPOT.alone, false);
const wetTubToo = tub('wetTubToo', 'tubSmall', SPOT.left, true);
const dryTubToo = tub('dryTubToo', 'tubSmall', SPOT.right, false);

const wetLineWord = label('WetLine', 'wet', wetLine[0]);
const dryLineWord = label('DryLine', 'dry', dryLine[0]);
const wetTubWord = label('WetTub', 'wet', wetTub[0]);
const dryTubWord = label('DryTub', 'dry', dryTub[0]);

// The weather, as the rainbow lesson has it: a grey sky, a dark cloud and rain; and the sun.
const greySky = { id: 'greySky', build: 'overcast', contact: false, castShadow: false, params: {}, position: '0 0 0' };
const rainCloud = {
  id: 'rainCloud', build: 'stormcloud', contact: false, castShadow: false,
  params: { width: 100, depth: 16, height: 8, puffs: 140, size: 13, drift: 1.5, seed: 4 }, position: '0 17 -30',
};
const rainFall = {
  id: 'rainFall', build: 'rainfall', contact: false, castShadow: false,
  params: {
    width: 34, depth: 30, height: 13, drops: 520, near: 340, reach: 10.5, seed: 3,
    // The puddles fill while it rains, and in the next step they and the wet yard dry in the sun: that is the lesson.
    after: 0.8, fills: 6, dries: 7, drains: 9,
    // What lands on the wooden platform breaks on top of it.
    roofs: [`box ${yard.stand.x} ${yard.stand.top} ${yard.stand.z} ${yard.stand.wide} 1.5`],
  },
  position: '0 0 -6',
};
/** Puddles on the yard floor, left and right of the platform and this side of it: nothing until it rains. */
const puddles = [
  { x: -1.9, z: -4.9, radius: 0.42, yaw: 20 },
  { x: 0.45, z: -2.75, radius: 0.36, yaw: -8 },
  { x: 2.15, z: -4.2, radius: 0.46, yaw: -25 },
].map(({ x, z, radius, yaw }, i) => ({
  id: `puddle${i + 1}`, build: 'waterbody', contact: false, castShadow: false,
  params: { shape: 'pond', radius, rainfed: Number((radius * 1.1).toFixed(3)), stretch: 1.6, mud: '#868b8e', color: '#9fc4d8' },
  position: at(x, 0.01, z), rotation: `0 ${yaw} 0`,
}));
const sunDisc = { id: 'sunDisc', build: 'sunglow', contact: false, castShadow: false, params: { radius: 3.3 }, position: '-30 30 -52' };

const placed = [
  ...heading,
  ...wetLine, ...wetLineWord, ...dryLine, ...dryLineWord,
  ...wetTub, ...wetTubWord, ...dryTub, ...dryTubWord,
  ...wetTubToo, ...dryTubToo,
  greySky, rainCloud, rainFall, sunDisc, ...puddles,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const show = (...groups) => ({ show: ids(groups.flat()) });

// "Hello kids!": the title, and a tub with water in it beside a tub without.
step({ en: 'Hello kids! Today we will learn wet and dry.', hi: 'नमस्ते बच्चो! आज हम गीला और सूखा सीखेंगे।' }, LENGTH.hello, show(heading, wetTubToo, dryTubToo));

// The washing, wet: water drips from it.
step(
  { en: 'This cloth has just been washed. Water is dripping from it. It is wet.', hi: 'यह कपड़ा अभी धुला है। इससे पानी टपक रहा है। यह गीला है।' },
  LENGTH.one, show(wetLine, wetLineWord),
);

// The same washing, dry.
step({ en: 'This cloth has dried in the sun. It is dry.', hi: 'यह कपड़ा धूप में सूख गया। यह सूखा है।' }, LENGTH.short, show(dryLine, dryLineWord));

// A tub with water in it…
step({ en: 'This tub has water in it. It is wet inside.', hi: 'इस टब में पानी है। यह अंदर से गीला है।' }, LENGTH.short, show(wetTub, wetTubWord));

// …and the same tub with none.
step({ en: 'This tub has no water. It is dry.', hi: 'इस टब में पानी नहीं है। यह सूखा है।' }, LENGTH.short, show(dryTub, dryTubWord));

// The whole yard in the rain: the sky goes grey, the floor goes dark and puddles fill, and the washing on the line drips.
step(
  { en: 'It is raining. In the rain, everything gets wet.', hi: 'बारिश हो रही है। बारिश में सब कुछ गीला हो जाता है।' },
  LENGTH.sky, show(greySky, rainCloud, rainFall, wetLine, wetLineWord, puddles),
);

// The sun comes out: the puddles shrink, the floor goes pale again, and the washing is dry.
step({ en: 'The sun is out. In the sun, things dry.', hi: 'धूप निकली है। धूप में चीज़ें सूख जाती हैं।' }, LENGTH.sky, show(sunDisc, dryLine, dryLineWord, puddles));

// The end: the title again over the two tubs, and a question that sends the child looking round.
step(
  { en: 'Wet, and dry. Now look around you. What is wet? What is dry?', hi: 'गीला, और सूखा। अब अपने आस-पास देखो। क्या गीला है? क्या सूखा है?' },
  LENGTH.bye, show(heading, wetTubToo, dryTubToo),
);

await write(file, {
  id: old.id,
  template: 'identify',
  stage: 'washroom',
  // The LKG opposites run on, one lesson into the next.
  next: 'math-lkg-open-close',
  notes:
    'Wet and dry in the wash yard of a village home, on its low wooden platform. "Hello kids!" first, under the two words, with a tub of water and an empty tub. ' +
    'Then the washing on the line wet (WET: drops fall from it into a puddle) and the same washing dry (DRY); a tub with water in it and the same tub without, each tipped towards the child so the inside is seen; ' +
    'then the yard under a grey sky in the rain, where the drops break on the floor, it goes dark and puddles fill, and the yard with the sun out, where all of that dries up again. The water is what makes wet something a child can see. WET is always blue and DRY always orange. ' +
    'The sentences that name the things are the old ones, word for word. Words and layout both come from tools/build/wetdry.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
});
