#!/usr/bin/env node
/**
 * Lay the Indian money lesson out in the lane of shops.
 *
 *   node tools/build/coins.js     writes app/lessons/math-lkg-indian-coins.json
 *
 * The child stands in a town lane in front of a kirana shop
 * (app/stages/kiranalane.json), the shopkeeper at his counter. "Hello kids!",
 * then the coins and the notes, one at a time, and last a lollipop bought
 * with a coin.
 *
 * The shop is there for the steps that are about the shop: the hello, and
 * the lollipop at the end. For the coins and the notes the street is hidden
 * behind a plain room of one deep green (`showcase`,
 * app/src/builders/showcase.js), so there is one thing to look at, in the
 * middle, with its name over it.
 *
 * - A coin comes ROLLING in along the floor from the child's right, the way a
 *   dropped coin rolls, and stops on its edge with its number the right way
 *   up. Then it rises to the middle, growing, and turns once all the way
 *   round, so the child sees it is a thin round piece of metal; after that it
 *   only sways a little, its number always in view. On "These are coins" all
 *   four are on the floor in a row and rise one after another, smallest
 *   first, to stand in the air on one line, all at one size for size (32
 *   times life), so the child sees that ₹10 is bigger than ₹1; then each
 *   comes alone, bigger (46 times life).
 * - A note comes FLUTTERING down out of the air, as paper falls, and stops
 *   upright in the middle, facing the child (15.5 times life). On "These are
 *   notes" all four come down one after another into a row, side by side
 *   and none on another, so each one's number shows and the ₹100 is seen to
 *   be the longest.
 * - The lollipop stands on the shop's counter with its price; the ₹5 coin
 *   goes from the child's hand to the counter; the lollipop comes back to the
 *   child. The names of these steps hang on the plain band over the shop's
 *   shelves, so the shelves and the shopkeeper are not behind any letters.
 *
 * Every movement is a part for `perform` (app/src/behaviours/perform.js): a
 * plain sum of seconds into the step, so every headset sees the same coin
 * at the same place, and Pause stops it. A coin turns about its own middle
 * but a model turns about its base, so the rolling is written as many close
 * points, each placing the base where it must be for the middle to roll.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-indian-coins';

/** The kirana's counter (app/stages/kiranalane.json puts the shop at z −6.8; tools/build/kiranashop.js gives its counter). */
const COUNTER = { top: 1.22, z: -5.45 };
const SHOPKEEPER = { model: 'realman', at: [0.55, 0.32, -6.35], clip: 'mixamo.com' };

/**
 * The plain room the coins and notes are shown in. It is put where the child
 * stands; everything shown in it must be nearer than its wall.
 */
const ROOM = { at: [0, 0, 0.2], radius: 4.6, floor: 0.05 };

/** One thing alone: where it is shown, and how high its middle is: big, near, and just under the child's eyes (1.25 m). */
const ONE = { z: -2.6, middle: 1.1 };
/** Four things in a row: their line, and the height their feet stand at in the air. */
const ROW = { z: -3, foot: 0.75, gap: 0.25 };

/** How much bigger than life. Coins are all one size for size, and so are notes, so they can be compared. */
const COIN_SCALE = { row: 32, one: 46 };
const NOTE_SCALE = { row: 7, one: 15.5 };

/** The names are in light colours: they are read against the deep green of the room. */
const COINS = [
  { key: 'coin1', model: 'realcoin1', mm: 20, word: '1 RUPEE', hindi: 'एक रुपया', color: '#eef2f6', say: { en: 'This is a one rupee coin.', hi: 'यह एक रुपये का सिक्का है।' } },
  { key: 'coin2', model: 'realcoin2', mm: 23, word: '2 RUPEES', hindi: 'दो रुपये', color: '#eef2f6', say: { en: 'This is a two rupee coin.', hi: 'यह दो रुपये का सिक्का है।' } },
  { key: 'coin5', model: 'realcoin5', mm: 25, word: '5 RUPEES', hindi: 'पाँच रुपये', color: '#ffd24d', say: { en: 'This is a five rupee coin. It is golden.', hi: 'यह पाँच रुपये का सिक्का है। यह सुनहरा है।' } },
  { key: 'coin10', model: 'realcoin10', mm: 27, word: '10 RUPEES', hindi: 'दस रुपये', color: '#ffd24d', say: { en: 'This is a ten rupee coin. It has two colours.', hi: 'यह दस रुपये का सिक्का है। इसमें दो रंग हैं।' } },
];

