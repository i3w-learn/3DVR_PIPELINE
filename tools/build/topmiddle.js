#!/usr/bin/env node
/**
 * Lay the top-middle-bottom lesson out on a river ghat.
 *
 *   node tools/build/topmiddle.js     rewrites app/stages/ghat.json
 *                                     and app/lessons/math-lkg-top-middle-bottom.json
 *
 * The child stands on the stone landing of a ghat, at the river's edge. Stone
 * steps climb away behind and to both sides, to old houses on the top; in
 * front lies the wide river with wooden boats tied up at the landing.
 *
 * Part 1, TOP, MIDDLE, BOTTOM: at the foot of the steps stands a wooden shoe
 * stand of three shelves, where people leave their shoes before going up to
 * the temple. A cat jumps up onto the TOP shelf; a pair of chappals is put on
 * the MIDDLE shelf; a pair of shoes on the BOTTOM shelf. Each goes there as
 * the voice says it, and its name comes to stand beside its own shelf, with
 * an arrow to the shelf: TOP level with the top shelf, MIDDLE with the
 * middle one, BOTTOM with the bottom one. A name that has been said stays, so
 * at the end the three names stand one above the other as the shelves do.
 *
 * (Until 22 December 2026 each name hung in the air over the whole stand, one
 * at a time: the word BOTTOM was the highest thing in the picture, and
 * nothing but the voice tied a name to its shelf. The stand also stood so
 * near that its bottom shelf was at the very foot of what the child sees,
 * and the flats across the river stood right behind the cat.)
 *
 * Part 2, BEFORE, AFTER, BETWEEN: three boats tied side by side carry the
 * numbers 4, 5 and 6 on boards at their bows. "Which number comes before 5?"
 * and the 4 jumps up and stays big; then after 5 (the 6), then between 4 and
 * 6 (the 5).
 *
 * The sheet asked for: LKG Maths "Top, middle and bottom" and "Before, after,
 * between".
 *
 * WHEN a thing moves is written here, in seconds from the start of its step,
 * to the pace of the voice; change the second, not the words. The words are
 * written here in English and Hindi (`say`); Marathi and Odia come from
 * raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'math-lkg-top-middle-bottom';
const STAGE = 'ghat';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));

/* ------------------------------------------------------- the place -- */

/** Where the landing meets the water, and the foot of the three flights of steps. */
const EDGE = -6.5;
const BACK = 2.6;
/** `SIDE` is how far to each side the landing runs before the side steps begin: far enough that from where the child sits only the open landing and the river are seen ahead. Nearer, the ends of the side steps stood in view at both edges and looked like two stepped pyramids. */
const SIDE = 15;
const STEPS = { steps: 10, rise: 0.3, run: 0.55 };
const TOP_Y = STEPS.steps * STEPS.rise;
const TOP_FROM = STEPS.steps * STEPS.run;

/** The three boats with numbers, tied side by side at the landing, their bows towards the child. */
const BOATS = { z: -8.9, xs: [-3.1, 0, 3.1], model: 'realboat', yaw: 0 };

const house = (model, x, z, yaw, y = TOP_Y) => ({ model: need(model), position: at(x, y, z), rotation: `0 ${yaw} 0`, contact: false });

