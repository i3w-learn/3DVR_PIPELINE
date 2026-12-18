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
 * - A coin comes ROLLING in along the cement from the child's right, the way
 *   a dropped coin rolls, and stops standing on its edge in front of them
 *   with its number the right way up. On "These are coins" all four roll in
 *   together and stop in a row, all at one size for size (24 times life), so
 *   the child sees that ₹10 is bigger than ₹1; then each comes alone, a
 *   little nearer and bigger (30 times life).
 * - A note comes FLUTTERING down out of the air, as paper falls, and lands on
 *   a low wooden stand, its bottom edge on the ledge and its face leaning on
 *   the board. All four are 9 times life; on "These are notes" all four land
 *   one on another, fanned out so each one's number shows.
 * - The lollipop stands on the shop's counter with its price; the ₹5 coin
 *   goes from the child's hand to the counter; the lollipop comes back to the
 *   child.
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

/** Where things are shown: in the lane, three metres in front of the child, in the sun. */
const SHOW = { x: 0, z: -3 };
/** The kirana's counter (app/stages/kiranalane.json puts the shop at z −6.8; tools/build/kiranashop.js gives its counter). */
const COUNTER = { top: 1.22, z: -5.45 };
const SHOPKEEPER = { model: 'realman', at: [0.55, 0.32, -6.35], clip: 'mixamo.com' };

/** How much bigger than life: coins and notes each at one size, so they can be compared. */
const COIN_SCALE = 24;
const NOTE_SCALE = 9;
const FAN_SCALE = 7.5;

/** The note stand (tools/build/kiranashop.js): its ledge's height, and where a note's foot rests from its middle (the model is centred on its own box). */
const STAND = { ledge: 0.52, foot: 0.0, lean: 15 };

const COINS = [
  { key: 'coin1', model: 'realcoin1', mm: 20, word: '1 RUPEE', hindi: 'एक रुपया', color: '#7d8791', say: { en: 'This is a one rupee coin.', hi: 'यह एक रुपये का सिक्का है।' } },
  { key: 'coin2', model: 'realcoin2', mm: 23, word: '2 RUPEES', hindi: 'दो रुपये', color: '#7d8791', say: { en: 'This is a two rupee coin.', hi: 'यह दो रुपये का सिक्का है।' } },
  { key: 'coin5', model: 'realcoin5', mm: 25, word: '5 RUPEES', hindi: 'पाँच रुपये', color: '#b8860b', say: { en: 'This is a five rupee coin. It is golden.', hi: 'यह पाँच रुपये का सिक्का है। यह सुनहरा है।' } },
  { key: 'coin10', model: 'realcoin10', mm: 27, word: '10 RUPEES', hindi: 'दस रुपये', color: '#b8860b', say: { en: 'This is a ten rupee coin. It has two colours.', hi: 'यह दस रुपये का सिक्का है। इसमें दो रंग हैं।' } },
];