const NOTES = [
  { key: 'note10', model: 'realnote10', word: '10 RUPEES', hindi: 'दस रुपये', w: 123, h: 63, color: '#e9a06a', say: { en: 'This is a ten rupee note. It is brown.', hi: 'यह दस रुपये का नोट है। यह भूरे रंग का है।' } },
  { key: 'note20', model: 'realnote20', word: '20 RUPEES', hindi: 'बीस रुपये', w: 129, h: 63, color: '#e4ea6e', say: { en: 'This is a twenty rupee note. It is green and yellow.', hi: 'यह बीस रुपये का नोट है। यह हरा-पीला है।' } },
  { key: 'note50', model: 'realnote50', word: '50 RUPEES', hindi: 'पचास रुपये', w: 135, h: 66, color: '#6adcf0', say: { en: 'This is a fifty rupee note. It is blue.', hi: 'यह पचास रुपये का नोट है। यह नीले रंग का है।' } },
  { key: 'note100', model: 'realnote100', word: '100 RUPEES', hindi: 'सौ रुपये', w: 142, h: 66, color: '#cfb8f7', say: { en: 'This is a hundred rupee note. It is purple.', hi: 'यह सौ रुपये का नोट है। यह बैंगनी रंग का है।' } },
];

const SAY = {
  hello: { en: 'Hello kids! This is a shop. Today we will learn about our money.', hi: 'नमस्ते बच्चो! यह एक दुकान है। आज हम अपने पैसों के बारे में सीखेंगे।' },
  coins: { en: 'These are coins. Coins are round and made of metal.', hi: 'ये सिक्के हैं। सिक्के गोल होते हैं और धातु के बने होते हैं।' },
  notes: { en: 'These are notes. Notes are made of paper.', hi: 'ये नोट हैं। नोट काग़ज़ के बने होते हैं।' },
  price: { en: 'Let us buy a lollipop. It costs five rupees.', hi: 'चलो, एक लॉलीपॉप ख़रीदते हैं। इसका दाम पाँच रुपये है।' },
  pay: { en: 'We give the shopkeeper a five rupee coin.', hi: 'हम दुकानदार को पाँच रुपये का सिक्का देते हैं।' },
  thanks: { en: 'The shopkeeper gives us the lollipop. Thank you!', hi: 'दुकानदार हमें लॉलीपॉप देता है। धन्यवाद!' },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 9000, group: 9000, one: 7500, buy: 8000 };

const round = (v) => Math.round(v * 1000) / 1000;
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
for (const m of [...COINS, ...NOTES].map((t) => t.model).concat(['reallollipop', SHOPKEEPER.model])) {
  if (!library[m]) throw new Error(`${m} is not in the library: run tools/build/rupees.js and tools/build/kiranashop.js, then content:std and content:library`);
}
const font = await loadFont();
const tables = await loadTables();

/** Names in the room, over the thing shown: the word, and its Hindi on a card under it. */
const sign = signs(font, {
  stand: { x: 0 },
  word: { y: 2.44, z: ONE.z - 0.3, most: 0.36, widest: 2.4 },
  hindi: { y: 2.0, z: ONE.z - 0.25, height: 0.3 },
});
/**
 * Names at the shop: on the plain band between its signboard and its
 * shelves, so no letter is in front of the packets or the shopkeeper.
 */
const shopSign = signs(font, {
  stand: { x: 0 },
  word: { y: 2.56, z: COUNTER.z + 1.2, most: 0.3, widest: 1.9 },
  hindi: { y: 2.16, z: COUNTER.z + 1.25, height: 0.28 },
});

const smooth = (u) => u * u * (3 - 2 * u);

/**
 * A coin rolling along the ground to (`x`, `z`), coming from the right,
 * `turns` whole turns, so it stops with its number upright. `R` is its
 * radius as drawn. Written as close points (every 0.08 s): at each the base
 * of the model is put where it is when the coin's middle has rolled there.
 */