const props = [
  // The river: wide and slow, the far bank lost in the haze.
  {
    build: 'waterbody', position: at(0, 0, EDGE - 31), castShadow: false, contact: false,
    params: { shape: 'river', length: 260, width: 62, color: '#47665f', flow: 0.06, mud: '#6f6250', rim: 0.3 },
  },

  // The landing itself: one wide floor of cut stone from the foot of the steps to the water, its edge a little out over it.
  { build: 'ghatsteps', position: at(0, 0, EDGE - 0.4), params: { width: 2 * SIDE + 1, steps: 1, rise: 0.012, run: BACK - EDGE + 0.4, top: 0, color: '#bfa27e' }, contact: false, castShadow: false },

  // The three flights of steps: behind the child, and down the left and right of the landing.
  { build: 'ghatsteps', position: at(0, 0, BACK), params: { width: 2 * SIDE + 2 * (TOP_FROM + 10), ...STEPS, top: 12 }, contact: false },
  { build: 'ghatsteps', position: at(-SIDE, 0, (EDGE + BACK) / 2 - 1), rotation: '0 -90 0', params: { width: BACK - EDGE + 4, ...STEPS, top: 12 }, contact: false },
  { build: 'ghatsteps', position: at(SIDE, 0, (EDGE + BACK) / 2 - 1), rotation: '0 90 0', params: { width: BACK - EDGE + 4, ...STEPS, top: 12 }, contact: false },

  // The old town on top of the steps, every house facing the river.
  house('realoldhouse', -9.5, BACK + TOP_FROM + 4.2, 180),
  house('realverandahouse', 0.5, BACK + TOP_FROM + 4.6, 180),
  house('realoldhouse', 10.5, BACK + TOP_FROM + 4.2, 180),
  house('realshophouse', -(SIDE + TOP_FROM + 4.2), -3.2, 90),
  house('realverandahouse', -(SIDE + TOP_FROM + 4.8), 5.5, 90),
  house('realshophouse', SIDE + TOP_FROM + 4.2, -2.6, -90),
  house('realthatchhouse', SIDE + TOP_FROM + 3.8, 5.8, -90),

  // On the landing: a rope cot in the sun, a potter's pots, and two more boats out on the water.
  { model: need('realcharpai'), position: '-6.2 0 -3.6', rotation: '0 70 0', contact: false },
  { model: need('realclaypot'), position: '6.4 0 -4.4', scale: '1.6 1.6 1.6', contact: false },
  { model: need('realclaypot'), position: '6.9 0 -3.9', rotation: '0 50 0', scale: '1.3 1.3 1.3', contact: false },
  { model: need('realclaypot'), position: '6.0 0 -3.7', rotation: '0 110 0', scale: '1.1 1.1 1.1', contact: false },
  { model: need(BOATS.model), position: at(-10.5, 0, -14), rotation: '0 35 0', contact: false },
  // The far bank, across the river and well into the haze: a town of old houses and flats, so the water is a river and not the sea.
  // Half as far again as it first stood: there it was as bright as the things on the stand and stood right behind the cat and the numbers.
  { model: need('realflatsfive'), position: '-57 0 -123', contact: false, castShadow: false },
  { model: need('realoldhouse'), position: '-21 0 -111', contact: false, castShadow: false },
  { model: need('realflatsfive'), position: '12 0 -126', rotation: '0 8 0', contact: false, castShadow: false },
  { model: need('realoldhouse'), position: '39 0 -110', rotation: '0 -10 0', contact: false, castShadow: false },
  { model: need('realflatsfive'), position: '75 0 -129', rotation: '0 -14 0', contact: false, castShadow: false },
  // The second boat is out to the left too: on the right it lay behind the names beside the stand.
  { model: need(BOATS.model), position: at(-19, 0, -21), rotation: '0 -60 0', contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A ghat: the stone landing at a river\'s edge. Cut-stone steps climb away behind the child and down both sides of the landing to old houses on the top; in front the wide river, with wooden boats tied up at the landing. ' +
    'No grass anywhere and no green hills: stone, water and houses (Manas, 16 December 2026). Made for the top-middle-bottom lesson. WRITTEN BY tools/build/topmiddle.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, turn: 20, _comment: 'Dimmed so the sun, not the sky, lights the ghat: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 50 },
  sun: {
    position: '-10 12 6', color: '#fff1dc', intensity: 2.3,
    _comment: 'Low on the child\'s left and a little behind: the shoe stand and the cat throw clear dark shadows to the right and away.',
  },
  light: { sky: '#e2e9ee', ground: '#a89070', intensity: 0.26 },
  fog: { color: '#d9dcd8', near: 40, far: 150 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: '0 0 -4', contactLift: 0.015, _comment: 'A small box round the landing, so the shadows of the things on the stand are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a name hangs: over the shoe stand, clear above the cat on its top shelf and the boats behind it. */
const WHERE = {
  word: { x: 0, y: 3.27, z: -3.6, most: 0.5, widest: 3.6 },
  hindi: { y: 2.76, height: 0.36 },
};

/** Ink for the names. None is yellow: the card under them is. */
const INK = { title: '#7b2fb5', top: '#d6332b', middle: '#1c5fc0', bottom: '#2f8f3a', numbers: '#b4531c', before: '#c2185b', after: '#00756b', between: '#6a3d9a' };

/**
 * The shoe stand, well bigger than life: at its real size the three shelves
 * and the shoes on them were too small to tell apart from the child's seat.
 * Three metres off, so the whole of it, feet and all, is in what the child
 * sees, and a little to the left, so the three names fit beside it on the
 * right. Its top shelf is above a seated child's eyes, its middle shelf about
 * level with them and its bottom shelf below them.
 */
const RACK = { x: -0.5, z: -2.8, scale: 2.2 };
/** How much bigger the stand is than it was first made (1.75): what lies on it is set out by the same. */
const GROWN = RACK.scale / 1.75;
const RH = round(library.realshoerack.height * RACK.scale);
/** The top of each shelf's slats, as a share of the stand's height (measured from the model). */
const SHELF = { top: round(RH * 0.985), middle: round(RH * 0.665), bottom: round(RH * 0.345) };

/** How big each thing is made, as a share of its own size, to match the stand. */
const SIZE = { cat: 1.8, chappal: RACK.scale * 1.3, shoes: RACK.scale * 1.15 };
/** The chappals and shoes lie tipped up towards the child on their shelves: flat, they are seen edge on and are only a line. */
const TIP = 32;

const TINY = 0.0001;

const font = await loadFont();
const tables = await loadTables();
const signOf = signs(font, WHERE);
/** A name; one of several words is held still, so its words stay level with one another and do not bob apart. */
const sign = (key, word, ...rest) => {
  const made = signOf(key, word, ...rest);
  if (word.includes(' ')) for (const one of made) if (one.build === 'letter3d') Object.assign(one.params, { float: false, depth: 0.12 });
  return made;
};
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);
const s3 = (s) => at(s, s, s);

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/* The shoe stand and what goes on it. */
const rack = { id: 'rack', model: need('realshoerack'), contact: false, position: at(RACK.x, 0, RACK.z), scale: s3(RACK.scale) };

/** Where each thing rests, waiting on the landing, and where it sits on the stand. */
const SPOT = {
  // The cat sits in the middle of the top shelf (the names stand beside the stand now, not over it).
  cat: { wait: [round(RACK.x - 2.1), 0, -3.5], home: [RACK.x, SHELF.top, RACK.z], yaw: 15, waitYaw: 60 },
  chappal: { wait: [1.2, 0, -2.7], home: [RACK.x, SHELF.middle + 0.03, RACK.z + 0.02], yaw: 0 },
  shoes: { wait: [1.95, 0, -3.2], home: [round(RACK.x - 0.32 * GROWN), SHELF.bottom + 0.03, RACK.z + 0.02], yaw: 10 },
};
const shoes2 = [round(RACK.x + 0.36 * GROWN), SHELF.bottom + 0.03, RACK.z + 0.02];

const thing = (id, model, where, yaw, size, more = {}) => ({
  id, model: need(model), contact: false, position: at(...where), rotation: `0 ${yaw} 0`, scale: s3(size), ...more,
});
const CAT_CLIP = { clip: 'Take 001', clipSpeed: 0.8 };

// Waiting on the landing (the hello step): the cat sitting, the chappals and the shoes by the stand.
const waiting = [
  thing('catWait', 'realcat', SPOT.cat.wait, SPOT.cat.waitYaw, SIZE.cat, CAT_CLIP),
  thing('chappalWait', 'realchappal', SPOT.chappal.wait, 30, SIZE.chappal),
  thing('shoesWait', 'realshoes', SPOT.shoes.wait, -25, SIZE.shoes),
];
// On the stand, at rest (the steps after each has gone up).
const resting = {
  cat: thing('catTop', 'realcat', SPOT.cat.home, SPOT.cat.yaw, SIZE.cat, CAT_CLIP),
  chappal: thing('chappalMid', 'realchappal', SPOT.chappal.home, SPOT.chappal.yaw, SIZE.chappal, { rotation: `${TIP} ${SPOT.chappal.yaw} 0` }),
  shoes: thing('shoesLow', 'realshoes', SPOT.shoes.home, SPOT.shoes.yaw, SIZE.shoes, { rotation: `${TIP} ${SPOT.shoes.yaw} 0` }),
  shoes2: thing('shoesLow2', 'realshoes', shoes2, -8, SIZE.shoes, { rotation: `${TIP} -8 0` }),
};

/**
 * A thing that goes from where it waits to its place on the stand, as the
 * voice says it: it waits until second `t`, then goes in an arc of `arc`
 * metres, and settles. `via` is a place it passes on the way (the cat walks
 * to the foot of the stand before it jumps).
 */
function goes(where, home, t, yaw, { via, arc = 0.35, time = 0.9, pitch = 0 } = {}) {
  const p = (time2, place, more = {}) => ({ t: round(time2), at: place, yaw, stop: true, ...more });
  if (via) {
    return [p(0, where, { yaw: yaw + 40 }), p(t, where, { yaw: yaw + 40 }), { t: round(t + 1.0), at: via, yaw }, p(t + 1.25, via, { arc }), p(t + 1.25 + time, home)];
  }
  return [p(0, where, { pitch: 0 }), p(t, where, { arc, pitch: 0 }), p(t + time, home, { pitch })];
}

/** A pop: at second `t` the thing swells to `big` and settles back to `rest` (1: its own size). */
function pop(where, t, { big = 1.35, rest = 1, yaw, pitch } = {}) {
  const p = (time, size) => ({ t: round(time), at: where, size, stop: true, ...(yaw === undefined ? {} : { yaw }), ...(pitch === undefined ? {} : { pitch }) });
  return [p(0, 1), p(t, 1), p(t + 0.25, big), p(t + 0.6, rest)];
}

/* ---- Step 1: hello. ---- */
const HELLO = {
  word: 'TOP MIDDLE BOTTOM', hindi: 'ऊपर बीच नीचे', ink: INK.title,
  say: { en: 'Hello kids! Today we will learn top, middle and bottom.', hi: 'नमस्ते बच्चो! आज हम ऊपर, बीच और नीचे सीखेंगे।' },
};
const title = sign('Title', HELLO.word, HELLO.hindi, HELLO.ink);
objects.push(rack, ...title, ...waiting);
step(HELLO.say, 8000, { show: [rack.id, ...ids(title), ...ids(waiting)] });

/* ---- The names beside the shelves. ---- */
/**
 * Each of the three names stands on the right of the stand, level with the
 * shelf it names, its Hindi card under it and an arrow from it to the shelf.
 * `tall` is how tall its letters are, `card` its Hindi card, `gap` the space
 * between the stand and the arrow's tip, `arrow` how long the arrow is.
 */
const TAG = { tall: 0.2, card: 0.16, gap: 0.12, arrow: 0.42 };
const RACK_RIGHT = round(RACK.x + (library.realshoerack.width * RACK.scale) / 2);
const TAG_LEFT = round(RACK_RIGHT + TAG.gap + TAG.arrow + 0.14);
/** A name's letters stand a quarter of a metre above its shelf and its card just above the shelf: the two keep together, with clear air before the name of the shelf above. */
const tagOf = signs(font, { word: { x: TAG_LEFT, y: 0.26, z: RACK.z, most: TAG.tall, widest: 4 }, hindi: { y: 0.04, height: TAG.card } });
/** How wide a word is, its letters `tall` high. */
const wideAt = (word, tall) => tall / letterHeight(font, word, Infinity, 1);
/**
 * A name beside its shelf, `level` metres up. The three begin at the same
 * place on the left, so they stand in a column. `kept` is the same name in a
 * later step: it is simply there, and does not drop in again.
 */
function tag(key, word, hindi, ink, level, kept) {
  const made = tagOf(kept ? `${key}Kept` : key, word, hindi, ink, { x: round(wideAt(word, TAG.tall) / 2), y: level });
  for (const one of made) {
    // Thin letters: at this size thick ones ran into each other and MIDDLE could not be read.
    if (one.build === 'letter3d') Object.assign(one.params, { float: false, depth: 0.035, drop: kept ? 0 : 1.2 });
    else if (kept) delete one.arrive;
  }
  const arrow = {
    id: `arrow${key}${kept ? 'Kept' : ''}`, build: 'partarrow', contact: false, castShadow: false,
    params: { length: TAG.arrow, from: 0, color: ink, nudge: kept ? 0 : 0.16 },
    position: at(round(RACK_RIGHT + TAG.gap), round(level + 0.27), RACK.z),
  };
  return [...made, arrow];
}
const LEVEL = { Top: SHELF.top, Middle: SHELF.middle, Bottom: SHELF.bottom };
/** The names already said, standing beside their shelves. */
const said = [];

/* ---- Steps 2-4: each thing goes to its shelf. ---- */
const PARTS = [
  {
    key: 'Top', word: 'TOP', hindi: 'ऊपर', ink: INK.top,
    say: { en: 'The cat jumps up. Now the cat is on the top shelf. Top!', hi: 'बिल्ली ऊपर कूदी। अब बिल्ली सबसे ऊपर वाले खाने पर है। ऊपर!' },
    mover: () => thing('catJump', 'realcat', SPOT.cat.wait, SPOT.cat.waitYaw, SIZE.cat, {
      ...CAT_CLIP,
      perform: { path: goes(SPOT.cat.wait, SPOT.cat.home, 0.4, SPOT.cat.yaw, { via: [round(RACK.x - 1.5), 0, RACK.z + 0.3], arc: 0.8, time: 0.8 }) },
    }),
    before: [], after: ['chappalWait', 'shoesWait'],
  },
  {
    key: 'Middle', word: 'MIDDLE', hindi: 'बीच', ink: INK.middle,
    say: { en: 'The chappals go on the middle shelf. Middle!', hi: 'चप्पलें बीच वाले खाने में रखीं। बीच में!' },
    mover: () => thing('chappalGo', 'realchappal', SPOT.chappal.wait, 30, SIZE.chappal, {
      perform: { path: goes(SPOT.chappal.wait, SPOT.chappal.home, 0.5, SPOT.chappal.yaw, { arc: 0.4, pitch: TIP }) },
    }),
    before: ['catTop'], after: ['shoesWait'],
  },
  {
    key: 'Bottom', word: 'BOTTOM', hindi: 'नीचे', ink: INK.bottom,
    say: { en: 'The shoes go on the bottom shelf. Bottom!', hi: 'जूते सबसे नीचे वाले खाने में रखे। नीचे!' },
    mover: () => thing('shoesGo', 'realshoes', SPOT.shoes.wait, -25, SIZE.shoes, {
      perform: { path: goes(SPOT.shoes.wait, SPOT.shoes.home, 0.5, SPOT.shoes.yaw, { arc: 0.3, pitch: TIP }) },
    }),
    before: ['catTop', 'chappalMid'], after: [],
  },
];
objects.push(...Object.values(resting));
for (const part of PARTS) {
  const label = tag(part.key, part.word, part.hindi, part.ink, LEVEL[part.key], false);
  const mover = part.mover();
  objects.push(...label, mover);
  const more = part.key === 'Bottom' ? [resting.shoes2.id] : [];
  step(part.say, 9000, { show: [rack.id, ...ids(said), ...ids(label), mover.id, ...part.before, ...part.after, ...more] });
  const stays = tag(part.key, part.word, part.hindi, part.ink, LEVEL[part.key], true);
  objects.push(...stays);
  said.push(...stays);
}

/* ---- Step 5: all three again, each swelling as it is named. ---- */
const ALL = {
  say: { en: 'The cat is on the top. The chappals are in the middle. The shoes are at the bottom.', hi: 'बिल्ली ऊपर है। चप्पलें बीच में हैं। जूते नीचे हैं।' },
  beats: { cat: 0.5, chappal: 2.0, shoes: 3.7 },
};
{
  // The three names stand beside their shelves, and each thing swells as its shelf is named.
  const catPop = thing('catPop', 'realcat', SPOT.cat.home, SPOT.cat.yaw, SIZE.cat, { ...CAT_CLIP, perform: { path: pop(SPOT.cat.home, ALL.beats.cat, { yaw: SPOT.cat.yaw }) } });
  const chappalPop = thing('chappalPop', 'realchappal', SPOT.chappal.home, SPOT.chappal.yaw, SIZE.chappal, { perform: { path: pop(SPOT.chappal.home, ALL.beats.chappal, { big: 1.5, yaw: SPOT.chappal.yaw, pitch: TIP }) } });
  const shoesPop = thing('shoesPop', 'realshoes', SPOT.shoes.home, SPOT.shoes.yaw, SIZE.shoes, { perform: { path: pop(SPOT.shoes.home, ALL.beats.shoes, { big: 1.4, yaw: SPOT.shoes.yaw, pitch: TIP }) } });
  objects.push(catPop, chappalPop, shoesPop);
  step(ALL.say, 10000, { show: [rack.id, ...ids(said), catPop.id, chappalPop.id, shoesPop.id, resting.shoes2.id] });
}

/* ---- Part 2: the boats with numbers. ---- */
/** Each number in its own deep colour: pale cream ones were lost against the pale town across the river. */
const NUM = { height: 1.35, y: 1.0, ahead: 1.5, colors: { 4: ['#d6332b', '#7a1712'], 5: ['#1c5fc0', '#0e2f66'], 6: ['#2f8f3a', '#16491c'] } };
/** Where each number stands: on a board at its boat's bow, the end nearest the child. */
const numberAt = (x) => [x, NUM.y, round(BOATS.z + NUM.ahead)];

const boats = BOATS.xs.map((x, i) => ({ id: `boat${i + 4}`, model: need(BOATS.model), contact: false, position: at(x, 0, BOATS.z), rotation: `0 ${BOATS.yaw} 0` }));
objects.push(...boats);

/** A number on its boat; `perform` makes it jump up as the voice names it. */
const numeral = (id, n, perform) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: String(n), height: NUM.height, depth: 0.2, drop: 0, color: NUM.colors[n][0], side: NUM.colors[n][1], float: false, shadow: false },
  position: at(...numberAt(BOATS.xs[n - 4])),
  ...(perform ? { perform } : {}),
});
const plain = [4, 5, 6].map((n) => numeral(`num${n}`, n));
objects.push(...plain);