const NOTES = [
  { key: 'note10', model: 'realnote10', word: '10 RUPEES', hindi: 'दस रुपये', color: '#8b4a22', say: { en: 'This is a ten rupee note. It is brown.', hi: 'यह दस रुपये का नोट है। यह भूरे रंग का है।' } },
  { key: 'note20', model: 'realnote20', word: '20 RUPEES', hindi: 'बीस रुपये', color: '#6f7d12', say: { en: 'This is a twenty rupee note. It is green and yellow.', hi: 'यह बीस रुपये का नोट है। यह हरा-पीला है।' } },
  { key: 'note50', model: 'realnote50', word: '50 RUPEES', hindi: 'पचास रुपये', color: '#11809b', say: { en: 'This is a fifty rupee note. It is blue.', hi: 'यह पचास रुपये का नोट है। यह नीले रंग का है।' } },
  { key: 'note100', model: 'realnote100', word: '100 RUPEES', hindi: 'सौ रुपये', color: '#6a43a0', say: { en: 'This is a hundred rupee note. It is purple.', hi: 'यह सौ रुपये का नोट है। यह बैंगनी रंग का है।' } },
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
for (const m of [...COINS, ...NOTES].map((t) => t.model).concat(['realnotestand', 'reallollipop', SHOPKEEPER.model])) {
  if (!library[m]) throw new Error(`${m} is not in the library: run tools/build/rupees.js and tools/build/kiranashop.js, then content:std and content:library`);
}
const font = await loadFont();
const tables = await loadTables();

/** Names in the air over the place things are shown. */
const sign = signs(font, {
  stand: { x: SHOW.x },
  word: { y: 1.82, z: SHOW.z - 0.3, most: 0.42, widest: 2.6 },
  hindi: { y: 1.36, z: SHOW.z - 0.25, height: 0.34 },
});
/** One coin alone comes nearer and bigger than in the row, and its name comes down with it. */
const ONE = { z: -2.5, scale: 30 };
const signOne = signs(font, {
  stand: { x: SHOW.x },
  word: { y: 1.7, z: ONE.z - 0.3, most: 0.4, widest: 2.4 },
  hindi: { y: 1.26, z: ONE.z - 0.25, height: 0.32 },
});
/** And over the counter, for the lollipop. */
const counterSign = signs(font, {
  stand: { x: -0.4 },
  word: { y: 2.62, z: COUNTER.z + 1.2, most: 0.46, widest: 2.6 },
  hindi: { y: 2.14, z: COUNTER.z + 1.25, height: 0.34 },
});

/**
 * A coin rolling along the ground to (`x`, `z`), coming from the right,
 * `turns` whole turns, so it stops with its number upright. `R` is its
 * radius as drawn. Written as close points (every 0.08 s): at each the base
 * of the model is put where it is when the coin's middle has rolled there.
 */
function rolling({ x, z, R, turns, start = 0.2, seconds = 2.6 }) {
  const from = x + 2 * Math.PI * R * turns;
  const path = [{ t: 0, at: [round(from), 0, z], yaw: 0, roll: 0, stop: true }];
  const STEP = 0.08;
  for (let t = start; t < start + seconds - 1e-6; t += STEP) {
    const u = (t - start) / seconds;
    const eased = 1 - (1 - u) ** 2;
    const mid = from + (x - from) * eased;
    const angle = (from - mid) / R;
    path.push({ t: round(t), at: [round(mid + R * Math.sin(angle)), round(R - R * Math.cos(angle)), z], yaw: 0, roll: round((angle * 180) / Math.PI) });
  }
  path.push({ t: round(start + seconds), at: [x, 0, z], yaw: 0, roll: round(turns * 360), stop: true });
  return { path };
}

/** A note fluttering down on to the stand at (`x`, `z`), its foot on the ledge, leaning back on the board. */
function fluttering({ x, z, start = 0.2, seconds = 2.4, sway = 0.3 }) {
  const y = STAND.ledge;
  const k = seconds / 3;
  return {
    path: [
      { t: 0, at: [x + sway, 2.75, z + 0.35], yaw: 0, pitch: -70, roll: 18, stop: true },
      { t: round(start), at: [x + sway, 2.75, z + 0.35], yaw: 0, pitch: -70, roll: 18 },
      { t: round(start + k), at: [x - sway * 0.8, 2.0, z + 0.25], yaw: 0, pitch: -48, roll: -16 },
      { t: round(start + 2 * k), at: [x + sway * 0.4, 1.25, z + 0.1], yaw: 0, pitch: -30, roll: 8 },
      { t: round(start + seconds), at: [x, y, z], yaw: 0, pitch: -STAND.lean, roll: 0, stop: true },
    ],
  };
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

// "Hello kids! This is a shop.": the title over the lane, and the shop with its shopkeeper.
step(SAY.hello, LENGTH.hello, { show: [...always, ...ids(add(...sign('Hello', 'MONEY', 'पैसे', '#1f7a4d')))] });

// "These are coins.": all four roll in together and stop in a row, smallest on the left.
{
  const row = [-1.65, -0.6, 0.45, 1.6];
  let last = 3.4;
  const coins = COINS.map((coin, i) => {
    const R = (coin.mm / 2000) * COIN_SCALE;
    // Enough whole turns that it starts off to the right, beyond the coin rolling in before it.
    const turns = Math.ceil((last + 1 - row[i]) / (2 * Math.PI * R));
    last = row[i] + 2 * Math.PI * R * turns;
    return add({ id: `row${coin.key}`, model: coin.model, position: at(row[i], 0, SHOW.z), scale: scale(COIN_SCALE), contact: false, perform: rolling({ x: row[i], z: SHOW.z, R, turns, seconds: 3.4 }) })[0];
  });
  step(SAY.coins, LENGTH.group, { show: [...always, ...ids(coins), ...ids(add(...sign('Coins', 'COINS', 'सिक्के', '#5b6670')))] });
}

// One coin at a time, rolling in to the middle.
for (const coin of COINS) {
  const R = (coin.mm / 2000) * ONE.scale;
  const it = add({ id: coin.key, model: coin.model, position: at(SHOW.x, 0, ONE.z), scale: scale(ONE.scale), contact: false, perform: rolling({ x: SHOW.x, z: ONE.z, R, turns: 2 }) })[0];
  step(coin.say, LENGTH.one, { show: [...always, it.id, ...ids(add(...signOne(coin.key, coin.word, coin.hindi, coin.color)))] });
}

// "These are notes.": the stand, and the four notes landing on it one after another, fanned so each one's number shows.
const standAt = (id) => ({ id, model: 'realnotestand', position: at(SHOW.x, 0, SHOW.z), scale: scale(1), contact: false });
{
  const stand = add(standAt('standFan'))[0];
  const notes = NOTES.map((note, i) => add({
    id: `fan${note.key}`, model: note.model, position: at(SHOW.x, STAND.ledge, SHOW.z), scale: scale(FAN_SCALE), contact: false,
    perform: fluttering({ x: SHOW.x - 0.42 + i * 0.28, z: round(SHOW.z + STAND.foot + i * 0.006), start: 0.2 + i * 1.0, seconds: 2.2, sway: i % 2 ? -0.25 : 0.25 }),
  })[0]);
  step(SAY.notes, LENGTH.group, { show: [...always, stand.id, ...ids(notes), ...ids(add(...sign('Notes', 'NOTES', 'नोट', '#3d6b8c')))] });
}

// One note at a time, fluttering down on to the stand.
for (const note of NOTES) {
  const stand = add(standAt(`stand${note.key}`))[0];
  const it = add({ id: note.key, model: note.model, position: at(SHOW.x, STAND.ledge, SHOW.z), scale: scale(NOTE_SCALE), contact: false, perform: fluttering({ x: SHOW.x, z: SHOW.z + STAND.foot }) })[0];
  step(note.say, LENGTH.one, { show: [...always, stand.id, it.id, ...ids(add(...sign(note.key, note.word, note.hindi, note.color)))] });
}

// "Let us buy a lollipop. It costs five rupees.": the lollipop on the counter, its price over it.
/** The lollipop on the counter: big, as everything in the lesson is, so a child seven metres away can see it. */
const LOLLY = { x: -0.45, scale: 6 };
{
  const lolly = add({ id: 'lollipop', model: 'reallollipop', position: at(LOLLY.x, COUNTER.top, COUNTER.z), rotation: '0 0 0', scale: scale(LOLLY.scale), arrive: 'pop' })[0];
  step(SAY.price, LENGTH.buy, { show: [...always, lolly.id, ...ids(add(...counterSign('Lollipop', 'LOLLIPOP', 'लॉलीपॉप पाँच रुपये', '#d6336c')))] });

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
  step(SAY.pay, LENGTH.buy, { show: [...always, coin.id, lollyStays.id, ...ids(add(...counterSign('Pay', '5 RUPEES', 'पाँच रुपये', '#b8860b')))] });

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
  step(SAY.thanks, LENGTH.buy, { show: [...always, paid.id, comes.id, ...ids(add(...sign('Thanks', 'THANK YOU', 'धन्यवाद', '#1f7a4d')))] });
}

/** Coins, notes and the stand are a few hundred triangles each; the shopkeeper and the lollipop are the heavy ones. */
const BUDGET = {
  triangles: 200000,
  drawCalls: 140,
  distinctProps: 12,
  why:
    'The kirana lane needs its shop, the houses round it, the far flats, an auto, a bicycle and crates, so that every way the child looks is a town and not a field. ' +
    'The coins, notes and the note stand are drawn in code and are a few hundred triangles each; every one is placed once per step that shows it, hidden in the others.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: 'kiranalane',
  notes:
    'Indian money, in a lane of shops in front of a kirana. "Hello kids!" first, then the coins: all four roll in along the cement and stop in a row, then one at a time (₹1, ₹2, ₹5, ₹10), each rolling in and stopping on its edge with its number upright. ' +
    'Then the notes: all four flutter down on to a low wooden stand, fanned, then one at a time (₹10, ₹20, ₹50, ₹100). Coins and notes are each drawn at one size for all, so the child can compare them. ' +
    'Last, a lollipop on the counter costs five rupees; the ₹5 coin goes from the child to the counter, and the lollipop comes back. ' +
    'Coins, notes and the shop are drawn by tools/build/rupees.js and tools/build/kiranashop.js; words and layout come from tools/build/coins.js: change them there.',
  budget: BUDGET,
  objects: placed,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${placed.length} objects, ${steps.length} steps`);