function rolling({ x, z, R, turns, floor = 0, size = 1, start = 0.2, seconds = 2.6 }) {
  const from = x + 2 * Math.PI * R * turns;
  const path = [{ t: 0, at: [round(from), floor, z], yaw: 0, roll: 0, size, stop: true }];
  const STEP = 0.08;
  for (let t = start; t < start + seconds - 1e-6; t += STEP) {
    const u = (t - start) / seconds;
    const eased = 1 - (1 - u) ** 2;
    const mid = from + (x - from) * eased;
    const angle = (from - mid) / R;
    path.push({ t: round(t), at: [round(mid + R * Math.sin(angle)), round(floor + R - R * Math.cos(angle)), z], yaw: 0, roll: round((angle * 180) / Math.PI) });
  }
  path.push({ t: round(start + seconds), at: [x, floor, z], yaw: 0, roll: round(turns * 360), stop: true });
  return path;
}

/**
 * From standing on the floor (`floor` metres up) at (`x`, `z`) at second
 * `from`, small: up to `foot` metres, growing to its whole size and turning once all the way
 * round on the way. Then it sways, a little to each side and back, for as
 * long as the step is held. `roll` is how it was left turned by its rolling.
 */
function rising({ x, z, foot, small, from, floor = 0, roll = 0, seconds = 1.2, sway = 16 }) {
  const path = [];
  for (let k = 1; k <= 3; k += 1) {
    const u = k / 3;
    path.push({ t: round(from + seconds * u), at: [x, round(floor + (foot - floor) * smooth(u)), z], yaw: 120 * k, roll, size: round(small + (1 - small) * smooth(u)), ...(k === 3 ? { stop: true } : {}) });
  }
  const begins = round(from + seconds + 0.6);
  [0, 1, 0, -1, 0].forEach((side, k) => path.push({ t: round(begins + k * 1.5), at: [x, foot, z], yaw: 360 + side * sway, roll, size: 1 }));
  return { path, loop: [begins, round(begins + 6)] };
}

/** A note fluttering down to stop upright with its foot at (`x`, `foot`, `z`), turned `yaw` degrees; then it sways. */
function fluttering({ x, z, foot, yaw = 0, top = 2.6, start = 0.2, seconds = 2.4, drift = 0.3 }) {
  const k = seconds / 3;
  const path = [
    { t: 0, at: [x + drift, top, z + 0.35], yaw, pitch: -70, roll: 18, stop: true },
    { t: round(start), at: [x + drift, top, z + 0.35], yaw, pitch: -70, roll: 18 },
    { t: round(start + k), at: [round(x - drift * 0.8), round(foot + (top - foot) * 0.62), z + 0.25], yaw, pitch: -48, roll: -16 },
    { t: round(start + 2 * k), at: [round(x + drift * 0.4), round(foot + (top - foot) * 0.27), z + 0.1], yaw, pitch: -30, roll: 8 },
    { t: round(start + seconds), at: [x, foot, z], yaw, pitch: -4, roll: 0, stop: true },
  ];
  const begins = round(start + seconds + 0.5);
  [0, 1, 0, -1, 0].forEach((side, n) => path.push({ t: round(begins + n * 1.6), at: [x, foot, z], yaw: yaw + side * 10, pitch: -4, roll: side * 1.5 }));
  return { path, loop: [begins, round(begins + 6.4)] };
}

/** Where each of some things goes on a line, side by side with a gap, the whole row in the middle. `wide` is how wide each is. */
function inRow(wide, gap) {
  let left = -(wide.reduce((sum, w) => sum + w, 0) + gap * (wide.length - 1)) / 2;
  return wide.map((w) => { const middle = left + w / 2; left += w + gap; return round(middle); });
}

const placed = [];
const add = (...things) => { placed.push(...things); return things; };
const ids = (things) => things.map((thing) => thing.id);
const scale = (k) => at(k, k, k);

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

// The shopkeeper at his counter, there all through.
const keeper = add({
  id: 'shopkeeper', model: SHOPKEEPER.model, position: at(...SHOPKEEPER.at), rotation: '0 0 0', scale: scale(1),
  clip: SHOPKEEPER.clip, clipSpeed: 0.8, contact: false,
})[0];
const always = [keeper.id];

// The plain room, for every step that shows a coin or a note.
const room = add({
  id: 'showcase', build: 'showcase', position: at(...ROOM.at), contact: false, castShadow: false,
  params: { radius: ROOM.radius, floor: ROOM.floor, color: '#0a2d28', light: '#2c8c76', glow: at(0, 0.9, ONE.z - 0.8 - ROOM.at[2]), spread: 2.8 },
})[0];
const shown = [...always, room.id];

