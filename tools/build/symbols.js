#!/usr/bin/env node
/**
 * Lay out the "national symbols" lesson, and the page it is taught on.
 *
 *   node tools/build/symbols.js     rewrites app/lessons/evs-ukg-national-symbols.json
 *                                   and app/stages/prateekmanch.json
 *
 * The lesson was on a school's parade ground: a flag on a mast ten metres
 * off, chairs, loudspeakers, a fence and mango trees all round, and each
 * symbol small on the sand in the middle of it. This is the same lesson on a
 * plain cream page with an arch of pale sky on it, and in front of the arch
 * one low round stand close to the child, as a thing is shown in a museum.
 * Each symbol does the one thing it is known by:
 *
 *   "Hello kids! ... national symbols."   the heading, and five small symbols
 *                                         come up along the stand, one, two,
 *                                         three, four, five
 *   "This is our national flag ..."       the flag goes up its pole and flies
 *                                         in the wind
 *   "The tiger is our national animal."   the tiger walks a few steps along
 *                                         the stand, stops, and roars
 *   "The peacock is our national bird."   he lifts his train, spreads the
 *                                         fan and turns to the child
 *   "The lotus is our national flower."   a bud on a pond opens, one petal
 *                                         at a time
 *   "The mango is our national fruit."    a ripe mango with its leaves; one
 *                                         cheek comes away and shows the
 *                                         inside
 *   "And the banyan is our national tree." a wide low tree, and the roots
 *                                         that hang from it grow down
 *   "... we stand up straight. Jai Hind!" all of them in a row under the flag;
 *                                         each draws itself up, and JAI HIND
 *                                         comes in beside the pole
 *
 * The sentences, and so their recorded clips, are the ones the lesson had:
 * nothing here can be said that was not recorded. The flag, the peacock, the
 * lotus, the mango, the banyan and the stand are app/src/builders/prateek.js;
 * the tiger is a model from the library.
 *
 * ## Where things are, and why
 *
 * The child's eye is 1.25 m up. The stand's top is 0.56 m up and its middle
 * 2.1 m away. A thing on it is at most 1.26 m tall, which is nearly half the
 * height of the picture, and its name hangs over it with its top 2.35 m up:
 * 28 degrees over the eye, which is as high as a child looks without tipping
 * their head back. Nothing is ever higher than the flag, in front of its
 * cloth or under it: its name stands beside its pole, on the other side from
 * the cloth.
 *
 * The arch is pale blue and not a paler cream because the flag's middle band
 * is white: on cream the band was lost, and the ripe mango with it.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { wordWidth } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'evs-ukg-national-symbols';
const STAGE = 'prateekmanch';

/** The child: where their eye is. */
const EYE = { y: 1.25, z: 0.2 };

/** The stand: where its middle is, half its width and depth, and how high its top is. */
const STAND = { z: -1.9, wide: 1.45, deep: 0.78, top: 0.56 };

/** How far to either side, and how far up, a child should have to look: degrees. */
const VIEW = { side: 36, up: 28 };

/**
 * A name: how tall its letters are, how tall the card its Hindi is on, the air between the card and the letters and between two lines of letters,
 * and how high the card's foot is over a thing on the stand. The letters are over the child's eye, so their undersides show below their feet: the air allows for that.
 */
const NAME = { letters: 0.24, card: 0.17, gap: 0.08, between: 0.09, foot: 1.86 };

/** The page and the arch of pale sky on it, the card a Hindi word is written on, and the ink. */
const PAGE = { color: '#ffe8c4', arch: '#dcefff', shade: '#9a6a3a' };
const CARD = '#ffe694';
const INK = '#3b2a1c';

/** The air between the two words of one line ("JAI HIND"), for each metre the letters are tall: what `wordWidth` allows for it. */
const WORD_GAP = 0.45;

/** The colour each name is written in. */
const COLOUR = {
  title: '#1f3b8f', flag: '#1f3b8f', tiger: '#e2670f', peacock: '#0b78b8', lotus: '#dd3f7f', mango: '#e88a00', banyan: '#2c8a3c', jaihind: '#1f3b8f',
};

/** How long each kind of step is on show, in milliseconds. Never shorter than the lesson had. */
const LENGTH = { hello: 12000, flag: 13500, thing: 8000, anthem: 9500 };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;
const deg = (rad) => (rad * 180) / Math.PI;
const far = EYE.z - STAND.z;

/** A place on the stand: `x` to the child's right, `up` over its top, `back` behind its middle. */
const on = (x, up = 0, back = 0) => [r3(x), r3(STAND.top + up), r3(STAND.z - back)];