// Step 6: the three numbers, each jumping as it is read.
{
  const say = { en: 'Look at these boats. Their numbers are four, five and six.', hi: 'इन नावों को देखो। इनके नंबर हैं चार, पाँच और छह।' };
  const label = sign('Numbers', '4 5 6', 'चार पाँच छह', INK.numbers);
  const beat = [3.0, 3.6, 4.4]; // "4, 5 and 6" in the English voice
  const read = [4, 5, 6].map((n, i) => numeral(`read${n}`, n, { path: pop(numberAt(BOATS.xs[n - 4]), beat[i], { big: 1.4 }) }));
  objects.push(...label, ...read);
  step(say, 9000, { show: [...ids(boats), ...ids(label), ...ids(read)] });
}

// Steps 7-9: before, after, between. The answer jumps up and stays big.
const ASK = [
  {
    key: 'Before', word: 'BEFORE', hindi: 'पहले', ink: INK.before, answer: 4, beat: 2.4,
    say: { en: 'Which number comes before five? Four! Four comes before five.', hi: 'पाँच से पहले कौन सा नंबर आता है? चार! चार, पाँच से पहले आता है।' },
  },
  {
    key: 'After', word: 'AFTER', hindi: 'बाद में', ink: INK.after, answer: 6, beat: 2.4,
    say: { en: 'Which number comes after five? Six! Six comes after five.', hi: 'पाँच के बाद कौन सा नंबर आता है? छह! छह, पाँच के बाद आता है।' },
  },
  {
    key: 'Between', word: 'BETWEEN', hindi: 'बीच में', ink: INK.between, answer: 5, beat: 2.9,
    say: { en: 'Which number is between four and six? Five! Five is in between.', hi: 'चार और छह के बीच में कौन सा नंबर है? पाँच! पाँच बीच में है।' },
  },
];
for (const ask of ASK) {
  const label = sign(ask.key, ask.word, ask.hindi, ask.ink);
  const answer = numeral(`ans${ask.key}`, ask.answer, { path: pop(numberAt(BOATS.xs[ask.answer - 4]), ask.beat, { big: 1.6, rest: 1.3 }) });
  const others = plain.filter((one) => one.id !== `num${ask.answer}`);
  objects.push(...label, answer);
  step(ask.say, 9000, { show: [...ids(boats), ...ids(label), answer.id, ...ids(others)] });
}