// "Hello kids! This is a shop.": the shop with its shopkeeper, and the title on the band over its shelves.
step(SAY.hello, LENGTH.hello, { show: [...always, ...ids(add(...shopSign('Hello', 'MONEY', 'पैसे', '#1f7a4d')))] });

// "These are coins.": all four on the floor in a row; they rise one after another, smallest first, and stand in the air on one line.
{
  const places = inRow(COINS.map((coin) => (coin.mm / 1000) * COIN_SCALE.row), ROW.gap);
  const coins = COINS.map((coin, i) => {
    const waits = 0.4 + i * 0.6;
    const small = 0.45;
    const part = rising({ x: places[i], z: ROW.z, foot: ROW.foot, floor: ROOM.floor, small, from: waits, sway: 14 });
    part.path.unshift(
      { t: 0, at: [places[i], ROOM.floor, ROW.z], yaw: 0, size: small, stop: true },
      { t: waits, at: [places[i], ROOM.floor, ROW.z], yaw: 0, size: small, stop: true },
    );
    return add({ id: `row${coin.key}`, model: coin.model, position: at(places[i], ROW.foot, ROW.z), scale: scale(COIN_SCALE.row), contact: false, perform: part })[0];
  });
  step(SAY.coins, LENGTH.group, { show: [...shown, ...ids(coins), ...ids(add(...sign('Coins', 'COINS', 'सिक्के', '#eef2f6')))] });
}

// One coin at a time: it rolls in small, stops, and rises to the middle, growing and turning once round.
for (const coin of COINS) {
  const small = 0.5;
  const R = (coin.mm / 2000) * COIN_SCALE.one;
  const foot = round(ONE.middle - R);
  const rolled = rolling({ x: 0, z: ONE.z, R: R * small, turns: 1, floor: ROOM.floor, size: small, seconds: 1.6 });
  const stopped = rolled[rolled.length - 1];
  const rise = rising({ x: 0, z: ONE.z, foot, floor: ROOM.floor, small, from: stopped.t + 0.2, roll: stopped.roll });
  // It stands a moment where it stopped, then goes up.
  const part = { path: [...rolled, { ...stopped, t: round(stopped.t + 0.2), size: small }, ...rise.path], loop: rise.loop };
  const it = add({ id: coin.key, model: coin.model, position: at(0, foot, ONE.z), scale: scale(COIN_SCALE.one), contact: false, perform: part })[0];
  step(coin.say, LENGTH.one, { show: [...shown, it.id, ...ids(add(...sign(coin.key, coin.word, coin.hindi, coin.color)))] });
}

// "These are notes.": the four come down one after another into a row, side by side, each turned a little to face the child.
{
  const places = inRow(NOTES.map((note) => (note.w / 1000) * NOTE_SCALE.row), 0.1);
  const foot = 0.9;
  const notes = NOTES.map((note, i) => add({
    id: `fan${note.key}`, model: note.model, position: at(places[i], foot, ROW.z), scale: scale(NOTE_SCALE.row), contact: false,
    perform: fluttering({ x: places[i], z: ROW.z, foot, yaw: round((-Math.atan2(places[i], 3.2) * 90) / Math.PI), top: 2.4, start: 0.2 + i * 0.9, seconds: 2.2, drift: i % 2 ? -0.25 : 0.25 }),
  })[0]);
  step(SAY.notes, LENGTH.group, { show: [...shown, ...ids(notes), ...ids(add(...sign('Notes', 'NOTES', 'नोट', '#eef2f6')))] });
}

// One note at a time, fluttering down to the middle.
for (const note of NOTES) {
  const foot = round(ONE.middle + 0.05 - ((note.h / 1000) * NOTE_SCALE.one) / 2);
  const it = add({ id: note.key, model: note.model, position: at(0, foot, ONE.z), scale: scale(NOTE_SCALE.one), contact: false, perform: fluttering({ x: 0, z: ONE.z, foot }) })[0];
  step(note.say, LENGTH.one, { show: [...shown, it.id, ...ids(add(...sign(note.key, note.word, note.hindi, note.color)))] });
}