const report = [];
/** Says so if a thing is further to the side, or higher, than a child should have to look. */
function seen(what, { left = 0, right = 0, top = 0 }) {
  const side = Math.max(deg(Math.atan2(Math.abs(left), far)), deg(Math.atan2(Math.abs(right), far)));
  const up = deg(Math.atan2(top - EYE.y, far));
  if (side > VIEW.side) throw new Error(`${what} is ${side.toFixed(1)} degrees to the side`);
  if (up > VIEW.up) throw new Error(`${what} is ${up.toFixed(1)} degrees over the eye`);
  report.push(`${what}: ${side.toFixed(1)}° to the side, ${up.toFixed(1)}° up`);
}

/**
 * A part for a thing that is not there until its moment, then comes up from
 * nothing a little too big and settles: `perform` plays it by the step's own
 * second, so it happens again each time the step is gone back to.
 */
function comesUp(place, { t = 0.3, yaw = 0, more = {} } = {}) {
  const path = [
    { t: r2(t), at: place, yaw, size: 0.001, stop: true },
    { t: r2(t + 0.32), at: place, yaw, size: 1.08 },
    { t: r2(t + 0.5), at: place, yaw, size: 1, stop: true },
  ];
  if (t > 0) path.unshift({ t: 0, at: place, yaw, size: 0.001, stop: true });
  return { exact: true, path, ...more };
}

/* ------------------------------------------------------------------- names */

/**
 * One line of solid letters, its middle at `x` and its letters' feet at `y`. `arrive` says how it comes in: `drop`, `slide` and `wait` are letter3d's.
 * Once it is there it holds still: letters that bob each keep their own time, and two lines of them drift into one another and into the card.
 */
function letters(id, text, color, height, x, y, z, arrive = {}) {
  return {
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: text, height, depth: r2(height * 0.3), color, float: false, shadow: false, spacing: SPACING, drop: 2.2, ...arrive },
    position: at(x, y, z),
  };
}

/** The Hindi of a name, on its card: its middle at `x`, its foot at `y`. */
function card(id, hindi, x, y, z, { wait = 0, height = NAME.card } = {}) {
  const place = [r3(x), r3(y), r3(z)];
  return {
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height, card: CARD, ink: INK },
    position: at(...place),
    ...(wait > 0 ? { perform: comesUp(place, { t: wait }) } : { arrive: 'pop' }),
  };
}

/**
 * A name: its lines of solid letters one over the other, and its Hindi on a
 * card under them. `foot` is the height of the card's foot. Each line is as
 * tall as will make it `widest` metres wide, and no taller than `most`: so
 * the two lines of NATIONAL FLAG are one width, the short word the taller.
 */
function name(id, { lines, hindi, color }, { x = 0, foot = NAME.foot, z = STAND.z, widest = 2.2, most = NAME.letters, arrive = {}, wait = 0 } = {}) {
  const placed = [];
  let y = foot + NAME.card + NAME.gap;
  let wide = 0;
  [...lines].reverse().forEach((line, i) => {
    const n = lines.length - i;
    const height = Math.min(most, Math.floor((widest / wordWidth(font, line)) * 100) / 100);
    wide = Math.max(wide, wordWidth(font, line) * height);
    const how = { ...arrive, ...(wait > 0 ? { wait } : {}) };
    // The solid letters have no space among them: a line of two words is two sets of letters side by side.
    const parts = line.split(' ');
    let left = x - (wordWidth(font, line) * height) / 2;
    const row = parts.map((part, k) => {
      const across = wordWidth(font, part) * height;
      const middle = left + across / 2;
      left += across + WORD_GAP * height;
      return letters(`word${id}${lines.length > 1 ? n : ''}${k ? String.fromCharCode(97 + k) : ''}`, part, color, height, r3(middle), r3(y), z, how);
    });
    placed.unshift(...row);
    y += height + NAME.between;
  });
  placed.push(card(`hindi${id}`, hindi, x, foot, z, { wait: wait > 0 ? wait + 0.5 : 0 }));
  seen(`the name ${lines.join(' ')}`, { left: x - wide / 2, right: x + wide / 2, top: y - NAME.between });
  return placed;
}

/* ------------------------------------------------------------------ things */

/**
 * The tiger from the library, `long` metres from nose to the tip of its tail. The library's own figures for it are not of it on its feet:
 * walking, it is 1.5 m to the top of its head and 2.67 m long for each 1 of its scale (measured in the picture).
 * `stride` is how far one turn of its walk carries it at that scale, and `stands` the second of its walk at which all four legs are under it.
 */