/* ---- Step 10: well done. The stand with everything on it and the three names beside it. No boats: two of the three would lie behind the stand, dark shapes among the shoes. ---- */
{
  const say = { en: 'Well done, kids! Top, middle, bottom. Before, after, between.', hi: 'शाबाश बच्चो! ऊपर, बीच, नीचे। पहले, बाद में, बीच में।' };
  const label = sign('Bye', 'WELL DONE', 'शाबाश', INK.title);
  objects.push(...label);
  step(say, 8500, { show: [rack.id, ...ids(label), ...ids(said), resting.cat.id, resting.chappal.id, resting.shoes.id, resting.shoes2.id] });
}

/** The checker allows a place four different models; a ghat is known by more. */
const BUDGET = {
  triangles: 200000,
  drawCalls: 120,
  distinctProps: 9,
  why:
    'A ghat is its stone steps, the old houses on top of them, a rope cot and pots on the landing and the wooden boats on the river: houses of four kinds, a cot, pots and boats. ' +
    'The checker adds up every object of every step as if all were shown at once (three cats, four pairs of shoes and three copies of each number); a step shows one cat, at most three pairs of shoes and three numbers. Measured in the browser: about 83,000 triangles and 76 draw calls on the busiest step (the last).',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Top, middle and bottom on a wooden shoe stand at the foot of a river ghat, then before, after and between on three boats numbered 4, 5 and 6. "Hello kids!" first. ' +
    'A cat jumps up onto the TOP shelf; chappals go on the MIDDLE shelf; shoes on the BOTTOM shelf; each name comes to stand beside its own shelf with an arrow to it, and stays, so the three names end one above the other as the shelves do; then all three again, each swelling as it is named. ' +
    'Then the boats: 4, 5, 6 read out, then BEFORE 5 (the 4 jumps up and stays big), AFTER 5 (the 6), BETWEEN 4 and 6 (the 5). ' +
    'Covers the sheet\'s LKG Maths "Top, middle and bottom" and "Before, after, between". When each thing moves is written in tools/build/topmiddle.js, to the pace of the voice: change it there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