// "Let us buy a lollipop. It costs five rupees.": the lollipop on the counter, its price over it.
/** The lollipop on the counter: big, as everything in the lesson is, so a child seven metres away can see it. */
const LOLLY = { x: -0.45, scale: 6 };
{
  const lolly = add({ id: 'lollipop', model: 'reallollipop', position: at(LOLLY.x, COUNTER.top, COUNTER.z), rotation: '0 0 0', scale: scale(LOLLY.scale), arrive: 'pop' })[0];
  step(SAY.price, LENGTH.buy, { show: [...always, lolly.id, ...ids(add(...shopSign('Lollipop', 'LOLLIPOP', 'लॉलीपॉप पाँच रुपये', '#d6336c')))] });

  // "We give the shopkeeper a five rupee coin.": the coin goes from the child's hand, over the lane, to the counter by the shopkeeper.
  const hand = [0.32, 0.85, -0.9];
  const payScale = 16;
  const coin = add({
    id: 'payCoin', model: 'realcoin5', position: at(...hand), scale: scale(payScale), contact: false,
    perform: { path: [
      { t: 0, at: hand, yaw: 0, stop: true },
      { t: 0.9, at: hand, yaw: 0 },
      { t: 3.6, at: [0.3, COUNTER.top, COUNTER.z + 0.05], yaw: 0, stop: true, arc: 0 },
    ] },
  })[0];
  // The arc is a hop up on the way: on the piece that starts at second 0.9.
  coin.perform.path[1].arc = 0.7;
  const lollyStays = add({ id: 'lollipopWaits', model: 'reallollipop', position: at(LOLLY.x, COUNTER.top, COUNTER.z), scale: scale(LOLLY.scale) })[0];
  step(SAY.pay, LENGTH.buy, { show: [...always, coin.id, lollyStays.id, ...ids(add(...shopSign('Pay', '5 RUPEES', 'पाँच रुपये', '#a05a00')))] });

  // "The shopkeeper gives us the lollipop. Thank you!": the coin lies on the counter; the lollipop comes to the child.
  const paid = add({ id: 'paidCoin', model: 'realcoin5', position: at(0.3, COUNTER.top, COUNTER.z + 0.05), scale: scale(payScale), contact: false })[0];
  const near = [0, 0.95, -1.25];
  const comes = add({
    id: 'lollipopComes', model: 'reallollipop', position: at(...near), scale: scale(LOLLY.scale / 2), contact: false,
    perform: { path: [
      { t: 0, at: [LOLLY.x, COUNTER.top, COUNTER.z], yaw: 0, size: 2, stop: true },
      { t: 1.0, at: [LOLLY.x, COUNTER.top, COUNTER.z], yaw: 0, size: 2, arc: 1.0 },
      { t: 3.8, at: near, yaw: 0, size: 1, stop: true },
    ], bob: { high: 0.03, every: 2.4 } },
  })[0];
  step(SAY.thanks, LENGTH.buy, { show: [...always, paid.id, comes.id, ...ids(add(...shopSign('Thanks', 'THANK YOU', 'धन्यवाद', '#1f7a4d')))] });
}

/** Coins, notes and the stand are a few hundred triangles each; the shopkeeper and the lollipop are the heavy ones. */
const BUDGET = {
  triangles: 200000,
  drawCalls: 140,
  distinctProps: 12,
  why:
    'The kirana lane needs its shop, the houses round it, the far flats, an auto, a bicycle and crates, so that every way the child looks is a town and not a field. ' +
    'The coins and notes are drawn in code and are a few hundred triangles each; every one is placed once per step that shows it, hidden in the others. ' +
    'The plain room that hides the street for the coins and notes is one wall and one floor.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: 'kiranalane',
  notes:
    'Indian money, in a lane of shops in front of a kirana. "Hello kids!" first, at the shop. Then the street is hidden behind a plain deep-green room, so there is one thing to look at. ' +
    'The coins: all four rise from the floor one after another and stand in the air in a row, then one at a time (₹1, ₹2, ₹5, ₹10), each rolling in, rising to the middle and turning once round. ' +
    'The notes: all four flutter down into a row, side by side, then one at a time (₹10, ₹20, ₹50, ₹100), each stopping upright in the middle. Coins and notes are each drawn at one size for all, so the child can compare them. ' +
    'Last, back at the shop, a lollipop on the counter costs five rupees; the ₹5 coin goes from the child to the counter, and the lollipop comes back. ' +
    'Coins, notes and the shop are drawn by tools/build/rupees.js and tools/build/kiranashop.js; words and layout come from tools/build/coins.js: change them there.',
  budget: BUDGET,
  objects: placed,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