const TIGER = { model: 'realtiger', walks: { tall: 1.5, long: 2.67 }, stride: 1.5, stands: 0.6 };
function tigerScale(long) {
  const k = r3(long / TIGER.walks.long);
  return { k, scale: `${k} ${k} ${k}`, tall: TIGER.walks.tall * k };
}
if (!library[TIGER.model]) throw new Error(`${TIGER.model} is not in the library`);

/** The flag alone: its pole a little right of the middle and its cloth flying to the right, so that its name can stand on the left. */
const FLAG = { x: -0.12, pole: 1.7, wide: 1.5 };

/** The five symbols small, in a row along the stand, for the first step and the last. Each: where along the stand, how big, and which way it is turned. */
const ROW = {
  tiger: { x: -1.06, long: 0.8, yaw: 52 },
  peacock: { x: -0.54, size: 0.4 },
  lotus: { x: 0, size: 0.32, params: { petal: 0.68, wide: 1.0, deep: 0.62 } },
  mango: { x: 0.5, size: 0.46, params: { tall: 0.72 } },
  banyan: { x: 1.06, size: 0.3 },
};
/** The row is a shallow arc: its ends a little nearer the child than its middle. */
const rowSpot = (x) => on(x, 0, 0.08 - 0.16 * (x / 1.06) ** 2);

/** The tiger on his feet and still: one moment of his walk, held. */
const STANDING = { clip: 'Walk', from: TIGER.stands, to: TIGER.stands };

/**
 * A part for a thing that is there from the beginning and, at second `t`,
 * draws itself up: it dips a little, stands taller than it is, and settles.
 * For "we stand up straight".
 */
function standsTall(place, { t, yaw = 0 }) {
  const pose = (at, squash, more = {}) => ({ t: r2(at), at: place, yaw, size: 1, squash, ...more });
  return {
    exact: true,
    path: [pose(0, 1, { stop: true }), pose(t, 1, { stop: true }), pose(t + 0.22, 0.94), pose(t + 0.6, 1.07), pose(t + 1.0, 1, { stop: true })],
  };
}

/**
 * The row. `pops`: the second each comes up at, in order (the first step).
 * `tall`: they are all there from the beginning, and draw themselves up at
 * that second, one a moment after another (the last step).
 */
function row(prefix, { pops, tall } = {}) {
  const part = (i, spot, yaw = 0) => (pops ? comesUp(spot, { t: pops[i], yaw }) : standsTall(spot, { t: tall + i * 0.07, yaw }));
  const built = (i, which, build, params = {}) => {
    const spot = rowSpot(ROW[which].x);
    const k = ROW[which].size;
    return {
      id: `${prefix}${which[0].toUpperCase()}${which.slice(1)}`, build, contact: false, params: { ...ROW[which].params, ...params },
      position: at(...spot), scale: `${k} ${k} ${k}`,
      perform: part(i, spot),
    };
  };
  const spot = rowSpot(ROW.tiger.x);
  const { scale } = tigerScale(ROW.tiger.long);
  const yaw = ROW.tiger.yaw;
  const tiger = {
    id: `${prefix}Tiger`, model: TIGER.model, contact: false, scale,
    position: at(...spot), rotation: `0 ${yaw} 0`,
    perform: { ...part(0, spot, yaw), moves: { stand: STANDING }, play: [{ t: 0, move: 'stand' }] },
  };
  return [
    tiger,
    built(1, 'peacock', 'mayur', { turnTo: 6 }),
    built(2, 'lotus', 'kamal'),
    built(3, 'mango', 'aam'),
    built(4, 'banyan', 'bargad'),
  ];
}

/* ---------------------------------------------------------------- the page */

const stage = {
  id: STAGE,
  _comment:
    'The page the national symbols are shown on (tools/build/symbols.js): one warm cream all round, overhead and underfoot, an arch of pale sky blue on it, and in front of the arch one low round stand, as a thing is shown on in a museum. ' +
    'Each symbol stands on it in turn, big and close, and does the one thing it is known by. Nothing else is here to look at. ' +
    'Written by tools/build/symbols.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for the shine on the letters and the brass, and a bright sky washes the colours out.' },
  sun: {
    position: '-4.5 9 8',
    color: '#fff4e2',
    intensity: 1.5,
    _comment: 'To the left of the child and behind them: the front of a thing on the stand is in the light, and its shadow falls back across the stand.',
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
      id: 'manch', build: 'prateekmanch', contact: false,
      params: { wide: STAND.wide, deep: STAND.deep, tall: STAND.top, arch: PAGE.arch },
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
/** Add a step that shows `placed`, each of which is a new thing in the lesson. */
function show(say, length, placed) {
  objects.push(...placed);
  step(say, length, { show: ids(placed) });
}
const n = () => steps.length + 1;

// "Hello kids!": the heading, and the five symbols small in a row, each coming up as the voice gets to "national symbols".
show(
  { en: 'Hello kids! Our country is India. Every country has its own national symbols.', hi: 'नमस्ते बच्चो! हमारे देश का नाम भारत है। हर देश के अपने राष्ट्रीय प्रतीक होते हैं।' },
  LENGTH.hello,
  [
    ...name('Title', { lines: ['NATIONAL', 'SYMBOLS'], hindi: 'राष्ट्रीय प्रतीक', color: COLOUR.title }, { foot: 1.45, widest: 1.84 }),
    ...row('hello', { pops: [3.4, 4.15, 4.9, 5.65, 6.4] }),
  ],
);

// The flag: up the pole, and open in the wind. Its name stands to the left of the pole, lower than the top of its cloth: nothing is over the flag or in front of it.
{
  const spot = on(FLAG.x, 0, 0.1);
  const flag = { id: 'flag', build: 'tiranga', contact: false, params: { pole: FLAG.pole, wide: FLAG.wide, step: n(), riseAt: 0.6, riseFor: 2.9, low: 0.2 }, position: at(...spot) };
  seen('the flag', { left: FLAG.x, right: FLAG.x + FLAG.wide + 0.03, top: STAND.top + FLAG.pole + 0.09 });
  const nameWide = 1.0;
  show(
    { en: 'This is our national flag — the Tiranga. It is saffron, white and green, with the Ashoka Chakra in the middle.', hi: 'यह हमारा राष्ट्रीय ध्वज है — तिरंगा। इसमें केसरिया, सफ़ेद और हरा रंग है, और बीच में अशोक चक्र।' },
    LENGTH.flag,
    [
      flag,
      ...name('Flag', { lines: ['NATIONAL', 'FLAG'], hindi: 'राष्ट्रीय ध्वज', color: COLOUR.flag }, { x: FLAG.x - 0.22 - nameWide / 2, foot: 1.16, widest: nameWide, most: 0.27, arrive: { drop: 0, slide: -1.2 }, z: spot[2] }),
    ],
  );
}

// The tiger: he walks a few steps along the stand towards its middle, turning to the child, stops on all four feet, and roars when the voice is done.
{
  const long = 2.08;
  const { k, scale, tall } = tigerScale(long);
  const stride = r2(TIGER.stride * k);
  const from = on(-0.38, 0, 0.14), to = on(0.14, 0, 0);
  const gone = Math.hypot(to[0] - from[0], to[2] - from[2]);
  // Where in his stride he begins, so that he comes to rest at the moment of it in which all four legs are under him.
  const walkLong = 1.666;
  const walked = r3((((TIGER.stands / walkLong) * stride - gone) % stride + stride) % stride);
  const place = (t, spot, yaw, more = {}) => ({ t, at: spot, yaw, size: 1, squash: 1, ...more });
  const tiger = {
    id: 'tiger', model: TIGER.model, contact: false, scale, sound: 'bigroar.mp3',
    position: at(...to), rotation: '0 58 0',
    perform: {
      exact: true,
      moves: { walk: { clip: 'Walk', stride }, stand: STANDING },
      play: [{ t: 0, move: 'walk' }, { t: 2.9, move: 'stand', fade: 0.3 }],
      walked,
      path: [
        place(0, from, 84, { stop: true }),
        place(2.8, to, 58, { stop: true }),
        // The roar: he swells a little, and settles. Then he breathes.
        place(4.55, to, 58, { stop: true }),
        place(4.9, to, 58, { size: 1.035, squash: 1.02 }),
        place(5.5, to, 58, { stop: true }),
        place(6.7, to, 58, { squash: 1.012 }),
        place(7.9, to, 58, { stop: true }),
      ],
      loop: [5.5, 7.9],
      // After every voice has finished with him.
      calls: 4.6,
    },
  };
  seen('the tiger', { left: from[0] - long / 2 - 0.05, right: to[0] + long * 0.45, top: STAND.top + tall * 1.035 });
  show({ en: 'The tiger is our national animal.', hi: 'बाघ हमारा राष्ट्रीय पशु है।' }, LENGTH.thing, [
    tiger,
    ...name('Tiger', { lines: ['TIGER'], hindi: 'बाघ', color: COLOUR.tiger }),
  ]);
}

// The peacock: side on with his train behind him; he lifts it, spreads the fan and turns to the child.
show({ en: 'The peacock is our national bird.', hi: 'मोर हमारा राष्ट्रीय पक्षी है।' }, LENGTH.thing, [
  { id: 'peacock', build: 'mayur', contact: false, params: { step: n(), openAt: 0.7 }, position: at(...on(0, 0, 0.08)), scale: '0.97 0.97 0.97' },
  ...name('Peacock', { lines: ['PEACOCK'], hindi: 'मोर', color: COLOUR.peacock }),
]);

// The lotus: a bud on a little pond, beside its round leaves, that opens one petal at a time.
show({ en: 'The lotus is our national flower.', hi: 'कमल हमारा राष्ट्रीय फूल है।' }, LENGTH.thing, [
  { id: 'lotus', build: 'kamal', contact: false, params: { step: n(), openAt: 0.8, ...ROW.lotus.params }, position: at(...on(0, 0, -0.02)) },
  ...name('Lotus', { lines: ['LOTUS'], hindi: 'कमल', color: COLOUR.lotus }),
]);

// The mango: ripe, with its leaves, on a brass dish; when the voice is done one cheek comes away and shows the inside.
show({ en: 'The mango is our national fruit.', hi: 'आम हमारा राष्ट्रीय फल है।' }, LENGTH.thing, [
  { id: 'mango', build: 'aam', contact: false, params: { step: n(), cutAt: 3.7, ...ROW.mango.params }, position: at(...on(-0.14, 0, -0.06)) },
  ...name('Mango', { lines: ['MANGO'], hindi: 'आम', color: COLOUR.mango }),
]);

// The banyan: wide and low, and the roots that hang from its limbs grow down to the ground.
show({ en: 'And the banyan is our national tree.', hi: 'और बरगद हमारा राष्ट्रीय पेड़ है।' }, LENGTH.thing, [
  { id: 'banyan', build: 'bargad', contact: false, params: { step: n(), growAt: 1.2 }, position: at(...on(0, 0, 0.1)), scale: '0.85 0.85 0.85' },
  ...name('Banyan', { lines: ['BANYAN'], hindi: 'बरगद', color: COLOUR.banyan }),
]);

// "Jai Hind!": the five in their row, the flag flying over them from the back of the stand. At "we stand up straight" each of them draws itself up; at "Jai Hind!" the words come in beside the pole.
{
  const x = 0.25;
  const spot = on(x, 0, 0.48);
  const wide = 1.02;
  const flag = { id: 'allFlag', build: 'tiranga', contact: false, params: { pole: FLAG.pole, wide }, position: at(...spot) };
  seen('the flag over the row', { left: x, right: x + wide + 0.03, top: STAND.top + FLAG.pole + 0.09 });
  const nameWide = 1.25;
  show(
    { en: 'When the national anthem plays, we stand up straight. Jai Hind!', hi: 'जब राष्ट्रगान बजता है, हम सीधे खड़े होते हैं। जय हिंद!' },
    LENGTH.anthem,
    [
      flag,
      ...row('all', { tall: 2.3 }),
      ...name('JaiHind', { lines: ['JAI HIND'], hindi: 'जय हिंद', color: COLOUR.jaihind }, { x: x - 0.2 - nameWide / 2, foot: 1.56, widest: nameWide, arrive: { drop: 0, slide: -1.2 }, wait: 3.5, z: spot[2] }),
    ],
  );
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'The national symbols, on a plain cream page with one low round stand, as a thing is shown on in a museum. "Hello kids!" first, under NATIONAL SYMBOLS (राष्ट्रीय प्रतीक), while five small symbols come up along the stand one by one. ' +
    'Then one symbol at a time, big and close, with its name over it in solid letters and in Hindi, each doing the one thing it is known by: the national flag goes up its pole and flies in the wind (its name stands beside the pole, never over the flag); ' +
    'the tiger walks a few steps along the stand, stops and roars when the voice is done; the peacock lifts his train, spreads the fan and turns to the child; the lotus opens on a little pond, one petal at a time; ' +
    'a cheek comes away from the ripe mango and shows the inside; and the roots that hang from the banyan grow down to the ground. At the end all of them stand in a row with the flag flying over them; at "we stand up straight" each draws itself up, and at "Jai Hind!" JAI HIND comes in beside the pole. ' +
    'The flag is drawn exactly: three equal bands, saffron over white over green, the navy Ashoka Chakra with 24 spokes in the middle, 3 wide to 2 high, the pole on the left. Nothing is ever higher than it or in front of it. ' +
    'Every sentence is the one the lesson had. Words and layout come from tools/build/symbols.js and the things from app/src/builders/prateek.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: the page`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
for (const line of report) console.log(`  ${line}`);
